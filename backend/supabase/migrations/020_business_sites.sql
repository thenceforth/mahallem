-- İşletme tek sayfa web sitesi ve herkese açık vitrin
begin;

create table if not exists public.business_sites (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null unique references public.businesses(id) on delete cascade,
  slug text not null unique check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$' and char_length(slug) between 3 and 80),
  headline text,
  description text,
  services text,
  address text,
  hours text,
  phone text,
  whatsapp text,
  published boolean not null default false,
  updated_at timestamptz not null default now()
);

alter table public.business_sites enable row level security;

drop policy if exists business_sites_read on public.business_sites;
create policy business_sites_read on public.business_sites
for select to authenticated
using (public.is_business_manager(business_id));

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
  p_published boolean
)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_slug text := lower(trim(coalesce(p_slug, '')));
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

  insert into public.business_sites
    (business_id, slug, headline, description, services, address, hours, phone, whatsapp, published, updated_at)
  values
    (p_business_id, v_slug, trim(p_headline), nullif(trim(coalesce(p_description, '')), ''),
     nullif(trim(coalesce(p_services, '')), ''), nullif(trim(coalesce(p_address, '')), ''),
     nullif(trim(coalesce(p_hours, '')), ''), nullif(trim(coalesce(p_phone, '')), ''),
     nullif(trim(coalesce(p_whatsapp, '')), ''), coalesce(p_published, false), now())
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
        updated_at = now();

  return v_slug;
end;
$$;
grant execute on function public.save_business_site(uuid, text, text, text, text, text, text, text, text, boolean) to authenticated;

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
  updated_at timestamptz
)
language sql
stable
security definer
set search_path = public
as $$
  select b.name, b.kind, s.headline, s.description, s.services, s.address, s.hours, s.phone, s.whatsapp, s.updated_at
  from public.business_sites s
  join public.businesses b on b.id = s.business_id
  where s.slug = lower(trim(coalesce(p_slug, '')))
    and s.published = true
    and b.status = 'active'
  limit 1;
$$;
grant execute on function public.public_business_site(text) to anon, authenticated;

commit;
