-- 045: Belde / alt belediye katmanı
-- hoods.belde: mahallenin bağlı olduğu belde (yoksa null). institutions.belde: belde belediyesinin adı.
-- Belde belediyesi: duyuru ve resmi uyarı yalnızca aynı ilçedeki, belde'si eşleşen mahallelerde görünür.
-- Rollback: önceki tanımlar 042 (hood_scope_feed_page) ve mevcut publish_institution_announcement; alanlar silinebilir:
--           alter table hoods drop column belde; alter table institutions drop column belde;

alter table public.hoods add column if not exists belde text;
alter table public.institutions add column if not exists belde text;
create index if not exists hoods_il_ilce_belde_idx on public.hoods (il, ilce, belde) where belde is not null;

create or replace function public.hood_scope_feed_page(p_hood_id bigint, p_scope text, p_limit integer DEFAULT 20, p_before_created_at timestamp with time zone DEFAULT NULL::timestamp with time zone, p_before_id uuid DEFAULT NULL::uuid)
 RETURNS TABLE(id uuid, hood_id bigint, author_id uuid, body text, category text, scope text, author_display text, author_no text, author_verified boolean, event_at timestamp with time zone, event_place text, created_at timestamp with time zone, edited_at timestamp with time zone, comment_count bigint, institution_id uuid, institution_name text, institution_kind text, institution_avatar_url text, institution_verified boolean, business_id uuid, business_name text, business_kind text, business_avatar_url text, business_verified boolean, poll_options jsonb, poll_ends_at timestamp with time zone, poll_counts jsonb, poll_my_vote integer, rsvp_going bigint, rsvp_interested bigint, rsvp_my_status text, official_alert boolean, alert_level text, alert_until timestamp with time zone)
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
    page.event_at, page.event_place, page.created_at, page.edited_at,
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
$function$;

create or replace function public.publish_institution_announcement(p_institution_id uuid, p_body text, p_category text DEFAULT 'duyuru'::text, p_official_alert boolean DEFAULT false, p_alert_level text DEFAULT 'info'::text, p_alert_until timestamp with time zone DEFAULT NULL::timestamp with time zone, p_scope text DEFAULT 'ilce_tum'::text, p_hood_id bigint DEFAULT NULL::bigint, p_hood_ids bigint[] DEFAULT NULL::bigint[], p_ilceler text[] DEFAULT NULL::text[])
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
  v_max_scope text;
  v_boundary_ilce text;
  v_hood_ids bigint[] := coalesce(p_hood_ids, array[]::bigint[]);
  v_ilceler text[] := coalesce(p_ilceler, array[]::text[]);
  v_alert_ids bigint[] := array[]::bigint[];
  v_post_ids bigint[];
  v_announcement_id uuid := gen_random_uuid();
  v_count integer := 0;
