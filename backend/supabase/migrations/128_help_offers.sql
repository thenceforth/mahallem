create table if not exists public.help_offers (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts(id) on delete cascade,
  profile_id uuid not null references public.profiles(id) on delete cascade,
  note text,
  created_at timestamptz not null default now(),
  unique (post_id, profile_id)
);
alter table public.help_offers enable row level security;
create index if not exists help_offers_post_idx on public.help_offers(post_id);

create or replace function public.offer_help(p_post_id uuid, p_note text default '')
returns integer language plpgsql security definer set search_path to 'public'
as $$
declare
  v_uid uuid := auth.uid();
  v_author uuid;
  v_resolved timestamptz;
  v_count integer;
begin
  if v_uid is null then raise exception 'Giriş gerekli.'; end if;
  if not exists (select 1 from public.profiles where id = v_uid and verified = true) then
    raise exception 'Yardım teklifi için onaylı sakin olmalısın.';
  end if;
  select author_id, resolved_at into v_author, v_resolved from public.posts
  where id = p_post_id and status = 'published' and category = 'yardim';
  if v_author is null then raise exception 'Yardım ilanı bulunamadı.'; end if;
  if v_resolved is not null then raise exception 'Bu ilan kapanmış.'; end if;
  insert into public.help_offers(post_id, profile_id, note)
  values (p_post_id, v_uid, nullif(trim(coalesce(p_note, '')), ''))
  on conflict (post_id, profile_id) do update set note = excluded.note;
  select count(*)::int into v_count from public.help_offers where post_id = p_post_id;
  return v_count;
end;
$$;
revoke all on function public.offer_help(uuid,text) from public, anon;
grant execute on function public.offer_help(uuid,text) to authenticated;

create or replace function public.withdraw_help(p_post_id uuid)
returns integer language plpgsql security definer set search_path to 'public'
as $$
declare v_uid uuid := auth.uid(); v_count integer;
begin
  if v_uid is null then raise exception 'Giriş gerekli.'; end if;
  delete from public.help_offers where post_id = p_post_id and profile_id = v_uid;
  select count(*)::int into v_count from public.help_offers where post_id = p_post_id;
  return v_count;
end;
$$;
revoke all on function public.withdraw_help(uuid) from public, anon;
grant execute on function public.withdraw_help(uuid) to authenticated;

create or replace function public.help_offer_summary(p_post_ids uuid[])
returns jsonb language plpgsql stable security definer set search_path to 'public'
as $$
declare v_uid uuid := auth.uid(); v_result jsonb;
begin
  if v_uid is null or coalesce(array_length(p_post_ids,1),0)=0 then return '[]'::jsonb; end if;
  select coalesce(jsonb_agg(jsonb_build_object('post_id', post_id, 'count', cnt, 'mine', mine)), '[]'::jsonb)
  into v_result
  from (
    select post_id, count(*)::int as cnt, bool_or(profile_id = v_uid) as mine
    from public.help_offers where post_id = any(p_post_ids) group by post_id
  ) x;
  return v_result;
end;
$$;
revoke all on function public.help_offer_summary(uuid[]) from public, anon;
grant execute on function public.help_offer_summary(uuid[]) to authenticated;