begin;
create table if not exists public.moderation_terms (
  term text primary key,
  action text not null default 'block' check (action in ('block','flag')),
  active boolean not null default true,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);
alter table public.moderation_terms enable row level security;
revoke all on public.moderation_terms from anon, authenticated;

alter table public.profiles add column if not exists trust_level smallint not null default 1 check (trust_level between 1 and 3);

create or replace function public.refresh_profile_trust(p_profile_id uuid)
returns void language plpgsql security definer set search_path = public as $$
declare v_verified boolean; v_created timestamptz; v_activity integer; v_level smallint := 1;
begin
  select verified, created_at into v_verified, v_created from public.profiles where id = p_profile_id;
  if v_verified then
    select (select count(*) from public.posts where author_id=p_profile_id and status='published')
         + (select count(*) from public.comments where author_id=p_profile_id and status='published') into v_activity;
    if v_created <= now() - interval '30 days' and v_activity >= 10 then v_level := 3;
    elsif v_created <= now() - interval '7 days' or v_activity >= 3 then v_level := 2;
    end if;
  end if;
  update public.profiles set trust_level = v_level where id = p_profile_id;
end;
$$;

create or replace function public.auto_moderate_post()
returns trigger language plpgsql security definer set search_path = public as $$
declare v_action text; v_count integer;
begin
  select action into v_action from public.moderation_terms
   where active and position(lower(term) in lower(new.body)) > 0
   order by case action when 'block' then 0 else 1 end limit 1;
  if v_action = 'block' then
    new.status := 'hidden';
    insert into public.moderation_actions (moderator_id, target_type, target_id, action, reason)
    values (null, 'post', new.id::text, 'auto_hide', 'Anahtar kelime filtresi');
  end if;
  if tg_op = 'INSERT' then
    if new.institution_id is null then
      select count(*) into v_count from public.posts where author_id = new.author_id and created_at > now() - interval '10 minutes';
      if v_count >= 5 then raise exception 'Çok sık paylaşım yapıyorsun. Lütfen birkaç dakika sonra tekrar dene.'; end if;
      if exists (select 1 from public.posts where author_id = new.author_id and body = new.body and created_at > now() - interval '10 minutes') then
        raise exception 'Aynı içeriği kısa süre içinde tekrar paylaşamazsın.';
      end if;
    end if;
  end if;
  return new;
end;
$$;
drop trigger if exists posts_auto_moderate on public.posts;
create trigger posts_auto_moderate before insert or update of body on public.posts
for each row execute function public.auto_moderate_post();

create or replace function public.auto_moderate_comment()
returns trigger language plpgsql security definer set search_path = public as $$
declare v_action text; v_count integer;
begin
  select action into v_action from public.moderation_terms
   where active and position(lower(term) in lower(new.body)) > 0
   order by case action when 'block' then 0 else 1 end limit 1;
  if v_action = 'block' then
    new.status := 'hidden';
    insert into public.moderation_actions (moderator_id, target_type, target_id, action, reason)
    values (null, 'comment', new.id::text, 'auto_hide', 'Anahtar kelime filtresi');
  end if;
  if tg_op = 'INSERT' then
    select count(*) into v_count from public.comments where author_id = new.author_id and created_at > now() - interval '5 minutes';
    if v_count >= 10 then raise exception 'Çok sık yorum yapıyorsun. Lütfen biraz bekle.'; end if;
    if exists (select 1 from public.comments where author_id = new.author_id and body = new.body and created_at > now() - interval '5 minutes') then
      raise exception 'Aynı yorumu kısa süre içinde tekrar gönderemezsin.';
    end if;
  end if;
  return new;
end;
$$;
drop trigger if exists comments_auto_moderate on public.comments;
create trigger comments_auto_moderate before insert or update of body on public.comments
for each row execute function public.auto_moderate_comment();

