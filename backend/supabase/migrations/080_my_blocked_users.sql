begin;
create or replace function public.my_blocked_users()
returns table (blocked_id uuid, display_name text, user_no text)
language sql
stable
security definer
set search_path = public
as $$
  select b.blocked_id, p.display_name, p.user_no
  from public.user_blocks b
  join public.profiles p on p.id = b.blocked_id
  where b.blocker_id = auth.uid()
  order by b.created_at desc;
$$;
grant execute on function public.my_blocked_users() to authenticated;
commit;