begin
  if v_uid is null then raise exception 'Giriş gerekli.'; end if;
  if not public.has_accepted_terms() then raise exception 'KVKK ve kullanım koşulları onayı gerekli.'; end if;
  if v_cat not in ('duyuru', 'etkinlik', 'sohbet') then v_cat := 'duyuru'; end if;
  if char_length(v_body) < 2 or char_length(v_body) > 5000 then raise exception 'Duyuru metni 2–5000 karakter olmalı.'; end if;
  if v_scope not in ('mahalle','ilce','ilce_tum','il') then raise exception 'Geçersiz uyarı kapsamı.'; end if;
  if p_hood_id is not null and not (p_hood_id = any(v_hood_ids)) then v_hood_ids := array_append(v_hood_ids, p_hood_id); end if;

  select i.id, i.kind, i.name, i.il, i.ilce, i.hood_id, i.status, i.verified, i.alert_scope, i.alert_ilce, i.belde
    into v_inst from public.institutions i
  where i.id = p_institution_id and i.status = 'active' and i.verified = true and i.kind in ('belediye', 'muhtar')
    and (i.owner_id = v_uid or exists (select 1 from public.institution_members m where m.institution_id = i.id and m.profile_id = v_uid and m.status = 'active' and (m.role = 'sahip' or m.can_publish)));
  if v_inst.id is null then raise exception 'Bu kurum için duyuru gönderme yetkin yok.'; end if;

  v_boundary_ilce := coalesce(nullif(trim(v_inst.alert_ilce), ''), v_inst.ilce);
  if v_inst.kind = 'muhtar' then
    v_max_scope := 'mahalle';
  elsif v_inst.belde is not null then
    v_max_scope := 'belde';
  elsif v_inst.alert_scope = 'il' then
    v_max_scope := 'il';
  elsif v_inst.alert_scope = 'ilce' then
    v_max_scope := 'ilce';
  elsif v_inst.ilce is null or trim(v_inst.ilce) = '' or lower(trim(v_inst.ilce)) like '%merkez%' or lower(trim(v_inst.ilce)) = lower(trim(v_inst.il)) then
    v_max_scope := 'il';
  else
    v_max_scope := 'ilce';
  end if;

  select array_agg(h.id) into v_post_ids
  from public.hoods h where h.status = 'active' and h.il = v_inst.il;
  if coalesce(array_length(v_post_ids, 1), 0) = 0 then raise exception 'İlde aktif mahalle bulunamadı.'; end if;

  if coalesce(p_official_alert, false) then
    if v_max_scope = 'belde' then
      -- belde belediyesi: uyarı yalnızca kendi beldesinin mahallelerine gider; mahalle seçilirse bu sınırla kesişir
      select array_agg(h.id) into v_alert_ids from public.hoods h
      where h.status = 'active' and h.il = v_inst.il and h.ilce = v_boundary_ilce and h.belde = v_inst.belde
        and (v_scope <> 'mahalle' or coalesce(array_length(v_hood_ids, 1), 0) = 0 or h.id = any(v_hood_ids));
    elsif v_inst.kind = 'muhtar' then
      if v_inst.hood_id is null then raise exception 'Muhtarlık mahallesi tanımlı değil.'; end if;
      v_scope := 'mahalle';
      v_alert_ids := array[v_inst.hood_id];
    elsif v_scope = 'il' then
      if v_max_scope <> 'il' then raise exception 'Bu belediye yalnızca kendi ilçesi kapsamında uyarı bandı yayınlayabilir.'; end if;
      select array_agg(h.id) into v_alert_ids from public.hoods h where h.status = 'active' and h.il = v_inst.il;
    elsif v_scope = 'ilce' then
      if v_max_scope <> 'il' then raise exception 'Bu belediye yalnızca kendi ilçesi kapsamında uyarı bandı yayınlayabilir.'; end if;
      if coalesce(array_length(v_ilceler, 1), 0) = 0 then raise exception 'En az bir ilçe seç.'; end if;
      select array_agg(distinct h.id) into v_alert_ids from public.hoods h where h.status = 'active' and h.il = v_inst.il and h.ilce = any(v_ilceler);
    elsif v_scope = 'ilce_tum' then
      if v_inst.ilce is null then raise exception 'Bu belediye için ilçe bilgisi tanımlı değil.'; end if;
      select array_agg(h.id) into v_alert_ids from public.hoods h where h.status = 'active' and h.il = v_inst.il and h.ilce = v_boundary_ilce;
    elsif v_scope = 'mahalle' then
      if coalesce(array_length(v_hood_ids, 1), 0) = 0 then raise exception 'En az bir mahalle seç.'; end if;
      select array_agg(distinct h.id) into v_alert_ids from public.hoods h
      where h.status = 'active' and h.il = v_inst.il and h.id = any(v_hood_ids)
        and (v_max_scope = 'il' or h.ilce = v_boundary_ilce);
    end if;
    if coalesce(array_length(v_alert_ids, 1), 0) = 0 then raise exception 'Seçilen kapsamda uyarı bandı yayınlanacak mahalle bulunamadı.'; end if;
  end if;

  if exists (
    select 1 from public.posts p where p.institution_id = v_inst.id and p.created_at > now() - interval '2 minutes' and p.status = 'published'
  ) then raise exception 'Çok sık duyuru gönderiliyor; birkaç dakika sonra tekrar dene.'; end if;

  insert into public.posts (hood_id, author_id, institution_id, category, scope, body, status, official_alert, alert_level, alert_until, announcement_id)
  select h.id, v_uid, v_inst.id, v_cat, 'il', v_body, 'published',
         (coalesce(p_official_alert, false) and h.id = any(v_alert_ids)),
         v_level, p_alert_until, v_announcement_id
  from public.hoods h where h.id = any(v_post_ids);

  get diagnostics v_count = row_count;
  return v_count;
end;
$function$;
