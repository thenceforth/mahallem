# Anket Seçenekleri — 5 Etkileşimli Demo
Tarih: 2026-12-05

Demo URL: https://mahallemiz.net/demo-anket

## Demolar

1. **WhatsApp tarzı temel akış** — 2–12 seçenek, ekle/kaldır, tek seçim, canlı önizleme.
2. **Tek / çok seçim** — tek seçim ile birden fazla seçim arasında geçiş; önizlemede checkbox/radio davranışı.
3. **Sıralanabilir seçenekler** — seçenekleri yukarı/aşağı taşıma; önizleme sırası da değişiyor.
4. **Toplu seçenek ekleme** — her satıra bir seçenek yazıp toplu ekleme; tekrarlar ve 12 sınırı korunuyor.
5. **Adım adım anket sihirbazı** — Soru → Seçenekler → Önizleme/yayınla adımları; adım doğrulamaları.

## Ortak işlevler

- En az 2, en fazla 12 seçenek.
- Seçenek silme; 2’nin altına inememe.
- 80 karakter seçenek sınırı.
- Tek/çok seçim modu ve simülasyon oyları.
- Canlı anket önizlemesi.
- Sıfırlama ve demo yayınlama.
- Mobil/masaüstü uyumlu.
- Demo sayfası noindex; hiçbir veri kaydetmiyor.
- İşlemler tamamen tarayıcı içinde; backend çağrısı yok.

## Teknik

- `prod/demo-anket.html`
- `prod/demo-anket.js`
- `_headers` ile noindex/no-store
- CSP uyumlu harici JS.

## Testler

- 5 sekme açıldı.
- Seçenek ekleme 3 → 5 olarak doğrulandı.
- Oylama simülasyonu toplam oyu güncelledi.
- Çok seçim modunda iki seçenek seçildi.
- Sıralama değişti.
- Toplu ekleme 3 yeni seçenek ekledi.
- Sihirbaz 1 → 2 → 3 adımlarını geçti.
- Konsol hatası yok.


## Birleşik akış (6)

1, 2 ve 3 numaralı demoların özellikleri tek akışta birleştirildi:

- Seçenek ekle/kaldır (2–12)
- Tek / çok seçim geçişi
- Seçenekleri yukarı/aşağı sıralama
- Canlı önizleme
- Simülasyon oyları ve sıfırlama
- 80 karakter sınırı

Canlı URL: `https://mahallemiz.net/demo-anket#6`

Test: 6 sekme listelendi; birleşik akışta mod değişti, seçenek sırası değişti, yeni seçenek eklendi ve önizleme güncellendi. Konsol hatası yok.
