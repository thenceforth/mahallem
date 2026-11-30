# Kapı — mahalle, doğrulanmış

Mahalle ölçekli, adres doğrulamalı komşuluk ağı için **çalışan prototip**.
Build yok, npm yok, sunucu yok: `index.html`'e çift tıkla, açılır.

![Kapı — karşılama](shot-landing.png)

<p>
  <img src="shot-afet.png" width="32%" alt="Afet panosu">
  <img src="shot-aile.png" width="32%" alt="Çocuk ve aile etkinlikleri">
  <img src="shot-esnaf.png" width="32%" alt="Esnaf ve kurum hesapları">
</p>

---

## Ne değişti (v3)

| Önce | Şimdi |
|---|---|
| Halkalar: mahalle / sokak / bina | **Sadece mahalle** + **komşu mahalleler**. Sokak, bina, daire yok. |
| 4 modül ara sekmede | **Afet, Kayıp, Aile, Ödünç** ana navigasyonda, kendi ekranlarıyla |
| Tek hesap türü | **Sakin (ücretsiz) · İşletme (ücretli) · Belediye (kurumsal)** |
| Profil fotoğrafı yok deniyordu | **Hiç yok** — herkes baş harfleriyle, kural olarak yazılı |
| — | **Siyasi içerik yasağı**: kural, yazma anında kontrol, moderasyon sayacı |
| — | **Türkiye'nin 32.000 mahallesi** uygulama içinde, aranabilir |

---

## Açmak

`index.html` dosyasına çift tıkla. Hepsi bu.

| Kısayol | Ne yapar |
|---|---|
| `index.html` | Karşılama |
| `index.html?demo=1` | Doğrudan doğrulanmış demo hesabı |
| `?demo=1&view=afet` \| `kayip` \| `aile` \| `odunc` | Dört dayanışma modülü |
| `?demo=1&view=members` \| `esnaf` \| `hood` \| `profile` | Komşular, hesaplar, mahalle, profil |
| `?demo=1&scope=komsu` | Komşu mahalleler akışı |
| `?join=1` | Katılma akışı (mahalle arama) |
| `?join=1&mq=kadikoy` | Aramayı "kadikoy" ile aç (Türkçe karakter duyarsız) |
| `?view=join&method=edevlet` \| `komsu` \| `muhtar` | Doğrulama adımı |
| `?reset=1` | Demo durumunu sıfırla |

---

## 5 dakikalık tur

1. **Mahallene katıl** → arama kutusuna `kadikoy` yaz. Kadıköy'ün 21 mahallesi gelir,
   **Caferağa "Açık"**, diğerleri "Sırada". Açık olmayana tıklayınca eşik bilgisi çıkar.
2. **Doğrula**: e-Devlet belgesi (simülasyon), iki komşu onayı ya da muhtar kodu `CAFERAGA-12`.
3. **Akış**: `Mahallem` ↔ `Komşu mahalleler` arasında geç. Komşu mahallelerde yalnızca
   herkese açık yayınlar var; sohbet ve komşu listeleri mahalle dışına çıkmıyor.
4. **Afet**: "Güvendeyim"e bas, sayaç artar. Toplanma alanları, acil ihtiyaç panosu (+1), afet ekibi.
5. **Kayıp**: ilanlarda "Gördüm"e bas; Osmanağa'dan gelen ilan komşu mahalle etiketiyle görünür.
6. **Aile**: etkinliğe "Katıl" → kontenjan dolar, dolduysa buton kapanır.
7. **Ödünç**: "Ödünç iste" → eşya sana ayrılır; iade puanı ve ödünç sayısı görünür.
8. **Esnaf**: üç hesap planı, ücretli işletme profilleri, belediye hesabı.
9. **Mahalle**: moderasyon sayaçları (9 siyasi içerik kaldırıldı), gizlilik maddeleri, muhtar, kural listesi.

---

## Ürün kuralları → prototipteki karşılığı

