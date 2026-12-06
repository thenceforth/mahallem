-- Mahallemiz yönetim paneli v2 — yeni yönetici fonksiyonları
--
-- Amaç: Panelde görünmeyen verileri (kurumsal talepler, denetim günlüğü, e-posta/bülten,
-- mahalle kapsamı, sistem sağlığı, kullanıcı güvenlik durumu) yalnızca yöneticiye açmak.
--
-- Güvenlik ilkeleri (mevcut admin_* fonksiyonlarıyla aynı):
--   * SECURITY DEFINER + search_path sabit.
--   * Her fonksiyon public.is_admin() kontrolü yapar; yönetici değilse veri döndürmez / hata verir.
--   * anon ve public rollerinden EXECUTE yetkisi alınır, yalnızca authenticated çalıştırabilir.
--   * Mevcut tablo ve RLS politikalarına dokunulmaz; tablo şeması değişmez.
--   * IP adresi, user-agent gibi ham alanlar döndürülmez (institution_leads.ip dışarıda).
--
-- Bu dosya tekrar çalıştırılabilir (create or replace). Geri alma: dosyanın sonundaki
-- "GERİ ALMA" bölümündeki drop komutları.

-- 1) Yönetici işlem kaydı (audit_logs şu an boş; panel her kritik işlemden sonra yazar)
create or replace function public.admin_log_action(p_action text, p_target text default null, p_meta jsonb default '{}'::jsonb)
returns void
language plpgsql
security definer
set search_path to 'public'
as $$
begin
  if not public.is_admin() then raise exception 'Yetkisiz işlem.'; end if;
  insert into public.audit_logs (actor_id, action, target, metadata)
  values (auth.uid(), left(coalesce(nullif(trim(p_action), ''), 'admin_action'), 80), left(p_target, 200), coalesce(p_meta, '{}'::jsonb));
end;
$$;

-- 2) Denetim akışı: moderation_actions + audit_logs birleşik, en yeni üstte
create or replace function public.admin_audit_feed(p_limit integer default 150)
returns table(occurred_at timestamptz, source text, actor_id uuid, actor_name text, actor_no text, action text, target text, detail text)
language sql
stable
security definer
set search_path to 'public'
as $$
  select x.occurred_at, x.source, x.actor_id, x.actor_name, x.actor_no, x.action, x.target, x.detail
  from (
    select m.created_at as occurred_at, 'moderation'::text as source, m.moderator_id as actor_id,
           p.display_name as actor_name, p.user_no as actor_no, m.action,
           (m.target_type || ':' || m.target_id)::text as target, m.reason as detail
    from public.moderation_actions m
    left join public.profiles p on p.id = m.moderator_id
    union all
    select a.created_at, 'audit'::text, a.actor_id, p.display_name, p.user_no, a.action, a.target, a.metadata::text
    from public.audit_logs a
    left join public.profiles p on p.id = a.actor_id
  ) x
  where public.is_admin()
  order by x.occurred_at desc
  limit least(greatest(coalesce(p_limit, 150), 1), 500);
$$;

-- 3) Kurumsal talepler (belediye / muhtar ön başvuruları)
create or replace function public.admin_institution_leads()
returns table(id uuid, created_at timestamptz, kind text, name text, il text, ilce text, contact_name text, email text, phone text, note text, status text, consent_at timestamptz)
language sql
stable
security definer
set search_path to 'public'
as $$
  select l.id, l.created_at, l.kind, l.name, l.il, l.ilce, l.contact_name, l.email, l.phone, l.note, l.status, l.consent_at
  from public.institution_leads l
  where public.is_admin()
  order by (l.status = 'new') desc, l.created_at desc
  limit 500;
$$;

create or replace function public.admin_update_institution_lead(p_id uuid, p_status text)
returns void
language plpgsql
security definer
set search_path to 'public'
as $$
begin
  if not public.is_admin() then raise exception 'Yetkisiz işlem.'; end if;
  if p_status not in ('new', 'contacted', 'converted', 'rejected') then raise exception 'Geçersiz durum.'; end if;
  update public.institution_leads set status = p_status where id = p_id;
  insert into public.audit_logs (actor_id, action, target, metadata)
  values (auth.uid(), 'lead_status', p_id::text, jsonb_build_object('status', p_status));
