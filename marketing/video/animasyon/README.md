# Mahallemiz — “Mahalle, yeniden komşuluk.”

6 sahnelik sinematik mahalle animasyonu.

## Teknik

- **Süre:** 1:45
- **Çözünürlük:** 1920×1080
- **Kare hızı:** 24 fps
- **Video:** H.264
- **Ses:** AAC stereo, Türkçe anlatım + sentetik sinematik müzik/SFX
- **Anlatım sesi:** `tr-TR-AhmetNeural` (edge-tts)

## Sahneler

| # | Süre | Sahne | Anlatım |
|---|---|---|---|
| 01 | 22.9 sn | Kayıp anahtar | Kapıda anahtarını arayan sakin; komşusu anahtarı bulur, mahalle duvarında paylaşır; bildirim ve gülümseme. |
| 02 | 14.5 sn | Sıcak simit | Mahalle fırını taze simidi paylaşır; komşuların telefonlarına bildirim düşer. |
| 03 | 16.2 sn | Mahalle buluşması | Parkta etkinlik başlar; evde sıkılan sakin bildirimi görür ve parka gider. |
| 04 | 10.9 sn | Resmî uyarı | Belediye resmî uyarı bandı paylaşır; mahalle aynı anda haberdar olur. |
| 05 | 9.6 sn | Muhtardan haber | Yaşlı muhtar duyuru yayınlar; sakinlerin telefonlarına bildirim düşer. |
| 06 | 18.4 sn | Gece sesleri | Gece polis ışıkları; penceredeki sakin tedirgindir. Gelen bildirim rutin güvenlik denetimini açıklar. |
| — | 13.4 sn | Kapanış | Logo, “Mahalle, yeniden komşuluk.” mesajı ve mahallemiz.net. |

## Dosyalar

- `../mahallemiz-animasyon.mp4` — ana video
- `../mahallemiz-animasyon-kapak.jpg` — 1920×1080 kapak
- `../mahallemiz-animasyon.srt` — Türkçe altyazı
- `build_cinematic.py` — sahne/animasyon/ses üretim motoru
- `audio/` — anlatım klipleri ve süre meta verisi

## Yeniden üretim

```bash
python build_cinematic.py --stills   # sahne durakları
python build_cinematic.py            # videoyu üret
```

`edge-tts`, `Pillow`, `numpy`, `imageio-ffmpeg` gerekir. Ses klipleri `audio/` içinde hazır tutulur.

## Not

Bu video tanıtım amaçlı kurgusal bir mahalle hikâyesidir. Duyurular, belediye/muhtar gönderileri ve polis bildirimi temsilîdir; gerçek bir olay veya resmî açıklama değildir.
