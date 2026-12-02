-- Mahalle sağ paneli için gerçek istatistikler
begin;
create or replace function public.hood_stats(p_hood_id bigint)
returns table (
  residents bigint,
  verified_residents bigint,
  posts bigint,
  businesses bigint,
  institutions bigint
)
language sql
stable
security definer
set search_path = public
as $$
  select
    (select count(*) from public.hood_members hm
      where hm.hood_id = h.id and hm.status = 'member') as residents,
    (select count(*) from public.hood_members hm
      join public.profiles p on p.id = hm.profile_id
      where hm.hood_id = h.id and hm.status = 'member' and p.verified = true and p.deleted_at is null) as verified_residents,
    (select count(*) from public.posts po
      where po.hood_id = h.id and po.status = 'published') as posts,
    (select count(*) from public.businesses b
      where b.hood_id = h.id and b.status = 'active') as businesses,
    (select count(*) from public.institutions i
      where i.status = 'active'
        and (i.hood_id = h.id or (i.kind = 'belediye' and i.il = h.il and i.ilce = h.ilce))) as institutions
  from public.hoods h
  where h.id = p_hood_id and public.is_hood_member(p_hood_id);
$$;
grant execute on function public.hood_stats(bigint) to authenticated;
commit;
