-- Platform yöneticisi: vergi levhası inceleme ve işletme onayı
begin;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.role = 'admin' and p.deleted_at is null
  );
$$;

grant execute on function public.is_admin() to authenticated;

drop policy if exists businesses_admin_read on public.businesses;
create policy businesses_admin_read on public.businesses
for select to authenticated
using (public.is_admin());

drop policy if exists business_documents_admin_read on public.business_documents;
create policy business_documents_admin_read on public.business_documents
for select to authenticated
using (public.is_admin());

create or replace function public.admin_pending_businesses()
returns table (
  business_id uuid,
  name text,
  kind text,
  address_public text,
  applied_at timestamptz,
  owner_display text,
  owner_no text,
  document_path text
)
language sql
stable
security definer
set search_path = public
as $$
  select b.id, b.name, b.kind, b.address_public, b.applied_at,
         p.display_name, p.user_no, d.storage_path
  from public.businesses b
  join public.profiles p on p.id = b.owner_id
  left join public.business_documents d
    on d.business_id = b.id and d.kind = 'vergi_levhasi'
  where b.status = 'pending'
    and public.is_admin()
  order by b.applied_at asc;
$$;

grant execute on function public.admin_pending_businesses() to authenticated;

commit;
