create or replace function public.site_delete_feedback(p_feedback_id uuid)
returns void language plpgsql security definer set search_path to 'public'
as $$
declare v_group uuid;
begin
  if auth.uid() is null then raise exception 'Giriş gerekli.'; end if;
  select group_id into v_group from public.group_feedback where id = p_feedback_id;
  if v_group is null then raise exception 'Kayıt bulunamadı.'; end if;
  if not public.group_can_publish(v_group) then raise exception 'Bu kaydı silmek için grup yöneticisi veya öğretmen olmalısın.'; end if;
  delete from public.group_feedback where id = p_feedback_id;
end;
$$;
revoke all on function public.site_delete_feedback(uuid) from public, anon;
grant execute on function public.site_delete_feedback(uuid) to authenticated;