-- Talepler: varsayılan özel (yalnızca kurum + talep sahibi), kurum yayına alabilir / silebilir, talep üstünden yazışma.

alter table public.municipal_complaints
  add column if not exists visibility text not null default 'private',
  add column if not exists published_at timestamptz,
  add column if not exists resolution_text text,
  add column if not exists deleted_at timestamptz,
  add column if not exists deleted_reason text;
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'municipal_complaints_visibility_check') then
    alter table public.municipal_complaints add constraint municipal_complaints_visibility_check check (visibility in ('private','public'));
  end if;
end $$;

create table if not exists public.complaint_messages (
  id uuid primary key default gen_random_uuid(),
  complaint_id uuid not null references public.municipal_complaints(id) on delete cascade,
  sender_id uuid not null references public.profiles(id) on delete cascade,
  side text not null check (side in ('institution','author','resident')),
  is_public boolean not null default false,
  body text not null check (char_length(body) between 1 and 1000),
  created_at timestamptz not null default now()
);
create index if not exists complaint_messages_c_idx on public.complaint_messages(complaint_id, created_at);
alter table public.complaint_messages enable row level security;
revoke all on public.complaint_messages from anon, authenticated;

-- Çağıranın talep üzerindeki rolü: institution | author | resident | null
create or replace function public.complaint_role(p_id uuid)
returns text language plpgsql stable security definer set search_path to 'public'
as $$
declare v_uid uuid := auth.uid(); c record;
begin
  if v_uid is null then return null; end if;
  select * into c from public.municipal_complaints where id = p_id and deleted_at is null;
  if c.id is null then return null; end if;
  if exists (select 1 from public.institutions i where i.id = c.institution_id and i.status = 'active'
       and (i.owner_id = v_uid or exists (select 1 from public.institution_members m where m.institution_id = i.id and m.profile_id = v_uid and m.status = 'active'))) then
    return 'institution';
  end if;
  if c.author_id = v_uid then return 'author'; end if;
  if c.visibility = 'public' and exists (select 1 from jsonb_array_elements(public.complaint_targets()) x where (x->>'id')::uuid = c.institution_id) then
    return 'resident';
  end if;
  return null;
end;
$$;
revoke all on function public.complaint_role(uuid) from public, anon;
grant execute on function public.complaint_role(uuid) to authenticated;

create or replace function public.my_complaints()
returns jsonb language plpgsql stable security definer set search_path to 'public'
as $$
declare v_uid uuid := auth.uid(); v jsonb;
begin
  if v_uid is null then return '[]'::jsonb; end if;
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', c.id, 'title', c.title, 'body', c.body, 'category', c.category, 'status', c.status,
    'institution_name', i.name, 'institution_id', c.institution_id,
    'institution_note', c.institution_note, 'created_at', c.created_at, 'updated_at', c.updated_at,
    'visibility', c.visibility, 'resolution_text', c.resolution_text,
    'message_count', (select count(*) from public.complaint_messages m where m.complaint_id = c.id)
  ) order by c.created_at desc), '[]'::jsonb) into v
  from public.municipal_complaints c join public.institutions i on i.id = c.institution_id
  where c.author_id = v_uid and c.deleted_at is null;
  return v;
end;
$$;

drop function if exists public.institution_complaints(uuid);
create or replace function public.institution_complaints(p_institution_id uuid default null)
returns jsonb language plpgsql stable security definer set search_path to 'public'
as $$
declare v_uid uuid := auth.uid(); v_inst uuid; v jsonb;
begin
  if v_uid is null then return '[]'::jsonb; end if;
  select i.id into v_inst
  from public.institutions i
  where i.status = 'active'
    and (p_institution_id is null or i.id = p_institution_id)
    and (i.owner_id = v_uid or exists (select 1 from public.institution_members m where m.institution_id = i.id and m.profile_id = v_uid and m.status = 'active'))
  order by i.id limit 1;
  if v_inst is null then return '[]'::jsonb; end if;
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', c.id, 'title', c.title, 'body', c.body, 'category', c.category, 'status', c.status,
    'institution_note', c.institution_note, 'created_at', c.created_at, 'updated_at', c.updated_at,
    'author_no', p.user_no, 'visibility', c.visibility, 'resolution_text', c.resolution_text, 'published_at', c.published_at,
    'message_count', (select count(*) from public.complaint_messages m where m.complaint_id = c.id)
  ) order by (c.status in ('open','in_progress')) desc, c.created_at desc), '[]'::jsonb) into v
  from public.municipal_complaints c
  join public.profiles p on p.id = c.author_id
  where c.institution_id = v_inst and c.deleted_at is null;
  return v;
end;
$$;
revoke all on function public.institution_complaints(uuid) from public, anon;
grant execute on function public.institution_complaints(uuid) to authenticated;

-- Kurum: yayına al / yayından kaldır (çözüm metniyle)
create or replace function public.set_complaint_visibility(p_id uuid, p_public boolean, p_resolution text default '')
returns void language plpgsql security definer set search_path to 'public'
as $$
declare v_author uuid; v_title text; v_res text := nullif(trim(coalesce(p_resolution,'')),'');
begin
  if public.complaint_role(p_id) is distinct from 'institution' then raise exception 'Bu talep için yetkiniz yok.'; end if;
  if v_res is not null and char_length(v_res) > 500 then raise exception 'Çözüm metni en fazla 500 karakter olabilir.'; end if;
  update public.municipal_complaints
     set visibility = case when p_public then 'public' else 'private' end,
         published_at = case when p_public then coalesce(published_at, now()) else published_at end,
         resolution_text = case when p_public then v_res else resolution_text end,
         updated_at = now()
   where id = p_id returning author_id, title into v_author, v_title;
  if p_public then
    insert into public.notifications (profile_id, kind, title, body, link_view)
    values (v_author, 'complaint', 'Talebin herkese açık yayınlandı', left(v_title, 120) || ' — kimliğin gösterilmeden mahallede paylaşıldı.', 'talep');
  end if;
