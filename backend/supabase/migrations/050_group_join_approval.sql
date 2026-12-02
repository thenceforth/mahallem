-- Davet linkiyle gelen katılım istekleri grup yöneticisi onayına düşer
begin;

alter table public.group_members drop constraint if exists group_members_status_check;
alter table public.group_members add constraint group_members_status_check
  check (status in ('invited', 'requested', 'active', 'left'));

drop function if exists public.accept_group_invite(text);
create or replace function public.accept_group_invite(p_token text)
returns table(group_id uuid, group_name text, kind text, approval_required boolean)
language plpgsql security definer set search_path = public
as $$
declare
  v_group uuid; v_name text; v_kind text; v_status text; v_user text;
begin
  if auth.uid() is null then raise exception 'Giriş gerekli.'; end if;
  select l.group_id, g.name, g.kind into v_group, v_name, v_kind
  from public.group_invite_links l
  join public.groups g on g.id = l.group_id
  where l.token = p_token and l.revoked = false and l.expires_at > now() and g.deleted_at is null;
  if v_group is null then raise exception 'Davet linki geçersiz veya süresi dolmuş.'; end if;

  select gm.status into v_status from public.group_members gm
  where gm.group_id = v_group and gm.profile_id = auth.uid();

  if v_status = 'active' then
    return query select v_group, v_name, v_kind, false;
    return;
  end if;

  insert into public.group_members (group_id, profile_id, role, status)
  values (v_group, auth.uid(), 'uye', 'requested')
  on conflict on constraint group_members_pkey do update
    set status = 'requested',
        role = case when group_members.role in ('kurucu', 'yonetici') then group_members.role else 'uye' end;

  select display_name into v_user from public.profiles where id = auth.uid();
  if v_status is distinct from 'requested' then
    insert into public.notifications (profile_id, kind, title, body, link_view)
    select distinct m.profile_id, 'group_activity', 'Yeni grup katılım isteği',
           coalesce(v_user, 'Bir sakin') || ', ' || v_name || ' grubuna katılmak istiyor.',
           'groups'
    from public.group_members m
    where m.group_id = v_group
      and m.status = 'active'
      and (m.role in ('kurucu', 'yonetici') or exists (
        select 1 from public.groups gg where gg.id = v_group and gg.owner_id = m.profile_id
      ));
  end if;

  return query select v_group, v_name, v_kind, true;
end;
$$;
grant execute on function public.accept_group_invite(text) to authenticated;

create or replace function public.group_review_join_request(p_group_id uuid, p_profile_id uuid, p_approved boolean)
returns void
language plpgsql security definer set search_path = public
as $$
declare v_name text; v_target text;
begin
  if not public.is_group_manager(p_group_id) then
    raise exception 'Katılım isteğini yanıtlamak için grup yöneticisi olmalısın.';
  end if;
  if not exists (select 1 from public.group_members where group_id = p_group_id and profile_id = p_profile_id and status = 'requested') then
    raise exception 'Bekleyen katılım isteği bulunamadı.';
  end if;
  select name into v_name from public.groups where id = p_group_id;
  select display_name into v_target from public.profiles where id = p_profile_id;

  if coalesce(p_approved, false) then
    update public.group_members set status = 'active' where group_id = p_group_id and profile_id = p_profile_id;
    insert into public.notifications (profile_id, kind, title, body, link_view)
    values (p_profile_id, 'group_activity', 'Grup katılım isteğin onaylandı',
            v_name || ' grubuna katıldın. Hoş geldin!', 'groups');
  else
    update public.group_members set status = 'left' where group_id = p_group_id and profile_id = p_profile_id;
    insert into public.notifications (profile_id, kind, title, body, link_view)
    values (p_profile_id, 'group_activity', 'Grup katılım isteğin reddedildi',
            v_name || ' grubuna katılım isteğin yönetici tarafından reddedildi.', 'groups');
  end if;
end;
$$;
grant execute on function public.group_review_join_request(uuid, uuid, boolean) to authenticated;

create or replace function public.group_my_join_requests()
returns table(group_id uuid, group_name text, kind text, requested_at timestamptz)
language sql stable security definer set search_path = public
as $$
  select g.id, g.name, g.kind, gm.created_at
  from public.group_members gm
  join public.groups g on g.id = gm.group_id
  where gm.profile_id = auth.uid()
    and gm.status = 'requested'
    and g.deleted_at is null
  order by gm.created_at desc;
$$;
grant execute on function public.group_my_join_requests() to authenticated;

-- Üye listesinde bekleyen katılım istekleri de görünsün.
create or replace function public.group_members_detail(p_group_id uuid)
returns table(profile_id uuid, display_name text, user_no text, verified boolean, role text, status text, joined_at timestamptz, is_teacher boolean)
language plpgsql stable security definer set search_path = public
as $$
begin
  if auth.uid() is null then raise exception 'Giriş gerekli.'; end if;
  if not public.is_group_manager(p_group_id) and not public.is_group_member(p_group_id) then
    raise exception 'Bu grubun üyelerini görmek için grup üyesi olmalısın.';
  end if;
  return query
    select gm.profile_id, p.display_name, p.user_no, p.verified, gm.role, gm.status, gm.created_at, gm.is_teacher
    from public.group_members gm
    join public.profiles p on p.id = gm.profile_id
    where gm.group_id = p_group_id
      and gm.status in ('active', 'invited', 'requested')
      and p.deleted_at is null
    order by
      case gm.status when 'requested' then 0 when 'invited' then 1 else 2 end,
      case gm.role when 'kurucu' then 0 when 'yonetici' then 1 else 2 end,
      gm.created_at asc;
end;
$$;
grant execute on function public.group_members_detail(uuid) to authenticated;

commit;
