# Gece Operasyonu Raporu — 3 Aralık 2026

## Belediye e-posta gönderimi

- Hedeflenen resmî belediye adresi: **428**
- Başarıyla gönderilen: **428**
- Gönderim hatası: **0** (Türkçe karakter içeren 4 adres ASCII’ye çevrilerek yeniden gönderildi)
- Gönderen: `basin@mahallemiz.net`
- Gönderim aracı: Resend Pro (50.000/ay)
- Her iletide:
  - kurum adına hitap
  - ücretsiz üyelik ve otomatik onay bilgisi
  - demo/katılım bağlantısı
  - `List-Unsubscribe` başlığı
  - yanıtlayarak çıkma seçeneği

## Gelen yanıtlar

- **Güzelbahçe Belediyesi (İzmir)** — “İletiniz tarafımıza ulaşmıştır, sorumlu müdürlüğe bilgi verilmiştir.” Yanıt olarak demo teklifi gönderildi.
- **Marmaris Belediyesi** — otomatik yanıt (Halk Masası).
- **Söğüt Belediyesi** — otomatik yanıt (fatura birimi).
- Basın kuruluşlarından henüz yanıt yok.

## Instagram

- `@mahallemiznet` hesabı **geri açıldı**.
- 3 gönderi yayında.
- Site alt bilgisine Instagram bağlantısı eklendi.

## X

- Türkiye geneli tanıtım ve mahalle rehberi gönderileri yayında.
- Site alt bilgisinde X bağlantısı var.

## Belediye kayıt ekranı E2E testi

- Resmî alan adlı test hesabıyla giriş yapıldı.
- Profil → Belediye hesabı → otomatik onay akışı uçtan uca test edildi.
- Belge istemeden başvuru gönderildi.
- Kurum **active / verified** oluştu.
- Otomatik onay sonrası profil yenileme hatası bulundu ve düzeltildi.
- Profil sayfasında **Kurum hesaplarım → Aladağ Belediyesi · Onaylı** görünür.
- Test verileri temizlendi.

## Belediye duvar duyuruları

- Belediye hesapları ilçedeki tüm mahalle duvarlarına tek işlemle resmî duyuru gönderebiliyor.
- Muhtarlık hesapları kendi mahalle duvarına gönderiyor.
- Duyurular anında yayınlanıyor; 2 dakikalık spam koruması var.
- Test: Adana/Aladağ’da 31 mahalle duvarına tek duyuru yayınlandı.

## Duvara duyuru UI testi

- Belediye hesabıyla giriş yapıldı.
- Akışta “Resmî duyuru” alanı göründü.
- Duyuru tek tıkla gönderildi; **31 mahalle duvarına** otomatik yayınlandı.
- Gönderi, kurum adı ve “Resmî” rozetiyle akışta göründü.
- Test verileri temizlendi.

## Tanıtım

- `/belediyeler` sayfası yayında ve sitemap’e eklendi.
- IndexNow’a bildirildi.
- X’te belediye ve duvar duyurusu paylaşıldı.
- Instagram’da 4. gönderi yayınlandı.
- 6 basın kuruluşuna belediye ürün güncellemesi gönderildi.
- TBB ve Muhtarlar Federasyonu’na güncelleme iletildi.

## Ulusal basın turu

- Anadolu Ajansı, TRT Haber, BBC Türkçe, DW Türkçe, Sözcü, Hürriyet, Milliyet, Cumhuriyet, Diken, BirGün, Bloomberg HT ve Ekonomim’e basın bülteni gönderildi.
- Toplam basın gönderimi 18 kuruma ulaştı.
- `/basin` sayfasına belediye ürün güncellemesi eklendi.
- `/belediyeler` sayfası sitemap’e eklendi.

## Dönüşüm düzeltmesi

- Belediye e-postalarındaki `/#hesap` bağlantısı, sayfadaki hesap bölümüne gitmiyordu.
- Ana sayfaya `id="hesap"` çapası eklendi.
- `app.js?v=97` yayında.

## Site / ürün

- Belediye resmî e-posta alan adıyla **otomatik onay** devrede.
- `app.js?v=93` yayında.
- Bülten altyapısı ve Resend Pro aktif.

## Bekleyen

- Sabah 08:00 kontrolü planlandı.
- Muhtarlara doğrudan e-posta için merkezi adres listesi yok; TBB ve Muhtarlar Federasyonu dağıtım kanalı kullanıldı.
- Instagram bio bağlantısı mobil uygulamadan düzenlenebilir.


## 08:00 kontrolü — 3 Aralık 2026

