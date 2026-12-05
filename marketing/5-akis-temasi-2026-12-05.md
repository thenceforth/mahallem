# 5 Akış Teması — 2026-12-05

Canlı galeri: https://mahallemiz.net/akis-temalari

## Değişiklik

Panel/dashboard yönü bırakıldı. Site doğrudan **akış** ile açılıyor; KPI veya kontrol paneli yok.

- Arama alanı her temada ve her ekranda görünür.
- A1: klasik üç sütun (sol menü + üst arama + akış + sağ sütun).
- A2: geniş arama şeridi + ince ikon rayı + iki sütunlu kart akışı.
- A3: mahalle bağlam şeridi + bölüm sekmeleri + akış.
- A4: serif editoryal akış + gündem sütunu.
- A5: ince ikon rayı + ortalanmış tek sütun.

## Mobil açılır alt menü

Mobil önizlemede alt menü gerçekten çalışır:

- **Mahalle**, **Mesajlar**, **Bildirimler** ve **Menü** butonları yukarı açılan panel oluşturur.
- **Mesajlar** panelinde son konuşmalar listelenir.
- Bir konuşmaya tıklanınca **sohbet sayfası** açılır.
- Geri butonuyla mesajlar listesine veya akışa dönülür.
- Arama alanı alt sayfalarda da görünür kalır.

## Testler

- 5 tema açıldı.
- Masaüstü ve mobilde arama alanı mevcut.
- Mobil alt menü: 5 buton, açılır panel, mesaj listesi, sohbet sayfası doğrulandı.
- Konsol hatası yok.
- Taşma yok.

Teknik: `prod/akis-temalari.html`, `prod/akis-temalari.js`, noindex/no-store.
