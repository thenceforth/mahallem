begin;

create or replace function public.admin_posts()
returns table(
  post_id uuid, author_id uuid, author_display text, author_no text, author_verified boolean,
  hood_name text, il text, ilce text, category text, scope text, body text, status text,
  created_at timestamptz, event_at timestamptz, event_place text, comment_count bigint, report_count bigint
)
language sql stable security definer set search_path = public
as $$
  select p.id, p.author_id,
         coalesce(pr.display_name, p.author_display), coalesce(pr.user_no, p.author_no), coalesce(pr.verified, p.author_verified),
         h.name, h.il, h.ilce, p.category, p.scope, p.body, p.status,
         p.created_at, p.event_at, p.event_place,
         (select count(*) from public.comments c where c.post_id = p.id and c.removed_at is null),
         (select count(*) from public.reports r where r.target_type = 'post' and r.target_id = p.id::text)
  from public.posts p
  join public.profiles pr on pr.id = p.author_id
  left join public.hoods h on h.id = p.hood_id
  where public.is_admin()
  order by p.created_at desc
  limit 500;
$$;
grant execute on function public.admin_posts() to authenticated;

create or replace function public.admin_business_sites()
returns table(
  site_id uuid, business_id uuid, business_name text, business_kind text, business_status text,
  slug text, headline text, description text, published boolean, cover_url text, updated_at timestamptz,
  owner_id uuid, owner_display text, owner_no text, hood_name text
)
language sql stable security definer set search_path = public
as $$
  select s.id, b.id, b.name, b.kind, b.status,
         s.slug, s.headline, s.description, s.published, s.cover_url, s.updated_at,
         b.owner_id, pr.display_name, pr.user_no, h.name
  from public.business_sites s
  join public.businesses b on b.id = s.business_id
  join public.profiles pr on pr.id = b.owner_id
  left join public.hoods h on h.id = b.hood_id
  where public.is_admin()
  order by s.published desc, s.updated_at desc;
$$;
grant execute on function public.admin_business_sites() to authenticated;

commit;

