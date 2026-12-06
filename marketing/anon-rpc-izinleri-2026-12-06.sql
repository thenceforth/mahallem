
do $$
declare
  r record;
  keep_public text[] := array[
    'hood_ilceler','hood_ils','hood_search','current_terms_version','group_invite_info',
    'public_business_site','public_business_site_slugs','public_hood_districts',
    'public_hood_districts_all','public_hood_provinces','public_hoods_by_district'
  ];
begin
  for r in
    select p.oid::regprocedure as sig, p.proname
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public'
      and p.proname not in (select unnest(keep_public))
  loop
    execute 'revoke execute on function ' || r.sig || ' from public, anon';
    execute 'grant execute on function ' || r.sig || ' to authenticated';
  end loop;
end $$;
