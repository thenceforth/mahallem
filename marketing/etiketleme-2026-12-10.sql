-- Paylaşım ve yorumlarda işletme / kurum etiketleme (10 Aralık 2026)
-- Metinde "@Kurum Adı" geçtiğinde, paylaşımın ilindeki etkin kurum/işletmeyle eşleşir; etiketlenen tarafa bildirim gider.
-- Yalnızca kurum ve işletme etiketlenebilir (sakin etiketleme yok: gizlilik).

create table if not exists public.content_mentions (
  id bigserial primary key,
  post_id uuid not null references public.posts(id) on delete cascade,
  comment_id uuid references public.comments(id) on delete cascade,
  org_kind text not null check (org_kind in ('institution', 'business')),
  org_id uuid not null,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);
create unique index if not exists content_mentions_uniq on public.content_mentions (post_id, coalesce(comment_id, '00000000-0000-0000-0000-000000000000'::uuid), org_kind, org_id);
create index if not exists content_mentions_org_idx on public.content_mentions (org_kind, org_id, created_at desc);
create index if not exists content_mentions_comment_idx on public.content_mentions (comment_id) where comment_id is not null;
alter table public.content_mentions enable row level security;
revoke all on public.content_mentions from anon, authenticated;

-- Etiketlenebilecek kurum ve işletmeler: kendi ilindekiler; önce mahallen, sonra ilçen
create or replace function public.mention_search(p_q text)
returns jsonb language plpgsql stable security definer set search_path to 'public' as $f$
declare v_uid uuid := auth.uid(); h record; q text := lower(trim(coalesce(p_q, '')));
begin
  if v_uid is null then raise exception 'Giriş gerekli.'; end if;
  if char_length(q) < 1 then return '[]'::jsonb; end if;
  select hh.id, hh.il, hh.ilce into h from public.profiles me join public.hoods hh on hh.id = me.active_hood_id where me.id = v_uid;
  if h.id is null then return '[]'::jsonb; end if;
  return coalesce((select jsonb_agg(x order by x.rank, x.name) from (
    select 'institution' as kind, i.id, i.name,
      case i.kind when 'belediye' then 'Belediye' when 'muhtar' then 'Muhtarlık' else 'Kurum' end || coalesce(' · ' || i.ilce, '') as sub,
      i.avatar_url as avatar,
      case when i.hood_id = h.id then 0 when i.ilce = h.ilce then 1 else 2 end as rank
    from public.institutions i
    where i.status = 'active' and i.verified and i.il = h.il and lower(i.name) like '%' || q || '%'
    union all
    select 'business', b.id, b.name, 'İşletme' || coalesce(' · ' || bh.name, ''), b.avatar_url,
      case when b.hood_id = h.id then 0 when bh.ilce = h.ilce then 1 else 2 end
    from public.businesses b join public.hoods bh on bh.id = b.hood_id
    where b.status = 'active' and bh.il = h.il and lower(b.name) like '%' || q || '%'
    limit 8) x), '[]'::jsonb);
end $f$;
grant execute on function public.mention_search(text) to authenticated;

-- Metindeki @etiketleri eşleştir, kaydet, yeni etiketlenenlere bildirim gönder
create or replace function public.sync_content_mentions(p_post_id uuid, p_comment_id uuid, p_body text, p_author uuid)
returns void language plpgsql security definer set search_path to 'public' as $f$
declare v_il text; v_hood bigint; v_body text := lower(coalesce(p_body, '')); r record; v_n int := 0; v_ctx text; v_title text; v_snip text;
  v_found jsonb := '[]'::jsonb;
