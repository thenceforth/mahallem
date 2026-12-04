# Mahallemiz — Yeni Özellikler (4 Aralık 2026)

## Tamamlananlar

- Push bildirimler: profil üzerinden izin, Web Push aboneliği, service worker bildirimi, worker cron ile gönderim.
- Komşu davet linki: kişisel referans bağlantısı, WhatsApp paylaşımı, kopyalama, davet sayacı.
- Belediye/muhtar hızlı başvurusu: halka açık lead formu, e-posta bildirimi, IP bazlı hız sınırı.
- Moderasyon: kullanıcı engelleme, engellenen içerikleri gizleme, engel kaldırma, yorum/yanıt bildirimi.
- İçerik keşfi: akış araması ve yorum sayısına göre sıralama.
- Ürün ölçümü: admin panelde 7 günlük aktif, gönderi, yorum, davet, özet abonesi ve kurum başvuru metrikleri.
- Haftalık özet: opt-in, Pazar 10:00 TR, yeni paylaşım yoksa gönderim yok, tek tıkla çıkış.

## Canlı sürümler

- `app.js?v=130`
- `config.js?v=5`
- `styles.css?v=68`

## Not

Gelişmiş anti-bot, otomatik anahtar kelime filtresi ve e-Devlet yaş entegrasyonu ayrı fazlardadır.

## Mahalle değişikliği ve misafir mahalle

- Birincil mahalle değişikliği **365 günde en fazla 2 kez**.
- Değişiklikte uygulama içi bildirim ve push bildirimi oluşturulur.
- İkinci bir **misafir mahalle** seçilebilir.
- Misafir mahalle sınırsız değiştirilebilir.
- Misafir mahallede paylaşım, yorum ve yanıt formları gizlenir; yalnızca okuma yapılır.
- `app.js?v=135`.
