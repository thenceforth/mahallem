begin;

-- Kurum sahibi bir sakinin hesabı silinirse kurum kaybolmasın.
-- Önce yönetici devri yapılmalı; doğrudan hesap silme FK tarafından engellenir.
do $$
declare c text;
begin
  select conname into c
  from pg_constraint
  where conrelid = 'public.institutions'::regclass
    and contype = 'f'
    and pg_get_constraintdef(oid) ilike '%(owner_id)%'
  limit 1;
  if c is not null then
    execute format('alter table public.institutions drop constraint %I', c);
  end if;
end $$;

alter table public.institutions
  add constraint institutions_owner_id_fkey
  foreign key (owner_id) references public.profiles(id) on delete restrict;

create or replace function public.admin_institution_managers(p_institution_id uuid)
returns jsonb
language plpgsql stable security definer set search_path = public, auth
as $$
declare
  v_data jsonb;
begin
  if not public.is_admin() then raise exception 'Bu işlem için platform yöneticisi yetkisi gerekli.'; end if;
  select jsonb_build_object(
    'institution', jsonb_build_object(
      'id', i.id, 'kind', i.kind, 'name', i.name, 'il', i.il, 'ilce', i.ilce,
      'status', i.status, 'verified', i.verified, 'owner_id', i.owner_id,
      'owner_name', op.display_name, 'owner_no', op.user_no, 'owner_email', ou.email
    ),
    'managers', coalesce((
      select jsonb_agg(jsonb_build_object(
        'profile_id', p.id, 'display_name', p.display_name, 'user_no', p.user_no,
        'email', u.email, 'role', m.role, 'can_publish', m.can_publish,
        'is_owner', (i.owner_id = p.id), 'joined_at', m.created_at
      ) order by (i.owner_id = p.id) desc, m.created_at asc)
      from public.institution_members m
      join public.profiles p on p.id = m.profile_id
      left join auth.users u on u.id = p.id
      where m.institution_id = i.id and m.status = 'active' and p.deleted_at is null
    ), '[]'::jsonb)
  ) into v_data
  from public.institutions i
  join public.profiles op on op.id = i.owner_id
  left join auth.users ou on ou.id = i.owner_id
  where i.id = p_institution_id;
  if v_data is null then raise exception 'Kurum bulunamadı.'; end if;
  return v_data;
end;
$$;
revoke all on function public.admin_institution_managers(uuid) from public, anon;
grant execute on function public.admin_institution_managers(uuid) to authenticated;

create or replace function public.admin_institution_transfer_owner(
  p_institution_id uuid,
  p_user_no text
)
returns uuid
language plpgsql security definer set search_path = public
as $$
declare
  v_old_owner uuid;
  v_target public.profiles%rowtype;
  v_user_no text := upper(trim(coalesce(p_user_no, '')));
begin
  if not public.is_admin() then raise exception 'Bu işlem için platform yöneticisi yetkisi gerekli.'; end if;
  select owner_id into v_old_owner from public.institutions where id = p_institution_id;
  if v_old_owner is null then raise exception 'Kurum bulunamadı.'; end if;
  if v_user_no = '' then raise exception 'Yeni sahibin sakin numarası gerekli.'; end if;
  if v_user_no !~ '^MH-' then v_user_no := 'MH-' || v_user_no; end if;
  select * into v_target from public.profiles
    where upper(user_no) = v_user_no and deleted_at is null and verified = true
    limit 1;
  if v_target.id is null then raise exception 'Onaylı sakin bulunamadı.'; end if;
  if v_target.id = v_old_owner then raise exception 'Bu sakin zaten kurum sahibi.'; end if;

  insert into public.institution_members(institution_id, profile_id, role, status, can_publish)
  values (p_institution_id, v_target.id, 'sahip', 'active', true)
  on conflict (institution_id, profile_id) do update
    set role = 'sahip', status = 'active', can_publish = true;

  update public.institution_members
    set role = 'yonetici', status = 'active', can_publish = true
    where institution_id = p_institution_id and profile_id = v_old_owner;

  update public.institution_members
    set role = 'yonetici'
    where institution_id = p_institution_id and role = 'sahip' and profile_id <> v_target.id;

  update public.institutions set owner_id = v_target.id
    where id = p_institution_id;

  return v_target.id;
end;
$$;
revoke all on function public.admin_institution_transfer_owner(uuid, text) from public, anon;
grant execute on function public.admin_institution_transfer_owner(uuid, text) to authenticated;

commit;
