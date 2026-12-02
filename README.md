# Mahallem — mahalle, doğrulanmış

Mahalle ölçekli komşuluk ağı için **çalışan prototip** — komşular birbirini bulur,
**belediyeler ve kurumlar** (emniyet, itfaiye, AFAD, muhtarlık) hesap açıp bilgilendirme paylaşır.
Build yok, npm yok, sunucu yok: `index.html`'e çift tıkla, açılır.

![Mahallem — karşılama](shot-landing.png)

**Anasayfa canlı panosu:** kayıt olmadan da mahallenin nabzı görünür — kurum duyuruları
(belediye/emniyet/itfaiye, son 3), yaklaşan etkinlikler, **canlı nöbetçi eczane** (TİTCK
kaynaklı API), taksi durağı ve komşuların son paylaşımları. Yorum/beğeni yok, yalnızca
doğrulanmış kurumlar duyuru yayınlar.

<p>
  <img src="shot-join.png" width="32%" alt="Mahalle arama">
  <img src="shot-email.png" width="32%" alt="E-posta ile kayıt">
  <img src="shot-onay.png" width="32%" alt="Davet linki">
</p>

---

### İşletmeler ve taksi durakları

Sol menüde **Kurumlar · Mahalle · İşletmeler** ayrımı var; **İşletmeler**'in altında
**7/24 Acil hizmetler**, **Nöbetçi eczane**, **Taksi durağı** ve **Berber randevusu** alt menüsü durur.

Mobilde alt menü **altı buton**: **Akış · İşletmeler · Kurumlar · Modüllerim · Mesajlar · Bildirimler**
(mesaj ve bildirim sayaçları rozetli). Kurucu/yönetici sakin hesabında ikinci menüde **İşletme paneli** açılır; Modüllerim sakin modülleri olarak kalır.
Menü (Etkinlikler, Mahalle, Profil, işletme paneli…) mobilde üst bardaki **hamburger** ile açılır;
`?menu=1` / `?sheet=isletmeler` ile doğrudan da açılabilir.

- **7/24 Acil hizmetler** (`?view=acil`): çilingir, elektrikçi, tesisatçı — gece/tatil
  ulaşılabilen, acil çağrı alan işletmeler. Üstte "hayati acil durumda 112" uyarısı, altta
  nöbetçi eczane ve taksi kısayolları.

- **Kurumlar**: belediye, emniyet, itfaiye, AFAD, muhtarlık, dernek + yetki matrisi.
- **İşletmeler**: dükkânlar, **hizmet işletmeleri** ve **taksi durakları**. Hepsi mahalle içi
  kayıtlı adres şartına tabi; izinli paylaşım türleri (çalışma saati, kapanış, nöbetçi eczane,
  günde 1 promosyon) ve promosyon sayacı kartlarda görünür.

**Hizmet işletmeleri (12):** çilingir, elektrikçi, tesisatçı (7/24 · acil çağrı), eve servis
(market/damacana/tüp), nakliye, temizlik, veteriner, anahtarcı, terzi, klima & kombi, halı
yıkama, boya & tadilat. Her kartta **açık/kapalı** bilgisi, yanıt süresi ve tek dokunuşla mesaj.
Filtreler: Tümü · Acil 7/24 · Tamir · Ev & servis · Sağlık.

### Berber randevu (`?view=randevu`)

İşletmelerin **randevu** modülü. Pilot işletme **Hasan Usta Berber** (`e1`): hizmetler
(saç 30 dk · sakal 15 dk · saç+sakal 45 dk · çocuk 20 dk, fiyatlı), iki personel (Hasan Usta,
Emre), 3 gün (bugün / yarın / cumartesi) ve **30 dakikalık saat dilimleri**.

- **Sakin tarafı**: hizmet → personel → gün → saat seç, "Randevu al". Dolu dilimler
  `dolu` etiketiyle kapalı; seçim özeti (hizmet · süre · personel · ücret) en altta.
  Alınan randevu **"Randevularım"** listesinde, iptal edilebilir.
- **İşletme tarafı** (İşletme paneli): **Gelen randevular** — **gün sekmeleri** (Bugün/Yarın/Cumartesi)
  ve **personel seçimi**; bekleyenler **Onayla / İptal**. Randevu satırında **isme tıkla** → müşteri
  detay penceresi (hizmet, personel, durum) + **"Mesaj gönder"** (kurum/işletme ↔ sakin kuralına uygun).
  **Hızlı ekle**: boş saat kutusuna dokun → walk-in anında eklenir (ad yazmak yok).
  "Randevu bağlantısını kopyala" ile paylaşılabilir link.
- **Yön doğru**: randevuyu **sakin alır**, işletme **onaylar**. "Berber randevusu" menüsü yalnızca sakin
  hesabında görünür; işletme yöneticisi `?view=randevu` adresine girerse "Bu ekran sakinler için" bilgi ekranı
  ve panele yönlendirme çıkar. Kapıya gelen müşteri **boş saate dokunularak** walk-in eklenir.
- **Gizlilik**: randevu yalnızca görünen ad + e-posta ile alınır; **telefon numarası istenmez**,
  berber iptalinde e-posta ile haber verilir. Randevu ve onay/iptal kararları **işlem günlüğüne**
  yazılır.
- Durum: `bekliyor → onayli` (berber onayı) veya `iptal`. Sakin tarafında **"Randevularım"** listesi durumu
  **✓ onaylandı / onay bekliyor / işletme iptal etti** olarak gösterir; onay ve iptal kararları sakinin
  **bildirimlerine** düşer. Demo başlangıçta 10 örnek randevu içerir.

### Mesajlar WhatsApp'a gider

İşletme kartlarındaki buton `wa.me` bağlantısı açar; mesaj taslağı hazır gelir. Şablon hizmet
türüne göre değişir: *"Kapıda kaldım, çilingir lazım. Mahalle: Caferağa — Mehmet Usta"*,
*"Araç var mı? Mahalle: Caferağa — Moda Taksi Durağı"*, *"Nöbetçi misiniz? …"*.

Uygulama telefon numarası **istemez ve saklamaz**; WhatsApp açıldığında kendi numaran
karşı tarafla paylaşılır. Demo numaraları kurgusaldır — gerçek numara işletme profiline eklenir.

Taksi duraklarının kendi sayfası da var (`?view=taksi`): en yakın durak, araç sayısı,
çalışma saati, mesafe. Araç çağırma uygulaması değil — bilgi ve uygulama içi mesaj.

### Demo görünümleri: kurum ve işletme

Profil → **Demo görünümü** ile rol bazlı sakin hesapları arasında geçiş. İşletme paneli ayrı bir hesap değildir;
kurucu/yönetici sakin hesabının içinde açılır. Doğrudan bağlantı: `?role=kurum`, `?role=sahip`, `?role=meltem`.

- **Kurum paneli** (`?view=kurum`): makam hesabı bandı, yetki özeti ve **iki sekmeli composer**:
  - **Duyuru** → Resmî kanal (kategori, acil sabitleme, şüpheli tarif yasağı)
  - **Etkinlik** → başlık, tarih, saat, konum, açıklama, kontenjan, "kimler için"
  Yayınlanan etkinlik Etkinlikler sayfasına ve mahalle akışına düşer.
- **Composer sekmeleri her yerde**: sakin akışındaki *Gönderi* kutusunda da **Gönderi | Etkinlik**
  sekmeleri var; komşular tek yerden hem gönderi hem etkinlik paylaşır.
- **İşletme paneli** (`?view=isletme`): kurucu sakin hesabının içinde rozetler, kayıtlı adres,
  ücretli işletme profili ve **günde 1 promosyon** hakkı. Yayınlanan promosyon akışa **"Reklam"** etiketiyle düşer.
- Kurucu/yönetici sakin hesabında üstte **İşletme yönetimi** bandı + "Sakin görünümü" düğmesi; sol menüde
  **İşletmelerim / Yetkiler** ve panel linki. İşletme paneli sakin hesabının bir bölümüdür.

### İşletme modülleri (abonelik)

İşletme panelinde **Modüller** (?view=moduller). Modüller **aylık**; açıp kapatılabilir, yalnızca açık
modüllerin ekranı panelde görünür. Demo: satın alma anında aktifleşir, ödeme alınmaz.

**Yayında (çalışan modüller)**
- **Randevu yönetimi** ₺149/ay — berber, kuaför, veteriner, klinik. Gün/personel takvimi, onay-iptal,
  walk-in, "Randevularım".
- **Durum takibi** ₺129/ay — terzi, oto servis, teknik servis. İş emri kodu (TF-1042) ile müşteri
  **Alındı → İşlemde → Hazır → Teslim edildi** aşamalarını görür (?view=durum); durum değişince bildirim.
  Panelde "+ Yeni iş emri", "İlerlet" ve müşteriye mesaj.

**Yakında — talep topluyor** (kartlarda "Talep et", talep sayacı)
Sipariş & teslim ₺99 · Masa & rezervasyon ₺179 · Kuyruk/sıra ₺79 · Emanet defteri ₺89 ·
Aidat & taksit ₺199 · Stok & fiyat listesi ₺109 · Komşuya indirim ₺119 · Servis & arıza bildirimi ₺139 ·
Kurs & yoklama ₺159 · Personel & vardiya ₺149 · Memnuniyet anketi ₺69 · Etkinlik & duyuru ₺89

**Demo hesapları:** işletme paneli kurucu sakin hesabındadır: `?role=sahip` (Hasan Usta · Hasan Usta Berber),
`?role=meltem` (Meltem Akyol · Moda Lokantası). Eski `?role=isletme`, `?role=isletme2` ve `?role=isletme:<id>`
bağlantıları aynı kurucu sakin hesabını açar; İşletmeler kartındaki **"Paneli gör"** de böyle çalışır.

### İşletmeler ve modül dağıtımı

**36 işletme kaydı:** 21 dükkân + 12 hizmet işletmesi + 3 taksi durağı; her işletmenin kurucusu bir sakin hesabıdır.

