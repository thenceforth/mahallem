create or replace function public.public_platform_stats()
returns jsonb language sql stable security definer set search_path to 'public'
as $$
  select jsonb_build_object(
    'profiles', (select count(*) from public.profiles),
    'neighborhoods', (select count(distinct hood_id) from public.hood_members where hood_id is not null),
    'posts', (select count(*) from public.posts where status = 'published'),
    'posts_24h', (select count(*) from public.posts where status = 'published' and created_at >= now() - interval '24 hours'),
    'comments_24h', (select count(*) from public.comments where status = 'published' and created_at >= now() - interval '24 hours'),
    'new_members_7d', (select count(*) from public.profiles where created_at >= now() - interval '7 days'),
    'institutions', (select count(*) from public.institutions where status = 'active' and verified = true),
    'businesses', (select count(*) from public.businesses where status = 'active')
  );
$$;
revoke all on function public.public_platform_stats() from public;
grant execute on function public.public_platform_stats() to anon, authenticated;