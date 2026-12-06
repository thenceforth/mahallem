create table if not exists public.business_appointment_slots (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  created_by uuid not null references public.profiles(id),
  slot_start timestamptz not null,
  slot_end timestamptz not null,
  note text,
  status text not null default 'open' check (status in ('open','booked','closed')),
  customer_profile uuid references public.profiles(id),
  customer_name text,
  customer_phone text,
  booking_note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.business_appointment_slots enable row level security;
create index if not exists biz_appt_business_idx on public.business_appointment_slots(business_id, slot_start);
create index if not exists biz_appt_open_idx on public.business_appointment_slots(slot_start) where status='open';

create or replace function public.business_can_manage(p_business_id uuid)
returns boolean language sql stable security definer set search_path to 'public'
as $$
  select exists(select 1 from public.businesses b where b.id=p_business_id and (
    b.owner_id=auth.uid() or exists(select 1 from public.business_members m where m.business_id=b.id and m.profile_id=auth.uid() and m.status='active')
  ));
$$;
revoke all on function public.business_can_manage(uuid) from public, anon;
grant execute on function public.business_can_manage(uuid) to authenticated;

create or replace function public.business_appointment_create_slots(p_business_id uuid, p_date date, p_start time, p_end time, p_interval integer default 20, p_note text default '')
returns integer language plpgsql security definer set search_path to 'public'
as $$
declare v_start timestamptz := (p_date + p_start)::timestamptz; v_end timestamptz := (p_date + p_end)::timestamptz; v_count integer := 0; v_cur timestamptz;
begin
  if auth.uid() is null then raise exception 'Giriş gerekli.'; end if;
  if not public.business_can_manage(p_business_id) then raise exception 'Bu işletme için yetkiniz yok.'; end if;
  if p_date is null or p_start is null or p_end is null or p_start >= p_end then raise exception 'Geçerli tarih ve saat aralığı gir.'; end if;
  if p_interval is null or p_interval < 10 or p_interval > 120 then raise exception 'Görüşme süresi 10–120 dakika olmalı.'; end if;
  if v_start < now() then raise exception 'Geçmiş bir tarihe randevu saati açılamaz.'; end if;
  v_cur := v_start;
  while v_cur + make_interval(mins => p_interval) <= v_end loop
    insert into public.business_appointment_slots(business_id, created_by, slot_start, slot_end, note)
    values (p_business_id, auth.uid(), v_cur, v_cur + make_interval(mins => p_interval), nullif(trim(coalesce(p_note,'')), ''));
    v_count := v_count + 1; v_cur := v_cur + make_interval(mins => p_interval);
  end loop;
  return v_count;
end;
$$;
revoke all on function public.business_appointment_create_slots(uuid,date,time,time,integer,text) from public, anon;
grant execute on function public.business_appointment_create_slots(uuid,date,time,time,integer,text) to authenticated;

create or replace function public.business_appointment_open_slots(p_business_id uuid)
returns jsonb language sql stable security definer set search_path to 'public'
as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', s.id, 'slot_start', s.slot_start, 'slot_end', s.slot_end, 'note', s.note,
    'business_id', s.business_id, 'business_name', b.name, 'business_kind', b.kind
  ) order by s.slot_start), '[]'::jsonb)
  from public.business_appointment_slots s join public.businesses b on b.id=s.business_id
  where s.business_id=p_business_id and s.status='open' and s.slot_start > now() and b.status='active';
$$;
revoke all on function public.business_appointment_open_slots(uuid) from public;
grant execute on function public.business_appointment_open_slots(uuid) to anon, authenticated;

create or replace function public.business_appointment_book(p_slot_id uuid, p_name text, p_phone text, p_note text default '')
returns void language plpgsql security definer set search_path to 'public'
as $$
declare v_uid uuid := auth.uid(); v_slot public.business_appointment_slots%rowtype;
begin
  if v_uid is null then raise exception 'Giriş gerekli.'; end if;
  if char_length(trim(coalesce(p_name,''))) < 2 then raise exception 'Ad soyad gerekli.'; end if;
  select * into v_slot from public.business_appointment_slots where id=p_slot_id for update;
  if v_slot.id is null then raise exception 'Randevu saati bulunamadı.'; end if;
  if v_slot.status <> 'open' or v_slot.slot_start <= now() then raise exception 'Bu saat artık müsait değil.'; end if;
  update public.business_appointment_slots set status='booked', customer_profile=v_uid, customer_name=trim(p_name), customer_phone=nullif(trim(coalesce(p_phone,'')),''), booking_note=nullif(trim(coalesce(p_note,'')),''), updated_at=now() where id=p_slot_id;
end;
$$;
revoke all on function public.business_appointment_book(uuid,text,text,text) from public, anon;
grant execute on function public.business_appointment_book(uuid,text,text,text) to authenticated;

create or replace function public.business_appointment_cancel(p_slot_id uuid)
returns void language plpgsql security definer set search_path to 'public'
as $$
declare v_uid uuid := auth.uid(); v_slot public.business_appointment_slots%rowtype;
begin
  select * into v_slot from public.business_appointment_slots where id=p_slot_id for update;
  if v_slot.id is null then raise exception 'Randevu saati bulunamadı.'; end if;
  if v_slot.customer_profile = v_uid then
    update public.business_appointment_slots set status='open', customer_profile=null, customer_name=null, customer_phone=null, booking_note=null, updated_at=now() where id=p_slot_id;
  elsif public.business_can_manage(v_slot.business_id) then
    update public.business_appointment_slots set status='closed', updated_at=now() where id=p_slot_id;
  else raise exception 'Bu randevu için yetkiniz yok.'; end if;
end;
$$;
revoke all on function public.business_appointment_cancel(uuid) from public, anon;
grant execute on function public.business_appointment_cancel(uuid) to authenticated;

create or replace function public.business_appointment_manage_list(p_business_id uuid)
returns jsonb language plpgsql stable security definer set search_path to 'public'
as $$
declare v jsonb;
begin
  if not public.business_can_manage(p_business_id) then raise exception 'Bu işletme için yetkiniz yok.'; end if;
  select coalesce(jsonb_agg(jsonb_build_object('id',id,'slot_start',slot_start,'slot_end',slot_end,'note',note,'status',status,
    'customer_name',customer_name,'customer_phone',customer_phone,'booking_note',booking_note) order by slot_start), '[]'::jsonb) into v
  from public.business_appointment_slots where business_id=p_business_id and slot_start >= now() - interval '1 day';
  return v;
end;
$$;
revoke all on function public.business_appointment_manage_list(uuid) from public, anon;
grant execute on function public.business_appointment_manage_list(uuid) to authenticated;