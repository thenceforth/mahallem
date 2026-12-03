begin;
drop policy if exists comments_delete on public.comments;
create policy comments_delete on public.comments for delete to authenticated
using (author_id = auth.uid());
commit;
