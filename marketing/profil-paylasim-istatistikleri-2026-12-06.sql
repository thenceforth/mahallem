alter table public.posts add column if not exists view_count bigint not null default 0;
alter table public.posts add column if not exists comment_click_count bigint not null default 0;
create index if not exists posts_view_count_idx on public.posts(view_count);


CREATE OR REPLACE FUNCTION public.account_profile_posts(p_context_kind text, p_context_id uuid DEFAULT NULL::uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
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
  if not v_valid then raise exception 'Bu hesap için paylaşım geçmişi görüntülenemiyor.'; end if;

  with mine as (
    select p.* from public.posts p
    where p.status = 'published'
      and (
        (v_kind = 'resident' and p.author_id = v_uid and p.institution_id is null and p.business_id is null)
        or (v_kind = 'institution' and p.institution_id = p_context_id)
        or (v_kind = 'business' and p.business_id = p_context_id)
      )
  ), grouped as (
    select coalesce(p.announcement_id, p.id) as gid,
           (array_agg(p.id order by p.created_at desc, p.id desc))[1] as rep_id,
           max(p.created_at) as last_at,
           sum(p.view_count)::bigint as views,
           sum(p.comment_click_count)::bigint as clicks
    from mine p
    group by coalesce(p.announcement_id, p.id)
    order by max(p.created_at) desc
    limit 50
  )
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', g.rep_id,
    'body', p.body,
    'category', p.category,
    'created_at', p.created_at,
    'edited_at', p.edited_at,
    'views', coalesce(g.views, 0),
    'comment_clicks', coalesce(g.clicks, 0),
    'comments', (
      select count(*) from public.comments c
      join mine m on m.id = c.post_id
      where coalesce(m.announcement_id, m.id) = g.gid and c.status = 'published'
    )
  ) order by p.created_at desc), '[]'::jsonb)
  into v_result
  from grouped g
  join public.posts p on p.id = g.rep_id;
  return v_result;
end;
$function$


CREATE OR REPLACE FUNCTION public.record_post_comment_click(p_post_id uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if auth.uid() is null then raise exception 'Giriş gerekli.'; end if;
  update public.posts set comment_click_count = comment_click_count + 1
  where id = p_post_id and status = 'published';
end;
$function$


CREATE OR REPLACE FUNCTION public.record_post_views(p_post_ids uuid[])
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if auth.uid() is null then raise exception 'Giriş gerekli.'; end if;
  if coalesce(array_length(p_post_ids, 1), 0) = 0 then return; end if;
  if array_length(p_post_ids, 1) > 50 then raise exception 'Tek seferde en fazla 50 gönderi sayılabilir.'; end if;
  update public.posts set view_count = view_count + 1
  where id = any(p_post_ids) and status = 'published';
end;
$function$

