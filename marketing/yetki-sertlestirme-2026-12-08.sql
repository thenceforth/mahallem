-- Doğrudan tablo yazma yetkilerinin daraltılması (8 Aralık 2026)
-- Sorun: tablo izinleri tüm sütunlara açıktı; satır kuralları yalnızca "kendi satırın" diyordu.
-- Örnek: herkes kendini herhangi bir gruba "yönetici" olarak ekleyebiliyor, işletme personeli kendi
-- rolünü yükseltebiliyor, yorum sahibi moderasyonla gizlenen yorumunu yeniden yayına alabiliyordu.
-- Site bu tablolara yalnızca aşağıda izin verilen sütunlarla yazıyor; geri kalan her şey RPC ile.

-- Anonim (giriş yapmamış) rol hiçbir tabloya yazamaz.
revoke insert, update, delete on all tables in schema public from anon;

-- Profil: yalnızca görünen ad
revoke insert, update on public.profiles from authenticated;
grant update (display_name, display_name_set) on public.profiles to authenticated;

-- Yorum: yalnızca metin, gönderi, üst yorum ve yazar (yazar zaten kendisi olmak zorunda)
revoke insert, update on public.comments from authenticated;
grant insert (post_id, author_id, parent_comment_id, body) on public.comments to authenticated;
grant update (body) on public.comments to authenticated;

-- Bildirim: yalnızca okundu işareti
revoke insert, update on public.notifications from authenticated;
grant update (read_at) on public.notifications to authenticated;

-- Şikâyet: durum/sonuç alanlarını kullanıcı belirleyemez
revoke insert, update on public.reports from authenticated;
grant insert (reporter_id, target_type, target_id, reason, note) on public.reports to authenticated;

-- İşletme modülü: kullanıcı yalnızca modülü açıp kapatır; plan, ödeme tarihi, fatura alanı sunucuda
revoke insert, update on public.business_modules from authenticated;
grant insert (business_id, module_id) on public.business_modules to authenticated;

-- Bunlar yalnızca RPC üzerinden yazılır
revoke insert, update on public.hood_members, public.groups, public.business_members from authenticated;
revoke insert, update, delete on public.post_poll_votes, public.post_rsvps, public.event_rsvps, public.events, public.appointments from authenticated;
drop policy if exists hood_members_insert on public.hood_members;
drop policy if exists groups_insert on public.groups;
drop policy if exists groups_update on public.groups;
drop policy if exists business_members_update on public.business_members;
drop policy if exists business_modules_update on public.business_modules;

-- Grup üyeliği: doğrudan katılım yalnızca mahalleye açık sıradan gruplara, "üye" olarak
revoke insert, update on public.group_members from authenticated;
grant insert (group_id, profile_id, role, status) on public.group_members to authenticated;

create or replace function public.guard_group_member_direct()
returns trigger language plpgsql set search_path to 'public' as $f$
declare g record;
begin
  -- RPC'ler (security definer) postgres olarak çalışır; yalnızca doğrudan istemci yazımı denetlenir
  if current_user not in ('authenticated', 'anon') then return new; end if;
  if new.profile_id is distinct from auth.uid() then raise exception 'Yalnızca kendi üyeliğini oluşturabilirsin.'; end if;
  select id, kind, visibility, hood_id, institution_id, business_id, deleted_at into g from public.groups where id = new.group_id;
  if g.id is null or g.deleted_at is not null then raise exception 'Grup bulunamadı.'; end if;
  if g.visibility is distinct from 'hood' or g.kind in ('site', 'veli') or g.institution_id is not null or g.business_id is not null
     or not public.is_hood_member(g.hood_id) then
    raise exception 'Bu gruba yalnızca davetle katılabilirsin.';
  end if;
  new.role := 'uye';
  new.status := 'active';
  new.is_teacher := false;
  return new;
end $f$;
drop trigger if exists group_members_guard_direct on public.group_members;
create trigger group_members_guard_direct before insert on public.group_members
  for each row execute function public.guard_group_member_direct();
