-- Veli grupları: öğrenci listesi, yoklama ve izin formları
begin;

create table if not exists public.veli_students (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups(id) on delete cascade,
  full_name text not null,
  parent_profile_id uuid references public.profiles(id) on delete set null,
  created_by uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now()
);
create index if not exists veli_students_group_idx on public.veli_students (group_id, created_at asc);
alter table public.veli_students enable row level security;
revoke all on public.veli_students from anon, authenticated;

create table if not exists public.veli_attendance (
  student_id uuid not null references public.veli_students(id) on delete cascade,
  group_id uuid not null references public.groups(id) on delete cascade,
  attendance_date date not null,
  status text not null check (status in ('present','absent','late','excused')),
  note text,
  marked_by uuid references public.profiles(id) on delete set null,
  updated_at timestamptz not null default now(),
  primary key (student_id, attendance_date)
);
alter table public.veli_attendance enable row level security;
revoke all on public.veli_attendance from anon, authenticated;

create table if not exists public.veli_forms (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups(id) on delete cascade,
  created_by uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  description text,
  event_date date,
  due_date date,
  created_at timestamptz not null default now()
);
alter table public.veli_forms enable row level security;
revoke all on public.veli_forms from anon, authenticated;

create table if not exists public.veli_form_responses (
  form_id uuid not null references public.veli_forms(id) on delete cascade,
  student_id uuid not null references public.veli_students(id) on delete cascade,
  parent_profile_id uuid not null references public.profiles(id) on delete cascade,
  status text not null check (status in ('yes','no')),
  note text,
  responded_at timestamptz not null default now(),
  primary key (form_id, student_id)
);
alter table public.veli_form_responses enable row level security;
revoke all on public.veli_form_responses from anon, authenticated;

create or replace function public.veli_students_list(p_group_id uuid)
returns table(student_id uuid, full_name text, parent_profile_id uuid, parent_display text, parent_no text, created_at timestamptz)
language plpgsql stable security definer set search_path = public
as $$
declare v_manager boolean;
begin
  if auth.uid() is null or (not public.is_group_member(p_group_id) and not public.is_group_manager(p_group_id)) then
    raise exception 'Bu sınıf listesini görmek için grup üyesi olmalısın.';
  end if;
  v_manager := public.group_can_publish(p_group_id);
  return query
    select s.id, s.full_name, s.parent_profile_id, p.display_name, p.user_no, s.created_at
    from public.veli_students s
    left join public.profiles p on p.id = s.parent_profile_id
    where s.group_id = p_group_id and (v_manager or s.parent_profile_id = auth.uid())
    order by s.full_name asc;
end;
$$;
grant execute on function public.veli_students_list(uuid) to authenticated;

create or replace function public.veli_student_add(p_group_id uuid, p_full_name text, p_parent_id uuid)
returns uuid language plpgsql security definer set search_path = public
as $$
declare v_id uuid;
begin
  if not public.group_can_publish(p_group_id) then raise exception 'Öğrenci eklemek için öğretmen veya yönetici olmalısın.'; end if;
  if length(trim(coalesce(p_full_name,''))) < 2 then raise exception 'Öğrenci adı gerekli.'; end if;
  if p_parent_id is not null and not exists (select 1 from public.group_members where group_id = p_group_id and profile_id = p_parent_id and status = 'active') then
    raise exception 'Veli aktif grup üyesi olmalı.';
  end if;
  if (select count(*) from public.veli_students where group_id = p_group_id) >= 100 then raise exception 'Bir veli grubunda en fazla 100 öğrenci kaydı olabilir.'; end if;
  insert into public.veli_students (group_id, full_name, parent_profile_id, created_by)
  values (p_group_id, trim(p_full_name), p_parent_id, auth.uid()) returning id into v_id;
  if p_parent_id is not null then
    insert into public.notifications (profile_id, kind, title, body, link_view)
    values (p_parent_id, 'group_activity', 'Sınıf listesine eklendiniz',
            trim(p_full_name) || ' veli grubunun sınıf listesine eklendi.', 'groups');
  end if;
  return v_id;
