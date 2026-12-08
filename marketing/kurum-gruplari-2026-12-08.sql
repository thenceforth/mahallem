-- Kurum grupları (2026-12-08)
-- 1) Kurum grupları yalnızca davetle: görünürlük her zaman 'invite'; keşfet listesinde çıkmaz, katılım davet/onayla.
-- 2) Kurum (ve işletme) grubunda, o kurumun yöneticisi/personeli sohbette kurum adıyla yazar.
--    Yazan kişi group_messages.sender_id'de denetim kaydı olarak kalır; üyeler bu sütunu okuyamaz.
-- 3) Kurumda grup açma ayrı bir personel izni (institution_members.can_create_groups). Sahip her zaman açabilir.

alter table public.institution_members add column if not exists can_create_groups boolean not null default false;
alter table public.group_messages add column if not exists org_kind text check (org_kind in ('institution','business'));
alter table public.group_messages add column if not exists org_id uuid;

-- Mevcut kurum grupları (varsa) davetli yapılır
update public.groups set visibility = 'invite' where institution_id is not null and visibility <> 'invite';

create or replace function public.institution_member_set_groups(p_institution_id uuid, p_profile_id uuid, p_can_create boolean)
returns void language plpgsql security definer set search_path to 'public' as $f$
begin
  if not (public.is_institution_owner(p_institution_id) or public.is_admin()) then raise exception 'Bu yetkiyi yalnızca kurum sahibi değiştirebilir.'; end if;
  update public.institution_members set can_create_groups = coalesce(p_can_create, false)
  where institution_id = p_institution_id and profile_id = p_profile_id and status = 'active';
  if not found then raise exception 'Üye bulunamadı.'; end if;
end $f$;
revoke all on function public.institution_member_set_groups(uuid, uuid, boolean) from public, anon;
grant execute on function public.institution_member_set_groups(uuid, uuid, boolean) to authenticated;

-- Sohbette kurum kimliği: maskeleme yalnızca kişi adlarına
create or replace function public.group_messages_mask_sender()
returns trigger language plpgsql set search_path to 'public' as $f$
begin
  if new.org_kind is not null then return new; end if;
  new.sender_display := public.mask_public_name(new.sender_display);
  return new;
end $f$;

create or replace function public.send_group_message(p_group_id uuid, p_body text)
returns uuid language plpgsql security definer set search_path to 'public' as $f$
declare v_id uuid; v_name text; v_ctx text; v_org_kind text; v_org_id uuid; v_org_name text;
begin
  if not public.has_current_age_and_consent() then
    raise exception 'Devam etmek için 18 yaş ve güncel KVKK/kullanım koşulları onayı gerekli.';
  end if;
  if auth.uid() is null then raise exception 'Giriş gerekli.'; end if;
  if not public.is_group_member(p_group_id) and not public.is_group_manager(p_group_id) then
    raise exception 'Bu grubun sohbetine yazmak için grup üyesi olmalısın.';
  end if;
  if not public.can_write_content() then raise exception 'WRITE_VERIFICATION_REQUIRED'; end if;
  if length(trim(coalesce(p_body,''))) < 1 then raise exception 'Mesaj boş olamaz.'; end if;
  select display_name into v_name from public.profiles where id = auth.uid();
  v_ctx := public.notif_ctx_for_group(p_group_id, auth.uid());
  if v_ctx like 'inst:%' then
    v_org_kind := 'institution'; v_org_id := substr(v_ctx, 6)::uuid;
    select name into v_org_name from public.institutions where id = v_org_id;
  elsif v_ctx like 'biz:%' then
    v_org_kind := 'business'; v_org_id := substr(v_ctx, 5)::uuid;
    select name into v_org_name from public.businesses where id = v_org_id;
  end if;
  insert into public.group_messages (group_id, sender_id, sender_display, body, org_kind, org_id)
  values (p_group_id, auth.uid(), coalesce(v_org_name, v_name), trim(p_body), v_org_kind, v_org_id)
  returning id into v_id;
  return v_id;
end $f$;

