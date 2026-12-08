do $$
declare out text := ''; u uuid := '92143a94-4061-419a-bd82-28582648ae22'; owner uuid := '5e0063f3-50a3-4297-8357-2dd825a9c0e2';
  site uuid := 'f0ff406d-36ac-4e7c-b5a6-b46031aecc81'; hood bigint; hg uuid; r text; n int;
begin
  -- Saldırgan kullanıcının mahallesinde mahalleye açık sıradan bir grup hazırla (postgres olarak)
  select active_hood_id into hood from public.profiles where id = u;
  insert into public.groups (name, kind, visibility, hood_id, owner_id) values ('Test açık grup', 'genel', 'hood', hood, owner) returning id into hg;

  perform set_config('request.jwt.claims', json_build_object('sub', u, 'role', 'authenticated')::text, true);
  set local role authenticated;

  begin insert into public.group_members (group_id, profile_id, role, status) values (site, u, 'yonetici', 'active'); out := out || 'site-yonetici: EKLENDİ(HATA)';
  exception when others then out := out || 'site-yonetici: engellendi (' || sqlerrm || ')'; end;

  begin insert into public.group_members (group_id, profile_id, role, status) values (hg, u, 'kurucu', 'active');
    select role into r from public.group_members where group_id = hg and profile_id = u; out := out || ' | açık grup: rol=' || coalesce(r, 'yok');
  exception when others then out := out || ' | açık grup: ' || sqlerrm; end;

  begin update public.profiles set trust_level = 5 where id = u; out := out || ' | trust: DEĞİŞTİ(HATA)';
  exception when others then out := out || ' | trust: engellendi'; end;

  begin update public.profiles set display_name = display_name where id = u; get diagnostics n = row_count; out := out || ' | ad güncelleme: ' || n;
  exception when others then out := out || ' | ad güncelleme HATA: ' || sqlerrm; end;

  begin update public.comments set status = 'published' where author_id = u; out := out || ' | yorum durum: DEĞİŞTİ(HATA)';
  exception when others then out := out || ' | yorum durum: engellendi'; end;

  begin update public.business_members set role = 'owner' where profile_id = u; out := out || ' | işletme rolü: DEĞİŞTİ(HATA)';
  exception when others then out := out || ' | işletme rolü: engellendi'; end;

  begin insert into public.hood_members (hood_id, profile_id, status) values (1, u, 'member'); out := out || ' | mahalle ekleme: EKLENDİ(HATA)';
  exception when others then out := out || ' | mahalle ekleme: engellendi'; end;

  begin update public.notifications set read_at = now() where profile_id = u; get diagnostics n = row_count; out := out || ' | bildirim okundu: ok(' || n || ')';
  exception when others then out := out || ' | bildirim okundu HATA: ' || sqlerrm; end;

  begin insert into public.notifications (profile_id, title) values (u, 'x'); out := out || ' | bildirim ekleme: EKLENDİ(HATA)';
  exception when others then out := out || ' | bildirim ekleme: engellendi'; end;

  reset role;
  raise exception 'SONUC: %', out;
end $$;
