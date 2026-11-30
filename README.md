# Kapı — mahalle, doğrulanmış

Mahalle ölçekli, adres doğrulamalı komşuluk ağı için **çalışan prototip**.
Build yok, npm yok, sunucu yok: `index.html`'e çift tıkla, açılır.

> `nebenan.de`'nin çekirdeği (doğrulanmış adres + kapalı yerel ağ) alınıp
> Türkiye'ye uyarlandı: birim **mahalle**, ama tek akış değil — **üç halka**
> (mahalle / sokak / bina), **muhtar** ve **esnaf** eksenleri, doğrulama için
> e-Devlet / komşu onayı / muhtar daveti üçlüsü.

![Mahalle akışı](shot-feed.png)

<p>
  <img src="shot-landing.png" width="49%" alt="Karşılama ekranı">
  <img src="shot-mobile.png" width="24%" alt="Mobil görünüm">
  <img src="shot-esnaf.png" width="24%" alt="Mahalle esnafı">
</p>

---

## Açmak

`index.html` dosyasına çift tıkla. Hepsi bu.

| Kısayol | Ne yapar |
|---|---|
| `index.html` | Karşılama ekranı |
| `index.html?demo=1` | Doğrudan doğrulanmış demo hesapla (Merve K., Moda Cad.) |
| `index.html?demo=1&view=items` | Mahalle pazarı |
| `index.html?demo=1&view=esnaf` | Esnaf ve ustalar |
| `index.html?demo=1&view=members` | Komşular + onay kuyruğu |
| `index.html?demo=1&view=hood` | Mahalle: yoğunluk, nabız, muhtar |
| `index.html?demo=1&view=profile` | Profil, mahremiyet, demo kontrolleri |
| `index.html?demo=1&ring=bina` | Akışı tek halkaya indir (`mahalle`, `sokak`, `bina`) |
| `index.html?demo=1&view=join&method=edevlet` | Doğrulama akışı (`edevlet`, `komsu`, `muhtar`) |
| `index.html?reset=1` | Kayıtlı demo durumunu sıfırla |

Durum `localStorage`'da tutulur; "Demoyu sıfırla" ile temizlenir.

---

## 5 dakikalık tur

1. **Karşılama** → *Mahallene katıl*.
2. **Mahalle seçimi**: yalnızca eşiği geçmiş mahalle açık. `Osmanağa` (142/250) ve
   `Rasimpaşa` (61/250) kilitli — tıklayınca "eşiğe ulaşınca açılıyor" der.
3. **Doğrulama**: üç yolu da dene.
   - *e-Devlet belgesi* → "Belge seç (demo)" → 1 saniyelik doğrulama.
   - *İki komşu onayı* → iki komşu seç → "Onay isteği gönder".
   - *Muhtar daveti* → kod hazır: `CAFERAGA-12`.
4. **Akış**: üstteki **halkalar**ı değiştir — `Tüm mahalle` (9 gönderi),
   `Sokağım` (5), `Binam` (3). Sonra bir gönderiyi beğen, "Yardım edebilirim"e
   bas, yorum yaz; **Gönderi** ile yeni bir şey paylaş (kime görüneceğini sen seç).
5. **Komşular**: "Onay bekleyen" kişilerden birini **Onayla** → kişi listeye girer,
   mahalle sayacı `1.284`ten `1.285`e çıkar; `Mahalle` sekmesindeki yoğunluk güncellenir.
6. **Esnaf**: bakkal/fırın profillerinde **Esnaf üyeliği** etiketi = paralı profil;
   ustalar komşu önerisiyle sıralı. Para modeli burada, reklamda değil.
7. **Profil**: *Sokak adresim görünsün*, *Doğrulama akışını gör*, *Demoyu sıfırla*.

---

## Üç halka neden var

Mahalle tek akış olsa, 1.284 kişinin kayıp kedisi ve ampulü arasında kimse
konuşmaz. Bu yüzden kapsam mahalle, **görünürlük halkalı**:

| Halka | Kim görür | Tipik içerik |
|---|---|---|
| Tüm mahalle | 1.284 doğrulanmış komşu | muhtar duyurusu, belediye, etkinlik, kayıp, esnaf |
| Sokağım | 96 komşu (Moda Cad.) | gürültü, otopark, sokak temizliği, kayıp evcil |
| Binam | 18 komşu (Deniz Apt.) | ampul, asansör, komşuya göz kulak olma, ödünç eşya |

Gönderi yazarken halkayı sen seçersin; filtre de aynı üç düğme. Bu, "mahalle
olsun ama gürültü olmasın" derdine verilen cevap.

---

## Hangi tezi gösteriyor

| Üründeki karar | Prototipte karşılığı |
|---|---|
| Doğrulama bir kapı, form değil | Doğrulanmadan mahalle akışı render edilmiyor |
| Mahalle = kapsam | Tek mahalle (Caferağa), 42 sokak, 3.400 hane; başka mahalle eşik altında kapalı |
| Gürültü = churn | Üç halka: mahalle / sokak / bina, hem filtre hem yazma seçeneği |
| Mahremiyet varsayılan | Sokak ve daire kapalı; görünen ad "Merve K." |
| Kurumsal ayak | Muhtar doğrulanmış hesap, belediye duyurusu, dernek üyesi rozeti |
| Para: reklam değil | Esnaf üyeliği (paralı profil) + usta lead'i; akışta reklam yok |
| Yoğunluk = hayatta kalma | `%19 hane` göstergesi ve davet linki her ekranda |
| WhatsApp'ı yenmemek | Mahalle/bina gruplarına köprü; her gönderide "WhatsApp'a aktar" |

---

## Dosyalar

```
kapi/
  index.html    iskelet
  data.js       örnek veri (kurgusal kişi/adres)
  app.js        durum, görünümler, olaylar (bağımlılıksız)
  styles.css    tasarım sistemi + responsive
```

---

## Bilinçli sınırlar

- Tüm veriler **kurgusal**; gerçek kişi, adres, muhtar veya esnaf yok.
- Doğrulama **simülasyon**: e-Devlet belgesi okunmuyor, kod istemci tarafında
  kontrol ediliyor. Gerçek üründe belge QR'ı sunucuda doğrulanmalı.
- 1.284 komşunun 18'i listeleniyor ("Tümünü gör" demoda kapalı).
- Kimlik doğrulama, ödeme, bildirim ve moderasyon yok.
- `localStorage` file:// kısıtı olan tarayıcılarda sessizce devre dışı kalır.

## Gerçek MVP'ye giderken ilk üç iş

1. **Doğrulama sunucusu**: mahalle bazlı davet kodu, e-Devlet belgesi QR
   doğrulaması, telefon OTP. (KVKK: adres = kişisel veri; saklama süresi ve
   aydınlatma metni baştan tasarlanmalı.)
2. **Yoğunluk kapısı**: mahalle 250 doğrulanmış komşuya ulaşmadan akış açılmaz.
   Pilot: Kadıköy'de 1–2 mahalle, muhtarlık ve esnaf üzerinden.
3. **Muhtar ve esnaf onboarding'i**: muhtara doğrulanmış hesap (belge/iletişim
   kontrolü), esnafa ücretsiz profil + isteğe bağlı aylık üyelik.
