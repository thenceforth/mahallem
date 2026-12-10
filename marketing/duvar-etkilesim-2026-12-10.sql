-- Duvar paylaşımlarında etkileşim (10 Aralık 2026)
-- Teyit, kaydet, takip et, gizle, paylaş (herkese açık, yorumsuz), mahallemde paylaş,
-- "çözüldü" genişletme, yorumda aynı il kuralı.
-- Kural: kimin teyit ettiği / kaydettiği hiçbir yerde gösterilmez; yalnızca toplam teyit sayısı.

-- 1) Tablolar (istemci doğrudan erişemez; yalnızca aşağıdaki fonksiyonlar)
create table if not exists public.post_confirmations (
  post_id uuid not null references public.posts(id) on delete cascade,
  profile_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (post_id, profile_id)
);
create table if not exists public.post_saves (
  post_id uuid not null references public.posts(id) on delete cascade,
  profile_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (post_id, profile_id)
);
create table if not exists public.post_follows (
  post_id uuid not null references public.posts(id) on delete cascade,
  profile_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (post_id, profile_id)
);
create table if not exists public.post_hides (
  post_id uuid not null references public.posts(id) on delete cascade,
  profile_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (post_id, profile_id)
);
create index if not exists post_saves_profile_idx on public.post_saves(profile_id, created_at desc);
create index if not exists post_follows_profile_idx on public.post_follows(profile_id);
create index if not exists post_hides_profile_idx on public.post_hides(profile_id);
create index if not exists post_confirmations_profile_idx on public.post_confirmations(profile_id);
do $$ declare t text; begin
  foreach t in array array['post_confirmations','post_saves','post_follows','post_hides'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
  end loop;
end $$;

-- Yeniden paylaşım: orijinal silinirse yeniden paylaşım da kalkar
alter table public.posts add column if not exists repost_of uuid references public.posts(id) on delete cascade;
create index if not exists posts_repost_of_idx on public.posts(repost_of) where repost_of is not null;
create unique index if not exists posts_repost_once_idx on public.posts(author_id, repost_of) where repost_of is not null and status = 'published';

-- 2) Yorum kuralı: paylaşımı yalnızca aynı ildeki sakin yorumlayabilir
create or replace function public.can_comment_post(p_post_id uuid)
returns boolean language sql stable security definer set search_path to 'public' as $f$
  select exists (
    select 1 from public.posts p
    join public.hoods h on h.id = p.hood_id
    join public.profiles me on me.id = auth.uid()
    join public.hoods mh on mh.id = me.active_hood_id
    where p.id = p_post_id and p.status = 'published' and h.il = mh.il
      and public.is_hood_member(me.active_hood_id)
  );
$f$;
grant execute on function public.can_comment_post(uuid) to authenticated;

drop policy if exists comments_insert on public.comments;
create policy comments_insert on public.comments for insert to authenticated with check (
  author_id = (select auth.uid()) and has_accepted_terms() and can_write_feed()
  and can_comment_post(post_id) and can_write_content() and has_current_age_and_consent()
);

