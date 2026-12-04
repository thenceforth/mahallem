begin;
create or replace function public.notify_new_comment()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_target uuid;
  v_title text;
  v_body text;
begin
  if new.parent_comment_id is not null then
    select author_id into v_target from public.comments where id = new.parent_comment_id;
    v_title := 'Yorumuna yanıt geldi';
  else
    select author_id into v_target from public.posts where id = new.post_id;
    v_title := 'Gönderine yorum geldi';
  end if;
  if v_target is null or v_target = new.author_id then return new; end if;
  v_body := coalesce(new.author_display, 'Bir komşu') || ': ' || left(coalesce(new.body, ''), 120);
  insert into public.notifications (profile_id, kind, title, body, link_view)
  values (v_target, 'comment', v_title, v_body, 'feed');
  return new;
end;
$$;
drop trigger if exists comments_notify_new on public.comments;
create trigger comments_notify_new
after insert on public.comments
for each row execute function public.notify_new_comment();
commit;
