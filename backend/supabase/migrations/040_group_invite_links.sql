-- Grup davet linki / karekod
begin;

create table if not exists public.group_invite_links (
  token text primary key,
  group_id uuid not null references public.groups(id) on delete cascade,
  created_by uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default (now() + interval '30 days'),
  revoked boolean not null default false
);

create index if not exists group_invite_links_group_idx on public.group_invite_links (group_id, created_at desc);

alter table public.group_invite_links enable row level security;
-- Doğrudan erişim yok; yalnızca aşağıdaki security definer RPC'leri.

create or replace function public.create_group_invite(p_group_id uuid)
returns text
language plpgsql security definer set search_path = public
as $$
declare v_token text;
begin
  if not public.is_group_manager(p_group_id) then raise exception 'Davet linki oluşturmak için grup yöneticisi olmalısın.'; end if;
  v_token := encode(gen_random_bytes(18), 'hex');
  insert into public.group_invite_links (token, group_id, created_by)
  values (v_token, p_group_id, auth.uid());
  return v_token;
end;
$$;
grant execute on function public.create_group_invite(uuid) to authenticated;

create or replace function public.group_invite_info(p_token text)
returns table (group_name text, kind text, description text, inviter_name text, hood_name text, il text, ilce text)
language sql
stable
security definer
set search_path = public
as $$
  select g.name, g.kind, g.description, p.display_name, h.name, h.il, h.ilce
  from public.group_invite_links l
  join public.groups g on g.id = l.group_id
  join public.profiles p on p.id = l.created_by
  join public.hoods h on h.id = g.hood_id
  where l.token = p_token
    and l.revoked = false
    and l.expires_at > now()
  limit 1;
$$;
grant execute on function public.group_invite_info(text) to anon, authenticated;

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
  on conflict (group_id, profile_id) do update
    set status = 'active',
        role = case when group_members.role in ('kurucu', 'yonetici') then group_members.role else 'uye' end;
  return query select v_group, v_name, v_kind;
end;
$$;
grant execute on function public.accept_group_invite(text) to authenticated;

commit;
