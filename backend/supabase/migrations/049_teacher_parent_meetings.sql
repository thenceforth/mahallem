-- Veli-öğretmen görüşme takvimi
begin;

alter table public.group_members add column if not exists is_teacher boolean not null default false;

create or replace function public.is_group_teacher(p_group_id uuid)
returns boolean
language sql stable security definer set search_path = public
as $$
  select exists (
    select 1 from public.group_members gm
    join public.groups g on g.id = gm.group_id
    where gm.group_id = p_group_id
      and gm.profile_id = auth.uid()
      and gm.status = 'active'
      and gm.is_teacher = true
      and g.deleted_at is null
  );
$$;

drop function if exists public.group_members_detail(uuid);
create or replace function public.group_members_detail(p_group_id uuid)
returns table(profile_id uuid, display_name text, user_no text, verified boolean, role text, status text, joined_at timestamptz, is_teacher boolean)
language plpgsql stable security definer set search_path = public
as $$
begin
  if auth.uid() is null then raise exception 'Giriş gerekli.'; end if;
  if not public.is_group_manager(p_group_id) and not public.is_group_member(p_group_id) then
    raise exception 'Bu grubun üyelerini görmek için grup üyesi olmalısın.';
  end if;
  return query
    select gm.profile_id, p.display_name, p.user_no, p.verified, gm.role, gm.status, gm.created_at, gm.is_teacher
    from public.group_members gm
    join public.profiles p on p.id = gm.profile_id
    where gm.group_id = p_group_id
      and gm.status in ('active', 'invited')
      and p.deleted_at is null
    order by
      case gm.role when 'kurucu' then 0 when 'yonetici' then 1 else 2 end,
      gm.created_at asc;
end;
$$;
grant execute on function public.group_members_detail(uuid) to authenticated;

create or replace function public.group_set_teacher(p_group_id uuid, p_profile_id uuid, p_is_teacher boolean)
returns void
language plpgsql security definer set search_path = public
as $$
begin
  if not public.is_group_manager(p_group_id) then
    raise exception 'Öğretmen atamak için grup yöneticisi olmalısın.';
  end if;
  update public.group_members
  set is_teacher = coalesce(p_is_teacher, false)
  where group_id = p_group_id and profile_id = p_profile_id and status = 'active';
  if not found then raise exception 'Aktif grup üyesi bulunamadı.'; end if;
end;
$$;
grant execute on function public.group_set_teacher(uuid, uuid, boolean) to authenticated;

create table if not exists public.teacher_meeting_slots (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups(id) on delete cascade,
  teacher_id uuid not null references public.profiles(id) on delete cascade,
  meeting_date date not null,
  start_time time not null,
  end_time time not null,
  location text,
  note text,
  status text not null default 'open' check (status in ('open', 'closed', 'cancelled')),
  created_at timestamptz not null default now(),
  check (end_time > start_time)
);
create unique index if not exists teacher_meeting_slots_unique_idx
  on public.teacher_meeting_slots (group_id, meeting_date, start_time);
create index if not exists teacher_meeting_slots_group_date_idx
  on public.teacher_meeting_slots (group_id, meeting_date, start_time);
alter table public.teacher_meeting_slots enable row level security;
revoke all on public.teacher_meeting_slots from anon, authenticated;

create table if not exists public.teacher_meeting_bookings (
  id uuid primary key default gen_random_uuid(),
  slot_id uuid not null references public.teacher_meeting_slots(id) on delete cascade,
  group_id uuid not null references public.groups(id) on delete cascade,
  parent_id uuid not null references public.profiles(id) on delete cascade,
  student_name text,
  note text,
  status text not null default 'booked' check (status in ('booked', 'cancelled')),
  created_at timestamptz not null default now(),
  cancelled_at timestamptz
);
create unique index if not exists teacher_meeting_bookings_active_idx
  on public.teacher_meeting_bookings (slot_id) where status = 'booked';
create index if not exists teacher_meeting_bookings_group_idx
  on public.teacher_meeting_bookings (group_id, created_at desc);
alter table public.teacher_meeting_bookings enable row level security;
revoke all on public.teacher_meeting_bookings from anon, authenticated;

create or replace function public.veli_meeting_slots(p_group_id uuid)
returns table(
  slot_id uuid, meeting_date date, start_time time, end_time time,
  location text, note text, slot_status text,
  teacher_display text, teacher_no text,
  booking_id uuid, parent_display text, parent_no text, student_name text,
  booking_note text, is_mine boolean, is_booked boolean, is_teacher_view boolean
)
language plpgsql stable security definer set search_path = public
as $$
declare v_can_see boolean;
begin
  if auth.uid() is null then raise exception 'Giriş gerekli.'; end if;
  if not public.is_group_member(p_group_id) and not public.is_group_manager(p_group_id) then
    raise exception 'Bu takvimi görmek için grup üyesi olmalısın.';
  end if;
  v_can_see := public.is_group_manager(p_group_id) or public.is_group_teacher(p_group_id);
  return query
    select s.id, s.meeting_date, s.start_time, s.end_time, s.location, s.note, s.status,
           tp.display_name, tp.user_no,
           b.id, case when v_can_see or b.parent_id = auth.uid() then pp.display_name end, case when v_can_see or b.parent_id = auth.uid() then pp.user_no end,
           case when v_can_see or b.parent_id = auth.uid() then b.student_name end,
           case when v_can_see or b.parent_id = auth.uid() then b.note end,
           (b.parent_id = auth.uid()), (b.id is not null), v_can_see
    from public.teacher_meeting_slots s
    join public.profiles tp on tp.id = s.teacher_id
    left join public.teacher_meeting_bookings b on b.slot_id = s.id and b.status = 'booked'
    left join public.profiles pp on pp.id = b.parent_id
    where s.group_id = p_group_id
      and s.status <> 'cancelled'
      and s.meeting_date >= current_date - 30
    order by s.meeting_date asc, s.start_time asc;
