# Mahallemiz — Claude İçin Site Rehberi

Bu dosya Claude Desktop'un Mahallemiz MCP sunucusu üzerinden okuyacağı operasyon rehberidir.
Burada **hiçbir gizli anahtar, parola veya servis anahtarı yoktur**. Gizli bilgiler yerel
`.secrets` dosyalarında kalır; MCP araçları bunları kullanır ama Claude'a göstermez.

## Konum ve kaynak

- Yerel proje kökü: `C:\Users\mehme\OneDrive\Masaüstü\Fotoğraflar\deepseek-harness\default-workspace\kapi`
- GitHub deposu: https://github.com/thenceforth/mahallem
- Branch: `main`
- Yayın kaynağı: `prod/`
- Site canlı adresi: https://mahallemiz.net
- Claude Desktop MCP sunucusu bu yerel kökü `MAHALLEMIZ_ROOT` ile kullanır.
- Claude bir dosya ararken önce `mahallemiz_konum`, sonra `mahallemiz_dosya_listele`
  araçlarını kullanmalıdır. GitHub deposu yerel çalışma kopyasından ayrıdır.

## Site

- Ad: Mahallemiz
- Adres: https://mahallemiz.net
- Amaç: Türkiye'de mahalle ölçeğinde komşuluk ve yerel dayanışma ağı.
- Dil: Türkçe.
- Marka: orijinal ev ikonu + “Mahallemiz” yazısı.
- Statik PWA, build adımı yok. Kaynak: `prod/`.

## Teknoloji

- Frontend: Vanilla JavaScript SPA, `prod/app.js`, `prod/styles.css`, `prod/index.html`.
- PWA: `prod/sw.js`, `prod/manifest.json`.
- Backend: Supabase (Postgres + Auth + Storage), proje ref: `mxywhidfpwyuqwvpdaxf`.
- Hosting: Cloudflare Pages projesi: `mahallemiz`.
- Özel alan adı: `mahallemiz.net`.
- Cloudflare Pages Functions: `functions/` (ör. `/api/auth/send-link`, `/api/admin/approval-email`).
- Yönetici paneli: `/admin` (Cloudflare Access ile korunur; `/admin*` varlıkları da Access arkasındadır). Modüler yapı: `prod/admin.html` (ince kabuk) + `prod/admin.css` + `prod/admin-core.js` (MHA: oturum, RPC, kaynak kaydı), `admin-ui.js` (bileşenler), `admin-app.js` (açılış/yönlendirme/Ctrl+K) ve ekran dosyaları `admin-views-{overview,community,orgs,trust,system}.js`. Yeni ekran = `MHA.view({...})` ile ilgili views dosyasına ekle. Eski tek parça panel yedeği: `marketing/eski-admin/`. Sahte veriyle test düzeneği: `marketing/admin-test/` (`node marketing/admin-test/server.js`, sonra `index.html?selftest=1`; canlıya gitmez).
- E-posta: Resend API; gönderen `noreply@mahallemiz.net`, yanıt `destek@mahallemiz.net`.
- Auth yöntemleri: Google, e-posta magic link, parola, passkey/parmak izi, 2FA.
- RLS + SECURITY DEFINER RPC'ler kullanılır.

## Çalışma kuralları

- Demo sayfası, sahte ekran veya örnek sayfa oluşturma.
- Logo/marka değiştirme.
- Kullanıcı istemedikçe tam sayfa yeniden tasarım yapma; küçük ve geri alınabilir değişiklikler yap.
- Frontend dosyaları değişince cache-busting query string'leri artır:
  - `app.js?v=N` (index)
  - `styles.css?v=N` (tüm HTML dosyaları)
  - `admin-*.js?v=N` ve `admin.css?v=N` (admin.html; hepsinde aynı sürüm numarası)
