-- Özellik açılmadan önceki bildirimler için geriye dönük e-posta gönderilmesin
-- (yalnızca az önceki test hesabının Alper Ö.'ye gönderdiği yorum bildirimleri e-posta testi için açık bırakılır)
update public.notifications set email_sent_at = now(), email_delivered = false
where email_sent_at is null and kind in ('comment', 'comment_reply', 'mention')
  and not (profile_id = '5e0063f3-50a3-4297-8357-2dd825a9c0e2' and created_at >= '2026-12-10 08:40:00+00');
