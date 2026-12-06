-- İşletme ekibi + işletme içi işleyiş (görev, vardiya, izin, günlük defter).
-- Personel üye numarasıyla eklenir; yönetim hakkı kazanmaz (business_members'tan ayrıdır).
-- Müşteriler/sakinler bu verilere erişemez. Çalışmayan yer tutucu modüller kaldırılır.
begin;

-- 1) Yer tutucu modülleri temizle; tek "Ekip & işleyiş" modülü bırak
delete from public.business_modules where module_id in ('durum','sira','sadakat','etkinlik','talepler','analitik','vardiya','atama','mesai');
delete from public.modules where id in ('durum','sira','sadakat','etkinlik','talepler','analitik','vardiya','atama','mesai');
update public.modules set name = 'Ekip & işleyiş',
  description = 'Personelini üye numarasıyla ekle; görev, vardiya, izin ve günlük defteri tek ekranda yönet. Müşteriler görmez.'
 where id = 'ekip';

-- 2) Personel
create table if not exists public.business_staff (
  business_id uuid not null references public.businesses(id) on delete cascade,
  profile_id uuid not null references public.profiles(id) on delete cascade,
  title text not null default 'Personel',
  added_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  primary key (business_id, profile_id)
);
create index if not exists idx_business_staff_profile on public.business_staff (profile_id);
create index if not exists idx_business_staff_added_by on public.business_staff (added_by);
alter table public.business_staff enable row level security;
revoke all on public.business_staff from anon, authenticated;

create or replace function public.is_business_staff(p_business_id uuid)
returns boolean language sql stable security definer set search_path = public
as $$ select exists (select 1 from public.business_staff s where s.business_id = p_business_id and s.profile_id = auth.uid()); $$;
revoke all on function public.is_business_staff(uuid) from public, anon;
grant execute on function public.is_business_staff(uuid) to authenticated;

-- Ekip modülü açık ve işletme onaylı mı?
create or replace function public.business_team_active(p_business_id uuid)
returns boolean language sql stable security definer set search_path = public
as $$ select exists (select 1 from public.businesses b where b.id = p_business_id and b.status = 'active') and public.business_module_entitled(p_business_id, 'ekip'); $$;
revoke all on function public.business_team_active(uuid) from public, anon;
grant execute on function public.business_team_active(uuid) to authenticated;

-- yönetici mi, personel mi (ve ekip modülü açık mı)
create or replace function public.business_team_access(p_business_id uuid)
returns text language plpgsql stable security definer set search_path = public
as $$
begin
  if auth.uid() is null or not public.business_team_active(p_business_id) then return null; end if;
  if public.business_can_manage(p_business_id) then return 'manager'; end if;
  if public.is_business_staff(p_business_id) then return 'staff'; end if;
  return null;
end $$;
revoke all on function public.business_team_access(uuid) from public, anon;
grant execute on function public.business_team_access(uuid) to authenticated;

create or replace function public.business_staff_add(p_business_id uuid, p_user_no text, p_title text default 'Personel')
returns uuid language plpgsql security definer set search_path = public
as $$
declare v_no text := upper(trim(coalesce(p_user_no,''))); v_pid uuid; v_name text; v_title text := left(coalesce(nullif(trim(coalesce(p_title,'')),''),'Personel'),40);
begin
  if public.business_team_access(p_business_id) is distinct from 'manager' then raise exception 'Personel eklemek için işletme yöneticisi olmalı ve Ekip & işleyiş modülü açık olmalı.'; end if;
  select name into v_name from public.businesses where id = p_business_id;
  if v_no = '' then raise exception 'Üye numarası gerekli.'; end if;
  select id into v_pid from public.profiles where user_no = v_no and deleted_at is null;
  if v_pid is null then raise exception 'Bu üye numarasıyla kayıtlı hesap bulunamadı.'; end if;
  if v_pid = auth.uid() then raise exception 'Kendini personel olarak ekleyemezsin.'; end if;
  if public.business_can_manage(p_business_id) and exists (select 1 from public.business_members m where m.business_id = p_business_id and m.profile_id = v_pid and m.status = 'active') then
    raise exception 'Bu kişi zaten işletme yöneticisi.';
  end if;
  if (select count(*) from public.business_staff where business_id = p_business_id) >= 100 and not exists (select 1 from public.business_staff where business_id = p_business_id and profile_id = v_pid) then
    raise exception 'Personel sınırına ulaşıldı.';
  end if;
  insert into public.business_staff (business_id, profile_id, title, added_by) values (p_business_id, v_pid, v_title, auth.uid())
  on conflict (business_id, profile_id) do update set title = excluded.title;
  insert into public.notifications (profile_id, kind, title, body, link_view)
  values (v_pid, 'group_activity', 'Personel olarak eklendin', v_name || ' işletmesinin personel paneline erişimin açıldı. Gruplarım sayfasından girebilirsin.', 'groups');
  return v_pid;
