CREATE OR REPLACE FUNCTION public.account_profile_comments(p_context_kind text, p_context_id uuid DEFAULT NULL::uuid)
 RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
declare
  v_uid uuid := auth.uid();
  v_kind text := lower(trim(coalesce(p_context_kind, 'resident')));
  v_valid boolean := false;
  v_result jsonb := '[]'::jsonb;
begin
  if v_uid is null then raise exception 'Giriş gerekli.'; end if;
  if v_kind = 'institution' then
    select exists (
      select 1 from public.institutions i
      where i.id = p_context_id and i.status = 'active' and i.verified = true
        and (i.owner_id = v_uid or exists (
          select 1 from public.institution_members m
          where m.institution_id = i.id and m.profile_id = v_uid and m.status = 'active'
        ))
    ) into v_valid;
  elsif v_kind = 'business' then
    select exists (
      select 1 from public.businesses b
      where b.id = p_context_id and b.status = 'active'
        and (b.owner_id = v_uid or exists (
          select 1 from public.business_members bm
          where bm.business_id = b.id and bm.profile_id = v_uid and bm.status = 'active'
        ))
    ) into v_valid;
  elsif v_kind = 'guest' then
    v_valid := true;
  else
    v_kind := 'resident';
    v_valid := true;
  end if;
  if not v_valid then raise exception 'Bu hesap için yorum geçmişi görüntülenemiyor.'; end if;
  if v_kind = 'guest' then return '[]'::jsonb; end if;

  with my_comments as (
    select c.*, p.id as target_post_id, p.body as target_body, p.author_id as target_author_id,
           p.institution_id as target_institution_id, p.business_id as target_business_id,
           coalesce(i.name, bz.name, p.author_display, 'Komşu') as target_author
    from public.comments c
    join public.posts p on p.id = c.post_id
    left join public.institutions i on i.id = p.institution_id
    left join public.businesses bz on bz.id = p.business_id
    where c.status = 'published' and p.status = 'published'
      and (
        (v_kind = 'resident' and c.author_id = v_uid and c.institution_id is null and c.business_id is null)
        or (v_kind = 'institution' and c.institution_id = p_context_id)
        or (v_kind = 'business' and c.business_id = p_context_id)
      )
      and (
        (v_kind = 'resident' and not (p.author_id = v_uid and p.institution_id is null and p.business_id is null))
        or (v_kind = 'institution' and p.institution_id is distinct from p_context_id)
        or (v_kind = 'business' and p.business_id is distinct from p_context_id)
      )
    order by c.created_at desc
    limit 50
  )
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', c.id,
    'body', c.body,
    'created_at', c.created_at,
    'post_id', c.target_post_id,
    'post_body', c.target_body,
    'post_author', c.target_author,
    'post_institution_id', c.target_institution_id,
    'post_business_id', c.target_business_id
  ) order by c.created_at desc), '[]'::jsonb)
  into v_result
  from my_comments c;
  return v_result;
end;
$function$;
grant execute on function public.account_profile_comments(text,uuid) to authenticated;