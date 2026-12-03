begin;

create table if not exists public.age_confirmations (
  profile_id uuid primary key references public.profiles(id) on delete cascade,
  confirmed_at timestamptz not null default now(),
  policy_version text not null
);

alter table public.age_confirmations enable row level security;
revoke all on public.age_confirmations from anon, authenticated;
grant select on public.age_confirmations to authenticated;

drop policy if exists age_confirmations_self_read on public.age_confirmations;
create policy age_confirmations_self_read on public.age_confirmations
for select to authenticated
using (profile_id = auth.uid());

create or replace function public.confirm_age(p_policy_version text)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then raise exception 'Giriş gerekli.'; end if;
  if p_policy_version is null or length(trim(p_policy_version)) < 4 then
    raise exception 'Yaş politikası sürümü gerekli.';
  end if;
  insert into public.age_confirmations (profile_id, confirmed_at, policy_version)
  values (auth.uid(), now(), trim(p_policy_version))
  on conflict (profile_id) do nothing;
end;
$$;
grant execute on function public.confirm_age(text) to authenticated;

create or replace function public.has_confirmed_age()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.age_confirmations ac
    where ac.profile_id = auth.uid()
  );
$$;
grant execute on function public.has_confirmed_age() to authenticated;

create or replace function public.can_write_feed()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = auth.uid()
      and p.deleted_at is null
      and (p.verified = true or p.role = 'admin')
      and exists (select 1 from public.age_confirmations ac where ac.profile_id = p.id)
  );
$$;
grant execute on function public.can_write_feed() to authenticated;

commit;
