-- Yönetim sayfası: sakin kayıtları (onaylı/onaysız)
begin;

create or replace function public.admin_residents()
returns table (
  profile_id uuid,
  display_name text,
  user_no text,
  role text,
  created_at timestamptz,
  hood_name text,
  verified boolean
)
language sql
stable
security definer
set search_path = public
as $$
  select p.id, p.display_name, p.user_no, p.role, p.created_at, h.name, p.verified
  from public.profiles p
  left join public.hoods h on h.id = p.active_hood_id
  where p.deleted_at is null
    and public.is_admin()
  order by p.created_at desc;
$$;
grant execute on function public.admin_residents() to authenticated;

commit;
