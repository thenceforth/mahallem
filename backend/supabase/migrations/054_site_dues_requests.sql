-- Site grupları: aidat takibi ve arıza/talep yönetimi
begin;

create table if not exists public.site_dues (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups(id) on delete cascade,
  unit_id uuid not null references public.site_units(id) on delete cascade,
  period date not null,
  amount numeric(12,2) not null check (amount > 0),
  due_date date,
  status text not null default 'pending' check (status in ('pending', 'paid', 'waived')),
  paid_amount numeric(12,2) not null default 0,
  paid_at timestamptz,
  paid_by uuid references public.profiles(id) on delete set null,
  note text,
  created_by uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (unit_id, period)
);
create index if not exists site_dues_group_period_idx on public.site_dues (group_id, period desc);
alter table public.site_dues enable row level security;
revoke all on public.site_dues from anon, authenticated;

create table if not exists public.site_requests (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups(id) on delete cascade,
  created_by uuid not null references public.profiles(id) on delete cascade,
  building_id uuid references public.site_buildings(id) on delete set null,
  unit_id uuid references public.site_units(id) on delete set null,
  title text not null,
  description text,
  category text not null default 'diger' check (category in ('ariza','temizlik','guvenlik','diger')),
  priority text not null default 'normal' check (priority in ('low','normal','high','urgent')),
  status text not null default 'open' check (status in ('open','in_progress','resolved','closed')),
  manager_note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  resolved_at timestamptz
);
create index if not exists site_requests_group_idx on public.site_requests (group_id, status, created_at desc);
alter table public.site_requests enable row level security;
revoke all on public.site_requests from anon, authenticated;

create or replace function public.site_dues_list(p_group_id uuid)
returns table(due_id uuid, unit_id uuid, building_name text, unit_no text, resident_id uuid, resident_display text,
              period date, amount numeric, due_date date, status text, paid_amount numeric, paid_at timestamptz, note text)
language plpgsql stable security definer set search_path = public
as $$
declare v_manager boolean;
begin
  if auth.uid() is null or (not public.is_group_member(p_group_id) and not public.is_group_manager(p_group_id)) then
    raise exception 'Aidatları görmek için grup üyesi olmalısın.';
  end if;
  v_manager := public.is_group_manager(p_group_id);
  return query
    select d.id, u.id, b.name, u.unit_no, u.resident_id, p.display_name,
           d.period, d.amount, d.due_date, d.status, d.paid_amount, d.paid_at, d.note
    from public.site_dues d
    join public.site_units u on u.id = d.unit_id
    join public.site_buildings b on b.id = u.building_id
    left join public.profiles p on p.id = u.resident_id
    where d.group_id = p_group_id
      and (v_manager or u.resident_id = auth.uid())
    order by d.period desc, b.created_at asc, u.unit_no asc;
end;
$$;
grant execute on function public.site_dues_list(uuid) to authenticated;

create or replace function public.site_dues_generate(p_group_id uuid, p_period date, p_amount numeric, p_due_date date)
returns integer language plpgsql security definer set search_path = public
as $$
declare v_period date; v_count integer := 0; v_group text;
begin
  perform public.site_require_manager(p_group_id);
  if p_amount is null or p_amount <= 0 then raise exception 'Aidat tutarı sıfırdan büyük olmalı.'; end if;
  if p_period is null then raise exception 'Dönem gerekli.'; end if;
  v_period := date_trunc('month', p_period)::date;
  select name into v_group from public.groups where id = p_group_id;
  insert into public.site_dues (group_id, unit_id, period, amount, due_date, created_by)
  select p_group_id, u.id, v_period, p_amount, coalesce(p_due_date, v_period + 9), auth.uid()
  from public.site_units u where u.group_id = p_group_id
  on conflict (unit_id, period) do nothing;
  get diagnostics v_count = row_count;
  if v_count > 0 then
    insert into public.notifications (profile_id, kind, title, body, link_view)
    select distinct u.resident_id, 'group_activity', 'Yeni aidat dönemi',
           coalesce(v_group, 'Site') || ' · ' || to_char(v_period, 'MM.YYYY') || ' aidatı: ' || p_amount::text || ' ₺',
           'groups'
    from public.site_units u
    join public.profiles pr on pr.id = u.resident_id and pr.deleted_at is null
    where u.group_id = p_group_id and u.resident_id is not null;
  end if;
  return v_count;
end;
$$;
grant execute on function public.site_dues_generate(uuid, date, numeric, date) to authenticated;

