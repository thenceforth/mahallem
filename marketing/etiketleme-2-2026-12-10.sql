-- Etiketleme 2: bir paylaşımın yorumlarında, o paylaşıma yazmış kişiler (paylaşım sahibi ve yorum yazanlar) etiketlenebilir.
-- Sakinler yalnızca kendi yazdıkları paylaşımın altında etiketlenebilir; başka yerde sakin etiketi yok (gizlilik).

alter table public.content_mentions drop constraint if exists content_mentions_org_kind_check;
alter table public.content_mentions add constraint content_mentions_org_kind_check check (org_kind in ('institution', 'business', 'resident'));

-- Paylaşıma bugüne kadar yazmış olanlar (yazan kişinin kendisi hariç)
create or replace function public.thread_participants(p_post_id uuid)
returns table(kind text, id uuid, name text, sub text, avatar text)
language sql stable security definer set search_path to 'public' as $f$
  with p as (select * from public.posts where id = p_post_id and status = 'published'),
  people as (
    select 'resident'::text as kind, p.author_id as id, p.author_display as name, 'Paylaşımın sahibi'::text as sub, null::text as avatar, 0 as ord, p.created_at as at
    from p where p.institution_id is null and p.business_id is null
    union all
    select 'resident', c.author_id, c.author_display, 'Bu paylaşıma yorum yazdı', null, 1, c.created_at
    from public.comments c join p on p.id = c.post_id
    where c.status = 'published' and c.institution_id is null and c.business_id is null
    union all
    select 'institution', i.id, i.name, 'Kurum · paylaşıma yazdı', i.avatar_url, 2, coalesce(c.created_at, p.created_at)
    from p left join public.comments c on c.post_id = p.id and c.status = 'published'
    join public.institutions i on i.id = coalesce(c.institution_id, p.institution_id)
    union all
    select 'business', b.id, b.name, 'İşletme · paylaşıma yazdı', b.avatar_url, 2, coalesce(c.created_at, p.created_at)
    from p left join public.comments c on c.post_id = p.id and c.status = 'published'
    join public.businesses b on b.id = coalesce(c.business_id, p.business_id)
  )
  select distinct on (kind, id) kind, id, name, sub, avatar from people
  where id is not null and name is not null and not (kind = 'resident' and id = auth.uid())
  order by kind, id, ord, at;
$f$;
revoke all on function public.thread_participants(uuid) from public, anon, authenticated;

-- Öneri listesi: paylaşım altındaysa önce o paylaşıma yazanlar, sonra ildeki kurum ve işletmeler
drop function if exists public.mention_search(text);
create or replace function public.mention_search(p_q text, p_post_id uuid default null)
returns jsonb language plpgsql stable security definer set search_path to 'public' as $f$
declare v_uid uuid := auth.uid(); h record; q text := lower(trim(coalesce(p_q, ''))); v_part jsonb := '[]'::jsonb; v_org jsonb;
begin
  if v_uid is null then raise exception 'Giriş gerekli.'; end if;
  if char_length(q) < 1 then return '[]'::jsonb; end if;
  if p_post_id is not null and public.can_read_post(p_post_id) then
    select coalesce(jsonb_agg(jsonb_build_object('kind', t.kind, 'id', t.id, 'name', t.name, 'sub', t.sub, 'avatar', t.avatar)), '[]'::jsonb)
    into v_part from (select * from public.thread_participants(p_post_id) tp where lower(tp.name) like '%' || q || '%' limit 6) t;
  end if;
  select hh.id, hh.il, hh.ilce into h from public.profiles me join public.hoods hh on hh.id = me.active_hood_id where me.id = v_uid;
  if h.id is null then return v_part; end if;
  select coalesce(jsonb_agg(to_jsonb(x) - 'rank' order by x.rank, x.name), '[]'::jsonb) into v_org from (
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
    limit 8) x;
  -- aynı kurum/işletme iki listede varsa bir kez
  return v_part || coalesce((select jsonb_agg(o) from jsonb_array_elements(v_org) o
    where not exists (select 1 from jsonb_array_elements(v_part) pp where pp->>'id' = o->>'id')), '[]'::jsonb);
end $f$;
grant execute on function public.mention_search(text, uuid) to authenticated;

-- Eşleştirme: yorumlarda paylaşıma yazmış kişiler de aday
create or replace function public.sync_content_mentions(p_post_id uuid, p_comment_id uuid, p_body text, p_author uuid)
returns void language plpgsql security definer set search_path to 'public' as $f$
declare v_il text; v_body text := lower(coalesce(p_body, '')); r record; v_n int := 0; v_ctx text; v_title text; v_snip text;
  v_found jsonb := '[]'::jsonb; v_keep jsonb := '[]'::jsonb;
