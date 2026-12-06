begin;

-- Sakin paylaşımı ile kurum/işletme paylaşımı ayrı yazma yollarından geçer.
-- Kurum/işletme paylaşımları yalnızca ilgili RPC'lerle (create/update/delete_*_post) değişir.

-- 1) Tablo seviyesi geniş yetkileri kapat; yalnızca istemcinin kullandığı kolonlar kalsın.
revoke update, delete, insert, truncate, references, trigger on public.posts from anon;
revoke truncate, references, trigger on public.posts from authenticated;
revoke update on public.posts from authenticated;
revoke insert on public.posts from authenticated;

grant update (body, category, event_at, event_place) on public.posts to authenticated;
grant insert (hood_id, author_id, body, category, event_at, event_place, poll_options, poll_ends_at, poll_multiple)
  on public.posts to authenticated;

-- 2) Politikalar: yazar + kurum/işletme alanları boş + yayında.
drop policy if exists posts_update on public.posts;
create policy posts_update on public.posts for update to authenticated
  using (author_id = (select auth.uid()) and institution_id is null and business_id is null and status = 'published')
  with check (author_id = (select auth.uid()) and institution_id is null and business_id is null and status = 'published');

drop policy if exists posts_delete on public.posts;
create policy posts_delete on public.posts for delete to authenticated
  using (author_id = (select auth.uid()) and institution_id is null and business_id is null);

commit;
