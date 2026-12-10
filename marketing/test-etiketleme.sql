do $$
declare u uuid := '92143a94-4061-419a-bd82-28582648ae22'; hu bigint; p uuid; c uuid; j jsonb; out text; n int;
begin
  select active_hood_id into hu from public.profiles where id = u;
  perform set_config('request.jwt.claims', json_build_object('sub', u, 'role', 'authenticated')::text, true);
  j := public.mention_search('test'); out := 'arama "test": ' || coalesce((select string_agg(x->>'name' || ' [' || (x->>'sub') || ']', ', ') from jsonb_array_elements(j) x), '-');
  j := public.mention_search('milenyum'); out := out || ' | başka il işletme: ' || jsonb_array_length(j);
  insert into public.posts (author_id, hood_id, body, category, scope) values (u, hu, 'Yolda çukur var @Test Belediyesi (Deneme) ilgilenir mi? @mahallemiz.net de bilsin. @Milenyum Reklam', 'duyuru', 'mahalle') returning id into p;
  select count(*) into n from public.content_mentions where post_id = p;
  out := out || ' | paylaşımda etiket=' || n;
  select count(*) into n from public.notifications where kind = 'mention' and link_view = 'post:' || p;
  out := out || ' bildirim=' || n || ' bağlam=' || coalesce((select string_agg(distinct context, ',') from public.notifications where kind = 'mention' and link_view = 'post:' || p), '-');
  insert into public.comments (post_id, author_id, body) values (p, u, 'Ek bilgi @Mahallemiz.net') returning id into c;
  j := public.content_mentions_for(array[p], array[c]);
  out := out || ' | göster: ' || j::text;
  update public.posts set body = 'Yolda çukur var, artık etiket yok' where id = p;
  select count(*) into n from public.content_mentions where post_id = p and comment_id is null;
  out := out || ' | düzenleme sonrası=' || n;
  raise exception 'SONUC: %', out;
end $$;