| İşletme | Tür | Modüller |
|---|---|---|
| Hasan Usta Berber | Berber | Randevu · Web sayfası |
| Kuaför Seda | Kuaför | Randevu · Web sayfası |
| Terzi Ayşe | Terzi | Durum takibi · Web sayfası |
| Saatçi Necati | Saatçi | Durum takibi · Web sayfası |
| Turgut Oto Servis | Oto servis | Durum takibi · Web sayfası |
| Moda Teknik Servis | Teknik servis | Durum takibi · Web sayfası |
| Sarıyer Fırını · Moda Kahve · Deniz Petshop · Şair Nefi Kasabı · Nalbur Hüseyin · Moda Eczanesi · Kahveci Kemal | Fırın/kafe/petshop/kasap/nalbur/eczane | Web sayfası |

- İşletme kartlarında sahip olduğu modüller **rozet** olarak görünür (🌐 Tek sayfa web sitesi, 📅 Randevu…).
- Modül mağazası her işletmenin türüne göre **"Sana uygun"** rozeti gösterir ve modülün kaç işletmede
  açık olduğunu yazar (4 işletme kullanıyor).
- Yeni işletme eklemek: data.js → snaf dizisi; modül atamak: pp.js → BIZ_MODS_DEFAULT.

### Takip ve bildirim tercihleri

- **Takip**: Profilde duyuru türleri (kesinti, yol, hava, çöp) ve işletmeler takip edilir. Resmî kanalda
  tür çipleri, İşletmeler kartlarında **Takip et** düğmesi. Takip edilen türden yeni duyuru bildirilir.
- **Bildirim modu**: `Anında` · `Günlük özet` · `Sessize al`. Günlük özette bildirimler “günlük özet”
  etiketiyle toplanır; sessizde yeni bildirim eklenmez. Bildirimler ekranında durum bandı ve
  “takip ettiğim türden örnek bildirim” denemesi var. SMS/push yok.

## Gönderi kapanışı ve arşiv

- **Kayıp ilanı** “Bulundu”, **yardım çağrısı** “Çözüldü” olarak kapatılabilir (kendi gönderin, satır içi ✓).
- Kapatılan gönderi akıştan kalkar; akıştaki **Arşiv** düğmesiyle görüntülenir (üstü çizili, etiketli).
- Kayıp ilanları sayfasında “Bulundu” düğmesi ilanı kapatır; bulunanlar **“Bulundu · arşiv”** bölümünde kalır.
- Demo: Merve K.’nin “kombi ustası” (yardım) ve “muhabbet kuşu” (kayıp) gönderileri kapatılabilir.

## Etkinlik takvimi

- Her etkinlikte **Takvime ekle** → `.ics` dosyası indirir (Google/Apple/Outlook takvimine eklenir).
- **Katılımı iptal et**; kontenjan doluysa **Bekleme listesine ekle**.
- İptalde kontenjan açılırsa bekleme listesindeki komşu çağrılır (demo bildirimi).
- Demo: “Masal saati” (20/20 dolu, 2 bekleyen) bekleme listesini gösterir.

## Yerel işletme araması

İşletmeler sayfasında **metin araması** (ad, hizmet türü, semt), **tür seçici**, **Açık olanlar** ve
**Randevu alınabilir** filtreleri. Sonuç sayacı ve “Filtreleri temizle”. Dükkânlar ve hizmet işletmeleri
birlikte filtrelenir; 21 dükkân + 12 hizmet işletmesi arasında çalışır.

## Doğrulanmamış hesaplar

Doğrulanmamış sakinler **okuyabilir** ama **akışa mesaj gönderemez**:

| İşlem | Doğrulanmamış sakin |
|---|---|
| Akışı, etkinlikleri, resmî kanalı okuma | ✅ |
| Gönderi paylaşma / etkinlik açma | ❌ (“Doğrulanmamış hesap” kartı gösterilir) |
| Yorum yazma | ❌ |
| Rozet verme | ❌ |
| İşletme modülleri (randevu, durum), mesajlaşma (kurum/işletme) | ✅ |
| Doğrulamayı tamamlama | ✅ (profil veya akış kartındaki “Doğrulamayı tamamla”) |

- Akışta besteci yerine **uyarı kartı** çıkar: “Akışa gönderi yazmak ve yorum yapmak için mahalle
  doğrulaması gerekir. Doğrulama e-posta + mahalle ile yapılır; telefon, adres veya kimlik istenmez.”
- Doğrulama tamamlanınca kart kalkar, gönderi/yorum/rozet açılır (demo tek adım).
- Profilde **“Doğrulanmamış”** rozeti ve kilit kartı görünür; doğrulanınca “Onaylı” olur.
- Demo hesap: `?role=sakin2` — “Yeni Üye” (doğrulanmamış sakin).

## Güvenilirlik rozetleri (puan yok)

- **Puan/yıldız sistemi yoktur.** Yalnızca rozet verilir: “İyi komşu”, “Yardımsever”, “Güvenilir”,
  “Esnaf dostu”. Amaç kötü puanlamanın işletmeye ve mahalle ilişkisine zarar vermesini önlemek.
- Doğrulanmış sakin, işletme ve kurumlar başka sakin/işletmelere **Rozet ver** ile rozet verebilir
  (hedef başına bir kez). Rozetler “kaç kişi verdi” sayısıyla birlikte gösterilir; ortalama puan yoktur.
- **Rozet başına sayı**: her rozetin yanında kaç kez alındığı küçük bir ifadeyle görünür —
  “🏡 İyi komşu ×4 · 🤝 Yardımsever ×2”. Aynı rozet tipi birden fazla kişiden geldiyse sayı artar;
  puan/ortalama hesaplanmaz.
- Rozetler: akış gönderilerinde, işletme kartlarında, randevu başlığında, profil ve işletme web
  sayfalarında görünür. JSON-LD'de `aggregateRating` artık üretilmez.
- Demo seed: Zeynep A. (iyi komşu + yardımsever), Hasan Usta Berber (güvenilir + esnaf dostu) vb.
- Verilen rozetler `trustVerdik` ile kaydedilir; tekrar verilemez. Kişisel veri içermez.

## Yapılandırılmış resmî duyurular

Resmî kanal artık serbest metin değil, **yapılandırılmış duyuru** kullanır:

| Alan | Açıklama |
|---|---|
| **Tür** | `kesinti` (su/elektrik/gaz), `yol` (yol çalışması), `hava` (hava uyarısı), `cop` (çöp & pazar günleri) + kayıp kişi, dolandırıcılık |
| **Önem seviyesi** | Acil (>Önemli>Bilgi sırasıyla listelenir; acil kart kırmızı çizgili) |
| **Geçerlilik** | `validUntil` — “Bugün 18:00’e kadar geçerli” olarak gösterilir |
| **Otomatik arşiv** | Süresi dolan duyuru silinmez; **Arşiv** bölümüne alınır, kaynak ve zaman damgasıyla kalır |
| **Durum** | `Güncellendi` ve `İptal` etiketleri önceki sürümün yerine geçer |
| **Kaynak & zaman** | Kaynak (belediye e-postası / valilik aktarımı / makam hesabı) + güncelleme zaman damgası her kartın altında |
| **Muhtar rolü** | Caferağa Muhtarlığı resmî aktör: çöp/pazar günleri ve mahalle duyuruları. Demo: `?role=muhtar` (Muhtarlık paneli) |

Seed: 10 duyuru (8 aktif, 2 arşiv/iptal). Muhtar panelinde duyuru formu **tür + önem seviyesi +
geçerlilik süresi** seçimiyle çalışır.

## Doğrulanmış sakin kimliği

Akışta, yorumlarda ve profilde sakinler **kısmi isim + rozet** ile görünür: “Ayşe K. · ✓ Doğrulanmış sakin”.
Rozet yalnızca e-posta ve mahalle doğrulaması tamamlanan hesaplarda çıkar; telefon/adres/fotoğraf yok.
Kurum ve işletme hesapları bunun yerine kendi rol etiketlerini taşır.

## İşletme analitiği

`?view=analitik` (kurucu/yönetici sakin hesabı): son 7 günün görüntülenme, aramada görünme, randevu/iş talebi ve mesaj
sayıları; günlük çubuk grafik; dönüşüm oranı. İşletme panelinde “Bu hafta” özet şeridi olarak da görünür.
Sayılar demo verisidir; gerçek üründe sunucu tarafı olay kaydından gelir ve kişisel veri içermez.

## Teknik plan

- **[BACKEND.md](BACKEND.md)** — gerçek ürüne geçiş: Supabase mimarisi, tablolar, RLS politikaları,
  Edge Functions, yetki matrisi, KVKK operasyonu, geçiş fazları ve maliyet.

## Özel gruplar (v60)

Sakinler site/apartman yönetimi, veli grubu, mahalle girişimi gibi **özel gruplar** kurar. Gruplar
akışta/aramada listelenmez; yalnızca **kullanıcı numarasıyla davet edilen ve kabul eden** komşular görür.

| Modül | Ayrıntı |
|---|---|
| **Üyelik ve roller** | Kurucu · yönetici/sayman · üye. Üye numarası ile davet (`MH-####`), kabul/reddet, rol değiştirme, üye çıkarma, gruptan ayrılma. |
| **Kasa defteri** | Gelir/gider kaydı (kategori, açıklama, tutar), toplam gelir/gider/bakiye. **Ödeme almaz**, yalnızca defter. |
| **Aidat durumu** | Kişi bazlı ödendi/bekliyor yalnızca yöneticide; diğer üyeler yalnızca “2/3 hane ödedi” toplamını görür. |
| **Anket** | Soru + seçenekler (virgülle), bitiş tarihi, tek oy, canlı sonuç çubukları. |
| **Öneri/şikayet** | Üye talep açar; yönetici durumu **Açık → İşlemde → Çözüldü** ilerletir, cevap görünür. |
| **Arıza/bakım** | Kategori, yer, sorumlu ve durum takibi. |
| **Toplantı notu / karar defteri** | Tarih, gündem, alınan kararlar. |
| **Ortak alan rezervasyonu** | Toplantı salonu, çamaşırhane, mutfak, bahçe; tarih+saat, çakışma kontrolü, iptal. |
| **Fotoğraf (demo)** | Yer tutucu renkli kartlar + açıklama + süreli silme notu. Gerçek yükleme yok; backend + moderasyon gerekir. |

