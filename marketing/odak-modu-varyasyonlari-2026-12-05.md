# Odak Modu Varyasyonları — 2026-12-05

Canlı URL: https://mahallemiz.net/demo-odak

2 numaralı odak modu tasarımından 5 varyasyon hazırlandı. Tümü kapalıyken az yer kaplar ve tıklanınca açılır.

## Varyasyonlar

### 2A — Sade odak çubuğu
Avatar + tek satır “Mahallene bir şey söyle…” + artı. En minimal görünüm. Kapalı yükseklik ~51 px.

### 2B — Hızlı kategori çubuğu
Kapalı çubukta sohbet, duyuru ve etkinlik ikonları var. Kategoriye basınca o kategori seçili olarak açılır. Kapalı yükseklik ~51 px.

### 2C — Kapsam odaklı çubuk
Konum ikonu ve “İl geneli” rozeti, paylaşımın kapsamını kapalıyken de gösterir. Kapalı yükseklik ~51 px.

### 2D — Gönder çubuğu
Sağdaki yeşil gönder balonu çubuğa aksiyon hissi verir; tıklayınca açılır. Kapalı yükseklik ~51 px.

### 2E — Mini kategori satırı
Kapalıyken bile duyuru, etkinlik ve anket kısayolları görünür. Biraz daha yüksek (~70 px) ama kategoriye en hızlı erişim.

## Ortak davranış

- Tıklayınca açılma; karta tekrar tıklayınca kapanma
- Kategori seçimi ve yazma alanı
- Karakter sayacı
- Paylaşımın il geneli görünürlüğü bilgisi
- Demo paylaş butonu
- Kapalı yükseklik karşılaştırma şeridi
- Mobil/masaüstü uyumlu
- Gerçek veri kaydedilmez

## Testler

- 5 varyasyon açıldı.
- Tıklayınca açılma/kapanma çalıştı.
- 2B hızlı kategori seçimi çalıştı.
- 2E mini kategori seçimi çalıştı.
- Karakter sayacı güncellendi.
- Demo paylaşım bildirimi çalıştı.
- Mobil 390 px’te taşma/konsol hatası yok.

Teknik: `prod/demo-odak.html`, `prod/demo-odak.js`, noindex/no-store.
