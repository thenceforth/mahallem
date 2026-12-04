# Güvenlik Politikası

## Bildirim

Güvenlik açığı bildirimleri için: **guvenlik@mahallemiz.net**

Lütfen etkilenen URL'yi, tekrar üretme adımlarını ve mümkünse ekran görüntüsünü ekleyin. Kullanıcı verilerine erişmeyin, hizmeti kesintiye uğratmayın ve üçüncü kişilerin gizliliğini ihlal etmeyin.

## Kapsam

- `https://mahallemiz.net` web uygulaması
- Kimlik doğrulama ve hesap güvenliği akışları
- `/api/*` herkese açık uç noktaları
- Supabase RLS/RPC katmanı
- Cloudflare yapılandırması

Üçüncü taraf hizmetler (Supabase, Cloudflare, Google, Resend) kendi güvenlik politikalarına tabidir.

## Uygulanan temel kontroller

- Sıkı CSP, HSTS, COOP, CORP, XFO, nosniff, Permissions-Policy
- API köken, içerik türü, boyut ve hız sınırı kontrolleri
- Cloudflare yönetilen WAF + IP bazlı kenar hız sınırı
- TLS 1.2 minimum, Always Use HTTPS, yüksek güvenlik seviyesi
- Tüm public tablolarda RLS
- Yönetici ve iç RPC'lerin anonim erişime kapatılması
- Şifre, 2FA, passkey ve cihaz oturumu yönetimi
- SPF, DKIM ve DMARC (izleme modu)
- Sırların repoya alınmaması

## Form koruması\n\n- Cloudflare Turnstile; e-posta girişi, parola sıfırlama, hesap kurtarma ve kurum başvurusu formlarında etkin.\n- Yönetim paneli Cloudflare Access + e-posta OTP ile korunuyor.\n\n## Kapsam dışı

- Sosyal mühendislik
- Hizmet dışı bırakma (DoS) testleri
- Üçüncü taraf platformların kendi altyapıları


