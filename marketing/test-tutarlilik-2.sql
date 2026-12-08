-- Geri alınan test: hata ile biter, hiçbir değişiklik kalmaz.
do $$
declare
  v_owner uuid := '5e0063f3-50a3-4297-8357-2dd825a9c0e2';
  v_res uuid := '92143a94-4061-419a-bd82-28582648ae22';
  v_inst uuid := 'b1d3e4ae-3279-4051-a55f-56899585a161';
  v_biz uuid := 'ad20978e-b359-4772-acdc-14614352da30';
  g uuid; out text := ''; c jsonb; x record;
begin
  perform set_config('request.jwt.claims', json_build_object('sub', v_owner, 'role', 'authenticated')::text, true);
  g := public.create_context_group('institution', v_inst, 'Test kurum grubu', null, 'diger', 'invite');
  insert into public.group_members (group_id, profile_id, role, status) values (g, v_res, 'uye', 'active');
  perform public.group_announcement_add(g, 'Deneme duyuru', 'gövde', false, null);
  for x in select profile_id, context from public.notifications where created_at >= now() - interval '1 second' and title like '%Deneme duyuru%' or (created_at >= now() - interval '1 second' and link_view='groups') loop
    out := out || x.profile_id || '=' || x.context || ' | ';
  end loop;
  -- işletme kartı: sakin
  c := public.account_card('resident', v_res, false, v_biz, null);
  out := out || ' biz_card: org_dm_reason=' || coalesce(c->>'org_dm_reason','null') || ' biz_blocked=' || coalesce(c->>'biz_blocked','null');
  c := public.account_card('resident', v_res, false, null, v_inst);
  out := out || ' inst_card: org_dm_reason=' || coalesce(c->>'org_dm_reason','null') || ' biz_blocked=' || coalesce(c->>'biz_blocked','null');
  raise exception 'SONUC: %', out;
end $$;
