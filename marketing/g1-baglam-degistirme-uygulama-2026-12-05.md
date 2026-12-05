# G1 Bağlam Değiştirici Üretime Alındı — 2026-12-05

## Uygulanan

G1 bağlam değiştirme tasarımı üretime alındı. Tek panel üç hesap türünü kapsıyor:

- **Sakin:** ana mahalle (Sahil) ↔ misafir mahalle (Dikilitaş)
- **İşletme yetkilisi:** yetkili olduğu işletmeler (ör. Mahallemiz.net)
- **Kurum yetkilisi:** yetkili olduğu kurumlar (ör. Test Belediyesi)

## Erişim noktaları

- Masaüstü sol menüde aktif bağlam kartı
- Akış başlığındaki bağlam düğmesi
- Mobil menüde “Bağlam: …” maddesi
- Kurum hesabı bandındaki “Bağlam değiştir” düğmesi

## Davranış

- Bağlamlar Kişisel / İşletmelerim / Kurumlarım olarak gruplanır.
- Yalnızca kullanıcının yetkili olduğu bağlamlar listelenir.
- Seçimden önce ortak el değiştirme ekranı açılır:
  - Kaynak → hedef bağlam
  - “Misafir mahalleye geçiliyor / İşletme moduna geçiliyor / Kurum moduna geçiliyor / Ana mahalleye dönülüyor”
  - ilerleme animasyonu
- **Ana mahalle:** akış, paylaşım alanı ve yazma yetkileri açılır.
- **Misafir mahalle:** yalnızca okuma; paylaşım ve yorum kapalı.
- **İşletme:** ilgili işletme yönetim paneli açılır; işletme bağlamı aktif görünür.
- **Kurum:** kurum hesabı moduna geçilir; mevcut kurum duyuru formu ve yetkileri korunur.
- “Ana mahalleme dön” kısayolu da aynı animasyonlu geçişi kullanır.
- Esc / dış tıklama ile panel kapanır.
- Mobilde panel tam genişlik, yatay taşma yok.

## Teknik

- `state.profile.businesses` aktif işletme üyelikleriyle yüklendi.
- `businessRoleLabel`, `businessContexts`, `activeBusinessAccount` eklendi.
- `currentContextInfo`, `contextTriggerHtml`, `openContextSwitcher`, `switchContext` eklendi.
- İşletme bağlamı seçilince `businessPanel` açılıp ilgili işletme yükleniyor.
- Kurum bağlamı mevcut `accountContext` altyapısını kullanıyor.
- Misafir/ana mahalle mevcut `guestMode` altyapısını kullanıyor.
- Yeni CSS: bağlam kartı, G1 panel, el değiştirme ekranı.
- Sürüm: `app.js?v=208`, `styles.css?v=124`.

## Testler

- Masaüstü bağlam paneli açıldı; Kişisel (2), İşletmelerim (1), Kurumlarım (1) grupları listelendi.
- Sakin → misafir mahalle geçişi; geçiş ekranı ve okuma modu doğrulandı.
- Misafir → ana mahalle geçişi; paylaşım alanı geri geldi.
- Ana mahalle → işletme geçişi; Mahallemiz.net paneli açıldı, bağlam kartı işletmeye döndü.
- İşletme → kurum geçişi; Test Belediyesi kurum modu ve duyuru formu açıldı.
- Kurum → ana mahalle geçişi.
- Akış başlığındaki bağlam düğmesi paneli açtı.
- Mobil menüdeki bağlam maddesi paneli açtı.
- Misafir rail’indeki “Ana mahalleme dön” animasyonlu geçişi başlattı.
- Mobil 390 px’te yatay taşma yok; konsol hatası yok.

Görseller:
- `marketing/audit/g1-baglam-secici.png`
- `marketing/audit/g1-baglam-gecis.png`
