
CREATE OR REPLACE FUNCTION public.update_institution_alert(p_post_id uuid, p_body text, p_alert_level text DEFAULT 'info'::text, p_alert_until timestamp with time zone DEFAULT NULL::timestamp with time zone)
 RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
declare
  v_uid uuid := auth.uid();
  v_post record;
  v_body text := trim(coalesce(p_body, ''));
  v_level text := case when p_alert_level in ('info','warning','critical') then p_alert_level else 'info' end;
  v_count integer := 0;
begin
  if v_uid is null then raise exception 'Giriş gerekli.'; end if;
  if char_length(v_body) < 2 or char_length(v_body) > 5000 then raise exception 'Uyarı metni 2–5000 karakter olmalı.'; end if;
  select p.id, p.institution_id, p.announcement_id, p.created_at, p.official_alert
    into v_post
  from public.posts p join public.institutions i on i.id = p.institution_id
  where p.id = p_post_id and p.status = 'published' and p.official_alert = true
    and (i.owner_id = v_uid or exists (select 1 from public.institution_members m where m.institution_id = i.id and m.profile_id = v_uid and m.status = 'active' and (m.role = 'sahip' or m.can_publish)))
  limit 1;
  if v_post.id is null then raise exception 'Bu uyarıyı düzenleme yetkin yok.'; end if;
  update public.posts p set body = v_body, alert_level = v_level, alert_until = p_alert_until
  where p.institution_id = v_post.institution_id and p.status = 'published'
    and ((v_post.announcement_id is not null and p.announcement_id = v_post.announcement_id)
      or (v_post.announcement_id is null and p.announcement_id is null and p.created_at = v_post.created_at));
  get diagnostics v_count = row_count;
  return v_count;
end;
$function$;
CREATE OR REPLACE FUNCTION public.delete_institution_alert(p_post_id uuid)
 RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
declare
  v_uid uuid := auth.uid();
  v_post record;
  v_count integer := 0;
begin
  if v_uid is null then raise exception 'Giriş gerekli.'; end if;
  select p.id, p.institution_id, p.announcement_id, p.created_at, p.official_alert
    into v_post
  from public.posts p join public.institutions i on i.id = p.institution_id
  where p.id = p_post_id and p.status = 'published' and p.official_alert = true
    and (i.owner_id = v_uid or exists (select 1 from public.institution_members m where m.institution_id = i.id and m.profile_id = v_uid and m.status = 'active' and (m.role = 'sahip' or m.can_publish)))
  limit 1;
  if v_post.id is null then raise exception 'Bu uyarıyı silme yetkin yok.'; end if;
  update public.posts p set official_alert = false, alert_until = null
  where p.institution_id = v_post.institution_id and p.status = 'published'
    and ((v_post.announcement_id is not null and p.announcement_id = v_post.announcement_id)
      or (v_post.announcement_id is null and p.announcement_id is null and p.created_at = v_post.created_at));
  get diagnostics v_count = row_count;
  return v_count;
end;
$function$;
grant execute on function public.update_institution_alert(uuid,text,text,timestamp with time zone) to authenticated;
grant execute on function public.delete_institution_alert(uuid) to authenticated;
