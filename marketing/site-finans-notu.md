# Site Mali İşler — uygulama notu

Bu not, site yönetimi panelindeki **Mali İşler** modülünün canlıya alınan ilk sürümünü özetler.

## Canlı özellikler

- Site panelinde **Mali İşler** sekmesi.
- Daire başına **birden fazla malik**, kiracı ve diğer oturan kaydı.
- Malik/kiracı rollerinin grup üyeliğinden ayrılması.
- Gruptan çıkarılan kişinin erişiminin kesilmesi; 30 gün içinde **yalnızca üyeliğin** geri alınabilmesi. Daire ilişkisi yönetici tarafından yeniden kurulur.
- Borç oluştururken kapsam seçimi:
  - tüm site,
  - seçili bina/apartman,
  - seçili daireler.
- Borcun sorumlusu: **malikler** veya **kiracılar**.
- Toplam tutarın kapsamdaki daire sayısına bölünmesi; kuruşların en büyük kalan + dönüşümlü yöntemle dağıtılması (son daireye yüklenmez).
- Tekrarlayan **maliyet kalıpları** ve kategoriler:
  - daire borcu kalıbı,
  - grup gideri kalıbı (yönetici ücreti gibi; dairelere bölünmez).
- Çoklu **IBAN / ödeme hesabı**; borç bir hesaba bağlanabilir.
- Ödeme kodu üretimi (`12A-202612-AIDAT` biçiminde).
- Malik/kiracı ödeme bildirimi; yönetici onayı/reddi; onayda kasa geliri oluşur.
- Borç itirazı ve yönetici sonuçlandırması.
- Borç devri (kiracı → malik, eski malik → yeni malik) ve işlem geçmişi.
- 1 saat gecikmeli bildirim kuyruğu; yönetici “hemen gönder” diyebilir.
- Maliklerin kiracı borçlarını görüntüleme kaydı.

## Veritabanı

Migration: `backend/supabase/migrations/146_site_finance.sql`

Yeni tablolar:

- `site_unit_people`
- `site_cost_categories`
- `site_payment_accounts`
- `site_cost_templates`
- `site_cost_template_buildings` / `site_cost_template_units`
- `site_cost_runs`
- `site_unit_charges`
- `site_payments`
- `site_charge_transfers`
- `site_charge_disputes`
- `site_charge_events`
- `site_charge_views`
- `site_member_removals`
- `site_audit_log`
- `site_notification_outbox`

Tüm tablolarda doğrudan `anon/authenticated` erişimi kapalıdır; erişim `SECURITY DEFINER` RPC’ler ve RLS/uygulama kontrolleri üzerinden yapılır.

## Bildirim

`site_notification_outbox` kayıtları `*/5 * * * *` çalışan SEO/push worker’ı tarafından işlenir; due olan kayıtlar `notifications` tablosuna yazılır ve mevcut web-push hattı kullanılır.

## Not

- Yönetici ücreti aidatla mahsuplaşmaz; ayrı kasa gideri kalıbıdır.
- Yönetici rolü tek başına aidat muafiyeti vermez; muafiyet özelliği yoktur.
- Daire borçları daire üzerinde kalır; kişi ayrılsa bile silinmez.
