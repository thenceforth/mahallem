-- Hesap bağlamına bağlı gruplar
alter table public.groups add column if not exists institution_id uuid;
alter table public.groups add column if not exists business_id uuid;
create index if not exists groups_institution_id_idx on public.groups(institution_id) where institution_id is not null;
create index if not exists groups_business_id_idx on public.groups(business_id) where business_id is not null;
alter table public.groups drop constraint if exists groups_account_one_check;
alter table public.groups add constraint groups_account_one_check check (not (institution_id is not null and business_id is not null));


CREATE OR REPLACE FUNCTION public.create_context_group(p_context_kind text, p_context_id uuid, p_name text, p_description text DEFAULT NULL::text, p_kind text DEFAULT 'diger'::text, p_visibility text DEFAULT 'hood'::text)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_uid uuid := auth.uid();
  v_kind text := lower(trim(coalesce(p_context_kind, 'resident')));
  v_name text := trim(coalesce(p_name, ''));
  v_desc text := nullif(trim(coalesce(p_description, '')), '');
  v_group_kind text := lower(trim(coalesce(p_kind, 'diger')));
  v_visibility text := lower(trim(coalesce(p_visibility, 'hood')));
  v_hood_id bigint;
  v_institution_id uuid;
  v_business_id uuid;
  v_group_id uuid;
begin
  if v_uid is null then raise exception 'Giriş gerekli.'; end if;
  if char_length(v_name) < 2 or char_length(v_name) > 120 then raise exception 'Grup adı 2–120 karakter olmalı.'; end if;
  if v_group_kind not in ('topluluk','site','veli','okul','hobi','diger') then v_group_kind := 'diger'; end if;
  if v_visibility not in ('hood','private','invite') then v_visibility := 'hood'; end if;

  if v_kind = 'institution' then
    select i.id, i.hood_id into v_institution_id, v_hood_id
    from public.institutions i
    where i.id = p_context_id and i.status = 'active' and i.verified = true
      and (i.owner_id = v_uid or exists (
        select 1 from public.institution_members m
        where m.institution_id = i.id and m.profile_id = v_uid and m.status = 'active'
      ));
    if v_institution_id is null then raise exception 'Bu kurum adına grup oluşturma yetkin yok.'; end if;
    if v_hood_id is null then
      select h.id into v_hood_id from public.hoods h
      where h.status = 'active'
        and h.il = (select il from public.institutions where id = v_institution_id)
        and ((select ilce from public.institutions where id = v_institution_id) is null
          or h.ilce = (select ilce from public.institutions where id = v_institution_id))
      order by h.name limit 1;
    end if;
  elsif v_kind = 'business' then
    select b.id, b.hood_id into v_business_id, v_hood_id
    from public.businesses b
    where b.id = p_context_id and b.status = 'active'
      and (b.owner_id = v_uid or exists (
        select 1 from public.business_members bm
        where bm.business_id = b.id and bm.profile_id = v_uid and bm.status = 'active'
      ));
    if v_business_id is null then raise exception 'Bu işletme adına grup oluşturma yetkin yok.'; end if;
  elsif v_kind = 'guest' then
    select guest_hood_id into v_hood_id from public.profiles where id = v_uid;
  else
    select active_hood_id into v_hood_id from public.profiles where id = v_uid and public.is_hood_member(active_hood_id);
  end if;

  if v_hood_id is null then raise exception 'Grup için konum bulunamadı.'; end if;
  if v_business_id is null and v_institution_id is null and not public.is_hood_member(v_hood_id) and v_kind <> 'guest' then
    raise exception 'Bu mahallede grup oluşturma yetkin yok.';
  end if;

  insert into public.groups(hood_id, owner_id, name, description, kind, visibility, institution_id, business_id)
  values (v_hood_id, v_uid, v_name, v_desc, v_group_kind, v_visibility, v_institution_id, v_business_id)
  returning id into v_group_id;

  insert into public.group_members(group_id, profile_id, role, status)
  values (v_group_id, v_uid, 'kurucu', 'active');
  return v_group_id;
end;
$function$