begin
  select h.il into v_il from public.posts p join public.hoods h on h.id = p.hood_id where p.id = p_post_id;
  if v_il is null then return; end if;
  if position('@' in v_body) = 0 then
    delete from public.content_mentions where post_id = p_post_id and comment_id is not distinct from p_comment_id;
    return;
  end if;
  for r in
    select * from (
      select 'institution' as kind, i.id, i.name from public.institutions i where i.status = 'active' and i.verified and i.il = v_il
      union all
      select 'business', b.id, b.name from public.businesses b join public.hoods bh on bh.id = b.hood_id where b.status = 'active' and bh.il = v_il
      union all
      -- yalnızca yorumlarda: bu paylaşıma yazmış sakinler, kurumlar, işletmeler
      select tp.kind, tp.id, tp.name from public.thread_participants(p_post_id) tp where p_comment_id is not null
    ) c where c.id is distinct from p_author and position('@' || lower(c.name) in v_body) > 0
    order by char_length(c.name) desc
  loop
    -- daha uzun bir adın parçasıysa atla (aynı ad iki kişideyse ikisi de etiketlenir)
    if exists (select 1 from jsonb_array_elements_text(v_found) f where f <> lower(r.name) and position(lower(r.name) in f) > 0) then continue; end if;
    if v_keep @> jsonb_build_array(r.kind || ':' || r.id) then continue; end if;
    exit when v_n >= 5;
    v_found := v_found || to_jsonb(lower(r.name));
    v_keep := v_keep || to_jsonb(r.kind || ':' || r.id);
    v_n := v_n + 1;
    insert into public.content_mentions (post_id, comment_id, org_kind, org_id, created_by)
    values (p_post_id, p_comment_id, r.kind, r.id, p_author)
    on conflict do nothing;
    if found then
      v_title := case when r.kind = 'resident' then 'Bir yorumda senden bahsedildi'
                      when p_comment_id is null then 'Bir paylaşımda etiketlendiniz' else 'Bir yorumda etiketlendiniz' end;
      v_snip := left(coalesce(p_body, ''), 140);
      if r.kind = 'resident' then
        if not exists (select 1 from public.user_blocks ub where ub.blocker_id = r.id and ub.blocked_id = p_author) then
          insert into public.notifications (profile_id, kind, title, body, link_view, context)
          values (r.id, 'mention', v_title, v_snip, 'post:' || p_post_id, 'resident');
        end if;
      elsif r.kind = 'institution' then
        v_ctx := 'inst:' || r.id;
        insert into public.notifications (profile_id, kind, title, body, link_view, context)
        select distinct m.profile_id, 'mention', v_title, v_snip, 'post:' || p_post_id, v_ctx
        from (select i.owner_id as profile_id from public.institutions i where i.id = r.id
              union select im.profile_id from public.institution_members im where im.institution_id = r.id and im.status = 'active') m
        where m.profile_id is distinct from p_author;
      else
        v_ctx := 'biz:' || r.id;
        if not exists (select 1 from public.business_resident_blocks bb where bb.business_id = r.id and bb.profile_id = p_author) then
          insert into public.notifications (profile_id, kind, title, body, link_view, context)
          select distinct m.profile_id, 'mention', v_title, v_snip, 'post:' || p_post_id, v_ctx
          from public.business_members m where m.business_id = r.id and m.status = 'active' and m.profile_id is distinct from p_author;
        end if;
      end if;
    end if;
  end loop;
  delete from public.content_mentions cm
  where cm.post_id = p_post_id and cm.comment_id is not distinct from p_comment_id
    and not (v_keep @> jsonb_build_array(cm.org_kind || ':' || cm.org_id));
end $f$;
revoke all on function public.sync_content_mentions(uuid, uuid, text, uuid) from public, anon, authenticated;

-- Gösterim: sakin etiketinde kısaltılmış ad ("Alper Ö.")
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
      select cm.comment_id::text k, jsonb_agg(jsonb_build_object('kind', cm.org_kind, 'id', cm.org_id,
        'name', coalesce(i.name, b.name, public.mask_public_name(pr.display_name)))) v
      from public.content_mentions cm
      left join public.institutions i on cm.org_kind = 'institution' and i.id = cm.org_id
      left join public.businesses b on cm.org_kind = 'business' and b.id = cm.org_id
      left join public.profiles pr on cm.org_kind = 'resident' and pr.id = cm.org_id and pr.deleted_at is null
      where cm.comment_id = any(coalesce(p_comment_ids, '{}')) and coalesce(i.name, b.name, pr.display_name) is not null
      group by cm.comment_id) x), '{}'::jsonb));
end $f$;
grant execute on function public.content_mentions_for(uuid[], uuid[]) to authenticated;