end;
$$;
grant execute on function public.veli_meeting_slots(uuid) to authenticated;

create or replace function public.veli_meeting_create_slots(
  p_group_id uuid, p_date date, p_start time, p_end time, p_interval integer,
  p_location text, p_note text
)
returns integer
language plpgsql security definer set search_path = public
as $$
declare
  v_kind text;
  v_cursor time := p_start;
  v_slot_end time;
  v_count integer := 0;
  v_id uuid;
  v_group_name text;
begin
  if not public.is_group_manager(p_group_id) and not public.is_group_teacher(p_group_id) then
    raise exception 'Görüşme saati oluşturmak için öğretmen veya grup yöneticisi olmalısın.';
  end if;
  select kind, name into v_kind, v_group_name from public.groups where id = p_group_id and deleted_at is null;
  if v_kind is distinct from 'veli' then raise exception 'Bu takvim yalnızca veli gruplarında kullanılabilir.'; end if;
  if p_date is null or p_date < current_date then raise exception 'Geçmiş bir tarih seçilemez.'; end if;
  if p_start is null or p_end is null or p_start >= p_end then raise exception 'Başlangıç ve bitiş saati geçersiz.'; end if;
  if p_interval is null or p_interval < 5 or p_interval > 120 then raise exception 'Görüşme aralığı 5–120 dakika olmalı.'; end if;

  while v_cursor + make_interval(mins => p_interval) <= p_end loop
    v_slot_end := v_cursor + make_interval(mins => p_interval);
    v_id := null;
    if not exists (
      select 1 from public.teacher_meeting_slots s
      where s.group_id = p_group_id and s.meeting_date = p_date
        and s.status <> 'cancelled'
        and s.start_time < v_slot_end and s.end_time > v_cursor
    ) then
      insert into public.teacher_meeting_slots (group_id, teacher_id, meeting_date, start_time, end_time, location, note)
      values (p_group_id, auth.uid(), p_date, v_cursor, v_slot_end, nullif(trim(coalesce(p_location,'')), ''), nullif(trim(coalesce(p_note,'')), ''))
      on conflict do nothing
      returning id into v_id;
      if v_id is not null then v_count := v_count + 1; end if;
    end if;
    v_cursor := v_slot_end;
  end loop;

  if v_count = 0 then raise exception 'Bu saatlerde uygun yeni görüşme aralığı yok.'; end if;

  insert into public.notifications (profile_id, kind, title, body, link_view)
  select gm.profile_id, 'group_activity', 'Yeni veli görüşme saatleri',
         v_group_name || ' · ' || to_char(p_date, 'DD.MM.YYYY') || ' · ' || p_start::text || '–' || p_end::text || ' arasında yeni görüşme saatleri açıldı.',
         'groups'
  from public.group_members gm
  join public.profiles pr on pr.id = gm.profile_id and pr.deleted_at is null
  where gm.group_id = p_group_id and gm.status = 'active';

  return v_count;
end;
$$;
grant execute on function public.veli_meeting_create_slots(uuid, date, time, time, integer, text, text) to authenticated;

create or replace function public.veli_meeting_book(p_slot_id uuid, p_student_name text, p_note text)
returns uuid
language plpgsql security definer set search_path = public
as $$
declare
  v_group uuid; v_teacher uuid; v_date date; v_start time; v_end time; v_status text;
  v_id uuid; v_group_name text; v_parent text; v_owner uuid;
