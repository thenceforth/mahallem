-- Grup yöneticisi toplantı/etkinlik duyurusunu ve kararı düzenleyip silebilsin
begin;

create or replace function public.group_event_update(p_event_id uuid, p_title text, p_description text, p_starts_at timestamptz, p_place text, p_kind text default null)
returns void language plpgsql security definer set search_path = public
as $$
declare v_group uuid; v_kind text;
begin
  select group_id, kind into v_group, v_kind from public.group_events where id = p_event_id;
  if v_group is null then raise exception 'Kayıt bulunamadı.'; end if;
  if not public.is_group_manager(v_group) then raise exception 'Bu işlem için grup yöneticisi olmalısın.'; end if;
  if length(trim(coalesce(p_title,''))) < 2 then raise exception 'Başlık gerekli.'; end if;
  if v_kind = 'decision' then
    update public.group_events set title = trim(p_title), description = nullif(trim(coalesce(p_description,'')), '') where id = p_event_id;
  else
    if p_kind is not null and p_kind not in ('meeting','general_meeting','event') then raise exception 'Geçersiz tür.'; end if;
    update public.group_events
       set title = trim(p_title),
           description = nullif(trim(coalesce(p_description,'')), ''),
           starts_at = p_starts_at,
           place = nullif(trim(coalesce(p_place,'')), ''),
           kind = coalesce(p_kind, kind)
     where id = p_event_id;
  end if;
end;
$$;
revoke all on function public.group_event_update(uuid,text,text,timestamptz,text,text) from public, anon;
grant execute on function public.group_event_update(uuid,text,text,timestamptz,text,text) to authenticated;

create or replace function public.group_event_delete(p_event_id uuid)
returns void language plpgsql security definer set search_path = public
as $$
declare v_group uuid;
begin
  select group_id into v_group from public.group_events where id = p_event_id;
  if v_group is null then raise exception 'Kayıt bulunamadı.'; end if;
  if not public.is_group_manager(v_group) then raise exception 'Bu işlem için grup yöneticisi olmalısın.'; end if;
  delete from public.group_events where id = p_event_id; -- karar ve katılım kayıtları cascade
end;
$$;
revoke all on function public.group_event_delete(uuid) from public, anon;
grant execute on function public.group_event_delete(uuid) to authenticated;

commit;
