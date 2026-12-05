# Kurum Hesabı ve Belediye Yönetimi — 2026-12-05

## Model

- Kurum hesabı, onu kuran sakin hesabının altında **ayrı bir yönetim alanı** olarak durur.
- Sakin hesabı kuruma sahip olabilir; kurum hesabı sakin hesabının yerine geçmez.
- Bir kurumda birden fazla sakin yetkilendirilebilir.
- Kurum sahibi:
  - iletişim bilgilerini düzenler,
  - sakin numarasıyla yetkili ekler,
  - rol (yönetici/personel) ve paylaşım yetkisi verir,
  - yetkiliyi çıkarır.
- Kurum adına paylaşım yalnızca sahip veya `can_publish` yetkisi verilmiş üyeler tarafından yapılabilir.
- Kurum hesaplarında mahalle değişikliği yoktur; yayınlar kurumun bağlı olduğu il/ilçe üzerinden yapılır.

## Gizlilik

- Akış RPC'leri kurum gönderilerinde gerçek sakinin `author_id`, `author_display`, `author_no` ve doğrulama bilgisini **null/maskeli** döndürür.
- `posts` tablosunda yazar kolonlarının doğrudan SELECT yetkisi `authenticated` rolünden kaldırıldı.
- Gerçek paylaşan kimliği yalnızca `institution_management_data` RPC'si ile kurum sahibine/platform yöneticisine açılır.
- Kurum kartı ve gönderi başlığından açılan bilgi penceresinde yalnızca herkese açık iletişim bilgileri gösterilir.

## Testler

- Test Belediyesi (Deneme) aktif ve onaylı; iletişim bilgileri kaydedildi.
- Geçici doğrulanmış sakin eklendi; kurum listesinde göründü, paylaşım yetkisi verildi.
- Yetkili sakin kurum adına paylaşım yaptı; paylaşım yönetim ekranında gerçek yazarıyla göründü.
- Paylaşım yetkisi kaldırıldığında RPC `Bu kurum için duyuru gönderme yetkin yok.` hatası verdi.
- Yetkili olmayan sakin `institution_management_data` çağrısında 403 aldı.
- Yazar kolonları doğrudan tablo sorgusunda 403 döndü.
- Kurum bilgi penceresi, iletişim bilgileri ve mobil görünüm test edildi; konsol hatası/yatay taşma yok.
- Geçici yetkili ve test gönderileri temizlendi; test kurumu kaldı.

## Sürüm

- `app.js?v=195`, `styles.css?v=116`
- Migration:
  - `117_institution_account_management.sql`
  - `118_institution_author_privacy.sql`
  - `119_post_author_column_privacy.sql`
  - `120_institution_owner_membership_backfill.sql`
  - `121_drop_legacy_institution_publish_overloads.sql`
