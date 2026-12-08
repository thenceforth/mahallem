do $$
declare u uuid := '92143a94-4061-419a-bd82-28582648ae22'; sid uuid := gen_random_uuid(); t0 timestamptz; out text := ''; ids uuid[]; x jsonb; h bigint;
begin
  insert into auth.sessions (id, user_id, created_at, updated_at) values (sid, u, now(), now());
  perform set_config('request.jwt.claims', json_build_object('sub', u, 'role', 'authenticated', 'session_id', sid)::text, true);
  select active_hood_id into h from public.profiles where id = u;
  select array_agg(id) into ids from (select id from public.posts where status = 'published' order by created_at desc limit 30) s;

  t0 := clock_timestamp(); perform public.record_post_views(ids);
  out := out || 'goruntulenme(30)=' || round(extract(epoch from clock_timestamp() - t0) * 1000) || 'ms';

  t0 := clock_timestamp(); perform public.hood_scope_feed_page(h, 'mahalle', 20);
  t0 := clock_timestamp(); perform public.group_unread_counts(); out := out || ' | grup okunmamis=' || round(extract(epoch from clock_timestamp() - t0) * 1000) || 'ms';
  t0 := clock_timestamp(); perform public.dm_unread(); out := out || ' | dm=' || round(extract(epoch from clock_timestamp() - t0) * 1000) || 'ms';
  t0 := clock_timestamp(); perform count(*) from public.posts where status='published'; out := out || ' | posts rls=' || round(extract(epoch from clock_timestamp() - t0) * 1000) || 'ms';
  out := out || ' | akis=' || round(extract(epoch from clock_timestamp() - t0) * 1000) || 'ms';
  raise exception 'SONUC: %', out;
exception when undefined_function then
  raise exception 'SONUC: % (akış imzası farklı)', out;
end $$;
