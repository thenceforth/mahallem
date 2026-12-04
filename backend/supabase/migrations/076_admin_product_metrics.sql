begin;
create or replace function public.admin_product_metrics()
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select case when public.is_admin() then jsonb_build_object(
    'members_total', (select count(*) from public.profiles where deleted_at is null),
    'members_new_7d', (select count(*) from public.profiles where deleted_at is null and created_at >= now() - interval '7 days'),
    'verified_members', (select count(*) from public.profiles where deleted_at is null and verified = true),
    'posts_7d', (select count(*) from public.posts where status = 'published' and created_at >= now() - interval '7 days'),
    'comments_7d', (select count(*) from public.comments where status = 'published' and created_at >= now() - interval '7 days'),
    'active_members_7d', (select count(distinct user_id) from public.traffic_logs where user_id is not null and created_at >= now() - interval '7 days'),
    'page_opens_7d', (select count(*) from public.traffic_logs where created_at >= now() - interval '7 days'),
    'referrals_7d', (select count(*) from public.referrals where created_at >= now() - interval '7 days'),
    'digest_optins', (select count(*) from public.digest_preferences where enabled = true),
    'institutions_active', (select count(*) from public.institutions where status = 'active'),
    'institution_leads_new', (select count(*) from public.institution_leads where status = 'new'),
    'pending_verifications', (select count(*) from public.resident_verifications where status = 'pending')
  ) else null end;
$$;
grant execute on function public.admin_product_metrics() to authenticated;
commit;
