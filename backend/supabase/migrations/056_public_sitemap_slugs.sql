begin;
create or replace function public.public_business_site_slugs()
returns table(slug text, updated_at timestamptz)
language sql stable security definer set search_path = public
as $$
  select s.slug, s.updated_at
  from public.business_sites s
  join public.businesses b on b.id = s.business_id
  where s.published = true and b.status = 'active'
  order by s.updated_at desc;
$$;
grant execute on function public.public_business_site_slugs() to anon, authenticated;
commit;
