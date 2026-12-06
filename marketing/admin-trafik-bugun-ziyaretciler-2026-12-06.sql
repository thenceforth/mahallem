CREATE OR REPLACE FUNCTION public.admin_traffic_users(p_days integer DEFAULT 1)
 RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
declare
  v_days integer := least(greatest(coalesce(p_days,1),1),90);
  v_since timestamptz := current_date - (v_days - 1) * interval '1 day';
  v_result jsonb;
begin
  if not public.is_admin() then raise exception 'Yetkisiz işlem.'; end if;
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', u.id,
    'display_name', u.display_name,
    'user_no', u.user_no,
    'role', u.role,
    'opens', u.opens,
    'last_seen', u.last_seen,
    'first_seen', u.first_seen
  ) order by u.last_seen desc), '[]'::jsonb)
  into v_result
  from (
    select p.id, p.display_name, p.user_no, p.role,
           count(*)::bigint as opens,
           max(t.created_at) as last_seen,
           min(t.created_at) as first_seen
    from public.traffic_logs t
    join public.profiles p on p.id = t.user_id
    where t.created_at >= v_since
      and t.user_id is not null
      and coalesce(t.user_agent,'') !~* '(bot|crawler|spider|headless|pingdom|uptime|monitor)'
    group by p.id, p.display_name, p.user_no, p.role
    order by max(t.created_at) desc
    limit 200
  ) u;
  return v_result;
end;
$function$;
grant execute on function public.admin_traffic_users(integer) to authenticated;