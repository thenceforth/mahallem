-- Hesap kartları ve profil sayfaları (Adım 1)
-- profile_privacy: sakinin profil görünürlüğü ve işletme tercihleri
-- business_blocks: sakinin işletmeyi engellemesi (mesaj / paylaşım)
-- account_card: özet kart + profil sayfası verisi (sakin / işletme / kurum), gizlilik kurallarıyla

create table if not exists public.profile_privacy (
  profile_id uuid primary key references public.profiles(id) on delete cascade,
  visibility text not null default 'mahalle' check (visibility in ('herkes','mahalle','kimse')),
  hide_from_businesses boolean not null default false,
  block_business_messages boolean not null default false,
  updated_at timestamptz not null default now()
);
alter table public.profile_privacy enable row level security;
drop policy if exists profile_privacy_own on public.profile_privacy;
create policy profile_privacy_own on public.profile_privacy for select to authenticated using (profile_id = auth.uid());
revoke insert, update, delete on public.profile_privacy from anon, authenticated;

create table if not exists public.business_blocks (
  profile_id uuid not null references public.profiles(id) on delete cascade,
  business_id uuid not null references public.businesses(id) on delete cascade,
  block_messages boolean not null default true,
  hide_posts boolean not null default false,
  created_at timestamptz not null default now(),
  primary key (profile_id, business_id)
);
alter table public.business_blocks enable row level security;
drop policy if exists business_blocks_own on public.business_blocks;
create policy business_blocks_own on public.business_blocks for select to authenticated using (profile_id = auth.uid());
revoke insert, update, delete on public.business_blocks from anon, authenticated;

CREATE OR REPLACE FUNCTION public.my_privacy()
 RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $f$
  select jsonb_build_object(
    'visibility', coalesce(pv.visibility, 'mahalle'),
    'hide_from_businesses', coalesce(pv.hide_from_businesses, false),
    'block_business_messages', coalesce(pv.block_business_messages, false),
    'business_blocks', coalesce((
      select jsonb_agg(jsonb_build_object('business_id', bb.business_id, 'name', b.name, 'avatar_url', b.avatar_url,
             'block_messages', bb.block_messages, 'hide_posts', bb.hide_posts) order by bb.created_at desc)
      from public.business_blocks bb join public.businesses b on b.id = bb.business_id
      where bb.profile_id = auth.uid()), '[]'::jsonb)
  )
  from (select 1) x left join public.profile_privacy pv on pv.profile_id = auth.uid()
  where auth.uid() is not null;
$f$;

CREATE OR REPLACE FUNCTION public.set_my_privacy(p_visibility text, p_hide_from_businesses boolean, p_block_business_messages boolean)
 RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $f$
begin
  if auth.uid() is null then raise exception 'Giriş gerekli.'; end if;
  if p_visibility not in ('herkes','mahalle','kimse') then raise exception 'Geçersiz görünürlük.'; end if;
  insert into public.profile_privacy (profile_id, visibility, hide_from_businesses, block_business_messages, updated_at)
  values (auth.uid(), p_visibility, coalesce(p_hide_from_businesses,false), coalesce(p_block_business_messages,false), now())
  on conflict (profile_id) do update set visibility = excluded.visibility, hide_from_businesses = excluded.hide_from_businesses,
    block_business_messages = excluded.block_business_messages, updated_at = now();
end;
$f$;

CREATE OR REPLACE FUNCTION public.set_business_block(p_business_id uuid, p_block_messages boolean, p_hide_posts boolean)
 RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $f$
begin
  if auth.uid() is null then raise exception 'Giriş gerekli.'; end if;
  if not exists (select 1 from public.businesses b where b.id = p_business_id) then raise exception 'İşletme bulunamadı.'; end if;
  if not coalesce(p_block_messages,false) and not coalesce(p_hide_posts,false) then
    delete from public.business_blocks where profile_id = auth.uid() and business_id = p_business_id;
    return;
  end if;
  insert into public.business_blocks (profile_id, business_id, block_messages, hide_posts)
  values (auth.uid(), p_business_id, coalesce(p_block_messages,false), coalesce(p_hide_posts,false))
  on conflict (profile_id, business_id) do update set block_messages = excluded.block_messages, hide_posts = excluded.hide_posts;
end;
$f$;

