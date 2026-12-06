create or replace view public.traffic_logs_visible as
select * from public.traffic_logs
where user_id is distinct from auth.uid();

-- admin_traffic_stats fonksiyonu traffic_logs yerine traffic_logs_visible kullanır.
-- Böylece yöneticinin kendi ziyaretleri istatistiklere yansımaz.
CREATE OR REPLACE FUNCTION public.admin_traffic_stats(p_days integer DEFAULT 30)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$

declare

  v_days integer := least(greatest(coalesce(p_days,30),1),90);

  v_since timestamptz := current_date - (v_days - 1) * interval '1 day';

  v_start7 timestamptz := current_date - interval '6 days';

  v_filter text := $f$coalesce(user_agent,'') !~* '(bot|crawler|spider|headless|pingdom|uptime|monitor)'$f$;

  v_result jsonb;

begin

  if not public.is_admin() then raise exception 'Yetkisiz işlem.'; end if;

  select jsonb_build_object(

    'days', v_days,

    'totals', jsonb_build_object(

      'today', (select count(*) from public.traffic_logs_visible where created_at >= current_date and coalesce(user_agent,'') !~* '(bot|crawler|spider|headless|pingdom|uptime|monitor)'),

      'opens_7d', (select count(*) from public.traffic_logs_visible where created_at >= v_start7 and coalesce(user_agent,'') !~* '(bot|crawler|spider|headless|pingdom|uptime|monitor)'),

      'opens_30d', (select count(*) from public.traffic_logs_visible where created_at >= now() - interval '30 days' and coalesce(user_agent,'') !~* '(bot|crawler|spider|headless|pingdom|uptime|monitor)'),

      'opens_range', (select count(*) from public.traffic_logs_visible where created_at >= v_since and coalesce(user_agent,'') !~* '(bot|crawler|spider|headless|pingdom|uptime|monitor)'),

      'unique_7d', (select count(distinct coalesce(ip::text, user_id::text, id::text)) from public.traffic_logs_visible where created_at >= v_start7 and coalesce(user_agent,'') !~* '(bot|crawler|spider|headless|pingdom|uptime|monitor)'),

      'unique_30d', (select count(distinct coalesce(ip::text, user_id::text, id::text)) from public.traffic_logs_visible where created_at >= now() - interval '30 days' and coalesce(user_agent,'') !~* '(bot|crawler|spider|headless|pingdom|uptime|monitor)'),

      'sessions_range', (select count(distinct session_id) from public.traffic_logs_visible where session_id is not null and created_at >= v_since and coalesce(user_agent,'') !~* '(bot|crawler|spider|headless|pingdom|uptime|monitor)'),

      'session_opens_range', (select count(*) from public.traffic_logs_visible where session_id is not null and created_at >= v_since and coalesce(user_agent,'') !~* '(bot|crawler|spider|headless|pingdom|uptime|monitor)'),

      'sessions_7d', (select count(distinct session_id) from public.traffic_logs_visible where session_id is not null and created_at >= v_start7 and coalesce(user_agent,'') !~* '(bot|crawler|spider|headless|pingdom|uptime|monitor)'),

      'logged_range', (select count(*) from public.traffic_logs_visible where created_at >= v_since and user_id is not null and coalesce(user_agent,'') !~* '(bot|crawler|spider|headless|pingdom|uptime|monitor)'),

      'anonymous_range', (select count(*) from public.traffic_logs_visible where created_at >= v_since and user_id is null and coalesce(user_agent,'') !~* '(bot|crawler|spider|headless|pingdom|uptime|monitor)'),

      'live_now', (select count(distinct coalesce(session_id, ip::text, id::text)) from public.traffic_logs_visible where created_at >= now() - interval '5 minutes' and coalesce(user_agent,'') !~* '(bot|crawler|spider|headless|pingdom|uptime|monitor)')

    ),

    'funnel', jsonb_build_object(

      'landing', (select count(distinct coalesce(session_id, ip::text, id::text)) from public.traffic_logs_visible where created_at >= v_since and event = 'landing_view' and coalesce(user_agent,'') !~* '(bot|crawler|spider|headless|pingdom|uptime|monitor)'),

      'auth', (select count(distinct coalesce(session_id, ip::text, id::text)) from public.traffic_logs_visible where created_at >= v_since and event = 'auth_view' and coalesce(user_agent,'') !~* '(bot|crawler|spider|headless|pingdom|uptime|monitor)'),

      'app', (select count(distinct coalesce(session_id, ip::text, id::text)) from public.traffic_logs_visible where created_at >= v_since and event = 'app_open' and coalesce(user_agent,'') !~* '(bot|crawler|spider|headless|pingdom|uptime|monitor)')

    ),

    'daily', (

      select coalesce(jsonb_agg(jsonb_build_object('day', d.day, 'opens', coalesce(a.opens,0), 'sessions', coalesce(a.sessions,0), 'unique', coalesce(a.unique_count,0), 'logged', coalesce(a.logged,0)) order by d.day), '[]'::jsonb)

      from (select generate_series(current_date - (v_days - 1), current_date, interval '1 day')::date as day) d

      left join (

        select created_at::date as day, count(*) as opens,

          count(distinct coalesce(session_id, ip::text, id::text)) as sessions,

          count(distinct coalesce(session_id, ip::text, id::text)) as unique_count,

          count(*) filter (where user_id is not null) as logged

        from public.traffic_logs_visible where created_at >= v_since and coalesce(user_agent,'') !~* '(bot|crawler|spider|headless|pingdom|uptime|monitor)' group by 1

      ) a on a.day = d.day

    ),

    'events', (select coalesce(jsonb_agg(jsonb_build_object('event', event, 'count', cnt) order by cnt desc), '[]'::jsonb) from (select event, count(*) cnt from public.traffic_logs_visible where created_at >= v_since and event is not null and coalesce(user_agent,'') !~* '(bot|crawler|spider|headless|pingdom|uptime|monitor)' group by event order by cnt desc limit 8) e),

    'paths', (select coalesce(jsonb_agg(jsonb_build_object('path', path, 'count', cnt, 'unique', uniq) order by cnt desc), '[]'::jsonb) from (select path, count(*) cnt, count(distinct coalesce(session_id, ip::text, id::text)) uniq from public.traffic_logs_visible where created_at >= v_since and path is not null and coalesce(user_agent,'') !~* '(bot|crawler|spider|headless|pingdom|uptime|monitor)' group by path order by cnt desc limit 10) p),

    'devices', (select coalesce(jsonb_agg(jsonb_build_object('device', device, 'count', cnt) order by cnt desc), '[]'::jsonb) from (select case when user_agent ilike '%iphone%' or user_agent ilike '%android%' or user_agent ilike '%mobile%' then 'Mobil' when user_agent ilike '%ipad%' or user_agent ilike '%tablet%' then 'Tablet' when user_agent is null or user_agent = '' then 'Bilinmiyor' else 'Masaüstü' end as device, count(*) cnt from public.traffic_logs_visible where created_at >= v_since and coalesce(user_agent,'') !~* '(bot|crawler|spider|headless|pingdom|uptime|monitor)' group by 1 order by cnt desc) d),

    'browsers', (select coalesce(jsonb_agg(jsonb_build_object('browser', browser, 'count', cnt) order by cnt desc), '[]'::jsonb) from (select case when user_agent ilike '%edg/%' then 'Edge' when user_agent ilike '%opr/%' or user_agent ilike '%opera%' then 'Opera' when user_agent ilike '%samsungbrowser%' then 'Samsung Internet' when user_agent ilike '%firefox%' then 'Firefox' when user_agent ilike '%chrome/%' or user_agent ilike '%crios%' then 'Chrome' when user_agent ilike '%safari%' then 'Safari' else 'Diğer' end as browser, count(*) cnt from public.traffic_logs_visible where created_at >= v_since and coalesce(user_agent,'') !~* '(bot|crawler|spider|headless|pingdom|uptime|monitor)' group by 1 order by cnt desc) b),

    'countries', (select coalesce(jsonb_agg(jsonb_build_object('country', country, 'count', cnt) order by cnt desc), '[]'::jsonb) from (select coalesce(nullif(country,''), 'Bilinmiyor') country, count(*) cnt from public.traffic_logs_visible where created_at >= v_since and coalesce(user_agent,'') !~* '(bot|crawler|spider|headless|pingdom|uptime|monitor)' group by 1 order by cnt desc limit 8) c),

    'referrers', (select coalesce(jsonb_agg(jsonb_build_object('source', source, 'count', cnt) order by cnt desc), '[]'::jsonb) from (select case when referrer is null or referrer = '' then 'Doğrudan' when referrer ilike '%google.%' then 'Google' when referrer ilike '%instagram%' then 'Instagram' when referrer ilike '%whatsapp%' or referrer ilike '%wa.me%' then 'WhatsApp' when referrer ilike '%facebook%' then 'Facebook' when referrer ilike '%twitter%' or referrer ilike '%x.com%' then 'X' when referrer ilike '%yandex%' then 'Yandex' else regexp_replace(referrer, '^https?://([^/]+).*$', '\1') end as source, count(*) cnt from public.traffic_logs_visible where created_at >= v_since and coalesce(user_agent,'') !~* '(bot|crawler|spider|headless|pingdom|uptime|monitor)' group by 1 order by cnt desc limit 8) r),

    'hours', (select coalesce(jsonb_agg(jsonb_build_object('hour', h.hour, 'count', coalesce(x.cnt,0)) order by h.hour), '[]'::jsonb) from (select generate_series(0,23) as hour) h left join (select extract(hour from (created_at at time zone 'Europe/Istanbul'))::int as hour, count(*) cnt from public.traffic_logs_visible where created_at >= now() - interval '7 days' and coalesce(user_agent,'') !~* '(bot|crawler|spider|headless|pingdom|uptime|monitor)' group by 1) x on x.hour = h.hour),

    'heatmap', (select coalesce(jsonb_agg(jsonb_build_object('day', days.d, 'hour', h.hr, 'count', coalesce(x.cnt,0)) order by days.d, h.hr), '[]'::jsonb) from (select generate_series(1,7) as d) days cross join (select generate_series(0,23) as hr) h left join (select extract(isodow from (created_at at time zone 'Europe/Istanbul'))::int as day, extract(hour from (created_at at time zone 'Europe/Istanbul'))::int as hour, count(*) cnt from public.traffic_logs_visible where created_at >= v_since and coalesce(user_agent,'') !~* '(bot|crawler|spider|headless|pingdom|uptime|monitor)' group by 1,2) x on x.day = days.d and x.hour = h.hr)

  ) into v_result;

  return v_result;

