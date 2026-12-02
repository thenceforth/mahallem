-- Grup RLS'inde group_members policy'siyle oluşan sonsuz döngüyü gider
begin;
create or replace function public.is_group_member(p_group_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.group_members gm
    where gm.group_id = p_group_id
      and gm.profile_id = auth.uid()
      and gm.status = 'active'
  );
$$;
grant execute on function public.is_group_member(uuid) to authenticated;

drop policy if exists groups_read on public.groups;
create policy groups_read on public.groups for select to authenticated
using (
  owner_id = auth.uid()
  or (visibility = 'hood' and public.is_hood_member(hood_id))
  or public.is_group_member(id)
);
commit;
