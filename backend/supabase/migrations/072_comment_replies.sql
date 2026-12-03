begin;
alter table public.comments add column if not exists parent_comment_id uuid references public.comments(id) on delete cascade;
create index if not exists comments_parent_idx on public.comments (parent_comment_id, created_at);

create or replace function public.validate_comment_parent()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_post uuid;
  v_parent uuid;
begin
  if new.parent_comment_id is null then return new; end if;
  select post_id, parent_comment_id into v_post, v_parent from public.comments where id = new.parent_comment_id;
  if v_post is null then raise exception 'Yanıtlanan yorum bulunamadı.'; end if;
  if v_post is distinct from new.post_id then raise exception 'Yorum aynı gönderiye ait olmalı.'; end if;
  if v_parent is not null then raise exception 'Yanıta yanıt yazılamaz.'; end if;
  return new;
end;
$$;

drop trigger if exists comments_validate_parent on public.comments;
create trigger comments_validate_parent
before insert on public.comments
for each row execute function public.validate_comment_parent();
commit;
