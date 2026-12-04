begin;

alter table public.posts
  add column if not exists poll_options jsonb,
  add column if not exists poll_ends_at timestamptz,
  add column if not exists official_alert boolean not null default false,
  add column if not exists alert_level text not null default 'info',
  add column if not exists alert_until timestamptz;

create table if not exists public.post_poll_votes (
  post_id uuid not null references public.posts(id) on delete cascade,
  profile_id uuid not null references public.profiles(id) on delete cascade,
  option_index integer not null check (option_index >= 0),
  created_at timestamptz not null default now(),
  primary key (post_id, profile_id)
);
alter table public.post_poll_votes enable row level security;
revoke all on public.post_poll_votes from anon, authenticated;
grant select, insert, update, delete on public.post_poll_votes to authenticated;
drop policy if exists post_poll_votes_self on public.post_poll_votes;
create policy post_poll_votes_self on public.post_poll_votes for all to authenticated
using (profile_id = auth.uid()) with check (profile_id = auth.uid());

create table if not exists public.post_rsvps (
  post_id uuid not null references public.posts(id) on delete cascade,
  profile_id uuid not null references public.profiles(id) on delete cascade,
  status text not null check (status in ('going', 'interested')),
  created_at timestamptz not null default now(),
  primary key (post_id, profile_id)
);
alter table public.post_rsvps enable row level security;
revoke all on public.post_rsvps from anon, authenticated;
grant select, insert, update, delete on public.post_rsvps to authenticated;
drop policy if exists post_rsvps_self on public.post_rsvps;
create policy post_rsvps_self on public.post_rsvps for all to authenticated
using (profile_id = auth.uid()) with check (profile_id = auth.uid());

create or replace function public.vote_post_poll(p_post_id uuid, p_option_index integer)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_options jsonb;
  v_ends timestamptz;
  v_counts jsonb;
begin
  if v_uid is null then raise exception 'Giriş gerekli.'; end if;
  select poll_options, poll_ends_at into v_options, v_ends
  from public.posts where id = p_post_id and status = 'published' and poll_options is not null;
  if v_options is null then raise exception 'Anket bulunamadı.'; end if;
  if v_ends is not null and v_ends < now() then raise exception 'Bu anket sona erdi.'; end if;
  if p_option_index is null or p_option_index < 0 or p_option_index >= jsonb_array_length(v_options) then raise exception 'Geçersiz seçenek.'; end if;
  if not public.can_read_post(p_post_id) then raise exception 'Bu anketi göremezsin.'; end if;
  insert into public.post_poll_votes (post_id, profile_id, option_index)
  values (p_post_id, v_uid, p_option_index)
  on conflict (post_id, profile_id) do update set option_index = excluded.option_index, created_at = now();
  select coalesce(jsonb_agg(x.cnt order by x.idx), '[]'::jsonb) into v_counts
  from (
    select gs.idx, count(v.profile_id)::bigint as cnt
    from generate_series(0, jsonb_array_length(v_options) - 1) gs(idx)
    left join public.post_poll_votes v on v.post_id = p_post_id and v.option_index = gs.idx
    group by gs.idx
  ) x;
  return jsonb_build_object('counts', v_counts, 'my_vote', p_option_index);
end;
$$;
grant execute on function public.vote_post_poll(uuid, integer) to authenticated;

