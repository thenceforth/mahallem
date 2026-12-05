# Mobil Üst Çubuk Bağlam Kartı Düzeltmesi — 2026-12-05

## Bulgu

Mobilde (`<=760px`) sol menü üst çubuğa dönüşüyor. Bağlam değiştirici kartı da bu üst çubukta render ediliyordu; ayrıca akış başlığındaki bağlam düğmesi vardı. Bu nedenle üst çubukta:

- Marka
- Bağlam kartı
- Kurulum düğmesi
- Hamburger menü

aynı satıra sıkışıyor, sağdaki menü düğmesi kırpılıyordu. Sayfada yatay taşma olmasa da üst çubuk taşmış görünüyordu.

## Düzeltme

- `<=760px` genişlikte sol/üst çubuktaki `.prod-context-trigger` gizlendi.
- Mobilde bağlama erişim:
  - Akış başlığındaki bağlam düğmesi
  - İşletmeler işletme başlığındaki bağlam düğmesi
  - Hamburger menüdeki “Bağlam: …” maddesi
- Masaüstünde sol menüdeki bağlam kartı korunuyor.

## Test

- Mobil 390 px: üst çubukta marka, kurulum ve hamburger menü sığıyor.
- Yatay taşma yok (`scrollWidth = innerWidth = 390`).
- Akış bağlam düğmesi mevcut.
- Konsol hatası yok.

Sürüm: `styles.css?v=128`

Görsel: `marketing/audit/site-mobil-feed-fix.png`
