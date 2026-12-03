begin;

create table if not exists public.traffic_logs (
  id bigserial primary key,
  created_at timestamptz not null default now(),
  ip inet,
  user_agent text,
  path text,
  event text,
  user_id uuid
);

create index if not exists traffic_logs_created_idx on public.traffic_logs (created_at);
create index if not exists traffic_logs_user_idx on public.traffic_logs (user_id);

alter table public.traffic_logs enable row level security;
revoke all on public.traffic_logs from anon, authenticated;
revoke all on sequence public.traffic_logs_id_seq from anon, authenticated;

create or replace function public.cleanup_traffic_logs()
returns void
language sql
security definer
set search_path = public
as $$
  delete from public.traffic_logs where created_at < now() - interval '2 years';
$$;

commit;
