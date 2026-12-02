-- Mahallemiz — üretim çekirdek şeması
-- Bu dosya standart PostgreSQL'dir; Supabase dışında da çalışacak şekilde yazılmıştır.
-- Uygulama: Supabase Management API / SQL Editor.

begin;

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- 1. Mahalleler
-- ---------------------------------------------------------------------------
create table if not exists public.hoods (
  id bigserial primary key,
  il text not null,
  ilce text not null,
  name text not null,
  slug text not null unique,
  status text not null default 'active' check (status in ('active', 'closed')),
  created_at timestamptz not null default now(),
  unique (il, ilce, name)
);

create index if not exists hoods_il_ilce_idx on public.hoods (il, ilce);
create index if not exists hoods_search_idx
  on public.hoods using gin (to_tsvector('simple', coalesce(il,'') || ' ' || coalesce(ilce,'') || ' ' || coalesce(name,'')));

-- ---------------------------------------------------------------------------
-- 2. Profiller
-- ---------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null,
  user_no text unique not null,
  role text not null default 'sakin'
    check (role in ('sakin', 'isletme', 'kurum', 'muhtar', 'moderator', 'admin')),
  active_hood_id bigint references public.hoods(id) on delete set null,
  verified boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create or replace function public.gen_user_no()
returns text
language plpgsql
volatile
set search_path = public
as $$
declare
  n text;
begin
  loop
    n := 'MH-' || lpad((100000 + floor(random() * 900000))::int::text, 6, '0');
    exit when not exists (select 1 from public.profiles p where p.user_no = n);
  end loop;
  return n;
end;
$$;

alter table public.profiles alter column user_no set default public.gen_user_no();

create or replace function public.touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists profiles_touch_updated_at on public.profiles;
create trigger profiles_touch_updated_at
before update on public.profiles
for each row execute function public.touch_updated_at();

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, display_name, user_no)
  values (
    new.id,
    coalesce(nullif(new.raw_user_meta_data->>'display_name', ''),
             nullif(split_part(coalesce(new.email, ''), '@', 1), ''),
             'Yeni sakin'),
    public.gen_user_no()
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- 3. Mahalle üyelikleri
-- ---------------------------------------------------------------------------
create table if not exists public.hood_members (
  profile_id uuid not null references public.profiles(id) on delete cascade,
  hood_id bigint not null references public.hoods(id) on delete cascade,
  status text not null default 'member' check (status in ('pending', 'member', 'verified')),
  method text not null default 'self',
  created_at timestamptz not null default now(),
  primary key (profile_id, hood_id)
);

create index if not exists hood_members_hood_idx on public.hood_members (hood_id, status);

create or replace function public.is_hood_member(p_hood_id bigint)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.hood_members hm
    where hm.hood_id = p_hood_id
      and hm.profile_id = auth.uid()
      and hm.status in ('member', 'verified')
  );
$$;

-- ---------------------------------------------------------------------------
-- 4. İçerik
-- ---------------------------------------------------------------------------
create table if not exists public.posts (
  id uuid primary key default gen_random_uuid(),
  hood_id bigint not null references public.hoods(id) on delete cascade,
  author_id uuid not null references public.profiles(id) on delete cascade,
  category text not null default 'sohbet',
  scope text not null default 'hood' check (scope in ('hood', 'neighbor', 'district')),
  body text not null check (char_length(body) between 1 and 5000),
  status text not null default 'published' check (status in ('published', 'hidden', 'removed')),
  created_at timestamptz not null default now(),
  removed_at timestamptz,
  removed_reason text
);

create index if not exists posts_feed_idx
  on public.posts (hood_id, created_at desc)
  where status = 'published';
create index if not exists posts_author_idx on public.posts (author_id, created_at desc);

create table if not exists public.comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts(id) on delete cascade,
  author_id uuid not null references public.profiles(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 2000),
  status text not null default 'published' check (status in ('published', 'hidden', 'removed')),
  created_at timestamptz not null default now(),
  removed_at timestamptz
);

create index if not exists comments_post_idx on public.comments (post_id, created_at);

