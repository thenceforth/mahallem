-- İşletme web sitesi: kapak ve galeri fotoğrafları
begin;

alter table public.business_sites
  add column if not exists cover_url text,
  add column if not exists gallery jsonb not null default '[]'::jsonb;

drop function if exists public.save_business_site(uuid, text, text, text, text, text, text, text, text, boolean);

create or replace function public.save_business_site(
  p_business_id uuid,
  p_slug text,
  p_headline text,
  p_description text,
  p_services text,
  p_address text,
  p_hours text,
  p_phone text,
  p_whatsapp text,
  p_published boolean,
  p_cover_url text,
  p_gallery jsonb
)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_slug text := lower(trim(coalesce(p_slug, '')));
  v_gallery jsonb := coalesce(p_gallery, '[]'::jsonb);
begin
  if auth.uid() is null then raise exception 'Giriş gerekli.'; end if;
  if not public.is_business_manager(p_business_id) then
    raise exception 'Bu işletme için yetkin yok.';
  end if;
  if not exists (select 1 from public.businesses b where b.id = p_business_id and b.status = 'active') then
    raise exception 'İşletme henüz yayında değil.';
  end if;
  if not exists (select 1 from public.business_modules bm where bm.business_id = p_business_id and bm.module_id = 'sayfa') then
    raise exception 'Tek sayfa web sitesi modülü açık değil.';
  end if;
  if v_slug = '' or v_slug !~ '^[a-z0-9]+(?:-[a-z0-9]+)*$' or char_length(v_slug) < 3 or char_length(v_slug) > 80 then
    raise exception 'Site adresi 3–80 karakter olmalı; sadece küçük harf, rakam ve tire kullan.';
  end if;
  if length(trim(coalesce(p_headline, ''))) < 2 then
    raise exception 'Site başlığı en az 2 karakter olmalı.';
  end if;
  if jsonb_typeof(v_gallery) <> 'array' or jsonb_array_length(v_gallery) > 12 then
    raise exception 'Galeri en fazla 12 fotoğraf içerebilir.';
  end if;

  insert into public.business_sites
    (business_id, slug, headline, description, services, address, hours, phone, whatsapp, published, cover_url, gallery, updated_at)
  values
    (p_business_id, v_slug, trim(p_headline), nullif(trim(coalesce(p_description, '')), ''),
     nullif(trim(coalesce(p_services, '')), ''), nullif(trim(coalesce(p_address, '')), ''),
     nullif(trim(coalesce(p_hours, '')), ''), nullif(trim(coalesce(p_phone, '')), ''),
     nullif(trim(coalesce(p_whatsapp, '')), ''), coalesce(p_published, false),
     nullif(trim(coalesce(p_cover_url, '')), ''), v_gallery, now())
  on conflict (business_id) do update
    set slug = excluded.slug,
        headline = excluded.headline,
        description = excluded.description,
        services = excluded.services,
        address = excluded.address,
        hours = excluded.hours,
        phone = excluded.phone,
        whatsapp = excluded.whatsapp,
        published = excluded.published,
        cover_url = excluded.cover_url,
        gallery = excluded.gallery,
        updated_at = now();

  return v_slug;
end;
$$;
grant execute on function public.save_business_site(uuid, text, text, text, text, text, text, text, text, boolean, text, jsonb) to authenticated;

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
  updated_at timestamptz
)
language sql
stable
security definer
set search_path = public
as $$
  select b.name, b.kind, s.headline, s.description, s.services, s.address, s.hours, s.phone, s.whatsapp,
         s.cover_url, s.gallery, s.updated_at
  from public.business_sites s
  join public.businesses b on b.id = s.business_id
  where s.slug = lower(trim(coalesce(p_slug, '')))
    and s.published = true
    and b.status = 'active'
  limit 1;
$$;
grant execute on function public.public_business_site(text) to anon, authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('business-site-media', 'business-site-media', true, 5242880,
        array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
  set public = true,
      file_size_limit = 5242880,
      allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp'];

drop policy if exists business_site_media_insert on storage.objects;
create policy business_site_media_insert on storage.objects
for insert to authenticated
with check (
  bucket_id = 'business-site-media'
  and (storage.foldername(name))[1] = auth.uid()::text
);

drop policy if exists business_site_media_delete on storage.objects;
create policy business_site_media_delete on storage.objects
for delete to authenticated
using (
  bucket_id = 'business-site-media'
  and (storage.foldername(name))[1] = auth.uid()::text
);

commit;
