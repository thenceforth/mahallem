-- Toplantı kararları, toplantı duyurusuna bağlı olsun
begin;

alter table public.group_events
  add column if not exists meeting_id uuid references public.group_events(id) on delete cascade;

create or replace function public.site_add_decision(p_group_id uuid, p_meeting_id uuid, p_title text, p_description text)
returns uuid
language plpgsql security definer set search_path = public
as $$
declare v_id uuid; v_kind text; v_group uuid;
begin
  if not public.is_group_manager(p_group_id) then raise exception 'Bu işlem için site yöneticisi olmalısın.'; end if;
  if length(trim(coalesce(p_title,''))) < 2 then raise exception 'Karar başlığı gerekli.'; end if;
  select kind, group_id into v_kind, v_group from public.group_events where id = p_meeting_id;
  if v_group is null or v_group <> p_group_id then raise exception 'Toplantı bulunamadı.'; end if;
  if v_kind <> 'meeting' then raise exception 'Karar yalnızca bir toplantı duyurusuna eklenebilir.'; end if;
  insert into public.group_events (group_id, created_by, kind, title, description, starts_at, place, meeting_id)
  values (p_group_id, auth.uid(), 'decision', trim(p_title), nullif(trim(coalesce(p_description,'')), ''), null, null, p_meeting_id)
  returning id into v_id;
  return v_id;
end;
$$;
grant execute on function public.site_add_decision(uuid, uuid, text, text) to authenticated;

-- Kararların doğrudan genel duyuru olarak eklenmesini engelle
create or replace function public.site_add_event(p_group_id uuid, p_kind text, p_title text, p_description text, p_starts_at timestamptz, p_place text)
returns uuid
language plpgsql security definer set search_path = public
as $$
declare v_id uuid;
begin
  if not public.is_group_manager(p_group_id) then raise exception 'Bu işlem için site yöneticisi olmalısın.'; end if;
  if p_kind not in ('meeting', 'event') then raise exception 'Geçersiz tür. Kararlar toplantıya bağlı eklenir.'; end if;
  if length(trim(coalesce(p_title,''))) < 2 then raise exception 'Başlık gerekli.'; end if;
  insert into public.group_events (group_id, created_by, kind, title, description, starts_at, place)
  values (p_group_id, auth.uid(), p_kind, trim(p_title), nullif(trim(coalesce(p_description,'')), ''),
          p_starts_at, nullif(trim(coalesce(p_place,'')), ''))
  returning id into v_id;
  return v_id;
end;
$$;
grant execute on function public.site_add_event(uuid, text, text, text, timestamptz, text) to authenticated;

commit;
