CREATE OR REPLACE FUNCTION public.my_data_export()
 RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
declare
  v_uid uuid := auth.uid();
  v_result jsonb;
begin
  if v_uid is null then raise exception 'Giriş gerekli.'; end if;
  select jsonb_build_object(
    'exported_at', now(),
    'profile', (select to_jsonb(p) from public.profiles p where p.id = v_uid),
    'posts', coalesce((select jsonb_agg(to_jsonb(p) order by p.created_at desc) from (
      select id, body, category, scope, created_at, status, institution_id, business_id
      from public.posts where author_id = v_uid order by created_at desc limit 1000
    ) p), '[]'::jsonb),
    'comments', coalesce((select jsonb_agg(to_jsonb(c) order by c.created_at desc) from (
      select id, post_id, body, created_at, status, institution_id, business_id
      from public.comments where author_id = v_uid order by created_at desc limit 2000
    ) c), '[]'::jsonb),
    'group_memberships', coalesce((select jsonb_agg(to_jsonb(g)) from (
      select group_id, role, status, created_at from public.group_members where profile_id = v_uid
    ) g), '[]'::jsonb),
    'notification_preferences', (select to_jsonb(n) from public.notification_preferences n where n.profile_id = v_uid limit 1),
    'digest_preferences', (select to_jsonb(d) from public.digest_preferences d where d.profile_id = v_uid limit 1)
  ) into v_result;
  return v_result;
end;
$function$;
revoke all on function public.my_data_export() from public, anon;
grant execute on function public.my_data_export() to authenticated;