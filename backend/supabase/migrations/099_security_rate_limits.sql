begin;
create table if not exists public.security_rate_limits (
  key text primary key,
  window_start timestamptz not null default now(),
  hits integer not null default 0,
  updated_at timestamptz not null default now()
);
alter table public.security_rate_limits enable row level security;
revoke all on public.security_rate_limits from anon, authenticated;

create or replace function public.security_bump_rate_limit(p_key text, p_limit integer default 60, p_window_seconds integer default 60)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_key text := left(coalesce(p_key, ''), 180);
  v_limit integer := least(greatest(coalesce(p_limit,60),1),10000);
  v_window integer := least(greatest(coalesce(p_window_seconds,60),1),86400);
  v_allowed boolean := true;
begin
  if v_key = '' then return true; end if;
  insert into public.security_rate_limits(key, window_start, hits, updated_at)
  values (v_key, now(), 1, now())
  on conflict (key) do update set
    hits = case when security_rate_limits.window_start < now() - make_interval(secs => v_window) then 1 else security_rate_limits.hits + 1 end,
    window_start = case when security_rate_limits.window_start < now() - make_interval(secs => v_window) then now() else security_rate_limits.window_start end,
    updated_at = now()
  returning (security_rate_limits.hits <= v_limit) into v_allowed;
  return v_allowed;
end;
$$;
revoke all on function public.security_bump_rate_limit(text, integer, integer) from public;
grant execute on function public.security_bump_rate_limit(text, integer, integer) to service_role;

create or replace function public.cleanup_security_rate_limits()
returns void language sql security definer set search_path = public as $$
  delete from public.security_rate_limits where updated_at < now() - interval '1 day';
$$;
revoke all on function public.cleanup_security_rate_limits() from public;
grant execute on function public.cleanup_security_rate_limits() to service_role;
commit;
