# H4 Hibrit Paylaşım Çubuğu Üretime Alındı — 2026-12-05

## Uygulanan

H4 hibrit tasarımı bireysel akış paylaşım alanına uygulandı.

- Kapalıyken tek satır paylaşım çubuğu.
- Sol tarafta konum pini ve “<Mahalle> mahallesine yaz…”.
- “İl geneli” kapsam rozeti.
- Sohbet / Duyuru / Etkinlik hızlı kategori ikonları.
- Sağda gönder balonu; tıklayınca alanı açar/kapatır.
- Kategori kısayoluna basınca seçili kategoriyle açılır.
- Açık görünümde mevcut tüm paylaşım işlevleri korunuyor:
  - kategori seçimi
  - metin
  - etkinlik tarih/saat/yer alanları
  - dinamik anket oluşturucu
  - Paylaş butonu
- Paylaşımdan sonra alan otomatik olarak kapalı hâle dönüyor.
- Mobil ve masaüstü uyumlu.

## Teknik

- `prod/app.js` v206
- `prod/styles.css` v122
- H4 markup, davranış ve stilleri eklendi.
- Kurum duyuru formu kendi yapısında bırakıldı.

## Testler

- Başlangıçta kapalı bar göründü.
- Bar tıklanınca açıldı.
- Etkinlik kısayolu kategoriyi seçti ve etkinlik alanlarını gösterdi.
- Anket kategori seçiminde dinamik seçenek alanları göründü.
- Paylaş butonuyla test gönderisi oluşturuldu; alan kapalı hâle döndü.
- Test gönderisi temizlendi.
- Mobil 390 px’te yatay taşma yok.
- Konsol hatası yok.

Görsel: `marketing/audit/h4-uygulama.png`
