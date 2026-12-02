begin;
create or replace function public.public_hood_provinces()
returns table(il text, district_count bigint, hood_count bigint)
language sql stable security definer set search_path = public
as $$
  select h.il, count(distinct h.ilce)::bigint, count(*)::bigint
  from public.hoods h
  where h.status = 'active'
  group by h.il
  order by h.il;
$$;

create or replace function public.public_hood_districts(p_il text)
returns table(ilce text, hood_count bigint)
language sql stable security definer set search_path = public
as $$
  select h.ilce, count(*)::bigint
  from public.hoods h
  where h.status = 'active' and h.il = p_il
  group by h.ilce
  order by h.ilce;
$$;

create or replace function public.public_hood_districts_all()
returns table(il text, ilce text, hood_count bigint)
language sql stable security definer set search_path = public
as $$
  select h.il, h.ilce, count(*)::bigint
  from public.hoods h
  where h.status = 'active'
  group by h.il, h.ilce
  order by h.il, h.ilce;
$$;

create or replace function public.public_hoods_by_district(p_il text, p_ilce text)
returns table(name text, slug text)
language sql stable security definer set search_path = public
as $$
  select h.name, h.slug
  from public.hoods h
  where h.status = 'active' and h.il = p_il and h.ilce = p_ilce
  order by h.name;
$$;

grant execute on function public.public_hood_provinces() to anon, authenticated;
grant execute on function public.public_hood_districts(text) to anon, authenticated;
grant execute on function public.public_hood_districts_all() to anon, authenticated;
grant execute on function public.public_hoods_by_district(text,text) to anon, authenticated;
commit;
