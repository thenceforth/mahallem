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

