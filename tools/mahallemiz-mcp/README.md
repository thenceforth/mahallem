# Mahallemiz MCP — Claude Desktop entegrasyonu

Claude Desktop, bu yerel MCP sunucusu üzerinden Mahallemiz projesini okuyabilir,
değişiklik yapabilir, SQL çalıştırabilir ve siteyi yayına alabilir.

## Kurulum

Bu makinede Claude Desktop'a kuruldu:

- MCP sunucusu: `tools/mahallemiz-mcp/server.mjs`
- Claude ayar dosyası:
  `%LOCALAPPDATA%\Claude-Data\claude_pzs8sxrjxfjjc\claude_desktop_config.json`
- Sunucu adı: `mahallemiz`

Claude Desktop yeniden başlatıldı; MCP bağlantısı başarıyla kuruldu.
Claude uygulamasında **Mahallemiz** araçlarını görebilirsin.

## Araçlar

- `mahallemiz_rehber` — sitenin mimarisi, hesap modeli, test hesapları, kurallar.
- `mahallemiz_konum` — yerel proje kökü, Node sürümü, GitHub push durumu, son commitler ve canlı sürümler.
- `mahallemiz_gunluk_oku` / `mahallemiz_gunluk_ekle` — Claude ve DSH’nin ortak çalışma günlüğü.
- `mahallemiz_terminal` — proje kökünde PowerShell komutu (confirm=ÇALIŞTIR).
- `mahallemiz_ekran_goruntusu` — headless Chrome/Edge ile canlı site ekran görüntüsü.
- `mahallemiz_dosya_listele` / `mahallemiz_dosya_oku` — proje dosyaları (gizli dosyalar hariç).
- `mahallemiz_dosya_yaz` — dosya oluşturma/değiştirme (`confirm: YAZ`).
- `mahallemiz_veritabani_sorgula` — salt okunur SQL.
- `mahallemiz_sql_uygula` — SQL dosyası uygulama (`confirm: UYGULA`).
- `mahallemiz_deploy` — Cloudflare Pages deploy (`confirm: DEPLOY`).
- `mahallemiz_hesaplar` — son profiller, kurumlar ve işletmeler.
- `mahallemiz_supabase_bilgi` — tablolar, fonksiyonlar, RLS durumu.
- `mahallemiz_auth_kullanicilari` — Auth kullanıcıları/e-posta araması.
- `mahallemiz_storage_listele` — storage bucket listesi.
- `mahallemiz_mailler` — son gönderilen e-postalar.
- `mahallemiz_mail_detayi` — tek e-posta detayı.
- `mahallemiz_mail_domainleri` — gönderim alan adları.

## Güvenlik

- `.secrets`, `.env` ve `.git` içeriği Claude'a okutulmaz.
- Supabase/Cloudflare/Resend anahtarları Claude'a gönderilmez; MCP sunucusu bunları
  yerel makinede kullanır.
- Gerçek parola, API anahtarı veya servis anahtarı sohbete yazılmaz.
- Dosya yazma, SQL uygulama ve deploy açık onay kelimesi ister.
- Yine de üretimde değişiklik yapmadan önce Claude'un önerdiği diff'i kontrol et.

## Claude'a nasıl kullandırılır?

Claude'a şöyle yaz:

> Mahallemiz MCP'sini kullan. Önce `mahallemiz_rehber` aracıyla site rehberini oku,
> sonra isteğimi uygula; değişiklikten sonra sözdizimi kontrolü yap ve deploy için onay iste.

Claude MCP araçları görünmüyorsa Claude Desktop'u kapatıp yeniden aç; gerekirse
Settings > Developer bölümünde MCP sunucularını kontrol et.
