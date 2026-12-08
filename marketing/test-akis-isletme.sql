do $$
declare out text := ''; u uuid := '92143a94-4061-419a-bd82-28582648ae22'; b uuid; s uuid; p uuid; v0 int; v1 int; n int; sid uuid := gen_random_uuid();
begin
  select id into b from public.businesses where status = 'active' limit 1;
  insert into public.business_appointment_slots (business_id, created_by, slot_start, slot_end, status)
  values (b, (select owner_id from public.businesses where id = b), now() + interval '2 days', now() + interval '2 days 30 minutes', 'open') returning id into s;
  select id into p from public.posts where status = 'published' and author_id <> u and hood_id = (select active_hood_id from public.profiles where id = u) limit 1;
  select view_count into v0 from public.posts where id = p;

  insert into auth.sessions (id, user_id, created_at, updated_at) values (sid, u, now(), now());
  perform set_config('request.jwt.claims', json_build_object('sub', u, 'role', 'authenticated', 'session_id', sid)::text, true);

  perform public.record_post_views(array[p]);
  perform public.record_post_views(array[p]);
  perform public.record_post_views(array[p]);
  select view_count into v1 from public.posts where id = p;
  out := 'görüntülenme 3 çağrı: ' || coalesce(v0,0) || '->' || coalesce(v1,0) || (case when p is null then ' (gönderi yok)' else '' end);

  perform public.business_appointment_book(s, 'Test Kişi', null, null);
  select count(*) into n from public.notifications where title = 'Yeni randevu' and created_at > now() - interval '1 minute';
  out := out || ' | randevu alındı, işletmeye bildirim=' || n;
  perform public.business_appointment_cancel(s);
  select count(*) into n from public.notifications where title = 'Randevu iptal edildi' and created_at > now() - interval '1 minute';
  out := out || ' | iptal bildirimi=' || n || ' slot=' || (select status from public.business_appointment_slots where id = s);
  raise exception 'SONUC: %', out;
end $$;
