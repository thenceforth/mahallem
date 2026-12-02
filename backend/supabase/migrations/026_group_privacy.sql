-- Grup üyeliğinde ad/kişi arama ve karşı tarafı doğrudan ekleme kaldırıldı.
begin;

drop function if exists public.group_candidates(uuid, text);
drop function if exists public.group_add_member(uuid, uuid);

-- Yalnızca kişinin kendisi gruba katılabilir; başkasını doğrudan ekleme yok.
drop policy if exists group_members_insert on public.group_members;
create policy group_members_insert on public.group_members for insert to authenticated
with check (profile_id = auth.uid());

-- Rol/personel değişikliği istemciden yapılamaz.
drop policy if exists group_members_update on public.group_members;

commit;
