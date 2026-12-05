CREATE OR REPLACE FUNCTION public.hood_scope_feed_page(p_hood_id bigint, p_scope text, p_limit integer DEFAULT 20, p_before_created_at timestamp with time zone DEFAULT NULL::timestamp with time zone, p_before_id uuid DEFAULT NULL::uuid)
 RETURNS TABLE(id uuid, hood_id bigint, author_id uuid, body text, category text, scope text, author_display text, author_no text, author_verified boolean, event_at timestamp with time zone, event_place text, created_at timestamp with time zone, comment_count bigint, institution_id uuid, institution_name text, institution_kind text, institution_avatar_url text, institution_verified boolean, poll_options jsonb, poll_ends_at timestamp with time zone, poll_counts jsonb, poll_my_vote integer, rsvp_going bigint, rsvp_interested bigint, rsvp_my_status text, official_alert boolean, alert_level text, alert_until timestamp with time zone)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_scope text := coalesce(nullif(trim(p_scope), ''), 'mahalle');
  v_limit integer := least(greatest(coalesce(p_limit, 20), 1), 50);
  v_il text;
  v_ilce text;
BEGIN
  -- Yasal onay kapısı: yaş + güncel KVKK/kullanım koşulları
  if not public.has_current_age_and_consent() then
    raise exception 'Devam etmek için 18 yaş ve güncel KVKK/kullanım koşulları onayı gerekli.';
  end if;
  if auth.uid() is null then raise exception 'Giriş gerekli.'; end if;
  if v_scope not in ('mahalle', 'ilce', 'il') then raise exception 'Geçersiz akış kapsamı.'; end if;
  select h.il, h.ilce into v_il, v_ilce
  from public.profiles me join public.hoods h on h.id = p_hood_id
  where me.id = auth.uid() and ((me.active_hood_id = p_hood_id and public.is_hood_member(p_hood_id)) or me.guest_hood_id = p_hood_id);
  if not found then raise exception 'Mahalle üyeliği bulunamadı.'; end if;
  return query
  select p.id, p.hood_id,
    case when p.institution_id is null then p.author_id else null end,
    p.body, p.category, p.scope,
    case when p.institution_id is null then p.author_display else null end,
    case when p.institution_id is null then p.author_no else null end,
    case when p.institution_id is null then p.author_verified else false end,
    p.event_at, p.event_place, p.created_at,
    (select count(*) from public.comments c where c.post_id = p.id and c.status = 'published')::bigint,
    p.institution_id, i.name, i.kind, i.avatar_url, i.verified,
    p.poll_options, p.poll_ends_at,
    case when p.poll_options is not null then coalesce((
      select jsonb_agg(x.cnt order by x.idx) from (
        select gs.idx, count(v.profile_id)::bigint as cnt
        from generate_series(0, greatest(jsonb_array_length(p.poll_options)-1,0)) gs(idx)
        left join public.post_poll_votes v on v.post_id = p.id and v.option_index = gs.idx
        group by gs.idx
      ) x
    ), '[]'::jsonb) else '[]'::jsonb end,
    (select v.option_index from public.post_poll_votes v where v.post_id = p.id and v.profile_id = auth.uid() order by v.option_index limit 1),
    (select count(*) from public.post_rsvps r where r.post_id = p.id and r.status = 'going')::bigint,
    (select count(*) from public.post_rsvps r where r.post_id = p.id and r.status = 'interested')::bigint,
    (select r.status from public.post_rsvps r where r.post_id = p.id and r.profile_id = auth.uid()),
    p.official_alert, p.alert_level, p.alert_until
  from public.posts p
  join public.hoods h on h.id = p.hood_id
  left join public.institutions i on i.id = p.institution_id
  where p.status = 'published'
    and (p_before_created_at is null or (p.created_at, p.id) < (p_before_created_at, p_before_id))
    and ((v_scope = 'mahalle' and p.hood_id = p_hood_id)
      or (v_scope = 'ilce' and h.il = v_il and h.ilce = v_ilce and p.institution_id is null)
      or (v_scope = 'il' and h.il = v_il and p.institution_id is null))
  order by p.created_at desc, p.id desc limit v_limit;
end;
$function$