end $$;
revoke all on function public.business_staff_add(uuid,text,text) from public, anon;
grant execute on function public.business_staff_add(uuid,text,text) to authenticated;

create or replace function public.business_staff_list(p_business_id uuid)
returns table(profile_id uuid, display_name text, user_no text, title text, created_at timestamptz)
language plpgsql stable security definer set search_path = public
as $$
begin
  if public.business_team_access(p_business_id) is distinct from 'manager' then raise exception 'Personel listesini yalnızca işletme yöneticisi görebilir.'; end if;
  return query select s.profile_id, p.display_name, p.user_no, s.title, s.created_at
    from public.business_staff s join public.profiles p on p.id = s.profile_id
    where s.business_id = p_business_id and p.deleted_at is null order by s.created_at;
end $$;
revoke all on function public.business_staff_list(uuid) from public, anon;
grant execute on function public.business_staff_list(uuid) to authenticated;

create or replace function public.business_staff_remove(p_business_id uuid, p_profile_id uuid)
returns void language plpgsql security definer set search_path = public
as $$
begin
  if auth.uid() is null or not public.business_can_manage(p_business_id) then raise exception 'Bu işlem için işletme yöneticisi olmalısın.'; end if;
  delete from public.business_staff where business_id = p_business_id and profile_id = p_profile_id;
  update public.business_tasks set assigned_to = null where business_id = p_business_id and assigned_to = p_profile_id and done_at is null;
  delete from public.business_shifts where business_id = p_business_id and staff_id = p_profile_id and shift_date >= current_date;
  delete from public.business_leaves where business_id = p_business_id and staff_id = p_profile_id and status = 'pending';
end $$;
revoke all on function public.business_staff_remove(uuid,uuid) from public, anon;
grant execute on function public.business_staff_remove(uuid,uuid) to authenticated;

create or replace function public.my_staff_businesses()
returns table(business_id uuid, business_name text, title text)
language sql stable security definer set search_path = public
as $$
  select b.id, b.name, s.title from public.business_staff s join public.businesses b on b.id = s.business_id
  where s.profile_id = auth.uid() and b.status = 'active' and public.business_module_entitled(b.id, 'ekip') order by b.name;
$$;
revoke all on function public.my_staff_businesses() from public, anon;
grant execute on function public.my_staff_businesses() to authenticated;

