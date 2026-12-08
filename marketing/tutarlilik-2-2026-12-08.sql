-- Tutarlılık taraması 2 (2026-12-08)
-- 1) Kurum/işletme grubundan veya işletme yönetiminden gelen bildirimler, alıcı o kurumun/işletmenin yöneticisiyse
--    o hesabın bildirim paneline düşer (context inst:/biz:). Diğer alıcılar sakin panelinde görür.
-- 2) Grup daveti bildiriminde davet edenin tam adı yerine kurum/işletme adı ya da kısaltılmış ad.
-- 3) Grup yönetimi devri metni: "site yöneticisi" yerine "grubun yöneticisi".
-- 4) Vardiya listesinde yönetici olmayan personel diğer personelin adını kısaltılmış görür.
-- 5) account_card: kurum/işletme hesabından sakin kartına bakınca mesaj engeli nedeni ve işletme engeli durumu.

create or replace function public.notif_ctx_for_group(p_group uuid, p_profile uuid)
returns text language sql stable security definer set search_path to 'public' as $f$
  select coalesce((
    select case
      when g.institution_id is not null and exists (
        select 1 from public.institutions i where i.id = g.institution_id
          and (i.owner_id = p_profile or exists (select 1 from public.institution_members m
               where m.institution_id = i.id and m.profile_id = p_profile and m.status = 'active')))
        then 'inst:' || g.institution_id
      when g.business_id is not null and exists (
        select 1 from public.businesses b where b.id = g.business_id
          and (b.owner_id = p_profile or exists (select 1 from public.business_members bm
               where bm.business_id = b.id and bm.profile_id = p_profile and bm.status = 'active')))
        then 'biz:' || g.business_id
      else 'resident' end
    from public.groups g where g.id = p_group), 'resident');
$f$;
revoke all on function public.notif_ctx_for_group(uuid, uuid) from public, anon, authenticated;

create or replace function public.notifications_route_context()
returns trigger language plpgsql security definer set search_path to 'public' as $f$
declare v text; b uuid;
begin
  if new.context is distinct from 'resident' then return new; end if;
  if new.link_view = 'groups' then
    v := nullif(current_setting('mh.notif_group', true), '');
    if v is not null then new.context := public.notif_ctx_for_group(v::uuid, new.profile_id); end if;
  elsif new.link_view = 'businesses' then
    v := nullif(current_setting('mh.notif_biz', true), '');
    if v is not null then
      b := v::uuid;
      if exists (select 1 from public.businesses x where x.id = b and (x.owner_id = new.profile_id or exists (
           select 1 from public.business_members m where m.business_id = b and m.profile_id = new.profile_id and m.status = 'active'))) then
        new.context := 'biz:' || b;
      end if;
    end if;
  end if;
  return new;
end $f$;
revoke all on function public.notifications_route_context() from public, anon, authenticated;

drop trigger if exists notifications_route_context on public.notifications;
create trigger notifications_route_context before insert on public.notifications
  for each row execute function public.notifications_route_context();

create temp table if not exists tut2_res (fn text, durum text);
do $$
declare
  r record; d text; d2 text; gexpr text; guc text;
  pairs text[][] := array[
    ['accept_group_invite','v_group','mh.notif_group'],
    ['group_announcement_add','p_group_id','mh.notif_group'],
    ['group_incident_add','p_group_id','mh.notif_group'],
    ['group_invite_by_user_no','p_group_id','mh.notif_group'],
    ['group_ops_task_add','p_group_id','mh.notif_group'],
    ['group_remove_member','p_group_id','mh.notif_group'],
    ['group_respond_invitation','p_group_id','mh.notif_group'],
    ['group_review_join_request','p_group_id','mh.notif_group'],
    ['group_staff_add','p_group_id','mh.notif_group'],
    ['group_task_add','p_group_id','mh.notif_group'],
    ['group_transfer_management','p_group_id','mh.notif_group'],
    ['notify_group_activity','new.group_id','mh.notif_group'],
    ['site_due_mark_paid','v_group','mh.notif_group'],
    ['site_dues_generate','p_group_id','mh.notif_group'],
    ['site_dues_remind','p_group_id','mh.notif_group'],
    ['site_publish_feedback','v_group','mh.notif_group'],
    ['site_request_add','p_group_id','mh.notif_group'],
    ['site_request_update','v_group','mh.notif_group'],
    ['site_unit_notice_add','p_group_id','mh.notif_group'],
    ['veli_attendance_set','v_group','mh.notif_group'],
    ['veli_form_add','p_group_id','mh.notif_group'],
    ['veli_meeting_book','v_group','mh.notif_group'],
    ['veli_meeting_cancel_booking','v_group','mh.notif_group'],
    ['veli_meeting_create_slots','p_group_id','mh.notif_group'],
    ['veli_student_add','p_group_id','mh.notif_group'],
    ['business_leave_request','p_business_id','mh.notif_biz'],
    ['business_log_add','p_business_id','mh.notif_biz']
  ];
  i int;
