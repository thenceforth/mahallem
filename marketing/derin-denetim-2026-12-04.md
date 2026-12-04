# Derin Denetim ve Düzeltme Raporu

Tarih: 2026-12-04

## Yapılan denetimler

- 13 statik sayfa mobil görünümde açıldı; yatay taşma yok.
- Konsol, ağ ve JavaScript istisnaları tarandı; kritik istemci hatası bulunmadı.
- Uygulama görünümleri: akış, mahalle, kurumlar, widget, işletmeler, gruplar, mesajlar, bildirimler, profil.
- Admin panel mobil görünüm: genel bakış, moderasyon, profiller, sakinler, doğrulamalar, gönderiler.
- Supabase güvenlik ve performans advisor'ları incelendi.
- Bağlantılar, favicon, 404 davranışı, servis çalışanı ve önbellekleme kontrol edildi.

## Düzeltilen hatalar

### 1. Bilinmeyen sayfalar 200 dönüyordu (soft 404)
- `/this-page-does-not-exist` ve `/api/nope` 200 HTML dönüyordu.
- `404.html` eklendi; artık 404 ve `noindex` dönüyor.

### 2. favicon.ico HTML olarak dönüyordu
- `/favicon.ico` 200 `text/html` dönüyordu.
- Gerçek `favicon.ico` eklendi; artık `image/vnd.microsoft.icon`.

### 3. Step-up yazma izni aynı oturumla atlatılabiliyordu
- `/api/write-grant`, mevcut oturum token'ı "yeniden giriş" olarak verilirse grant üretebiliyordu.
- Artık step-up oturum kimliği mevcut oturumla aynıysa 403 dönüyor.

### 4. Anonim RPC yüzeyi çok genişti
- Anonim kullanıcı 169 SECURITY DEFINER fonksiyon çağırabiliyordu.
- Yalnızca gerçekten herkese açık RPC'ler allowlist'e alındı; anon çağrılabilir fonksiyon sayısı 10'a indi.
- Authenticated kullanıcıların mevcut yetkileri korundu.

### 5. Function search_path açıkları
- 5 fonksiyonda role mutable search_path vardı.
- `current_terms_version`, `moderation_compact`, `iban_checksum_valid`, `contains_iban`, `touch_updated_at` sabitlendi.

### 6. 30 günlük oturum sunucuda zorlanmıyordu
- `expire_stale_auth_sessions()` ve günlük pg_cron işi eklendi.
- 30 günden eski auth oturumları siliniyor. Test edildi.

### 7. Eksik foreign key indeksleri
- Advisor'ın bulduğu 61 eksik FK indeksi eklendi.

### 8. Şifre politikası
- Supabase minimum şifre uzunluğu 6'dan 8'e çekildi; uygulamadaki 8 karakter kuralıyla uyumlu hale getirildi.
- HaveIBeenPwned koruması Pro plan gerektirdiği için etkinleştirilemedi.
- Şifre/e-posta/MFA değişiklik bildirimleri etkinleştirildi.

## Doğrulama

- Anonim `admin_profiles` ve `send_group_message`: 401.
- Anonim izinli `hood_ils`, `public_hood_provinces`, `public_business_site`: 200.
- Auth `write_access_status`, `admin_moderation_terms`, `admin_profile_detail`: 200.
- 404 ve favicon MIME testleri başarılı.
- Admin panel mobil görünümde yatay taşma/JS hatası yok.

## Kalan bilinen noktalar

- 42 RLS initplan performans uyarısı (satır başına auth fonksiyonu çağrısı) ve 5 multiple permissive policy uyarısı sürüyor.
- HaveIBeenPwned koruması Supabase Pro gerektiriyor.
- Admin panelin yüksek riskli RPC'leri ayrıca step-up grant istemiyor; panel Cloudflare Access + admin rolüyle korunuyor.

### 9. Silinmiş oturumla açık kalan uygulama
- 30 günlük oturum temizliği sonrası auth.sessions kaydı silinse bile tarayıcıdaki access token kısa süre geçerli kalabiliyordu.
- Uygulama artık `no_session` durumunda oturumu kapatıp giriş ekranına yönlendiriyor.

