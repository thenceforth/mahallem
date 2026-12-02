begin;
create or replace function public.group_respond_invitation(p_group_id uuid, p_accept boolean)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_group text;
  v_owner uuid;
  v_name text;
begin
  if auth.uid() is null then raise exception 'Giriş gerekli.'; end if;
  select g.name, g.owner_id into v_group, v_owner from public.groups g where g.id = p_group_id;
  if v_group is null then raise exception 'Grup bulunamadı.'; end if;
  if not exists (
    select 1 from public.group_members gm
    where gm.group_id = p_group_id and gm.profile_id = auth.uid() and gm.status = 'invited'
  ) then
    raise exception 'Bu grup için bekleyen davetin yok.';
  end if;

  update public.notifications
    set read_at = now()
    where profile_id = auth.uid()
      and kind = 'group_invite'
      and read_at is null
      and title = 'Grup daveti: ' || v_group;

  if p_accept then
    update public.group_members
      set status = 'active'
      where group_id = p_group_id and profile_id = auth.uid() and status = 'invited';
    select p.display_name into v_name from public.profiles p where p.id = auth.uid();
    insert into public.notifications (profile_id, kind, title, body, link_view)
    values (v_owner, 'group_join', 'Grup daveti kabul edildi',
            coalesce(v_name, 'Bir komşu') || ' “' || v_group || '” grubuna katıldı.', 'groups');
    return 'accepted';
  else
    update public.group_members
      set status = 'left'
      where group_id = p_group_id and profile_id = auth.uid() and status = 'invited';
    return 'declined';
  end if;
end;
$$;
grant execute on function public.group_respond_invitation(uuid, boolean) to authenticated;
commit;
