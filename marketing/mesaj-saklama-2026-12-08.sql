-- Adım 4: Özel mesaj saklama kuralları
-- 1) 24 ay hiç mesaj alışverişi olmayan yazışmalar her gece silinir.
-- 2) Hesabı silinen (veya silinmiş olarak işaretlenen) sakinin yazışmaları silinir.

CREATE OR REPLACE FUNCTION public.dm_purge_stale()
 RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $f$
declare n integer;
begin
  delete from public.dm_threads where last_message_at < now() - interval '24 months';
  get diagnostics n = row_count;
  delete from public.dm_org_restrictions where until < now() - interval '30 days';
  return n;
end;
$f$;
revoke all on function public.dm_purge_stale() from public, anon, authenticated;

do $$
begin
  if exists (select 1 from cron.job where jobname = 'dm_purge_stale') then
    perform cron.unschedule('dm_purge_stale');
  end if;
  perform cron.schedule('dm_purge_stale', '17 3 * * *', 'select public.dm_purge_stale();');
end $$;

-- Profil silinmiş olarak işaretlenirse yazışmalarını kaldır (sabit silmede zaten cascade ile silinir)
CREATE OR REPLACE FUNCTION public.dm_on_profile_deleted()
 RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $f$
begin
  if new.deleted_at is not null and old.deleted_at is null then
    delete from public.dm_threads where resident_id = new.id;
    delete from public.profile_privacy where profile_id = new.id;
    delete from public.business_blocks where profile_id = new.id;
  end if;
  return new;
end;
$f$;
drop trigger if exists dm_on_profile_deleted on public.profiles;
create trigger dm_on_profile_deleted after update of deleted_at on public.profiles for each row execute function public.dm_on_profile_deleted();
