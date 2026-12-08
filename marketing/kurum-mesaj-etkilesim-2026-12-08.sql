-- Kurumlar, kendi ili dışındaki sakine de yazabilir; şart: sakin o kurumla etkileşime geçmiş olmalı
-- (talep, kurum paylaşımına yorum, kurum etkinliğine katılım bildirimi veya daha önce başlamış yazışma).
-- İşletmeler zaten bölge bağımsız olarak "etkileşim şartı" ile yazabiliyor; değişmedi.

create or replace function public.dm_inst_interacted(p_inst uuid, p_res uuid)
returns boolean language sql stable security definer set search_path to 'public' as $f$
  select exists (select 1 from public.municipal_complaints c where c.institution_id = p_inst and c.author_id = p_res)
      or exists (select 1 from public.comments c join public.posts po on po.id = c.post_id where po.institution_id = p_inst and c.author_id = p_res)
      or exists (select 1 from public.post_rsvps r join public.posts po on po.id = r.post_id where po.institution_id = p_inst and r.profile_id = p_res)
      or exists (select 1 from public.dm_threads t where t.org_kind = 'institution' and t.org_id = p_inst and t.resident_id = p_res);
$f$;
revoke all on function public.dm_inst_interacted(uuid, uuid) from public, anon, authenticated;

create temp table if not exists kme_res (fn text, durum text);
do $$
declare d text; d2 text;
begin
  d := pg_get_functiondef('public.dm_start(text,uuid,uuid,text,boolean)'::regprocedure);
  d2 := replace(d,
    'if v_res_il is distinct from v_inst_il then raise exception ''Kurumlar yalnızca kendi ilindeki sakinlere yazabilir.''; end if;',
    'if v_res_il is distinct from v_inst_il and not public.dm_inst_interacted(p_org_id, v_res) then raise exception ''Kurumlar kendi ili dışındaki bir sakine yalnızca, sakin kurumla etkileşime geçtiyse (talep, yorum, etkinlik katılımı veya mesaj) yazabilir.''; end if;');
  if d2 = d then raise exception 'dm_start noktası bulunamadı'; end if;
  execute d2; insert into kme_res values ('dm_start', 'ok');

  d := pg_get_functiondef('public.account_card(text,uuid,boolean,uuid,uuid)'::regprocedure);
  d2 := replace(d,
    'when p_as_institution is not null and v_as_inst_il is distinct from r.il then ''Kurumlar yalnızca kendi ilindeki sakinlere yazabilir.'' end',
    'when p_as_institution is not null and v_as_inst_il is distinct from r.il and not public.dm_inst_interacted(p_as_institution, p_id) then ''Bu sakin başka bir ilde ve kurumunla henüz etkileşime geçmedi.'' end');
  if d2 = d then raise exception 'account_card noktası bulunamadı'; end if;
  execute d2; insert into kme_res values ('account_card', 'ok');
end $$;
select * from kme_res;
