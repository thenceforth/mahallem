-- Geri alınan test (geçici oturum kayıtları da geri alınır)
do $$
declare
  v_owner uuid := '5e0063f3-50a3-4297-8357-2dd825a9c0e2';
  v_res uuid := '92143a94-4061-419a-bd82-28582648ae22';
  v_inst uuid := 'b1d3e4ae-3279-4051-a55f-56899585a161';
  s1 uuid := gen_random_uuid(); s2 uuid := gen_random_uuid();
  g uuid; out text := ''; r record; v_vis text; v_err text;
begin
  insert into auth.sessions (id, user_id, created_at, updated_at) values (s1, v_owner, now(), now()), (s2, v_res, now(), now());
  perform set_config('request.jwt.claims', json_build_object('sub', v_owner, 'role', 'authenticated', 'session_id', s1)::text, true);
  g := public.create_context_group('institution', v_inst, 'Afet gönüllüleri test', null, 'topluluk', 'hood');
  select visibility into v_vis from public.groups where id = g;
  out := 'görünürlük=' || v_vis;
  insert into public.group_members (group_id, profile_id, role, status) values (g, v_res, 'uye', 'active');
  perform public.send_group_message(g, 'Kurumdan merhaba');
  perform set_config('request.jwt.claims', json_build_object('sub', v_res, 'role', 'authenticated', 'session_id', s2)::text, true);
  perform public.send_group_message(g, 'Sakinden merhaba');
  for r in select * from public.group_chat_messages(g, 50) loop
    out := out || ' | ' || r.sender_display || ' kind=' || coalesce(r.org_kind, '-') || ' ref=' || coalesce(r.sender_ref::text, 'gizli') || ' mine=' || r.is_mine;
  end loop;
  -- sakin olarak sender_id sütununu doğrudan okumayı dene
  begin
    set local role authenticated;
    perform sender_id from public.group_messages where group_id = g limit 1;
    out := out || ' | sender_id okunabildi (HATA)';
  exception when others then out := out || ' | sender_id okunamadı: ' || left(sqlerrm, 60); end;
  raise exception 'SONUC: %', out;
end $$;
