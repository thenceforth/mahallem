begin;

-- Kurum gönderilerinde gerçek sakin kimliği akış yanıtından çıkarılır.
CREATE OR REPLACE FUNCTION public.hood_scope_feed(p_hood_id bigint, p_scope text, p_limit integer DEFAULT 30)
 RETURNS TABLE(id uuid, hood_id bigint, author_id uuid, body text, category text, scope text, author_display text, author_no text, author_verified boolean, event_at timestamp with time zone, event_place text, created_at timestamp with time zone, comment_count bigint, institution_id uuid, institution_name text, institution_kind text, institution_avatar_url text, institution_verified boolean, poll_options jsonb, poll_ends_at timestamp with time zone, poll_counts jsonb, poll_my_vote integer, rsvp_going bigint, rsvp_interested bigint, rsvp_my_status text, official_alert boolean, alert_level text, alert_until timestamp with time zone)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_scope text := coalesce(nullif(trim(p_scope), ''), 'mahalle');
  v_limit integer := least(greatest(coalesce(p_limit, 30), 1), 50);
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
    (select v.option_index from public.post_poll_votes v where v.post_id = p.id and v.profile_id = auth.uid()),
    (select count(*) from public.post_rsvps r where r.post_id = p.id and r.status = 'going')::bigint,
    (select count(*) from public.post_rsvps r where r.post_id = p.id and r.status = 'interested')::bigint,
    (select r.status from public.post_rsvps r where r.post_id = p.id and r.profile_id = auth.uid()),
    p.official_alert, p.alert_level, p.alert_until
  from public.posts p
  join public.hoods h on h.id = p.hood_id
  left join public.institutions i on i.id = p.institution_id
  where p.status = 'published'
    and ((v_scope = 'mahalle' and p.hood_id = p_hood_id)
      or (v_scope = 'ilce' and h.il = v_il and h.ilce = v_ilce and p.institution_id is null)
      or (v_scope = 'il' and h.il = v_il and p.institution_id is null))
  order by p.created_at desc limit v_limit;
end;
$function$;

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
    (select v.option_index from public.post_poll_votes v where v.post_id = p.id and v.profile_id = auth.uid()),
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
$function$;

-- Kurum adına paylaşım yalnızca sahip veya paylaşım yetkisi verilmiş üyelerce yapılabilir.
CREATE OR REPLACE FUNCTION public.publish_institution_announcement(p_institution_id uuid, p_body text, p_category text DEFAULT 'duyuru'::text, p_official_alert boolean DEFAULT false, p_alert_level text DEFAULT 'info'::text, p_alert_until timestamp with time zone DEFAULT NULL::timestamp with time zone, p_scope text DEFAULT 'ilce_tum'::text, p_hood_id bigint DEFAULT NULL::bigint, p_hood_ids bigint[] DEFAULT NULL::bigint[], p_ilceler text[] DEFAULT NULL::text[])
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_uid uuid := auth.uid();
  v_inst record;
  v_body text := trim(coalesce(p_body, ''));
  v_cat text := coalesce(nullif(trim(p_category), ''), 'duyuru');
  v_scope text := lower(trim(coalesce(p_scope, 'ilce_tum')));
  v_level text := case when p_alert_level in ('info','warning','critical') then p_alert_level else 'info' end;
  v_post_scope text;
  v_hood_ids bigint[] := coalesce(p_hood_ids, array[]::bigint[]);
  v_ilceler text[] := coalesce(p_ilceler, array[]::text[]);
  v_target_ids bigint[];
  v_count integer := 0;
