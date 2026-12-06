alter table public.group_events drop constraint if exists group_events_kind_check;
alter table public.group_events add constraint group_events_kind_check check (kind in ('meeting','general_meeting','event','decision'));

create or replace function public.site_add_event(p_group_id uuid, p_kind text, p_title text, p_description text, p_starts_at timestamptz, p_place text)
returns uuid language plpgsql security definer set search_path to 'public'
as $$
declare v_id uuid;
begin
  if not public.is_group_manager(p_group_id) then raise exception 'Bu işlem için site yöneticisi olmalısın.'; end if;
  if p_kind not in ('meeting', 'event', 'general_meeting') then raise exception 'Geçersiz tür.'; end if;
  if length(trim(coalesce(p_title,''))) < 2 then raise exception 'Başlık gerekli.'; end if;
  insert into public.group_events (group_id, created_by, kind, title, description, starts_at, place)
  values (p_group_id, auth.uid(), p_kind, trim(p_title), nullif(trim(coalesce(p_description,'')), ''), p_starts_at, nullif(trim(coalesce(p_place,'')), ''))
  returning id into v_id;
  return v_id;
end;
$$;
revoke all on function public.site_add_event(uuid,text,text,text,timestamptz,text) from public, anon;
grant execute on function public.site_add_event(uuid,text,text,text,timestamptz,text) to authenticated;