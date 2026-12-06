-- 044: Site grupları için plaka/kişi giriş-çıkış defteri ve güvenlik vardiya çizelgesi
-- KVKK: defter yalnızca site yöneticisi tarafından görülür, yalnızca metin (fotoğraf yok), 90 gün gösterilir,
--       yönetici istediği zaman eski kayıtları kalıcı siler.
-- Rollback: drop function group_plate_add, group_plate_list, group_plate_delete, group_plate_purge,
--           group_shift_add, group_shift_list, group_shift_delete; drop table group_plate_log, group_shifts;
--           delete from group_modules where module_id in ('plaka_defteri','guvenlik_vardiya');

create table if not exists public.group_plate_log (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups(id) on delete cascade,
  plate text,
  person_name text,
  direction text not null check (direction in ('giris','cikis')),
  note text,
  created_by uuid not null references public.profiles(id),
  created_at timestamptz not null default now(),
  check (plate is not null or person_name is not null)
);
create index if not exists group_plate_log_group_idx on public.group_plate_log (group_id, created_at desc);
alter table public.group_plate_log enable row level security;
revoke all on public.group_plate_log from anon, authenticated;

create table if not exists public.group_shifts (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups(id) on delete cascade,
  shift_date date not null,
  start_time time not null,
  end_time time not null,
  person_name text not null,
  note text,
  created_by uuid not null references public.profiles(id),
  created_at timestamptz not null default now()
);
create index if not exists group_shifts_group_idx on public.group_shifts (group_id, shift_date);
alter table public.group_shifts enable row level security;
revoke all on public.group_shifts from anon, authenticated;

create or replace function public.group_plate_add(p_group_id uuid, p_plate text, p_person text, p_direction text, p_note text)
returns uuid language plpgsql security definer set search_path to 'public' as $$
declare v_id uuid; v_plate text := nullif(upper(regexp_replace(coalesce(p_plate,''), '\s+', '', 'g')), ''); v_person text := nullif(trim(coalesce(p_person,'')), '');
begin
  if auth.uid() is null or not public.is_group_manager(p_group_id) then raise exception 'Defteri yalnızca site yöneticisi kullanabilir.'; end if;
  if not exists (select 1 from public.groups where id = p_group_id and kind = 'site' and deleted_at is null) then raise exception 'Bu defter yalnızca site gruplarında kullanılır.'; end if;
  if p_direction not in ('giris','cikis') then raise exception 'Yön geçersiz.'; end if;
  if v_plate is null and v_person is null then raise exception 'Plaka veya kişi adı gerekli.'; end if;
  if v_plate is not null and (length(v_plate) < 4 or length(v_plate) > 12) then raise exception 'Plaka geçersiz.'; end if;
  insert into public.group_plate_log (group_id, plate, person_name, direction, note, created_by)
  values (p_group_id, v_plate, left(v_person, 80), p_direction, left(nullif(trim(coalesce(p_note,'')), ''), 200), auth.uid())
  returning id into v_id;
  return v_id;
end $$;

create or replace function public.group_plate_list(p_group_id uuid, p_q text default null, p_limit integer default 100)
returns table(id uuid, plate text, person_name text, direction text, note text, created_at timestamptz)
language plpgsql stable security definer set search_path to 'public' as $$
begin
  if auth.uid() is null or not public.is_group_manager(p_group_id) then raise exception 'Defteri yalnızca site yöneticisi görebilir.'; end if;
  return query
    select l.id, l.plate, l.person_name, l.direction, l.note, l.created_at
    from public.group_plate_log l
    where l.group_id = p_group_id and l.created_at >= now() - interval '90 days'
      and (nullif(trim(coalesce(p_q,'')), '') is null
           or l.plate ilike '%' || upper(regexp_replace(p_q, '\s+', '', 'g')) || '%'
           or l.person_name ilike '%' || trim(p_q) || '%')
    order by l.created_at desc
    limit least(greatest(coalesce(p_limit,100),1),300);
end $$;

create or replace function public.group_plate_delete(p_id uuid)
returns void language plpgsql security definer set search_path to 'public' as $$
declare v_group uuid;
begin
  select group_id into v_group from public.group_plate_log where id = p_id;
  if v_group is null or auth.uid() is null or not public.is_group_manager(v_group) then raise exception 'Kayıt silinemedi.'; end if;
  delete from public.group_plate_log where id = p_id;
end $$;

create or replace function public.group_plate_purge(p_group_id uuid, p_days integer default 90)
returns integer language plpgsql security definer set search_path to 'public' as $$
declare v_n integer;
begin
  if auth.uid() is null or not public.is_group_manager(p_group_id) then raise exception 'Bu işlem için site yöneticisi olmalısın.'; end if;
  delete from public.group_plate_log where group_id = p_group_id and created_at < now() - make_interval(days => greatest(coalesce(p_days,90), 0));
  get diagnostics v_n = row_count;
  return v_n;
