# Landing Sloganları Geri Getirildi — 2026-12-05

## Bulgu

Kullanıcının “anahtar/kayıp kedi” diye hatırladığı sloganlar landing sayfasındaki `LANDING_POPUPS` Q&A baloncuklarıydı. İçerikler silinmemişti; ancak `styles.css` içindeki şu kural onları görünmez yapıyordu:

```css
.landing-live-popups, .landing-bubble-layer { display: none !important; }
```

Bu kural, baloncukların içeriği kapatmasını engellemek için eklenmişti. Bu yüzden içerik kodda duruyor ama ekranda görünmüyordu.

## Düzeltme

Sloganlar, landing sayfasına kalıcı bir **“Mahalle duvarı — Mahallemizde neler var?”** bölümü olarak geri getirildi:

1. Anahtarlarınızı mı kaybettiniz?
2. Türkiye ve Dünya gündeminden sıkıldınız mı?
3. Kediniz evden mi kaçtı?
4. Dün gece evinizin sokağında bir olay mı oldu?
5. Mahallenizde terzi varmış ama senin haberin mi yoktu?
6. Ya da çevrenizdeki etkinliklerden haberiniz mi yok?
7. Belki de bir dans gösterisini mahallenin meydanında sergilemek istiyorsunuz?
8. Mahallenizde ne var?

Her soru, cevabıyla birlikte kart olarak gösteriliyor. Böylece içerik kaybolmuyor ve sayfa üzerinde metinleri kapatmıyor.

## Sürüm

- `app.js?v=215`
- `styles.css?v=132`

Görsel: `marketing/audit/sloganlar-geri-geldi.png`
