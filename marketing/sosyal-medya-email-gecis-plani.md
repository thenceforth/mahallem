# Mahallemiz Sosyal Medya — @mahallemiz.net Geçiş Planı

Tarih: 7 Aralık 2026

## Hedef

Tüm sosyal medya hesaplarının giriş/iletişim e-postası:

**sosyal@mahallemiz.net**

Bu adres Cloudflare Email Routing üzerinden `mehmetalper77@gmail.com` Gmail kutusuna yönleniyor. Gelen doğrulama kodları oraya düşer.

- Kullanıcı adı standardı: `mahallemiznet`
- Görünen ad: `Mahallemiz`
- Web sitesi: `https://mahallemiz.net`
- Ortak bio ve profil metinleri: `marketing/profil-metinleri.md`

## Mevcut durum

| Platform | Hesap | Kayıtlı e-posta | Durum |
|---|---|---|---|
| X | @mahallemiznet | mehmetalper77@gmail.com | Mevcut hesap; e-posta değişecek |
| Instagram | @mahallemiznet | mehmetalper77@gmail.com | Mevcut hesap; e-posta değişecek |
| TikTok | @user8045543120149 | mehmetalper77@gmail.com | Hesap açık; kullanıcı adı ve e-posta düzeltilecek |
| Facebook | — | — | Kişisel profil + telefon doğrulaması gerekiyor |
| LinkedIn | — | — | Kişisel LinkedIn profili gerekiyor |
| YouTube | — | — | Google hesabı/kanal doğrulaması gerekiyor |

> Not: Hiçbir hesabın e-postası henüz değiştirilmedi. Bu dosya uygulama planıdır.

## Neden otomatik tamamlanamıyor?

- Yeni adrese gelen **doğrulama kodları** Gmail kutusuna düşüyor; bu oturumda Gmail kutusuna erişim yok.
- X için kayıtlı bir parola/oturum bilgisi yok; mevcut oturum doğrulaması gerekiyor.
- Instagram ve TikTok güvenlik nedeniyle giriş/telefon/CAPTCHA doğrulaması isteyebilir.
- Facebook Sayfası kişisel profil ve telefon doğrulaması ister.
- LinkedIn şirket sayfası kişisel LinkedIn profili ister.
- YouTube kanalı Google hesabı ve telefon doğrulaması ister.
- Bu işlemler platform politikaları gereği insan doğrulamasıyla yapılmalıdır.

## Platform adımları

### X (@mahallemiznet)

1. `x.com` hesabına giriş yap.
2. Settings → Your account → Account information → Email.
3. Yeni adres: `sosyal@mahallemiz.net`.
4. Gmail’e gelen doğrulama kodunu gir.
5. Şifre ve 2FA/recovery ayarlarını güncelle.

### Instagram (@mahallemiznet)

1. Instagram → Accounts Center → Personal details → Contact info → Email.
2. `sosyal@mahallemiz.net` ekle.
3. Gmail’e gelen kodu gir.
4. Eski Gmail adresini kaldırmadan önce yeni adresin doğrulandığını kontrol et.

### TikTok (@user8045543120149)

1. TikTok → Profile → Settings → Account → Email.
2. `sosyal@mahallemiz.net` ekle; kodu doğrula.
3. Kullanıcı adını `mahallemiznet` yapmayı tekrar dene.
4. Profil adı, bio ve web sitesini güncelle.

### Facebook Sayfası

1. Mevcut kişisel Facebook profiliyle giriş yap.
2. Sayfalar → Yeni Sayfa → “Mahallemiz”.
3. İletişim e-postası: `sosyal@mahallemiz.net`.
4. Sayfa yöneticisi olarak kişisel profil ata; işletme doğrulaması varsa tamamla.

### LinkedIn Şirket Sayfası

1. Mevcut kişisel LinkedIn hesabıyla giriş yap.
2. For Business → Create a Company Page.
3. Şirket adı: Mahallemiz; web: `https://mahallemiz.net`.
4. Doğrulama e-postası: `sosyal@mahallemiz.net`.

### YouTube

1. Marka için Google hesabı/kanal oluştur.
2. Kanal adı: Mahallemiz.
3. `sosyal@mahallemiz.net` adresini iletişim e-postası yap.
4. Kanal doğrulaması ve telefon doğrulamasını tamamla.

## İhtiyaç duyulan erişim

Aşağıdakilerden biri seçilmeli:

1. **Canlı doğrulama:** Gmail’e gelen kodları bu sohbette anlık iletmek.
2. **Gmail erişimi:** Güvenli bir uygulama şifresi/erişim yöntemi tanımlamak. (Genel Gmail şifresini sohbete yazmayın.)
3. **Kullanıcı tarafından yapılan geçiş:** Sen platformlarda giriş/doğrulamayı yap; ben adımları yöneteyim ve sonrasında profilleri kontrol edeyim.

## Güvenlik notları

- `.secrets/social.env` içinde Instagram/TikTok parolaları düz metin duruyor. Geçişten sonra bu parolaları **değiştir** ve bir parola yöneticisine taşı.
- Tüm hesaplarda 2FA açılmalı; kurtarma e-postası olarak erişilebilir bir adres ve telefon tanımlanmalı.
- Şifreler sohbete veya repoya yazılmamalı.
