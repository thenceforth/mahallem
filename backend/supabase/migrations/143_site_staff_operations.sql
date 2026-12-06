-- Site personeli + personele özel Operasyon (görev, vardiya, plaka defteri, olay defteri)
-- Personel, grubun üyesi olmak zorunda değil (başka ilde yaşayabilir); üye numarasıyla eklenir.
-- Sakinler operasyon verilerine erişemez; personel listesini yalnızca yöneticiler görür.
begin;

create table if not exists public.group_staff (
  group_id uuid not null references public.groups(id) on delete cascade,
  profile_id uuid not null references public.profiles(id) on delete cascade,
  title text not null default 'Personel',
  added_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  primary key (group_id, profile_id)
);
create index if not exists idx_group_staff_profile on public.group_staff (profile_id);
create index if not exists idx_group_staff_added_by on public.group_staff (added_by);
alter table public.group_staff enable row level security;
revoke all on public.group_staff from anon, authenticated;

create or replace function public.is_group_staff(p_group_id uuid)
returns boolean language sql stable security definer set search_path = public
as $$
  select exists (
    select 1 from public.group_staff s
    join public.groups g on g.id = s.group_id
    where s.group_id = p_group_id and s.profile_id = auth.uid() and g.deleted_at is null
  );
$$;
revoke all on function public.is_group_staff(uuid) from public, anon;
grant execute on function public.is_group_staff(uuid) to authenticated;

create or replace function public.group_staff_add(p_group_id uuid, p_user_no text, p_title text default 'Personel')
returns uuid language plpgsql security definer set search_path = public
as $$
declare v_no text := upper(trim(coalesce(p_user_no,''))); v_pid uuid; v_name text; v_title text := left(coalesce(nullif(trim(coalesce(p_title,'')),''),'Personel'), 40);
begin
  if auth.uid() is null or not public.is_group_manager(p_group_id) then raise exception 'Personel eklemek için site yöneticisi olmalısın.'; end if;
  select name into v_name from public.groups where id = p_group_id and kind = 'site' and deleted_at is null;
  if v_name is null then raise exception 'Personel yalnızca site gruplarında kullanılır.'; end if;
  if v_no = '' then raise exception 'Üye numarası gerekli.'; end if;
  select id into v_pid from public.profiles where user_no = v_no and deleted_at is null;
  if v_pid is null then raise exception 'Bu üye numarasıyla kayıtlı hesap bulunamadı.'; end if;
  if v_pid = auth.uid() then raise exception 'Kendini personel olarak ekleyemezsin.'; end if;
  if (select count(*) from public.group_staff where group_id = p_group_id) >= 60 and not exists (select 1 from public.group_staff where group_id = p_group_id and profile_id = v_pid) then
    raise exception 'Personel sınırına ulaşıldı.';
  end if;
  insert into public.group_staff (group_id, profile_id, title, added_by)
  values (p_group_id, v_pid, v_title, auth.uid())
  on conflict (group_id, profile_id) do update set title = excluded.title;
  insert into public.notifications (profile_id, kind, title, body, link_view)
  values (v_pid, 'group_activity', 'Personel olarak eklendin', v_name || ' sitesinin operasyon paneline erişimin açıldı. Gruplarım sayfasından girebilirsin.', 'groups');
  return v_pid;
end $$;
revoke all on function public.group_staff_add(uuid,text,text) from public, anon;
grant execute on function public.group_staff_add(uuid,text,text) to authenticated;

create or replace function public.group_staff_list(p_group_id uuid)
returns table(profile_id uuid, display_name text, user_no text, title text, created_at timestamptz)
language plpgsql stable security definer set search_path = public
as $$
begin
  if auth.uid() is null or not public.is_group_manager(p_group_id) then raise exception 'Personel listesini yalnızca site yöneticisi görebilir.'; end if;
  return query
    select s.profile_id, p.display_name, p.user_no, s.title, s.created_at
    from public.group_staff s join public.profiles p on p.id = s.profile_id
    where s.group_id = p_group_id and p.deleted_at is null
    order by s.created_at;
