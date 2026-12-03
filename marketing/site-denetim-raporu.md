# Site Denetim Raporu — 3 Aralık 2026

## 1. E-posta gönderen adresleri

- Resend üzerinden son **471 e-posta** incelendi.
- Tamamının gönderen alan adı: **mahallemiz.net**
- Gönderen adresleri:
  - `basin@mahallemiz.net`
  - `merhaba@mahallemiz.net`
  - `noreply@mahallemiz.net`
  - `alper@mahallemiz.net`
- Resend’de yalnızca **mahallemiz.net** domaini kayıtlı ve doğrulanmış.
- Farklı alan adından gönderim tespit edilmedi.

## 2. Supabase giriş e-postaları

- Supabase Auth özel SMTP’ye bağlandı.
- Gönderen: `noreply@mahallemiz.net`
- SMTP: `smtp.resend.com:465`
- E-posta limiti: **200/saat**
- Test giriş bağlantısı Resend’de **Delivered**.
- `noreply@mahallemiz.net` Cloudflare Email Routing’e eklendi.

## 3. Google giriş ekranı

- `supabase.co` adresi Google OAuth yönlendirmesidir; e-posta adresi değildir.
- Google hesap seçicide görünen Gmail adresi, kullanıcının Google hesabıdır.
- Giriş ekranına kurumsal güven açıklaması eklendi.
- `nickiphoross@gmail.com` / “Melih Selvi” hesabına herhangi bir işlem yapılmadı.

## 4. Akış ve kapsam

- Paylaşımlar yalnızca yazarın mahallesine yazılıyor.
- **Mahalle:** kendi mahallesi
- **İlçe:** ilçedeki tüm mahalleler
- **İl:** ildeki tüm ilçe ve mahalleler
- Mobil kaydırma, masaüstü sürükleme ve sekmeler aynı kapsamı kullanıyor.
- “Mahallene paylaş” metni kaldırıldı; paylaşımın il genelinde göründüğü açıklaması eklendi.
- Yorum sayısı butonlarda gösteriliyor.

## 5. Bölge istatistikleri

- Sağ panele Mahalle / İlçe / İl satırları eklendi.
- İlçe ve il satırları ilgili bölgedeki tüm mahalleleri kapsıyor.
- Kurum duyurularının mahalle kopyaları, bölge gönderi sayısında **tekilleştirildi**.
- Canlı sürüm: `app.js?v=112`

## 6. Bağlantı denetimi

- Ana sayfa, basın, belediyeler, bülten, legal, işletme, admin, demo ve mahalle rehberi tarandı.
- Gerçek kırık iç bağlantı bulunmadı.
- Cloudflare’ın `cdn-cgi/l/email-protection` bağlantıları e-posta gizleme için otomatik üretiliyor; gerçek sayfa değil.

## 7. Kalan harici durum

- Google OAuth ekranında `supabase.co` görünmeye devam eder; bu Supabase’in auth altyapısıdır. Tamamen kaldırmak için Supabase özel auth domaini gerekir.
- Melih’in gördüğü hesap seçimi bizim e-posta gönderimimiz değildir.

## 8. Yaş sınırı ve yasal uyum

- Türkiye'de 1 Kasım 2026 itibarıyla sosyal ağ sağlayıcıları için yaş doğrulama düzenlemesi yürürlükte.
- 15 yaş altına hizmet yasağı; 15-17 yaş için ayrıştırılmış hizmet ve e-Devlet yaş belirteci zorunluluğu bulunuyor.
- Mahallemiz politika olarak **18+** seçildi.
- Uygulamaya 18+ yaş kapısı eklendi; yaş onayı verilmeden akış/paylaşım kullanılamıyor.
- Yaş onayları `age_confirmations` tablosunda yalnızca tarih ve politika sürümü olarak tutuluyor; doğum tarihi toplanmıyor.
- **Eksik kalan:** Tam yasal uyum için e-Devlet yaş belirteci entegrasyonu gerekir. Mevcut kapı beyana dayalı geçici uygulamadır.
