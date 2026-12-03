begin;
create table if not exists public.auth_email_requests (
  id bigserial primary key,
  created_at timestamptz not null default now(),
  ip inet,
  email text not null
);
create index if not exists auth_email_requests_created_idx on public.auth_email_requests (created_at);
create index if not exists auth_email_requests_email_idx on public.auth_email_requests (email);
alter table public.auth_email_requests enable row level security;
revoke all on public.auth_email_requests from anon, authenticated;
revoke all on sequence public.auth_email_requests_id_seq from anon, authenticated;
commit;
