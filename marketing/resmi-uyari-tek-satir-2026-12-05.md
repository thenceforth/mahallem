# Resmî Uyarı Bandı Tek Satır ve Yönetim — 2026-12-05

- Resmî uyarı bandı metni artık **tek satırda** gösterilir.
- Metin sığmazsa **üç nokta** ile kesilir.
- Banda tıklanınca metin **aşağı doğru açılır**; tekrar tıklanınca kapanır.
- Aç/kapa oku sağda gösterilir.
- Belediye/kurum kendi bandında **Düzenle** ve **Sil** işlemlerini yapabilir.
- Silme yalnızca uyarı bandını kaldırır; duyuru akışta kalır.
- Düzenleme metin, seviye ve geçerlilik bitişini günceller.

## Teknik

- `posts.announcement_id` eklendi.
- Eski kurum gönderileri `institution_id + created_at` üzerinden deterministik olarak gruplandı.
- Yeni duyurularda tek bir `announcement_id` tüm mahalle kopyalarına yazılıyor.
- `update_institution_alert` / `delete_institution_alert` tüm duyuru grubuna uygulanıyor.

## Test

- Uzun uyarı: tek satırda `...` ile kesildi.
- Tıklanınca açıldı; yükseklik arttı.
- 8 kopyalı uyarı grubunda düzenleme/silme 8 kayda uygulandı.
- Konsol hatası yok.
