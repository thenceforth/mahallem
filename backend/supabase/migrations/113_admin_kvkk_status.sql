begin;

drop function if exists public.admin_profiles();
create function public.admin_profiles()
returns table(
  profile_id uuid, display_name text, user_no text, role text, email text,
  registered_at timestamptz, last_sign_in_at timestamptz, hood_name text, verified boolean,
  business_count bigint, institution_count bigint, posts_count bigint,
  kvkk_accepted_at timestamptz, terms_accepted_at timestamptz, terms_version text, kvkk_current boolean
)
language sql stable security definer set search_path = public
as $$
  select p.id, p.display_name, p.user_no, p.role, u.email,
         u.created_at, u.last_sign_in_at, h.name, p.verified,
         (select count(*) from public.businesses b where b.owner_id = p.id),
         (select count(*) from public.institutions i where i.owner_id = p.id),
         (select count(*) from public.posts po where po.author_id = p.id and po.removed_at is null),
         p.kvkk_accepted_at, p.terms_accepted_at, p.terms_version,
         (p.kvkk_accepted_at is not null
          and p.terms_accepted_at is not null
          and p.terms_version = public.current_terms_version())
  from public.profiles p
  join auth.users u on u.id = p.id
  left join public.hoods h on h.id = p.active_hood_id
  where p.deleted_at is null and public.is_admin()
  order by p.created_at desc;
$$;
grant execute on function public.admin_profiles() to authenticated;

commit;
