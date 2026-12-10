-- 1) Borç bildirim kuyruğu zaten mahallemiz-seo Worker'ı tarafından 5 dakikada bir dağıtılıyor;
--    8 Aralık'ta eklenen ikinci zamanlanmış görev çift bildirim riski yaratır, kaldırılıyor.
--    ("Şimdi gönder" yine anında dağıtır.)
select cron.unschedule(jobid) from cron.job where jobname = 'site_fin_outbox_dispatch';

-- 2) Etiket bildirimi: aynı yorum için kişi zaten "Gönderine yorum geldi / Yorumuna yanıt geldi" alıyorsa
--    ikinci bildirim gitmez. Bildirim metninde kimin yazdığı görünür.
do $$
declare d text;
begin
  d := pg_get_functiondef('public.sync_content_mentions(uuid,uuid,text,uuid)'::regprocedure);
  d := replace(d,
    'declare v_il text;',
    'declare v_skip uuid; v_who text; v_il text;');
  d := replace(d,
    '  for r in' || chr(10) || '    select * from (',
    '  -- yorum bildirimi zaten alacak kişi (üst seviye yorumda paylaşım sahibi, yanıtta yanıtlanan yorumun sahibi)' || chr(10) ||
    '  if p_comment_id is not null then' || chr(10) ||
    '    select case when c.parent_comment_id is null then (select author_id from public.posts where id = c.post_id)' || chr(10) ||
    '                else (select author_id from public.comments where id = c.parent_comment_id) end, c.author_display' || chr(10) ||
    '    into v_skip, v_who from public.comments c where c.id = p_comment_id;' || chr(10) ||
    '  else' || chr(10) ||
    '    select case when institution_id is null and business_id is null then author_display end into v_who from public.posts where id = p_post_id;' || chr(10) ||
    '  end if;' || chr(10) ||
    '  for r in' || chr(10) || '    select * from (');
  d := replace(d,
    '      v_snip := left(coalesce(p_body, ''''), 140);',
    '      v_snip := left(coalesce(v_who || '': '', '''') || coalesce(p_body, ''''), 140);');
  d := replace(d,
    '        if not exists (select 1 from public.user_blocks ub where ub.blocker_id = r.id and ub.blocked_id = p_author) then',
    '        if r.id is distinct from v_skip and not exists (select 1 from public.user_blocks ub where ub.blocker_id = r.id and ub.blocked_id = p_author) then');
  if position('v_skip' in d) = 0 or position('r.id is distinct from v_skip' in d) = 0 or position('v_who || '': ''' in d) = 0 then
    raise exception 'sync_content_mentions yamalanamadı';
  end if;
  execute d;
end $$;
