# Gönderim Listesi Notları

## Doğrulanmış liste

`mahallemiz-gonderim-listesi.csv` yalnızca resmî kaynaklardan doğrulanmış adresleri içerir.

- Türkiye Belediyeler Birliği: **tüm belediyelere dağıtım için çatı kurum**
- Türkiye Muhtarlar Federasyonu: **tüm muhtarlara dağıtım için çatı kurum**
- Webrazzi, ShiftDelete, Webtekno, Tamindir, MediaCat: basın
- Marketing Türkiye: basın/pazarlama

Bu adresler daha önce bilgilendirildi. Marketing Türkiye henüz gönderilmedi.

## Neden 1.389 belediye + 51.983 muhtar tek tek yok?

- Tüm belediyelerin ve muhtarların merkezi, doğrulanmış e-posta listesi yayımlanmıyor.
- Adresleri tahmin etmek veya sitelerden kazımak güvenilir değil; yanlış/kişisel adreslere gönderim riski var.
- TBB ve Muhtarlar Federasyonu, üyelerine dağıtım için resmî kanal.

## Yeni adres ekleme

`mahallemiz-gonderim-listesi-taslak.csv` şablonunu kullan. Her satırda:

- `email`: doğrulanmış adres
- `kurum`: resmî ad
- `kaynak`: adresin alındığı resmî sayfa
- `izin_dayanagi`: izin/iletişim dayanağı
- `gonderim_durumu`: `bekliyor` / `gönderildi`

Liste tamamlandığında toplu kampanya öncesi kontrol edilir; yalnızca doğrulanmış ve uygun adreslere gönderim yapılır.
