# Mahallemiz E-posta Adresleri

Tüm adresler **mahallemiz.net** alan adına bağlıdır. Gelen postalar `mehmetalper77@gmail.com` Gmail kutusuna yönlendirilir.

## Adresler

| Adres | Kullanım |
|---|---|
| mehmet@mahallemiz.net | Kişisel |
| alper@mahallemiz.net | Kişisel alternatif |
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

Resend SMTP bilgileri ve API anahtarı `.secrets/resend.env` dosyasında tutulur. Gmail’de “Başka adresten e-posta gönder” özelliğiyle `basin@mahallemiz.net` adresi eklenebilir.

> Şifreler ve API anahtarları repoya eklenmez.
