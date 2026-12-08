-- Adım 2: Sakin <-> İşletme / Kurum özel mesajlaşma
-- Tüm erişim RPC üzerinden; tablolara doğrudan erişim yok (RLS açık, politika yok).

alter table public.institution_members add column if not exists can_message boolean not null default false;
alter table public.business_members add column if not exists can_message boolean not null default false;

create table if not exists public.dm_threads (
  id uuid primary key default gen_random_uuid(),
  resident_id uuid not null references public.profiles(id) on delete cascade,
  org_kind text not null check (org_kind in ('business','institution')),
  org_id uuid not null,
  started_by text not null check (started_by in ('resident','org')),
  created_at timestamptz not null default now(),
  last_message_at timestamptz not null default now(),
  resident_last_read_at timestamptz,
  org_last_read_at timestamptz,
  resident_hidden boolean not null default false,
  org_hidden boolean not null default false,
  unique (resident_id, org_kind, org_id)
);
create index if not exists dm_threads_org_idx on public.dm_threads (org_kind, org_id, last_message_at desc);
create index if not exists dm_threads_res_idx on public.dm_threads (resident_id, last_message_at desc);

create table if not exists public.dm_messages (
  id uuid primary key default gen_random_uuid(),
  thread_id uuid not null references public.dm_threads(id) on delete cascade,
  side text not null check (side in ('resident','org')),
  sender_id uuid references public.profiles(id) on delete set null,
  body text not null default '',
  created_at timestamptz not null default now(),
  deleted_at timestamptz
);
create index if not exists dm_messages_thread_idx on public.dm_messages (thread_id, created_at);
create index if not exists dm_messages_sender_idx on public.dm_messages (sender_id, created_at);

create table if not exists public.business_resident_blocks (
  business_id uuid not null references public.businesses(id) on delete cascade,
  profile_id uuid not null references public.profiles(id) on delete cascade,
  blocked_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  primary key (business_id, profile_id)
);

alter table public.dm_threads enable row level security;
alter table public.dm_messages enable row level security;
alter table public.business_resident_blocks enable row level security;
revoke all on public.dm_threads, public.dm_messages, public.business_resident_blocks from anon, authenticated;

