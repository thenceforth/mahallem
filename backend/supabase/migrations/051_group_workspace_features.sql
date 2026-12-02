-- Site yönetimi ve veli grupları için duyuru, görev ve etkinlik katılımı
begin;

create table if not exists public.group_announcements (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups(id) on delete cascade,
  created_by uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  body text,
  pinned boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists group_announcements_group_idx on public.group_announcements (group_id, pinned desc, created_at desc);
alter table public.group_announcements enable row level security;
revoke all on public.group_announcements from anon, authenticated;

create table if not exists public.group_tasks (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups(id) on delete cascade,
  created_by uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  description text,
  due_date date,
  assigned_to uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  closed_at timestamptz
);
create index if not exists group_tasks_group_idx on public.group_tasks (group_id, closed_at nulls first, created_at desc);
alter table public.group_tasks enable row level security;
revoke all on public.group_tasks from anon, authenticated;

create table if not exists public.group_task_completions (
  task_id uuid not null references public.group_tasks(id) on delete cascade,
  profile_id uuid not null references public.profiles(id) on delete cascade,
  completed_at timestamptz not null default now(),
  primary key (task_id, profile_id)
);
alter table public.group_task_completions enable row level security;
revoke all on public.group_task_completions from anon, authenticated;

create table if not exists public.group_event_rsvps (
  event_id uuid not null references public.group_events(id) on delete cascade,
  group_id uuid not null references public.groups(id) on delete cascade,
  profile_id uuid not null references public.profiles(id) on delete cascade,
  status text not null default 'yes' check (status in ('yes', 'no')),
  updated_at timestamptz not null default now(),
  primary key (event_id, profile_id)
);
alter table public.group_event_rsvps enable row level security;
revoke all on public.group_event_rsvps from anon, authenticated;

create or replace function public.group_can_publish(p_group_id uuid)
returns boolean language sql stable security definer set search_path = public
as $$ select public.is_group_manager(p_group_id) or public.is_group_teacher(p_group_id); $$;

create or replace function public.group_announcements_list(p_group_id uuid)
returns table(id uuid, title text, body text, pinned boolean, created_by uuid, creator_display text, created_at timestamptz)
language plpgsql stable security definer set search_path = public
as $$
begin
  if auth.uid() is null or (not public.is_group_member(p_group_id) and not public.is_group_manager(p_group_id)) then
    raise exception 'Bu duyuruları görmek için grup üyesi olmalısın.';
  end if;
  return query
    select a.id, a.title, a.body, a.pinned, a.created_by, p.display_name, a.created_at
    from public.group_announcements a join public.profiles p on p.id = a.created_by
    where a.group_id = p_group_id
    order by a.pinned desc, a.created_at desc;
end;
$$;
grant execute on function public.group_announcements_list(uuid) to authenticated;

create or replace function public.group_announcement_add(p_group_id uuid, p_title text, p_body text, p_pinned boolean)
returns uuid language plpgsql security definer set search_path = public
as $$
declare v_id uuid; v_group text;
begin
  if not public.group_can_publish(p_group_id) then raise exception 'Duyuru yayınlamak için yönetici veya öğretmen olmalısın.'; end if;
  if length(trim(coalesce(p_title,''))) < 2 then raise exception 'Duyuru başlığı gerekli.'; end if;
  select name into v_group from public.groups where id = p_group_id and deleted_at is null;
  insert into public.group_announcements (group_id, created_by, title, body, pinned)
  values (p_group_id, auth.uid(), trim(p_title), nullif(trim(coalesce(p_body,'')), ''), coalesce(p_pinned, false))
  returning id into v_id;
  insert into public.notifications (profile_id, kind, title, body, link_view)
  select gm.profile_id, 'group_activity', 'Yeni duyuru: ' || trim(p_title),
         coalesce(v_group, 'Grup') || ' grubunda yeni bir duyuru yayınlandı.', 'groups'
  from public.group_members gm join public.profiles pr on pr.id = gm.profile_id and pr.deleted_at is null
  where gm.group_id = p_group_id and gm.status = 'active';
  return v_id;
end;
$$;
grant execute on function public.group_announcement_add(uuid, text, text, boolean) to authenticated;

create or replace function public.group_announcement_pin(p_announcement_id uuid, p_pinned boolean)
returns void language plpgsql security definer set search_path = public
as $$
declare v_group uuid;
begin
  select group_id into v_group from public.group_announcements where id = p_announcement_id;
  if v_group is null then raise exception 'Duyuru bulunamadı.'; end if;
  if not public.group_can_publish(v_group) then raise exception 'Bu işlem için yetkin yok.'; end if;
  update public.group_announcements set pinned = coalesce(p_pinned,false), updated_at = now() where id = p_announcement_id;
end;
$$;
grant execute on function public.group_announcement_pin(uuid, boolean) to authenticated;

create or replace function public.group_announcement_delete(p_announcement_id uuid)
returns void language plpgsql security definer set search_path = public
as $$
declare v_group uuid;
begin
  select group_id into v_group from public.group_announcements where id = p_announcement_id;
  if v_group is null then raise exception 'Duyuru bulunamadı.'; end if;
  if not public.group_can_publish(v_group) then raise exception 'Bu işlem için yetkin yok.'; end if;
  delete from public.group_announcements where id = p_announcement_id;
end;
$$;
grant execute on function public.group_announcement_delete(uuid) to authenticated;

create or replace function public.group_tasks_list(p_group_id uuid)
returns table(
  id uuid, title text, description text, due_date date, assigned_to uuid, assigned_display text,
  created_by uuid, creator_display text, created_at timestamptz, closed_at timestamptz,
  completed_count bigint, total_count bigint, completed_by_me boolean
)
language plpgsql stable security definer set search_path = public
as $$
begin
  if auth.uid() is null or (not public.is_group_member(p_group_id) and not public.is_group_manager(p_group_id)) then
    raise exception 'Bu görevleri görmek için grup üyesi olmalısın.';
  end if;
  return query
    select t.id, t.title, t.description, t.due_date, t.assigned_to, ap.display_name,
           t.created_by, cp.display_name, t.created_at, t.closed_at,
           (select count(*) from public.group_task_completions c where c.task_id = t.id),
           case when t.assigned_to is null then (select count(*) from public.group_members gm where gm.group_id = p_group_id and gm.status = 'active') else 1 end,
           exists (select 1 from public.group_task_completions c where c.task_id = t.id and c.profile_id = auth.uid())
    from public.group_tasks t
    join public.profiles cp on cp.id = t.created_by
    left join public.profiles ap on ap.id = t.assigned_to
    where t.group_id = p_group_id
    order by t.closed_at nulls first, t.created_at desc;
end;
$$;
grant execute on function public.group_tasks_list(uuid) to authenticated;

create or replace function public.group_task_add(p_group_id uuid, p_title text, p_description text, p_due_date date, p_assigned_to uuid)
returns uuid language plpgsql security definer set search_path = public
as $$
declare v_id uuid; v_group text;
begin
  if not public.group_can_publish(p_group_id) then raise exception 'Görev eklemek için yönetici veya öğretmen olmalısın.'; end if;
  if length(trim(coalesce(p_title,''))) < 2 then raise exception 'Görev başlığı gerekli.'; end if;
  if p_assigned_to is not null and not exists (select 1 from public.group_members where group_id = p_group_id and profile_id = p_assigned_to and status = 'active') then
    raise exception 'Görev atanacak aktif üye bulunamadı.';
  end if;
  select name into v_group from public.groups where id = p_group_id and deleted_at is null;
  insert into public.group_tasks (group_id, created_by, title, description, due_date, assigned_to)
  values (p_group_id, auth.uid(), trim(p_title), nullif(trim(coalesce(p_description,'')), ''), p_due_date, p_assigned_to)
  returning id into v_id;
  insert into public.notifications (profile_id, kind, title, body, link_view)
  select gm.profile_id, 'group_activity',
         case when p_assigned_to is null then 'Yeni görev: ' else 'Sana yeni görev: ' end || trim(p_title),
         coalesce(v_group, 'Grup') || ' grubunda yeni bir görev eklendi.', 'groups'
  from public.group_members gm join public.profiles pr on pr.id = gm.profile_id and pr.deleted_at is null
  where gm.group_id = p_group_id and gm.status = 'active'
    and (p_assigned_to is null or gm.profile_id = p_assigned_to);
  return v_id;
end;
$$;
grant execute on function public.group_task_add(uuid, text, text, date, uuid) to authenticated;

create or replace function public.group_task_toggle_complete(p_task_id uuid)
returns boolean language plpgsql security definer set search_path = public
as $$
declare v_group uuid; v_assigned uuid; v_closed timestamptz; v_done boolean;
begin
  select group_id, assigned_to, closed_at into v_group, v_assigned, v_closed from public.group_tasks where id = p_task_id;
  if v_group is null then raise exception 'Görev bulunamadı.'; end if;
  if v_closed is not null then raise exception 'Bu görev kapatılmış.'; end if;
  if not public.is_group_member(v_group) and not public.is_group_manager(v_group) then raise exception 'Bu grubun üyesi değilsin.'; end if;
  if v_assigned is not null and v_assigned <> auth.uid() and not public.group_can_publish(v_group) then
    raise exception 'Bu görev başka bir üyeye atanmış.';
  end if;
  select exists (select 1 from public.group_task_completions where task_id = p_task_id and profile_id = auth.uid()) into v_done;
  if v_done then
    delete from public.group_task_completions where task_id = p_task_id and profile_id = auth.uid();
    return false;
  else
    insert into public.group_task_completions (task_id, profile_id) values (p_task_id, auth.uid());
    return true;
  end if;
end;
$$;
grant execute on function public.group_task_toggle_complete(uuid) to authenticated;

create or replace function public.group_task_close(p_task_id uuid, p_closed boolean)
returns void language plpgsql security definer set search_path = public
as $$
declare v_group uuid;
begin
  select group_id into v_group from public.group_tasks where id = p_task_id;
  if v_group is null then raise exception 'Görev bulunamadı.'; end if;
  if not public.group_can_publish(v_group) then raise exception 'Bu işlem için yetkin yok.'; end if;
  update public.group_tasks set closed_at = case when coalesce(p_closed,false) then now() else null end where id = p_task_id;
end;
$$;
grant execute on function public.group_task_close(uuid, boolean) to authenticated;

create or replace function public.group_task_delete(p_task_id uuid)
returns void language plpgsql security definer set search_path = public
as $$
declare v_group uuid;
begin
  select group_id into v_group from public.group_tasks where id = p_task_id;
  if v_group is null then raise exception 'Görev bulunamadı.'; end if;
  if not public.group_can_publish(v_group) then raise exception 'Bu işlem için yetkin yok.'; end if;
  delete from public.group_tasks where id = p_task_id;
end;
$$;
grant execute on function public.group_task_delete(uuid) to authenticated;

create or replace function public.group_event_rsvp_set(p_event_id uuid, p_status text)
returns void language plpgsql security definer set search_path = public
as $$
declare v_group uuid;
begin
  if p_status not in ('yes', 'no') then raise exception 'Geçersiz katılım durumu.'; end if;
  select group_id into v_group from public.group_events where id = p_event_id;
  if v_group is null then raise exception 'Etkinlik bulunamadı.'; end if;
  if not public.is_group_member(v_group) and not public.is_group_manager(v_group) then raise exception 'Bu grubun üyesi değilsin.'; end if;
  insert into public.group_event_rsvps (event_id, group_id, profile_id, status)
  values (p_event_id, v_group, auth.uid(), p_status)
  on conflict (event_id, profile_id) do update set status = excluded.status, updated_at = now();
end;
$$;
grant execute on function public.group_event_rsvp_set(uuid, text) to authenticated;

create or replace function public.group_event_rsvps_list(p_group_id uuid)
returns table(event_id uuid, profile_id uuid, display_name text, status text)
language plpgsql stable security definer set search_path = public
as $$
begin
  if auth.uid() is null or (not public.is_group_member(p_group_id) and not public.is_group_manager(p_group_id)) then
    raise exception 'Bu katılım listesini görmek için grup üyesi olmalısın.';
  end if;
  return query
    select r.event_id, r.profile_id, p.display_name, r.status
    from public.group_event_rsvps r join public.profiles p on p.id = r.profile_id
    where r.group_id = p_group_id;
end;
$$;
grant execute on function public.group_event_rsvps_list(uuid) to authenticated;

create or replace function public.group_auto_modules()
returns trigger language plpgsql security definer set search_path = public
as $$
begin
  if new.kind = 'site' then
    insert into public.group_modules (group_id, module_id) values
      (new.id,'site_yonetimi'),(new.id,'kasa'),(new.id,'anket'),(new.id,'gorus_oneri'),(new.id,'toplanti'),(new.id,'duyuru'),(new.id,'gorev')
    on conflict (group_id, module_id) do nothing;
  elsif new.kind = 'veli' then
    insert into public.group_modules (group_id, module_id) values
      (new.id,'veli_yonetimi'),(new.id,'kasa'),(new.id,'anket'),(new.id,'gorus_oneri'),(new.id,'toplanti'),(new.id,'veli_gorusme'),(new.id,'duyuru'),(new.id,'gorev')
    on conflict (group_id, module_id) do nothing;
  end if;
  return new;
end;
$$;

insert into public.group_modules (group_id, module_id)
select g.id, m.module_id from public.groups g
cross join (values ('duyuru'), ('gorev')) as m(module_id)
where g.kind in ('site','veli')
on conflict (group_id, module_id) do nothing;

commit;
