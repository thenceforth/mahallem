# Profil Paylaşım ve İstatistikleri — 2026-12-06

## Profil sayfası

- Profil sayfasında aktif hesabın paylaşımları listeleniyor:
  - sakin: kişisel paylaşımlar
  - kurum: kurum paylaşımları
  - işletme: işletme paylaşımları
  - misafir: misafir görünümü
- Kurum paylaşımlarında tüm mahalle kopyaları tek kayıt olarak gösterilir.
- Üstte toplam paylaşım, görüntülenme, yorum ve yorum butonu tıklaması bulunuyor.
- Her paylaşımın kendi görüntülenme/yorum/tıklama sayıları gösteriliyor.
- Düzenlenen paylaşımlarda `düzenlenmiştir` bilgisi de görünüyor.

## Ölçüm

- `posts.view_count`: akışta gösterilen her paylaşım için oturumda bir kez artırılıyor.
- `posts.comment_click_count`: yorumlar butonuna tıklandığında artırılıyor.
- Profil istatistikleri `account_profile_posts` RPC'sinden geliyor.
- Görüntülenme sayıları yaklaşık/oturum bazlıdır; bot veya tekrar engelleme için ileride ayrı olay tablosu eklenebilir.

## Hesap ayarları çarkı

- Bağlam değiştir panelindeki her hesap satırının sağına çark ikonu eklendi.
- Aktif hesap kartının sağına da çark ikonu eklendi.
- Çark, o hesabın ayarlarını açar:
  - sakin → profil/ayarlar
  - kurum → kurum yönetimi
  - işletme → işletme paneli
- Üst sağdaki avatar hesap menüsü olarak kaldı; ayrıca çark konmadı.
