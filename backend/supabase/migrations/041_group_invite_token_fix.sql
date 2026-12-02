begin;
create or replace function public.create_group_invite(p_group_id uuid)
returns text
language plpgsql security definer set search_path = public
as $$
declare v_token text;
begin
  if not public.is_group_manager(p_group_id) then raise exception 'Davet linki oluşturmak için grup yöneticisi olmalısın.'; end if;
  v_token := replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', '');
  insert into public.group_invite_links (token, group_id, created_by)
  values (v_token, p_group_id, auth.uid());
  return v_token;
end;
$$;
grant execute on function public.create_group_invite(uuid) to authenticated;
commit;
