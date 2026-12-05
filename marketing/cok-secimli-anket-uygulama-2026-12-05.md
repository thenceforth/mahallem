# Çok Seçimli Anket Oluşturucu — 2026-12-05

## Üretimde eklenenler

- Anket oluşturucuda dinamik seçenek listesi:
  - 2–12 seçenek
  - seçenek ekleme/kaldırma
  - yukarı/aşağı sıralama
  - her seçenek için 80 karakter sınırı
- Tek seçim / çok seçim modu.
- Seçeneklerde boş, tekrar eden veya 80 karakteri aşan değerler reddediliyor.
- Veritabanı seviyesinde de 2–12 seçenek, tekrar kontrolü ve seçenek uzunluğu doğrulanıyor.
- Çok seçimli anketlerde kullanıcı birden fazla seçenek işaretleyebiliyor; seçimi kaldırabiliyor.
- Oy sayıları ve kullanıcının seçimleri sayfa yenilendiğinde korunuyor.
- Hızlı ardışık oylar istemci kuyruğuyla sıraya alınıyor; yarış koşulu engellendi.
- Tek seçimli eski anketler aynı şekilde çalışmaya devam ediyor.

## Teknik

- `posts.poll_multiple` eklendi.
- `post_poll_votes` birincil anahtarı `(post_id, option_index, profile_id)` olarak değiştirildi.
- `vote_post_poll` RPC'si çok seçimde toggle, tek seçimde replace davranışı gösteriyor.
- PostgREST’ten `poll_multiple` ve kullanıcı oyları besleniyor.
- Feed fonksiyonları çok seçimli anketlerde skaler alt sorgu hatası vermeyecek şekilde güncellendi.
- Anket doğrulama trigger’ı eklendi.
- Migration: `124_poll_multiple_choice.sql`
- Sürüm: `app.js?v=205`, `styles.css?v=121`

## Testler

- Dinamik seçenek ekleme/kaldırma ve sıralama çalıştı; sıra `A, C, B` olarak doğrulandı.
- Çok seçimli anket oluşturuldu; iki seçenek işaretlendi.
- Sayfa yenilenince iki seçim korundu.
- Hızlı ardışık iki oy sırayla işlendi.
- Tek seçimli ankette oy değiştirilince eski oy silindi, yalnızca son seçim kaldı.
- Admin test verileri temizlendi.
