# Hibrit Odak Çubuğu Varyasyonları — 2026-12-05

Canlı URL: https://mahallemiz.net/demo-hibrit

2C’nin kapsam hissi, 2B’nin hızlı kategori düğmeleri ve 2D’nin gönder aksiyonu tek çubukta birleştirildi.

## H1 — Tek satır hibrit
Konum pini + “Sahil Mahallesi’ne yaz…” + İl geneli rozeti + üç hızlı kategori ikonu + gönder balonu. En dengeli düzen. Kapalı ~52 px.

## H2 — Bölümlü hibrit
Solda yeşil kapsam bölümü, ortada yazma daveti, sağda kategori ikonları ve gönder. Daha yapılı/kurumsal. Kapalı ~52 px.

## H3 — Etiketli kısayol
Hızlı kategoriler ikon + etiket olarak: Sohbet, Duyuru, Etkinlik. Ne yaptığı ilk bakışta anlaşılır. Kapalı ~54 px.

## H4 — Yüzen hibrit
Açık yeşil zemin, yüzen kapsam pini, beyaz kısayol grubu ve gönder balonu. Daha yumuşak görünüm. Kapalı ~52 px.

## H5 — İki satır hibrit
Üstte kapsam + gönder, altta ikonlu mini kategori satırı. Biraz daha yüksek (~70 px) ama kategoriye en hızlı erişim.

## Ortak davranış

- Kapalıyken az yer kaplar, tıklanınca açılır.
- Hızlı kategori düğmesi seçili kategoriyle açar.
- Gönder balonu paylaşım alanını açar.
- Kategori seçimi, yazma, karakter sayacı, Paylaş demo bildirimi.
- Kapalı yükseklik karşılaştırma şeridi.
- Mobil/masaüstü uyumlu; gerçek veri kaydedilmez.

## Testler

- H1–H5 açıldı.
- Kategori kısayolları seçili kategoriyle açtı.
- Açılma/kapanma ve geçişler çalıştı.
- Karakter sayacı güncellendi.
- Mobil 390 px’te taşma/konsol hatası yok.

Teknik: `prod/demo-hibrit.html`, `prod/demo-hibrit.js`, noindex/no-store.
