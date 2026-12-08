-- Tutarlılık: sakin adları sitede (API dahil) ad + soyad baş harfi.
-- Grup yöneticileri kendi grup üye listesinde tam adı görmeye devam eder (yönetim aracı).
create or replace function pg_temp.patchfn(p regprocedure, a text, b text) returns void language plpgsql as $$
declare d text;
begin
  d := pg_get_functiondef(p);
  if position(a in d) = 0 then raise exception 'Yama bulunamadı: % / %', p, left(a, 80); end if;
  execute replace(d, a, b);
end $$;

-- MH numarasıyla kişi bulma: tam ad değil
select pg_temp.patchfn('public.find_user_by_no(text)'::regprocedure, 'select p.user_no, p.display_name', 'select p.user_no, public.mask_public_name(p.display_name)');
-- Davet bağlantısı bilgisi: daveti gönderenin adı
select pg_temp.patchfn('public.group_invite_info(text)'::regprocedure, 'select g.name, g.kind, g.description, p.display_name,', 'select g.name, g.kind, g.description, public.mask_public_name(p.display_name),');
-- Bekleyen davetler: grup kurucusunun adı
select pg_temp.patchfn('public.group_pending_invitations()'::regprocedure, 'select g.id, g.name, g.kind, g.description, p.display_name,', 'select g.id, g.name, g.kind, g.description, public.mask_public_name(p.display_name),');
-- Davet koduyla kayıt: davet edenin adı
select pg_temp.patchfn('public.claim_referral(text)'::regprocedure, 'return v_name;', 'return public.mask_public_name(v_name);');
-- Grup üye listesi: yönetici ve kişinin kendisi tam ad, diğer üyeler ad + baş harf
select pg_temp.patchfn('public.group_members_detail(uuid)'::regprocedure, 'select gm.profile_id, p.display_name, p.user_no,',
  'select gm.profile_id, case when public.is_group_manager(p_group_id) or gm.profile_id = auth.uid() then p.display_name else public.mask_public_name(p.display_name) end, p.user_no,');

-- Grup sohbeti: gönderen adı kayıtta da kısaltılmış
CREATE OR REPLACE FUNCTION public.group_messages_mask_sender()
 RETURNS trigger LANGUAGE plpgsql SET search_path TO 'public'
AS $f$
begin
  new.sender_display := public.mask_public_name(new.sender_display);
  return new;
end;
$f$;
drop trigger if exists group_messages_mask_sender on public.group_messages;
create trigger group_messages_mask_sender before insert or update of sender_display on public.group_messages for each row execute function public.group_messages_mask_sender();
update public.group_messages set sender_display = public.mask_public_name(sender_display) where sender_display is distinct from public.mask_public_name(sender_display);

-- Grup okunmamış sayıları: grubun hangi hesaba ait olduğu da dönsün (hesap bağlamına göre rozet)
drop function if exists public.group_unread_counts();
CREATE FUNCTION public.group_unread_counts()
 RETURNS TABLE(group_id uuid, unread bigint, institution_id uuid, business_id uuid, hood_id bigint)
 LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $f$
  select m.group_id, count(gm.id)::bigint, g.institution_id, g.business_id, g.hood_id
  from public.group_members m
  join public.groups g on g.id = m.group_id and g.deleted_at is null
  left join public.group_reads r on r.group_id = m.group_id and r.profile_id = m.profile_id
  join public.group_messages gm on gm.group_id = m.group_id
    and gm.created_at > coalesce(r.last_read_at, m.created_at)
    and gm.sender_id is distinct from m.profile_id
  where m.profile_id = auth.uid() and m.status = 'active'
  group by m.group_id, g.institution_id, g.business_id, g.hood_id;
$f$;
revoke all on function public.group_unread_counts() from public, anon;
grant execute on function public.group_unread_counts() to authenticated;
