begin;
drop function if exists public.admin_recovery_requests();
create or replace function public.admin_recovery_requests()
returns table (
  id uuid, reference text, profile_id uuid, email text, contact_email text,
  user_no text, display_name text, hood text, issue text, details text,
  status text, admin_note text, created_at timestamptz, updated_at timestamptz,
  banned_until timestamptz
)
language plpgsql
security definer
set search_path = public, auth
as $$
begin
  if not public.is_admin() then raise exception 'Yetkisiz işlem.'; end if;
  return query select r.id, r.reference, r.profile_id, r.email, r.contact_email,
    r.user_no, r.display_name, r.hood, r.issue, r.details, r.status, r.admin_note,
    r.created_at, r.updated_at, u.banned_until
  from public.account_recovery_requests r
  left join auth.users u on u.id = r.profile_id
  order by case r.status when 'new' then 1 when 'reviewing' then 2 else 3 end, r.created_at desc
  limit 300;
end;
$$;
grant execute on function public.admin_recovery_requests() to authenticated;
commit;
