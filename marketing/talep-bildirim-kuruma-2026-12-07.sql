-- Yeni belediye/muhtar talebi açıldığında kurum sahibine ve aktif personeline bildirim düşer.
-- Sakinin talepte yazdığı mesaj da artık yalnız sahibe değil, aktif personele de bildirim olarak gider.

CREATE OR REPLACE FUNCTION public.create_municipal_complaint(p_title text, p_body text, p_category text DEFAULT 'diger'::text, p_institution_id uuid DEFAULT NULL::uuid)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_uid uuid := auth.uid();
  v_inst uuid;
  v_hood bigint;
  v_title text := trim(coalesce(p_title,'')); v_body text := trim(coalesce(p_body,''));
  v_cat text := lower(trim(coalesce(p_category,'diger')));
  v_id uuid;
  v_recent int;
  v_hood_name text;
begin
  if v_uid is null then raise exception 'Giriş gerekli.'; end if;
  if char_length(v_title) < 3 or char_length(v_title) > 160 then raise exception 'Başlık 3–160 karakter olmalı.'; end if;
  if char_length(v_body) > 3000 then raise exception 'Açıklama en fazla 3000 karakter olabilir.'; end if;
  if v_cat not in ('yol','temizlik','aydinlatma','su','park','guvenlik','diger') then v_cat := 'diger'; end if;
  if not public.has_current_age_and_consent() then raise exception 'Devam etmek için KVKK ve kullanım koşulları onayı gerekli.'; end if;
  select me.active_hood_id into v_hood from public.profiles me where me.id = v_uid;
  if v_hood is null then raise exception 'Önce mahalleni seçmelisin.'; end if;

  select (x->>'id')::uuid into v_inst
  from jsonb_array_elements(public.complaint_targets()) x
  where p_institution_id is null or (x->>'id')::uuid = p_institution_id
  limit 1;
  if v_inst is null then raise exception 'Mahalleniz için yetkili bir belediye/muhtar hesabı bulunamadı.'; end if;

  select count(*) into v_recent from public.municipal_complaints
   where author_id = v_uid and created_at > now() - interval '1 day';
  if v_recent >= 5 then raise exception 'Günde en fazla 5 talep gönderebilirsin.'; end if;

  insert into public.municipal_complaints(author_id, institution_id, hood_id, title, body, category)
  values (v_uid, v_inst, v_hood, v_title, v_body, v_cat) returning id into v_id;

  -- Kuruma bildirim: sahip + aktif personel (tekil)
  select h.name into v_hood_name from public.hoods h where h.id = v_hood;
  insert into public.notifications (profile_id, kind, title, body, link_view)
  select distinct s.pid, 'complaint', 'Yeni talep geldi',
         left(v_title, 100) || coalesce(' — ' || v_hood_name || ' Mahallesi', ''), 'talep'
  from (
    select i.owner_id as pid from public.institutions i where i.id = v_inst and i.owner_id is not null
    union
    select m.profile_id from public.institution_members m where m.institution_id = v_inst and m.status = 'active'
  ) s;

  return v_id;
end;
$function$;

CREATE OR REPLACE FUNCTION public.post_complaint_message(p_id uuid, p_body text, p_private boolean DEFAULT false)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_uid uuid := auth.uid(); v_role text := public.complaint_role(p_id);
  v_body text := trim(coalesce(p_body,'')); c record; v_public boolean; v_recent int;
begin
  if v_role is null then raise exception 'Bu talebe yazamazsın.'; end if;
  if char_length(v_body) < 1 or char_length(v_body) > 1000 then raise exception 'Mesaj 1–1000 karakter olmalı.'; end if;
  if not public.has_current_age_and_consent() then raise exception 'Devam etmek için KVKK ve kullanım koşulları onayı gerekli.'; end if;
  select count(*) into v_recent from public.complaint_messages where sender_id = v_uid and created_at > now() - interval '1 hour';
  if v_recent >= 30 then raise exception 'Çok hızlı yazıyorsun, biraz sonra tekrar dene.'; end if;
  select * into c from public.municipal_complaints where id = p_id;
  v_public := c.visibility = 'public' and not (v_role in ('institution','author') and coalesce(p_private, false));
  insert into public.complaint_messages (complaint_id, sender_id, side, is_public, body) values (p_id, v_uid, v_role, v_public, v_body);
  if v_role = 'institution' then
    insert into public.notifications (profile_id, kind, title, body, link_view)
    values (c.author_id, 'complaint', 'Talebine yanıt geldi', left(c.title, 100) || ' — ' || left(v_body, 120), 'talep');
  elsif v_role = 'author' then
    insert into public.notifications (profile_id, kind, title, body, link_view)
    select distinct s.pid, 'complaint', 'Talepte yeni mesaj', left(c.title, 100) || ' — ' || left(v_body, 120), 'talep'
    from (
      select i.owner_id as pid from public.institutions i where i.id = c.institution_id and i.owner_id is not null
      union
      select m.profile_id from public.institution_members m where m.institution_id = c.institution_id and m.status = 'active'
    ) s
    where s.pid <> v_uid;
  end if;
end;
$function$;
