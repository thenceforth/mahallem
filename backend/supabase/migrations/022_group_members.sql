-- Grup üyeleri ve kişi ekleme
begin;

create or replace function public.is_group_manager(p_group_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.groups g where g.id = p_group_id and g.owner_id = auth.uid()
  ) or exists (
    select 1 from public.group_members gm
    where gm.group_id = p_group_id
      and gm.profile_id = auth.uid()
      and gm.status = 'active'
      and gm.role in ('kurucu', 'yonetici')
  );
$$;
grant execute on function public.is_group_manager(uuid) to authenticated;

create or replace function public.group_members_detail(p_group_id uuid)
returns table (
  profile_id uuid,
  display_name text,
  user_no text,
  verified boolean,
  role text,
  status text,
  joined_at timestamptz
)
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then raise exception 'Giriş gerekli.'; end if;
  if not public.is_group_manager(p_group_id) and not public.is_group_member(p_group_id) then
    raise exception 'Bu grubun üyelerini görmek için grup üyesi olmalısın.';
  end if;
  return query
    select gm.profile_id, p.display_name, p.user_no, p.verified, gm.role, gm.status, gm.created_at
    from public.group_members gm
    join public.profiles p on p.id = gm.profile_id
    where gm.group_id = p_group_id
      and gm.status in ('active', 'invited')
      and p.deleted_at is null
    order by
      case gm.role when 'kurucu' then 0 when 'yonetici' then 1 else 2 end,
      gm.created_at asc;
end;
$$;
grant execute on function public.group_members_detail(uuid) to authenticated;

drop function if exists public.group_candidates(uuid, text);
create or replace function public.group_candidates(p_group_id uuid, p_query text)
returns table (
  profile_id uuid,
  display_name text,
  user_no text,
  verified boolean
)
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_hood bigint;
  v_q text := lower(trim(coalesce(p_query, '')));
begin
  if auth.uid() is null then raise exception 'Giriş gerekli.'; end if;
  if not public.is_group_manager(p_group_id) then
    raise exception 'Bu gruba kişi eklemek için grup yöneticisi olmalısın.';
  end if;
  select g.hood_id into v_hood from public.groups g where g.id = p_group_id;
  if v_hood is null then raise exception 'Grup bulunamadı.'; end if;
  return query
    select p.id, p.display_name, p.user_no, p.verified
    from public.hood_members hm
    join public.profiles p on p.id = hm.profile_id
    where hm.hood_id = v_hood
      and hm.status = 'member'
      and p.deleted_at is null
      and p.display_name_set = true
      and not exists (
        select 1 from public.group_members gm
        where gm.group_id = p_group_id and gm.profile_id = p.id and gm.status in ('active', 'invited')
      )
      and (
        v_q = ''
        or lower(p.display_name) like '%' || v_q || '%'
        or lower(coalesce(p.user_no, '')) like '%' || v_q || '%'
      )
    order by p.verified desc nulls last, p.display_name asc
    limit 20;
end;
$$;
grant execute on function public.group_candidates(uuid, text) to authenticated;

drop function if exists public.group_add_member(uuid, uuid);
create or replace function public.group_add_member(p_group_id uuid, p_profile_id uuid)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_hood bigint;
  v_name text;
begin
  if auth.uid() is null then raise exception 'Giriş gerekli.'; end if;
  if not public.is_group_manager(p_group_id) then
    raise exception 'Bu gruba kişi eklemek için grup yöneticisi olmalısın.';
  end if;
  select g.hood_id into v_hood from public.groups g where g.id = p_group_id;
  if v_hood is null then raise exception 'Grup bulunamadı.'; end if;
  select p.display_name into v_name
  from public.profiles p
  join public.hood_members hm on hm.profile_id = p.id and hm.hood_id = v_hood and hm.status = 'member'
  where p.id = p_profile_id and p.deleted_at is null;
  if v_name is null then raise exception 'Bu kişi mahalle sakinleri arasında bulunamadı.'; end if;
  insert into public.group_members (group_id, profile_id, role, status)
  values (p_group_id, p_profile_id, 'uye', 'active')
  on conflict (group_id, profile_id) do update
    set status = 'active',
        role = case when group_members.role in ('kurucu', 'yonetici') then group_members.role else 'uye' end;
  return v_name;
end;
$$;
grant execute on function public.group_add_member(uuid, uuid) to authenticated;

commit;
