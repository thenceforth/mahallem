begin;
do $$
declare r record;
begin
  -- Yönetim RPC'leri yalnızca oturum açmış kullanıcılara açık; anon çağıramaz.
  for r in
    select p.oid::regprocedure as sig
    from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.proname like 'admin\_%' escape '\'
  loop
    execute format('revoke execute on function %s from anon', r.sig);
  end loop;

  -- İç tetikleyici ve bakım fonksiyonları yalnızca service_role tarafından çalıştırılabilir.
  for r in
    select p.oid::regprocedure as sig
    from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.proname in (
      'internal_seed_moderation_terms','security_bump_rate_limit','cleanup_security_rate_limits',
      'cleanup_traffic_logs','cleanup_auth_email_rejections','rate_limit_report',
      'auto_moderate_post','auto_moderate_comment','auto_hide_reported_content',
      'notify_new_comment','notify_group_activity','refresh_trust_after_activity',
      'refresh_profile_trust','sync_author_verified','fill_author_snapshot','touch_updated_at','rls_auto_enable'
    )
  loop
    execute format('revoke execute on function %s from anon, authenticated', r.sig);
    execute format('grant execute on function %s to service_role', r.sig);
  end loop;
end $$;

revoke execute on function public.freeze_my_account(integer) from anon;
revoke execute on function public.unfreeze_my_account() from anon;
do $$
declare r record;
begin
  for r in
    select p.oid::regprocedure as sig
    from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.proname = 'publish_institution_announcement'
  loop
    execute format('revoke execute on function %s from anon', r.sig);
  end loop;
end $$;
commit;
