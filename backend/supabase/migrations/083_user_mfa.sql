begin;
create table if not exists public.user_mfa (
  profile_id uuid primary key references public.profiles(id) on delete cascade,
  factor_id uuid not null,
  friendly_name text,
  enabled boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.user_mfa enable row level security;
revoke all on public.user_mfa from anon;
grant select, insert, update, delete on public.user_mfa to authenticated;
drop policy if exists user_mfa_self on public.user_mfa;
create policy user_mfa_self on public.user_mfa for all to authenticated
using (profile_id = auth.uid()) with check (profile_id = auth.uid());
commit;
