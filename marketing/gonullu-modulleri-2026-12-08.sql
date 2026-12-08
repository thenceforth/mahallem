-- Gönüllü grup modülleri (2026-12-08)
-- Türler: gonullu (Mahalle gönüllüleri), yardim (Yaşlılara yardım ekibi), afet (Afet ve deprem toplanma ekibi)
-- Kurumlar doğrudan açar. Sakin açmak isterse başvurusu kurumun onayına gider; onaylanınca grup kurumun çatısı
-- altında açılır, başvuran sakin grubun kurucusu/yöneticisi olur.

------------------------------------------------------------------
-- Yetki yardımcıları
------------------------------------------------------------------
-- Kurum grubunda: kurum sahibi veya "grup açma izni" olan personel grubu yönetir.
create or replace function public.is_group_manager(p_group_id uuid)
returns boolean language sql stable security definer set search_path to 'public' as $f$
  select exists (
    select 1 from public.groups g
    where g.id = p_group_id and g.owner_id = auth.uid() and g.deleted_at is null
  ) or exists (
    select 1 from public.group_members gm
    join public.groups g on g.id = gm.group_id
    where gm.group_id = p_group_id and gm.profile_id = auth.uid() and gm.status = 'active'
      and gm.role in ('kurucu', 'yonetici') and g.deleted_at is null
  ) or exists (
    select 1 from public.groups g join public.institutions i on i.id = g.institution_id
    where g.id = p_group_id and g.deleted_at is null
      and (i.owner_id = auth.uid() or exists (select 1 from public.institution_members m
           where m.institution_id = i.id and m.profile_id = auth.uid() and m.status = 'active' and m.can_create_groups))
  );
$f$;

create or replace function public.team_is_member(p_group uuid)
returns boolean language sql stable security definer set search_path to 'public' as $f$
  select public.is_group_member(p_group) or public.is_group_manager(p_group);
$f$;

create or replace function public.team_name(p_group uuid, p_profile uuid)
returns text language sql stable security definer set search_path to 'public' as $f$
  select case when p_profile = auth.uid() or public.is_group_manager(p_group) then p.display_name
              else public.mask_public_name(p.display_name) end
  from public.profiles p where p.id = p_profile;
$f$;

create or replace function public.team_group_kind(p_group uuid)
returns text language sql stable security definer set search_path to 'public' as $f$
  select kind from public.groups where id = p_group and deleted_at is null;
$f$;

-- Grup üyelerine bildirim (yöneticiler kurum paneline yönlenir)
create or replace function public.team_notify_members(p_group uuid, p_title text, p_body text, p_only_managers boolean default false)
returns void language plpgsql security definer set search_path to 'public' as $f$
begin
  perform set_config('mh.notif_group', p_group::text, true);
  insert into public.notifications (profile_id, kind, title, body, link_view)
  select distinct x.pid, 'group_activity', left(p_title, 140), left(p_body, 300), 'groups' from (
    select gm.profile_id pid from public.group_members gm
    where gm.group_id = p_group and gm.status = 'active'
      and (not p_only_managers or gm.role in ('kurucu','yonetici'))
    union
    select g.owner_id from public.groups g where g.id = p_group
  ) x
  join public.profiles p on p.id = x.pid and p.deleted_at is null
  where x.pid is distinct from auth.uid();
end $f$;

------------------------------------------------------------------
-- Grup türleri ve başvuru
------------------------------------------------------------------
create table if not exists public.group_requests (
  id uuid primary key default gen_random_uuid(),
  institution_id uuid not null references public.institutions(id) on delete cascade,
  requester_id uuid not null references public.profiles(id) on delete cascade,
  hood_id bigint,
  name text not null,
  description text,
  kind text not null check (kind in ('gonullu','yardim','afet')),
  status text not null default 'pending' check (status in ('pending','approved','rejected','cancelled')),
  note text,
  group_id uuid references public.groups(id) on delete set null,
  created_at timestamptz not null default now(),
  decided_at timestamptz,
  decided_by uuid
);
alter table public.group_requests enable row level security;
revoke all on public.group_requests from anon, authenticated;

create or replace function public.team_kind_ok(p_kind text)
returns boolean language sql immutable as $f$ select p_kind in ('gonullu','yardim','afet') $f$;

-- Sakinin başvurabileceği kurumlar: mahallesinin muhtarlığı ve bağlı belediye
create or replace function public.team_request_institutions()
returns table(id uuid, name text, kind text)
language sql stable security definer set search_path to 'public' as $f$
  select i.id, i.name, i.kind
  from public.profiles p join public.hoods h on h.id = p.active_hood_id
  join public.institutions i on i.status = 'active' and i.verified = true
   and ((i.kind = 'muhtar' and i.hood_id = h.id)
     or (i.kind = 'belediye' and i.il = h.il and (i.ilce is null or i.ilce = h.ilce)))
  where p.id = auth.uid()
  order by case i.kind when 'muhtar' then 0 else 1 end, i.name;
$f$;