end;

$function$


create or replace function public.admin_traffic_users(p_days integer default 1)
returns jsonb language plpgsql stable security definer set search_path to 'public'
as $function$
declare
  v_days integer := least(greatest(coalesce(p_days, 1), 1), 90);
  v_since timestamptz := current_date - (v_days - 1) * interval '1 day';
  v_result jsonb;
begin
  if not public.is_admin() then raise exception 'Yetkisiz işlem.'; end if;
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', u.id, 'display_name', u.display_name, 'user_no', u.user_no, 'role', u.role,
    'opens', u.opens, 'last_seen', u.last_seen, 'first_seen', u.first_seen
  ) order by u.last_seen desc), '[]'::jsonb)
  into v_result
  from (
    select p.id, p.display_name, p.user_no, p.role,
           count(*)::bigint as opens, max(t.created_at) as last_seen, min(t.created_at) as first_seen
    from public.traffic_logs t
    join public.profiles p on p.id = t.user_id
    where t.created_at >= v_since
      and t.user_id is not null
      and t.user_id <> auth.uid()
      and coalesce(t.user_agent, '') !~* '(bot|crawler|spider|headless|pingdom|uptime|monitor)'
    group by p.id, p.display_name, p.user_no, p.role
    order by max(t.created_at) desc
    limit 200
  ) u;
  return v_result;
end;
$function$;
grant execute on function public.admin_traffic_users(integer) to authenticated;
revoke all on public.traffic_logs_visible from public, anon, authenticated;
