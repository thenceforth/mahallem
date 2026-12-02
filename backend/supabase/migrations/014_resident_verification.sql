-- Onaylı sakin başvurusu ve onaysız sakinlerin akışa yazma kısıtı
begin;

create table if not exists public.resident_verifications (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id) on delete cascade,
  hood_id bigint references public.hoods(id) on delete set null,
  note text,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  applied_at timestamptz not null default now(),
  reviewed_at timestamptz,
  review_note text
);

create unique index if not exists resident_verifications_one_pending
  on public.resident_verifications(profile_id)
  where status = 'pending';

alter table public.resident_verifications enable row level security;

drop policy if exists resident_verifications_read on public.resident_verifications;
create policy resident_verifications_read on public.resident_verifications
for select to authenticated
using (profile_id = auth.uid() or public.is_admin());

-- Profil guard: doğrulama alanı yalnızca güvenli RPC bayrağıyla değişir.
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
    new.deleted_at := old.deleted_at;
    if coalesce(current_setting('app.verifying_resident', true), '0') <> '1' then
      new.verified := old.verified;
    end if;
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
  );
$$;
grant execute on function public.can_write_feed() to authenticated;

create or replace function public.apply_resident_verification(p_note text default '')
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_hood bigint;
  v_id uuid;
begin
  if v_uid is null then raise exception 'Giriş gerekli.'; end if;
  if not public.has_accepted_terms() then
    raise exception 'KVKK ve kullanım koşulları onayı gerekli.';
  end if;

  select p.active_hood_id into v_hood
  from public.profiles p
  where p.id = v_uid and p.deleted_at is null;

  if v_hood is null or not public.is_hood_member(v_hood) then
    raise exception 'Önce mahalle sakini olarak kaydını tamamlamalısın.';
  end if;
  if exists (select 1 from public.profiles p where p.id = v_uid and p.verified = true) then
    raise exception 'Hesabın zaten onaylı sakin.';
  end if;
  if exists (select 1 from public.resident_verifications r where r.profile_id = v_uid and r.status = 'pending') then
    raise exception 'Zaten incelenen bir doğrulama başvurun var.';
  end if;

  insert into public.resident_verifications (profile_id, hood_id, note)
  values (v_uid, v_hood, nullif(left(trim(coalesce(p_note, '')), 600), ''))
  returning id into v_id;
  return v_id;
end;
$$;
grant execute on function public.apply_resident_verification(text) to authenticated;

create or replace function public.review_resident_verification(
  p_verification_id uuid,
  p_approved boolean,
  p_note text default ''
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_profile uuid;
begin
  if not public.is_admin() then
    raise exception 'Bu işlem için platform yöneticisi yetkisi gerekli.';
  end if;

  update public.resident_verifications
     set status = case when p_approved then 'approved' else 'rejected' end,
         reviewed_at = now(),
         review_note = nullif(trim(coalesce(p_note, '')), '')
   where id = p_verification_id and status = 'pending'
   returning profile_id into v_profile;

  if v_profile is null then
    raise exception 'Bekleyen doğrulama başvurusu bulunamadı.';
  end if;

  if p_approved then
    perform set_config('app.verifying_resident', '1', true);
    update public.profiles set verified = true where id = v_profile;
    perform set_config('app.verifying_resident', '0', true);
  end if;
end;
$$;
grant execute on function public.review_resident_verification(uuid, boolean, text) to authenticated;

create or replace function public.admin_resident_verifications()
returns table (
  verification_id uuid,
  profile_id uuid,
  display_name text,
  user_no text,
  hood_name text,
  note text,
  status text,
  applied_at timestamptz,
  reviewed_at timestamptz,
  review_note text
)
language sql
stable
security definer
set search_path = public
as $$
  select r.id, p.id, p.display_name, p.user_no, h.name, r.note, r.status,
         r.applied_at, r.reviewed_at, r.review_note
  from public.resident_verifications r
  join public.profiles p on p.id = r.profile_id
  left join public.hoods h on h.id = r.hood_id
  where public.is_admin()
  order by case r.status when 'pending' then 0 when 'approved' then 1 else 2 end,
           r.applied_at desc;
$$;
grant execute on function public.admin_resident_verifications() to authenticated;

-- Akışa yazma yalnızca onaylı sakin veya platform admin için.
drop policy if exists posts_insert on public.posts;
create policy posts_insert on public.posts for insert to authenticated
with check (
  author_id = auth.uid()
  and public.has_accepted_terms()
  and public.can_write_feed()
  and public.is_hood_member(hood_id)
);

drop policy if exists comments_insert on public.comments;
create policy comments_insert on public.comments for insert to authenticated
with check (
  author_id = auth.uid()
  and public.has_accepted_terms()
  and public.can_write_feed()
  and exists (
    select 1 from public.posts p
    where p.id = comments.post_id and p.status = 'published'
      and public.is_hood_member(p.hood_id)
  )
);

commit;
