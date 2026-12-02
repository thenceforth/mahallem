-- Grup içi sohbet
begin;

create table if not exists public.group_messages (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups(id) on delete cascade,
  sender_id uuid not null references public.profiles(id) on delete cascade,
  sender_display text,
  body text not null check (char_length(body) between 1 and 2000),
  created_at timestamptz not null default now()
);

create index if not exists group_messages_group_idx on public.group_messages (group_id, created_at desc);

alter table public.group_messages enable row level security;

drop policy if exists group_messages_read on public.group_messages;
create policy group_messages_read on public.group_messages for select to authenticated
using (public.is_group_member(group_id) or public.is_group_manager(group_id));

create or replace function public.send_group_message(p_group_id uuid, p_body text)
returns uuid
language plpgsql security definer set search_path = public
as $$
declare v_id uuid; v_name text;
begin
  if auth.uid() is null then raise exception 'Giriş gerekli.'; end if;
  if not public.is_group_member(p_group_id) and not public.is_group_manager(p_group_id) then
    raise exception 'Bu grubun sohbetine yazmak için grup üyesi olmalısın.';
  end if;
  if length(trim(coalesce(p_body,''))) < 1 then raise exception 'Mesaj boş olamaz.'; end if;
  select display_name into v_name from public.profiles where id = auth.uid();
  insert into public.group_messages (group_id, sender_id, sender_display, body)
  values (p_group_id, auth.uid(), v_name, trim(p_body))
  returning id into v_id;
  return v_id;
end;
$$;
grant execute on function public.send_group_message(uuid, text) to authenticated;

commit;
