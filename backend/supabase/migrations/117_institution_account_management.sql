begin;

-- Belediye/muhtarlık kurum hesaplarının iletişim bilgileri
alter table public.institutions add column if not exists contact_phone text;
alter table public.institutions add column if not exists contact_email text;
alter table public.institutions add column if not exists contact_website text;
alter table public.institutions add column if not exists contact_address text;
alter table public.institutions add column if not exists contact_updated_at timestamptz;

-- Kurum adına paylaşım yetkisi üye bazında verilir
alter table public.institution_members add column if not exists can_publish boolean not null default false;
update public.institution_members set can_publish = true where role = 'sahip';

create or replace function public.is_institution_owner(p_id uuid)
returns boolean
language sql stable security definer set search_path = public
as $$
  select exists (
    select 1 from public.institutions i
    where i.id = p_id and i.owner_id = auth.uid()
  ) or exists (
    select 1 from public.institution_members m
    where m.institution_id = p_id and m.profile_id = auth.uid()
      and m.status = 'active' and m.role = 'sahip'
  );
$$;
revoke all on function public.is_institution_owner(uuid) from public, anon;
grant execute on function public.is_institution_owner(uuid) to authenticated;

create or replace function public.institution_public_profile(p_institution_id uuid)
returns table (
  id uuid, kind text, name text, il text, ilce text, avatar_url text, verified boolean,
  contact_phone text, contact_email text, contact_website text, contact_address text
)
language plpgsql stable security definer set search_path = public
as $$
begin
  if auth.uid() is null then raise exception 'Giriş gerekli.'; end if;
  return query
    select i.id, i.kind, i.name, i.il, i.ilce, i.avatar_url, i.verified,
      i.contact_phone, i.contact_email, i.contact_website, i.contact_address
    from public.institutions i
    where i.id = p_institution_id and i.status = 'active';
end;
$$;
revoke all on function public.institution_public_profile(uuid) from public, anon;
grant execute on function public.institution_public_profile(uuid) to authenticated;

create or replace function public.institution_management_data(p_institution_id uuid)
returns jsonb
language plpgsql stable security definer set search_path = public
as $$
declare
  v_inst jsonb;
  v_members jsonb;
  v_posts jsonb;
begin
  if auth.uid() is null then raise exception 'Giriş gerekli.'; end if;
  if not (public.is_institution_owner(p_institution_id) or public.is_admin()) then
    raise exception 'Bu kurumun yönetim yetkisi yok.';
  end if;
  select jsonb_build_object(
    'id', i.id, 'kind', i.kind, 'name', i.name, 'il', i.il, 'ilce', i.ilce,
    'avatar_url', i.avatar_url, 'status', i.status, 'verified', i.verified,
    'contact_phone', i.contact_phone, 'contact_email', i.contact_email,
    'contact_website', i.contact_website, 'contact_address', i.contact_address
  ) into v_inst
  from public.institutions i where i.id = p_institution_id;
  if v_inst is null then raise exception 'Kurum bulunamadı.'; end if;

  select coalesce(jsonb_agg(jsonb_build_object(
    'profile_id', pr.id, 'display_name', pr.display_name, 'user_no', pr.user_no,
    'role', m.role, 'can_publish', m.can_publish, 'status', m.status,
    'verified', pr.verified, 'joined_at', m.created_at
  ) order by case m.role when 'sahip' then 0 when 'yonetici' then 1 else 2 end, pr.display_name), '[]'::jsonb)
  into v_members
  from public.institution_members m
  join public.profiles pr on pr.id = m.profile_id
  where m.institution_id = p_institution_id and m.status = 'active';

  select coalesce(jsonb_agg(jsonb_build_object(
    'id', p.id, 'body', p.body, 'category', p.category, 'scope', p.scope,
    'created_at', p.created_at, 'status', p.status,
    'author_id', p.author_id, 'author_display', p.author_display,
    'author_no', p.author_no, 'author_verified', p.author_verified
  ) order by p.created_at desc), '[]'::jsonb)
  into v_posts
  from (
    select p.id, p.body, p.category, p.scope, p.created_at, p.status,
      p.author_id, p.author_display, p.author_no, p.author_verified
    from public.posts p
    where p.institution_id = p_institution_id
    order by p.created_at desc
    limit 100
  ) p;

  return jsonb_build_object('institution', v_inst, 'members', v_members, 'posts', v_posts);
end;
$$;
revoke all on function public.institution_management_data(uuid) from public, anon;
grant execute on function public.institution_management_data(uuid) to authenticated;

create or replace function public.institution_update_contact(
  p_institution_id uuid,
  p_phone text default null,
  p_email text default null,
  p_website text default null,
  p_address text default null
)
returns void
language plpgsql security definer set search_path = public
as $$
declare
  v_phone text := nullif(trim(coalesce(p_phone, '')), '');
  v_email text := nullif(trim(coalesce(p_email, '')), '');
  v_website text := nullif(trim(coalesce(p_website, '')), '');
  v_address text := nullif(trim(coalesce(p_address, '')), '');
