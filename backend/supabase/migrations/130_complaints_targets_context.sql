-- Belediye talep/şikayet modülü: alıcı seçimi, muhtar mahalle kısıtı, kurum bağlamı, durum bildirimi.

drop function if exists public.create_municipal_complaint(text, text, text);
drop function if exists public.institution_complaints();

-- Sakinin mahallesi için talep alabilecek kurumlar (belediye: il/ilçe, muhtar: yalnızca kendi mahallesi)
create or replace function public.complaint_targets()
returns jsonb language plpgsql stable security definer set search_path to 'public'
as $$
declare v_uid uuid := auth.uid(); v jsonb;
begin
  if v_uid is null then return '[]'::jsonb; end if;
  select coalesce(jsonb_agg(jsonb_build_object('id', t.id, 'name', t.name, 'kind', t.kind) order by (t.kind = 'belediye') desc, t.name), '[]'::jsonb)
    into v
  from (
    select i.id, i.name, i.kind
    from public.profiles me
    join public.hoods h on h.id = me.active_hood_id
    join public.institutions i on i.status = 'active' and i.verified = true and (
      (i.kind = 'belediye' and i.il = h.il and (i.ilce is null or i.ilce = h.ilce))
      or (i.kind = 'muhtar' and i.hood_id = h.id)
    )
    where me.id = v_uid
  ) t;
  return v;
end;
$$;
revoke all on function public.complaint_targets() from public, anon;
grant execute on function public.complaint_targets() to authenticated;

create or replace function public.create_municipal_complaint(
  p_title text, p_body text, p_category text default 'diger', p_institution_id uuid default null)
returns uuid language plpgsql security definer set search_path to 'public'
as $$
declare
  v_uid uuid := auth.uid();
  v_inst uuid;
  v_hood bigint;
  v_title text := trim(coalesce(p_title,'')); v_body text := trim(coalesce(p_body,''));
  v_cat text := lower(trim(coalesce(p_category,'diger')));
  v_id uuid;
  v_recent int;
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
  return v_id;
end;
$$;
revoke all on function public.create_municipal_complaint(text,text,text,uuid) from public, anon;
grant execute on function public.create_municipal_complaint(text,text,text,uuid) to authenticated;

-- Kurum gelen kutusu: seçili kurum bağlamı (yoksa ilk yetkili olunan kurum). Muhtar yalnızca kendi mahallesini görür.
create or replace function public.institution_complaints(p_institution_id uuid default null)
returns jsonb language plpgsql stable security definer set search_path to 'public'
as $$
declare v_uid uuid := auth.uid(); v_inst uuid; v_kind text; v_hood bigint; v jsonb;
begin
  if v_uid is null then return '[]'::jsonb; end if;
  select i.id, i.kind, i.hood_id into v_inst, v_kind, v_hood
  from public.institutions i
  where i.status = 'active'
    and (p_institution_id is null or i.id = p_institution_id)
    and (i.owner_id = v_uid or exists (select 1 from public.institution_members m where m.institution_id = i.id and m.profile_id = v_uid and m.status = 'active'))
  order by i.id limit 1;
  if v_inst is null then return '[]'::jsonb; end if;
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', c.id, 'title', c.title, 'body', c.body, 'category', c.category, 'status', c.status,
    'institution_note', c.institution_note, 'created_at', c.created_at, 'updated_at', c.updated_at,
    'author_no', p.user_no
  ) order by (c.status in ('open','in_progress')) desc, c.created_at desc), '[]'::jsonb) into v
  from public.municipal_complaints c
  join public.profiles p on p.id = c.author_id
  where c.institution_id = v_inst;
  return v;
end;
$$;
revoke all on function public.institution_complaints(uuid) from public, anon;
grant execute on function public.institution_complaints(uuid) to authenticated;

-- Durum değişince talep sahibine bildirim
create or replace function public.update_complaint_status(p_id uuid, p_status text, p_note text default '')
returns void language plpgsql security definer set search_path to 'public'
as $$
declare
  v_uid uuid := auth.uid(); v_inst uuid; v_author uuid; v_title text; v_old text;
  v_status text := lower(trim(coalesce(p_status,'')));
  v_note text := nullif(trim(coalesce(p_note,'')),'');
  v_label text;
begin
  if v_uid is null then raise exception 'Giriş gerekli.'; end if;
  if v_status not in ('open','in_progress','resolved','closed') then raise exception 'Geçersiz durum.'; end if;
  if v_note is not null and char_length(v_note) > 300 then raise exception 'Not en fazla 300 karakter olabilir.'; end if;
  select c.institution_id, c.author_id, c.title, c.status into v_inst, v_author, v_title, v_old
    from public.municipal_complaints c where c.id = p_id;
  if v_inst is null then raise exception 'Talep bulunamadı.'; end if;
  if not exists (select 1 from public.institutions i where i.id = v_inst and i.status = 'active' and i.owner_id = v_uid
    union all select 1 from public.institution_members m where m.institution_id = v_inst and m.profile_id = v_uid and m.status = 'active') then
    raise exception 'Bu talep için yetkiniz yok.';
  end if;
  update public.municipal_complaints set status = v_status, institution_note = v_note, updated_at = now() where id = p_id;
  if v_status <> v_old then
    v_label := case v_status when 'in_progress' then 'işleme alındı' when 'resolved' then 'çözüldü olarak işaretlendi' when 'closed' then 'kapatıldı' else 'yeniden açıldı' end;
    insert into public.notifications (profile_id, kind, title, body, link_view)
    values (v_author, 'complaint', 'Talebin ' || v_label, left(v_title, 120) || coalesce(' — ' || v_note, ''), 'talep');
  end if;
end;
$$;
revoke all on function public.update_complaint_status(uuid,text,text) from public, anon;
grant execute on function public.update_complaint_status(uuid,text,text) to authenticated;
