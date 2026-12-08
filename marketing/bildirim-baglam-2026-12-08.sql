-- Her hesabın kendi bildirim paneli: notifications.context = 'resident' | 'inst:<id>' | 'biz:<id>'
alter table public.notifications add column if not exists context text not null default 'resident';
create index if not exists notifications_profile_ctx_idx on public.notifications (profile_id, context, read_at);

create or replace function pg_temp.patchfn(p regprocedure, a text, b text) returns void language plpgsql as $$
declare d text;
begin
  d := pg_get_functiondef(p);
  if position(a in d) = 0 then raise exception 'Yama bulunamadı: % / %', p, left(a, 80); end if;
  execute replace(d, a, b);
end $$;

-- Belediyeye yeni talep
select pg_temp.patchfn('public.create_municipal_complaint(text,text,text,uuid)'::regprocedure,
$a$insert into public.notifications (profile_id, kind, title, body, link_view)
  select distinct s.pid, 'complaint', 'Yeni talep geldi',
         left(v_title, 100) || coalesce(' — ' || v_hood_name || ' Mahallesi', ''), 'talep'$a$,
$b$insert into public.notifications (profile_id, kind, title, body, link_view, context)
  select distinct s.pid, 'complaint', 'Yeni talep geldi',
         left(v_title, 100) || coalesce(' — ' || v_hood_name || ' Mahallesi', ''), 'talep', 'inst:' || v_inst$b$);

-- Sakinin talepte yazdığı mesaj -> kurum
select pg_temp.patchfn('public.post_complaint_message(uuid,text,boolean)'::regprocedure,
$a$insert into public.notifications (profile_id, kind, title, body, link_view)
    select distinct s.pid, 'complaint', 'Talepte yeni mesaj', left(c.title, 100) || ' — ' || left(v_body, 120), 'talep'$a$,
$b$insert into public.notifications (profile_id, kind, title, body, link_view, context)
    select distinct s.pid, 'complaint', 'Talepte yeni mesaj', left(c.title, 100) || ' — ' || left(v_body, 120), 'talep', 'inst:' || c.institution_id$b$);

-- Özel mesaj -> kurum/işletme tarafı
select pg_temp.patchfn('public.dm_notify(uuid,text)'::regprocedure,
$a$insert into public.notifications (profile_id, kind, title, body, link_view)
    select s.pid, 'message', 'Yeni mesaj: ' || left(v_org, 80), coalesce(v_res, 'Bir sakin') || ' yazdı', 'messages'$a$,
$b$insert into public.notifications (profile_id, kind, title, body, link_view, context)
    select s.pid, 'message', 'Yeni mesaj: ' || left(v_org, 80), coalesce(v_res, 'Bir sakin') || ' yazdı', 'messages', case t.org_kind when 'institution' then 'inst:' else 'biz:' end || t.org_id$b$);

-- Mesaj yaptırımları -> kurum/işletme
select pg_temp.patchfn('public.admin_dm_sanction(uuid,text,text)'::regprocedure,
$a$insert into public.notifications (profile_id, kind, title, body, link_view)
    select s.pid, 'moderation', 'Mesajlaşma uyarısı',$a$,
$b$insert into public.notifications (profile_id, kind, title, body, link_view, context)
    select s.pid, 'moderation', 'Mesajlaşma uyarısı',$b$);
select pg_temp.patchfn('public.admin_dm_sanction(uuid,text,text)'::regprocedure,
$a$' Tekrarında mesaj gönderme kısıtlanır.', 'messages'$a$,
$b$' Tekrarında mesaj gönderme kısıtlanır.', 'messages', case t.org_kind when 'institution' then 'inst:' else 'biz:' end || t.org_id$b$);
select pg_temp.patchfn('public.admin_dm_sanction(uuid,text,text)'::regprocedure,
$a$insert into public.notifications (profile_id, kind, title, body, link_view)
    select owner_id, 'moderation', 'Mesaj gönderme kısıtlandı',$a$,
$b$insert into public.notifications (profile_id, kind, title, body, link_view, context)
    select owner_id, 'moderation', 'Mesaj gönderme kısıtlandı',$b$);
select pg_temp.patchfn('public.admin_dm_sanction(uuid,text,text)'::regprocedure,
$a$''), 'messages'
    from public.businesses where id = t.org_id;$a$,
$b$''), 'messages', 'biz:' || t.org_id
    from public.businesses where id = t.org_id;$b$);
select pg_temp.patchfn('public.admin_dm_sanction(uuid,text,text)'::regprocedure,
$a$insert into public.notifications (profile_id, kind, title, body, link_view)
    select owner_id, 'moderation', 'Personel mesaj izni kaldırıldı',$a$,
$b$insert into public.notifications (profile_id, kind, title, body, link_view, context)
    select owner_id, 'moderation', 'Personel mesaj izni kaldırıldı',$b$);
