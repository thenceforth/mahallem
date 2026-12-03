begin;
create table if not exists public.digest_preferences (
  profile_id uuid primary key references public.profiles(id) on delete cascade,
  email text not null,
  enabled boolean not null default true,
  token uuid not null unique default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unsubscribed_at timestamptz
);
alter table public.digest_preferences enable row level security;
revoke all on public.digest_preferences from anon, authenticated;
grant select on public.digest_preferences to authenticated;
drop policy if exists digest_preferences_self_read on public.digest_preferences;
create policy digest_preferences_self_read on public.digest_preferences
for select to authenticated using (profile_id = auth.uid());

create or replace function public.set_digest_opt_in(p_enabled boolean)
returns void
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  v_uid uuid := auth.uid();
  v_email text;
begin
  if v_uid is null then raise exception 'Giriş gerekli.'; end if;
  select email into v_email from auth.users where id = v_uid;
  if v_email is null then raise exception 'E-posta bulunamadı.'; end if;
  insert into public.digest_preferences (profile_id, email, enabled, unsubscribed_at, updated_at)
  values (v_uid, v_email, coalesce(p_enabled,false), case when coalesce(p_enabled,false) then null else now() end, now())
  on conflict (profile_id) do update
    set email = excluded.email,
        enabled = excluded.enabled,
        unsubscribed_at = excluded.unsubscribed_at,
        updated_at = now();
end;
$$;
grant execute on function public.set_digest_opt_in(boolean) to authenticated;

create or replace function public.unsubscribe_digest(p_token uuid)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_updated integer;
begin
  update public.digest_preferences
     set enabled = false, unsubscribed_at = now(), updated_at = now()
   where token = p_token and enabled = true;
  get diagnostics v_updated = row_count;
  return v_updated > 0;
end;
$$;
revoke all on function public.unsubscribe_digest(uuid) from public, anon, authenticated;
grant execute on function public.unsubscribe_digest(uuid) to service_role;

create or replace function public.weekly_digest_candidates(p_profile_id uuid, p_days integer default 7, p_limit integer default 5)
returns table (
  scope text, label text, id uuid, body text, author_display text, created_at timestamptz, comment_count bigint
)
language sql
stable
security definer
set search_path = public
as $$
  with me as (
    select h.id as hood_id, h.name, h.il, h.ilce
    from public.profiles p join public.hoods h on h.id = p.active_hood_id
    where p.id = p_profile_id and p.deleted_at is null
  ),
  scoped as (
    select 'mahalle'::text as scope, me.name as label, h.id as hood_id
    from me join public.hoods h on h.id = me.hood_id
    union all
    select 'ilce'::text, me.ilce, h.id from me join public.hoods h on h.il = me.il and h.ilce = me.ilce
    union all
    select 'il'::text, me.il, h.id from me join public.hoods h on h.il = me.il
  ),
  counted as (
    select s.scope, s.label, po.id, po.body, coalesce(po.author_display, 'Komşu') as author_display, po.created_at,
      (select count(*) from public.comments c where c.post_id = po.id and c.status = 'published')::bigint as comment_count
    from scoped s join public.posts po on po.hood_id = s.hood_id
    where po.status = 'published' and po.institution_id is null
      and po.created_at >= now() - make_interval(days => greatest(1, least(p_days, 30)))
  ),
  ranked as (
    select *, row_number() over (partition by scope order by comment_count desc, created_at desc) as rn from counted
  )
  select scope, label, id, body, author_display, created_at, comment_count
  from ranked where rn <= greatest(1, least(p_limit, 10))
  order by case scope when 'mahalle' then 1 when 'ilce' then 2 else 3 end, rn;
$$;
revoke all on function public.weekly_digest_candidates(uuid, integer, integer) from public, anon, authenticated;
grant execute on function public.weekly_digest_candidates(uuid, integer, integer) to service_role;
commit;