end $$;
revoke all on function public.group_staff_list(uuid) from public, anon;
grant execute on function public.group_staff_list(uuid) to authenticated;

create or replace function public.group_staff_remove(p_group_id uuid, p_profile_id uuid)
returns void language plpgsql security definer set search_path = public
as $$
begin
  if auth.uid() is null or not public.is_group_manager(p_group_id) then raise exception 'Bu işlem için site yöneticisi olmalısın.'; end if;
  delete from public.group_staff where group_id = p_group_id and profile_id = p_profile_id;
  update public.group_ops_tasks set assigned_to = null where group_id = p_group_id and assigned_to = p_profile_id and done_at is null;
end $$;
revoke all on function public.group_staff_remove(uuid,uuid) from public, anon;

create or replace function public.my_staff_sites()
returns table(group_id uuid, group_name text, title text)
language sql stable security definer set search_path = public
as $$
  select g.id, g.name, s.title
  from public.group_staff s join public.groups g on g.id = s.group_id
  where s.profile_id = auth.uid() and g.deleted_at is null
  order by g.name;
$$;
revoke all on function public.my_staff_sites() from public, anon;
grant execute on function public.my_staff_sites() to authenticated;

-- Operasyon görevleri (site yönetiminin personele verdiği işler)
create table if not exists public.group_ops_tasks (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups(id) on delete cascade,
  title text not null,
  description text,
  due_date date,
  assigned_to uuid references public.profiles(id) on delete set null,
  created_by uuid references public.profiles(id) on delete set null,
  done_at timestamptz,
  done_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists idx_group_ops_tasks_group on public.group_ops_tasks (group_id, created_at desc);
create index if not exists idx_group_ops_tasks_assigned on public.group_ops_tasks (assigned_to);
alter table public.group_ops_tasks enable row level security;
revoke all on public.group_ops_tasks from anon, authenticated;

create or replace function public.group_ops_task_add(p_group_id uuid, p_title text, p_description text, p_due_date date, p_assigned_to uuid)
returns uuid language plpgsql security definer set search_path = public
as $$
declare v_id uuid; v_name text;
begin
  if auth.uid() is null or not public.is_group_manager(p_group_id) then raise exception 'Görev eklemek için site yöneticisi olmalısın.'; end if;
  select name into v_name from public.groups where id = p_group_id and kind = 'site' and deleted_at is null;
  if v_name is null then raise exception 'Görevler yalnızca site gruplarında kullanılır.'; end if;
  if length(trim(coalesce(p_title,''))) < 2 then raise exception 'Görev başlığı gerekli.'; end if;
  if p_assigned_to is not null and not exists (select 1 from public.group_staff where group_id = p_group_id and profile_id = p_assigned_to) then
    raise exception 'Görev yalnızca site personeline atanabilir.';
  end if;
  insert into public.group_ops_tasks (group_id, title, description, due_date, assigned_to, created_by)
  values (p_group_id, left(trim(p_title),160), left(nullif(trim(coalesce(p_description,'')),''),1000), p_due_date, p_assigned_to, auth.uid())
  returning id into v_id;
  insert into public.notifications (profile_id, kind, title, body, link_view)
  select s.profile_id, 'group_activity', case when p_assigned_to is null then 'Yeni görev: ' else 'Sana yeni görev: ' end || left(trim(p_title),120), v_name || ' sitesinde yeni bir operasyon görevi var.', 'groups'
  from public.group_staff s where s.group_id = p_group_id and (p_assigned_to is null or s.profile_id = p_assigned_to);
  return v_id;
end $$;
revoke all on function public.group_ops_task_add(uuid,text,text,date,uuid) from public, anon;
grant execute on function public.group_ops_task_add(uuid,text,text,date,uuid) to authenticated;

create or replace function public.group_ops_tasks_list(p_group_id uuid)
returns table(id uuid, title text, description text, due_date date, assigned_to uuid, assigned_name text, done_at timestamptz, created_at timestamptz)
language plpgsql stable security definer set search_path = public
as $$
declare v_mgr boolean := public.is_group_manager(p_group_id);
begin
  if auth.uid() is null or (not v_mgr and not public.is_group_staff(p_group_id)) then raise exception 'Görevleri yalnızca site yönetimi ve personeli görebilir.'; end if;
  return query
    select t.id, t.title, t.description, t.due_date, t.assigned_to, p.display_name, t.done_at, t.created_at
    from public.group_ops_tasks t left join public.profiles p on p.id = t.assigned_to
    where t.group_id = p_group_id and (v_mgr or t.assigned_to is null or t.assigned_to = auth.uid())
    order by (t.done_at is not null), t.due_date nulls last, t.created_at desc
    limit 200;
end $$;
revoke all on function public.group_ops_tasks_list(uuid) from public, anon;
grant execute on function public.group_ops_tasks_list(uuid) to authenticated;

create or replace function public.group_ops_task_done(p_id uuid, p_done boolean)
returns void language plpgsql security definer set search_path = public
as $$
declare v_group uuid; v_assigned uuid;
begin
  select group_id, assigned_to into v_group, v_assigned from public.group_ops_tasks where id = p_id;
  if v_group is null then raise exception 'Görev bulunamadı.'; end if;
  if not (public.is_group_manager(v_group) or (public.is_group_staff(v_group) and (v_assigned is null or v_assigned = auth.uid()))) then
    raise exception 'Bu görevi güncelleme yetkin yok.';
  end if;
  update public.group_ops_tasks set done_at = case when p_done then now() else null end, done_by = case when p_done then auth.uid() else null end where id = p_id;
end $$;
revoke all on function public.group_ops_task_done(uuid,boolean) from public, anon;
grant execute on function public.group_ops_task_done(uuid,boolean) to authenticated;

create or replace function public.group_ops_task_delete(p_id uuid)
returns void language plpgsql security definer set search_path = public
as $$
declare v_group uuid;
begin
  select group_id into v_group from public.group_ops_tasks where id = p_id;
  if v_group is null or auth.uid() is null or not public.is_group_manager(v_group) then raise exception 'Görev silinemedi.'; end if;
  delete from public.group_ops_tasks where id = p_id;
end $$;
revoke all on function public.group_ops_task_delete(uuid) from public, anon;
grant execute on function public.group_ops_task_delete(uuid) to authenticated;

-- Olay & arıza defteri
create table if not exists public.group_ops_incidents (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups(id) on delete cascade,
  kind text not null check (kind in ('ariza','guvenlik','temizlik','diger')),
  title text not null,
  note text,
  created_by uuid references public.profiles(id) on delete set null,
  resolved_at timestamptz,
  resolved_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists idx_group_ops_incidents_group on public.group_ops_incidents (group_id, created_at desc);
alter table public.group_ops_incidents enable row level security;
revoke all on public.group_ops_incidents from anon, authenticated;

create or replace function public.group_incident_add(p_group_id uuid, p_kind text, p_title text, p_note text)
returns uuid language plpgsql security definer set search_path = public
as $$
declare v_id uuid; v_name text;
begin
  if auth.uid() is null or not (public.is_group_manager(p_group_id) or public.is_group_staff(p_group_id)) then raise exception 'Kayıt eklemek için site yönetimi veya personeli olmalısın.'; end if;
  select name into v_name from public.groups where id = p_group_id and kind = 'site' and deleted_at is null;
  if v_name is null then raise exception 'Defter yalnızca site gruplarında kullanılır.'; end if;
  if p_kind not in ('ariza','guvenlik','temizlik','diger') then raise exception 'Tür geçersiz.'; end if;
  if length(trim(coalesce(p_title,''))) < 2 then raise exception 'Başlık gerekli.'; end if;
  insert into public.group_ops_incidents (group_id, kind, title, note, created_by)
  values (p_group_id, p_kind, left(trim(p_title),140), left(nullif(trim(coalesce(p_note,'')),''),1000), auth.uid())
  returning id into v_id;
  insert into public.notifications (profile_id, kind, title, body, link_view)
  select distinct m.pid, 'group_activity', 'Yeni olay kaydı: ' || left(trim(p_title),100), v_name || ' sitesinin operasyon defterine kayıt eklendi.', 'groups'
  from (select owner_id as pid from public.groups where id = p_group_id
        union select gm.profile_id from public.group_members gm where gm.group_id = p_group_id and gm.status = 'active' and gm.role in ('kurucu','yonetici')) m
  where m.pid is not null and m.pid <> auth.uid();
  return v_id;
end $$;
revoke all on function public.group_incident_add(uuid,text,text,text) from public, anon;
grant execute on function public.group_incident_add(uuid,text,text,text) to authenticated;

create or replace function public.group_incident_list(p_group_id uuid)
returns table(id uuid, kind text, title text, note text, reporter text, resolved_at timestamptz, created_at timestamptz)
language plpgsql stable security definer set search_path = public
as $$
begin
  if auth.uid() is null or not (public.is_group_manager(p_group_id) or public.is_group_staff(p_group_id)) then raise exception 'Defteri yalnızca site yönetimi ve personeli görebilir.'; end if;
  return query
    select i.id, i.kind, i.title, i.note, p.display_name, i.resolved_at, i.created_at
    from public.group_ops_incidents i left join public.profiles p on p.id = i.created_by
    where i.group_id = p_group_id
    order by (i.resolved_at is not null), i.created_at desc
    limit 100;
end $$;
revoke all on function public.group_incident_list(uuid) from public, anon;
grant execute on function public.group_incident_list(uuid) to authenticated;

create or replace function public.group_incident_set_resolved(p_id uuid, p_resolved boolean)
returns void language plpgsql security definer set search_path = public
as $$
declare v_group uuid;
begin
  select group_id into v_group from public.group_ops_incidents where id = p_id;
  if v_group is null or auth.uid() is null or not (public.is_group_manager(v_group) or public.is_group_staff(v_group)) then raise exception 'Kayıt güncellenemedi.'; end if;
  update public.group_ops_incidents set resolved_at = case when p_resolved then now() else null end, resolved_by = case when p_resolved then auth.uid() else null end where id = p_id;
end $$;
revoke all on function public.group_incident_set_resolved(uuid,boolean) from public, anon;
grant execute on function public.group_incident_set_resolved(uuid,boolean) to authenticated;

create or replace function public.group_incident_delete(p_id uuid)
returns void language plpgsql security definer set search_path = public
as $$
declare v_group uuid;
begin
  select group_id into v_group from public.group_ops_incidents where id = p_id;
  if v_group is null or auth.uid() is null or not public.is_group_manager(v_group) then raise exception 'Kayıt silinemedi.'; end if;
  delete from public.group_ops_incidents where id = p_id;
end $$;
revoke all on function public.group_incident_delete(uuid) from public, anon;
grant execute on function public.group_incident_delete(uuid) to authenticated;

-- Vardiya: yalnızca yönetim + personel görür; personel seçilebilir
alter table public.group_shifts add column if not exists staff_id uuid references public.profiles(id) on delete set null;

drop function if exists public.group_shift_add(uuid, date, time, time, text, text);
create or replace function public.group_shift_add(p_group_id uuid, p_date date, p_start time, p_end time, p_person text, p_note text, p_staff_id uuid default null)
returns uuid language plpgsql security definer set search_path = public
as $$
declare v_id uuid; v_person text := nullif(trim(coalesce(p_person,'')), '');
begin
  if auth.uid() is null or not public.is_group_manager(p_group_id) then raise exception 'Vardiya eklemek için site yöneticisi olmalısın.'; end if;
  if not exists (select 1 from public.groups where id = p_group_id and kind = 'site' and deleted_at is null) then raise exception 'Vardiya yalnızca site gruplarında kullanılır.'; end if;
  if p_date is null or p_start is null or p_end is null then raise exception 'Tarih ve saat gerekli.'; end if;
  if p_staff_id is not null then
    if not exists (select 1 from public.group_staff where group_id = p_group_id and profile_id = p_staff_id) then raise exception 'Seçilen kişi site personeli değil.'; end if;
    select coalesce(v_person, display_name) into v_person from public.profiles where id = p_staff_id;
  end if;
  if length(coalesce(v_person,'')) < 2 then raise exception 'Görevli adı gerekli.'; end if;
  insert into public.group_shifts (group_id, shift_date, start_time, end_time, person_name, note, created_by, staff_id)
  values (p_group_id, p_date, p_start, p_end, left(v_person, 80), left(nullif(trim(coalesce(p_note,'')), ''), 200), auth.uid(), p_staff_id)
  returning id into v_id;
  return v_id;
end $$;
revoke all on function public.group_shift_add(uuid,date,time,time,text,text,uuid) from public, anon;
grant execute on function public.group_shift_add(uuid,date,time,time,text,text,uuid) to authenticated;

drop function if exists public.group_shift_list(uuid);
create or replace function public.group_shift_list(p_group_id uuid)
returns table(id uuid, shift_date date, start_time time, end_time time, person_name text, note text, staff_id uuid)
language plpgsql stable security definer set search_path = public
as $$
begin
  if auth.uid() is null or (not public.is_group_manager(p_group_id) and not public.is_group_staff(p_group_id)) then
    raise exception 'Vardiyaları yalnızca site yönetimi ve personeli görebilir.';
  end if;
  return query
    select s.id, s.shift_date, s.start_time, s.end_time, s.person_name, s.note, s.staff_id
    from public.group_shifts s
    where s.group_id = p_group_id and s.shift_date >= current_date - 1 and s.shift_date <= current_date + 60
    order by s.shift_date, s.start_time;
end $$;
revoke all on function public.group_shift_list(uuid) from public, anon;
grant execute on function public.group_shift_list(uuid) to authenticated;

-- Plaka defteri: yönetim + personel yazar/okur (silme ve temizleme yalnızca yönetimde)
create or replace function public.group_plate_add(p_group_id uuid, p_plate text, p_person text, p_direction text, p_note text)
returns uuid language plpgsql security definer set search_path = public
as $$
declare v_id uuid; v_plate text := nullif(upper(regexp_replace(coalesce(p_plate,''), '\s+', '', 'g')), ''); v_person text := nullif(trim(coalesce(p_person,'')), '');
begin
  if auth.uid() is null or not (public.is_group_manager(p_group_id) or public.is_group_staff(p_group_id)) then raise exception 'Defteri yalnızca site yönetimi ve personeli kullanabilir.'; end if;
  if not exists (select 1 from public.groups where id = p_group_id and kind = 'site' and deleted_at is null) then raise exception 'Bu defter yalnızca site gruplarında kullanılır.'; end if;
  if p_direction not in ('giris','cikis') then raise exception 'Yön geçersiz.'; end if;
  if v_plate is null and v_person is null then raise exception 'Plaka veya kişi adı gerekli.'; end if;
  if v_plate is not null and (length(v_plate) < 4 or length(v_plate) > 12) then raise exception 'Plaka geçersiz.'; end if;
  insert into public.group_plate_log (group_id, plate, person_name, direction, note, created_by)
  values (p_group_id, v_plate, left(v_person, 80), p_direction, left(nullif(trim(coalesce(p_note,'')), ''), 200), auth.uid())
  returning id into v_id;
  return v_id;
end $$;

create or replace function public.group_plate_list(p_group_id uuid, p_q text default null, p_limit integer default 100)
returns table(id uuid, plate text, person_name text, direction text, note text, created_at timestamptz)
language plpgsql stable security definer set search_path = public
as $$
begin
  if auth.uid() is null or not (public.is_group_manager(p_group_id) or public.is_group_staff(p_group_id)) then raise exception 'Defteri yalnızca site yönetimi ve personeli görebilir.'; end if;
  return query
    select l.id, l.plate, l.person_name, l.direction, l.note, l.created_at
    from public.group_plate_log l
    where l.group_id = p_group_id and l.created_at >= now() - interval '90 days'
      and (nullif(trim(coalesce(p_q,'')), '') is null
           or l.plate ilike '%' || upper(regexp_replace(p_q, '\s+', '', 'g')) || '%'
           or l.person_name ilike '%' || trim(p_q) || '%')
    order by l.created_at desc
    limit least(greatest(coalesce(p_limit,100),1),300);
end $$;

commit;
