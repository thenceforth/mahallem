# Mahallemiz — Arayüz Denetimi ve Profesyonelleştirme

Tarih: 4 Aralık 2026

## Denetlenen yüzeyler
- Landing
- Giriş / sihirli bağlantı
- Akış
- Profil
- İşletmeler
- Kurumlar
- Widget
- Gruplar
- Mesajlar
- Bildirimler
- Mahalle
- Legal / KVKK
- Basın kiti
- Belediyeler
- Hesap kurtarma
- Şifremi unuttum
- Mobil hesap menüsü ve mobil alt gezinme

## Tespit edilen sorunlar
1. Landing canlı sohbet balonları bilinçli bir tasarım öğesiydi; önceki denetimde yanlışlıkla gizlenmişti.
2. Statik sayfalarda eski `styles.css?v=61` sürümü kullanılıyordu; cache ve görünüm farkları oluşuyordu.
3. Legal, basın ve belediye sayfalarında bağlantılar tarayıcının varsayılan mavi/mor rengindeydi.
4. İşletmeler, gruplar ve mesajlar sayfalarında başlık aksiyonları dar ekranlarda taşabiliyordu.
5. Sayfa başlıkları, kart başlıkları, form alanları ve boş durumlar sayfalar arasında farklı ölçeklerdeydi.
6. Mobil üst bölümde marka, mahalle etiketi ve sayfa başlığı birbirine fazla yakındı.
7. Giriş ekranındaki yardım metinleri mobilde sıkışıyordu.
8. Profil ve hesap menüsü eski, düz liste görünümündeydi.

## Yapılan düzeltmeler
- Landing canlı sohbet balonları geri getirildi; 4,6 saniyelik yumuşak süzülme, canlı halka ve emoji parıltısı animasyonlarıyla çalışıyor.
- Tüm statik sayfalar güncel stil sürümüne ve ortak marka başlığına bağlandı.
- Global bağlantı rengi marka yeşiline çekildi; buton bağlantıları korunuyor.
- Sayfa başlığı, alt metin, kart, buton, form ve boş durum stilleri ortak tasarım katmanına alındı.
- Sayfa aksiyonları için `flex-wrap`, minimum genişlik ve taşma kontrolleri eklendi.
- Mobilde üst başlık boşlukları ve gereksiz mahalle etiketi düzenlendi.
- Klavye erişimi için görünür `:focus-visible` durumu eklendi.
- Profil sayfası hero + güvenlik + bildirimler + sosyal + hesap bölümlerine ayrıldı.
- Mobil hesap menüsü Hesap / Keşfet gruplarına ayrıldı.
- Bülten durum sayfası ortak güvenlik/bülten kartı tasarımına alındı.
- Landing’deki not ve mahalle rehberi bağlantısının üst üste binmesi giderildi.
- Statik sayfalardaki başlık ve alt bağlantı renkleri ortak marka diline bağlandı.

## Doğrulama
- Masaüstü ve mobil ekran görüntüleri alındı.
- Landing, giriş, legal, basın, belediyeler, işletmeler, gruplar, mesajlar ve bildirimler kontrol edildi.
- Yatay taşma (`scrollWidth > innerWidth`) kontrolü: temiz.
- Sayfa içi bağlantı ve buton hizalamaları kontrol edildi.

## Sonraki iyileştirme adayları
- Legal metinler için içindekiler tablosu.
- Bildirimlerde toplu okundu işaretleme tamamlandı.
- Mesajlar ve grup detaylarında daha güçlü durum/boş ekran görselleri.
- Admin panelinde aynı tasarım diliyle ikinci bir ince ayar.


## Son durum
- Tüm statik sayfalar `styles.css?v=90` kullanıyor.
- Uygulama sürümü `app.js?v=153`.


## Bildirim merkezi
- Bugün / Bu hafta / Daha önce grupları.
- Tümü, Okunmamış ve Güvenlik filtreleri.
- Okunmamış sayacı, tek tek ve toplu okundu işaretleme.
- Tür bazlı ikon ve etiketler.
- Kademeli kart giriş animasyonu, okunmamış nokta nabzı, hover ve iskelet yükleme animasyonu.
- Mobilde tam genişlik filtre sekmeleri.
- `app.js?v=154`, `styles.css?v=91`.


## Parmak izi / passkey
- Giriş ekranında WebAuthn destekleyen cihazlarda “Parmak izi / passkey ile giriş yap” butonu.
- Profil → Güvenlik bölümünde passkey yönetimi.
- Passkey ekleme, listeleme ve kaldırma.
- Özel anahtar cihazda kalır; sunucuda yalnızca açık anahtar ve passkey metadata saklanır.
- Windows Hello, Touch ID, Face ID, Android ekran kilidi ve güvenlik anahtarları desteklenir.
- Supabase passkey yapılandırması etkinleştirildi (`mahallemiz.net` relying party).
- `app.js?v=155`, `styles.css?v=92`.


