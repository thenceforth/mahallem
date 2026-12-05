# Davet Kartı Sağ Panele Taşındı — 2026-12-05

## Değişiklik

- Sağ paneldeki “Kurallar” kartı kaldırıldı.
- “Mahallene komşu davet et” / “WhatsApp’tan davet et” kartı akıştan alınıp sağ panelde “Kurallar”ın yerine taşındı.
- Sağ panelde ayrıca altta duran eski “Komşularını davet et” kartı kaldırıldı; tek davet kartı kaldı.
- Akış içindeki geniş davet banner’ı kaldırıldı; böylece akış, filtre ve arama alanı sadeleşti.
- Davet kartı:
  - komşu ikonu,
  - “Mahallene komşu davet et” başlığı,
  - “WhatsApp’tan tek dokunuşla paylaş; mahallen büyüsün.” açıklaması,
  - tam genişlik “WhatsApp’tan davet et” butonu
  içeriyor.
- Misafir mahalle görünümünde de “Kurallar” kaldırıldı; davet kartı korunuyor.

## Testler

- Sağ panel sırası: Bölge istatistikleri → Mahallene komşu davet et → Mahalle işletmeleri → Etkinlik takvimi.
- “Komşuna saygı...” metni sayfada yok.
- Akışta `.prod-invite-banner` kalmadı.
- Sağ panelde davet kartı görünüyor.
- Akış filtresi arama çubuğunun üstünde kalmaya devam ediyor.
- Masaüstünde yatay taşma/konsol hatası yok.

Sürüm: `app.js?v=203`, `styles.css?v=120`
