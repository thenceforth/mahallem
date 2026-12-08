-- Geri alınan uçtan uca test
do $$
declare
  v_owner uuid := '5e0063f3-50a3-4297-8357-2dd825a9c0e2';
  v_res uuid := '92143a94-4061-419a-bd82-28582648ae22';
  v_inst uuid := 'b1d3e4ae-3279-4051-a55f-56899585a161';
  req uuid; g1 uuid; g2 uuid; g3 uuid; t uuid; h uuid; c uuid; o jsonb; out text := ''; e text; n int;
  procedure_dummy int;
begin
  -- sakin: doğrudan açamaz
  perform set_config('request.jwt.claims', json_build_object('sub', v_res, 'role', 'authenticated')::text, true);
  begin perform public.create_context_group('resident', null, 'X', null, 'gonullu', 'hood'); out := 'doğrudan açtı(HATA)';
  exception when others then out := 'doğrudan engel: ok'; end;
  select count(*) into n from public.team_request_institutions() x where x.id = v_inst;
  out := out || ' | kurum listede=' || n;
  req := public.group_request_create(v_inst, 'Sahil gönüllüleri', 'Park ve sahil temizliği', 'gonullu');
  -- kurum sahibi onaylar
  perform set_config('request.jwt.claims', json_build_object('sub', v_owner, 'role', 'authenticated')::text, true);
  select count(*) into n from public.group_requests_for_institution(v_inst);
  out := out || ' | bekleyen=' || n;
  g1 := public.group_request_decide(req, true, null);
  out := out || ' | grup açıldı vis=' || (select visibility from public.groups where id = g1) || ' sahibi sakin=' || ((select owner_id from public.groups where id = g1) = v_res);
  select count(*) into n from public.notifications where profile_id = v_owner and context = 'inst:' || v_inst and created_at >= now() - interval '5 seconds';
  out := out || ' | kurum bildirimi=' || n;
  -- kurum yöneticisi gönüllü grubunda görev açar
  t := public.team_vol_task_save(g1, 'Sahil temizliği', 'Eldiven getir', now() + interval '3 days', 'İskele önü', 2);
  -- sakin katılır
  perform set_config('request.jwt.claims', json_build_object('sub', v_res, 'role', 'authenticated')::text, true);
  perform public.team_vol_signup(t, true);
  perform public.team_vol_skill(g1, 'Ehliyet, ilk yardım');
  o := public.team_overview(g1);
  out := out || ' | gonullu: görev=' || jsonb_array_length(o->'tasks') || ' katıldım=' || (o->'tasks'->0->>'mine') || ' yönetici=' || (o->>'can_manage');
  -- yaşlılara yardım (kurum açar)
  perform set_config('request.jwt.claims', json_build_object('sub', v_owner, 'role', 'authenticated')::text, true);
  g2 := public.create_context_group('institution', v_inst, 'Yaşlılara yardım', null, 'yardim', 'hood');
  insert into public.group_members (group_id, profile_id, role, status) values (g2, v_res, 'uye', 'active');
  h := public.team_help_add(g2, 'market', 'Gül sokak', 'Pazartesi ekmek ve süt');
  perform set_config('request.jwt.claims', json_build_object('sub', v_res, 'role', 'authenticated')::text, true);
  o := public.team_overview(g2);
  out := out || ' | yardim: üye detay görür mü=' || coalesce(o->'requests'->0->>'detail', 'gizli');
  perform public.team_help_action(h, 'take');
  o := public.team_overview(g2);
  out := out || ' üstlenince detay=' || coalesce(o->'requests'->0->>'detail', 'gizli');
  perform public.team_help_action(h, 'done');
  perform set_config('request.jwt.claims', json_build_object('sub', v_owner, 'role', 'authenticated')::text, true);
  perform public.team_help_action(h, 'approve');
  out := out || ' durum=' || (select status from public.help_requests where id = h);
  -- afet
  g3 := public.create_context_group('institution', v_inst, 'Afet ekibi', null, 'afet', 'hood');
  insert into public.group_members (group_id, profile_id, role, status) values (g3, v_res, 'uye', 'active');
  c := public.team_afet_check_start(g3, 'Deprem sonrası yoklama');
  perform public.team_afet_area_save(g3, 'Sahil parkı', 'https://maps.google.com/?q=sahil', 'Çeşmenin yanı');
  perform public.team_afet_role_set(g3, v_res, 'ilk_yardim');
  perform public.team_afet_supply_save(g3, null, 'Çadır', 4, 'Muhtarlık deposu', null);
  perform public.team_afet_drill_add(g3, current_date, 12, 'Gece tatbikatı');
  perform set_config('request.jwt.claims', json_build_object('sub', v_res, 'role', 'authenticated')::text, true);
  perform public.team_afet_answer(c, 'yardim', 'Ayağım burkuldu');
  o := public.team_overview(g3);
  out := out || ' | afet: yardim=' || (o->'check'->>'help') || ' benim=' || (o->'check'->>'mine') || ' üye isimleri görür mü=' || coalesce(o->'check'->>'answers', 'hayır') || ' rol=' || (o->'roles'->0->>'role') || ' malzeme=' || jsonb_array_length(o->'supplies');
  perform set_config('request.jwt.claims', json_build_object('sub', v_owner, 'role', 'authenticated')::text, true);
  o := public.team_overview(g3);
  out := out || ' | yönetici yanıtlar=' || (o->'check'->'answers'->0->>'name') || ':' || (o->'check'->'answers'->0->>'status');
  raise exception 'SONUC: %', out;
end $$;
