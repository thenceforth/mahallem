begin;
create or replace function public.admin_traffic_stats(p_days integer default 30)
returns jsonb
language plpgsql stable security definer
set search_path = public
as $$
declare
  v_days integer := least(greatest(coalesce(p_days,30),7),90);
  v_since timestamptz := current_date - (v_days - 1) * interval '1 day';
  v_start7 timestamptz := current_date - interval '6 days';
  v_result jsonb;
begin
  if not public.is_admin() then raise exception 'Yetkisiz işlem.'; end if;
  select jsonb_build_object(
    'days', v_days,
    'totals', jsonb_build_object(
      'today', (select count(*) from public.traffic_logs where created_at >= current_date),
      'opens_7d', (select count(*) from public.traffic_logs where created_at >= v_start7),
      'opens_30d', (select count(*) from public.traffic_logs where created_at >= now() - interval '30 days'),
      'unique_7d', (select count(distinct coalesce(ip::text, user_id::text)) from public.traffic_logs where created_at >= v_start7),
      'unique_30d', (select count(distinct coalesce(ip::text, user_id::text)) from public.traffic_logs where created_at >= now() - interval '30 days'),
      'logged_7d', (select count(*) from public.traffic_logs where created_at >= v_start7 and user_id is not null),
      'anonymous_7d', (select count(*) from public.traffic_logs where created_at >= v_start7 and user_id is null)
    ),
    'daily', (
      select coalesce(jsonb_agg(jsonb_build_object('day', d.day, 'opens', coalesce(a.opens,0), 'unique', coalesce(a.unique_count,0), 'logged', coalesce(a.logged,0)) order by d.day), '[]'::jsonb)
      from (
        select generate_series(current_date - (v_days - 1), current_date, interval '1 day')::date as day
      ) d
      left join (
        select created_at::date as day, count(*) as opens,
          count(distinct coalesce(ip::text, user_id::text)) as unique_count,
          count(*) filter (where user_id is not null) as logged
        from public.traffic_logs where created_at >= v_since group by 1
      ) a on a.day = d.day
    ),
    'events', (
      select coalesce(jsonb_agg(jsonb_build_object('event', event, 'count', cnt) order by cnt desc), '[]'::jsonb)
      from (select event, count(*) cnt from public.traffic_logs where created_at >= v_since and event is not null group by event order by cnt desc limit 8) e
    ),
    'paths', (
      select coalesce(jsonb_agg(jsonb_build_object('path', path, 'count', cnt) order by cnt desc), '[]'::jsonb)
      from (select path, count(*) cnt from public.traffic_logs where created_at >= v_since and path is not null group by path order by cnt desc limit 8) p
    ),
    'devices', (
      select coalesce(jsonb_agg(jsonb_build_object('device', device, 'count', cnt) order by cnt desc), '[]'::jsonb)
      from (
        select case when user_agent ilike '%iphone%' or user_agent ilike '%android%' or user_agent ilike '%mobile%' then 'Mobil'
                    when user_agent ilike '%ipad%' or user_agent ilike '%tablet%' then 'Tablet'
                    when user_agent is null or user_agent = '' then 'Bilinmiyor' else 'Masaüstü' end as device,
               count(*) cnt
        from public.traffic_logs where created_at >= v_since group by 1 order by cnt desc
      ) d
    ),
    'hours', (
      select coalesce(jsonb_agg(jsonb_build_object('hour', h.hour, 'count', coalesce(x.cnt,0)) order by h.hour), '[]'::jsonb)
      from (select generate_series(0,23) as hour) h
      left join (
        select extract(hour from (created_at at time zone 'Europe/Istanbul'))::int as hour, count(*) cnt
        from public.traffic_logs where created_at >= now() - interval '7 days' group by 1
      ) x on x.hour = h.hour
    )
  ) into v_result;
  return v_result;
end;
$$;
grant execute on function public.admin_traffic_stats(integer) to authenticated;
commit;