create or replace function public.rate_limit_report()
returns trigger language plpgsql security definer set search_path = public as $$
declare v_count integer;
begin
  select count(*) into v_count from public.reports where reporter_id = new.reporter_id and created_at > now() - interval '1 hour';
  if v_count >= 10 then raise exception 'Çok fazla şikâyet gönderdin. Lütfen daha sonra tekrar dene.'; end if;
  return new;
end;
$$;
drop trigger if exists reports_rate_limit on public.reports;
create trigger reports_rate_limit before insert on public.reports
for each row execute function public.rate_limit_report();

create or replace function public.auto_hide_reported_content()
returns trigger language plpgsql security definer set search_path = public as $$
declare v_reports integer; v_author uuid; v_body text; v_hood bigint;
begin
  if new.target_type not in ('post','comment') then return new; end if;
  select count(distinct reporter_id) into v_reports from public.reports
   where target_type = new.target_type and target_id = new.target_id and status in ('open','reviewing');
  if v_reports < 3 then return new; end if;
  if new.target_type = 'post' then
    select author_id, left(body,120), hood_id into v_author, v_body, v_hood from public.posts where id::text = new.target_id and status = 'published' and institution_id is null;
    if v_author is null then return new; end if;
    update public.posts set status = 'hidden' where id::text = new.target_id;
  else
    select author_id, left(body,120) into v_author, v_body from public.comments where id::text = new.target_id and status = 'published';
    if v_author is null then return new; end if;
    update public.comments set status = 'hidden' where id::text = new.target_id;
  end if;
  insert into public.moderation_actions (moderator_id, target_type, target_id, action, reason)
  values (null, new.target_type, new.target_id, 'auto_hide', '3 farklı şikâyet');
  insert into public.notifications (profile_id, kind, title, body, link_view)
  values (v_author, 'moderation', 'İçeriğin incelemeye alındı', 'Topluluk şikâyetleri nedeniyle içeriğin geçici olarak gizlendi.', 'feed');
  return new;
end;
$$;
drop trigger if exists reports_auto_hide on public.reports;
create trigger reports_auto_hide after insert on public.reports
for each row execute function public.auto_hide_reported_content();

create or replace function public.refresh_trust_after_activity()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  perform public.refresh_profile_trust(new.author_id);
  return new;
end;
$$;
drop trigger if exists posts_refresh_trust on public.posts;
create trigger posts_refresh_trust after insert on public.posts for each row execute function public.refresh_trust_after_activity();
drop trigger if exists comments_refresh_trust on public.comments;
create trigger comments_refresh_trust after insert on public.comments for each row execute function public.refresh_trust_after_activity();

update public.profiles p set trust_level = 1;
do $$ declare r record; begin for r in select id from public.profiles loop perform public.refresh_profile_trust(r.id); end loop; end $$;

create or replace function public.admin_reports()
returns table (
  id uuid, reporter_id uuid, reporter_name text, reporter_no text, target_type text, target_id text,
  reason text, note text, status text, created_at timestamptz, preview text,
  author_id uuid, author_name text, author_no text, report_count bigint
)
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Yetkisiz işlem.'; end if;
  return query
  select r.id, r.reporter_id, rp.display_name, rp.user_no, r.target_type, r.target_id,
    r.reason, r.note, r.status, r.created_at,
    coalesce(left(po.body,180), left(co.body,180), ''),
    coalesce(po.author_id, co.author_id, rp.id),
    coalesce(pa.display_name, ca.display_name, ''),
    coalesce(pa.user_no, ca.user_no, ''),
    (select count(*) from public.reports x where x.target_type=r.target_type and x.target_id=r.target_id)
  from public.reports r
  join public.profiles rp on rp.id = r.reporter_id
  left join public.posts po on r.target_type='post' and po.id::text=r.target_id
  left join public.comments co on r.target_type='comment' and co.id::text=r.target_id
  left join public.profiles pa on pa.id = po.author_id
  left join public.profiles ca on ca.id = co.author_id
  order by case r.status when 'open' then 0 when 'reviewing' then 1 else 2 end, r.created_at desc
  limit 300;
