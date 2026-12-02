-- İşletme/kurum profil fotoğrafları ve işletme sitesi linkleri
begin;

alter table public.businesses add column if not exists avatar_url text;
alter table public.institutions add column if not exists avatar_url text;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('profile-media', 'profile-media', true, 2097152,
        array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
  set public = true,
      file_size_limit = 2097152,
      allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp'];

drop policy if exists profile_media_insert on storage.objects;
create policy profile_media_insert on storage.objects
for insert to authenticated
with check (
  bucket_id = 'profile-media'
  and (storage.foldername(name))[1] = auth.uid()::text
);

drop policy if exists profile_media_delete on storage.objects;
create policy profile_media_delete on storage.objects
for delete to authenticated
using (
  bucket_id = 'profile-media'
  and (storage.foldername(name))[1] = auth.uid()::text
);

create or replace function public.set_business_avatar(p_business_id uuid, p_avatar_url text)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then raise exception 'Giriş gerekli.'; end if;
  if not public.is_business_manager(p_business_id) then
    raise exception 'Bu işletme için yetkin yok.';
  end if;
  update public.businesses
    set avatar_url = nullif(trim(coalesce(p_avatar_url, '')), '')
    where id = p_business_id;
end;
$$;
grant execute on function public.set_business_avatar(uuid, text) to authenticated;

create or replace function public.set_institution_avatar(p_institution_id uuid, p_avatar_url text)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then raise exception 'Giriş gerekli.'; end if;
  if not public.is_institution_member(p_institution_id) then
    raise exception 'Bu kurum için yetkin yok.';
  end if;
  update public.institutions
    set avatar_url = nullif(trim(coalesce(p_avatar_url, '')), '')
    where id = p_institution_id;
end;
$$;
grant execute on function public.set_institution_avatar(uuid, text) to authenticated;

-- Yayınlanmış işletme siteleri, işletme dizininden link olarak okunabilsin.
drop policy if exists business_sites_public_read on public.business_sites;
create policy business_sites_public_read on public.business_sites
for select to anon, authenticated
using (
  published = true
  and exists (
    select 1 from public.businesses b
    where b.id = business_sites.business_id and b.status = 'active'
  )
);

drop function if exists public.public_business_site(text);
create or replace function public.public_business_site(p_slug text)
returns table (
  business_name text,
  kind text,
  headline text,
  description text,
  services text,
  address text,
  hours text,
  phone text,
  whatsapp text,
  cover_url text,
  gallery jsonb,
  business_avatar text,
  updated_at timestamptz
)
language sql
stable
security definer
set search_path = public
as $$
  select b.name, b.kind, s.headline, s.description, s.services, s.address, s.hours, s.phone, s.whatsapp,
         s.cover_url, s.gallery, b.avatar_url, s.updated_at
  from public.business_sites s
  join public.businesses b on b.id = s.business_id
  where s.slug = lower(trim(coalesce(p_slug, '')))
    and s.published = true
    and b.status = 'active'
  limit 1;
$$;
grant execute on function public.public_business_site(text) to anon, authenticated;

commit;
