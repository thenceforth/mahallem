# Görsel Tutarlılık Denetimi

Tarih: 2026-12-04  
Sürüm: app.js v180 / styles.css v108

## İncelenen ekranlar

- Landing: masaüstü 1440px, mobil 390px
- Giriş ekranı: masaüstü + mobil
- Akış, Mahalle, Kurumlar, Widget, İşletmeler, Gruplarım, Mesajlar, Bildirimler, Profil
- Mobil hesap menüsü
- Hesap kurtarma, parola sıfırlama, belediyeler, bülten, güvenlik, legal, basın, demo sayfaları
- Yönetim paneli: Genel bakış ve Site trafiği, masaüstü + mobil

## Bulunan ve düzeltilen tutarsızlıklar

### 1. Landing dekoratif baloncukları içeriği kapatıyordu

Mobilde ve masaüstünde sabit konumlu dekoratif baloncuklar başlık, CTA ve hero metninin üzerine binebiliyordu.

- Baloncuk katmanları (`landing-bubble-layer`, `landing-live-popups`) görünümden kaldırıldı.
- Landing artık temiz hero + ürün vitrini düzeninde.

### 2. Bülten formu footer’dan sonra geliyordu

Landing sonundaki bülten kartı, footer’ın altında kalıyordu.

- Bülten bölümü footer’dan önceye taşındı.
- Sayfa akışı: davet kartı → bülten → footer.

### 3. Turnstile alanları hizasız ve boş görünüyordu

- Giriş ekranında Turnstile ortalanmış, “Güvenlik doğrulaması” etiketi eklenmiş durumda.
- Hesap kurtarma, parola sıfırlama ve belediyeler formlarında da aynı hizalama ve etiket kullanılıyor.
- Widget yüklenene kadar oluşan boşluk azaltıldı.

### 4. Mobil alt menü sırası masaüstüyle uyuşmuyordu

Mobil alt menüde “İşletmeler” erken sıradaydı ve etiketler çok küçüktü.

- Sıra masaüstüyle uyumlu hale getirildi:
  Akış → Kurumlar → Widget → İşletmeler → Gruplarım → Mesajlar → Bildirimler
- Etiket boyutu ve ikon boyutu büyütüldü.

### 5. Profil hesap butonları mobilde düzensiz sarıyordu

“İşletme / Belediye / Muhtar” butonları iki satıra düzensiz dağılıyordu.

- Mobilde üç eşit sütuna alındı.
- Durum rozetlerinde `white-space: nowrap` uygulandı.

### 6. Yönetim paneli mobilde kesiliyordu

- Üst menü 12 sekmeyle yatay olarak taşıyor ve son sekme yarım görünüyordu.
- Mobilde sekmeler satırlara sarılıyor; tüm sekmeler eksiksiz görünüyor.
- Grafik tarih etiketleri mobilde seyreltildi, masaüstünde okunabilir boyuta çıkarıldı.

### 7. Önbellek/versiyon tutarsızlığı

- CSS değişikliklerinden sonra eski `styles.css?v=106` kopyası tarayıcıda kalabiliyordu.
- Tüm HTML dosyalarında stil sürümü **v108**, uygulama sürümü **v180** yapıldı.

## Sonuç

- Yatay taşma, üst üste binen içerik ve yarım kalan butonlar giderildi.
- Masaüstü ve mobil ekran görüntülerinde ana yerleşimler tutarlı.
- Yönetim paneli mobilde okunabilir ve tüm sekmelere erişilebilir.

## Ekran görüntüleri

- `marketing/audit/visual-landing-desktop-v107.png`
- `marketing/audit/visual-landing-mobile-v107.png`
- `marketing/audit/visual-auth-mobile-v108.png`
- `marketing/audit/visual-hesap-kurtarma-mobile-v108.png`
- `marketing/audit/visual-profile-mobile-v108.png`
- `marketing/audit/visual-admin-overview-mobile-v107.png`
- `marketing/audit/visual-admin-traffic-mobile-v107.png`

## Bülten formu düzeltmesi

- Footer’daki “Bülten” bağlantısı artık bülten bölümüne kaydırıyor ve e-posta alanına odaklanıyor.
- Form gönderiminde doğrulama/hata mesajı butonun üstünde, kırmızı ve canlı bölge olarak gösteriliyor.
- Hata ve başarı durumları ayrıca toast bildirimiyle gösteriliyor.
- Başarılı abonelik ve hata akışları canlı API üzerinde test edildi.
- Sürüm: app.js v181 / styles.css v109.

## Mobil profil üst çakışması

Profil ekranındaki “Hesap” hero kartı, mobilde Mahallemiz logosu ve üst menü düğmesinin 10px kadar üzerine biniyordu.

- Neden: `.prod-shell-side` masaüstü için `top: 22px` alıyor; mobilde `position: relative` olmasına rağmen bu `top` değeri sıfırlanmıyordu.
- Düzeltme: 1040px altında `.prod-shell-side { top: 0; }`.
- Sonuç: üst çubuk 18–54px aralığında, profil kartı 66px’te başlıyor; çakışma yok.
- Sürüm: styles.css v110.
