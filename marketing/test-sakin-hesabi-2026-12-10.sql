-- Kullanıcının isteğiyle: test sakin hesabı açılır ve Alper Ö.'nün paylaşımına
-- teşekkür, yorum, şikâyet ve etiketli yorum yapılır (gerçek kayıt; geri alınmaz).
do $$
declare t uuid := gen_random_uuid(); post uuid := 'fabcb746-6524-4f89-8c3a-e32f067e318e'; hood bigint; alper text; c1 uuid; c2 uuid;
begin
  if exists (select 1 from auth.users where email = 'test-sakin@mahallemiz.net') then raise exception 'Test hesabı zaten var.'; end if;
  select hood_id into hood from public.posts where id = post;
  select author_display into alper from public.posts where id = post;

  insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at, confirmation_token, recovery_token, email_change_token_new, email_change)
  values ('00000000-0000-0000-0000-000000000000', t, 'authenticated', 'authenticated', 'test-sakin@mahallemiz.net', '', now(),
          '{"provider":"email","providers":["email"]}', '{"display_name":"Test Sakin"}', now(), now(), '', '', '', '');

  insert into public.hood_members (hood_id, profile_id, status, method) values (hood, t, 'member', 'self') on conflict do nothing;
  insert into public.age_confirmations (profile_id, confirmed_at, policy_version) values (t, now(), public.current_terms_version()) on conflict do nothing;
  update public.profiles set display_name = 'Test Sakin', display_name_set = true, active_hood_id = hood, verified = true,
    terms_accepted_at = now(), kvkk_accepted_at = now(), terms_version = public.current_terms_version()
  where id = t;

  -- test hesabı olarak işlemler
  perform set_config('request.jwt.claims', json_build_object('sub', t, 'role', 'authenticated')::text, true);
  perform public.post_toggle(post, 'confirm', true);                                   -- 🙏 teşekkür
  insert into public.comments (post_id, author_id, body) values (post, t, 'Merhaba, ben test hesabıyım. Paylaşımın için teşekkürler.') returning id into c1;   -- yorum
  insert into public.reports (reporter_id, target_type, target_id, reason) values (t, 'post', post::text, 'Test şikâyeti: bildirim akışını denemek için');                -- şikâyet
  insert into public.comments (post_id, author_id, body) values (post, t, '@' || alper || ' bu da etiketli bir test yorumu.') returning id into c2;             -- etiketli yorum
  raise notice 'test hesabı: % yorumlar: %, %', t, c1, c2;
end $$;
