begin;
create table if not exists public.institution_leads (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  kind text not null check (kind in ('belediye','muhtar')),
  name text not null,
  il text not null,
  ilce text not null,
  contact_name text not null,
  email text not null,
  phone text,
  note text,
  ip inet,
  status text not null default 'new' check (status in ('new','contacted','converted','rejected')),
  consent_at timestamptz not null default now()
);
create index if not exists institution_leads_created_idx on public.institution_leads (created_at);
create index if not exists institution_leads_ip_idx on public.institution_leads (ip, created_at);
alter table public.institution_leads enable row level security;
revoke all on public.institution_leads from anon, authenticated;
commit;
