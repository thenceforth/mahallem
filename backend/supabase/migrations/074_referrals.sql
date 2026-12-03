begin;
create table if not exists public.referrals (
  invited_profile_id uuid primary key references public.profiles(id) on delete cascade,
  inviter_profile_id uuid references public.profiles(id) on delete set null,
  inviter_no text,
  created_at timestamptz not null default now()
);
create index if not exists referrals_inviter_idx on public.referrals (inviter_profile_id);
alter table public.referrals enable row level security;
revoke all on public.referrals from anon, authenticated;

create or replace function public.claim_referral(p_inviter_no text)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_inviter uuid;
  v_name text;
begin
  if v_uid is null then return null; end if;
  if p_inviter_no is null or length(trim(p_inviter_no)) < 3 then return null; end if;
  select id, display_name into v_inviter, v_name from public.profiles
   where user_no = trim(p_inviter_no) and deleted_at is null limit 1;
  if v_inviter is null or v_inviter = v_uid then return null; end if;
  insert into public.referrals (invited_profile_id, inviter_profile_id, inviter_no)
  values (v_uid, v_inviter, trim(p_inviter_no))
  on conflict (invited_profile_id) do nothing;
  return v_name;
end;
$$;
grant execute on function public.claim_referral(text) to authenticated;

create or replace function public.my_referral_count()
returns bigint
language sql
stable
security definer
set search_path = public
as $$
  select count(*)::bigint from public.referrals where inviter_profile_id = auth.uid();
$$;
grant execute on function public.my_referral_count() to authenticated;
commit;
