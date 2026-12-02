-- Belediye ve muhtar hesapları: sakin girişinden sonra resmî hesap başvurusu
begin;

create table if not exists public.institutions (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('belediye', 'muhtar')),
  name text not null,
  il text not null,
  ilce text not null,
  hood_id bigint references public.hoods(id) on delete set null,
  owner_id uuid not null references public.profiles(id) on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'active', 'suspended', 'closed')),
  verified boolean not null default false,
  applied_at timestamptz not null default now(),
  reviewed_at timestamptz,
  review_note text
);

create table if not exists public.institution_documents (
  id uuid primary key default gen_random_uuid(),
  institution_id uuid not null references public.institutions(id) on delete cascade,
  kind text not null default 'yetki_belgesi'
    check (kind in ('yetki_belgesi', 'muhur', 'diger')),
  storage_path text not null,
  uploaded_by uuid not null references public.profiles(id) on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  created_at timestamptz not null default now(),
  unique (institution_id, kind)
);

create table if not exists public.institution_members (
  institution_id uuid not null references public.institutions(id) on delete cascade,
  profile_id uuid not null references public.profiles(id) on delete cascade,
  role text not null default 'sahip' check (role in ('sahip', 'yonetici', 'personel')),
  status text not null default 'active' check (status in ('active', 'passive')),
  created_at timestamptz not null default now(),
  primary key (institution_id, profile_id)
);

alter table public.institutions enable row level security;
alter table public.institution_documents enable row level security;
alter table public.institution_members enable row level security;

create or replace function public.is_institution_member(p_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.institution_members m
    where m.institution_id = p_id and m.profile_id = auth.uid() and m.status = 'active'
  );
$$;
grant execute on function public.is_institution_member(uuid) to authenticated;

drop policy if exists institutions_read on public.institutions;
create policy institutions_read on public.institutions for select to authenticated
using (status = 'active' or owner_id = auth.uid() or public.is_institution_member(id) or public.is_admin());

drop policy if exists institution_documents_read on public.institution_documents;
create policy institution_documents_read on public.institution_documents for select to authenticated
using (public.is_institution_member(institution_id) or public.is_admin());

drop policy if exists institution_members_read on public.institution_members;
create policy institution_members_read on public.institution_members for select to authenticated
using (profile_id = auth.uid() or public.is_institution_member(institution_id) or public.is_admin());

create or replace function public.apply_institution(
  p_kind text,
  p_name text,
  p_document_path text
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_hood record;
  v_kind text := trim(coalesce(p_kind, ''));
  v_name text := trim(coalesce(p_name, ''));
  v_path text := trim(coalesce(p_document_path, ''));
  v_id uuid;
begin
  if v_uid is null then raise exception 'Giriş gerekli.'; end if;
  if not public.has_accepted_terms() then
    raise exception 'KVKK ve kullanım koşulları onayı gerekli.';
  end if;
  if v_kind not in ('belediye', 'muhtar') then
    raise exception 'Geçersiz kurum türü.';
  end if;
  if v_path = '' or v_path not like v_uid::text || '/%' then
    raise exception 'Yetki belgesi yüklenmeli.';
  end if;

  select h.id, h.il, h.ilce, h.name into v_hood
  from public.profiles p
  join public.hoods h on h.id = p.active_hood_id
  where p.id = v_uid
    and p.deleted_at is null
    and p.role in ('sakin', 'admin')
    and public.is_hood_member(h.id);

  if v_hood.id is null then
    raise exception 'Önce mahalle sakini olarak kaydını tamamlamalısın.';
  end if;

  if length(v_name) < 2 or length(v_name) > 120 then
    raise exception 'Kurum adı 2–120 karakter olmalı.';
  end if;

  if exists (
    select 1 from public.institutions i
    where i.owner_id = v_uid and i.kind = v_kind and i.status = 'pending'
  ) then
    raise exception 'Zaten incelenen bir başvurun var.';
  end if;

  insert into public.institutions
    (kind, name, il, ilce, hood_id, owner_id, status, verified, applied_at)
  values
    (v_kind, v_name, v_hood.il, v_hood.ilce,
     case when v_kind = 'muhtar' then v_hood.id else null end,
     v_uid, 'pending', false, now())
  returning id into v_id;

  insert into public.institution_members (institution_id, profile_id, role, status)
  values (v_id, v_uid, 'sahip', 'active');

  insert into public.institution_documents (institution_id, kind, storage_path, uploaded_by, status)
  values (v_id, 'yetki_belgesi', v_path, v_uid, 'pending');

  return v_id;
end;
$$;
grant execute on function public.apply_institution(text, text, text) to authenticated;

create or replace function public.review_institution(
  p_institution_id uuid,
  p_approved boolean,
  p_note text default ''
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_admin() then
    raise exception 'Bu işlem için platform yöneticisi yetkisi gerekli.';
  end if;

  update public.institutions
     set status = case when p_approved then 'active' else 'closed' end,
         verified = p_approved,
         reviewed_at = now(),
         review_note = nullif(trim(coalesce(p_note, '')), '')
   where id = p_institution_id and status = 'pending';

  if not found then
    raise exception 'Bekleyen kurum başvurusu bulunamadı.';
  end if;

  update public.institution_documents
     set status = case when p_approved then 'approved' else 'rejected' end
   where institution_id = p_institution_id;
end;
$$;
grant execute on function public.review_institution(uuid, boolean, text) to authenticated;

create or replace function public.admin_pending_institutions()
returns table (
  institution_id uuid,
  kind text,
  name text,
  il text,
  ilce text,
  hood_name text,
  applied_at timestamptz,
  owner_display text,
  owner_no text,
  document_path text
)
language sql
stable
security definer
set search_path = public
as $$
  select i.id, i.kind, i.name, i.il, i.ilce, h.name,
         i.applied_at, p.display_name, p.user_no, d.storage_path
  from public.institutions i
  join public.profiles p on p.id = i.owner_id
  left join public.hoods h on h.id = i.hood_id
  left join public.institution_documents d
    on d.institution_id = i.id and d.kind = 'yetki_belgesi'
  where i.status = 'pending' and public.is_admin()
  order by i.applied_at asc;
$$;
grant execute on function public.admin_pending_institutions() to authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'institution-documents', 'institution-documents', false, 5242880,
  array['image/jpeg', 'image/png', 'application/pdf']
)
on conflict (id) do update
  set public = false,
      file_size_limit = 5242880,
      allowed_mime_types = array['image/jpeg', 'image/png', 'application/pdf'];

drop policy if exists institution_docs_storage_insert on storage.objects;
create policy institution_docs_storage_insert on storage.objects
for insert to authenticated
with check (
  bucket_id = 'institution-documents'
  and (storage.foldername(name))[1] = auth.uid()::text
);

drop policy if exists institution_docs_storage_read on storage.objects;
create policy institution_docs_storage_read on storage.objects
for select to authenticated
using (
  bucket_id = 'institution-documents'
  and (
    (storage.foldername(name))[1] = auth.uid()::text
    or public.is_admin()
  )
);

commit;
