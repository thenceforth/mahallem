-- Adım 3: Özel mesaj moderasyonu
-- Yönetici özel mesajları göremez; yalnızca şikâyet edilen yazışmanın son 20 mesajını açabilir. Her açılış denetim günlüğüne yazılır.

-- Şikâyet listesi: özel yazışma / profil / işletme şikâyetleri için önizleme ve hedef
CREATE OR REPLACE FUNCTION public.admin_reports()
 RETURNS TABLE(id uuid, reporter_id uuid, reporter_name text, reporter_no text, target_type text, target_id text, reason text, note text, status text, created_at timestamp with time zone, preview text, author_id uuid, author_name text, author_no text, report_count bigint)
 LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
begin
  if not public.is_admin() then raise exception 'Yetkisiz işlem.'; end if;
  return query
  select r.id, r.reporter_id, rp.display_name, rp.user_no, r.target_type, r.target_id,
    r.reason, r.note, r.status, r.created_at,
    coalesce(left(po.body,180), left(co.body,180), left(jb.title || coalesce(' — ' || jb.description, ''), 180),
      case when dt.id is not null then 'Özel yazışma: ' || coalesce(dp.display_name, 'Silinmiş kullanıcı') || ' ↔ ' || coalesce(public.dm_org_name(dt.org_kind, dt.org_id), '?') || ' (içerik yalnızca “Yazışmayı aç” ile görülür)' end,
      case when bb.id is not null then 'İşletme hesabı: ' || bb.name end,
      case when pp.id is not null then 'Sakin profili' end, ''),
    coalesce(po.author_id, co.author_id, bz.owner_id, pp.id, bb.owner_id, dt.resident_id, rp.id),
    coalesce(pa.display_name, ca.display_name, ja.display_name, pp.display_name, bo.display_name, dp.display_name, ''),
    coalesce(pa.user_no, ca.user_no, ja.user_no, pp.user_no, bo.user_no, dp.user_no, ''),
    (select count(*) from public.reports x where x.target_type=r.target_type and x.target_id=r.target_id)
  from public.reports r
  join public.profiles rp on rp.id = r.reporter_id
  left join public.posts po on r.target_type='post' and po.id::text=r.target_id
  left join public.comments co on r.target_type='comment' and co.id::text=r.target_id
  left join public.business_jobs jb on r.target_type='job' and jb.id::text=r.target_id
  left join public.businesses bz on bz.id = jb.business_id
  left join public.profiles pa on pa.id = po.author_id
  left join public.profiles ca on ca.id = co.author_id
  left join public.profiles ja on ja.id = bz.owner_id
  left join public.profiles pp on r.target_type='profile' and pp.id::text=r.target_id
  left join public.businesses bb on r.target_type='business' and bb.id::text=r.target_id
  left join public.profiles bo on bo.id = bb.owner_id
  left join public.dm_threads dt on r.target_type='message' and dt.id::text=r.target_id
  left join public.profiles dp on dp.id = dt.resident_id
  order by case r.status when 'open' then 0 when 'reviewing' then 1 else 2 end, r.created_at desc
  limit 300;
end;
$function$;

-- Şikâyet edilen yazışmayı aç (son 20 mesaj, şikâyet anına kadar) + denetim kaydı
CREATE OR REPLACE FUNCTION public.admin_dm_report_view(p_report_id uuid)
 RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $f$
