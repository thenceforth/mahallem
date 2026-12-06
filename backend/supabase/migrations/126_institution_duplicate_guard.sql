-- Aynı belediye/muhtarlık için mükerrer (özellikle otomatik onaylı) hesap açılmasını engelle.
-- Başka personel mevcut hesaba "Personel" olarak eklenir (institution_member_add).
create or replace function public.apply_institution(p_kind text, p_name text, p_document_path text)
returns uuid
language plpgsql
security definer
set search_path to 'public'
as $function$
declare
  v_uid uuid := auth.uid();
  v_hood record;
  v_kind text := trim(coalesce(p_kind, ''));
  v_name text := trim(coalesce(p_name, ''));
  v_path text := trim(coalesce(p_document_path, ''));
  v_email text;
  v_domain text;
  v_email_verified boolean := false;
  v_auto boolean := false;
  v_id uuid;
begin
  if v_uid is null then raise exception 'Giriş gerekli.'; end if;
  if not public.has_accepted_terms() then
    raise exception 'KVKK ve kullanım koşulları onayı gerekli.';
  end if;
  if v_kind not in ('belediye', 'muhtar') then
    raise exception 'Geçersiz kurum türü.';
  end if;

  select lower(coalesce(u.email, '')), (u.email_confirmed_at is not null)
    into v_email, v_email_verified
  from auth.users u
  where u.id = v_uid;

  v_domain := split_part(v_email, '@', 2);
  v_auto := v_kind = 'belediye'
    and v_email_verified
    and (
      v_domain like '%.bel.tr'
      or v_domain like '%.bld.tr'
      or v_domain like '%.bel.gov.tr'
    );

  if not v_auto and (v_path = '' or v_path not like v_uid::text || '/%') then
    raise exception 'Yetki belgesi yüklenmeli.';
  end if;
  if v_auto and v_path <> '' and v_path not like v_uid::text || '/%' then
    raise exception 'Geçersiz belge yolu.';
  end if;

  select h.id, h.il, h.ilce, h.name into v_hood
  from public.profiles p
  join public.hoods h on h.id = p.active_hood_id
  where p.id = v_uid
    and p.deleted_at is null
    and p.role in ('sakin', 'admin')
    and public.is_hood_member(h.id);

  if v_hood.id is null then
    raise exception 'Önce mahalle sakini olarak kaydını tamamlamalısın.';
  end if;

  if length(v_name) < 2 or length(v_name) > 120 then
    raise exception 'Kurum adı 2–120 karakter olmalı.';
  end if;

  if exists (
    select 1 from public.institutions i
    where i.owner_id = v_uid and i.kind = v_kind and i.status = 'pending'
  ) then
    raise exception 'Zaten incelenen bir başvurun var.';
  end if;

  -- Mükerrer hesap koruması: aynı ad + aynı il/ilçe (belediye) veya aynı mahalle (muhtar)
  if exists (
    select 1 from public.institutions i
    where i.kind = v_kind
      and i.status in ('pending', 'active')
      and lower(trim(i.name)) = lower(v_name)
      and (
        (v_kind = 'belediye' and i.il is not distinct from v_hood.il and i.ilce is not distinct from v_hood.ilce)
        or (v_kind = 'muhtar' and i.hood_id = v_hood.id)
      )
  ) then
    raise exception 'Bu kurum için zaten bir hesap var. Hesap sahibinden seni Personel olarak eklemesini iste.';
  end if;

  insert into public.institutions
    (kind, name, il, ilce, hood_id, owner_id, status, verified, applied_at, reviewed_at, review_note)
  values
    (v_kind, v_name, v_hood.il, v_hood.ilce,
     case when v_kind = 'muhtar' then v_hood.id else null end,
     v_uid,
     case when v_auto then 'active' else 'pending' end,
     v_auto,
     now(),
     case when v_auto then now() else null end,
     case when v_auto then 'Resmî belediye e-posta alan adı ile otomatik onay.' else null end)
  returning id into v_id;

  insert into public.institution_members (institution_id, profile_id, role, status)
  values (v_id, v_uid, 'sahip', 'active');

  if v_path <> '' then
    insert into public.institution_documents (institution_id, kind, storage_path, uploaded_by, status)
    values (v_id, 'yetki_belgesi', v_path, v_uid, case when v_auto then 'approved' else 'pending' end);
  end if;

  return v_id;
end;
$function$;
