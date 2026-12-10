do $$
declare u uuid := '92143a94-4061-419a-bd82-28582648ae22'; o uuid := '5e0063f3-50a3-4297-8357-2dd825a9c0e2'; hu bigint; p uuid; c1 uuid; c2 uuid; c3 uuid; j jsonb; out text; un text; onm text; n int;
begin
  select active_hood_id into hu from public.profiles where id = u;
  insert into public.posts (author_id, hood_id, body, category, scope) values (u, hu, 'Su kesintisi var mı?', 'soru', 'mahalle') returning id into p;
  select author_display into un from public.posts where id = p;
  insert into public.comments (post_id, author_id, body) values (p, o, 'Bizde de yok @' || un) returning id into c1;
  select author_display into onm from public.comments where id = c1;
  out := 'adlar: yazar=' || un || ' yorumcu=' || onm;
  select count(*) into n from public.content_mentions where comment_id = c1 and org_kind = 'resident' and org_id = u;
  out := out || ' | yorumcu paylaşım sahibini etiketledi=' || n || ' bildirim=' || (select count(*) from public.notifications where profile_id = u and kind = 'mention' and link_view = 'post:' || p);
  insert into public.comments (post_id, author_id, body) values (p, u, 'Teşekkürler @' || onm || ' ve @Test Belediyesi (Deneme)') returning id into c2;
  select count(*) into n from public.content_mentions where comment_id = c2;
  out := out || ' | sahip yorumcuyu + kurumu etiketledi=' || n;
  -- paylaşımda (yorum değil) sakin etiketi olmaz
  insert into public.posts (author_id, hood_id, body, category, scope) values (u, hu, 'Merhaba @' || onm, 'sohbet', 'mahalle') returning id into c3;
  select count(*) into n from public.content_mentions where post_id = c3;
  out := out || ' | paylaşım metninde sakin etiketi=' || n;
  perform set_config('request.jwt.claims', json_build_object('sub', u, 'role', 'authenticated')::text, true);
  j := public.mention_search(left(onm, 3), p);
  out := out || ' | öneri("' || left(onm, 3) || '")=' || coalesce((select string_agg((x->>'kind') || ':' || (x->>'name'), ', ') from jsonb_array_elements(j) x), '-');
  j := public.content_mentions_for(null, array[c2]);
  out := out || ' | gösterim=' || (j->'comments'->c2::text)::text;
  raise exception 'SONUC: %', out;
end $$;