## Bildirim tercihleri, anket, etkinlik ve resmî uyarı
- Push bildirim türleri ve sessiz saatler.
- Mahalle anketleri: 2–4 seçenek, oy sayacı, sonuç çubukları, bitiş zamanı.
- Etkinlik takvimi: tarih grupları ve katılım (Katılıyorum / İlgileniyorum).
- Resmî uyarı bandı: doğrulanmış belediye/muhtar duyuruları için seviye ve süre.
- `app.js?v=159`, `styles.css?v=94`.


## Moderasyon 2.0
- Yönetim panelinde **Moderasyon** sekmesi.
- Şikâyet kuyruğu: gönderi/yorum önizleme, şikâyet sayısı, gizle/kaldır/geri yükle, çözüldü/reddet.
- Anahtar kelime filtresi: eşleşen yeni içerik otomatik gizlenir.
- 3 farklı kullanıcı şikâyeti sonrası otomatik gizleme.
- Gönderi/yorum/şikâyet için rate limit ve tekrar içerik koruması.
- Doğrulanmış sakinler için aktiviteye göre **Aktif komşu / Güvenilir komşu** rozetleri.
- Yorumlarda şikâyet butonu.
- `app.js?v=160`, `styles.css?v=95`, `admin.js?v=10`.


## Yükleme ekranı
- İlk açılış ve Ctrl+F5 sırasında marka monogramı, ince halka animasyonu ve yükleme metni.
- Yalnızca CSS transform animasyonu; JS döngüsü yok, `prefers-reduced-motion` desteği var.
- `styles.css?v=96`.


## Hesap işlemleri
- Profil → Hesap işlemleri kartında **Oturumu kapat**, **Hesabımı dondur** ve (yönetici olmayan hesaplarda) **Hesabımı sil**.
- 30 günlük hesap dondurma; dondurulmuş hesap ekranından tek tıkla yeniden açma.
- Yönetici hesapları güvenlik nedeniyle uygulama içinden silinemiyor; kartta bu açıklama gösteriliyor.
- `app.js?v=161`, `styles.css?v=97`.


## Kurum duyuru kapsamı
- Belediye resmî duyuruları **seçili mahalle**, **ilçedeki tüm mahalleler** veya **ildeki tüm mahalleler** kapsamında gönderilebilir.
- Muhtar duyuruları yalnızca kendi mahallesine gönderilir; kapsam sunucu tarafında zorunlu olarak mahalle yapılır.
- Mahalle seçimi belediyenin il/ilçe yetki alanıyla doğrulanır.
- `app.js?v=162`, `styles.css?v=98`.


## Parmak izi teşviki
- Giriş sonrası akışta “Parmak iziyle 30 saniyede giriş” öneri bandı; 7 gün erteleyebilme.
- Profil güvenlik bölümünde passkey durumu (**Kurulmadı / Ekli**) ve öneri kartı.
- Passkey ekleme ekranına doğrudan yönlendirme.
- `app.js?v=163`, `styles.css?v=99`.


## Çoklu mahalle / ilçe hedefleme
- Belediye duyurularında **birden fazla mahalle** veya **birden fazla ilçe** seçimi.
- İlçe seçiminde seçilen ilçelerdeki tüm mahalleler hedeflenir.
- İlçe içi tüm mahalleler ve il geneli seçenekleri korunur.
- Seçimler belediyenin iliyle doğrulanır; muhtar yalnızca kendi mahallesine gönderir.
- `app.js?v=164`, `styles.css?v=100`, migration `094_institution_multi_target.sql`.


## Etkinlik takvimi görünümü
- Etkinlikler ekranında aylık takvim: Pzt–Paz, ay ileri/geri gezinme.
- Etkinlik olan günlerde işaret; güne tıklayınca o günün etkinlikleri listeleniyor.
- Seçili gün temizleme ve tüm etkinliklere dönme.
- Mobilde kompakt takvim.
- `app.js?v=165`, `styles.css?v=101`.


## Otomatik anahtar kelime filtreleri
- 40 profesyonel filtre otomatik oluşturuldu: spam, dolandırıcılık, yasa dışı, tehdit ve uygunsuz içerik kategorileri.
- Türkçe karakter normalizasyonu, noktalama/boşluk gizleme ve leetspeak varyasyonları yakalanıyor (ör. `K.A.Ç.A.K B.A.H.İ.S`).
- Yönetim panelinde kategori etiketleri ve **Varsayılan filtreleri oluştur** düğmesi.
- Filtre eşleşmeleri otomatik gizlenir ve moderasyon kaydına yazılır.
- Migration `095_auto_moderation_filters.sql`, `admin.js?v=11`.


## Akış kapsam geçiş animasyonu
- Mahalle / İlçe / İl geçişlerinde yeni kapsam iskeleti hemen gösterilir; veri beklerken animasyon gecikmez.
- Dokunmatik ve fare sürüklemede akış parmak/imleçle birlikte hareket eder, eşik altında yumuşak geri döner.
- Kapsam değişiminde sayfa başa alınır; eski/yeni panel aynı yönde kayar.
- `prefers-reduced-motion` desteği ve animasyon temizleme güvenliği.
- `app.js?v=166`.

