-- Kuyruktaki borç bildirimi: alıcı artık grupta değilse gönderilmez, kapatılır.
create or replace function public.site_fin_outbox_dispatch(p_group_id uuid default null)
returns integer language plpgsql security definer set search_path to 'public' as $f$
declare r record; v_n integer := 0; v_title text;
begin
  update public.site_notification_outbox o set sent_at = now()
  where o.sent_at is null and o.scheduled_at <= now()
    and (p_group_id is null or o.group_id = p_group_id)
    and not exists (select 1 from public.group_members m where m.group_id = o.group_id and m.profile_id = o.recipient_id and m.status = 'active');
  for r in
    select o.* from public.site_notification_outbox o
    join public.groups g on g.id = o.group_id and g.deleted_at is null
    where o.sent_at is null and o.scheduled_at <= now()
      and (p_group_id is null or o.group_id = p_group_id)
    order by o.scheduled_at
    limit 500
    for update of o skip locked
  loop
    v_title := case when coalesce((r.payload->>'count')::int, 1) > 1
      then r.title || ' (' || (r.payload->>'count') || ' kalem)' else r.title end;
    perform set_config('mh.notif_group', r.group_id::text, true);
    insert into public.notifications (profile_id, kind, title, body, link_view)
    values (r.recipient_id, coalesce(r.kind, 'group_activity'), v_title, r.body, coalesce(r.link_view, 'groups'));
    update public.site_notification_outbox set sent_at = now() where id = r.id;
    v_n := v_n + 1;
  end loop;
  perform set_config('mh.notif_group', '', true);
  return v_n;
end $f$;
revoke all on function public.site_fin_outbox_dispatch(uuid) from public, anon, authenticated;
grant execute on function public.site_fin_outbox_dispatch(uuid) to service_role;
