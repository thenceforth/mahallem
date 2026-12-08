do $$
declare g uuid; o uuid; j jsonb; out text := ''; s jsonb;
begin
  select id, owner_id into g, o from public.groups where kind = 'site' and deleted_at is null limit 1;
  perform set_config('request.jwt.claims', json_build_object('sub', o, 'role', 'authenticated')::text, true);
  j := public.site_export(g);
  out := 'grup=' || (j->'group'->>'name') || ' etiket=' || (select count(*) from jsonb_object_keys(j->'labels'));
  for s in select * from jsonb_array_elements(j->'sheets') loop
    out := out || ' | ' || (s->>'sheet') || ':' || jsonb_array_length(s->'rows');
  end loop;
  out := out || ' | ornek daire: ' || left(((j->'sheets') -> 2 -> 'rows' -> 0)::text, 200);
  -- yönetici olmayan
  perform set_config('request.jwt.claims', json_build_object('sub', '92143a94-4061-419a-bd82-28582648ae22', 'role', 'authenticated')::text, true);
  begin perform public.site_export(g); out := out || ' | yetkisiz: İNDİRDİ (HATA)'; exception when others then out := out || ' | yetkisiz: ' || sqlerrm; end;
  raise exception 'SONUC: %', out;
end $$;
