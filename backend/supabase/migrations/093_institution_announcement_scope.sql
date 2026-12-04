begin;
create or replace function public.publish_institution_announcement(
  p_institution_id uuid,
  p_body text,
  p_category text default 'duyuru',
  p_official_alert boolean default false,
  p_alert_level text default 'info',
  p_alert_until timestamptz default null,
  p_scope text default 'ilce',
  p_hood_id bigint default null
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
  v_scope text := lower(trim(coalesce(p_scope, 'ilce')));
  v_level text := case when p_alert_level in ('info','warning','critical') then p_alert_level else 'info' end;
  v_target_hood bigint;
  v_count integer := 0;
begin
  if v_uid is null then raise exception 'Giriş gerekli.'; end if;
  if not public.has_accepted_terms() then raise exception 'KVKK ve kullanım koşulları onayı gerekli.'; end if;
  if v_cat not in ('duyuru', 'etkinlik', 'sohbet') then v_cat := 'duyuru'; end if;
  if char_length(v_body) < 2 or char_length(v_body) > 5000 then
    raise exception 'Duyuru metni 2–5000 karakter olmalı.';
  end if;
  if v_scope not in ('mahalle','ilce','il') then raise exception 'Geçersiz yayın kapsamı.'; end if;

  select i.id, i.kind, i.name, i.il, i.ilce, i.hood_id, i.status, i.verified
    into v_inst
  from public.institutions i
  where i.id = p_institution_id
    and i.status = 'active'
    and i.verified = true
    and i.kind in ('belediye', 'muhtar')
    and (
      i.owner_id = v_uid
      or exists (
        select 1 from public.institution_members m
        where m.institution_id = i.id and m.profile_id = v_uid and m.status = 'active'
      )
    );

  if v_inst.id is null then raise exception 'Bu kurum için duyuru gönderme yetkin yok.'; end if;

  if v_inst.kind = 'muhtar' then
    if v_inst.hood_id is null then raise exception 'Muhtarlık mahallesi tanımlı değil.'; end if;
    v_scope := 'mahalle';
    v_target_hood := v_inst.hood_id;
  elsif v_scope = 'mahalle' then
    if p_hood_id is null then raise exception 'Mahalle kapsamı için bir mahalle seç.'; end if;
    select h.id into v_target_hood
    from public.hoods h
    where h.id = p_hood_id
      and h.status = 'active'
      and h.il = v_inst.il
      and (v_inst.ilce is null or h.ilce = v_inst.ilce);
    if v_target_hood is null then raise exception 'Seçilen mahalle bu kurumun yetki alanında değil.'; end if;
  elsif v_scope = 'ilce' and v_inst.ilce is null then
    raise exception 'Bu belediye için ilçe bilgisi tanımlı değil.';
  end if;

  if exists (
    select 1 from public.posts p
    where p.institution_id = v_inst.id
      and p.created_at > now() - interval '2 minutes'
      and p.status = 'published'
  ) then
    raise exception 'Çok sık duyuru gönderiliyor; birkaç dakika sonra tekrar dene.';
  end if;

  if v_scope = 'mahalle' then
    insert into public.posts (hood_id, author_id, institution_id, category, scope, body, status, official_alert, alert_level, alert_until)
    select h.id, v_uid, v_inst.id, v_cat, v_scope, v_body, 'published', coalesce(p_official_alert,false), v_level, p_alert_until
    from public.hoods h where h.id = v_target_hood and h.status = 'active';
  elsif v_scope = 'ilce' then
    insert into public.posts (hood_id, author_id, institution_id, category, scope, body, status, official_alert, alert_level, alert_until)
    select h.id, v_uid, v_inst.id, v_cat, v_scope, v_body, 'published', coalesce(p_official_alert,false), v_level, p_alert_until
    from public.hoods h
    where h.status = 'active' and h.il = v_inst.il and h.ilce = v_inst.ilce;
  else
    insert into public.posts (hood_id, author_id, institution_id, category, scope, body, status, official_alert, alert_level, alert_until)
    select h.id, v_uid, v_inst.id, v_cat, v_scope, v_body, 'published', coalesce(p_official_alert,false), v_level, p_alert_until
    from public.hoods h
    where h.status = 'active' and h.il = v_inst.il;
  end if;

  get diagnostics v_count = row_count;
  return v_count;
end;
$$;
grant execute on function public.publish_institution_announcement(uuid, text, text, boolean, text, timestamptz, text, bigint) to authenticated;
commit;