## Kompakt takvim tasarımı
- Aylık takvim tam genişlikten çıkarıldı; 368px kompakt kart.
- Daha küçük gün hücreleri, yuvarlak seçim, etkinlik günü vurgusu.
- “Bugün” kısayolu, aylık etkinlik sayısı ve etkinlik günü göstergesi.
- `app.js?v=167`, `styles.css?v=102`.

## Google ile hızlı giriş
- Supabase authorize yönlendirmesi yerine **Google Identity Services** düğmesi kullanılıyor.
- Hesap seçimi `accounts.google.com` üzerinde yapılıyor; adres çubuğunda Supabase alan adı görünmüyor.
- ID token doğrudan Mahallemiz oturumuna çevriliyor; dönüş sayfasına bağımlı değil.
- Mobilde 390px genişlikte taşma yok; Google düğmesi 324px.
- Google GIS stil kaynağı CSP'ye eklendi; fallback yalnızca Google düğmesi yüklenemezse gösteriliyor.
- `app.js?v=168`, `styles.css?v=103`.

## Profesyonel yönetim merkezi
- Koyu yeşil sol menü, gruplanmış gezinme ve bekleyen iş sayacı.
- Genel bakış: 6 KPI, 14 günlük gönderi/yorum grafiği, işlem merkezi, son gönderiler ve platform durumu.
- `admin_daily_metrics` RPC ile gerçek günlük veriler.
- Yenile düğmesi, canlı veri saati, hızlı işlem bağlantıları.
- Mobilde yatay kaydırılabilir menü ve 2 sütunlu KPI düzeni.
- `admin.js?v=12`, admin HTML/CSS yenilendi.

## Akış kaydırma sahnesi
- Akış animasyonu yalnızca orta sütunun içinde çalışan özel bir clip sahnesine alındı.
- Eski içerik ghost’u sabit sahne içinde kırpılıyor; yan menülerin üzerine taşmıyor.
- Yeni panel de aynı clip içinde kayıyor; sağ/sol menüler animasyon sırasında sabit kalıyor.
- `app.js?v=169`, `styles.css?v=105`.

## Parmak izi girişi düzeltmesi
- Passkey kütüphanesi giriş ekranı açılırken önceden yükleniyor; tıklama anında biyometrik istek gecikmiyor.
- Kütüphane hazır olana kadar buton “Parmak izi hazırlanıyor…” durumunda.
- Hazır client ile `signInWithPasskey()` doğrudan çağrılıyor; kullanıcı etkileşimi kaybolmuyor.
- Passkey yoksa kullanıcıya Profil → Güvenlik yönlendirmesi gösteriliyor.
- Supabase passkey ayarları doğrulandı: RP ID `mahallemiz.net`, origin `https://mahallemiz.net`.
- `app.js?v=171`.

## Site trafiği
- Yönetim paneline **Site trafiği** sekmesi eklendi.
- 30 günlük ziyaretçi grafiği, tekil ziyaretçi, giriş yapmış oranı, sayfa türleri, en çok açılan sayfalar, cihaz dağılımı ve saatlik yoğunluk.
- Tüm veriler toplu; IP ve ham kullanıcı aracısı gösterilmez.
- `admin_traffic_stats` RPC, migration `097_admin_traffic_stats.sql`, `admin.js?v=13`.

## Passkey WebAuthn ön hazırlığı
- Giriş ekranında passkey kütüphanesi ve authentication seçenekleri önceden hazırlanıyor.
- Kayıt yönetiminde registration seçenekleri pencere açılırken önceden alınıyor.
- Butona basınca `navigator.credentials.create/get` doğrudan çağrılıyor; ağ beklemesi kullanıcı etkileşimini tüketmiyor.
- Mobilde uygulama içi tarayıcı uyarısı eklendi.
- Test amaçlı oluşturulmuş eski passkey kaydı silindi.
- `app.js?v=172`.

## Ultra site trafiği analizi
- 7 / 30 / 90 gün aralık seçimi ve CSV dışa aktarma.
- Açılış, oturum, tekil ziyaretçi, canlı ziyaretçi (son 5 dk), sayfa/oturum ve giriş yapmış oranı.
- Ziyaretçi yolculuğu hunisi, 3 serili trafik grafiği, haftalık saatlik yoğunluk haritası.
- En çok açılan sayfalar, trafik kaynakları, ülkeler, cihaz/tarayıcı dağılımı, sayfa türleri.
- Oturum kimliği, yönlendiren kaynak ve ülke toplama; bot trafiği hariç.
- Statik sayfalarda `traffic.js` page_view kaydı.
- Migration `098_admin_traffic_detail.sql`, `admin.js?v=16`, `traffic.js?v=1`, `app.js?v=173`.
