/* Kapı — örnek veri. Hepsi kurgusaldır, gerçek kişi/adres içermez. */
window.KAPI_DATA = {
  neighborhood: { name: 'Caferağa Mahallesi', district: 'Kadıköy', city: 'İstanbul' },

  buildings: [
    { id: 'deniz',   name: 'Deniz Apartmanı',   street: 'Moda Cad. No:12',   units: 24, verified: 18, open: true,  note: 'Pilot bina' },
    { id: 'palmiye', name: 'Palmiye Apartmanı', street: 'Moda Cad. No:14',   units: 16, verified: 6,  open: false, threshold: 12 },
    { id: 'cinar',   name: 'Çınar Apartmanı',   street: 'Şair Nefi Sk. No:7', units: 12, verified: 3,  open: false, threshold: 12 }
  ],

  methods: { 'e-Devlet': 9, 'Komşu onayı': 6, 'Yönetici daveti': 3 },

  dues: { month: 'Kasım 2026', amount: 1250, paid: 21, total: 24 },

  rules: [
    'Gerçek isimle, tek hesap. Doğrulama olmadan akış görünmez.',
    'Daire ve sokak bilgisi varsayılan olarak gizlidir; sen açarsın.',
    'Reklam yok, takipçi sayısı yok, algoritma yok. Akış kronolojik.',
    'Şikâyet 24 saat içinde incelenir; tekrar eden ihlalde bina erişimi kapanır.'
  ],

  members: [
    { name: 'Ayşe Demir',    display: 'Ayşe D.',    daire: '3',  method: 'Komşu onayı',     role: 'Yönetici', since: 'Oca 2025' },
    { name: 'Merve Kaya',    display: 'Merve K.',   daire: '5',  method: 'e-Devlet',        role: '',         since: 'Mar 2025' },
    { name: 'İbrahim Yılmaz',display: 'İbrahim Y.', daire: '',   method: 'Yönetici daveti', role: 'Kapıcı',   since: 'Oca 2025' },
    { name: 'Elif Şahin',    display: 'Elif Ş.',    daire: '6',  method: 'e-Devlet',        role: '',         since: 'Şub 2025' },
    { name: 'Burak Aydın',   display: 'Burak A.',   daire: '1',  method: 'Komşu onayı',     role: 'Bina sakini', since: 'Nis 2025' },
    { name: 'Selin Korkmaz', display: 'Selin K.',   daire: '4',  method: 'e-Devlet',        role: '',         since: 'May 2025' },
    { name: 'Emre Doğan',    display: 'Emre D.',    daire: '2',  method: 'e-Devlet',        role: '',         since: 'Şub 2025' },
    { name: 'Zeynep Arslan', display: 'Zeynep A.',  daire: '6',  method: 'Komşu onayı',     role: '',         since: 'Haz 2025' },
    { name: 'Hakan Çelik',   display: 'Hakan Ç.',   daire: '1',  method: 'Yönetici daveti', role: '',         since: 'Mar 2025' },
    { name: 'Derya Yıldız',  display: 'Derya Y.',   daire: '3',  method: 'e-Devlet',        role: '',         since: 'Tem 2025' },
    { name: 'Mert Koç',      display: 'Mert K.',    daire: '4',  method: 'Komşu onayı',     role: '',         since: 'Ağu 2025' },
    { name: 'Gizem Aksoy',   display: 'Gizem A.',   daire: '2',  method: 'e-Devlet',        role: '',         since: 'Eyl 2025' },
    { name: 'Onur Polat',    display: 'Onur P.',    daire: '5',  method: 'e-Devlet',        role: '',         since: 'Eki 2025' },
    { name: 'Nazlı Erdem',   display: 'Nazlı E.',   daire: '6',  method: 'Komşu onayı',     role: '',         since: 'Nis 2025' },
    { name: 'Kerem Şimşek',  display: 'Kerem Ş.',   daire: '1',  method: 'e-Devlet',        role: '',         since: 'Kas 2025' },
    { name: 'Sude Barut',    display: 'Sude B.',    daire: '3',  method: 'Yönetici daveti', role: '',         since: 'Ara 2025' },
    { name: 'Barış Tunç',    display: 'Barış T.',   daire: '4',  method: 'Komşu onayı',     role: '',         since: 'Oca 2026' },
    { name: 'Melis Ünsal',   display: 'Melis Ü.',   daire: '2',  method: 'e-Devlet',        role: '',         since: 'Şub 2026' }
  ],

  approvals: [
    { id: 'a1', name: 'Can Toprak', daire: '8',  method: 'Komşu onayı', vouched: 'Elif Ş.', when: '2 saat önce',
      note: 'Geçen hafta taşındı. 8 numarada oturuyor, Elif Ş. tanıyor.' },
    { id: 'a2', name: 'İrem Sarı',  daire: '12', method: 'e-Devlet',    vouched: '—',       when: '5 saat önce',
      note: 'e-Devlet belgesini yükledi, komşu onayı bekliyor.' }
  ],

  posts: [
    {
      id: 'p1', cat: 'duyuru', author: 'Ayşe D.', daire: '3', role: 'Yönetici', time: '2 saat önce',
      likes: 12, helps: 0, liked: false, helped: false,
      text: 'Yarın 10:00–14:00 arası İSKİ çalışması var, bina genelinde su kesilecek. Depolarınızı doldurun, bodrumdaki vanayı açık bırakmayın.',
      comments: [
        { author: 'Mert K.',  text: 'Sağ ol Ayşe Hanım, depoyu doldurdum.' },
        { author: 'Hakan Ç.', text: 'Bodrumdaki vana açık kalsın mı?' },
        { author: 'Ayşe D.',  text: 'Kapalı olsun, geçen sefer su bastı.' }
      ]
    },
    {
      id: 'p2', cat: 'yardim', author: 'Nazlı E.', daire: '6', role: '', time: '3 saat önce',
      likes: 24, helps: 11, liked: false, helped: false,
      text: 'Annem 3. katta tek başına yaşıyor, bu hafta şehir dışındayım. Kapısını bir ara tıklatıp hâlini sorabilecek biri var mı? Zil çalışmıyor, tıklatmak gerekiyor.',
      comments: [
        { author: 'Derya Y.',  text: 'Ben bugün uğrarım, merak etme.' },
        { author: 'Onur P.',   text: 'Yarın sabah ben de bakabilirim.' },
        { author: 'Kerem Ş.',  text: '3. katın zili iki haftadır bozuk, yöneticiye de yazmıştım.' }
      ]
    },
    {
      id: 'p3', cat: 'kayip', author: 'Zeynep A.', daire: '6', role: '', time: '4 saat önce',
      likes: 21, helps: 0, liked: false, helped: false,
      text: 'Fıstık dün akşamdan beri görünmüyor. Gri tekir, boynunda kırmızı tasma var. Bodruma ve otoparka bakan oldu mu?',
      comments: [
        { author: 'Kerem Ş.', text: 'Otoparkta gördüm gibi, aşağı inip bakıyorum.' }
      ]
    },
    {
      id: 'p4', cat: 'soru', author: 'Selin K.', daire: '4', role: '', time: '5 saat önce',
      likes: 3, helps: 2, liked: false, helped: false,
      text: 'Anahtarı içeride bıraktım, çilingir lazım. Güvenilir biri var mı? Kapıcı İbrahim Bey bugün şehir dışında.',
      comments: [
        { author: 'Elif Ş.',   text: "Mehmet Usta'yı üç yıldır kullanıyoruz, 20 dakikada geldi." },
        { author: 'Burak A.',  text: 'Ben de geçen ay çağırdım, işini bilir.' },
        { author: 'Ayşe D.',   text: 'İbrahim Bey akşam dönüyor, acelesi yoksa onu bekleyebilirsin.' }
      ]
    },
    {
      id: 'p5', cat: 'etkinlik', author: 'Derya Y.', daire: '3', role: '', time: 'Dün',
      likes: 18, helps: 9, liked: false, helped: false,
      text: "Cumartesi 10:00'da bahçede kahvaltı yapıyoruz. Bir tabak bir şey getiren gelsin, çay ve soba bizden.",
      comments: [
        { author: 'Selin K.', text: 'Börek benden.' },
        { author: 'Mert K.',  text: 'Katılırım, kaç kişi olduk?' }
      ]
    },
    {
      id: 'p6', cat: 'ariza', author: 'Hakan Ç.', daire: '1', role: '', time: 'Dün',
      likes: 6, helps: 4, liked: false, helped: false,
      text: '4. kat merdiven boşluğundaki ampul yine patladı. Yedek ampulü olan var mı? Akşam değiştirebilirim.',
      comments: [
        { author: 'Mert K.', text: 'Bende iki tane var, akşam bırakırım.' }
      ]
    },
    {
      id: 'p7', cat: 'esya', author: 'Emre D.', daire: '2', role: '', time: 'Dün',
      likes: 7, helps: 5, liked: false, helped: false,
      text: 'Kısa süreli matkap lazımsa bende var. Daire 2, akşam 19:00 sonrası. Ucuyla birlikte veriyorum.',
      comments: [
        { author: 'Melis Ü.', text: 'Cumartesi alabilir miyim?' }
      ]
    }
  ],

  items: [
    { id: 'i1', title: 'Bebek arabası', type: 'Ücretsiz', emoji: '👶', tint: '#F3EFE5',
      owner: 'Selin K.', daire: '4', time: '2 saat önce',
      note: 'İki yıl kullandık, temiz. İhtiyacı olan komşuya, geri istemiyorum.' },
    { id: 'i2', title: 'Matkap + uç seti', type: 'Ödünç', emoji: '🔧', tint: '#EAEFF4',
      owner: 'Emre D.', daire: '2', time: '4 saat önce',
      note: 'Hafta sonu alabilirsiniz, pazartesi geri bırakın yeter.' },
    { id: 'i3', title: 'Çocuk bisikleti 16"', type: 'Ücretsiz', emoji: '🚲', tint: '#EAF2EA',
      owner: 'Mert K.', daire: '4', time: 'Dün',
      note: 'Oğlum büyüdü, lastikleri yeni. Selesini alçaltmak lazım.' },
    { id: 'i4', title: 'Yemek masası + 4 sandalye', type: 'Satılık', emoji: '🪑', tint: '#F5EEE4',
      owner: 'Onur P.', daire: '5', time: 'Dün', price: '3.500 ₺',
      note: 'MDF, iki yıl kullanıldı. Taşınıyoruz, asansöre sığmıyor.' },
    { id: 'i5', title: 'Merdiven (3 basamak)', type: 'Ödünç', emoji: '🪜', tint: '#EFEDE6',
      owner: 'Burak A.', daire: '1', time: '2 gün önce',
      note: 'Bodrumda duruyor. Ampul değiştirmek için birebir.' },
    { id: 'i6', title: 'Klasik roman seti (14 kitap)', type: 'Ücretsiz', emoji: '📚', tint: '#F1EDF4',
      owner: 'Nazlı E.', daire: '6', time: '2 gün önce',
      note: 'Hepsi okundu, kenarları hafif yıpranmış. Alan kişi okusun yeter.' },
    { id: 'i7', title: 'Mutfak robotu', type: 'Satılık', emoji: '🍳', tint: '#F4EFE6',
      owner: 'Melis Ü.', daire: '2', time: '3 gün önce', price: '1.200 ₺',
      note: 'Hediye geldi, iki kez kullanıldı. Kutusu ve aparatları tam.' }
  ],

  pros: [
    { id: 'u1', name: 'Mehmet Usta', job: 'Çilingir', emoji: '🔑', rating: 4.9, recs: 43, inBuilding: 9,
      note: 'Moda çilingir. 20 dakikada geliyor, kapıyı kırmadan açıyor. Fiyatı önceden söylüyor.' },
    { id: 'u2', name: 'Hüseyin Kara', job: 'Elektrikçi', emoji: '💡', rating: 4.8, recs: 31, inBuilding: 6,
      note: 'Bina tesisatı ve sigorta işleri. Kesintiden önce haber veriyor, iş sonrası temizlik yapıyor.' },
    { id: 'u3', name: 'Ramazan Yalçın', job: 'Tesisatçı', emoji: '🚿', rating: 4.8, recs: 27, inBuilding: 5,
      note: 'Kaçak ve tıkanıklık. Gece acil çağrıya da bakıyor, ek ücret almıyor.' },
    { id: 'u4', name: 'Ayşe Hanım', job: 'Temizlik', emoji: '🧽', rating: 4.7, recs: 19, inBuilding: 4,
      note: 'Haftalık ve taşınma temizliği. Kendi malzemesiyle geliyor, referansla çalışıyor.' },
    { id: 'u5', name: 'Emre Boyacı', job: 'Boya & tadilat', emoji: '🎨', rating: 4.6, recs: 14, inBuilding: 3,
      note: 'Daire boyası ve küçük tadilat. İki günde bitiriyor, eşyaları örtüyor.' }
  ]
};
