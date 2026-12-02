-- Google/email girişinden sonra görünen adı sakinin kendisi seçer
begin;

alter table public.profiles add column if not exists display_name_set boolean not null default false;

-- Mevcut profillerin adı zaten kullanıcı tarafından/önceden belirlenmiş sayılır.
update public.profiles set display_name_set = true where display_name_set = false;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_provider text;
  v_name text;
  v_set boolean;
begin
  v_provider := coalesce(new.raw_app_meta_data->>'provider', 'email');
  -- Google adı otomatik görünen ad olarak kullanılmaz; kullanıcı ayrıca seçer.
  v_name := case
    when v_provider = 'google' then 'Yeni komşu'
    else coalesce(
      nullif(new.raw_user_meta_data->>'display_name', ''),
      nullif(new.raw_user_meta_data->>'full_name', ''),
      nullif(new.raw_user_meta_data->>'name', ''),
      nullif(split_part(coalesce(new.email, ''), '@', 1), ''),
      'Yeni komşu')
  end;
  v_set := (v_provider <> 'google' and (new.raw_user_meta_data ? 'display_name'));

  insert into public.profiles (id, display_name, user_no, display_name_set)
  values (new.id, v_name, public.gen_user_no(), v_set)
  on conflict (id) do nothing;
  return new;
end;
$$;

commit;