end;
$$;
grant execute on function public.veli_student_add(uuid, text, uuid) to authenticated;

create or replace function public.veli_student_delete(p_student_id uuid)
returns void language plpgsql security definer set search_path = public
as $$
declare v_group uuid;
begin
  select group_id into v_group from public.veli_students where id = p_student_id;
  if v_group is null then raise exception 'Öğrenci bulunamadı.'; end if;
  if not public.group_can_publish(v_group) then raise exception 'Bu işlem için yetkin yok.'; end if;
  delete from public.veli_students where id = p_student_id;
end;
$$;
grant execute on function public.veli_student_delete(uuid) to authenticated;

create or replace function public.veli_attendance_day(p_group_id uuid, p_date date)
returns table(student_id uuid, full_name text, parent_profile_id uuid, status text, note text)
language plpgsql stable security definer set search_path = public
as $$
declare v_manager boolean; v_date date := coalesce(p_date, current_date);
begin
  if auth.uid() is null or (not public.is_group_member(p_group_id) and not public.is_group_manager(p_group_id)) then
    raise exception 'Yoklamayı görmek için grup üyesi olmalısın.';
  end if;
  v_manager := public.group_can_publish(p_group_id);
  return query
    select s.id, s.full_name, s.parent_profile_id, a.status, a.note
    from public.veli_students s
    left join public.veli_attendance a on a.student_id = s.id and a.attendance_date = v_date
    where s.group_id = p_group_id and (v_manager or s.parent_profile_id = auth.uid())
    order by s.full_name asc;
end;
$$;
grant execute on function public.veli_attendance_day(uuid, date) to authenticated;

create or replace function public.veli_attendance_set(p_student_id uuid, p_date date, p_status text, p_note text)
returns void language plpgsql security definer set search_path = public
as $$
declare v_group uuid; v_name text; v_parent uuid;
begin
  select group_id, full_name, parent_profile_id into v_group, v_name, v_parent from public.veli_students where id = p_student_id;
  if v_group is null then raise exception 'Öğrenci bulunamadı.'; end if;
  if not public.group_can_publish(v_group) then raise exception 'Yoklama almak için öğretmen veya yönetici olmalısın.'; end if;
  if p_status not in ('present','absent','late','excused') then raise exception 'Geçersiz yoklama durumu.'; end if;
  insert into public.veli_attendance (student_id, group_id, attendance_date, status, note, marked_by)
  values (p_student_id, v_group, coalesce(p_date, current_date), p_status, nullif(trim(coalesce(p_note,'')), ''), auth.uid())
  on conflict (student_id, attendance_date) do update
    set status = excluded.status, note = excluded.note, marked_by = auth.uid(), updated_at = now();
  if p_status in ('absent','late') and v_parent is not null then
    insert into public.notifications (profile_id, kind, title, body, link_view)
    values (v_parent, 'group_activity', 'Yoklama: ' || v_name,
            to_char(coalesce(p_date, current_date), 'DD.MM.YYYY') || ' · ' || (case p_status when 'absent' then 'Devamsız' else 'Geç geldi' end), 'groups');
  end if;
end;
$$;
grant execute on function public.veli_attendance_set(uuid, date, text, text) to authenticated;

create or replace function public.veli_forms_list(p_group_id uuid)
returns table(form_id uuid, title text, description text, event_date date, due_date date, created_at timestamptz)
language plpgsql stable security definer set search_path = public
as $$
declare v_manager boolean;
begin
  if auth.uid() is null or (not public.is_group_member(p_group_id) and not public.is_group_manager(p_group_id)) then
    raise exception 'Formları görmek için grup üyesi olmalısın.';
  end if;
  v_manager := public.group_can_publish(p_group_id);
  return query
    select f.id, f.title, f.description, f.event_date, f.due_date, f.created_at
    from public.veli_forms f
    where f.group_id = p_group_id
      and (v_manager or exists (
        select 1 from public.veli_students s where s.group_id = p_group_id and s.parent_profile_id = auth.uid()
      ))
    order by f.created_at desc;
