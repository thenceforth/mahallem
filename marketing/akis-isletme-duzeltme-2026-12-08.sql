-- Akış ve işletme mantığı düzeltmeleri (8 Aralık 2026)

-- 1) Görüntülenme sayısı: aynı kişi aynı gönderiyi günde bir kez sayılır, göremediği gönderi sayılmaz.
--    (Önceden sayfayı yenileyerek veya doğrudan çağrıyla sayı sınırsız şişirilebiliyordu; işletme istatistiği bozuluyordu.)
create table if not exists public.post_view_log (
  post_id uuid not null references public.posts(id) on delete cascade,
  profile_id uuid not null references public.profiles(id) on delete cascade,
  viewed_on date not null default current_date,
  primary key (post_id, profile_id, viewed_on)
);
alter table public.post_view_log enable row level security;
revoke all on public.post_view_log from anon, authenticated;

create or replace function public.record_post_views(p_post_ids uuid[])
returns void language plpgsql security definer set search_path to 'public' as $f$
declare v_uid uuid := auth.uid();
begin
  if v_uid is null then raise exception 'Giriş gerekli.'; end if;
  if coalesce(array_length(p_post_ids, 1), 0) = 0 then return; end if;
  if array_length(p_post_ids, 1) > 50 then raise exception 'Tek seferde en fazla 50 gönderi sayılabilir.'; end if;
  with fresh as (
    insert into public.post_view_log (post_id, profile_id)
    select p.id, v_uid from public.posts p
    where p.id = any(p_post_ids) and p.status = 'published' and p.author_id is distinct from v_uid and public.can_read_post(p.id)
    on conflict do nothing
    returning post_id
  )
  update public.posts set view_count = view_count + 1 where id in (select post_id from fresh);
end $f$;

create or replace function public.post_view_log_purge()
returns integer language plpgsql security definer set search_path to 'public' as $f$
declare v_n integer;
begin
  delete from public.post_view_log where viewed_on < current_date - 2;
  get diagnostics v_n = row_count;
  return v_n;
end $f$;
revoke all on function public.post_view_log_purge() from public, anon, authenticated;
select cron.unschedule(jobid) from cron.job where jobname = 'post_view_log_purge';
select cron.schedule('post_view_log_purge', '41 3 * * *', 'select public.post_view_log_purge()');

-- 2) "Okudum" işareti yalnızca görebildiğin resmî paylaşıma verilebilir.
do $$
declare d text;
begin
  d := pg_get_functiondef('public.acknowledge_post(uuid)'::regprocedure);
  if position('can_read_post(p_post_id)' in d) = 0 then
    d := replace(d, 'insert into public.post_acknowledgements', 'if not public.can_read_post(p_post_id) then raise exception ''Bu paylaşımı göremezsin.''; end if; insert into public.post_acknowledgements');
    if position('can_read_post(p_post_id)' in d) = 0 then raise exception 'acknowledge_post yamalanamadı'; end if;
    execute d;
  end if;
end $$;

-- 3) Randevu: işletmeye "yeni randevu / iptal" bildirimi, müşteriye "işletme iptal etti" bildirimi,
--    kişi başına aynı işletmede en fazla 3 ileri tarihli randevu, kapalı işletmeye randevu yok.
create or replace function public.appt_notify_business(p_business uuid, p_title text, p_body text)
returns void language plpgsql security definer set search_path to 'public' as $f$
begin
  perform set_config('mh.notif_biz', p_business::text, true);
  insert into public.notifications (profile_id, kind, title, body, link_view)
  select distinct m.profile_id, 'business', p_title, p_body, 'businesses'
  from public.business_members m where m.business_id = p_business and m.status = 'active';
  perform set_config('mh.notif_biz', '', true);
end $f$;
revoke all on function public.appt_notify_business(uuid, text, text) from public, anon, authenticated;

create or replace function public.business_appointment_book(p_slot_id uuid, p_name text, p_phone text, p_note text default '')
returns void language plpgsql security definer set search_path to 'public' as $f$
declare v_uid uuid := auth.uid(); v_slot public.business_appointment_slots%rowtype; v_biz text; v_n int;
begin
  if v_uid is null then raise exception 'Giriş gerekli.'; end if;
  if char_length(trim(coalesce(p_name,''))) < 2 then raise exception 'Ad soyad gerekli.'; end if;
  select * into v_slot from public.business_appointment_slots where id = p_slot_id for update;
  if v_slot.id is null then raise exception 'Randevu saati bulunamadı.'; end if;
  if v_slot.status <> 'open' or v_slot.slot_start <= now() then raise exception 'Bu saat artık müsait değil.'; end if;
  select name into v_biz from public.businesses where id = v_slot.business_id and status = 'active';
  if v_biz is null then raise exception 'Bu işletme şu an randevu almıyor.'; end if;
  if public.is_business_manager(v_slot.business_id) then raise exception 'Kendi işletmene randevu alamazsın.'; end if;
  select count(*) into v_n from public.business_appointment_slots
  where business_id = v_slot.business_id and customer_profile = v_uid and status = 'booked' and slot_start > now();
  if v_n >= 3 then raise exception 'Bu işletmede en fazla 3 ileri tarihli randevun olabilir.'; end if;
  update public.business_appointment_slots set status = 'booked', customer_profile = v_uid, customer_name = trim(p_name),
    customer_phone = nullif(trim(coalesce(p_phone,'')),''), booking_note = nullif(trim(coalesce(p_note,'')),''), updated_at = now()
  where id = p_slot_id;
  perform public.appt_notify_business(v_slot.business_id, 'Yeni randevu',
    trim(p_name) || ' · ' || to_char(v_slot.slot_start at time zone 'Europe/Istanbul', 'DD.MM.YYYY HH24:MI'));
end $f$;

create or replace function public.business_appointment_cancel(p_slot_id uuid)
returns void language plpgsql security definer set search_path to 'public' as $f$
declare v_uid uuid := auth.uid(); v_slot public.business_appointment_slots%rowtype; v_biz text; v_when text;
begin
  if v_uid is null then raise exception 'Giriş gerekli.'; end if;
  select * into v_slot from public.business_appointment_slots where id = p_slot_id for update;
  if v_slot.id is null then raise exception 'Randevu saati bulunamadı.'; end if;
  select name into v_biz from public.businesses where id = v_slot.business_id;
  v_when := to_char(v_slot.slot_start at time zone 'Europe/Istanbul', 'DD.MM.YYYY HH24:MI');
  if v_slot.customer_profile = v_uid then
    if v_slot.slot_start <= now() then raise exception 'Geçmiş randevu iptal edilemez.'; end if;
    update public.business_appointment_slots set status = 'open', customer_profile = null, customer_name = null,
      customer_phone = null, booking_note = null, updated_at = now() where id = p_slot_id;
    perform public.appt_notify_business(v_slot.business_id, 'Randevu iptal edildi',
      coalesce(v_slot.customer_name, 'Müşteri') || ' · ' || v_when || ' randevusunu iptal etti.');
  elsif public.business_can_manage(v_slot.business_id) then
    update public.business_appointment_slots set status = 'closed', updated_at = now() where id = p_slot_id;
    if v_slot.status = 'booked' and v_slot.customer_profile is not null and v_slot.slot_start > now() then
      insert into public.notifications (profile_id, kind, title, body, link_view)
      values (v_slot.customer_profile, 'business', 'Randevun iptal edildi',
        coalesce(v_biz, 'İşletme') || ' · ' || v_when || ' randevunu iptal etti.', 'businesses');
    end if;
  else
    raise exception 'Bu randevu için yetkiniz yok.';
  end if;
end $f$;
