# Düzenlenmiş Paylaşım Etiketi — 2026-12-06

- `posts.edited_at` alanı eklendi.
- İçerik, kategori, etkinlik bilgisi, anket veya uyarı alanları değiştiğinde
  veritabanı trigger'ı düzenlenme zamanını otomatik kaydediyor.
- Akıştaki tüm hesaplarda (sakin, kurum, işletme, misafir) düzenlenmiş paylaşımın
  zaman damgasının yanında **· düzenlenmiştir** yazısı görünüyor.
- Etiketin üzerine gelince tam düzenlenme tarihi/saati tooltip olarak gösteriliyor.
- Kurum ve işletme paylaşımlarının akıştan düzenlenmesi/silinmesi de aynı yapıya bağlı.

## Test

- Test paylaşımı düzenlendi; akış kartında `· düzenlenmiştir` göründü.
- Test kaydı temizlendi.