end;
$$;

-- 4) E-posta kuyruğu, bülten aboneleri, hareketsiz hesap bildirimleri
create or replace function public.admin_mail_overview()
returns jsonb
language sql
stable
security definer
set search_path to 'public'
as $$
  select case when public.is_admin() then jsonb_build_object(
    'queue', jsonb_build_object(
      'total',   (select count(*) from public.admin_email_queue),
      'sent',    (select count(*) from public.admin_email_queue where sent_at is not null),
      'pending', (select count(*) from public.admin_email_queue where sent_at is null and last_error is null),
      'failed',  (select count(*) from public.admin_email_queue where sent_at is null and last_error is not null)),
    'recent', coalesce((select jsonb_agg(to_jsonb(q) order by q.created_at desc)
                        from (select id, ref_type, subject, created_at, sent_at, attempts, last_error
                              from public.admin_email_queue order by created_at desc limit 30) q), '[]'::jsonb),
    'newsletter', jsonb_build_object(
      'pending',      (select count(*) from public.newsletter_subscribers where status = 'pending'),
      'confirmed',    (select count(*) from public.newsletter_subscribers where status = 'confirmed'),
      'unsubscribed', (select count(*) from public.newsletter_subscribers where status = 'unsubscribed')),
    'subscribers', coalesce((select jsonb_agg(to_jsonb(s) order by s.created_at desc)
                             from (select id, email, name, status, source, created_at, confirmed_at, unsubscribed_at
                                   from public.newsletter_subscribers order by created_at desc limit 100) s), '[]'::jsonb),
    'digest_enabled', (select count(*) from public.digest_preferences where enabled = true),
    'inactivity', coalesce((select jsonb_agg(to_jsonb(n) order by n.delete_after)
                            from (select display_name, email, status, last_seen_at, first_warned_at, final_warned_at, delete_after, last_error
                                  from public.account_inactivity_notices order by delete_after nulls last limit 50) n), '[]'::jsonb)
  ) else null end;
$$;

-- 5) Mahalle kapsamı: üyesi olan mahalleler, doğrulanmış üye ve son 30 gün gönderi
create or replace function public.admin_hood_overview()
returns table(hood_id bigint, il text, ilce text, name text, members bigint, verified bigint, posts_30d bigint, last_post_at timestamptz)
language sql
stable
security definer
set search_path to 'public'
as $$
  select h.id as hood_id, h.il, h.ilce, h.name,
         count(distinct hm.profile_id)::bigint as members,
         (count(distinct hm.profile_id) filter (where pr.verified))::bigint as verified,
         (select count(*) from public.posts po
           where po.hood_id = h.id and po.status = 'published' and po.created_at >= now() - interval '30 days')::bigint as posts_30d,
         (select max(po.created_at) from public.posts po where po.hood_id = h.id and po.status = 'published') as last_post_at
  from public.hoods h
  join public.hood_members hm on hm.hood_id = h.id and hm.status = 'member'
  left join public.profiles pr on pr.id = hm.profile_id and pr.deleted_at is null
  where public.is_admin()
  group by h.id, h.il, h.ilce, h.name
  order by members desc, h.il, h.ilce, h.name
  limit 500;
$$;

-- 6) Sistem özeti: veritabanı boyutu, tablo sayıları, trafik kaydı aralığı, zamanlanmış görevler
create or replace function public.admin_system_overview()
returns jsonb
language plpgsql
stable
security definer
set search_path to 'public'
as $$
declare
  v_jobs jsonb;