- Rotalar: `?view=gruplar` (liste + davetler + yeni grup), `?view=grup` (seçili grup, 9 sekme).
- Sol menüde **Gruplar**, mobil menüde de var. Seed: **Moda Sitesi Yönetimi** (Elif Kaya kurucu; 4 üye, kasa/anket/şikayet/arıza/toplantı/rezervasyon/foto) ve **Caferağa Veliler Grubu** (Zeynep Arslan kurucu).
- Demo hesap: `?role=site` → Elif Kaya, Moda Sitesi'nde kurucu yetkisiyle tüm modülleri dener; Merve/diğer sakinler yalnızca üye olarak katılır.
- Privacy: bina/daire bilgisi profilde tutulmaz; grup adı serbest metindir; üye listesi dışarıya kapalıdır; kasa yalnızca kayıttır.

## Restoran statik sayfası + giriş tanıtımı (v68)

- **`s/moda-lokantasi/`** üretildi: hero, hakkında, **menü** (8 kalem, fiyatlı), çalışma saatleri, adres,
  WhatsApp, güven rozetleri (Mahalle Dostu + Güvenilir ×4 + Esnaf dostu ×2) ve “2015’ten beri mahallede”.
- Üreticiye `menu`, `menuSub`, `menuNote`, `state` alanları eklendi; restoran sayfasında bölüm **“Menü”**,
  durum etiketi **“Rezervasyon ile”** olur. Diğer işletmeler “Hizmetler / Randevu ile” olarak kalır.
- Landing **“Demo işletme sayfaları”** bölümüne özel restoran tanıtım bloğu eklendi: büyük görsel,
  “Restoran sayfasını aç”, “Vardiya rehber turu” ve “Restoran paneli” düğmeleri. Demo site listesinde
  Moda Lokantası ilk sırada (“Menü + rezervasyon”).
- Demo site sayısı **11** oldu.

## Restoran demo işletmesi + vardiya rehber turu (v67)

- **Moda Lokantası** (e21) demo işletmesi eklendi: restoran modülleri (web sitesi, ekip, vardiya,
  atama, mesai, etkinlik), Mahalle Dostu rozeti, 3 personel ve **Moda Lokantası · Ekip** grubu.
  Restoran rezervasyonu statik sayfada WhatsApp üzerinden yürür; uygulama içi randevu modülü restoranda kapalıdır.
- Ekip grubunda gerçekçi haftalık vardiya planı (Ece Aydın, Burak Şen, Ayşe Demir), servis görevleri,
  izin talebi ve yılbaşı duyurusu var. Personel kendi vardiyasını “Benim” etiketiyle görür.
- **Vardiya rehber turu** (`?role=meltem` → panelde “Vardiya rehber turu” veya landing’de
  “Vardiya rehber turu”): 6 adımda ekip grubu → vardiya sekmesi → haftalık plan → modül yönetimi →
  personel görünümü (Ece Aydın’a geçer) → görev/izin. Tur adımları otomatik olarak görünüm ve sekmeleri değiştirir.
- Demo: `?role=meltem` restoran kurucu sakin paneli; landing demo listesinde **restoran**; personel
  `?role=personel` (Ece Aydın) restoran grubunda kendi vardiyasını görür.

## İşletme ekip grupları ve grup modülleri (v66)

İşletmeler personeliyle iletişimi artık kendi **ekip grubu** üzerinden yürütür. Gruplara modül eklenip çıkarılabilir.

- **Grup türü**: “İşletme / personel grubu”. İşletme kurucu olur; personel kullanıcı numarasıyla davet edilir
  (davet kabul edilince üye olur). Grup müşteriye kapalıdır.
- **İşletme paneli → Ekip grubu**: üye sayısı, vardiya sayısı, açık görev özeti ve grubu açma düğmesi.
  Grup yoksa “Ekip grubu kur” ile şablon modülleriyle oluşturulur; mevcut personel davet edilir.
- **Grup modülleri**: yönetici Özet sekmesinden modül ekleyip çıkarabilir — Duyuru, **Vardiya**, **Görevler**,
  **İzin / mesai**, Anket, Kasa, Şikayet, Arıza, Toplantı, Rezervasyon, Foto, Randevu. Sekme anında açılır/kapanır.
- **Vardiya**: haftalık Pzt–Paz planı; personel seç, saat ve görev yaz. Personel kendi vardiyasını “Benim” etiketiyle görür.
- **Görevler**: yönetici personele görev atar; atanan kişi “Tamamla” der, yönetici takip eder.
- **İzin / mesai**: personel tarih+not ile talep açar; yönetici onaylar/reddeder.
- Demo: `?role=sahip` (Hasan Usta · e1) → Gruplar → **Hasan Usta Berber · Ekip**; `?role=personel` (Ece Aydın)
  Moda Lokantası ekip grubunda kendi vardiyasını görür; yönetici ve personel ayrı hesaplardır.

### Davet onayı ve davet bağlantıları (v65)

- **Kullanıcı numarasıyla davet**: kurucu numarayı girer → davet **bekleyen** listeye düşer; davet edilen
  sakin **Kabul et** düğmesine basana kadar gruba üye olmaz, hiçbir grup içeriğini görmez. Kabulde üye olur,
  davet listeden düşer; reddederse davet silinir. Bekleyen davet sayısı **Gruplar** menüsünde rozet olarak görünür.
- **WhatsApp / e-posta ile davet**: üyeler sekmesindeki davet kutusunda **WhatsApp ile davet** (`wa.me`),
  **E-posta ile davet** (`mailto:` — kendi e-posta uygulaması açılır) ve **kodu/linki kopyala** düğmeleri.
  Bağlantı `?grupkod=KOD` ile gruba katılım ekranını açar; bağlantıdan katılan komşu kendi onayıyla üye olur.
- Kullanıcı numarasıyla davet edilen sakin için “kabul edene kadar üye olmaz” kuralı arayüzde açıkça yazılır.

### Grup şablonları, davet kodu ve özet (v62)

- **Şablonlar**: Grup kurarken tür seçilir; modüller hazır gelir —
  Site Yönetimi (kasa, şikayet, arıza, toplantı, rezervasyon, foto), Apartman Yönetimi, Sınıf/veli
  (duyuru, randevu, foto), Spor/mahalle, Kitap kulübü, Dayanışma/gönüllü, Diğer (tüm modüller).
  Grup sekmeleri yalnızca şablondaki modülleri gösterir; mevcut gruplar geriye dönük tüm modüllere sahiptir.
- **Kullanıcı kartı QR**: Profilde kullanıcı numarasının QR’ı (`MH-4821`) — grup daveti/personel ekleme için okutulur.
- **Grup davet kodu**: Her grubun kodu var (`3A-VELI`, `MODA-SITE`); üyeler sekmesinde kod + QR bulunur,
  “Kodu ve linki kopyala”. Gruplar sayfasında **“Davet koduyla katıl”** alanı; `?grupkod=KOD` linki doğrudan
  gruba katılım ekranını açar. Kod, üye numarası ezberlemeden çoğalmayı sağlar (yalnızca güvenilen kişilerle paylaşılmalı).
- **Grup bildirim tercihi**: Özet sekmesinde grup başına **Anında / Günlük özet / Sessiz**; sessizde grup
  bildirimi gönderilmez, günlük özette bildirim “günlük özet” etiketiyle gelir.
- **Haftalık özet**: Özet sekmesinde duyuru, anket, açık şikayet/arıza, bekleyen randevu ve aidat sayıları.

### Öğretmen–veli grubu (v61)

Sınıf/veli grubunu **öğretmen** kurar; velileri yine **üye numarasıyla** ekler. WhatsApp yerine mahalle içinde kalır.

- **Grup türü**: “Sınıf / veli grubu”. Üye kaydında **öğrenci sayısı** tutulur (“2 öğrenci velisi”);
  çocuk adı/okul numarası istenmez.
- **Duyurular sekmesi**: veli toplantısı duyurusu (tarih, saat, yer, açıklama), **Katılıyorum / Katılamıyorum**
  bildirimi, katılım sayacı, **takvime ekle (.ics)**. Duyuruyu yalnızca öğretmen/yönetici yayınlar.
- **Randevu sekmesi**: öğretmen görüşme saatleri açar; veli bu saatlerden **randevu ister** (konu notuyla).
  Öğretmen onaylar/reddeder; onaylanınca veliye bildirim gider, veli takvime ekleyebilir. Dolu saatler kapanır,
  bir velinin aynı anda tek açık talebi olur.
- **Demo**: `?role=ogretmen` → Elif Öğretmen (3-A Sınıf Velileri kurucusu). `?role=veli` → Zeynep Arslan
  (Caferağa Veliler Grubu); `?role=sakin3` → Derya Y. aynı sınıf grubunda veli. Öğretmen hesabıyla duyuru aç/randevu onayla; veli hesabıyla RSVP ve randevu iste.

## Komşuluk skoru (görünmez) ve kalitatif geri bildirim

- Mahalle için **sayısal komşuluk skoru** yalnızca algoritmada hesaplanır (doğrulanmış oran, rozet
  kullanımı, kapanan ilanlar, etkinlikler, Mahalle Dostu işletme sayısı).
- Kullanıcıya sayı gösterilmez; Mahalle sayfasında **“Güven seviyesi yüksek / orta / gelişiyor”** ve
  kalitatif maddeler gösterilir: “Doğrulanmış komşu oranı güçlü”, “Güven rozetleri yaygın kullanılıyor” vb.