create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references public.profiles(id) on delete cascade,
  target_type text not null check (target_type in ('post', 'comment', 'profile', 'business', 'group', 'message')),
  target_id text not null,
  reason text not null,
  note text,
  status text not null default 'open' check (status in ('open', 'reviewing', 'resolved', 'rejected')),
  created_at timestamptz not null default now(),
  resolved_at timestamptz
);

create index if not exists reports_open_idx on public.reports (status, created_at);

-- ---------------------------------------------------------------------------
-- 5. İşletmeler ve modüller
-- ---------------------------------------------------------------------------
create table if not exists public.businesses (
  id uuid primary key default gen_random_uuid(),
  hood_id bigint not null references public.hoods(id) on delete cascade,
  owner_id uuid references public.profiles(id) on delete set null,
  name text not null,
  kind text not null default 'İşletme',
  address_public text,
  description text,
  status text not null default 'active' check (status in ('pending', 'active', 'suspended', 'closed')),
  verified boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists businesses_hood_idx on public.businesses (hood_id, status);

create table if not exists public.business_members (
  business_id uuid not null references public.businesses(id) on delete cascade,
  profile_id uuid not null references public.profiles(id) on delete cascade,
  role text not null default 'personel'
    check (role in ('sahip', 'yonetici', 'operasyon', 'randevu', 'personel', 'icerik', 'analitik', 'goruntule')),
  status text not null default 'invited' check (status in ('invited', 'active', 'revoked')),
  invited_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  primary key (business_id, profile_id)
);

create index if not exists business_members_profile_idx on public.business_members (profile_id, status);

create or replace function public.is_business_manager(p_business_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.business_members bm
    where bm.business_id = p_business_id
      and bm.profile_id = auth.uid()
      and bm.status = 'active'
  );
$$;

create table if not exists public.modules (
  id text primary key,
  name text not null,
  description text,
  status text not null default 'active' check (status in ('active', 'soon')),
  free boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.business_modules (
  business_id uuid not null references public.businesses(id) on delete cascade,
  module_id text not null references public.modules(id) on delete cascade,
  active_since timestamptz not null default now(),
  disabled_at timestamptz,
  primary key (business_id, module_id)
);

-- ---------------------------------------------------------------------------
-- 6. Gruplar ve etkinlikler
-- ---------------------------------------------------------------------------
create table if not exists public.groups (
  id uuid primary key default gen_random_uuid(),
  hood_id bigint not null references public.hoods(id) on delete cascade,
  owner_id uuid not null references public.profiles(id) on delete cascade,
  name text not null,
  description text,
  kind text not null default 'topluluk',
  visibility text not null default 'hood' check (visibility in ('hood', 'invite', 'private')),
  created_at timestamptz not null default now()
);

create index if not exists groups_hood_idx on public.groups (hood_id, created_at desc);

create table if not exists public.group_members (
  group_id uuid not null references public.groups(id) on delete cascade,
  profile_id uuid not null references public.profiles(id) on delete cascade,
  role text not null default 'uye' check (role in ('kurucu', 'yonetici', 'uye')),
  status text not null default 'active' check (status in ('invited', 'active', 'left')),
  created_at timestamptz not null default now(),
  primary key (group_id, profile_id)
);

create table if not exists public.events (
  id uuid primary key default gen_random_uuid(),
  hood_id bigint not null references public.hoods(id) on delete cascade,
  host_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  description text,
  place text,
  starts_at timestamptz not null,
  capacity int check (capacity is null or capacity > 0),
  status text not null default 'published' check (status in ('draft', 'published', 'cancelled')),
  created_at timestamptz not null default now()
);

create index if not exists events_hood_idx on public.events (hood_id, starts_at);

create table if not exists public.event_rsvps (
  event_id uuid not null references public.events(id) on delete cascade,
  profile_id uuid not null references public.profiles(id) on delete cascade,
  status text not null default 'going' check (status in ('going', 'interested', 'cancelled')),
  created_at timestamptz not null default now(),
  primary key (event_id, profile_id)
);

-- ---------------------------------------------------------------------------
-- 7. Randevu ve bildirimler
-- ---------------------------------------------------------------------------
create table if not exists public.appointments (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  customer_id uuid not null references public.profiles(id) on delete cascade,
  service text not null,
  staff_ref text,
  starts_at timestamptz not null,
  status text not null default 'pending' check (status in ('pending', 'confirmed', 'cancelled', 'completed', 'no_show')),
  note text,
  created_at timestamptz not null default now(),
  unique (business_id, starts_at, staff_ref)
);

create index if not exists appointments_customer_idx on public.appointments (customer_id, starts_at desc);

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id) on delete cascade,
  kind text not null default 'info',
  title text not null,
  body text,
  link_view text,
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists notifications_profile_idx on public.notifications (profile_id, created_at desc);

-- ---------------------------------------------------------------------------
-- 8. Yönetim / güvenlik kayıtları
-- ---------------------------------------------------------------------------
create table if not exists public.audit_logs (
  id bigserial primary key,
  actor_id uuid references public.profiles(id) on delete set null,
  action text not null,
  target text,
  metadata jsonb not null default '{}'::jsonb,
  ip_hash text,
  created_at timestamptz not null default now()
);

create table if not exists public.moderation_actions (
  id uuid primary key default gen_random_uuid(),
  moderator_id uuid references public.profiles(id) on delete set null,
  target_type text not null,
  target_id text not null,
  action text not null,
  reason text,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- 9. Yardımcı RPC: kullanıcı numarasıyla güvenli eşleştirme
-- ---------------------------------------------------------------------------
create or replace function public.find_user_by_no(p_no text)
returns table (user_no text, display_name text)
language sql
stable
security definer
set search_path = public
as $$
  select p.user_no, p.display_name
  from public.profiles p
  where p.user_no = upper(trim(p_no))
    and p.deleted_at is null
  limit 1;
$$;

grant execute on function public.find_user_by_no(text) to authenticated;

-- ---------------------------------------------------------------------------
-- 10. RLS
-- ---------------------------------------------------------------------------
alter table public.hoods enable row level security;
alter table public.profiles enable row level security;
alter table public.hood_members enable row level security;
alter table public.posts enable row level security;
alter table public.comments enable row level security;
alter table public.reports enable row level security;
alter table public.businesses enable row level security;
alter table public.business_members enable row level security;
alter table public.modules enable row level security;
alter table public.business_modules enable row level security;
alter table public.groups enable row level security;
alter table public.group_members enable row level security;
alter table public.events enable row level security;
alter table public.event_rsvps enable row level security;
alter table public.appointments enable row level security;
alter table public.notifications enable row level security;
alter table public.audit_logs enable row level security;
alter table public.moderation_actions enable row level security;

-- Hoods herkese açık okunabilir; yazma yalnızca servis/admin.
drop policy if exists hoods_read on public.hoods;
create policy hoods_read on public.hoods for select using (status = 'active');

-- Profil: kullanıcı kendi profilini okur/günceller.
drop policy if exists profiles_self_read on public.profiles;
create policy profiles_self_read on public.profiles for select to authenticated
using (id = auth.uid() or deleted_at is null and public.is_hood_member(active_hood_id));

drop policy if exists profiles_self_update on public.profiles;
create policy profiles_self_update on public.profiles for update to authenticated
using (id = auth.uid()) with check (id = auth.uid());

-- Üyelik: kendi üyeliğini görür, seçtiği mahalleye üye olur.
drop policy if exists hood_members_read on public.hood_members;
create policy hood_members_read on public.hood_members for select to authenticated
using (profile_id = auth.uid() or public.is_hood_member(hood_id));

drop policy if exists hood_members_insert on public.hood_members;
create policy hood_members_insert on public.hood_members for insert to authenticated
with check (profile_id = auth.uid());

drop policy if exists hood_members_update on public.hood_members;
create policy hood_members_update on public.hood_members for update to authenticated
using (profile_id = auth.uid()) with check (profile_id = auth.uid());

-- Gönderi: aynı mahalle üyeleri okur; yazar kendi gönderisini yazar.
drop policy if exists posts_read on public.posts;
create policy posts_read on public.posts for select to authenticated
using (status = 'published' and public.is_hood_member(hood_id));

drop policy if exists posts_insert on public.posts;
create policy posts_insert on public.posts for insert to authenticated
with check (author_id = auth.uid() and public.is_hood_member(hood_id));

drop policy if exists posts_update on public.posts;
create policy posts_update on public.posts for update to authenticated
using (author_id = auth.uid()) with check (author_id = auth.uid());

drop policy if exists posts_delete on public.posts;
create policy posts_delete on public.posts for delete to authenticated
using (author_id = auth.uid());

-- Yorum: gönderiyi okuyabilen yorumu okur; yazar ekler.
drop policy if exists comments_read on public.comments;
create policy comments_read on public.comments for select to authenticated
using (
  status = 'published' and exists (
    select 1 from public.posts p
    where p.id = comments.post_id and p.status = 'published'
      and public.is_hood_member(p.hood_id)
  )
);

drop policy if exists comments_insert on public.comments;
create policy comments_insert on public.comments for insert to authenticated
with check (
  author_id = auth.uid() and exists (
    select 1 from public.posts p
    where p.id = comments.post_id and p.status = 'published'
      and public.is_hood_member(p.hood_id)
  )
);

drop policy if exists comments_update on public.comments;
create policy comments_update on public.comments for update to authenticated
using (author_id = auth.uid()) with check (author_id = auth.uid());

-- Şikâyet: kendi şikâyetini görür, yeni şikâyet açar.
drop policy if exists reports_insert on public.reports;
create policy reports_insert on public.reports for insert to authenticated
with check (reporter_id = auth.uid());

drop policy if exists reports_self_read on public.reports;
create policy reports_self_read on public.reports for select to authenticated
using (reporter_id = auth.uid());

-- İşletmeler: doğrulanmış/aktif işletmeler herkese açık; sahibi günceller.
drop policy if exists businesses_read on public.businesses;
create policy businesses_read on public.businesses for select to authenticated
using (status = 'active' or public.is_business_manager(id));

drop policy if exists businesses_update on public.businesses;
create policy businesses_update on public.businesses for update to authenticated
using (public.is_business_manager(id)) with check (public.is_business_manager(id));

-- İşletme yöneticileri: kendi kaydını veya yönettiği işletmenin kayıtlarını görür.
drop policy if exists business_members_read on public.business_members;
create policy business_members_read on public.business_members for select to authenticated
using (profile_id = auth.uid() or public.is_business_manager(business_id));

drop policy if exists business_members_update on public.business_members;
create policy business_members_update on public.business_members for update to authenticated
using (profile_id = auth.uid() or public.is_business_manager(business_id))
with check (profile_id = auth.uid() or public.is_business_manager(business_id));

-- Modüller herkese açık; işletme modülünü yöneticisi açar/kapatır.
drop policy if exists modules_read on public.modules;
create policy modules_read on public.modules for select using (true);

drop policy if exists business_modules_read on public.business_modules;
create policy business_modules_read on public.business_modules for select to authenticated
using (true);

drop policy if exists business_modules_write on public.business_modules;
create policy business_modules_write on public.business_modules for all to authenticated
using (public.is_business_manager(business_id))
with check (public.is_business_manager(business_id));

-- Gruplar: mahalle üyeleri görür; kurucu yönetir.
drop policy if exists groups_read on public.groups;
create policy groups_read on public.groups for select to authenticated
using (public.is_hood_member(hood_id) or owner_id = auth.uid());

drop policy if exists groups_insert on public.groups;
create policy groups_insert on public.groups for insert to authenticated
with check (owner_id = auth.uid() and public.is_hood_member(hood_id));

drop policy if exists groups_update on public.groups;
create policy groups_update on public.groups for update to authenticated
using (owner_id = auth.uid()) with check (owner_id = auth.uid());

drop policy if exists group_members_read on public.group_members;
create policy group_members_read on public.group_members for select to authenticated
using (
  profile_id = auth.uid() or exists (
    select 1 from public.groups g where g.id = group_members.group_id and g.owner_id = auth.uid()
  )
);

drop policy if exists group_members_insert on public.group_members;
create policy group_members_insert on public.group_members for insert to authenticated
with check (profile_id = auth.uid() or exists (
  select 1 from public.groups g where g.id = group_members.group_id and g.owner_id = auth.uid()
));

drop policy if exists group_members_update on public.group_members;
create policy group_members_update on public.group_members for update to authenticated
using (profile_id = auth.uid() or exists (
  select 1 from public.groups g where g.id = group_members.group_id and g.owner_id = auth.uid()
)) with check (profile_id = auth.uid() or exists (
  select 1 from public.groups g where g.id = group_members.group_id and g.owner_id = auth.uid()
));

-- Etkinlikler: mahalle üyeleri görür; ev sahibi yönetir.
drop policy if exists events_read on public.events;
create policy events_read on public.events for select to authenticated
using (status = 'published' and public.is_hood_member(hood_id));

drop policy if exists events_insert on public.events;
create policy events_insert on public.events for insert to authenticated
with check (host_id = auth.uid() and public.is_hood_member(hood_id));

drop policy if exists events_update on public.events;
create policy events_update on public.events for update to authenticated
using (host_id = auth.uid()) with check (host_id = auth.uid());

drop policy if exists event_rsvps_read on public.event_rsvps;
create policy event_rsvps_read on public.event_rsvps for select to authenticated
using (profile_id = auth.uid());

drop policy if exists event_rsvps_write on public.event_rsvps;
create policy event_rsvps_write on public.event_rsvps for all to authenticated
using (profile_id = auth.uid()) with check (profile_id = auth.uid());

-- Randevu: müşteri kendi randevusunu, işletme yöneticisi işletmesinin randevularını görür.
drop policy if exists appointments_read on public.appointments;
create policy appointments_read on public.appointments for select to authenticated
using (customer_id = auth.uid() or public.is_business_manager(business_id));

drop policy if exists appointments_insert on public.appointments;
create policy appointments_insert on public.appointments for insert to authenticated
with check (customer_id = auth.uid());

drop policy if exists appointments_update on public.appointments;
create policy appointments_update on public.appointments for update to authenticated
using (customer_id = auth.uid() or public.is_business_manager(business_id))
with check (customer_id = auth.uid() or public.is_business_manager(business_id));

-- Bildirimler yalnızca kendi bildirimleri.
drop policy if exists notifications_self on public.notifications;
create policy notifications_self on public.notifications for all to authenticated
using (profile_id = auth.uid()) with check (profile_id = auth.uid());

-- Audit ve moderasyon yalnızca service role (policy yok = RLS ile kapalı).

-- ---------------------------------------------------------------------------
-- 11. Başlangıç modül kataloğu (ücretsiz)
-- ---------------------------------------------------------------------------
insert into public.modules (id, name, description, status, free) values
  ('randevu', 'Randevu yönetimi', 'Hizmet, personel, gün ve saat seçimi', 'active', true),
  ('durum', 'Durum takibi', 'İş emri kodu ile durum sorgulama', 'active', true),
  ('sayfa', 'Tek sayfa web sitesi', 'İşletme vitrini', 'active', true),
  ('sira', 'Kuyruk / sıra', 'Sıra numarası ve tahmini bekleme', 'active', true),
  ('sadakat', 'Sadakat kartı', 'Damga kartı ve ikram', 'active', true),
  ('etkinlik', 'Etkinlik', 'İşletme etkinliği', 'active', true),
  ('ekip', 'Personel yönetimi', 'Personel ekleme ve rol verme', 'active', true),
  ('vardiya', 'Personel & vardiya', 'Haftalık vardiya planı', 'active', true),
  ('atama', 'İş atama & takip', 'Görev verme ve durum güncelleme', 'active', true),
  ('mesai', 'Mesai & izin', 'İzin talebi ve onayı', 'active', true),
  ('analitik', 'Analitik', 'İşletme metrikleri', 'active', true),
  ('talepler', 'Talep panosu', 'Mahalle talepleri', 'active', true)
on conflict (id) do nothing;

commit;
