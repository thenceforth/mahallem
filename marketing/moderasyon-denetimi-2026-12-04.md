# Moderasyon Anahtar Kelime Genişletmesi

Tarih: 2026-12-04

## Sonuç

- Toplam moderasyon terimi: **218**
- Aktif terim: **216**
- Önceki durum: 44 terim
- Kullanıcı tarafından eklenen terimler korundu; yeni migration mevcut kayıtların üzerine yazmadı.

## Kategoriler

- `fraud`: 61
- `harassment`: 37
- `threat`: 33
- `spam`: 31
- `illegal`: 30
- `adult`: 19
- `genel` (kullanıcı terimleri): 5

## Eklenen kapsamlar

- Bahis, kumar, kripto ve yatırım dolandırıcılığı
- Sahte kargo, banka, e-Devlet, icra ve OTP mesajları
- Tehdit, şiddet ve silah/patlayıcı ifadeleri
- Uyuşturucu, sahte belge ve kaçakçılık ifadeleri
- Cinsel/adult içerik
- Hakaret, ayrımcılık ve nefret ifadeleri
- Takipçi/beğeni satışı ve spam çağrıları
- Türkçe karakter/boşluk varyasyonları için mevcut `moderation_compact` normalizasyonu kullanılıyor.

## Admin panel iyileştirmesi

- Anahtar kelime kartında toplam terim sayısı gösteriliyor.
- Filtrelerde arama alanı eklendi; örneğin “bahis” yazınca yalnızca ilgili 2 terim kalıyor.
- Arama sonucu “2 / 218” şeklinde gösteriliyor.
- Admin sürümü: `admin.js?v=18`.

## Testler

- Normal örnek: “Mahallede bugün hava çok güzel, herkese selam.” → eşleşme yok.
- Spam örnek: “kaçak bahis sitesi linke tıkla” → eşleşme var.
- Tehdit örnek: “seni öldüreceğim” → eşleşme var.
- Admin panelde 218 terim yüklendi; arama “bahis” için 2 sonuç verdi.

## Not

Filtreler alt alta substring eşleşmesi kullanır; çok kısa veya günlük hayatta sık geçen kelimeler yanlış pozitif üretebilir. Admin panelden istenmeyen terim pasife alınabilir veya silinebilir.