- Skor akış sıralamasında da kullanılır: güvenilir içerik ve **Mahalle Dostu** işletme gönderileri öne çıkar
  (`feedRank`); kullanıcıya puan olarak yansımaz.

## Mahalle Dostu sertifikası

İşletmeler dört kriteri sağlayınca **🏅 Mahalle Dostu** sertifikası alır:

1. Mahalle içi doğrulanmış adres
2. En az 2 aktif modül
3. En az 2 güven rozeti
4. Açık şikayet yok

- Sertifika işletme kartında, rota randevu başlığında, işletme web sayfasında (uygulama içi + statik)
  ve işletme panelinde görünür.
- **Feed’de öncelik**: sertifikalı işletmelerin gönderileri akışta üste taşınır.
- Panelde kriter kontrol listesi (“sağlandı / eksik”) ve eksikleri tamamlama yönlendirmesi var.
- Demo: Hasan Usta Berber, Terzi Ayşe, Kuaför Seda, Sarıyer Fırını sertifikalı.

## İkinci mahalle (sınırlı yetki)

- Profilden **“İkinci mahalle”** eklenir (komşu mahalleler listesinden). İş/okul için başka mahalleye
  giden sakinler o mahallenin herkese açık yayınlarını (kayıp, etkinlik, duyuru) okuyabilir.
- **Sınırlı yetki**: gönderi, yorum ve etkinlik katılımı kapalı; besteci yerine “İkinci mahalle ·
  sınırlı yetki” bilgi kartı çıkar. Kendi mahallesine dönünce yazma yetkisi geri gelir.
- Akış kapsam çubuğunda ikinci mahalle düğmesi görünür; profilden **Kaldır** ile silinir.

## İşletme araçları (v58)

| Araç | Ne yapar |
|---|---|
| **Sıra numarası** (modül, ₺79) | Sakin işletme kartından **Sıra al**; işletme paneli → Sıra: sıradakini çağır, bitir. Çağrılınca sakine bildirim gider. |
| **Çalışma saati otomasyonu** | İşletme panelinde açılış/kapanış ve kapalı günler; kartlarda/sitede **“Şimdi açık · 19:30’da kapanıyor”**, aramadaki “Açık olanlar” filtresi gerçek saate bağlı. |
| **Randevu hatırlatma + no-show** | Panelde “Yarın için hatırlatma gönder”; randevu detayında **Gelmedi** işaretle → slot açılır, işletmeye özel no-show sayacı artar. |
| **Talep panosu** (`?view=talepler`) | Sakin “ihtiyacım var” talebi açar; işletme **Teklif ver** → komşuyla mesajlaşma açılır. Ödeme/komisyon yok. |
| **İşletme etkinliği** (etkinlik modülü) | Panelden etkinlik açılır; Etkinlikler ve akışta görünür. |
| **Müşteri geri bildirimi** | İşletme sayfasından “İşletmeye özel not bırak” (puan değil, yalnızca işletme görür); panelde **Gelen notlar**. |
| **Sadakat damga kartı** (modül, ₺119) | Sakin profilinde damga kartı (“3/5 · 1 ikram”); panelden **Damga ekle**, hedef dolunca ikram + bildirim. |
| **QR / paylaşım kartı** (`?view=paylasim`) | İşletme sayfası için QR (tarayıcıda üretilir, dış servise veri gitmez), link kopyala, WhatsApp paylaş, yazdırılabilir kart. |

Seed: 2 sıra kuyruğu (berber 3 kişi), 3 talep, 2 işletme notu, 3 sadakat kartı, 21 işletmeye
çalışma saati. Aktif modül sayısı **10**.

## Demo personası (v75)

Landing'deki **Rol bazlı demo hesapları** bölümü 4 gruba ayrılır; her hesap **tek bir rolü** temsil eder.
Aynı kullanıcıya birden fazla işletme yöneticiliği/topluluk görevi yüklenmez.

| Grup | Demo hesapları |
|---|---|
| **Sakinler** | Merve K. (doğrulanmış), Derya Y., Selin K., Hüseyin A., Ayşe Yılmaz, Yeni Üye (doğrulanmamış) |
| **İşletme yönetimi** | Hasan Usta (kurucu sakin · e1), Meltem Akyol (kurucu sakin · e21), Barış Demir (randevu · e1), Cem Aydın (personel · e21), Deniz Şahin (operasyon · e21), Ece Aydın (personel modülü · e21) |
| **Kurum ve mahalle** | Kadıköy Belediyesi, Caferağa Muhtarlığı |
| **Topluluklar** | Elif Kaya (site yöneticisi · Moda Sitesi), Zeynep Arslan (veli · Caferağa Velileri), Elif Öğretmen (3-A Sınıf Velileri) |

Demo anahtarları: `?role=sakin`, `sakin2`, `sakin3`, `sakin4`, `sakin5`, `sakin6`, `sahip`, `meltem`, `randevu`,
`operasyon`, `yonetici`, `personel`, `site`, `veli`, `ogretmen`, `kurum`, `muhtar`.
Eski `?role=isletme`, `isletme2`, `isletme:<id>` bağlantıları geriye dönük olarak kurucu sakin hesabına yönlenir.
Eski tarayıcı kayıtları v76'da bir kez yeni demo seed'ine geçirilir (`demoSeed`).

## İşletme yönetimi: sakinlere yetki (v72–v81)

Bir işletme yalnızca tek hesapla değil, **sakinlerle birlikte** yönetilebilir.

- **İşletmelerim** — işletme sahibi/yöneticisi olan sakinin profilinde ve panel menüsünde.
  Yönettiği işletmeler, rolü, yetki rozetleri ve bekleyen yönetim davetleri burada.
- **Otomatik bağlam:** işletme sahibi/yöneticisi sakin giriş yaptığında yönettiği işletme otomatik seçilir;
  profilde üstte **İşletmelerim** düğmesi, sol menüde **İşletme paneli** görünür (v76).
- **Davet + kabul** — işletme sahibi kullanıcı numarasıyla davet eder; sakin kabul/red eder.
  Davet kabul edilince panel açılır; reddedilince kayıt düşer.
  - **Davet uyarısı:** davet edilen sakin giriş yaptığında akışın üstünde **İşletme yönetim daveti** bandı,
    işletme adı, rol ve **Kabul et / Reddet** düğmeleri görünür; bildirim yalnızca davet edilen kullanıcıya düşer.
    Kabul edilince panel ve rol yetkileri otomatik açılır (v81).
- **Çoklu yönetici** — aynı işletmeyi birden fazla sakin yönetebilir.
- **Roller ve yetkiler:**
  - **Sahip** — tüm panel bölümleri + yönetici yönetimi
  - **Yönetici** — tüm modüller (yönetici yönetimi hariç)
  - **Operasyon** — randevu, personel, ekip, iş emri, sıra, talepler
  - **Randevu sorumlusu** — randevu + sıra
  - **Personel sorumlusu** — personel, ekip grubu, iş ilanları
  - **İçerik sorumlusu** — web sayfası, paylaşım, ilanlar
  - **Analitik** — raporlar
  - **Görüntüleme** — salt okuma paneli
- Menü ve panel bölümleri role göre filtrelenir; yetkisiz sayfaya doğrudan gidilirse **“Yetki yok”** ekranı açılır.
- **Yetkiler menüsü** (`?view=yetkiler`) — işletme panelinin altında ayrı sayfa: kendi yetkin, rol yetki matrisi;
  sahip/yönetici yönetimi yetkisi olanlarda yönetici listesi, davet ve **yeni sakin oluştur** formu.
- **Yeni sakin oluştur** — işletme sahibi, henüz hesabı olmayan bir sakin için demo hesap açar
  (yalnızca ad; e-posta/telefon/adres istenmez), `MH-…` numarası üretir ve seçilen rolle doğrudan atar.
  Gerçek üründe sakin kendi hesabını açar, e-postasını doğrular ve daveti kabul eder.
- Demo: `?role=sahip` → **İşletme sahibi sakin: Hasan Usta · Hasan Usta Berber**;
  `?role=randevu` → Barış Demir (randevu sorumlusu); `?role=operasyon` → Deniz Şahin (e21);
  `?role=yonetici` → Cem Aydın (e21 personel sorumlusu); `?role=sahip&view=yetkiler` → Yetkiler + yönetici yönetimi.
- Seed atamaları: **e1 Hasan Usta Berber** — Hasan Usta (kurucu/sahip), Barış Demir (randevu sorumlusu);
  **e21 Moda Lokantası** — Meltem Akyol (kurucu/sahip), Deniz Şahin (operasyon), Cem Aydın (personel sorumlusu).
  ### Kurucu sakin hesapları (v78)

Statik vitrini olan **11 işletmenin tamamına** kurucu sakin hesabı tanımlandı.
Her kurucu yalnızca kendi işletmesinin sahibidir; başka işletme/personel rolü yoktur.

| İşletme | Kurucu sakin | Kullanıcı no |
|---|---|---|
| Hasan Usta Berber | Hasan Usta | MH-5201 |
| Sarıyer Fırını | Mehmet Sarı | MH-7002 |
| Terzi Ayşe | Ayşe Korkmaz | MH-7005 |
| Kuaför Seda | Seda Yılmaz | MH-7008 |
| Moda Kahve | Ceren Aydın | MH-7010 |
| Moda Veteriner | Dr. Ayşe Yavuz | MH-7014 |
| Güzellik Salonu Elif | Gülşen Yıldız | MH-7015 |
| Ayakkabı Tamircisi Kemal | Kemal Öztürk | MH-7016 |
| Halı Yıkama Moda | Murat Yıldırım | MH-7017 |
| Caferağa Diş Kliniği | Dr. Cemil Kaya | MH-7020 |
| Moda Lokantası | Meltem Akyol | MH-6808 |

`?role=isletme:<id>` (ör. `?role=isletme:e2`) artık o işletmenin kurucu sakin hesabıyla açılır.
Diğer işletmelerde seed yönetici yok; "Paneli gör" demo kurucu sakin hesabı üretir.

