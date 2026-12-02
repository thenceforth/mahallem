-- Veli grupları: otomatik yönetim modülleri
begin;
create or replace function public.group_auto_modules()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.kind = 'site' then
    insert into public.group_modules (group_id, module_id)
    values
      (new.id, 'site_yonetimi'),
      (new.id, 'kasa'),
      (new.id, 'anket'),
      (new.id, 'gorus_oneri'),
      (new.id, 'toplanti')
    on conflict (group_id, module_id) do nothing;
  elsif new.kind = 'veli' then
    insert into public.group_modules (group_id, module_id)
    values
      (new.id, 'veli_yonetimi'),
      (new.id, 'kasa'),
      (new.id, 'anket'),
      (new.id, 'gorus_oneri'),
      (new.id, 'toplanti')
    on conflict (group_id, module_id) do nothing;
  end if;
  return new;
end;
$$;

insert into public.group_modules (group_id, module_id)
select g.id, m.module_id
from public.groups g
cross join (values ('veli_yonetimi'), ('kasa'), ('anket'), ('gorus_oneri'), ('toplanti')) as m(module_id)
where g.kind = 'veli'
on conflict (group_id, module_id) do nothing;
commit;
