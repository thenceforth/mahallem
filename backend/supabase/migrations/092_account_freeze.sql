begin;
alter table public.profiles
  add column if not exists account_frozen_until timestamptz,
  add column if not exists account_frozen_at timestamptz;

create or replace function public.freeze_my_account(p_days integer default 30)
returns timestamptz
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_days integer := least(greatest(coalesce(p_days,30),1),90);
  v_until timestamptz := now() + make_interval(days => v_days);
begin
  if v_uid is null then raise exception 'Giriş gerekli.'; end if;
  update public.profiles
     set account_frozen_until = v_until, account_frozen_at = now()
   where id = v_uid;
  insert into public.moderation_actions (moderator_id, target_type, target_id, action, reason)
  values (v_uid, 'account', v_uid::text, 'self_freeze', 'Kullanıcı hesabını dondurdu');
  return v_until;
end;
$$;
grant execute on function public.freeze_my_account(integer) to authenticated;

create or replace function public.unfreeze_my_account()
returns void
language plpgsql
security definer
set search_path = public
as $$
declare v_uid uuid := auth.uid();
begin
  if v_uid is null then raise exception 'Giriş gerekli.'; end if;
  update public.profiles set account_frozen_until = null, account_frozen_at = null where id = v_uid;
  insert into public.moderation_actions (moderator_id, target_type, target_id, action, reason)
  values (v_uid, 'account', v_uid::text, 'self_unfreeze', 'Kullanıcı hesabını yeniden açtı');
end;
$$;
grant execute on function public.unfreeze_my_account() to authenticated;
commit;