- Deploy öncesi `node --check prod/app.js` ve `node --check prod/admin-*.js` (her dosya için).
- Deploy komutu MCP `mahallemiz_deploy` aracıyla yapılır; onay ister.
- Veritabanı şemasını değiştirmeden önce migration SQL dosyası üret ve onaya sun.
- Üretimde kullanıcı verisi silme; test kayıtlarını temizle.
- RLS/güvenlik kontrollerini zayıflatma.
- Gerçek parola, API anahtarı veya servis anahtarı isteme/yazma.

## Hesap modeli

### Sakin hesabı
- Her kullanıcının temel hesabıdır.
- Kendi mahallesinin akışını görür.
- Paylaşım, yorum, oy, etkinlik katılımı yapabilir.
- `profiles.role = 'sakin'` (admin ayrıcalıklı).

### Misafir mahalle
- Sakin hesabının ikinci mahalleyi yalnızca okuma modunda görmesidir.
- Paylaşım/yorum yapılamaz.
- Bağlam `guest` olarak temsil edilir.

### Kurum hesabı
- Belediye veya muhtar hesabı.
- `institutions` tablosu; `owner_id` ve `institution_members` üyeleri.
- Kurum normal paylaşımı il düzeyinde görünür.
- Resmî uyarı bandı yalnızca kurumun yetki sınırında gösterilir.
- Kurum kendi normal paylaşımlarını düzenleyip silebilir.
- Kurum, işletme açamaz.
- Kurum hesabı, sakin kimliğinden ayrı bir içerik kimliğidir.

### İşletme hesabı
- `businesses` tablosu, `owner_id` ve `business_members`.
- İşletme paylaşımı kendi kimliğiyle yapılır; sakin kişisel hesabıyla karışmaz.
- İşletme il düzeyinde akış görür.
- İşletme kendi paylaşımlarını düzenleyip silebilir.
- Kurum bağlamında sakinin işletmesi “benim işletmem” olarak gösterilmez.

## Önemli ürün davranışları

- Profil butonu: aktif hesabın paylaşımları + istatistikleri + diğer paylaşımlara yapılan yorumlar.
- Ayarlar (çark): yalnızca ayarlar; paylaşım/istatistik gösterilmez.
- Mobilde sakin hesabı ayarları, profil başlığındaki yeşil tik işaretinin sağındaki çark ile açılır.
- Düzenlenen paylaşımda “· düzenlenmiştir” etiketi görünür.
- Kurum ve işletme bağlamında işletme başvurusu ifadeleri gösterilmez.
- Site performansı zaman aralıkları: 1 / 7 / 30 / 90 gün.
- Admin panelinde “Bugün ziyaret eden üyeler” listelenir; yöneticinin kendi ziyaretleri hariçtir.
- Trafik istatistiklerinde IP ve tam user-agent gösterilmez; anonim ziyaretçiler kimliklendirilmez.

## Test hesapları ve kimlikler

Bunlar gizli değildir; yalnızca geliştirme bağlamıdır.

- Yönetici/test profili: `5e0063f3-50a3-4297-8357-2dd825a9c0e2`
  - E-posta: `mehmetalper77@gmail.com`
  - Kullanıcı no: `MH-932212`
  - Rol: admin
- Test kurumu: `Test Belediyesi (Deneme)`
  - ID: `b1d3e4ae-3279-4051-a55f-56899585a161`
  - Yalova / Çiftlikköy
- Test işletmesi: `Mahallemiz.net`
  - ID: `ad20978e-b359-4772-acdc-14614352da30`
  - Mahalle: Sahil
- Sakin mahallesi: Sahil (`hood_id` 31566)
- Misafir mahallesi: Dikilitaş
- Başka bir test kullanıcısı: Dilek Ö. (`MH-281598`)
- Test işletme paylaşımı: “test işletmem” — kullanıcı içeriğidir; silme.

### Giriş

- Yönetici e-postası: `mehmetalper77@gmail.com`
- Parola veya servis anahtarı Claude'a verilmez.
- MCP sunucusu yerel oturum/anahtarları kendi çalıştırır.
- Admin paneli `/admin` Cloudflare Access ile korunur.

## Bilinen altyapı

