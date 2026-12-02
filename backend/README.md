# Mahallemiz — gerçek backend

- Supabase proje ref: `mxywhidfpwyuqwvpdaxf`
- Bölge: Frankfurt (`eu-central-1`)
- Proje URL: https://mxywhidfpwyuqwvpdaxf.supabase.co
- Auth: e-posta magic link
- Veri: 81 il / 1.010 ilçe / **32.000 mahalle**

## Uygulanan migration'lar

```text
backend/supabase/migrations/001_init.sql
backend/supabase/migrations/002_security_onboarding.sql
```

## Mahalle seed

```bash
node backend/scripts/seed-hoods.mjs
```

Script token'ı `.secrets/supabase.env` içinden okur; token commit edilmez.

## Üretim frontend

`prod/` klasörü bağımsız statik uygulamadır:

- e-posta magic link girişi
- mahalle seçimi/onboarding
- gerçek akış, gönderi, yorum, şikâyet
- profil
- ücretsiz işletme modeli

Yayın adresi: https://mahallemiz.net/

## Cloudflare Pages deploy

```bash
# .secrets/cloudflare.env içinde CLOUDFLARE_API_TOKEN ve CLOUDFLARE_ACCOUNT_ID olmalı
pnpm dlx wrangler pages deploy prod --project-name=mahallemiz --branch=main
```

Cloudflare Pages projesi: `mahallemiz`.

## Sıradaki işler

- moderasyon/admin paneli
- işletme başvurusu ve sahiplik doğrulama
- işletme modülleri ekranlarının production portu
- grup/etkinlik/randevu ekranlarının production portu
- özel alan adı e-posta (Resend/Cloudflare Email Routing)
- KVKK/hukuk metinlerinin uzman incelemesi
- yedekleme ve 7/24 moderasyon operasyonu
