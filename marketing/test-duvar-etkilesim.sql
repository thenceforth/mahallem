do $$
declare u uuid := '92143a94-4061-419a-bd82-28582648ae22'; o uuid := '5e0063f3-50a3-4297-8357-2dd825a9c0e2';
  su uuid := gen_random_uuid(); so uuid := gen_random_uuid(); hu bigint; ho bigint; other_hood bigint;
  p uuid; p2 uuid; rp uuid; j jsonb; out text := ''; n int;
begin
  select active_hood_id into hu from public.profiles where id = u;
  select active_hood_id into ho from public.profiles where id = o;
  select id into other_hood from public.hoods where il <> (select il from public.hoods where id = hu) and status = 'active' limit 1;
  insert into auth.sessions (id, user_id, created_at, updated_at) values (su, u, now(), now()), (so, o, now(), now());
  -- o'nun u'nun mahallesinde paylaşımı (postgres olarak)
  insert into public.posts (author_id, hood_id, body, category, scope) values (o, hu, 'Test: sokakta su borusu patladı', 'duyuru', 'mahalle') returning id into p;
  insert into public.posts (author_id, hood_id, body, category, scope) values (o, other_hood, 'Başka ilde paylaşım', 'sohbet', 'mahalle') returning id into p2;

  perform set_config('request.jwt.claims', json_build_object('sub', u, 'role', 'authenticated', 'session_id', su)::text, true);
  j := public.post_toggle(p, 'confirm', true); out := 'teyit sayısı=' || (j->>'count');
  begin perform public.post_toggle(p, 'confirm', true); out := out || ' (tekrar basınca da ' || (select count(*) from public.post_confirmations where post_id = p) || ')'; end;
  perform public.post_toggle(p, 'save', true);
  out := out || ' | kaydedilen=' || jsonb_array_length(public.my_saved_posts(10));
  perform public.post_toggle(p, 'follow', true);
  j := public.post_engagement(array[p]);
  out := out || ' | etkileşim: ' || (j->p::text)::text;
  out := out || ' | başka il yorum=' || public.can_comment_post(p2) || ' kendi il=' || public.can_comment_post(p);
  rp := public.post_repost(p);
  j := public.post_engagement(array[rp]);
  out := out || ' | yeniden paylaşım orijinal=' || coalesce(j->rp::text->'original'->>'body', 'YOK') || ' teyit=' || (j->rp::text->>'confirms');
  begin perform public.post_repost(p); out := out || ' | ikinci: OLDU(HATA)'; exception when others then out := out || ' | ikinci: ' || sqlerrm; end;
  perform public.post_toggle(p, 'hide', true);
  select count(*) into n from public.hood_scope_feed_page(hu, 'mahalle', 50) f where f.id = p;
  out := out || ' | gizlendikten sonra akışta=' || n;

  -- o yorum yazar -> u'ya takip bildirimi
  perform set_config('request.jwt.claims', json_build_object('sub', o, 'role', 'authenticated', 'session_id', so)::text, true);
  begin
    insert into public.comments (post_id, author_id, body) values (p, o, 'Belediye haberdar mı?');
  exception when others then out := out || ' | yorum HATA: ' || sqlerrm; end;
  select count(*) into n from public.notifications where profile_id = u and kind = 'post_follow' and link_view = 'post:' || p;
  out := out || ' | takip bildirimi=' || n;
  begin perform public.post_toggle(p, 'confirm', true); out := out || ' | kendi teyidi: OLDU(HATA)'; exception when others then out := out || ' | kendi teyidi: engellendi'; end;
  perform public.resolve_post(p, true);
  out := out || ' | duyuru çözüldü=' || ((select resolved_at from public.posts where id = p) is not null);

  -- anonim
  perform set_config('request.jwt.claims', '{"role":"anon"}', true);
  j := public.public_post(rp);
  out := out || ' | herkese açık: yazar=' || coalesce(j->>'author_display', '-') || ' yorum alanı=' || (j ? 'comment_count') || ' id=orijinal:' || ((j->>'id')::uuid = p) || ' teyit=' || (j->>'confirm_count');
  raise exception 'SONUC: %', out;
end $$;
