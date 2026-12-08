-- Tutarlılık ve güvenlik taraması 3 (8 Aralık 2026)

-- 1) Yalnızca sunucu/zamanlı görev içindir: oturum açmış her kullanıcının çağırabilmesi kapatılıyor.
--    (Cloudflare fonksiyonları service_role ile çağırıyor; zamanlı görevler postgres ile çalışıyor.)
do $$
declare f record;
begin
  for f in
    select p.oid::regprocedure as sig from pg_proc p
    where p.pronamespace = 'public'::regnamespace and p.proname in (
      'find_profile_by_email','lookup_auth_user_id','security_bump_rate_limit','expire_stale_auth_sessions',
      'cleanup_auth_email_rejections','cleanup_security_rate_limits','cleanup_traffic_logs','cleanup_unconfirmed_auth_users',
      'purge_deleted_groups','internal_inactivity_email_failed','internal_inactivity_finish','internal_inactivity_scan',
      'internal_profile_last_activity','internal_seed_moderation_terms','refresh_profile_trust','weekly_digest_candidates',
      'site_fin_audit','site_fin_charge_access','site_fin_enqueue_charge','site_fin_insert_charge','site_fin_notify_managers',
      'site_fin_require_manager','site_fin_target_units','rls_auto_enable')
  loop
    execute format('revoke all on function %s from public, anon, authenticated', f.sig);
    execute format('grant execute on function %s to service_role', f.sig);
  end loop;
  -- Site finans fonksiyonları giriş gerektirir: anonim çağrı kapatılıyor
  for f in
    select p.oid::regprocedure as sig from pg_proc p
    where p.pronamespace = 'public'::regnamespace and p.proname like 'site\_fin\_%'
      and has_function_privilege('authenticated', p.oid, 'execute')
  loop
    execute format('revoke all on function %s from public, anon', f.sig);
    execute format('grant execute on function %s to authenticated, service_role', f.sig);
  end loop;
end $$;

-- 2) Gecikmeli borç bildirimleri hiç gönderilmiyordu: kuyruk dolup bekliyordu.
create or replace function public.site_fin_outbox_dispatch(p_group_id uuid default null)
returns integer language plpgsql security definer set search_path to 'public' as $f$
declare r record; v_n integer := 0; v_title text;
begin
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

do $$
declare d text;
begin
  d := pg_get_functiondef('public.site_fin_outbox_send_now(uuid)'::regprocedure);
  if position('site_fin_outbox_dispatch' in d) = 0 then
    d := regexp_replace(d, '(get diagnostics v_count = row_count;)', E'\\1\n  perform public.site_fin_outbox_dispatch(p_group_id);');
    if position('site_fin_outbox_dispatch' in d) = 0 then raise exception 'send_now yaması uygulanamadı'; end if;
    execute d;
  end if;
end $$;

select cron.unschedule(jobid) from cron.job where jobname in ('site_fin_outbox_dispatch', 'plate_log_retention');
select cron.schedule('site_fin_outbox_dispatch', '*/5 * * * *', 'select public.site_fin_outbox_dispatch()');

-- 3) Plaka defteri kişisel veri içerir: 90 günden eski kayıtlar her gece otomatik silinir.
create or replace function public.plate_log_retention()
returns integer language plpgsql security definer set search_path to 'public' as $f$
declare v_n integer;
begin
  delete from public.group_plate_log where created_at < now() - interval '90 days';
  get diagnostics v_n = row_count;
  return v_n;
end $f$;
revoke all on function public.plate_log_retention() from public, anon, authenticated;
select cron.schedule('plate_log_retention', '37 3 * * *', 'select public.plate_log_retention()');

-- 4) Eksik indeksler (grup/kişi silinirken ve listelerde yavaşlığı önler)
create index if not exists help_offers_profile_idx on public.help_offers(profile_id);
create index if not exists post_ack_profile_idx on public.post_acknowledgements(profile_id);
create index if not exists group_reads_profile_idx on public.group_reads(profile_id);
create index if not exists business_blocks_business_idx on public.business_blocks(business_id);
create index if not exists business_resident_blocks_profile_idx on public.business_resident_blocks(profile_id);
create index if not exists site_cost_template_units_unit_idx on public.site_cost_template_units(unit_id);
create index if not exists site_charge_transfers_group_idx on public.site_charge_transfers(group_id);
create index if not exists site_charge_transfers_charge_idx on public.site_charge_transfers(charge_id);
create index if not exists site_charge_disputes_charge_idx on public.site_charge_disputes(charge_id);
create index if not exists site_charge_events_charge_idx on public.site_charge_events(charge_id);
create index if not exists site_charge_views_group_idx on public.site_charge_views(group_id);
create index if not exists site_member_removals_profile_idx on public.site_member_removals(profile_id);
create index if not exists group_requests_institution_idx on public.group_requests(institution_id);
create index if not exists group_requests_group_idx on public.group_requests(group_id);
create index if not exists vol_tasks_group_idx on public.vol_tasks(group_id);
create index if not exists vol_signups_profile_idx on public.vol_signups(profile_id);
create index if not exists vol_skills_profile_idx on public.vol_skills(profile_id);
create index if not exists help_requests_group_idx on public.help_requests(group_id);
create index if not exists help_visits_group_idx on public.help_visits(group_id);
create index if not exists afet_checks_group_idx on public.afet_checks(group_id);
create index if not exists afet_answers_profile_idx on public.afet_answers(profile_id);
create index if not exists afet_roles_profile_idx on public.afet_roles(profile_id);
create index if not exists afet_supplies_group_idx on public.afet_supplies(group_id);
create index if not exists afet_drills_group_idx on public.afet_drills(group_id);
