begin;
create or replace function public.group_transfer_management(p_group_id uuid, p_profile_id uuid)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_owner uuid;
  v_group text;
  v_name text;
  v_status text;
begin
  if auth.uid() is null then raise exception 'Giriş gerekli.'; end if;
  select g.owner_id, g.name into v_owner, v_group from public.groups g where g.id = p_group_id;
  if v_owner is null then raise exception 'Grup bulunamadı.'; end if;
  if v_owner <> auth.uid() then
    raise exception 'Yönetimi yalnızca grup kurucusu devredebilir.';
  end if;
  if p_profile_id = auth.uid() then raise exception 'Yönetimi kendine devredemezsin.'; end if;
  select gm.status into v_status from public.group_members gm where gm.group_id = p_group_id and gm.profile_id = p_profile_id;
  if v_status is distinct from 'active' then
    raise exception 'Yönetim devredilecek kişi aktif grup üyesi olmalı.';
  end if;
  select p.display_name into v_name from public.profiles p where p.id = p_profile_id;
  if v_name is null then raise exception 'Kişi bulunamadı.'; end if;
  update public.groups set owner_id = p_profile_id where id = p_group_id;
  update public.group_members set role = 'uye'
    where group_id = p_group_id and profile_id = auth.uid() and role in ('kurucu', 'yonetici');
  update public.group_members set role = 'kurucu'
    where group_id = p_group_id and profile_id = p_profile_id and status = 'active';
  insert into public.notifications (profile_id, kind, title, body, link_view)
  values (p_profile_id, 'group_owner', 'Grup yönetimi sana devredildi',
          '“' || v_group || '” grubunun yönetimi sana devredildi. Artık site yöneticisi sensin.', 'groups');
  return v_name;
end;
$$;
grant execute on function public.group_transfer_management(uuid, uuid) to authenticated;
commit;
