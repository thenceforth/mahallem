begin;
alter table public.user_devices add column if not exists session_id uuid;
alter table public.user_devices add column if not exists revoked_at timestamptz;
grant select on public.user_devices to authenticated;
drop policy if exists user_devices_self_read on public.user_devices;
create policy user_devices_self_read on public.user_devices
for select to authenticated using (profile_id = auth.uid());

create or replace function public.revoke_user_session(p_profile_id uuid, p_session_id uuid)
returns boolean
language plpgsql
security definer
set search_path = public, auth
as $$
begin
  if auth.role() <> 'service_role' then
    raise exception 'Yetkisiz işlem.';
  end if;
  if p_profile_id is null or p_session_id is null then return false; end if;
  delete from auth.refresh_tokens where user_id = p_profile_id::text and session_id = p_session_id;
  delete from auth.sessions where id = p_session_id and user_id = p_profile_id;
  return true;
end;
$$;
revoke all on function public.revoke_user_session(uuid, uuid) from public, anon, authenticated;
grant execute on function public.revoke_user_session(uuid, uuid) to service_role;
commit;
