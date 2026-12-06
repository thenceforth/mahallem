# Hesap Bağlamlı Akış, Gruplar, Mesajlar ve İşletme Paylaşımı — 2026-12-06

## Akış konumu

- Sakin: `active_hood_id` mahallesi.
- Misafir sakin: `guest_hood_id` mahallesi.
- Belediye/kurum: kurumun ili.
- İşletme: işletmenin bağlı olduğu il.
- İşletme hesabına geçişte işletme paneli değil, işletmenin bulunduğu ilin akışı açılır.
- İşletme bağlamı sayfa yenilenince korunur.

## Gruplar ve mesajlar

- `groups` tablosuna `institution_id` ve `business_id` eklendi.
- Gruplar ve grup sohbetleri aktif hesap bağlamına göre filtrelenir.
- Kurum/işletme bağlamında oluşturulan gruplar ilgili hesaba bağlanır.
- Kişisel grup, davet ve silinmiş grup kayıtları kurum/işletme bağlamında gizlenir.

## İşletme paylaşımı

- `posts.business_id` eklendi.
- `create_business_post` RPC'si eklendi.
- İşletme bağlamında ayrı **İşletme paylaşımı** alanı gösterilir.
- Gönderi işletme adına kaydedilir ve akışta **Onaylı işletme** kimliğiyle görünür.
- İşletme adına paylaşımda işletmenin mahallesi/ili kullanılır.

## Testler

- Sakin: Sahil / Mahalle akışı.
- Misafir: Dikilitaş / Misafir mahalle akışı.
- Kurum: Yalova / İl akışı.
- İşletme: Yalova / İl akışı; akışta işletme paylaşım alanı göründü.
- Test işletme gönderisi “Mahallemiz.net · Onaylı işletme” olarak oluştu; test kaydı temizlendi.
- Kurum grubu kurum bağlamında oluşturuldu ve Mesajlar'da göründü.
