begin;

create or replace function public.admin_revoke_resident_verification(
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
  v_review_id uuid;
  v_note text := nullif(trim(coalesce(p_note, '')), '');
begin
  if not public.is_admin() then
    raise exception 'Bu işlem için platform yöneticisi yetkisi gerekli.';
  end if;

  select role, verified into v_role, v_verified
  from public.profiles
  where id = p_profile_id;

  if v_role is null then raise exception 'Profil bulunamadı.'; end if;
  if v_role = 'admin' then raise exception 'Yönetici hesabının sakin doğrulaması kaldırılamaz.'; end if;
  if not coalesce(v_verified, false) then raise exception 'Bu hesap zaten onaylı sakin değil.'; end if;

  select id into v_review_id
  from public.resident_verifications
  where profile_id = p_profile_id and status = 'approved'
  order by reviewed_at desc nulls last, applied_at desc
  limit 1;

  perform set_config('app.verifying_resident', '1', true);
  update public.profiles set verified = false where id = p_profile_id;
  perform set_config('app.verifying_resident', '0', true);

  if v_review_id is not null then
    update public.resident_verifications
       set status = 'rejected',
           reviewed_at = now(),
           review_note = coalesce(v_note, 'Onay yönetici tarafından kaldırıldı.')
     where id = v_review_id;
  end if;

  insert into public.moderation_actions(moderator_id, target_type, target_id, action, reason)
  values (auth.uid(), 'profile', p_profile_id::text, 'revoke_verification',
          coalesce(v_note, 'Sakin doğrulaması yönetici tarafından kaldırıldı.'));

  return true;
end;
$$;

revoke all on function public.admin_revoke_resident_verification(uuid, text) from public, anon;
grant execute on function public.admin_revoke_resident_verification(uuid, text) to authenticated;

commit;