-- 3) Tek paylaşımın kart verisi (akış satırıyla aynı alanlar + ek bilgiler)
create or replace function public.post_card_json(p_post_id uuid, p_public boolean default false)
returns jsonb language plpgsql stable security definer set search_path to 'public' as $f$
declare p record; v jsonb; v_uid uuid := case when p_public then null else auth.uid() end;
begin
  select po.*, h.name as hood_name, h.ilce as hood_ilce, h.il as hood_il,
    i.name as inst_name, i.kind as inst_kind, i.avatar_url as inst_avatar, i.verified as inst_verified,
    b.name as biz_name, b.kind as biz_kind, b.avatar_url as biz_avatar, b.verified as biz_verified
  into p
  from public.posts po join public.hoods h on h.id = po.hood_id
  left join public.institutions i on i.id = po.institution_id
  left join public.businesses b on b.id = po.business_id
  where po.id = p_post_id and po.status = 'published';
  if p.id is null then return null; end if;
  v := jsonb_build_object(
    'id', p.id, 'hood_id', p.hood_id, 'hood_name', p.hood_name, 'hood_ilce', p.hood_ilce, 'hood_il', p.hood_il,
    'author_id', case when p.institution_id is null and p.business_id is null and not p_public then p.author_id else null end,
    'author_display', case when p.institution_id is null and p.business_id is null then p.author_display else null end,
    'author_verified', case when p.institution_id is null then coalesce(p.author_verified, false) else false end,
    'body', p.body, 'category', p.category, 'scope', p.scope,
    'event_at', p.event_at, 'event_place', p.event_place,
    'created_at', p.created_at, 'edited_at', p.edited_at, 'resolved_at', p.resolved_at,
    'institution_id', p.institution_id, 'institution_name', p.inst_name, 'institution_kind', p.inst_kind,
    'institution_avatar_url', p.inst_avatar, 'institution_verified', p.inst_verified,
    'business_id', p.business_id, 'business_name', p.biz_name, 'business_kind', p.biz_kind,
    'business_avatar_url', p.biz_avatar, 'business_verified', p.biz_verified,
    'poll_options', p.poll_options, 'poll_ends_at', p.poll_ends_at, 'poll_multiple', p.poll_multiple,
    'poll_counts', case when p.poll_options is not null then coalesce((
      select jsonb_agg(x.cnt order by x.idx) from (
        select gs.idx, count(pv.profile_id)::bigint as cnt
        from generate_series(0, greatest(jsonb_array_length(p.poll_options) - 1, 0)) gs(idx)
        left join public.post_poll_votes pv on pv.post_id = p.id and pv.option_index = gs.idx
        group by gs.idx) x), '[]'::jsonb) else '[]'::jsonb end,
    'poll_my_vote', (select pv.option_index from public.post_poll_votes pv where pv.post_id = p.id and pv.profile_id = v_uid order by pv.option_index limit 1),
    'rsvp_going', (select count(*) from public.post_rsvps r where r.post_id = p.id and r.status = 'going'),
    'rsvp_interested', (select count(*) from public.post_rsvps r where r.post_id = p.id and r.status = 'interested'),
    'rsvp_my_status', (select r.status from public.post_rsvps r where r.post_id = p.id and r.profile_id = v_uid),
    'comment_count', (select count(*) from public.comments c where c.post_id = p.id and c.status = 'published'),
    'confirm_count', (select count(*) from public.post_confirmations pc where pc.post_id = p.id),
    'repost_of', p.repost_of
  );
  return v;
end $f$;
revoke all on function public.post_card_json(uuid, boolean) from public, anon, authenticated;

-- 4) Akıştaki paylaşımların ek bilgileri (tek istekte)
create or replace function public.post_engagement(p_post_ids uuid[])
returns jsonb language plpgsql stable security definer set search_path to 'public' as $f$
declare v_uid uuid := auth.uid(); v jsonb := '{}'::jsonb; r record;
begin
  if v_uid is null then raise exception 'Giriş gerekli.'; end if;
  if coalesce(array_length(p_post_ids, 1), 0) = 0 then return v; end if;
  if array_length(p_post_ids, 1) > 80 then raise exception 'Tek seferde en fazla 80 paylaşım.'; end if;
  for r in
    select p.id, p.repost_of, p.author_id, p.category,
      (select count(*) from public.post_confirmations c where c.post_id = coalesce(p.repost_of, p.id)) as cc,
      exists (select 1 from public.post_confirmations c where c.post_id = coalesce(p.repost_of, p.id) and c.profile_id = v_uid) as mc,
      exists (select 1 from public.post_saves s where s.post_id = coalesce(p.repost_of, p.id) and s.profile_id = v_uid) as sv,
      exists (select 1 from public.post_follows f where f.post_id = coalesce(p.repost_of, p.id) and f.profile_id = v_uid) as fl,
      public.can_comment_post(coalesce(p.repost_of, p.id)) as cm,
      (select count(*) from public.posts rp where rp.repost_of = p.id and rp.status = 'published') as rc,
      exists (select 1 from public.posts rp where rp.repost_of = coalesce(p.repost_of, p.id) and rp.author_id = v_uid and rp.status = 'published') as myrp
    from public.posts p where p.id = any(p_post_ids) and p.status = 'published'
  loop
    v := v || jsonb_build_object(r.id::text, jsonb_build_object(
      'confirms', r.cc, 'my_confirm', r.mc, 'saved', r.sv, 'following', r.fl, 'can_comment', r.cm,
      'reposted', r.myrp,
      'original', case when r.repost_of is not null then public.post_card_json(r.repost_of, false) else null end));
  end loop;
  return v;
