# Buton ve Etkileşim Denetimi

Tarih: 2026-12-04  
Uygulama sürümü: app.js v178

## Kapsam

- Giriş öncesi ana sayfa
- Giriş ekranı, e-posta/Turnstile, Google ve passkey alanları
- Masaüstü ana navigasyon: Akış, Mahalle, Kurumlar, Widget, İşletmeler, Gruplarım, Mesajlar, Bildirimler, Profil
- Mobil hesap menüsü
- Akış: kapsam sekmeleri, kategori filtreleri, gönderi paylaşma, yorumlar, şikâyet, engelleme, düzenleme, silme, RSVP
- Profil: güvenlik modalları, parola/2FA/passkey, cihaz çıkışı, bildirim ve özet tercihleri, davet, hesap başvuruları, mahalle/misafir seçimi, dondurma/çıkış
- Kurumlar ve işletme başvuruları, işletme paneli
- Gruplar: grup açma, üye yönetimi, davet, öğretmen işlemleri, grup paneli, grubu silme
- Mesajlar: sohbet açma, yenileme, mesaj düzenleme/silme, emoji, gönderme
- Bildirimler: filtreler ve açma
- Widget bağlantıları
- Statik sayfalar: legal, basın, belediyeler, bülten, giriş iptali, hesap kurtarma, parola sıfırlama, demo akış, güvenlik
- Yönetim paneli: 12 sekme, yenileme, CSV, tarih aralıkları, profil modalları

## Sonuç

- Ana navigasyon ve mobil menü: **geçti**
- Akış butonları ve filtreler: **geçti**
- Profil güvenlik modalları: **geçti**
- Kurum/işletme/grup/mesaj/bildirim butonları: **geçti**
- Statik form doğrulamaları: **geçti**
- Yönetim sekmeleri/temel okuma butonları: **geçti**
- Test edilen akışlarda JS hatası: **yok**

## Bulunan ve düzeltilen sorunlar

1. **PWA “Uygulamayı yükle” hatası**
   - `prompt.prompt()` Promise'i await edilmediği için yakalanmamış Promise hatası oluşuyordu.
   - Native kurulum isteği başarısız olduğunda yardım modalı açılmıyordu.
   - Düzeltme: `await prompt.prompt()`, hata durumunda `pwaInstallHelp()` fallback'i ve `.catch()` eklendi.

2. **Çift `id="signout"`**
   - Profildeki üst çıkış butonu ile hesap kartındaki çıkış butonu aynı ID'yi kullanıyordu.
   - Düzeltme: `signout-hero` ve `signout-account` olarak ayrıldı; DOM çift ID taraması temiz.

3. **Çıkışta onay yoktu**
   - “Çıkış yap” tıklaması doğrudan oturumu kapatıyordu.
   - Düzeltme: masaüstü ve mobil çıkış butonlarına onay modalı eklendi; vazgeçince oturum korunuyor.

4. **Bağlantı kopyalama geri bildirimi**
   - Pano izni reddedildiğinde bağlantı kopyalama durumu görünmüyordu.
   - Düzeltme: `execCommand('copy')` fallback'i ve zaman aşımına bağlı durum mesajı eklendi.

## Bilinçli olarak çalıştırılmayan yıkıcı işlemler

Aşağıdaki butonlarda onay/uyarı akışı doğrulandı; gerçek işlem onaylanmadı:

- Gönderi/yorum silme
- Kullanıcı engelleme
- Hesap dondurma/silme
- Gruptan çıkarma, grup silme
- Mesaj silme
- Şikâyet gönderme
- Yönetim paneli moderasyon işlemleri

## Ortam bağımlı testler

- Gerçek passkey/WebAuthn doğrulaması fiziksel cihaz gerektirir; buton ve hata akışı kontrol edildi.
- Google hesap seçici popup'ı gerçek oturum gerektirir; native buton yükleniyor.
- Pano ve bildirim izinleri tarayıcı izinlerine bağlıdır.
- Yönetim paneli, Cloudflare Access nedeniyle önizleme ortamında yetkili oturumla test edildi; canlı `/admin` Access korumasına sahip.

## Öneri

Kritik akışlar için Playwright tabanlı kalıcı bir smoke test paketi eklenmeli; özellikle giriş, gönderi paylaşma, profil güvenliği ve yönetim sekmeleri her deploy öncesi otomatik çalıştırılmalı.
