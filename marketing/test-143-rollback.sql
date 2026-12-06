-- rollback test 143: personel + operasyon erişimi
do $$
declare
  m uuid := gen_random_uuid(); s uuid := gen_random_uuid(); r uuid := gen_random_uuid();
  g uuid := gen_random_uuid(); sno text; t uuid; n int; failed boolean;
begin
  insert into auth.users (id, aud, role, email, raw_user_meta_data) values
    (m,'authenticated','authenticated','m143@t.test','{"display_name":"Mgr"}'),
    (s,'authenticated','authenticated','s143@t.test','{"display_name":"Stf"}'),
    (r,'authenticated','authenticated','r143@t.test','{"display_name":"Res"}');
  insert into public.groups (id, hood_id, owner_id, name, kind) values (g,(select id from public.hoods limit 1),m,'T143','site');
  insert into public.group_members (group_id, profile_id, role, status) values (g,r,'uye','active');
  select user_no into sno from public.profiles where id = s;

  perform set_config('request.jwt.claims', json_build_object('sub',m,'role','authenticated')::text, true);
  set local role authenticated;
  -- yönetici personel ekler
  begin perform public.group_staff_add(g,'ZZZZZZ','Güvenlik'); raise exception 'NOFAIL-unknown'; exception when others then if sqlerrm like 'NOFAIL%' then raise; end if; end;
  perform public.group_staff_add(g, lower(sno), 'Güvenlik');
  select count(*) into n from public.group_staff_list(g); if n <> 1 then raise exception 'staff list % ', n; end if;
  perform public.group_shift_add(g, current_date, '08:00', '16:00', null, 'x', s);
  t := public.group_ops_task_add(g,'Havuz kontrol','d',current_date,s);

  -- sakin hiçbir operasyon verisini göremez
  perform set_config('request.jwt.claims', json_build_object('sub',r,'role','authenticated')::text, true);
  failed := false; begin perform * from public.group_staff_list(g); exception when others then failed := true; end; if not failed then raise exception 'resident staff_list'; end if;
  failed := false; begin perform * from public.group_shift_list(g); exception when others then failed := true; end; if not failed then raise exception 'resident shift_list'; end if;
  failed := false; begin perform * from public.group_plate_list(g); exception when others then failed := true; end; if not failed then raise exception 'resident plate_list'; end if;
  failed := false; begin perform * from public.group_ops_tasks_list(g); exception when others then failed := true; end; if not failed then raise exception 'resident tasks'; end if;
  failed := false; begin perform * from public.group_incident_list(g); exception when others then failed := true; end; if not failed then raise exception 'resident incidents'; end if;
  failed := false; begin perform public.group_incident_add(g,'ariza','x','y'); exception when others then failed := true; end; if not failed then raise exception 'resident incident add'; end if;
  select count(*) into n from public.my_staff_sites(); if n <> 0 then raise exception 'resident my_staff_sites'; end if;

  -- personel (grup üyesi değil) çalışır
  perform set_config('request.jwt.claims', json_build_object('sub',s,'role','authenticated')::text, true);
  select count(*) into n from public.my_staff_sites(); if n <> 1 then raise exception 'staff my_staff_sites'; end if;
  select count(*) into n from public.group_shift_list(g); if n <> 1 then raise exception 'staff shifts'; end if;
  perform public.group_plate_add(g,'16 ABC 123','', 'giris','n');
  select count(*) into n from public.group_plate_list(g); if n <> 1 then raise exception 'staff plates'; end if;
  select count(*) into n from public.group_ops_tasks_list(g); if n <> 1 then raise exception 'staff tasks'; end if;
  perform public.group_ops_task_done(t, true);
  perform public.group_incident_add(g,'ariza','Asansör arızası','B blok');
  failed := false; begin perform * from public.group_staff_list(g); exception when others then failed := true; end; if not failed then raise exception 'staff sees staff list'; end if;
  failed := false; begin perform public.group_ops_task_add(g,'x','y',null,null); exception when others then failed := true; end; if not failed then raise exception 'staff added task'; end if;
  failed := false; begin perform public.group_staff_add(g, sno, 'x'); exception when others then failed := true; end; if not failed then raise exception 'staff added staff'; end if;

  -- personel çıkarılınca erişim kapanır
  perform set_config('request.jwt.claims', json_build_object('sub',m,'role','authenticated')::text, true);
  perform public.group_staff_remove(g, s);
  perform set_config('request.jwt.claims', json_build_object('sub',s,'role','authenticated')::text, true);
  failed := false; begin perform * from public.group_shift_list(g); exception when others then failed := true; end; if not failed then raise exception 'removed staff still sees shifts'; end if;
  reset role;
  raise exception 'TEST-OK 143';
end $$;
