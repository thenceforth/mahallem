-- 040: Paylaşım ve yorumlar için anonim istatistik (Twitter analitiği gibi, kimlik göstermez)
-- 1) Yazarın kendi gönderisine bakması görüntülenme sayılmaz.
-- 2) my_comment_stats: yalnızca çağıranın kendi yorumları için yanıt sayısı ve yorumun bulunduğu gönderinin görüntülenmesi.

create or replace function public.record_post_views(p_post_ids uuid[])
returns void
language plpgsql
security definer
set search_path to 'public'
as $$
begin
  if auth.uid() is null then raise exception 'Giriş gerekli.'; end if;
  if coalesce(array_length(p_post_ids, 1), 0) = 0 then return; end if;
  if array_length(p_post_ids, 1) > 50 then raise exception 'Tek seferde en fazla 50 gönderi sayılabilir.'; end if;
  update public.posts set view_count = view_count + 1
  where id = any(p_post_ids)
    and status = 'published'
    and author_id is distinct from auth.uid();
end;
$$;

create or replace function public.my_comment_stats(p_comment_ids uuid[])
returns table (comment_id uuid, replies integer, post_views bigint)
language plpgsql
stable
security definer
set search_path to 'public'
as $$
begin
  if auth.uid() is null then raise exception 'Giriş gerekli.'; end if;
  if coalesce(array_length(p_comment_ids, 1), 0) = 0 then return; end if;
  if array_length(p_comment_ids, 1) > 100 then raise exception 'Tek seferde en fazla 100 yorum sorgulanabilir.'; end if;
  return query
  select c.id,
         (select count(*)::int from public.comments r
           where r.parent_comment_id = c.id and r.status = 'published'),
         coalesce(p.view_count, 0)::bigint
  from public.comments c
  join public.posts p on p.id = c.post_id
  where c.id = any(p_comment_ids)
    and c.author_id = auth.uid();
end;
$$;

revoke all on function public.my_comment_stats(uuid[]) from public, anon;
grant execute on function public.my_comment_stats(uuid[]) to authenticated;

-- GERİ ALMA:
-- drop function if exists public.my_comment_stats(uuid[]);
-- (record_post_views için 'and author_id is distinct from auth.uid()' koşulunu kaldırarak yeniden tanımla)
