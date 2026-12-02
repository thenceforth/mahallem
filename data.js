/* Mahallemı — mahalle ölçekli, doğrulanmış komşuluk ağı. Örnek veri; kurgusaldır. */
window.KAPI_DATA = {
  hood: {
    name: 'Caferağa', ilce: 'Kadıköy', il: 'İstanbul', pilot: true,
    households: 3400, verified: 1284, reached: 640, streets: 42
  },

  neighbors: [
    { id: 'osmanaga', name: 'Osmanağa', ilce: 'Kadıköy', distance: '450 m', verified: 412, households: 2900 },
    { id: 'rasimpasa', name: 'Rasimpaşa', ilce: 'Kadıköy', distance: '900 m', verified: 298, households: 2100 },
    { id: 'zuhtupasa', name: 'Zühtüpaşa', ilce: 'Kadıköy', distance: '1,2 km', verified: 176, households: 1600 }
  ],

  me: { name: 'Merve Kaya', display: 'Merve K.', email: 'merve.kaya@ornek.com', account: 'sakin', since: 'Mart 2025', userNo: 'MH-4821' },

  methods: { 'Davet kodu': 846, 'Muhtar daveti': 438 },

  pulse: [
    { k: 'Gönderi', v: '42', s: 'bu hafta' },
    { k: 'Etkinlik', v: '9', s: 'bu hafta' },
    { k: 'Yardım', v: '17', s: 'bu hafta' }
  ],

  moderation: { removed: 12, political: 9, insult: 2, spam: 1 },

  rules: [
    'Sadece iki bilgi: e-posta adresin ve mahallen. Telefon, adres, daire, konum istenmez.',
    'Gerçek isimle, tek hesap. Mahallede oturduğunu komşu onayıyla gösterene kadar akış görünmez.',
    'Siyasi parti, aday veya ideoloji içerikli paylaşım yasaktır. Kaldırılır, tekrarında hesap kapanır.',
    'Profil fotoğrafı yok. Herkes baş harfleriyle görünür; yüz tanıma ve ekran görüntüsü riski azalır.',
    'Reklam yalnızca doğrulanmış işletme ve belediye hesaplarından, "Reklam" etiketiyle yayınlanır.',
    'Kurum hesapları yalnızca Resmî kanalda duyuru yayınlar: yorum, beğeni ve mesaj kapalıdır. Şüpheli kişi tarifi yasaktır.',
    'Şikâyet 24 saat içinde incelenir. Üç ihlalde mahalle erişimi kalıcı kapanır.'
  ],

  kurumlar: [
    { id: 'belediye', name: 'Kadıköy Belediyesi', type: 'Belediye', emoji: '🏛️',
      covers: 'ilce', officers: 4, last: 'Dün 14:20', prepared: 'M.Y.', approved: 'S.K.', domain: 'kadikoy.bel.tr',
      can: 'Duyuru, etkinlik, reklam', remove: 'Hizmet & altyapı kategorisindeki sakin gönderisi' },
    { id: 'emniyet1', name: 'Kadıköy İlçe Emniyet Müdürlüğü', type: 'Emniyet', emoji: '🚓',
      covers: ['Caferağa', 'Osmanağa', 'Rasimpaşa', 'Bostancı', 'Caddebostan'],
      officers: 3, last: '40 dk önce', prepared: 'A.C.', approved: 'M.K.', domain: 'emniyet.gov.tr',
      can: 'Yalnızca Resmî kanal duyurusu', remove: 'Güvenlik, tehdit, kişisel veri ifşası' },
    { id: 'emniyet2', name: 'Caferağa Karakolu', type: 'Emniyet', emoji: '🚓',
      covers: ['Caferağa', 'Osmanağa'], domain: 'emniyet.gov.tr',
      officers: 2, last: '2 gün önce', prepared: 'H.T.', approved: 'B.Y.',
      can: 'Yalnızca Resmî kanal duyurusu', remove: 'Güvenlik, tehdit, kişisel veri ifşası' },
    { id: 'itfaiye', name: 'Kadıköy İtfaiyesi', type: 'İtfaiye', emoji: '🚒',
      covers: 'ilce', officers: 3, last: '15 dk önce', prepared: 'R.G.', approved: 'E.D.', domain: 'kadikoy.bel.tr',
      can: 'Duyuru + acil durum (en üste sabitlenir)', remove: 'Yok — yalnızca yayınlar' },
    { id: 'afad', name: 'İstanbul AFAD', type: 'AFAD', emoji: '🆘',
      covers: 'il', officers: 5, last: '2 gün önce', prepared: 'S.A.', approved: 'N.T.', domain: 'afad.gov.tr',
      can: 'Duyuru + tatbikat', remove: 'Yok' }
  ],

  official: [
    { id: 'o1', area: 'mahalle', inst: 'Kadıköy Belediyesi', kind: 'Belediye', cat: 'kesinti',
      level: 'onemli', status: 'aktif', when: '35 dk önce', updatedAt: '1 Aralık 09:42',
      sourceTxt: 'Belediye e-postası · kurumsal doğrulama',
      validUntil: '2026-12-01T18:00',
      title: 'Su kesintisi · Moda Caddesi ve çevresi',
      text: 'İSKİ şebeke bakımı nedeniyle Moda Caddesi, Şair Nefi ve Bahariye’nin bir bölümünde ' +
        '18:00’e kadar su kesintisi olacak. İçme suyunuzu önceden depolamanız önerilir.' },
    { id: 'o2', area: 'mahalle', inst: 'Caferağa Muhtarlığı', kind: 'Muhtar', cat: 'cop',
      level: 'bilgi', status: 'guncellendi', when: '2 saat önce', updatedAt: '1 Aralık 08:15',
      sourceTxt: 'Muhtar hesabı · 2 imza',
      validUntil: '2026-12-15T23:59',
      title: 'Çöp toplama günleri değişti · Güncellendi',
      text: 'Kış dönemi nedeniyle çöp toplama Salı ve Cuma yerine Salı ve Cumartesi yapılacak. ' +
        'Çöpler saat 07:00’den önce kapı önüne bırakılmalı.' },
    { id: 'o3', area: 'ilce', inst: 'İstanbul Valiliği', kind: 'Valilik', cat: 'hava',
      level: 'onemli', status: 'aktif', when: '3 saat önce', updatedAt: '1 Aralık 07:30',
      sourceTxt: 'Valilik duyurusu · otomatik aktarım',
      validUntil: '2026-12-02T12:00',
      title: 'Kuvvetli yağış ve rüzgâr uyarısı',
      text: 'Yarın 06:00–12:00 arası kuvvetli sağanak ve 50 km/s rüzgâr bekleniyor. Balkon ve ' +
        'çatıdaki eşyalarınızı sabitleyin; alt geçitlerde su birikintisine dikkat.' },
    { id: 'o4', area: 'mahalle', inst: 'Caferağa Muhtarlığı', kind: 'Muhtar', cat: 'cop',
      level: 'bilgi', status: 'aktif', when: 'Dün', updatedAt: '30 Kasım 16:20',
      sourceTxt: 'Muhtar hesabı · 2 imza',
      validUntil: '2026-12-31T23:59',
      title: 'Mahalle pazarı Çarşamba günü kurulacak',
      text: 'Moda Parkı yanındaki mahalle pazarı bu hafta Çarşamba 07:00–15:00 arası kurulacak. ' +
        'Pazar kurulumu sırasında sokak girişi araç trafiğine kapatılacak.' },
    { id: 'o5', area: 'ilce', inst: 'Kadıköy Belediyesi', kind: 'Belediye', cat: 'yol',
      level: 'bilgi', status: 'aktif', when: 'Dün', updatedAt: '30 Kasım 14:05',
      sourceTxt: 'Belediye e-postası · kurumsal doğrulama',
      validUntil: '2026-12-03T20:00',
      title: 'Moda Sahili’nde yol çalışması',
      text: 'Moda Sahili yürüyüş yolunda asfalt yenileme 2 Aralık’a kadar sürecek. Yaya geçişi ' +
        'tek şeritten sağlanacak, bisiklet yolu geçici olarak kapalı.' },
    { id: 'o6', area: 'ilce', inst: 'Kadıköy İlçe Emniyet Müdürlüğü', kind: 'Emniyet', cat: 'trafik',
      level: 'bilgi', status: 'aktif', when: 'Dün', updatedAt: '30 Kasım 12:10',
      sourceTxt: 'Makam hesabı · 2 imza',
      validUntil: '2026-12-01T20:00',
      title: 'Moda Caddesi’nde geçici trafik kapanması',
      text: 'Yol bakım çalışması nedeniyle Moda Caddesi 14:00–17:00 arası tek yönlü kapalı. ' +
        'Alternatif güzergâh: Bahariye Caddesi.' },
    { id: 'o7', area: 'il', inst: 'İstanbul Valiliği', kind: 'Valilik', cat: 'yol',
      level: 'bilgi', status: 'iptal', when: '2 gün önce', updatedAt: '29 Kasım 18:40',
      sourceTxt: 'Valilik duyurusu · otomatik aktarım',
      title: 'Sahil yolunda şerit daraltma · İptal edildi',
      text: 'Planlanan şerit daraltma çalışması iptal edildi. Eski duyuru bilgi amaçlı arşivde ' +
        'tutulur; yeni bir duyuru yayınlanana kadar yol normal trafiğe açıktır.' },
    { id: 'o8', area: 'ilce', inst: 'Kadıköy İlçe Emniyet Müdürlüğü', kind: 'Emniyet', cat: 'dolandiricilik',
      level: 'onemli', status: 'aktif', when: '3 saat önce', updatedAt: '1 Aralık 07:50',
      sourceTxt: 'Makam hesabı · 2 imza',
      validUntil: '2026-12-08T23:59',
      title: '“Kartınız kopyalandı” aramaları',
      text: 'Son günlerde kendini banka görevlisi olarak tanıtan aramalar arttı. Hiçbir kurum telefonda ' +
        'şifre, SMS kodu veya kart bilgisi istemez. Şüpheli aramayı 112’ye bildirin.' },
    { id: 'o9', area: 'ilce', inst: 'Kadıköy İlçe Emniyet Müdürlüğü', kind: 'Emniyet', cat: 'kayip',
      level: 'acil', status: 'aktif', when: 'Dün', updatedAt: '30 Kasım 19:15',
      sourceTxt: 'Makam hesabı · 2 imza',
      validUntil: '2026-12-05T23:59',
      title: 'Resmî kayıp ilanı: 72 yaşında Ali K.',
      text: 'Dün 18:00’den beri Caferağa’da görülmedi. Gri mont, koyu renk bere. Gören olursa 112’yi ' +
        'arar; doğrulanmamış bilgiyi paylaşmaz.' },
    { id: 'o10', area: 'mahalle', inst: 'Kadıköy Belediyesi', kind: 'Belediye', cat: 'kesinti',
      level: 'bilgi', status: 'aktif', when: '2 gün önce', updatedAt: '29 Kasım 16:00',
      sourceTxt: 'Belediye e-postası · kurumsal doğrulama',
      validUntil: '2026-11-30T20:00',
      title: 'Elektrik kesintisi · 30 Kasım 14:00–17:00',
      text: 'Şair Nefi Sokağı çevresinde planlı elektrik kesintisi yapıldı. Duyuru süresi dolduğu ' +
        'için otomatik olarak arşive alındı.' }
  ],

  trust: {
    'u:Merve K.': { n: 4, badges: ['iyi-komsu'], counts: { 'iyi-komsu': 4 } },
    'u:Zeynep A.': { n: 6, badges: ['iyi-komsu', 'yardimsever'], counts: { 'iyi-komsu': 4, 'yardimsever': 2 } },
    'u:Derya Y.': { n: 5, badges: ['yardimsever'], counts: { 'yardimsever': 5 } },
    'u:Selin K.': { n: 3, badges: [], counts: {} },
    'u:Hüseyin A.': { n: 12, badges: ['iyi-komsu', 'guvenilir'], counts: { 'iyi-komsu': 8, 'guvenilir': 4 } },
    'b:e1': { n: 14, badges: ['guvenilir', 'esnaf-dostu'], counts: { 'guvenilir': 9, 'esnaf-dostu': 5 } },
    'b:e21': { n: 6, badges: ['guvenilir', 'esnaf-dostu'], counts: { 'guvenilir': 4, 'esnaf-dostu': 2 } },
    'b:e5': { n: 9, badges: ['guvenilir'], counts: { 'guvenilir': 9 } },
    'b:e8': { n: 11, badges: ['esnaf-dostu'], counts: { 'esnaf-dostu': 11 } },
    'b:e2': { n: 7, badges: ['guvenilir'], counts: { 'guvenilir': 7 } },
    'b:h1': { n: 6, badges: ['guvenilir'], counts: { 'guvenilir': 6 } },
    'b:h7': { n: 4, badges: ['esnaf-dostu'], counts: { 'esnaf-dostu': 4 } }
  },

  queue: { pending: 23, quota: 2, used: 1 },

  posts: [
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
      id: 'p8', cat: 'yardim', scope: 'mahalle', author: 'Nazlı E.', account: '', time: 'Dün',
      likes: 27, helps: 11, liked: false, helped: false,
      text: 'Annem tek başına yaşıyor, bu hafta şehir dışındayım. Kapısını bir ara tıklatıp hâlini sorabilecek biri var mı?',
      comments: [
        { author: 'Derya Y.', text: 'Ben bugün uğrarım, merak etme.' },
        { author: 'Onur P.', text: 'Yarın sabah ben de bakabilirim.' }
      ]
    },
    {
      id: 'p9', cat: 'reklam', scope: 'mahalle', author: 'Hasan Usta Berber', account: 'İşletme', sponsored: true, time: 'Dün',
      likes: 12, helps: 1, liked: false, helped: false,
      text: 'Hafta sonu mahalleliye indirim: zeytinyağı ve bakliyatta %15. Kapıya teslim var, siparişi uygulamadan geçin.',
      comments: [{ author: 'Ayşe D.', text: 'İki kilo nohut ayırır mısın?' }]
    },
    {
      id: 'p10', cat: 'duyuru', scope: 'komsu', hood: 'Osmanağa', author: 'Osmanağa Muhtarı', account: 'Muhtar', time: '2 gün önce',
      likes: 15, helps: 0, liked: false, helped: false,
      text: 'Komşu mahalleden: Osmanağa’da yarın 09:00–13:00 su kesintisi olacak. Ortak toplanma alanı kullanılabilir.',
      comments: []
    },
      { id: 'p13', cat: 'yardim', scope: 'mahalle', author: 'Merve K.', account: '', time: 'Dün',
      likes: 6, helps: 3, liked: false, helped: false,
      text: 'Kombi arızası için güvendiğiniz bir usta var mı? Servis çağırdım ama yarın sabaha söz verdi; ' +
        'akşam için bir öneri olursa çok sevinirim.',
      comments: [{ author: 'Selin K.', text: 'Mehmet Usta’ya yaz, akşam da geliyor.' }] },
    { id: 'p14', cat: 'kayip', scope: 'mahalle', author: 'Merve K.', account: '', time: '2 gün önce',
      likes: 9, helps: 1, liked: false, helped: false,
      text: 'Balkondan muhabbet kuşumuz kaçtı. Sarı-yeşil, “Maviş” diye seslenince geliyor. ' +
        'Osmanağa tarafında gören olursa yazsın.',
      comments: [] }
    ],

  lost: [
    { id: 'l1', name: 'Fıstık', kind: 'Kedi', emoji: '🐈', hood: 'Caferağa', when: 'Dün 21:00',
      desc: 'Gri tekir, kırmızı tasma, sağ kulağı çentikli. Ürkek, yaklaşmaya çalışmayın, oturup bekleyin.',
      place: 'Moda Parkı ve çevresi', sightings: 6, status: 'kayip' },
    { id: 'l2', name: 'Maviş', kind: 'Muhabbet kuşu', emoji: '🦜', hood: 'Osmanağa', when: '5 saat önce',
      desc: 'Mavi-beyaz, “Maviş” diye seslenince geliyor. Balkon ve pencerelere bakabilir misiniz?',
      place: 'Osmanağa, pazar çevresi', sightings: 2, status: 'kayip' },
    { id: 'l3', name: 'Çomar', kind: 'Köpek', emoji: '🐕', hood: 'Caferağa', when: '3 gün önce',
      desc: 'Sarı labrador kırması, tasması yok. Moda Parkı’nda besleniyordu, bulundu.',
      place: 'Moda Parkı', sightings: 11, status: 'bulundu' }
  ],

  events: [
    { id: 'ev1', area: 'mahalle', title: 'Bebek & oyun grubu', age: '0–3 yaş', place: 'Caferağa Kütüphanesi bahçesi',
      when: 'Cumartesi 10:00', date: '2026-12-05', time: '10:00', host: 'Elif Ş.', hostType: 'sakin', cap: 12, joined: 9,
      note: 'Battaniye ve oyuncak getirin. Veli gözetimi zorunlu, fotoğraf çekmek yok.' },
    { id: 'ev2', area: 'mahalle', title: 'Park buluşması', age: '4–7 yaş', place: 'Moda Parkı, büyük salıncak yanı',
      when: 'Pazar 11:00', date: '2026-12-06', time: '11:00', host: 'Derya Y.', hostType: 'sakin', cap: 20, joined: 14,
      note: 'Top, ip ve su getirin. Hava yağmurluysa kütüphane salonuna geçiyoruz.' },
    { id: 'ev3', area: 'ilce', title: 'Masal saati', age: '3–6 yaş', place: 'Caferağa Kütüphanesi',
      when: 'Cumartesi 10:00', date: '2026-12-05', time: '10:00', host: 'Kadıköy Belediyesi', hostType: 'belediye', cap: 20, joined: 20, wait: 2,
      note: 'Kontenjan doldu. Belediye ikinci bir seans açarsa mahalle panosuna düşecek.' },
    { id: 'ev4', area: 'ilce', title: 'Yüzme kursu kaydı', age: '7–12 yaş', place: 'Caferağa Spor Salonu',
      when: 'Başvuru 5 Aralık’a kadar', date: '2026-12-05', time: '09:00', host: 'Moda Spor Kulübü', hostType: 'isletme', cap: 30, joined: 18,
      note: 'İşletme hesabından açılan etkinlik. Ücret ve veli onayı kayıt sırasında belirtilir.' },
    { id: 'ev6', area: 'il', title: 'Boğaz bisiklet turu', age: '18+', place: 'İstanbul — sahil güzergâhı',
      when: '15 Aralık 09:00', date: '2026-12-15', time: '09:00', host: 'İstanbul Büyükşehir Belediyesi', hostType: 'belediye', cap: 200, joined: 96,
      note: 'Şehir geneli etkinlik. Kayıt ücretsiz, kask zorunlu. Buluşma noktası mahalle panosunda.' },
    { id: 'ev7', area: 'il', title: 'Sabah koşusu — Moda sahil', age: '18+', place: 'İstanbul — Moda sahil hattı',
      when: 'Her Pazar 08:00', date: '2026-12-06', time: '08:00', host: 'Moda Spor Kulübü', hostType: 'isletme', cap: 40, joined: 27,
      note: 'İşletme etkinliği: 5 km tempolu koşu, başlangıç seviyesi var. Katılım ücretsiz, kayıt gerekmez.' }
  ],