## Web sitesi stüdyosu + katlanabilir menü (v77)

- **Profesyonel web sitesi stüdyosu**: kalite göstergesi, 5 sektör şablonu (berber, restoran, klinik,
  butik, hizmet), 6 renk paleti, 3 düzen; **öne çıkanlar / galeri / SSS / SEO açıklaması / buton metni**
  alanları; canlı, mobil uyumlu önizleme.
- **Yayınlanmış site = açık modül**: statik sitesi olan işletmelerde (ör. Moda Lokantası) `sites.js`
  içeriği editöre yüklenir ve **Web sayfası modülü otomatik açık** tutulur. Eski kayıtlarda eksik modül
  ilk yüklemede onarılır.
- **Sakin görünümü artık işletme menüsünü kapatmaz**: kurucu/yönetici sakin akışa döner, sol menüdeki
  **İşletme paneli / İşletmelerim / Yetkiler** erişimi açık kalır.
- **Katlanabilir sol menü**: **İşletme paneli** ve **İşletmeler** başlık düğmelerine tıklayınca
  alt menü açılıp kapanır; ok ayrı bir düğme değil, başlık düğmesinin içindedir. Tercih `navClosed`
  olarak saklanır (v79). **Sol menü kendi içinde kayar**; orta akışın sonuna kadar inmek gerekmez (v80).

## İş ilanları (personel alımı)

Mahalle işletmeleri personel arıyor; sakinler ilanları görüp başvuruyor.

- **Sakin görünümü** (`?view=ilanlar`): açık ilanlar (işletme, pozisyon, tür, saatler, son başvuru,
  başvuru sayısı, açıklama), tür filtreleri (Tam zamanlı / Yarı zamanlı / Çırak / Stajyer).
  **İlgileniyorum · başvur** → işletmeyle uygulama içi mesajlaşma açılır, başvuru sayacı artar,
  işletmeye bildirim gider. Telefon/adres paylaşılmaz.
- **İşletme görünümü**: **İlanlarım** + “+ Yeni ilan” formu (pozisyon, tür, saatler, açıklama).
  İlan kapatılınca yeni başvuru alınmaz; yeniden açılabilir.
- **Modül şartı**: iş ilanı vermek için **Personel yönetimi (ekip)** modülü açık olmalı; kapalıysa
  modül mağazasına yönlendiren kilit kartı görünür (ör. terzi demo hesabı).
- İlanlar **İşletmeler → İş ilanları** alt menüsünde, mobil menüde ve **global aramada** yer alır.
- Seed: 6 ilan (5 açık, 1 kapalı) — berber çırağı, kuaför cumartesi, barista, fırın sabah vardiyası,
  veteriner asistanı, ayakkabı tamircisi çırağı.

## Personel modülleri (işletme ↔ personel)

İşletme, kendi personeliyle **kullanıcı numarası** üzerinden eşleşip modül atar. Personel şehir/alan
dışında olsa da bulunur; telefon/adres istenmez.

| Modül | Fiyat | Ne yapar |
|---|---|---|
| 👥 **Personel yönetimi** (`ekip`) | ₺199/ay | Kullanıcı numarasıyla personel ekle, rol ver, modül ata, çıkar |
| 🕒 **Personel & vardiya** (`vardiya`) | ₺149/ay | Haftalık vardiya planı; personel kendi vardiyasını görür |
| 📌 **İş atama & takip** (`atama`) | ₺149/ay | İşletme görev verir; personel durumu günceller (Bekliyor → İşlemde → Bitti) |
| 🗓️ **Mesai & izin** (`mesai`) | ₺99/ay | Personel izin talebi açar, işletme onaylar/reddeder |
| 📊 Personel raporu (`rapor`) | ₺89/ay | Yakında — görev/vardiya/izin özeti |
| 🧾 Sipariş toplama (`siparis`) | ₺129/ay | Yakında — sipariş listesi, personel işaretleme |

- **Kullanıcı numarası**: her sakinin profilinde `MH-4821` gibi bir numara var; işletme bu numarayla
  personelini ekler (demo numaralar: MH-4821, MH-7312, MH-9034, MH-1187, MH-6620, MH-3345).
- **İşletme paneli → Personel** (`?view=personel`): personel kartları (ad, rol, kullanıcı no, şehir),
  modül çipleri (Vardiya / İş atama / İzin), görev verme, görev durumu takibi, izin onaylama.
- **Sakin → Modüllerim → Personel olduğun işletmeler**: kendi vardiyası, görevleri (durum güncelleme),
  izin talebi. Bu alan akışa düşmez; yalnızca işletme ile personel arasında çalışır.
- Toplam modül sayısı **20** (7 yayında, 13 yakında).

## Arama, klavye kısayolları ve rehberli tur

- **Global arama** (`⌘K` / `Ctrl+K` / `/`): gönderi, etkinlik, işletme, kurum, resmî duyuru ve modüllerde
  anında arama; `↵` ilk sonucu açar, `Esc` kapatır. Masaüstünde sağ sütunda, mobilde üst barda arama düğmesi.
- **Klavye kısayolları**: `?` kısayol kutusunu açar; `Esc` açık katmanı kapatır (arama, kısayol, tur, menü).
- **Rehberli tur** (`?tur` / giriş ekranındaki “rehberli tur” bağlantısı): role göre 4-5 adım.
  - **Sakin**: Akış → Kapsam → Modüllerim → Personel modülleri → Kullanıcı numarası
  - **İşletme**: İşletme paneli → Randevular → Personel → Web sayfası
  - **Kurum**: Resmî kanal → Duyuru → Etkinlik
  Adım hedefi ekranda yeşil çerçeveyle vurgulanır, karttan İleri/Geri ile ilerlenir.

## PWA, paylaşım ve erişilebilirlik

- **PWA**: `manifest.webmanifest` + `sw.js`. Ana ekrana eklenebilir (standalone), uygulama kabuğu
  önbelleğe alınır; çevrimdışıyken son görülen kabuk açılır. Service worker yalnızca **https** üzerinde
  kayıt olur (GitHub Pages uygun, `file://` değil). Sürüm artırıldığında `sw.js` içindeki `CACHE` ve
  precache `?v=` sorguları da artırılmalı; eski önbellekler `activate` adımında silinir.
- **Paylaşım**: `og.png` (1200×630), Open Graph + Twitter kart meta etiketleri, `favicon.svg`,
  `apple-touch-icon.png`, `icon-192/512.png`, theme-color.
- **Erişilebilirlik**: “İçeriğe geç” atlama bağlantısı, `<main id="app">` işareti, `:focus-visible`
  halkaları, nav/alt menüde `aria-current="page"`, `prefers-reduced-motion` desteği,
  `role="status"` canlı toast bildirimi.

## Yasal metinler (taslak)

`?view=kvkk`, `?view=gizlilik`, `?view=kullanim` — KVKK aydınlatma, gizlilik ve kullanım koşulları.
Kayıt ekranında onay satırı, profilde “Yasal” kartı ve giriş sayfası altbilgisinde linkler var.
Metinler **taslaktır**; yayına almadan önce KVKK/hukuk uzmanı incelemesi gerekir.

## Demo işletme sayfaları

Üye giriş ekranındaki **Demo işletme sayfaları** bölümü 11 statik vitrine link verir:

| Slug | İşletme | Modül |
|---|---|---|
| `hasan-usta-berber` | Hasan Usta Berber | Randevu + vitrin |
| `terzi-ayse` | Terzi Ayşe | Durum takibi + vitrin |
| `kuafor-seda` | Kuaför Seda | Randevu + vitrin |
| `moda-veteriner` | Moda Veteriner | Randevu + vitrin |
| `caferaga-dis-klinigi` | Caferağa Diş Kliniği | Randevu + vitrin |
| `guzellik-salonu-elif` | Güzellik Salonu Elif | Randevu + vitrin |
| `ayakkabi-tamircisi-kemal` | Ayakkabı Tamircisi Kemal | Durum takibi + vitrin |
| `hali-yikama-moda` | Halı Yıkama Moda | Durum takibi + vitrin |
| `moda-kahve` | Moda Kahve | Vitrin |
| `sariyer-firini` | Sarıyer Fırını | Vitrin |

Sayfalar `sites.json` → `sayfa-uret.py` ile üretilir; randevu ayarları (hizmet/personel/gün/saat/dolu)
`sites.json` içindeki `randevu` bloğundan gelir, eksik alanlar üreticide varsayılanla doldurulur.

## İşletme tek sayfa web sitesi (`sayfa` modülü · ₺49/ay)

İşletme, Mahallem içinde **kendi tek sayfalık sitesini** kurar; domain veya yıllık hosting ücreti ödemez.

- **Tasarım (profesyonel şablon):** sticky üst bar + monogram logo, iki kolonlu hero (slogan, CTA, güven
  rozetleri: güvenilir/esnaf dostu rozetleri · “o tarihten beri mahallede” · Mahallem doğrulanmış), hakkında + “neden bu
  mahallede” kartları, noktalı fiyat listesi, çalışma saatleri/adres + harita bağlantısı, WhatsApp CTA şeridi,
  mobil uyumlu. `LocalBusiness` **JSON-LD**, OG etiketleri ve tema rengi üretilir.
- **Düzenle** (`?view=sayfa`): işletme adı, slogan, hakkında, hizmet + fiyat, çalışma saatleri, adres,
  WhatsApp, renk teması ve **bağlantı adı (slug)**.
- **Üretim:** `sites.json` + `sayfa-uret.py` → `s/<slug>/index.html` (kendi kendine yeten, bağımlılıksız HTML).
  GitHub Action her çalıştığında sayfaları yeniden üretir.
- **Modül bağlantıları**: işletmenin randevu modülü açıksa sayfada **Randevu al** (→ `?view=randevu&biz=<id>`),
  durum takibi açıksa **İş durumunu sorgula** (→ `?view=durum`) butonu çıkar; hero kartında da modül satırı görünür.