- Supabase Management API üzerinden SQL çalıştırılabilir; MCP `mahallemiz_veritabani_sorgula` salt okunur.
- Yerel `.secrets/supabase.env`: Supabase erişim anahtarı, proje ref.
- Yerel `.secrets/cloudflare.env`: Cloudflare API token, account ID.
- Yerel `.secrets/resend.env`: Resend anahtarı.
- **Bu dosyaların içeriği Claude'a gönderilmez.**
- Cloudflare deploy: `wrangler@4.169.1 pages deploy ./prod --project-name=mahallemiz --branch=main --commit-dirty=true`.
- Node/pnpm yolları kullanıcının DSH runtime dizinindedir; MCP sunucusu otomatik bulur.

## Önemli SQL/RPC alanları

- `hood_scope_feed_page(...)`: bölge/hesap bağlamına göre akış.
- `create_business_post`, `update_business_post`, `delete_business_post`.
- `update_institution_post`, `delete_institution_post`.
- `create_account_comment`, `account_profile_posts`, `account_profile_comments`.
- `create_context_group`, `groups.institution_id/business_id`.
- `admin_traffic_stats`, `admin_traffic_users`.
- `review_resident_verification`, `review_business`, `review_institution`.
- Approval email: `functions/api/admin/approval-email.js`.

## Son yapılan işler

- Hesap bağlamına göre akış, paylaşım, yorum, grup ve mesaj kimliği.
- Kurum/işletme paylaşım düzenleme-silme.
- Düzenlenmiş paylaşım etiketi.
- Profil paylaşımları/istatistikleri ve yorumlar.
- Profil/ayarlar ayrımı.
- Mobil sakin hesabı ayarlar çarkı.
- Kurum bağlamında işletme açma ifadelerinin kaldırılması.
- Admin onay e-postası.
- Google OAuth beyaz ekran düzeltmesi.
- Site performansı 1/7/30/90 gün ve bugünkü ziyaretçi listesi.
- Arayüz okunabilirlik/font büyütme.

## Claude'a not

Bir değişiklik isteğinde önce `mahallemiz_rehber` aracını oku. Sonra ilgili dosyayı incele.
Değişiklikten sonra sözdizimi kontrolü yap, mümkünse MCP dosya okuma ve SQL sorgusuyla doğrula.
Deploy ve SQL uygulama araçları onay ister; kullanıcı onaylamadan çalıştırma.


## Güvenlik ve gerçek durum (6 Aralık 2026 doğrulaması)

- `sitemap.xml` canlıda **200** dönüyor ve dinamik üretiliyor; eksik olduğu tespiti geçersiz.
- DMARC kaydı `p=reject`; izleme modunda değil.
- Yöneticinin kendi trafiği istatistiklerden ve ziyaretçi listesinden çıkarıldı.
- Site performansı 1/7/30/90 gün seçeneklerine sahip.
- İç RPC'lerin büyük bölümünün `anon` çalıştırma yetkisi kaldırıldı; yalnızca
  `hood_*`, `public_*`, `current_terms_version`, `group_invite_info` gibi herkese açık
  fonksiyonlar anonim kaldı. `admin_*` ve yazma RPC'leri artık `anon` tarafından çağrılamaz.
- Mevcut yoğunluk: 30 profil, 29 mahalle üyeliği, 26 farklı mahalle; en kalabalık mahalle 3 üye.
- Ürün stratejisi: 32.000 mahalleye dağılmak yerine tek mahalle/ilçe odaklı başlatma ve çekirdek akış.

## MCP ek araçları

- `mahallemiz_supabase_bilgi` — proje ref/URL, tablolar, fonksiyonlar, RLS durumu.
- `mahallemiz_auth_kullanicilari` — Supabase Auth kullanıcıları/e-posta araması (parola yok).
- `mahallemiz_storage_listele` — storage bucket listesi.
- `mahallemiz_mailler` — Resend üzerinden gönderilmiş son e-postalar.
- `mahallemiz_mail_detayi` — tek e-posta detayı (HTML/metin gövdesi).
- `mahallemiz_mail_domainleri` — gönderim alan adları ve doğrulama durumu.
- Ham servis anahtarları Claude'a verilmez; araçlar yerel `.secrets` ile çalışır.