end $f$;
grant execute on function public.post_engagement(uuid[]) to authenticated;

-- 5) Teyit / kaydet / takip / gizle anahtarı
create or replace function public.post_toggle(p_post_id uuid, p_kind text, p_on boolean)
returns jsonb language plpgsql security definer set search_path to 'public' as $f$
declare v_uid uuid := auth.uid(); p record; v_target uuid; v_count bigint := null;
begin
  if v_uid is null then raise exception 'Giriş gerekli.'; end if;
  select id, author_id, repost_of, institution_id, business_id into p from public.posts where id = p_post_id and status = 'published';
  if p.id is null then raise exception 'Paylaşım bulunamadı.'; end if;
  -- Yeniden paylaşımda teyit/kaydet/takip orijinale işler; gizle yeniden paylaşımın kendisine
  v_target := case when p_kind = 'hide' then p.id else coalesce(p.repost_of, p.id) end;
  if p_kind = 'confirm' then
    if not public.can_read_post(v_target) then raise exception 'Bu paylaşımı teyit edemezsin.'; end if;
    if exists (select 1 from public.posts where id = v_target and author_id = v_uid) then raise exception 'Kendi paylaşımını teyit edemezsin.'; end if;
    if p_on then
      insert into public.post_confirmations (post_id, profile_id) values (v_target, v_uid) on conflict do nothing;
    else
      delete from public.post_confirmations where post_id = v_target and profile_id = v_uid;
    end if;
    select count(*) into v_count from public.post_confirmations where post_id = v_target;
  elsif p_kind = 'save' then
    if p_on then insert into public.post_saves (post_id, profile_id) values (v_target, v_uid) on conflict do nothing;
    else delete from public.post_saves where post_id = v_target and profile_id = v_uid; end if;
  elsif p_kind = 'follow' then
    if p_on then insert into public.post_follows (post_id, profile_id) values (v_target, v_uid) on conflict do nothing;
    else delete from public.post_follows where post_id = v_target and profile_id = v_uid; end if;
  elsif p_kind = 'hide' then
    if p_on then insert into public.post_hides (post_id, profile_id) values (v_target, v_uid) on conflict do nothing;
    else delete from public.post_hides where post_id = v_target and profile_id = v_uid; end if;
  else
    raise exception 'Geçersiz işlem.';
  end if;
  return jsonb_build_object('on', p_on, 'count', v_count, 'post_id', v_target);
end $f$;
grant execute on function public.post_toggle(uuid, text, boolean) to authenticated;

-- 6) Tek paylaşımı aç (bildirimden, kaydedilenlerden, paylaşılan bağlantıdan)
create or replace function public.post_view(p_post_id uuid)
returns jsonb language plpgsql stable security definer set search_path to 'public' as $f$
declare v jsonb; v_uid uuid := auth.uid(); v_id uuid;
begin
  if v_uid is null then raise exception 'Giriş gerekli.'; end if;
  select coalesce(repost_of, id) into v_id from public.posts where id = p_post_id and status = 'published';
  if v_id is null then return null; end if;
  v := public.post_card_json(v_id, false);
  if v is null then return null; end if;
  return v || jsonb_build_object('can_read', public.can_read_post(v_id), 'can_comment', public.can_comment_post(v_id));
