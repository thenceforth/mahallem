CREATE OR REPLACE FUNCTION public.institution_management_data(p_institution_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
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
      'id', p.id, 'announcement_id', p.announcement_id, 'body', p.body,
      'category', p.category, 'scope', p.scope, 'created_at', p.created_at,
      'status', p.status, 'official_alert', p.official_alert,
      'removed_at', p.removed_at, 'removed_reason', p.removed_reason,
      'author_id', p.author_id, 'author_display', p.author_display,
      'author_no', p.author_no, 'author_verified', p.author_verified
    ) order by p.created_at desc), '[]'::jsonb)
    into v_posts
    from (
      select q.* from (
        select p.id, p.announcement_id, p.body, p.category, p.scope, p.created_at, p.status,
          p.official_alert, p.removed_at, p.removed_reason,
          p.author_id, p.author_display, p.author_no, p.author_verified,
          row_number() over (
            partition by coalesce(p.announcement_id, p.id)
            order by p.created_at desc, p.id desc
          ) as rn
        from public.posts p
        where p.institution_id = p_institution_id
      ) q where q.rn = 1
      order by q.created_at desc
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
$function$;