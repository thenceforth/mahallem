# Bağlam Geçişleri — 5 Tasarım Demosu — 2026-12-05

Canlı URL: https://mahallemiz.net/demo-baglam

## Amaç

Aynı bağlam değiştirme deneyimi üç hesap türünü kapsıyor:

- **Sakin:** ana mahalle ↔ misafir mahalle
- **İşletme yetkilisi:** yetkili olduğu işletmeler arasında geçiş
- **Kurum yetkilisi:** yetkili olduğu kurumlar arasında geçiş

Her kullanıcı yalnızca kendi yetkili olduğu bağlamları görür. Seçimden sonra ortak bir “el değiştirme” animasyonu gösterilir; yetkiler ve görünüm değişir.

## 5 akış

### G1 — Açılır panel
Sağ üstteki bağlam düğmesi gruplanmış panel açar. Kişisel / İşletmelerim / Kurumlarım. Hızlı ve az yer kaplar.

### G2 — Bağlam kartları
Merkezî modal; kişisel, işletme ve kurum grupları iki sütunlu kart düzeninde. Roller ve yetkiler daha görünür.

### G3 — Komut paleti
Arama kutusuna mahalle/işletme/kurum adı yazılarak geçiş. Çok sayıda işletme/kurum yetkisi olanlar için.

### G4 — Alt sayfa
Mobil odaklı; mevcut bağlam özeti üstte, tüm bağlamlar altta. Tek elle kullanım.

### G5 — Bağlam rayı
Bağlamlar üstte yatay kart rayı olarak görünür. Tek tıkla geçiş; sık bağlam değiştirenler için.

## Ortak işlevler

- Kişisel ana mahalle ve misafir mahalle bağlamları
- İşletmelerim grubu: işletme sahibi / yetkili rolleri
- Kurumlarım grubu: kurum sahibi / yetkili rolleri
- Seçili bağlamın rolü ve yetkisi
- Geçişte ortak el değiştirme ekranı:
  - kaynak → hedef bağlam
  - “İşletme moduna geçiliyor / Kurum moduna geçiliyor / Misafir mahalleye geçiliyor”
  - ilerleme animasyonu
- Misafir mahallede yalnızca okuma; ana mahalleye dönüş kısayolu
- İşletme modunda işletme profili/web sitesi/duyuru eylemleri
- Kurum modunda resmî duyuru alanı
- Mobil/masaüstü uyumlu
- Gerçek hesap değişmez; hiçbir veri kaydedilmez

## Testler

- 5 tasarım sekmesi açıldı.
- Sakin → misafir mahalle geçişi yapıldı; okuma bandı göründü.
- Sakin → işletme geçişi yapıldı; işletme modu ve eylemleri göründü.
- Sakin → kurum geçişi yapıldı; resmî kurum bandı göründü.
- G3 aramasında “kahve” filtresi çalıştı.
- G4 alt sayfa düzeni düzeltildi.
- Mobil 390 px’te yatay taşma yok.
- Konsol hatası yok.

Teknik: `prod/demo-baglam.html`, `prod/demo-baglam.js`, noindex/no-store.