## Güncel proje durumu (6 Aralık 2026, doğrulanmış)

- Yerel Node: **v24.21.0**
  - Yol: `C:\\Users\\mehme\\.dsh\\dsh-runtimes\\dsh-primary-runtime\\dependencies\\node\\bin\\node.exe`
  - Sistem `node` PATH'te yok; MCP ve deploy araçları mutlak yolu kullanır.
- pnpm: `C:\\Users\\mehme\\.dsh\\dsh-runtimes\\dsh-primary-runtime\\dependencies\\pnpm\\bin\\pnpm.cjs`
- GitHub remote ve branch: `https://github.com/thenceforth/mahallem.git` / `main`
- Son commit: `3972e45` — remote `main` ile aynı. Yani GitHub'a **push edildi**.
- Canlı kontrol (son doğrulama):
  - `https://mahallemiz.net/index.html` → `diag.js?v=2`, `app.js?v=265`, `styles.css?v=155`
  - Canlı `diag.js` v2 içinde gürültü filtresi ve `capture=true` var.
  - `/api/health` → `200`.
- Yerelde commitlenmemiş **214 takip edilmeyen** dosya var; bunlar ağırlıklı olarak
  `marketing/audit/` ekran görüntüleri ve iki HTML önizleme. Takipli kaynak dosyası
  değişikliği yok kabul edilir; `mahallemiz_konum` bunları sayılı özetler.
- GitHub'a push canlı siteyi güncellemez; canlıya alma **Cloudflare Pages deploy** ile yapılır.
- Bu bilgileri canlı olarak `mahallemiz_konum` aracı döndürür:
  node sürümü, git head/remote hash/push durumu, son commitler, canlı script sürümleri
  ve health durumu.

## Claude için çalışma akışı

1. `mahallemiz_konum` — güncel yerel/GitHub/canlı durumu al.
2. `mahallemiz_rehber` — mimari ve hesap modelini oku.
3. İlgili dosyaları `mahallemiz_dosya_oku` ile incele.
4. Değişikliği yap; `node --check` ile sözdizimini doğrula.
5. Gerekirse commit/push; ancak push'un canlıyı güncellemediğini unutma.
6. Canlıya almak için `mahallemiz_deploy` (confirm=DEPLOY) kullan.
7. Deploy sonrası `mahallemiz_konum` ile canlı diag/app sürümlerini kontrol et.
## Ortak çalışma protokolü (Claude + DSH)

- Ortak gerçek kaynak: GitHub deposu + bu yerel çalışma kopyası + `WORKLOG.md`.
- Claude ve DSH birbirinin sohbetini görmez; bu yüzden her işe başlarken:
  1. `mahallemiz_konum`
  2. `mahallemiz_gunluk_oku`
  3. `git status` / son commitler
  kontrol edilir.
- Aynı dosya üzerinde iki ajan aynı anda çalışmamalı. Kullanıcı işleri sırayla verir;
  paralel çalışma gerekiyorsa farklı dosya kapsamları seçilir.
- Her değişiklikten sonra:
  - sözdizimi kontrolü (`node --check prod/app.js`, `node --check prod/admin-*.js` (her dosya için))
  - commit + push
  - gerekiyorsa Cloudflare deploy
  - canlı sürüm kontrolü
  - `mahallemiz_gunluk_ekle` ile WORKLOG.md kaydı
- Bir ajanın commitlenmemiş değişikliği varsa diğeri üzerine yazmadan önce `git diff` ile inceler.
- Claude tamamladığı işi WORKLOG.md’ye; DSH de kendi değişikliklerini aynı dosyaya yazar.
- Gizli anahtar/parola günlüğe veya sohbete yazılmaz.




## Claude'un operasyonel yetkileri

Claude Desktop MCP üzerinden şunları yapabilir:

