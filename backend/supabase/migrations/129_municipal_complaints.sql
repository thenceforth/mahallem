create table if not exists public.municipal_complaints (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references public.profiles(id) on delete cascade,
  institution_id uuid not null references public.institutions(id) on delete cascade,
  hood_id bigint,
  title text not null,
  body text,
  category text not null default 'diger',
  status text not null default 'open',
  institution_note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint municipal_complaints_status_check check (status in ('open','in_progress','resolved','closed'))
);
alter table public.municipal_complaints enable row level security;
create index if not exists municipal_complaints_author_idx on public.municipal_complaints(author_id, created_at desc);
create index if not exists municipal_complaints_inst_idx on public.municipal_complaints(institution_id, created_at desc);

create or replace function public.create_municipal_complaint(p_title text, p_body text, p_category text default 'diger')
returns uuid language plpgsql security definer set search_path to 'public'
as $$
declare
  v_uid uuid := auth.uid();
  v_inst uuid;
  v_hood bigint;
  v_title text := trim(coalesce(p_title,'')); v_body text := trim(coalesce(p_body,''));
  v_cat text := lower(trim(coalesce(p_category,'diger')));
  v_id uuid;
begin
  if v_uid is null then raise exception 'Giriş gerekli.'; end if;
  if char_length(v_title) < 3 or char_length(v_title) > 160 then raise exception 'Başlık 3–160 karakter olmalı.'; end if;
  if char_length(v_body) > 3000 then raise exception 'Açıklama en fazla 3000 karakter olabilir.'; end if;
  if v_cat not in ('yol','temizlik','aydinlatma','su','park','guvenlik','diger') then v_cat := 'diger'; end if;
  select me.active_hood_id into v_hood from public.profiles me where me.id = v_uid;
  select i.id into v_inst
  from public.profiles me
  join public.hoods h on h.id = me.active_hood_id
  join public.institutions i on i.kind in ('belediye','muhtar') and i.status='active' and i.verified=true
    and i.il = h.il and (i.ilce is null or i.ilce = h.ilce)
  where me.id = v_uid and me.verified = true
  order by (i.ilce is not null) desc, i.id
  limit 1;
  if v_inst is null then raise exception 'Mahalleniz için yetkili bir belediye/muhtar hesabı bulunamadı.'; end if;
  insert into public.municipal_complaints(author_id, institution_id, hood_id, title, body, category)
  values (v_uid, v_inst, v_hood, v_title, v_body, v_cat) returning id into v_id;
  return v_id;
end;
$$;
revoke all on function public.create_municipal_complaint(text,text,text) from public, anon;
grant execute on function public.create_municipal_complaint(text,text,text) to authenticated;

create or replace function public.my_complaints()
returns jsonb language plpgsql stable security definer set search_path to 'public'
as $$
declare v_uid uuid := auth.uid(); v jsonb;
begin
  if v_uid is null then return '[]'::jsonb; end if;
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', c.id, 'title', c.title, 'body', c.body, 'category', c.category, 'status', c.status,
    'institution_name', i.name, 'institution_id', c.institution_id,
    'institution_note', c.institution_note, 'created_at', c.created_at, 'updated_at', c.updated_at
  ) order by c.created_at desc), '[]'::jsonb) into v
  from public.municipal_complaints c join public.institutions i on i.id = c.institution_id
  where c.author_id = v_uid;
  return v;
end;
$$;
revoke all on function public.my_complaints() from public, anon;
grant execute on function public.my_complaints() to authenticated;

create or replace function public.institution_complaints()
returns jsonb language plpgsql stable security definer set search_path to 'public'
as $$
declare v_uid uuid := auth.uid(); v_inst uuid; v jsonb;
begin
  if v_uid is null then return '[]'::jsonb; end if;
  select i.id into v_inst from public.institutions i where i.status='active' and (
    i.owner_id = v_uid or exists (select 1 from public.institution_members m where m.institution_id=i.id and m.profile_id=v_uid and m.status='active')
  ) limit 1;
  if v_inst is null then return '[]'::jsonb; end if;
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', c.id, 'title', c.title, 'body', c.body, 'category', c.category, 'status', c.status,
    'institution_note', c.institution_note, 'created_at', c.created_at, 'updated_at', c.updated_at,
    'author_display', p.display_name, 'author_no', p.user_no
  ) order by c.created_at desc), '[]'::jsonb) into v
  from public.municipal_complaints c
  join public.profiles p on p.id = c.author_id
  where c.institution_id = v_inst;
  return v;
end;
$$;
revoke all on function public.institution_complaints() from public, anon;
grant execute on function public.institution_complaints() to authenticated;

create or replace function public.update_complaint_status(p_id uuid, p_status text, p_note text default '')
returns void language plpgsql security definer set search_path to 'public'
as $$
declare v_uid uuid := auth.uid(); v_inst uuid; v_status text := lower(trim(coalesce(p_status,'')));
begin
  if v_uid is null then raise exception 'Giriş gerekli.'; end if;
  if v_status not in ('open','in_progress','resolved','closed') then raise exception 'Geçersiz durum.'; end if;
  select c.institution_id into v_inst from public.municipal_complaints c where c.id = p_id;
  if v_inst is null then raise exception 'Talep bulunamadı.'; end if;
  if not exists (select 1 from public.institutions i where i.id = v_inst and i.owner_id = v_uid
    union all select 1 from public.institution_members m where m.institution_id = v_inst and m.profile_id = v_uid and m.status='active') then
    raise exception 'Bu talep için yetkiniz yok.';
  end if;
  update public.municipal_complaints set status = v_status, institution_note = nullif(trim(coalesce(p_note,'')),''), updated_at = now() where id = p_id;
end;
$$;
revoke all on function public.update_complaint_status(uuid,text,text) from public, anon;
grant execute on function public.update_complaint_status(uuid,text,text) to authenticated;