-- İşletme mesaj kısıtlaması (moderasyon yaptırımı, Adım 3'te yönetilir)
create table if not exists public.dm_org_restrictions (
  org_kind text not null, org_id uuid not null, until timestamptz not null, reason text, created_by uuid, created_at timestamptz not null default now(),
  primary key (org_kind, org_id)
);
alter table public.dm_org_restrictions enable row level security;
revoke all on public.dm_org_restrictions from anon, authenticated;

-- Kurum/işletme adına mesaj yetkisi
CREATE OR REPLACE FUNCTION public.dm_org_access(p_kind text, p_org_id uuid)
 RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $f$
  select case
    when p_kind = 'institution' then exists (
      select 1 from public.institutions i where i.id = p_org_id and i.status = 'active'
        and (i.owner_id = auth.uid() or exists (select 1 from public.institution_members m
             where m.institution_id = i.id and m.profile_id = auth.uid() and m.status = 'active' and (m.role = 'sahip' or m.can_message))))
    when p_kind = 'business' then exists (
      select 1 from public.businesses b where b.id = p_org_id and b.status = 'active'
        and (b.owner_id = auth.uid() or exists (select 1 from public.business_members bm
             where bm.business_id = b.id and bm.profile_id = auth.uid() and bm.status = 'active' and (bm.role = 'sahip' or bm.can_message))))
    else false end;
$f$;

CREATE OR REPLACE FUNCTION public.dm_org_name(p_kind text, p_org_id uuid)
 RETURNS text LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $f$
  select case when p_kind = 'institution' then (select name from public.institutions where id = p_org_id)
              else (select name from public.businesses where id = p_org_id) end;
$f$;

-- İşletmenin bu sakine mesaj atmasına engel var mı? (null = yok, aksi halde neden)
CREATE OR REPLACE FUNCTION public.dm_business_block_reason(p_business_id uuid, p_resident_id uuid)
 RETURNS text LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $f$
  select case
    when exists (select 1 from public.profile_privacy pv where pv.profile_id = p_resident_id and pv.block_business_messages) then 'Bu sakin işletmelerden mesaj almıyor.'
    when exists (select 1 from public.business_blocks bb where bb.profile_id = p_resident_id and bb.business_id = p_business_id and bb.block_messages) then 'Bu sakin işletmenizden mesaj almıyor.'
    else null end;
$f$;

-- Bildirim: karşı tarafa (içerik göstermeden)
CREATE OR REPLACE FUNCTION public.dm_notify(p_thread uuid, p_to_side text)
 RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $f$
declare t record; v_org text; v_res text;
begin
  select * into t from public.dm_threads where id = p_thread;
  v_org := public.dm_org_name(t.org_kind, t.org_id);
  if p_to_side = 'resident' then
    -- aynı okunmamış bildirim varsa tekrar ekleme
    if not exists (select 1 from public.notifications n where n.profile_id = t.resident_id and n.kind = 'message' and n.read_at is null and n.title = 'Yeni mesaj: ' || left(v_org, 80)) then
      insert into public.notifications (profile_id, kind, title, body, link_view)
      values (t.resident_id, 'message', 'Yeni mesaj: ' || left(v_org, 80), null, 'messages');
    end if;
  else
    select public.mask_public_name(display_name) into v_res from public.profiles where id = t.resident_id;
    insert into public.notifications (profile_id, kind, title, body, link_view)
    select s.pid, 'message', 'Yeni mesaj: ' || left(v_org, 80), coalesce(v_res, 'Bir sakin') || ' yazdı', 'messages'
    from (
      select i.owner_id pid from public.institutions i where t.org_kind = 'institution' and i.id = t.org_id
      union select m.profile_id from public.institution_members m where t.org_kind = 'institution' and m.institution_id = t.org_id and m.status = 'active' and (m.role = 'sahip' or m.can_message)
      union select b.owner_id from public.businesses b where t.org_kind = 'business' and b.id = t.org_id
      union select bm.profile_id from public.business_members bm where t.org_kind = 'business' and bm.business_id = t.org_id and bm.status = 'active' and (bm.role = 'sahip' or bm.can_message)
    ) s
    where s.pid is not null and s.pid <> auth.uid()
      and not exists (select 1 from public.notifications n where n.profile_id = s.pid and n.kind = 'message' and n.read_at is null and n.title = 'Yeni mesaj: ' || left(v_org, 80) and n.body = coalesce(v_res, 'Bir sakin') || ' yazdı');
  end if;
end;
$f$;

-- Sohbet başlat (ilk mesajla). p_as_org=false: sakin olarak; true: kurum/işletme adına.
CREATE OR REPLACE FUNCTION public.dm_start(p_org_kind text, p_org_id uuid, p_resident_id uuid, p_body text, p_as_org boolean DEFAULT false)
 RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $f$
declare
  v_uid uuid := auth.uid(); v_body text := btrim(coalesce(p_body, '')); v_res uuid; v_thread uuid; v_n int; v_reason text; v_inst_il text; v_res_il text;
begin
  if v_uid is null then raise exception 'Giriş gerekli.'; end if;
  if not public.has_current_age_and_consent() then raise exception 'Devam etmek için KVKK ve kullanım koşulları onayı gerekli.'; end if;
  if char_length(v_body) < 1 or char_length(v_body) > 2000 then raise exception 'Mesaj 1–2000 karakter olmalı.'; end if;
  if p_org_kind not in ('business','institution') then raise exception 'Geçersiz hesap türü.'; end if;
  if p_org_kind = 'business' and not exists (select 1 from public.businesses where id = p_org_id and status = 'active') then raise exception 'İşletme bulunamadı.'; end if;
  if p_org_kind = 'institution' and not exists (select 1 from public.institutions where id = p_org_id and status = 'active') then raise exception 'Kurum bulunamadı.'; end if;

  if coalesce(p_as_org, false) then
    if not public.dm_org_access(p_org_kind, p_org_id) then raise exception 'Bu hesap adına mesaj gönderme yetkin yok.'; end if;
    v_res := p_resident_id;
    if v_res is null or not exists (select 1 from public.profiles where id = v_res and deleted_at is null) then raise exception 'Sakin bulunamadı.'; end if;
    select id into v_thread from public.dm_threads where resident_id = v_res and org_kind = p_org_kind and org_id = p_org_id;
    if p_org_kind = 'business' then
      v_reason := public.dm_business_block_reason(p_org_id, v_res);
      if v_reason is not null then raise exception '%', v_reason; end if;
      if v_thread is null then
        -- İlk mesaj yalnızca işletmeyle etkileşmiş sakine
        if not (exists (select 1 from public.comments c join public.posts po on po.id = c.post_id where c.author_id = v_res and po.business_id = p_org_id)
             or exists (select 1 from public.post_rsvps r join public.posts po on po.id = r.post_id where r.profile_id = v_res and po.business_id = p_org_id)
             or exists (select 1 from public.appointments a where a.customer_id = v_res and a.business_id = p_org_id)) then
          raise exception 'İşletmeler yalnızca kendileriyle etkileşime geçmiş sakinlere (yorum, etkinlik katılımı, randevu veya mesaj) yazabilir.';
        end if;
        select count(*) into v_n from public.dm_threads where org_kind = 'business' and org_id = p_org_id and started_by = 'org' and created_at > now() - interval '1 day';
        if v_n >= 20 then raise exception 'İşletmeler günde en fazla 20 yeni sohbet başlatabilir.'; end if;
      end if;
    else
      select il into v_inst_il from public.institutions where id = p_org_id;
      select h.il into v_res_il from public.profiles p join public.hoods h on h.id = p.active_hood_id where p.id = v_res;
      if v_res_il is distinct from v_inst_il then raise exception 'Kurumlar yalnızca kendi ilindeki sakinlere yazabilir.'; end if;
      if v_thread is null then
        select count(*) into v_n from public.dm_threads where org_kind = 'institution' and org_id = p_org_id and started_by = 'org' and created_at > now() - interval '1 day';
        if v_n >= 200 then raise exception 'Günlük yeni sohbet sınırına ulaşıldı.'; end if;
      end if;
    end if;
    if v_thread is null then
      insert into public.dm_threads (resident_id, org_kind, org_id, started_by, org_last_read_at) values (v_res, p_org_kind, p_org_id, 'org', now()) returning id into v_thread;
    end if;
    perform public.dm_send(v_thread, v_body);
    return v_thread;
  end if;

  -- Sakin olarak
  v_res := v_uid;
  if p_org_kind = 'business' and exists (select 1 from public.business_resident_blocks where business_id = p_org_id and profile_id = v_res) then
    raise exception 'Bu işletmeye mesaj gönderemezsin.';
  end if;
  select id into v_thread from public.dm_threads where resident_id = v_res and org_kind = p_org_kind and org_id = p_org_id;
  if v_thread is null then
    select count(*) into v_n from public.dm_threads where resident_id = v_res and started_by = 'resident' and created_at > now() - interval '1 day';
    if v_n >= 10 then raise exception 'Günde en fazla 10 yeni sohbet başlatabilirsin.'; end if;
    insert into public.dm_threads (resident_id, org_kind, org_id, started_by, resident_last_read_at) values (v_res, p_org_kind, p_org_id, 'resident', now()) returning id into v_thread;
  end if;
  perform public.dm_send(v_thread, v_body);
  return v_thread;
end;
$f$;

CREATE OR REPLACE FUNCTION public.dm_send(p_thread_id uuid, p_body text)
 RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $f$
declare
  v_uid uuid := auth.uid(); t record; v_side text; v_body text := btrim(coalesce(p_body, '')); v_n int; v_reason text; v_id uuid;
begin
  if v_uid is null then raise exception 'Giriş gerekli.'; end if;
  if char_length(v_body) < 1 or char_length(v_body) > 2000 then raise exception 'Mesaj 1–2000 karakter olmalı.'; end if;
  select * into t from public.dm_threads where id = p_thread_id;
  if t.id is null then raise exception 'Sohbet bulunamadı.'; end if;
  if t.resident_id = v_uid then v_side := 'resident';
  elsif public.dm_org_access(t.org_kind, t.org_id) then v_side := 'org';
  else raise exception 'Bu sohbete yazamazsın.'; end if;
  if exists (select 1 from public.profiles where id = v_uid and account_frozen_until is not null and account_frozen_until > now()) then raise exception 'Hesabın geçici olarak dondurulmuş.'; end if;

  select count(*) into v_n from public.dm_messages where sender_id = v_uid and created_at > now() - interval '1 hour';
  if v_n >= 60 then raise exception 'Çok hızlı yazıyorsun, biraz sonra tekrar dene.'; end if;

  if v_side = 'resident' and t.org_kind = 'business' and exists (select 1 from public.business_resident_blocks where business_id = t.org_id and profile_id = v_uid) then
    raise exception 'Bu işletmeye mesaj gönderemezsin.';
  end if;
  if v_side = 'org' and t.org_kind = 'business' then
    if exists (select 1 from public.dm_org_restrictions r where r.org_kind = 'business' and r.org_id = t.org_id and r.until > now()) then
      raise exception 'İşletmenizin mesaj gönderme yetkisi geçici olarak kısıtlanmış.';
    end if;
    v_reason := public.dm_business_block_reason(t.org_id, t.resident_id);
    if v_reason is not null then raise exception '%', v_reason; end if;
    -- Sakin cevap vermeden en fazla 1 mesaj
    if not exists (select 1 from public.dm_messages m where m.thread_id = t.id and m.side = 'resident')
       and exists (select 1 from public.dm_messages m where m.thread_id = t.id and m.side = 'org') then
      raise exception 'Sakin yanıt verene kadar yeni mesaj gönderemezsin.';
    end if;
  end if;

  insert into public.dm_messages (thread_id, side, sender_id, body) values (t.id, v_side, v_uid, v_body) returning id into v_id;
  update public.dm_threads set last_message_at = now(), resident_hidden = false, org_hidden = false,
    resident_last_read_at = case when v_side = 'resident' then now() else resident_last_read_at end,
    org_last_read_at = case when v_side = 'org' then now() else org_last_read_at end
  where id = t.id;
  perform public.dm_notify(t.id, case when v_side = 'resident' then 'org' else 'resident' end);
  return v_id;
end;
$f$;

-- Gelen kutusu: p_org_kind/p_org_id boşsa sakin kutusu
CREATE OR REPLACE FUNCTION public.dm_inbox(p_org_kind text DEFAULT NULL, p_org_id uuid DEFAULT NULL)
 RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $f$
declare v_uid uuid := auth.uid(); v jsonb;
begin
  if v_uid is null then raise exception 'Giriş gerekli.'; end if;
  if p_org_kind is null then
    select coalesce(jsonb_agg(x order by x.last_message_at desc), '[]'::jsonb) into v from (
      select t.id, t.org_kind as kind, t.org_id as counterpart_id, public.dm_org_name(t.org_kind, t.org_id) as name,
        case when t.org_kind = 'institution' then (select avatar_url from public.institutions where id = t.org_id) else (select avatar_url from public.businesses where id = t.org_id) end as avatar_url,
        case when t.org_kind = 'institution' then (select kind from public.institutions where id = t.org_id) else null end as org_type,
        t.last_message_at,
        (select jsonb_build_object('side', m.side, 'body', case when m.deleted_at is null then left(m.body, 120) else null end, 'deleted', m.deleted_at is not null)
           from public.dm_messages m where m.thread_id = t.id order by m.created_at desc limit 1) as last,
        (select count(*) from public.dm_messages m where m.thread_id = t.id and m.side = 'org' and m.created_at > coalesce(t.resident_last_read_at, 'epoch'::timestamptz)) as unread
      from public.dm_threads t where t.resident_id = v_uid and not t.resident_hidden) x;
  else
    if not public.dm_org_access(p_org_kind, p_org_id) then raise exception 'Bu hesabın mesajlarını görme yetkin yok.'; end if;
    select coalesce(jsonb_agg(x order by x.last_message_at desc), '[]'::jsonb) into v from (
      select t.id, 'resident' as kind, t.resident_id as counterpart_id,
        coalesce(public.mask_public_name(p.display_name), 'Silinmiş kullanıcı') as name, null::text as avatar_url, null::text as org_type,
        h.name as hood_name, t.last_message_at,
        (select jsonb_build_object('side', m.side, 'body', case when m.deleted_at is null then left(m.body, 120) else null end, 'deleted', m.deleted_at is not null)
           from public.dm_messages m where m.thread_id = t.id order by m.created_at desc limit 1) as last,
        (select count(*) from public.dm_messages m where m.thread_id = t.id and m.side = 'resident' and m.created_at > coalesce(t.org_last_read_at, 'epoch'::timestamptz)) as unread,
        exists (select 1 from public.business_resident_blocks b where t.org_kind = 'business' and b.business_id = t.org_id and b.profile_id = t.resident_id) as blocked
      from public.dm_threads t left join public.profiles p on p.id = t.resident_id left join public.hoods h on h.id = p.active_hood_id
      where t.org_kind = p_org_kind and t.org_id = p_org_id and not t.org_hidden) x;
  end if;
  return v;
end;
$f$;

-- Sohbet içeriği + okundu işareti
CREATE OR REPLACE FUNCTION public.dm_thread(p_thread_id uuid)
 RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $f$
declare v_uid uuid := auth.uid(); t record; v_side text; v_msgs jsonb; v_head jsonb; v_can text := null;
begin
  if v_uid is null then raise exception 'Giriş gerekli.'; end if;
  select * into t from public.dm_threads where id = p_thread_id;
  if t.id is null then raise exception 'Sohbet bulunamadı.'; end if;
  if t.resident_id = v_uid then v_side := 'resident';
  elsif public.dm_org_access(t.org_kind, t.org_id) then v_side := 'org';
  else raise exception 'Bu sohbeti görme yetkin yok.'; end if;

  if v_side = 'resident' then update public.dm_threads set resident_last_read_at = now() where id = t.id;
  else update public.dm_threads set org_last_read_at = now() where id = t.id; end if;

  select coalesce(jsonb_agg(jsonb_build_object('id', m.id, 'side', m.side, 'mine', m.sender_id = v_uid,
           'body', case when m.deleted_at is null then m.body else null end, 'deleted', m.deleted_at is not null, 'created_at', m.created_at) order by m.created_at), '[]'::jsonb)
    into v_msgs from (select * from public.dm_messages where thread_id = t.id order by created_at desc limit 300) m;

  -- gönderim engeli var mı (arayüzde bilgi için)
  if v_side = 'org' and t.org_kind = 'business' then
    v_can := public.dm_business_block_reason(t.org_id, t.resident_id);
    if v_can is null and not exists (select 1 from public.dm_messages m where m.thread_id = t.id and m.side = 'resident')
       and exists (select 1 from public.dm_messages m where m.thread_id = t.id and m.side = 'org') then
      v_can := 'Sakin yanıt verene kadar yeni mesaj gönderemezsin.';
    end if;
  elsif v_side = 'resident' and t.org_kind = 'business' and exists (select 1 from public.business_resident_blocks where business_id = t.org_id and profile_id = v_uid) then
    v_can := 'Bu işletmeye mesaj gönderemezsin.';
  end if;

  if v_side = 'resident' then
    v_head := jsonb_build_object('kind', t.org_kind, 'counterpart_id', t.org_id, 'name', public.dm_org_name(t.org_kind, t.org_id),
      'org_type', case when t.org_kind = 'institution' then (select kind from public.institutions where id = t.org_id) end,
      'avatar_url', case when t.org_kind = 'institution' then (select avatar_url from public.institutions where id = t.org_id) else (select avatar_url from public.businesses where id = t.org_id) end);
  else
    v_head := jsonb_build_object('kind', 'resident', 'counterpart_id', t.resident_id,
      'name', coalesce((select public.mask_public_name(display_name) from public.profiles where id = t.resident_id and deleted_at is null), 'Silinmiş kullanıcı'),
      'hood_name', (select h.name from public.profiles p join public.hoods h on h.id = p.active_hood_id where p.id = t.resident_id),
      'blocked', exists (select 1 from public.business_resident_blocks b where t.org_kind = 'business' and b.business_id = t.org_id and b.profile_id = t.resident_id),
      'org_name', public.dm_org_name(t.org_kind, t.org_id));
  end if;
  -- açılan sohbetin bildirimlerini okundu say
  update public.notifications set read_at = now() where profile_id = v_uid and kind = 'message' and read_at is null
    and title = 'Yeni mesaj: ' || left(public.dm_org_name(t.org_kind, t.org_id), 80);
  return jsonb_build_object('id', t.id, 'side', v_side, 'org_kind', t.org_kind, 'org_id', t.org_id, 'head', v_head, 'send_block', v_can, 'messages', v_msgs);
end;
$f$;

CREATE OR REPLACE FUNCTION public.dm_delete_message(p_message_id uuid)
 RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $f$
begin
  update public.dm_messages set body = '', deleted_at = now() where id = p_message_id and sender_id = auth.uid() and deleted_at is null;
  if not found then raise exception 'Bu mesajı silemezsin.'; end if;
end;
$f$;

CREATE OR REPLACE FUNCTION public.dm_hide_thread(p_thread_id uuid)
 RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $f$
declare t record;
begin
  select * into t from public.dm_threads where id = p_thread_id;
  if t.id is null then raise exception 'Sohbet bulunamadı.'; end if;
  if t.resident_id = auth.uid() then update public.dm_threads set resident_hidden = true where id = t.id;
  elsif public.dm_org_access(t.org_kind, t.org_id) then update public.dm_threads set org_hidden = true where id = t.id;
  else raise exception 'Yetkin yok.'; end if;
end;
$f$;

-- Okunmamış toplamları: sakin kutusu + yetkili olunan her kurum/işletme
CREATE OR REPLACE FUNCTION public.dm_unread()
 RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $f$
  select jsonb_build_object(
    'resident', (select count(*) from public.dm_threads t join public.dm_messages m on m.thread_id = t.id
                 where t.resident_id = auth.uid() and not t.resident_hidden and m.side = 'org' and m.created_at > coalesce(t.resident_last_read_at, 'epoch'::timestamptz)),
    'orgs', coalesce((select jsonb_object_agg(k, n) from (
       select t.org_kind || ':' || t.org_id as k, count(m.id) as n
       from public.dm_threads t join public.dm_messages m on m.thread_id = t.id
       where not t.org_hidden and m.side = 'resident' and m.created_at > coalesce(t.org_last_read_at, 'epoch'::timestamptz)
         and public.dm_org_access(t.org_kind, t.org_id)
       group by 1) z), '{}'::jsonb));
$f$;

-- İşletme sakini engeller / engeli kaldırır
CREATE OR REPLACE FUNCTION public.dm_business_block_resident(p_business_id uuid, p_profile_id uuid, p_block boolean)
 RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $f$
begin
  if not public.dm_org_access('business', p_business_id) then raise exception 'Yetkin yok.'; end if;
  if coalesce(p_block, false) then
    insert into public.business_resident_blocks (business_id, profile_id, blocked_by) values (p_business_id, p_profile_id, auth.uid()) on conflict do nothing;
  else
    delete from public.business_resident_blocks where business_id = p_business_id and profile_id = p_profile_id;
  end if;
end;
$f$;

-- Kurum personeline mesaj yetkisi (yalnız sahip)
CREATE OR REPLACE FUNCTION public.institution_member_set_message(p_institution_id uuid, p_profile_id uuid, p_can_message boolean)
 RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $f$
begin
  if not (public.is_institution_owner(p_institution_id) or public.is_admin()) then raise exception 'Bu yetkiyi yalnızca kurum sahibi değiştirebilir.'; end if;
  update public.institution_members set can_message = coalesce(p_can_message, false)
  where institution_id = p_institution_id and profile_id = p_profile_id and status = 'active';
  if not found then raise exception 'Üye bulunamadı.'; end if;
end;
$f$;

-- Kurum yönetim verisine mesaj yetkisini ekle
do $$
declare d text;
begin
  d := pg_get_functiondef('public.institution_management_data(uuid)'::regprocedure);
  if position('can_message' in d) = 0 then
    d := replace(d, '''can_publish'', m.can_publish,', '''can_publish'', m.can_publish, ''can_message'', coalesce(m.can_message, false),');
    execute d;
  end if;
end $$;

do $$
declare f text;
begin
  foreach f in array array['dm_org_access(text,uuid)','dm_org_name(text,uuid)','dm_business_block_reason(uuid,uuid)','dm_notify(uuid,text)',
    'dm_start(text,uuid,uuid,text,boolean)','dm_send(uuid,text)','dm_inbox(text,uuid)','dm_thread(uuid)','dm_delete_message(uuid)',
    'dm_hide_thread(uuid)','dm_unread()','dm_business_block_resident(uuid,uuid,boolean)','institution_member_set_message(uuid,uuid,boolean)'] loop
    execute 'revoke all on function public.' || f || ' from public, anon';
  end loop;
  foreach f in array array['dm_start(text,uuid,uuid,text,boolean)','dm_send(uuid,text)','dm_inbox(text,uuid)','dm_thread(uuid)','dm_delete_message(uuid)',
    'dm_hide_thread(uuid)','dm_unread()','dm_business_block_resident(uuid,uuid,boolean)','institution_member_set_message(uuid,uuid,boolean)'] loop
    execute 'grant execute on function public.' || f || ' to authenticated';
  end loop;
end $$;