-- 3) Görevler
create table if not exists public.business_tasks (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  title text not null,
  description text,
  due_date date,
  assigned_to uuid references public.profiles(id) on delete set null,
  created_by uuid references public.profiles(id) on delete set null,
  done_at timestamptz,
  done_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists idx_business_tasks_biz on public.business_tasks (business_id, created_at desc);
create index if not exists idx_business_tasks_assigned on public.business_tasks (assigned_to);
alter table public.business_tasks enable row level security;
revoke all on public.business_tasks from anon, authenticated;

create or replace function public.business_task_add(p_business_id uuid, p_title text, p_description text, p_due_date date, p_assigned_to uuid)
returns uuid language plpgsql security definer set search_path = public
as $$
declare v_id uuid; v_name text;
begin
  if public.business_team_access(p_business_id) is distinct from 'manager' then raise exception 'Görev eklemek için işletme yöneticisi olmalısın.'; end if;
  if length(trim(coalesce(p_title,''))) < 2 then raise exception 'Görev başlığı gerekli.'; end if;
  if p_assigned_to is not null and not exists (select 1 from public.business_staff where business_id = p_business_id and profile_id = p_assigned_to) then raise exception 'Görev yalnızca işletme personeline atanabilir.'; end if;
  select name into v_name from public.businesses where id = p_business_id;
  insert into public.business_tasks (business_id, title, description, due_date, assigned_to, created_by)
  values (p_business_id, left(trim(p_title),160), left(nullif(trim(coalesce(p_description,'')),''),1000), p_due_date, p_assigned_to, auth.uid()) returning id into v_id;
  insert into public.notifications (profile_id, kind, title, body, link_view)
  select s.profile_id, 'group_activity', case when p_assigned_to is null then 'Yeni görev: ' else 'Sana yeni görev: ' end || left(trim(p_title),120), v_name || ' işletmesinde yeni bir görev var.', 'groups'
  from public.business_staff s where s.business_id = p_business_id and (p_assigned_to is null or s.profile_id = p_assigned_to);
  return v_id;
end $$;
revoke all on function public.business_task_add(uuid,text,text,date,uuid) from public, anon;
grant execute on function public.business_task_add(uuid,text,text,date,uuid) to authenticated;

create or replace function public.business_task_list(p_business_id uuid)
returns table(id uuid, title text, description text, due_date date, assigned_to uuid, assigned_name text, done_at timestamptz, created_at timestamptz)
language plpgsql stable security definer set search_path = public
as $$
declare v_acc text := public.business_team_access(p_business_id);
begin
  if v_acc is null then raise exception 'Görevleri yalnızca işletme yönetimi ve personeli görebilir.'; end if;
  return query select t.id, t.title, t.description, t.due_date, t.assigned_to, p.display_name, t.done_at, t.created_at
    from public.business_tasks t left join public.profiles p on p.id = t.assigned_to
    where t.business_id = p_business_id and (v_acc = 'manager' or t.assigned_to is null or t.assigned_to = auth.uid())
    order by (t.done_at is not null), t.due_date nulls last, t.created_at desc limit 200;
end $$;
revoke all on function public.business_task_list(uuid) from public, anon;
grant execute on function public.business_task_list(uuid) to authenticated;

create or replace function public.business_task_done(p_id uuid, p_done boolean)
returns void language plpgsql security definer set search_path = public
as $$
declare v_biz uuid; v_assigned uuid; v_acc text;
begin
  select business_id, assigned_to into v_biz, v_assigned from public.business_tasks where id = p_id;
  if v_biz is null then raise exception 'Görev bulunamadı.'; end if;
  v_acc := public.business_team_access(v_biz);
  if not (v_acc = 'manager' or (v_acc = 'staff' and (v_assigned is null or v_assigned = auth.uid()))) then raise exception 'Bu görevi güncelleme yetkin yok.'; end if;
  update public.business_tasks set done_at = case when p_done then now() else null end, done_by = case when p_done then auth.uid() else null end where id = p_id;
end $$;
revoke all on function public.business_task_done(uuid,boolean) from public, anon;
grant execute on function public.business_task_done(uuid,boolean) to authenticated;

create or replace function public.business_task_delete(p_id uuid)
returns void language plpgsql security definer set search_path = public
as $$
declare v_biz uuid;
begin
  select business_id into v_biz from public.business_tasks where id = p_id;
  if v_biz is null or public.business_team_access(v_biz) is distinct from 'manager' then raise exception 'Görev silinemedi.'; end if;
  delete from public.business_tasks where id = p_id;
end $$;
revoke all on function public.business_task_delete(uuid) from public, anon;
grant execute on function public.business_task_delete(uuid) to authenticated;

-- 4) Vardiya
create table if not exists public.business_shifts (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  staff_id uuid not null references public.profiles(id) on delete cascade,
  shift_date date not null,
  start_time time not null,
  end_time time not null,
  note text,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists idx_business_shifts_biz on public.business_shifts (business_id, shift_date);
create index if not exists idx_business_shifts_staff on public.business_shifts (staff_id);
alter table public.business_shifts enable row level security;
revoke all on public.business_shifts from anon, authenticated;

create or replace function public.business_shift_add(p_business_id uuid, p_staff_id uuid, p_date date, p_start time, p_end time, p_note text)
returns uuid language plpgsql security definer set search_path = public
as $$
declare v_id uuid;
begin
  if public.business_team_access(p_business_id) is distinct from 'manager' then raise exception 'Vardiya eklemek için işletme yöneticisi olmalısın.'; end if;
  if not exists (select 1 from public.business_staff where business_id = p_business_id and profile_id = p_staff_id) then raise exception 'Vardiya için personel seç.'; end if;
  if p_date is null or p_start is null or p_end is null then raise exception 'Tarih ve saat gerekli.'; end if;
  if exists (select 1 from public.business_leaves l where l.business_id = p_business_id and l.staff_id = p_staff_id and l.status = 'approved' and p_date between l.from_date and l.to_date) then
    raise exception 'Bu personel o gün onaylı izinli.';
  end if;
  insert into public.business_shifts (business_id, staff_id, shift_date, start_time, end_time, note, created_by)
  values (p_business_id, p_staff_id, p_date, p_start, p_end, left(nullif(trim(coalesce(p_note,'')),''),200), auth.uid()) returning id into v_id;
  return v_id;
end $$;
revoke all on function public.business_shift_add(uuid,uuid,date,time,time,text) from public, anon;
grant execute on function public.business_shift_add(uuid,uuid,date,time,time,text) to authenticated;

create or replace function public.business_shift_list(p_business_id uuid)
returns table(id uuid, staff_id uuid, staff_name text, shift_date date, start_time time, end_time time, note text)
language plpgsql stable security definer set search_path = public
as $$
begin
  if public.business_team_access(p_business_id) is null then raise exception 'Vardiyaları yalnızca işletme yönetimi ve personeli görebilir.'; end if;
  return query select s.id, s.staff_id, p.display_name, s.shift_date, s.start_time, s.end_time, s.note
    from public.business_shifts s left join public.profiles p on p.id = s.staff_id
    where s.business_id = p_business_id and s.shift_date >= current_date - 1 and s.shift_date <= current_date + 45
    order by s.shift_date, s.start_time;
end $$;
revoke all on function public.business_shift_list(uuid) from public, anon;
grant execute on function public.business_shift_list(uuid) to authenticated;

create or replace function public.business_shift_delete(p_id uuid)
returns void language plpgsql security definer set search_path = public
as $$
declare v_biz uuid;
begin
  select business_id into v_biz from public.business_shifts where id = p_id;
  if v_biz is null or public.business_team_access(v_biz) is distinct from 'manager' then raise exception 'Vardiya silinemedi.'; end if;
  delete from public.business_shifts where id = p_id;
end $$;
revoke all on function public.business_shift_delete(uuid) from public, anon;
grant execute on function public.business_shift_delete(uuid) to authenticated;

-- 5) İzin talepleri
create table if not exists public.business_leaves (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  staff_id uuid not null references public.profiles(id) on delete cascade,
  from_date date not null,
  to_date date not null,
  reason text,
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  decided_by uuid references public.profiles(id) on delete set null,
  decided_at timestamptz,
  created_at timestamptz not null default now(),
  check (to_date >= from_date)
);
create index if not exists idx_business_leaves_biz on public.business_leaves (business_id, from_date);
create index if not exists idx_business_leaves_staff on public.business_leaves (staff_id);
alter table public.business_leaves enable row level security;
revoke all on public.business_leaves from anon, authenticated;

