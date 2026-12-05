# Kurum Yöneticileri ve Sahiplik Devri — 2026-12-05

## Admin paneli

- Belediyeler ve Muhtarlıklar sekmelerinde her kurum kartına **Yöneticiler** butonu eklendi.
- Butonla açılan pencerede:
  - kurum sahibi,
  - kurum sahibinin e-posta ve MH numarası,
  - tüm aktif yöneticiler,
  - rol, paylaşım yetkisi ve e-posta bilgileri
  görülebiliyor.
- Admin buradan:
  - yönetici ekleyebiliyor,
  - yönetici çıkarabiliyor,
  - paylaşım yetkisini açıp kapatabiliyor,
  - sahipliği başka bir onaylı sakine devredebiliyor.

## Sahiplik ve ayrılma güvenliği

- Kurum sahibi hesabı doğrudan silinemiyor.
  - Kendi hesabını silmek isteyen kurum sahibine önce sahiplik devri yapması söyleniyor.
  - Admin panelinden sahibi olan bir hesap silinmek istenirse işlem **409** ile durduruluyor.
- Veritabanında `institutions.owner_id` yabancı anahtarı `ON DELETE CASCADE` yerine **`ON DELETE RESTRICT`** yapıldı. Böylece sahibin hesabı silinse bile belediye/muhtarlık kaydı ve gönderileri kaybolmuyor.
- Admin sahipliği devrettiğinde eski sahip otomatik olarak **yönetici** rolüne düşüyor. Admin isterse eski sahibi daha sonra çıkarabiliyor.
- Kurumdan çıkarılan sakinin:
  - kurum üyeliği silinir,
  - hesap değiştiricide kurum görünmez,
  - kurum adına paylaşım yetkisi sunucuda reddedilir.
- Hareketsizlik nedeniyle otomatik hesap silme işi, bir kurumun sahibi olan hesapları atlıyor.

## Testler

- Admin belediyeler sekmesinde “Yöneticiler” butonu ve pencere açıldı.
- Test kurumunun sahibi ve e-posta bilgisi görüntülendi.
- Geçici onaylı sakin oluşturuldu ve admin arayüzünden kurum sahipliği ona devredildi.
- Sahiplik devredildikten sonra admin otomatik yönetici rolüne düştü.
- Sahip olan geçici hesap için admin silme endpoint’i **409** döndü.
- Aynı hesap kendi hesabını silmeye çalıştığında **409** döndü.
- Doğrudan auth kullanıcı silme denemesi FK `ON DELETE RESTRICT` ile engellendi.
- Test sonunda sahiplik admin hesabına geri devredildi; geçici yönetici ve kullanıcı temizlendi.

## Sürüm

- `app.js?v=200`, `styles.css?v=118`, `admin.js?v=28`
- Migration: `122_admin_institution_managers.sql`
