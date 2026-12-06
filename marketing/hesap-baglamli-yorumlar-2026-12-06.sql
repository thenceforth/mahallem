CREATE OR REPLACE FUNCTION public.create_account_comment(p_post_id uuid, p_body text, p_institution_id uuid DEFAULT NULL::uuid, p_business_id uuid DEFAULT NULL::uuid, p_parent_comment_id uuid DEFAULT NULL::uuid)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_uid uuid := auth.uid();
  v_body text := trim(coalesce(p_body, ''));
  v_name text;
  v_comment_id uuid;
  v_parent public.comments%rowtype;
begin
  if v_uid is null then raise exception 'Giriş gerekli.'; end if;
  if char_length(v_body) < 1 or char_length(v_body) > 2000 then raise exception 'Yorum 1–2000 karakter olmalı.'; end if;
  if (p_institution_id is not null) = (p_business_id is not null) then raise exception 'Tek bir hesap bağlamı gerekli.'; end if;
  if not exists (select 1 from public.posts where id = p_post_id and status = 'published') then raise exception 'Gönderi bulunamadı.'; end if;
  if p_parent_comment_id is not null then
    select * into v_parent from public.comments where id = p_parent_comment_id and post_id = p_post_id and status = 'published';
    if v_parent.id is null then raise exception 'Yanıtlanan yorum bulunamadı.'; end if;
  end if;
  if p_institution_id is not null then
    select i.name into v_name from public.institutions i
    where i.id = p_institution_id and i.status = 'active' and i.verified = true
      and (i.owner_id = v_uid or exists (
        select 1 from public.institution_members m
        where m.institution_id = i.id and m.profile_id = v_uid and m.status = 'active'
          and (m.role = 'sahip' or m.can_publish)
      ));
    if v_name is null then raise exception 'Bu kurum adına yorum yapma yetkin yok.'; end if;
  else
    select b.name into v_name from public.businesses b
    where b.id = p_business_id and b.status = 'active'
      and (b.owner_id = v_uid or exists (
        select 1 from public.business_members bm
        where bm.business_id = b.id and bm.profile_id = v_uid and bm.status = 'active'
      ));
    if v_name is null then raise exception 'Bu işletme adına yorum yapma yetkin yok.'; end if;
  end if;
  insert into public.comments(post_id, author_id, parent_comment_id, body, status, author_display, author_verified, institution_id, business_id)
  values (p_post_id, v_uid, p_parent_comment_id, v_body, 'published', v_name, true, p_institution_id, p_business_id)
  returning id into v_comment_id;
  update public.comments set author_display = v_name, author_verified = true where id = v_comment_id;
  return v_comment_id;
end;
$function$
