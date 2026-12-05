# Kurum Rolleri: Yetkili ve Personel — 2026-12-05

## Rol yetkileri

### Sahip
- Kurum bilgilerini düzenler.
- Yetkili/personel ekler ve çıkarır.
- Paylaşım yetkisini yönetir.
- Sahiplik devri yapar.
- Kurum adına paylaşım yapanların kimliğini görür.

### Yetkili
- Kurum iletişim bilgilerini düzenler.
- Profil fotoğrafını değiştirir.
- Kurum adına paylaşım yapar (can_publish).
- Yetkili/personel ekleyemez, çıkaramaz.
- Paylaşan sakinlerin kimliğini göremez.

### Personel
- Yalnızca kurum adına paylaşım yapar (can_publish).
- Kurum bilgilerini düzenleyemez.
- Profil fotoğrafını değiştiremez.
- Yönetim ekranına erişemez.
- Yetkili ekleyemez/çıkaramaz.
- Paylaşan kimliklerini göremez.

## Teknik uygulama

- `is_institution_info_editor()` eklendi: sahip veya yetkili.
- `institution_management_data` artık:
  - yetkiliye yalnızca kurum + iletişim + fotoğraf verisini döndürür,
  - üye listesi ve paylaşan kimliklerini yalnızca sahibe döndürür,
  - personeli reddeder.
- `institution_update_contact` ve `set_institution_avatar` yalnızca sahip/yetkili/admin tarafından çağrılabilir.
- Personel için doğrudan API çağrıları da reddedilir.
- Paylaşım izni `can_publish` ile ayrıca kontrol edilir.

## Testler

- Yetkili hesap kurum iletişim bilgilerini güncelledi: 204.
- Yetkili hesap profil fotoğrafı işlemini çağırdı: 204.
- Yetkili hesap yönetici eklemeye çalıştı: 400.
- Personel hesap yönetim verisi istedi: 400.
- Personel iletişim bilgisi güncellemeye çalıştı: 400.
- Personel profil fotoğrafı değiştirmeye çalıştı: 400.
- Personel kurum adına paylaşım yaptı: 200.
- Test yetkili/personel hesapları ve test gönderisi temizlendi.
- Test kurumu admin sahipliğinde kaldı.

## Sürüm

- `app.js?v=201`, `styles.css?v=118`, `admin.js?v=30`
- Migration: `123_institution_role_permissions.sql`