create or replace function public.business_leave_request(p_business_id uuid, p_from date, p_to date, p_reason text)
returns uuid language plpgsql security definer set search_path = public
as $$
declare v_id uuid; v_name text;
begin
  if public.business_team_access(p_business_id) is distinct from 'staff' then raise exception 'İzin talebi yalnızca işletme personeli tarafından açılır.'; end if;
  if p_from is null or p_to is null or p_to < p_from then raise exception 'Tarih aralığı geçersiz.'; end if;
  if p_from < current_date then raise exception 'Geçmiş tarih için izin istenemez.'; end if;
  if p_to - p_from > 60 then raise exception 'En fazla 60 günlük izin istenebilir.'; end if;
  insert into public.business_leaves (business_id, staff_id, from_date, to_date, reason) values (p_business_id, auth.uid(), p_from, p_to, left(nullif(trim(coalesce(p_reason,'')),''),300)) returning id into v_id;
  select b.name into v_name from public.businesses b where b.id = p_business_id;
  insert into public.notifications (profile_id, kind, title, body, link_view)
  select m.profile_id, 'group_activity', 'Yeni izin talebi', v_name || ' işletmesinde bir personel izin istedi.', 'businesses'
  from public.business_members m where m.business_id = p_business_id and m.status = 'active';
  return v_id;
