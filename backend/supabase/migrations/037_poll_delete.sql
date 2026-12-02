begin;
create or replace function public.site_delete_poll(p_poll_id uuid)
returns void
language plpgsql security definer set search_path = public
as $$
declare v_group uuid;
begin
  select group_id into v_group from public.group_polls where id = p_poll_id;
  if v_group is null then raise exception 'Anket bulunamadı.'; end if;
  if not public.is_group_manager(v_group) then raise exception 'Bu işlem için site yöneticisi olmalısın.'; end if;
  delete from public.group_polls where id = p_poll_id;
end;
$$;
grant execute on function public.site_delete_poll(uuid) to authenticated;
commit;
