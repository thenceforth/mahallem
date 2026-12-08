do $$
declare out text; owner uuid := '5e0063f3-50a3-4297-8357-2dd825a9c0e2'; veli uuid := '566c4708-2eca-4559-b57c-036ef38ffd8b'; ledger_before int; ledger_after int;
begin
  select count(*) into ledger_before from public.group_ledger where group_id = veli;
  update public.institutions set owner_id = '409d3433-4559-41c0-9e8a-2a0217e12bd5' where owner_id = owner; -- test için
  delete from auth.users where id = owner;
  select count(*) into ledger_after from public.group_ledger where group_id = veli;
  select 'veli grubu sahibi=' || coalesce((select owner_id::text from public.groups where id = veli), 'GRUP SİLİNDİ')
    || ' rolü=' || coalesce((select role from public.group_members where group_id = veli and profile_id = '409d3433-4559-41c0-9e8a-2a0217e12bd5'), '-')
    || ' kasa ' || ledger_before || '->' || ledger_after
    || ' | site grubu=' || coalesce((select 'duruyor' from public.groups where id = 'f0ff406d-36ac-4e7c-b5a6-b46031aecc81'), 'silindi (başka üye yok)')
    || ' | bildirim=' || (select count(*) from public.notifications where profile_id = '409d3433-4559-41c0-9e8a-2a0217e12bd5' and title = 'Grup yönetimi sana geçti')
  into out;
  raise exception 'SONUC: %', out;
end $$;