end $$;
revoke all on function public.business_leave_request(uuid,date,date,text) from public, anon;
grant execute on function public.business_leave_request(uuid,date,date,text) to authenticated;

create or replace function public.business_leave_list(p_business_id uuid)
returns table(id uuid, staff_id uuid, staff_name text, from_date date, to_date date, reason text, status text, created_at timestamptz)
language plpgsql stable security definer set search_path = public
as $$
declare v_acc text := public.business_team_access(p_business_id);
begin
  if v_acc is null then raise exception 'İzinleri yalnızca işletme yönetimi ve personeli görebilir.'; end if;
  return query select l.id, l.staff_id, p.display_name, l.from_date, l.to_date, l.reason, l.status, l.created_at
    from public.business_leaves l left join public.profiles p on p.id = l.staff_id
    where l.business_id = p_business_id and (v_acc = 'manager' or l.staff_id = auth.uid()) and l.to_date >= current_date - 30
    order by (l.status <> 'pending'), l.from_date limit 100;
end $$;
revoke all on function public.business_leave_list(uuid) from public, anon;
grant execute on function public.business_leave_list(uuid) to authenticated;

create or replace function public.business_leave_decide(p_id uuid, p_approve boolean)
returns void language plpgsql security definer set search_path = public
as $$
declare v_biz uuid; v_staff uuid; v_name text;
begin
  select business_id, staff_id into v_biz, v_staff from public.business_leaves where id = p_id and status = 'pending';
  if v_biz is null or public.business_team_access(v_biz) is distinct from 'manager' then raise exception 'İzin talebi bulunamadı veya yetkin yok.'; end if;
  update public.business_leaves set status = case when p_approve then 'approved' else 'rejected' end, decided_by = auth.uid(), decided_at = now() where id = p_id;
  select name into v_name from public.businesses where id = v_biz;
  insert into public.notifications (profile_id, kind, title, body, link_view)
  values (v_staff, 'group_activity', case when p_approve then 'İzin talebin onaylandı' else 'İzin talebin reddedildi' end, v_name || ' işletmesindeki izin talebin güncellendi.', 'groups');
end $$;
revoke all on function public.business_leave_decide(uuid,boolean) from public, anon;
grant execute on function public.business_leave_decide(uuid,boolean) to authenticated;

create or replace function public.business_leave_cancel(p_id uuid)
returns void language plpgsql security definer set search_path = public
as $$
begin
  delete from public.business_leaves where id = p_id and staff_id = auth.uid() and status = 'pending';
