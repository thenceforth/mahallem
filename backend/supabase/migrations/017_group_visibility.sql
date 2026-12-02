-- Grup görünürlüğünü gizlilik ayarına göre sıkılaştır
begin;
drop policy if exists groups_read on public.groups;
create policy groups_read on public.groups for select to authenticated
using (
  owner_id = auth.uid()
  or (visibility = 'hood' and public.is_hood_member(hood_id))
  or exists (
    select 1 from public.group_members gm
    where gm.group_id = groups.id
      and gm.profile_id = auth.uid()
      and gm.status = 'active'
  )
);
commit;