end $f$;
grant execute on function public.post_view(uuid) to authenticated;

-- 7) Kaydettiklerim
create or replace function public.my_saved_posts(p_limit integer default 30)
returns jsonb language plpgsql stable security definer set search_path to 'public' as $f$
declare v_uid uuid := auth.uid();
begin
  if v_uid is null then raise exception 'Giriş gerekli.'; end if;
  return coalesce((
    select jsonb_agg(x.card order by x.saved_at desc) from (
      select public.post_card_json(s.post_id, false) || jsonb_build_object('saved_at', s.created_at) as card, s.created_at as saved_at
      from public.post_saves s join public.posts p on p.id = s.post_id and p.status = 'published'
      where s.profile_id = v_uid order by s.created_at desc limit least(greatest(coalesce(p_limit, 30), 1), 100)
    ) x), '[]'::jsonb);
end $f$;
grant execute on function public.my_saved_posts(integer) to authenticated;

-- 8) Mahallemde paylaş: paylaşım olduğu gibi kendi mahalle akışına gelir, yorumları gelmez
create or replace function public.post_repost(p_post_id uuid)
returns uuid language plpgsql security definer set search_path to 'public' as $f$
declare v_uid uuid := auth.uid(); o record; v_hood bigint; v_id uuid;
begin
  if v_uid is null then raise exception 'Giriş gerekli.'; end if;
  if not public.has_current_age_and_consent() or not public.has_accepted_terms() then raise exception 'Devam etmek için güncel KVKK ve kullanım koşulları onayı gerekli.'; end if;
  if not public.can_write_feed() then raise exception 'Akışta paylaşım yapmak için onaylı sakin olmalısın.'; end if;
  select active_hood_id into v_hood from public.profiles where id = v_uid;
  if v_hood is null or not public.is_hood_member(v_hood) then raise exception 'Önce mahallene katılmalısın.'; end if;
  select id, body, category, author_id, repost_of into o from public.posts where id = p_post_id and status = 'published';
  if o.id is null then raise exception 'Paylaşım bulunamadı.'; end if;
  if o.repost_of is not null then
    select id, body, category, author_id, repost_of into o from public.posts where id = o.repost_of and status = 'published';
    if o.id is null then raise exception 'Paylaşım bulunamadı.'; end if;
  end if;
  if o.author_id = v_uid then raise exception 'Kendi paylaşımını yeniden paylaşamazsın.'; end if;
  if exists (select 1 from public.posts where author_id = v_uid and repost_of = o.id and status = 'published') then
    raise exception 'Bu paylaşımı zaten mahallende paylaştın.';
  end if;
  if (select count(*) from public.posts where author_id = v_uid and repost_of is not null and created_at > now() - interval '1 day') >= 10 then
    raise exception 'Günde en fazla 10 paylaşımı yeniden paylaşabilirsin.';
  end if;
  insert into public.posts (author_id, hood_id, body, category, scope, repost_of)
  values (v_uid, v_hood, left(o.body, 5000), case when o.category in ('anket', 'etkinlik') then 'duyuru' else o.category end, 'mahalle', o.id)
  returning id into v_id;
  return v_id;
end $f$;
grant execute on function public.post_repost(uuid) to authenticated;

-- 9) Herkese açık paylaşım sayfası (giriş gerekmez, yorumlar yok)
create or replace function public.public_post(p_post_id uuid)
returns jsonb language plpgsql stable security definer set search_path to 'public' as $f$
declare v_id uuid; v jsonb;
begin
  select coalesce(repost_of, id) into v_id from public.posts where id = p_post_id and status = 'published';
  if v_id is null then return null; end if;
  v := public.post_card_json(v_id, true);
  if v is null then return null; end if;
  if v->>'author_display' is not null then
    v := jsonb_set(v, '{author_display}', to_jsonb(public.mask_public_name(v->>'author_display')));
  end if;
  return v - 'comment_count' - 'poll_my_vote' - 'rsvp_my_status' - 'hood_id';