end;
$$;
grant execute on function public.veli_forms_list(uuid) to authenticated;

create or replace function public.veli_form_responses_list(p_group_id uuid)
returns table(form_id uuid, student_id uuid, student_name text, parent_profile_id uuid, parent_display text, status text, note text, responded_at timestamptz)
language plpgsql stable security definer set search_path = public
as $$
declare v_manager boolean;
begin
  if auth.uid() is null or (not public.is_group_member(p_group_id) and not public.is_group_manager(p_group_id)) then
    raise exception 'Form yanıtlarını görmek için grup üyesi olmalısın.';
  end if;
  v_manager := public.group_can_publish(p_group_id);
  return query
    select r.form_id, r.student_id, s.full_name, r.parent_profile_id, p.display_name, r.status, r.note, r.responded_at
    from public.veli_form_responses r
    join public.veli_students s on s.id = r.student_id
    join public.profiles p on p.id = r.parent_profile_id
    where s.group_id = p_group_id and (v_manager or r.parent_profile_id = auth.uid())
    order by r.responded_at desc;
end;
$$;
grant execute on function public.veli_form_responses_list(uuid) to authenticated;

create or replace function public.veli_form_add(p_group_id uuid, p_title text, p_description text, p_event_date date, p_due_date date)
returns uuid language plpgsql security definer set search_path = public
as $$
declare v_id uuid; v_group text;
begin
  if not public.group_can_publish(p_group_id) then raise exception 'Form oluşturmak için öğretmen veya yönetici olmalısın.'; end if;
  if length(trim(coalesce(p_title,''))) < 2 then raise exception 'Form başlığı gerekli.'; end if;
  select name into v_group from public.groups where id = p_group_id;
  insert into public.veli_forms (group_id, created_by, title, description, event_date, due_date)
  values (p_group_id, auth.uid(), trim(p_title), nullif(trim(coalesce(p_description,'')), ''), p_event_date, p_due_date)
  returning id into v_id;
  insert into public.notifications (profile_id, kind, title, body, link_view)
  select distinct s.parent_profile_id, 'group_activity', 'Yeni izin formu: ' || trim(p_title),
         coalesce(v_group, 'Veli grubu') || ' · ' || trim(p_title), 'groups'
  from public.veli_students s join public.profiles pr on pr.id = s.parent_profile_id and pr.deleted_at is null
  where s.group_id = p_group_id and s.parent_profile_id is not null;
  return v_id;
end;
$$;
grant execute on function public.veli_form_add(uuid, text, text, date, date) to authenticated;

create or replace function public.veli_form_respond(p_form_id uuid, p_student_id uuid, p_status text, p_note text)
returns void language plpgsql security definer set search_path = public
as $$
declare v_group uuid; v_parent uuid; v_name text;
begin
  select f.group_id, s.parent_profile_id, s.full_name into v_group, v_parent, v_name
  from public.veli_forms f join public.veli_students s on s.id = p_student_id and s.group_id = f.group_id
  where f.id = p_form_id;
  if v_group is null then raise exception 'Form veya öğrenci bulunamadı.'; end if;
  if v_parent is null or v_parent <> auth.uid() then raise exception 'Bu öğrencinin velisi değilsin.'; end if;
  if p_status not in ('yes','no') then raise exception 'Geçersiz yanıt.'; end if;
  insert into public.veli_form_responses (form_id, student_id, parent_profile_id, status, note)
  values (p_form_id, p_student_id, auth.uid(), p_status, nullif(trim(coalesce(p_note,'')), ''))
  on conflict (form_id, student_id) do update
    set status = excluded.status, note = excluded.note, parent_profile_id = auth.uid(), responded_at = now();
end;
$$;
grant execute on function public.veli_form_respond(uuid, uuid, text, text) to authenticated;

commit;
