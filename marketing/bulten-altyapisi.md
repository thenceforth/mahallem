# Mahallemiz Bülten Altyapısı

## Ne kuruldu?

- Supabase `newsletter_subscribers` tablosu
- Site ana sayfasında bülten abonelik formu
- Çift onay (double opt-in) e-postası
- Onay ve abonelikten çıkma API’leri
- Resend üzerinden kampanya gönderme endpoint’i
- `/bulten` onay ve durum sayfası

## Abonelik akışı

1. Ziyaretçi ana sayfada e-posta adresini girer ve KVKK onay kutusunu işaretler.
2. `POST /api/newsletter/subscribe` çağrılır.
3. Abone `pending` olarak kaydedilir.
4. `merhaba@mahallemiz.net` adresinden onay e-postası gönderilir.
5. Kullanıcı onay bağlantısına tıklar; durum `confirmed` olur.
6. Yalnızca onaylı abonelere kampanya gönderilir.

## Doğrulanan akış

- Test aboneliği oluşturuldu.
- Onay e-postası gönderildi ve onay API’si `302` ile başarılı sayfaya yönlendirdi.
- Abone durumu `pending` → `confirmed` oldu.
- Test kampanyası gönderildi: `{"ok":true,"sent":1,"errors":[]}`
- Abonelikten çıkma test edildi; durum `unsubscribed` oldu.

## Kampanya gönderme

Yetkili endpoint:

`POST https://mahallemiz.net/api/newsletter/send`

Yetki anahtarı `.secrets/newsletter.env` içinde tutulur; siteye veya repoya eklenmez.

Gövde:

```json
{
  "subject": "Konu",
  "html": "<p>İçerik... {{unsubscribe_url}}</p>",
  "text": "Düz metin... {{unsubscribe_url}}"
}
```

`{{unsubscribe_url}}` her alıcı için kişiselleştirilir.

## Aktif plan

- **Transactional Pro**: $20/ay
- **50.000 e-posta/ay**
- Günlük limit yok
- Yenileme: 3 Ocak
- Ödeme yöntemi tanımlı.

## Sınırlar

- Aylık 50.000 e-posta kotası var. Kotanın üstünde 1.000 e-posta başına $0,90 aşım ücreti uygulanır.
- Kampanya endpoint’i yalnızca `confirmed` abonelere gönderir.
- Rastgele/izinsiz adreslere gönderim yapılmaz.
