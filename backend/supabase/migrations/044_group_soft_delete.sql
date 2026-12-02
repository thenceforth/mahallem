-- Grupları silme / arşivleme ve geri alma
begin;

alter table public.groups
  add column if not exists deleted_at timestamptz,
  add column if not exists deleted_by uuid references public.profiles(id) on delete set null;

create index if not exists groups_owner_archived_idx on public.groups (owner_id, deleted_at desc);

-- Arşivlenen gruplar normal listelerde görünmez.
drop policy if exists groups_read on public.groups;
create policy groups_read on public.groups for select to authenticated
using (
  deleted_at is null
  and (
    owner_id = auth.uid()
    or (visibility = 'hood' and public.is_hood_member(hood_id))
    or public.is_group_member(id)
  )
);

drop policy if exists groups_update on public.groups;
create policy groups_update on public.groups for update to authenticated
using (owner_id = auth.uid() and deleted_at is null)
with check (owner_id = auth.uid() and deleted_at is null);

create or replace function public.is_group_member(p_group_id uuid)
returns boolean
language sql stable security definer set search_path = public
as $$
  select exists (
    select 1 from public.group_members gm
    join public.groups g on g.id = gm.group_id
    where gm.group_id = p_group_id
      and gm.profile_id = auth.uid()
      and gm.status = 'active'
      and g.deleted_at is null
  );
$$;

create or replace function public.is_group_manager(p_group_id uuid)
returns boolean
language sql stable security definer set search_path = public
as $$
  select exists (
    select 1 from public.groups g
    where g.id = p_group_id and g.owner_id = auth.uid() and g.deleted_at is null
  ) or exists (
    select 1 from public.group_members gm
    join public.groups g on g.id = gm.group_id
    where gm.group_id = p_group_id
      and gm.profile_id = auth.uid()
      and gm.status = 'active'
      and gm.role in ('kurucu', 'yonetici')
      and g.deleted_at is null
  );
$$;

create or replace function public.group_soft_delete(p_group_id uuid)
returns void
language plpgsql security definer set search_path = public
as $$
begin
  update public.groups
  set deleted_at = now(), deleted_by = auth.uid()
  where id = p_group_id and owner_id = auth.uid() and deleted_at is null;
  if not found then
    raise exception 'Grup bulunamadı veya bu grubu silme yetkin yok.';
  end if;
  update public.group_invite_links set revoked = true where group_id = p_group_id;
end;
$$;
grant execute on function public.group_soft_delete(uuid) to authenticated;

create or replace function public.group_restore(p_group_id uuid)
returns void
language plpgsql security definer set search_path = public
as $$
begin
  update public.groups
  set deleted_at = null, deleted_by = null
  where id = p_group_id and owner_id = auth.uid() and deleted_at is not null;
  if not found then
    raise exception 'Grup bulunamadı veya geri alma yetkin yok.';
  end if;
end;
$$;
grant execute on function public.group_restore(uuid) to authenticated;

create or replace function public.group_deleted_list()
returns table (id uuid, name text, kind text, description text, deleted_at timestamptz, member_count bigint)
language sql stable security definer set search_path = public
as $$
  select g.id, g.name, g.kind, g.description, g.deleted_at,
         count(*) filter (where gm.status = 'active') as member_count
  from public.groups g
  left join public.group_members gm on gm.group_id = g.id
  where g.owner_id = auth.uid() and g.deleted_at is not null
  group by g.id, g.name, g.kind, g.description, g.deleted_at
  order by g.deleted_at desc;
$$;
grant execute on function public.group_deleted_list() to authenticated;

create or replace function public.group_invite_info(p_token text)
returns table (group_name text, kind text, description text, inviter_name text, hood_name text, il text, ilce text)
language sql stable security definer set search_path = public
as $$
  select g.name, g.kind, g.description, p.display_name, h.name, h.il, h.ilce
  from public.group_invite_links l
  join public.groups g on g.id = l.group_id
  join public.profiles p on p.id = l.created_by
  join public.hoods h on h.id = g.hood_id
  where l.token = p_token
    and l.revoked = false
    and l.expires_at > now()
    and g.deleted_at is null
  limit 1;
$$;
grant execute on function public.group_invite_info(text) to anon, authenticated;

create or replace function public.accept_group_invite(p_token text)
returns table (group_id uuid, group_name text, kind text)
language plpgsql security definer set search_path = public
as $$
declare v_group uuid; v_name text; v_kind text;
begin
  if auth.uid() is null then raise exception 'Giriş gerekli.'; end if;
  select l.group_id, g.name, g.kind into v_group, v_name, v_kind
  from public.group_invite_links l
  join public.groups g on g.id = l.group_id
  where l.token = p_token and l.revoked = false and l.expires_at > now() and g.deleted_at is null;
  if v_group is null then raise exception 'Davet linki geçersiz veya süresi dolmuş.'; end if;
  insert into public.group_members (group_id, profile_id, role, status)
  values (v_group, auth.uid(), 'uye', 'active')
  on conflict on constraint group_members_pkey do update
    set status = 'active',
        role = case when group_members.role in ('kurucu', 'yonetici') then group_members.role else 'uye' end;
  return query select v_group, v_name, v_kind;
end;
$$;
grant execute on function public.accept_group_invite(text) to authenticated;

create or replace function public.group_pending_invitations()
returns table(group_id uuid, group_name text, kind text, description text, owner_name text, invited_at timestamptz)
language sql stable security definer set search_path = public
as $$
  select g.id, g.name, g.kind, g.description, p.display_name, gm.created_at
  from public.group_members gm
  join public.groups g on g.id = gm.group_id
  join public.profiles p on p.id = g.owner_id
  where gm.profile_id = auth.uid()
    and gm.status = 'invited'
    and g.deleted_at is null
  order by gm.created_at desc;
$$;
grant execute on function public.group_pending_invitations() to authenticated;

commit;

