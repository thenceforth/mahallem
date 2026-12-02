-- Grup silme yetkisi yöneticilerde; grup mesajlarını gönderen düzenleyip silebilir
begin;

alter table public.group_messages add column if not exists edited_at timestamptz;

create or replace function public.group_soft_delete(p_group_id uuid)
returns void
language plpgsql security definer set search_path = public
as $$
begin
  if not public.is_group_manager(p_group_id) then
    raise exception 'Bu grubu silmek için grup yöneticisi olmalısın.';
  end if;
  update public.groups
  set deleted_at = now(), deleted_by = auth.uid()
  where id = p_group_id and deleted_at is null;
  if not found then
    raise exception 'Grup bulunamadı veya zaten silinmiş.';
  end if;
  update public.group_invite_links set revoked = true where group_id = p_group_id;
end;
$$;
grant execute on function public.group_soft_delete(uuid) to authenticated;

create or replace function public.group_restore(p_group_id uuid)
returns void
language plpgsql security definer set search_path = public
as $$
begin
  if not exists (
    select 1 from public.groups g
    where g.id = p_group_id and g.deleted_at is not null
      and (
        g.owner_id = auth.uid()
        or exists (
          select 1 from public.group_members gm
          where gm.group_id = g.id and gm.profile_id = auth.uid()
            and gm.status = 'active' and gm.role in ('kurucu', 'yonetici')
        )
      )
  ) then
    raise exception 'Bu grubu geri almak için grup yöneticisi olmalısın.';
  end if;
  update public.groups
  set deleted_at = null, deleted_by = null
  where id = p_group_id and deleted_at is not null;
end;
$$;
grant execute on function public.group_restore(uuid) to authenticated;

create or replace function public.group_deleted_list()
returns table (id uuid, name text, kind text, description text, deleted_at timestamptz, member_count bigint)
language sql stable security definer set search_path = public
as $$
  select g.id, g.name, g.kind, g.description, g.deleted_at,
         count(*) filter (where gm.status = 'active') as member_count
  from public.groups g
  left join public.group_members gm on gm.group_id = g.id
  where g.deleted_at is not null
    and (
      g.owner_id = auth.uid()
      or exists (
        select 1 from public.group_members mgr
        where mgr.group_id = g.id and mgr.profile_id = auth.uid()
          and mgr.status = 'active' and mgr.role in ('kurucu', 'yonetici')
      )
    )
  group by g.id, g.name, g.kind, g.description, g.deleted_at
  order by g.deleted_at desc;
$$;
grant execute on function public.group_deleted_list() to authenticated;

create or replace function public.edit_group_message(p_message_id uuid, p_body text)
returns void
language plpgsql security definer set search_path = public
as $$
declare v_sender uuid; v_group uuid; v_body text;
begin
  v_body := trim(coalesce(p_body, ''));
  if length(v_body) < 1 then raise exception 'Mesaj boş olamaz.'; end if;
  if length(v_body) > 2000 then raise exception 'Mesaj en fazla 2000 karakter olabilir.'; end if;
  select sender_id, group_id into v_sender, v_group from public.group_messages where id = p_message_id;
  if v_sender is null then raise exception 'Mesaj bulunamadı.'; end if;
  if v_sender <> auth.uid() then raise exception 'Yalnızca kendi mesajını düzenleyebilirsin.'; end if;
  if not public.is_group_member(v_group) and not public.is_group_manager(v_group) then
    raise exception 'Bu grubun üyesi değilsin.';
  end if;
  update public.group_messages set body = v_body, edited_at = now() where id = p_message_id;
end;
$$;
grant execute on function public.edit_group_message(uuid, text) to authenticated;

create or replace function public.delete_group_message(p_message_id uuid)
returns void
language plpgsql security definer set search_path = public
as $$
declare v_sender uuid; v_group uuid;
begin
  select sender_id, group_id into v_sender, v_group from public.group_messages where id = p_message_id;
  if v_sender is null then raise exception 'Mesaj bulunamadı.'; end if;
  if v_sender <> auth.uid() then raise exception 'Yalnızca kendi mesajını silebilirsin.'; end if;
  if not public.is_group_member(v_group) and not public.is_group_manager(v_group) then
    raise exception 'Bu grubun üyesi değilsin.';
  end if;
  delete from public.group_messages where id = p_message_id;
end;
$$;
grant execute on function public.delete_group_message(uuid) to authenticated;

commit;
