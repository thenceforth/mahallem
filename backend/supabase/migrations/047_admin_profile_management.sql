begin;

drop function if exists public.admin_business_applications();
create or replace function public.admin_business_applications()
returns table(business_id uuid, name text, kind text, address_public text, status text, verified boolean, applied_at timestamptz, reviewed_at timestamptz, owner_display text, owner_no text, owner_id uuid, hood_name text, document_path text)
language sql stable security definer set search_path = public
as $$
  select b.id, b.name, b.kind, b.address_public, b.status, b.verified,
         b.applied_at, b.reviewed_at, p.display_name, p.user_no, p.id, h.name,
         d.storage_path
  from public.businesses b
  join public.profiles p on p.id = b.owner_id
  left join public.hoods h on h.id = b.hood_id
  left join public.business_documents d
    on d.business_id = b.id and d.kind = 'vergi_levhasi'
  where public.is_admin()
  order by
    case b.status when 'pending' then 0 when 'active' then 1 else 2 end,
    b.applied_at desc nulls last;
$$;
grant execute on function public.admin_business_applications() to authenticated;

drop function if exists public.admin_institution_applications();
create or replace function public.admin_institution_applications()
returns table(institution_id uuid, kind text, name text, il text, ilce text, hood_name text, status text, verified boolean, applied_at timestamptz, reviewed_at timestamptz, owner_display text, owner_no text, owner_id uuid, document_path text)
language sql stable security definer set search_path = public
as $$
  select i.id, i.kind, i.name, i.il, i.ilce, h.name, i.status, i.verified,
         i.applied_at, i.reviewed_at, p.display_name, p.user_no, p.id, d.storage_path
  from public.institutions i
  join public.profiles p on p.id = i.owner_id
  left join public.hoods h on h.id = i.hood_id
  left join public.institution_documents d
    on d.institution_id = i.id and d.kind = 'yetki_belgesi'
  where public.is_admin()
  order by
    case i.status when 'pending' then 0 when 'active' then 1 else 2 end,
    i.applied_at desc nulls last;
$$;
grant execute on function public.admin_institution_applications() to authenticated;

create or replace function public.admin_profiles()
returns table (
  profile_id uuid, display_name text, user_no text, role text, email text,
  registered_at timestamptz, last_sign_in_at timestamptz, hood_name text,
  verified boolean, business_count bigint, institution_count bigint, posts_count bigint
)
language sql stable security definer set search_path = public
as $$
  select p.id, p.display_name, p.user_no, p.role, u.email,
         u.created_at, u.last_sign_in_at, h.name, p.verified,
         (select count(*) from public.businesses b where b.owner_id = p.id),
         (select count(*) from public.institutions i where i.owner_id = p.id),
         (select count(*) from public.posts po where po.author_id = p.id and po.removed_at is null)
  from public.profiles p
  join auth.users u on u.id = p.id
  left join public.hoods h on h.id = p.active_hood_id
  where p.deleted_at is null and public.is_admin()
  order by p.created_at desc;
$$;
grant execute on function public.admin_profiles() to authenticated;

create or replace function public.admin_profile_detail(p_profile_id uuid)
returns table (
  profile_id uuid, display_name text, user_no text, role text, email text,
  registered_at timestamptz, last_sign_in_at timestamptz, email_confirmed_at timestamptz,
  hood_name text, il text, ilce text, verified boolean, profile_created_at timestamptz,
  terms_accepted_at timestamptz, kvkk_accepted_at timestamptz,
  posts_count bigint, comments_count bigint, groups_count bigint,
  businesses jsonb, institutions jsonb, verification_status text, verification_note text
)
language sql stable security definer set search_path = public
as $$
  select p.id, p.display_name, p.user_no, p.role, u.email,
         u.created_at, u.last_sign_in_at, u.email_confirmed_at,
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

commit;