CREATE OR REPLACE FUNCTION public.account_card(p_kind text, p_id uuid, p_full boolean DEFAULT false, p_as_business uuid DEFAULT NULL, p_as_institution uuid DEFAULT NULL)
 RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $f$
declare
  v_uid uuid := auth.uid();
  r record; pv record; v_vis text; v_full boolean := false; v_reason text := null;
  v_as_biz boolean := false; v_as_inst_il text; v_me_hood bigint;
  v_posts jsonb := '[]'::jsonb; v_groups jsonb := '[]'::jsonb; v_count bigint := 0;
  v_out jsonb;
begin
  if v_uid is null then raise exception 'Giriş gerekli.'; end if;
  if not public.has_current_age_and_consent() then raise exception 'Devam etmek için KVKK ve kullanım koşulları onayı gerekli.'; end if;

  if p_as_business is not null then
    select true into v_as_biz from public.businesses b
    where b.id = p_as_business and b.status = 'active'
      and (b.owner_id = v_uid or exists (select 1 from public.business_members bm where bm.business_id = b.id and bm.profile_id = v_uid and bm.status = 'active'));
    v_as_biz := coalesce(v_as_biz, false);
  end if;
  if p_as_institution is not null then
    select i.il into v_as_inst_il from public.institutions i
    where i.id = p_as_institution and i.status = 'active' and i.verified = true
      and (i.owner_id = v_uid or exists (select 1 from public.institution_members m where m.institution_id = i.id and m.profile_id = v_uid and m.status = 'active'));
  end if;

  if p_kind = 'resident' then
    select p.id, p.display_name, p.verified, p.role, p.created_at, p.active_hood_id, h.name as hood_name, h.il, h.ilce
      into r from public.profiles p left join public.hoods h on h.id = p.active_hood_id
    where p.id = p_id and p.deleted_at is null;
    if r.id is null then return jsonb_build_object('kind', 'resident', 'error', 'not_found'); end if;
    select * into pv from public.profile_privacy where profile_id = p_id;
    v_vis := coalesce(pv.visibility, 'mahalle');
    select me.active_hood_id into v_me_hood from public.profiles me where me.id = v_uid;

    if p_id = v_uid then v_full := true;
    elsif v_as_inst_il is not null and v_as_inst_il = r.il then v_full := true;
    elsif v_as_biz and coalesce(pv.hide_from_businesses, false) then v_reason := 'isletme';
    elsif v_vis = 'herkes' then v_full := true;
    elsif v_vis = 'mahalle' and v_me_hood is not null and v_me_hood = r.active_hood_id then v_full := true;
    else v_reason := v_vis;
    end if;

    v_out := jsonb_build_object(
      'kind', 'resident', 'id', r.id,
      'name', public.mask_public_name(r.display_name),
      'verified', (r.verified = true or r.role = 'admin'),
      'is_self', (p_id = v_uid),
      'blocked', exists (select 1 from public.user_blocks ub where ub.blocker_id = v_uid and ub.blocked_id = p_id),
      'restricted', not v_full, 'restricted_reason', v_reason);
    if not v_full then return v_out; end if;

    select count(*) into v_count from public.posts po
    where po.author_id = p_id and po.institution_id is null and po.business_id is null and po.status = 'published' and public.can_read_post(po.id);

    select coalesce(jsonb_agg(g.name order by g.name), '[]'::jsonb) into v_groups
    from public.groups g
    where g.deleted_at is null and p_id <> v_uid
      and exists (select 1 from public.group_members a where a.group_id = g.id and a.profile_id = v_uid and a.status = 'active')
      and exists (select 1 from public.group_members b where b.group_id = g.id and b.profile_id = p_id and b.status = 'active');

    if p_full then
      select coalesce(jsonb_agg(x order by x.created_at desc), '[]'::jsonb) into v_posts from (
        select po.id, po.body, po.category, po.created_at, h.name as hood_name,
          (select count(*) from public.comments c where c.post_id = po.id and c.status = 'published') as comment_count
        from public.posts po left join public.hoods h on h.id = po.hood_id
        where po.author_id = p_id and po.institution_id is null and po.business_id is null and po.status = 'published' and public.can_read_post(po.id)
        order by po.created_at desc limit 20) x;
    end if;

    return v_out || jsonb_build_object('hood_name', r.hood_name, 'ilce', r.ilce, 'il', r.il,
      'joined', to_char(r.created_at, 'YYYY-MM'), 'post_count', v_count, 'common_groups', v_groups, 'posts', v_posts);

  elsif p_kind = 'business' then
    select b.id, b.name, b.kind, b.description, b.address_public, b.avatar_url, b.verified, b.owner_id, h.name as hood_name, h.il, h.ilce,
      s.slug, s.published, s.headline, s.hours, s.phone
      into r from public.businesses b left join public.hoods h on h.id = b.hood_id left join public.business_sites s on s.business_id = b.id
    where b.id = p_id and b.status = 'active';
    if r.id is null then return jsonb_build_object('kind', 'business', 'error', 'not_found'); end if;
    if p_full then
      select coalesce(jsonb_agg(x order by x.created_at desc), '[]'::jsonb) into v_posts from (
        select po.id, po.body, po.category, po.created_at, po.event_at, po.event_place,
          (select count(*) from public.comments c where c.post_id = po.id and c.status = 'published') as comment_count
        from public.posts po
        where po.business_id = p_id and po.status = 'published' and public.can_read_post(po.id)
        order by po.created_at desc limit 20) x;
    end if;
    return jsonb_build_object('kind', 'business', 'id', r.id, 'name', r.name, 'type', r.kind, 'verified', coalesce(r.verified, false),
      'avatar_url', r.avatar_url, 'description', coalesce(nullif(r.description, ''), r.headline), 'address', r.address_public,
      'hood_name', r.hood_name, 'ilce', r.ilce, 'il', r.il,
      'hours', case when r.published then r.hours end, 'phone', case when r.published then r.phone end,
      'site_slug', case when r.published then r.slug end,
      'can_manage', (r.owner_id = v_uid or exists (select 1 from public.business_members bm where bm.business_id = r.id and bm.profile_id = v_uid and bm.status = 'active')),
      'block', (select jsonb_build_object('block_messages', bb.block_messages, 'hide_posts', bb.hide_posts) from public.business_blocks bb where bb.profile_id = v_uid and bb.business_id = r.id),
      'posts', v_posts);

  elsif p_kind = 'institution' then
    select i.id, i.kind, i.name, i.il, i.ilce, i.avatar_url, i.verified, i.owner_id, i.contact_phone, i.contact_email, i.contact_website, i.contact_address, i.belde
      into r from public.institutions i where i.id = p_id and i.status = 'active';
    if r.id is null then return jsonb_build_object('kind', 'institution', 'error', 'not_found'); end if;
    if p_full then
      select coalesce(jsonb_agg(x order by x.created_at desc), '[]'::jsonb) into v_posts from (
        select q.id, q.body, q.category, q.created_at, q.event_at, q.event_place, q.official_alert from (
          select po.*, row_number() over (partition by coalesce(po.announcement_id, po.id) order by po.created_at desc, po.id desc) rn
          from public.posts po where po.institution_id = p_id and po.status = 'published') q
        where q.rn = 1 order by q.created_at desc limit 20) x;
    end if;
    return jsonb_build_object('kind', 'institution', 'id', r.id, 'name', r.name, 'type', r.kind, 'verified', coalesce(r.verified, false),
      'avatar_url', r.avatar_url, 'il', r.il, 'ilce', r.ilce, 'belde', r.belde,
      'phone', r.contact_phone, 'email', r.contact_email, 'website', r.contact_website, 'address', r.contact_address,
      'can_manage', (r.owner_id = v_uid or exists (select 1 from public.institution_members m where m.institution_id = r.id and m.profile_id = v_uid and m.status = 'active')),
      'posts', v_posts);
  end if;
  raise exception 'Geçersiz hesap türü.';
end;
$f$;

revoke all on function public.my_privacy() from public, anon;
revoke all on function public.set_my_privacy(text, boolean, boolean) from public, anon;
revoke all on function public.set_business_block(uuid, boolean, boolean) from public, anon;
revoke all on function public.account_card(text, uuid, boolean, uuid, uuid) from public, anon;
grant execute on function public.my_privacy() to authenticated;
grant execute on function public.set_my_privacy(text, boolean, boolean) to authenticated;
grant execute on function public.set_business_block(uuid, boolean, boolean) to authenticated;
grant execute on function public.account_card(text, uuid, boolean, uuid, uuid) to authenticated;
