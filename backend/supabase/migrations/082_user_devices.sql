begin;
create table if not exists public.user_devices (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id) on delete cascade,
  device_id text not null,
  user_agent text,
  last_ip inet,
  first_seen timestamptz not null default now(),
  last_seen timestamptz not null default now(),
  unique (profile_id, device_id)
);
create index if not exists user_devices_profile_idx on public.user_devices (profile_id, last_seen desc);
alter table public.user_devices enable row level security;
revoke all on public.user_devices from anon, authenticated;
commit;
