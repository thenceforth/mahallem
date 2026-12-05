begin;

-- Kurum sahiplerinin üyelik kaydı her zaman mevcut olsun.
insert into public.institution_members(institution_id, profile_id, role, status, can_publish)
select i.id, i.owner_id, 'sahip', 'active', true
from public.institutions i
on conflict (institution_id, profile_id) do update
  set role = 'sahip', status = 'active', can_publish = true;

commit;
