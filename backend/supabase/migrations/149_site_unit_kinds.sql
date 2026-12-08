-- Site yapısında dairelerin yanında dükkanlar da tutulabilsin.
begin;

alter table public.site_units add column if not exists kind text not null default 'daire';

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.site_units'::regclass and conname = 'site_units_kind_check'
  ) then
    alter table public.site_units
      add constraint site_units_kind_check check (kind in ('daire','dukkan'));
  end if;
end;
$$;

-- Aynı binada Daire 1 ile Dükkan 1 bir arada olabilsin.
alter table public.site_units drop constraint if exists site_units_building_id_unit_no_key;
create unique index if not exists site_units_building_kind_no_uq
  on public.site_units (building_id, kind, unit_no);

drop function if exists public.site_unit_list(uuid);
create function public.site_unit_list(p_group_id uuid)
returns table(unit_id uuid, building_id uuid, building_name text, unit_no text, floor text, kind text, resident_id uuid, resident_display text, resident_no text)
language plpgsql stable security definer set search_path = public
as $$
declare v_manager boolean;
begin
  if auth.uid() is null or (not public.is_group_member(p_group_id) and not public.is_group_manager(p_group_id)) then
    raise exception 'Bu daireleri görmek için grup üyesi olmalısın.';
  end if;
  v_manager := public.is_group_manager(p_group_id);
  return query
    select u.id, u.building_id, b.name, u.unit_no, u.floor, u.kind, u.resident_id, p.display_name, p.user_no
    from public.site_units u
    join public.site_buildings b on b.id = u.building_id
    left join public.profiles p on p.id = u.resident_id
    where u.group_id = p_group_id
      and (v_manager or u.resident_id = auth.uid())
    order by b.created_at asc,
      case u.kind when 'daire' then 0 else 1 end,
      nullif(regexp_replace(u.unit_no, '\D', '', 'g'), '')::int nulls last,
      u.unit_no asc;
end;
$$;
revoke all on function public.site_unit_list(uuid) from public, anon;
grant execute on function public.site_unit_list(uuid) to authenticated;

create or replace function public.site_add_units_kind(
  p_group_id uuid, p_building_id uuid, p_start_no integer, p_count integer, p_floor text, p_kind text default 'daire')
returns integer language plpgsql security definer set search_path = public
as $$
declare
  i integer;
  v_added integer := 0;
  v_unit text;
  v_total integer;
  v_kind text := lower(trim(coalesce(p_kind,'daire')));
begin
  perform public.site_require_manager(p_group_id);
  if v_kind not in ('daire','dukkan') then raise exception 'Geçersiz yapı türü.'; end if;
  if not exists (select 1 from public.site_buildings where id = p_building_id and group_id = p_group_id) then
    raise exception 'Bina bulunamadı.';
  end if;
  if p_start_no is null or p_start_no < 1 then raise exception 'Başlangıç numarası geçersiz.'; end if;
  if p_count is null or p_count < 1 or p_count > 100 then raise exception 'Bir seferde 1–100 birim eklenebilir.'; end if;
  select count(*) into v_total from public.site_units where group_id = p_group_id;
  if v_total + p_count > 500 then raise exception 'Bir site grubunda en fazla 500 daire/dükkan olabilir.'; end if;
  for i in 0..(p_count - 1) loop
    v_unit := (p_start_no + i)::text;
    insert into public.site_units (group_id, building_id, unit_no, floor, kind)
    values (p_group_id, p_building_id, v_unit, nullif(trim(coalesce(p_floor,'')), ''), v_kind)
    on conflict (building_id, kind, unit_no) do nothing;
    if found then v_added := v_added + 1; end if;
  end loop;
  return v_added;
end;
$$;
revoke all on function public.site_add_units_kind(uuid,uuid,integer,integer,text,text) from public, anon;
grant execute on function public.site_add_units_kind(uuid,uuid,integer,integer,text,text) to authenticated;

-- Eski çağrılar daire olarak çalışmaya devam eder.
create or replace function public.site_add_units(
  p_group_id uuid, p_building_id uuid, p_start_no integer, p_count integer, p_floor text)
returns integer language plpgsql security definer set search_path = public
as $$
begin
  return public.site_add_units_kind(p_group_id, p_building_id, p_start_no, p_count, p_floor, 'daire');
end;
$$;
revoke all on function public.site_add_units(uuid,uuid,integer,integer,text) from public, anon;
grant execute on function public.site_add_units(uuid,uuid,integer,integer,text) to authenticated;

create or replace function public.site_update_unit(p_unit_id uuid, p_unit_no text, p_floor text)
returns void language plpgsql security definer set search_path = 'public'
as $$
declare
  v_group uuid;
  v_building uuid;
  v_kind text;
  v_no text := trim(coalesce(p_unit_no,''));
  v_floor text := nullif(trim(coalesce(p_floor,'')), '');
begin
  select group_id, building_id, kind into v_group, v_building, v_kind
  from public.site_units where id = p_unit_id;
  if v_group is null then raise exception 'Daire/dükkan bulunamadı.'; end if;
  perform public.site_require_manager(v_group);
  if char_length(v_no) < 1 or char_length(v_no) > 20 then
    raise exception 'Numara 1–20 karakter olmalı.';
  end if;
  if char_length(coalesce(v_floor,'')) > 20 then
    raise exception 'Kat bilgisi en fazla 20 karakter olabilir.';
  end if;
  if exists (
    select 1 from public.site_units
    where building_id = v_building and kind = v_kind and unit_no = v_no and id <> p_unit_id
  ) then
    raise exception 'Bu binada aynı türde ve aynı numarada başka bir birim var.';
  end if;
  update public.site_units set unit_no = v_no, floor = v_floor where id = p_unit_id;
end;
$$;
revoke all on function public.site_update_unit(uuid,text,text) from public, anon;
grant execute on function public.site_update_unit(uuid,text,text) to authenticated;

commit;
