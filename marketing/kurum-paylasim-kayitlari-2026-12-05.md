# Kurum Paylaşım Kayıtları — 2026-12-05

## Düzeltmeler

- `institution_management_data` artık kurum duyurularını `announcement_id` üzerinden tekilleştiriyor.
- Aynı duyurunun 49 mahalle kopyası tek kayıt olarak gösteriliyor.
- Liste silinmiş kayıtları da içeriyor; `status`, `removed_at` ve `removed_reason` alanları döndürülüyor.
- Arayüzde silinen paylaşım:
  - **Silindi** etiketiyle,
  - üzeri çizili metinle,
  - silinme tarihi ve varsa gerekçesiyle gösteriliyor.
- Resmî uyarı kayıtları ayrıca **Resmî uyarı** etiketiyle işaretleniyor.

## Test

- Yönetim listesinde 65 kopya yerine 3 duyuru kaydı görünüyor.
- Test silme işleminde kayıt tek kez “Silindi” olarak, silinme tarihi ve gerekçesiyle göründü.
- Silme testi sonrası kayıtlar geri yüklendi.