create or replace function public.site_due_mark_paid(p_due_id uuid, p_note text)
returns void language plpgsql security definer set search_path = public
as $$
declare v_group uuid; v_amount numeric; v_unit uuid; v_resident uuid; v_period date; v_building text; v_unit_no text; v_group_name text; v_status text;
begin
  select d.group_id, d.amount, d.unit_id, u.resident_id, d.period, b.name, u.unit_no, g.name, d.status
    into v_group, v_amount, v_unit, v_resident, v_period, v_building, v_unit_no, v_group_name, v_status
  from public.site_dues d
  join public.site_units u on u.id = d.unit_id
  join public.site_buildings b on b.id = u.building_id
  join public.groups g on g.id = d.group_id
  where d.id = p_due_id;
  if v_group is null then raise exception 'Aidat kaydı bulunamadı.'; end if;
  perform public.site_require_manager(v_group);
  if v_status = 'paid' then raise exception 'Bu aidat zaten ödenmiş olarak işaretlenmiş.'; end if;
  update public.site_dues set status = 'paid', paid_amount = amount, paid_at = now(), paid_by = auth.uid(), note = nullif(trim(coalesce(p_note,'')), '') where id = p_due_id;
  insert into public.group_ledger (group_id, created_by, kind, title, amount, entry_date, note)
  values (v_group, auth.uid(), 'income', 'Aidat ' || to_char(v_period, 'MM.YYYY') || ' · ' || v_building || ' ' || v_unit_no, v_amount, current_date, nullif(trim(coalesce(p_note,'')), ''));
  if v_resident is not null then
    insert into public.notifications (profile_id, kind, title, body, link_view)
    values (v_resident, 'group_activity', 'Aidat ödemeniz kaydedildi',
            v_group_name || ' · ' || to_char(v_period, 'MM.YYYY') || ' · ' || v_amount::text || ' ₺', 'groups');
  end if;
end;
$$;
grant execute on function public.site_due_mark_paid(uuid, text) to authenticated;

create or replace function public.site_dues_remind(p_group_id uuid, p_period date)
returns integer language plpgsql security definer set search_path = public
as $$
declare v_period date; v_count integer := 0;
begin
  perform public.site_require_manager(p_group_id);
  v_period := date_trunc('month', p_period)::date;
  insert into public.notifications (profile_id, kind, title, body, link_view)
  select distinct u.resident_id, 'group_activity', 'Aidat hatırlatması',
         g.name || ' · ' || to_char(v_period, 'MM.YYYY') || ' dönemi aidat ödemeniz bekliyor.', 'groups'
  from public.site_dues d
  join public.site_units u on u.id = d.unit_id
  join public.groups g on g.id = d.group_id
  join public.profiles pr on pr.id = u.resident_id and pr.deleted_at is null
  where d.group_id = p_group_id and d.period = v_period and d.status = 'pending' and u.resident_id is not null;
  get diagnostics v_count = row_count;
  return v_count;
end;
$$;
grant execute on function public.site_dues_remind(uuid, date) to authenticated;

create or replace function public.site_requests_list(p_group_id uuid)
returns table(request_id uuid, created_by uuid, creator_display text, building_name text, unit_no text,
              title text, description text, category text, priority text, status text, manager_note text,
              created_at timestamptz, updated_at timestamptz, resolved_at timestamptz)
language plpgsql stable security definer set search_path = public
as $$
declare v_manager boolean;
begin
  if auth.uid() is null or (not public.is_group_member(p_group_id) and not public.is_group_manager(p_group_id)) then
    raise exception 'Talepleri görmek için grup üyesi olmalısın.';
  end if;
  v_manager := public.is_group_manager(p_group_id);
  return query
    select r.id, r.created_by, p.display_name, b.name, u.unit_no,
           r.title, r.description, r.category, r.priority, r.status, r.manager_note,
           r.created_at, r.updated_at, r.resolved_at
    from public.site_requests r
    join public.profiles p on p.id = r.created_by
    left join public.site_buildings b on b.id = r.building_id
    left join public.site_units u on u.id = r.unit_id
    where r.group_id = p_group_id
      and (v_manager or r.created_by = auth.uid() or exists (
        select 1 from public.site_units mu where mu.id = r.unit_id and mu.resident_id = auth.uid()
      ))
    order by case r.status when 'open' then 0 when 'in_progress' then 1 when 'resolved' then 2 else 3 end,
             case r.priority when 'urgent' then 0 when 'high' then 1 when 'normal' then 2 else 3 end,
             r.created_at desc;
end;
$$;
grant execute on function public.site_requests_list(uuid) to authenticated;

