do $$
declare
  o uuid := gen_random_uuid(); r1 uuid := gen_random_uuid(); r2 uuid := gen_random_uuid(); r3 uuid := gen_random_uuid(); adm uuid := gen_random_uuid();
  u uuid; h bigint; b uuid; j uuid; j2 uuid; n int; st text; cat jsonb; ok boolean; msg text;
begin
  select id into h from public.hoods limit 1;
  foreach u in array array[o, r1, r2, r3, adm] loop
    insert into auth.users (id, email, aud, role, raw_user_meta_data) values (u, 't141-' || u || '@test.invalid', 'authenticated', 'authenticated', '{"display_name":"Test"}'::jsonb);
  end loop;
  update public.profiles set role = 'admin' where id = adm;
  foreach u in array array[o, r1, r2, r3, adm] loop
    perform set_config('request.jwt.claims', json_build_object('sub', u, 'role', 'authenticated')::text, true);
    set local role authenticated;
    perform public.accept_terms(public.current_terms_version());
    perform public.confirm_age('2026-01');
    perform public.join_hood(h);
    reset role;
  end loop;

  insert into public.businesses (hood_id, owner_id, name, kind, address_public, status, verified, applied_at)
    values (h, o, 'Test Firma 141', 'kafe', 'Test', 'active', true, now()) returning id into b;
  insert into public.business_members (business_id, profile_id, role, status, invited_by) values (b, o, 'sahip', 'active', o);
  insert into public.business_modules (business_id, module_id) values (b, 'ilan') on conflict do nothing;
  insert into public.business_sites (business_id, slug, headline, published, updated_at) values (b, 't141-slug', 'Test', true, now());

  -- işletme ilan açar
  perform set_config('request.jwt.claims', json_build_object('sub', o, 'role', 'authenticated')::text, true);
  set local role authenticated;
  j := public.job_save(b, null, 'Garson aranıyor', 'Test açıklama', 'tam', null, null, 'active');
  j2 := public.job_save(b, null, 'Aşçı yardımcısı', null, 'yari', null, null, 'active');
  -- kendi ilanını şikâyet edemez
  begin perform public.job_report(j, 'uygunsuz', ''); raise exception 'FAIL own-report allowed'; exception when others then
    if sqlerrm like 'FAIL%' then raise; end if; end;
  reset role;

  -- herkese açık katalogda görünür
  cat := public.public_business_catalog('t141-slug');
  if jsonb_array_length(cat->'jobs') <> 2 then raise exception 'FAIL catalog jobs %', cat; end if;

  -- geçersiz neden
  perform set_config('request.jwt.claims', json_build_object('sub', r1, 'role', 'authenticated')::text, true);
  set local role authenticated;
  begin perform public.job_report(j, 'xyz', ''); raise exception 'FAIL bad reason'; exception when others then
    if sqlerrm like 'FAIL%' then raise; end if; end;
  perform public.job_report(j, 'sahte', 'not');
  -- tekrar şikâyet engeli
  begin perform public.job_report(j, 'sahte', ''); raise exception 'FAIL dup'; exception when others then
    if sqlerrm like 'FAIL%' then raise; end if; end;
  reset role;
  select status into st from public.business_jobs where id = j; if st <> 'active' then raise exception 'FAIL early hide %', st; end if;

  perform set_config('request.jwt.claims', json_build_object('sub', r2, 'role', 'authenticated')::text, true);
  set local role authenticated; perform public.job_report(j, 'dolandiricilik', ''); reset role;
  select status into st from public.business_jobs where id = j; if st <> 'active' then raise exception 'FAIL hide at 2 %', st; end if;

  perform set_config('request.jwt.claims', json_build_object('sub', r3, 'role', 'authenticated')::text, true);
  set local role authenticated; perform public.job_report(j, 'ayrimci', ''); reset role;
  select status into st from public.business_jobs where id = j; if st <> 'hidden' then raise exception 'FAIL not hidden at 3 %', st; end if;

  -- diğer ilan etkilenmez; katalog ve liste yalnızca aktif olanı gösterir
  cat := public.public_business_catalog('t141-slug');
  if jsonb_array_length(cat->'jobs') <> 1 then raise exception 'FAIL catalog after hide %', cat; end if;
  perform set_config('request.jwt.claims', json_build_object('sub', r1, 'role', 'authenticated')::text, true);
  set local role authenticated;
  if exists (select 1 from jsonb_array_elements(public.jobs_list('mahalle')) e where e->>'id' = j::text) then raise exception 'FAIL hidden in list'; end if;
  begin perform public.job_apply(j, 'x', ''); raise exception 'FAIL apply hidden'; exception when others then
    if sqlerrm like 'FAIL%' then raise; end if; end;
  reset role;

  -- bildirim sahibe gitti
  select count(*) into n from public.notifications where profile_id = o and title = 'İş ilanın incelemeye alındı';
  if n <> 1 then raise exception 'FAIL notif %', n; end if;

  -- işletme gizli ilanı yeniden açamaz
  perform set_config('request.jwt.claims', json_build_object('sub', o, 'role', 'authenticated')::text, true);
  set local role authenticated;
  begin perform public.job_save(b, j, 'Garson aranıyor', 'x', 'tam', null, null, 'active'); raise exception 'FAIL reopen hidden'; exception when others then
    if sqlerrm like 'FAIL%' then raise; end if; end;
  reset role;

  -- admin: şikâyet listesi ilanı gösterir, geri yükler
  perform set_config('request.jwt.claims', json_build_object('sub', adm, 'role', 'authenticated')::text, true);
  set local role authenticated;
  select count(*) into n from public.admin_reports() x where x.target_type = 'job' and x.preview like 'Garson%';
  if n <> 3 then raise exception 'FAIL admin_reports %', n; end if;
  perform public.admin_moderate_content('job', j::text, 'restore', 'test');
  reset role;
  select status into st from public.business_jobs where id = j; if st <> 'active' then raise exception 'FAIL restore %', st; end if;
  perform set_config('request.jwt.claims', json_build_object('sub', adm, 'role', 'authenticated')::text, true);
  set local role authenticated;
  perform public.admin_moderate_content('job', j::text, 'remove', 'test');
  reset role;
  if exists (select 1 from public.business_jobs where id = j) then raise exception 'FAIL remove'; end if;

  raise exception 'TEST-OK 141';
end $$;
