# Akış Konumu Filtresi — 2026-12-05

## Uygulama

- Onaylanan 8 numaralı tasarım uygulandı.
- Mahalle/İlçe/İl filtreleri akışın en üstünden alınıp **arama çubuğunun hemen üstüne** taşındı.
- Yeni filtre kartı:
  - “Akış konumu” başlığı,
  - `Yalova › Çiftlikköy › Sahil` breadcrumb’ı,
  - iki satırlı düğmeler: `Mahallem / Sahil`, `İlçem / Çiftlikköy`, `İlim / Yalova`,
  - “Buradaki seçim yalnızca görünen akışı filtreler; paylaşım kapsamını değiştirmez.” açıklaması
  içeriyor.
- Aktif kapsam hem breadcrumb’da hem ilgili düğmede vurgulanıyor.
- Filtre, akış kaydırma animasyonunun içinde kaldığı için kapsam değiştirme davranışı korundu.
- Arama çubuğu filtrenin hemen altında yer alıyor.

## Testler

- Filtre arama çubuğunun üstünde render ediliyor.
- Eski üstteki Mahalle/İlçe/İl düğmeleri kaldırıldı; tekrar yok.
- 3 filtre düğmesi de çalışıyor.
- İlçe seçiminde aktif düğme `İlçem / Çiftlikköy` oldu; arama alanı korundu.
- Breadcrumb aktif kapsamı vurguluyor.
- Masaüstü 1200 px ve mobil 390 px’te yatay taşma yok.
- Konsol hatası yok.

Sürüm: `app.js?v=202`, `styles.css?v=119`