declare rep record; t record; v_msgs jsonb;
begin
  if not public.is_admin() then raise exception 'Yetkisiz işlem.'; end if;
  select * into rep from public.reports where id = p_report_id;
  if rep.id is null or rep.target_type <> 'message' then raise exception 'Bu şikâyet bir özel yazışmaya ait değil.'; end if;
  select * into t from public.dm_threads where id::text = rep.target_id;
  if t.id is null then raise exception 'Yazışma bulunamadı (silinmiş olabilir).'; end if;

  select coalesce(jsonb_agg(jsonb_build_object(
      'side', m.side, 'created_at', m.created_at, 'deleted', m.deleted_at is not null,
      'body', case when m.deleted_at is null then m.body else null end,
      'sender', coalesce(sp.display_name, 'Silinmiş kullanıcı'), 'sender_no', sp.user_no) order by m.created_at), '[]'::jsonb)
    into v_msgs
  from (select * from public.dm_messages where thread_id = t.id and created_at <= rep.created_at order by created_at desc limit 20) m
  left join public.profiles sp on sp.id = m.sender_id;

  insert into public.audit_logs (actor_id, action, target, metadata)
  values (auth.uid(), 'dm_report_view', left(t.id::text, 200), jsonb_build_object('report_id', rep.id, 'messages', jsonb_array_length(v_msgs)));

  return jsonb_build_object(
    'thread_id', t.id, 'org_kind', t.org_kind, 'org_id', t.org_id, 'org_name', public.dm_org_name(t.org_kind, t.org_id),
    'resident_id', t.resident_id,
    'resident_name', (select display_name from public.profiles where id = t.resident_id),
    'resident_no', (select user_no from public.profiles where id = t.resident_id),
    'reporter_side', case when rep.reporter_id = t.resident_id then 'resident' else 'org' end,
    'restricted_until', (select until from public.dm_org_restrictions where org_kind = t.org_kind and org_id = t.org_id and until > now()),
    'messages', v_msgs);
end;
$f$;

-- Yaptırım uygula ve şikâyeti kapat
CREATE OR REPLACE FUNCTION public.admin_dm_sanction(p_report_id uuid, p_action text, p_note text DEFAULT NULL)
 RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $f$
declare rep record; t record; v_org text; v_msg text; v_n int := 0;
begin
  if not public.is_admin() then raise exception 'Yetkisiz işlem.'; end if;
  select * into rep from public.reports where id = p_report_id;
  if rep.id is null or rep.target_type <> 'message' then raise exception 'Bu şikâyet bir özel yazışmaya ait değil.'; end if;
  select * into t from public.dm_threads where id::text = rep.target_id;
  if t.id is null then raise exception 'Yazışma bulunamadı.'; end if;
  v_org := public.dm_org_name(t.org_kind, t.org_id);

  if p_action = 'dismiss' then
    update public.reports set status = 'rejected', resolved_at = now() where id = rep.id;
    v_msg := 'Şikâyet reddedildi.';
  elsif p_action = 'warn_org' then
    insert into public.notifications (profile_id, kind, title, body, link_view)
    select s.pid, 'moderation', 'Mesajlaşma uyarısı', left(v_org, 80) || ' hesabının bir yazışması topluluk kurallarına aykırı bulundu.' || coalesce(' Not: ' || left(p_note, 200), '') || ' Tekrarında mesaj gönderme kısıtlanır.', 'messages'
    from (select owner_id pid from public.businesses where t.org_kind = 'business' and id = t.org_id
          union select owner_id from public.institutions where t.org_kind = 'institution' and id = t.org_id) s where s.pid is not null;
    v_msg := 'Hesap sahibine uyarı gönderildi.';
  elsif p_action = 'warn_resident' then
    insert into public.notifications (profile_id, kind, title, body, link_view)
    values (t.resident_id, 'moderation', 'Mesajlaşma uyarısı', 'Bir yazışman topluluk kurallarına aykırı bulundu.' || coalesce(' Not: ' || left(p_note, 200), '') || ' Tekrarında hesabın kısıtlanabilir.', 'messages');
    v_msg := 'Sakine uyarı gönderildi.';
  elsif p_action in ('restrict_7', 'restrict_perm') then
    if t.org_kind <> 'business' then raise exception 'Mesaj kısıtlaması yalnızca işletmelere uygulanır; kurumlarda personel iznini kaldırın.'; end if;
    insert into public.dm_org_restrictions (org_kind, org_id, until, reason, created_by)
    values ('business', t.org_id, case when p_action = 'restrict_7' then now() + interval '7 days' else 'infinity'::timestamptz end, left(p_note, 400), auth.uid())
    on conflict (org_kind, org_id) do update set until = excluded.until, reason = excluded.reason, created_by = excluded.created_by, created_at = now();
    insert into public.notifications (profile_id, kind, title, body, link_view)
    select owner_id, 'moderation', 'Mesaj gönderme kısıtlandı',
      left(v_org, 80) || case when p_action = 'restrict_7' then ' 7 gün boyunca sakinlere mesaj gönderemez.' else ' artık sakinlere mesaj gönderemez.' end || coalesce(' Gerekçe: ' || left(p_note, 200), ''), 'messages'
    from public.businesses where id = t.org_id;
    v_msg := case when p_action = 'restrict_7' then 'İşletme 7 gün kısıtlandı.' else 'İşletme kalıcı olarak kısıtlandı.' end;
  elsif p_action = 'lift' then
    delete from public.dm_org_restrictions where org_kind = t.org_kind and org_id = t.org_id;
    v_msg := 'Kısıtlama kaldırıldı.';
  elsif p_action = 'revoke_staff' then
    if t.org_kind <> 'institution' then raise exception 'Personel izni yalnızca kurumlarda kaldırılır.'; end if;
    update public.institution_members m set can_message = false
    where m.institution_id = t.org_id and m.role <> 'sahip'
      and m.profile_id in (select distinct sender_id from public.dm_messages where thread_id = t.id and side = 'org');
    get diagnostics v_n = row_count;
    insert into public.notifications (profile_id, kind, title, body, link_view)
    select owner_id, 'moderation', 'Personel mesaj izni kaldırıldı', 'Şikâyet edilen bir yazışma nedeniyle ' || v_n || ' personelin mesaj izni kaldırıldı.' || coalesce(' Not: ' || left(p_note, 200), ''), 'messages'
    from public.institutions where id = t.org_id;
    v_msg := v_n || ' personelin mesaj izni kaldırıldı.';
  else
    raise exception 'Geçersiz işlem.';
  end if;

  if p_action not in ('dismiss', 'lift') then update public.reports set status = 'resolved', resolved_at = now() where id = rep.id; end if;
  insert into public.audit_logs (actor_id, action, target, metadata)
  values (auth.uid(), 'dm_sanction', left(t.id::text, 200), jsonb_build_object('report_id', rep.id, 'action', p_action, 'note', left(p_note, 400)));
  return v_msg;
