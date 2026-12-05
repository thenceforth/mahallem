# 10 Yapısal Tema Galerisi — 2026-12-05

Canlı galeri: https://mahallemiz.net/tema-galerisi

## Amaç

Önceki galeri ağırlıklı olarak renk paletleri üzerinden ayrışıyordu. Bu galeride:

- **Renk paleti tek ve sabit:** Zeytin teması.
- 10 tema yalnızca **gezinme, düzen, içerik hiyerarşisi, akış biçimi, sağ sütun ve mobil menü** üzerinden ayrışıyor.

## 10 yapısal tema

1. **Klasik üç sütun** — Sol menü, orta akış, sağ sütun.
2. **Üst şerit** — Gezinme üstte, geniş akış, ince sağ sütun.
3. **Bölünmüş panel** — Solda sabit bağlam paneli, sağda geniş akış.
4. **Dergi** — Serif başlıklar, haber akışı, gündem sütunu.
5. **Pano** — Gönderiler kart grid’inde, filtre şeridi üstte.
6. **Odak akışı** — İnce ikon rayı, ortalanmış tek sütun.
7. **Kontrol paneli** — Mahalle metrikleri + akış + widget sütunu.
8. **Harita** — Yarı harita, yarı konumlu akış.
9. **Zaman tüneli** — Tarih rayı boyunca kronolojik akış.
10. **Sekmeli akış** — Akış / Mahalle / Kurumlar / İşletmeler sekmeleri.

## Galeri

- Masaüstü / Yan yana / Mobil görünüm toggle’ı
- Her temada aynı Zeytin paleti
- Aynı gerçekçi mock içerik
- 10 sekme ve doğrudan bağlantı desteği

## Testler

- 10 tema açıldı.
- Yapı farkları doğrulandı:
  - 01: sol menü + sağ sütun
  - 02: üst şerit
  - 03: sol bağlam paneli
  - 04: editoryal akış
  - 05: kart grid
  - 06: ince ray + ortalı akış
  - 07: dashboard metrikleri
  - 08: harita paneli
  - 09: tarih rayı
  - 10: sekmeler
- Mobil görünümlerde taşma yok.
- Konsol hatası yok.

Teknik: `prod/tema-galerisi.html`, `prod/tema-galerisi.js`, noindex/no-store.
