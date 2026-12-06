-- rollback test 144: işletme ekibi + işleyiş
do $$
declare
  m uuid := gen_random_uuid(); s uuid := gen_random_uuid(); c uuid := gen_random_uuid();
  b uuid := gen_random_uuid(); sno text; t uuid; l uuid; n int; failed boolean;
begin
  insert into auth.users (id, aud, role, email, raw_user_meta_data) values
    (m,'authenticated','authenticated','m144@t.test','{"display_name":"Owner"}'),
    (s,'authenticated','authenticated','s144@t.test','{"display_name":"Stf"}'),
    (c,'authenticated','authenticated','c144@t.test','{"display_name":"Cust"}');
  insert into public.businesses (id, hood_id, owner_id, name) values (b,(select id from public.hoods limit 1),m,'T144');
  insert into public.business_modules (business_id, module_id) values (b,'ekip');
  select user_no into sno from public.profiles where id = s;

  perform set_config('request.jwt.claims', json_build_object('sub',m,'role','authenticated')::text, true);
  set local role authenticated;
  failed := false; begin perform public.business_staff_add(b,'ZZZZZZ','x'); exception when others then failed := true; end; if not failed then raise exception 'unknown no accepted'; end if;
  perform public.business_staff_add(b, lower(sno), 'Kasiyer');
  select count(*) into n from public.business_staff_list(b); if n <> 1 then raise exception 'list %', n; end if;
  t := public.business_task_add(b,'Vitrin temizliği','d',current_date,s);
  perform public.business_shift_add(b, s, current_date + 1, '09:00','17:00','x');

  -- müşteri hiçbir şey göremez
  perform set_config('request.jwt.claims', json_build_object('sub',c,'role','authenticated')::text, true);
  failed := false; begin perform * from public.business_task_list(b); exception when others then failed := true; end; if not failed then raise exception 'cust tasks'; end if;
  failed := false; begin perform * from public.business_shift_list(b); exception when others then failed := true; end; if not failed then raise exception 'cust shifts'; end if;
  failed := false; begin perform * from public.business_log_list(b); exception when others then failed := true; end; if not failed then raise exception 'cust log'; end if;
  failed := false; begin perform * from public.business_staff_list(b); exception when others then failed := true; end; if not failed then raise exception 'cust staff'; end if;
  select count(*) into n from public.my_staff_businesses(); if n <> 0 then raise exception 'cust my_staff'; end if;

  -- personel
  perform set_config('request.jwt.claims', json_build_object('sub',s,'role','authenticated')::text, true);
  select count(*) into n from public.my_staff_businesses(); if n <> 1 then raise exception 'staff my_staff'; end if;
  select count(*) into n from public.business_task_list(b); if n <> 1 then raise exception 'staff tasks'; end if;
  perform public.business_task_done(t, true);
  select count(*) into n from public.business_shift_list(b); if n <> 1 then raise exception 'staff shifts'; end if;
  perform public.business_log_add(b,'eksik','Kağıt bitti','');
  l := public.business_leave_request(b, current_date + 5, current_date + 6, 'Düğün');
  failed := false; begin perform * from public.business_staff_list(b); exception when others then failed := true; end; if not failed then raise exception 'staff sees staff list'; end if;
  failed := false; begin perform public.business_task_add(b,'x','y',null,null); exception when others then failed := true; end; if not failed then raise exception 'staff added task'; end if;
  failed := false; begin perform public.business_leave_decide(l, true); exception when others then failed := true; end; if not failed then raise exception 'staff decided own leave'; end if;
  failed := false; begin perform public.business_staff_add(b, sno, 'x'); exception when others then failed := true; end; if not failed then raise exception 'staff added staff'; end if;

  -- yönetici izni onaylar; izinli güne vardiya eklenemez
  perform set_config('request.jwt.claims', json_build_object('sub',m,'role','authenticated')::text, true);
  perform public.business_leave_decide(l, true);
  failed := false; begin perform public.business_shift_add(b, s, current_date + 5, '09:00','17:00',''); exception when others then failed := true; end; if not failed then raise exception 'shift on leave day'; end if;
  perform public.business_staff_remove(b, s);

  -- çıkarılan personel erişemez; modül kapanınca yönetici de erişemez
  perform set_config('request.jwt.claims', json_build_object('sub',s,'role','authenticated')::text, true);
  failed := false; begin perform * from public.business_shift_list(b); exception when others then failed := true; end; if not failed then raise exception 'removed staff still sees'; end if;
  reset role;
  update public.business_modules set disabled_at = now() where business_id = b;
  perform set_config('request.jwt.claims', json_build_object('sub',m,'role','authenticated')::text, true);
  set local role authenticated;
  failed := false; begin perform * from public.business_task_list(b); exception when others then failed := true; end; if not failed then raise exception 'module off but still works'; end if;
  reset role;
  raise exception 'TEST-OK 144';
end $$;
