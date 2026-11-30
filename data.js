/* Kapı — mahalle ölçekli, doğrulanmış komşuluk ağı. Örnek veri; kurgusaldır. */
window.KAPI_DATA = {
  hood: {
    name: 'Caferağa', ilce: 'Kadıköy', il: 'İstanbul',
    households: 3400, verified: 1284, reached: 640, streets: 42
  },

  neighbors: [
    { id: 'osmanaga', name: 'Osmanağa', ilce: 'Kadıköy', distance: '450 m', verified: 412, households: 2900 },
    { id: 'rasimpasa', name: 'Rasimpaşa', ilce: 'Kadıköy', distance: '900 m', verified: 298, households: 2100 },
    { id: 'zuhtupasa', name: 'Zühtüpaşa', ilce: 'Kadıköy', distance: '1,2 km', verified: 176, households: 1600 }
  ],

  me: { name: 'Merve Kaya', display: 'Merve K.', account: 'sakin', since: 'Mart 2025' },

  methods: { 'e-Devlet': 742, 'Komşu onayı': 388, 'Muhtar daveti': 154 },

  pulse: [
    { k: 'Gönderi', v: '42', s: 'bu hafta' },
    { k: 'Etkinlik', v: '9', s: 'bu hafta' },
    { k: 'Ödünç', v: '31', s: 'bu hafta' },
    { k: 'Yardım', v: '17', s: 'bu hafta' }
  ],

  moderation: { removed: 12, political: 9, insult: 2, spam: 1 },

  rules: [
    'Gerçek isimle, tek hesap. Mahallede oturduğunu doğrulamadan akış görünmez.',
    'Siyasi parti, aday veya ideoloji içerikli paylaşım yasaktır. Kaldırılır, tekrarında hesap kapanır.',
    'Adres yalnızca mahalle düzeyinde tutulur. Sokak, bina ve daire bilgisi istenmez.',
    'Profil fotoğrafı yok. Herkes baş harfleriyle görünür; yüz tanıma ve ekran görüntüsü riski azalır.',
    'Reklam yalnızca doğrulanmış işletme ve belediye hesaplarından, "Reklam" etiketiyle yayınlanır.',
    'Şikâyet 24 saat içinde incelenir. Üç ihlalde mahalle erişimi kalıcı kapanır.'
  ],

  members: [
    { name: 'Hüseyin Akgün', display: 'Hüseyin A.', role: 'Muhtar', method: 'Muhtar daveti', since: 'Oca 2025' },
    { name: 'Ayşe Demir',    display: 'Ayşe D.',    role: 'Afet gönüllüsü', method: 'e-Devlet', since: 'Oca 2025' },
    { name: 'Merve Kaya',    display: 'Merve K.',   role: '', method: 'e-Devlet', since: 'Mar 2025' },
    { name: 'Nazlı Erdem',   display: 'Nazlı E.',   role: '', method: 'Komşu onayı', since: 'Nis 2025' },
    { name: 'Hakan Çelik',   display: 'Hakan Ç.',   role: '', method: 'Muhtar daveti', since: 'Mar 2025' },
    { name: 'Elif Şahin',    display: 'Elif Ş.',    role: 'Çocuk grubu', method: 'e-Devlet', since: 'Şub 2025' },
    { name: 'Emre Doğan',    display: 'Emre D.',    role: '', method: 'e-Devlet', since: 'Şub 2025' },
    { name: 'Gizem Aksoy',   display: 'Gizem A.',   role: '', method: 'e-Devlet', since: 'Eyl 2025' },
    { name: 'Onur Polat',    display: 'Onur P.',    role: '', method: 'e-Devlet', since: 'Eki 2025' },
    { name: 'Melis Ünsal',   display: 'Melis Ü.',   role: '', method: 'e-Devlet', since: 'Şub 2026' },
    { name: 'Burak Aydın',   display: 'Burak A.',   role: '', method: 'Komşu onayı', since: 'Nis 2025' },
    { name: 'Selin Korkmaz', display: 'Selin K.',   role: '', method: 'e-Devlet', since: 'May 2025' },
    { name: 'Zeynep Arslan', display: 'Zeynep A.',  role: 'Kedi besleyici', method: 'Komşu onayı', since: 'Haz 2025' },
    { name: 'Kerem Şimşek',  display: 'Kerem Ş.',   role: '', method: 'e-Devlet', since: 'Kas 2025' },
    { name: 'Mert Koç',      display: 'Mert K.',    role: '', method: 'Komşu onayı', since: 'Ağu 2025' },
    { name: 'Derya Yıldız',  display: 'Derya Y.',   role: 'Dernek üyesi', method: 'e-Devlet', since: 'Tem 2025' },
    { name: 'Sude Barut',    display: 'Sude B.',    role: '', method: 'Muhtar daveti', since: 'Ara 2025' },
    { name: 'Barış Tunç',    display: 'Barış T.',   role: '', method: 'Komşu onayı', since: 'Oca 2026' }
  ],

  approvals: [
    { id: 'a1', name: 'Can Toprak', place: 'Moda Cad. No:22', method: 'Komşu onayı', when: '2 saat önce',
      note: 'Geçen hafta taşındı. Elif Ş. tanıyor, iki komşu onayı bekliyor.' },
    { id: 'a2', name: 'İrem Sarı', place: 'Şair Nefi Sk. No:5', method: 'e-Devlet', when: '5 saat önce',
      note: 'e-Devlet yerleşim yeri belgesini yükledi; komşu onayı bekliyor.' }
  ],

  posts: [
    {
      id: 'p1', cat: 'afet', scope: 'mahalle', author: 'Hüseyin A.', account: 'Muhtar', time: '1 saat önce',
      likes: 58, helps: 12, liked: false, helped: false,
      text: 'Cumartesi 11:00’de mahalle afet tatbikatı var. Moda Parkı toplanma alanında buluşuyoruz; ' +
        'afet çantası kontrolü ve tahliye güzergâhını birlikte yürüyeceğiz. Katılım önemli.',
      comments: [
        { author: 'Ayşe D.', text: 'Afet gönüllüsü olarak oradayım, çadır kurulumunu da göstereceğiz.' },
        { author: 'Mert K.', text: 'Çocukları da getirebilir miyiz?' },
        { author: 'Hüseyin A.', text: 'Tabii, 7 yaş üstü için kısa bir bölüm var.' }
      ]
    },
    {
      id: 'p2', cat: 'duyuru', scope: 'mahalle', author: 'Kadıköy Belediyesi', account: 'Belediye', time: '3 saat önce',
      likes: 24, helps: 0, liked: false, helped: false,
      text: 'Caferağa’da 2 Aralık’a kadar asfalt yenileme sürüyor. Moda Caddesi üzerindeki otopark kapalı, tek şerit açık.',
      comments: [{ author: 'Selin K.', text: 'Akşam saatlerinde de çalışma var mı?' }]
    },
    {
      id: 'p3', cat: 'kayip', scope: 'mahalle', author: 'Zeynep A.', account: '', time: '4 saat önce',
      likes: 41, helps: 0, liked: false, helped: false,
      text: 'Fıstık dün akşamdan beri görünmüyor. Gri tekir, boynunda kırmızı tasma, sağ kulağı çentikli. ' +
        'Moda Caddesi ve Şair Nefi çevresinde bakan oldu mu?',
      comments: [
        { author: 'Kerem Ş.', text: 'Otoparkta gördüm gibi, aşağı inip bakıyorum.' },
        { author: 'Sude B.', text: 'Az önce bahçede bir tekir vardı, tarifine uyuyor.' }
      ]
    },
    {
      id: 'p4', cat: 'kayip', scope: 'komsu', hood: 'Osmanağa', author: 'Selin K.', account: '', time: '5 saat önce',
      likes: 19, helps: 0, liked: false, helped: false,
      text: 'Komşu mahalleden: Osmanağa’da mavi muhabbet kuşu kaçtı, “Maviş” diye seslenince geliyor. ' +
        'Balkonlara bakabilir misiniz?',
      comments: []
    },
    {
      id: 'p5', cat: 'etkinlik', scope: 'mahalle', author: 'Derya Y.', account: '', time: 'Dün',
      likes: 66, helps: 21, liked: false, helped: false,
      text: 'Pazar 10:00’da Moda sahilinde mahalle temizliği var. Eldiven ve çuval belediyeden, çay ve börek bizden. ' +
        'Sokağınızın ekibini kurun.',
      comments: [
        { author: 'Selin K.', text: 'Börek benden.' },
        { author: 'Mert K.', text: 'Sarraf Ali ekibi olarak katılıyoruz.' }
      ]
    },
    {
      id: 'p6', cat: 'etkinlik', scope: 'mahalle', author: 'Kadıköy Belediyesi', account: 'Belediye', time: 'Dün',
      likes: 34, helps: 8, liked: false, helped: false,
      text: 'Cumartesi 10:00, Caferağa Kütüphanesi: 3–6 yaş masal saati ve veli buluşması. Kontenjan 20, kayıt mahalle üzerinden.',
      comments: [{ author: 'Elif Ş.', text: 'İki çocuk için yer ayırtabilir miyim?' }]
    },
    {
      id: 'p7', cat: 'odunc', scope: 'mahalle', author: 'Emre D.', account: '', time: 'Dün',
      likes: 9, helps: 6, liked: false, helped: false,
      text: 'Kısa süreli matkap lazımsa bende var. Ucuyla birlikte veriyorum, hafta sonu alabilirsiniz.',
      comments: [{ author: 'Melis Ü.', text: 'Cumartesi alabilir miyim?' }]
    },
    {
      id: 'p8', cat: 'yardim', scope: 'mahalle', author: 'Nazlı E.', account: '', time: 'Dün',
      likes: 27, helps: 11, liked: false, helped: false,
      text: 'Annem tek başına yaşıyor, bu hafta şehir dışındayım. Kapısını bir ara tıklatıp hâlini sorabilecek biri var mı?',
      comments: [
        { author: 'Derya Y.', text: 'Ben bugün uğrarım, merak etme.' },
        { author: 'Onur P.', text: 'Yarın sabah ben de bakabilirim.' }
      ]
    },
    {
      id: 'p9', cat: 'reklam', scope: 'mahalle', author: 'Bakkal Nuri', account: 'İşletme', sponsored: true, time: 'Dün',
      likes: 12, helps: 1, liked: false, helped: false,
      text: 'Hafta sonu mahalleliye indirim: zeytinyağı ve bakliyatta %15. Kapıya teslim var, siparişi WhatsApp’tan geçin.',
      comments: [{ author: 'Ayşe D.', text: 'İki kilo nohut ayırır mısın?' }]
    },
    {
      id: 'p10', cat: 'duyuru', scope: 'komsu', hood: 'Osmanağa', author: 'Osmanağa Muhtarı', account: 'Muhtar', time: '2 gün önce',
      likes: 15, helps: 0, liked: false, helped: false,
      text: 'Komşu mahalleden: Osmanağa’da yarın 09:00–13:00 su kesintisi olacak. Ortak toplanma alanı kullanılabilir.',
      comments: []
    },
    {
      id: 'p11', cat: 'afet', scope: 'komsu', hood: 'Rasimpaşa', author: 'Rasimpaşa Afet Ekibi', account: '', time: '2 gün önce',
      likes: 22, helps: 14, liked: false, helped: false,
      text: 'Komşu mahalleden: Rasimpaşa’da deprem çantası atölyesi var, malzeme belediyeden. Caferağa’dan gelenleri de alıyoruz.',
      comments: []
    }
  ],

  lost: [
    { id: 'l1', name: 'Fıstık', kind: 'Kedi', emoji: '🐈', hood: 'Caferağa', when: 'Dün 21:00',
      desc: 'Gri tekir, kırmızı tasma, sağ kulağı çentikli. Ürkek, yaklaşmaya çalışmayın, oturup bekleyin.',
      place: 'Moda Cad. ve Şair Nefi çevresi', sightings: 6, status: 'kayip' },
    { id: 'l2', name: 'Maviş', kind: 'Muhabbet kuşu', emoji: '🦜', hood: 'Osmanağa', when: '5 saat önce',
      desc: 'Mavi-beyaz, “Maviş” diye seslenince geliyor. Balkon ve pencerelere bakabilir misiniz?',
      place: 'Osmanağa, Moda Cad. üstü', sightings: 2, status: 'kayip' },
    { id: 'l3', name: 'Çomar', kind: 'Köpek', emoji: '🐕', hood: 'Caferağa', when: '3 gün önce',
      desc: 'Sarı labrador kırması, tasması yok. Moda Parkı’nda besleniyordu, bulundu.',
      place: 'Moda Parkı', sightings: 11, status: 'bulundu' }
  ],

  events: [
    { id: 'ev1', title: 'Bebek & oyun grubu', age: '0–3 yaş', place: 'Caferağa Kütüphanesi bahçesi',
      when: 'Cumartesi 10:00', host: 'Elif Ş.', hostType: 'sakin', cap: 12, joined: 9,
      note: 'Battaniye ve oyuncak getirin. Veli gözetimi zorunlu, fotoğraf çekmek yok.' },
    { id: 'ev2', title: 'Park buluşması', age: '4–7 yaş', place: 'Moda Parkı, büyük salıncak yanı',
      when: 'Pazar 11:00', host: 'Derya Y.', hostType: 'sakin', cap: 20, joined: 14,
      note: 'Top, ip ve su getirin. Hava yağmurluysa kütüphane salonuna geçiyoruz.' },
    { id: 'ev3', title: 'Masal saati', age: '3–6 yaş', place: 'Caferağa Kütüphanesi',
      when: 'Cumartesi 10:00', host: 'Kadıköy Belediyesi', hostType: 'belediye', cap: 20, joined: 20,
      note: 'Kontenjan doldu. Belediye ikinci bir seans açarsa mahalle panosuna düşecek.' },
    { id: 'ev4', title: 'Yüzme kursu kaydı', age: '7–12 yaş', place: 'Caferağa Spor Salonu',
      when: 'Başvuru 5 Aralık’a kadar', host: 'Moda Spor Kulübü', hostType: 'isletme', cap: 30, joined: 18,
      note: 'İşletme hesabından açılan etkinlik. Ücret ve veli onayı kayıt sırasında belirtilir.' }
  ],

  odunc: [
    { id: 'o1', title: 'Matkap + uç seti', cat: 'Alet', emoji: '🔧', tint: '#EAEFF4',
      owner: 'Emre D.', score: 4.9, loans: 14, avail: 'Müsait', note: 'Ucuyla birlikte. Hafta sonu alın, pazartesi bırakın.' },
    { id: 'o2', title: 'Bebek arabası', cat: 'Bebek', emoji: '👶', tint: '#F3EFE5',
      owner: 'Selin K.', score: 5.0, loans: 6, avail: 'Müsait', note: 'İki yıl kullandık, temiz. Geri istemiyorum, sizde kalsın.' },
    { id: 'o3', title: 'Kamp çadırı (3 kişilik)', cat: 'Kamp', emoji: '⛺', tint: '#EAF2EA',
      owner: 'Mert K.', score: 4.7, loans: 9, avail: 'Cmt’e kadar ödünçte', note: 'Yağmurluğu içinde. Kampa gidiyorsanız alın.' },
    { id: 'o4', title: 'Dikiş makinesi', cat: 'Ev', emoji: '🧵', tint: '#F1EDF4',
      owner: 'Nazlı E.', score: 4.8, loans: 11, avail: 'Müsait', note: 'Basit tamirler için. İğne ve masura bende kalır.' },
    { id: 'o5', title: 'Projeksiyon', cat: 'Elektronik', emoji: '📽️', tint: '#EDEFE9',
      owner: 'Onur P.', score: 4.6, loans: 5, avail: 'Müsait', note: 'Bahçede film gecesi için. Kabloyla birlikte veriyorum.' },
    { id: 'o6', title: 'Çocuk bisikleti 16"', cat: 'Çocuk', emoji: '🚲', tint: '#F4EFE6',
      owner: 'Barış T.', score: 4.9, loans: 3, avail: 'Müsait', note: '6–8 yaş. Selesi alçaltılabilir, kask dahil değil.' }
  ],

  afet: {
    status: 'hazır',
    lastDrill: '12 Ekim 2026',
    checkin: 312,
    areas: [
      { name: 'Moda Parkı', dist: '400 m', cap: '1.200 kişi', open: true },
      { name: 'Caferağa Spor Salonu', dist: '650 m', cap: '800 kişi', open: true },
      { name: 'Feneryolu İlkokulu bahçesi', dist: '1,1 km', cap: '600 kişi', open: false }
    ],
    needs: [
      { k: 'Su', need: 4, give: 11 },
      { k: 'Battaniye', need: 2, give: 7 },
      { k: 'Güç bankası', need: 6, give: 3 },
      { k: 'İlaç', need: 1, give: 2 }
    ],
    team: [
      { n: 'Hüseyin Akgün', r: 'Mahalle afet sorumlusu · Muhtar' },
      { n: 'Ayşe Demir', r: 'Afet gönüllüsü · İlk yardım' },
      { n: 'Mert Koç', r: 'Afet gönüllüsü · Arama kurtarma' },
      { n: 'Derya Yıldız', r: 'Afet gönüllüsü · Lojistik' }
    ]
  },

  esnaf: [
    { id: 'e1', name: 'Bakkal Nuri', kind: 'Bakkal', emoji: '🥬', since: '1987', rating: 4.9, recs: 186,
      plan: 'Ücretli hesap', ads: 2, note: 'Mahallenin en eski bakkalı. Kapıya teslim var, veresiye defteri hâlâ duruyor.' },
    { id: 'e2', name: 'Sarıyer Fırını', kind: 'Fırın', emoji: '🥖', since: '2004', rating: 4.8, recs: 142,
      plan: 'Ücretli hesap', ads: 1, note: 'Sabah 6’da açılıyor. Akşam 20:00’den sonra ekmek yarı fiyat.' },
    { id: 'e3', name: 'Kahveci Kemal', kind: 'Kahve', emoji: '☕', since: '2011', rating: 4.7, recs: 98,
      plan: 'Ücretsiz hesap', ads: 0, note: 'Mahalle kahvesi. Emekli komşular sabah 9’da burada, çay 15 lira.' },
    { id: 'e4', name: 'Moda Eczanesi', kind: 'Eczane', emoji: '💊', since: '1998', rating: 4.9, recs: 121,
      plan: 'Ücretsiz hesap', ads: 0, note: 'Nöbetçi olduğu günleri mahalle panosuna yazıyor.' }
  ],

  usta: [
    { id: 'u1', name: 'Mehmet Usta', kind: 'Çilingir', emoji: '🔑', rating: 4.9, recs: 143,
      note: 'Yirmi dakikada geliyor, kapıyı kırmadan açıyor. Fiyatı önceden söylüyor.' },
    { id: 'u2', name: 'Hüseyin Kara', kind: 'Elektrikçi', emoji: '💡', rating: 4.8, recs: 96,
      note: 'Tesisat ve sigorta işleri. Kesintiden önce haber veriyor, iş sonrası temizlik yapıyor.' },
    { id: 'u3', name: 'Ramazan Yalçın', kind: 'Tesisatçı', emoji: '🚿', rating: 4.8, recs: 74,
      note: 'Kaçak ve tıkanıklık. Gece acil çağrıya da bakıyor.' }
  ]
};
