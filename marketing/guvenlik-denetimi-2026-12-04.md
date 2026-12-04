# Mahallemiz Güvenlik Denetimi

Tarih: 2026-12-04

## Özet

Site; tarayıcı güvenlik başlıkları, API köken/hız kontrolleri, veritabanı yetki ayrımı, Cloudflare TLS/WAF ayarları ve e-posta kimlik doğrulama kontrolleriyle sertleştirildi.

## Uygulananlar

### Tarayıcı ve HTTP

- Sıkı Content-Security-Policy: `object-src 'none'`, `frame-ancestors 'none'`, `script-src-attr 'none'`, `worker-src 'self'`, `upgrade-insecure-requests`.
- HSTS, COOP (`same-origin-allow-popups`), CORP (`same-origin`), XFO, nosniff, Permissions-Policy, X-Permitted-Cross-Domain-Policies.
- Admin, hesap kurtarma, parola sıfırlama ve API yollarında `no-store` + `noindex`.
- Service worker; `/api/`, `/admin`, auth/storage yollarını önbelleğe almıyor.

### API katmanı

- `_middleware` ile tüm `/api/*` yanıtlarına güvenlik başlıkları.
- Köken doğrulaması (evil origin → 403), `Sec-Fetch-Site` kontrolü.
- JSON içerik türü zorunluluğu (text/plain → 415).
- 64 KB istek gövdesi sınırı.
- IP bazlı hız sınırı; `security_rate_limits` tablosu ve atomik `security_bump_rate_limit` RPC'si.
- Traffic endpointinde event allowlist ve path doğrulaması.

### Veritabanı

- Public tabloların tümünde RLS doğrulandı.
- `admin_*` RPC'lerinin `anon` erişimi kaldırıldı.
- İç tetikleyici, bakım ve rate-limit fonksiyonları yalnızca `service_role`.
- Rate-limit tablosu RLS'li ve istemciye kapalı.

### Cloudflare ve e-posta

- TLS minimum 1.2.
- Always Use HTTPS açık.
- Security Level: High.
- Cloudflare yönetilen WAF etkin (Free plan).
- IP bazlı API edge rate limit: 30 istek / 10 saniye.
- DMARC kaydı raporlama moduna alındı (`p=none`, rua/ruf destek@mahallemiz.net).
- SPF ve Resend DKIM kayıtları mevcut.

### Operasyon

- `/.well-known/security.txt` ve `/guvenlik` sorumlu bildirim sayfası.
- `SECURITY.md` politikası.
- Sırların `.secrets/` altında ve `.gitignore` içinde olduğu doğrulandı.

## Test sonuçları

- Aynı origin API isteği: 204.
- Farklı origin: 403.
- `text/plain` API isteği: 415.
- Rate-limit RPC ilk çağrı: true, ikinci çağrı: false.
- Admin paneli RPC'leri yetkili oturumla çalışıyor.
- CSP/COOP ile Google GIS ve passkey arayüzü yükleniyor.

## Kalan öneriler

1. DMARC raporları incelendikten sonra `p=quarantine` ve ardından `p=reject` aşamasına geçmek.
2. DNSSEC'i registrar üzerinden DS kaydıyla etkinleştirmek.
3. Formlarda Turnstile/benzeri görünmez doğrulama için Cloudflare anahtarları tanımlandığında eklemek.
4. Yönetim paneli için Cloudflare Access / SSO katmanı değerlendirmek.
5. Free plan WAF limitleri nedeniyle ileri WAF kuralları için plan yükseltmesini değerlendirmek.

## Cihaz oturumu geri açma

- Uzaktan kapatılan bir cihaz kaydı, aynı cihazda yeni ve başarılı bir kimlik doğrulamasından sonra otomatik olarak yeniden açılır.
- Böylece passkey/Google/e-posta girişi sonrası “Bu cihazdaki oturum kapatıldı” döngüsü oluşmaz.
- Parola veya 2FA açıksa cihaz doğrulama adımları korunur.

## E-posta güvenliği sertleştirmesi

- SPF politikası `~all` → `-all` sıkılaştırıldı.
- DMARC `p=none` → `p=quarantine`; raporlar `dmarc@mahallemiz.net` adresine yönlendirildi.
- MTA-STS: `mode: enforce`, Cloudflare MX kayıtları; `/.well-known/mta-sts.txt` yayında.
- TLS-RPT raporlaması `_smtp._tls` kaydıyla etkinleştirildi.
- `_mta-sts` ve `_smtp._tls` TXT kayıtları eklendi.
- `guvenlik@`, `dmarc@`, `abuse@` aliasları oluşturuldu.
- Catch-all adres yönlendirmesi `drop` yapıldı; böylece rastgele adreslere gelen spam/oltalama postası yönlendirilmiyor.
- Cloudflare e-posta obfuscation açık.
- Resend domaini `verified`; SPF/DKIM gönderim kimlik doğrulaması mevcut.
- DNSSEC Cloudflare'de etkinleştirildi; DS kaydının registrar/registry tarafında yayılması bekleniyor.

## Son sertleştirme turu

### Cloudflare Turnstile

- Turnstile widget: `Mahallemiz Formları` (managed).
- Site key `config.js` içinde public olarak tanımlı; secret yalnızca Pages production environment değişkeni `TURNSTILE_SECRET_KEY` olarak duruyor.
- Sunucu tarafı doğrulama `verifyTurnstile()` ile yapılıyor.
- Formlar: e-posta giriş bağlantısı, parola sıfırlama, hesap kurtarma, kurum başvurusu.
- Token yoksa API 400, geçersiz token ile doğrulama yapılmıyor.
- CSP; `script-src`, `frame-src`, `connect-src`, `style-src` içinde `https://challenges.cloudflare.com` ile güncellendi.

### Cloudflare Access

- Zero Trust organizasyonu oluşturuldu: `mahallemiz.cloudflareaccess.com`.
- E-posta OTP identity provider eklendi.
- `mahallemiz.net/admin*` için self-hosted Access uygulaması oluşturuldu.
- Yalnızca `mehmetalper77@gmail.com` e-postasına izin veren policy tanımlı.
- Oturum süresi 24 saat; `/admin` ve `/admin.html` artık Access login ekranına yönleniyor.

### DMARC

- `p=quarantine` → `p=reject` alındı. Raporlar `dmarc@` aliasına gidiyor.

### DNSSEC — TAMAMLANDI

- Cloudflare zone DNSSEC durumu: **active**.
- Cloudflare Registrar, DS kaydını otomatik ekledi.
- DS kaydı:
  `mahallemiz.net. 3600 IN DS 2371 13 2 629352F9A3FDE3340CDEB530A2FD522CC731C51D5B00502F722B2AD1874CC1A1`
- Google DNS ve Cloudflare DoH yanıtları DS kaydını döndürüyor; `AD=true` ile DNSSEC doğrulaması başarılı.
