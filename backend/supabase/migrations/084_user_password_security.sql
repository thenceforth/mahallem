begin;
create table if not exists public.user_security (
  profile_id uuid primary key references public.profiles(id) on delete cascade,
  password_set boolean not null default false,
  updated_at timestamptz not null default now()
);
alter table public.user_security enable row level security;
revoke all on public.user_security from anon;
grant select, insert, update on public.user_security to authenticated;
drop policy if exists user_security_self on public.user_security;
create policy user_security_self on public.user_security for all to authenticated
using (profile_id = auth.uid()) with check (profile_id = auth.uid());
alter table public.user_devices add column if not exists trusted boolean not null default true;
commit;
