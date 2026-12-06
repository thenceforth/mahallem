
CREATE OR REPLACE FUNCTION public.update_business_post(p_post_id uuid, p_body text)
 RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
declare
  v_uid uuid := auth.uid();
  v_post record;
  v_body text := trim(coalesce(p_body, ''));
begin
  if v_uid is null then raise exception 'Giriş gerekli.'; end if;
  if char_length(v_body) < 2 or char_length(v_body) > 5000 then raise exception 'Paylaşım 2–5000 karakter olmalı.'; end if;
  select p.id, p.business_id into v_post
  from public.posts p join public.businesses b on b.id = p.business_id
  where p.id = p_post_id and p.status = 'published'
    and (b.owner_id = v_uid or exists (
      select 1 from public.business_members bm
      where bm.business_id = b.id and bm.profile_id = v_uid and bm.status = 'active'
    ));
  if v_post.id is null then raise exception 'Bu işletme paylaşımını düzenleme yetkin yok.'; end if;
  update public.posts set body = v_body where id = p_post_id;
  return 1;
end;
$function$;

CREATE OR REPLACE FUNCTION public.delete_business_post(p_post_id uuid)
 RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
declare
  v_uid uuid := auth.uid();
  v_post record;
begin
  if v_uid is null then raise exception 'Giriş gerekli.'; end if;
  select p.id, p.business_id into v_post
  from public.posts p join public.businesses b on b.id = p.business_id
  where p.id = p_post_id and p.status = 'published'
    and (b.owner_id = v_uid or exists (
      select 1 from public.business_members bm
      where bm.business_id = b.id and bm.profile_id = v_uid and bm.status = 'active'
    ));
  if v_post.id is null then raise exception 'Bu işletme paylaşımını silme yetkin yok.'; end if;
  update public.posts set status = 'removed', removed_at = now(), removed_reason = 'İşletme tarafından silindi' where id = p_post_id;
  return 1;
end;
$function$;
grant execute on function public.update_business_post(uuid,text) to authenticated;
grant execute on function public.delete_business_post(uuid) to authenticated;
