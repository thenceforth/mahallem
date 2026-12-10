-- E-posta bildirimi testi: test sakin hesabı, Alper'in paylaşımına Alper'i etiketleyen bir yorum yazar.
-- Beklenen: Alper'e tek bildirim (yorum; etiket bildirimi tekrar sayılmaz) ve en geç ~2 dakika içinde tek e-posta.
do $$
declare
  t uuid := (select id from public.profiles where display_name = 'Test Sakin' limit 1);
  post uuid := 'fabcb746-6524-4f89-8c3a-e32f067e318e';
begin
  perform set_config('request.jwt.claims', json_build_object('sub', t, 'role', 'authenticated')::text, true);
  insert into public.comments (post_id, author_id, body) values (post, t, '@Alper Ö. e-posta bildirimi testi: yorum ve etiket aynı anda (2. deneme).');
end $$;

