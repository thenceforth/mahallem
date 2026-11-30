/* Kapı — mahalle ölçekli, doğrulanmış komşuluk ağı. Örnek veri; kurgusaldır. */
window.KAPI_DATA = {
  hood: {
    name: 'Caferağa Mahallesi',
    district: 'Kadıköy',
    city: 'İstanbul',
    households: 3400,
    verified: 1284,
    reached: 640,
    streets: 42
  },

  hoods: [
    { id: 'caferaga', name: 'Caferağa Mahallesi', district: 'Kadıköy', households: 3400, verified: 1284, open: true },
    { id: 'osmanaga', name: 'Osmanağa Mahallesi', district: 'Kadıköy', households: 2900, verified: 142, open: false, threshold: 250 },
    { id: 'rasimpasa', name: 'Rasimpaşa Mahallesi', district: 'Kadıköy', households: 2100, verified: 61, open: false, threshold: 250 }
  ],

  me: {
    name: 'Merve Kaya', display: 'Merve K.',
    street: 'Moda Cad.', no: '12', flat: '5', building: 'Deniz Apartmanı',
    method: 'e-Devlet', since: 'Mart 2025'
  },

  rings: {
    mahalle: { label: 'Tüm mahalle', sub: 'Caferağa', count: 1284 },
    sokak:   { label: 'Sokağım',     sub: 'Moda Cad.', count: 96 },
    bina:    { label: 'Binam',       sub: 'Deniz Apt.', count: 18 }
  },

  methods: { 'e-Devlet': 742, 'Komşu onayı': 388, 'Muhtar daveti': 154 },

  pulse: [
    { k: 'Gönderi', v: '42', s: 'bu hafta' },
    { k: 'Etkinlik', v: '9', s: 'bu hafta' },
    { k: 'Pazar ilanı', v: '31', s: 'bu hafta' },
    { k: 'Yardım çağrısı', v: '17', s: 'bu hafta' }
  ],

  rules: [
    'Gerçek isimle, tek hesap. Mahallede oturduğunu doğrulamadan akış görünmez.',
    'Adresin ve daire numaran varsayılan olarak gizlidir; hangi halkada görüneceğini sen seçersin.',
    'Reklam yok, takipçi sayısı yok, algoritma yok. Akış kronolojik.',
    'Şikâyet 24 saat içinde incelenir; tekrar eden ihlalde mahalle erişimi kapanır.'
  ],

  members: [
    { name: 'Hüseyin Akgün', display: 'Hüseyin A.', street: 'Muhtarlık · Moda Cad. No:1', role: 'Muhtar', method: 'Muhtar daveti', since: 'Oca 2025' },
    { name: 'Ayşe Demir',    display: 'Ayşe D.',    street: 'Moda Cad. No:12', role: 'Bina yöneticisi', method: 'e-Devlet', since: 'Oca 2025' },
    { name: 'Merve Kaya',    display: 'Merve K.',   street: 'Moda Cad. No:12', role: '', method: 'e-Devlet', since: 'Mar 2025' },
    { name: 'Nazlı Erdem',   display: 'Nazlı E.',   street: 'Moda Cad. No:12', role: '', method: 'Komşu onayı', since: 'Nis 2025' },
    { name: 'Hakan Çelik',   display: 'Hakan Ç.',   street: 'Moda Cad. No:12', role: '', method: 'Muhtar daveti', since: 'Mar 2025' },
    { name: 'Elif Şahin',    display: 'Elif Ş.',    street: 'Moda Cad. No:14', role: '', method: 'e-Devlet', since: 'Şub 2025' },
    { name: 'Emre Doğan',    display: 'Emre D.',    street: 'Moda Cad. No:16', role: '', method: 'e-Devlet', since: 'Şub 2025' },
    { name: 'Gizem Aksoy',   display: 'Gizem A.',   street: 'Moda Cad. No:21', role: '', method: 'e-Devlet', since: 'Eyl 2025' },
    { name: 'Onur Polat',    display: 'Onur P.',    street: 'Moda Cad. No:30', role: '', method: 'e-Devlet', since: 'Eki 2025' },
    { name: 'Melis Ünsal',   display: 'Melis Ü.',   street: 'Moda Cad. No:18', role: '', method: 'e-Devlet', since: 'Şub 2026' },
    { name: 'Burak Aydın',   display: 'Burak A.',   street: 'Moda Cad. No:8', role: '', method: 'Komşu onayı', since: 'Nis 2025' },
    { name: 'Selin Korkmaz', display: 'Selin K.',   street: 'Şair Nefi Sk. No:7', role: '', method: 'e-Devlet', since: 'May 2025' },
    { name: 'Zeynep Arslan', display: 'Zeynep A.',  street: 'Şair Nefi Sk. No:3', role: '', method: 'Komşu onayı', since: 'Haz 2025' },
    { name: 'Kerem Şimşek',  display: 'Kerem Ş.',   street: 'Şair Nefi Sk. No:9', role: '', method: 'e-Devlet', since: 'Kas 2025' },
    { name: 'Mert Koç',      display: 'Mert K.',    street: 'Sarraf Ali Sk. No:5', role: '', method: 'Komşu onayı', since: 'Ağu 2025' },
    { name: 'Barış Tunç',    display: 'Barış T.',   street: 'Sarraf Ali Sk. No:11', role: '', method: 'Komşu onayı', since: 'Oca 2026' },
    { name: 'Derya Yıldız',  display: 'Derya Y.',   street: 'Bahariye Cad. No:88', role: 'Dernek üyesi', method: 'e-Devlet', since: 'Tem 2025' },
    { name: 'Sude Barut',    display: 'Sude B.',    street: 'Bahariye Cad. No:64', role: '', method: 'Muhtar daveti', since: 'Ara 2025' }
  ],

  approvals: [
    { id: 'a1', name: 'Can Toprak', place: 'Moda Cad. No:22', method: 'Komşu onayı', when: '2 saat önce',
      note: 'Geçen hafta taşındı. Elif Ş. tanıyor, iki komşu onayı bekliyor.' },
    { id: 'a2', name: 'İrem Sarı',  place: 'Şair Nefi Sk. No:5', method: 'e-Devlet', when: '5 saat önce',
      note: 'e-Devlet yerleşim yeri belgesini yükledi; komşu onayı bekliyor.' }
  ],

  posts: [
    {
      id: 'p1', cat: 'duyuru', ring: 'mahalle', author: 'Hüseyin A.', place: 'Muhtarlık', role: 'Muhtar', time: '1 saat önce',
      likes: 47, helps: 3, liked: false, helped: false,
      text: 'Yarın 10:00–14:00 arası İSKİ çalışması var, Caferağa genelinde su kesilecek. Depolarınızı doldurun. Muhtarlık önünde iki bidon su bulunduracağız.',
      comments: [
        { author: 'Mert K.', text: 'Sağ ol Hüseyin Bey, depoyu doldurdum.' },
        { author: 'Hakan Ç.', text: 'Bodrumdaki vana açık kalsın mı?' },
        { author: 'Ayşe D.', text: 'Kapalı olsun, geçen sefer su bastı.' },
        { author: 'Hüseyin A.', text: 'Bodrum girişlerine kova koyalım, ben sabah uğrarım.' }
      ]
    },
    {
      id: 'p2', cat: 'duyuru', ring: 'mahalle', author: 'Kadıköy Belediyesi', place: 'Fen İşleri', role: 'Belediye', time: '3 saat önce',
      likes: 21, helps: 0, liked: false, helped: false,
      text: 'Moda Caddesi’nde asfalt yenileme çalışması 2 Aralık’a kadar sürecek. Cadde üzerindeki otopark alanı kapalı, tek şerit trafiğe açık.',
      comments: [{ author: 'Selin K.', text: 'Akşam saatlerinde de çalışma var mı?' }]
    },
    {
      id: 'p3', cat: 'yardim', ring: 'bina', author: 'Nazlı E.', place: 'Deniz Apt. No:12', role: '', time: '3 saat önce',
      likes: 24, helps: 11, liked: false, helped: false,
      text: 'Annem 3. katta tek başına yaşıyor, bu hafta şehir dışındayım. Kapısını bir ara tıklatıp hâlini sorabilecek biri var mı? Zil çalışmıyor, tıklatmak gerekiyor.',
      comments: [
        { author: 'Derya Y.', text: 'Ben bugün uğrarım, merak etme.' },
        { author: 'Onur P.', text: 'Yarın sabah ben de bakabilirim.' },
        { author: 'Kerem Ş.', text: '3. katın zili iki haftadır bozuk, yöneticiye de yazmıştım.' }
      ]
    },
    {
      id: 'p4', cat: 'kayip', ring: 'sokak', author: 'Zeynep A.', place: 'Moda Cad.', role: '', time: '4 saat önce',
      likes: 38, helps: 0, liked: false, helped: false,
      text: 'Fıstık dün akşamdan beri görünmüyor. Gri tekir, boynunda kırmızı tasma var. Moda Caddesi ve Şair Nefi çevresinde bakan oldu mu?',
      comments: [
        { author: 'Kerem Ş.', text: 'Otoparkta gördüm gibi, aşağı inip bakıyorum.' },
        { author: 'Sude B.', text: 'Az önce bahçede bir tekir vardı, fotoğrafı atıyorum.' }
      ]
    },
    {
      id: 'p5', cat: 'etkinlik', ring: 'mahalle', author: 'Derya Y.', place: 'Mahalle derneği', role: 'Dernek üyesi', time: 'Dün',
      likes: 63, helps: 19, liked: false, helped: false,
      text: 'Pazar 10:00’da Moda sahilinde mahalle temizliği var. Eldiven ve çuval belediyeden, çay ve börek bizden. Sokağınızın ekibini kurun.',
      comments: [
        { author: 'Selin K.', text: 'Börek benden.' },
        { author: 'Mert K.', text: 'Sarraf Ali ekibi olarak katılıyoruz, kaç kişi olduk?' }
      ]
    },
    {
      id: 'p6', cat: 'soru', ring: 'sokak', author: 'Selin K.', place: 'Moda Cad.', role: '', time: 'Dün',
      likes: 5, helps: 2, liked: false, helped: false,
      text: 'Anahtarı içeride bıraktım, çilingir lazım. Güvenilir biri var mı? Kapıcı İbrahim Bey kasabada, akşam dönüyor.',
      comments: [
        { author: 'Elif Ş.', text: 'Mehmet Usta’yı üç yıldır kullanıyoruz, 20 dakikada geldi.' },
        { author: 'Burak A.', text: 'Ben de geçen ay çağırdım, işini bilir.' }
      ]
    },
    {
      id: 'p7', cat: 'esnaf', ring: 'mahalle', author: 'Sarıyer Fırını', place: 'Moda Cad. No:56', role: 'Esnaf', time: 'Dün',
      likes: 91, helps: 2, liked: false, helped: false,
      text: 'Akşam 20:00’den sonra ekmek yarı fiyat. İsraf olmasın, gelin alın; kalanı mahalle fırınından alıp ihtiyaç sahibine bırakıyoruz.',
      comments: [{ author: 'Ayşe D.', text: 'Bu uygulamayı sevdim. Akşam uğrarım.' }]
    },
    {
      id: 'p8', cat: 'ariza', ring: 'bina', author: 'Hakan Ç.', place: 'Deniz Apt. No:12', role: '', time: 'Dün',
      likes: 6, helps: 4, liked: false, helped: false,
      text: '4. kat merdiven boşluğundaki ampul yine patladı. Yedek ampulü olan var mı? Akşam değiştirebilirim.',
      comments: [{ author: 'Mert K.', text: 'Bende iki tane var, akşam bırakırım.' }]
    },
    {
      id: 'p9', cat: 'pazar', ring: 'bina', author: 'Emre D.', place: 'Deniz Apt. No:12', role: '', time: '2 gün önce',
      likes: 7, helps: 5, liked: false, helped: false,
      text: 'Kısa süreli matkap lazımsa bende var. Akşam 19:00 sonrası, ucuyla birlikte veriyorum.',
      comments: [{ author: 'Melis Ü.', text: 'Cumartesi alabilir miyim?' }]
    }
  ],

  items: [
    { id: 'i1', title: 'Bebek arabası', type: 'Ücretsiz', emoji: '👶', tint: '#F3EFE5',
      owner: 'Selin K.', place: 'Şair Nefi Sk.', time: '2 saat önce',
      note: 'İki yıl kullandık, temiz. İhtiyacı olan komşuya, geri istemiyorum.' },
    { id: 'i2', title: 'Matkap + uç seti', type: 'Ödünç', emoji: '🔧', tint: '#EAEFF4',
      owner: 'Emre D.', place: 'Moda Cad.', time: '4 saat önce',
      note: 'Hafta sonu alabilirsiniz, pazartesi geri bırakın yeter.' },
    { id: 'i3', title: 'Çocuk bisikleti 16"', type: 'Ücretsiz', emoji: '🚲', tint: '#EAF2EA',
      owner: 'Mert K.', place: 'Sarraf Ali Sk.', time: 'Dün',
      note: 'Oğlum büyüdü, lastikleri yeni. Selesini alçaltmak lazım.' },
    { id: 'i4', title: 'Yemek masası + 4 sandalye', type: 'Satılık', emoji: '🪑', tint: '#F5EEE4',
      owner: 'Onur P.', place: 'Moda Cad.', time: 'Dün', price: '3.500 ₺',
      note: 'MDF, iki yıl kullanıldı. Taşınıyoruz, asansöre sığmıyor.' },
    { id: 'i5', title: 'Merdiven (3 basamak)', type: 'Ödünç', emoji: '🪜', tint: '#EFEDE6',
      owner: 'Burak A.', place: 'Moda Cad.', time: '2 gün önce',
      note: 'Bodrumda duruyor. Ampul değiştirmek için birebir.' },
    { id: 'i6', title: 'Klasik roman seti (14 kitap)', type: 'Ücretsiz', emoji: '📚', tint: '#F1EDF4',
      owner: 'Nazlı E.', place: 'Moda Cad.', time: '2 gün önce',
      note: 'Hepsi okundu, kenarları hafif yıpranmış. Alan kişi okusun yeter.' },
    { id: 'i7', title: 'Mutfak robotu', type: 'Satılık', emoji: '🍳', tint: '#F4EFE6',
      owner: 'Melis Ü.', place: 'Moda Cad.', time: '3 gün önce', price: '1.200 ₺',
      note: 'Hediye geldi, iki kez kullanıldı. Kutusu ve aparatları tam.' },
    { id: 'i8', title: 'Kışlık çocuk montu (8-9 yaş)', type: 'Ücretsiz', emoji: '🧥', tint: '#EDEFE9',
      owner: 'Gizem A.', place: 'Moda Cad.', time: '3 gün önce',
      note: 'Bir sezon giyildi. Mahallede ihtiyacı olan bir çocuk varsa yönlendirin.' }
  ],

  esnaf: [
    { id: 'e1', name: 'Bakkal Nuri', kind: 'Bakkal', emoji: '🥬', place: 'Moda Cad. No:34', since: '1987',
      rating: 4.9, recs: 186, paid: true,
      note: 'Mahallenin en eski bakkalı. Kapıya teslim var, veresiye defteri hâlâ duruyor.' },
    { id: 'e2', name: 'Sarıyer Fırını', kind: 'Fırın', emoji: '🥖', place: 'Moda Cad. No:56', since: '2004',
      rating: 4.8, recs: 142, paid: true,
      note: 'Sabah 6’da açılıyor. Akşam 20:00’den sonra ekmek yarı fiyat, kalanı ihtiyaç sahibine.' },
    { id: 'e3', name: 'Kahveci Kemal', kind: 'Kahve', emoji: '☕', place: 'Şair Nefi Sk. No:2', since: '2011',
      rating: 4.7, recs: 98, paid: false,
      note: 'Mahalle kahvesi. Emekli komşular sabah 9’da burada, çay 15 lira.' },
    { id: 'e4', name: 'Moda Eczanesi', kind: 'Eczane', emoji: '💊', place: 'Moda Cad. No:41', since: '1998',
      rating: 4.9, recs: 121, paid: false,
      note: 'Nöbetçi olduğu günleri mahalle panosuna yazıyor.' }
  ],

  usta: [
    { id: 'u1', name: 'Mehmet Usta', kind: 'Çilingir', emoji: '🔑', place: 'Moda Cad.', rating: 4.9, recs: 143,
      note: 'Yirmi dakikada geliyor, kapıyı kırmadan açıyor. Fiyatı önceden söylüyor.' },
    { id: 'u2', name: 'Hüseyin Kara', kind: 'Elektrikçi', emoji: '💡', place: 'Caferağa', rating: 4.8, recs: 96,
      note: 'Bina tesisatı ve sigorta işleri. Kesintiden önce haber veriyor, iş sonrası temizlik yapıyor.' },
    { id: 'u3', name: 'Ramazan Yalçın', kind: 'Tesisatçı', emoji: '🚿', place: 'Caferağa', rating: 4.8, recs: 74,
      note: 'Kaçak ve tıkanıklık. Gece acil çağrıya da bakıyor, ek ücret almıyor.' },
    { id: 'u4', name: 'Emre Boyacı', kind: 'Boya & tadilat', emoji: '🎨', place: 'Osmanağa', rating: 4.6, recs: 51,
      note: 'Daire boyası ve küçük tadilat. İki günde bitiriyor, eşyaları örtüyor.' }
  ]
};