begin
  if not public.is_admin() then return null; end if;
  begin
    select coalesce(jsonb_agg(jsonb_build_object(
             'name', j.jobname, 'schedule', j.schedule, 'active', j.active,
             'last_status', d.status, 'last_run', d.start_time, 'last_message', d.return_message
           ) order by j.jobname), '[]'::jsonb)
      into v_jobs
      from cron.job j
      left join lateral (
        select x.status, x.start_time, left(x.return_message, 160) as return_message
        from cron.job_run_details x where x.jobid = j.jobid order by x.start_time desc limit 1
      ) d on true;
  exception when others then
    v_jobs := null;
  end;
  return jsonb_build_object(
    'generated_at', now(),
    'db_size_mb', round(pg_database_size(current_database()) / 1048576.0, 1),
    'counts', jsonb_build_object(
      'profiles',           (select count(*) from public.profiles where deleted_at is null),
      'posts',              (select count(*) from public.posts),
      'comments',           (select count(*) from public.comments),
      'groups',             (select count(*) from public.groups where deleted_at is null),
      'hoods_with_members', (select count(distinct hood_id) from public.hood_members where status = 'member'),
      'notifications',      (select count(*) from public.notifications),
      'push_subscriptions', (select count(*) from public.push_subscriptions),
      'traffic_logs',       (select count(*) from public.traffic_logs)),
    'traffic', jsonb_build_object(
      'oldest', (select min(created_at) from public.traffic_logs),
      'newest', (select max(created_at) from public.traffic_logs)),
    'cron', v_jobs
  );
end;
$$;

-- 7) Tek kullanıcının güvenlik durumu (profil çekmecesi için)
create or replace function public.admin_user_security(p_profile_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path to 'public', 'auth'
as $$
begin
  if not public.is_admin() then raise exception 'Yetkisiz işlem.'; end if;
  return (
    select jsonb_build_object(
      'banned_until',       u.banned_until,
      'email_confirmed_at', u.email_confirmed_at,
      'last_sign_in_at',    u.last_sign_in_at,
      'providers',          (select coalesce(jsonb_agg(distinct i.provider), '[]'::jsonb) from auth.identities i where i.user_id = u.id),
      'devices',            (select count(*) from public.user_devices d where d.profile_id = u.id and d.revoked_at is null),
      'mfa_enabled',        exists (select 1 from public.user_mfa m where m.profile_id = u.id and m.enabled),
      'password_set',       coalesce((select s.password_set from public.user_security s where s.profile_id = u.id), false)
    )
    from auth.users u
    where u.id = p_profile_id
  );
end;
$$;

-- Yetkiler: yalnızca giriş yapmış kullanıcılar çağırabilir; içeride is_admin() zorunlu.
revoke all on function public.admin_log_action(text, text, jsonb) from public, anon;
revoke all on function public.admin_audit_feed(integer) from public, anon;
revoke all on function public.admin_institution_leads() from public, anon;
revoke all on function public.admin_update_institution_lead(uuid, text) from public, anon;
revoke all on function public.admin_mail_overview() from public, anon;
revoke all on function public.admin_hood_overview() from public, anon;
revoke all on function public.admin_system_overview() from public, anon;
revoke all on function public.admin_user_security(uuid) from public, anon;

grant execute on function public.admin_log_action(text, text, jsonb) to authenticated;
grant execute on function public.admin_audit_feed(integer) to authenticated;
grant execute on function public.admin_institution_leads() to authenticated;
grant execute on function public.admin_update_institution_lead(uuid, text) to authenticated;
grant execute on function public.admin_mail_overview() to authenticated;
grant execute on function public.admin_hood_overview() to authenticated;
grant execute on function public.admin_system_overview() to authenticated;
grant execute on function public.admin_user_security(uuid) to authenticated;

-- GERİ ALMA (gerekirse):
-- drop function if exists public.admin_log_action(text, text, jsonb);
-- drop function if exists public.admin_audit_feed(integer);
-- drop function if exists public.admin_institution_leads();
-- drop function if exists public.admin_update_institution_lead(uuid, text);
-- drop function if exists public.admin_mail_overview();
-- drop function if exists public.admin_hood_overview();
-- drop function if exists public.admin_system_overview();
-- drop function if exists public.admin_user_security(uuid);
