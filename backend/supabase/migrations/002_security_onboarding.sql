-- Mahallemiz — üretim güvenlik ve onboarding düzeltmeleri
begin;

-- ---------------------------------------------------------------------------
-- Profil alanlarını istemciye karşı koru
-- ---------------------------------------------------------------------------
create or replace function public.guard_profile()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  -- auth.uid() yalnızca son kullanıcı isteklerinde doludur.
  -- service_role / Management API işlemlerinde boştur; onlara dokunma.
  if auth.uid() is not null then
    new.id := old.id;
    new.user_no := old.user_no;
    new.role := old.role;
    new.verified := old.verified;
    new.deleted_at := old.deleted_at;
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

drop trigger if exists profiles_guard on public.profiles;
create trigger profiles_guard
before update on public.profiles
for each row execute function public.guard_profile();

-- Profil yalnızca kendi hesabı tarafından okunur.
drop policy if exists profiles_self_read on public.profiles;
create policy profiles_self_read on public.profiles for select to authenticated
using (id = auth.uid());

-- ---------------------------------------------------------------------------
-- Mahalle üyeliğini güvenli biçimde oluşturan RPC
-- ---------------------------------------------------------------------------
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

grant execute on function public.join_hood(bigint) to authenticated;

drop policy if exists hood_members_insert on public.hood_members;
create policy hood_members_insert on public.hood_members for insert to authenticated
with check (profile_id = auth.uid() and status = 'member');

drop policy if exists hood_members_update on public.hood_members;
-- Üyelik durumunu istemci değiştiremez; join_hood RPC yönetir.

-- ---------------------------------------------------------------------------
-- Mahalle arama RPC'leri
-- ---------------------------------------------------------------------------
create or replace function public.hood_ils()
returns setof text
language sql
stable
security definer
set search_path = public
as $$
  select distinct h.il from public.hoods h where h.status = 'active' order by h.il;
$$;

create or replace function public.hood_ilceler(p_il text)
returns setof text
language sql
stable
security definer
set search_path = public
as $$
  select distinct h.ilce from public.hoods h
  where h.status = 'active' and h.il = p_il
  order by h.ilce;
$$;

create or replace function public.hood_search(p_il text, p_ilce text, p_q text default '')
returns table (id bigint, il text, ilce text, name text)
language sql
stable
security definer
set search_path = public
as $$
  select h.id, h.il, h.ilce, h.name
  from public.hoods h
  where h.status = 'active'
    and h.il = p_il
    and h.ilce = p_ilce
    and (p_q = '' or h.name ilike '%' || p_q || '%')
  order by h.name
  limit 60;
$$;

grant execute on function public.hood_ils() to anon, authenticated;
grant execute on function public.hood_ilceler(text) to anon, authenticated;
grant execute on function public.hood_search(text, text, text) to anon, authenticated;

-- ---------------------------------------------------------------------------
-- Feed'de yazar bilgisini güvenli biçimde taşı (profilleri herkese açmadan)
-- ---------------------------------------------------------------------------
alter table public.posts add column if not exists author_display text;
alter table public.posts add column if not exists author_no text;
alter table public.comments add column if not exists author_display text;
alter table public.comments add column if not exists author_no text;

create or replace function public.fill_author_snapshot()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  select p.display_name, p.user_no
    into new.author_display, new.author_no
  from public.profiles p
  where p.id = new.author_id;
  return new;
end;
$$;

drop trigger if exists posts_author_snapshot on public.posts;
create trigger posts_author_snapshot
before insert on public.posts
for each row execute function public.fill_author_snapshot();

drop trigger if exists comments_author_snapshot on public.comments;
create trigger comments_author_snapshot
before insert on public.comments
for each row execute function public.fill_author_snapshot();

-- yorum okuması için yazar snapshot'ı zaten var; ek policy gerekmez

commit;
