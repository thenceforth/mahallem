-- İşletme açılışı: sakin hesabı + vergi levhası belgesi + inceleme durumu
begin;

alter table public.businesses
  add column if not exists applied_at timestamptz,
  add column if not exists reviewed_at timestamptz,
  add column if not exists review_note text;

-- Belge yolları herkese açık businesses tablosunda tutulmaz.
create table if not exists public.business_documents (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  kind text not null default 'vergi_levhasi'
    check (kind in ('vergi_levhasi', 'ticaret_sicil', 'diger')),
  storage_path text not null,
  uploaded_by uuid not null references public.profiles(id) on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  created_at timestamptz not null default now(),
  unique (business_id, kind)
);

alter table public.business_documents enable row level security;

-- Belgeyi yalnızca işletme yöneticileri görebilir; yazma RPC ile.
drop policy if exists business_documents_read on public.business_documents;
create policy business_documents_read on public.business_documents for select to authenticated
using (public.is_business_manager(business_id));

-- İşletme satırındaki kritik alanları istemci değiştiremez.
create or replace function public.guard_business()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is not null then
    new.id := old.id;
    new.hood_id := old.hood_id;
    new.owner_id := old.owner_id;
    new.status := old.status;
    new.verified := old.verified;
    new.applied_at := old.applied_at;
    new.reviewed_at := old.reviewed_at;
    new.review_note := old.review_note;
  end if;
  return new;
end;
$$;

drop trigger if exists businesses_guard on public.businesses;
create trigger businesses_guard
before update on public.businesses
for each row execute function public.guard_business();

-- Başvuru: sakin + onay + aktif mahalle + belge yolu doğrulaması.
create or replace function public.apply_business(
  p_name text,
  p_kind text,
  p_address text,
  p_document_path text
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_hood bigint;
  v_business uuid;
  v_name text := trim(coalesce(p_name, ''));
  v_kind text := trim(coalesce(p_kind, ''));
  v_address text := nullif(trim(coalesce(p_address, '')), '');
  v_path text := trim(coalesce(p_document_path, ''));
begin
  if v_uid is null then
    raise exception 'Giriş gerekli.';
  end if;
  if not public.has_accepted_terms() then
    raise exception 'KVKK ve kullanım koşulları onayı gerekli.';
  end if;
  if length(v_name) < 2 or length(v_name) > 80 then
    raise exception 'İşletme adı 2–80 karakter olmalı.';
  end if;
  if length(v_kind) < 2 or length(v_kind) > 40 then
    raise exception 'İşletme türü gerekli.';
  end if;
  if v_path = '' or v_path not like v_uid::text || '/%' then
    raise exception 'Geçerli bir vergi levhası belgesi yüklenmeli.';
  end if;

  select p.active_hood_id into v_hood
  from public.profiles p
  where p.id = v_uid and p.deleted_at is null and p.role = 'sakin';

  if v_hood is null or not public.is_hood_member(v_hood) then
    raise exception 'Önce mahalle sakini olarak kaydını tamamlamalısın.';
  end if;

  -- Aynı sahibin bekleyen başvurusu varken yenisini engelle.
  if exists (
    select 1
    from public.businesses b
    join public.business_members bm on bm.business_id = b.id
    where bm.profile_id = v_uid and bm.role = 'sahip' and bm.status = 'active'
      and b.status = 'pending'
  ) then
    raise exception 'Zaten incelenen bir işletme başvurun var.';
  end if;

  insert into public.businesses
    (hood_id, owner_id, name, kind, address_public, status, verified, applied_at)
  values
    (v_hood, v_uid, v_name, v_kind, v_address, 'pending', false, now())
  returning id into v_business;

  insert into public.business_members
    (business_id, profile_id, role, status, invited_by)
  values
    (v_business, v_uid, 'sahip', 'active', v_uid);

  insert into public.business_documents
    (business_id, kind, storage_path, uploaded_by, status)
  values
    (v_business, 'vergi_levhasi', v_path, v_uid, 'pending');

  return v_business;
end;
$$;

grant execute on function public.apply_business(text, text, text, text) to authenticated;

-- Platform yöneticisi incelemesi için RPC (admin rolü gerekir).
create or replace function public.review_business(
  p_business_id uuid,
  p_approved boolean,
  p_note text default ''
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_admin boolean;
begin
  select exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.role = 'admin' and p.deleted_at is null
  ) into v_admin;
  if not v_admin then
    raise exception 'Bu işlem için platform yöneticisi yetkisi gerekli.';
  end if;

  update public.businesses
     set status = case when p_approved then 'active' else 'closed' end,
         verified = p_approved,
         reviewed_at = now(),
         review_note = nullif(trim(coalesce(p_note, '')), '')
   where id = p_business_id and status = 'pending';

  if not found then
    raise exception 'Bekleyen işletme başvurusu bulunamadı.';
  end if;

  update public.business_documents
     set status = case when p_approved then 'approved' else 'rejected' end
   where business_id = p_business_id;
end;
$$;

grant execute on function public.review_business(uuid, boolean, text) to authenticated;

-- Özel belge kovası (public değil).
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'business-documents', 'business-documents', false, 5242880,
  array['image/jpeg', 'image/png', 'application/pdf']
)
on conflict (id) do update
  set public = false,
      file_size_limit = 5242880,
      allowed_mime_types = array['image/jpeg', 'image/png', 'application/pdf'];

drop policy if exists business_docs_storage_insert on storage.objects;
create policy business_docs_storage_insert on storage.objects
for insert to authenticated
with check (
  bucket_id = 'business-documents'
  and (storage.foldername(name))[1] = auth.uid()::text
);

drop policy if exists business_docs_storage_read on storage.objects;
create policy business_docs_storage_read on storage.objects
for select to authenticated
using (
  bucket_id = 'business-documents'
  and (
    (storage.foldername(name))[1] = auth.uid()::text
    or exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.role = 'admin'
    )
  )
);

commit;