- Gmail’de yeni basın/belediye yanıtı yok.
- Yeni bounce bildirimi yok.
- 428 belediye gönderimi kayıtta; 18 basın kuruluşuna bülten iletildi.
- Instagram’da 5 gönderi, X’te tanıtım gönderileri yayında.
- Site sürümü `app.js?v=98`.
- `/`, `/bulten`, `/belediyeler`, `/basin` sayfaları 200 yanıt veriyor.
- Belediye e-postalarındaki `/#hesap` bağlantısı için çapa ve otomatik kaydırma düzeltmesi yapıldı.
- Bilgisayar uyku/hibernate kapalı; tarayıcı açık.



## 10:00 güncellemesi

- Şehitkamil Belediyesi telefon/adres bilgisi istedi; platformun online olduğu ve demo yapılabileceği yanıtı gönderildi.
- Atakum Belediyesi otomatik başvuru kaydı oluşturdu (no: 127810).
- Basın kuruluşlarından yeni yanıt yok.
- Site `app.js?v=98`; `/#hesap` çapa kaydırması düzeltildi.


## Mahalle / İlçe / İl duvarı — canlı

- Paylaşımlara `mahalle`, `ilce`, `il` kapsamı eklendi.
- Üyeler yalnızca bulundukları kapsamın paylaşımlarını görüyor.
- Akış sekmeleri ve mobil sağa/sola kaydırma çalışıyor.
- İlçe/il gönderileri için okuma ve yorum erişimi RPC/RLS ile sınırlandırıldı.
- Test:
  - Aynı mahallede mahalle gönderisi görünür.
  - Aynı ilçedeki farklı mahalle, ilçe gönderisini görür; mahalle gönderisini görmez.
  - Aynı ildeki farklı ilçe, yalnızca il gönderisini görür.
  - UI’da ilçe gönderisi oluşturuldu ve kaydedildi.
  - Dokunmatik kaydırma ile İlçe → İl geçişi doğrulandı.


## Kümülatif akış kapsamı — düzeltilmiş sürüm

- Paylaşımlar yalnızca yazarın mahallesine yazılır; paylaşım sırasında il/ilçe seçimi yok.
- **Mahalle:** kendi mahallesi, her zaman.
- **İlçe:** kendi ilçesindeki tüm mahalleler; kendi mahallesi dahil.
- **İl:** kendi ilindeki tüm ilçeler; kendi ilçesi ve mahallesi dahil.
- Mobil sağa/sola kaydırma ile kapsam değişiyor.
- UI testi: ilçe kapsamında paylaşım oluşturuldu; İlçe ve İl akışında görünür; sağa kaydırma İl’e geçti.
- Canlı sürüm: `app.js?v=100`.


## Yorum sayısı

- Akış gönderilerinde yorum varsa buton **“Yorumlar (n)”** biçiminde sayı gösteriyor.
- Yorum yoksa yalnızca “Yorumlar” görünüyor.
- Yeni yorumdan sonra sayı anında artıyor.
- Test: 2 yorumlu gönderide buton **Yorumlar (2)** göründü.


## Masaüstü kaydırma animasyonu

- Masaüstünde akış paneli **mouse ile sürüklenebiliyor**.
- Sağa/sola 70 px üzeri sürüklemede kapsam değişiyor.
- Kapsam geçişleri **animasyonlu** (çıkış/giriş kayması).
- Sekmeye tıklama da animasyonlu geçiş yapıyor.
- Mobil dokunmatik kaydırma korunuyor.
- Canlı sürüm: `app.js?v=103`.


## Bölge istatistikleri

- Sağ üstteki istatistik paneli artık **Mahalle / İlçe / İl** satırlarını içeriyor.
- İlçe satırı ilçedeki tüm mahallelerin toplamını gösteriyor.
- İl satırı ildeki tüm mahallelerin toplamını gösteriyor.
- Sakin, onaylı sakin, gönderi, işletme ve kurum sayıları yer alıyor.
- Canlı sürüm: `app.js?v=104`.


## Akış geçiş animasyonu — kalite iyileştirmesi

- Eski içerik anlık kaybolmuyor; **sahne kopyası** olarak yana kayarak çıkıyor.
- Yeni kapsam aynı anda karşıdan kayarak geliyor.
- Yumuşak `cubic-bezier` eğrisi ve 340 ms süre kullanılıyor.
- İlk kapsam verisi yüklenirken eski panel görünür kalıyor; boş ekran oluşmuyor.
- Animasyon kapanması için zaman aşımı koruması eklendi.
- Masaüstü sürükleme ve mobil kaydırma aynı animasyonu kullanıyor.
- Canlı sürüm: `app.js?v=107`.


## Animasyon alanı sınırlandırması

- Akış geçiş animasyonu artık yalnızca orta içerik alanında çalışıyor.
- Sol menü ve sağ istatistik paneli animasyon sırasında kapanmıyor/üzerine taşmıyor.
- Yeni panel `overflow: hidden` ile ana içerik alanına kırpılıyor.
- Hayalet (eski panel) katmanı da içerik sınırları içinde konumlanıyor.
- Canlı sürüm: `app.js?v=109`.