create or replace function public.group_request_create(p_institution_id uuid, p_name text, p_description text, p_kind text)
returns uuid language plpgsql security definer set search_path to 'public' as $f$
declare v_id uuid; v_hood bigint; v_name text := trim(coalesce(p_name,'')); v_inst text; v_who text;
begin
  if auth.uid() is null then raise exception 'Giriş gerekli.'; end if;
  if not public.has_current_age_and_consent() then raise exception 'Devam etmek için KVKK ve kullanım koşulları onayı gerekli.'; end if;
  if not public.team_kind_ok(p_kind) then raise exception 'Bu grup türü için başvuru yapılamaz.'; end if;
  if char_length(v_name) < 2 or char_length(v_name) > 120 then raise exception 'Grup adı 2–120 karakter olmalı.'; end if;
  if not exists (select 1 from public.team_request_institutions() t where t.id = p_institution_id) then
    raise exception 'Bu kuruma başvuru yapamazsın. Mahallenin muhtarlığını veya belediyeni seç.';
  end if;
  if (select count(*) from public.group_requests where requester_id = auth.uid() and status = 'pending') >= 3 then
    raise exception 'Aynı anda en fazla 3 bekleyen başvurun olabilir.';
  end if;
  select active_hood_id, public.mask_public_name(display_name) into v_hood, v_who from public.profiles where id = auth.uid();
  insert into public.group_requests (institution_id, requester_id, hood_id, name, description, kind)
  values (p_institution_id, auth.uid(), v_hood, v_name, nullif(left(trim(coalesce(p_description,'')),500),''), p_kind)
  returning id into v_id;
  select name into v_inst from public.institutions where id = p_institution_id;
  insert into public.notifications (profile_id, kind, title, body, link_view, context)
  select x.pid, 'group_activity', 'Yeni grup başvurusu: ' || left(v_name, 100),
         coalesce(v_who, 'Bir sakin') || ', ' || v_inst || ' onayıyla “' || v_name || '” grubunu açmak istiyor.', 'groups', 'inst:' || p_institution_id
  from (
    select i.owner_id pid from public.institutions i where i.id = p_institution_id
    union
    select m.profile_id from public.institution_members m where m.institution_id = p_institution_id and m.status = 'active' and m.can_create_groups
  ) x;
  return v_id;
end $f$;

create or replace function public.my_group_requests()
returns table(id uuid, name text, kind text, status text, note text, institution_name text, created_at timestamptz, group_id uuid)
language sql stable security definer set search_path to 'public' as $f$
  select r.id, r.name, r.kind, r.status, r.note, i.name, r.created_at, r.group_id
  from public.group_requests r join public.institutions i on i.id = r.institution_id
  where r.requester_id = auth.uid() and (r.status = 'pending' or r.decided_at > now() - interval '30 days')
  order by r.created_at desc;
$f$;

create or replace function public.group_request_cancel(p_id uuid)
returns void language plpgsql security definer set search_path to 'public' as $f$
begin
  update public.group_requests set status = 'cancelled', decided_at = now() where id = p_id and requester_id = auth.uid() and status = 'pending';
  if not found then raise exception 'Bekleyen başvuru bulunamadı.'; end if;
end $f$;

create or replace function public.team_inst_can_groups(p_inst uuid)
returns boolean language sql stable security definer set search_path to 'public' as $f$
  select exists (select 1 from public.institutions i where i.id = p_inst and i.status = 'active'
    and (i.owner_id = auth.uid() or exists (select 1 from public.institution_members m
         where m.institution_id = i.id and m.profile_id = auth.uid() and m.status = 'active' and m.can_create_groups)));
$f$;

create or replace function public.group_requests_for_institution(p_institution_id uuid)
returns table(id uuid, name text, description text, kind text, requester text, requester_no text, hood_name text, created_at timestamptz)
language plpgsql stable security definer set search_path to 'public' as $f$
begin
  if not public.team_inst_can_groups(p_institution_id) then raise exception 'Grup başvurularını görmek için grup açma iznin olmalı.'; end if;
  return query
    select r.id, r.name, r.description, r.kind, p.display_name, p.user_no, h.name, r.created_at
    from public.group_requests r join public.profiles p on p.id = r.requester_id
    left join public.hoods h on h.id = r.hood_id
    where r.institution_id = p_institution_id and r.status = 'pending'
    order by r.created_at;
end $f$;

create or replace function public.group_request_decide(p_id uuid, p_approve boolean, p_note text default null)
returns uuid language plpgsql security definer set search_path to 'public' as $f$
declare r record; v_group uuid; v_inst text;
begin
  select * into r from public.group_requests where id = p_id and status = 'pending';
  if r.id is null then raise exception 'Bekleyen başvuru bulunamadı.'; end if;
  if not public.team_inst_can_groups(r.institution_id) then raise exception 'Bu başvuruyu yanıtlama yetkin yok.'; end if;
  select name into v_inst from public.institutions where id = r.institution_id;
  if coalesce(p_approve, false) then
    insert into public.groups (hood_id, owner_id, name, description, kind, visibility, institution_id)
    values (coalesce(r.hood_id, (select i2.hood_id from public.institutions i2 where i2.id = r.institution_id)), r.requester_id, r.name, r.description, r.kind, 'invite', r.institution_id)
    returning id into v_group;
    insert into public.group_members (group_id, profile_id, role, status) values (v_group, r.requester_id, 'kurucu', 'active')
    on conflict (group_id, profile_id) do update set role = 'kurucu', status = 'active';
    update public.group_requests set status = 'approved', group_id = v_group, decided_at = now(), decided_by = auth.uid(),
      note = nullif(left(trim(coalesce(p_note,'')),300),'') where id = p_id;
    insert into public.notifications (profile_id, kind, title, body, link_view, context)
    values (r.requester_id, 'group_activity', 'Grup başvurun onaylandı', '“' || r.name || '” grubu ' || v_inst || ' çatısı altında açıldı. Grubun yöneticisi sensin.', 'groups', 'resident');
  else
    update public.group_requests set status = 'rejected', decided_at = now(), decided_by = auth.uid(),
      note = nullif(left(trim(coalesce(p_note,'')),300),'') where id = p_id;
    insert into public.notifications (profile_id, kind, title, body, link_view, context)
    values (r.requester_id, 'group_activity', 'Grup başvurun onaylanmadı',
      '“' || r.name || '” için ' || v_inst || ' başvurunu onaylamadı.' || coalesce(' Not: ' || nullif(trim(coalesce(p_note,'')),''), ''), 'groups', 'resident');
  end if;
  return v_group;
