# Claude Teslim Notu — E-posta Şablonları ve Sosyal Medya Footer'ı

Tarih: 7 Aralık 2026  
Branch: `main`  
Son ilgili commit: `4395ad3`

## Ne değişti?

Sistemin otomatik gönderdiği e-postalarda ortak bir **sosyal medya footer'ı** kullanılmaya başlandı. Footer; X, Instagram, Facebook, TikTok ve YouTube bağlantılarını marka renkleriyle, mobilde taşmayan iki satırlık pill düzeninde gösterir.

Tasarım bilinçli olarak:

- Tablo tabanlı ve satır içi stilli (e-posta istemcileri için)
- Dış görsel gerektirmeyen (görsel engellemesinden etkilenmez)
- Erişilebilir `aria-label` etiketli
- Masaüstü 720 px ve mobil 390 px'te yatay taşmasız
- Türkçe + İngilizce başlıklı: “Bizi takip edin · Follow us”

Kullanıcıya giden e-postalarda sosyal footer var. Ekip içi operasyonel bildirimler sade bırakıldı.

## Ortak footer

Tek kaynak dosya:

- `functions/_lib/email-social.js`
  - `socialFollowHtml()` — HTML e-posta footer'ı
  - `socialFollowText()` — düz metin e-posta footer'ı

Sosyal adresler yalnızca burada tutulur. Hesap adresi değişirse **sadece bu dosyadaki `SOCIAL_LINKS` güncellenmeli**:

- X: https://x.com/mahallemiznet
- Instagram: https://www.instagram.com/mahallemiz_net/
- Facebook: https://www.facebook.com/mahallemiznet/
- TikTok: https://www.tiktok.com/@mahallemiz.net
- YouTube: https://www.youtube.com/@mahallemiznet

## Güncellenen e-posta şablonları

### Kullanıcı e-postaları (sosyal footer'lı)

- `functions/api/auth/send-link.js` — giriş bağlantısı / magic link
- `functions/api/auth/recovery.js` — parola sıfırlama
- `functions/api/security/device.js` — yeni cihaz giriş bildirimi
- `functions/api/admin/approval-email.js` — sakin, işletme ve kurum onay e-postaları
- `functions/api/account-recovery.js` — hesap kurtarma talebi onay e-postası

### Ekip içi bildirimler (sade)

- `functions/api/account-recovery.js` — destek ekibine kurtarma bildirimi
- `functions/api/institution-lead.js` — yeni kurum başvurusu bildirimi

## Örnek galeri

Tam boyutlu, kendi kendine yeten örnek galeri:

- `marketing/eposta-ornekleri.html`

İçinde 9 otomatik e-posta örneği var:

1. Giriş bağlantısı
2. Parola sıfırlama
3. Yeni cihaz girişi
4. Sakin doğrulama onayı
5. İşletme onayı
6. Kurum onayı
7. Hesap kurtarma talebi (kullanıcı)
8. Hesap kurtarma — destek bildirimi
9. Yeni kurum başvurusu

Galeri; konu, tetikleyici ve kategori bilgileriyle birlikte örnek HTML'leri gösterir. Örnek isim, token ve e-posta adresleri temsilîdir.

## Test ve deploy

- Masaüstü 720 px ve mobil 390 px önizlemede yatay taşma yok.
- Tüm sosyal bağlantılar doğru hedefe gidiyor.
- Cloudflare Pages **Functions bundle** güncellendi.
- Deploy URL'si: `https://bedd5bda.mahallemiz.pages.dev`
- Bu değişikliklerde statik asset sürümü (app.js/styles.css) değişmedi.

## Claude için çalışma notları

1. Başlamadan önce:
   - `mahallemiz_konum`
   - `mahallemiz_gunluk_oku`
   - `git status` / `git log -5`
2. Bu değişiklikler commit `4395ad3` ile `main` dalına push edildi; yerel kopyada `git pull` gerekiyorsa önce onu yap.
3. Yeni bir otomatik e-posta şablonu eklerken:
   - `functions/_lib/email-social.js` içinden `socialFollowHtml()` ve `socialFollowText()` kullan.
   - Footer'ı şablon içine elle kopyalama; tek kaynak helper kalsın.
4. Sosyal hesap adresi değişirse yalnızca `email-social.js` içindeki `SOCIAL_LINKS` güncellensin.
5. Kullanıcıya giden e-postalarda footer zorunlu; ekip içi bildirimlerde sade düzen korunmalı.
6. `.secrets` dosyaları ve gerçek e-posta adresleri/anahtarları commit edilmemeli.
7. Deploy sonrası Functions bundle'ın yüklendiğini doğrula; statik sürüm gerekmez.

## İlgili dosya özeti

| Dosya | Görev |
|---|---|
| `functions/_lib/email-social.js` | Ortak sosyal footer (HTML + metin) |
| `functions/api/auth/send-link.js` | Giriş bağlantısı e-postası |
| `functions/api/auth/recovery.js` | Parola sıfırlama e-postası |
| `functions/api/security/device.js` | Yeni cihaz güvenlik e-postası |
| `functions/api/admin/approval-email.js` | Sakin/işletme/kurum onay e-postaları |
| `functions/api/account-recovery.js` | Kullanıcı onayı + destek iç bildirimi |
| `functions/api/institution-lead.js` | Kurum başvurusu iç bildirimi |
| `marketing/eposta-ornekleri.html` | 9 e-postanın tam örnek galerisi |