create or replace function public.set_post_rsvp(p_post_id uuid, p_status text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_status text := nullif(trim(coalesce(p_status, '')), '');
  v_going bigint;
  v_interested bigint;
begin
  if v_uid is null then raise exception 'Giriş gerekli.'; end if;
  if not public.can_read_post(p_post_id) then raise exception 'Bu etkinliği göremezsin.'; end if;
  if not exists (select 1 from public.posts where id = p_post_id and status = 'published' and event_at is not null) then raise exception 'Etkinlik bulunamadı.'; end if;
  if v_status is null or v_status = 'none' then
    delete from public.post_rsvps where post_id = p_post_id and profile_id = v_uid;
  elsif v_status in ('going', 'interested') then
    insert into public.post_rsvps (post_id, profile_id, status)
    values (p_post_id, v_uid, v_status)
    on conflict (post_id, profile_id) do update set status = excluded.status, created_at = now();
  else
    raise exception 'Geçersiz katılım durumu.';
  end if;
  select count(*) filter (where status = 'going'), count(*) filter (where status = 'interested')
    into v_going, v_interested from public.post_rsvps where post_id = p_post_id;
  return jsonb_build_object('going', coalesce(v_going,0), 'interested', coalesce(v_interested,0), 'my_status', case when v_status = 'none' then null else v_status end);
end;
$$;
grant execute on function public.set_post_rsvp(uuid, text) to authenticated;

create or replace function public.publish_institution_announcement(
  p_institution_id uuid,
  p_body text,
  p_category text default 'duyuru',
  p_official_alert boolean default false,
  p_alert_level text default 'info',
  p_alert_until timestamptz default null
)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_inst record;
  v_body text := trim(coalesce(p_body, ''));
  v_cat text := coalesce(nullif(trim(p_category), ''), 'duyuru');
  v_level text := case when p_alert_level in ('info','warning','critical') then p_alert_level else 'info' end;
  v_count integer := 0;
begin
  if v_uid is null then raise exception 'Giriş gerekli.'; end if;
  if not public.has_accepted_terms() then raise exception 'KVKK ve kullanım koşulları onayı gerekli.'; end if;
  if v_cat not in ('duyuru', 'etkinlik', 'sohbet') then v_cat := 'duyuru'; end if;
  if char_length(v_body) < 2 or char_length(v_body) > 5000 then raise exception 'Duyuru metni 2–5000 karakter olmalı.'; end if;
  select i.id, i.kind, i.name, i.il, i.ilce, i.hood_id, i.status, i.verified
    into v_inst from public.institutions i
  where i.id = p_institution_id and i.status = 'active' and i.verified = true and i.kind in ('belediye', 'muhtar')
    and (i.owner_id = v_uid or exists (select 1 from public.institution_members m where m.institution_id = i.id and m.profile_id = v_uid and m.status = 'active'));
  if v_inst.id is null then raise exception 'Bu kurum için duyuru gönderme yetkin yok.'; end if;
  if exists (select 1 from public.posts p where p.institution_id = v_inst.id and p.created_at > now() - interval '2 minutes' and p.status = 'published') then
    raise exception 'Çok sık duyuru gönderiliyor; birkaç dakika sonra tekrar dene.';
  end if;
  if v_inst.kind = 'muhtar' then
    if v_inst.hood_id is null then raise exception 'Muhtarlık mahallesi tanımlı değil.'; end if;
    insert into public.posts (hood_id, author_id, institution_id, category, body, status, official_alert, alert_level, alert_until)
    select h.id, v_uid, v_inst.id, v_cat, v_body, 'published', coalesce(p_official_alert,false), v_level, p_alert_until
    from public.hoods h where h.id = v_inst.hood_id and h.status = 'active';
  else
    insert into public.posts (hood_id, author_id, institution_id, category, body, status, official_alert, alert_level, alert_until)
    select h.id, v_uid, v_inst.id, v_cat, v_body, 'published', coalesce(p_official_alert,false), v_level, p_alert_until
    from public.hoods h where h.status = 'active' and h.il = v_inst.il and h.ilce = v_inst.ilce;
  end if;
  get diagnostics v_count = row_count;
  return v_count;
end;
$$;
grant execute on function public.publish_institution_announcement(uuid, text, text, boolean, text, timestamptz) to authenticated;

drop function if exists public.hood_scope_feed(bigint, text, integer);
create or replace function public.hood_scope_feed(
  p_hood_id bigint, p_scope text, p_limit integer default 30
)
returns table (
  id uuid, hood_id bigint, author_id uuid, body text, category text, scope text,
  author_display text, author_no text, author_verified boolean,
  event_at timestamptz, event_place text, created_at timestamptz,
  comment_count bigint, institution_id uuid, institution_name text,
  institution_kind text, institution_avatar_url text, institution_verified boolean,
  poll_options jsonb, poll_ends_at timestamptz, poll_counts jsonb, poll_my_vote integer,
  rsvp_going bigint, rsvp_interested bigint, rsvp_my_status text,
  official_alert boolean, alert_level text, alert_until timestamptz
)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_scope text := coalesce(nullif(trim(p_scope), ''), 'mahalle');
  v_limit integer := least(greatest(coalesce(p_limit, 30), 1), 50);
  v_il text;
  v_ilce text;
begin
  if auth.uid() is null then raise exception 'Giriş gerekli.'; end if;
  if v_scope not in ('mahalle', 'ilce', 'il') then raise exception 'Geçersiz akış kapsamı.'; end if;
  select h.il, h.ilce into v_il, v_ilce
  from public.profiles me join public.hoods h on h.id = p_hood_id
  where me.id = auth.uid() and ((me.active_hood_id = p_hood_id and public.is_hood_member(p_hood_id)) or me.guest_hood_id = p_hood_id);
  if not found then raise exception 'Mahalle üyeliği bulunamadı.'; end if;
  return query
  select p.id, p.hood_id, p.author_id, p.body, p.category, p.scope,
    p.author_display, p.author_no, p.author_verified, p.event_at, p.event_place, p.created_at,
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
$$;
grant execute on function public.hood_scope_feed(bigint, text, integer) to authenticated;

commit;
