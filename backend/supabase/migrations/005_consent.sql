-- KVKK / kullanım koşulları kabulü (giriş zorunluluğu)
begin;

alter table public.profiles
  add column if not exists terms_accepted_at timestamptz,
  add column if not exists terms_version text,
  add column if not exists kvkk_accepted_at timestamptz;

-- Güvenli kabul RPC'si: istemci doğrudan tarih yazamaz.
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
  if p_version is null or length(trim(p_version)) < 4 then
    raise exception 'Metin sürümü gerekli.';
  end if;

  -- guard_profile trigger'ının bu güncellemeye izin vermesi için işaret.
  perform set_config('app.accepting_terms', '1', true);
  update public.profiles
     set terms_accepted_at = now(),
         kvkk_accepted_at = now(),
         terms_version = trim(p_version)
   where id = auth.uid();
  perform set_config('app.accepting_terms', '0', true);
end;
$$;

grant execute on function public.accept_terms(text) to authenticated;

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
  );
$$;

grant execute on function public.has_accepted_terms() to authenticated;

-- Profil trigger'ı: e-posta kaydında onay metadata'sı varsa kabulü kaydet;
-- Google'da kullanıcı ayrıca onay ekranında kabul eder.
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
  v_consent text;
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
  v_consent := nullif(new.raw_user_meta_data->>'consent_version', '');

  insert into public.profiles
    (id, display_name, user_no, display_name_set,
     terms_accepted_at, kvkk_accepted_at, terms_version)
  values (
    new.id, v_name, public.gen_user_no(), v_set,
    case when v_provider <> 'google' and v_consent is not null then now() else null end,
    case when v_provider <> 'google' and v_consent is not null then now() else null end,
    case when v_provider <> 'google' and v_consent is not null then v_consent else null end
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

-- Profil guard: onay alanları istemci PATCH'iyle değiştirilemez.
create or replace function public.guard_profile()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is not null then
    new.id := old.id;
    new.user_no := old.user_no;
    new.role := old.role;
    new.verified := old.verified;
    new.deleted_at := old.deleted_at;
    if coalesce(current_setting('app.accepting_terms', true), '0') <> '1' then
      new.terms_accepted_at := old.terms_accepted_at;
      new.kvkk_accepted_at := old.kvkk_accepted_at;
      new.terms_version := old.terms_version;
    end if;
  end if;

  if new.active_hood_id is not null and not exists (
    select 1 from public.hood_members hm
    where hm.profile_id = new.id and hm.hood_id = new.active_hood_id
  ) then
    raise exception 'Aktif mahalle için önce mahalle üyeliği gerekir.';
  end if;

  return new;
end;
$$;

-- Mahalleye katılma ve içerik yazma için onay şartı.
create or replace function public.join_hood(p_hood_id bigint)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then
    raise exception 'Giriş gerekli.';
  end if;
  if not public.has_accepted_terms() then
    raise exception 'Devam etmek için KVKK ve kullanım koşullarını kabul etmelisin.';
  end if;
  if not exists (select 1 from public.hoods h where h.id = p_hood_id and h.status = 'active') then
    raise exception 'Mahalle bulunamadı veya kapalı.';
  end if;

  insert into public.hood_members (profile_id, hood_id, status, method)
  values (auth.uid(), p_hood_id, 'member', 'self')
  on conflict (profile_id, hood_id)
  do update set status = 'member';

  update public.profiles set active_hood_id = p_hood_id where id = auth.uid();
end;
$$;

-- Gönderi/yorum/şikâyet yazma politikalarına onay şartı ekle.
drop policy if exists posts_insert on public.posts;
create policy posts_insert on public.posts for insert to authenticated
with check (author_id = auth.uid() and public.has_accepted_terms() and public.is_hood_member(hood_id));

drop policy if exists comments_insert on public.comments;
create policy comments_insert on public.comments for insert to authenticated
with check (
  author_id = auth.uid() and public.has_accepted_terms() and exists (
    select 1 from public.posts p
    where p.id = comments.post_id and p.status = 'published'
      and public.is_hood_member(p.hood_id)
  )
);

drop policy if exists reports_insert on public.reports;
create policy reports_insert on public.reports for insert to authenticated
with check (reporter_id = auth.uid() and public.has_accepted_terms());

commit;