-- Sohbet okuma: yazan kişinin kimliği yalnızca kişi mesajlarında döner
create or replace function public.group_chat_messages(p_group_id uuid, p_limit int default 100)
returns table(id uuid, sender_display text, org_kind text, org_id uuid, sender_ref uuid, is_mine boolean, body text, created_at timestamptz, edited_at timestamptz)
language plpgsql stable security definer set search_path to 'public' as $f$
begin
  if auth.uid() is null then raise exception 'Giriş gerekli.'; end if;
  if not public.has_current_age_and_consent() then raise exception 'Devam etmek için KVKK ve kullanım koşulları onayı gerekli.'; end if;
  if not public.is_group_member(p_group_id) and not public.is_group_manager(p_group_id) then
    raise exception 'Bu grubun sohbetini görmek için grup üyesi olmalısın.';
  end if;
  return query
    select x.id, x.sender_display, x.org_kind, x.org_id, x.sender_ref, x.is_mine, x.body, x.created_at, x.edited_at from (
      select m.id, m.sender_display, m.org_kind, m.org_id,
             case when m.org_kind is null then m.sender_id end as sender_ref,
             (m.sender_id = auth.uid()) as is_mine, m.body, m.created_at, m.edited_at
      from public.group_messages m where m.group_id = p_group_id
      order by m.created_at desc limit greatest(1, least(coalesce(p_limit, 100), 300))) x
    order by x.created_at asc;
end $f$;
revoke all on function public.group_chat_messages(uuid, int) from public, anon;
grant execute on function public.group_chat_messages(uuid, int) to authenticated;

-- Üyeler sender_id sütununu doğrudan okuyamaz
revoke select on public.group_messages from anon, authenticated;
grant select (id, group_id, sender_display, body, created_at, edited_at, org_kind, org_id) on public.group_messages to authenticated;

-- Grup oluşturma: kurum grubu her zaman davetli; kurumda izin şartı
create temp table if not exists kg_res (fn text, durum text);
do $$
declare d text; d2 text;
begin
  d := pg_get_functiondef('public.create_context_group(text,uuid,text,text,text,text)'::regprocedure);
  d2 := replace(d,
    'select 1 from public.institution_members m
        where m.institution_id = i.id and m.profile_id = v_uid and m.status = ''active''',
    'select 1 from public.institution_members m
        where m.institution_id = i.id and m.profile_id = v_uid and m.status = ''active'' and m.can_create_groups');
  if d2 = d then raise exception 'create_context_group yetki noktası bulunamadı'; end if;
  d := d2;
  d2 := replace(d,
    'if v_institution_id is null then raise exception ''Bu kurum adına grup oluşturma yetkin yok.''; end if;',
    'if v_institution_id is null then raise exception ''Bu kurum adına grup açma iznin yok. Kurum sahibinden “Grup açma izni” iste.''; end if;
    v_visibility := ''invite'';');
  if d2 = d then raise exception 'create_context_group görünürlük noktası bulunamadı'; end if;
  execute d2; insert into kg_res values ('create_context_group', 'ok');

  d := pg_get_functiondef('public.institution_management_data(uuid)'::regprocedure);
  d2 := replace(d, '''can_message'', coalesce(m.can_message, false),', '''can_message'', coalesce(m.can_message, false), ''can_create_groups'', coalesce(m.can_create_groups, false),');
  if d2 = d then raise exception 'institution_management_data noktası bulunamadı'; end if;
  execute d2; insert into kg_res values ('institution_management_data', 'ok');
end $$;

-- Grup ayarı sonradan değiştirilse de kurum grubu davetli kalır
create or replace function public.groups_institution_invite_only()
returns trigger language plpgsql set search_path to 'public' as $f$
begin
  if new.institution_id is not null then new.visibility := 'invite'; end if;
  return new;
end $f$;
drop trigger if exists groups_institution_invite_only on public.groups;
create trigger groups_institution_invite_only before insert or update of visibility, institution_id on public.groups
  for each row execute function public.groups_institution_invite_only();

select * from kg_res;
