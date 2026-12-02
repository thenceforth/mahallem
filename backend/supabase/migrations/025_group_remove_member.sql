-- Grup yöneticisinin üyeyi/davetliyi gruptan çıkarması
begin;
create or replace function public.group_remove_member(p_group_id uuid, p_profile_id uuid)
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
  if not public.is_group_manager(p_group_id) then
    raise exception 'Bu gruptan kişi çıkarmak için grup yöneticisi olmalısın.';
  end if;
  select g.owner_id, g.name into v_owner, v_group from public.groups g where g.id = p_group_id;
  if v_owner is null then raise exception 'Grup bulunamadı.'; end if;
  if p_profile_id = v_owner then raise exception 'Grup kurucusu gruptan çıkarılamaz.'; end if;
  select p.display_name into v_name from public.profiles p where p.id = p_profile_id;
  select gm.status into v_status from public.group_members gm where gm.group_id = p_group_id and gm.profile_id = p_profile_id;
  if v_status is null or v_status not in ('active', 'invited') then
    raise exception 'Bu kişi grupta bulunmuyor.';
  end if;
  update public.group_members
    set status = 'left'
    where group_id = p_group_id and profile_id = p_profile_id and status in ('active', 'invited');
  update public.notifications
    set read_at = now()
    where profile_id = p_profile_id
      and kind = 'group_invite'
      and read_at is null
      and title = 'Grup daveti: ' || v_group;
  insert into public.notifications (profile_id, kind, title, body, link_view)
  values (p_profile_id, 'group_remove', 'Gruptan çıkarıldın',
          '“' || v_group || '” grubundan çıkarıldın.', 'groups');
  return coalesce(v_name, 'Kişi');
end;
$$;
grant execute on function public.group_remove_member(uuid, uuid) to authenticated;
commit;
