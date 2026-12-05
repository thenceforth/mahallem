CREATE OR REPLACE FUNCTION public.publish_institution_announcement(p_institution_id uuid, p_body text, p_category text DEFAULT 'duyuru'::text, p_official_alert boolean DEFAULT false, p_alert_level text DEFAULT 'info'::text, p_alert_until timestamp with time zone DEFAULT NULL::timestamp with time zone, p_scope text DEFAULT 'ilce_tum'::text, p_hood_id bigint DEFAULT NULL::bigint, p_hood_ids bigint[] DEFAULT NULL::bigint[], p_ilceler text[] DEFAULT NULL::text[])
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_uid uuid := auth.uid();
  v_inst record;
  v_body text := trim(coalesce(p_body, ''));
  v_cat text := coalesce(nullif(trim(p_category), ''), 'duyuru');
  v_scope text := lower(trim(coalesce(p_scope, 'ilce_tum')));
  v_level text := case when p_alert_level in ('info','warning','critical') then p_alert_level else 'info' end;
  v_max_scope text;
  v_boundary_ilce text;
  v_hood_ids bigint[] := coalesce(p_hood_ids, array[]::bigint[]);
  v_ilceler text[] := coalesce(p_ilceler, array[]::text[]);
  v_alert_ids bigint[] := array[]::bigint[];
  v_post_ids bigint[];
  v_announcement_id uuid := gen_random_uuid();
  v_count integer := 0;
begin
  if v_uid is null then raise exception 'Giriş gerekli.'; end if;
  if not public.has_accepted_terms() then raise exception 'KVKK ve kullanım koşulları onayı gerekli.'; end if;
  if v_cat not in ('duyuru', 'etkinlik', 'sohbet') then v_cat := 'duyuru'; end if;
  if char_length(v_body) < 2 or char_length(v_body) > 5000 then raise exception 'Duyuru metni 2–5000 karakter olmalı.'; end if;
  if v_scope not in ('mahalle','ilce','ilce_tum','il') then raise exception 'Geçersiz uyarı kapsamı.'; end if;
  if p_hood_id is not null and not (p_hood_id = any(v_hood_ids)) then v_hood_ids := array_append(v_hood_ids, p_hood_id); end if;

  select i.id, i.kind, i.name, i.il, i.ilce, i.hood_id, i.status, i.verified, i.alert_scope, i.alert_ilce
    into v_inst from public.institutions i
  where i.id = p_institution_id and i.status = 'active' and i.verified = true and i.kind in ('belediye', 'muhtar')
    and (i.owner_id = v_uid or exists (select 1 from public.institution_members m where m.institution_id = i.id and m.profile_id = v_uid and m.status = 'active' and (m.role = 'sahip' or m.can_publish)));
  if v_inst.id is null then raise exception 'Bu kurum için duyuru gönderme yetkin yok.'; end if;

  v_boundary_ilce := coalesce(nullif(trim(v_inst.alert_ilce), ''), v_inst.ilce);
  if v_inst.kind = 'muhtar' then
    v_max_scope := 'mahalle';
  elsif v_inst.alert_scope = 'il' then
    v_max_scope := 'il';
  elsif v_inst.alert_scope = 'ilce' then
    v_max_scope := 'ilce';
  elsif v_inst.ilce is null or trim(v_inst.ilce) = '' or lower(trim(v_inst.ilce)) like '%merkez%' or lower(trim(v_inst.ilce)) = lower(trim(v_inst.il)) then
    v_max_scope := 'il';
  else
    v_max_scope := 'ilce';
  end if;

  select array_agg(h.id) into v_post_ids
  from public.hoods h where h.status = 'active' and h.il = v_inst.il;
  if coalesce(array_length(v_post_ids, 1), 0) = 0 then raise exception 'İlde aktif mahalle bulunamadı.'; end if;

  if coalesce(p_official_alert, false) then
    if v_inst.kind = 'muhtar' then
      if v_inst.hood_id is null then raise exception 'Muhtarlık mahallesi tanımlı değil.'; end if;
      v_scope := 'mahalle';
      v_alert_ids := array[v_inst.hood_id];
    elsif v_scope = 'il' then
      if v_max_scope <> 'il' then raise exception 'Bu belediye yalnızca kendi ilçesi kapsamında uyarı bandı yayınlayabilir.'; end if;
      select array_agg(h.id) into v_alert_ids from public.hoods h where h.status = 'active' and h.il = v_inst.il;
    elsif v_scope = 'ilce' then
      if v_max_scope <> 'il' then raise exception 'Bu belediye yalnızca kendi ilçesi kapsamında uyarı bandı yayınlayabilir.'; end if;
      if coalesce(array_length(v_ilceler, 1), 0) = 0 then raise exception 'En az bir ilçe seç.'; end if;
      select array_agg(distinct h.id) into v_alert_ids from public.hoods h where h.status = 'active' and h.il = v_inst.il and h.ilce = any(v_ilceler);
    elsif v_scope = 'ilce_tum' then
      if v_inst.ilce is null then raise exception 'Bu belediye için ilçe bilgisi tanımlı değil.'; end if;
      select array_agg(h.id) into v_alert_ids from public.hoods h where h.status = 'active' and h.il = v_inst.il and h.ilce = v_boundary_ilce;
    elsif v_scope = 'mahalle' then
      if coalesce(array_length(v_hood_ids, 1), 0) = 0 then raise exception 'En az bir mahalle seç.'; end if;
      select array_agg(distinct h.id) into v_alert_ids from public.hoods h
      where h.status = 'active' and h.il = v_inst.il and h.id = any(v_hood_ids)
        and (v_max_scope = 'il' or h.ilce = v_boundary_ilce);
    end if;
    if coalesce(array_length(v_alert_ids, 1), 0) = 0 then raise exception 'Seçilen kapsamda uyarı bandı yayınlanacak mahalle bulunamadı.'; end if;
  end if;

  if exists (
    select 1 from public.posts p where p.institution_id = v_inst.id and p.created_at > now() - interval '2 minutes' and p.status = 'published'
  ) then raise exception 'Çok sık duyuru gönderiliyor; birkaç dakika sonra tekrar dene.'; end if;

  insert into public.posts (hood_id, author_id, institution_id, category, scope, body, status, official_alert, alert_level, alert_until, announcement_id)
  select h.id, v_uid, v_inst.id, v_cat, 'il', v_body, 'published',
         (coalesce(p_official_alert, false) and h.id = any(v_alert_ids)),
         v_level, p_alert_until, v_announcement_id
  from public.hoods h where h.id = any(v_post_ids);

  get diagnostics v_count = row_count;
  return v_count;
end;
$function$;