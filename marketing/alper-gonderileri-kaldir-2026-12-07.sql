-- Alper Ö. (yönetici) hesabına ait yayındaki gönderileri kaldır (yumuşak: status='removed', silme yok).
-- Geri almak için: update public.posts set status='published' where author_id='5e0063f3-50a3-4297-8357-2dd825a9c0e2' and status='removed';
update public.posts
set status = 'removed'
where author_id = '5e0063f3-50a3-4297-8357-2dd825a9c0e2'
  and status = 'published';
