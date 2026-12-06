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

## Ayarlar (çark) önerisi

Mevcut profilde aksiyonlar sağ üstte `Yönetim` ve `Çıkış yap` olarak duruyor.
Dişli ikon için en doğal yer: profil başlığının sağ üstünde, çıkış düğmesinin yanında
tek başına küçük bir ikon düğme. Alternatifler:
1. Sağ üst aksiyon alanı (önerilen)
2. Sağ sütunda "Hesap ayarları" kartı
3. Sol menüde profil altında ayrı satır

Bu karar kullanıcıyla birlikte verilecek; henüz konum değiştirilmedi.
