# Hareketsiz Hesap Saklama ve Silme

Tarih: 2026-12-04

## Politika

Türkiye'de sosyal ağ hesapları için doğrudan sabit bir hareketsizlik süresi öngören genel bir kanun hükmü bulunmuyor. KVKK'nın veri minimizasyonu ve saklama süresinin sınırlandırılması ilkelerine uygun bir saklama politikası uygulanıyor.

- Hareketsizlik süresi: **24 ay (730 gün)**
- İlk e-posta uyarısı: silme tarihinden **30 gün önce**
- Son e-posta uyarısı: silme tarihinden **7 gün önce**
- Kullanıcı uyarıdan sonra giriş yaparsa silme iptal edilir.
- Yönetici hesapları otomatik silme kapsamı dışında.
- E-postası doğrulanmamış ve askıda olan hesaplar otomatik işlemden çıkarılır.
- 5651 kapsamındaki trafik kayıtları ilgili mevzuattaki saklama süresine tabidir.

## Uygulama

- `account_inactivity_notices` tablosu eklendi.
- `internal_inactivity_scan` günlük tarama yapar; ilk uyarı, son uyarı ve silme listelerini üretir.
- Worker günlük `0 6 * * *` cron'unda çalışır.
- Uyarı e-postaları Resend üzerinden gönderilir; tek tık giriş bağlantısı içerir.
- Silme işlemi Supabase Auth admin API ile yapılır; profil ve ilişkili veriler cascade kurallarıyla kaldırılır, newsletter kaydı temizlenir.
- E-posta gönderilemezse hesap silinmez; uyarı durumu tekrar denenmek üzere geri alınır.
- Worker endpoint: `POST /api/retention/run` (NEWSLETTER_ADMIN_TOKEN korumalı).

## Yapılandırma

- `ACCOUNT_INACTIVITY_DAYS=730`
- `ACCOUNT_INACTIVITY_WARNING_DAYS=30`
- `ACCOUNT_INACTIVITY_FINAL_DAYS=7`
- `ACCOUNT_INACTIVITY_DELETE_ENABLED=true`

## Test

- Geçici kullanıcı 25 ay hareketsiz olarak ayarlandı.
- Tarama: `first_warning` üretti; uyarı kaydı oluştu.
- `delete_after` 6 gün ileri alındı: `final_warning` üretti.
- Süre geçmişe alındı: `delete` üretti.
- Test kullanıcısı ve kayıtları temizlendi.
- Canlı worker endpoint ilk testi: `{"ok":true,"warned":0,"finalWarned":0,"deleted":0,"skipped":0,"errors":[]}`
- Mevcut 24 ayı aşan aday hesap: 0.

### Worker silme testi

- Geçici kullanıcı için süresi geçmiş `final` kayıt oluşturuldu.
- Canlı worker endpoint çalıştırıldı: `deleted: 1`
- Supabase Auth kullanıcısı silindi, uyarı kaydı `deleted` durumuna geçti.
- Test kayıtları temizlendi.

## Hukuki not

Bu bir ürün saklama politikasıdır; hukuki danışmanlık değildir. Süre ve metinler KVKK aydınlatma metni ile birlikte değerlendirilmelidir.
