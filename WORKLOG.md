# Mahallemiz Ortak Çalışma Günlüğü

Bu dosya **Claude Desktop** ve **DSH ajanının** yaptığı değişiklikleri birbirine bildirmesi için ortak kayıttır.
Buraya parola, API anahtarı, servis anahtarı veya kişisel veri yazılmaz.

## 2026-12-06 18:00 (Europe/Istanbul)
- **Aktör:** DSH
- **Özet:** Claude Desktop için Mahallemiz MCP sunucusu kuruldu; proje konumu, GitHub remote, canlı sürüm kontrolü, Supabase/Auth/Storage, mail görüntüleme ve ortak çalışma günlüğü araçları eklendi.
- **Dosyalar:** tools/mahallemiz-mcp/server.mjs, CLAUDE.md, marketing/claude-site-rehberi.md, WORKLOG.md
- **Not:** Claude her değişiklikten sonra günlüğe kayıt eklemeli; DSH yeni bir göreve başlarken günlüğü ve git durumunu okuyacak.

## 06.12.2026 18:17:52
- **Aktör:** Claude
- **Özet:** Yönetim paneli (/admin) baştan modüler yapıda yeniden yazıldı: 14 ekran, komut paleti, CSV dışa aktarımlar, denetim günlüğü, sistem sağlığı ve veri kalitesi kontrolleri. Canlıya alındı.
- **Dosyalar:** prod/admin.html, prod/admin.css, prod/admin-core.js, prod/admin-ui.js, prod/admin-app.js, prod/admin-views-overview.js, prod/admin-views-community.js, prod/admin-views-orgs.js, prod/admin-views-trust.js, prod/admin-views-system.js, prod/admin.js (silindi), marketing/admin-panel-v2.sql, marketing/admin-test/*, marketing/eski-admin/*, tools/mahallemiz-mcp/server.mjs, CLAUDE.md
- **Commit:** 24ec794
- **Deploy:** Cloudflare Pages deploy tamam (4839a690.mahallemiz.pages.dev); 10 admin dosyası yerel dosyalarla bayt bayt eşleşti, eski /admin.js 404.
- **Not:** Ekranlar: genel bakış, site trafiği, mahalleler, üyeler, gönderiler, işletmeler, belediye/muhtarlıklar, kurumsal talepler, moderasyon, sakin doğrulamaları, hesap kurtarma, denetim günlüğü, e-posta/bülten, sistem. Yeni RPC'ler marketing/admin-panel-v2.sql ile DB'ye uygulandı (geri alma için DROP'lar dosyada). Kaynak eksikse panel çökmez, 'Kurulum bekliyor' paneli gösterir. Test: marketing/admin-test (sahte veri, 73 kontrol, hepsi geçti; mobil 390px iframe ile kontrol edildi, mobile.html). Eski panel yedeği marketing/eski-admin. Deploy aracı bu MCP örneğinde PATH'te node bulamadığı için geçici node.cmd köprüsü kullanıldı ve silindi; server.mjs deployTool'a node dizinini PATH'e ekleyen kalıcı düzeltme yapıldı (MCP sunucusu yeniden başlayınca etkili olur). /admin* varlıkları Cloudflare Access arkasında. Admin çıkışı ana site oturumunu da kapatır (paylaşılan localStorage anahtarı mh.prod.session.v1). Öneriler: traffic_logs saklama süresini 90 güne indirmek, 'Test/deneme kayıtları' veri kalitesi uyarısındaki kayıtları temizlemek, sunucu tarafı istemci hata raporlama.

## 06.12.2026 19:03:15
- **Aktör:** Claude
- **Özet:** Genel site için vizyon incelemesi yapıldı; ücretli modül altyapısı (migration 039) canlı veritabanına uygulandı.
- **Dosyalar:** backend/supabase/migrations/039_module_pricing_ready.sql
- **Not:** Sahibinin sesli vizyonu Projects içinde urun-vizyonu.md olarak kayıtlı. Bulgular: yardım/kayıp/anket/etkinlik türleri, site yönetimi (daire, aidat, kasa, görev), veli görüşme dilimleri, işletme sitesi ve 12 modül zaten var. Eksikler: plaka/giriş kayıt defteri, site vardiyası, çevre il etkinlikleri, ödev, satış/promosyon modülleri, 3 belediye görünürlük kuralı doğrulaması, profil sayfası düzeni. Teknik borç: app.js 8784 satırlık tek IIFE, styles.css 414 farklı renk, 78 yazı boyutu, 136 !important.

## 06.12.2026 19:08:59
- **Aktör:** Claude
- **Özet:** Profilde anonim istatistik (Twitter analitiği tarzı) canlıya alındı: gönderilerde görüntülenme/yorum/tıklama/etkileşim oranı, yorumlarda yanıt sayısı ve gönderinin görüntülenmesi; kimlik gösterilmez.
- **Dosyalar:** prod/app.js, prod/styles.css, prod/sw.js, prod/*.html (sürüm), backend/supabase/migrations/040_anonymous_content_stats.sql
- **Commit:** 1abb764
- **Deploy:** app.js v=266, styles.css v=156, sw cache v4; canlıda doğrulandı (3dfa762d).
- **Not:** Yeni RPC my_comment_stats (yalnızca çağıranın kendi yorumları, kimlik yok). record_post_views artık yazarın kendi görüntülemesini saymaz. 'Kimler baktı' bilgisi bilerek yapılmadı. Deploy aracı yine node'u bulamadı; geçici node.cmd köprüsü kullanıldı ve silindi (kalıcı düzeltme server.mjs'te, MCP yeniden başlayınca etkili).

## 06.12.2026 19:15:42
- **Aktör:** Claude
- **Özet:** Akış ve profil ekranlarında okunabilirlik iyileştirmesi canlıya alındı; ana uygulama için sahte veriyle çalışan test düzeneği kuruldu.
- **Dosyalar:** prod/styles.css, prod/*.html (styles v=158), marketing/app-test/*
- **Deploy:** styles.css v=158 canlı (d62eaba3), yerelle birebir.
- **Not:** Düzenek: node marketing/app-test/server.js, sonra http://localhost:4173/marketing/app-test/index.html (?go=profile|groups, ?empty=1, ?fail=<rpc>); mobil için mobile.html?v=feed,profile. Önceki profil istatistik CSS'im mobilde kart yüksekliği boşluğu yaratmıştı (flex-basis), v=157 ile düzeltildi. Kök neden: styles.css'te 7-9px temel yazılar sonradan 10.5px'e override ediliyor; kalıcı çözüm tasarım token'ları. Sıradaki: kayıp eksikler (plaka kayıt defteri, site vardiyası, çevre il etkinlikleri, ödev, 3 belediye kuralı doğrulaması).

## 06.12.2026 19:19:16
- **Aktör:** Claude
- **Özet:** "3 belediye görsün" kuralı akışta uygulandı (migration 041): kurum gönderileri yalnızca izleyicinin bağlı olduğu muhtarlık, ilçe belediyesi ve il belediyesinden görünür.
- **Dosyalar:** backend/supabase/migrations/041_feed_institution_visibility.sql
- **Commit:** sonraki push
- **Not:** Yayın tarafı (publish_institution_announcement) zaten kapsamı sınırlıyordu; okuma tarafı eksikti. Kuru çalıştırma: Çiftlikköy sakini test belediyesinin 3 duyurusunu görür, Çınarcık ve Merkez sakini görmez. hood_scope_feed (etkinlik takvimi) bilerek değişmedi. Eksik kalan: belde/mahalle belediyesi katmanı veride modellenmiyor (institutions.kind yalnızca belediye|muhtar, alert_scope yalnızca il|ilce); çevre il etkinlikleri hâlâ yok. Frontend değişikliği ve deploy yok.

## 06.12.2026 19:20:30
- **Aktör:** Claude
- **Özet:** Kurum gönderisi görünürlük kuralı daraltıldı (042): yalnızca duyuru ve resmî uyarılar bağlı kurumlarla sınırlı; sohbet, etkinlik, anket vb. kurum paylaşımları kapsama göre görünür.
- **Dosyalar:** backend/supabase/migrations/042_feed_institution_visibility_announcements_only.sql
- **Not:** Kullanıcı örneği: Çiftlikköy sakini Altınova Belediyesi'nin duyurusunu görmez ama sohbet/etkinliğini görebilir. Test verisinde yalnızca duyuru olduğu için serbest kol veriyle sınanamadı. Frontend değişikliği ve deploy yok.

## 06.12.2026 19:26:59
- **Aktör:** Claude
- **Özet:** Çevre il etkinlikleri: komşu il verisi, RPC ve etkinlik ekranında "Çevre illerde" bölümü
- **Dosyalar:** backend/supabase/migrations/043_neighbor_province_events.sql, prod/app.js, prod/styles.css, prod/*.html, marketing/app-test/mock.js
- **Commit:** ec15648
- **Deploy:** app.js v=267, styles.css v=159 canlı
- **Not:** province_neighbors (81 il, 396 yönlü satır, Wikidata P47; 4 asimetrik çift simetriklendi). RPC neighbor_province_events: yalnızca belediye kurumu veya aktif işletme etkinlikleri, gelecek tarihli, announcement_id ile tekilleştirilmiş; sakin etkinlikleri hariç. Geri alma: migration başındaki yorum. Not: git commit sırasında WORKLOG ve audit html dosyaları da eklendi.

## 06.12.2026 19:32:17
- **Aktör:** Claude
- **Özet:** Site grupları için Plaka Defteri ve Güvenlik Vardiyası eklendi; veli grubunda ödev etiketi
- **Dosyalar:** backend/supabase/migrations/044_site_plate_log_and_shifts.sql, prod/app.js, prod/styles.css, prod/*.html
- **Commit:** 453662b
- **Deploy:** app.js v=268, styles.css v=160 canlı
- **Not:** group_plate_log (yalnızca yönetici, metin, 90 gün gösterim, kalıcı temizleme RPC) ve group_shifts (üyeler görür, yönetici düzenler). Rollback migration başlığında. RPC'ler geri alınan SQL testiyle doğrulandı. Arayüz harness'te denenmedi.

## 06.12.2026 19:38:39
- **Aktör:** Claude
- **Özet:** Belde/alt belediye katmanı, işletme Ürün-fiyat ve Promosyon modülleri, styles.css renk tokenlaştırma
- **Dosyalar:** backend/supabase/migrations/045_belde_layer.sql, backend/supabase/migrations/046_admin_belde_tools.sql, backend/supabase/migrations/047_admin_institution_belde_column.sql, backend/supabase/migrations/048_business_catalog_promos.sql, prod/app.js, prod/isletme.js, prod/admin-views-orgs.js, prod/styles.css
- **Deploy:** app.js v=269, styles.css v=161, isletme.js v=6, admin-views-orgs.js v=38
- **Not:** Belde: hoods.belde, institutions.belde; duyuru ve resmi uyarı yalnızca eşleşen belde mahallelerinde; yönetim panelinde Belde ve Mahalle ata düğmeleri. Veri girilmedi, Yalova'da belde yok. Satış: katalog ve kampanya, sipariş/ödeme yok, ücretli-hazır (business_module_entitled). Rollback notları migration başlıklarında. styles.css'te 60 sabit renk var(--prod-*) oldu, görünüm aynı.

## 06.12.2026 19:42:47
- **Aktör:** Claude
- **Özet:** app.js bölme başladı: etkinlik takvimi prod/app-events.js modülüne taşındı (modül kalıbı CLAUDE.md'de)
- **Dosyalar:** prod/app.js, prod/app-events.js, prod/index.html, prod/sw.js, marketing/app-test/index.html, CLAUDE.md
- **Deploy:** app.js v=270, app-events.js v=1, sw cache v5
- **Not:** Davranış değişmedi, harness ekran görüntüsü aynı. Yedek geçici dizindeydi. styles.css'te !important temizliği yapılmadı (görsel kayma riski).

## 06.12.2026 19:47:25
- **Aktör:** Claude
- **Özet:** app.js bölmesi: işletme paneli (app-business.js) ve site/veli grup paneli (app-sitepanel.js) modüllere taşındı; site sekme şeridi masaüstünde sarıyor
- **Dosyalar:** prod/app.js, prod/app-business.js, prod/app-sitepanel.js, prod/index.html, prod/sw.js, prod/styles.css, marketing/app-test/mock.js, marketing/app-test/index.html, CLAUDE.md
- **Deploy:** app.js v=272, app-business.js v=2, app-sitepanel.js v=1, styles.css v=162, sw cache v6
- **Not:** Bölme aracı (geçici) bağımlılıkları otomatik buldu; ilk sürüm sütun-0 fonksiyonları (toast) kaçırdığı için işletme modülü yeniden üretildi, canlıya o hâli çıktı. Harness: işletme paneli, site paneli vardiya ve plaka sekmeleri ekranda doğrulandı. !important temizliği yapılmadı.

## 06.12.2026 19:49:23
- **Aktör:** Claude
- **Özet:** app.js bölmesi: kurum profili, profil/hesap, mesajlar ve grup sohbeti modüllere taşındı (app.js ≈7.180 satır)
- **Dosyalar:** prod/app.js, prod/app-institution.js, prod/app-profile.js, prod/app-messages.js, prod/index.html, prod/sw.js, marketing/app-test/index.html, CLAUDE.md
- **Deploy:** app.js v=273; app-institution, app-profile, app-messages v=1; sw cache v7
- **Not:** Geçici bölme aracı silindi. Harness: profil ve mesajlar ekranları doğrulandı; kurum profili ve grup sohbeti ekranları harness'te açılmadı.

## 06.12.2026 19:55:21
- **Aktör:** Claude
- **Özet:** app.js modül bölmesi 3. parti: app-auth, app-feed, app-bizsite, app-applies, app-bizlist ayrıldı; ekranlar harness'ta doğrulandı.
- **Dosyalar:** prod/app.js, prod/app-auth.js, prod/app-feed.js, prod/app-bizsite.js, prod/app-applies.js, prod/app-bizlist.js, prod/index.html, prod/sw.js, CLAUDE.md
- **Commit:** b74c295
- **Deploy:** app.js v274 canlı (curl ile doğrulandı)
- **Not:** Sıradaki: styles.css !important temizliği (ekran ekran görsel kontrolle).

## 06.12.2026 19:57:08
- **Aktör:** Claude
- **Özet:** styles.css: 238 dağınık hex renk eş değerli --prod-* token'larına taşındı (görünüm değişmedi, ekran karşılaştırması aynı). styles v163 canlı.
- **Dosyalar:** prod/styles.css, prod/index.html
- **Deploy:** styles.css?v=163
- **Not:** Kalan 95 !important: çoğu [hidden]/reduced-motion/modal override; çakışan kuralların özgüllüğü incelenmeden kaldırılmadı (görünüm kayması riski).

## 06.12.2026 20:09:10
- **Aktör:** Claude
- **Özet:** Tutarsızlık analizi sonrası düzeltmeler: posts yazma yetkileri sertleştirildi (migration 125, rollback'li testle doğrulandı), sakin Sil/Düzenle ve yorum aksiyonları aktif hesap bağlamına bağlandı, site/veli paneli Özet sekmesi, gruplu gezinme, tıklanır KPI, kurulum listesi ve satır içi stil temizliğiyle yenilendi.
- **Dosyalar:** backend/supabase/migrations/125_post_write_hardening.sql, prod/app-feed.js, prod/app-sitepanel.js, prod/app.js, prod/styles.css, prod/index.html, prod/sw.js, CLAUDE.md
- **Deploy:** app.js v275, styles v164, app-sitepanel v2, app-feed v2, sw shell-v9
- **Not:** Test öncesi açık doğrulandı: kurum paylaşımı REST ile silinebiliyor, official_alert/view_count yazar tarafından değiştirilebiliyordu. Sonrası: 0 satır silme, kolonlar denied, kendi paylaşımı düzenle/sil çalışıyor. DB bağlamı bilmediği için belediye/sakin ayrımı arayüzde; sunucuda kurum/sakin paylaşım yolları ayrıldı.

## 2026-12-06 18:24 (Europe/Istanbul)
- **Aktör:** DSH
- **Özet:** 30 maddelik ürün yol haritasının ilk partisi yayınlandı: veli panelinden yoklama kaldırıldı, sekme “Sınıf listesi” oldu; mobil alt çubuk 5 öğeye indirildi (Akış/Mahalle/Yaz/Mesaj/Ben); akışa “Bugün mahallende” kartı ve yönlendirici boş durum eklendi.
- **Dosyalar:** prod/app-sitepanel.js, prod/app-feed.js, prod/app.js, prod/styles.css, prod/index.html, marketing/urun-yol-haritasi-30-madde-2026-12-06.md
- **Deploy:** Cloudflare Pages
- **Not:** Kalan 26 madde partiler halinde sürecek.

## 2026-12-06 18:26 (Europe/Istanbul)
- **Aktör:** DSH
- **Özet:** İkinci parti: akış ve profil için yükleme iskeletleri; belediye/muhtar/işletme/sakin paylaşımlarına rol renkleri; aidat satırlarında ödendi/bekliyor/yaklaşıyor/geciken durum renkleri ve mobil kart düzeni.
- **Dosyalar:** prod/app-feed.js, prod/app-profile.js, prod/app-sitepanel.js, prod/styles.css, prod/index.html, marketing/urun-yol-haritasi-30-madde-2026-12-06.md
- **Deploy:** Cloudflare Pages; app.js v279, styles v166, app-feed v4, app-profile v2, app-sitepanel v4
- **Not:** Canlı kontrol: rol sınıfları ve alt çubuk doğrulandı; konsol hatası yok.

## 2026-12-06 18:30 (Europe/Istanbul)
- **Aktör:** DSH
- **Özet:** Gizlilik merkezi ve şeffaflık sayfaları eklendi. Gizlilik merkezinde veri kategorileri, JSON veri indirme (my_data_export RPC) ve hesap ayarlarına geçiş; şeffaflık sayfasında topluluk ilkeleri ve şikâyet işleyişi var. Profil ve hukuki metinlerden bağlantılar eklendi.
- **Dosyalar:** prod/gizlilik-merkezi.html, prod/gizlilik-merkezi.js, prod/seffaflik.html, prod/app-profile.js, prod/legal.html, prod/index.html, backend/supabase/migrations/126_my_data_export.sql, marketing/urun-yol-haritasi-30-madde-2026-12-06.md
- **Deploy:** Cloudflare Pages; gizlilik veri indirme testte “İndirme tamamlandı”.
- **Not:** Kalan maddeler devam ediyor.

## 2026-12-06 18:31 (Europe/Istanbul)
- **Aktör:** DSH
- **Özet:** Profil sayfasına Paylaşımlarım / Yorumlarım sekmeleri ve sayaçları eklendi. Haftalık özet worker/cron altyapısı ile admin moderasyon kuyruğu mevcut durumda doğrulandı; roadmap’te tamamlandı olarak işaretlendi.
- **Dosyalar:** prod/app.js, prod/app-profile.js, prod/styles.css, prod/index.html, marketing/urun-yol-haritasi-30-madde-2026-12-06.md
- **Deploy:** Cloudflare Pages; app.js v280, app-profile v4, styles v167
- **Not:** Profil sekmeleri canlıda test edildi (Paylaşımlarım 3, Yorumlarım 7).

## 2026-12-06 18:33 (Europe/Istanbul)
- **Aktör:** DSH
- **Özet:** Kayıp/yardım ilanlarına “Bulundu / kapat” özelliği eklendi. posts.resolved_at + resolve_post RPC + akışta kapatma butonu ve “Bulundu” rozeti; kapatılan ilan soluk gösteriliyor.
- **Dosyalar:** backend/supabase/migrations/127_post_resolved.sql, prod/app-feed.js, prod/app.js, prod/styles.css, prod/index.html
- **Deploy:** Cloudflare Pages; app.js v281, app-feed v5, styles v168
- **Not:** UI testinde onay modalı, RPC ve “Bulundu” rozeti doğrulandı; test ilanı temizlendi.

## 2026-12-06 18:36 (Europe/Istanbul)
- **Aktör:** DSH
- **Özet:** Yardım talebi + gönüllü akışı eklendi. Yardım ilanlarında gönüllü sayısı, onaylı sakinler için “Yardım edebilirim / geri al” işlemi; gönüllü kimliği gösterilmiyor.
- **Dosyalar:** backend/supabase/migrations/128_help_offers.sql, prod/app.js, prod/app-feed.js, prod/styles.css, prod/index.html
- **Deploy:** Cloudflare Pages; app.js v282, app-feed v6, styles v169
- **Not:** Canlıda yardım kutusu ve gönüllü sayısı doğrulandı; test verisi temizlendi.

## 2026-12-06 18:38 (Europe/Istanbul)
- **Aktör:** DSH
- **Özet:** Görünüm ayarları eklendi: açık/koyu tema ve normal/büyük yazı modu; profil ayarlarında seçim, localStorage ile kalıcılık. Koyu tema için akış, filtre, arama, bölge tablosu, bağlam paneli ve kart yüzeyleri düzenlendi.
- **Dosyalar:** prod/app.js, prod/app-profile.js, prod/styles.css, prod/index.html, marketing/audit/koyu-tema.png
- **Deploy:** Cloudflare Pages; app.js v283, app-profile v5, styles v171
- **Not:** Koyu tema ve büyük yazı canlıda test edildi; konsol hatası yok.

## 2026-12-06 18:41 (Europe/Istanbul)
- **Aktör:** DSH
- **Özet:** Belediye talep/şikâyet takibi eklendi: sakin talep formu ve “Taleplerim”; belediye yönetiminde “Gelen talepler”, durum ve not güncelleme. /sikayet sayfası, today card ve profil bağlantısı.
- **Dosyalar:** backend/supabase/migrations/129_municipal_complaints.sql, prod/sikayet.html, prod/sikayet.js, prod/app-feed.js, prod/app-profile.js, prod/styles.css, prod/index.html
- **Deploy:** Cloudflare Pages; app-feed v7, app-profile v6, styles v172
- **Not:** Canlıda gelen talep, durum güncelleme ve belediye notu doğrulandı; test talebi temizlendi.

## 2026-12-06 18:43 (Europe/Istanbul)
- **Aktör:** DSH
- **Özet:** Anket sonuç raporu eklendi. /anket-rapor?id=... sayfası anket sorusunu, kurum adını, toplam oyu ve seçenek dağılımını yazdırılabilir resmî rapor olarak gösteriyor. Akıştaki anketlerde “Raporu aç” bağlantısı var.
- **Dosyalar:** backend/supabase/migrations/130_poll_report.sql, prod/anket-rapor.html, prod/anket-rapor.js, prod/app-feed.js, prod/styles.css, prod/index.html
- **Deploy:** Cloudflare Pages; app-feed v8, styles v173
- **Not:** Test anketiyle rapor sayfası doğrulandı; test kaydı temizlendi.

## 2026-12-06 18:44 (Europe/Istanbul)
- **Aktör:** DSH
- **Özet:** Kurum panosu eklendi: kurum paylaşımlarının toplam görüntülenme/yorum/yorum tıklaması/etkileşim oranı ve en çok görüntülenen paylaşımlar. “Paylaşım kayıtlarını gör” bağlantısı.
- **Dosyalar:** prod/app-institution.js, prod/app.js, prod/styles.css, prod/index.html
- **Deploy:** Cloudflare Pages; app.js v284, app-institution v2, styles v174
- **Not:** Canlıda Test Belediyesi panosu doğrulandı; konsol hatası yok.

## 2026-12-06 18:47 (Europe/Istanbul)
- **Aktör:** DSH
- **Özet:** Landing sayfasına gerçek platform sayacı eklendi: kayıtlı komşu, mahalle ve yayınlanmış paylaşım sayıları public_platform_stats RPC’sinden anonim olarak geliyor. Kurum panosu ve anket raporu önceki partilerde tamamlandı.
- **Dosyalar:** backend/supabase/migrations/131_public_platform_stats.sql, prod/app-auth.js, prod/app.js, prod/styles.css, prod/index.html
- **Deploy:** Cloudflare Pages; app.js v287, app-auth v2, styles v175
- **Not:** Landing sayacı canlıda doğrulandı; 30 maddelik hedefte kalanlar devam ediyor.

## 2026-12-06 19:00 (Europe/Istanbul)
- **Aktör:** DSH
- **Özet:** Site yönetimi kasasına yıllık rapor eklendi: aylık gelir/gider/net tablo, toplamlar ve Yazdır/PDF. Aidat hatırlatma/toplu bildirim mevcut akışta doğrulandı.
- **Dosyalar:** prod/app-sitepanel.js, prod/styles.css, prod/index.html, marketing/urun-yol-haritasi-30-madde-2026-12-06.md
- **Deploy:** Cloudflare Pages; app-sitepanel v5, styles v176
- **Not:** Yıllık rapor kod düzeyinde uygulandı; site yönetimi paneli için yazdırma düzeni hazır.

## 2026-12-06 19:02 (Europe/Istanbul)
- **Aktör:** DSH
- **Özet:** İşletme web sitesi düzenleyicisine kısa link + QR eklendi: adres kopyalama, canlı QR önizleme ve SVG QR indirme. İşletme kampanya/promosyon yönetimi mevcut akışta doğrulandı.
- **Dosyalar:** prod/app-bizsite.js, prod/styles.css, prod/index.html, prod/sw.js, marketing/urun-yol-haritasi-30-madde-2026-12-06.md
- **Deploy:** Cloudflare Pages; app-bizsite v2, styles v177, sw shell-v10
- **Not:** Canlıda QR alanı ve adres doğrulandı; sw önbelleği v10’a yükseltildi.

## 2026-12-06 19:04 (Europe/Istanbul)
- **Aktör:** DSH
- **Özet:** Resmî duyurulara “Okudum / anladım” işareti eklendi; okundu sayısı ve kendi işaretin görünüyor. Veli görüşmesi takvimi gün gün saat bloklarıyla mevcut akışta doğrulandı.
- **Dosyalar:** backend/supabase/migrations/132_post_acknowledgements.sql, prod/app.js, prod/app-feed.js, prod/styles.css, prod/index.html, prod/sw.js
- **Deploy:** Cloudflare Pages; app.js v288, app-feed v9, styles v178, sw shell-v11
- **Not:** Canlıda okundu sayacı ve işaretleme doğrulandı; test duyurusu temizlendi.

## 2026-12-06 19:06 (Europe/Istanbul)
- **Aktör:** DSH
- **Özet:** Muhtar hesapları için basit mod eklendi: hızlı işlemler kartı (duyuru, vatandaş talepleri), ayrıntılı yönetim ekranlarını gizleyen geçiş ve “Ayrıntılı mod” geri dönüşü. Tercih localStorage’da kalıcı.
- **Dosyalar:** prod/app-institution.js, prod/app.js, prod/styles.css, prod/index.html, prod/sw.js
- **Deploy:** Cloudflare Pages; app.js v289, app-institution v3, styles v179, sw shell-v12
- **Not:** Test kurumu geçici muhtar yapılarak canlıda doğrulandı; türü belediye olarak geri alındı.

## 2026-12-06 19:07 (Europe/Istanbul)
- **Aktör:** DSH
- **Özet:** Landing sayacı canlı aktiviteyle genişletildi: kayıtlı komşu, mahalle ve son 24 saatte paylaşım/yorum sayısı. Ayrıca muhtar basit modu tamamlandı.
- **Dosyalar:** backend/supabase/migrations/131_public_platform_stats.sql, prod/app.js, prod/index.html, prod/sw.js
- **Deploy:** Cloudflare Pages; app.js v290, sw shell-v13
- **Not:** public_platform_stats canlıda yeni alanlarla doğrulandı.

## 2026-12-06 19:08 (Europe/Istanbul)
- **Aktör:** DSH
- **Özet:** İşletme plan altyapısı eklendi: business_plans, business_subscriptions, business_plan_summary RPC’si ve işletme panelinde plan/kullanım kartı (ürün, kampanya, modül). Şimdilik tüm modüller ücretsiz.
- **Dosyalar:** backend/supabase/migrations/133_business_plans.sql, prod/app-business.js, prod/styles.css, prod/index.html, prod/sw.js
- **Deploy:** Cloudflare Pages; app-business v3, styles v180, sw shell-v14
- **Not:** İşletme panelinde plan ve kullanım kartı canlıda doğrulandı.

## 2026-12-06 19:10 (Europe/Istanbul)
- **Aktör:** DSH
- **Özet:** Duyuru şablonları ve zamanlama eklendi: aidat, kesinti, toplantı, temizlik, güvenlik şablonları; ileri tarihli duyuru planlama. Planlanan duyuru zamanı gelince listede görünür; hemen yayınlananlarda bildirim devam ediyor.
- **Dosyalar:** backend/supabase/migrations/134_group_announcement_schedule.sql, prod/app-sitepanel.js, prod/index.html, prod/sw.js
- **Deploy:** Cloudflare Pages; app-sitepanel v6, styles v181, sw shell-v15
- **Not:** Zamanlama RPC’si canlıda doğrulandı (planlı duyuru listede görünmüyor, zamanı gelince yayınlanacak).

## 2026-12-06 19:11 (Europe/Istanbul)
- **Aktör:** DSH
- **Özet:** İşletme randevu modülü eklendi: işletme saati açar (30 dk aralıklarla), /randevu?isletme=... sayfasından randevu alınır; dolu saat kapanır, işletme iptal/close yapabilir.
- **Dosyalar:** backend/supabase/migrations/135_business_appointments.sql, prod/app-bizsite.js, prod/randevu.html, prod/randevu.js, prod/styles.css, prod/index.html, prod/sw.js
- **Deploy:** Cloudflare Pages; app-bizsite v3, styles v182, sw shell-v16
- **Not:** Canlıda 4 saat açıldı, bir randevu alındı ve saat listeden kalktı; test saatleri silindi.

## 2026-12-06 19:13 (Europe/Istanbul)
- **Aktör:** DSH
- **Özet:** Son iki başlık tamamlandı: genel kurul/toplantı türü (RSVP + kararlar) ve site/veli panelinde nöbetçi eczane + pazar takvimi. Yol haritasındaki tüm maddeler işaretlendi.
- **Dosyalar:** backend/supabase/migrations/136_general_meeting.sql, backend/supabase/migrations/137_group_local_info.sql, prod/app-sitepanel.js, prod/styles.css, prod/index.html, prod/sw.js
- **Deploy:** Cloudflare Pages; app-sitepanel v8, styles v184, sw shell-v18
- **Not:** Genel kurul ve eczane/pazar RPC’leri canlıda doğrulandı; tüm maddeler tamamlandı.

## 2026-12-06 19:15 (Europe/Istanbul)
- **Aktör:** DSH
- **Özet:** İşletme hesaplarının etkinlik paylaşamaması düzeltildi. İşletme besteci artık Duyuru/Sohbet/Etkinlik türü seçtiriyor; etkinlikte tarih/saat/yer alanları açılıyor. create_business_post RPC’si event_at/event_place kabul edip kaydediyor.
- **Dosyalar:** backend/supabase/migrations/138_business_event_posts.sql, prod/app-feed.js, prod/app.js, prod/index.html, prod/sw.js
- **Deploy:** Cloudflare Pages; app.js v291, app-feed v10, sw shell-v19
- **Not:** İşletme bağlamında etkinlik paylaşımı canlıda test edildi; tarih/yer ve RSVP kartı göründü, test paylaşımı silindi.

## 2026-12-06 19:19 (Europe/Istanbul)
- **Aktör:** DSH
- **Özet:** Manuel “Eczane & Pazar” girişi kaldırıldı. İşletmeler bölümüne canlı nöbetçi eczane API’si eklendi: ilçedeki nöbetçiler ve konuma en yakın nöbetçi eczaneler; telefon, saat, adres, yol tarifi. CSP connect-src ve geolocation izni güncellendi.
- **Dosyalar:** prod/app-bizlist.js, prod/app.js, prod/app-sitepanel.js, prod/styles.css, prod/index.html, prod/sw.js, prod/_headers, backend/supabase/migrations/139_drop_group_local_info.sql
- **Deploy:** Cloudflare Pages; app.js v292, app-bizlist v2, app-sitepanel v9, styles v185, sw shell-v21
- **Not:** Canlıda ilçe listesi ve yakınımdaki eczaneler (konum izniyle) test edildi. API: eczaneadresi.com (kaynak e-Devlet/TİTCK).

## 2026-12-06 19:22 (Europe/Istanbul)
- **Aktör:** DSH
- **Özet:** Nöbetçi eczane “Yol tarifi” bağlantısı düzeltildi. API’nin mapsUrl alanı yalnızca eczane adı + sokak adresi içeriyordu ve arama URL’siydi; artık istemcide ad + açık adres + ilçe + il ile Google Maps yol tarifi (destination) URL’si üretiliyor. Koordinat varsa koordinat kullanılıyor.
- **Dosyalar:** prod/app.js, prod/index.html, prod/sw.js
- **Deploy:** Cloudflare Pages; app.js v293, sw shell-v22
- **Not:** Sembol Eczanesi için canlı href tam adres + Çiftlikköy/Yalova içeriyor.

## 06.12.2026 21:28:47
- **Aktör:** Claude
- **Özet:** Koyu mod tamamlandı: styles.css'teki sabit renkler rol bazlı token'a (784 kullanım, 387 token) çevrildi, koyu eşlenikleri üretildi; theme-init.js ile titremesiz açılış, sistem tercihi takibi ve güneş/ay hızlı geçiş düğmesi (kenar çubuğu, açılış sayfası, giriş üst çubuğu, mobil menü) eklendi.
- **Dosyalar:** prod/styles.css, prod/theme-init.js, prod/app.js, prod/app-auth.js, prod/app-profile.js, prod/index.html, prod/sw.js, marketing/app-test/mock.js, marketing/app-test/index.html
- **Deploy:** styles v186, app v294, app-auth v3, app-profile v7, theme-init v1, sw shell+1
- **Not:** Test: ?theme=dark|light URL parametresi tercihi kaydeder. Açık modda görünüm değişmedi (token değerleri özgün hex). Mobil üst çubukta düğme ve menüde 'Açık / koyu görünüm' maddesi var; gerçek telefonda kontrol edilmedi. Statik pazarlama sayfaları (kurum/basın vb.) kendi CSS'ini kullanıyor, kapsam dışı.

## 06.12.2026 21:42:54
- **Aktör:** Claude
- **Özet:** Üyelik/giriş zinciri testi (belediye daveti öncesi): canlı sayfalar, Turnstile kapısı, DKIM/DMARC, yeni üye tetikleyicisi, onay kapıları, .bel.tr otomatik onay, gmail+belgeli ve muhtar başvurusu, admin onayı rollback testiyle doğrulandı. Bulgu: aynı belediyenin birden çok personeli mükerrer otomatik onaylı hesap açabiliyordu; 126 ile engellendi.
- **Dosyalar:** backend/supabase/migrations/126_institution_duplicate_guard.sql
- **Commit:** 61e5807
- **Deploy:** gerekmedi (yalnızca DB)
- **Not:** Canlıda gerçek e-posta ile uçtan uca magic link denenmedi (Turnstile + gerçek posta kutusu gerekir).

## 06.12.2026 22:14:38
- **Aktör:** Claude
- **Özet:** Belediye talep modülü: talepler varsayılan özel (yalnızca kurum + talep sahibi); kurum yayına alıp çözüm notu ekleyebilir, uygunsuzu silebilir (yumuşak silme, sakine bildirim); talep üstünden yazışma (özel/herkese açık); sınırdaki sakinler yayınlanan talepleri anonim görür ve yazabilir. Rollback testiyle doğrulandı.
- **Dosyalar:** backend/supabase/migrations/131_complaints_privacy_thread.sql, prod/app-complaints.js, prod/styles.css
- **Deploy:** mahallemiz.net

## 06.12.2026 22:20:27
- **Aktör:** Claude
- **Özet:** İş ilanı modülü (140): işletmeler ilan açar (10 aktif sınır, son başvuru ≤90 gün), sakinler mahalle/ilçe/il kapsamında görür ve anonim numarayla başvurur; işletme başvuruyu yönetir ve yanıtlar, bildirimler gider. Sakin görünümü 'İş ilanları' menüsü, işletme paneli bölümü 'ilan' modülüyle. Rollback testiyle doğrulandı.
- **Dosyalar:** backend/supabase/migrations/140_business_jobs.sql, prod/app-jobs.js, prod/app.js, prod/app-business.js
- **Deploy:** mahallemiz.net

## 2026-12-06 20:26 (Europe/Istanbul)
- **Aktör:** DSH
- **Özet:** Sağ yan panel (Bölge istatistikleri, WhatsApp daveti, Mahalle işletmeleri, Etkinlik takvimi) akış dışındaki sayfalarda da görünür hale getirildi. Mahalle, Kurumlar, Talepler, Widget, İşletmeler, İş ilanları, Gruplarım, Mesajlar, Bildirimler ve etkinlikler kapsandı; istatistikler yüklenmemişse otomatik yükleniyor.
- **Dosyalar:** prod/app.js, prod/index.html, prod/sw.js, marketing/audit/rail-talepler.png
- **Deploy:** Cloudflare Pages; app.js v297, sw shell-v27
- **Not:** Canlıda 9 sayfada yan panel ve bölge tablosu doğrulandı; mobilde panel gizli kalmaya devam ediyor.

## 06.12.2026 22:35:17
- **Aktör:** Claude
- **Özet:** İş ilanı şikâyeti (141): sakin ilanı nedenle bildirir, 3 farklı kişide ilan otomatik gizlenir ve sahibine bildirim gider; admin Moderasyon panelinde ilanı gizle/kaldır/geri yükle yapabilir. İşletmenin yayınlanmış web sayfasında 'Açık pozisyonlar' bölümü (sayfası olmayan işletmede görünmez). ?v=ilanlar bağlantısı uygulamayı ilan görünümünde açar. Rollback testiyle doğrulandı.
- **Dosyalar:** backend/supabase/migrations/141_job_reports.sql, prod/app-jobs.js, prod/isletme.js, prod/app.js, prod/admin-views-trust.js
- **Deploy:** mahallemiz.net

## 06.12.2026 22:38:43
- **Aktör:** Claude
- **Özet:** İş ilanları sakin sayfası yeniden tasarlandı: işletme baş harfli ilan kartları, büyük başlık, maaş vurgusu, son tarih uyarısı (7 gün ve altı), segment kapsam seçici, uzun açıklama için 'Devamını oku', sadeleşmiş şikâyet/başvur satırı, yanıt alıntılı 'Başvurularım' listesi ve yönlendirmeli boş durum. Açık/koyu tema ve mobil kontrol edildi.
- **Dosyalar:** prod/app-jobs.js, prod/styles.css
- **Deploy:** mahallemiz.net

## 06.12.2026 22:42:30
- **Aktör:** Claude
- **Özet:** İşletme paneli baştan tasarlandı: logo/ad/durum içeren üst bölüm ve istatistik kutuları, ürün-kampanya-ilan bölümleri (satır listeleri, ekleme formları ayrı panelde), 15 modül için anahtarlı kartlar, 'Hesap ve belgeler' bölümü. İlan yönetimi başvuru kartları, yanıt alanı ve durum rozetleriyle yenilendi. Davranış ve veri çağrıları değişmedi.
- **Dosyalar:** prod/app-business.js, prod/app-jobs.js, prod/styles.css
- **Deploy:** mahallemiz.net

## 06.12.2026 22:47:47
- **Aktör:** Claude
- **Özet:** Sadeleştirme turu 1: site/veli grupları tek çalışma alanı oldu (Gruba gir → panel; Özet, Üyeler, Sohbet, Davet, Ayarlar aynı sayfada sekme; ayrı 'grubu yönet' sayfası kalktı). Sol menü yüksekliğe sığacak şekilde sabitlendi, profil/yükle kartı her zaman görünür. 'İş ilanları' ana menüden kalktı, İşletmeler sayfasında 'İşletmeler | İş ilanları' sekmesi oldu.
- **Dosyalar:** prod/app.js, prod/app-sitepanel.js, prod/app-messages.js, prod/app-jobs.js, prod/styles.css
- **Deploy:** mahallemiz.net

## 06.12.2026 22:54:17
- **Aktör:** Claude
- **Özet:** Grup yöneticisi toplantı/etkinlik duyurusu ve kararlarını düzenleyip silebiliyor (migration 142: group_event_update/group_event_delete, yönetici kontrolü, silince karar ve katılım kayıtları da gider; site/veli paneli Toplantı & Etkinlik sekmesinde Düzenle/Sil + satır içi form).
- **Dosyalar:** backend/supabase/migrations/142_group_event_manage.sql, marketing/test-142-rollback.sql, prod/app-sitepanel.js, prod/styles.css, prod/index.html, prod/sw.js
- **Commit:** 2198085
- **Deploy:** https://72ae0f55.mahallemiz.pages.dev
- **Not:** Rollback testi TEST-OK 142. Canlı tarayıcıda gerçek hesapla uçtan uca denenmedi.

## 2026-12-06 20:58 (Europe/Istanbul)
- **Aktör:** DSH
- **Özet:** Veli grubunda “Öneri & Şikayet” formunun metni veli grubuna uyarlandı: “Sınıf yönetimine veya öğretmene iletmek istediğin konuyu yaz. Gönderin öğretmen onayından sonra veli grubuna yayınlanır.” Başlık ve yönetici notu da veli bağlamına göre değişiyor.
- **Dosyalar:** prod/app-sitepanel.js, prod/index.html, prod/sw.js
- **Deploy:** Cloudflare Pages; app-sitepanel v12, sw shell-v33
- **Not:** 3A veli grubu panelinde canlı doğrulandı; site yönetimi metni değişmeden kaldı.

## 2026-12-06 21:01 (Europe/Istanbul)
- **Aktör:** DSH
- **Özet:** Veli grubu (ve site yönetimi) yöneticilerine öneri/şikayet kaydını silme yetkisi eklendi. Kayıt kartında onaylı “Sil” düğmesi; site_delete_feedback RPC’si grup yöneticisi/öğretmen yetkisi kontrol ediyor. Veli formu gönderim bildirimi de “öğretmene iletildi” olarak uyarlandı.
- **Dosyalar:** backend/supabase/migrations/143_feedback_delete.sql, prod/app-sitepanel.js, prod/index.html, prod/sw.js
- **Deploy:** Cloudflare Pages; app-sitepanel v13, sw shell-v34
- **Not:** Canlıda 3A veli grubu panelinde Sil düğmesi doğrulandı; RPC rollback testi başarılı.

## 06.12.2026 23:18:18
- **Aktör:** Claude
- **Özet:** Site ve işletme personeli: üye numarasıyla (başka ilde yaşayan da olabilir) personel ekleme, yönetim yetkisi vermez; sakinler/müşteriler göremez. Site: Operasyon (görev, vardiya, plaka defteri, olay & arıza) yalnızca yönetim + personele; Gruplarım'da personele özel panel. İşletme: tek 'Ekip & işleyiş' modülü (ekip, görev, vardiya, izin talebi/onayı, günlük defter); çalışmayan 9 yer tutucu modül silindi.
- **Dosyalar:** backend/supabase/migrations/143_site_staff_operations.sql, backend/supabase/migrations/144_business_team_ops.sql, prod/app-ops.js, prod/app-bizops.js, prod/app-sitepanel.js, prod/app-business.js, prod/app.js, prod/styles.css
- **Commit:** ce5f729, 0c766e7
- **Deploy:** https://741703c3.mahallemiz.pages.dev
- **Not:** Rollback testleri TEST-OK 143 ve 144. Harness ile yönetici/personel/mobil görünümler denendi; gerçek hesapla uçtan uca denenmedi. Eski site group_tasks verisi site gruplarında artık gösterilmiyor (veli grupları etkilenmedi). prod/app-jobs.js başkasının değişikliği, commit'e alınmadı.

## 06.12.2026 23:39:33
- **Aktör:** Claude
- **Özet:** Mobil alt çubuk açılır menülü eski düzene döndürüldü: Akış (veya Hesap), Kurumlar, Widget, İşletmeler, Mesajlar+Gruplar; her biri açılır sekme. 5426eea (İlk UX partisi) bunu Akış/Mahalle/Yaz/Mesaj/Ben ile değiştirmişti; Gruplar ve açılır menüler o yüzden kaybolmuştu.
- **Dosyalar:** prod/app.js, prod/index.html, prod/sw.js
- **Commit:** 44d9dfe
- **Deploy:** https://55a3f0a6.mahallemiz.pages.dev; app.js v303, sw shell-v42
- **Not:** Mobilde canlı denenmedi. 'Yaz' ve 'Mahalle' alt çubuktan çıktı; Mahalle ve Profil mobil yan menüde (Hesap/Keşfet) duruyor.

## 06.12.2026 23:43:01
- **Aktör:** Claude
- **Özet:** Mobil alt çubuk düzenlendi: Akış (çok hesapta Hesap) | Kurumlar ▾ | ortada yükseltilmiş Yaz | İşletmeler ▾ | Mesajlar+Gruplar ▾. Açılır sekmeler geri geldi. Widget mobil yan menüye (Keşfet) taşındı. Yaz düğmesi composer'a kaydırıp odaklıyor. UYARI DSH: alt çubuğu 5426eea gibi değiştirmeden önce sahibine sor; Gruplar ve açılır menüler sahibin isteği.
- **Dosyalar:** prod/app.js, prod/index.html, prod/sw.js
- **Commit:** 20ec942
- **Deploy:** https://18725b1e.mahallemiz.pages.dev; app.js v304, sw shell-v43
- **Not:** Harness 390px: 5 düğme, 3 açılır sekme açılıp kapanıyor, Yaz çalışıyor, konsol hatası yok. Gerçek telefonda denenmedi.

## 06.12.2026 23:48:25
- **Aktör:** Claude
- **Özet:** Misafir mahalle modunda Kurumlar, İşletmeler (ve nöbetçi eczane bölgesi) ve Widget artık görüntülenen (misafir) mahallenin verisini yüklüyor; kendi işletmelerim bölümü, işletme başvurusu düğmeleri ve mobil 'İşletmem' bölümü misafirde gizli. Ayrıca mobil alt çubuk: Akış | Kurumlar | Yaz | İşletmeler | Mesajlar+Gruplar (20ec942).
- **Dosyalar:** prod/app.js, prod/app-bizlist.js, prod/index.html, prod/sw.js
- **Commit:** 7d198ea
- **Deploy:** https://e5530d98.mahallemiz.pages.dev; app.js v305, app-bizlist v3, sw shell-v44
- **Not:** Misafir modu test harness'ında modellenmiyor (guest_hood_id null); yalnızca normal mod gerilemesi ve sözdizimi doğrulandı. Gerçek hesapla misafir mahalle denenmeli.

## 06.12.2026 23:51:12
- **Aktör:** Claude
- **Özet:** İşletme ve kurum hesabında Kurumlar, İşletmeler (nöbetçi eczane bölgesi dahil) ve Widget sayfaları artık hesabın bağlı olduğu mahalleye göre yükleniyor (resolveAccountFeedHood: kurumun hood_id'si, belediyede ilçenin ilk mahallesi, işletmenin hood_id'si, misafirde misafir mahalle, aksi halde sakin mahallesi). Akışla aynı mahalle çözümü kullanılıyor.
- **Dosyalar:** prod/app.js, prod/app-bizlist.js, prod/index.html, prod/sw.js
- **Commit:** 0e8c74c
- **Deploy:** https://fd3a3b84.mahallemiz.pages.dev; app.js v306, app-bizlist v4, sw shell-v45
- **Not:** Harness: sakin ve işletme bağlamında kurumlar/işletmeler sekmeleri hatasız. Farklı mahalledeki gerçek işletme/kurum hesabıyla denenmedi (harness tek mahalle). Belediye hesabında işletme listesi ilçenin ilk mahallesi (akışla aynı kural).

## 06.12.2026 23:58:06
- **Aktör:** Claude
- **Özet:** Belediye hesabında mahalle yerine belediye sınırları: akış kapsamları belde belediyesinde Belde > İlçe > İl, ilçe belediyesinde Belediye sınırları (ilçe) > İl; 'Mahallem' sekmesi belediyede yok. Migration 145: hood_scope_feed_page 'belde' kapsamını tanıyor (hoods.belde eşleşmesi). Kurumlar/İşletmeler/Widget belediyede sınırdaki tüm mahalleleri kapsıyor (areaHoodFilter); kurum sorgusuna belde alanı eklendi.
- **Dosyalar:** backend/supabase/migrations/145_feed_scope_belde.sql, marketing/test-145-rollback.sql, prod/app.js, prod/app-feed.js, prod/app-bizlist.js, prod/index.html, prod/sw.js, marketing/app-test/mock.js
- **Commit:** 1c5e606
- **Deploy:** https://b8373df7.mahallemiz.pages.dev; app.js v307, app-feed v12, app-bizlist v5, sw shell-v46
- **Not:** TEST-OK 145. Harness: belediye (belde'siz/belde'li), sakin, işletme akış sekmeleri ve kurum/işletme sekmeleri doğrulandı. Canlıda hoods.belde ve institutions.belde şu an boş; belde verisi girilmeden belde akışı çalışmaz (admin tarafında belde atama arayüzü yok). Belediye hesabında bazı metinler hâlâ 'mahalle' diyor (Mahallemdeki işletmeler vb.).

## 07.12.2026 00:04:08
- **Aktör:** Claude
- **Özet:** Belediye hesabında kalan 'mahalle' metinleri belediye sınırına uyarlandı (Kurumlar, İşletmeler, Widget, mobil açılır sekmeler). Trafik hatası: parmak izi (ve diğer uygulama içi) girişlerinde app_open kaydı yazılmıyordu, yalnızca sayfa yenilenince yazılıyordu; routeAfterProfile başına logTrafficEvent('app_open') eklendi. Admin'de belde atama zaten varmış (Kurumlar > Belde / Mahalle ata).
- **Dosyalar:** prod/app.js, prod/app-bizlist.js, prod/app-auth.js, prod/index.html, prod/sw.js
- **Commit:** e4ec27e
- **Deploy:** https://b66b046d.mahallemiz.pages.dev; app.js v308, app-auth v4, app-bizlist v6, sw shell-v47
- **Not:** Geçmiş kayıt düzeltilemez: parmak izi girişi yapıp sayfayı yenilemeyen kullanıcılar (ör. MH-453115 bugün 12:43 girişi) trafik listesinde yok. DNT/GPC açık tarayıcılar (Brave vb.) ve /api/traffic'i engelleyen reklam engelleyiciler de kayda geçmez.</notes>

## 07.12.2026 00:11:48
- **Aktör:** Claude
- **Özet:** Tutarlılık kontrolü + mobil alt çubuk: çok hesaplı kullanıcıda akış dışındaki sayfalarda ortadaki Yaz düğmesi Akış'e dönüyor (akışta Yaz). Yerel confirm/prompt çağrıları (yeniden giriş, işletme/kurum onayı, red gerekçesi) site diyaloglarına çevrildi; kurulum düğmesine aria-label. Kontrol bulguları: 0 JS hatası, 0 yatay taşma, 0 'undefined/null' metin, RPC'lerin tamamı DB'de var, sw precache tutarlı. Açık kalanlar: kontrast (açık temada küçük/soluk metinler, koyu temada prod-btn), app-jobs.js ve randevu.js'te yerel confirm/alert, tarih biçimi çeşitliliği.
- **Dosyalar:** prod/app.js, prod/index.html, prod/sw.js
- **Commit:** 2265122
- **Deploy:** https://39dd5522.mahallemiz.pages.dev; app.js v309, sw shell-v48
- **Not:** DİKKAT: d2d2d7e commit'inde index.html yanlış toplu Replace ile bozulmuştu (her 'a' → 'p'); yayına çıkmadan 2265122 ile geri alındı. Canlı sayfa doğrulandı. prod/app-jobs.js başkasının değişikliği, commit'lenmedi.

## 07.12.2026 00:24:25
- **Aktör:** Claude
- **Özet:** Kontrast düzeltildi (açık temada sol menü başlıkları, muted metinler, küçük gri yazılar; koyu temada ghost düğmeler ve filtre sekmeleri) — harness taramasında açık ve koyu temada kalan ihlal yok. Paylaşım/yorum/mesaj/bildirim zamanı tek kurala bağlandı: <1 sa 'X dk önce', <24 sa 'X saat önce', 1–6 gün 'N gün önce', ≥1 hafta '12 Kasım 14:30', ≥1 yıl '12 Kasım 2025 14:30'. İş ilanı silme onayı site diyaloğuna çevrildi.
- **Dosyalar:** prod/app.js, prod/app-jobs.js, prod/styles.css, prod/index.html, prod/sw.js
- **Commit:** db6e091
- **Deploy:** https://85cd8bf1.mahallemiz.pages.dev; app.js v310, app-jobs v7, styles v198, sw shell-v49
- **Not:** app-jobs.js'teki başkasının (DSH) 'İş ilanları' sayfa başlığı değişikliği de bu commit'e girdi (harness'ta hatasız). Kalan: randevu.js yerel alert, admin panelindeki tarih biçimleri, profil avatarı kontrast taraması yanlış pozitif.

## 2026-12-07 06:39 (Europe/Istanbul)
- **Aktör:** DSH
- **Özet:** Facebook’ta Mahallemiz işletme sayfası açıldı. Sayfa adı Mahallemiz, kullanıcı adı @mahallemiznet, kategori Yazılım Şirketi; web sitesi mahallemiz.net, e-posta sosyal@mahallemiz.net. Profil ve kapak görselleri yüklendi. Site sağ menüsündeki sosyal kısayollara Facebook eklendi.
- **Dosyalar:** prod/app.js, prod/index.html, prod/styles.css, prod/sw.js, marketing/sosyal-medya-hesap-durumu.md
- **Deploy:** Cloudflare Pages; app.js v313, styles v200, sw shell-v52
- **Not:** Facebook sayfası: https://www.facebook.com/mahallemiznet/ · WhatsApp bağlama, arkadaş daveti ve eylem düğmesi adımları atlandı.

## 2026-12-07 06:51 (Europe/Istanbul)
- **Aktör:** DSH
- **Özet:** Sosyal medya hesapları incelendi; X ve Instagram’da tanıtım gönderisi yayınlandı. Instagram gerçek kullanıcı adı @mahallemiz_net olarak tespit edilip site kısayolu düzeltildi. Facebook sayfası hazır; biyografi/eylem düğmesi/ilk gönderi eksik. TikTok oturumu yok, LinkedIn kişisel profil, YouTube kanalı doğrulanamadı.
- **Dosyalar:** prod/app.js, prod/app-auth.js, prod/index.html, prod/sw.js, marketing/sosyal-medya-hesap-durumu.md
- **Deploy:** app.js v314, app-auth.js v4, sw shell-v53
- **Site testi:** dört sosyal URL HTTP 200; konsol hatası yok.

## 2026-12-07 06:53 (Europe/Istanbul)
- **Aktör:** DSH
- **Özet:** Giriş öncesi ana sayfaya sosyal medya kısayolları eklendi. Hero alanında “Bizi takip et” satırı: X, Instagram, Facebook, TikTok. Footer’a Facebook ve TikTok eklendi. Masaüstü ve 390px mobil görünümde test edildi; konsol hatası yok.
- **Dosyalar:** prod/app-auth.js, prod/styles.css, prod/index.html, prod/sw.js
- **Deploy:** app-auth.js v5, styles.css v201, sw shell-v54
- **Not:** Kısayollar giriş öncesi landing sayfasında; sağ menüdeki kısayollar giriş sonrası için ayrıca duruyor.

## 2026-12-07 07:25 (Europe/Istanbul)
- **Aktör:** DSH
- **Özet:** Kişisel Google hesabının üzerine YouTube Marka Hesabı olarak “Mahallemiz” kanalı açıldı. Kullanıcı adı @mahallemiznet, kanal ID UCEO0P6bEo4M5SGo8I4UjuDg. Kanal açıklaması eklendi. Site sağ menüsüne, giriş öncesi ana sayfaya ve footer’a YouTube kısayolu eklendi. Kanal URL’si HTTP 200.
- **Dosyalar:** prod/app.js, prod/app-auth.js, prod/styles.css, prod/index.html, prod/sw.js, marketing/sosyal-medya-hesap-durumu.md
- **Deploy:** app.js v315, app-auth.js v6, styles.css v202, sw shell-v55
- **Not:** Kanal profil resmi/banner varsayılan; YouTube Studio > Özelleştirme’den tamamlanabilir. Kişisel @Thenceforth kanalı korunuyor.

## 2026-12-07 07:27 (Europe/Istanbul)
- **Aktör:** DSH
- **Özet:** TikTok oturumu e-posta doğrulama koduyla açıldı; TikTok hesabın askıya alındığını bildirdi. Profil/paylaşım yapılamadı. Diğer platformlar tamam; TikTok için itiraz veya telefonla doğrulanmış yeni hesap gerekiyor.
- **Dosyalar:** marketing/sosyal-medya-hesap-durumu.md
- **Not:** TikTok kısayolu hesap geri açılınca güncellenecek.

## 2026-12-07 10:08 (Europe/Istanbul)
- **Aktör:** DSH
- **Özet:** Yeni TikTok hesabına giriş yapıldı; görünen ad “Mahallemiz” ve biyografi kaydedildi. Kullanıcı adı değişikliği TikTok tarafından reddedildi (tüm denemeler “kullanılamıyor”). Site TikTok kısayolu yeni hesaba (`@user6169109540625`) bağlandı.
- **Dosyalar:** prod/app.js, prod/app-auth.js, prod/index.html, prod/sw.js, marketing/sosyal-medya-hesap-durumu.md
- **Deploy:** app.js v316, app-auth.js v7, sw shell-v56

## 2026-12-07 10:10 (Europe/Istanbul)
- **Aktör:** DSH
- **Özet:** TikTok kullanıcı adı kullanıcı tarafından **@mahallemiz.net** olarak, görünen ad **Mahallemiz** olarak düzeltildi. Site sosyal medya kısayolları yeni TikTok adresine bağlandı ve test edildi.
- **Dosyalar:** prod/app.js, prod/app-auth.js, prod/index.html, prod/sw.js, marketing/sosyal-medya-hesap-durumu.md
- **Deploy:** app.js v317, app-auth.js v8, sw shell-v57
- **Test:** TikTok profili HTTP 200; landing kısayolu doğru URL’yi açıyor; konsol hatası yok.

## 2026-12-07 10:14 (Europe/Istanbul)
- **Aktör:** DSH
- **Özet:** İşlem e-postalarına ortak sosyal medya footer’ı eklendi. X, Instagram, Facebook, TikTok ve YouTube bağlantıları; mobilde taşmayan iki satırlık pill düzeni; marka renkleri ve erişilebilir etiketler. `send-link`, kurum/işletme onayı ve parola sıfırlama e-postalarına uygulandı; düz metin sürümlerine de sosyal bağlantılar eklendi.
- **Dosyalar:** functions/_lib/email-social.js, functions/api/auth/send-link.js, functions/api/admin/approval-email.js, functions/api/auth/recovery.js
- **Deploy:** Cloudflare Pages Functions bundle; e-posta önizlemesi marketing/audit/email-social-preview.png
- **Test:** Masaüstü 720px ve mobil 390px önizlemede yatay taşma yok; tüm bağlantılar doğru.

## 2026-12-07 10:18 (Europe/Istanbul)
- **Aktör:** DSH
- **Özet:** Sistemin otomatik gönderdiği 9 e-posta şablonunun tamamı için örnek galeri hazırlandı (marketing/eposta-ornekleri.html). Yeni cihaz ve hesap kurtarma e-postalarına da ortak sosyal medya footer’ı eklendi; ekip içi bildirimler sade operasyonel düzende bırakıldı.
- **Dosyalar:** functions/_lib/email-social.js, functions/api/security/device.js, functions/api/account-recovery.js, marketing/eposta-ornekleri.html
- **Deploy:** Cloudflare Pages Functions bundle
- **Test:** Galeri 9 kart; kullanıcı e-postalarında X/Instagram/Facebook/TikTok/YouTube footer’ı; 720px ve 390px önizlemelerde taşma yok.

## 07.12.2026 12:22:00
- **Aktör:** Claude
- **Özet:** DSH'nin e-posta şablonları teslim notu okundu (marketing/eposta-sablonlari-claude-notu.md, commit fd17ab8). Kurallar benimsendi: sosyal footer tek kaynak functions/_lib/email-social.js (socialFollowHtml/Text), kullanıcı e-postalarında footer zorunlu, ekip içi bildirimler sade, adres değişirse yalnızca SOCIAL_LINKS; yeni şablonda helper kullan, elle kopyalama yok. Yerel kopya origin/main ile aynı, pull gerekmedi.
- **Not:** Not kökte değil marketing/ altında. Kod değişikliği yapılmadı.

## 2026-12-07 10:37 (Europe/Istanbul)
- **Aktör:** DSH
- **Özet:** Kurumsal logo kiti oluşturuldu. Tek kaynak `prod/brand/logo-mark.svg`; 16–1024 px PNG, 16/24/32/48/64 favicon.ico, PWA 192/512, maskable 512, Apple Touch 180 ve 1200×630 OG görseli üretildi. Eski krem hale/altın nokta kaldırıldı.
- **Yüzeyler:** Site başlıkları (JS + statik HTML), admin panel markı, e-posta başlığı, favicon/manifest/SW ve OG meta görselleri aynı logoya geçirildi. İkon URL'lerine `?v=2` cache-bust eklendi.
- **Dosyalar:** prod/brand/*, prod/icons/*, prod/favicon.svg/ico, prod/og-image.png, prod/app.js, prod/app-auth.js, prod/*.html, prod/styles.css, prod/manifest.json, prod/sw.js, functions/_lib/email-layout.js
- **Deploy:** app.js v318, app-auth.js v9, styles.css v203, sw shell-v58; Functions bundle yeniden yüklendi.
- **Not:** Claude'un e-posta yerleşimi (`email-layout.js`) korunarak logo başlığa eklendi.

## 2026-12-07 10:40 (Europe/Istanbul)
- **Aktör:** DSH
- **Özet:** Logo tüm sitede tek kaynağa bağlandı. `prod/brand/brand.js` ortak yardımcısı eklendi; `MHBrand.logoImg()`, `logoUrl()` ve `logoPngUrl()` ile hem site modülleri hem Claude tarafından kullanılabilir. Site başlıklarındaki ev ikonları ve metin marklar marka görseline dönüştürüldü; admin, güvenlik sayfası, favicon/PWA, OG ve e-posta başlığı aynı logoyu kullanıyor.
- **Dosyalar:** prod/brand/brand.js, prod/app.js, prod/app-auth.js, prod/index.html, prod/sw.js, prod/guvenlik.html, marketing/logo-kiti.md
- **Deploy:** app.js v319, app-auth.js v10, sw shell-v59
- **Test:** Canlı site başlık logosu 22px yüklendi; `MHBrand` yardımcısı çalışıyor; favicon/OG/brand dosyaları HTTP 200.

## 2026-12-07 10:52 (Europe/Istanbul)
- **Aktör:** DSH
- **Özet:** İlk açılış ekranındaki eski ev ikonu kurumsal logoyla değiştirildi (`prod-loader-mark`). 404 sayfasındaki eski mark da yeni logoya geçirildi; 404 stylesheet sürümü güncellendi.
- **Dosyalar:** prod/index.html, prod/styles.css, prod/404.html, prod/sw.js
- **Deploy:** styles.css v204, sw shell-v60
- **Test:** JavaScript kapalıyken canlı yükleme ekranı kontrol edildi; 40 px logo `/brand/logo-mark.svg` yükleniyor, başlık “Mahallemiz”, alt metin “Mahallen yükleniyor…”.

## 2026-12-07 11:51 (Europe/Istanbul)
- **Aktör:** DSH
- **Özet:** Logo PNG/ICO varlıkları saydam köşelerle yeniden üretildi; koyu zeminlerde beyaz köşe artefaktı giderildi. OG görseli yeniden üretildi. Tüm favicon/PWA/OG/e-posta referansları `?v=3` cache-bust ve `sw shell-v61` ile güncellendi.
- **Dosyalar:** prod/brand/*, prod/icons/*, prod/favicon.ico, prod/og-image.png, prod/manifest.json, prod/sw.js, tüm prod HTML referansları, functions/_lib/email-layout.js
- **Deploy:** statik + Functions; cache v3.

## 2026-12-07 12:13 (Europe/Istanbul)
- **Aktör:** DSH
- **Özet:** 6 sahnelik sinematik Mahallemiz animasyonu üretildi. 1920×1080, 24 fps, 1:45; Türkçe seslendirme, sentetik sinematik müzik ve bildirim SFX’i; her sahnede mahalle karakterleri ve Mahallemiz bildirim/duyuru arayüzleri kullanıldı.
- **Sahneler:** (01) kayıp anahtar + mahalle duvarı paylaşımı, (02) fırından sıcak simit bildirimi, (03) park etkinliği ve evdeki sakin, (04) belediye resmî uyarı bandı, (05) muhtar duyurusu, (06) gece polis ışıkları ve açıklayıcı bildirim.
- **Dosyalar:** marketing/video/mahallemiz-animasyon.mp4, mahallemiz-animasyon-kapak.jpg, mahallemiz-animasyon.srt, marketing/video/animasyon/build_cinematic.py ve audio/
- **Not:** Video kurgusal tanıtım amaçlıdır; duyurular temsilîdir.

