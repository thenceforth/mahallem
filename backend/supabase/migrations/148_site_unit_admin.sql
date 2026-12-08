-- Site yönetimi: daire düzenleme ve silme.
create or replace function public.site_update_unit(p_unit_id uuid, p_unit_no text, p_floor text)
returns void language plpgsql security definer set search_path = 'public'
as $$
declare
  v_group uuid;
  v_building uuid;
  v_no text := trim(coalesce(p_unit_no,''));
  v_floor text := nullif(trim(coalesce(p_floor,'')), '');
begin
  select group_id, building_id into v_group, v_building
  from public.site_units where id = p_unit_id;
  if v_group is null then raise exception 'Daire bulunamadı.'; end if;
  perform public.site_require_manager(v_group);
  if char_length(v_no) < 1 or char_length(v_no) > 20 then
    raise exception 'Daire numarası 1–20 karakter olmalı.';
  end if;
  if char_length(coalesce(v_floor,'')) > 20 then
    raise exception 'Kat bilgisi en fazla 20 karakter olabilir.';
  end if;
  if exists (
    select 1 from public.site_units
    where building_id = v_building and unit_no = v_no and id <> p_unit_id
  ) then
    raise exception 'Bu binada aynı numarada başka bir daire var.';
  end if;
  update public.site_units
  set unit_no = v_no, floor = v_floor
  where id = p_unit_id;
end;
$$;
revoke all on function public.site_update_unit(uuid,text,text) from public, anon;
grant execute on function public.site_update_unit(uuid,text,text) to authenticated;

create or replace function public.site_delete_unit(p_unit_id uuid)
returns void language plpgsql security definer set search_path = 'public'
as $$
declare
  v_group uuid;
begin
  select group_id into v_group from public.site_units where id = p_unit_id;
  if v_group is null then raise exception 'Daire bulunamadı.'; end if;
  perform public.site_require_manager(v_group);
  if exists (select 1 from public.site_unit_charges where unit_id = p_unit_id) then
    raise exception 'Bu daireye bağlı borç kaydı var. Daireyi silmeden önce borçları kapatmalısın.';
  end if;
  delete from public.site_units where id = p_unit_id;
end;
$$;
revoke all on function public.site_delete_unit(uuid) from public, anon;
grant execute on function public.site_delete_unit(uuid) to authenticated;