begin
  select h.il, h.id into v_il, v_hood from public.posts p join public.hoods h on h.id = p.hood_id where p.id = p_post_id;
  if v_il is null then return; end if;
  if position('@' in v_body) = 0 then
    delete from public.content_mentions where post_id = p_post_id and comment_id is not distinct from p_comment_id;
    return;
  end if;
  -- uzun adlar önce: "@Kartal Belediyesi" varken "@Kartal" ayrıca eşleşmesin
  for r in
    select * from (
      select 'institution' as kind, i.id, i.name from public.institutions i where i.status = 'active' and i.verified and i.il = v_il
      union all
      select 'business', b.id, b.name from public.businesses b join public.hoods bh on bh.id = b.hood_id where b.status = 'active' and bh.il = v_il
    ) c where position('@' || lower(c.name) in v_body) > 0
    order by char_length(c.name) desc
  loop
    exit when v_n >= 5;
    if exists (select 1 from jsonb_array_elements_text(v_found) f where position(lower(r.name) in f) > 0) then continue; end if;
    v_found := v_found || to_jsonb(lower(r.name));
    v_n := v_n + 1;
    insert into public.content_mentions (post_id, comment_id, org_kind, org_id, created_by)
    values (p_post_id, p_comment_id, r.kind, r.id, p_author)
    on conflict do nothing;
    if found then
      -- etiketlenen tarafın kendisi yazmadıysa ve (işletme) sakini engellemediyse bildirim
      v_ctx := case when r.kind = 'institution' then 'inst:' || r.id else 'biz:' || r.id end;
      v_title := case when p_comment_id is null then 'Bir paylaşımda etiketlendiniz' else 'Bir yorumda etiketlendiniz' end;
      v_snip := left(coalesce(p_body, ''), 140);
      if r.kind = 'institution' then
        insert into public.notifications (profile_id, kind, title, body, link_view, context)
        select distinct m.profile_id, 'mention', v_title, v_snip, 'post:' || p_post_id, v_ctx
        from (select i.owner_id as profile_id from public.institutions i where i.id = r.id
              union select im.profile_id from public.institution_members im where im.institution_id = r.id and im.status = 'active') m
        where m.profile_id is distinct from p_author;
      else
        if not exists (select 1 from public.business_resident_blocks bb where bb.business_id = r.id and bb.profile_id = p_author) then
          insert into public.notifications (profile_id, kind, title, body, link_view, context)
          select distinct m.profile_id, 'mention', v_title, v_snip, 'post:' || p_post_id, v_ctx
          from public.business_members m where m.business_id = r.id and m.status = 'active' and m.profile_id is distinct from p_author;
        end if;
      end if;
    end if;
  end loop;
  -- metinden çıkarılan etiketler silinir
  delete from public.content_mentions cm
  where cm.post_id = p_post_id and cm.comment_id is not distinct from p_comment_id
    and not exists (
      select 1 from public.institutions i where cm.org_kind = 'institution' and i.id = cm.org_id and v_found ? lower(i.name)
      union all
      select 1 from public.businesses b where cm.org_kind = 'business' and b.id = cm.org_id and v_found ? lower(b.name));
end $f$;
revoke all on function public.sync_content_mentions(uuid, uuid, text, uuid) from public, anon, authenticated;

create or replace function public.posts_mentions_trg()
returns trigger language plpgsql security definer set search_path to 'public' as $f$
begin
  if new.status = 'published' and new.repost_of is null and (tg_op = 'INSERT' or new.body is distinct from old.body) then
    perform public.sync_content_mentions(new.id, null, new.body, new.author_id);
  end if;
  return new;
end $f$;
create or replace function public.comments_mentions_trg()
returns trigger language plpgsql security definer set search_path to 'public' as $f$
begin
  if new.status = 'published' and (tg_op = 'INSERT' or new.body is distinct from old.body) then
    perform public.sync_content_mentions(new.post_id, new.id, new.body, new.author_id);
  end if;
  return new;
end $f$;
revoke all on function public.posts_mentions_trg() from public, anon, authenticated;
revoke all on function public.comments_mentions_trg() from public, anon, authenticated;
drop trigger if exists posts_mentions on public.posts;
create trigger posts_mentions after insert or update of body on public.posts for each row execute function public.posts_mentions_trg();
drop trigger if exists comments_mentions on public.comments;
create trigger comments_mentions after insert or update of body on public.comments for each row execute function public.comments_mentions_trg();

-- Etiketleri göstermek için: paylaşım ve yorum id'lerine göre
create or replace function public.content_mentions_for(p_post_ids uuid[], p_comment_ids uuid[])
returns jsonb language plpgsql stable security definer set search_path to 'public' as $f$
begin
  if auth.uid() is null then raise exception 'Giriş gerekli.'; end if;
  return jsonb_build_object(
    'posts', coalesce((select jsonb_object_agg(k, v) from (
      select cm.post_id::text k, jsonb_agg(jsonb_build_object('kind', cm.org_kind, 'id', cm.org_id, 'name', coalesce(i.name, b.name))) v
      from public.content_mentions cm
      left join public.institutions i on cm.org_kind = 'institution' and i.id = cm.org_id
      left join public.businesses b on cm.org_kind = 'business' and b.id = cm.org_id
      where cm.comment_id is null and cm.post_id = any(coalesce(p_post_ids, '{}')) and coalesce(i.name, b.name) is not null
      group by cm.post_id) x), '{}'::jsonb),
    'comments', coalesce((select jsonb_object_agg(k, v) from (
      select cm.comment_id::text k, jsonb_agg(jsonb_build_object('kind', cm.org_kind, 'id', cm.org_id, 'name', coalesce(i.name, b.name))) v
      from public.content_mentions cm
      left join public.institutions i on cm.org_kind = 'institution' and i.id = cm.org_id
      left join public.businesses b on cm.org_kind = 'business' and b.id = cm.org_id
      where cm.comment_id = any(coalesce(p_comment_ids, '{}')) and coalesce(i.name, b.name) is not null
      group by cm.comment_id) x), '{}'::jsonb));
end $f$;
grant execute on function public.content_mentions_for(uuid[], uuid[]) to authenticated;