begin
  for i in 1 .. array_length(pairs, 1) loop
    for r in select p.oid from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname = pairs[i][1] loop
      d := pg_get_functiondef(r.oid);
      if position('mh.notif_' in d) > 0 then insert into tut2_res values (pairs[i][1], 'zaten'); continue; end if;
      d2 := regexp_replace(d, '([iI][nN][sS][eE][rR][tT]\s+[iI][nN][tT][oO]\s+public\.notifications)',
        'perform set_config(''' || pairs[i][3] || ''', coalesce((' || pairs[i][2] || ')::text, ''''), true);' || chr(10) || '  \1', 'g');
      if d2 = d then raise exception 'eslesme yok: %', pairs[i][1]; end if;
      execute d2;
      insert into tut2_res values (pairs[i][1], 'ok');
    end loop;
  end loop;

  -- 2) davet eden adı
  d := pg_get_functiondef('public.group_invite_by_user_no(uuid,text)'::regprocedure);
  d2 := replace(d, 'select p.display_name into v_owner from public.profiles p where p.id = auth.uid();',
    'select coalesce(i.name, b.name, public.mask_public_name(p.display_name)) into v_owner from public.groups g left join public.institutions i on i.id = g.institution_id left join public.businesses b on b.id = g.business_id cross join public.profiles p where g.id = p_group_id and p.id = auth.uid();');
  if d2 = d then raise exception 'davet eden adı bulunamadı'; end if;
  execute d2; insert into tut2_res values ('group_invite_by_user_no:ad', 'ok');

  -- 3) devir metni
  d := pg_get_functiondef('public.group_transfer_management(uuid,uuid)'::regprocedure);
  d2 := replace(d, 'Artık site yöneticisi sensin.', 'Artık grubun yöneticisi sensin.');
  if d2 = d then raise exception 'devir metni bulunamadı'; end if;
  execute d2; insert into tut2_res values ('group_transfer_management:metin', 'ok');

  -- 4) vardiya adları
  d := pg_get_functiondef('public.group_shift_list(uuid)'::regprocedure);
  d2 := replace(d, 'select s.id, s.shift_date, s.start_time, s.end_time, s.person_name, s.note, s.staff_id',
    'select s.id, s.shift_date, s.start_time, s.end_time, case when public.is_group_manager(p_group_id) or s.staff_id is null or s.staff_id = auth.uid() then s.person_name else public.mask_public_name(s.person_name) end, s.note, s.staff_id');
  if d2 = d then raise exception 'vardiya select bulunamadı'; end if;
  execute d2; insert into tut2_res values ('group_shift_list', 'ok');

  -- 5) account_card
  d := pg_get_functiondef('public.account_card(text,uuid,boolean,uuid,uuid)'::regprocedure);
  d2 := replace(d, '''restricted'', not v_full, ''restricted_reason'', v_reason);',
    '''restricted'', not v_full, ''restricted_reason'', v_reason);' || chr(10) ||
    '    v_out := v_out || jsonb_build_object(' ||
    '''org_dm_reason'', case when v_as_biz then public.dm_business_block_reason(p_as_business, p_id) ' ||
    'when p_as_institution is not null and v_as_inst_il is distinct from r.il then ''Kurumlar yalnızca kendi ilindeki sakinlere yazabilir.'' end, ' ||
    '''biz_blocked'', case when v_as_biz then exists (select 1 from public.business_resident_blocks x where x.business_id = p_as_business and x.profile_id = p_id) end);');
  if d2 = d then raise exception 'account_card noktası bulunamadı'; end if;
  execute d2; insert into tut2_res values ('account_card', 'ok');
end $$;
select * from tut2_res;