taksi: [
    { id: 't1', name: 'Moda Taksi Durağı', addr: 'Moda Cad. No:12 yanı', dist: '300 m', cars: 4, hours: '7/24', wa: '905320000301',
      note: 'Durakta genelde 3–4 araç bekliyor. Havaalanı için sabit tarife sorulabilir.' },
    { id: 't2', name: 'Caferağa Taksi', addr: 'Moda Cad. No:47', dist: '550 m', cars: 6, hours: '06:00–01:00', wa: '905320000302',
      note: 'Akşam saatlerinde en kalabalık durak. Bagajlı yolculuk için büyük araç istenebilir.' },
    { id: 't3', name: 'Bahariye Taksi', addr: 'Bahariye Cad. No:70', dist: '800 m', cars: 3, hours: '7/24', wa: '905320000303',
      note: 'Gece nöbetçi durak; 01:00’den sonra mahallede araç bulunan tek durak.' }
  ],

  eczane: {
    hours: '20:00–08:00',
    note: 'Nöbet listesi Kadıköy Eczacı Odası’ndan gelir; değişirse belediye duyurusu mahalle panosuna düşer.',
    list: [
      { name: 'Moda Eczanesi', addr: 'Moda Cad. No:41', dist: '350 m', duty: true },
      { name: 'Caferağa Eczanesi', addr: 'Moda Cad. No:18', dist: '500 m', duty: false },
      { name: 'Bahariye Eczanesi', addr: 'Bahariye Cad. No:64', dist: '750 m', duty: false },
      { name: 'Sahil Eczanesi', addr: 'Moda Cad. No:9', dist: '900 m', duty: false }
    ]
  },

  esnaf: [
    { id: 'e1', name: 'Hasan Usta Berber', kind: 'Berber', emoji: '💈', since: '1994', wa: '905320000101',
      plan: 'Ücretli hesap', ads: 1, addr: 'Moda Cad. No:34', addressOk: true, hoursOpen: '09:00', hoursClose: '19:30', closedDays: [0], open: true,
      allowed: ['Randevu', 'Çalışma saati', 'Kapanış', 'Promosyon'], promo: { used: 1, cap: 1 },
      note: 'Mahallenin berberi. Randevuyla çalışır; saç, sakal ve çocuk kesimi var. Pazartesi kapalı.' },
    { id: 'e2', name: 'Sarıyer Fırını', kind: 'Fırın', emoji: '🥖', since: '2004', wa: '905320000102',
      plan: 'Ücretli hesap', ads: 1, addr: 'Moda Cad. No:56', addressOk: true, hoursOpen: '06:00', hoursClose: '20:30', closedDays: [], open: true,
      allowed: ['Çalışma saati', 'Kapanış', 'Promosyon'], promo: { used: 0, cap: 1 },
      note: 'Sabah 6’da açılıyor. Akşam 20:00’den sonra ekmek yarı fiyat.' },
    { id: 'e3', name: 'Kahveci Kemal', kind: 'Kahve', emoji: '☕', since: '2011', wa: '905320000103',
      plan: 'Ücretsiz hesap', ads: 0, addr: 'Şair Nefi Sk. No:2', addressOk: true, hoursOpen: '08:00', hoursClose: '20:00', closedDays: [], open: false,
      allowed: ['Çalışma saati', 'Kapanış'], promo: { used: 0, cap: 0 },
      note: 'Mahalle kahvesi. Emekli komşular sabah 9’da burada, çay 15 lira.' },
    { id: 'e4', name: 'Moda Eczanesi', kind: 'Eczane', emoji: '💊', since: '1998', wa: '905320000104',
      plan: 'Ücretsiz hesap', ads: 0, addr: 'Moda Cad. No:41', addressOk: true, hoursOpen: '08:30', hoursClose: '21:00', closedDays: [], open: true, duty: true,
      allowed: ['Nöbetçi eczane', 'Çalışma saati', 'Kapanış'], promo: { used: 0, cap: 0 },
      note: 'Nöbetçi olduğu günleri mahalle panosuna yazıyor. Bu gece nöbetçi.' },
    { id: 'e5', name: 'Terzi Ayşe', kind: 'Terzi', emoji: '🧵', since: '2008', wa: '905320000105',
      plan: 'Ücretli hesap', ads: 0, addr: 'Şair Nefi Sk. No:7', addressOk: true, hoursOpen: '09:00', hoursClose: '18:00', closedDays: [0], open: true,
      allowed: ['Durum takibi', 'Randevu', 'Promosyon'], promo: { used: 0, cap: 1 },
      note: 'Mahallenin terzisi. İş emri koduyla takip: alındı → işlemde → hazır → teslim.' },
    { id: 'e6', name: 'Turgut Oto Servis', kind: 'Oto servis', emoji: '🔧', since: '1999', wa: '905320000106',
      plan: 'Ücretli hesap', ads: 0, addr: 'Sanayi Sk. No:4', addressOk: true, hoursOpen: '08:00', hoursClose: '19:00', closedDays: [0], open: true,
      allowed: ['Durum takibi', 'Randevu', 'Promosyon'], promo: { used: 0, cap: 1 },
      note: 'Periyodik bakım, fren ve motor işleri. İş emri koduyla takip; kapıya çekici yönlendirmesi var.' },
    { id: 'e7', name: 'Moda Teknik Servis', kind: 'Teknik servis', emoji: '🛠️', since: '2015', wa: '905320000107',
      plan: 'Ücretli hesap', ads: 0, addr: 'Bahariye Cad. No:19', addressOk: true, hoursOpen: '09:00', hoursClose: '19:00', closedDays: [0], open: true,
      allowed: ['Durum takibi', 'Promosyon'], promo: { used: 0, cap: 1 },
      note: 'Beyaz eşya ve kombi tamiri. Cihaz bırakırken kod verir; durumu Mahallem’den takip edersin.' },
    { id: 'e8', name: 'Kuaför Seda', kind: 'Kuaför', emoji: '💇', since: '2016', wa: '905320000108',
      plan: 'Ücretli hesap', ads: 1, addr: 'Moda Cad. No:58', addressOk: true, hoursOpen: '09:30', hoursClose: '19:00', closedDays: [1], open: true,
      allowed: ['Randevu', 'Promosyon'], promo: { used: 1, cap: 1 },
      note: 'Saç, boya ve gelin başı. Randevuyla çalışır; çocuk kesimi de yapılır.' },
    { id: 'e9', name: 'Nalbur Hüseyin', kind: 'Nalbur', emoji: '🔩', since: '1991', wa: '905320000109',
      plan: 'Ücretsiz hesap', ads: 0, addr: 'Şair Nefi Sk. No:14', addressOk: true, hoursOpen: '08:00', hoursClose: '19:30', closedDays: [0], open: true,
      allowed: ['Çalışma saati', 'Kapanış', 'Promosyon'], promo: { used: 0, cap: 0 },
      note: 'Hırdavat, boya, anahtar. Acil ihtiyaçta kapıyı çal; gece de açar.' },
    { id: 'e10', name: 'Moda Kahve', kind: 'Kafe', emoji: '☕', since: '2019', wa: '905320000110',
      plan: 'Ücretsiz hesap', ads: 0, addr: 'Moda Sahili No:3', addressOk: true, hoursOpen: '08:00', hoursClose: '21:00', closedDays: [], open: true,
      allowed: ['Çalışma saati', 'Promosyon'], promo: { used: 0, cap: 0 },
      note: 'Sahilde küçük kafe. Sabah 8’de açılır, ev yapımı kek ve filtre kahve.' },
    { id: 'e11', name: 'Deniz Petshop', kind: 'Petshop', emoji: '🐾', since: '2012', wa: '905320000111',
      plan: 'Ücretsiz hesap', ads: 0, addr: 'Moda Cad. No:71', addressOk: true, hoursOpen: '10:00', hoursClose: '20:00', closedDays: [0], open: false,
      allowed: ['Çalışma saati', 'Promosyon'], promo: { used: 0, cap: 0 },
      note: 'Mama, kum ve kuş yemi. Mahalle kedileri için kapıda su kabı var.' },
    { id: 'e12', name: 'Şair Nefi Kasabı', kind: 'Kasap', emoji: '🥩', since: '2003', wa: '905320000112',
      plan: 'Ücretsiz hesap', ads: 0, addr: 'Şair Nefi Sk. No:3', addressOk: true, hoursOpen: '07:00', hoursClose: '19:00', closedDays: [0], open: true,
      allowed: ['Çalışma saati', 'Kapanış', 'Promosyon'], promo: { used: 0, cap: 0 },
      note: 'Günlük kıyma ve kuşbaşı. Telefonla sipariş verip gelirken alabilirsin.' },
    { id: 'e13', name: 'Saatçi Necati', kind: 'Saatçi', emoji: '⌚', since: '1988', wa: '905320000113',
      plan: 'Ücretsiz hesap', ads: 0, addr: 'Bahariye Cad. No:27', addressOk: true, hoursOpen: '09:00', hoursClose: '18:30', closedDays: [0], open: true,
      allowed: ['Durum takibi', 'Promosyon'], promo: { used: 0, cap: 0 },
      note: 'Pil, kordon ve mekanik tamir. Saatini bırakırken kod alırsın, durumu Mahallem’den bakarsın.' },
    { id: 'e14', name: 'Moda Veteriner', kind: 'Veteriner', emoji: '🐾', since: '2014', wa: '905320000114',
      plan: 'Ücretli hesap', ads: 0, addr: 'Moda Cad. No:61', addressOk: true, hoursOpen: '10:00', hoursClose: '19:00', closedDays: [0], open: true,
      allowed: ['Randevu', 'Promosyon'], promo: { used: 0, cap: 1 },
      note: 'Kedi köpek muayenesi, aşı ve kısırlaştırma. Randevuyla çalışır; acil çağrıda kapıyı açar.' },
    { id: 'e15', name: 'Güzellik Salonu Elif', kind: 'Güzellik', emoji: '💅', since: '2018', wa: '905320000115',
      plan: 'Ücretli hesap', ads: 0, addr: 'Bahariye Cad. No:42', addressOk: true, hoursOpen: '09:00', hoursClose: '19:00', closedDays: [0], open: true,
      allowed: ['Randevu', 'Promosyon'], promo: { used: 0, cap: 1 },
      note: 'Cilt bakımı, manikür ve ağda. Randevuyla çalışır; mahalleliye hafta içi indirim.' },
    { id: 'e16', name: 'Ayakkabı Tamircisi Kemal', kind: 'Ayakkabı tamircisi', emoji: '👞', since: '1996', wa: '905320000116',
      plan: 'Ücretsiz hesap', ads: 0, addr: 'Şair Nefi Sk. No:21', addressOk: true, hoursOpen: '08:30', hoursClose: '18:30', closedDays: [0], open: false,
      allowed: ['Durum takibi', 'Promosyon'], promo: { used: 0, cap: 0 },
      note: 'Taban, topuk ve fermuar tamiri. Ayakkabıyı bırakırken iş emri kodu verir.' },
    { id: 'e17', name: 'Halı Yıkama Moda', kind: 'Halı yıkama', emoji: '🧼', since: '2010', wa: '905320000117',
      plan: 'Ücretsiz hesap', ads: 0, addr: 'Sanayi Sk. No:12', addressOk: true, hoursOpen: '08:00', hoursClose: '18:00', closedDays: [0], open: true,
      allowed: ['Durum takibi', 'Promosyon'], promo: { used: 0, cap: 0 },
      note: 'Halı, kilim ve yorgan yıkama. Teslim alma ve teslim tarihi iş emri koduyla takip edilir.' },
    { id: 'e18', name: 'Marangoz İsmail', kind: 'Marangoz', emoji: '🪚', since: '2001', wa: '905320000118',
      plan: 'Ücretsiz hesap', ads: 0, addr: 'Sanayi Sk. No:7', addressOk: true, hoursOpen: '08:00', hoursClose: '18:00', closedDays: [0], open: false,
      allowed: ['Durum takibi', 'Promosyon'], promo: { used: 0, cap: 0 },
      note: 'Mobilya tamiri, raf ve kapı yapımı. İşe başlarken kod verir, aşamaları takip edebilirsin.' },
    { id: 'e19', name: 'Bisiklet Servisi Pedal', kind: 'Bisiklet servisi', emoji: '🚲', since: '2017', wa: '905320000119',
      plan: 'Ücretsiz hesap', ads: 0, addr: 'Moda Sahili No:14', addressOk: true, hoursOpen: '10:00', hoursClose: '19:00', closedDays: [0], open: false,
      allowed: ['Durum takibi', 'Promosyon'], promo: { used: 0, cap: 0 },
      note: 'Bisiklet bakımı, fren ve vites ayarı. Bisikleti bırakan iş emri kodunu alır.' },
    { id: 'e20', name: 'Caferağa Diş Kliniği', kind: 'Klinik', emoji: '🦷', since: '2013', wa: '905320000120',
      plan: 'Ücretli hesap', ads: 0, addr: 'Bahariye Cad. No:51', addressOk: true, hoursOpen: '09:00', hoursClose: '18:00', closedDays: [0,6], open: true,
      allowed: ['Randevu', 'Promosyon'], promo: { used: 0, cap: 1 },
      note: 'Diş muayenesi, dolgu ve temizlik. Randevuyla çalışır; acil ağrıda aynı gün yer açılır.' },
    { id: 'e21', name: 'Moda Lokantası', kind: 'Restoran', emoji: '🍽️', since: '2015', wa: '905320000121',
      plan: 'Ücretli hesap', ads: 1, addr: 'Moda Cad. No:42', addressOk: true,
      hoursOpen: '11:00', hoursClose: '23:00', closedDays: [], open: true,
      allowed: ['Çalışma saati', 'Promosyon', 'Ekip'], promo: { used: 0, cap: 1 },
      note: 'Ev yemeği ve ızgara. Öğle servisi 12:00–15:00, akşam 18:00–22:30. Hafta sonu rezervasyon önerilir.' }
  ],

  randevu: {
    isletmeId: 'e1',
    services: [
      { id: 'sac', name: 'Saç kesimi', min: 30, price: '250 ₺' },
      { id: 'sakal', name: 'Sakal tıraşı', min: 15, price: '120 ₺' },
      { id: 'sac-sakal', name: 'Saç + sakal', min: 45, price: '330 ₺' },
      { id: 'cocuk', name: 'Çocuk kesimi', min: 20, price: '150 ₺' }
    ],
    staff: [
      { id: 'hasan', name: 'Hasan Usta' },
      { id: 'emre', name: 'Emre (çırak)' }
    ],
    days: [
      { id: 'bugun', name: 'Bugün', sub: 'Çarşamba' },
      { id: 'yarin', name: 'Yarın', sub: 'Perşembe' },
      { id: 'cmt', name: 'Cumartesi', sub: 'Yoğun gün' }
    ],
    hours: ['09:00', '09:30', '10:00', '10:30', '11:00', '11:30', '12:00', '12:30',
      '13:00', '13:30', '14:00', '14:30', '15:00', '15:30', '16:00', '16:30',
      '17:00', '17:30', '18:00', '18:30', '19:00'],
    note: 'Randevu 30 dakikalık dilimlerle alınır. 10 dakikadan fazla gecikmede sıra kaybedilir; ' +
      'haber vermeden gelinmezse bir sonraki randevu için öncelik verilmez.'
  },
  randevuBiz: {
    e8: {
      services: [
        { id: 'kesim', name: 'Saç kesimi', min: 30, price: '300 ₺' },
        { id: 'fon', name: 'Fön', min: 20, price: '180 ₺' },
        { id: 'boya', name: 'Boya', min: 90, price: '900 ₺' },
        { id: 'gelin', name: 'Gelin başı', min: 120, price: '1.200 ₺' }
      ],
      staff: [{ id: 'seda', name: 'Seda' }, { id: 'ayse', name: 'Ayşe' }],
      hours: ['09:30', '10:00', '10:30', '11:00', '11:30', '12:00', '12:30', '13:00', '13:30', '14:00', '14:30', '15:00', '15:30', '16:00', '16:30', '17:00', '17:30', '18:00', '18:30'],
      note: 'Kuaför randevusu 30 dakikalık dilimlerle alınır. Boya ve gelin başı için 1–2 saat ayırın; Salı–Pazar 09:30–19:00.'
    },
    e14: {
      services: [
        { id: 'muayene', name: 'Muayene', min: 20, price: '400 ₺' },
        { id: 'asi', name: 'Aşı', min: 15, price: '250 ₺' },
        { id: 'tirnak', name: 'Tırnak kesimi', min: 10, price: '150 ₺' },
        { id: 'danisma', name: 'Kısırlaştırma danışmanlığı', min: 30, price: '300 ₺' }
      ],
      staff: [{ id: 'selin', name: 'Dr. Selin' }, { id: 'mert', name: 'Asistan Mert' }],
      hours: ['10:00', '10:30', '11:00', '11:30', '12:00', '12:30', '13:00', '13:30', '14:00', '14:30', '15:00', '15:30', '16:00', '16:30', '17:00', '17:30', '18:00', '18:30'],
      note: 'Veteriner randevusu 20 dakikalık dilimlerle alınır. Acil durumda WhatsApp’tan yazın; Pazartesi–Cumartesi 10:00–19:00.'
    },
    e20: {
      services: [
        { id: 'muayene', name: 'Muayene', min: 20, price: '350 ₺' },
        { id: 'dolgu', name: 'Dolgu', min: 40, price: '700 ₺' },
        { id: 'temizlik', name: 'Diş temizliği', min: 30, price: '900 ₺' },
        { id: 'rontgen', name: 'Röntgen', min: 10, price: '200 ₺' }
      ],
      staff: [{ id: 'emre', name: 'Dr. Emre' }, { id: 'deniz', name: 'Dr. Deniz' }],
      hours: ['09:00', '09:30', '10:00', '10:30', '11:00', '11:30', '12:00', '12:30', '13:00', '13:30', '14:00', '14:30', '15:00', '15:30', '16:00', '16:30', '17:00', '17:30'],
      note: 'Diş randevusu 20 dakikalık dilimlerle alınır. Röntgen ve dolgu için ek süre ayrılır; Pazartesi–Cuma 09:00–18:00.'
    },
    e15: {
      services: [
        { id: 'cilt', name: 'Cilt bakımı', min: 45, price: '650 ₺' },
        { id: 'manikur', name: 'Manikür', min: 30, price: '300 ₺' },
        { id: 'agda', name: 'Ağda', min: 20, price: '250 ₺' },
        { id: 'kas', name: 'Kaş alımı', min: 10, price: '120 ₺' }
      ],
      staff: [{ id: 'elif', name: 'Elif' }, { id: 'nur', name: 'Nur' }],
      hours: ['09:00', '09:30', '10:00', '10:30', '11:00', '11:30', '12:00', '12:30', '13:00', '13:30', '14:00', '14:30', '15:00', '15:30', '16:00', '16:30', '17:00', '17:30', '18:00', '18:30'],
      note: 'Bakım randevuları 30 dakikalık dilimlerle alınır; cilt bakımı 45 dk sürer. Pazartesi–Cumartesi 09:00–19:00.'
    }
  },
  randevular: [
    { id: 'ap1', day: 'bugun', time: '10:00', staff: 'hasan', service: 'sac', who: 'Mert K.', durum: 'onayli', mine: false, biz: 'e1' },
    { id: 'ap2', day: 'bugun', time: '10:30', staff: 'hasan', service: 'sac-sakal', who: 'Selin K.', durum: 'onayli', mine: false, biz: 'e1' },
    { id: 'ap3', day: 'bugun', time: '11:00', staff: 'hasan', service: 'sakal', who: 'Ali D.', durum: 'onayli', mine: false, biz: 'e1' },
    { id: 'ap4', day: 'bugun', time: '13:00', staff: 'hasan', service: 'sac', who: 'Rezerve', durum: 'onayli', mine: false, biz: 'e1' },
    { id: 'ap5', day: 'bugun', time: '15:30', staff: 'hasan', service: 'cocuk', who: 'Derya Y.', durum: 'onayli', mine: false, biz: 'e1' },
    { id: 'ap6', day: 'bugun', time: '16:00', staff: 'hasan', service: 'sac', who: 'Zeynep A.', durum: 'bekliyor', mine: false, biz: 'e1' },
    { id: 'ap7', day: 'bugun', time: '09:30', staff: 'emre', service: 'sac', who: 'Burak T.', durum: 'onayli', mine: false, biz: 'e1' },
    { id: 'ap8', day: 'bugun', time: '10:30', staff: 'emre', service: 'sakal', who: 'Kerem S.', durum: 'onayli', mine: false, biz: 'e1' },
    { id: 'ap9', day: 'yarin', time: '11:00', staff: 'hasan', service: 'sac', who: 'Ayşe N.', durum: 'onayli', mine: false, biz: 'e1' },
    { id: 'ap10', day: 'yarin', time: '14:00', staff: 'emre', service: 'sac-sakal', who: 'Cem Y.', durum: 'bekliyor', mine: false, biz: 'e1' }
  ],

  bildirimler: [
    { id: 'n1', aud: 'sakin', kind: 'randevu', text: 'Randevun onaylandı · Bugün 14:00 · Hasan Usta Berber', at: '2 saat önce', read: false, view: 'randevu' },
    { id: 'n2', aud: 'sakin', kind: 'mesaj', text: 'Kadıköy Belediyesi yeni bir mesaj gönderdi', at: '3 saat önce', read: false, view: 'mesajlar' },
    { id: 'n3', aud: 'sakin', kind: 'duyuru', text: 'İtfaiye: Moda sahilinde kontrolü tatbikat 15:00–15:30', at: 'dün', read: true, view: 'resmi' },
    { id: 'n4', aud: 'sakin', kind: 'etkinlik', text: 'Yarın 10:00 Masal saati · Caferağa Kütüphanesi', at: 'dün', read: true, view: 'etkinlik' },
    { id: 'n5', aud: 'isletme', kind: 'randevu', text: 'Zeynep A. 16:00 için randevu istedi', at: '12 dk önce', read: false, view: 'isletme' },
    { id: 'n6', aud: 'isletme', kind: 'mesaj', text: 'Merve K. sana yeni bir mesaj gönderdi', at: '1 saat önce', read: false, view: 'mesajlar' },
    { id: 'n7', aud: 'kurum', kind: 'rapor', text: 'Yeni bildirim: “Kartınız kopyalandı” aramaları', at: '3 saat önce', read: false, view: 'kurum' },
    { id: 'n8', aud: 'kurum', kind: 'mesaj', text: 'Merve K. belediyeye mesaj gönderdi', at: 'dün', read: true, view: 'mesajlar' }
  ],

  threadler: [
    { id: 't1', with: 'Kadıköy Belediyesi', type: 'kurum', emoji: '🏛️', unread: 1,
      messages: [
        { id: 'm1', from: 'them', text: 'Merhaba Merve, Caferağa’daki asfalt çalışması Cuma başlıyor. Moda Caddesi 09:00–17:00 arası tek yönlü olacak.', at: 'Dün 16:20' },
        { id: 'm2', from: 'me', text: 'Bilgi için teşekkürler. Okul servisleri etkilenecek mi?', at: 'Dün 17:05' },
        { id: 'm3', from: 'them', text: 'Servis güzergâhı Bahariye’ye alındı, muhtarlıkla paylaştık.', at: 'Bugün 09:10' }
      ] },
    { id: 't2', with: 'Hasan Usta Berber', type: 'isletme', emoji: '💈', unread: 0,
      messages: [
        { id: 'm4', from: 'them', text: 'Yarın 10:00 randevun için kapıyı erken açıyorum, gelebilirsin.', at: 'Bugün 11:40' },
        { id: 'm5', from: 'me', text: 'Tamam, teşekkürler Hasan Usta.', at: 'Bugün 11:52' }
      ] }
  ],

  moduller: [
    { id: 'randevu', name: 'Randevu yönetimi', emoji: '📅', price: 149, dur: 'Yayında',
      for: ['Berber', 'Kuaför', 'Güzellik', 'Veteriner', 'Klinik', 'Spor salonu'],
      desc: 'Hizmet, personel, gün ve saat seçimi; onay/iptal, “Randevularım” ve bildirim.',
      features: ['Gün ve personel takvimi', 'Onay / iptal', 'Walk-in kutusu', 'Sakin “Randevularım”'] },
    { id: 'durum', name: 'Durum takibi', emoji: '🔧', price: 129, dur: 'Yayında',
      for: ['Terzi', 'Oto servis', 'Teknik servis', 'Ayakkabı tamircisi', 'Saatçi', 'Halı yıkama'],
      desc: 'İş emri kodu ile müşteri durum sorgular: alındı → işlemde → hazır → teslim.',
      features: ['İş emri kodu', '4 aşamalı durum', 'Sakin sorgu ekranı', 'Durum bildirimi'] },
    { id: 'sayfa', name: 'Tek sayfa web sitesi', emoji: '🌐', price: 49, dur: 'Yayında',
      for: ['Tüm işletmeler'],
      desc: 'Mahallem içinde barındırılan tek sayfalık vitrin. Domain/hosting yok; tek linkle paylaşılır.',
      features: ['Tek sayfa vitrin', 'Paylaşılabilir link', 'Hizmet & fiyat', 'WhatsApp butonu'] },
    { id: 'teslim', name: 'Sipariş & teslim', emoji: '📦', price: 99, dur: 'Yakında',
      for: ['Manav', 'Kasap', 'Fırın', 'Çiçekçi', 'Market'],
      desc: 'Sipariş notu, hazır bildirimi ve kapıya teslim durumu.',
      features: ['Sipariş notu', 'Hazır bildirimi', 'Teslim durumu'] },
    { id: 'masa', name: 'Masa & rezervasyon', emoji: '🍽️', price: 179, dur: 'Yakında',
      for: ['Kafe', 'Restoran', 'Çay bahçesi'],
      desc: 'Masa doluluk takvimi ve komşuya rezervasyon.',
      features: ['Masa planı', 'Rezervasyon saati', 'Doluluk'] },
    { id: 'sira', name: 'Kuyruk / sıra numarası', emoji: '🎫', price: 79, dur: 'Yayında',
      for: ['Berber', 'Kuaför', 'Veteriner', 'Nalbur'],
      desc: 'Gelen müşteriye sıra numarası; kaç kişi kaldığını görür.',
      features: ['Sıra numarası', 'Tahmini bekleme', 'Sıra bildirimi'] },
    { id: 'emanet', name: 'Emanet defteri', emoji: '🧾', price: 89, dur: 'Yakında',
      for: ['Teknik servis', 'Oto servis', 'Saatçi', 'Kuyumcu'],
      desc: 'Tamir için bırakılan eşyanın fotoğraflı kaydı ve teslim imzası.',
      features: ['Fotoğraflı kayıt', 'Teslim imzası', 'Eşya listesi'] },
    { id: 'aidat', name: 'Aidat & taksit', emoji: '💳', price: 199, dur: 'Yakında',
      for: ['Kurs', 'Spor salonu', 'Sürücü kursu', 'Etüt merkezi'],
      desc: 'Aylık aidat/taksit hatırlatması ve ödeme durumu (ödeme almaz).',
      features: ['Taksit planı', 'Hatırlatma', 'Ödeme durumu'] },
    { id: 'stok', name: 'Stok & fiyat listesi', emoji: '🏷️', price: 109, dur: 'Yakında',
      for: ['Bakkal', 'Nalbur', 'Petshop', 'Kırtasiye'],
      desc: 'Güncel fiyat listesi ve stokta yok bildirimi.',
      features: ['Fiyat listesi', 'Stok durumu', 'Yoksa haber ver'] },
    { id: 'sadakat', name: 'Komşuya indirim', emoji: '🎁', price: 119, dur: 'Yayında',
      for: ['Tüm işletmeler'],
      desc: 'Mahalleliye özel kupon ve tekrar gelen komşuya indirim.',
      features: ['Kupon kodu', 'Kullanım sayacı', 'Mahalleliye özel'] },
    { id: 'servis', name: 'Servis & arıza bildirimi', emoji: '📞', price: 139, dur: 'Yakında',
      for: ['Beyaz eşya servisi', 'Klima & kombi', 'Elektrikçi', 'Tesisatçı'],
      desc: 'Müşteri arıza fotoğrafı ve adres notu gönderir; servis randevu verir.',
      features: ['Arıza fotoğrafı', 'Servis randevusu', 'İş notu'] },
    { id: 'kurs', name: 'Kurs & yoklama', emoji: '🎓', price: 159, dur: 'Yakında',
      for: ['Kurs', 'Etüt merkezi', 'Müzik okulu', 'Dil kursu'],
      desc: 'Sınıf listesi, yoklama ve veliye bilgilendirme.',
      features: ['Sınıf listesi', 'Yoklama', 'Veliye not'] },
    { id: 'vardiya', name: 'Personel & vardiya', emoji: '🕒', price: 149, dur: 'Yayında',
      for: ['Berber', 'Kuaför', 'Kafe', 'Fırın', 'Market'],
      desc: 'Haftalık vardiya planı; personel kendi vardiyasını görür, devir notu ekler.',
      features: ['Haftalık vardiya', 'Personel görünümü', 'Mola & devir notu', 'İzin talebi'] },
    { id: 'ekip', name: 'Personel yönetimi', emoji: '👥', price: 199, dur: 'Yayında',
      for: ['Berber', 'Kuaför', 'Kafe', 'Klinik', 'Oto servis'],
      desc: 'Kullanıcı numarasıyla personel ekle, modül ata. Personel şehir dışında olsa da bulunur.',
      features: ['Kullanıcı no ile ekleme', 'Modül atama', 'Rol & yetki', 'Personel listesi'] },
    { id: 'atama', name: 'İş atama & takip', emoji: '📌', price: 149, dur: 'Yayında',
      for: ['Berber', 'Kuaför', 'Klinik', 'Oto servis', 'Terzi', 'Kafe'],
      desc: 'İşletme personele görev verir; personel durumu günceller, işletme takip eder.',
      features: ['Görev oluştur', 'Personel durum günceller', 'Not & iz', 'İşletme takibi'] },
    { id: 'mesai', name: 'Mesai & izin', emoji: '🗓️', price: 99, dur: 'Yayında',
      for: ['Tüm işletmeler'],
      desc: 'Personel izin/mesai talebi açar; işletme onaylar veya reddeder.',
      features: ['İzin talebi', 'Onay / red', 'Talep geçmişi'] },
    { id: 'rapor', name: 'Personel raporu', emoji: '📊', price: 89, dur: 'Yakında',
      for: ['Berber', 'Kuaför', 'Kafe', 'Market'],
      desc: 'Vardiya doluluk, görev tamamlama ve izin özeti.',
      features: ['Görev özeti', 'Vardiya doluluk', 'İzin özeti'] },
    { id: 'siparis', name: 'Sipariş toplama', emoji: '🧾', price: 129, dur: 'Yakında',
      for: ['Market', 'Fırın', 'Manav', 'Kasap', 'Çiçekçi'],
      desc: 'Telefon/WhatsApp siparişini tek listede topla, hazır olunca personeli işaretle.',
      features: ['Sipariş listesi', 'Personel işaretle', 'Teslim durumu'] },
    { id: 'anket', name: 'Memnuniyet anketi', emoji: '⭐', price: 69, dur: 'Yakında',
      for: ['Tüm işletmeler'],
      desc: 'İş sonrası 1 soruluk anket; mahalle ortalamasında görünür.',
      features: ['1 soruluk anket', 'Ortalama puan', 'Yorum özeti'] },
    { id: 'etkinlik', name: 'Etkinlik & duyuru', emoji: '📣', price: 89, dur: 'Yayında',
      for: ['Kafe', 'Kurs', 'Spor salonu', 'Kitapçı'],
      desc: 'İşletme etkinliği açıp mahalle ve ilçe akışında görünmek.',
      features: ['Etkinlik açma', 'Mahalle akışı', 'İlçe görünümü'] }
  ],

  isler: [
    { id: 'i1', kod: 'TF-1042', musteri: 'Merve K.', is_: 'Elbise boyu kısaltma', fiyat: '180 ₺', durum: 1, tarih: 'Bugün 09:20', biz: 'e5' },
    { id: 'i2', kod: 'TF-1041', musteri: 'Selin K.', is_: 'Pantolon paça', fiyat: '120 ₺', durum: 2, tarih: 'Bugün 08:40', biz: 'e5' },
    { id: 'i3', kod: 'TF-1040', musteri: 'Hüseyin A.', is_: 'Ceket astar değişimi', fiyat: '350 ₺', durum: 0, tarih: 'Dün 17:10', biz: 'e5' }
  ],

  /* personel: işletmenin kullanıcı numarasıyla eklediği sakinler */
  kullanicilar: [
    { no: 'MH-4821', name: 'Merve K.', sehir: 'İstanbul', not: 'Bu hesap' },
    { no: 'MH-9901', name: 'Yeni Üye', sehir: 'İstanbul', not: 'Doğrulanmamış' },
    { no: 'MH-6605', name: 'Derya Y.', sehir: 'İstanbul', not: '' },
    { no: 'MH-1187', name: 'Selin K.', sehir: 'Ankara', not: 'Şehir dışı' },
    { no: 'MH-6602', name: 'Hüseyin A.', sehir: 'İstanbul', not: '' },
    { no: 'MH-6606', name: 'Ayşe Yılmaz', sehir: 'İstanbul', not: '' },
    { no: 'MH-5201', name: 'Hasan Usta', sehir: 'İstanbul', not: 'İşletme sahibi' },
    { no: 'MH-9034', name: 'Barış Demir', sehir: 'İzmir', not: 'Şehir dışı' },
    { no: 'MH-7312', name: 'Elif Kaya', sehir: 'Bursa', not: 'Şehir dışı' },
    { no: 'MH-3345', name: 'Zeynep Arslan', sehir: 'İstanbul', not: '' },
    { no: 'MH-7711', name: 'Elif Öğretmen', sehir: 'İstanbul', not: '' },
    { no: 'MH-7788', name: 'Deniz Şahin', sehir: 'İstanbul', not: '' },
    { no: 'MH-6801', name: 'Cem Aydın', sehir: 'İstanbul', not: '' },
    { no: 'MH-6802', name: 'Ece Aydın', sehir: 'İstanbul', not: '' },
    { no: 'MH-6803', name: 'Burak Şen', sehir: 'İstanbul', not: '' },
    { no: 'MH-6804', name: 'Ayşe Demir', sehir: 'İstanbul', not: '' },
    { no: 'MH-6620', name: 'Kerem Yıldız', sehir: 'İstanbul', not: '' },
    { no: 'MH-6603', name: 'Selin Koç', sehir: 'İstanbul', not: '' },
    { no: 'MH-6607', name: 'Emre Taş', sehir: 'İstanbul', not: '' },
    { no: 'MH-6808', name: 'Meltem Akyol', sehir: 'İstanbul', not: '' },
    { no: 'MH-7005', name: 'Ayşe Korkmaz', sehir: 'İstanbul', not: 'Terzi Ayşe kurucusu' },
    { no: 'MH-7008', name: 'Seda Yılmaz', sehir: 'İstanbul', not: 'Kuaför Seda kurucusu' },
    { no: 'MH-7010', name: 'Ceren Aydın', sehir: 'İstanbul', not: 'Moda Kahve kurucusu' },
    { no: 'MH-7014', name: 'Dr. Ayşe Yavuz', sehir: 'İstanbul', not: 'Moda Veteriner kurucusu' },
    { no: 'MH-7015', name: 'Gülşen Yıldız', sehir: 'İstanbul', not: 'Güzellik Salonu Elif kurucusu' },
    { no: 'MH-7016', name: 'Kemal Öztürk', sehir: 'İstanbul', not: 'Ayakkabı Tamircisi Kemal kurucusu' },
    { no: 'MH-7017', name: 'Murat Yıldırım', sehir: 'İstanbul', not: 'Halı Yıkama Moda kurucusu' },
    { no: 'MH-7020', name: 'Dr. Cemil Kaya', sehir: 'İstanbul', not: 'Caferağa Diş Kliniği kurucusu' },
    { no: 'MH-7002', name: 'Mehmet Sarı', sehir: 'İstanbul', not: 'Sarıyer Fırını kurucusu' }
  ],

  personel: [
    { id: 'per1', bizId: 'e1', userNo: 'MH-6620', name: 'Kerem Yıldız', role: 'Çırak',
      mods: ['vardiya', 'atama'], sehir: 'İstanbul', since: '2025',
      vardiya: ['Cmt 10:00–18:00'] },
    { id: 'per2', bizId: 'e1', userNo: 'MH-6603', name: 'Selin Koç', role: 'Yarı zamanlı berber',
      mods: ['vardiya'], sehir: 'İstanbul', since: '2025',
      vardiya: ['Cum 10:00–16:00', 'Cmt 10:00–18:00'] },
    { id: 'per3', bizId: 'e1', userNo: 'MH-6607', name: 'Emre Taş', role: 'Kasa & karşılama',
      mods: ['vardiya', 'atama', 'mesai'], sehir: 'İstanbul', since: '2024',
      vardiya: ['Pzt 09:00–19:00', 'Sal 09:00–19:00', 'Çar 12:00–19:00'] },
    { id: 'per4', bizId: 'e21', userNo: 'MH-6802', name: 'Ece Aydın', role: 'Servis şefi',
      mods: ['vardiya', 'mesai'], sehir: 'İstanbul', since: '2019',
      vardiya: ['Pzt 11:00–15:00', 'Çar 17:00–23:00', 'Cmt 11:00–23:00'] },
    { id: 'per5', bizId: 'e21', userNo: 'MH-6803', name: 'Burak Şen', role: 'Mutfak yardımcısı',
      mods: ['vardiya', 'atama'], sehir: 'İstanbul', since: '2025',
      vardiya: ['Sal 12:00–20:00', 'Cmt 11:00–19:00'] },
    { id: 'per6', bizId: 'e21', userNo: 'MH-6804', name: 'Ayşe Demir', role: 'Garson',
      mods: ['vardiya', 'mesai'], sehir: 'İstanbul', since: '2026',
      vardiya: ['Pzt 17:00–23:00', 'Cum 17:00–23:00'] }
  ],

  sira: {
    e1: { next: 9, list: [
      { no: 6, user: 'Merve K.', at: '11:40', durum: 'bekliyor' },
      { no: 7, user: 'Selin K.', at: '11:44', durum: 'bekliyor' },
      { no: 8, user: 'Derya Y.', at: '11:47', durum: 'cagrildi' }
    ] },
    e9: { next: 4, list: [] }
  },

  talepler: [
    { id: 'tl1', user: 'Merve K.', title: 'Lavabo gideri tıkandı, usta arıyorum', cat: 'Tesisat',
      note: 'Mutfak lavabosu yavaş akıyor; akşam 18:00’den sonra müsaitim. Mahalle içinde usta arıyorum.',
      when: '2 saat önce', durum: 'acik', teklifler: [{ bizId: 'h3', bizName: 'Ramazan Yalçın', at: '1 saat önce' }] },
    { id: 'tl2', user: 'Selin K.', title: 'Taşınma için 2 kişi arıyorum (cumartesi)', cat: 'Taşıma',
      note: '1+1 ev, asansörsüz 3. kat. Cumartesi sabah 2 saatlik iş. Mahalle içi, kısa mesafe.',
      when: 'Dün', durum: 'acik', teklifler: [] },
    { id: 'tl3', user: 'Derya Y.', title: 'Çocuk odası için dolap montajı', cat: 'Montaj',
      note: '2 kapaklı dolap geldi; kurulum için marangoz/ montaj ustası arıyorum. Malzeme hazır.',
      when: '2 gün önce', durum: 'acik', teklifler: [{ bizId: 'e18', bizName: 'Marangoz İsmail', at: 'Dün' }] }
  ],

  geribildirim: [
    { id: 'gb1', bizId: 'e1', from: 'Selin K.', tags: ['İlgili', 'Temiz'], read: false,
      note: 'Saç kesimi tam istediğim gibi oldu, teşekkürler. Kuyruk biraz uzundu ama değdi.',
      when: 'Dün' },
    { id: 'gb2', bizId: 'e1', from: 'Derya Y.', tags: ['Hızlı'], read: true,
      note: 'Randevuya tam saatinde başladı; iş çıkışı uğrayanlar için ideal.', when: '3 gün önce' }
  ],

  sadakat: {
    e1: { hedef: 5, kartlar: { 'Merve K.': 3, 'Selin K.': 5, 'Derya Y.': 2 } },
    e10: { hedef: 6, kartlar: { 'Merve K.': 2, 'Derya Y.': 4 } },
    e2: { hedef: 5, kartlar: { 'Merve K.': 1 } }
  },

  gruplar: [
    {
      id: 'gr1', name: 'Moda Sitesi Yönetimi', type: 'Site Yönetimi', kod: 'MODA-SITE',
      mods: ['kasa', 'anket', 'sikayet', 'ariza', 'toplanti', 'rezervasyon', 'foto'],
      desc: 'A ve B blok ortak alanları, aidat ve bakım işleri için özel grup. Yalnızca üye numaralarıyla katılım.',
      kurucu: 'Elif Kaya', createdAt: '3 hafta önce',
      members: [
        { no: 'MH-7312', name: 'Elif Kaya', role: 'kurucu', joined: '3 hafta önce' },
        { no: 'MH-4821', name: 'Merve K.', role: 'üye', joined: '3 hafta önce' },
        { no: 'MH-6605', name: 'Derya Y.', role: 'üye', joined: '2 hafta önce' },
        { no: 'MH-1187', name: 'Selin K.', role: 'üye', joined: '2 hafta önce' }
      ],
      invites: [{ no: 'MH-6602', name: 'Hüseyin A.', at: 'Dün' }, { no: 'MH-6606', name: 'Ayşe Yılmaz', at: 'Dün' }],
      kasa: [
        { id: 'k1', tip: 'gelir', kat: 'Aidat', baslik: 'Aralık aidatı · 3 hane', tutar: 3600, tarih: '1 Aralık', by: 'Elif Kaya' },
        { id: 'k2', tip: 'gider', kat: 'Bakım', baslik: 'Asansör bakımı', tutar: 1400, tarih: '28 Kasım', by: 'Elif Kaya' },
        { id: 'k3', tip: 'gider', kat: 'Temizlik', baslik: 'Merdiven temizliği', tutar: 900, tarih: '25 Kasım', by: 'Elif Kaya' }
      ],
      aidat: [
        { no: 'MH-4821', name: 'Merve K.', ay: 'Aralık', durum: 'odendi' },
        { no: 'MH-7312', name: 'Elif Kaya', ay: 'Aralık', durum: 'odendi' },
        { no: 'MH-6605', name: 'Derya Y.', ay: 'Aralık', durum: 'bekliyor' }
      ],
      anketler: [
        { id: 'an1', soru: 'Ortak alan aydınlatması LED olsun mu?', secenekler: ['Evet, hemen geçilsin', 'Önce maliyet görülsün', 'Gerek yok'],
          oylar: [2, 1, 0], oyVeren: { 'MH-4821': 0, 'MH-7312': 1 }, bitis: '2026-12-12', adminOnly: false },
        { id: 'an2', soru: 'Aralık toplantısı hangi gün olsun?', secenekler: ['Cumartesi 18:00', 'Pazar 15:00'],
          oylar: [3, 1], oyVeren: { 'MH-4821': 0 }, bitis: '2026-12-08', adminOnly: false }
      ],
      sikayetler: [
        { id: 'sk1', from: 'Derya Y.', whoNo: 'MH-6605', baslik: 'B blok giriş kapısı kapanmıyor',
          aciklama: 'Kilit yayı gevşemiş, gece açık kalıyor.', durum: 'islemde', when: 'Dün', cevap: 'Usta çağrıldı, perşembe bakılacak.' },
        { id: 'sk2', from: 'Merve K.', whoNo: 'MH-4821', baslik: 'Otoparkta yabancı araçlar',
          aciklama: 'Hafta sonu 2 araç sürekli park ediyor.', durum: 'acik', when: '2 gün önce', cevap: '' }
      ],
      arizalar: [
        { id: 'ar1', baslik: 'A blok asansörü 3. katta duruyor', kategori: 'Asansör', yer: 'A blok',
          durum: 'islemde', sorumlu: 'Elif Kaya', when: 'Dün' },
        { id: 'ar2', baslik: 'Bahçe sulama musluğu akıyor', kategori: 'Tesisat', yer: 'Ortak bahçe',
          durum: 'acik', sorumlu: 'Merve K.', when: '3 gün önce' }
      ],
      toplantilar: [
        { id: 'tp1', tarih: '5 Aralık Cuma 19:00', gundem: 'Aralık aidatı, asansör bakımı, otopark kuralları',
          kararlar: 'Asansör bakımı için 1.400 ₺ onaylandı. Otopark için sakin listesi yerine kart uygulamasına geçilecek.',
          by: 'Elif Kaya', when: 'Dün' }
      ],
      rezervasyonlar: [
        { id: 'rz1', alan: 'Toplantı salonu', tarih: '2026-12-06', saat: '18:00', by: 'Merve K.', when: 'Dün' },
        { id: 'rz2', alan: 'Çamaşırhane', tarih: '2026-12-03', saat: '10:00', by: 'Elif Kaya', when: '2 saat önce' }
      ],
      fotos: [
        { id: 'f1', from: 'Merve K.', caption: 'Asansör bakım etiketi', renk: 'yesil', when: 'Dün', expires: '4 gün sonra silinir' },
        { id: 'f2', from: 'Elif Kaya', caption: 'Bahçe sulama noktası', renk: 'mavi', when: '2 gün önce', expires: '3 gün sonra silinir' }
      ]
    },
    {
      id: 'gr2', name: 'Caferağa Veliler Grubu', type: 'Veli grubu', kod: 'CAFERAGA-VELI',
      mods: ['duyuru', 'anket', 'kasa', 'foto'],
      desc: 'Okul servisi, çocuk etkinlikleri ve veli buluşmaları için mahalle içi özel grup.',
      kurucu: 'Zeynep Arslan', createdAt: '1 hafta önce',
      members: [
        { no: 'MH-3345', name: 'Zeynep Arslan', role: 'kurucu', joined: '1 hafta önce' },
        { no: 'MH-6605', name: 'Derya Y.', role: 'üye', joined: '5 gün önce' },
        { no: 'MH-1187', name: 'Selin K.', role: 'üye', joined: '4 gün önce' },
        { no: 'MH-6602', name: 'Hüseyin A.', role: 'üye', joined: '3 gün önce' }
      ],
      invites: [],
      kasa: [{ id: 'k4', tip: 'gelir', kat: 'Bağış', baslik: 'Etkinlik malzemesi', tutar: 600, tarih: 'Dün', by: 'Zeynep Arslan' }],
      aidat: [], anketler: [
        { id: 'an3', soru: 'Hafta sonu çocuk buluşması nerede olsun?', secenekler: ['Moda Parkı', 'Kütüphane bahçesi'],
          oylar: [2, 1], oyVeren: {}, bitis: '2026-12-06', adminOnly: false }
      ],
      sikayetler: [], arizalar: [], toplantilar: [], rezervasyonlar: [],
      fotos: [{ id: 'f3', from: 'Zeynep Arslan', caption: 'Etkinlik afişi', renk: 'kiremit', when: 'Dün', expires: '5 gün sonra silinir' }]
    },
    {
      id: 'gr3', name: '3-A Sınıf Velileri', type: 'Sınıf / veli grubu', kod: '3A-VELI',
      mods: ['duyuru', 'randevu', 'foto'],
      desc: 'Öğretmen ve veliler için özel grup: duyuru, veli toplantısı ve bireysel görüşme randevuları. WhatsApp yerine mahalle içinde kalır.',
      kurucu: 'Elif Öğretmen', createdAt: '2 hafta önce',
      members: [
        { no: 'MH-7711', name: 'Elif Öğretmen', role: 'kurucu', joined: '2 hafta önce' },
        { no: 'MH-3345', name: 'Zeynep Arslan', role: 'üye', ogrenci: 1, joined: '6 gün önce' },
        { no: 'MH-6605', name: 'Derya Y.', role: 'üye', ogrenci: 1, joined: '5 gün önce' },
        { no: 'MH-1187', name: 'Selin K.', role: 'üye', ogrenci: 2, joined: '4 gün önce' }
      ],
      invites: [{ no: 'MH-6602', name: 'Hüseyin A.', at: 'Dün' }],
      kasa: [], aidat: [], anketler: [], sikayetler: [], arizalar: [],
      toplantilar: [],
      rezervasyonlar: [], fotos: [],
      duyurular: [
        { id: 'vd1', baslik: 'Veli toplantısı · 12 Aralık Cuma', tarih: '2026-12-12', saat: '15:00',
          yer: 'Okul konferans salonu', by: 'Elif Öğretmen', when: '2 gün önce',
          not: 'Dönem değerlendirmesi ve kitap listesi. Çocuk getirmek zorunlu değil; katılamayan veliler notu buradan okuyabilir.',
          rsvp: { 'MH-6605': 'evet', 'MH-3345': 'hayir' } }
      ],
      gorusmeSaatleri: [
        { id: 'gs1', tarih: '2026-12-10', saat: '14:00' },
        { id: 'gs2', tarih: '2026-12-10', saat: '14:20' },
        { id: 'gs3', tarih: '2026-12-11', saat: '16:00' }
      ],
      randevular: [
        { id: 'gv1', from: 'Zeynep Arslan', no: 'MH-3345', slotId: 'gs1',
          konu: 'Okuma gelişimi hakkında görüşmek istiyorum.', durum: 'bekliyor', when: 'Dün' }
      ]
    },
    {
      id: 'gr4', name: 'Hasan Usta Berber · Ekip', type: 'İşletme / personel grubu',
      kod: 'HASAN-EKIP', bizId: 'e1',
      desc: 'İşletme içi iletişim: vardiya, görev, izin/mesai ve duyurular. Yalnızca ekip görür; müşteriye kapalı.',
      kurucu: 'Hasan Usta Berber', createdAt: '2 ay önce',
      mods: ['vardiya', 'gorev', 'mesai', 'duyuru', 'foto'],
      members: [
        { no: 'BIZ:e1', name: 'Hasan Usta Berber', role: 'kurucu', bizId: 'e1', joined: '2 ay önce' },
        { no: 'MH-6620', name: 'Kerem Yıldız', role: 'üye', joined: '3 hafta önce' },
        { no: 'MH-6603', name: 'Selin Koç', role: 'üye', joined: '2 hafta önce' },
        { no: 'MH-6607', name: 'Emre Taş', role: 'üye', joined: '1 hafta önce' }
      ],
      invites: [],
      kasa: [], aidat: [], sikayetler: [], arizalar: [], toplantilar: [],
      rezervasyonlar: [], fotos: [], randevular: [], gorusmeSaatleri: [],
      anketler: [
        { id: 'an4', soru: 'Cumartesi kapanış saati 19:00 kalsın mı?', secenekler: ['Kalsın', '18:00 olsun'],
          oylar: [2, 1], oyVeren: { 'MH-6603': 0 }, bitis: '2026-12-12', adminOnly: false }
      ],
      duyurular: [
        { id: 'gd1', baslik: 'Hafta sonu vardiya değişikliği', tarih: '2026-12-06', saat: '09:00',
          yer: 'Dükkân', by: 'Hasan Usta Berber', when: 'Dün',
          not: 'Cumartesi 10:00–18:00; Selin 12:00’de geliyor. Emre kasada, Kerem tezgâhta.', rsvp: {} }
      ],
      vardiyalar: [
        { id: 'v1', gun: 'Pzt', kisi: 'Emre Taş', saat: '09:00–19:00', rol: 'Kasa & karşılama' },
        { id: 'v2', gun: 'Sal', kisi: 'Kerem Yıldız', saat: '09:00–19:00', rol: 'Çırak' },
        { id: 'v3', gun: 'Çar', kisi: 'Selin Koç', saat: '12:00–19:00', rol: 'Yarı zamanlı berber' },
        { id: 'v4', gun: 'Cmt', kisi: 'Selin Koç', saat: '10:00–18:00', rol: 'Yarı zamanlı berber' },
        { id: 'v5', gun: 'Cmt', kisi: 'Emre Taş', saat: '09:00–19:00', rol: 'Kasa & karşılama' }
      ],
      gorevler: [
        { id: 'gg1', baslik: 'Vitrin düzeni', kime: 'Kerem Yıldız', due: 'Bugün 17:00', durum: 'acik', by: 'Hasan Usta Berber' },
        { id: 'gg2', baslik: 'Stok sayımı', kime: 'Emre Taş', due: 'Yarın 10:00', durum: 'tamam', by: 'Hasan Usta Berber' },
        { id: 'gg3', baslik: 'Hafta sonu vardiya onayı', kime: 'Selin Koç', due: 'Cuma 18:00', durum: 'acik', by: 'Hasan Usta Berber' }
      ],
      mesailer: [
        { id: 'gm1', from: 'Selin Koç', no: 'MH-6603', tarih: '2026-12-12', not: 'Şehir dışındayım, dönüş Pazar.', durum: 'bekliyor', when: 'Dün' }
      ]
    },
    {
      id: 'gr5', name: 'Moda Lokantası · Ekip', type: 'İşletme / personel grubu',
      kod: 'MODA-EKIP', bizId: 'e21',
      desc: 'Restoran ekibi: haftalık vardiya, servis görevleri, izin/mesai ve duyurular. Müşteriye kapalı.',
      kurucu: 'Moda Lokantası', createdAt: '5 ay önce',
      mods: ['vardiya', 'gorev', 'mesai', 'duyuru', 'foto'],
      members: [
        { no: 'BIZ:e21', name: 'Moda Lokantası', role: 'kurucu', bizId: 'e21', joined: '5 ay önce' },
        { no: 'MH-6802', name: 'Ece Aydın', role: 'üye', joined: '4 hafta önce' },
        { no: 'MH-6803', name: 'Burak Şen', role: 'üye', joined: '3 hafta önce' },
        { no: 'MH-6804', name: 'Ayşe Demir', role: 'üye', joined: '2 hafta önce' }
      ],
      invites: [],
      kasa: [], aidat: [], anketler: [], sikayetler: [], arizalar: [], toplantilar: [],
      rezervasyonlar: [], fotos: [], randevular: [], gorusmeSaatleri: [],
      duyurular: [
        { id: 'rd1', baslik: 'Yılbaşı akşam servisi', tarih: '2026-12-31', saat: '18:00',
          yer: 'Moda Lokantası', by: 'Moda Lokantası', when: 'Dün',
          not: '31 Aralık akşam servisi 18:00–01:00. Rezervasyonlar doldu; ek vardiya planı bu hafta yayınlanacak.',
          rsvp: { 'MH-6802': 'evet' } }
      ],
      vardiyalar: [
        { id: 'rv1', gun: 'Pzt', kisi: 'Ece Aydın', saat: '11:00–15:00', rol: 'Servis şefi' },
        { id: 'rv2', gun: 'Pzt', kisi: 'Ayşe Demir', saat: '17:00–23:00', rol: 'Garson' },
        { id: 'rv3', gun: 'Sal', kisi: 'Burak Şen', saat: '12:00–20:00', rol: 'Mutfak yardımcısı' },
        { id: 'rv4', gun: 'Çar', kisi: 'Ece Aydın', saat: '17:00–23:00', rol: 'Servis şefi' },
        { id: 'rv5', gun: 'Cum', kisi: 'Ayşe Demir', saat: '17:00–23:00', rol: 'Garson' },
        { id: 'rv6', gun: 'Cmt', kisi: 'Ece Aydın', saat: '11:00–23:00', rol: 'Servis şefi' },
        { id: 'rv7', gun: 'Cmt', kisi: 'Burak Şen', saat: '11:00–19:00', rol: 'Mutfak yardımcısı' }
      ],
      gorevler: [
        { id: 'rg1', baslik: 'Akşam servis hazırlığı', kime: 'Ece Aydın', due: 'Bugün 17:30', durum: 'acik', by: 'Moda Lokantası' },
        { id: 'rg2', baslik: 'Menü etiketi güncelle', kime: 'Burak Şen', due: 'Yarın 10:00', durum: 'tamam', by: 'Moda Lokantası' },
        { id: 'rg3', baslik: 'Tatlı vitrin temizliği', kime: 'Ayşe Demir', due: 'Bugün 16:00', durum: 'acik', by: 'Moda Lokantası' }
      ],
      mesailer: [
        { id: 'rm1', from: 'Ayşe Demir', no: 'MH-6804', tarih: '2026-12-14', not: 'Cumartesi izin istiyorum (aile ziyareti).', durum: 'bekliyor', when: 'Dün' }
      ]
    }
  ],

  isIlanlari: [
    { id: 'j1', bizId: 'e1', bizName: 'Hasan Usta Berber', kind: 'Berber', emoji: '💈',
      title: 'Çırak / yarı zamanlı berber yardımcısı', type: 'Çırak',
      hours: 'Hafta içi 14:00–19:00', since: '3 gün önce', validUntil: '2026-12-20',
      status: 'açık', basvuru: 3,
      note: 'Saç yıkamayı öğreteceğiz; deneyim gerekmez, mahallede oturan olması yeterli.' },
    { id: 'j2', bizId: 'e8', bizName: 'Kuaför Seda', kind: 'Kuaför', emoji: '💇',
      title: 'Yarı zamanlı kuaför (cumartesi)', type: 'Yarı zamanlı',
      hours: 'Cumartesi 10:00–18:00', since: 'Dün', validUntil: '2026-12-31',
      status: 'açık', basvuru: 1,
      note: 'Boya ve fön deneyimi tercih edilir; hafta içi de ek gün alınabilir.' },
    { id: 'j3', bizId: 'e10', bizName: 'Moda Kahve', kind: 'Kafe', emoji: '☕',
      title: 'Barista / kafe personeli', type: 'Tam zamanlı',
      hours: 'Vardiyalı 08:00–16:00 / 14:00–22:00', since: '2 gün önce', validUntil: '2026-12-25',
      status: 'açık', basvuru: 5,
      note: 'Deneyim şart değil; güler yüz ve düzenli gelmek önemli. Mahalleliye kontenjan ayrılır.' },
    { id: 'j4', bizId: 'e2', bizName: 'Sarıyer Fırını', kind: 'Fırın', emoji: '🥖',
      title: 'Sabah fırın vardiyası', type: 'Tam zamanlı',
      hours: 'Her gün 05:30–13:00', since: '4 gün önce', validUntil: '2026-12-18',
      status: 'açık', basvuru: 2,
      note: 'Erken saatlere uyum önemli; tezgâh ve hamur işi desteği. Kahvaltı işletmeden.' },
    { id: 'j5', bizId: 'e14', bizName: 'Moda Veteriner', kind: 'Veteriner', emoji: '🐾',
      title: 'Veteriner asistanı', type: 'Tam zamanlı',
      hours: '10:00–19:00', since: 'Hafta başı', validUntil: '2026-12-30',
      status: 'açık', basvuru: 4,
      note: 'Hayvan sevgisi şart; klinik deneyimi olan komşular öncelikli. Hafta sonu nöbeti yok.' },
    { id: 'j6', bizId: 'e16', bizName: 'Ayakkabı Tamircisi Kemal', kind: 'Ayakkabı tamircisi', emoji: '👞',
      title: 'Tamir çırağı', type: 'Çırak',
      hours: 'Hafta içi 08:30–17:00', since: '2 hafta önce', validUntil: '2026-12-05',
      status: 'kapalı', basvuru: 2,
      note: 'İlan kapatıldı; personel bulundu. Yeni ilan açılınca bu sayfada görünür.' }
  ],

  bizYonetim: {
    e1: [
      { bizId: 'e1', no: 'MH-5201', name: 'Hasan Usta', role: 'sahip', durum: 'aktif', at: '1 ay önce', by: 'Hasan Usta Berber' },
      { bizId: 'e1', no: 'MH-9034', name: 'Barış Demir', role: 'randevu', durum: 'aktif', at: '3 hafta önce', by: 'Hasan Usta Berber' }
    ],
    e2: [
      { bizId: 'e2', no: 'MH-7002', name: 'Mehmet Sarı', role: 'sahip', durum: 'aktif', at: '1 yıl önce', by: 'Sarıyer Fırını' }
    ],
    e5: [
      { bizId: 'e5', no: 'MH-7005', name: 'Ayşe Korkmaz', role: 'sahip', durum: 'aktif', at: '1 yıl önce', by: 'Terzi Ayşe' }
    ],
    e8: [
      { bizId: 'e8', no: 'MH-7008', name: 'Seda Yılmaz', role: 'sahip', durum: 'aktif', at: '6 ay önce', by: 'Kuaför Seda' }
    ],
    e10: [
      { bizId: 'e10', no: 'MH-7010', name: 'Ceren Aydın', role: 'sahip', durum: 'aktif', at: '8 ay önce', by: 'Moda Kahve' }
    ],
    e14: [
      { bizId: 'e14', no: 'MH-7014', name: 'Dr. Ayşe Yavuz', role: 'sahip', durum: 'aktif', at: '1 yıl önce', by: 'Moda Veteriner' }
    ],
    e15: [
      { bizId: 'e15', no: 'MH-7015', name: 'Gülşen Yıldız', role: 'sahip', durum: 'aktif', at: '5 ay önce', by: 'Güzellik Salonu Elif' }
    ],
    e16: [
      { bizId: 'e16', no: 'MH-7016', name: 'Kemal Öztürk', role: 'sahip', durum: 'aktif', at: '2 yıl önce', by: 'Ayakkabı Tamircisi Kemal' }
    ],
    e17: [
      { bizId: 'e17', no: 'MH-7017', name: 'Murat Yıldırım', role: 'sahip', durum: 'aktif', at: '1 yıl önce', by: 'Halı Yıkama Moda' }
    ],
    e20: [
      { bizId: 'e20', no: 'MH-7020', name: 'Dr. Cemil Kaya', role: 'sahip', durum: 'aktif', at: '1 yıl önce', by: 'Caferağa Diş Kliniği' }
    ],
    e21: [
      { bizId: 'e21', no: 'MH-7788', name: 'Deniz Şahin', role: 'operasyon', durum: 'aktif', at: '3 hafta önce', by: 'Moda Lokantası' },
      { bizId: 'e21', no: 'MH-6801', name: 'Cem Aydın', role: 'personel', durum: 'aktif', at: '2 hafta önce', by: 'Moda Lokantası' },
      { bizId: 'e21', no: 'MH-6808', name: 'Meltem Akyol', role: 'sahip', durum: 'aktif', at: '5 ay önce', by: 'Moda Lokantası' }
    ]
  },
  gorevler: [
    { id: 'g1', bizId: 'e1', userNo: 'MH-4821', title: 'Vitrin düzeni', desc: 'Yeni fiyat listesini vitrine koy',
      due: 'Bugün 17:00', durum: 1, updates: [{ by: 'Hasan Usta', t: '12:10', note: 'Malzemeler arkada duruyor' }] },
    { id: 'g2', bizId: 'e1', userNo: 'MH-4821', title: 'Stok sayımı', desc: 'Şampuan ve jöle sayımı',
      due: 'Yarın 10:00', durum: 0, updates: [] },
    { id: 'g3', bizId: 'e1', userNo: 'MH-7312', title: 'Hafta sonu vardiya onayı', desc: 'Cumartesi 09:00–19:00 uygun mu?',
      due: 'Cuma 18:00', durum: 1, updates: [] }
  ],

  mesaiTalepleri: [
    { id: 'm1', bizId: 'e1', userNo: 'MH-7312', name: 'Elif Kaya', gun: 'Cumartesi', tip: 'İzin',
      not: 'Şehir dışındayım, dönüş Pazar.', durum: 'bekliyor' }
  ],

  hizmet: [
    { id: 'h1', name: 'Mehmet Usta', kind: 'Çilingir', group: 'acil', emoji: '🔑', wa: '905320000201',
      addr: 'Moda Cad. No:3', hours: '7/24', open: true, resp: '20 dk', note: 'Kapıda kalanlar için gece de geliyor. Kapıyı kırmadan açar, fiyatı önceden söyler.' },
    { id: 'h2', name: 'Hüseyin Kara', kind: 'Elektrikçi', group: 'acil', emoji: '💡', wa: '905320000202',
      addr: 'Şair Nefi Sk. No:11', hours: '7/24', open: true, resp: '30 dk', note: 'Sigorta, kaçak akım, merdiven boşluğu. Gece acil çağrıya bakar, iş sonrası temizler.' },
    { id: 'h3', name: 'Ramazan Yalçın', kind: 'Tesisatçı', group: 'acil', emoji: '🚿', wa: '905320000203',
      addr: 'Moda Cad. No:27', hours: '7/24', open: true, resp: '25 dk', note: 'Su kaçağı ve tıkanıklık. Gece de gelir, acil çağrıda ek ücret almaz.' },
    { id: 'h4', name: 'Moda Market Servis', kind: 'Eve servis', group: 'ev', emoji: '🛒', wa: '905320000204',
      addr: 'Moda Cad. No:34', hours: '08:00–23:00', open: true, resp: '1 saat', note: 'Damacana, tüp gaz, temel gıda. Siparişi uygulamadan geç, kapıya getiriyor.' },
    { id: 'h5', name: 'Kadir Nakliyat', kind: 'Nakliye & hamaliye', group: 'ev', emoji: '🚚', wa: '905320000205',
      addr: 'Bahariye Cad. No:52', hours: '07:00–22:00', open: true, resp: 'aynı gün', note: 'Ev taşıma, koli, hamaliye. Asansörlü araç var, mahalle içi taşımada indirim.' },
    { id: 'h6', name: 'Ayşe Hanım', kind: 'Temizlik', group: 'ev', emoji: '🧽', wa: '905320000206',
      addr: 'Moda Cad. No:19', hours: '09:00–18:00', open: false, resp: 'randevu', note: 'Haftalık ve taşınma temizliği. Kendi malzemesiyle gelir, referansla çalışır.' },
    { id: 'h7', name: 'Moda Veteriner', kind: 'Veteriner', group: 'saglik', emoji: '🐾', wa: '905320000207',
      addr: 'Moda Cad. No:61', hours: '09:00–21:00', open: true, resp: 'acil çağrı', note: 'Kedi köpek muayene, aşı, kısırlaştırma. Gece acil çağrı için uygulamadan yaz.' },
    { id: 'h8', name: 'Anahtarcı Kemal', kind: 'Anahtarcı', group: 'tamir', emoji: '🗝️', wa: '905320000208',
      addr: 'Şair Nefi Sk. No:4', hours: '09:00–20:00', open: false, resp: '15 dk', note: 'Kopya anahtar, kilit değişimi, oto anahtarı. Apartman girişine 5 dakikada gelir.' },
    { id: 'h9', name: 'Terzi Nuran', kind: 'Terzi & tamir', group: 'tamir', emoji: '🧵', wa: '905320000209',
      addr: 'Bahariye Cad. No:70', hours: '10:00–19:00', open: false, resp: '2 gün', note: 'Pantolon boyu, fermuar, perde. Acil işe aynı gün bakar.' },
    { id: 'h10', name: 'Klima Servisi Serkan', kind: 'Klima & kombi', group: 'tamir', emoji: '❄️', wa: '905320000210',
      addr: 'Moda Cad. No:44', hours: '08:00–20:00', open: true, resp: 'aynı gün', note: 'Klima montaj, kombi bakımı. Kış öncesi bakım için mahalleliye indirim.' },
    { id: 'h11', name: 'Moda Halı Yıkama', kind: 'Halı yıkama', group: 'ev', emoji: '🧼', wa: '905320000211',
      addr: 'Bahariye Cad. No:12', hours: '08:00–18:00', open: true, resp: '3 gün', note: 'Halı, kilim, yorgan. Alım ve teslim mahalle içinde ücretsiz.' },
    { id: 'h12', name: 'Emre Boyacı', kind: 'Boya & tadilat', group: 'tamir', emoji: '🎨', wa: '905320000212',
      addr: 'Moda Cad. No:8', hours: '08:00–19:00', open: true, resp: '2 gün', note: 'Daire boyası ve küçük tadilat. Eşyaları örter, iş sonrası temiz bırakır.' }
  ]
};