- **Adresler**
  - Bugün çalışan: `https://thenceforth.github.io/mahallem/s/hasan-usta-berber/`
    (kendi alan adında: `mahallemiz.com/s/hasan-usta-berber/`)
  - Hedef: `hasan-usta-berber.mahallemiz.com` — **wildcard alt alan adı + wildcard SSL** ister.
    GitHub Pages bunu desteklemez; Cloudflare Pages / Vercel / Netlify veya kendi sunucu gerekir.
    DNS'te `*.mahallemiz.com` ve wildcard sertifika ile aynı statik içerik sunulur.

### Sakin modülleri: işletme modülünü kendi sayfana **widget** olarak ekle

Modül artık buton değil, **gömülü widget**: randevu modülü hizmet/personel/gün/saat seçimiyle,
durum takibi iş emri kodu sorgusu ve aşama çizelgesiyle sayfanın içinde çalışır.

- **Modüllerim** (`?view=modullerim`): başlangıçta **2 modül ekli** gelir (Hasan Usta Berber randevu,
  Terzi Ayşe durum takibi); eklenen modüller **gömülü widget** olarak kartlarda durur;
  sakin uygulamadan çıkmadan hizmet/gün/saat seçip **Randevu al** der, iş emri durumunu görür.
  "+ Ekle" ile yeni işletme modülü (randevu / durum takibi) eklenir, "Kaldır" ile silinir.
- Widget'lar **yalnızca Modüllerim sayfasında** görünür; akış sade tutulur.
- **İşletme web sitesi**: randevu modülü olan işletmenin sayfasında **"Randevu al"** bölümü gömülüdür
  (hizmet, personel, gün, saat; dolu saatler kapalı). Sakin, seçimini yapıp **Mahallem'de devam et** ile
  uygulamaya döner; durum takibi olan işletmede iş emri kodu sorgu formu gömülüdür.
- Statik işletme sayfalarında widget kendi kendine yeten küçük JS ile çalışır; dolu saatler `taken`
  listesinden işaretlenir, seçim URL parametreleriyle uygulamaya aktarılır (`?view=randevu&biz=…&service=…&day=…&time=…`).


Sakin, mahalle işletmesinin modülünü **kendi sayfasına** ekleyebilir; her seferinde işletmenin sitesine
girmek zorunda kalmaz.

- **Modüllerim** (`?view=modullerim`): eklediği modüller kart olarak durur.
  - **Randevu** modülü: "Sıradaki randevun / Henüz randevun yok" + **Randevu al** + Kaldır
  - **Durum takibi**: iş emri kodları ve aşamaları + İş durumum + Kaldır
  - **Modül ekle** listesi: randevu/durum modülü olan işletmeler ("+ Ekle")
- **Akışta şerit**: eklenmiş modüller akışın üstünde kısayol olarak görünür (Randevu al / durum kodu).
- **İşletme sitesinden ekle**: site sayfasındaki **"Modüllerime ekle"** butonu ile tek tıkla eklenir.
- Sakin yalnızca **randevu** ve **durum takibi** modüllerini ekleyebilir (web sitesi modülü işletmeye özgüdür).
- Sol menüde **Modüllerim** (işletme/kurum hesaplarında gizli), mobil menüde de var.

### Sakin tarafı: işletme balonu

Sakin, **İşletmeler** sayfasında bir işletme kartının üzerine gelince küçük bir **balon** açılır:

- **Mesaj gönder** → o işletmeyle sohbet açılır (kurum/işletme ↔ sakin kuralı).
- **Web sitesi** → işletmenin tek sayfa sitesi açılır (`biz-site`); sayfa kapanınca sakin kaldığı yere döner.

Dokunmatik cihazlarda balon yerine **doğrudan görünen hızlı düğmeler** vardır: hizmet işletmelerinde
**Mesaj · Site**, dükkânlarda **Site** (Mesaj düğmesi zaten kart altında). Böylece mobilde menü aramak gerekmez.

### Modül sayfaları (işletme paneli)

Her modül **kendi sayfasında** açılır; işletme paneli artık bir özet ekranı:

- **Panel** (`?view=isletme`): rozet/adres/modül özeti + **Modüllerim** kartları
  (Randevu → *8 randevu bugün · 1 onay bekliyor*, Durum takibi → *3 açık iş emri*,
  Web sayfası → *Yayında / Taslak*) + "Modül ekle" + promosyon.
- **Randevular** (`?view=randevular`): yalnızca randevu modülü açıksa; gün/personel, onay-iptal,
  walk-in kutuları, paylaşım linki.
- **İş emirleri** (`?view=isler`): yalnızca durum takibi açıksa; iş emri listesi, "İlerlet", yeni iş emri.
- **Web sayfası** (`?view=sayfa`): yalnızca web sitesi modülü açıksa; editör + adresler.
- **Modül mağazası** (`?view=moduller`): satın al / kapat / talep et.

Sol menüde **İşletme paneli** altında yalnızca açık modüllerin bağlantıları görünür; kapalı modül
adresine girilirse "Bu modül kapalı" ekranı ve mağaza bağlantısı çıkar. Sakin hesabı bu sayfalara
girdiğinde akışa döner.

### Bildirimler ve mesajlaşma

**Bildirimler** (`?view=bildirim`)
- Sakin: randevu onayı/iptali, kurum mesajı, resmî duyuru ve etkinlik hatırlatması.
- İşletme: yeni randevu talebi, sakin mesajı. Kurum: yeni bildirim/şikayet, sakin mesajı.
- Okunmamışlar vurgulu; ""Tümünü okundu işaretle""; sol menüde ve mobil üst barda **rozet** sayacı.

**Mesajlaşma** (`?view=mesajlar`)
- **Kurumlar ve işletmeler sakinlere** mesaj gönderebilir; **sakinler yalnızca kurum ve işletmelere** yazabilir.
- **Sakin ↔ sakin mesajlaşma yoktur** — tanımadığın komşuya ulaşılamaz (gizlilik kuralı).
- Başlatma noktaları: kurum kartı ""Mesaj gönder"", işletme kartı ""Mesaj"", işletme panelinde randevu satırındaki
  mesaj düğmesi, kurum panelinde ""Sakinlere mesaj gönder"" kartı.
- Sohbet ekranı baloncuklu; mesaj gönderince karşı tarafın bildirimi oluşur. Telefon numarası paylaşılmaz.

### Kurum kaynakları (otomatik aktarım)

Kayıt olmayan belediyelerin **kendi sitelerindeki duyuruları** aktarılır — ama otomatik yayın değil,
**otomatik çekim + yönetici onayı**:

- `kaynak-cek.py` allowlist'teki sayfaları çeker (başlık + bağlantı; tam metin kopyalanmaz) ve
  `kaynaklar.js` üretir. `.github/workflows/kaynaklar.yml` günde 3 kez çalıştırır, değişiklik varsa
  commit eder. Çekim boş dönerse **dosya korunur**, iş hata verir (sessiz bozulma yok).
- Admin → **Kaynaklar** sekmesi: kaynak sağlığı (son çekim, duyuru sayısı, hata) + **bekleyen aktarımlar**.
  Her kayıt **Reddet** veya **Resmî kanala al** ile karara bağlanır.
- Onaylanan aktarım Resmî kanala düşer: **"Hizmet duyurusu"** kategorisi, "Kaynağından alındı · Yönetici
  onaylı" altbilgisi ve **"Kaynak: kadikoy.bel.tr · otomatik aktarıldı"** bağlantısı.
- Yeni kaynak eklemek için `kaynak-cek.py` içindeki `SOURCES` listesine domain + liste URL'si + desen eklenir.
- Sınır: site yapısı değişince parser kırılır; Action hata verir ve yayındaki son iyi veri kalır.

### Güvenlik ve gizlilik (prototip düzeyi)

**Yönetici erişimi**
- Kod artık **SHA-256 hash** olarak karşılaştırılır; düz metin kod istemcide yok.
- **5 hatalı denemede 60 sn kilit** (kilit durumu kalıcı), **20 dk oturum zaman aşımı**.
- Kod artık URL'de taşınmaz (?code= kaldırıldı) ve hata mesajlarında gösterilmez.
- **İşlem günlüğü**: giriş, kaldırma, bildirim reddi, kaynak onayı → Özet sekmesinde son 8 kayıt.

**Şikayet ve moderasyon**
- Gönderi altında **şikayet düğmesi** → gerekçe seç (siyasi / hakaret / spam / kişisel veri / yanıltıcı) → kuyruğa düşer.
- Admin: **Kaldır + delil** → içerik gizlenir ve **delil paketi** üretir (no, içerik hash, gerekçe, zaman,
  UA, saklama tarihi). Paket silinmez; yalnızca yetkili talep üzerine paylaşılır.

**KVKK hakları (profil)**
- **Verilerimi indir (JSON)** ve **Verilerimi sil** (iki aşamalı onay → localStorage temizlenir).

**Uygulama sertleştirme**
- **CSP** meta: script-src 'self', connect-src 'self' + eczane API, object-src 'none'; satır içi JS yok.
- 
eferrer: strict-origin-when-cross-origin, tüm dış bağlantılarda 
el="noopener noreferrer".
- Tüm kullanıcı metinleri sc() ile kaçırılır (XSS yüzeyi daraltıldı).
- Depolama anahtarı mahallemiz.state.v1 (eski anahtar terk edildi → demo durumu sıfırlanır).

**Sınır (önemli):** istemci tarafı güvenlik **güvenlik değildir** — kodu okuyan herkes istemci mantığını değiştirebilir.
Gerçek üründe: sunucu tarafı oturum + 2FA, sunucu tarafı yetki/moderasyon, append-only denetim kaydı,
trafik bilgisi (IP + zaman) saklama ve **HTTP güvenlik başlıkları** (CSP/HSTS; GitHub Pages başlık veremediği
için meta CSP kullanıldı) gerekir.