- **Terminal:** Proje kökünde PowerShell komutu çalıştırma
  (`mahallemiz_terminal`, confirm=ÇALIŞTIR). Git, node --check, test, curl, dosya işlemleri.
- **Git:** terminal üzerinden status/diff/log/add/commit/push.
- **Deploy:** Cloudflare Pages (`mahallemiz_deploy`, confirm=DEPLOY).
- **Veritabanı:** salt okunur SQL (`mahallemiz_veritabani_sorgula`) ve SQL dosyası uygulama
  (`mahallemiz_sql_uygula`, confirm=UYGULA).
- **Supabase:** proje/tablo/RLS bilgisi, Auth kullanıcıları, Storage bucket'ları.
- **Mail:** Resend gönderilmiş mailler, mail detayı, alan adları.
- **Tarayıcı:** canlı site/localhost ekran görüntüsü (`mahallemiz_ekran_goruntusu`).
- **Dosya:** listeleme, okuma, yazma.
- **Ortak günlük:** `mahallemiz_gunluk_oku` / `mahallemiz_gunluk_ekle`.
- **Konum:** Node sürümü, GitHub push durumu, son commitler, canlı sürümler.
- **Hesaplar:** profiller, kurumlar, işletmeler.

Sınırlar:
- Ham servis anahtarları Claude'a verilmez; araçlar yerel `.secrets` ile çalışır.
- Terminal komutlarında `.secrets`/servis anahtarı ifadeleri engellenir.
- Aynı anda iki ajan aynı dosyalara yazmamalıdır.
- Claude'un sohbet bağlamı DSH'nin bağlamı değildir; ortak durum Git + WORKLOG.md üzerinden taşınır.

## app.js modül düzeni
- Ana uygulama hâlâ tek IIFE (prod/app.js). Ayrılan parçalar prod/app-<ad>.js dosyalarıdır ve index.html'de app.js'ten ÖNCE yüklenir.
- Modül kalıbı: window.MHMods.<ad> = function (ctx) { ...; return { ... }; }; app.js modülü ctx (state, api, esc, icon, ...) ile kurar. Yeni modül dosyasını prod/sw.js SHELL listesine ekle ve CACHE sürümünü artır.
- Ayrılan: pp-events.js (etkinlik takvimi ve çevre il etkinlikleri). Sıradaki adaylar: işletme paneli, site/veli grup paneli.
- Test harness (marketing/app-test/index.html) de modül dosyalarını app.js'ten önce yüklemelidir.

- Ayrılan modüller: app-events.js, app-business.js (işletme paneli ve ürün/promosyon), app-sitepanel.js (site/veli grup paneli). Test: marketing/app-test/mock.js içinde ?go=<görünüm>&click=<seçici>|<seçici> ile ekranlara gidilir.
- Ayrılan (devam): app-institution.js (kurum profili), app-profile.js (profil, hesap, bildirim tercihleri), app-messages.js (mesajlar ve grup sohbeti). Ayrılan (3. parti): app-auth.js (giriş/kayıt/onboarding/2FA/passkey), app-feed.js (akış ve gönderiler), app-bizsite.js, app-applies.js (başvurular), app-bizlist.js. app.js'te kalan: mahalle/gruplar görünümleri, bildirimler, çekirdek yardımcılar. Modül ctx bağımlılıkları sıralama hatasına açıktır; sonradan tanımlanan fonksiyonları lazy sarmalayıcıyla ver.
- Yazma yetkisi: posts için tablo seviyesi UPDATE/INSERT kapalı, kolon bazlı grant (migration 125). Kurum/işletme paylaşımı yalnızca *_institution_post / *_business_post RPC'leriyle değişir; sakin DELETE/UPDATE politikası institution_id ve business_id boş olanla sınırlı. Arayüzde sakin Sil/Düzenle yalnızca sakin bağlamında görünür (inResidentContext).
- Site/veli paneli: varsayılan sekme 'ozet' (renderSiteOverview), sekmeler gruplu (.site-nav), KPI kartları tıklanır.
