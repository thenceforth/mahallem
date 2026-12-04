# Mahallemiz Kurumsal Operasyon El Kitabı

Son güncelleme: 2026-12-04

## 1. Hizmet kimliği

- Ürün: Mahallemiz
- Alan adı: mahallemiz.net
- Hizmet türü: Mahalle ölçeğinde, ücretsiz komşuluk ve yerel topluluk ağı
- Hedef kitle: 18 yaş ve üzeri mahalle sakinleri
- Temel ilkeler: ücretsiz temel kullanım, reklamsız deneyim, veri minimizasyonu, yerel topluluk

## 2. Kurumsal iletişim kanalları

- Genel destek: destek@mahallemiz.net
- KVKK ve veri başvuruları: kvkk@mahallemiz.net
- Güvenlik bildirimi: guvenlik@mahallemiz.net
- Basın: basin@mahallemiz.net
- Güvenlik politikası: https://mahallemiz.net/guvenlik
- security.txt: https://mahallemiz.net/.well-known/security.txt
- Sağlık kontrolü: https://mahallemiz.net/api/health

Bu adresler dışında kullanıcıdan parola, tek kullanımlık kod veya ödeme bilgisi istenmez.

## 3. Yayın ve sürüm süreci

1. Değişiklik geliştirilir; mümkünse ayrı önizleme ortamında test edilir.
2. JavaScript sözdizimi, kritik sayfalar, mobil taşma ve konsol hataları kontrol edilir.
3. Veritabanı değişiklikleri numaralı migration olarak eklenir ve uygulanır.
4. Statik dosyalarda `app.js` / `styles.css` sürüm parametreleri artırılır.
5. Cloudflare Pages ve gerekiyorsa worker deploy edilir.
6. Canlıda ana akışlar ve geri dönüş yolu doğrulanır.

Acil geri dönüş: önceki Cloudflare deployment’ına dönmek veya ilgili migration’ı geri alma planı uygulamak. Veri silen migration’lar geri alınabilir yedek olmadan çalıştırılmaz.

## 4. Erişim ve yetki

- Yönetim paneli Cloudflare Access ile korunur.
- Supabase yönetim erişimi yalnızca yetkili hesaplarda tutulur; mümkünse MFA/passkey kullanılır.
- Admin rolü uygulama içinden verilir; son admin hesabı silinemez.
- Yüksek riskli işlemler (hesap silme, ban, toplu moderasyon) kayıt altına alınır.
- Erişimler kişi bazlıdır; paylaşılan parola kullanılmaz.

## 5. Veri ve saklama

- Hesap verileri aktif kullanım süresince saklanır.
- 24 ay kullanılmayan hesaplar, 30 ve 7 gün öncesinde e-posta uyarısıyla silinir.
- 30 günden eski auth oturumları günlük cron ile sonlandırılır.
- KVKK talepleri kvkk@mahallemiz.net üzerinden alınır ve mevzuattaki sürelere göre yanıtlanır.
- 5651 kapsamındaki trafik kayıtları ilgili mevzuata göre ayrıca saklanır.
- Yedekler erişim kontrollü ortamda tutulur; geri yükleme testi periyodik yapılır.

## 6. Güvenlik olay müdahalesi

1. Bildirimi al: guvenlik@mahallemiz.net veya destek kanalı.
2. Etkiyi sınıflandır: erişim ihlali, veri sızıntısı, içerik manipülasyonu, hizmet kesintisi.
3. Geçici önlem: oturumları kapat, hesabı dondur, anahtarı döndür, içeriği gizle.
4. Kanıtları koru: log, ekran görüntüsü, zaman damgası. Hassas veriyi geniş kitleyle paylaşma.
5. Kök nedeni düzelt ve tekrar oluşmasını engelleyen kalıcı önlem ekle.
6. Mevzuat gerektiriyorsa KVKK ve ilgili bildirimleri yap.
7. Olay sonrası kısa rapor ve aksiyon listesi çıkar.

## 7. Moderasyon ve yasal talepler

- Moderasyon kuyruğu admin panelden yönetilir.
- Otomatik engellenen içerikler inceleme kuyruğuna düşer.
- İçerik kaldırma/erişim engelleme ve kişilik hakkı talepleri hukuki değerlendirmeden geçirilir.
- Kanıt niteliğindeki içerik ve loglar silinmeden önce saklama yükümlülüğü kontrol edilir.

## 8. E-posta operasyonları

- Sağlayıcı: Resend.
- Kimlik doğrulama, güvenlik ve hesap bilgilendirmeleri markalı Türkçe şablonlarla gönderilir.
- Doğrulama bağlantıları tek kullanımlıktır ve güvenlik tarayıcılarına karşı iki adımlı onay sayfası kullanır.
- Pazarlama e-postaları yalnızca açık rıza ile gönderilir.
- Bounce/spam oranları düzenli izlenir.

## 9. İzleme ve bakım

- `/api/health` uygulama API’sinin yanıtını kontrol eder.
- Günlük cron’lar: hareketsiz hesap saklama, eski oturum temizliği, silinmiş grup temizliği.
- Cloudflare, Supabase ve Resend panellerinde hata/uyarı takibi yapılır.
- Haftalık: güvenlik advisor’ları, RLS uyarıları, başarısız giriş/bounce özeti.
- Aylık: erişim gözden geçirmesi, bağımlılık ve sürüm kontrolü, yedek geri yükleme testi.

## 10. Değişiklik ve iletişim yönetimi

- Kullanıcıyı etkileyen değişiklikler öncesinde duyuru veya e-posta yapılır.
- KVKK/kullanım koşulları değişikliklerinde yeni sürüm numarası kullanılır ve onay yeniden alınır.
- Kurumsal sayfalar (hakkında, iletişim, destek, güvenlik, durum) güncel tutulur.

## 11. Periyodik gözden geçirme

- Haftalık operasyon kontrolü
- Aylık güvenlik ve erişim gözden geçirmesi
- Üç aylık yedek/geri dönüş testi
- Yıllık saklama ve KVKK metinleri gözden geçirmesi