begin
  if auth.uid() is null then raise exception 'Giriş gerekli.'; end if;
  if not (public.is_institution_owner(p_institution_id) or public.is_admin()) then
    raise exception 'Bu kurumun iletişim bilgilerini düzenleme yetkin yok.';
  end if;
  if v_phone is not null and char_length(v_phone) > 40 then raise exception 'Telefon numarası çok uzun.'; end if;
  if v_email is not null and (char_length(v_email) > 160 or v_email !~* '^[^@\s]+@[^@\s]+\.[^@\s]+$') then
    raise exception 'Geçerli bir kurum e-postası gir.';
  end if;
  if v_website is not null then
    if v_website !~* '^https?://' then v_website := 'https://' || v_website; end if;
    if char_length(v_website) > 240 or v_website ~ '\s' then raise exception 'Geçerli bir web sitesi adresi gir.'; end if;
  end if;
  if v_address is not null and char_length(v_address) > 240 then raise exception 'Adres çok uzun.'; end if;
  update public.institutions
  set contact_phone = v_phone, contact_email = v_email, contact_website = v_website,
      contact_address = v_address, contact_updated_at = now()
  where id = p_institution_id;
end;
$$;
revoke all on function public.institution_update_contact(uuid, text, text, text, text) from public, anon;
grant execute on function public.institution_update_contact(uuid, text, text, text, text) to authenticated;

create or replace function public.institution_member_add(
  p_institution_id uuid,
  p_user_no text,
  p_role text default 'yonetici',
  p_can_publish boolean default true
)
returns uuid
language plpgsql security definer set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_profile public.profiles%rowtype;
  v_user_no text := upper(trim(coalesce(p_user_no, '')));
  v_role text := lower(trim(coalesce(p_role, 'yonetici')));
  v_count integer;
begin
  if v_uid is null then raise exception 'Giriş gerekli.'; end if;
  if not (public.is_institution_owner(p_institution_id) or public.is_admin()) then
    raise exception 'Bu kurumda yetkilendirme yapma yetkin yok.';
  end if;
  if v_role not in ('yonetici', 'personel') then v_role := 'yonetici'; end if;
  if v_user_no = '' then raise exception 'Sakin numarası gerekli.'; end if;
  if v_user_no !~ '^MH-' then v_user_no := 'MH-' || v_user_no; end if;

  select * into v_profile from public.profiles
  where upper(user_no) = v_user_no and deleted_at is null
  limit 1;
  if v_profile.id is null then raise exception 'Bu numaraya ait sakin bulunamadı.'; end if;
  if not v_profile.verified then raise exception 'Yalnızca onaylı sakinler kurumda yetkilendirilebilir.'; end if;
  if exists (select 1 from public.institutions i where i.id = p_institution_id and i.owner_id = v_profile.id) then
    raise exception 'Kurum sahibi zaten yetkilidir.';
  end if;
  select count(*) into v_count from public.institution_members where institution_id = p_institution_id and status = 'active';
  if v_count >= 20 and not exists (select 1 from public.institution_members where institution_id = p_institution_id and profile_id = v_profile.id) then
    raise exception 'Bir kurumda en fazla 20 yetkili sakin olabilir.';
  end if;

  insert into public.institution_members(institution_id, profile_id, role, status, can_publish)
  values (p_institution_id, v_profile.id, v_role, 'active', coalesce(p_can_publish, true))
  on conflict (institution_id, profile_id) do update
    set role = excluded.role, status = 'active', can_publish = excluded.can_publish;
  return v_profile.id;
end;
$$;
revoke all on function public.institution_member_add(uuid, text, text, boolean) from public, anon;
grant execute on function public.institution_member_add(uuid, text, text, boolean) to authenticated;

create or replace function public.institution_member_update(
  p_institution_id uuid,
  p_profile_id uuid,
  p_can_publish boolean,
  p_role text default null
)
returns void
language plpgsql security definer set search_path = public
as $$
declare
  v_role text := lower(trim(coalesce(p_role, '')));
begin
  if auth.uid() is null then raise exception 'Giriş gerekli.'; end if;
  if not (public.is_institution_owner(p_institution_id) or public.is_admin()) then
    raise exception 'Bu kurumda yetkilendirme yapma yetkin yok.';
  end if;
  if exists (select 1 from public.institutions where id = p_institution_id and owner_id = p_profile_id) then
    raise exception 'Kurum sahibinin yetkisi değiştirilemez.';
  end if;
  if v_role <> '' and v_role not in ('yonetici', 'personel') then raise exception 'Geçersiz rol.'; end if;
  update public.institution_members
  set can_publish = coalesce(p_can_publish, false),
      role = case when v_role = '' then role else v_role end,
      status = 'active'
  where institution_id = p_institution_id and profile_id = p_profile_id;
  if not found then raise exception 'Yetkili sakin bulunamadı.'; end if;
end;
$$;
revoke all on function public.institution_member_update(uuid, uuid, boolean, text) from public, anon;
grant execute on function public.institution_member_update(uuid, uuid, boolean, text) to authenticated;

create or replace function public.institution_member_remove(
  p_institution_id uuid,
  p_profile_id uuid
)
returns void
language plpgsql security definer set search_path = public
as $$
begin
  if auth.uid() is null then raise exception 'Giriş gerekli.'; end if;
  if not (public.is_institution_owner(p_institution_id) or public.is_admin()) then
    raise exception 'Bu kurumda yetkilendirme yapma yetkin yok.';
  end if;
  if exists (select 1 from public.institutions where id = p_institution_id and owner_id = p_profile_id) then
    raise exception 'Kurum sahibi çıkarılamaz.';
  end if;
  delete from public.institution_members where institution_id = p_institution_id and profile_id = p_profile_id;
end;
$$;
revoke all on function public.institution_member_remove(uuid, uuid) from public, anon;
grant execute on function public.institution_member_remove(uuid, uuid) to authenticated;

commit;
