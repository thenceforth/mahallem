alter table public.posts add column if not exists resolved_at timestamp with time zone;

CREATE OR REPLACE FUNCTION public.hood_scope_feed_page(p_hood_id bigint, p_scope text, p_limit integer DEFAULT 20, p_before_created_at timestamp with time zone DEFAULT NULL::timestamp with time zone, p_before_id uuid DEFAULT NULL::uuid)
 RETURNS TABLE(id uuid, hood_id bigint, author_id uuid, body text, category text, scope text, author_display text, author_no text, author_verified boolean, event_at timestamp with time zone, event_place text, created_at timestamp with time zone, edited_at timestamp with time zone, resolved_at timestamp with time zone, comment_count bigint, institution_id uuid, institution_name text, institution_kind text, institution_avatar_url text, institution_verified boolean, business_id uuid, business_name text, business_kind text, business_avatar_url text, business_verified boolean, poll_options jsonb, poll_ends_at timestamp with time zone, poll_counts jsonb, poll_my_vote integer, rsvp_going bigint, rsvp_interested bigint, rsvp_my_status text, official_alert boolean, alert_level text, alert_until timestamp with time zone)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_scope text := coalesce(nullif(trim(p_scope), ''), 'mahalle');
  v_limit integer := least(greatest(coalesce(p_limit, 20), 1), 50);
  v_il text;
  v_ilce text;
  v_belde text;
BEGIN
  if not public.has_current_age_and_consent() then
    raise exception 'Devam etmek için 18 yaş ve güncel KVKK/kullanım koşulları onayı gerekli.';
  end if;
  if auth.uid() is null then raise exception 'Giriş gerekli.'; end if;
  if v_scope not in ('mahalle', 'ilce', 'il') then raise exception 'Geçersiz akış kapsamı.'; end if;
  select h.il, h.ilce, h.belde into v_il, v_ilce, v_belde
  from public.profiles me join public.hoods h on h.id = p_hood_id
  where me.id = auth.uid() and h.status = 'active' and (
    (me.active_hood_id = p_hood_id and public.is_hood_member(p_hood_id))
    or me.guest_hood_id = p_hood_id
    or exists (
      select 1 from public.institutions i
      where i.kind in ('belediye','muhtar') and i.status = 'active' and i.verified = true and i.il = h.il
        and (i.owner_id = auth.uid() or exists (
          select 1 from public.institution_members m
          where m.institution_id = i.id and m.profile_id = auth.uid() and m.status = 'active'
        ))
    )
    or exists (
      select 1 from public.businesses b
      join public.hoods bh on bh.id = b.hood_id
      where b.status = 'active' and bh.il = h.il
        and (b.owner_id = auth.uid() or exists (
          select 1 from public.business_members bm
          where bm.business_id = b.id and bm.profile_id = auth.uid() and bm.status = 'active'
        ))
    )
  );
  if not found then raise exception 'Bu hesap için akış konumu bulunamadı.'; end if;
  return query
  with candidate as (
    select p.*,
      row_number() over (
        partition by coalesce(p.announcement_id, p.id)
        order by (p.hood_id = p_hood_id) desc, p.created_at desc, p.id desc
      ) as rn
    from public.posts p
    join public.hoods h on h.id = p.hood_id
    where p.status = 'published'
      and (p_before_created_at is null or (p.created_at, p.id) < (p_before_created_at, p_before_id))
      and ((v_scope = 'mahalle' and p.hood_id = p_hood_id)
        or (v_scope = 'ilce' and h.il = v_il and h.ilce = v_ilce)
        or (v_scope = 'il' and h.il = v_il))
      and (p.institution_id is null or (p.category <> 'duyuru' and coalesce(p.official_alert, false) = false) or exists (
        select 1 from public.institutions ii
        where ii.id = p.institution_id
          and (
            (ii.kind = 'muhtar' and coalesce(ii.hood_id, p.hood_id) = p_hood_id)
            or (ii.kind = 'belediye' and ii.il = v_il and (
                  (ii.belde is not null and ii.belde = v_belde and coalesce(nullif(trim(ii.alert_ilce), ''), ii.ilce) = v_ilce)
                  or (ii.belde is null and (
                        ii.alert_scope = 'il'
                        or coalesce(nullif(trim(ii.alert_ilce), ''), ii.ilce) = v_ilce))
                  ))
          )
      ))
  ), page as (
    select * from candidate where rn = 1
    order by created_at desc, id desc limit v_limit
  )
  select page.id, page.hood_id,
    case when page.institution_id is null then page.author_id else null end,
    page.body, page.category, page.scope,
    case when page.institution_id is null then page.author_display else null end,
    case when page.institution_id is null then page.author_no else null end,
    case when page.institution_id is null then page.author_verified else false end,
    page.event_at, page.event_place, page.created_at, page.edited_at, page.resolved_at,
    (select count(*) from public.comments c where c.post_id = page.id and c.status = 'published')::bigint,
    page.institution_id, i.name, i.kind, i.avatar_url, i.verified, page.business_id, b.name, b.kind, b.avatar_url, b.verified,
    page.poll_options, page.poll_ends_at,
    case when page.poll_options is not null then coalesce((
      select jsonb_agg(x.cnt order by x.idx) from (
        select gs.idx, count(v.profile_id)::bigint as cnt
        from generate_series(0, greatest(jsonb_array_length(page.poll_options)-1,0)) gs(idx)
        left join public.post_poll_votes v on v.post_id = page.id and v.option_index = gs.idx
        group by gs.idx
      ) x
    ), '[]'::jsonb) else '[]'::jsonb end,
    (select v.option_index from public.post_poll_votes v where v.post_id = page.id and v.profile_id = auth.uid() order by v.option_index limit 1),
    (select count(*) from public.post_rsvps r where r.post_id = page.id and r.status = 'going')::bigint,
    (select count(*) from public.post_rsvps r where r.post_id = page.id and r.status = 'interested')::bigint,
    (select r.status from public.post_rsvps r where r.post_id = page.id and r.profile_id = auth.uid()),
    page.official_alert, page.alert_level, page.alert_until
  from page
  left join public.institutions i on i.id = page.institution_id
  left join public.businesses b on b.id = page.business_id
  order by page.created_at desc, page.id desc;
end;
$function$


CREATE OR REPLACE FUNCTION public.resolve_post(p_post_id uuid, p_resolved boolean DEFAULT true)
 RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
declare
  v_uid uuid := auth.uid();
  v_author uuid;
  v_category text;
begin
  if v_uid is null then raise exception 'Giriş gerekli.'; end if;
  select author_id, category into v_author, v_category from public.posts where id = p_post_id and status = 'published';
  if v_author is null then raise exception 'Paylaşım bulunamadı.'; end if;
  if v_author <> v_uid then raise exception 'Yalnızca kendi paylaşımını kapatabilirsin.'; end if;
  if v_category not in ('kayip','yardim') then raise exception 'Yalnızca kayıp veya yardım ilanları kapatılabilir.'; end if;
  update public.posts set resolved_at = case when p_resolved then now() else null end, edited_at = now()
  where id = p_post_id;
end;
$function$;
revoke all on function public.resolve_post(uuid,boolean) from public, anon;
grant execute on function public.resolve_post(uuid,boolean) to authenticated;