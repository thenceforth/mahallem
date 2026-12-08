do $$
declare g uuid; o uuid; n int; c text; out text := '';
begin
  select id, owner_id into g, o from public.groups where kind = 'site' and deleted_at is null limit 1;
  insert into public.site_notification_outbox (group_id, recipient_id, kind, title, body, link_view, payload, scheduled_at)
  values (g, o, 'group_activity', 'Site borç bildirimi', 'A · 1 · Aidat · 500 ₺', 'groups', '{"count":2}', now() - interval '1 minute');
  n := public.site_fin_outbox_dispatch();
  select context into c from public.notifications where profile_id = o order by created_at desc limit 1;
  out := 'gönderilen=' || n || ' bağlam=' || c || ' kalan=' || (select count(*) from public.site_notification_outbox where sent_at is null);
  out := out || ' | auth find_email=' || has_function_privilege('authenticated','public.find_profile_by_email(text)','execute')
    || ' anon fin_charges=' || (select bool_or(has_function_privilege('anon',oid,'execute')) from pg_proc where proname='site_fin_charges')
    || ' auth fin_charges=' || (select bool_or(has_function_privilege('authenticated',oid,'execute')) from pg_proc where proname='site_fin_charges')
    || ' auth insert_charge=' || (select bool_or(has_function_privilege('authenticated',oid,'execute')) from pg_proc where proname='site_fin_insert_charge')
    || ' svc bump=' || has_function_privilege('service_role','public.security_bump_rate_limit(text,integer,integer)','execute')
    || ' cron=' || (select string_agg(jobname, ',') from cron.job where jobname in ('site_fin_outbox_dispatch','plate_log_retention'));
  raise exception 'SONUC: %', out;
end $$;
