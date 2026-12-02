-- Platform yöneticisi de sakin/mahalle sakini olarak işletme başvurusu yapabilir.
begin;
create or replace function public.apply_business(
  p_name text,
  p_kind text,
  p_address text,
  p_document_path text
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_hood bigint;
  v_business uuid;
  v_name text := trim(coalesce(p_name, ''));
  v_kind text := trim(coalesce(p_kind, ''));
  v_address text := nullif(trim(coalesce(p_address, '')), '');
  v_path text := trim(coalesce(p_document_path, ''));
begin
  if v_uid is null then raise exception 'Giriş gerekli.'; end if;
  if not public.has_accepted_terms() then raise exception 'KVKK ve kullanım koşulları onayı gerekli.'; end if;
  if length(v_name) < 2 or length(v_name) > 80 then raise exception 'İşletme adı 2–80 karakter olmalı.'; end if;
  if length(v_kind) < 2 or length(v_kind) > 40 then raise exception 'İşletme türü gerekli.'; end if;
  if v_path = '' or v_path not like v_uid::text || '/%' then raise exception 'Geçerli bir vergi levhası belgesi yüklenmeli.'; end if;

  select p.active_hood_id into v_hood
  from public.profiles p
  where p.id = v_uid and p.deleted_at is null and p.role in ('sakin', 'admin');

  if v_hood is null or not public.is_hood_member(v_hood) then
    raise exception 'Önce mahalle sakini olarak kaydını tamamlamalısın.';
  end if;

  if exists (
    select 1 from public.businesses b
    join public.business_members bm on bm.business_id = b.id
    where bm.profile_id = v_uid and bm.role = 'sahip' and bm.status = 'active' and b.status = 'pending'
  ) then
    raise exception 'Zaten incelenen bir işletme başvurun var.';
  end if;

  insert into public.businesses (hood_id, owner_id, name, kind, address_public, status, verified, applied_at)
  values (v_hood, v_uid, v_name, v_kind, v_address, 'pending', false, now())
  returning id into v_business;

  insert into public.business_members (business_id, profile_id, role, status, invited_by)
  values (v_business, v_uid, 'sahip', 'active', v_uid);

  insert into public.business_documents (business_id, kind, storage_path, uploaded_by, status)
  values (v_business, 'vergi_levhasi', v_path, v_uid, 'pending');

  return v_business;
end;
$$;
commit;
