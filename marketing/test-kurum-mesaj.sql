-- Geri alınan test
do $$
declare
  v_owner uuid := '5e0063f3-50a3-4297-8357-2dd825a9c0e2';
  v_res uuid := '409d3433-4559-41c0-9e8a-2a0217e12bd5';
  v_inst uuid := 'b1d3e4ae-3279-4051-a55f-56899585a161';
  v_post uuid := 'b70dc05e-344c-42f6-b465-6e97885ca619';
  out text := ''; c jsonb;
begin
  perform set_config('request.jwt.claims', json_build_object('sub', v_owner, 'role', 'authenticated')::text, true);
  c := public.account_card('resident', v_res, false, null, v_inst);
  out := out || '1) kart: ' || coalesce(c->>'org_dm_reason', 'null');
  begin
    perform public.dm_start('institution', v_inst, v_res, 'deneme', true);
    out := out || ' | 2) etkileşimsiz: GÖNDERİLDİ';
  exception when others then out := out || ' | 2) etkileşimsiz: ' || sqlerrm; end;
  insert into public.comments (post_id, author_id, body, status) values (v_post, v_res, 'test yorum', 'published');
  c := public.account_card('resident', v_res, false, null, v_inst);
  out := out || ' | 3) yorumdan sonra kart: ' || coalesce(c->>'org_dm_reason', 'null');
  begin
    perform public.dm_start('institution', v_inst, v_res, 'deneme', true);
    out := out || ' | 4) yorumdan sonra: GÖNDERİLDİ';
  exception when others then out := out || ' | 4) yorumdan sonra: ' || sqlerrm; end;
  raise exception 'SONUC: %', out;
end $$;
