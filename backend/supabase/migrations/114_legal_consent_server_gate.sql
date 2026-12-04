begin;

create or replace function public.has_current_age_and_consent()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles p
    where p.id = auth.uid()
      and p.deleted_at is null
      and (
        p.role = 'admin'
        or (
          exists (select 1 from public.age_confirmations a where a.profile_id = p.id)
          and p.terms_accepted_at is not null
          and p.kvkk_accepted_at is not null
          and p.terms_version = public.current_terms_version()
        )
      )
  );
$$;
revoke all on function public.has_current_age_and_consent() from public, anon;
grant execute on function public.has_current_age_and_consent() to authenticated, service_role;

-- Feed ve içerik erişimi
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
$function$;


CREATE OR REPLACE FUNCTION public.join_hood(p_hood_id bigint)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_uid uuid := auth.uid();
  v_old bigint;
  v_name text;
  v_changes bigint;
BEGIN
  -- Yasal onay kapısı: yaş + güncel KVKK/kullanım koşulları
  if not public.has_current_age_and_consent() then
    raise exception 'Devam etmek için 18 yaş ve güncel KVKK/kullanım koşulları onayı gerekli.';
  end if;
  if v_uid is null then raise exception 'Giriş gerekli.'; end if;
  if not public.has_accepted_terms() then
    raise exception 'Devam etmek için KVKK ve kullanım koşullarını kabul etmelisin.';
  end if;
  if not exists (select 1 from public.hoods h where h.id = p_hood_id and h.status = 'active') then
    raise exception 'Mahalle bulunamadı veya kapalı.';
  end if;
  select active_hood_id into v_old from public.profiles where id = v_uid;
  select name into v_name from public.hoods where id = p_hood_id;

  if v_old is not null and v_old <> p_hood_id then
    select count(*) into v_changes from public.hood_changes
     where profile_id = v_uid and kind = 'primary' and changed_at >= now() - interval '365 days';
    if v_changes >= 2 then
      raise exception 'Mahalle yılda en fazla 2 kez değiştirilebilir.';
    end if;
    insert into public.hood_changes (profile_id, old_hood_id, new_hood_id, kind)
    values (v_uid, v_old, p_hood_id, 'primary');
    insert into public.notifications (profile_id, kind, title, body, link_view)
    values (v_uid, 'hood_change', 'Mahallen değişti', 'Yeni mahallen: ' || coalesce(v_name, 'Mahalle'), 'feed');
  end if;

  insert into public.hood_members (profile_id, hood_id, status, method)
  values (v_uid, p_hood_id, 'member', 'self')
  on conflict (profile_id, hood_id)
  do update set status = 'member';

  update public.profiles set active_hood_id = p_hood_id where id = v_uid;
end;
$function$;


CREATE OR REPLACE FUNCTION public.send_group_message(p_group_id uuid, p_body text)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare v_id uuid; v_name text;
BEGIN
  -- Yasal onay kapısı: yaş + güncel KVKK/kullanım koşulları
  if not public.has_current_age_and_consent() then
    raise exception 'Devam etmek için 18 yaş ve güncel KVKK/kullanım koşulları onayı gerekli.';
  end if;

  if auth.uid() is null then raise exception 'Giriş gerekli.'; end if;
  if not public.is_group_member(p_group_id) and not public.is_group_manager(p_group_id) then
    raise exception 'Bu grubun sohbetine yazmak için grup üyesi olmalısın.';
  end if;
  if not public.can_write_content() then
    raise exception 'WRITE_VERIFICATION_REQUIRED';
  end if;
  if length(trim(coalesce(p_body,''))) < 1 then raise exception 'Mesaj boş olamaz.'; end if;
  select display_name into v_name from public.profiles where id = auth.uid();
  insert into public.group_messages (group_id, sender_id, sender_display, body)
  values (p_group_id, auth.uid(), v_name, trim(p_body))
  returning id into v_id;
  return v_id;
end;
$function$;


-- Okuma politikaları
drop policy if exists posts_read on public.posts;
create policy posts_read on public.posts for select to authenticated
using (status = 'published' and public.is_hood_member(hood_id) and public.has_current_age_and_consent());

drop policy if exists comments_read on public.comments;
create policy comments_read on public.comments for select to authenticated
using (status = 'published' and public.can_read_post(post_id) and public.has_current_age_and_consent());

drop policy if exists group_messages_read on public.group_messages;
create policy group_messages_read on public.group_messages for select to authenticated
using ((public.is_group_member(group_id) or public.is_group_manager(group_id)) and public.has_current_age_and_consent());

-- Yazma politikaları
drop policy if exists posts_insert on public.posts;
create policy posts_insert on public.posts for insert to authenticated
with check (
  author_id = auth.uid()
  and public.has_accepted_terms()
  and public.can_write_feed()
  and public.is_hood_member(hood_id)
  and public.can_write_content()
  and public.has_current_age_and_consent()
);

drop policy if exists comments_insert on public.comments;
create policy comments_insert on public.comments for insert to authenticated
with check (
  author_id = auth.uid()
  and public.has_accepted_terms()
  and public.can_write_feed()
  and public.can_read_post(post_id)
  and public.can_write_content()
  and public.has_current_age_and_consent()
);

commit;