end;
$$;
revoke all on function public.set_complaint_visibility(uuid,boolean,text) from public, anon;
grant execute on function public.set_complaint_visibility(uuid,boolean,text) to authenticated;

-- Kurum: uygunsuz / kapsam dışı talebi kaldır (yumuşak silme)
create or replace function public.delete_complaint(p_id uuid, p_reason text default '')
returns void language plpgsql security definer set search_path to 'public'
as $$
declare v_author uuid; v_title text; v_reason text := nullif(trim(coalesce(p_reason,'')),'');
begin
  if public.complaint_role(p_id) is distinct from 'institution' then raise exception 'Bu talep için yetkiniz yok.'; end if;
  if v_reason is not null and char_length(v_reason) > 300 then raise exception 'Gerekçe en fazla 300 karakter olabilir.'; end if;
  update public.municipal_complaints
     set deleted_at = now(), deleted_reason = v_reason, visibility = 'private', updated_at = now()
   where id = p_id returning author_id, title into v_author, v_title;
  insert into public.notifications (profile_id, kind, title, body, link_view)
  values (v_author, 'complaint', 'Talebin kaldırıldı', left(v_title, 100) || coalesce(' — ' || v_reason, ' — uygunluk incelemesinde kaldırıldı.'), 'talep');
end;
$$;
revoke all on function public.delete_complaint(uuid,text) from public, anon;
grant execute on function public.delete_complaint(uuid,text) to authenticated;

-- Sakin: mahallesinin belediye/muhtarının yayınladığı talepler
create or replace function public.public_complaints()
returns jsonb language plpgsql stable security definer set search_path to 'public'
as $$
declare v_uid uuid := auth.uid(); v jsonb;
begin
  if v_uid is null then return '[]'::jsonb; end if;
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', c.id, 'title', c.title, 'body', c.body, 'category', c.category, 'status', c.status,
    'resolution_text', c.resolution_text, 'institution_name', i.name, 'published_at', c.published_at,
    'mine', c.author_id = v_uid,
    'message_count', (select count(*) from public.complaint_messages m where m.complaint_id = c.id and m.is_public)
  ) order by c.published_at desc), '[]'::jsonb) into v
  from public.municipal_complaints c
  join public.institutions i on i.id = c.institution_id
  where c.visibility = 'public' and c.deleted_at is null
    and c.institution_id in (select (x->>'id')::uuid from jsonb_array_elements(public.complaint_targets()) x);
  return v;
end;
$$;
revoke all on function public.public_complaints() from public, anon;
grant execute on function public.public_complaints() to authenticated;

-- Yazışma
create or replace function public.complaint_thread(p_id uuid)
returns jsonb language plpgsql stable security definer set search_path to 'public'
as $$
declare v_uid uuid := auth.uid(); v_role text := public.complaint_role(p_id); v jsonb;
begin
  if v_role is null then return '[]'::jsonb; end if;
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', m.id, 'side', m.side, 'body', m.body, 'is_public', m.is_public, 'created_at', m.created_at, 'mine', m.sender_id = v_uid
  ) order by m.created_at), '[]'::jsonb) into v
  from public.complaint_messages m
  where m.complaint_id = p_id and (v_role in ('institution','author') or m.is_public);
  return v;
end;
$$;
revoke all on function public.complaint_thread(uuid) from public, anon;
grant execute on function public.complaint_thread(uuid) to authenticated;

create or replace function public.post_complaint_message(p_id uuid, p_body text, p_private boolean default false)
returns void language plpgsql security definer set search_path to 'public'
as $$
declare
  v_uid uuid := auth.uid(); v_role text := public.complaint_role(p_id);
  v_body text := trim(coalesce(p_body,'')); c record; v_public boolean; v_recent int;
begin
  if v_role is null then raise exception 'Bu talebe yazamazsın.'; end if;
  if char_length(v_body) < 1 or char_length(v_body) > 1000 then raise exception 'Mesaj 1–1000 karakter olmalı.'; end if;
  if not public.has_current_age_and_consent() then raise exception 'Devam etmek için KVKK ve kullanım koşulları onayı gerekli.'; end if;
  select count(*) into v_recent from public.complaint_messages where sender_id = v_uid and created_at > now() - interval '1 hour';
  if v_recent >= 30 then raise exception 'Çok hızlı yazıyorsun, biraz sonra tekrar dene.'; end if;
  select * into c from public.municipal_complaints where id = p_id;
  v_public := c.visibility = 'public' and not (v_role in ('institution','author') and coalesce(p_private, false));
  insert into public.complaint_messages (complaint_id, sender_id, side, is_public, body) values (p_id, v_uid, v_role, v_public, v_body);
  if v_role = 'institution' then
    insert into public.notifications (profile_id, kind, title, body, link_view)
    values (c.author_id, 'complaint', 'Talebine yanıt geldi', left(c.title, 100) || ' — ' || left(v_body, 120), 'talep');
  elsif v_role = 'author' then
    insert into public.notifications (profile_id, kind, title, body, link_view)
    select i.owner_id, 'complaint', 'Talepte yeni mesaj', left(c.title, 100) || ' — ' || left(v_body, 120), 'talep'
    from public.institutions i where i.id = c.institution_id and i.owner_id <> v_uid;
  end if;
end;
$$;
revoke all on function public.post_complaint_message(uuid,text,boolean) from public, anon;
grant execute on function public.post_complaint_message(uuid,text,boolean) to authenticated;
