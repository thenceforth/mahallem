begin;
create or replace function public.admin_daily_metrics(p_days integer default 14)
returns table(day date, signups bigint, posts bigint, comments bigint, reports bigint)
language sql stable security definer
set search_path = public
as $$
  with d as (
    select generate_series(
      current_date - (least(greatest(coalesce(p_days,14),7),30) - 1),
      current_date,
      interval '1 day'
    )::date as day
  )
  select d.day,
    (select count(*) from public.profiles p where p.created_at::date = d.day)::bigint,
    (select count(*) from public.posts po where po.created_at::date = d.day and po.status = 'published')::bigint,
    (select count(*) from public.comments c where c.created_at::date = d.day and c.status = 'published')::bigint,
    (select count(*) from public.reports r where r.created_at::date = d.day)::bigint
  from d
  where public.is_admin()
  order by d.day;
$$;
grant execute on function public.admin_daily_metrics(integer) to authenticated;
commit;
