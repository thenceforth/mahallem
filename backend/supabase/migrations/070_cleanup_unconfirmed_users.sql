begin;
create or replace function public.cleanup_unconfirmed_auth_users()
returns bigint
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  v_count bigint;
begin
  with removed as (
    delete from auth.users u
    where u.email_confirmed_at is null
      and u.last_sign_in_at is null
      and u.created_at < now() - interval '48 hours'
    returning u.id
  )
  select count(*) into v_count from removed;
  return v_count;
end;
$$;
revoke all on function public.cleanup_unconfirmed_auth_users() from public, anon, authenticated;
commit;