end $$;
revoke all on function public.business_leave_cancel(uuid) from public, anon;
grant execute on function public.business_leave_cancel(uuid) to authenticated;

-- 6) Günlük defter (vardiya devri, eksik malzeme, arıza, not)
create table if not exists public.business_log (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  kind text not null check (kind in ('devir','eksik','ariza','diger')),
  title text not null,
  note text,
  created_by uuid references public.profiles(id) on delete set null,
  resolved_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists idx_business_log_biz on public.business_log (business_id, created_at desc);
alter table public.business_log enable row level security;
revoke all on public.business_log from anon, authenticated;

create or replace function public.business_log_add(p_business_id uuid, p_kind text, p_title text, p_note text)
returns uuid language plpgsql security definer set search_path = public
as $$
declare v_id uuid; v_name text;
begin
  if public.business_team_access(p_business_id) is null then raise exception 'Kayıt eklemek için işletme yönetimi veya personeli olmalısın.'; end if;
  if p_kind not in ('devir','eksik','ariza','diger') then raise exception 'Tür geçersiz.'; end if;
  if length(trim(coalesce(p_title,''))) < 2 then raise exception 'Başlık gerekli.'; end if;
  insert into public.business_log (business_id, kind, title, note, created_by) values (p_business_id, p_kind, left(trim(p_title),140), left(nullif(trim(coalesce(p_note,'')),''),1000), auth.uid()) returning id into v_id;
  select name into v_name from public.businesses where id = p_business_id;
  insert into public.notifications (profile_id, kind, title, body, link_view)
  select m.profile_id, 'group_activity', 'Yeni defter kaydı: ' || left(trim(p_title),100), v_name || ' işletmesinin günlük defterine kayıt eklendi.', 'businesses'
  from public.business_members m where m.business_id = p_business_id and m.status = 'active' and m.profile_id <> auth.uid();
  return v_id;
end $$;
revoke all on function public.business_log_add(uuid,text,text,text) from public, anon;
grant execute on function public.business_log_add(uuid,text,text,text) to authenticated;

create or replace function public.business_log_list(p_business_id uuid)
returns table(id uuid, kind text, title text, note text, author text, resolved_at timestamptz, created_at timestamptz)
language plpgsql stable security definer set search_path = public
as $$
begin
  if public.business_team_access(p_business_id) is null then raise exception 'Defteri yalnızca işletme yönetimi ve personeli görebilir.'; end if;
  return query select g.id, g.kind, g.title, g.note, p.display_name, g.resolved_at, g.created_at
    from public.business_log g left join public.profiles p on p.id = g.created_by
    where g.business_id = p_business_id order by (g.resolved_at is not null), g.created_at desc limit 100;
end $$;
revoke all on function public.business_log_list(uuid) from public, anon;
grant execute on function public.business_log_list(uuid) to authenticated;

create or replace function public.business_log_resolve(p_id uuid, p_resolved boolean)
returns void language plpgsql security definer set search_path = public
as $$
declare v_biz uuid;
begin
  select business_id into v_biz from public.business_log where id = p_id;
  if v_biz is null or public.business_team_access(v_biz) is null then raise exception 'Kayıt güncellenemedi.'; end if;
  update public.business_log set resolved_at = case when p_resolved then now() else null end where id = p_id;
end $$;
revoke all on function public.business_log_resolve(uuid,boolean) from public, anon;
grant execute on function public.business_log_resolve(uuid,boolean) to authenticated;

create or replace function public.business_log_delete(p_id uuid)
returns void language plpgsql security definer set search_path = public
as $$
declare v_biz uuid;
begin
  select business_id into v_biz from public.business_log where id = p_id;
  if v_biz is null or public.business_team_access(v_biz) is distinct from 'manager' then raise exception 'Kayıt silinemedi.'; end if;
  delete from public.business_log where id = p_id;
end $$;
revoke all on function public.business_log_delete(uuid) from public, anon;
grant execute on function public.business_log_delete(uuid) to authenticated;

commit;
