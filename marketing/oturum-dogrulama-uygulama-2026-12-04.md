# Oturum Yazma Doğrulaması — 7 Gün / 30 Dakika

Tarih: 2026-12-04

## Uygulanan model

- Normal kullanıcı: oturum açıldıktan **7 gün** sonra, ilk yazmada kimlik doğrulama.
- Admin: **1 gün** sonra, **10 dakika** yazma izni.
- Doğrulama sonrası normal kullanıcıda **30 dakika kayan yazma izni**.
- Her yazma süreyi yeniden 30 dakikaya çıkarır.
- 30 dakika boyunca yazmazsa bir sonraki yazmada tekrar doğrulama istenir.
- Okuma ve gezinme her zaman serbest.
- Mutlak oturum ömrü: **30 gün**. Süre dolunca uygulama oturumu kapatır.

## Sunucu tarafı

- `content_write_grants` tablosu eklendi.
- `can_write_content()`:
  - `auth.sessions.created_at` ile oturum yaşını kontrol eder.
  - 30 günü geçen oturumlarda yazmayı reddeder.
  - 7 gün/1 gün eşiğinden eski oturumlarda kısa ömürlü grant arar.
  - Geçerli grant varsa süreyi kayan pencerede uzatır.
- `write_access_status()` istemcinin modal kararını verir.
- RLS:
  - `posts_insert` ve `comments_insert` artık `can_write_content()` istiyor.
  - `send_group_message()` da aynı kontrolü yapıyor; doğrudan RLS ile yazma kapalı.
- `/api/write-grant`:
  - Mevcut oturum + taze yeniden giriş oturumu ister.
  - İki oturumun aynı kullanıcıya ait olduğunu doğrular.
  - Passkey, şifre, OTP veya OAuth AMR kabul eder.
  - Taze oturumun 5 dakikadan eski olmasını reddeder.
  - Normal kullanıcıda 30 dk, admin'de 10 dk grant yazar.

## İstemci

- `ensureWriteAccess()` gönderi, yorum, yanıt ve grup mesajı öncesinde çağrılır.
- Modal:
  - Parmak izi / yüz / passkey ile doğrula
  - Şifreyle doğrula
  - Şimdi değil, sadece okuyorum
  - Farklı yöntemle yeniden giriş yap
- Modal iptal edilirse yazılan taslak korunur.
- Passkey yoksa şifre formu; o da yoksa tam giriş ekranına yönlendirme var.

## Testler

- Normal taze oturum: yazma açık.
- 8 günlük oturum: `verification_required`; RLS yazmayı reddetti.
- Grant eklendi: `write_grant`; yazma başarılı.
- Grant her yazmada 30 dakikaya uzadı.
- 31 günlük oturum: `session_expired`; yazma reddedildi.
- `/api/write-grant` şifreyle yeniden giriş oturumu ile 200 döndü.
- Canlı arayüzde 8 günlük admin oturumunda yazma modalı açıldı.

## Sınırlar

- Admin panel RPC'leri ayrıca yazma grantı kontrol etmiyor; panel Cloudflare Access + admin rolüyle korunuyor. Admin içerik yazma eşiği 1 gün/10 dakika.
- Passkey uçtan uca gerçek cihazla test edilmedi; mevcut passkey istemci akışı ve endpoint'in AMR kontrolü kullanılıyor.
