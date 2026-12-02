begin;
create or replace function public.accept_group_invite(p_token text)
returns table (group_id uuid, group_name text, kind text)
language plpgsql security definer set search_path = public
as $$
declare v_group uuid; v_name text; v_kind text;
begin
  if auth.uid() is null then raise exception 'Giriş gerekli.'; end if;
  select l.group_id, g.name, g.kind into v_group, v_name, v_kind
  from public.group_invite_links l
  join public.groups g on g.id = l.group_id
  where l.token = p_token and l.revoked = false and l.expires_at > now();
  if v_group is null then raise exception 'Davet linki geçersiz veya süresi dolmuş.'; end if;
  insert into public.group_members (group_id, profile_id, role, status)
  values (v_group, auth.uid(), 'uye', 'active')
  on conflict on constraint group_members_pkey do update
    set status = 'active',
        role = case when group_members.role in ('kurucu', 'yonetici') then group_members.role else 'uye' end;
  return query select v_group, v_name, v_kind;
end;
$$;
grant execute on function public.accept_group_invite(text) to authenticated;
commit;
