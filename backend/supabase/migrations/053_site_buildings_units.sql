-- Site grupları için bina/daire yönetimi ve daire bazlı bilgilendirme
begin;

create table if not exists public.site_buildings (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups(id) on delete cascade,
  name text not null,
  created_at timestamptz not null default now(),
  unique (group_id, name)
);
create index if not exists site_buildings_group_idx on public.site_buildings (group_id);
alter table public.site_buildings enable row level security;
revoke all on public.site_buildings from anon, authenticated;

create table if not exists public.site_units (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups(id) on delete cascade,
  building_id uuid not null references public.site_buildings(id) on delete cascade,
  unit_no text not null,
  floor text,
  resident_id uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  unique (building_id, unit_no)
);
create index if not exists site_units_group_idx on public.site_units (group_id, building_id);
create index if not exists site_units_resident_idx on public.site_units (resident_id);
alter table public.site_units enable row level security;
revoke all on public.site_units from anon, authenticated;

create table if not exists public.site_unit_notices (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups(id) on delete cascade,
  created_by uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  body text,
  target_type text not null check (target_type in ('all', 'building', 'unit')),
  building_id uuid references public.site_buildings(id) on delete set null,
  unit_id uuid references public.site_units(id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists site_unit_notices_group_idx on public.site_unit_notices (group_id, created_at desc);
alter table public.site_unit_notices enable row level security;
revoke all on public.site_unit_notices from anon, authenticated;

create or replace function public.site_require_manager(p_group_id uuid)
returns void language plpgsql security definer set search_path = public
as $$
begin
  if not public.is_group_manager(p_group_id) then
    raise exception 'Bu işlem için site yöneticisi olmalısın.';
  end if;
  if not exists (select 1 from public.groups where id = p_group_id and kind = 'site' and deleted_at is null) then
    raise exception 'Bu işlem yalnızca site yönetimi gruplarında yapılabilir.';
  end if;
end;
$$;

create or replace function public.site_building_list(p_group_id uuid)
returns table(building_id uuid, name text, unit_count bigint, assigned_count bigint)
language plpgsql stable security definer set search_path = public
as $$
begin
  if auth.uid() is null or (not public.is_group_member(p_group_id) and not public.is_group_manager(p_group_id)) then
    raise exception 'Bu site yapısını görmek için grup üyesi olmalısın.';
  end if;
  return query
    select b.id, b.name,
      (select count(*) from public.site_units u where u.building_id = b.id),
      (select count(*) from public.site_units u where u.building_id = b.id and u.resident_id is not null)
    from public.site_buildings b where b.group_id = p_group_id
    order by b.created_at asc;
end;
$$;
grant execute on function public.site_building_list(uuid) to authenticated;

create or replace function public.site_unit_list(p_group_id uuid)
returns table(unit_id uuid, building_id uuid, building_name text, unit_no text, floor text, resident_id uuid, resident_display text, resident_no text)
language plpgsql stable security definer set search_path = public
as $$
declare v_manager boolean;
begin
  if auth.uid() is null or (not public.is_group_member(p_group_id) and not public.is_group_manager(p_group_id)) then
    raise exception 'Bu daireleri görmek için grup üyesi olmalısın.';
  end if;
  v_manager := public.is_group_manager(p_group_id);
  return query
    select u.id, u.building_id, b.name, u.unit_no, u.floor, u.resident_id, p.display_name, p.user_no
    from public.site_units u
    join public.site_buildings b on b.id = u.building_id
    left join public.profiles p on p.id = u.resident_id
    where u.group_id = p_group_id
      and (v_manager or u.resident_id = auth.uid())
    order by b.created_at asc, u.unit_no asc;
end;
$$;
grant execute on function public.site_unit_list(uuid) to authenticated;

create or replace function public.site_add_building(p_group_id uuid, p_name text)
returns uuid language plpgsql security definer set search_path = public
as $$
declare v_id uuid;
begin
  perform public.site_require_manager(p_group_id);
  if length(trim(coalesce(p_name,''))) < 2 then raise exception 'Bina adı en az 2 karakter olmalı.'; end if;
  if (select count(*) from public.site_buildings where group_id = p_group_id) >= 30 then
    raise exception 'Bir site grubunda en fazla 30 bina kaydı olabilir.';
  end if;
  insert into public.site_buildings (group_id, name) values (p_group_id, trim(p_name)) returning id into v_id;
  return v_id;
end;
$$;
grant execute on function public.site_add_building(uuid, text) to authenticated;

create or replace function public.site_delete_building(p_building_id uuid)
returns void language plpgsql security definer set search_path = public
as $$
declare v_group uuid;
begin
  select group_id into v_group from public.site_buildings where id = p_building_id;
  if v_group is null then raise exception 'Bina bulunamadı.'; end if;
  perform public.site_require_manager(v_group);
  delete from public.site_buildings where id = p_building_id;
end;
$$;
grant execute on function public.site_delete_building(uuid) to authenticated;

create or replace function public.site_add_units(p_group_id uuid, p_building_id uuid, p_start_no integer, p_count integer, p_floor text)
returns integer language plpgsql security definer set search_path = public
as $$
declare i integer; v_added integer := 0; v_unit text; v_total integer;
begin
  perform public.site_require_manager(p_group_id);
  if not exists (select 1 from public.site_buildings where id = p_building_id and group_id = p_group_id) then
    raise exception 'Bina bulunamadı.';
  end if;
  if p_start_no is null or p_start_no < 1 then raise exception 'Başlangıç daire numarası geçersiz.'; end if;
  if p_count is null or p_count < 1 or p_count > 100 then raise exception 'Bir seferde 1–100 daire eklenebilir.'; end if;
  select count(*) into v_total from public.site_units where group_id = p_group_id;
  if v_total + p_count > 500 then raise exception 'Bir site grubunda en fazla 500 daire olabilir.'; end if;
  for i in 0..(p_count - 1) loop
    v_unit := (p_start_no + i)::text;
    insert into public.site_units (group_id, building_id, unit_no, floor)
    values (p_group_id, p_building_id, v_unit, nullif(trim(coalesce(p_floor,'')), ''))
    on conflict (building_id, unit_no) do nothing;
    if found then v_added := v_added + 1; end if;
  end loop;
  return v_added;
end;
$$;
grant execute on function public.site_add_units(uuid, uuid, integer, integer, text) to authenticated;

create or replace function public.site_assign_unit(p_unit_id uuid, p_profile_id uuid)
returns void language plpgsql security definer set search_path = public
as $$
declare v_group uuid;
begin
  select group_id into v_group from public.site_units where id = p_unit_id;
  if v_group is null then raise exception 'Daire bulunamadı.'; end if;
  perform public.site_require_manager(v_group);
  if p_profile_id is not null and not exists (
    select 1 from public.group_members where group_id = v_group and profile_id = p_profile_id and status = 'active'
  ) then
    raise exception 'Daireye yalnızca aktif grup üyesi atanabilir.';
  end if;
  update public.site_units set resident_id = p_profile_id where id = p_unit_id;
end;
$$;
grant execute on function public.site_assign_unit(uuid, uuid) to authenticated;

create or replace function public.site_unit_notice_add(
  p_group_id uuid, p_title text, p_body text, p_target_type text, p_building_id uuid, p_unit_id uuid
)
returns uuid language plpgsql security definer set search_path = public
as $$
declare v_id uuid; v_group text; v_count integer := 0;
begin
  perform public.site_require_manager(p_group_id);
  if length(trim(coalesce(p_title,''))) < 2 then raise exception 'Bilgilendirme başlığı gerekli.'; end if;
  if p_target_type not in ('all','building','unit') then raise exception 'Geçersiz hedef.'; end if;
  select name into v_group from public.groups where id = p_group_id;
  if p_target_type = 'building' and not exists (select 1 from public.site_buildings where id = p_building_id and group_id = p_group_id) then
    raise exception 'Bina bulunamadı.';
  end if;
  if p_target_type = 'unit' and not exists (select 1 from public.site_units where id = p_unit_id and group_id = p_group_id) then
    raise exception 'Daire bulunamadı.';
  end if;

  insert into public.site_unit_notices (group_id, created_by, title, body, target_type, building_id, unit_id)
  values (p_group_id, auth.uid(), trim(p_title), nullif(trim(coalesce(p_body,'')), ''), p_target_type,
          case when p_target_type = 'building' then p_building_id else null end,
          case when p_target_type = 'unit' then p_unit_id else null end)
  returning id into v_id;

  insert into public.notifications (profile_id, kind, title, body, link_view)
  select distinct target.profile_id, 'group_activity', 'Daire bilgilendirmesi: ' || trim(p_title),
         coalesce(v_group, 'Site') || ' · ' || trim(p_title), 'groups'
  from (
    select gm.profile_id
    from public.group_members gm
    where gm.group_id = p_group_id and gm.status = 'active'
      and (
        p_target_type = 'all'
        or (p_target_type = 'building' and exists (
          select 1 from public.site_units u where u.building_id = p_building_id and u.resident_id = gm.profile_id
        ))
        or (p_target_type = 'unit' and exists (
          select 1 from public.site_units u where u.id = p_unit_id and u.resident_id = gm.profile_id
        ))
      )
  ) target
  join public.profiles pr on pr.id = target.profile_id and pr.deleted_at is null;

  return v_id;
end;
$$;
grant execute on function public.site_unit_notice_add(uuid, text, text, text, uuid, uuid) to authenticated;

create or replace function public.site_unit_notices_list(p_group_id uuid)
returns table(id uuid, title text, body text, target_type text, building_name text, unit_no text, creator_display text, created_at timestamptz)
language plpgsql stable security definer set search_path = public
as $$
declare v_manager boolean;
begin
  if auth.uid() is null or (not public.is_group_member(p_group_id) and not public.is_group_manager(p_group_id)) then
    raise exception 'Bu bilgilendirmeleri görmek için grup üyesi olmalısın.';
  end if;
  v_manager := public.is_group_manager(p_group_id);
  return query
    select n.id, n.title, n.body, n.target_type, b.name, u.unit_no, p.display_name, n.created_at
    from public.site_unit_notices n
    join public.profiles p on p.id = n.created_by
    left join public.site_buildings b on b.id = n.building_id
    left join public.site_units u on u.id = n.unit_id
    where n.group_id = p_group_id
      and (
        v_manager
        or n.target_type = 'all'
        or (n.target_type = 'building' and exists (
          select 1 from public.site_units my where my.building_id = n.building_id and my.resident_id = auth.uid()
        ))
        or (n.target_type = 'unit' and exists (
          select 1 from public.site_units my where my.id = n.unit_id and my.resident_id = auth.uid()
        ))
      )
    order by n.created_at desc;
end;
$$;
grant execute on function public.site_unit_notices_list(uuid) to authenticated;

-- Site grubuna bina/daire modülü
create or replace function public.group_auto_modules()
returns trigger language plpgsql security definer set search_path = public
as $$
begin
  if new.kind = 'site' then
    insert into public.group_modules (group_id, module_id) values
      (new.id,'site_yonetimi'),(new.id,'kasa'),(new.id,'anket'),(new.id,'gorus_oneri'),(new.id,'toplanti'),(new.id,'duyuru'),(new.id,'gorev'),(new.id,'bina_daire')
    on conflict (group_id, module_id) do nothing;
  elsif new.kind = 'veli' then
    insert into public.group_modules (group_id, module_id) values
      (new.id,'veli_yonetimi'),(new.id,'kasa'),(new.id,'anket'),(new.id,'gorus_oneri'),(new.id,'toplanti'),(new.id,'veli_gorusme'),(new.id,'duyuru'),(new.id,'gorev')
    on conflict (group_id, module_id) do nothing;
  end if;
  return new;
end;
$$;

insert into public.group_modules (group_id, module_id)
select g.id, 'bina_daire' from public.groups g where g.kind = 'site'
on conflict (group_id, module_id) do nothing;

commit;
