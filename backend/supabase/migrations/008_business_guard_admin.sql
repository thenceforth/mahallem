-- Admin onayının business guard tarafından engellenmesini düzelt
begin;
create or replace function public.guard_business()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is not null and not public.is_admin() then
    new.id := old.id;
    new.hood_id := old.hood_id;
    new.owner_id := old.owner_id;
    new.status := old.status;
    new.verified := old.verified;
    new.applied_at := old.applied_at;
    new.reviewed_at := old.reviewed_at;
    new.review_note := old.review_note;
  end if;
  return new;
end;
$$;
commit;
