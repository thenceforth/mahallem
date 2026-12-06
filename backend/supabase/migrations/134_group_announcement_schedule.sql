alter table public.group_announcements add column if not exists scheduled_at timestamptz;
alter table public.group_announcements add column if not exists published_at timestamptz default now();
alter table public.group_announcements alter column published_at drop not null;
update public.group_announcements set published_at = created_at where published_at is null;

drop function if exists public.group_announcement_add(uuid,text,text,boolean);
create or replace function public.group_announcement_add(p_group_id uuid, p_title text, p_body text, p_pinned boolean, p_scheduled_at timestamptz default null)
returns uuid language plpgsql security definer set search_path to 'public'
as $$
declare v_id uuid; v_group text; v_scheduled timestamptz := p_scheduled_at;
begin
  if not public.group_can_publish(p_group_id) then raise exception 'Duyuru yayınlamak için yönetici veya öğretmen olmalısın.'; end if;
  if length(trim(coalesce(p_title,''))) < 2 then raise exception 'Duyuru başlığı gerekli.'; end if;
  if v_scheduled is not null and v_scheduled <= now() then v_scheduled := null; end if;
  select name into v_group from public.groups where id = p_group_id and deleted_at is null;
  insert into public.group_announcements (group_id, created_by, title, body, pinned, scheduled_at, published_at)
  values (p_group_id, auth.uid(), trim(p_title), nullif(trim(coalesce(p_body,'')), ''), coalesce(p_pinned, false), v_scheduled, case when v_scheduled is null then now() else null end)
  returning id into v_id;
  if v_scheduled is null then
    insert into public.notifications (profile_id, kind, title, body, link_view)
    select gm.profile_id, 'group_activity', 'Yeni duyuru: ' || trim(p_title),
           coalesce(v_group, 'Grup') || ' grubunda yeni bir duyuru yayınlandı.', 'groups'
    from public.group_members gm join public.profiles pr on pr.id = gm.profile_id and pr.deleted_at is null
    where gm.group_id = p_group_id and gm.status = 'active';
  end if;
  return v_id;
end;
$$;
revoke all on function public.group_announcement_add(uuid,text,text,boolean,timestamptz) from public, anon;
grant execute on function public.group_announcement_add(uuid,text,text,boolean,timestamptz) to authenticated;

create or replace function public.group_announcements_list(p_group_id uuid)
returns table(id uuid, title text, body text, pinned boolean, created_by uuid, creator_display text, created_at timestamp with time zone)
language plpgsql stable security definer set search_path to 'public'
as $$
begin
  if auth.uid() is null or (not public.is_group_member(p_group_id) and not public.is_group_manager(p_group_id)) then
    raise exception 'Bu duyuruları görmek için grup üyesi olmalısın.';
  end if;
  return query
    select a.id, a.title, a.body, a.pinned, a.created_by, p.display_name, a.created_at
    from public.group_announcements a join public.profiles p on p.id = a.created_by
    where a.group_id = p_group_id and (a.scheduled_at is null or a.scheduled_at <= now())
    order by a.pinned desc, a.created_at desc;
end;
$$;
revoke all on function public.group_announcements_list(uuid) from public, anon;
grant execute on function public.group_announcements_list(uuid) to authenticated;

create or replace function public.group_announcements_upcoming(p_group_id uuid)
returns table(id uuid, title text, body text, pinned boolean, scheduled_at timestamptz, created_at timestamptz)
language plpgsql stable security definer set search_path to 'public'
as $$
begin
  if not public.group_can_publish(p_group_id) then raise exception 'Yetkiniz yok.'; end if;
  return query select a.id, a.title, a.body, a.pinned, a.scheduled_at, a.created_at
  from public.group_announcements a where a.group_id=p_group_id and a.scheduled_at is not null and a.scheduled_at > now()
  order by a.scheduled_at asc;
end;
$$;
revoke all on function public.group_announcements_upcoming(uuid) from public, anon;
grant execute on function public.group_announcements_upcoming(uuid) to authenticated;

create or replace function public.group_announcement_cancel(p_announcement_id uuid)
returns void language plpgsql security definer set search_path to 'public'
as $$
declare v_group uuid;
begin
  select group_id into v_group from public.group_announcements where id=p_announcement_id;
  if v_group is null then raise exception 'Duyuru bulunamadı.'; end if;
  if not public.group_can_publish(v_group) then raise exception 'Yetkiniz yok.'; end if;
  delete from public.group_announcements where id=p_announcement_id;
end;
$$;
revoke all on function public.group_announcement_cancel(uuid) from public, anon;
grant execute on function public.group_announcement_cancel(uuid) to authenticated;