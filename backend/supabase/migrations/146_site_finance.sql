-- Site finans / aidat / maliyet kalıpları
begin;

create table if not exists public.site_unit_people (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups(id) on delete cascade,
  building_id uuid not null references public.site_buildings(id) on delete cascade,
  unit_id uuid not null references public.site_units(id) on delete cascade,
  profile_id uuid not null references public.profiles(id) on delete cascade,
  role text not null check (role in ('malik','kiraci','oturan')),
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  ended_at timestamptz,
  ended_by uuid references public.profiles(id) on delete set null,
  note text
);
create index if not exists site_unit_people_group_idx on public.site_unit_people (group_id, building_id, unit_id);
create index if not exists site_unit_people_profile_idx on public.site_unit_people (profile_id) where ended_at is null;
create unique index if not exists site_unit_people_active_uq on public.site_unit_people (unit_id, profile_id) where ended_at is null;
alter table public.site_unit_people enable row level security;
revoke all on public.site_unit_people from anon, authenticated;

create table if not exists public.site_cost_categories (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups(id) on delete cascade,
  name text not null,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);
create unique index if not exists site_cost_categories_name_uq on public.site_cost_categories (group_id, lower(name));
alter table public.site_cost_categories enable row level security;
revoke all on public.site_cost_categories from anon, authenticated;