select pg_temp.patchfn('public.admin_dm_sanction(uuid,text,text)'::regprocedure,
$a$''), 'messages'
    from public.institutions where id = t.org_id;$a$,
$b$''), 'messages', 'inst:' || t.org_id
    from public.institutions where id = t.org_id;$b$);

-- Kurum yazışması şikâyeti -> kurum sahibi
select pg_temp.patchfn('public.reports_notify_institution_owner()'::regprocedure,
$a$insert into public.notifications (profile_id, kind, title, body, link_view)
      select i.owner_id, 'moderation', 'Kurum yazışması şikâyet edildi', 'Kurumunuz adına yürütülen bir yazışma şikâyet edildi ve moderasyon tarafından inceleniyor.', 'messages'$a$,
$b$insert into public.notifications (profile_id, kind, title, body, link_view, context)
      select i.owner_id, 'moderation', 'Kurum yazışması şikâyet edildi', 'Kurumunuz adına yürütülen bir yazışma şikâyet edildi ve moderasyon tarafından inceleniyor.', 'messages', 'inst:' || t.org_id$b$);

-- İş ilanı başvurusu / ilan gizlendi -> işletme
select pg_temp.patchfn('public.job_apply(uuid,text,text)'::regprocedure,
$a$insert into public.notifications (profile_id, kind, title, body, link_view)
  values (jb.owner_id, 'job', 'İlanına yeni başvuru', left(jb.title, 120), 'businessPanel');$a$,
$b$insert into public.notifications (profile_id, kind, title, body, link_view, context)
  values (jb.owner_id, 'job', 'İlanına yeni başvuru', left(jb.title, 120), 'businessPanel', 'biz:' || jb.business_id);$b$);
select pg_temp.patchfn('public.auto_hide_reported_job()'::regprocedure,
$a$insert into public.notifications (profile_id, kind, title, body, link_view)
    values (v_owner, 'moderation', 'İş ilanın incelemeye alındı', left(v_title, 120) || ' — şikâyetler nedeniyle geçici olarak gizlendi.', 'businessPanel');$a$,
$b$insert into public.notifications (profile_id, kind, title, body, link_view, context)
    values (v_owner, 'moderation', 'İş ilanın incelemeye alındı', left(v_title, 120) || ' — şikâyetler nedeniyle geçici olarak gizlendi.', 'businessPanel', 'biz:' || v_biz);$b$);

-- Yorum bildirimi: kurum/işletme gönderisine veya yorumuna gelen yanıt o hesabın paneline
CREATE OR REPLACE FUNCTION public.notify_new_comment()
 RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
declare
  v_target uuid; v_title text; v_body text; v_kind text; v_inst uuid; v_biz uuid; v_ctx text := 'resident';
begin
  if new.parent_comment_id is not null then
    select author_id, institution_id, business_id into v_target, v_inst, v_biz from public.comments where id = new.parent_comment_id;
    v_title := 'Yorumuna yanıt geldi';
    v_kind := 'comment_reply';
  else
    select author_id, institution_id, business_id into v_target, v_inst, v_biz from public.posts where id = new.post_id;
    v_title := 'Gönderine yorum geldi';
    v_kind := 'comment';
  end if;
  if v_target is null or v_target = new.author_id then return new; end if;
  if v_inst is not null then v_ctx := 'inst:' || v_inst; elsif v_biz is not null then v_ctx := 'biz:' || v_biz; end if;
  v_body := coalesce(new.author_display, 'Bir komşu') || ': ' || left(coalesce(new.body, ''), 120);
  insert into public.notifications (profile_id, kind, title, body, link_view, context)
  values (v_target, v_kind, v_title, v_body, 'feed', v_ctx);
  return new;
end;
$function$;

-- Mevcut kayıtları geriye dönük sınıflandır
update public.notifications n set context = 'inst:' || c.institution_id
from public.municipal_complaints c
where n.context = 'resident' and n.kind = 'complaint' and n.title in ('Yeni talep geldi', 'Talepte yeni mesaj')
  and n.profile_id <> c.author_id
  and (exists (select 1 from public.institutions i where i.id = c.institution_id and i.owner_id = n.profile_id)
       or exists (select 1 from public.institution_members m where m.institution_id = c.institution_id and m.profile_id = n.profile_id))
  and n.body like left(c.title, 100) || '%';
update public.notifications set context = 'biz:' || (select b.id from public.businesses b where b.owner_id = notifications.profile_id order by b.created_at limit 1)
where context = 'resident' and kind = 'job' and title = 'İlanına yeni başvuru';
