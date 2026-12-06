-- 039: Ücretli modül altyapısı (kullanıcıya görünmez, tamamen geriye uyumlu)
-- Amaç: modüller şimdilik ücretsiz kalır; ücret toplamaya başlanınca yalnızca
-- fiyat/plan alanları doldurularak otomatik gelir akışı açılabilsin.
-- Gelir kaynağı yalnızca işletmeler; sakin ve kurumlardan ücret alınmaz.

alter table public.modules
  add column if not exists price_cents integer check (price_cents is null or price_cents >= 0),
  add column if not exists billing_period text not null default 'monthly'
    check (billing_period in ('monthly','yearly','once')),
  add column if not exists trial_days integer not null default 0 check (trial_days >= 0),
  add column if not exists paid_from timestamptz;  -- null = herkese ücretsiz; doluysa bu tarihten sonra ücretli

alter table public.business_modules
  add column if not exists plan text not null default 'free'
    check (plan in ('free','trial','paid','comped')),
  add column if not exists paid_until timestamptz,
  add column if not exists billing_ref text;

comment on column public.modules.paid_from is 'Boşsa modül ücretsiz. Dolu ve geçmişse price_cents kadar ücretlendirilir.';
comment on column public.business_modules.plan is 'free: ücretsiz dönem, trial: deneme, paid: ödenmiş, comped: yönetici hediyesi';

-- Bir işletmenin bir modülü şu an kullanabilir mi? (ücretlendirme açıldığında tek karar noktası)
create or replace function public.business_module_entitled(p_business uuid, p_module text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.business_modules bm
    join public.modules m on m.id = bm.module_id
    where bm.business_id = p_business
      and bm.module_id = p_module
      and bm.disabled_at is null
      and (
        m.paid_from is null or m.paid_from > now()
        or bm.plan in ('comped','trial')
        or (bm.plan = 'paid' and (bm.paid_until is null or bm.paid_until > now()))
      )
  );
$$;

revoke all on function public.business_module_entitled(uuid, text) from public, anon;
grant execute on function public.business_module_entitled(uuid, text) to authenticated;

-- GERİ ALMA:
-- drop function if exists public.business_module_entitled(uuid, text);
-- alter table public.business_modules drop column if exists plan, drop column if exists paid_until, drop column if exists billing_ref;
-- alter table public.modules drop column if exists price_cents, drop column if exists billing_period, drop column if exists trial_days, drop column if exists paid_from;
