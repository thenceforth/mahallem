begin;
create table if not exists public.auth_email_rejections (
  id uuid primary key default gen_random_uuid(),
  token uuid not null unique default gen_random_uuid(),
  email text not null,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default (now() + interval '24 hours'),
  used_at timestamptz
);
create index if not exists auth_email_rejections_token_idx on public.auth_email_rejections (token);
alter table public.auth_email_rejections enable row level security;
revoke all on public.auth_email_rejections from anon, authenticated;

create or replace function public.lookup_auth_user_id(p_email text)
returns uuid
language sql
stable
security definer
set search_path = public, auth
as $$
  select id from auth.users where lower(email) = lower(trim(p_email)) limit 1;
$$;
revoke all on function public.lookup_auth_user_id(text) from public, anon, authenticated;
grant execute on function public.lookup_auth_user_id(text) to service_role;

create or replace function public.cleanup_auth_email_rejections()
returns void
language sql
security definer
set search_path = public
as $$
  delete from public.auth_email_rejections where expires_at < now() - interval '1 day';
$$;
commit;
