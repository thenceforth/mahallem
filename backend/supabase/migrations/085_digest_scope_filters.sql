begin;
alter table public.digest_preferences add column if not exists include_mahalle boolean not null default true;
alter table public.digest_preferences add column if not exists include_ilce boolean not null default true;
alter table public.digest_preferences add column if not exists include_il boolean not null default true;

create or replace function public.set_digest_scopes(p_mahalle boolean, p_ilce boolean, p_il boolean)
returns void
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  v_uid uuid := auth.uid();
  v_email text;
begin
  if v_uid is null then raise exception 'Giriş gerekli.'; end if;
  if not coalesce(p_mahalle,false) and not coalesce(p_ilce,false) and not coalesce(p_il,false) then
    raise exception 'En az bir özet kapsamı seçmelisin.';
  end if;
  select email into v_email from auth.users where id = v_uid;
  if v_email is null then raise exception 'E-posta bulunamadı.'; end if;
  insert into public.digest_preferences (profile_id, email, enabled, include_mahalle, include_ilce, include_il, updated_at)
  values (v_uid, v_email, false, coalesce(p_mahalle,true), coalesce(p_ilce,true), coalesce(p_il,true), now())
  on conflict (profile_id) do update
    set include_mahalle = coalesce(p_mahalle, public.digest_preferences.include_mahalle),
        include_ilce = coalesce(p_ilce, public.digest_preferences.include_ilce),
        include_il = coalesce(p_il, public.digest_preferences.include_il),
        updated_at = now();
end;
$$;
grant execute on function public.set_digest_scopes(boolean, boolean, boolean) to authenticated;
commit;
