# Kapı — komşuluk, doğrulanmış

Bina ölçekli, adres doğrulamalı komşuluk ağı için **çalışan prototip**.
Tek dosya bağımlılığı yok: build yok, npm yok, sunucu yok.

> `nebenan.de`'nin çekirdeği (doğrulanmış adres + kapalı mahalle ağı) alınmış,
> Türkiye'ye uyarlanmış: **mahalle değil apartman**, WhatsApp'ı yenmek yerine
> üstüne binmek, e-Devlet/komşu onayı/yönetici daveti üçlüsüyle doğrulama.

![Kapı — bina akışı](shot-feed.png)

<p>
  <img src="shot-landing.png" width="49%" alt="Karşılama ekranı">
  <img src="shot-mobile.png" width="24%" alt="Mobil görünüm">
</p>


---

## Açmak

`index.html` dosyasına çift tıkla. Hepsi bu.

| Kısayol | Ne yapar |
|---|---|
| `index.html` | Karşılama ekranı |
| `index.html?demo=1` | Doğrudan doğrulanmış demo hesapla (Merve K., Daire 5) |
| `index.html?demo=1&view=items` | Eşya devri |
| `index.html?demo=1&view=pros` | Ustalar |
| `index.html?demo=1&view=members` | Sakinler + onay kuyruğu |
| `index.html?demo=1&view=building` | Aidat, yoğunluk, kurallar |
| `index.html?demo=1&view=profile` | Profil, mahremiyet, demo kontrolleri |
| `index.html?demo=1&view=join&method=edevlet` | Doğrulama akışı (yöntem: `edevlet`, `komsu`, `yonetici`) |
| `index.html?reset=1` | Kayıtlı demo durumunu sıfırla |

Durum `localStorage`'da tutulur; "Demoyu sıfırla" ile temizlenir.

---

## 5 dakikalık tur (neyi denemeli)

1. **Karşılama** → *Binana katıl*.
2. **Bina seçimi**: yalnızca eşiği geçmiş bina açık. `Palmiye` ve `Çınar`a
   tıklayınca "6/12 komşu, eşiğe ulaşınca açılıyor" der — bu bilinçli bir ürün
   kararı, hata değil.
3. **Doğrulama**: üç yolu da dene.
   - *e-Devlet belgesi* → "Belge seç (demo)" → 1 saniyelik doğrulama.
   - *İki komşu onayı* → iki komşu seç → "Onay isteği gönder".
   - *Yönetici daveti* → kod hazır: `DENIZ-5`.
4. **Akış**: bir gönderiyi beğen, "Yardım edebilirim"e bas, yoruma tıkla ve yorum
   yaz, sağ üstten **Gönderi** ile yeni bir şey paylaş.
5. **Sakinler**: "Onay bekleyen" kişilerden birini **Onayla** → kişi listeye girer,
   sağdaki yoğunluk `18/24`ten `19/24`e çıkar; `Bina` sekmesinde aidat ve
   doğrulama dağılımı güncellenir.
6. **Profil**: *Daire numaram görünsün* switch'i, *Doğrulama akışını gör*,
   *Demoyu sıfırla*.

---

## Hangi tezi gösteriyor

| Üründeki karar | Prototipte karşılığı |
|---|---|
| Doğrulama bir kapı, form değil | Doğrulanmadan akış render edilmiyor |
| Mahalle değil bina | Tüm içerik tek binaya kilitli; bina eşiği (12 komşu) altında açılmıyor |
| Yoğunluk = hayatta kalma | Her ekranda `18/24` sayacı ve davet linki |
| Mahremiyet varsayılan | Daire ve sokak kapalı; görünen ad "Merve K." |
| WhatsApp'ı yenmemek | Sağ sütunda "WhatsApp köprüsü" ve her gönderide "WhatsApp'a aktar" |
| Para: reklam değil, işlem | Aidat ödemesi, usta lead'leri, eşya devri — reklam yok |
| Moderasyon maliyeti gerçek | Kurallar ekranı + onay kuyruğu (yönetici/komşu filtresi) |

---

## Dosyalar

```
kapi/
  index.html    iskelet
  data.js       örnek veri (kurgusal kişi/adres)
  app.js        durum, görünümler, olaylar (~700 satır, bağımlılıksız)
  styles.css    tasarım sistemi + responsive
```

---

## Bilinçli sınırlar

- Tüm veriler **kurgusal**; gerçek kişi, adres veya telefon yok.
- Doğrulama **simülasyon**: e-Devlet belgesi okunmuyor, kod istemci tarafında
  kontrol ediliyor. Gerçek üründe belge QR'ı sunucuda doğrulanmalı.
- Kimlik doğrulama, ödeme, bildirim ve moderasyon yok.
- `localStorage` file:// kısıtı olan tarayıcılarda sessizce devre dışı kalır;
  uygulama yine çalışır, sadece yenilemede sıfırlanır.

## Gerçek MVP'ye giderken ilk üç iş

1. **Davet + doğrulama sunucusu**: bina bazlı davet kodu, e-Devlet belgesi QR
   doğrulaması, telefon OTP. (KVKK: adres = kişisel veri; saklama süresi ve
   aydınlatma metni baştan tasarlanmalı.)
2. **Yoğunluk kapısı**: bir bina 12 doğrulanmış sakine ulaşmadan akış açılmaz.
   Pilot: Kadıköy'de 20–30 bina, kapıcı/yönetici üzerinden.
3. **WhatsApp Cloud API köprüsü**: bildirimleri gruba özet olarak düşür; uygulama
   içi sohbet yazma, WhatsApp'a devret.
