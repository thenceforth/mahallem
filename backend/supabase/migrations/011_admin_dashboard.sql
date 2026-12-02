-- Yönetim sayfası: tüm işletme/kurum başvuruları ve onaylı sakinler
begin;

create or replace function public.admin_business_applications()
returns table (
  business_id uuid,
  name text,
  kind text,
  address_public text,
  status text,
  verified boolean,
  applied_at timestamptz,
  reviewed_at timestamptz,
  owner_display text,
  owner_no text,
  hood_name text,
  document_path text
)
language sql
stable
security definer
set search_path = public
as $$
  select b.id, b.name, b.kind, b.address_public, b.status, b.verified,
         b.applied_at, b.reviewed_at, p.display_name, p.user_no, h.name,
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

create or replace function public.admin_institution_applications()
returns table (
  institution_id uuid,
  kind text,
  name text,
  il text,
  ilce text,
  hood_name text,
  status text,
  verified boolean,
  applied_at timestamptz,
  reviewed_at timestamptz,
  owner_display text,
  owner_no text,
  document_path text
)
language sql
stable
security definer
set search_path = public
as $$
  select i.id, i.kind, i.name, i.il, i.ilce, h.name, i.status, i.verified,
         i.applied_at, i.reviewed_at, p.display_name, p.user_no, d.storage_path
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

create or replace function public.admin_verified_residents()
returns table (
  profile_id uuid,
  display_name text,
  user_no text,
  role text,
  created_at timestamptz,
  hood_name text
)
language sql
stable
security definer
set search_path = public
as $$
  select p.id, p.display_name, p.user_no, p.role, p.created_at, h.name
  from public.profiles p
  left join public.hoods h on h.id = p.active_hood_id
  where p.verified = true
    and p.deleted_at is null
    and public.is_admin()
  order by p.created_at desc;
$$;
grant execute on function public.admin_verified_residents() to authenticated;

commit;
