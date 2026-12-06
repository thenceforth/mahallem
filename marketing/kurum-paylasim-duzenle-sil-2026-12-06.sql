
CREATE OR REPLACE FUNCTION public.update_institution_post(p_post_id uuid, p_body text)
 RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
declare
  v_uid uuid := auth.uid();
  v_post record;
  v_body text := trim(coalesce(p_body, ''));
  v_count integer := 0;
begin
  if v_uid is null then raise exception 'Giriş gerekli.'; end if;
  if char_length(v_body) < 2 or char_length(v_body) > 5000 then raise exception 'Paylaşım 2–5000 karakter olmalı.'; end if;
  select p.id, p.institution_id, p.announcement_id, p.created_at into v_post
  from public.posts p join public.institutions i on i.id = p.institution_id
  where p.id = p_post_id and p.status = 'published'
    and (i.owner_id = v_uid or exists (
      select 1 from public.institution_members m
      where m.institution_id = i.id and m.profile_id = v_uid and m.status = 'active'
        and (m.role = 'sahip' or m.can_publish)
    ));
  if v_post.id is null then raise exception 'Bu kurum paylaşımını düzenleme yetkin yok.'; end if;
  update public.posts p set body = v_body
  where p.institution_id = v_post.institution_id and p.status = 'published'
    and ((v_post.announcement_id is not null and p.announcement_id = v_post.announcement_id)
      or (v_post.announcement_id is null and p.announcement_id is null and p.created_at = v_post.created_at));
  get diagnostics v_count = row_count;
  return v_count;
end;
$function$;

CREATE OR REPLACE FUNCTION public.delete_institution_post(p_post_id uuid)
 RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
declare
  v_uid uuid := auth.uid();
  v_post record;
  v_count integer := 0;
begin
  if v_uid is null then raise exception 'Giriş gerekli.'; end if;
  select p.id, p.institution_id, p.announcement_id, p.created_at into v_post
  from public.posts p join public.institutions i on i.id = p.institution_id
  where p.id = p_post_id and p.status = 'published'
    and (i.owner_id = v_uid or exists (
      select 1 from public.institution_members m
      where m.institution_id = i.id and m.profile_id = v_uid and m.status = 'active'
        and (m.role = 'sahip' or m.can_publish)
    ));
  if v_post.id is null then raise exception 'Bu kurum paylaşımını silme yetkin yok.'; end if;
  update public.posts p set status = 'removed', removed_at = now(), removed_reason = 'Kurum tarafından silindi'
  where p.institution_id = v_post.institution_id and p.status = 'published'
    and ((v_post.announcement_id is not null and p.announcement_id = v_post.announcement_id)
      or (v_post.announcement_id is null and p.announcement_id is null and p.created_at = v_post.created_at));
  get diagnostics v_count = row_count;
  return v_count;
end;
$function$;
grant execute on function public.update_institution_post(uuid,text) to authenticated;
grant execute on function public.delete_institution_post(uuid) to authenticated;