end $$;

create or replace function public.group_shift_add(p_group_id uuid, p_date date, p_start time, p_end time, p_person text, p_note text)
returns uuid language plpgsql security definer set search_path to 'public' as $$
declare v_id uuid;
begin
  if auth.uid() is null or not public.is_group_manager(p_group_id) then raise exception 'Vardiya eklemek için site yöneticisi olmalısın.'; end if;
  if not exists (select 1 from public.groups where id = p_group_id and kind = 'site' and deleted_at is null) then raise exception 'Vardiya yalnızca site gruplarında kullanılır.'; end if;
  if p_date is null or p_start is null or p_end is null then raise exception 'Tarih ve saat gerekli.'; end if;
  if length(trim(coalesce(p_person,''))) < 2 then raise exception 'Görevli adı gerekli.'; end if;
  insert into public.group_shifts (group_id, shift_date, start_time, end_time, person_name, note, created_by)
  values (p_group_id, p_date, p_start, p_end, left(trim(p_person), 80), left(nullif(trim(coalesce(p_note,'')), ''), 200), auth.uid())
  returning id into v_id;
  return v_id;
end $$;

create or replace function public.group_shift_list(p_group_id uuid)
returns table(id uuid, shift_date date, start_time time, end_time time, person_name text, note text)
language plpgsql stable security definer set search_path to 'public' as $$
begin
  if auth.uid() is null or (not public.is_group_member(p_group_id) and not public.is_group_manager(p_group_id)) then
    raise exception 'Vardiyaları görmek için grup üyesi olmalısın.';
  end if;
  return query
    select s.id, s.shift_date, s.start_time, s.end_time, s.person_name, s.note
    from public.group_shifts s
    where s.group_id = p_group_id and s.shift_date >= current_date - 1 and s.shift_date <= current_date + 60
    order by s.shift_date, s.start_time;
end $$;

create or replace function public.group_shift_delete(p_id uuid)
returns void language plpgsql security definer set search_path to 'public' as $$
declare v_group uuid;
begin
  select group_id into v_group from public.group_shifts where id = p_id;
  if v_group is null or auth.uid() is null or not public.is_group_manager(v_group) then raise exception 'Vardiya silinemedi.'; end if;
  delete from public.group_shifts where id = p_id;
end $$;

revoke all on function public.group_plate_add(uuid,text,text,text,text), public.group_plate_list(uuid,text,integer), public.group_plate_delete(uuid), public.group_plate_purge(uuid,integer),
  public.group_shift_add(uuid,date,time,time,text,text), public.group_shift_list(uuid), public.group_shift_delete(uuid) from public, anon;
grant execute on function public.group_plate_add(uuid,text,text,text,text), public.group_plate_list(uuid,text,integer), public.group_plate_delete(uuid), public.group_plate_purge(uuid,integer),
  public.group_shift_add(uuid,date,time,time,text,text), public.group_shift_list(uuid), public.group_shift_delete(uuid) to authenticated;

-- Yeni site gruplarına modül kaydı + mevcutlara geri doldurma
create or replace function public.group_auto_modules()
returns trigger language plpgsql security definer set search_path to 'public' as $$
begin
  if new.kind = 'site' then
    insert into public.group_modules (group_id, module_id) values
      (new.id,'site_yonetimi'),(new.id,'kasa'),(new.id,'anket'),(new.id,'gorus_oneri'),(new.id,'toplanti'),(new.id,'duyuru'),(new.id,'gorev'),(new.id,'bina_daire'),(new.id,'site_hizmet'),(new.id,'plaka_defteri'),(new.id,'guvenlik_vardiya')
    on conflict (group_id, module_id) do nothing;
  elsif new.kind = 'veli' then
    insert into public.group_modules (group_id, module_id) values
      (new.id,'veli_yonetimi'),(new.id,'kasa'),(new.id,'anket'),(new.id,'gorus_oneri'),(new.id,'toplanti'),(new.id,'veli_gorusme'),(new.id,'duyuru'),(new.id,'gorev'),(new.id,'sinif_yonetimi')
    on conflict (group_id, module_id) do nothing;
  end if;
  return new;
end $$;

insert into public.group_modules (group_id, module_id)
select g.id, m.mid from public.groups g cross join (values ('plaka_defteri'),('guvenlik_vardiya')) m(mid)
where g.kind = 'site' and g.deleted_at is null
on conflict (group_id, module_id) do nothing;
