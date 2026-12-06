create table if not exists public.post_acknowledgements (
  post_id uuid not null references public.posts(id) on delete cascade,
  profile_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (post_id, profile_id)
);
alter table public.post_acknowledgements enable row level security;
create index if not exists post_ack_post_idx on public.post_acknowledgements(post_id);

create or replace function public.acknowledge_post(p_post_id uuid)
returns integer language plpgsql security definer set search_path to 'public'
as $$
declare v_uid uuid := auth.uid(); v_count integer;
begin
  if v_uid is null then raise exception 'Giriş gerekli.'; end if;
  if not exists (select 1 from public.posts where id = p_post_id and status = 'published' and (institution_id is not null or official_alert = true)) then
    raise exception 'Bu paylaşım için okundu işaretlemesi yapılamaz.';
  end if;
  insert into public.post_acknowledgements(post_id, profile_id) values (p_post_id, v_uid) on conflict do nothing;
  select count(*)::int into v_count from public.post_acknowledgements where post_id = p_post_id;
  return v_count;
end;
$$;
revoke all on function public.acknowledge_post(uuid) from public, anon;
grant execute on function public.acknowledge_post(uuid) to authenticated;

create or replace function public.acknowledgement_summary(p_post_ids uuid[])
returns jsonb language plpgsql stable security definer set search_path to 'public'
as $$
declare v_uid uuid := auth.uid(); v jsonb;
begin
  if v_uid is null or coalesce(array_length(p_post_ids,1),0)=0 then return '[]'::jsonb; end if;
  select coalesce(jsonb_agg(jsonb_build_object('post_id', post_id, 'count', cnt, 'mine', mine)), '[]'::jsonb) into v
  from (select post_id, count(*)::int cnt, bool_or(profile_id = v_uid) mine from public.post_acknowledgements where post_id = any(p_post_ids) group by post_id) x;
  return v;
end;
$$;
revoke all on function public.acknowledgement_summary(uuid[]) from public, anon;
grant execute on function public.acknowledgement_summary(uuid[]) to authenticated;