### Yönetici paneli

`?admin=1` — demo kodu **202600** (`?admin=1&code=202600` ile doğrudan panel).
Dört sekme:

- **Özet**: 32.000 mahalle, yayında/kapalı sayıları, il dağılımı (ilk 10), "kapalıları yeniden aç".
- **Mahalleler**: tüm Türkiye listesi — mahalle/ilçe/il arama, il filtresi, sayfalama (40/sayfa),
  her satırda **Kapat/Aç**. Kapatılan mahalleye kayıt engellenir (`hoodOff` → localStorage).
- **Moderasyon**: kaldırma istatistikleri + bekleyen bildirimler (Bırak / Kaldır).
- **Hesaplar**: kurum doğrulamasını askıya alma, işletmeyi ücretli/ücretsiz yapma.

Gerçek üründe bu panel **2FA + kurum SSO**, rol ayrımı (moderatör/editör/admin),
değiştirilemez işlem günlüğü ve sunucu tarafı yetki kontrolü gerektirir; demo tamamen tarayıcıda.

---

## Kayıt: iki bilgi

| Alınan | Alınmayan |
|---|---|
| **E-posta** (giriş + bildirim) | Telefon, SMS, WhatsApp |
| **Mahalle** (beyan) | Adres, sokak, bina, daire, konum |
| | Profil fotoğrafı, doğum tarihi |
| | Gerçek ad (görünen ad e-postadan türetilir) |
| | **Komşu listesi** — sakinler listelenmez, aranamaz |

Akış üç adım: **mahalle seç → e-posta kodu → davet linki**.
Davet linki doğrulanmış bir komşudan ya da muhtardan **WhatsApp** ile gelir; link olmadan
mahalle akışı görünmez. Linki verenin adı sende görünmez, senin adın hiçbir listede
yayınlanmaz. Sağ sütundaki “Davet linki” kartı mesajı hazır oluşturur:
`https://wa.me/?text=…` — kişiyi seç, gönder.

**Listelenen tek şey kurumsal hesaplar:** belediye, muhtarlık, dernek ve işletmeler.
Mahalle sakinleri için dizin, arama veya toplu görünüm yok.

<p>
  <img src="shot-etkinlik.png" width="100%" alt="Etkinlikler">
</p>

---

## Ana sayfa (üye olmadan)

`index.html` doğrudan tanıtım sayfasını açar; üye olmadan güncel özellikler anlatılır:

- **Hero**: “Mahalle, doğrulanmış.” + güncel açıklama (belediye/muhtarlık/emniyet duyurusu, işletme ve
  personel modülleri, güven rozetleri, **puan yok**) + CTA (Mahallene katıl · Demo hesapla gez · **İşletme web sitesi**)
  + canlı önizleme kartı (yapılandırılmış kesinti duyurusu + rozetli kayıp ilanı) + istatistikler:
  1.284 komşu · 36 işletme kaydı · 20 modül · 2 bilgi.
- **Rol bazlı demo hesapları**: 6 sakin (Merve, Derya, Selin, Hüseyin, Ayşe, doğrulanmamış Yeni Üye); işletme tarafında kurucu sakinler Hasan Usta (e1) ve Meltem Akyol (e21), yöneticiler Barış (randevu), Deniz (operasyon), Cem (personel), personel Ece; kurumlar (belediye, muhtar); topluluklar (site yöneticisi Elif, veli Zeynep, öğretmen Elif). Her hesap tek rolü temsil eder; işletme paneli kurucu sakin hesabının içindedir.
- **Neler var?** 3×3 özellik ızgarası: mahalle akışı · etkinlikler · yapılandırılmış resmî kanal ·
  işletmeler ve modüller · personel ve ekip grubu · güven rozetleri · takip ve bildirim · mesajlaşma ·
  doğrulanmış sakin kuralı.
- **İşletme web sitesi bölümü (öne alındı)**: özellik ızgarasından hemen sonra; 11 demo işletme sayfası,
  Moda Lokantası tanıtım bloğu (Restoran sayfasını aç · Vardiya rehber turu · Restoran paneli),
  “Neden bu mahallede?” rozetleri ve demo panel düğmeleri.
- **Kapsam**, **canlı mahalle panosu** (duyurularda seviye etiketi, etkinliklerde takvim/bekleme notu),
  **akıştaki 4 içerik türü** (kapanış/arşiv bilgisiyle).
- **Sakinler için modüller** (randevu, iş durumu, takip/bildirim widget’ları); **özel gruplar**
  (site yönetimi, veli–öğretmen, işletme ekip grubu), **iş ilanları**, **talep panosu** ve
  **İşletmelerim** (sakin işletme sahibi/yöneticisi, rol bazlı yetkiler).
- **Güvenilirlik rozetleri**: “Puan yok, rozet var” — İyi komşu, Yardımsever, Güvenilir, Esnaf dostu;
  hedef başına bir rozet, ortalama puan yok.
- **Personel modülleri**, **işletme modülleri**, **11 demo işletme sayfası**, **kurumlar** (muhtarlık vurgusu),
  **moderasyon & güvenlik** (8 kart: doğrulanmamış hesap kuralı ve “puan yok” dahil),
  **“bilinçli olarak yok”** (puan/yıldız yok + alım-satım, ödünç, DM, telefon/adres, fotoğraf, sakin dizini),
  **3 adımlı katılım**, **kurallar** ve rakamlar.

## Akış

| Sekme | İçinde ne var |
|---|---|
| **Akış** | Duyuru, kayıp, etkinlik, yardım ve reklam tek akışta. Üstte iki kısayol yan yana: **Etkinlikler** (sol) ve **Resmî kanal** (sağ). Eczane ve taksi İşletmeler alt menüsünde. |

> **İkinci el satış kaldırıldı.** Kullanıcılar arası alım-satım (fiyat, pazarlık, teslim) platformun
> "komşuluk ve dayanışma" çerçevesinin dışına çıkıyordu; ayrıca ödeme, anlaşmazlık ve dolandırıcılık
> yükü getiriyordu. **Ödünç de kaldırıldı**: platformda alım-satım, takas veya ödünç verme yoktur;
> yalnızca bilgi, duyuru, etkinlik ve randevu/durum takibi gibi işletme hizmetleri vardır.

### Kapsam: mahalle · komşu · ilçe · il

Akışın üstündeki kapsam çubuğu dört seviye sunar:

- **Mahallem** — komşuların gönderileri + kurum duyuruları (tam akış, varsayılan)
- **Komşu mahalle** — sınır mahallelerin yalnızca herkese açık yayınları
- **İlçe** / **İl** — iki sekme:
  - **Etkinlikler**: komşu, **işletme** ve kurum etkinlikleri (kontenjan + Katıl)
  - **Kurum paylaşımları**: yalnızca doğrulanmış kurum duyuruları (Resmî kanal kartları)

  Bu alandaki **kullanıcı gönderileri görünmez**; tanımadığın kişilerin içeriği açılmaz.
  İlçe/il görünümünde gönderi yazma kutusu, filtreler ve beğeni/yorum kapalıdır.

Etkinlikler ve duyurular rea alanıyla etiketlenir (mahalle / ilce / il);
etkinlik kartında hangi alana ait olduğu rozetle görünür. Yeni oluşturulan komşu etkinlikleri
mahalle, kurum etkinlik/duyuruları hesabın türüne göre ilce veya il olarak işaretlenir.

### Etkinlikler

`?view=etkinlik` — mahalle içinde **etkinlik paylaşımı**: başlık, **tarih**, **saat**, **konum**
(mahalle içi buluşma noktası), açıklama ve "kimler için". Yayınlanan etkinlik hem Etkinlikler
sayfasında hem **akışta** kart olarak görünür (tarih/saat/yer şeridiyle).

Akışın üstünde solda **Etkinlikler**, sağda **Resmî kanal (duyuru)** kısayolu durur.
Kayıp ilanları akışın kategori filtresinde yaşar (`?view=kayip`).

### Nöbetçi eczane (canlı veri)

`?view=eczane` **gerçek nöbet listesini** gösterir: bugünün ilçe listesi, mahalle rozeti,
çalışma saati, adres, telefon (`tel:`) ve yol tarifi.

