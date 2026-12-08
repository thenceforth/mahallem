-- Hesap silinince grup ve işletme verilerinin kaybolmaması (8 Aralık 2026)
-- Sorun 1: grup sahibi hesabını silince groups.owner_id "cascade" olduğu için tüm site/veli/mahalle grubu
--          (borçlar, ödemeler, kasa, daireler, duyurular) anında siliniyordu.
-- Sorun 2: yöneticinin girdiği kasa kayıtları, duyurular, anketler, toplantılar, öğrenci kayıtları
--          kişi silinince onunla birlikte siliniyordu.

-- 1) Sahip silinmeden önce grup yönetimi devredilir; işletme başka yöneticiye geçer ya da kapanır.
create or replace function public.transfer_ownership_before_profile_delete()
returns trigger language plpgsql security definer set search_path to 'public' as $f$
declare g record; v_next uuid; b record;
begin
  for g in select id, name from public.groups where owner_id = old.id and deleted_at is null loop
    select m.profile_id into v_next from public.group_members m
    where m.group_id = g.id and m.profile_id <> old.id and m.status = 'active'
    order by (m.role in ('kurucu', 'yonetici')) desc, m.created_at asc limit 1;
    if v_next is not null then
      update public.groups set owner_id = v_next where id = g.id;
      update public.group_members set role = 'kurucu' where group_id = g.id and profile_id = v_next;
      perform set_config('mh.notif_group', g.id::text, true);
      insert into public.notifications (profile_id, kind, title, body, link_view)
      values (v_next, 'group_activity', 'Grup yönetimi sana geçti',
        '“' || g.name || '” grubunun kurucusu hesabını sildi. Grubun yönetimi artık sende.', 'groups');
      perform set_config('mh.notif_group', '', true);
    end if;
    -- kimse yoksa grup sahibiyle birlikte silinir (boş grup)
  end loop;

  for b in select id from public.businesses where owner_id = old.id loop
    select m.profile_id into v_next from public.business_members m
    where m.business_id = b.id and m.profile_id <> old.id and m.status = 'active'
    order by m.created_at asc limit 1;
    if v_next is not null then
      update public.businesses set owner_id = v_next where id = b.id;
      update public.business_members set role = 'sahip' where business_id = b.id and profile_id = v_next;
    else
      update public.businesses set status = 'closed', owner_id = null where id = b.id;
    end if;
  end loop;
  return old;
end $f$;
revoke all on function public.transfer_ownership_before_profile_delete() from public, anon, authenticated;
drop trigger if exists profiles_transfer_ownership on public.profiles;
create trigger profiles_transfer_ownership before delete on public.profiles
  for each row execute function public.transfer_ownership_before_profile_delete();

-- 2) Grubun ortak kayıtları, onları giren kişi silinince kalır (yazan "Silinmiş hesap" olur)
do $$
declare r record;
begin
  for r in select * from (values
    ('group_announcements','created_by'), ('group_events','created_by'), ('group_ledger','created_by'),
    ('group_polls','created_by'), ('group_tasks','created_by'), ('site_dues','created_by'),
    ('site_unit_notices','created_by'), ('veli_forms','created_by'), ('veli_students','created_by')) v(t, c)
  loop
    execute format('alter table public.%I alter column %I drop not null', r.t, r.c);
    execute format('alter table public.%I drop constraint if exists %I', r.t, r.t || '_' || r.c || '_fkey');
    execute format('alter table public.%I add constraint %I foreign key (%I) references public.profiles(id) on delete set null', r.t, r.t || '_' || r.c || '_fkey', r.c);
  end loop;
end $$;

-- 3) Bu kayıtları listeleyen fonksiyonlar, yazarı silinmiş satırları gizlemesin (iç birleşim -> sol birleşim)
do $$
declare f text; d text; n text;
begin
  foreach f in array array['group_announcements_list', 'group_tasks_list', 'site_unit_notices_list'] loop
    select pg_get_functiondef(p.oid) into d from pg_proc p where p.proname = f and p.pronamespace = 'public'::regnamespace;
    n := regexp_replace(d, '([^t] )join public\.profiles (\w+) on \2\.id = (\w+)\.created_by', '\1left join public.profiles \2 on \2.id = \3.created_by', 'g');
    if n = d then raise exception '% yamalanamadı', f; end if;
    execute n;
  end loop;
end $$;
