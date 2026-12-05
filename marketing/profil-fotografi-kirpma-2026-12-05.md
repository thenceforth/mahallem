# Profil Fotoğrafı Boyutları ve Kırpma — 2026-12-05

## Kurum ve işletme profilleri

- Yükleme alanında boyutlar açıkça belirtiliyor:
  - Önerilen: **512 × 512 px kare**
  - Minimum: **200 × 200 px**
  - Maksimum dosya: **2 MB**
  - Format: **JPG, PNG, WebP**
- Yüklemeden önce zorunlu **kare kırpma ekranı** açılıyor.
- Kırpma ekranında:
  - fotoğraf sürüklenerek konumlandırılıyor,
  - %100–%250 yakınlaştırma yapılıyor,
  - canlı kare önizleme ve üçler kılavuzu gösteriliyor.
- Sonuç **512 × 512 px PNG** olarak kaydediliyor; saydam PNG logolar korunuyor.
- 200×200 altı fotoğraflar hata mesajıyla reddediliyor.
- 2 MB üstü ve desteklenmeyen formatlar yine reddediliyor.

## Uygulandığı yerler

- Kurum yönetimi → Profil fotoğrafı
- İşletme paneli → Profil fotoğrafı

## Teknik

- Kırpma görseli için CSP `img-src` değerine `blob:` eklendi.
- Kırpılan görsel doğrudan Storage’a yükleniyor; ek sunucu işlemi gerekmiyor.

## Testler

- Kurum yönetiminde 1200×800 test görseli yüklendi; kırpma ekranı açıldı.
- Yakınlaştırma çalıştı.
- Sonuç 512×512 PNG olarak yüklendi.
- 100×100 görsel “en az 200 × 200 px” hatasıyla reddedildi.
- İşletme panelinde kırpma ekranı ve boyut bilgisi doğrulandı.
- Mobilde 390 px’te yatay taşma/konsol hatası yok.
- Test kurumu logosu test sonrası geri yüklendi.

Sürüm: `app.js?v=199`, `styles.css?v=118`
