-- 048: İşletme modülleri "Ürün ve fiyat listesi" (satis) ve "Promosyon" (promosyon)
-- Şimdilik ücretsiz; ücretli geçiş 039'daki modules.paid_from / business_modules.plan ile açılır (business_module_entitled).
-- Sakinler arası değil: yalnızca işletme kendi vitrinini yönetir. Sipariş/ödeme YOK, yalnızca katalog ve duyuru.
-- Rollback: drop function business_product_save, business_product_delete, business_products_list, business_promo_save,
--           business_promo_delete, business_promos_list, public_business_catalog; drop table business_products, business_promos;
--           delete from business_modules where module_id in ('satis','promosyon'); delete from modules where id in ('satis','promosyon');

insert into public.modules (id, name, description, status, free)
values
  ('satis', 'Ürün ve fiyat listesi', 'Ürün ve hizmetlerini fiyatlarıyla tek sayfa sitende göster.', 'active', true),
  ('promosyon', 'Promosyon ve kampanya', 'Süreli indirim ve kampanyalarını vitrininde yayınla.', 'active', true)
on conflict (id) do nothing;

create table if not exists public.business_products (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  name text not null check (char_length(name) between 2 and 120),
  description text check (description is null or char_length(description) <= 500),
  price_cents integer check (price_cents is null or (price_cents >= 0 and price_cents <= 100000000)),
  available boolean not null default true,
  created_at timestamptz not null default now()
);
create index if not exists business_products_biz_idx on public.business_products (business_id, created_at);
alter table public.business_products enable row level security;
revoke all on public.business_products from anon, authenticated;

create table if not exists public.business_promos (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  title text not null check (char_length(title) between 2 and 120),
  description text check (description is null or char_length(description) <= 500),
  valid_until date,
  active boolean not null default true,
  created_at timestamptz not null default now()
);
create index if not exists business_promos_biz_idx on public.business_promos (business_id, created_at);
alter table public.business_promos enable row level security;
revoke all on public.business_promos from anon, authenticated;

create or replace function public.business_product_save(p_business_id uuid, p_id uuid, p_name text, p_description text, p_price numeric, p_available boolean)
returns uuid language plpgsql security definer set search_path to 'public' as $$
declare v_id uuid; v_cents integer := case when p_price is null then null else round(p_price * 100)::integer end;
begin
  if auth.uid() is null or not public.is_business_manager(p_business_id) then raise exception 'Bu işletmeyi yönetme yetkin yok.'; end if;
  if not public.business_module_entitled(p_business_id, 'satis') then raise exception 'Ürün listesi modülü bu işletmede aktif değil.'; end if;
  if char_length(trim(coalesce(p_name,''))) < 2 then raise exception 'Ürün adı gerekli.'; end if;
  if v_cents is not null and (v_cents < 0 or v_cents > 100000000) then raise exception 'Fiyat geçersiz.'; end if;
  if p_id is null then
    if (select count(*) from public.business_products where business_id = p_business_id) >= 100 then raise exception 'En fazla 100 ürün eklenebilir.'; end if;
    insert into public.business_products (business_id, name, description, price_cents, available)
    values (p_business_id, left(trim(p_name),120), left(nullif(trim(coalesce(p_description,'')),''),500), v_cents, coalesce(p_available, true))
    returning id into v_id;
  else
    update public.business_products set name = left(trim(p_name),120), description = left(nullif(trim(coalesce(p_description,'')),''),500), price_cents = v_cents, available = coalesce(p_available, true)
    where id = p_id and business_id = p_business_id returning id into v_id;
    if v_id is null then raise exception 'Ürün bulunamadı.'; end if;
  end if;
  return v_id;
end $$;

create or replace function public.business_product_delete(p_id uuid)
returns void language plpgsql security definer set search_path to 'public' as $$
declare v_biz uuid;
begin
  select business_id into v_biz from public.business_products where id = p_id;
  if v_biz is null or auth.uid() is null or not public.is_business_manager(v_biz) then raise exception 'Ürün silinemedi.'; end if;
  delete from public.business_products where id = p_id;
end $$;

create or replace function public.business_products_list(p_business_id uuid)
returns table(id uuid, name text, description text, price_cents integer, available boolean)
language plpgsql stable security definer set search_path to 'public' as $$
begin
  if auth.uid() is null or not public.is_business_manager(p_business_id) then raise exception 'Bu işletmeyi yönetme yetkin yok.'; end if;
  return query select p.id, p.name, p.description, p.price_cents, p.available from public.business_products p where p.business_id = p_business_id order by p.created_at;
