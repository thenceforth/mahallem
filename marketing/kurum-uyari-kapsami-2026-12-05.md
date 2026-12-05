# Kurum Uyarı Kapsamı — 2026-12-05

## Yeni kural

- Kurumların **normal paylaşımları her zaman il genelinde** yayınlanır.
- **Yayın kapsamı seçimi yalnızca resmî uyarı bandı** için geçerlidir.
- Uyarı bandı, belediyenin yetki sınırını aşamaz:
  - Merkez/il belediyesi: il geneli uyarı bandı açabilir.
  - İlçe belediyesi: yalnızca kendi ilçesi ve mahalleleri.
  - Muhtarlık: yalnızca kendi mahallesi.
- İlçe belediyesi kendi ilçesi içinde birden fazla mahalle seçerek kapsamı daraltabilir.
- Merkez/il belediyesi il geneli, birden fazla ilçe veya birden fazla mahalle seçebilir.

## Teknik

- `publish_institution_announcement` güncellendi.
- Normal paylaşım: ildeki tüm aktif mahallelere birer gönderi.
- Uyarı bandı: yalnızca seçilen kapsamdaki gönderilerde `official_alert=true`.
- İlçe belediyesinin il geneli uyarı denemesi veritabanında reddediliyor.
- UI’de kapsam seçimi resmî uyarı alanının içine taşındı.
- Normal paylaşım metni “İl genelinde yayınlanır” olarak güncellendi.

## Test

- Test Belediyesi (Çiftlikköy / Yalova): normal duyuru → 49 gönderi, 0 uyarı.
- Aynı belediye, ilçe kapsamlı uyarı → 49 gönderi, 8 resmî uyarı (Çiftlikköy mahalleleri).
- Çiftlikköy belediyesine il geneli uyarı denemesi → reddedildi.
- Konsol hatası yok.

Not: Merkez belediye tespiti `ilçe = Merkez`, ilçe adında “Merkez” geçmesi veya ilçenin il adıyla aynı olması üzerinden yapılır.
