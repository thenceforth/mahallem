# Hesap Bağlamlı Akış, Gruplar ve Mesajlar — 2026-12-06

## Akış konumu

- Sakin: `active_hood_id` mahallesi.
- Misafir sakin: `guest_hood_id` mahallesi.
- Belediye/kurum: kurumun ili; temsilci mahalle kurumun il/ilçesinden seçilir.
- İşletme: işletmenin bağlı olduğu mahallenin ili.
- Bağlam değişince akış kapsamı otomatik olarak hesaplanır:
  - sakin/misafir: mahalle
  - kurum/işletme: il
- Kullanıcı İlçem/İlim sekmelerinde hesabın bölgesi içinde kalır.

Yetkilendirme `hood_scope_feed_page` içinde genişletildi: kullanıcı yalnızca
sakin/misafir mahallesine veya kurum/işletme hesabının bulunduğu ile ait
mahallelere akış isteği yapabilir.

## Gruplar ve mesajlar

- `groups` tablosuna `institution_id` ve `business_id` eklendi.
- Hesap bağlamında oluşturulan gruplar ilgili kuruma/işletmeye bağlanıyor.
- `create_context_group` RPC'si yetki ve konum kontrolünü sunucuda yapıyor.
- Gruplar ve grup sohbetleri aktif bağlama göre filtreleniyor:
  - sakin: kişisel gruplar
  - misafir: misafir mahallesi grupları
  - kurum: yalnızca o kurumun grupları
  - işletme: yalnızca o işletmenin grupları
- Kişisel silinmiş grup/davet/istek kayıtları kurum ve işletme bağlamında gizlenir.

## İşletme geçişi

- İşletme hesabına geçiş artık işletme paneline değil, işletmenin bulunduğu
  ilin akışına gidiyor.
- İşletme bağlamı sayfa yenilense de korunuyor.
- İşletme paneli İşletmeler sayfasındaki “Yönet” düğmesiyle açılmaya devam eder.

## Testler

- Sakin: Sahil / Mahalle akışı.
- Misafir: Dikilitaş / Misafir mahalle akışı.
- Kurum: Yalova / İl akışı.
- İşletme: Yalova / İl akışı; işletme paneli açılmıyor.
- Kurum grubu oluşturuldu; kurum bağlamında Gruplar ve Mesajlar'da göründü.
- Kişisel silinmiş grup kurum bağlamında görünmedi.