### 10. Şifre değişikliği bildirimleri
- Supabase Auth'ta şifre/e-posta/MFA değişiklik bildirimleri kapalıydı; etkinleştirildi.

## Son advisor durumu

- Güvenlik: anon SECURITY DEFINER çağrılabilir fonksiyon **169 → 10**; function search_path uyarısı **5 → 0**.
- Performans: eksik FK indeksi **61 → 0**.
- Kalan: 42 RLS initplan, 5 multiple permissive policy, HIBP Pro planı.
- Bu düzeltmelerden sonra uygulama ve admin panelde JS/konsol hatası görülmedi.

## Admin panelde KVKK onay durumu

- Admin → Profiller ekranına KVKK onay durumu çubuğu eklendi.
- Özet: **3 güncel · 18 eksik**.
- Filtreler: Tümü (21), KVKK güncel (3), KVKK eksik (18).
- Her profil kartında **KVKK güncel** veya **KVKK eksik** rozeti ve onay tarihi gösteriliyor.
- `admin_profiles()` RPC'si artık `kvkk_accepted_at`, `terms_accepted_at`, `terms_version` ve `kvkk_current` alanlarını döndürüyor.
- Migration: `113_admin_kvkk_status.sql`
- Admin sürümü: `admin.js?v=26`

## Üyelik giriş bağlantısı düzeltmesi

- E-posta ile gelen magic link, `/api/auth/verify` üzerinden Supabase'e yönlendiriliyordu.
- Hata: bağlantıdaki `token_hash` parametresi Supabase `/auth/v1/verify` endpoint'ine **`token_hash`** olarak aktarılıyordu; bu endpoint **`token`** bekliyor.
- Düzeltme:
  - `/api/auth/verify` artık hem `token` hem `token_hash` kabul ediyor.
  - Supabase'e her zaman `token=` parametresiyle yönlendiriyor.
  - İlk GET isteği token'ı tüketmeden onay sayfası gösteriyor; kullanıcı butona basınca POST ile doğrulama yapılıyor. Böylece e-posta güvenlik tarayıcıları tek kullanımlık bağlantıyı erken tüketemiyor.
- Test: taze magic link iki kez GET edildi (token tüketilmedi), ardından POST ile Supabase doğrulaması **303** ve uygulamaya access token ile dönüş yaptı.
- Eski/expire olmamış `token_hash` linkleri de artık çalışıyor.

## Yaş/KVKK onayı sunucu kapısı

Sorun: E-posta doğrulamasıyla Supabase hesabı oluştuğu için kullanıcı “giriş yapmış” oluyordu. İstemci yaş/KVKK ekranını gösteriyordu; ancak sunucu taraflı RLS, onayı olmayan authenticated kullanıcıya bazı içerikleri API üzerinden okuyabiliyordu.

Düzeltme:
- `has_current_age_and_consent()` eklendi: 18 yaş onayı + güncel KVKK/kullanım koşulları şartı; admin muaf.
- `hood_scope_feed` bu kontrolü yapıyor.
- `posts_read`, `comments_read`, `group_messages_read` politikaları bu kontrolü istiyor.
- `posts_insert`, `comments_insert` bu kontrolü de istiyor.
- `join_hood` ve `send_group_message` aynı kapıyı kullanıyor.
- Böylece onaysız kullanıcı authenticate olabilse bile site içeriğine erişemiyor; onay ekranını tamamlaması gerekiyor.

Test:
- Onaysız geçici kullanıcı: posts SELECT boş, feed RPC **400** ve “18 yaş + güncel KVKK onayı gerekli” hatası.
- Yaş + güncel onay eklendikten sonra: posts SELECT ve feed RPC **200**.
- Admin hesabı onay kapısından muaf; feed erişimi devam ediyor.
- Migration: `114_legal_consent_server_gate.sql`

## Akış cursor sayfalaması ve RLS optimizasyonu

### Akış
- `hood_scope_feed_page` RPC'si eklendi: `p_before_created_at + p_before_id` cursor, `created_at desc, id desc` sabit sıralama.
- İstemci ilk 20 gönderiyi yüklüyor; “Daha fazla yükle” butonu ve IntersectionObserver ile otomatik yükleme var.
- Tekrarlanan kayıtlar engelleniyor; yükleme sonrası scroll konumu korunuyor.
- Akış sonunda “Akışın sonuna geldin” gösteriliyor.
- Test: 20 gönderi → “Daha fazla yükle” → 28 gönderi; tekrar/çakışma yok.

