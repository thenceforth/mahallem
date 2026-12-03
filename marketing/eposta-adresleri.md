# Mahallemiz E-posta Adresleri

Tüm adresler **mahallemiz.net** alan adına bağlıdır. Gelen postalar `mehmetalper77@gmail.com` Gmail kutusuna yönlendirilir.

## Adresler

| Adres | Kullanım |
|---|---|
| **alper@mahallemiz.net** | **Birincil kişisel adres** |
| basin@mahallemiz.net | Basın ve medya |
| info@mahallemiz.net | Genel bilgi |
| iletisim@mahallemiz.net | Genel iletişim |
| destek@mahallemiz.net | Destek |
| sosyal@mahallemiz.net | Sosyal medya |
| kvkk@mahallemiz.net | KVKK / gizlilik |

## Teknik yapı

- **Gelen posta:** Cloudflare Email Routing
- **Yönlendirme hedefi:** mehmetalper77@gmail.com (doğrulanmış)
- **Catch-all:** açık; `@mahallemiz.net` adresine gelen tüm postalar Gmail’e düşer
- **Giden posta:** Resend API / `basin@mahallemiz.net`
- **DKIM / SPF / DMARC:** yapılandırıldı
- **Test:** `alper@mahallemiz.net` adresine gönderilen test postası Gmail’e ulaştı.

## Giden posta gönderme

**Gmail gönderim ayarı tamamlandı.**

- `alper@mahallemiz.net` Gmail’e “başka adresten gönder” olarak eklendi.
- Resend SMTP: `smtp.resend.com`, port `465`, SSL.
- Gmail tarafından **doğrulandı**.
- `alper@mahallemiz.net` şu anda **varsayılan gönderen** adres.

Resend SMTP bilgileri ve API anahtarı `.secrets/resend.env` dosyasında tutulur. Gmail’de “Başka adresten e-posta gönder” özelliğiyle `basin@mahallemiz.net` adresi eklenebilir.

> Şifreler ve API anahtarları repoya eklenmez.

## Supabase Auth gönderim ayarı

- Supabase Auth için **özel SMTP** aktif:
  - Sunucu: `smtp.resend.com`
  - Port: `465`
  - Kullanıcı: `resend`
  - Gönderen: `noreply@mahallemiz.net`
  - Gönderen adı: `Mahallemiz`
- Supabase e-posta gönderim limiti **200/saat** olarak ayarlandı.
- `noreply@mahallemiz.net` Cloudflare Email Routing’e eklendi; gelen iletiler Gmail’e yönleniyor.
- Test giriş bağlantısı gönderildi; Resend logunda **Delivered** göründü.

## Giriş e-postası — özel gönderim

- Uygulama artık giriş bağlantısını Supabase’in varsayılan şablonuyla değil, **kendi Cloudflare Pages Function** üzerinden gönderiyor.
- Gönderen: `Mahallemiz <noreply@mahallemiz.net>`
- Konu: `Mahallemiz giriş bağlantın hazır · Your Mahallemiz sign-in link`
- İçerik iki dilli: üstte Türkçe, altta İngilizce.
- Bağlantı `mahallemiz.net/api/auth/verify` üzerinden Supabase doğrulamasına yönleniyor; e-postada ham `supabase.co` bağlantısı gösterilmiyor.
- Yeni kullanıcılar için hesap sunucu tarafında oluşturuluyor.
- IP/e-posta bazlı saatlik gönderim sınırı var; istek kayıtları 1 gün sonra siliniyor.
- Test: yeni ve mevcut kullanıcı için gönderim 200; Resend’de **delivered**.

## Bu ben değilim

- Giriş e-postasının alt bilgisine **“Bu ben değilim”** bağlantısı eklendi (Türkçe + İngilizce).
- Bağlantı doğrudan işlem yapmaz; `/giris-iptal` sayfasında kullanıcı butona bastığında çalışır. Böylece e-posta güvenlik tarayıcıları yanlışlıkla işlem tetiklemez.
- Doğrulanmamış yeni hesap varsa kaldırılır.
- E-posta zaten doğrulanmış bir hesaba aitse hesap silinmez; kullanıcı korunur.
- Bildirim token’ları 24 saat sonra geçersiz olur; günlük temizlik görevi vardır.
- Test: yeni e-posta + sahte hesap oluşturuldu, “bu ben değilim” işlemi hesabı sildi.
