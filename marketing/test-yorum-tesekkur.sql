do $$
declare u uuid := '92143a94-4061-419a-bd82-28582648ae22'; o uuid := '5e0063f3-50a3-4297-8357-2dd825a9c0e2'; hu bigint; p uuid; c uuid; j jsonb; out text;
begin
  select active_hood_id into hu from public.profiles where id = u;
  insert into public.posts (author_id, hood_id, body, category, scope) values (u, hu, 'Test paylaşım', 'sohbet', 'mahalle') returning id into p;
  insert into public.comments (post_id, author_id, body) values (p, o, 'Test yorum') returning id into c;
  perform set_config('request.jwt.claims', json_build_object('sub', u, 'role', 'authenticated')::text, true);
  j := public.comment_thanks_toggle(c, true); out := 'teşekkür=' || (j->>'count');
  j := public.comment_thanks_toggle(c, true); out := out || ' tekrar=' || (j->>'count');
  j := public.comment_thanks_info(array[c]); out := out || ' bilgi=' || (j->c::text)::text;
  perform set_config('request.jwt.claims', json_build_object('sub', o, 'role', 'authenticated')::text, true);
  begin perform public.comment_thanks_toggle(c, true); out := out || ' | kendi: OLDU(HATA)'; exception when others then out := out || ' | kendi: ' || sqlerrm; end;
  raise exception 'SONUC: %', out;
end $$;
