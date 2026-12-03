begin;
create or replace function public.hood_region_stats(p_hood_id bigint)
returns table (
  scope text,
  label text,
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
  with me as (
    select h.id as hood_id, h.name, h.il, h.ilce
    from public.profiles p
    join public.hoods h on h.id = p.active_hood_id
    where p.id = auth.uid()
      and h.id = p_hood_id
      and public.is_hood_member(h.id)
  ),
  regions as (
    select 'mahalle'::text as scope, h.name as label, h.id as hood_id, h.il, h.ilce from me join public.hoods h on h.id = me.hood_id
    union all
    select 'ilce'::text, h.ilce, h.id, h.il, h.ilce from me join public.hoods h on h.il = me.il and h.ilce = me.ilce
    union all
    select 'il'::text, h.il, h.id, h.il, h.ilce from me join public.hoods h on h.il = me.il
  ),
  member_stats as (
    select r.scope,
      count(distinct hm.profile_id)::bigint as residents,
      (count(distinct hm.profile_id) filter (where p.verified = true and p.deleted_at is null))::bigint as verified_residents
    from regions r
    join public.hood_members hm on hm.hood_id = r.hood_id and hm.status in ('member','verified')
    left join public.profiles p on p.id = hm.profile_id
    group by r.scope
  ),
  post_stats as (
    select r.scope,
      count(distinct case
        when po.institution_id is null then po.id::text
        else po.institution_id::text || '|' || md5(po.body) || '|' || to_char(po.created_at, 'YYYYMMDDHH24MI')
      end)::bigint as posts
    from regions r join public.posts po on po.hood_id = r.hood_id and po.status = 'published'
    group by r.scope
  ),
  business_stats as (
    select r.scope, count(*)::bigint as businesses
    from regions r join public.businesses b on b.hood_id = r.hood_id and b.status = 'active'
    group by r.scope
  ),
  institution_stats as (
    select r.scope, count(distinct i.id)::bigint as institutions
    from regions r
    join public.institutions i on i.status = 'active' and (
      (i.kind = 'belediye' and i.il = r.il and (r.scope = 'il' or i.ilce = r.ilce))
      or (i.kind = 'muhtar' and i.hood_id = r.hood_id)
    )
    group by r.scope
  )
  select r.scope, max(r.label),
    coalesce(max(m.residents), 0),
    coalesce(max(m.verified_residents), 0),
    coalesce(max(po.posts), 0),
    coalesce(max(b.businesses), 0),
    coalesce(max(i.institutions), 0)
  from regions r
  left join member_stats m on m.scope = r.scope
  left join post_stats po on po.scope = r.scope
  left join business_stats b on b.scope = r.scope
  left join institution_stats i on i.scope = r.scope
  group by r.scope
  order by case r.scope when 'mahalle' then 1 when 'ilce' then 2 else 3 end;
$$;
grant execute on function public.hood_region_stats(bigint) to authenticated;
commit;
