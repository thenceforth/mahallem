-- Yorum / yanıt / etiket için e-posta bildirimi (10 Aralık 2026)
-- Aynı olay için tek bildirim zaten üretiliyor (yorum + etiket birlikteyse tek); her bildirim en fazla bir e-posta olur.
-- Bildirim 1 dakika içinde uygulamada okunduysa e-posta gitmez. Kişi başı saatte en fazla 10 e-posta.

alter table public.notification_preferences add column if not exists email_activity boolean not null default true;
alter table public.notification_preferences add column if not exists email_token uuid not null default gen_random_uuid();
create unique index if not exists notification_preferences_email_token_idx on public.notification_preferences(email_token);
alter table public.notifications add column if not exists email_sent_at timestamptz;
alter table public.notifications add column if not exists email_delivered boolean;
create index if not exists notifications_email_pending_idx on public.notifications (created_at) where email_sent_at is null and kind in ('comment', 'comment_reply', 'mention');

-- Kullanıcı kendi e-posta tercihini okur/değiştirir (yalnızca bu alan)
grant select (email_activity) on public.notification_preferences to authenticated;
create or replace function public.set_email_activity(p_on boolean)
returns boolean language plpgsql security definer set search_path to 'public' as $f$
begin
  if auth.uid() is null then raise exception 'Giriş gerekli.'; end if;
  insert into public.notification_preferences (profile_id, email_activity, updated_at) values (auth.uid(), coalesce(p_on, true), now())
  on conflict (profile_id) do update set email_activity = excluded.email_activity, updated_at = now();
  return coalesce(p_on, true);
end $f$;
grant execute on function public.set_email_activity(boolean) to authenticated;

-- Gönderilecek e-postaları sahiplen (yalnızca sunucu: Cloudflare fonksiyonu service_role ile çağırır)
create or replace function public.claim_activity_emails(p_limit integer default 20)
returns table(notification_id uuid, profile_id uuid, email text, display_name text, kind text, title text, body text, post_id text, context text, email_token uuid)
language plpgsql security definer set search_path to 'public', 'auth' as $f$
declare r record;
begin
  for r in
    select n.id, n.profile_id, n.kind, n.title, n.body, n.link_view, n.context, n.read_at
    from public.notifications n
    where n.email_sent_at is null and n.kind in ('comment', 'comment_reply', 'mention')
      and n.created_at > now() - interval '1 day' and n.created_at <= now() - interval '1 minute'
    order by n.created_at
    limit least(greatest(coalesce(p_limit, 20), 1), 50)
    for update skip locked
  loop
    update public.notifications set email_sent_at = now(), email_delivered = false where id = r.id;
    if r.read_at is not null then continue; end if;   -- uygulamada zaten gördü
    insert into public.notification_preferences (profile_id) values (r.profile_id) on conflict (profile_id) do nothing;
    if exists (select 1 from public.notification_preferences np where np.profile_id = r.profile_id and np.email_activity = false) then continue; end if;
    if (select count(*) from public.notifications x where x.profile_id = r.profile_id and x.email_delivered and x.email_sent_at > now() - interval '1 hour') >= 10 then continue; end if;
    return query
      select r.id, r.profile_id, u.email::text, pr.display_name, r.kind, r.title, r.body,
        case when r.link_view like 'post:%' then substr(r.link_view, 6) else null end, r.context, np.email_token
      from auth.users u join public.profiles pr on pr.id = u.id and pr.deleted_at is null
      join public.notification_preferences np on np.profile_id = u.id
      where u.id = r.profile_id and u.email is not null and u.email_confirmed_at is not null
        and u.email not like 'test-%@mahallemiz.net';
    update public.notifications set email_delivered = true where id = r.id and exists (
      select 1 from auth.users u where u.id = r.profile_id and u.email is not null and u.email_confirmed_at is not null and u.email not like 'test-%@mahallemiz.net');
  end loop;
end $f$;
revoke all on function public.claim_activity_emails(integer) from public, anon, authenticated;
grant execute on function public.claim_activity_emails(integer) to service_role;

-- E-postadaki "kapat" bağlantısı
create or replace function public.email_activity_unsubscribe(p_token uuid)
returns boolean language plpgsql security definer set search_path to 'public' as $f$
declare n int;
begin
  update public.notification_preferences set email_activity = false, updated_at = now() where email_token = p_token;
  get diagnostics n = row_count;
  return n > 0;
end $f$;
revoke all on function public.email_activity_unsubscribe(uuid) from public, anon, authenticated;
grant execute on function public.email_activity_unsubscribe(uuid) to service_role;

-- Dakikada bir: bekleyen varsa e-posta gönderen Cloudflare fonksiyonunu tetikle
create extension if not exists pg_net;
create or replace function public.kick_activity_emails()
returns void language plpgsql security definer set search_path to 'public' as $f$
begin
  if exists (select 1 from public.notifications n where n.email_sent_at is null and n.kind in ('comment', 'comment_reply', 'mention')
             and n.created_at > now() - interval '1 day' and n.created_at <= now() - interval '1 minute') then
    perform net.http_post(url := 'https://mahallemiz.net/api/notify/activity-email', body := '{}'::jsonb,
      headers := '{"Content-Type": "application/json", "X-Mahallemiz-Cron": "1"}'::jsonb, timeout_milliseconds := 20000);
  end if;
end $f$;
revoke all on function public.kick_activity_emails() from public, anon, authenticated;
select cron.unschedule(jobid) from cron.job where jobname = 'activity_emails';
select cron.schedule('activity_emails', '* * * * *', 'select public.kick_activity_emails()');
