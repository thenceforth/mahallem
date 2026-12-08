-- Site / veli grubu verilerini tek seferde dışa aktarma (Excel'e dönüştürmek için JSON)
-- Yalnızca grubun yöneticisi çağırabilir. Grup sohbeti, davet bağlantıları ve iç bildirim kuyruğu dahil edilmez.
-- Her dışa aktarma site_audit_log'a yazılır.

create or replace function public.site_export(p_group_id uuid)
returns jsonb language plpgsql security definer set search_path to 'public' as $f$
declare
  v_sheets jsonb := '[]'::jsonb;
  v_rows jsonb;
  v_group record;
  v_labels jsonb;
  v_all text;
  defs text[][] := array[
    ['Binalar', 'site_buildings'],
    ['Daireler', 'site_units'],
    ['Daire sakinleri', 'site_unit_people'],
    ['Borçlar', 'site_unit_charges'],
    ['Ödemeler', 'site_payments'],
    ['İtirazlar', 'site_charge_disputes'],
    ['Borç işlemleri', 'site_charge_events'],
    ['Borç devirleri', 'site_charge_transfers'],
    ['Borç görüntüleme', 'site_charge_views'],
    ['Maliyet kalıpları', 'site_cost_templates'],
    ['Kalıp uygulamaları', 'site_cost_runs'],
    ['Kategoriler', 'site_cost_categories'],
    ['Ödeme hesapları', 'site_payment_accounts'],
    ['Kasa', 'group_ledger'],
    ['Eski aidat kayıtları', 'site_dues'],
    ['Duyurular', 'group_announcements'],
    ['Daire bilgilendirmeleri', 'site_unit_notices'],
    ['Anketler', 'group_polls'],
    ['Öneri ve şikâyet', 'group_feedback'],
    ['Arıza ve talepler', 'site_requests'],
    ['Toplantı ve etkinlik', 'group_events'],
    ['Etkinlik katılımı', 'group_event_rsvps'],
    ['Görevler', 'group_tasks'],
    ['Operasyon görevleri', 'group_ops_tasks'],
    ['Olay defteri', 'group_ops_incidents'],
    ['Vardiyalar', 'group_shifts'],
    ['Plaka defteri', 'group_plate_log'],
    ['Personel', 'group_staff'],
    ['Gruptan çıkarılanlar', 'site_member_removals'],
    ['İşlem geçmişi', 'site_audit_log'],
    ['Öğrenciler', 'veli_students'],
    ['İzin formları', 'veli_forms'],
    ['Görüşme saatleri', 'teacher_meeting_slots'],
    ['Görüşme randevuları', 'teacher_meeting_bookings'],
    ['Yoklama', 'veli_attendance']
  ];
  i int;
begin
  if auth.uid() is null then raise exception 'Giriş gerekli.'; end if;
  if not public.is_group_manager(p_group_id) then raise exception 'Verileri yalnızca grup yöneticisi indirebilir.'; end if;
  select g.id, g.name, g.kind, g.created_at into v_group from public.groups g where g.id = p_group_id;
  if v_group.id is null then raise exception 'Grup bulunamadı.'; end if;

  -- Üyeler
  select coalesce(jsonb_agg(jsonb_build_object('Ad soyad', p.display_name, 'Üye no', p.user_no, 'Rol', gm.role, 'Durum', gm.status, 'Katılma', gm.created_at) order by p.display_name), '[]'::jsonb)
    into v_rows
  from public.group_members gm join public.profiles p on p.id = gm.profile_id
  where gm.group_id = p_group_id;
  v_sheets := v_sheets || jsonb_build_array(jsonb_build_object('sheet', 'Üyeler', 'rows', v_rows));

  for i in 1 .. array_length(defs, 1) loop
    if to_regclass('public.' || defs[i][2]) is null then continue; end if;
    execute format('select coalesce(jsonb_agg(to_jsonb(t) - ''group_id''), ''[]''::jsonb) from public.%I t where t.group_id = $1', defs[i][2])
      into v_rows using p_group_id;
    if jsonb_array_length(v_rows) > 0 then
      v_sheets := v_sheets || jsonb_build_array(jsonb_build_object('sheet', defs[i][1], 'rows', v_rows));
    end if;
  end loop;

  -- Anket oyları (anket tablosu üzerinden)
  select coalesce(jsonb_agg(to_jsonb(v)), '[]'::jsonb) into v_rows
  from public.group_poll_votes v join public.group_polls p on p.id = v.poll_id where p.group_id = p_group_id;
  if jsonb_array_length(v_rows) > 0 then
    v_sheets := v_sheets || jsonb_build_array(jsonb_build_object('sheet', 'Anket oyları', 'rows', v_rows));
  end if;

  -- Kimlikleri okunur adlara çevirmek için etiketler
  v_all := v_sheets::text;
  with ids as (
    select distinct (m)[1]::uuid as id from regexp_matches(v_all, '[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}', 'g') m
  ), lab as (
    select p.id, p.display_name || coalesce(' (' || p.user_no || ')', '') as t from public.profiles p join ids on ids.id = p.id
    union all select u.id, b.name || ' · ' || u.unit_no from public.site_units u join public.site_buildings b on b.id = u.building_id join ids on ids.id = u.id
    union all select b.id, b.name from public.site_buildings b join ids on ids.id = b.id
    union all select a.id, a.label || ' · ' || right(a.iban, 4) from public.site_payment_accounts a join ids on ids.id = a.id
    union all select c.id, c.name from public.site_cost_categories c join ids on ids.id = c.id
    union all select t.id, t.name from public.site_cost_templates t join ids on ids.id = t.id
    union all select c.id, c.title || coalesce(' · ' || to_char(c.period, 'YYYY-MM'), '') from public.site_unit_charges c join ids on ids.id = c.id
    union all select q.id, q.question from public.group_polls q join ids on ids.id = q.id
    union all select e.id, e.title from public.group_events e join ids on ids.id = e.id
    union all select s.id, s.full_name from public.veli_students s join ids on ids.id = s.id
    union all select cr.id, cr.title || coalesce(' · ' || cr.period::text, '') from public.site_cost_runs cr join ids on ids.id = cr.id
  )
  select coalesce(jsonb_object_agg(id::text, t), '{}'::jsonb) into v_labels from (select distinct on (id) id, t from lab) x;

  insert into public.site_audit_log (group_id, actor_id, action, target_type, target_id, details)
  values (p_group_id, auth.uid(), 'export', 'group', p_group_id, jsonb_build_object('sheets', jsonb_array_length(v_sheets)));

  return jsonb_build_object('group', jsonb_build_object('name', v_group.name, 'kind', v_group.kind, 'created_at', v_group.created_at),
    'exported_at', now(), 'sheets', v_sheets, 'labels', v_labels);
end $f$;
revoke all on function public.site_export(uuid) from public, anon;
grant execute on function public.site_export(uuid) to authenticated;