begin
  if v_uid is null then raise exception 'Giriş gerekli.'; end if;
  if not public.has_accepted_terms() then raise exception 'KVKK ve kullanım koşulları onayı gerekli.'; end if;
  if v_cat not in ('duyuru', 'etkinlik', 'sohbet') then v_cat := 'duyuru'; end if;
  if char_length(v_body) < 2 or char_length(v_body) > 5000 then raise exception 'Duyuru metni 2–5000 karakter olmalı.'; end if;
  if v_scope not in ('mahalle','ilce','ilce_tum','il') then raise exception 'Geçersiz yayın kapsamı.'; end if;
  if p_hood_id is not null and not (p_hood_id = any(v_hood_ids)) then v_hood_ids := array_append(v_hood_ids, p_hood_id); end if;

  select i.id, i.kind, i.name, i.il, i.ilce, i.hood_id, i.status, i.verified
    into v_inst from public.institutions i
  where i.id = p_institution_id and i.status = 'active' and i.verified = true and i.kind in ('belediye', 'muhtar')
    and (i.owner_id = v_uid or exists (select 1 from public.institution_members m where m.institution_id = i.id and m.profile_id = v_uid and m.status = 'active' and (m.role = 'sahip' or m.can_publish)));
  if v_inst.id is null then raise exception 'Bu kurum için duyuru gönderme yetkin yok.'; end if;

  if v_inst.kind = 'muhtar' then
    if v_inst.hood_id is null then raise exception 'Muhtarlık mahallesi tanımlı değil.'; end if;
    v_scope := 'mahalle';
    v_target_ids := array[v_inst.hood_id];
  elsif v_scope = 'mahalle' then
    if coalesce(array_length(v_hood_ids, 1), 0) = 0 then raise exception 'En az bir mahalle seç.'; end if;
    select array_agg(distinct h.id) into v_target_ids
    from public.hoods h where h.status = 'active' and h.il = v_inst.il and h.id = any(v_hood_ids);
    if coalesce(array_length(v_target_ids, 1), 0) = 0 then raise exception 'Seçilen mahalleler bu kurumun yetki alanında değil.'; end if;
  elsif v_scope = 'ilce' then
    if coalesce(array_length(v_ilceler, 1), 0) = 0 then raise exception 'En az bir ilçe seç.'; end if;
    select array_agg(distinct h.id) into v_target_ids
    from public.hoods h where h.status = 'active' and h.il = v_inst.il and h.ilce = any(v_ilceler);
    if coalesce(array_length(v_target_ids, 1), 0) = 0 then raise exception 'Seçilen ilçelerde yayınlanacak mahalle bulunamadı.'; end if;
  elsif v_scope = 'ilce_tum' then
    if v_inst.ilce is null then raise exception 'Bu belediye için ilçe bilgisi tanımlı değil.'; end if;
    select array_agg(h.id) into v_target_ids
    from public.hoods h where h.status = 'active' and h.il = v_inst.il and h.ilce = v_inst.ilce;
    if coalesce(array_length(v_target_ids, 1), 0) = 0 then raise exception 'İlçede aktif mahalle bulunamadı.'; end if;
  else
    select array_agg(h.id) into v_target_ids
    from public.hoods h where h.status = 'active' and h.il = v_inst.il;
    if coalesce(array_length(v_target_ids, 1), 0) = 0 then raise exception 'İlde aktif mahalle bulunamadı.'; end if;
  end if;

  v_post_scope := case when v_scope = 'mahalle' then 'mahalle' when v_scope = 'il' then 'il' else 'ilce' end;

  if exists (
    select 1 from public.posts p where p.institution_id = v_inst.id and p.created_at > now() - interval '2 minutes' and p.status = 'published'
  ) then raise exception 'Çok sık duyuru gönderiliyor; birkaç dakika sonra tekrar dene.'; end if;

  insert into public.posts (hood_id, author_id, institution_id, category, scope, body, status, official_alert, alert_level, alert_until)
  select h.id, v_uid, v_inst.id, v_cat, v_post_scope, v_body, 'published', coalesce(p_official_alert,false), v_level, p_alert_until
  from public.hoods h where h.id = any(v_target_ids) and h.status = 'active';

  get diagnostics v_count = row_count;
  return v_count;
end;
$function$;

revoke all on function public.publish_institution_announcement(uuid,text,text,boolean,text,timestamptz,text,bigint,bigint[],text[]) from public, anon;
grant execute on function public.publish_institution_announcement(uuid,text,text,boolean,text,timestamptz,text,bigint,bigint[],text[]) to authenticated;

commit;
