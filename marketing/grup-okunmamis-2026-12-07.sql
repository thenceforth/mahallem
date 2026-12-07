-- Grup sohbetlerinde okunmamış mesaj takibi.
-- group_reads: üyenin her grup için en son okuduğu an. İlk kayıt yoksa üyeliğin başladığı an esas alınır.

create table if not exists public.group_reads (
  group_id uuid not null references public.groups(id) on delete cascade,
  profile_id uuid not null references public.profiles(id) on delete cascade,
  last_read_at timestamptz not null default now(),
  primary key (group_id, profile_id)
);
alter table public.group_reads enable row level security;
drop policy if exists group_reads_own on public.group_reads;
create policy group_reads_own on public.group_reads for select to authenticated using (profile_id = auth.uid());
revoke insert, update, delete on public.group_reads from anon, authenticated;

create index if not exists group_messages_group_created_idx on public.group_messages (group_id, created_at);

-- Aktif üyesi olunan, silinmemiş gruplarda başkalarının gönderdiği okunmamış mesaj sayısı
CREATE OR REPLACE FUNCTION public.group_unread_counts()
 RETURNS TABLE(group_id uuid, unread bigint)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select m.group_id, count(gm.id)::bigint
  from public.group_members m
  join public.groups g on g.id = m.group_id and g.deleted_at is null
  left join public.group_reads r on r.group_id = m.group_id and r.profile_id = m.profile_id
  join public.group_messages gm on gm.group_id = m.group_id
    and gm.created_at > coalesce(r.last_read_at, m.created_at)
    and gm.sender_id is distinct from m.profile_id
  where m.profile_id = auth.uid() and m.status = 'active'
  group by m.group_id;
$function$;

-- Sohbet açıldığında okundu işaretle
CREATE OR REPLACE FUNCTION public.mark_group_read(p_group_id uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if auth.uid() is null then raise exception 'Giriş gerekli.'; end if;
  if not exists (select 1 from public.group_members m where m.group_id = p_group_id and m.profile_id = auth.uid() and m.status = 'active') then
    return;
  end if;
  insert into public.group_reads (group_id, profile_id, last_read_at)
  values (p_group_id, auth.uid(), now())
  on conflict (group_id, profile_id) do update set last_read_at = excluded.last_read_at;
end;
$function$;

revoke all on function public.group_unread_counts() from public, anon;
revoke all on function public.mark_group_read(uuid) from public, anon;
grant execute on function public.group_unread_counts() to authenticated;
grant execute on function public.mark_group_read(uuid) to authenticated;
