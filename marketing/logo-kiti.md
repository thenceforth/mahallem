# Mahallemiz Kurumsal Logo Kiti

Güncelleme: 7 Aralık 2026

Tek kaynak logo: `prod/brand/logo-mark.svg`

## Tasarım

- Zemin: `#16694C` (Mahallemiz yeşili)
- Ev çizgisi: `#F7F3EC` (krem)
- Yuvarlatılmış kare: `rx 120 / 512`
- Ev çizgisi: 32 px stroke, yuvarlak uç ve birleşim
- Eski krem hale ve altın nokta kaldırıldı; tüm yüzeylerde aynı sade mark kullanılıyor.

## Dosyalar

| Dosya | Kullanım |
|---|---|
| `prod/brand/logo-mark.svg` | Ana vektör mark; web başlığı, e-posta, sosyal profil |
| `prod/favicon.svg` | Tarayıcı favicon'u (aynı mark) |
| `prod/favicon.ico` | 16/24/32/48/64 px çok boyutlu favicon |
| `prod/brand/logo-mark-1024.png` | Yüksek çözünürlüklü ana PNG |
| `prod/brand/logo-mark-512.png` | Genel amaçlı PNG |
| `prod/brand/logo-mark-256.png` | E-posta / sunum / sosyal |
| `prod/brand/logo-mark-128.png` | Küçük PNG |
| `prod/brand/logo-mark-64.png` | E-posta başlığı ve küçük kullanım |
| `prod/brand/logo-mark-32.png` | 32 px önizleme |
| `prod/brand/logo-mark-16.png` | 16 px favicon önizlemesi |
| `prod/icons/icon-192.png` | PWA |
| `prod/icons/icon-512.png` | PWA / structured data / sosyal profil |
| `prod/icons/icon-maskable-512.png` | Android maskable PWA |
| `prod/icons/apple-touch-icon.png` | iOS ana ekran |
| `prod/og-image.png` | 1200×630 Open Graph / X kartı |

## Kullanım ölçüleri

- Site başlığı: **22 px**
- Landing footer: **18 px**
- E-posta başlığı: **34 px** (64 px kaynak)
- PWA: manifest üzerinden 192/512
- Sosyal profil: 512×512 kare

## Renkler

- Yeşil: `#16694C`
- Krem: `#F7F3EC`
- Sayfa kremi: `#F6F1E7`
- Metin: `#173F32`

## Notlar

- Logoyu yeniden üretirken `prod/brand/logo-mark.svg` tek kaynak kabul edilmeli.
- Eski `icon-512.png` dosyasındaki krem hale/altın nokta kullanılmamalı.
- Statik varlıklar güncellendiğinde `sw.js` cache sürümü ve ikon URL'lerindeki `?v=` parametresi artırılmalı.
- Sosyal medya profil görselleri için `prod/icons/icon-512.png` kullanılabilir.


## Kodda kullanım (Claude / DSH)

Ortak global yardımcı: `prod/brand/brand.js`

ES module (Claude / modern modüller): `prod/brand/brand.mjs`

```html
<script src="/brand/brand.js?v=1"></script>
```

```js
// 22 px başlık logosu
MHBrand.logoImg(22)

// sadece SVG yolu
MHBrand.logoUrl()

// 512 px PWA/sosyal profil PNG'si
MHBrand.logoPngUrl()
```

Yeni bir modül veya sayfa eklerken logo yolunu elle yazmak yerine `MHBrand.logoImg()` kullanılmalı. E-posta şablonlarında `functions/_lib/email-layout.js` içindeki başlık logosu kullanılır; ayrıca logo kopyalanmamalı.


### ES module kullanımı

```js
import { BRAND, logoImg, logoUrl } from '/brand/brand.mjs';

logoImg(22);
logoUrl();
BRAND.colors.green;
```