### RLS
- 40 policy'de `auth.uid()`/`auth.jwt()` çağrıları `(select ...)` biçimine alındı.
- 5 multiple permissive policy birleştirildi: business_documents, business_modules, business_sites, businesses, event_rsvps.
- Supabase performans advisor: initplan uyarısı **42 → 0**, multiple permissive **5 → 0**. Kalan yalnızca bilgilendirici kullanılmayan indeks uyarıları.

- App: `app.js?v=190`, `styles.css?v=113`
- Migration: `115_rls_initplan_and_policy_cleanup.sql`, `116_feed_cursor_pagination.sql`

## Giriş sayfası, silme butonu ve doğrulama e-postası

### Doğrulama sayfası
- `/api/auth/verify` HTML sayfası yerine statik `/giris-dogrula` sayfasına 302 yönlendiriyor.
- Statik sayfa `styles.css` kullanıyor; API’nin `default-src 'none'` CSP’si stilleri engellemiyor.
- Sayfa tek kullanımlık token'ı göstermeden önce gerçek kullanıcı tıklaması bekliyor.
- Test: API 302 → statik sayfa 200 → POST 302 → Supabase doğrulaması.

### Hesabımı sil butonu
- `prod-btn ghost danger` sınıfında kırmızı arka plan metinle aynı renkte kalıyordu; buton görünmez oluyordu.
- Ghost danger için beyaz zemin ve kırmızı metin ayrı tanımlandı.
- Hesaplanan stil: metin `rgb(163,49,49)`, zemin `rgb(255,255,255)`.

### Doğrulama e-postası
- Supabase “Confirm your email address” varsayılan İngilizce şablonu Türkçe, markalı şablonla değiştirildi.
- Konu: “Mahallemiz e-posta adresini doğrula”.
- KVKK bağlantısı ve destek adresi eklendi.

- App: `app.js?v=190`, `styles.css?v=114`

### Doğrulama e-postası testi

- Resend kayıtlarında eski doğrulama e-postası `2026-12-03 23:07 UTC` tarihinde **varsayılan İngilizce Supabase şablonuyla** gönderilmiş.
- Bu e-posta, özel confirmation şablonu devreye girmeden önceki kayıt.
- Yeni confirmation şablonu güncellendikten sonra test kaydı oluşturuldu:
  - Konu: `Mahallemiz e-posta adresini doğrula`
  - Gönderen: `Mahallemiz <noreply@mahallemiz.net>`
  - Markalı Türkçe HTML şablon
  - Resend durumu: delivered
- Eski e-postanın içeriği geriye dönük değiştirilemez; yeni kayıt/doğrulama e-postaları düzeltilmiş şablonla gönderilir.

## Kurumsal güven katmanı

- `/kurumsal`: kurumsal güven merkezi; hakkında, iletişim, destek, güvenlik, KVKK ve basın bağlantıları.
- `/hakkinda`: misyon, çalışma modeli ve ilkeler.
- `/iletisim`: destek, KVKK, güvenlik ve basın kanalları.
- `/destek`: sık sorulan sorular ve destek rehberi.
- `/durum`: `/api/health` üzerinden uygulama API durumu.
- `/.well-known/security.txt` ve `/security.txt` eklendi.
- Landing ve statik sayfalara kurumsal footer/bağlantılar eklendi.
- `/api/health` herkese açık, sır içermeyen sağlık uç noktası.
- Supabase güvenlik bildirim e-postaları (şifre/e-posta/MFA değişikliği) Türkçe markalı şablonlara çevrildi.
- Sitemap’e kurumsal sayfalar eklendi.
- Operasyon el kitabı: `marketing/kurumsal-operasyon-el-kitabi.md`.

Test: kurumsal sayfalar mobilde 390px taşmasız; `/durum` API durumunu “Çalışıyor” gösteriyor; `/api/health`, `security.txt` ve yeni sitemap URL’leri 200; landing footer bağlantıları mevcut.
- App: `app.js?v=192`, `styles.css?v=115`
