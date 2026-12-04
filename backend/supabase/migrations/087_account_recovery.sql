begin;
create table if not exists public.account_recovery_requests (
  id uuid primary key default gen_random_uuid(),
  reference text not null unique default ('KR-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8))),
  profile_id uuid references public.profiles(id) on delete set null,
  email text not null,
  contact_email text,
  user_no text,
  display_name text,
  hood text,
  issue text not null default 'account_stolen',
  details text,
  status text not null default 'new' check (status in ('new','reviewing','resolved','rejected')),
  admin_note text,
  ip inet,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  reviewed_at timestamptz,
  reviewed_by uuid
);
create index if not exists account_recovery_created_idx on public.account_recovery_requests (created_at desc);
create index if not exists account_recovery_ip_idx on public.account_recovery_requests (ip, created_at desc);
alter table public.account_recovery_requests enable row level security;
revoke all on public.account_recovery_requests from anon, authenticated;

create or replace function public.find_profile_by_email(p_email text)
returns uuid
language sql
stable
security definer
set search_path = public, auth
as $$
  select p.id
  from auth.users u
  join public.profiles p on p.id = u.id
  where lower(u.email) = lower(trim(p_email))
  limit 1;
$$;
revoke all on function public.find_profile_by_email(text) from public, anon, authenticated;
grant execute on function public.find_profile_by_email(text) to service_role;

create or replace function public.admin_recovery_requests()
returns table (
  id uuid, reference text, profile_id uuid, email text, contact_email text,
  user_no text, display_name text, hood text, issue text, details text,
  status text, admin_note text, created_at timestamptz, updated_at timestamptz
)
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_admin() then raise exception 'Yetkisiz işlem.'; end if;
  return query select r.id, r.reference, r.profile_id, r.email, r.contact_email,
    r.user_no, r.display_name, r.hood, r.issue, r.details, r.status, r.admin_note,
    r.created_at, r.updated_at
  from public.account_recovery_requests r
  order by case r.status when 'new' then 1 when 'reviewing' then 2 else 3 end, r.created_at desc
  limit 300;
end;
$$;
grant execute on function public.admin_recovery_requests() to authenticated;

create or replace function public.admin_update_recovery_request(p_id uuid, p_status text, p_note text default null)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_admin() then raise exception 'Yetkisiz işlem.'; end if;
  if p_status not in ('new','reviewing','resolved','rejected') then raise exception 'Geçersiz durum.'; end if;
  update public.account_recovery_requests
     set status = p_status,
         admin_note = coalesce(p_note, admin_note),
         updated_at = now(),
         reviewed_at = case when p_status in ('resolved','rejected') then now() else reviewed_at end,
         reviewed_by = auth.uid()
   where id = p_id;
end;
$$;
grant execute on function public.admin_update_recovery_request(uuid, text, text) to authenticated;

create or replace function public.admin_revoke_user_sessions(p_profile_id uuid)
returns void
language plpgsql
security definer
set search_path = public, auth
as $$
begin
  if not public.is_admin() then raise exception 'Yetkisiz işlem.'; end if;
  delete from auth.refresh_tokens where user_id = p_profile_id::text;
  delete from auth.sessions where user_id = p_profile_id;
  update public.user_devices
     set revoked_at = now(), trusted = false
   where profile_id = p_profile_id and revoked_at is null;
end;
$$;
grant execute on function public.admin_revoke_user_sessions(uuid) to authenticated;

create or replace function public.admin_reset_user_mfa(p_profile_id uuid)
returns void
language plpgsql
security definer
set search_path = public, auth
as $$
begin
  if not public.is_admin() then raise exception 'Yetkisiz işlem.'; end if;
  delete from auth.mfa_factors where user_id = p_profile_id;
  delete from public.user_mfa where profile_id = p_profile_id;
end;
$$;
grant execute on function public.admin_reset_user_mfa(uuid) to authenticated;

create or replace function public.admin_set_user_ban(p_profile_id uuid, p_banned boolean)
returns void
language plpgsql
security definer
set search_path = public, auth
as $$
begin
  if not public.is_admin() then raise exception 'Yetkisiz işlem.'; end if;
  update auth.users
     set banned_until = case when p_banned then now() + interval '30 days' else null end,
         updated_at = now()
   where id = p_profile_id;
end;
$$;
grant execute on function public.admin_set_user_ban(uuid, boolean) to authenticated;
commit;