end $$;

create or replace function public.business_promo_save(p_business_id uuid, p_id uuid, p_title text, p_description text, p_valid_until date, p_active boolean)
returns uuid language plpgsql security definer set search_path to 'public' as $$
declare v_id uuid;
begin
  if auth.uid() is null or not public.is_business_manager(p_business_id) then raise exception 'Bu işletmeyi yönetme yetkin yok.'; end if;
  if not public.business_module_entitled(p_business_id, 'promosyon') then raise exception 'Promosyon modülü bu işletmede aktif değil.'; end if;
  if char_length(trim(coalesce(p_title,''))) < 2 then raise exception 'Kampanya başlığı gerekli.'; end if;
  if p_id is null then
    if (select count(*) from public.business_promos where business_id = p_business_id) >= 30 then raise exception 'En fazla 30 kampanya eklenebilir.'; end if;
    insert into public.business_promos (business_id, title, description, valid_until, active)
    values (p_business_id, left(trim(p_title),120), left(nullif(trim(coalesce(p_description,'')),''),500), p_valid_until, coalesce(p_active, true))
    returning id into v_id;
  else
    update public.business_promos set title = left(trim(p_title),120), description = left(nullif(trim(coalesce(p_description,'')),''),500), valid_until = p_valid_until, active = coalesce(p_active, true)
    where id = p_id and business_id = p_business_id returning id into v_id;
    if v_id is null then raise exception 'Kampanya bulunamadı.'; end if;
  end if;
  return v_id;
end $$;

create or replace function public.business_promo_delete(p_id uuid)
returns void language plpgsql security definer set search_path to 'public' as $$
declare v_biz uuid;
begin
  select business_id into v_biz from public.business_promos where id = p_id;
  if v_biz is null or auth.uid() is null or not public.is_business_manager(v_biz) then raise exception 'Kampanya silinemedi.'; end if;
  delete from public.business_promos where id = p_id;
end $$;

create or replace function public.business_promos_list(p_business_id uuid)
returns table(id uuid, title text, description text, valid_until date, active boolean)
language plpgsql stable security definer set search_path to 'public' as $$
begin
  if auth.uid() is null or not public.is_business_manager(p_business_id) then raise exception 'Bu işletmeyi yönetme yetkin yok.'; end if;
  return query select p.id, p.title, p.description, p.valid_until, p.active from public.business_promos p where p.business_id = p_business_id order by p.created_at desc;
end $$;

-- Herkese açık: yalnızca yayınlanmış sitesi olan, aktif işletmenin; modül yetkisi (entitled) varsa.
create or replace function public.public_business_catalog(p_slug text)
returns jsonb language sql stable security definer set search_path to 'public' as $$
  select jsonb_build_object(
    'products', case when public.business_module_entitled(b.id, 'satis') then coalesce((
      select jsonb_agg(jsonb_build_object('name', p.name, 'description', p.description, 'price_cents', p.price_cents, 'available', p.available) order by p.created_at)
      from public.business_products p where p.business_id = b.id), '[]'::jsonb) else '[]'::jsonb end,
    'promos', case when public.business_module_entitled(b.id, 'promosyon') then coalesce((
      select jsonb_agg(jsonb_build_object('title', q.title, 'description', q.description, 'valid_until', q.valid_until) order by q.created_at desc)
      from public.business_promos q where q.business_id = b.id and q.active and (q.valid_until is null or q.valid_until >= current_date)), '[]'::jsonb) else '[]'::jsonb end
  )
  from public.business_sites s join public.businesses b on b.id = s.business_id
  where s.slug = lower(trim(coalesce(p_slug, ''))) and s.published = true and b.status = 'active'
  limit 1;
$$;

revoke all on function public.business_product_save(uuid,uuid,text,text,numeric,boolean), public.business_product_delete(uuid), public.business_products_list(uuid),
  public.business_promo_save(uuid,uuid,text,text,date,boolean), public.business_promo_delete(uuid), public.business_promos_list(uuid), public.public_business_catalog(text) from public, anon;
grant execute on function public.business_product_save(uuid,uuid,text,text,numeric,boolean), public.business_product_delete(uuid), public.business_products_list(uuid),
  public.business_promo_save(uuid,uuid,text,text,date,boolean), public.business_promo_delete(uuid), public.business_promos_list(uuid) to authenticated;
grant execute on function public.public_business_catalog(text) to anon, authenticated;
