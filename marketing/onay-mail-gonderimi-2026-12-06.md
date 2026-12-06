# Onay E-postası — 2026-12-06

- Yönetici bir kullanıcıyı onayladığında kullanıcıya otomatik onay e-postası gönderiliyor.
- Kapsam:
  - Onaylı sakin başvurusu onayı
  - İşletme hesabı onayı
  - Kurum hesabı onayı
  - Yöneticinin doğrudan “Onay ekle” işlemi
- Gönderim Cloudflare Pages Function üzerinden Resend API ile yapılıyor.
- Alıcı e-posta adresi Supabase Auth kullanıcı kaydından alınıyor.
- Yönetici oturumu ve admin rolü sunucu tarafında doğrulanıyor.
- E-posta gönderilemezse onay işlemi geri alınmıyor; yöneticiye uyarı gösteriliyor.
- E-posta gönderimleri IP bazlı hız sınırına tabi.

## Dosyalar

- `functions/api/admin/approval-email.js`
- `prod/admin.js` (onay sonrası bildirim çağrıları)
