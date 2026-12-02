begin;
create or replace function public.enforce_management_group_visibility()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if new.kind in ('site', 'veli') then
    new.visibility := 'private';
  end if;
  return new;
end;
$$;

drop trigger if exists groups_management_visibility on public.groups;
create trigger groups_management_visibility
before insert or update on public.groups
for each row execute function public.enforce_management_group_visibility();

update public.groups
set visibility = 'private'
where kind in ('site', 'veli') and visibility is distinct from 'private';
commit;
