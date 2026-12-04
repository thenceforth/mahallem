begin;

create or replace function public.expire_stale_auth_sessions()
returns integer
language plpgsql
security definer
set search_path = auth, public
as $$
declare v_count integer := 0;
begin
  delete from auth.sessions
  where created_at < now() - interval '30 days';
  get diagnostics v_count = row_count;
  return v_count;
end;
$$;
revoke all on function public.expire_stale_auth_sessions() from public, anon, authenticated;

do $$
declare jid bigint;
begin
  select jobid into jid from cron.job where jobname = 'mahallemiz-expire-stale-auth-sessions';
  if jid is not null then perform cron.unschedule(jid); end if;
  perform cron.schedule('mahallemiz-expire-stale-auth-sessions', '10 4 * * *', 'select public.expire_stale_auth_sessions();');
end $$;

commit;
