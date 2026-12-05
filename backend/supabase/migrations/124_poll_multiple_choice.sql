begin;

-- Anketlerde tek/çok seçim ve 2–12 dinamik seçenek desteği
alter table public.posts add column if not exists poll_multiple boolean not null default false;
grant select (poll_multiple) on public.posts to authenticated;

-- Aynı kullanıcı çok seçimli ankette birden fazla seçenek işaretleyebilsin.
alter table public.post_poll_votes drop constraint if exists post_poll_votes_pkey;
alter table public.post_poll_votes add primary key (post_id, option_index, profile_id);
create index if not exists post_poll_votes_profile_post_idx on public.post_poll_votes (post_id, profile_id);

create or replace function public.validate_post_poll()
returns trigger language plpgsql security definer set search_path = public
as $$
declare
  v_len integer;
  v_bad text;
begin
  if new.poll_options is null then
    new.poll_multiple := false;
    return new;
  end if;
  if jsonb_typeof(new.poll_options) <> 'array' then
    raise exception 'Anket seçenekleri bir liste olmalı.';
  end if;
  v_len := jsonb_array_length(new.poll_options);
  if v_len < 2 or v_len > 12 then
    raise exception 'Anket 2–12 seçenek içermeli.';
  end if;
  select x.value into v_bad
  from jsonb_array_elements_text(new.poll_options) x(value)
  where char_length(trim(x.value)) < 1 or char_length(trim(x.value)) > 80
  limit 1;
  if v_bad is not null then
    raise exception 'Her anket seçeneği 1–80 karakter olmalı.';
  end if;
  if exists (
    select 1 from (
      select lower(trim(x.value)) v
      from jsonb_array_elements_text(new.poll_options) x(value)
      group by 1 having count(*) > 1
    ) d
  ) then
    raise exception 'Anket seçenekleri birbirinden farklı olmalı.';
  end if;
  new.poll_options := (
    select jsonb_agg(to_jsonb(trim(x.value)) order by x.ordinality)
    from jsonb_array_elements_text(new.poll_options) with ordinality x(value, ordinality)
  );
  new.poll_multiple := coalesce(new.poll_multiple, false);
  return new;
end;
$$;
drop trigger if exists validate_post_poll_before on public.posts;
create trigger validate_post_poll_before before insert or update of poll_options, poll_multiple on public.posts
for each row execute function public.validate_post_poll();

create or replace function public.vote_post_poll(p_post_id uuid, p_option_index integer)
returns jsonb
language plpgsql security definer set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_options jsonb;
  v_ends timestamptz;
  v_multiple boolean;
  v_counts jsonb;
  v_my_votes jsonb;
  v_exists boolean;
begin
  if v_uid is null then raise exception 'Giriş gerekli.'; end if;
  select poll_options, poll_ends_at, coalesce(poll_multiple, false)
    into v_options, v_ends, v_multiple
    from public.posts where id = p_post_id and status = 'published' and poll_options is not null;
  if v_options is null then raise exception 'Anket bulunamadı.'; end if;
  if v_ends is not null and v_ends < now() then raise exception 'Bu anket sona erdi.'; end if;
  if p_option_index is null or p_option_index < 0 or p_option_index >= jsonb_array_length(v_options) then raise exception 'Geçersiz seçenek.'; end if;
  if not public.can_read_post(p_post_id) then raise exception 'Bu anketi göremezsin.'; end if;

  if v_multiple then
    select exists (
      select 1 from public.post_poll_votes
      where post_id = p_post_id and profile_id = v_uid and option_index = p_option_index
    ) into v_exists;
    if v_exists then
      delete from public.post_poll_votes
      where post_id = p_post_id and profile_id = v_uid and option_index = p_option_index;
    else
      insert into public.post_poll_votes (post_id, profile_id, option_index)
      values (p_post_id, v_uid, p_option_index)
      on conflict do nothing;
    end if;
  else
    delete from public.post_poll_votes
    where post_id = p_post_id and profile_id = v_uid;
    insert into public.post_poll_votes (post_id, profile_id, option_index)
    values (p_post_id, v_uid, p_option_index);
  end if;

  select coalesce(jsonb_agg(x.cnt order by x.idx), '[]'::jsonb) into v_counts
  from (
    select gs.idx, count(v.profile_id)::bigint as cnt
    from generate_series(0, jsonb_array_length(v_options) - 1) gs(idx)
    left join public.post_poll_votes v on v.post_id = p_post_id and v.option_index = gs.idx
    group by gs.idx
  ) x;

  select coalesce(jsonb_agg(v.option_index order by v.option_index), '[]'::jsonb) into v_my_votes
  from public.post_poll_votes v where v.post_id = p_post_id and v.profile_id = v_uid;

  return jsonb_build_object(
    'counts', v_counts,
    'my_vote', case when not v_multiple then p_option_index else null end,
    'my_votes', v_my_votes
  );
end;
$$;
revoke all on function public.vote_post_poll(uuid, integer) from public, anon;
grant execute on function public.vote_post_poll(uuid, integer) to authenticated;


-- Feed fonksiyonlarında çok seçimli anketlerde skaler alt sorgu hata vermesin.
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
$function$;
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
    (select v.option_index from public.post_poll_votes v where v.post_id = p.id and v.profile_id = auth.uid() order by v.option_index limit 1),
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

commit;