| Kural | Nasıl uygulandı |
|---|---|
| Yüksek duygusal/pratik değer önce | Afet, Kayıp, Aile, Ödünç ana menüde; akışta kategori olarak da var |
| Bina/sokak yok | Adres yalnızca mahalle düzeyinde; doğrulamada sokak/daire istenmez |
| Yalnızca kendi + komşu mahalle | `Mahallem` / `Komşu mahalleler`; komşuda sadece yayınlar, komşu listesi kapalı |
| Profil fotoğrafı yok | Her yerde baş harf avatarı; profilde gerekçesi yazılı |
| İşletme = ücretli hesap | "Ücretli hesap" etiketi, aylık 349 ₺ planı, reklam ve etkinlik hakkı |
| Belediye = ayrı hesap | Kurumsal hesap; duyuru, reklam, etkinlik, mahalle raporu |
| Reklam şeffaf | Yalnızca işletme/belediye; gönderide "REKLAM" etiketi; akışta hedefleme yok |
| Siyasi yorum yasak | Kural metni + yazma anında anahtar kelime kontrolü + moderasyon sayacı |
| Gizlilik | Telefon onay sonrası, reklam kişiselleştirme yok, adres düzeyi mahalle |

---

## Türkiye mahalle verisi

`mahalleler.js` içinde **81 il, 1.010 ilçe, 32.000 mahalle** var (396 KB, tembel yüklenir —
ana sayfa yüklenirken indirilmez, yalnızca mahalle arama ekranı açılınca gelir).

- Arama Türkçe karakter duyarsız: `caferaga` → Caferağa, `kadikoy` → Kadıköy mahalleleri.
- İl veya ilçe adı tam yazılırsa o ilçenin mahalleleri listelenir (en kalabalık ilçe önce).
- Veri yalnızca **isim** içerir: koordinat, nüfus, adres kodu, sokak yok.

**Kaynak ve lisans:** [bertugfahriozer/il_ilce_mahalle](https://github.com/bertugfahriozer/il_ilce_mahalle)
(TÜİK/İçişleri derlemesi). Kaynak repoda **lisans belirtilmemiş**; yalnızca resmî idari yer
adları listesi. Ticari kullanımdan önce lisansı doğrula ya da resmî kaynaktan (TÜİK / NVİ
adres verisi, UAVT) yeniden üret. `veri-uret.py` dönüşümü yeniden çalıştırır:

```bash
python veri-uret.py il_ilce_mahalle.json mahalleler.js
```

---

## Dosyalar

```
kapi/
  index.html      iskelet
  data.js         örnek veri (kurgusal kişi/adres)
  mahalleler.js   81 il / 1.010 ilçe / 32.000 mahalle (tembel yüklenir)
  app.js          durum, görünümler, olaylar (bağımlılıksız)
  styles.css      tasarım sistemi + responsive
  veri-uret.py    veri dönüştürme betiği
```

---

## Bilinçli sınırlar

- Tüm kişi, adres ve kurum verileri **kurgusal**.
- Doğrulama **simülasyon**: e-Devlet belgesi okunmuyor, kod istemci tarafında kontrol ediliyor.
- Siyasi içerik kontrolü **anahtar kelime** düzeyinde; gerçek üründe moderasyon kuyruğu + itiraz gerekir.
- Ödeme, bildirim, mesajlaşma ve gerçek reklam altyapısı yok.
- `localStorage` file:// kısıtı olan tarayıcılarda devre dışı kalır, demo yine çalışır.

## Gerçek MVP'ye giderken ilk üç iş

1. **Doğrulama sunucusu**: e-Devlet belgesi QR doğrulaması, telefon OTP, muhtar davet kodu.
   KVKK: adres mahalle düzeyinde bile kişisel veri — saklama süresi ve aydınlatma baştan.
2. **Yoğunluk kapısı**: mahalle 250 doğrulanmış komşuya ulaşmadan açılmaz. Pilot: Kadıköy'de
   1 mahalle, muhtarlık + 3 esnaf üzerinden.
3. **Moderasyon hattı**: siyasi içerik için insan incelemesi, 24 saat SLA, itiraz akışı;
   olmadan mahalle ölçeğinde topluluk yönetilemez.
