# Kurum Paylaşımları İl Geneli Görünürlük — 2026-12-05

## Sorun

Kurum duyuruları mahalle duvarlarına tüm ilçelere kopyalanıyordu; ancak
`hood_scope_feed_page` fonksiyonu `ilce` ve `il` kapsamlarında
`p.institution_id is null` filtresi kullandığı için kurum gönderileri geniş
akışlarda hiç görünmüyordu.

## Çözüm

- `hood_scope_feed_page` güncellendi.
- `ilce` ve `il` akışlarına kurum gönderileri dahil edildi.
- Aynı kurum duyurusunun farklı mahallelere kopyaları **duyuru bazında
  tekilleştirildi**: geniş akışta bir duyuru yalnızca bir kez görünür.
- Uyarı bandı yalnızca **mahalle akışında** gösterilir; il/ilçe akışında
  gösterilmez.

## Test

- İl akışı: 10 gönderi, 3 kurum kartı; “Merhabalar....” duyurusu **1 kez**.
- İlçe akışı: 7 gönderi, 3 kurum kartı; duyuru **1 kez**.
- Geniş akışta uyarı bandı: **0**.
- Eski ve yeni kurum duyuruları için `announcement_id` tekilleştirmesi mevcut.
