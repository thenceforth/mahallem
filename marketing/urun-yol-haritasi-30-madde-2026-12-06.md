# Mahallemiz Ürün Yol Haritası — 30 Madde

Bu dosya Claude ve DSH'nin ortak takip listesidir. Her madde tamamlandığında commit,
deploy ve WORKLOG kaydı yapılır.

## İlk parti — yayınlandı (6 Aralık 2026)

- [x] 1. Veli panelinde yoklama kaldırıldı; sekme **Sınıf listesi** oldu.
- [x] 2. Akış boş durumu yönlendirici hale getirildi: ilk paylaşım ve WhatsApp daveti.
- [x] 4. Mobil alt gezinme 5 öğeye indirildi: **Akış · Mahalle · Yaz · Mesaj · Ben**.
- [x] 10. Akış üstüne **Bugün mahallende** kartı eklendi.
- [x] 3. Okunabilirlik: küçük yazılar büyütüldü, bağlam paneli düzeltildi, koyu tema ve büyük yazı modu eklendi.

## Sıradaki partiler

### Parti 2 — büyüme ve güven
- [x] 9. Haftalık özet e-postası/bildirimi (worker cron + digest tercihleri mevcut)
- [x] 15. Şikâyet takibi (belediyeye talep gönderme, taleplerim, gelen talepler, durum/not güncelleme)
- [x] 8. Aidat tablosu renkli durumlar (ödendi / bekliyor / yaklaşıyor / geciken) + mobil kart görünümü
- [x] 7. Yükleme iskeletleri (akış ve profil)
- [x] 28. Gizlilik merkezi (veri kategorileri, JSON veri indirme, hesap ayarları bağlantısı)
- [x] 29. Şeffaflık / moderasyon sayfası
- [x] 30. Admin moderasyon kuyruğu (şikâyetler + otomatik engeller + filtre kelimeleri mevcut)

### Parti 3 — profil ve içerik
- [x] 6. Profil özet + Paylaşımlarım / Yorumlarım sekmeleri
- [x] 5. Rol renkleri ve rozetleri (belediye / muhtar / işletme / sakin)
- [x] 11. Nöbetçi eczane (işletmeler bölümünde canlı TİTCK/e-Devlet API; ilçe ve yakınımdaki nöbetçi eczaneler)
- [x] 12. Kayıp/yardım ilanını “Bulundu” olarak kapatma
- [x] 13. Yardım talebi + gönüllü akışı (yardım ilanında gönüllü sayısı, teklif verme/geri alma)
- [x] 14. Anket sonuçlarını resmî rapor olarak yayınlama (yazdırılabilir /anket-rapor sayfası)

### Parti 4 — kurum ve belediye
- [x] 16. Kurum panosu (görüntülenme/yorum/etkileşim ve en çok görüntülenen paylaşımlar)
- [x] 17. Duyuru şablonları ve zamanlama (5 hazır şablon, yayın zamanı; zamanı gelince listede görünür)
- [x] 18. Muhtar için basit mod (hızlı işlemler + ayrıntılı ekranları gizleme)
- [x] 19. Resmî duyuruda “okundu/anladım” (okundu sayısı + işaretleme)

### Parti 5 — işletme ve gelir
- [x] 20. Randevu modülü (işletme saat açar, /randevu sayfasından randevu alınır)
- [x] 21. Sadakat/kampanya modülü (işletme kampanya/promosyon yönetimi mevcut)
- [x] 22. İşletme kısa link + QR (adresin.mahallemiz.net, kopyala ve QR indir)
- [x] 23. Ücretli plan altyapısı (plan tablosu, abonelik, kullanım özeti; tüm modüller şimdilik ücretsiz)

### Parti 6 — site / veli / görsel
- [x] 24. Aidat hatırlatma ve toplu bildirim (mevcut site_dues_remind + “Bekleyenlere hatırlatma gönder”)
- [x] 25. Yıllık kasa raporu (aylık gelir/gider/net tablo, yazdır/PDF)
- [x] 26. Genel kurul/toplantı modülü (toplantı/etkinlik, genel kurul türü, RSVP ve karar kayıtları)
- [x] 27. Veli görüşmesi takvim görünümü (gün gün saat blokları mevcut)
- [x] 1. (landing) Canlı aktivite ve gerçek sayaçlar (kayıtlı komşu, mahalle, son 24 saat paylaşım/yorum)
- [x] 4. Koyu tema + büyük yazı modu
- [x] 5. (landing) gerçek kayıtlı komşu/mahalle/paylaşım sayacı eklendi (ilk 100 hedefi için hazır)

## Kural

Her partide: değişiklik → sözdizimi testi → commit/push → deploy → canlı kontrol → WORKLOG.
