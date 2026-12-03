# Mahallemiz — Hukuki Uyum Durumu (3 Aralık 2026)

> Bu bir hukuki görüş değildir; teknik uyum kontrol listesidir. Kesin sınıflandırma için avukat görüşü gerekir.

## Tamamlananlar

- 18+ yaş kapısı ve yaş onayı altyapısı.
- KVKK aydınlatma metni, gizlilik politikası, kullanım koşulları, çerez politikası.
- Hesap silme ve veri hakları iletişim kanalı (`kvkk@mahallemiz.net`).
- İçerik şikâyet/moderation akışı.
- E-posta gönderenlerinin tamamının `mahallemiz.net` alan adından olması.
- Supabase Auth özel SMTP ve `noreply@mahallemiz.net`.
- e-Devlet yaş doğrulama entegrasyonu için Siber Güvenlik Başkanlığı’na başvuru.
- Üçüncü taraf reklam/izleme çerezi kullanılmaması.

## Devam eden / bağımlı işler

- **e-Devlet yaş belirteci:** Başvuru iletildi; kurumdan teknik doküman ve erişim bilgileri bekleniyor.
- **5651 yer sağlayıcı sınıflandırması:** Platformun “yer sağlayıcı” sayılıp sayılmadığı hukuken netleştirilmeli.
- **Trafik kaydı:** Yer sağlayıcı ise trafik bilgilerinin yönetmelikteki süre boyunca saklanması gerekir. Cloudflare/Supabase varsayılan logları bize ait, sorgulanabilir ve saklama süresi kontrollü kayıt değildir.
- **VERBİS:** 50’den az çalışan ve 100 milyon TL altı bilanço istisnası kapsamında olma ihtimali yüksek; teyit edilmeli.
- **KVKK yurt dışı aktarım:** Supabase, Cloudflare, Resend ve Google yurt dışı altyapı sağlayıcıları; aktarım mekanizması belgelenmeli.
- **Veri ihlali bildirimi:** 72 saatlik KVKK bildirim süreci için olay müdahale prosedürü yazılmalı.
- **5651 içerik kaldırma:** Resmî talep ve mahkeme kararlarına yanıt süreci yazılı hale getirilmeli.
- **Sosyal ağ temsilcisi:** Türkiye’den günlük erişim 1 milyonu aşarsa temsilci yükümlülüğü doğar.

## IP ve cihaz kaydı

### Cihaz kaydı

- Cihaz parmak izi, reklam kimliği veya donanım kimliği **gerekli değildir**.
- Bu tür veriler gereksiz ve orantısız olur; eklenmemeli.
- Oturum güvenliği için yalnızca tarayıcı oturum belirteci kullanılıyor.

### IP kaydı

- IP adresi KVKK kapsamında kişisel veridir.
- 5651 kapsamında **yer sağlayıcı** isek trafik bilgisi saklama yükümlülüğü doğabilir.
- Gerekliyse kayıt **sunucu tarafında** tutulmalı; istemciden gelen IP’ye güvenilmez.
- Amaç: güvenlik ve yasal yükümlülük. Saklama: yönetmelikteki süre (1–2 yıl) ve sonra silme.
- Aydınlatma metnine IP/trafik kaydı eklenmeli; erişim yalnızca yetkili kişilerde olmalı.
- Mevcut Cloudflare/Supabase logları tek başına 5651 uyumu için yeterli kabul edilmemeli.

## Önerilen sıra

1. 5651 kapsamında sağlayıcı türünün avukatla netleştirilmesi.
2. Gerekliyse kontrollü trafik loglama altyapısının kurulması.
3. e-Devlet entegrasyon cevabının beklenmesi.
4. KVKK VERBİS ve yurt dışı aktarım kontrolleri.
5. Veri ihlali ve içerik kaldırma prosedürlerinin yazılması.


## 3 Aralık 2026 akşam güncellemesi

- Yasal metinler 1.2 sürümüne çıkarıldı:
  - yaş onayı verisinin kapsamı,
  - IP/tarayıcı bilgisi içerebilen güvenlik kayıtları,
  - veri ihlali bildirimi,
  - yurt dışı aktarım,
  - VERBİS değerlendirmesi,
  - 5651 içerik kaldırma ve yasal talep kanalı.
- İç prosedürler yazıldı: `marketing/hukuki-uyum-prosedurleri.md`.
- 1 milyon altı olduğu için temsilci, 48 saat ve 6 aylık raporlama yükümlülükleri kapsam dışı.
- 5651 yer sağlayıcı bildirimi için resmî portal: `https://yersaglayici.siberguvenlik.gov.tr/` ve e-Devlet “BTK Yer Sağlayıcılığı Bildirimi”.
- Yer sağlayıcı sınıflandırması netleşmeden IP/trafik kaydı başlatılmadı; cihaz parmak izi eklenmeyecek.

## Trafik kaydı — uygulandı

- `traffic_logs` tablosu eklendi.
- Kaydedilenler: tarih/saat, IP adresi, tarayıcı bilgisi, sayfa yolu, olay türü ve giriş yapılmışsa profil kimliği.
- Cihaz parmak izi, reklam kimliği veya donanım kimliği **kaydedilmiyor**.
- Kayıtlar yalnızca sunucu tarafındaki Cloudflare Pages Function üzerinden alınıyor; istemciden gelen IP’ye güvenilmiyor.
- Tabloya istemci erişimi kapalı; yalnızca service role erişebiliyor.
- 2 yıldan eski kayıtlar için `cleanup_traffic_logs` ve günlük `pg_cron` görevi aktif.
- Uygulama açılışı ve landing görüntülemesi kaydediliyor.
- Tam 5651 “trafik bilgisi” kapsamı için yer sağlayıcı sınıflandırması ve ek erişim logları ayrıca değerlendirilmeli.


## Hesap silme — self servis

- Profil ekranına **Hesabımı sil** eklendi.
- Onay için kullanıcıdan **SİL** yazması istenir.
- `/api/delete-account` sunucu tarafında oturum belirtecini doğrular.
- Auth kullanıcısı silinir; profil, gönderi, yorum, mahalle üyeliği ve bağlı kayıtlar cascade ile kaldırılır.
- Bülten kaydı e-posta üzerinden silinir.
- Yönetici hesapları bu ekrandan silinemez.
- Trafik kayıtları yasal saklama süresi boyunca (2 yıl) tutulur.
- Test kullanıcısıyla doğrulandı; API 204 döndü ve profil kaydı silindi.

## Yorum özellikleri

- Yorumlarda zaman damgası gösteriliyor.
- Kullanıcı kendi yorumunu düzenleyebiliyor ve silebiliyor.
- Yorumlara bir seviye yanıt yazılabiliyor.
- Yorum silme RLS politikası eklendi; yalnızca yorum sahibi silebilir.
- Yanıtların başka gönderiye bağlanmasını engelleyen veritabanı kontrolü eklendi.
- Canlı sürüm: `app.js?v=121`.


## Gönderi görünümü

- Gönderilerde daha büyük avatar, ad/doğrulama satırı, kategori etiketi ve zaman damgası.
- Kategoriye göre renkli etiket: Sohbet, Duyuru, Etkinlik, Yardım, Kayıp.
- Alt aksiyon çubuğu: Yorumlar, Şikâyet, Düzenle, Sil; yorum sayısı rozeti.
- Mobil ve masaüstü uyumlu.
- Canlı sürüm: `app.js?v=124`, `styles.css?v=64`.
