-- Mahallemde paylaş: zaten kendi mahalle akışında olan paylaşım yeniden paylaşılmaz (aynı akışta iki kez görünmesin)
do $$
declare d text;
begin
  d := pg_get_functiondef('public.post_repost(uuid)'::regprocedure);
  if position('zaten senin mahallende' in d) = 0 then
    d := replace(d, '  if o.author_id = v_uid then raise exception ''Kendi paylaşımını yeniden paylaşamazsın.''; end if;',
      '  if o.author_id = v_uid then raise exception ''Kendi paylaşımını yeniden paylaşamazsın.''; end if;' || chr(10) ||
      '  if (select hood_id from public.posts where id = o.id) = v_hood then raise exception ''Bu paylaşım zaten senin mahallende görünüyor.''; end if;');
    if position('zaten senin mahallende' in d) = 0 then raise exception 'post_repost yamalanamadı'; end if;
    execute d;
  end if;
end $$;
