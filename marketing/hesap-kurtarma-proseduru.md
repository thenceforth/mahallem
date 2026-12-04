# Hesap Kurtarma ve Çalınan Hesap Prosedürü

## Amaç
Hesabına erişimini kaybeden veya hesabının izinsiz kullanıldığını bildiren kullanıcıya güvenli, kayıtlı ve denetlenebilir bir geri alım süreci işletmek.

## Kanallar
- Genel: `https://mahallemiz.net/hesap-kurtarma`
- Giriş ekranından “Hesap kurtarma talebi oluştur”
- Destek e-postası: `destek@mahallemiz.net`
- Yönetim paneli: **Hesap kurtarma** sekmesi

## Talep alındığında
1. Kullanıcıya talep referansı verilir (`KR-XXXXXXXX`).
2. Kayıtlı ve iletişim e-postasına bilgilendirme gider.
3. `destek@mahallemiz.net` adresine inceleme e-postası düşer.
4. Talep otomatik olarak hesabı kilitlemez; yanlış taleplerle hedef almayı önlemek için önce inceleme yapılır.

## Kimlik doğrulama kontrol listesi
- Kayıtlı e-posta hesabına erişim gösterilebiliyor mu?
- MH numarası, görünen ad, mahalle ve hesap geçmişi eşleşiyor mu?
- Son giriş cihazları ve zamanları makul mü?
- Google ile giriş kullanılıyorsa Google hesabı geri alınmış mı?
- Talep eden kişiyle iletişim e-postası üzerinden teyit alındı mı?

Kimlik belgesi fotoğrafı, parola veya doğrulama kodu istenmez.

## İşlem adımları
1. Talebi **İnceleniyor** durumuna al.
2. Şüpheli erişim varsa **Hesabı dondur** (30 gün).
3. **Oturumları kapat** ile tüm cihaz oturumlarını ve yenileme token’larını iptal et.
4. Gerekirse **2FA sıfırla**.
5. Kullanıcıya kayıtlı e-posta üzerinden güvenli giriş bağlantısı gönder.
6. Yeni parola ve 2FA kurulumunu kullanıcıya yaptır.
7. **Dondurmayı kaldır** ve talebi **Çözüldü** olarak işaretle.
8. Yönetici notuna yapılan işlemleri ve zamanı yaz.

## Kötüye kullanım ve itiraz
- Aynı IP’den saatte en fazla 3 talep kabul edilir.
- Talep sahibi hesap sahibi olduğunu kanıtlayamazsa talep reddedilir.
- Reddedilen talepler `Reddedildi` olarak saklanır; kullanıcı destek üzerinden itiraz edebilir.
- Tüm yönetici işlemleri kayıt altındadır.

## SLA
- İlk inceleme: 24 saat
- Yanıt: en geç 48 saat
- Acil çalınma bildirimlerinde oturumların kapatılması: doğrulama sonrası aynı gün

## Veri ve gizlilik
- Talep formunda kayıtlı e-posta, iletişim e-postası, MH no, görünen ad, mahalle, açıklama ve IP işlenir.
- Veriler yalnızca hesap güvenliği ve yasal yükümlülükler için kullanılır.
- Çözülmüş talepler destek kayıtları için sınırlı süre saklanır; kişisel veri minimizasyonu uygulanır.
