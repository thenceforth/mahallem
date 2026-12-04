begin;

-- Hareketsiz hesap saklama ve silme kayıtları
create table if not exists public.account_inactivity_notices (
  user_id uuid primary key,
  email text not null,
  display_name text,
  last_seen_at timestamptz not null,
  first_warned_at timestamptz,
  final_warned_at timestamptz,
  delete_after timestamptz not null,
  status text not null default 'warned' check (status in ('warned','final','deleted','cancelled','failed')),
  last_error text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists account_inactivity_notices_due_idx on public.account_inactivity_notices(status, delete_after);
alter table public.account_inactivity_notices enable row level security;
revoke all on public.account_inactivity_notices from anon, authenticated;

create or replace function public.internal_inactivity_scan(
  p_inactivity_days integer default 730,
  p_warning_days integer default 30,
  p_final_days integer default 7,
  p_limit integer default 100
)
returns table(action text, user_id uuid, email text, display_name text, last_seen_at timestamptz, delete_after timestamptz)
language plpgsql
security definer
set search_path = public, auth
as $$
#variable_conflict use_column
declare
  v_inactivity integer := greatest(coalesce(p_inactivity_days, 730), 30);
  v_warning integer := greatest(coalesce(p_warning_days, 30), 1);
  v_final integer := greatest(coalesce(p_final_days, 7), 1);
  v_limit integer := least(greatest(coalesce(p_limit, 100), 1), 500);
  v_cutoff timestamptz := now() - make_interval(days => greatest(coalesce(p_inactivity_days, 730), 30));
begin
  -- Tekrar giriş yapanların uyarısını iptal et.
  update public.account_inactivity_notices n
     set status = 'cancelled', updated_at = now()
    from auth.users u
   where u.id = n.user_id
     and n.status in ('warned', 'final')
     and coalesce(u.last_sign_in_at, u.created_at) > n.last_seen_at;

  -- 30 günlük ilk uyarı
  return query
  with candidates as (
    select u.id, u.email::text, p.display_name,
           coalesce(u.last_sign_in_at, u.created_at) as seen_at
    from auth.users u
    join public.profiles p on p.id = u.id
    where u.email is not null
      and u.email_confirmed_at is not null
      and p.deleted_at is null
      and p.role <> 'admin'
      and (u.banned_until is null or u.banned_until <= now())
      and coalesce(u.last_sign_in_at, u.created_at) <= v_cutoff
      and not exists (
        select 1 from public.account_inactivity_notices n
        where n.user_id = u.id and n.status in ('warned', 'final')
      )
    order by coalesce(u.last_sign_in_at, u.created_at) asc
    limit v_limit
  ),
  inserted as (
    insert into public.account_inactivity_notices as n
      (user_id, email, display_name, last_seen_at, first_warned_at, delete_after, status)
    select c.id, c.email, c.display_name, c.seen_at, now(),
           now() + make_interval(days => v_warning), 'warned'
    from candidates c
    on conflict (user_id) do update
      set email = excluded.email,
          display_name = excluded.display_name,
          last_seen_at = excluded.last_seen_at,
          first_warned_at = excluded.first_warned_at,
          final_warned_at = null,
          delete_after = excluded.delete_after,
          status = 'warned',
          last_error = null,
          updated_at = now()
    returning n.user_id, n.email, n.display_name, n.last_seen_at, n.delete_after
  )
  select 'first_warning'::text, i.user_id, i.email, i.display_name, i.last_seen_at, i.delete_after
  from inserted i;

  -- 7 günlük son uyarı
  return query
  with due as (
    select n.user_id, n.email, n.display_name, n.last_seen_at, n.delete_after
    from public.account_inactivity_notices n
    join auth.users u on u.id = n.user_id
    where n.status = 'warned'
      and n.final_warned_at is null
      and n.delete_after <= now() + make_interval(days => v_final)
      and coalesce(u.last_sign_in_at, u.created_at) <= n.last_seen_at
      and u.email_confirmed_at is not null
    order by n.delete_after asc
    limit v_limit
  ),
  updated as (
    update public.account_inactivity_notices n
       set final_warned_at = now(), status = 'final', updated_at = now()
      from due d
     where n.user_id = d.user_id
    returning n.user_id, n.email, n.display_name, n.last_seen_at, n.delete_after
  )
  select 'final_warning'::text, u.user_id, u.email, u.display_name, u.last_seen_at, u.delete_after
  from updated u;

  -- Süresi dolan hesaplar (worker auth kullanıcısını siler)
  return query
  select 'delete'::text, n.user_id, n.email, n.display_name, n.last_seen_at, n.delete_after
  from public.account_inactivity_notices n
  join auth.users u on u.id = n.user_id
  where n.status in ('warned', 'final')
    and n.delete_after <= now()
    and coalesce(u.last_sign_in_at, u.created_at) <= n.last_seen_at
  order by n.delete_after asc
  limit v_limit;
end;
$$;

create or replace function public.internal_inactivity_email_failed(p_user_id uuid, p_stage text)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if p_stage = 'first' then
    update public.account_inactivity_notices
       set status = 'failed', first_warned_at = null, final_warned_at = null,
           last_error = 'İlk uyarı e-postası gönderilemedi.', updated_at = now()
     where user_id = p_user_id and status = 'warned';
  else
    update public.account_inactivity_notices
       set status = 'warned', final_warned_at = null,
           last_error = 'Son uyarı e-postası gönderilemedi.', updated_at = now()
     where user_id = p_user_id and status = 'final';
  end if;
end;
$$;

create or replace function public.internal_inactivity_finish(p_user_id uuid, p_status text)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if p_status not in ('deleted', 'cancelled') then
    raise exception 'Geçersiz durum.';
  end if;
  update public.account_inactivity_notices
     set status = p_status, last_error = null, updated_at = now()
   where user_id = p_user_id;
end;
$$;

revoke all on function public.internal_inactivity_scan(integer, integer, integer, integer) from public, anon, authenticated;
revoke all on function public.internal_inactivity_email_failed(uuid, text) from public, anon, authenticated;
revoke all on function public.internal_inactivity_finish(uuid, text) from public, anon, authenticated;
grant execute on function public.internal_inactivity_scan(integer, integer, integer, integer) to service_role;
grant execute on function public.internal_inactivity_email_failed(uuid, text) to service_role;
grant execute on function public.internal_inactivity_finish(uuid, text) to service_role;

commit;