create or replace function public.site_request_add(
  p_group_id uuid, p_title text, p_description text, p_category text, p_priority text, p_unit_id uuid
)
returns uuid language plpgsql security definer set search_path = public
as $$
declare v_id uuid; v_building uuid; v_unit uuid; v_group_name text; v_manager uuid;
begin
  if auth.uid() is null or (not public.is_group_member(p_group_id) and not public.is_group_manager(p_group_id)) then
    raise exception 'Talep oluşturmak için grup üyesi olmalısın.';
  end if;
  if length(trim(coalesce(p_title,''))) < 2 then raise exception 'Talep başlığı gerekli.'; end if;
  if p_category not in ('ariza','temizlik','guvenlik','diger') then raise exception 'Geçersiz kategori.'; end if;
  if p_priority not in ('low','normal','high','urgent') then raise exception 'Geçersiz öncelik.'; end if;
  if p_unit_id is not null then
    select id, building_id into v_unit, v_building from public.site_units where id = p_unit_id and group_id = p_group_id;
    if v_unit is null then raise exception 'Daire bulunamadı.'; end if;
    if not public.is_group_manager(p_group_id) and not exists (select 1 from public.site_units where id = p_unit_id and resident_id = auth.uid()) then
      raise exception 'Yalnızca size atanmış daire için talep açabilirsiniz.';
    end if;
  end if;
  select name, owner_id into v_group_name, v_manager from public.groups where id = p_group_id;
  insert into public.site_requests (group_id, created_by, building_id, unit_id, title, description, category, priority)
  values (p_group_id, auth.uid(), v_building, v_unit, trim(p_title), nullif(trim(coalesce(p_description,'')), ''), p_category, p_priority)
  returning id into v_id;
  insert into public.notifications (profile_id, kind, title, body, link_view)
  select distinct m.profile_id, 'group_activity', 'Yeni arıza/talep: ' || trim(p_title),
         coalesce(v_group_name, 'Site') || ' · ' || (case p_category when 'ariza' then 'Arıza' when 'temizlik' then 'Temizlik' when 'guvenlik' then 'Güvenlik' else 'Diğer' end), 'groups'
  from public.group_members m
  where m.group_id = p_group_id and m.status = 'active'
    and (m.role in ('kurucu','yonetici') or m.profile_id = v_manager);
  return v_id;
end;
$$;
grant execute on function public.site_request_add(uuid, text, text, text, text, uuid) to authenticated;

create or replace function public.site_request_update(p_request_id uuid, p_status text, p_manager_note text)
returns void language plpgsql security definer set search_path = public
as $$
declare v_group uuid; v_creator uuid; v_title text;
begin
  select group_id, created_by, title into v_group, v_creator, v_title from public.site_requests where id = p_request_id;
  if v_group is null then raise exception 'Talep bulunamadı.'; end if;
  perform public.site_require_manager(v_group);
  if p_status not in ('open','in_progress','resolved','closed') then raise exception 'Geçersiz durum.'; end if;
  update public.site_requests
  set status = p_status,
      manager_note = nullif(trim(coalesce(p_manager_note,'')), ''),
      updated_at = now(),
      resolved_at = case when p_status in ('resolved','closed') then now() else null end
  where id = p_request_id;
  insert into public.notifications (profile_id, kind, title, body, link_view)
  values (v_creator, 'group_activity', 'Talebiniz güncellendi: ' || v_title,
          'Durum: ' || case p_status when 'open' then 'Açık' when 'in_progress' then 'İşlemde' when 'resolved' then 'Çözüldü' else 'Kapatıldı' end, 'groups');
end;
$$;
grant execute on function public.site_request_update(uuid, text, text) to authenticated;

create or replace function public.group_auto_modules()
returns trigger language plpgsql security definer set search_path = public
as $$
begin
  if new.kind = 'site' then
    insert into public.group_modules (group_id, module_id) values
      (new.id,'site_yonetimi'),(new.id,'kasa'),(new.id,'anket'),(new.id,'gorus_oneri'),(new.id,'toplanti'),(new.id,'duyuru'),(new.id,'gorev'),(new.id,'bina_daire'),(new.id,'site_hizmet')
    on conflict (group_id, module_id) do nothing;
  elsif new.kind = 'veli' then
    insert into public.group_modules (group_id, module_id) values
      (new.id,'veli_yonetimi'),(new.id,'kasa'),(new.id,'anket'),(new.id,'gorus_oneri'),(new.id,'toplanti'),(new.id,'veli_gorusme'),(new.id,'duyuru'),(new.id,'gorev'),(new.id,'sinif_yonetimi')
    on conflict (group_id, module_id) do nothing;
  end if;
  return new;
end;
$$;

insert into public.group_modules (group_id, module_id)
select g.id, 'site_hizmet' from public.groups g where g.kind = 'site'
on conflict (group_id, module_id) do nothing;

commit;
