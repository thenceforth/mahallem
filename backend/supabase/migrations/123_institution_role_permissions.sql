begin;

-- Kurum bilgilerini düzenleyebilen roller: sahip ve yetkili.
-- Personel yalnızca paylaşım yapar; kurum bilgilerini değiştiremez.
create or replace function public.is_institution_info_editor(p_id uuid)
returns boolean
language sql stable security definer set search_path = public
as $$
  select exists (
    select 1 from public.institutions i
    where i.id = p_id and i.owner_id = auth.uid()
  ) or exists (
    select 1 from public.institution_members m
    where m.institution_id = p_id and m.profile_id = auth.uid()
      and m.status = 'active' and m.role in ('sahip', 'yonetici')
  );
$$;
revoke all on function public.is_institution_info_editor(uuid) from public, anon;
grant execute on function public.is_institution_info_editor(uuid) to authenticated;

create or replace function public.institution_management_data(p_institution_id uuid)
returns jsonb
language plpgsql stable security definer set search_path = public
as $$
declare
  v_inst jsonb;
  v_members jsonb := '[]'::jsonb;
  v_posts jsonb := '[]'::jsonb;
  v_owner boolean;
  v_role text;
begin
  if auth.uid() is null then raise exception 'Giriş gerekli.'; end if;
  if not (public.is_institution_info_editor(p_institution_id) or public.is_admin()) then
    raise exception 'Bu kurumun yönetim yetkisi yok.';
  end if;
  v_owner := public.is_institution_owner(p_institution_id) or public.is_admin();

  select case when i.owner_id = auth.uid() then 'sahip'
              else coalesce((select m.role from public.institution_members m
                             where m.institution_id = i.id and m.profile_id = auth.uid()
                               and m.status = 'active' limit 1), 'personel') end
    into v_role
    from public.institutions i where i.id = p_institution_id;

  select jsonb_build_object(
    'id', i.id, 'kind', i.kind, 'name', i.name, 'il', i.il, 'ilce', i.ilce,
    'avatar_url', i.avatar_url, 'status', i.status, 'verified', i.verified,
    'contact_phone', i.contact_phone, 'contact_email', i.contact_email,
    'contact_website', i.contact_website, 'contact_address', i.contact_address
  ) into v_inst
  from public.institutions i where i.id = p_institution_id;
  if v_inst is null then raise exception 'Kurum bulunamadı.'; end if;

  if v_owner then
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
  end if;

  return jsonb_build_object(
    'institution', v_inst,
    'members', v_members,
    'posts', v_posts,
    'permissions', jsonb_build_object(
      'role', v_role,
      'edit_info', true,
      'manage_members', v_owner,
      'view_authors', v_owner
    )
  );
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
  if not (public.is_institution_info_editor(p_institution_id) or public.is_admin()) then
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

create or replace function public.set_institution_avatar(p_institution_id uuid, p_avatar_url text)
returns void
language plpgsql security definer set search_path = public
as $$
begin
  if auth.uid() is null then raise exception 'Giriş gerekli.'; end if;
  if not (public.is_institution_info_editor(p_institution_id) or public.is_admin()) then
    raise exception 'Bu kurumun bilgilerini düzenleme yetkin yok.';
  end if;
  update public.institutions
    set avatar_url = nullif(trim(coalesce(p_avatar_url, '')), '')
    where id = p_institution_id;
end;
$$;
revoke all on function public.set_institution_avatar(uuid, text) from public, anon;
grant execute on function public.set_institution_avatar(uuid, text) to authenticated;

commit;