end $f$;

------------------------------------------------------------------
-- Mahalle gönüllüleri
------------------------------------------------------------------
create table if not exists public.vol_tasks (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups(id) on delete cascade,
  title text not null, description text, starts_at timestamptz, place text,
  capacity int check (capacity is null or capacity between 1 and 500),
  status text not null default 'open' check (status in ('open','closed','done','cancelled')),
  created_by uuid, created_at timestamptz not null default now()
);
create table if not exists public.vol_signups (
  task_id uuid not null references public.vol_tasks(id) on delete cascade,
  profile_id uuid not null references public.profiles(id) on delete cascade,
  hours numeric(5,1) check (hours is null or hours between 0 and 48),
  created_at timestamptz not null default now(),
  primary key (task_id, profile_id)
);
create table if not exists public.vol_skills (
  group_id uuid not null references public.groups(id) on delete cascade,
  profile_id uuid not null references public.profiles(id) on delete cascade,
  skills text not null, updated_at timestamptz not null default now(),
  primary key (group_id, profile_id)
);

------------------------------------------------------------------
-- Yaşlılara yardım ekibi
------------------------------------------------------------------
create table if not exists public.help_requests (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups(id) on delete cascade,
  category text not null check (category in ('market','ilac','eslik','arama','diger')),
  street text not null, detail text,
  status text not null default 'acik' check (status in ('acik','ustlenildi','yapildi','onaylandi','iptal')),
  assigned_to uuid references public.profiles(id) on delete set null,
  created_by uuid, created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table if not exists public.help_visits (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups(id) on delete cascade,
  title text not null, weekday int not null check (weekday between 1 and 7), at_time text,
  street text, assigned_to uuid references public.profiles(id) on delete set null, note text,
  created_at timestamptz not null default now()
);

------------------------------------------------------------------
-- Afet ve deprem toplanma ekibi
------------------------------------------------------------------
create table if not exists public.afet_checks (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups(id) on delete cascade,
  title text not null, created_by uuid, created_at timestamptz not null default now(), closed_at timestamptz
);
create table if not exists public.afet_answers (
  check_id uuid not null references public.afet_checks(id) on delete cascade,
  profile_id uuid not null references public.profiles(id) on delete cascade,
  status text not null check (status in ('guvende','yardim')), note text,
  answered_at timestamptz not null default now(),
  primary key (check_id, profile_id)
);
create table if not exists public.afet_area (
  group_id uuid primary key references public.groups(id) on delete cascade,
  name text, map_url text, note text, updated_at timestamptz not null default now()
);
create table if not exists public.afet_roles (
  group_id uuid not null references public.groups(id) on delete cascade,
  profile_id uuid not null references public.profiles(id) on delete cascade,
  role text not null check (role in ('sorumlu','ilk_yardim','arama_kurtarma','lojistik','iletisim')),
  primary key (group_id, profile_id)
);
create table if not exists public.afet_supplies (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups(id) on delete cascade,
  item text not null, qty int not null default 1 check (qty between 0 and 100000), location text, note text,
  updated_at timestamptz not null default now()
);
create table if not exists public.afet_drills (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups(id) on delete cascade,
  drill_date date not null, participants int check (participants is null or participants between 0 and 100000), note text,
  created_at timestamptz not null default now()
);

do $$
declare t text;
begin
  foreach t in array array['vol_tasks','vol_signups','vol_skills','help_requests','help_visits','afet_checks','afet_answers','afet_area','afet_roles','afet_supplies','afet_drills'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
  end loop;
end $$;

------------------------------------------------------------------
-- Ortak: grup paneli verisi
------------------------------------------------------------------
create or replace function public.team_overview(p_group_id uuid)
returns jsonb language plpgsql stable security definer set search_path to 'public' as $f$
declare v_kind text := public.team_group_kind(p_group_id); v_mgr boolean; v_uid uuid := auth.uid(); v jsonb; v_check uuid;
begin
  if v_uid is null then raise exception 'Giriş gerekli.'; end if;
  if not public.team_kind_ok(v_kind) then raise exception 'Bu grup için ekip paneli yok.'; end if;
  if not public.team_is_member(p_group_id) then raise exception 'Ekip panelini yalnızca grup üyeleri görebilir.'; end if;
  v_mgr := public.is_group_manager(p_group_id);
  v := jsonb_build_object('kind', v_kind, 'can_manage', v_mgr,
    'members', case when v_mgr then (select coalesce(jsonb_agg(jsonb_build_object('id', gm.profile_id, 'name', p.display_name) order by p.display_name), '[]'::jsonb)
                 from public.group_members gm join public.profiles p on p.id = gm.profile_id and p.deleted_at is null
                 where gm.group_id = p_group_id and gm.status = 'active') else '[]'::jsonb end);

  if v_kind = 'gonullu' then
    v := v || jsonb_build_object(
      'tasks', (select coalesce(jsonb_agg(x order by x.sort_at), '[]'::jsonb) from (
        select t.id, t.title, t.description, t.starts_at, t.place, t.capacity, t.status,
          coalesce(t.starts_at, t.created_at) as sort_at,
          (select count(*) from public.vol_signups s where s.task_id = t.id) as signed,
          exists (select 1 from public.vol_signups s where s.task_id = t.id and s.profile_id = v_uid) as mine,
          case when v_mgr then (select coalesce(jsonb_agg(jsonb_build_object('id', s.profile_id, 'name', public.team_name(p_group_id, s.profile_id), 'hours', s.hours) order by s.created_at), '[]'::jsonb)
            from public.vol_signups s where s.task_id = t.id) end as people
        from public.vol_tasks t where t.group_id = p_group_id
          and (t.status in ('open','closed') or t.created_at > now() - interval '60 days')) x),
      'my_hours', (select coalesce(sum(s.hours), 0) from public.vol_signups s join public.vol_tasks t on t.id = s.task_id where t.group_id = p_group_id and s.profile_id = v_uid),
      'hours', case when v_mgr then (select coalesce(jsonb_agg(jsonb_build_object('name', public.team_name(p_group_id, y.pid), 'hours', y.h, 'tasks', y.n) order by y.h desc), '[]'::jsonb) from (
          select s.profile_id pid, sum(coalesce(s.hours,0)) h, count(*) n from public.vol_signups s join public.vol_tasks t on t.id = s.task_id
          where t.group_id = p_group_id and t.status = 'done' group by s.profile_id) y) end,
      'my_skills', (select skills from public.vol_skills where group_id = p_group_id and profile_id = v_uid),
      'skills', case when v_mgr then (select coalesce(jsonb_agg(jsonb_build_object('name', public.team_name(p_group_id, k.profile_id), 'skills', k.skills) order by k.updated_at desc), '[]'::jsonb)
          from public.vol_skills k where k.group_id = p_group_id) end);

  elsif v_kind = 'yardim' then
    v := v || jsonb_build_object(
      'requests', (select coalesce(jsonb_agg(x order by x.ord, x.created_at desc), '[]'::jsonb) from (
        select r.id, r.category, r.street, r.status, r.created_at,
          case when v_mgr or r.assigned_to = v_uid then r.detail end as detail,
          (r.assigned_to = v_uid) as mine,
          case when r.assigned_to is not null then public.team_name(p_group_id, r.assigned_to) end as assigned_name,
          case r.status when 'acik' then 0 when 'ustlenildi' then 1 when 'yapildi' then 2 else 3 end as ord
        from public.help_requests r where r.group_id = p_group_id
          and (r.status in ('acik','ustlenildi','yapildi') or r.updated_at > now() - interval '30 days')) x),
      'visits', (select coalesce(jsonb_agg(jsonb_build_object('id', h.id, 'title', h.title, 'weekday', h.weekday, 'at_time', h.at_time, 'street', h.street,
          'note', case when v_mgr or h.assigned_to = v_uid then h.note end, 'mine', h.assigned_to = v_uid,
          'assigned_name', case when h.assigned_to is not null then public.team_name(p_group_id, h.assigned_to) end) order by h.weekday, h.at_time), '[]'::jsonb)
        from public.help_visits h where h.group_id = p_group_id));

  elsif v_kind = 'afet' then
    select id into v_check from public.afet_checks where group_id = p_group_id order by created_at desc limit 1;
    v := v || jsonb_build_object(
      'check', (select jsonb_build_object('id', c.id, 'title', c.title, 'created_at', c.created_at, 'closed', c.closed_at is not null,
          'safe', (select count(*) from public.afet_answers a where a.check_id = c.id and a.status = 'guvende'),
          'help', (select count(*) from public.afet_answers a where a.check_id = c.id and a.status = 'yardim'),
          'total', (select count(*) from public.group_members gm where gm.group_id = p_group_id and gm.status = 'active'),
          'mine', (select a.status from public.afet_answers a where a.check_id = c.id and a.profile_id = v_uid),
          'answers', case when v_mgr then (select coalesce(jsonb_agg(jsonb_build_object('name', public.team_name(p_group_id, a.profile_id), 'status', a.status, 'note', a.note, 'at', a.answered_at) order by a.status desc, a.answered_at), '[]'::jsonb)
            from public.afet_answers a where a.check_id = c.id) end,
          'waiting', case when v_mgr then (select coalesce(jsonb_agg(public.team_name(p_group_id, gm.profile_id)), '[]'::jsonb) from public.group_members gm
            where gm.group_id = p_group_id and gm.status = 'active' and not exists (select 1 from public.afet_answers a where a.check_id = c.id and a.profile_id = gm.profile_id)) end)
        from public.afet_checks c where c.id = v_check),
      'area', (select jsonb_build_object('name', a.name, 'map_url', a.map_url, 'note', a.note) from public.afet_area a where a.group_id = p_group_id),
      'roles', (select coalesce(jsonb_agg(jsonb_build_object('id', r.profile_id, 'name', public.team_name(p_group_id, r.profile_id), 'role', r.role) order by r.role), '[]'::jsonb)
        from public.afet_roles r where r.group_id = p_group_id),
      'supplies', (select coalesce(jsonb_agg(jsonb_build_object('id', s.id, 'item', s.item, 'qty', s.qty, 'location', s.location, 'note', s.note) order by s.item), '[]'::jsonb)
        from public.afet_supplies s where s.group_id = p_group_id),
      'drills', (select coalesce(jsonb_agg(jsonb_build_object('id', d.id, 'date', d.drill_date, 'participants', d.participants, 'note', d.note) order by d.drill_date desc), '[]'::jsonb)
        from (select * from public.afet_drills where group_id = p_group_id order by drill_date desc limit 20) d));
  end if;
  return v;
end $f$;

------------------------------------------------------------------
-- Gönüllü işlemleri
------------------------------------------------------------------
create or replace function public.team_vol_task_save(p_group_id uuid, p_title text, p_description text, p_starts_at timestamptz, p_place text, p_capacity int)
returns uuid language plpgsql security definer set search_path to 'public' as $f$
declare v_id uuid; v_t text := trim(coalesce(p_title,''));
begin
  if public.team_group_kind(p_group_id) <> 'gonullu' or not public.is_group_manager(p_group_id) then raise exception 'Görev eklemek için grup yöneticisi olmalısın.'; end if;
  if char_length(v_t) < 2 then raise exception 'Görev başlığı gerekli.'; end if;
  insert into public.vol_tasks (group_id, title, description, starts_at, place, capacity, created_by)
  values (p_group_id, left(v_t,140), nullif(left(trim(coalesce(p_description,'')),1000),''), p_starts_at, nullif(left(trim(coalesce(p_place,'')),140),''),
          case when p_capacity > 0 then p_capacity end, auth.uid())
  returning id into v_id;
  perform public.team_notify_members(p_group_id, 'Yeni gönüllü görevi: ' || left(v_t,100), 'Katılmak için grubun ekip panelinde “Ben varım” de.');
  return v_id;
end $f$;

create or replace function public.team_vol_task_status(p_task_id uuid, p_status text)
returns void language plpgsql security definer set search_path to 'public' as $f$
declare v_g uuid;
begin
  select group_id into v_g from public.vol_tasks where id = p_task_id;
  if v_g is null or not public.is_group_manager(v_g) then raise exception 'Bu görevi yönetme yetkin yok.'; end if;
  if p_status not in ('open','closed','done','cancelled') then raise exception 'Geçersiz durum.'; end if;
  update public.vol_tasks set status = p_status where id = p_task_id;
end $f$;

create or replace function public.team_vol_signup(p_task_id uuid, p_join boolean)
returns void language plpgsql security definer set search_path to 'public' as $f$
declare t record; v_n int;
begin
  select * into t from public.vol_tasks where id = p_task_id;
  if t.id is null or not public.team_is_member(t.group_id) then raise exception 'Görev bulunamadı.'; end if;
  if coalesce(p_join, false) then
    if t.status <> 'open' then raise exception 'Bu göreve katılım kapalı.'; end if;
    select count(*) into v_n from public.vol_signups where task_id = p_task_id;
    if t.capacity is not null and v_n >= t.capacity then raise exception 'Görevin kontenjanı doldu.'; end if;
    insert into public.vol_signups (task_id, profile_id) values (p_task_id, auth.uid()) on conflict do nothing;
    if t.capacity is not null and v_n + 1 >= t.capacity then update public.vol_tasks set status = 'closed' where id = p_task_id and status = 'open'; end if;
  else
    if t.status = 'done' then raise exception 'Tamamlanan görevden ayrılamazsın.'; end if;
    delete from public.vol_signups where task_id = p_task_id and profile_id = auth.uid();
    if t.status = 'closed' and t.capacity is not null then update public.vol_tasks set status = 'open' where id = p_task_id; end if;
  end if;
end $f$;

create or replace function public.team_vol_hours(p_task_id uuid, p_profile_id uuid, p_hours numeric)
returns void language plpgsql security definer set search_path to 'public' as $f$
declare v_g uuid;
begin
  select group_id into v_g from public.vol_tasks where id = p_task_id;
  if v_g is null or not public.is_group_manager(v_g) then raise exception 'Saat girmek için grup yöneticisi olmalısın.'; end if;
  update public.vol_signups set hours = case when p_hours is null or p_hours <= 0 then null else least(p_hours, 48) end
  where task_id = p_task_id and profile_id = p_profile_id;
  if not found then raise exception 'Bu kişi göreve kayıtlı değil.'; end if;
end $f$;

create or replace function public.team_vol_skill(p_group_id uuid, p_skills text)
returns void language plpgsql security definer set search_path to 'public' as $f$
declare v text := nullif(left(trim(coalesce(p_skills,'')),300),'');
begin
  if public.team_group_kind(p_group_id) <> 'gonullu' or not public.team_is_member(p_group_id) then raise exception 'Grup üyesi olmalısın.'; end if;
  if v is null then delete from public.vol_skills where group_id = p_group_id and profile_id = auth.uid();
  else insert into public.vol_skills (group_id, profile_id, skills) values (p_group_id, auth.uid(), v)
       on conflict (group_id, profile_id) do update set skills = excluded.skills, updated_at = now();
  end if;
end $f$;

------------------------------------------------------------------
-- Yardım işlemleri
------------------------------------------------------------------
create or replace function public.team_help_add(p_group_id uuid, p_category text, p_street text, p_detail text)
returns uuid language plpgsql security definer set search_path to 'public' as $f$
declare v_id uuid; v_s text := trim(coalesce(p_street,''));
begin
  if public.team_group_kind(p_group_id) <> 'yardim' or not public.is_group_manager(p_group_id) then raise exception 'İhtiyaç kaydını grup yöneticisi ekler.'; end if;
  if p_category not in ('market','ilac','eslik','arama','diger') then raise exception 'Geçersiz tür.'; end if;
  if char_length(v_s) < 2 then raise exception 'Sokak veya bölge gerekli (açık adres yazma).'; end if;
  insert into public.help_requests (group_id, category, street, detail, created_by)
  values (p_group_id, p_category, left(v_s,120), nullif(left(trim(coalesce(p_detail,'')),500),''), auth.uid()) returning id into v_id;
  perform public.team_notify_members(p_group_id, 'Yeni yardım ihtiyacı · ' || left(v_s,60), 'Üstlenebilecek bir gönüllü aranıyor. Ekip panelinden bakabilirsin.');
  return v_id;
end $f$;

create or replace function public.team_help_action(p_id uuid, p_action text)
returns void language plpgsql security definer set search_path to 'public' as $f$
declare r record; v_mgr boolean;
begin
  select * into r from public.help_requests where id = p_id;
  if r.id is null or not public.team_is_member(r.group_id) then raise exception 'Kayıt bulunamadı.'; end if;
  v_mgr := public.is_group_manager(r.group_id);
  if p_action = 'take' then
    if r.status <> 'acik' then raise exception 'Bu ihtiyaç başka bir gönüllü tarafından üstlenildi.'; end if;
    update public.help_requests set status = 'ustlenildi', assigned_to = auth.uid(), updated_at = now() where id = p_id;
  elsif p_action = 'release' then
    if r.status <> 'ustlenildi' or (r.assigned_to is distinct from auth.uid() and not v_mgr) then raise exception 'Bu kaydı bırakamazsın.'; end if;
    update public.help_requests set status = 'acik', assigned_to = null, updated_at = now() where id = p_id;
  elsif p_action = 'done' then
    if r.status <> 'ustlenildi' or (r.assigned_to is distinct from auth.uid() and not v_mgr) then raise exception 'Yalnızca üstlenen gönüllü tamamlandı diyebilir.'; end if;
    update public.help_requests set status = 'yapildi', updated_at = now() where id = p_id;
    perform public.team_notify_members(r.group_id, 'Yardım tamamlandı · onay bekliyor', r.street || ' için yapılan yardımı onaylayabilirsin.', true);
  elsif p_action = 'approve' then
    if not v_mgr or r.status <> 'yapildi' then raise exception 'Onaylanacak kayıt yok.'; end if;
    update public.help_requests set status = 'onaylandi', updated_at = now() where id = p_id;
  elsif p_action = 'cancel' then
    if not v_mgr then raise exception 'Kaydı grup yöneticisi iptal edebilir.'; end if;
    update public.help_requests set status = 'iptal', updated_at = now() where id = p_id;
  else raise exception 'Geçersiz işlem.';
  end if;
end $f$;

create or replace function public.team_visit_save(p_group_id uuid, p_title text, p_weekday int, p_time text, p_street text, p_assigned_to uuid, p_note text)
returns uuid language plpgsql security definer set search_path to 'public' as $f$
declare v_id uuid;
begin
  if public.team_group_kind(p_group_id) <> 'yardim' or not public.is_group_manager(p_group_id) then raise exception 'Ziyaret planını grup yöneticisi ekler.'; end if;
  if char_length(trim(coalesce(p_title,''))) < 2 then raise exception 'Başlık gerekli.'; end if;
  if p_assigned_to is not null and not exists (select 1 from public.group_members where group_id = p_group_id and profile_id = p_assigned_to and status = 'active') then raise exception 'Seçilen kişi grup üyesi değil.'; end if;
  insert into public.help_visits (group_id, title, weekday, at_time, street, assigned_to, note)
  values (p_group_id, left(trim(p_title),120), p_weekday, nullif(left(trim(coalesce(p_time,'')),10),''), nullif(left(trim(coalesce(p_street,'')),120),''), p_assigned_to, nullif(left(trim(coalesce(p_note,'')),300),''))
  returning id into v_id;
  if p_assigned_to is not null and p_assigned_to <> auth.uid() then
    perform set_config('mh.notif_group', p_group_id::text, true);
    insert into public.notifications (profile_id, kind, title, body, link_view)
    values (p_assigned_to, 'group_activity', 'Sana düzenli ziyaret atandı', left(trim(p_title),120), 'groups');
  end if;
  return v_id;
end $f$;

create or replace function public.team_visit_remove(p_id uuid)
returns void language plpgsql security definer set search_path to 'public' as $f$
declare v_g uuid;
begin
  select group_id into v_g from public.help_visits where id = p_id;
  if v_g is null or not public.is_group_manager(v_g) then raise exception 'Bu kaydı silme yetkin yok.'; end if;
  delete from public.help_visits where id = p_id;
end $f$;

------------------------------------------------------------------
-- Afet işlemleri
------------------------------------------------------------------
create or replace function public.team_afet_check_start(p_group_id uuid, p_title text)
returns uuid language plpgsql security definer set search_path to 'public' as $f$
declare v_id uuid; v_t text := coalesce(nullif(trim(coalesce(p_title,'')),''), 'Güvendeyim yoklaması');
begin
  if public.team_group_kind(p_group_id) <> 'afet' or not public.is_group_manager(p_group_id) then raise exception 'Yoklamayı grup yöneticisi başlatır.'; end if;
  update public.afet_checks set closed_at = now() where group_id = p_group_id and closed_at is null;
  insert into public.afet_checks (group_id, title, created_by) values (p_group_id, left(v_t,120), auth.uid()) returning id into v_id;
  perform public.team_notify_members(p_group_id, 'Yoklama: ' || left(v_t,100), 'Güvende misin? Ekip panelinden “Güvendeyim” ya da “Yardım lazım” diye yanıtla.');
  return v_id;
end $f$;

create or replace function public.team_afet_check_close(p_id uuid)
returns void language plpgsql security definer set search_path to 'public' as $f$
declare v_g uuid;
begin
  select group_id into v_g from public.afet_checks where id = p_id;
  if v_g is null or not public.is_group_manager(v_g) then raise exception 'Yoklamayı grup yöneticisi kapatır.'; end if;
  update public.afet_checks set closed_at = now() where id = p_id and closed_at is null;
end $f$;

create or replace function public.team_afet_answer(p_check_id uuid, p_status text, p_note text)
returns void language plpgsql security definer set search_path to 'public' as $f$
declare c record; v_who text;
begin
  select * into c from public.afet_checks where id = p_check_id;
  if c.id is null or not public.team_is_member(c.group_id) then raise exception 'Yoklama bulunamadı.'; end if;
  if c.closed_at is not null then raise exception 'Bu yoklama kapandı.'; end if;
  if p_status not in ('guvende','yardim') then raise exception 'Geçersiz yanıt.'; end if;
  insert into public.afet_answers (check_id, profile_id, status, note) values (p_check_id, auth.uid(), p_status, nullif(left(trim(coalesce(p_note,'')),300),''))
  on conflict (check_id, profile_id) do update set status = excluded.status, note = excluded.note, answered_at = now();
  if p_status = 'yardim' then
    select public.mask_public_name(display_name) into v_who from public.profiles where id = auth.uid();
    perform public.team_notify_members(c.group_id, 'Yardım lazım: ' || coalesce(v_who, 'bir üye'), coalesce(nullif(trim(coalesce(p_note,'')),''), 'Yoklamada yardım istendi.'), true);
  end if;
end $f$;

create or replace function public.team_afet_area_save(p_group_id uuid, p_name text, p_map_url text, p_note text)
returns void language plpgsql security definer set search_path to 'public' as $f$
declare v_url text := nullif(trim(coalesce(p_map_url,'')),'');
begin
  if public.team_group_kind(p_group_id) <> 'afet' or not public.is_group_manager(p_group_id) then raise exception 'Toplanma alanını grup yöneticisi düzenler.'; end if;
  if v_url is not null and v_url !~* '^https://' then raise exception 'Harita bağlantısı https:// ile başlamalı.'; end if;
  insert into public.afet_area (group_id, name, map_url, note) values (p_group_id, nullif(left(trim(coalesce(p_name,'')),140),''), left(v_url,500), nullif(left(trim(coalesce(p_note,'')),500),''))
  on conflict (group_id) do update set name = excluded.name, map_url = excluded.map_url, note = excluded.note, updated_at = now();
end $f$;

create or replace function public.team_afet_role_set(p_group_id uuid, p_profile_id uuid, p_role text)
returns void language plpgsql security definer set search_path to 'public' as $f$
begin
  if public.team_group_kind(p_group_id) <> 'afet' or not public.is_group_manager(p_group_id) then raise exception 'Rolleri grup yöneticisi atar.'; end if;
  if nullif(p_role,'') is null then delete from public.afet_roles where group_id = p_group_id and profile_id = p_profile_id; return; end if;
  if p_role not in ('sorumlu','ilk_yardim','arama_kurtarma','lojistik','iletisim') then raise exception 'Geçersiz rol.'; end if;
  if not exists (select 1 from public.group_members where group_id = p_group_id and profile_id = p_profile_id and status = 'active') then raise exception 'Seçilen kişi grup üyesi değil.'; end if;
  insert into public.afet_roles (group_id, profile_id, role) values (p_group_id, p_profile_id, p_role)
  on conflict (group_id, profile_id) do update set role = excluded.role;
end $f$;

create or replace function public.team_afet_supply_save(p_group_id uuid, p_id uuid, p_item text, p_qty int, p_location text, p_note text)
returns uuid language plpgsql security definer set search_path to 'public' as $f$
declare v_id uuid := p_id;
begin
  if public.team_group_kind(p_group_id) <> 'afet' or not public.is_group_manager(p_group_id) then raise exception 'Malzeme listesini grup yöneticisi düzenler.'; end if;
  if char_length(trim(coalesce(p_item,''))) < 2 then raise exception 'Malzeme adı gerekli.'; end if;
  if v_id is null then
    insert into public.afet_supplies (group_id, item, qty, location, note) values (p_group_id, left(trim(p_item),100), greatest(coalesce(p_qty,1),0), nullif(left(trim(coalesce(p_location,'')),120),''), nullif(left(trim(coalesce(p_note,'')),300),''))
    returning id into v_id;
  else
    update public.afet_supplies set item = left(trim(p_item),100), qty = greatest(coalesce(p_qty,1),0), location = nullif(left(trim(coalesce(p_location,'')),120),''),
      note = nullif(left(trim(coalesce(p_note,'')),300),''), updated_at = now() where id = v_id and group_id = p_group_id;
    if not found then raise exception 'Malzeme bulunamadı.'; end if;
  end if;
  return v_id;
end $f$;

create or replace function public.team_afet_remove(p_kind text, p_id uuid)
returns void language plpgsql security definer set search_path to 'public' as $f$
declare v_g uuid;
begin
  if p_kind = 'supply' then select group_id into v_g from public.afet_supplies where id = p_id;
  elsif p_kind = 'drill' then select group_id into v_g from public.afet_drills where id = p_id;
  else raise exception 'Geçersiz tür.'; end if;
  if v_g is null or not public.is_group_manager(v_g) then raise exception 'Bu kaydı silme yetkin yok.'; end if;
  if p_kind = 'supply' then delete from public.afet_supplies where id = p_id; else delete from public.afet_drills where id = p_id; end if;
end $f$;

create or replace function public.team_afet_drill_add(p_group_id uuid, p_date date, p_participants int, p_note text)
returns uuid language plpgsql security definer set search_path to 'public' as $f$
declare v_id uuid;
begin
  if public.team_group_kind(p_group_id) <> 'afet' or not public.is_group_manager(p_group_id) then raise exception 'Tatbikat kaydını grup yöneticisi ekler.'; end if;
  if p_date is null then raise exception 'Tarih gerekli.'; end if;
  insert into public.afet_drills (group_id, drill_date, participants, note) values (p_group_id, p_date, p_participants, nullif(left(trim(coalesce(p_note,'')),500),''))
  returning id into v_id;
  return v_id;
end $f$;

------------------------------------------------------------------
-- Grup oluşturma: yeni türler yalnızca kurum adına; sakin başvurur
------------------------------------------------------------------
create temp table if not exists gm_res (fn text, durum text);
do $$
declare d text; d2 text;
begin
  d := pg_get_functiondef('public.create_context_group(text,uuid,text,text,text,text)'::regprocedure);
  d2 := replace(d, 'if v_group_kind not in (''topluluk'',''site'',''veli'',''okul'',''hobi'',''diger'') then v_group_kind := ''diger''; end if;',
    'if v_group_kind not in (''topluluk'',''site'',''veli'',''okul'',''hobi'',''diger'',''gonullu'',''yardim'',''afet'') then v_group_kind := ''diger''; end if;
  if public.team_kind_ok(v_group_kind) and v_kind <> ''institution'' then
    raise exception ''Gönüllü, yardım ve afet grupları kurum onayıyla açılır. Grup türünü seçip kuruma başvur.'';
  end if;');
  if d2 = d then raise exception 'create_context_group tür noktası bulunamadı'; end if;
  execute d2; insert into gm_res values ('create_context_group', 'ok');
end $$;

-- Yetki: RPC'ler yalnızca girişli kullanıcıya
do $$
declare f text;
begin
  foreach f in array array['team_overview(uuid)','team_vol_task_save(uuid,text,text,timestamptz,text,int)','team_vol_task_status(uuid,text)',
    'team_vol_signup(uuid,boolean)','team_vol_hours(uuid,uuid,numeric)','team_vol_skill(uuid,text)','team_help_add(uuid,text,text,text)',
    'team_help_action(uuid,text)','team_visit_save(uuid,text,int,text,text,uuid,text)','team_visit_remove(uuid)',
    'team_afet_check_start(uuid,text)','team_afet_check_close(uuid)','team_afet_answer(uuid,text,text)','team_afet_area_save(uuid,text,text,text)',
    'team_afet_role_set(uuid,uuid,text)','team_afet_supply_save(uuid,uuid,text,int,text,text)','team_afet_remove(text,uuid)',
    'team_afet_drill_add(uuid,date,int,text)','team_request_institutions()','group_request_create(uuid,text,text,text)','my_group_requests()',
    'group_request_cancel(uuid)','group_requests_for_institution(uuid)','group_request_decide(uuid,boolean,text)'] loop
    execute format('revoke all on function public.%s from public, anon', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop;
  foreach f in array array['team_notify_members(uuid,text,text,boolean)','team_name(uuid,uuid)','team_is_member(uuid)','team_group_kind(uuid)','team_inst_can_groups(uuid)'] loop
    execute format('revoke all on function public.%s from public, anon, authenticated', f);
  end loop;
end $$;

-- Yardım kayıtlarının ayrıntı notu, kapandıktan 30 gün sonra silinir
create or replace function public.team_purge_help_details()
returns void language sql security definer set search_path to 'public' as $f$
  update public.help_requests set detail = null where detail is not null and status in ('onaylandi','iptal') and updated_at < now() - interval '30 days';
  update public.afet_answers set note = null where note is not null and answered_at < now() - interval '90 days';
$f$;
revoke all on function public.team_purge_help_details() from public, anon, authenticated;
select cron.schedule('team_purge_help_details', '23 3 * * *', 'select public.team_purge_help_details()');

select * from gm_res;
