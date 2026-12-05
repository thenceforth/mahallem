# A1 Masaüstü + Mobil Demo — 2026-12-05

Canlı demo: https://mahallemiz.net/a1-demo

A1 akış teması, masaüstü ve mobil birlikte interaktif demo.

## Görünüm

- Varsayılan: **Masaüstü + Mobil yan yana**
- Üstteki geçiş: Yan yana / Masaüstü / Mobil
- Masaüstünde A1 üç sütunlu akış; solda menü, üstte arama ve bağlam şeridi, sağda widget sütunu.
- Mobilde akışa açılan uygulama görünümü.
- Arama alanı iki görünümde de görünür.

## Mobil üst bar

Tek sırada:

1. Mahallemiz logosu
2. Mahallemiz yazısı
3. Uygulamayı indir
4. Bildirim zili + okunmamış sayısı
5. Üç çizgi menü

Bağlam geçişleri (Misafir / İşletme / Kurum / Ana mahalle) üstte. Akış başlığı altındaki hesap geçişi kaldırıldı.

## Alt menü

**Akış solda** olacak şekilde:

1. Akış
2. Mahalle
3. Mesajlar + **Gruplar** alt etiketi
4. Widget

Menü butonu alt menüden kaldırıldı; üstteki üç çizgi menüsü kullanılıyor.

- Mahalle panelinde Akış linki yok; Etkinlikler, Kurumlar, İşletmeler ve Komşular/Gruplar var.
- Mesajlar paneli **Mesajlar / Gruplar** sekmelerine ayrıldı.
- Grup seçilince grup sohbet sayfası açılıyor.
- Widget sayfasında 6 widget kartı ve “Ekle” aksiyonu var.

## Diğer

- Zil açılır bildirim penceresi; okundu işaretleme.
- Uygulama indir → QR + mağaza paneli.
- Masaüstündeki bağlam şeridi tıklanabilir; mobil ve masaüstü başlığı birlikte değişiyor.
- Konsol hatası yok.

## Test

- 1200 px: yan yana görünümde taşma yok (scrollWidth 1200).
- Masaüstü tek görünüm 1060 px genişlik.
- Mobil tek görünüm.
- Alt menü 4 düğme; Akış solda.
- Mesajlar/Gruplar sekmeleri, grup sohbeti ve widget sayfası doğrulandı.
