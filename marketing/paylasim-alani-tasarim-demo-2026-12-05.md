# Paylaşım Alanı Tasarım Demoları — 2026-12-05

Canlı URL: https://mahallemiz.net/demo-paylasim

## 5 tasarım

1. **Dengeli kart** — Kategori pill’leri, yazma alanı, görünürlük bilgisi, karakter sayacı ve sağa yerleşik Paylaş butonu.
2. **Odak modu** — Kapalıyken ince davet çubuğu; tıklanınca kategori + yazma alanı + eylem satırı açılır.
3. **Sohbet kartı** — Avatar ve kişisel hitap; kategori seçimi, yazma alanı ve tam genişlik buton.
4. **Editör kartı** — Büyük başlık, altı çizili kategoriler, ferah yazma alanı ve minimal alt satır.
5. **Kompakt araç çubuğu** — Yatay kategori şeridi, kısa yazma alanı, tek satır eylem çubuğu; mobil odaklı.

## Ortak işlevler

- Kategori seçimi ve aktif kategori vurgusu
- Yazma alanı ve karakter sayacı (5000)
- Paylaşımın il genelinde görüneceği bilgisi
- Paylaş butonu ve demo geri bildirimi
- Mobil/masaüstü uyumlu
- Odak modunda açılma animasyonu
- Hiçbir veri kaydedilmez; gerçek paylaşım gönderilmez

## Teknik

- `prod/demo-paylasim.html`
- `prod/demo-paylasim.js`
- `_headers` noindex/no-store
- CSP uyumlu harici JS

## Testler

- 5 sekme açıldı.
- Kategori değişimi çalıştı.
- Yazınca karakter sayacı güncellendi.
- Odak modu açıldı.
- Paylaş butonu demo bildirimi gösterdi.
- Mobilde 390 px’te taşma/konsol hatası yok.
