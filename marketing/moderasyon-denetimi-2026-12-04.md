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

## IBAN otomatik engelleme

- `posts` ve `comments` içinde IBAN algılanırsa içerik otomatik olarak `hidden` yapılıyor.
- `group_messages` içinde IBAN algılanırsa mesaj, “IBAN numarası paylaşımı otomatik olarak engellendi.” hatasıyla reddediliyor.
- Türkiye IBAN’ı `TR` + 24 rakam olarak; boşluk, tire ve küçük/büyük harf farklarından bağımsız yakalanıyor.
- Yabancı IBAN’lar checksum (mod 97) doğrulamasıyla yakalanıyor.
- Normal metinler etkilenmiyor; testlerde “Mahallede bugün hava çok güzel, herkese selam.” eşleşme üretmedi.
- Mevcut gönderi/yorum/mesajlarda IBAN taraması: 0 kayıt.
- Admin moderasyon kartına IBAN otomatik engelleme notu eklendi.

Migration: `102_iban_auto_block.sql`

## Otomatik engel inceleme kuyruğu

- Anahtar kelime veya IBAN filtresine takılan gönderi/yorumlar artık `moderation_reviews` kuyruğuna düşüyor.
- Admin panelindeki Moderasyon sekmesinde “Otomatik engellenenler” kartı eklendi.
- Admin işlemleri:
  - **Yayınla:** içerik yeniden yayınlanır.
  - **Gizli tut:** içerik gizli kalır.
  - **Hesabı dondur:** içerik gizli kalır; yazar hesabı 30 gün süreyle dondurulur ve oturumları kapatılır.
- Bekleyen otomatik inceleme sayısı, moderasyon menüsündeki bekleyen uyarısına ve genel bakış “Bekleyen işlem” toplamına dahil edildi.
- Test: IBAN’lı test gönderisi inceleme kuyruğuna düştü, admin tarafından yayınlandı; test verisi temizlendi.
- Test: geçici kullanıcı hesabında “Hesabı dondur” çalıştırıldı; hesap `banned_until` 30 gün ileri alındı, içerik gizli kaldı, oturumlar kapatıldı. Test hesabı silindi.

Migration: `103_moderation_review_queue.sql`  
Admin sürümü: `admin.js?v=21`

## Onaylı sakin doğrulamasını kaldırma

- Admin panelindeki **Doğrulamalar** ve **Sakinler** listelerinde onaylı hesaplar için **Onayı kaldır** butonu eklendi.
- Buton, onaylı olmayan ve yönetici hesaplarında gösterilmez.
- İşlem sonrası:
  - Profil `verified = false` yapılır.
  - İlgili son onaylı doğrulama kaydı `rejected` durumuna alınır.
  - İçeriklerdeki “Onaylı sakin” rozeti geri çekilir.
  - Kullanıcı yeniden doğrulama başvurusu yapabilir.
  - İşlem `moderation_actions` tablosuna denetim kaydı olarak yazılır.
- Test: geçici doğrulanmış kullanıcıda onay kaldırıldı; `verified=false` ve doğrulama durumu `rejected` oldu. Test hesabı silindi.
- Admin sürümü: `admin.js?v=22`

## Onay ekle / Onayı kaldır

- **Sakinler** listesinde her sakin için durumuna göre tek işlem gösteriliyor:
  - Onaysız hesap → **Onay ekle**
  - Onaylı hesap → **Onayı kaldır**
- **Doğrulamalar** listesinde:
  - Bekleyen başvuru → **Onay ekle** / **Reddet**
  - Onaylı kayıt → **Onayı kaldır**
  - Reddedilmiş kayıt → **Onay ekle**
- Yönetici hesapları bu işlemlerden hariç tutuluyor.
- “Onay ekle” işlemi:
  - Profili `verified = true` yapar.
  - Varsa bekleyen başvuruyu onaylar; yoksa yeni onaylı doğrulama kaydı oluşturur.
  - Denetim kaydı yazar.
- “Onayı kaldır” işlemi:
  - Profili `verified = false` yapar.
  - Son onay kaydını `rejected` durumuna alır.
  - İçeriklerdeki rozeti kaldırır.
- Test: geçici kullanıcıda onay ekleme → `verified=true`; onay kaldırma → `verified=false` ve kayıt `rejected`. Test hesabı silindi.
- Admin panelde 5 onaysız hesap için “Onay ekle”, 16 onaylı hesap için “Onayı kaldır” butonu görünüyor.
- Admin sürümü: `admin.js?v=23`

## Admin panelden hesap silme

- Admin profil detayına **Hesabı sil** butonu eklendi.
- Buton yalnızca yönetici olmayan ve adminin kendi hesabı olmayan profillerde görünür.
- Silme öncesi:
  - Kalıcı silme onayı alınır.
  - Kullanıcı numarasının yazılması istenir.
- `/api/admin/delete-account` endpoint’i:
  - Admin oturumunu ve `admin` rolünü doğrular.
  - Kendi hesabını ve diğer admin hesaplarını silmeyi reddeder.
  - Newsletter kaydını ve Auth kullanıcısını siler.
  - İşlemi `moderation_actions` tablosuna `admin_delete_account` olarak yazar.
- Başarılı silmede profil, içerikler ve ilişkili bağlantılar cascade kurallarıyla kaldırılır.
- Test:
  - Geçici kullanıcı endpoint ile silindi: HTTP 204.
  - Kendi hesabını silme denemesi: HTTP 400.
  - Denetim kaydı oluştu.
- Admin sürümü: `admin.js?v=24`
