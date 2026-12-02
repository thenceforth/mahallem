-- Onay yalnızca metin sürümü değiştiğinde yeniden istenir.
begin;

create or replace function public.current_terms_version()
returns text
language sql
immutable
as $$ select '2026-12-02'::text $$;

grant execute on function public.current_terms_version() to anon, authenticated;

create or replace function public.has_accepted_terms()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = auth.uid()
      and p.terms_accepted_at is not null
      and p.kvkk_accepted_at is not null
      and p.terms_version = public.current_terms_version()
  );
$$;
grant execute on function public.has_accepted_terms() to authenticated;

create or replace function public.accept_terms(p_version text)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then
    raise exception 'Giriş gerekli.';
  end if;
  if p_version is null or trim(p_version) <> public.current_terms_version() then
    raise exception 'Güncel KVKK ve kullanım koşulları sürümü onaylanmalı.';
  end if;

  perform set_config('app.accepting_terms', '1', true);
  update public.profiles
     set terms_accepted_at = now(),
         kvkk_accepted_at = now(),
         terms_version = public.current_terms_version()
   where id = auth.uid();
  perform set_config('app.accepting_terms', '0', true);
end;
$$;
grant execute on function public.accept_terms(text) to authenticated;

-- Yeni e-posta kayıtlarında onay otomatik yazılmaz; kullanıcı giriş sonrası onay ekranında kabul eder.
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