end $f$;
revoke all on function public.public_post(uuid) from public;
grant execute on function public.public_post(uuid) to anon, authenticated;

-- 10) "Çözüldü": kayıp ve yardımın yanında soru, duyuru ve sohbette de
do $$
declare d text;
begin
  d := pg_get_functiondef('public.resolve_post(uuid,boolean)'::regprocedure);
  d := replace(d, 'if v_category not in (''kayip'',''yardim'') then raise exception ''Yalnızca kayıp veya yardım ilanları kapatılabilir.''; end if;',
                  'if v_category not in (''kayip'',''yardim'',''soru'',''duyuru'',''sohbet'') then raise exception ''Etkinlik ve anketler çözüldü olarak işaretlenemez.''; end if;');
  if position('''soru'',''duyuru'',''sohbet''' in d) = 0 then raise exception 'resolve_post yamalanamadı'; end if;
  execute d;
end $$;

-- 11) Akıştan gizlenen paylaşımlar çıkar
do $$
declare d text; f text;
begin
  foreach f in array array['public.hood_scope_feed_page(bigint,text,integer,timestamptz,uuid)', 'public.hood_scope_feed(bigint,text,integer)'] loop
    d := pg_get_functiondef(f::regprocedure);
    if position('post_hides' in d) = 0 then
      d := regexp_replace(d, 'where p\.status = ''published''', 'where p.status = ''published'' and not exists (select 1 from public.post_hides ph where ph.post_id = p.id and ph.profile_id = auth.uid())');
      if position('post_hides' in d) = 0 then raise exception '% yamalanamadı', f; end if;
      execute d;
    end if;
  end loop;
end $$;

-- 12) Takip edenlere yeni yorum bildirimi + yorum yazan otomatik takip eder
create or replace function public.notify_post_followers()
returns trigger language plpgsql security definer set search_path to 'public' as $f$
declare v_post_author uuid; v_parent_author uuid; v_snip text;
begin
  if new.status <> 'published' then return new; end if;
  select author_id into v_post_author from public.posts where id = new.post_id;
  if new.parent_comment_id is not null then select author_id into v_parent_author from public.comments where id = new.parent_comment_id; end if;
  v_snip := coalesce(new.author_display, 'Bir komşu') || ': ' || left(coalesce(new.body, ''), 110);
  insert into public.notifications (profile_id, kind, title, body, link_view)
  select f.profile_id, 'post_follow', 'Takip ettiğin paylaşıma yorum geldi', v_snip, 'post:' || new.post_id
  from public.post_follows f
  where f.post_id = new.post_id
    and f.profile_id <> new.author_id
    and f.profile_id is distinct from (case when new.parent_comment_id is null then v_post_author else v_parent_author end)
    and not exists (select 1 from public.notifications n where n.profile_id = f.profile_id and n.kind = 'post_follow'
                    and n.link_view = 'post:' || new.post_id and n.read_at is null);
  if new.institution_id is null and new.business_id is null and new.author_id is distinct from v_post_author then
    insert into public.post_follows (post_id, profile_id) values (new.post_id, new.author_id) on conflict do nothing;
  end if;
  return new;
end $f$;
revoke all on function public.notify_post_followers() from public, anon, authenticated;
drop trigger if exists comments_notify_followers on public.comments;
create trigger comments_notify_followers after insert on public.comments for each row execute function public.notify_post_followers();

-- Yorum bildirimleri doğrudan ilgili paylaşımı açsın
do $$
declare d text;
begin
  d := pg_get_functiondef('public.notify_new_comment()'::regprocedure);
  if position('''post:'' || new.post_id' in d) = 0 then
    d := replace(d, 'v_body, ''feed'', v_ctx)', 'v_body, ''post:'' || new.post_id, v_ctx)');
    if position('''post:'' || new.post_id' in d) = 0 then raise exception 'notify_new_comment yamalanamadı'; end if;
    execute d;
  end if;
end $$;
