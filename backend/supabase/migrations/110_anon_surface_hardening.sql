begin;

-- Anonim API yüzeyini küçült: yalnızca gerçekten herkese açık RPC'ler anon çağırabilsin.
create temp table _fn_priv on commit drop as
select p.oid,
       format('%I.%I(%s)', n.nspname, p.proname, pg_get_function_identity_arguments(p.oid)) as sig,
       has_function_privilege('authenticated', p.oid, 'EXECUTE') as auth_ok
from pg_proc p
join pg_namespace n on n.oid = p.pronamespace
where n.nspname = 'public' and p.prokind = 'f';

revoke execute on all functions in schema public from public, anon;
grant execute on all functions in schema public to service_role;

do $$
declare f record;
begin
  for f in select sig from _fn_priv where auth_ok loop
    execute 'grant execute on function ' || f.sig || ' to authenticated';
  end loop;
  for f in select sig from _fn_priv where oid in (
    select p.oid from pg_proc p join pg_namespace n on n.oid=p.pronamespace
    where n.nspname='public' and p.proname in (
      'current_terms_version','hood_ils','hood_ilceler','hood_search',
      'public_hood_provinces','public_hood_districts','public_hood_districts_all',
      'public_hoods_by_district','public_business_site','public_business_site_slugs',
      'group_invite_info'
    )
  ) loop
    execute 'grant execute on function ' || f.sig || ' to anon';
  end loop;
end $$;

commit;
