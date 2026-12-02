-- Silinen grupları 30 gün sonra kalıcı olarak temizle
begin;

create extension if not exists pg_cron with schema extensions;

create or replace function public.purge_deleted_groups()
returns integer
language plpgsql security definer set search_path = public
as $$
declare v_count integer;
begin
  with removed as (
    delete from public.groups
    where deleted_at is not null
      and deleted_at < now() - interval '30 days'
    returning 1
  )
  select count(*) into v_count from removed;
  return v_count;
end;
$$;

revoke all on function public.purge_deleted_groups() from public;
revoke execute on function public.purge_deleted_groups() from anon, authenticated;

do $$
declare jid bigint;
begin
  select jobid into jid from cron.job where jobname = 'mahallemiz-purge-deleted-groups';
  if jid is not null then
    perform cron.unschedule(jid);
  end if;
  perform cron.schedule(
    'mahallemiz-purge-deleted-groups',
    '10 3 * * *',
    'select public.purge_deleted_groups();'
  );
end;
$$;

commit;
