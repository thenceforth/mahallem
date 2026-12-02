-- Grup davetleri: MH numarasıyla davet, bildirim ve kabul/red
begin;

-- Aynı mahalleden seçilen kişiyi doğrudan üye yapmak yerine davet et.
create or replace function public.group_add_member(p_group_id uuid, p_profile_id uuid)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_hood bigint;
  v_name text;
  v_group text;
  v_owner text;
  v_status text;
begin
  if auth.uid() is null then raise exception 'Giriş gerekli.'; end if;
  if not public.is_group_manager(p_group_id) then
    raise exception 'Bu gruba kişi eklemek için grup yöneticisi olmalısın.';
  end if;
  select g.hood_id, g.name into v_hood, v_group from public.groups g where g.id = p_group_id;
  if v_hood is null then raise exception 'Grup bulunamadı.'; end if;
  if p_profile_id = auth.uid() then raise exception 'Kendini gruba davet edemezsin.'; end if;
  select p.display_name into v_name
  from public.profiles p
  join public.hood_members hm on hm.profile_id = p.id and hm.hood_id = v_hood and hm.status = 'member'
  where p.id = p_profile_id and p.deleted_at is null;
  if v_name is null then raise exception 'Bu kişi mahalle sakinleri arasında bulunamadı.'; end if;
  select gm.status into v_status from public.group_members gm where gm.group_id = p_group_id and gm.profile_id = p_profile_id;
  if v_status = 'active' then raise exception 'Bu kişi zaten grup üyesi.'; end if;
  if v_status = 'invited' then raise exception 'Bu kişiye zaten davet gönderildi.'; end if;
  insert into public.group_members (group_id, profile_id, role, status)
  values (p_group_id, p_profile_id, 'uye', 'invited')
  on conflict (group_id, profile_id) do update
    set status = 'invited',
        role = case when group_members.role in ('kurucu', 'yonetici') then group_members.role else 'uye' end;
  select p.display_name into v_owner from public.profiles p where p.id = auth.uid();
  insert into public.notifications (profile_id, kind, title, body, link_view)
  values (p_profile_id, 'group_invite', 'Grup daveti: ' || v_group,
          coalesce(v_owner, 'Bir komşu') || ' seni “' || v_group || '” grubuna davet etti. Kabul edersen gruba katılırsın.', 'groups');
  return v_name;
end;
$$;
grant execute on function public.group_add_member(uuid, uuid) to authenticated;

-- Herhangi bir mahalledeki kişiyi MH numarasıyla gruba davet et.
drop function if exists public.group_invite_by_user_no(uuid, text);
create or replace function public.group_invite_by_user_no(p_group_id uuid, p_user_no text)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_no text := upper(trim(coalesce(p_user_no, '')));
  v_target uuid;
  v_name text;
  v_group text;
  v_owner text;
  v_status text;
begin
  if auth.uid() is null then raise exception 'Giriş gerekli.'; end if;
  if not public.is_group_manager(p_group_id) then
    raise exception 'Bu gruba kişi davet etmek için grup yöneticisi olmalısın.';
  end if;
  if v_no = '' then raise exception 'MH- numarası gerekli.'; end if;
  if v_no !~ '^MH-' then v_no := 'MH-' || v_no; end if;
  select g.name into v_group from public.groups g where g.id = p_group_id;
  if v_group is null then raise exception 'Grup bulunamadı.'; end if;
  select p.id, p.display_name into v_target, v_name
  from public.profiles p
  where p.user_no = v_no and p.deleted_at is null;
  if v_target is null then raise exception 'Bu MH numarasıyla bir sakin bulunamadı.'; end if;
  if v_target = auth.uid() then raise exception 'Kendini gruba davet edemezsin.'; end if;
  select gm.status into v_status from public.group_members gm where gm.group_id = p_group_id and gm.profile_id = v_target;
  if v_status = 'active' then raise exception 'Bu kişi zaten grup üyesi.'; end if;
  if v_status = 'invited' then raise exception 'Bu kişiye zaten davet gönderildi.'; end if;
  insert into public.group_members (group_id, profile_id, role, status)
  values (p_group_id, v_target, 'uye', 'invited')
  on conflict (group_id, profile_id) do update
    set status = 'invited',
        role = case when group_members.role in ('kurucu', 'yonetici') then group_members.role else 'uye' end;
  select p.display_name into v_owner from public.profiles p where p.id = auth.uid();
  insert into public.notifications (profile_id, kind, title, body, link_view)
  values (v_target, 'group_invite', 'Grup daveti: ' || v_group,
          coalesce(v_owner, 'Bir komşu') || ' seni “' || v_group || '” grubuna davet etti. Kabul edersen gruba katılırsın.', 'groups');
  return v_name;
end;
$$;
grant execute on function public.group_invite_by_user_no(uuid, text) to authenticated;

-- Davet edilen kişinin bekleyen grup davetleri.
drop function if exists public.group_pending_invitations();
create or replace function public.group_pending_invitations()
returns table (
  group_id uuid,
  group_name text,
  kind text,
  description text,
  owner_name text,
  invited_at timestamptz
)
language sql
stable
security definer
set search_path = public
as $$
  select g.id, g.name, g.kind, g.description, p.display_name, gm.created_at
  from public.group_members gm
  join public.groups g on g.id = gm.group_id
  join public.profiles p on p.id = g.owner_id
  where gm.profile_id = auth.uid()
    and gm.status = 'invited'
  order by gm.created_at desc;
$$;
grant execute on function public.group_pending_invitations() to authenticated;

-- Daveti kabul et / reddet.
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