end;
$f$;

-- Kurum yazışması şikâyet edilince kurum sahibine de bildir (içerik göstermeden)
CREATE OR REPLACE FUNCTION public.reports_notify_institution_owner()
 RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $f$
declare t record;
begin
  if new.target_type = 'message' then
    select * into t from public.dm_threads where id::text = new.target_id;
    if t.id is not null and t.org_kind = 'institution' then
      insert into public.notifications (profile_id, kind, title, body, link_view)
      select i.owner_id, 'moderation', 'Kurum yazışması şikâyet edildi', 'Kurumunuz adına yürütülen bir yazışma şikâyet edildi ve moderasyon tarafından inceleniyor.', 'messages'
      from public.institutions i where i.id = t.org_id and i.owner_id is not null and i.owner_id <> new.reporter_id;
    end if;
  end if;
  return new;
end;
$f$;
drop trigger if exists reports_notify_institution_owner on public.reports;
create trigger reports_notify_institution_owner after insert on public.reports for each row execute function public.reports_notify_institution_owner();

-- Şikâyet eden yalnızca taraf olduğu yazışmayı şikâyet edebilsin
CREATE OR REPLACE FUNCTION public.reports_validate_message()
 RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $f$
declare t record;
begin
  if new.target_type = 'message' then
    select * into t from public.dm_threads where id::text = new.target_id;
    if t.id is null then raise exception 'Yazışma bulunamadı.'; end if;
    if not (t.resident_id = new.reporter_id or exists (
      select 1 from public.institutions i where t.org_kind = 'institution' and i.id = t.org_id and (i.owner_id = new.reporter_id or exists (select 1 from public.institution_members m where m.institution_id = i.id and m.profile_id = new.reporter_id and m.status = 'active')))
      or exists (select 1 from public.businesses b where t.org_kind = 'business' and b.id = t.org_id and (b.owner_id = new.reporter_id or exists (select 1 from public.business_members bm where bm.business_id = b.id and bm.profile_id = new.reporter_id and bm.status = 'active'))))
    then raise exception 'Yalnızca taraf olduğun yazışmayı şikâyet edebilirsin.'; end if;
  end if;
  return new;
end;
$f$;
drop trigger if exists reports_validate_message on public.reports;
create trigger reports_validate_message before insert on public.reports for each row execute function public.reports_validate_message();

revoke all on function public.admin_dm_report_view(uuid) from public, anon;
revoke all on function public.admin_dm_sanction(uuid, text, text) from public, anon;
grant execute on function public.admin_dm_report_view(uuid) to authenticated;
grant execute on function public.admin_dm_sanction(uuid, text, text) to authenticated;
