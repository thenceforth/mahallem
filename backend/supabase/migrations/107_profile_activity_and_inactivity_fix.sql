begin;

-- Son gerçek aktivite: oturum açma + oturum yenileme + içerik üretimi
create or replace function public.internal_profile_last_activity(p_profile_id uuid)
returns timestamptz
language sql
stable
security definer
set search_path = public, auth
as $$
  select greatest(
    coalesce((select coalesce(u.last_sign_in_at, u.created_at) from auth.users u where u.id = p_profile_id), 'epoch'::timestamptz),
    coalesce((select max(po.created_at) from public.posts po where po.author_id = p_profile_id), 'epoch'::timestamptz),
    coalesce((select max(c.created_at) from public.comments c where c.author_id = p_profile_id), 'epoch'::timestamptz),
    coalesce((select max(gm.created_at) from public.group_messages gm where gm.sender_id = p_profile_id), 'epoch'::timestamptz),
    coalesce((
      select max(greatest(coalesce((s.refreshed_at at time zone 'UTC'), s.updated_at), s.created_at))
      from auth.sessions s where s.user_id = p_profile_id
    ), 'epoch'::timestamptz)
  );
$$;
revoke all on function public.internal_profile_last_activity(uuid) from public, anon, authenticated;
grant execute on function public.internal_profile_last_activity(uuid) to service_role;

-- Admin profil detayına son aktivite alanı
drop function if exists public.admin_profile_detail(uuid);
create function public.admin_profile_detail(p_profile_id uuid)
returns table (
  profile_id uuid, display_name text, user_no text, role text, email text,
  registered_at timestamptz, last_sign_in_at timestamptz, last_activity_at timestamptz, email_confirmed_at timestamptz,
  hood_name text, il text, ilce text, verified boolean, profile_created_at timestamptz,
  terms_accepted_at timestamptz, kvkk_accepted_at timestamptz,
  posts_count bigint, comments_count bigint, groups_count bigint,
  businesses jsonb, institutions jsonb, verification_status text, verification_note text
)
language sql stable security definer set search_path = public
as $$
  select p.id, p.display_name, p.user_no, p.role, u.email,
         u.created_at, u.last_sign_in_at, public.internal_profile_last_activity(p.id), u.email_confirmed_at,
         h.name, h.il, h.ilce, p.verified, p.created_at,
         p.terms_accepted_at, p.kvkk_accepted_at,
         (select count(*) from public.posts po where po.author_id = p.id and po.removed_at is null),
         (select count(*) from public.comments c where c.author_id = p.id and c.removed_at is null),
         (select count(*) from public.groups g where g.owner_id = p.id and g.deleted_at is null),
         (select coalesce(jsonb_agg(jsonb_build_object('id', b.id, 'name', b.name, 'kind', b.kind, 'status', b.status) order by b.created_at desc), '[]'::jsonb)
            from public.businesses b where b.owner_id = p.id),
         (select coalesce(jsonb_agg(jsonb_build_object('id', i.id, 'name', i.name, 'kind', i.kind, 'status', i.status) order by i.applied_at desc nulls last), '[]'::jsonb)
            from public.institutions i where i.owner_id = p.id),
         (select r.status from public.resident_verifications r where r.profile_id = p.id order by r.applied_at desc limit 1),
         (select r.review_note from public.resident_verifications r where r.profile_id = p.id order by r.applied_at desc limit 1)
  from public.profiles p
  join auth.users u on u.id = p.id
  left join public.hoods h on h.id = p.active_hood_id
  where p.id = p_profile_id and p.deleted_at is null and public.is_admin()
  limit 1;
$$;
grant execute on function public.admin_profile_detail(uuid) to authenticated;

-- Hareketsizlik taraması artık son girişi değil son aktiviteyi kullanır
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
  update public.account_inactivity_notices n
     set status = 'cancelled', updated_at = now()
    from auth.users u
   where u.id = n.user_id
     and n.status in ('warned', 'final')
     and public.internal_profile_last_activity(u.id) > n.last_seen_at;

  return query
  with candidates as (
    select u.id, u.email::text, p.display_name,
           public.internal_profile_last_activity(u.id) as seen_at
    from auth.users u
    join public.profiles p on p.id = u.id
    where u.email is not null
      and u.email_confirmed_at is not null
      and p.deleted_at is null
      and p.role <> 'admin'
      and (u.banned_until is null or u.banned_until <= now())
      and public.internal_profile_last_activity(u.id) <= v_cutoff
      and not exists (
        select 1 from public.account_inactivity_notices n
        where n.user_id = u.id and n.status in ('warned', 'final')
      )
    order by public.internal_profile_last_activity(u.id) asc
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

  return query
  with due as (
    select n.user_id, n.email, n.display_name, n.last_seen_at, n.delete_after
    from public.account_inactivity_notices n
    join auth.users u on u.id = n.user_id
    where n.status = 'warned'
      and n.final_warned_at is null
      and n.delete_after <= now() + make_interval(days => v_final)
      and public.internal_profile_last_activity(u.id) <= n.last_seen_at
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

  return query
  select 'delete'::text, n.user_id, n.email, n.display_name, n.last_seen_at, n.delete_after
  from public.account_inactivity_notices n
  join auth.users u on u.id = n.user_id
  where n.status in ('warned', 'final')
    and n.delete_after <= now()
    and public.internal_profile_last_activity(u.id) <= n.last_seen_at
  order by n.delete_after asc
  limit v_limit;
end;
$$;
revoke all on function public.internal_inactivity_scan(integer, integer, integer, integer) from public, anon, authenticated;
grant execute on function public.internal_inactivity_scan(integer, integer, integer, integer) to service_role;

commit;