begin
  if auth.uid() is null then raise exception 'Giriş gerekli.'; end if;
  select s.group_id, s.teacher_id, s.meeting_date, s.start_time, s.end_time, s.status, g.name, g.owner_id
    into v_group, v_teacher, v_date, v_start, v_end, v_status, v_group_name, v_owner
  from public.teacher_meeting_slots s join public.groups g on g.id = s.group_id
  where s.id = p_slot_id and s.status <> 'cancelled';
  if v_group is null then raise exception 'Görüşme saati bulunamadı.'; end if;
  if not public.is_group_member(v_group) and not public.is_group_manager(v_group) then
    raise exception 'Randevu almak için grup üyesi olmalısın.';
  end if;
  if v_status <> 'open' then raise exception 'Bu görüşme saati kapalı.'; end if;
  if v_date < current_date then raise exception 'Geçmiş bir görüşme saati seçilemez.'; end if;
  if length(trim(coalesce(p_student_name,''))) < 2 then raise exception 'Öğrenci adı gerekli.'; end if;
  if length(trim(coalesce(p_student_name,''))) > 80 then raise exception 'Öğrenci adı en fazla 80 karakter olabilir.'; end if;
  select display_name into v_parent from public.profiles where id = auth.uid();
  insert into public.teacher_meeting_bookings (slot_id, group_id, parent_id, student_name, note)
  values (p_slot_id, v_group, auth.uid(), trim(p_student_name), nullif(trim(coalesce(p_note,'')), ''))
  returning id into v_id;
  insert into public.notifications (profile_id, kind, title, body, link_view)
  select distinct pid, 'group_activity', 'Yeni veli görüşme randevusu',
         coalesce(v_parent, 'Bir veli') || ' · ' || coalesce(trim(p_student_name), '') || ' · ' || to_char(v_date, 'DD.MM.YYYY') || ' ' || v_start::text || '–' || v_end::text,
         'groups'
  from (values (v_teacher), (v_owner)) as t(pid)
  where pid is not null;
  return v_id;
exception when unique_violation then
  raise exception 'Bu görüşme saati başka bir veli tarafından alınmış.';
end;
$$;
grant execute on function public.veli_meeting_book(uuid, text, text) to authenticated;

create or replace function public.veli_meeting_cancel_booking(p_booking_id uuid)
returns void
language plpgsql security definer set search_path = public
as $$
declare v_group uuid; v_parent uuid; v_slot uuid; v_teacher uuid; v_date date; v_start time; v_end time; v_name text;
begin
  select b.group_id, b.parent_id, b.slot_id, s.teacher_id, s.meeting_date, s.start_time, s.end_time, p.display_name
    into v_group, v_parent, v_slot, v_teacher, v_date, v_start, v_end, v_name
  from public.teacher_meeting_bookings b
  join public.teacher_meeting_slots s on s.id = b.slot_id
  join public.profiles p on p.id = b.parent_id
  where b.id = p_booking_id and b.status = 'booked';
  if v_group is null then raise exception 'Randevu bulunamadı.'; end if;
  if v_parent <> auth.uid() and not public.is_group_manager(v_group) and not public.is_group_teacher(v_group) then
    raise exception 'Bu randevuyu iptal etme yetkin yok.';
  end if;
  update public.teacher_meeting_bookings set status = 'cancelled', cancelled_at = now() where id = p_booking_id;
  if v_parent = auth.uid() then
    insert into public.notifications (profile_id, kind, title, body, link_view)
    values (v_teacher, 'group_activity', 'Veli görüşmesi iptal edildi',
            coalesce(v_name, 'Bir veli') || ' · ' || to_char(v_date, 'DD.MM.YYYY') || ' ' || v_start::text || '–' || v_end::text || ' randevusunu iptal etti.',
            'groups');
  end if;
end;
$$;
grant execute on function public.veli_meeting_cancel_booking(uuid) to authenticated;

create or replace function public.veli_meeting_close_slot(p_slot_id uuid)
returns void
language plpgsql security definer set search_path = public
as $$
declare v_group uuid;
begin
  select group_id into v_group from public.teacher_meeting_slots where id = p_slot_id and status = 'open';
  if v_group is null then raise exception 'Görüşme saati bulunamadı.'; end if;
  if not public.is_group_manager(v_group) and not public.is_group_teacher(v_group) then
    raise exception 'Bu saati kapatma yetkin yok.';
  end if;
  if exists (select 1 from public.teacher_meeting_bookings where slot_id = p_slot_id and status = 'booked') then
    raise exception 'Önce bu saatteki veli randevusunu iptal et.';
  end if;
  update public.teacher_meeting_slots set status = 'closed' where id = p_slot_id;
end;
$$;
grant execute on function public.veli_meeting_close_slot(uuid) to authenticated;

-- Veli modüllerine görüşme takvimi modülünü ekle
create or replace function public.group_auto_modules()
returns trigger
language plpgsql security definer set search_path = public
as $$
begin
  if new.kind = 'site' then
    insert into public.group_modules (group_id, module_id) values
      (new.id, 'site_yonetimi'), (new.id, 'kasa'), (new.id, 'anket'), (new.id, 'gorus_oneri'), (new.id, 'toplanti')
    on conflict (group_id, module_id) do nothing;
  elsif new.kind = 'veli' then
    insert into public.group_modules (group_id, module_id) values
      (new.id, 'veli_yonetimi'), (new.id, 'kasa'), (new.id, 'anket'), (new.id, 'gorus_oneri'), (new.id, 'toplanti'), (new.id, 'veli_gorusme')
    on conflict (group_id, module_id) do nothing;
  end if;
  return new;
end;
$$;

insert into public.group_modules (group_id, module_id)
select g.id, 'veli_gorusme' from public.groups g where g.kind = 'veli'
on conflict (group_id, module_id) do nothing;

commit;