create table if not exists public.site_payment_accounts (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups(id) on delete cascade,
  label text not null default 'Aidat',
  account_holder text not null,
  bank_name text,
  iban text not null,
  description text,
  is_active boolean not null default true,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists site_payment_accounts_group_idx on public.site_payment_accounts (group_id, is_active);
alter table public.site_payment_accounts enable row level security;
revoke all on public.site_payment_accounts from anon, authenticated;

create table if not exists public.site_cost_templates (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups(id) on delete cascade,
  category_id uuid references public.site_cost_categories(id) on delete set null,
  name text not null,
  description text,
  template_kind text not null default 'unit' check (template_kind in ('unit','expense')),
  scope_type text not null default 'site' check (scope_type in ('site','buildings','units')),
  responsible_role text not null default 'malik' check (responsible_role in ('malik','kiraci')),
  payment_account_id uuid references public.site_payment_accounts(id) on delete set null,
  default_amount numeric(12,2),
  due_day int not null default 10 check (due_day between 1 and 28),
  notify_delay_minutes int not null default 60 check (notify_delay_minutes between 0 and 1440),
  auto_draft boolean not null default false,
  active boolean not null default true,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists site_cost_templates_group_idx on public.site_cost_templates (group_id, active);
alter table public.site_cost_templates enable row level security;
revoke all on public.site_cost_templates from anon, authenticated;

create table if not exists public.site_cost_template_buildings (
  template_id uuid not null references public.site_cost_templates(id) on delete cascade,
  building_id uuid not null references public.site_buildings(id) on delete cascade,
  primary key (template_id, building_id)
);
alter table public.site_cost_template_buildings enable row level security;
revoke all on public.site_cost_template_buildings from anon, authenticated;

create table if not exists public.site_cost_template_units (
  template_id uuid not null references public.site_cost_templates(id) on delete cascade,
  unit_id uuid not null references public.site_units(id) on delete cascade,
  primary key (template_id, unit_id)
);
alter table public.site_cost_template_units enable row level security;
revoke all on public.site_cost_template_units from anon, authenticated;

create table if not exists public.site_cost_runs (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups(id) on delete cascade,
  template_id uuid references public.site_cost_templates(id) on delete set null,
  kind text not null default 'unit' check (kind in ('unit','expense','manual')),
  title text not null,
  details text,
  period date not null,
  total_amount numeric(12,2) not null check (total_amount > 0),
  status text not null default 'approved' check (status in ('draft','approved','cancelled')),
  scope_type text check (scope_type in ('site','buildings','units')),
  responsible_role text check (responsible_role in ('malik','kiraci')),
  payment_account_id uuid references public.site_payment_accounts(id) on delete set null,
  due_date date,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  approved_by uuid references public.profiles(id) on delete set null,
  approved_at timestamptz
);
create unique index if not exists site_cost_runs_template_period_uq on public.site_cost_runs (template_id, period) where template_id is not null;
create index if not exists site_cost_runs_group_period_idx on public.site_cost_runs (group_id, period desc);
alter table public.site_cost_runs enable row level security;
revoke all on public.site_cost_runs from anon, authenticated;

create table if not exists public.site_unit_charges (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups(id) on delete cascade,
  run_id uuid references public.site_cost_runs(id) on delete set null,
  template_id uuid references public.site_cost_templates(id) on delete set null,
  unit_id uuid not null references public.site_units(id) on delete cascade,
  title text not null,
  details text,
  period date not null,
  amount numeric(12,2) not null check (amount > 0),
  due_date date,
  responsible_role text not null check (responsible_role in ('malik','kiraci')),
  responsible_profile_id uuid references public.profiles(id) on delete set null,
  original_responsible_profile_id uuid references public.profiles(id) on delete set null,
  legacy_from_profile_id uuid references public.profiles(id) on delete set null,
  legacy_note text,
  payment_account_id uuid references public.site_payment_accounts(id) on delete set null,
  payment_code text,
  status text not null default 'open' check (status in ('open','partial','paid','waived','cancelled','disputed')),
  paid_amount numeric(12,2) not null default 0 check (paid_amount >= 0),
  paid_at timestamptz,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists site_unit_charges_group_idx on public.site_unit_charges (group_id, period desc, status);
create index if not exists site_unit_charges_unit_idx on public.site_unit_charges (unit_id, period desc);
create index if not exists site_unit_charges_responsible_idx on public.site_unit_charges (responsible_profile_id) where responsible_profile_id is not null;
alter table public.site_unit_charges enable row level security;
revoke all on public.site_unit_charges from anon, authenticated;

create table if not exists public.site_payments (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups(id) on delete cascade,
  charge_id uuid not null references public.site_unit_charges(id) on delete cascade,
  payer_profile_id uuid references public.profiles(id) on delete set null,
  amount numeric(12,2) not null check (amount > 0),
  method text not null default 'iban' check (method in ('iban','nakit','kart','diger')),
  note text,
  receipt_no text,
  status text not null default 'pending' check (status in ('pending','confirmed','rejected')),
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  confirmed_by uuid references public.profiles(id) on delete set null,
  confirmed_at timestamptz,
  rejected_reason text
);
create index if not exists site_payments_group_idx on public.site_payments (group_id, status, created_at desc);
create index if not exists site_payments_charge_idx on public.site_payments (charge_id);
alter table public.site_payments enable row level security;
revoke all on public.site_payments from anon, authenticated;

create table if not exists public.site_charge_transfers (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups(id) on delete cascade,
  charge_id uuid not null references public.site_unit_charges(id) on delete cascade,
  from_profile_id uuid references public.profiles(id) on delete set null,
  to_profile_id uuid not null references public.profiles(id) on delete restrict,
  reason text,
  actor_id uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);
alter table public.site_charge_transfers enable row level security;
revoke all on public.site_charge_transfers from anon, authenticated;

create table if not exists public.site_charge_disputes (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups(id) on delete cascade,
  charge_id uuid not null references public.site_unit_charges(id) on delete cascade,
  raised_by uuid references public.profiles(id) on delete set null,
  reason text not null,
  status text not null default 'open' check (status in ('open','accepted','rejected','cancelled')),
  resolver_id uuid references public.profiles(id) on delete set null,
  resolution text,
  created_at timestamptz not null default now(),
  resolved_at timestamptz
);
create index if not exists site_charge_disputes_group_idx on public.site_charge_disputes (group_id, status);
alter table public.site_charge_disputes enable row level security;
revoke all on public.site_charge_disputes from anon, authenticated;

create table if not exists public.site_charge_events (
  id bigserial primary key,
  group_id uuid not null references public.groups(id) on delete cascade,
  charge_id uuid references public.site_unit_charges(id) on delete cascade,
  actor_id uuid references public.profiles(id) on delete set null,
  action text not null,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists site_charge_events_group_idx on public.site_charge_events (group_id, created_at desc);
alter table public.site_charge_events enable row level security;
revoke all on public.site_charge_events from anon, authenticated;

create table if not exists public.site_charge_views (
  id bigserial primary key,
  group_id uuid not null references public.groups(id) on delete cascade,
  charge_id uuid not null references public.site_unit_charges(id) on delete cascade,
  viewer_id uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists site_charge_views_charge_idx on public.site_charge_views (charge_id, created_at desc);
alter table public.site_charge_views enable row level security;
revoke all on public.site_charge_views from anon, authenticated;

create table if not exists public.site_member_removals (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups(id) on delete cascade,
  profile_id uuid not null references public.profiles(id) on delete cascade,
  removed_by uuid references public.profiles(id) on delete set null,
  removed_at timestamptz not null default now(),
  undo_until timestamptz not null default now() + interval '30 days',
  restored_at timestamptz,
  restored_by uuid references public.profiles(id) on delete set null,
  note text
);
create index if not exists site_member_removals_group_idx on public.site_member_removals (group_id, restored_at, undo_until);
alter table public.site_member_removals enable row level security;
revoke all on public.site_member_removals from anon, authenticated;

create table if not exists public.site_audit_log (
  id bigserial primary key,
  group_id uuid not null references public.groups(id) on delete cascade,
  actor_id uuid references public.profiles(id) on delete set null,
  action text not null,
  target_type text,
  target_id uuid,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists site_audit_log_group_idx on public.site_audit_log (group_id, created_at desc);
alter table public.site_audit_log enable row level security;
revoke all on public.site_audit_log from anon, authenticated;

create table if not exists public.site_notification_outbox (
  id bigserial primary key,
  group_id uuid not null references public.groups(id) on delete cascade,
  recipient_id uuid not null references public.profiles(id) on delete cascade,
  kind text not null default 'group_activity',
  title text not null,
  body text,
  link_view text default 'groups',
  payload jsonb not null default '{}'::jsonb,
  scheduled_at timestamptz not null default now() + interval '60 minutes',
  sent_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists site_notification_outbox_due_idx on public.site_notification_outbox (scheduled_at) where sent_at is null;
create index if not exists site_notification_outbox_group_idx on public.site_notification_outbox (group_id, sent_at);
alter table public.site_notification_outbox enable row level security;
revoke all on public.site_notification_outbox from anon, authenticated;

-- mevcut tek resident_id kayıtlarını geçmişi bozmadan yeni modele taşı
insert into public.site_unit_people (group_id, building_id, unit_id, profile_id, role, note)
select su.group_id, su.building_id, su.id, su.resident_id, 'oturan', 'Eski resident_id kaydından taşındı; malik/kiracı olarak sınıflandırılmalı.'
from public.site_units su
where su.resident_id is not null
  and not exists (
    select 1 from public.site_unit_people p
    where p.unit_id = su.id and p.profile_id = su.resident_id and p.ended_at is null
  );

commit;

-- ---------------------------------------------------------------- yardımcılar
create or replace function public.site_fin_require_manager(p_group_id uuid)
returns void language plpgsql security definer set search_path = public
as $$
begin
  if auth.uid() is null then raise exception 'Giriş gerekli.'; end if;
  perform public.site_require_manager(p_group_id);
end;
$$;

create or replace function public.site_fin_audit(
  p_group_id uuid, p_action text, p_target_type text default null,
  p_target_id uuid default null, p_details jsonb default '{}'::jsonb
) returns void language plpgsql security definer set search_path = public
as $$
begin
  insert into public.site_audit_log (group_id, actor_id, action, target_type, target_id, details)
  values (p_group_id, auth.uid(), p_action, p_target_type, p_target_id, coalesce(p_details, '{}'::jsonb));
end;
$$;

-- ---------------------------------------------------------------- daire sakinleri
create or replace function public.site_fin_people(p_group_id uuid)
returns table(
  unit_id uuid, building_id uuid, building_name text, unit_no text, floor text,
  person_id uuid, profile_id uuid, display_name text, user_no text, role text, person_created_at timestamptz
)
language plpgsql stable security definer set search_path = public
as $$
declare v_manager boolean;
begin
  if auth.uid() is null or (not public.is_group_member(p_group_id) and not public.is_group_manager(p_group_id)) then
    raise exception 'Bu siteyi görmek için grup üyesi olmalısın.';
  end if;
  v_manager := public.is_group_manager(p_group_id);
  return query
    select u.id, u.building_id, b.name, u.unit_no, u.floor,
           p.id, p.profile_id, pr.display_name, pr.user_no, p.role, p.created_at
    from public.site_units u
    join public.site_buildings b on b.id = u.building_id
    left join public.site_unit_people p on p.unit_id = u.id and p.ended_at is null
    left join public.profiles pr on pr.id = p.profile_id and pr.deleted_at is null
    where u.group_id = p_group_id
      and (v_manager or exists (
        select 1 from public.site_unit_people mine
        where mine.unit_id = u.id and mine.profile_id = auth.uid() and mine.ended_at is null
      ))
    order by b.created_at asc, u.unit_no asc,
      case p.role when 'malik' then 0 when 'kiraci' then 1 else 2 end,
      p.created_at asc;
end;
$$;
grant execute on function public.site_fin_people(uuid) to authenticated;

create or replace function public.site_fin_person_add(
  p_unit_id uuid, p_profile_id uuid, p_role text, p_note text default null
) returns uuid language plpgsql security definer set search_path = public
as $$
declare v_group uuid; v_building uuid; v_id uuid;
begin
  if p_role not in ('malik','kiraci','oturan') then raise exception 'Geçersiz daire rolü.'; end if;
  select group_id, building_id into v_group, v_building from public.site_units where id = p_unit_id;
  if v_group is null then raise exception 'Daire bulunamadı.'; end if;
  perform public.site_fin_require_manager(v_group);
  if not exists (select 1 from public.group_members where group_id = v_group and profile_id = p_profile_id and status = 'active') then
    raise exception 'Yalnızca aktif grup üyesi bir daireye atanabilir.';
  end if;
  if exists (select 1 from public.site_unit_people where unit_id = p_unit_id and profile_id = p_profile_id and ended_at is null) then
    raise exception 'Bu kişi zaten bu dairede aktif kayıtlı.';
  end if;
  insert into public.site_unit_people (group_id, building_id, unit_id, profile_id, role, created_by, note)
  values (v_group, v_building, p_unit_id, p_profile_id, p_role, auth.uid(), nullif(trim(coalesce(p_note,'')), ''))
  returning id into v_id;
  perform public.site_fin_audit(v_group, 'unit_person_add', 'unit_people', v_id,
    jsonb_build_object('unit_id', p_unit_id, 'profile_id', p_profile_id, 'role', p_role));
  return v_id;
end;
$$;
grant execute on function public.site_fin_person_add(uuid, uuid, text, text) to authenticated;

create or replace function public.site_fin_person_end(p_person_id uuid, p_reason text default null)
returns void language plpgsql security definer set search_path = public
as $$
declare v_group uuid; v_unit uuid; v_profile uuid;
begin
  select group_id, unit_id, profile_id into v_group, v_unit, v_profile
  from public.site_unit_people where id = p_person_id and ended_at is null;
  if v_group is null then raise exception 'Aktif daire kaydı bulunamadı.'; end if;
  perform public.site_fin_require_manager(v_group);
  update public.site_unit_people
  set ended_at = now(), ended_by = auth.uid(), note = coalesce(note, '') || case when p_reason is null then '' else ' · ' || trim(p_reason) end
  where id = p_person_id;
  perform public.site_fin_audit(v_group, 'unit_person_end', 'unit_people', p_person_id,
    jsonb_build_object('unit_id', v_unit, 'profile_id', v_profile, 'reason', p_reason));
end;
$$;
grant execute on function public.site_fin_person_end(uuid, text) to authenticated;

create or replace function public.site_fin_member_remove(p_group_id uuid, p_profile_id uuid)
returns void language plpgsql security definer set search_path = public
as $$
begin
  perform public.site_fin_require_manager(p_group_id);
  if exists (select 1 from public.groups where id = p_group_id and owner_id = p_profile_id) then
    raise exception 'Grup kurucusu gruptan çıkarılamaz.';
  end if;
  if not exists (select 1 from public.group_members where group_id = p_group_id and profile_id = p_profile_id and status = 'active') then
    raise exception 'Kişi aktif grup üyesi değil.';
  end if;
  update public.site_unit_people set ended_at = now(), ended_by = auth.uid()
  where group_id = p_group_id and profile_id = p_profile_id and ended_at is null;
  perform public.group_remove_member(p_group_id, p_profile_id);
  insert into public.site_member_removals (group_id, profile_id, removed_by, note)
  values (p_group_id, p_profile_id, auth.uid(), 'Grup üyeliği ve daire ilişkisi kapatıldı.')
  on conflict do nothing;
  perform public.site_fin_audit(p_group_id, 'member_remove', 'profile', p_profile_id, jsonb_build_object('undo_days', 30));
end;
$$;
grant execute on function public.site_fin_member_remove(uuid, uuid) to authenticated;

create or replace function public.site_fin_member_restore(p_group_id uuid, p_profile_id uuid)
returns void language plpgsql security definer set search_path = public
as $$
declare v_removal uuid;
begin
  perform public.site_fin_require_manager(p_group_id);
  select id into v_removal from public.site_member_removals
  where group_id = p_group_id and profile_id = p_profile_id and restored_at is null and undo_until > now()
  order by removed_at desc limit 1;
  if v_removal is null then raise exception 'Geri alma süresi dolmuş veya kayıt bulunamadı.'; end if;
  update public.group_members set status = 'active'
  where group_id = p_group_id and profile_id = p_profile_id and status = 'left';
  if not found then raise exception 'Üyelik kaydı bulunamadı.'; end if;
  update public.site_member_removals set restored_at = now(), restored_by = auth.uid() where id = v_removal;
  insert into public.notifications (profile_id, kind, title, body, link_view)
  values (p_profile_id, 'group_activity', 'Gruba geri alındın',
    'Site grubuna yeniden üye yapıldın. Daire ilişkin için yöneticiyle iletişime geç.', 'groups');
  perform public.site_fin_audit(p_group_id, 'member_restore', 'profile', p_profile_id, '{}'::jsonb);
end;
$$;
grant execute on function public.site_fin_member_restore(uuid, uuid) to authenticated;

create or replace function public.site_fin_removed_members(p_group_id uuid)
returns table(removal_id uuid, profile_id uuid, display_name text, user_no text, removed_at timestamptz, undo_until timestamptz, days_left int)
language plpgsql stable security definer set search_path = public
as $$
begin
  perform public.site_fin_require_manager(p_group_id);
  return query
    select r.id, r.profile_id, p.display_name, p.user_no, r.removed_at, r.undo_until,
           greatest(0, ceil(extract(epoch from (r.undo_until - now())) / 86400)::int)
    from public.site_member_removals r
    join public.profiles p on p.id = r.profile_id
    where r.group_id = p_group_id and r.restored_at is null and r.undo_until > now()
    order by r.removed_at desc;
end;
$$;
grant execute on function public.site_fin_removed_members(uuid) to authenticated;

-- ---------------------------------------------------------------- ödeme hesapları
create or replace function public.site_fin_accounts(p_group_id uuid)
returns table(id uuid, label text, account_holder text, bank_name text, iban text, description text, is_active boolean, created_at timestamptz)
language plpgsql stable security definer set search_path = public
as $$
begin
  if auth.uid() is null or (not public.is_group_member(p_group_id) and not public.is_group_manager(p_group_id)) then
    raise exception 'Bu hesapları görmek için grup üyesi olmalısın.';
  end if;
  return query select a.id, a.label, a.account_holder, a.bank_name, a.iban, a.description, a.is_active, a.created_at
    from public.site_payment_accounts a
    where a.group_id = p_group_id
      and (public.is_group_manager(p_group_id) or a.is_active)
    order by a.is_active desc, a.created_at asc;
end;
$$;
grant execute on function public.site_fin_accounts(uuid) to authenticated;

create or replace function public.site_fin_account_save(
  p_group_id uuid, p_id uuid, p_label text, p_account_holder text, p_bank_name text,
  p_iban text, p_description text, p_is_active boolean
) returns uuid language plpgsql security definer set search_path = public
as $$
declare v_id uuid; v_iban text;
begin
  perform public.site_fin_require_manager(p_group_id);
  v_iban := regexp_replace(upper(coalesce(p_iban,'')), '\s', '', 'g');
  if length(trim(coalesce(p_label,''))) < 2 then raise exception 'Hesap etiketi gerekli.'; end if;
  if length(trim(coalesce(p_account_holder,''))) < 2 then raise exception 'Hesap sahibi gerekli.'; end if;
  if v_iban !~ '^[A-Z0-9]{15,34}$' then raise exception 'IBAN geçersiz görünüyor.'; end if;
  if p_id is null then
    insert into public.site_payment_accounts (group_id, label, account_holder, bank_name, iban, description, is_active, created_by)
    values (p_group_id, trim(p_label), trim(p_account_holder), nullif(trim(coalesce(p_bank_name,'')),''), v_iban,
            nullif(trim(coalesce(p_description,'')),''), coalesce(p_is_active,true), auth.uid())
    returning id into v_id;
  else
    update public.site_payment_accounts
    set label = trim(p_label), account_holder = trim(p_account_holder), bank_name = nullif(trim(coalesce(p_bank_name,'')),''),
        iban = v_iban, description = nullif(trim(coalesce(p_description,'')),''),
        is_active = coalesce(p_is_active,true), updated_at = now()
    where id = p_id and group_id = p_group_id
    returning id into v_id;
    if v_id is null then raise exception 'Hesap bulunamadı.'; end if;
  end if;
  perform public.site_fin_audit(p_group_id, 'payment_account_save', 'payment_account', v_id,
    jsonb_build_object('label', p_label, 'iban_last4', right(v_iban, 4), 'active', coalesce(p_is_active,true)));
  return v_id;
end;
$$;
grant execute on function public.site_fin_account_save(uuid, uuid, text, text, text, text, text, boolean) to authenticated;

-- ---------------------------------------------------------------- kategoriler / kalıplar
create or replace function public.site_fin_categories(p_group_id uuid)
returns table(id uuid, name text, created_at timestamptz)
language plpgsql stable security definer set search_path = public
as $$
begin
  if auth.uid() is null or (not public.is_group_member(p_group_id) and not public.is_group_manager(p_group_id)) then
    raise exception 'Bu kategorileri görmek için grup üyesi olmalısın.';
  end if;
  return query select c.id, c.name, c.created_at from public.site_cost_categories c where c.group_id = p_group_id order by c.name;
end;
$$;
grant execute on function public.site_fin_categories(uuid) to authenticated;

create or replace function public.site_fin_category_add(p_group_id uuid, p_name text)
returns uuid language plpgsql security definer set search_path = public
as $$
declare v_id uuid;
begin
  perform public.site_fin_require_manager(p_group_id);
  if length(trim(coalesce(p_name,''))) < 2 then raise exception 'Kategori adı gerekli.'; end if;
  insert into public.site_cost_categories (group_id, name, created_by)
  values (p_group_id, trim(p_name), auth.uid()) returning id into v_id;
  perform public.site_fin_audit(p_group_id, 'cost_category_add', 'cost_category', v_id, jsonb_build_object('name', p_name));
  return v_id;
end;
$$;
grant execute on function public.site_fin_category_add(uuid, text) to authenticated;

create or replace function public.site_fin_templates(p_group_id uuid)
returns table(
  id uuid, category_id uuid, category_name text, name text, description text,
  template_kind text, scope_type text, responsible_role text, payment_account_id uuid, payment_account_label text,
  default_amount numeric, due_day int, notify_delay_minutes int, auto_draft boolean, active boolean,
  building_ids uuid[], unit_ids uuid[], created_at timestamptz
)
language plpgsql stable security definer set search_path = public
as $$
begin
  if auth.uid() is null or (not public.is_group_member(p_group_id) and not public.is_group_manager(p_group_id)) then
    raise exception 'Bu kalıpları görmek için grup üyesi olmalısın.';
  end if;
  return query
    select t.id, t.category_id, c.name, t.name, t.description, t.template_kind, t.scope_type, t.responsible_role,
      t.payment_account_id, a.label, t.default_amount, t.due_day, t.notify_delay_minutes, t.auto_draft, t.active,
      array(select tb.building_id from public.site_cost_template_buildings tb where tb.template_id = t.id),
      array(select tu.unit_id from public.site_cost_template_units tu where tu.template_id = t.id),
      t.created_at
    from public.site_cost_templates t
    left join public.site_cost_categories c on c.id = t.category_id
    left join public.site_payment_accounts a on a.id = t.payment_account_id
    where t.group_id = p_group_id
    order by t.active desc, c.name nulls last, t.created_at asc;
end;
$$;
grant execute on function public.site_fin_templates(uuid) to authenticated;

create or replace function public.site_fin_template_save(
  p_group_id uuid, p_id uuid, p_category_id uuid, p_name text, p_description text,
  p_template_kind text, p_scope_type text, p_responsible_role text, p_payment_account_id uuid,
  p_default_amount numeric, p_due_day int, p_notify_delay_minutes int, p_auto_draft boolean,
  p_active boolean, p_building_ids uuid[] default '{}'::uuid[], p_unit_ids uuid[] default '{}'::uuid[]
) returns uuid language plpgsql security definer set search_path = public
as $$
declare v_id uuid; v_bid uuid;
begin
  perform public.site_fin_require_manager(p_group_id);
  if p_template_kind not in ('unit','expense') then raise exception 'Geçersiz kalıp türü.'; end if;
  if p_template_kind = 'unit' and p_scope_type not in ('site','buildings','units') then raise exception 'Geçersiz kapsam.'; end if;
  if p_template_kind = 'unit' and p_responsible_role not in ('malik','kiraci') then raise exception 'Geçersiz sorumlu rolü.'; end if;
  if length(trim(coalesce(p_name,''))) < 2 then raise exception 'Kalıp adı gerekli.'; end if;
  if p_due_day is null or p_due_day < 1 or p_due_day > 28 then raise exception 'Vade günü 1–28 arasında olmalı.'; end if;
  if p_category_id is not null and not exists (select 1 from public.site_cost_categories where id = p_category_id and group_id = p_group_id) then
    raise exception 'Kategori bulunamadı.';
  end if;
  if p_payment_account_id is not null and not exists (select 1 from public.site_payment_accounts where id = p_payment_account_id and group_id = p_group_id) then
    raise exception 'Ödeme hesabı bulunamadı.';
  end if;
  if p_id is null then
    insert into public.site_cost_templates (group_id, category_id, name, description, template_kind, scope_type,
      responsible_role, payment_account_id, default_amount, due_day, notify_delay_minutes, auto_draft, active, created_by)
    values (p_group_id, p_category_id, trim(p_name), nullif(trim(coalesce(p_description,'')),''),
      p_template_kind, case when p_template_kind='expense' then 'site' else p_scope_type end,
      case when p_template_kind='expense' then 'malik' else p_responsible_role end,
      p_payment_account_id, nullif(p_default_amount,0), p_due_day, greatest(0, coalesce(p_notify_delay_minutes,60)),
      coalesce(p_auto_draft,false), coalesce(p_active,true), auth.uid())
    returning id into v_id;
  else
    update public.site_cost_templates set
      category_id = p_category_id, name = trim(p_name), description = nullif(trim(coalesce(p_description,'')),''),
      template_kind = p_template_kind, scope_type = case when p_template_kind='expense' then 'site' else p_scope_type end,
      responsible_role = case when p_template_kind='expense' then 'malik' else p_responsible_role end,
      payment_account_id = p_payment_account_id, default_amount = nullif(p_default_amount,0), due_day = p_due_day,
      notify_delay_minutes = greatest(0, coalesce(p_notify_delay_minutes,60)), auto_draft = coalesce(p_auto_draft,false),
      active = coalesce(p_active,true), updated_at = now()
    where id = p_id and group_id = p_group_id
    returning id into v_id;
    if v_id is null then raise exception 'Kalıp bulunamadı.'; end if;
  end if;

  delete from public.site_cost_template_buildings where template_id = v_id;
  delete from public.site_cost_template_units where template_id = v_id;
  if p_template_kind = 'unit' and p_scope_type = 'buildings' then
    foreach v_bid in array coalesce(p_building_ids, '{}'::uuid[]) loop
      if exists (select 1 from public.site_buildings where id = v_bid and group_id = p_group_id) then
        insert into public.site_cost_template_buildings (template_id, building_id) values (v_id, v_bid);
      end if;
    end loop;
  elsif p_template_kind = 'unit' and p_scope_type = 'units' then
    insert into public.site_cost_template_units (template_id, unit_id)
    select v_id, u.id from public.site_units u
    where u.group_id = p_group_id and u.id = any(coalesce(p_unit_ids, '{}'::uuid[]));
  end if;
  perform public.site_fin_audit(p_group_id, 'cost_template_save', 'cost_template', v_id,
    jsonb_build_object('name', p_name, 'kind', p_template_kind, 'scope', p_scope_type));
  return v_id;
end;
$$;
grant execute on function public.site_fin_template_save(uuid, uuid, uuid, text, text, text, text, text, uuid, numeric, int, int, boolean, boolean, uuid[], uuid[]) to authenticated;

-- ---------------------------------------------------------------- kapsam / dağıtım
create or replace function public.site_fin_target_units(
  p_group_id uuid, p_scope_type text, p_building_ids uuid[], p_unit_ids uuid[], p_responsible_role text
) returns table(unit_id uuid, building_id uuid, building_name text, unit_no text, floor text)
language plpgsql stable security definer set search_path = public
as $$
begin
  return query
    select u.id, u.building_id, b.name, u.unit_no, u.floor
    from public.site_units u
    join public.site_buildings b on b.id = u.building_id
    where u.group_id = p_group_id
      and (
        p_scope_type = 'site'
        or (p_scope_type = 'buildings' and u.building_id = any(coalesce(p_building_ids, '{}'::uuid[])))
        or (p_scope_type = 'units' and u.id = any(coalesce(p_unit_ids, '{}'::uuid[])))
      )
      and (
        p_responsible_role <> 'kiraci'
        or exists (
          select 1 from public.site_unit_people k
          where k.unit_id = u.id and k.role = 'kiraci' and k.ended_at is null
        )
      )
    order by b.created_at, u.unit_no;
end;
$$;

create or replace function public.site_fin_preview(
  p_group_id uuid, p_total numeric, p_period date, p_scope_type text,
  p_building_ids uuid[], p_unit_ids uuid[], p_responsible_role text
) returns table(unit_id uuid, building_name text, unit_no text, floor text, amount numeric, responsible_role text)
language plpgsql stable security definer set search_path = public
as $$
declare v_cents bigint; v_n int; v_base bigint; v_rem int; v_offset int;
begin
  perform public.site_fin_require_manager(p_group_id);
  if p_total is null or p_total <= 0 then raise exception 'Tutar sıfırdan büyük olmalı.'; end if;
  if p_scope_type not in ('site','buildings','units') then raise exception 'Geçersiz kapsam.'; end if;
  if p_responsible_role not in ('malik','kiraci') then raise exception 'Geçersiz sorumlu rolü.'; end if;
  select count(*) into v_n from public.site_fin_target_units(p_group_id, p_scope_type, p_building_ids, p_unit_ids, p_responsible_role);
  if v_n = 0 then raise exception 'Bu kapsamda borçlandırılacak daire bulunamadı.'; end if;
  v_cents := round(p_total * 100)::bigint;
  if v_cents < v_n then raise exception 'Toplam tutar daire sayısına bölünemeyecek kadar küçük.'; end if;
  v_base := v_cents / v_n;
  v_rem := (v_cents % v_n)::int;
  v_offset := mod((extract(year from coalesce(p_period, current_date))::int * 12 + extract(month from coalesce(p_period, current_date))::int), v_n);
  return query
    with t as (
      select tu.*, row_number() over (order by tu.building_name, tu.unit_no, tu.unit_id)::int as rn
      from public.site_fin_target_units(p_group_id, p_scope_type, p_building_ids, p_unit_ids, p_responsible_role) tu
    )
    select t.unit_id, t.building_name, t.unit_no, t.floor,
      ((v_base + case when mod(t.rn - 1 + v_offset, v_n) < v_rem then 1 else 0 end)::numeric / 100) as amount,
      p_responsible_role
    from t order by t.rn;
end;
$$;
grant execute on function public.site_fin_preview(uuid, numeric, date, text, uuid[], uuid[], text) to authenticated;

create or replace function public.site_fin_insert_charge(
  p_group_id uuid, p_run_id uuid, p_template_id uuid, p_unit_id uuid, p_title text, p_details text,
  p_period date, p_amount numeric, p_due_date date, p_responsible_role text, p_payment_account_id uuid
) returns uuid language plpgsql security definer set search_path = public
as $$
declare v_id uuid; v_unit_no text; v_code text;
begin
  select unit_no into v_unit_no from public.site_units where id = p_unit_id and group_id = p_group_id;
  if v_unit_no is null then raise exception 'Daire bulunamadı.'; end if;
  if p_amount is null or p_amount <= 0 then raise exception 'Borç tutarı sıfırdan büyük olmalı.'; end if;
  insert into public.site_unit_charges (group_id, run_id, template_id, unit_id, title, details, period, amount,
    due_date, responsible_role, payment_account_id, created_by)
  values (p_group_id, p_run_id, p_template_id, p_unit_id, trim(p_title), nullif(trim(coalesce(p_details,'')),''),
    date_trunc('month', p_period)::date, p_amount, p_due_date, p_responsible_role, p_payment_account_id, auth.uid())
  returning id into v_id;
  v_code := v_unit_no || '-' || to_char(date_trunc('month', p_period), 'YYYYMM') || '-' ||
    upper(substr(regexp_replace(coalesce(p_title,'BORC'), '[^A-Za-z0-9]', '', 'g'), 1, 8)) || '-' || substr(v_id::text, 1, 4);
  update public.site_unit_charges set payment_code = v_code where id = v_id;
  return v_id;
end;
$$;

create or replace function public.site_fin_enqueue_charge(p_charge_id uuid, p_delay_minutes int default 60)
returns void language plpgsql security definer set search_path = public
as $$
declare c record; r record; v_existing bigint; v_line text; v_title text;
begin
  select ch.*, u.unit_no, b.name as building_name into c
  from public.site_unit_charges ch
  join public.site_units u on u.id = ch.unit_id
  join public.site_buildings b on b.id = u.building_id
  where ch.id = p_charge_id;
  if c.id is null then return; end if;
  v_line := c.building_name || ' · ' || c.unit_no || ' · ' || c.title || ' · ' || to_char(c.amount, 'FM999G999D00') || ' ₺';
  v_title := 'Site borç bildirimi';
  for r in
    select p.profile_id from public.site_unit_people p
    where p.unit_id = c.unit_id and p.ended_at is null and p.role = c.responsible_role
  loop
    select id into v_existing from public.site_notification_outbox
    where group_id = c.group_id and recipient_id = r.profile_id and sent_at is null
    order by created_at desc limit 1;
    if v_existing is not null then
      update public.site_notification_outbox set
        body = coalesce(body,'') || E'\n' || v_line,
        payload = jsonb_build_object('charge_ids', coalesce(payload->'charge_ids','[]'::jsonb) || to_jsonb(p_charge_id::text), 'count', coalesce((payload->>'count')::int,0)+1),
        scheduled_at = least(scheduled_at, now() + make_interval(mins => greatest(0, coalesce(p_delay_minutes,60))))
      where id = v_existing;
    else
      insert into public.site_notification_outbox (group_id, recipient_id, kind, title, body, link_view, payload, scheduled_at)
      values (c.group_id, r.profile_id, 'group_activity', v_title, v_line, 'groups',
        jsonb_build_object('charge_ids', jsonb_build_array(p_charge_id::text), 'count', 1),
        now() + make_interval(mins => greatest(0, coalesce(p_delay_minutes,60))));
    end if;
  end loop;
end;
$$;

-- ---------------------------------------------------------------- toplu borç
create or replace function public.site_fin_bulk_commit(
  p_group_id uuid, p_title text, p_details text, p_period date, p_total numeric, p_due_date date,
  p_scope_type text, p_responsible_role text, p_building_ids uuid[], p_unit_ids uuid[],
  p_payment_account_id uuid, p_send_now boolean default false
) returns uuid language plpgsql security definer set search_path = public
as $$
declare v_run uuid; v_preview record; v_delay int; v_charge uuid;
begin
  perform public.site_fin_require_manager(p_group_id);
  if length(trim(coalesce(p_title,''))) < 2 then raise exception 'Borç başlığı gerekli.'; end if;
  if p_payment_account_id is not null and not exists (select 1 from public.site_payment_accounts where id = p_payment_account_id and group_id = p_group_id) then
    raise exception 'Ödeme hesabı bulunamadı.';
  end if;
  insert into public.site_cost_runs (group_id, kind, title, details, period, total_amount, status, scope_type, responsible_role, payment_account_id, due_date, created_by, approved_by, approved_at)
  values (p_group_id, 'manual', trim(p_title), nullif(trim(coalesce(p_details,'')),''), date_trunc('month', p_period)::date, p_total, 'approved',
    p_scope_type, p_responsible_role, p_payment_account_id, coalesce(p_due_date, date_trunc('month', p_period)::date + 9), auth.uid(), auth.uid(), now())
  returning id into v_run;
  v_delay := case when p_send_now then 0 else 60 end;
  for v_preview in select * from public.site_fin_preview(p_group_id, p_total, p_period, p_scope_type, p_building_ids, p_unit_ids, p_responsible_role) loop
    v_charge := public.site_fin_insert_charge(
      p_group_id, v_run, null, v_preview.unit_id, p_title, p_details, p_period, v_preview.amount,
      coalesce(p_due_date, date_trunc('month', p_period)::date + 9), p_responsible_role, p_payment_account_id);
    perform public.site_fin_enqueue_charge(v_charge, v_delay);
  end loop;
  perform public.site_fin_audit(p_group_id, 'bulk_charge_create', 'cost_run', v_run,
    jsonb_build_object('title', p_title, 'total', p_total, 'scope', p_scope_type, 'role', p_responsible_role));
  return v_run;
end;
$$;
grant execute on function public.site_fin_bulk_commit(uuid, text, text, date, numeric, date, text, text, uuid[], uuid[], uuid, boolean) to authenticated;

create or replace function public.site_fin_template_run(
  p_template_id uuid, p_period date, p_total numeric, p_send_now boolean default false, p_due_date date default null
) returns uuid language plpgsql security definer set search_path = public
as $$
declare t record; v_run uuid; v_preview record; v_delay int; v_period date; v_charge uuid;
begin
  select * into t from public.site_cost_templates where id = p_template_id;
  if t.id is null then raise exception 'Kalıp bulunamadı.'; end if;
  perform public.site_fin_require_manager(t.group_id);
  v_period := date_trunc('month', p_period)::date;
  if t.template_kind = 'expense' then
    insert into public.site_cost_runs (group_id, template_id, kind, title, details, period, total_amount, status, due_date, created_by, approved_by, approved_at)
    values (t.group_id, t.id, 'expense', t.name, t.description, v_period, p_total, 'approved',
      coalesce(p_due_date, v_period + (t.due_day - 1)), auth.uid(), auth.uid(), now())
    returning id into v_run;
    insert into public.group_ledger (group_id, created_by, kind, title, amount, entry_date, note)
    values (t.group_id, auth.uid(), 'expense', t.name || ' · ' || to_char(v_period,'MM.YYYY'), p_total,
      coalesce(p_due_date, v_period + (t.due_day - 1)), 'Site maliyet kalıbı: ' || t.name);
    perform public.site_fin_audit(t.group_id, 'expense_template_run', 'cost_run', v_run,
      jsonb_build_object('template', t.name, 'total', p_total, 'period', v_period));
    return v_run;
  end if;
  if t.scope_type = 'buildings' then
    insert into public.site_cost_runs (group_id, template_id, kind, title, details, period, total_amount, status, scope_type, responsible_role, payment_account_id, due_date, created_by, approved_by, approved_at)
    values (t.group_id, t.id, 'unit', t.name, t.description, v_period, p_total, 'approved', t.scope_type, t.responsible_role,
      t.payment_account_id, coalesce(p_due_date, v_period + (t.due_day - 1)), auth.uid(), auth.uid(), now())
    returning id into v_run;
  else
    insert into public.site_cost_runs (group_id, template_id, kind, title, details, period, total_amount, status, scope_type, responsible_role, payment_account_id, due_date, created_by, approved_by, approved_at)
    values (t.group_id, t.id, 'unit', t.name, t.description, v_period, p_total, 'approved', t.scope_type, t.responsible_role,
      t.payment_account_id, coalesce(p_due_date, v_period + (t.due_day - 1)), auth.uid(), auth.uid(), now())
    returning id into v_run;
  end if;
  v_delay := case when p_send_now then 0 else greatest(0, t.notify_delay_minutes) end;
  for v_preview in
    select * from public.site_fin_preview(t.group_id, p_total, v_period, t.scope_type,
      array(select building_id from public.site_cost_template_buildings where template_id = t.id),
      array(select unit_id from public.site_cost_template_units where template_id = t.id),
      t.responsible_role)
  loop
    v_charge := public.site_fin_insert_charge(
      t.group_id, v_run, t.id, v_preview.unit_id, t.name, t.description, v_period, v_preview.amount,
      coalesce(p_due_date, v_period + (t.due_day - 1)), t.responsible_role, t.payment_account_id);
    perform public.site_fin_enqueue_charge(v_charge, v_delay);
  end loop;
  perform public.site_fin_audit(t.group_id, 'template_run', 'cost_run', v_run,
    jsonb_build_object('template', t.name, 'total', p_total, 'period', v_period));
  return v_run;
end;
$$;
grant execute on function public.site_fin_template_run(uuid, date, numeric, boolean, date) to authenticated;

-- ---------------------------------------------------------------- erişim / bildirim yardımcıları
create or replace function public.site_fin_notify_managers(p_group_id uuid, p_title text, p_body text, p_link text default 'groups')
returns void language plpgsql security definer set search_path = public
as $$
begin
  insert into public.notifications (profile_id, kind, title, body, link_view)
  select distinct x.profile_id, 'group_activity', p_title, p_body, p_link
  from (
    select g.owner_id as profile_id from public.groups g where g.id = p_group_id
    union
    select gm.profile_id from public.group_members gm
    where gm.group_id = p_group_id and gm.status = 'active' and gm.role in ('kurucu','yonetici')
  ) x
  join public.profiles pr on pr.id = x.profile_id and pr.deleted_at is null
  where x.profile_id is not null;
end;
$$;

create or replace function public.site_fin_charge_access(p_charge_id uuid)
returns table(group_id uuid, unit_id uuid, responsible_role text, can_manage boolean, can_view boolean, can_pay boolean)
language plpgsql stable security definer set search_path = public
as $$
declare c record; v_manager boolean; v_owner boolean; v_tenant boolean;
begin
  select ch.group_id, ch.unit_id, ch.responsible_role into c
  from public.site_unit_charges ch where ch.id = p_charge_id;
  if c.group_id is null then return; end if;
  v_manager := public.is_group_manager(c.group_id);
  v_owner := exists (select 1 from public.site_unit_people p where p.unit_id = c.unit_id and p.profile_id = auth.uid() and p.role = 'malik' and p.ended_at is null);
  v_tenant := exists (select 1 from public.site_unit_people p where p.unit_id = c.unit_id and p.profile_id = auth.uid() and p.role = 'kiraci' and p.ended_at is null);
  return query select c.group_id, c.unit_id, c.responsible_role, v_manager,
    (v_manager or v_owner or (v_tenant and c.responsible_role = 'kiraci')),
    (v_manager or v_owner or (v_tenant and c.responsible_role = 'kiraci'));
end;
$$;

-- ---------------------------------------------------------------- borç listesi
create or replace function public.site_fin_charges(p_group_id uuid)
returns table(
  charge_id uuid, unit_id uuid, building_name text, unit_no text, title text, details text, period date,
  amount numeric, due_date date, status text, responsible_role text, responsible_profile_id uuid,
  responsible_display text, payment_account_id uuid, payment_account_label text, payment_code text,
  paid_amount numeric, paid_at timestamptz, legacy_note text, created_at timestamptz
)
language plpgsql stable security definer set search_path = public
as $$
declare v_manager boolean;
begin
  if auth.uid() is null then raise exception 'Giriş gerekli.'; end if;
  if not public.is_group_member(p_group_id) and not public.is_group_manager(p_group_id) then
    raise exception 'Bu borçları görmek için grup üyesi olmalısın.';
  end if;
  v_manager := public.is_group_manager(p_group_id);
  return query
    select c.id, u.id, b.name, u.unit_no, c.title, c.details, c.period, c.amount, c.due_date, c.status,
      c.responsible_role, c.responsible_profile_id,
      coalesce(
        (select pr.display_name from public.profiles pr where pr.id = c.responsible_profile_id),
        (select string_agg(pr.display_name, ', ' order by pr.display_name)
         from public.site_unit_people sp join public.profiles pr on pr.id = sp.profile_id
         where sp.unit_id = c.unit_id and sp.role = c.responsible_role and sp.ended_at is null)
      ),
      c.payment_account_id, a.label, c.payment_code, c.paid_amount, c.paid_at, c.legacy_note, c.created_at
    from public.site_unit_charges c
    join public.site_units u on u.id = c.unit_id
    join public.site_buildings b on b.id = u.building_id
    left join public.site_payment_accounts a on a.id = c.payment_account_id
    where c.group_id = p_group_id
      and (
        v_manager
        or exists (
          select 1 from public.site_unit_people mine
          where mine.unit_id = c.unit_id and mine.profile_id = auth.uid() and mine.ended_at is null
            and (mine.role = 'malik' or (mine.role = 'kiraci' and c.responsible_role = 'kiraci'))
        )
      )
    order by c.period desc, b.created_at asc, u.unit_no asc, c.created_at desc;
end;
$$;
grant execute on function public.site_fin_charges(uuid) to authenticated;

create or replace function public.site_fin_charge_view(p_charge_id uuid)
returns void language plpgsql security definer set search_path = public
as $$
declare a record;
begin
  select * into a from public.site_fin_charge_access(p_charge_id);
  if a.group_id is null or not a.can_view then raise exception 'Bu borcu görmeye yetkin yok.'; end if;
  insert into public.site_charge_views (group_id, charge_id, viewer_id) values (a.group_id, p_charge_id, auth.uid());
end;
$$;
grant execute on function public.site_fin_charge_view(uuid) to authenticated;

-- ---------------------------------------------------------------- itiraz
create or replace function public.site_fin_charge_dispute_add(p_charge_id uuid, p_reason text)
returns uuid language plpgsql security definer set search_path = public
as $$
declare a record; c record; v_id uuid;
begin
  if length(trim(coalesce(p_reason,''))) < 3 then raise exception 'İtiraz gerekçesi gerekli.'; end if;
  select * into a from public.site_fin_charge_access(p_charge_id);
  if a.group_id is null or not a.can_view then raise exception 'Bu borca itiraz etme yetkin yok.'; end if;
  select * into c from public.site_unit_charges where id = p_charge_id;
  if c.status in ('paid','waived','cancelled') then raise exception 'Bu borç kapalı; itiraz edilemez.'; end if;
  insert into public.site_charge_disputes (group_id, charge_id, raised_by, reason)
  values (a.group_id, p_charge_id, auth.uid(), trim(p_reason)) returning id into v_id;
  update public.site_unit_charges set status = 'disputed', updated_at = now() where id = p_charge_id;
  perform public.site_fin_notify_managers(a.group_id, 'Borç itirazı',
    (select b.name || ' · ' || u.unit_no || ' · ' || ch.title || ' için itiraz edildi.' from public.site_unit_charges ch join public.site_units u on u.id=ch.unit_id join public.site_buildings b on b.id=u.building_id where ch.id=p_charge_id), 'groups');
  perform public.site_fin_audit(a.group_id, 'charge_dispute_add', 'charge', p_charge_id, jsonb_build_object('reason', p_reason));
  return v_id;
end;
$$;
grant execute on function public.site_fin_charge_dispute_add(uuid, text) to authenticated;

create or replace function public.site_fin_disputes(p_group_id uuid)
returns table(dispute_id uuid, charge_id uuid, unit_no text, title text, amount numeric, raised_by_profile uuid, raised_by_name text, reason text, status text, created_at timestamptz, resolution text)
language plpgsql stable security definer set search_path = public
as $$
declare v_manager boolean;
begin
  if not public.is_group_member(p_group_id) and not public.is_group_manager(p_group_id) then raise exception 'Yetkisiz.'; end if;
  v_manager := public.is_group_manager(p_group_id);
  return query
    select d.id, d.charge_id, u.unit_no, c.title, c.amount, d.raised_by, p.display_name, d.reason, d.status, d.created_at, d.resolution
    from public.site_charge_disputes d
    join public.site_unit_charges c on c.id = d.charge_id
    join public.site_units u on u.id = c.unit_id
    left join public.profiles p on p.id = d.raised_by
    where d.group_id = p_group_id and (v_manager or d.raised_by = auth.uid())
    order by d.created_at desc;
end;
$$;
grant execute on function public.site_fin_disputes(uuid) to authenticated;

create or replace function public.site_fin_dispute_resolve(p_dispute_id uuid, p_result text, p_resolution text, p_waive boolean default false)
returns void language plpgsql security definer set search_path = public
as $$
declare d record;
begin
  select * into d from public.site_charge_disputes where id = p_dispute_id;
  if d.id is null then raise exception 'İtiraz bulunamadı.'; end if;
  perform public.site_fin_require_manager(d.group_id);
  if p_result not in ('accepted','rejected','cancelled') then raise exception 'Geçersiz sonuç.'; end if;
  update public.site_charge_disputes set status = p_result, resolver_id = auth.uid(), resolution = nullif(trim(coalesce(p_resolution,'')),''), resolved_at = now()
  where id = p_dispute_id;
  update public.site_unit_charges
  set status = case when p_result = 'accepted' and coalesce(p_waive,false) then 'waived' when p_result = 'accepted' then 'open' else 'open' end, updated_at = now()
  where id = d.charge_id and status = 'disputed';
  if d.raised_by is not null then
    insert into public.notifications (profile_id, kind, title, body, link_view)
    values (d.raised_by, 'group_activity', 'İtirazın sonuçlandı',
      case when p_result = 'accepted' then 'İtirazın kabul edildi.' when p_result = 'rejected' then 'İtirazın reddedildi.' else 'İtiraz kapatıldı.' end, 'groups');
  end if;
  perform public.site_fin_audit(d.group_id, 'charge_dispute_resolve', 'dispute', p_dispute_id,
    jsonb_build_object('result', p_result, 'waive', coalesce(p_waive,false)));
end;
$$;
grant execute on function public.site_fin_dispute_resolve(uuid, text, text, boolean) to authenticated;

-- ---------------------------------------------------------------- ödemeler
create or replace function public.site_fin_payment_declare(p_charge_id uuid, p_amount numeric, p_note text, p_method text default 'iban')
returns uuid language plpgsql security definer set search_path = public
as $$
declare a record; c record; v_id uuid;
begin
  select * into a from public.site_fin_charge_access(p_charge_id);
  if a.group_id is null or not a.can_pay then raise exception 'Bu borç için ödeme bildirme yetkin yok.'; end if;
  select * into c from public.site_unit_charges where id = p_charge_id;
  if c.status in ('paid','waived','cancelled') then raise exception 'Bu borç kapalı.'; end if;
  if p_amount is null or p_amount <= 0 or p_amount > (c.amount - c.paid_amount) then raise exception 'Ödeme tutarı kalan borçla uyumlu değil.'; end if;
  if p_method not in ('iban','nakit','kart','diger') then raise exception 'Geçersiz ödeme yöntemi.'; end if;
  insert into public.site_payments (group_id, charge_id, payer_profile_id, amount, method, note, status, created_by)
  values (a.group_id, p_charge_id, auth.uid(), p_amount, p_method, nullif(trim(coalesce(p_note,'')),''), 'pending', auth.uid())
  returning id into v_id;
  perform public.site_fin_notify_managers(a.group_id, 'Yeni ödeme bildirimi',
    (select b.name || ' · ' || u.unit_no || ' · ' || ch.title || ' · ' || to_char(p_amount,'FM999G999D00') || ' ₺' from public.site_unit_charges ch join public.site_units u on u.id=ch.unit_id join public.site_buildings b on b.id=u.building_id where ch.id=p_charge_id), 'groups');
  perform public.site_fin_audit(a.group_id, 'payment_declare', 'charge', p_charge_id, jsonb_build_object('amount', p_amount, 'payment_id', v_id));
  return v_id;
end;
$$;
grant execute on function public.site_fin_payment_declare(uuid, numeric, text, text) to authenticated;

create or replace function public.site_fin_payments(p_group_id uuid)
returns table(payment_id uuid, charge_id uuid, unit_no text, title text, amount numeric, payer_id uuid, payer_name text, method text, note text, status text, created_at timestamptz, confirmed_at timestamptz, rejected_reason text)
language plpgsql stable security definer set search_path = public
as $$
declare v_manager boolean;
begin
  if not public.is_group_member(p_group_id) and not public.is_group_manager(p_group_id) then raise exception 'Yetkisiz.'; end if;
  v_manager := public.is_group_manager(p_group_id);
  return query
    select p.id, p.charge_id, u.unit_no, c.title, p.amount, p.payer_profile_id, pr.display_name,
      p.method, p.note, p.status, p.created_at, p.confirmed_at, p.rejected_reason
    from public.site_payments p
    join public.site_unit_charges c on c.id = p.charge_id
    join public.site_units u on u.id = c.unit_id
    left join public.profiles pr on pr.id = p.payer_profile_id
    where p.group_id = p_group_id
      and (
        v_manager
        or p.payer_profile_id = auth.uid()
        or exists (
          select 1 from public.site_unit_people mine
          where mine.unit_id = c.unit_id and mine.profile_id = auth.uid() and mine.ended_at is null
            and (mine.role = 'malik' or (mine.role = 'kiraci' and c.responsible_role = 'kiraci'))
        )
      )
    order by case p.status when 'pending' then 0 else 1 end, p.created_at desc;
end;
$$;
grant execute on function public.site_fin_payments(uuid) to authenticated;

create or replace function public.site_fin_payment_confirm(p_payment_id uuid)
returns void language plpgsql security definer set search_path = public
as $$
declare p record; c record; v_new numeric;
begin
  select * into p from public.site_payments where id = p_payment_id;
  if p.id is null then raise exception 'Ödeme bulunamadı.'; end if;
  perform public.site_fin_require_manager(p.group_id);
  if p.status <> 'pending' then raise exception 'Bu ödeme zaten işlenmiş.'; end if;
  select * into c from public.site_unit_charges where id = p.charge_id;
  v_new := c.paid_amount + p.amount;
  update public.site_payments set status='confirmed', confirmed_by=auth.uid(), confirmed_at=now() where id = p_payment_id;
  update public.site_unit_charges set paid_amount = v_new, paid_at = case when v_new >= amount then now() else paid_at end,
    status = case when v_new >= amount then 'paid' else 'partial' end, updated_at = now()
  where id = c.id;
  insert into public.group_ledger (group_id, created_by, kind, title, amount, entry_date, note)
  values (p.group_id, auth.uid(), 'income', 'Site borç ödemesi · ' || c.title || ' · ' || c.payment_code, p.amount, current_date, p.note);
  if p.payer_profile_id is not null then
    insert into public.notifications (profile_id, kind, title, body, link_view)
    values (p.payer_profile_id, 'group_activity', 'Ödemen onaylandı', c.title || ' · ' || to_char(p.amount,'FM999G999D00') || ' ₺', 'groups');
  end if;
  perform public.site_fin_audit(p.group_id, 'payment_confirm', 'payment', p_payment_id, jsonb_build_object('charge_id', p.charge_id, 'amount', p.amount));
end;
$$;
grant execute on function public.site_fin_payment_confirm(uuid) to authenticated;

create or replace function public.site_fin_payment_reject(p_payment_id uuid, p_reason text)
returns void language plpgsql security definer set search_path = public
as $$
declare p record;
begin
  select * into p from public.site_payments where id = p_payment_id;
  if p.id is null then raise exception 'Ödeme bulunamadı.'; end if;
  perform public.site_fin_require_manager(p.group_id);
  if p.status <> 'pending' then raise exception 'Bu ödeme zaten işlenmiş.'; end if;
  update public.site_payments set status='rejected', confirmed_by=auth.uid(), confirmed_at=now(), rejected_reason=nullif(trim(coalesce(p_reason,'')),'') where id = p_payment_id;
  if p.payer_profile_id is not null then
    insert into public.notifications (profile_id, kind, title, body, link_view)
    values (p.payer_profile_id, 'group_activity', 'Ödeme bildirimin reddedildi', coalesce(nullif(trim(p_reason),''),'Yöneticiyle iletişime geç.'), 'groups');
  end if;
  perform public.site_fin_audit(p.group_id, 'payment_reject', 'payment', p_payment_id, jsonb_build_object('reason', p_reason));
end;
$$;
grant execute on function public.site_fin_payment_reject(uuid, text) to authenticated;

create or replace function public.site_fin_charge_mark_paid(p_charge_id uuid, p_note text default null)
returns void language plpgsql security definer set search_path = public
as $$
declare c record; v_remain numeric; v_payment uuid;
begin
  select * into c from public.site_unit_charges where id = p_charge_id;
  if c.id is null then raise exception 'Borç bulunamadı.'; end if;
  perform public.site_fin_require_manager(c.group_id);
  if c.status in ('paid','waived','cancelled') then raise exception 'Bu borç kapalı.'; end if;
  v_remain := c.amount - c.paid_amount;
  if v_remain <= 0 then return; end if;
  insert into public.site_payments (group_id, charge_id, payer_profile_id, amount, method, note, status, created_by, confirmed_by, confirmed_at)
  values (c.group_id, p_charge_id, c.responsible_profile_id, v_remain, 'diger', nullif(trim(coalesce(p_note,'')),''), 'confirmed', auth.uid(), auth.uid(), now())
  returning id into v_payment;
  update public.site_unit_charges set paid_amount = amount, paid_at = now(), status='paid', updated_at=now() where id=p_charge_id;
  insert into public.group_ledger (group_id, created_by, kind, title, amount, entry_date, note)
  values (c.group_id, auth.uid(), 'income', 'Site borç tahsilatı · ' || c.title || ' · ' || c.payment_code, v_remain, current_date, p_note);
  perform public.site_fin_audit(c.group_id, 'charge_mark_paid', 'charge', p_charge_id, jsonb_build_object('amount', v_remain));
end;
$$;
grant execute on function public.site_fin_charge_mark_paid(uuid, text) to authenticated;

create or replace function public.site_fin_charge_transfer(p_charge_id uuid, p_to_profile_id uuid, p_role text, p_reason text)
returns void language plpgsql security definer set search_path = public
as $$
declare c record; v_old uuid;
begin
  select * into c from public.site_unit_charges where id = p_charge_id;
  if c.id is null then raise exception 'Borç bulunamadı.'; end if;
  perform public.site_fin_require_manager(c.group_id);
  if p_role not in ('malik','kiraci') then raise exception 'Geçersiz sorumlu rolü.'; end if;
  if not exists (select 1 from public.group_members where group_id=c.group_id and profile_id=p_to_profile_id and status='active') then
    raise exception 'Yeni sorumlu aktif grup üyesi değil.';
  end if;
  if not exists (select 1 from public.site_unit_people where unit_id=c.unit_id and profile_id=p_to_profile_id and role=p_role and ended_at is null) then
    raise exception 'Yeni sorumlu bu dairede belirtilen rolde aktif değil.';
  end if;
  v_old := c.responsible_profile_id;
  update public.site_unit_charges
  set responsible_profile_id = p_to_profile_id, responsible_role = p_role,
      legacy_from_profile_id = coalesce(legacy_from_profile_id, v_old, original_responsible_profile_id),
      legacy_note = nullif(trim(coalesce(p_reason,'')),''), updated_at = now()
  where id = p_charge_id;
  insert into public.site_charge_transfers (group_id, charge_id, from_profile_id, to_profile_id, reason, actor_id)
  values (c.group_id, p_charge_id, v_old, p_to_profile_id, nullif(trim(coalesce(p_reason,'')),''), auth.uid());
  perform public.site_fin_notify_managers(c.group_id, 'Borç devredildi', c.title || ' · ' || coalesce(p_reason,''), 'groups');
  perform public.site_fin_audit(c.group_id, 'charge_transfer', 'charge', p_charge_id, jsonb_build_object('to', p_to_profile_id, 'role', p_role, 'reason', p_reason));
end;
$$;
grant execute on function public.site_fin_charge_transfer(uuid, uuid, text, text) to authenticated;

create or replace function public.site_fin_charge_set_status(p_charge_id uuid, p_status text, p_reason text default null)
returns void language plpgsql security definer set search_path = public
as $$
declare c record;
begin
  select * into c from public.site_unit_charges where id=p_charge_id;
  if c.id is null then raise exception 'Borç bulunamadı.'; end if;
  perform public.site_fin_require_manager(c.group_id);
  if p_status not in ('waived','cancelled','open') then raise exception 'Geçersiz durum.'; end if;
  update public.site_unit_charges set status=p_status, updated_at=now() where id=p_charge_id;
  perform public.site_fin_audit(c.group_id, 'charge_status', 'charge', p_charge_id, jsonb_build_object('status', p_status, 'reason', p_reason));
end;
$$;
grant execute on function public.site_fin_charge_set_status(uuid, text, text) to authenticated;

-- ---------------------------------------------------------------- audit / outbox
create or replace function public.site_fin_audit_list(p_group_id uuid)
returns table(id bigint, actor_id uuid, actor_name text, action text, target_type text, target_id uuid, details jsonb, created_at timestamptz)
language plpgsql stable security definer set search_path = public
as $$
begin
  perform public.site_fin_require_manager(p_group_id);
  return query
    select l.id, l.actor_id, p.display_name, l.action, l.target_type, l.target_id, l.details, l.created_at
    from public.site_audit_log l
    left join public.profiles p on p.id = l.actor_id
    where l.group_id = p_group_id
    order by l.created_at desc limit 200;
end;
$$;
grant execute on function public.site_fin_audit_list(uuid) to authenticated;

create or replace function public.site_fin_views(p_group_id uuid)
returns table(id bigint, charge_id uuid, unit_no text, title text, viewer_id uuid, viewer_name text, created_at timestamptz)
language plpgsql stable security definer set search_path = public
as $$
begin
  perform public.site_fin_require_manager(p_group_id);
  return query
    select v.id, v.charge_id, u.unit_no, c.title, v.viewer_id, p.display_name, v.created_at
    from public.site_charge_views v
    join public.site_unit_charges c on c.id = v.charge_id
    join public.site_units u on u.id = c.unit_id
    left join public.profiles p on p.id = v.viewer_id
    where v.group_id = p_group_id
    order by v.created_at desc limit 200;
end;
$$;
grant execute on function public.site_fin_views(uuid) to authenticated;

create or replace function public.site_fin_outbox_list(p_group_id uuid)
returns table(id bigint, recipient_id uuid, recipient_name text, title text, body text, scheduled_at timestamptz, sent_at timestamptz, created_at timestamptz)
language plpgsql stable security definer set search_path = public
as $$
begin
  perform public.site_fin_require_manager(p_group_id);
  return query
    select o.id, o.recipient_id, p.display_name, o.title, o.body, o.scheduled_at, o.sent_at, o.created_at
    from public.site_notification_outbox o
    left join public.profiles p on p.id = o.recipient_id
    where o.group_id = p_group_id and o.sent_at is null
    order by o.scheduled_at asc;
end;
$$;
grant execute on function public.site_fin_outbox_list(uuid) to authenticated;

create or replace function public.site_fin_outbox_send_now(p_group_id uuid)
returns integer language plpgsql security definer set search_path = public
as $$
declare v_count int;
begin
  perform public.site_fin_require_manager(p_group_id);
  update public.site_notification_outbox set scheduled_at = now()
  where group_id = p_group_id and sent_at is null;
  get diagnostics v_count = row_count;
  perform public.site_fin_audit(p_group_id, 'outbox_send_now', 'notification_outbox', null, jsonb_build_object('count', v_count));
  return v_count;
end;
$$;
grant execute on function public.site_fin_outbox_send_now(uuid) to authenticated;

-- ---------------------------------------------------------------- özet
create or replace function public.site_fin_summary(p_group_id uuid)
returns table(total_units bigint, total_people bigint, open_charge_count bigint, open_charge_total numeric, overdue_charge_total numeric, pending_payment_count bigint)
language plpgsql stable security definer set search_path = public
as $$
begin
  if not public.is_group_member(p_group_id) and not public.is_group_manager(p_group_id) then raise exception 'Yetkisiz.'; end if;
  return query
    select
      (select count(*) from public.site_units where group_id=p_group_id),
      (select count(*) from public.site_unit_people where group_id=p_group_id and ended_at is null),
      (select count(*) from public.site_unit_charges where group_id=p_group_id and status in ('open','partial','disputed')),
      (select coalesce(sum(amount-paid_amount),0) from public.site_unit_charges where group_id=p_group_id and status in ('open','partial','disputed')),
      (select coalesce(sum(amount-paid_amount),0) from public.site_unit_charges where group_id=p_group_id and status in ('open','partial','disputed') and due_date < current_date),
      (select count(*) from public.site_payments where group_id=p_group_id and status='pending');
end;
$$;
grant execute on function public.site_fin_summary(uuid) to authenticated;