- **Kaynak**: [Eczane Adresi](https://eczaneadresi.com) public API'si
  (`/api/public/v1/duty-pharmacies`), veriyi **e-Devlet / TİTCK**'ten alıyor.
  Anahtarsız, CORS açık, **CC BY 4.0** — atıf sayfada görünür.
- **Önbellek**: 15 dakika (localStorage); erişilemezse demo listesine düşer ve
  "canlı liste alınamadı" uyarısı verir.
- **Teyit uyarısı**: nöbet değişebilir; sayfada "gitmeden önce eczaneyi ara" notu var.
- **Gizlilik**: istek kullanıcının tarayıcısından üçüncü tarafa gider (IP görünür).
  Üretimde sunucu tarafı önbellek/proxy tercih edilmeli.

Akışın üstündeki kırmızı şeritten açılır: **bu gece nöbetçi eczane** (adres, mesafe,
20:00–08:00), **7 günlük nöbet listesi** (tarihler çalışma anına göre üretilir) ve
mahalledeki dört eczane. Liste, mahalle içinde kayıtlı adresi olan işletme kaydından
yayınlanır; gece acil ilaç notu ve 112 hatırlatması eşlik eder.

### Taksi durakları

Akışın üstündeki üçüncü şeritten açılır (`?view=taksi`): en yakın durak, araç sayısı,
çalışma saati ve mesafe. Duraklar **işletme kaydıdır** — mahalle içi kayıtlı adres şartı
onlarda da geçerli. Araç çağırma uygulaması değil; bilgi ve uygulama içi mesaj.
Kurumlar sayfasında ayrı bölüm olarak da listelenir.

### Resmî kanal (ayrı, tek yönlü)

Akışın üstündeki şeritten açılır. **Yalnızca doğrulanmış kurumlar** duyuru yayınlar:

| | |
|---|---|
| Kim yazar | Belediye, belediye alt birimleri (İtfaiye, Zabıta, AFAD), muhtarlık, emniyet |
| Ne yazabilir | Su/elektrik/gaz kesintisi, yol çalışması, hava uyarısı, çöp & pazar; ayrıca kayıp kişi, dolandırıcılık |
| Ne yapamaz | Yorum, beğeni, mesaj, komşu listesi, kişiye bildirim |
| Kural | **Şüpheli kişi tarifi yasak**; her duyuruda "acil durumda 112" satırı |

Emniyet hesabı bu kanalın dışına çıkamaz: mahalle akışına gönderi atamaz, kimseye
ulaşamaz. Duyurular bildirim olarak gönderilmez, yalnızca bu sayfada görünür.
Acil duyurular listenin en üstüne sabitlenir ("Acil · sabit" etiketiyle).

### Kurum ↔ mahalle: çoka-çok

Bir mahalle tek belediyeye bağlıdır ama **polis ve itfaiye bölgeleri mahalle
sınırıyla örtüşmez**. Model çoka-çok:

- Kurum, duyurusunu **kapsadığı mahalle listesine** gönderir.
- Bir mahalle **birden fazla kurum** görür. Demoda Caferağa'ya 5 kurum bakıyor:
  belediye, ilçe emniyet, **Caferağa Karakolu** (ikinci polis birimi), itfaiye, AFAD.
- Kurum kartında kapsam yazar: "Kadıköy geneli" ya da "Caferağa, Osmanağa, Rasimpaşa… · 5 mahalle".

### Yetki matrisi

| Hesap | Yayın | Kaldırma yetkisi |
|---|---|---|
| Belediye | Duyuru, etkinlik, reklam | Hizmet & altyapı kategorisindeki sakin gönderisi |
| Emniyet | Yalnızca Resmî kanal | Güvenlik, tehdit, kişisel veri ifşası |
| İtfaiye | Duyuru + acil (sabitleme) | Yok — yalnızca yayınlar |
| İşletme | Profil, etkinlik, günde 1 promosyon | Yok |

**Çıkar çatışması kuralı:** hiçbir kurum kendisini eleştiren gönderiyi kaldıramaz;
talep bağımsız moderatöre (platform veya mahalle gönüllüsü) gider. Bu kural olmadan
uygulama sansür aracı sayılır.

### Kurum hesapları: makam, kişi değil

Her kurum hesabı çok kullanıcılı ve **iki imza** kuralına bağlı: biri hazırlar, biri
onaylar. Yayınlayan / hazırlayan / onaylayan bilgisi **iç kayıtta** tutulur, kamuya
yalnızca "Makam hesabı · 2 imza" etiketi görünür. Personel değişince ya da hesap ele
geçirilince risk azalır.

### İşletme sahipliği ve kayıt şartı

İşletmenin kurucusu **sakin hesabıdır**; işletme paneli bu hesabın içinde açılır. İşletmenin **mahalle sınırı içinde kayıtlı adresi** olmalı (demoda adres ve
"Mahalle içi kayıtlı adres" etiketi görünür — bu, kişi adresinden farklı olarak
kamuya açık işletme bilgisidir). İzinli paylaşım türleri: çalışma saati, kapanış,
nöbetçi eczane ve **günde bir promosyon**. Promosyon sayacı kartta görünür.

---

## Açmak

`index.html` dosyasına çift tıkla.

| Kısayol | Ne yapar |
|---|---|
| `index.html` | Karşılama |
| `index.html?demo=1` | Doğrudan demo hesabı (e-posta ile giriş yapılmış) |
| `?demo=1&view=kayip` \| `etkinlik` \| `resmi` \| `eczane` \| `taksi` \| `esnaf` \| `isletmeler` \| `hood` \| `profile` | Akış içi ekranlar, kanal, eczane, taksi, kurumlar, işletmeler, mahalle, profil |
| `?demo=1&scope=komsu` | Komşu mahalleler akışı |
| `?join=1` | Kayıt akışı — 1. adım |
| `?join=1&step=2` | E-posta adımı |
| `?join=1&step=3` | Davet linki adımı |
| `?join=1&mq=kadikoy` | Mahalle aramasını "kadikoy" ile aç |
| `?reset=1` | Demo durumunu sıfırla |

---

## 5 dakikalık tur

1. **Mahallene katıl** → arama kutusuna `kadikoy` yaz. Kadıköy'ün 21 mahallesi gelir;
   **Caferağa "Açık"**, diğerleri "Sırada". Açık olmayana tıklayınca eşik bilgisi çıkar.
2. **E-posta**: bir adres yaz, "Kod gönder" → demo kodu `482915` → doğrula.
   Bu ekranda senden başka hiçbir bilgi istenmez.
3. **Davet linki**: demo linkini (`?davet=CAFERAGA-7X2&join=1`) yapıştır → aç → mahalleye katıl.
4. **Akış**: `Mahallem` ↔ `Komşu mahalleler` geçişi; komşuda yalnızca yayınlar var.
5. **Etkinlikler**: "Etkinlik ekle" → tarih/saat/konum gir, akışta duyurulur.
6. **Profil**: "Toplanan veriler" kartı — istenmeyenler listesi dahil.

---

## Ürün kuralları → prototipteki karşılığı

| Kural | Nasıl uygulandı |
|---|---|
| Yüksek duygusal/pratik değer önce | Kayıp ve etkinlikler akışın içinde; işletme modülleri kendi sayfalarında |
| Sadece mahalle + e-posta | Kayıt ekranı iki alan; profil "Toplanan veriler" kartı |
| Sakin listesi yok | Komşular dizini kaldırıldı; yalnızca kurumlar listelenir |
| Telefon / adres / daire yok | Hiçbir formda yok; veri modelinde de yok (`No:` içeren alan kalmadı) |
| WhatsApp yok | Uygulamada WhatsApp referansı ve köprüsü yok; bildirim yalnızca e-posta |
| Bina/sokak yok | Mahalle dışında kapsam yok; komşu mahalleler sadece yayın görür |
| Profil fotoğrafı yok | Baş harf avatarı; profilde gerekçesi yazılı |
| İşletme = ücretli hesap | Aylık 349 ₺, reklam + etkinlik hakkı, "Ücretli hesap" etiketi |
| Belediye = ayrı hesap | Kurumsal hesap: duyuru, reklam, etkinlik. Alt birimler (İtfaiye, Zabıta, AFAD) ayrı alt hesap |
| Emniyet = kısıtlı | Yalnızca tek yönlü Resmî kanal; yorum, beğeni, mesaj ve kişi listesi yok |
| Reklam şeffaf | Yalnızca işletme/belediye, "REKLAM" etiketi, hedefleme yok |
| Siyasi yorum yasak | Kural + yazma anında kontrol + moderasyon sayacı (9 kaldırma) |

---

## Türkiye mahalle verisi

`mahalleler.js`: **81 il · 1.010 ilçe · 32.000 mahalle** (396 KB, tembel yüklenir).

- Türkçe karakter duyarsız arama: `caferaga` → Caferağa, `kadikoy` → Kadıköy mahalleleri.
- İl/ilçe adı tam yazılırsa o ilçenin mahalleleri gelir (en kalabalık ilçe önce).
- Veri yalnızca **isim** içerir: koordinat, nüfus, adres kodu, sokak yok.

**Kaynak ve lisans:** [bertugfahriozer/il_ilce_mahalle](https://github.com/bertugfahriozer/il_ilce_mahalle)
(TÜİK/İçişleri derlemesi). Kaynak repoda **lisans belirtilmemiş**. Ticari kullanımdan önce
lisansı doğrula veya resmî kaynaktan (TÜİK / NVİ-UAVT) yeniden üret.
`veri-uret.py` dönüşümü yeniden çalıştırır:

```bash
python veri-uret.py il_ilce_mahalle.json mahalleler.js
```

---

## Dosyalar

```
kapi/
  index.html      iskelet
  data.js         örnek veri (kurgusal kişi/kurum)
  mahalleler.js   81 il / 1.010 ilçe / 32.000 mahalle (tembel yüklenir)
  app.js          durum, görünümler, olaylar (bağımlılıksız)
  styles.css      tasarım sistemi + responsive
  veri-uret.py    veri dönüştürme betiği
```

---

## Bilinçli sınırlar

- Tüm kişi ve kurum verileri **kurgusal**.
- E-posta doğrulaması **simülasyon**: kod ekranda yazıyor, gerçekte gönderilmiyor.
- Mahalle doğrulaması **davet linki**: demoda link tek kullanımlık değil ve kimseye bağlı
  değil; gerçek üründe imzalı, tek kullanımlık, 7 gün geçerli token olmalı.
- Siyasi içerik kontrolü **anahtar kelime** düzeyinde; gerçek üründe moderasyon kuyruğu + itiraz.
- Kurum doğrulaması demoda **etiket**; gerçek üründe kurumsal e-posta domain doğrulaması
  (`@kadikoy.bel.tr` vb.) + yazılı teyit gerekir. Sahte "İtfaiye" hesabı kriz anında en büyük risk.
- Ödeme, e-posta gönderimi ve mesajlaşma altyapısı yok.
- `localStorage` file:// kısıtı olan tarayıcılarda devre dışı kalır, demo yine çalışır.

## Gerçek MVP'ye giderken ilk üç iş

1. **E-posta + onay sunucusu**: tek kullanımlık kod, oturum, komşu onayı daveti ve
   kötüye kullanım limiti. Veri tabanında yalnızca `email_hash`, `mahalle_id`, `onaylar`.
2. **Yoğunluk kapısı**: mahalle 250 onaylı komşuya ulaşmadan açılmaz. Pilot: Caferağa,
   muhtarlık + 3 esnaf üzerinden.
3. **Moderasyon hattı**: siyasi içerik için insan incelemesi, 24 saat SLA, itiraz akışı.
