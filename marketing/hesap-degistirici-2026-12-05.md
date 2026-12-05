# Hesap Değiştirici — 2026-12-05

## Ne yapıldı?

- Yetkili olunan kurum hesabı varsa profil kartının altında ikinci bir hesap kartı gösteriliyor.
- Kartta:
  - aktif kurum adı veya “Kurum hesapları”,
  - yetkili kurum sayısı,
  - geçiş ikonu
  bulunuyor.
- Karta tıklanınca “Hangi hesapla devam edeceksin?” penceresi açılıyor.
- Pencere iki tür hesabı listeliyor:
  - Sakin hesabı
  - Kullanıcının yetkili olduğu aktif/onaylı kurum hesapları
- Kurum seçilince:
  - akışta kurum hesabı modu bandı gösteriliyor,
  - kurum adına duyuru alanı açılıyor,
  - sakin hesabının kişisel paylaşım alanı gizleniyor.
- Sakin hesabına dönünce kişisel paylaşım alanı geri geliyor.
- Seçim `localStorage` ile hatırlanıyor; geçersiz/yetkisiz kurum seçimi otomatik sakin hesabına dönüyor.
- Mobilde hesap değiştirici üst menüye eklendi.

## Güvenlik

- Başka sakinlerin hesaplarına geçiş yapılamaz.
- Yalnızca giriş yapan sakinin yetkili olduğu kurumlar listelenir.
- Kurum adına paylaşım yetkisi sunucuda `institution_members.can_publish` ve kurum sahipliğiyle doğrulanır.
- `can_publish` yetkisi olmayan kurum üyesi hesap değiştiriciyi görse de paylaşım alanı açılmaz; “paylaşım yetkin yok” bilgisi gösterilir.
- Kurum seçimi yalnızca istemci görünümünü değiştirir; yetki artışı sağlamaz.

## Testler

- Masaüstünde hesap kartı göründü.
- Modalda sakin hesabı + Test Belediyesi listelendi.
- Kurum hesabına geçiş: kurum bandı açıldı, kurum duyuru formu göründü, kişisel form kapandı.
- Sayfa yenilendiğinde kurum bağlamı korundu.
- Sakin hesabına dönüş: kişisel form geri geldi.
- Mobil menüden hesap değiştirici açıldı; 390 px’te taşma/konsol hatası yok.
- Başka sakin hesabı listelenmiyor.

Sürüm: `app.js?v=196`, `styles.css?v=117`
