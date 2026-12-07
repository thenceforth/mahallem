-- Alper Ö. (yönetici) hesabına ait, daha önce 'removed' yapılan gönderileri kalıcı sil. GERİ ALINAMAZ.
delete from public.posts
where author_id = '5e0063f3-50a3-4297-8357-2dd825a9c0e2'
  and status = 'removed';