end;
$$;
grant execute on function public.admin_reports() to authenticated;

create or replace function public.admin_update_report(p_id uuid, p_status text, p_note text default null)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Yetkisiz işlem.'; end if;
  if p_status not in ('open','reviewing','resolved','rejected') then raise exception 'Geçersiz durum.'; end if;
  update public.reports set status=p_status, note=coalesce(p_note,note), resolved_at=case when p_status in ('resolved','rejected') then now() else resolved_at end where id=p_id;
end;
$$;
grant execute on function public.admin_update_report(uuid,text,text) to authenticated;

create or replace function public.admin_moderate_content(p_target_type text, p_target_id text, p_action text, p_reason text default null)
returns void language plpgsql security definer set search_path = public as $$
declare v_author uuid; v_title text;
begin
  if not public.is_admin() then raise exception 'Yetkisiz işlem.'; end if;
  if p_target_type not in ('post','comment') then raise exception 'Bu içerik türü desteklenmiyor.'; end if;
  if p_action not in ('hide','remove','restore') then raise exception 'Geçersiz işlem.'; end if;
  if p_target_type='post' then
    select author_id into v_author from public.posts where id::text=p_target_id;
    if p_action='restore' then update public.posts set status='published', removed_at=null, removed_reason=null where id::text=p_target_id;
    elsif p_action='remove' then update public.posts set status='removed', removed_at=now(), removed_reason=coalesce(p_reason,'Moderasyon kararı') where id::text=p_target_id;
    else update public.posts set status='hidden' where id::text=p_target_id; end if;
  else
    select author_id into v_author from public.comments where id::text=p_target_id;
    if p_action='restore' then update public.comments set status='published', removed_at=null where id::text=p_target_id;
    elsif p_action='remove' then update public.comments set status='removed', removed_at=now() where id::text=p_target_id;
    else update public.comments set status='hidden' where id::text=p_target_id; end if;
  end if;
  insert into public.moderation_actions (moderator_id, target_type, target_id, action, reason)
  values (auth.uid(), p_target_type, p_target_id, p_action, p_reason);
  if v_author is not null then
    v_title := case p_action when 'restore' then 'İçeriğin yeniden yayınlandı' when 'remove' then 'İçeriğin kaldırıldı' else 'İçeriğin gizlendi' end;
    insert into public.notifications (profile_id, kind, title, body, link_view)
    values (v_author, 'moderation', v_title, coalesce(p_reason,'Moderasyon ekibi tarafından incelendi.'), 'feed');
  end if;
end;
$$;
grant execute on function public.admin_moderate_content(text,text,text,text) to authenticated;

create or replace function public.admin_moderation_terms()
returns table(term text, action text, active boolean, created_at timestamptz)
language sql stable security definer set search_path = public as $$
  select t.term, t.action, t.active, t.created_at from public.moderation_terms t
  where public.is_admin() order by t.created_at desc;
$$;
grant execute on function public.admin_moderation_terms() to authenticated;

create or replace function public.admin_add_moderation_term(p_term text, p_action text default 'block')
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Yetkisiz işlem.'; end if;
  if length(trim(p_term)) < 2 then raise exception 'Kelime çok kısa.'; end if;
  if p_action not in ('block','flag') then raise exception 'Geçersiz eylem.'; end if;
  insert into public.moderation_terms(term,action,created_by) values (lower(trim(p_term)),p_action,auth.uid())
  on conflict (term) do update set action=excluded.action, active=true;
end;
$$;
grant execute on function public.admin_add_moderation_term(text,text) to authenticated;

create or replace function public.admin_delete_moderation_term(p_term text)
returns void language sql security definer set search_path = public as $$
  delete from public.moderation_terms where term=lower(trim(p_term)) and public.is_admin();
$$;
grant execute on function public.admin_delete_moderation_term(text) to authenticated;

commit;
