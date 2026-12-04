begin;

create or replace function public.admin_grant_resident_verification(
  p_profile_id uuid,
  p_note text default ''
)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_role text;
  v_verified boolean;
  v_hood bigint;
  v_pending uuid;
  v_note text := nullif(trim(coalesce(p_note, '')), '');
begin
  if not public.is_admin() then
    raise exception 'Bu işlem için platform yöneticisi yetkisi gerekli.';
  end if;

  select role, verified, active_hood_id into v_role, v_verified, v_hood
  from public.profiles
  where id = p_profile_id;

  if v_role is null then raise exception 'Profil bulunamadı.'; end if;
  if v_role = 'admin' then raise exception 'Yönetici hesabı ayrıca sakin doğrulaması gerektirmez.'; end if;
  if coalesce(v_verified, false) then raise exception 'Bu hesap zaten onaylı sakin.'; end if;

  perform set_config('app.verifying_resident', '1', true);
  update public.profiles set verified = true where id = p_profile_id;
  perform set_config('app.verifying_resident', '0', true);

  select id into v_pending
  from public.resident_verifications
  where profile_id = p_profile_id and status = 'pending'
  order by applied_at desc
  limit 1;

  if v_pending is not null then
    update public.resident_verifications
       set status = 'approved', reviewed_at = now(),
           review_note = coalesce(v_note, 'Yönetici tarafından onaylandı.')
     where id = v_pending;
  else
    insert into public.resident_verifications(profile_id, hood_id, status, reviewed_at, review_note)
    values (p_profile_id, v_hood, 'approved', now(), coalesce(v_note, 'Yönetici tarafından onaylandı.'));
  end if;

  insert into public.moderation_actions(moderator_id, target_type, target_id, action, reason)
  values (auth.uid(), 'profile', p_profile_id::text, 'grant_verification',
          coalesce(v_note, 'Sakin doğrulaması yönetici tarafından eklendi.'));

  return true;
end;
$$;

revoke all on function public.admin_grant_resident_verification(uuid, text) from public, anon;
grant execute on function public.admin_grant_resident_verification(uuid, text) to authenticated;

commit;
