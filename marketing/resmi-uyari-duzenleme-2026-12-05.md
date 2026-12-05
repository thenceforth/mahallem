# Resmî Uyarı Düzenleme ve Silme — 2026-12-05

Belediye/kurum, kendi resmî uyarı bandını düzenleyebilir ve kaldırabilir.

## Düzenleme

- Uyarı bandındaki **Düzenle** düğmesi modal açar.
- Uyarı metni, seviye (Bilgilendirme/Dikkat/Acil) ve geçerlilik bitişi değiştirilebilir.
- Değişiklik aynı duyurunun tüm mahallelerdeki uyarı bandına yansır.
- Sadece aktif kurum bağlamında, paylaşım yetkisi olan kullanıcı görebilir.

## Silme

- **Sil** düğmesi onay ister.
- Uyarı bandı tüm mahallelerden kaldırılır (`official_alert=false`).
- Duyuru paylaşımı akışta kalmaya devam eder.
- Yetki kontrolü veritabanında da yapılır.

## Teknik

- `posts.announcement_id` eklendi; bir duyurunun tüm mahalle kopyaları aynı gruba bağlandı.
- `update_institution_alert` ve `delete_institution_alert` RPC’leri eklendi.
- Eski uyarılar `institution_id + created_at` üzerinden gruplandırılarak geriye dönük uyum sağlandı.
- Yeni duyurularda `publish_institution_announcement` ortak `announcement_id` üretir.

## Test

- Uyarı düzenleme modalı açıldı, metin/seviye/bitiş alanları dolduruldu, kaydetme başarılı.
- Uyarı silme RPC’si 1 kayıt üzerinde doğrulandı.
- Ekran görüntüsü: `marketing/audit/alert-edit-modal.png`
