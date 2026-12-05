# Belediye Sınırı ve Kompakt Paylaşım — 2026-12-05

## Paylaşım alanı

- Kurum paylaşım alanı artık **Mahalle, İlçe ve İl** akışlarında görünür.
- Normal kurum paylaşımı her durumda il geneline gider.
- Resmî uyarı seçeneği yalnızca belediyelerde bulunur.

## Admin belediye sınırı

- `institutions.alert_scope` ve `institutions.alert_ilce` eklendi.
- Admin panelinde **Belediye** sekmesinde her belediye için:
  - **İl geneli**
  - **İlçe sınırı (belediyenin ilçesi)**
  seçilebilir.
- Sınır, beklemedeki belediye başvurusu onaylanırken de seçilir.
- Onaylı belediyelerde sınır sonradan değiştirilebilir.

## Yayın kontrolü

- `publish_institution_announcement`, artık `alert_scope` ve `alert_ilce` alanlarını kullanır.
- İl sınırı: il geneli, ilçe veya mahalle uyarısı.
- İlçe sınırı: yalnızca kendi ilçesi ve mahalleleri; il geneli uyarı reddedilir.
- Belediye, sınırı içinde mahalle seçerek daha da daraltabilir.

## Test

- Test Belediyesi (Çiftlikköy): uyarı sınırı ilçe; il geneli uyarı reddediliyor.
- İl sınırı verilen testte uyarı: 49/49 mahalle.
- İlçe sınırı testi: 49 gönderi, 8 uyarı.
- İl ve ilçe akışlarında kurum paylaşım alanı görünüyor.
