create table if not exists public.business_plans (
  code text primary key,
  name text not null,
  price_monthly_cents integer not null default 0,
  features jsonb not null default '[]'::jsonb,
  max_products integer,
  max_promos integer,
  active boolean not null default true
);
alter table public.business_plans enable row level security;
insert into public.business_plans(code, name, price_monthly_cents, features, max_products, max_promos) values
  ('ucretsiz', 'Ücretsiz', 0, '["Mahalle vitrini","Ürün ve fiyat listesi","Kampanyalar","Sınırsız modül"]'::jsonb, null, null),
  ('pro', 'İşletme Pro', 19900, '["Öne çıkan işletme","Gelişmiş vitrin","Duyuru önceliği"]'::jsonb, null, null)
on conflict (code) do nothing;

create table if not exists public.business_subscriptions (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  plan_code text not null references public.business_plans(code),
  status text not null default 'active' check (status in ('active','past_due','cancelled')),
  started_at timestamptz not null default now(),
  ends_at timestamptz,
  created_at timestamptz not null default now()
);
alter table public.business_subscriptions enable row level security;
create unique index if not exists business_active_subscription_idx on public.business_subscriptions(business_id) where status = 'active';

create or replace function public.business_plan_summary(p_business_id uuid)
returns jsonb language plpgsql stable security definer set search_path to 'public'
as $$
declare
  v_uid uuid := auth.uid();
  v_authorized boolean := false;
  v_plan public.business_plans%rowtype;
  v_sub public.business_subscriptions%rowtype;
  v_products integer := 0;
  v_promos integer := 0;
begin
  if v_uid is null then return null; end if;
  select exists(select 1 from public.businesses b where b.id = p_business_id and (
    b.owner_id = v_uid or exists (select 1 from public.business_members m where m.business_id=b.id and m.profile_id=v_uid and m.status='active')
  )) into v_authorized;
  if not v_authorized then raise exception 'Bu işletme için yetkiniz yok.'; end if;
  select * into v_sub from public.business_subscriptions where business_id=p_business_id and status='active' order by created_at desc limit 1;
  if v_sub.id is null then select * into v_plan from public.business_plans where code='ucretsiz';
  else select * into v_plan from public.business_plans where code=v_sub.plan_code; end if;
  select count(*)::int into v_products from public.business_products where business_id=p_business_id;
  select count(*)::int into v_promos from public.business_promos where business_id=p_business_id;
  return jsonb_build_object('plan_code', v_plan.code, 'plan_name', v_plan.name, 'price_monthly_cents', v_plan.price_monthly_cents,
    'features', coalesce(v_plan.features,'[]'::jsonb), 'status', coalesce(v_sub.status,'active'),
    'started_at', v_sub.started_at, 'ends_at', v_sub.ends_at,
    'usage', jsonb_build_object('products', v_products, 'promos', v_promos, 'modules', (select count(*) from public.business_modules where business_id=p_business_id)));
end;
$$;
revoke all on function public.business_plan_summary(uuid) from public, anon;
grant execute on function public.business_plan_summary(uuid) to authenticated;