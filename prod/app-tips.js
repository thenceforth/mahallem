/* Mahallemiz — alan açıklamaları: etiketlerin yanında (i) simgesi, üzerine gelince / dokununca kısa açıklama */
(function () {
  'use strict';
  var FIN_MULTI = 'Birden fazla seçmek için Ctrl (Mac’te Cmd) tuşuna basılı tutarak tıkla.';
  // Anahtar: alan adı. Değer: metin ya da { form-id: metin, '*': varsayılan }
  var TIPS = {
    /* --- Finans: borç ve aidat --- */
    'Başlık': {
      'fin-manual-form': 'Borcun adı. Sakinler borç listesinde bunu görür. Örn. “Aralık aidatı”.',
      'group-announcement-form': 'Duyurunun başlığı. Üyelere giden bildirimde de bu görünür.',
      'site-unit-notice-form': 'Bilgilendirmenin başlığı. Yalnızca seçtiğin dairelere gider.',
      'site-request-form': 'Sorunu kısaca yaz. Örn. “B Blok asansörü çalışmıyor”.',
      'group-task-form': 'Yapılacak işin kısa adı.',
      'tlp-form': 'Sorunu kısaca yaz. Örn. “Okul önündeki sokak lambası yanmıyor”.',
      'ops-inc-form': 'Olayı ya da arızayı kısaca yaz. Örn. “Otopark kapısı kapanmıyor”.'
    },
    'Açıklama': {
      'fin-manual-form': 'İsteğe bağlı ek bilgi. Sakinler borcun ayrıntısında görür.',
      'fin-account-form': 'Sakinlerin ödeme yaparken göreceği not. Örn. “Açıklamaya daire numaranızı yazın”.',
      'site-request-form': 'Sorunun yerini ve ne zamandır sürdüğünü yaz; yönetim daha hızlı çözer.',
      'site-ledger-form': 'Bu para hareketinin ne olduğu. Örn. “Aralık aidat tahsilatı”, “Asansör bakımı”.',
      'group-form': 'Grubun ne için kurulduğu. Katılmak isteyenler bunu okur.',
      'prod-form': 'Kısa tanım. Vitrinde ürün ya da hizmetin altında görünür.',
      'promo-form': 'Kampanyanın koşulları. Örn. “Yalnızca hafta içi geçerli”.',
      'jobp-form': 'İşin tanımı, çalışma saatleri ve aranan özellikler.',
      'tlp-form': 'Sorunun yerini ve ayrıntısını yaz. Kurumun yanıtını bildirim olarak alırsın.',
      'ops-task-form': 'İşin ayrıntısı. Personel görevi açınca bunu görür.'
    },
    'Dönem': {
      'fin-manual-form': 'Borcun ait olduğu ay. Raporlar bu aya göre gruplanır; aynı ay için aynı borcu iki kez oluşturmamana yardım eder.'
    },
    'Toplam tutar (₺)': 'Seçtiğin kapsamdaki tüm dairelere eşit bölünecek toplam tutar. Örn. 10 daire için 5.000 ₺ yazarsan her daireye 500 ₺ düşer. Daire başına tutarı “Önizle” ile görebilirsin.',
    'Vade': 'Son ödeme tarihi. Bu tarihten sonra ödenmeyen borç “gecikmiş” olarak görünür.',
    'Kapsam': 'Borcun hangi dairelere yazılacağı. “Tüm site”: bütün daireler. “Bina / apartman”: seçtiğin binalardaki daireler. “Seçili daireler”: tek tek seçtiğin daireler. Tutar bu dairelere eşit bölünür.',
    'Sorumlu': 'Borcu kimin ödeyeceği. “Malikler”: daire sahibi. “Kiracılar”: dairede kirada oturan. Genelde aidat kiracıya, demirbaş ve büyük onarımlar malike yazılır.',
    'Ödeme hesabı': 'Sakinlerin bu borcu yatıracağı banka hesabı (IBAN). Borç ekranında sakinlere gösterilir. Seçmezsen hesap bilgisi gösterilmez.',
    'Bina': { 'fin-manual-form': FIN_MULTI, 'site-wizard-unit-form': 'Dairelerin ekleneceği bina.' },
    'Binalar': FIN_MULTI,
    'Daire': {
      'fin-manual-form': FIN_MULTI,
      'fin-person-form': 'Kişinin bağlanacağı daire. Bir dairede birden fazla malik ve kiracı olabilir.',
      'site-request-form': 'Sorunun olduğu daire. Ortak alandaysa boş bırak.'
    },
    'Daireler': FIN_MULTI,
    'Bildirimi hemen gönder': 'İşaretlersen sakinlere bildirim, gecikme süresini beklemeden hemen gider.',

    /* --- Finans: maliyet kalıpları --- */
    'Kalıp adı': 'Bu tekrarlayan gidere vereceğin ad. Örn. “Aylık aidat” veya “Asansör bakımı – A Blok”. Her dönem bu adla borç oluşturulur.',
    'Kategori': {
      'fin-template-form': 'Gideri gruplamak için (asansör, temizlik, bahçe gibi). Raporlarda ve borç listesinde görünür. Zorunlu değil; listede yoksa “+ Yeni kategori ekle” ile hemen oluşturabilirsin.',
      'site-request-form': 'Talebin konusu. Yönetim talepleri buna göre ayırır.'
    },
    'Tür': {
      'fin-template-form': '“Daire borcu”: tutar seçilen dairelere bölünür, her daireye borç yazılır. “Grup gideri”: dairelere bölünmez, doğrudan kasaya gider olarak işlenir (örn. sitenin ödediği bir fatura).',
      'site-ledger-form': '“Gelir”: kasaya giren para (tahsilat, bağış). “Gider”: kasadan çıkan para (fatura, bakım ücreti).',
      'site-feedback-form': '“Öneri”: bir fikir ya da iyileştirme. “Şikâyet”: bir sorunu bildirmek. Yönetici onaylarsa grupta yayınlanır.',
      'group-form': 'Grubun amacı. “Site yönetimi” ve “Veli grubu” seçilirse grubun içinde yönetim paneli açılır. Gönüllü, yardım ve afet ekipleri kurum çatısı altında açılır.',
      'biz-post-form': 'Paylaşımın türü: duyuru, kampanya, etkinlik gibi. Etkinlik seçersen tarih ve yer de sorulur.',
      'ops-inc-form': 'Kaydın türü: arıza, güvenlik olayı, devir notu gibi. Yönetim kayıtları türe göre izler.'
    },
    'Varsayılan tutar (₺)': 'Bu kalıpla her dönem borç oluştururken önerilecek toplam tutar. Uygularken değiştirebilirsin.',
    'Vade günü': 'Borcun ayın kaçında ödenmesi gerektiği (1–28). Örn. 10 yazarsan her dönemin borcu o ayın 10’unda vadesi dolar; sonrasında “gecikmiş” görünür.',
    'Bildirim gecikmesi (dk)': 'Borç oluşturulduktan kaç dakika sonra sakinlere bildirim gideceği. Bu süre içinde hatalı bir borcu düzeltebilirsin, bildirim yanlış gitmez. 0 yazarsan hemen gider.',
    'Aktif': {
      'fin-template-form': 'Pasif kalıplar listede kalır ama dönem uygulanırken kullanılamaz.',
      'fin-account-form': 'Pasif hesaplar sakinlere gösterilmez.'
    },
    'Yeni kategori adı': 'Örn. Asansör, Temizlik, Bahçe, Güvenlik.',

    /* --- Finans: hesaplar, sakinler --- */
    'Hesap etiketi': 'Hesabı ayırt etmek için kısa ad. Örn. “Aidat”, “Yakıt”, “Demirbaş”.',
    'Hesap sahibi': 'Banka hesabının sahibi. Sakinler havale yaparken alıcı adı olarak bunu yazar; genelde site yönetimi ya da yöneticinin adıdır.',
    'IBAN': 'TR ile başlayan 26 karakterlik hesap numarası. IBAN değişiklikleri işlem geçmişine kaydedilir.',
    'Banka': 'Hesabın bulunduğu banka. Sakinlerin işini kolaylaştırır.',
    'Sakin': { 'fin-person-form': 'Daireye bağlanacak kişi. Yalnızca grup üyeleri seçilebilir; listede yoksa önce gruba davet et.' },
    'Rol': {
      'fin-person-form': '“Malik”: dairenin sahibi. “Kiracı”: dairede kirada oturan. “Oturan”: sahibi olmayan ama dairede yaşayan (aile bireyi gibi). Borçlar sorumlu role göre yönlenir.',
      'inst-member-form': '“Yetkili”: kurum bilgilerini düzenleyebilir. “Personel”: düzenleyemez. Paylaşım, mesaj ve grup açma izinleri ekip listesinde ayrıca verilir.'
    },
    'Üye': { 'fin-remove-member-form': 'Gruptan çıkarılacak kişi. Daire ilişkileri de kapanır; üyelik 30 gün içinde geri alınabilir.' },

    /* --- Bina ve daireler --- */
    'İlk bina / apartman adı': 'Sitedeki ilk binanın adı. Örn. “A Blok”. Sonra başka binalar da ekleyebilirsin.',
    'Bina kat sayısı': 'Binanın kaç katlı olduğu. Daireler katlara dağıtılırken kullanılır.',
    'İlk daire no': 'Numaralandırmanın başlayacağı daire numarası. Örn. 1 yazıp 10 adet seçersen 1–10 arası daireler oluşur.',
    'Daire adedi': 'Bu binada oluşturulacak daire sayısı.',
    'İlk dükkan no': 'Numaralandırmanın başlayacağı dükkan numarası.',
    'Dükkan adedi': 'Bu binada oluşturulacak dükkan sayısı.',
    'Daire no': 'Dairenin kapı numarası.',
    'Dükkan no': 'Dükkanın numarası.',
    'Kat': 'Bulunduğu kat. Örn. “Zemin”, “3”.',
    'Hedef': 'Bilgilendirmenin kime gideceği: tüm site, bir bina ya da tek bir daire. Yalnızca hedefteki dairelerin sorumlularına bildirim gider.',
    'Mesaj': { 'site-unit-notice-form': 'Bilgilendirmenin metni. Yalnızca hedefteki dairelerin sorumlularına gider.' },

    /* --- Kasa --- */
    'Tutar (₺)': 'Kasaya giren ya da kasadan çıkan tutar.',
    'Tarih': {
      'site-ledger-form': 'Para hareketinin gerçekleştiği gün. Yıllık kasa raporunda bu tarihe göre yer alır.',
      'post-form': 'Etkinliğin tarihi. Etkinlik takviminde de görünür.',
      'biz-post-form': 'Etkinliğin tarihi. Etkinlik takviminde de görünür.',
      'site-appt-form': 'Randevu saatlerinin açılacağı gün.'
    },
    'Not': { 'site-ledger-form': 'İsteğe bağlı. Örn. fatura ya da dekont numarası.', 'site-appt-form': 'Randevu alanların göreceği not. Örn. “Lütfen 5 dakika önce gelin”.' },

    /* --- Duyuru, anket, görüş --- */
    'Hazır şablon': 'Sık kullanılan duyurulardan birini seç; başlık ve metin kendiliğinden dolar, sonra düzenleyebilirsin.',
    'Duyuru metni': 'Duyurunun tamamı. Tüm grup üyeleri görür ve bildirim alır.',
    'Yayın zamanı': 'Boş bırakırsan duyuru hemen yayınlanır. İleri bir tarih seçersen o saatte yayınlanır ve bildirim o zaman gider.',
    'Soru': 'Üyelere soracağın soru. Kısa ve tek konuya odaklı olsun.',
    'Seçenekler': 'Her satıra bir seçenek yaz, en az 2 tane.',
    'Detay': 'Önerini ya da şikâyetini ayrıntılı yaz. Yönetici onaylamadan diğer üyeler göremez.',
    'Öncelik': 'Sorunun aciliyeti. “Acil”: güvenlik, su baskını gibi hemen müdahale gereken durumlar.',

    /* --- Görev, vardiya, plaka, personel --- */
    'Son tarih': 'Görevin bitmesi gereken tarih. Geçince “geciken görev” olarak görünür.',
    'Kime?': 'Görevi belirli bir kişiye ata ya da herkese açık bırak.',
    'Personel': 'Vardiyayı alacak personel. Listede yoksa önce personel olarak ekle.',
    'Görevli adı': 'Personel listesinde olmayan biri (örn. dışarıdan gelen bekçi) için adını yaz.',
    'Başlangıç': { 'shift-form': 'Vardiyanın başlama saati.', 'site-appt-form': 'Randevu verilecek saat aralığının başı.', 'veli-meeting-form': 'Görüşmelerin başlayacağı saat.' },
    'Bitiş': { 'shift-form': 'Vardiyanın bitiş saati.', 'site-appt-form': 'Randevu verilecek saat aralığının sonu.', 'veli-meeting-form': 'Son görüşmenin biteceği saat.' },
    'Plaka': 'Giren ya da çıkan aracın plakası. Kayıtlar yalnızca yönetim ve personele görünür, 90 gün saklanır.',
    'Kişi (isteğe bağlı)': 'Ziyaretçinin adı. Aracı olmayan ziyaretçiler için plakasız da kayıt açabilirsin.',
    'Yön': 'Siteye giriş mi, siteden çıkış mı.',
    'Üye numarası': 'Personelin Mahallemiz üye numarası (MH-…). Kişi bunu kendi profilinde görür.',
    'Görevi': 'Personelin unvanı. Örn. Kapıcı, Bahçıvan, Güvenlik.',
    'Görev': 'Yapılacak işin kısa tanımı.',
    'Atanan': 'Görevi yapacak personel.',
    'Ayrıntı': { 'ops-inc-form': 'Ne oldu, nerede, kim gördü? Sonraki vardiya da okuyabilsin diye açık yaz.' },

    /* --- Veli grubu --- */
    'Öğrenci adı': 'Öğrencinin adı. Veli yalnızca kendi çocuğunu görür.',
    'Veli': 'Öğrenciyle eşleşecek veli (grup üyesi).',
    'Görüşme süresi': { 'veli-meeting-form': 'Her veliye ayrılacak süre. Seçtiğin saat aralığı bu süreye bölünerek randevu saatleri oluşturulur.', 'site-appt-form': 'Her randevunun süresi. Seçtiğin saat aralığı bu süreye bölünerek randevu saatleri oluşturulur.' },
    'Yer': 'Görüşmenin ya da etkinliğin yapılacağı yer.',
    'Etkinlik tarihi': 'Formun ilgili olduğu etkinliğin tarihi.',
    'Son yanıt': 'Velilerin onay vermesi gereken son tarih.',

    /* --- Gruplar --- */
    'Grup adı': 'Üyelerin göreceği ad. Örn. “Sahil Evleri Sitesi”, “3-A Sınıfı Velileri”.',
    'Görünürlük': { 'group-form': '“Mahalle”: mahallendeki herkes grubu görür ve katılabilir. “Davetli” ve “Özel”: grup listede görünmez, yalnızca davet edilenler katılır.' },

    /* --- İşletme --- */
    'İşletme adı': 'Tabelada yazan ad. Sakinler seni bu adla bulur.',
    'İşletme türü': 'Ne iş yaptığın (kafe, berber, fırın…). İşletmeler listesinde görünür.',
    'Herkese açık işletme adresi': 'Müşterilerin göreceği işletme adresi. Ev adresi yazma.',
    'Vergi levhası': 'Gerçek bir işletme olduğunu doğrulamak için. Herkese açık değildir, yalnızca platform incelemesinde kullanılır.',
    'Ürün / hizmet adı': 'Vitrinde görünecek ürün ya da hizmet.',
    'Fiyat (₺)': 'Vitrinde gösterilecek fiyat.',
    'Kampanya başlığı': 'Kısa ve dikkat çekici yaz. Örn. “Hafta içi kahve %10 indirimli”.',
    'Son gün': 'Kampanyanın geçerli olduğu son gün.',
    'Site adresi': 'İşletme web sayfanın adresi olur: seçtiğin-ad.mahallemiz.net.',
    'Vitrin başlığı': 'Web sayfanın en üstündeki kısa tanıtım cümlesi.',
    'Hakkında': 'İşletmeni birkaç cümleyle anlat: ne zamandır varsın, neyi iyi yaparsın.',
    'Hizmetler': 'Sunduğun başlıca hizmetler.',
    'Açık adres': 'Müşterilerin göreceği işletme adresi.',
    'Çalışma saatleri': 'Örn. “Hafta içi 09:00–19:00, Pazar kapalı”.',
    'Telefon': { 'business-site-form': 'Müşterilerin arayacağı numara. Web sayfanda görünür.', 'inst-contact-form': 'Kurumun herkese açık telefonu. Kurum profilinde görünür.' },
    'WhatsApp': 'Müşterilerin WhatsApp’tan yazabileceği numara.',
    'Neden': 'İzin talebinin nedeni. Yalnızca işletme yönetimi görür.',

    /* --- İş ilanları --- */
    'İlan başlığı': 'Aradığın pozisyon. Örn. “Hafta sonu garson”.',
    'Çalışma şekli': 'Tam zamanlı, yarı zamanlı ya da günlük.',
    'Ücret': 'İsteğe bağlı. Örn. “Saatlik 150 ₺” ya da “Görüşmede belirlenir”.',
    'Son başvuru': 'Bu tarihten sonra ilan kendiliğinden kapanır.',
    'Kendini kısaca tanıt': 'Deneyimini ve ne zaman çalışabileceğini yaz. Adın ve profilin işletmeye gösterilmez.',
    'İletişim notu': 'Telefon ya da e-posta. Yalnızca bu işletme görür. Boş bırakırsan işletmenin yanıtını bu sayfada görürsün.',
    'Başvurana yanıt': 'Başvuran kişi bu yanıtı İş ilanları sayfasında görür.',

    /* --- Kurum --- */
    'E-posta': { 'inst-contact-form': 'Kurumun herkese açık e-postası. Kurum profilinde görünür.' },
    'Web sitesi': { 'inst-contact-form': 'Kurumun resmî web sitesi. Kurum profilinde görünür.' },
    'Adres': { 'inst-contact-form': 'Kurum binasının adresi. Kurum profilinde görünür.' },
    'Sakin numarası': 'Ekibe eklenecek kişinin Mahallemiz üye numarası (MH-…). Kişi bunu kendi profilinde görür.',
    'Paylaşım izni': 'Kurum adına akışta paylaşım ve duyuru yapabilir.',
    'Kurum adına paylaşım yapabilsin': 'Kurum adına akışta paylaşım ve duyuru yapabilir.',
    'Mesaj izni': 'Kurum adına sakinlerle Mesajlar bölümünde yazışabilir. Yazan kişi denetim kaydında tutulur.',
    'Grup açma izni': 'Kurum adına davetli grup açabilir, kurum gruplarını yönetebilir ve sakinlerin grup başvurularını yanıtlayabilir.',
    'Yetki belgesi': 'Kurumu temsil etmeye yetkili olduğunu gösteren resmî belge (görevlendirme yazısı gibi). Yalnızca platform incelemesinde kullanılır.',
    'Kısa beyan': 'Bu mahallede oturduğunu kısaca açıkla. Onaylı sakin rozeti için incelenir.',

    /* --- Talepler ve paylaşım --- */
    'Kime': 'Talebin gideceği kurum: belediye ya da muhtarlık. Kurum talebini görür ve yanıtlar.',
    'Anket bitişi': 'Bu tarihten sonra oy verilemez; sonuçlar görünmeye devam eder.',
    'Saat': { 'post-form': 'Etkinliğin başlama saati.', 'biz-post-form': 'Etkinliğin başlama saati.', 'team-visit': 'Ziyaretin yapılacağı saat.' },
    'Uyarı bandı kapsamı': 'Resmî uyarının akışın üstünde hangi bölgede görüneceği.',
    'Uyarı seviyesi': 'Uyarının önemi. Yüksek seviye daha belirgin gösterilir.',
    'Seviye': 'Uyarının önemi. Yüksek seviye daha belirgin gösterilir.',
    'Geçerlilik bitişi': 'Bu zamandan sonra uyarı bandı kendiliğinden kalkar.',
    'Uyarı metni': 'Bantta görünecek kısa uyarı. Örn. “Yarın 10:00–14:00 su kesintisi”.',

    /* --- Gönüllü ekipleri --- */
    'Kontenjan': 'Kaç gönüllüye ihtiyaç var. Dolunca katılım kendiliğinden kapanır; boş bırakırsan sınırsız.',
    'Tarih ve saat': 'Görevin başlayacağı zaman.',
    'Sokak veya bölge': 'Açık adres yazma; yalnızca sokak ya da bölge. Kapı numarasını üstlenen gönüllüye ayrıca ilet.',
    'Gönüllü': 'Ziyareti yapacak gönüllü. Boş bırakıp sonra da atayabilirsin.',
    'Katılımcı': 'Tatbikata katılan kişi sayısı.',

    /* --- Başlıklar --- */
    'Bekleyen bildirimler': 'Borç bildirimleri, gecikme süresi dolana kadar burada bekler. “Hemen gönder” ile beklemeden gönderebilirsin.',
    'Geri alınabilir üyelikler': 'Gruptan çıkarılan üyelikler 30 gün içinde geri alınabilir. Daire ilişkisini ayrıca yeniden kurman gerekir.',
    '30 gün içinde geri alınabilir': 'Gruptan çıkarılan üyelikler 30 gün içinde geri alınabilir. Daire ilişkisini ayrıca yeniden kurman gerekir.',
    'Borç görüntüleme kaydı': 'Hangi sakinin hangi borcu ne zaman görüntülediği. Anlaşmazlıklarda “borcu gördü mü?” sorusunu yanıtlar.',
    'İşlem geçmişi': 'Borç, ödeme, IBAN değişikliği gibi tüm mali işlemlerin kim tarafından ne zaman yapıldığı. Bu kayıtlar silinemez.',
    'Borç itirazları': 'Sakin bir borca itiraz ederse o borç için hatırlatmalar durur; yönetici kabul ya da ret ile sonuçlandırır.',
    'Ödemeler': 'Sakinlerin “ödedim” bildirimleri. Onayladığında borç kapanır ve kasaya gelir olarak yazılır.',
    'Yönetim ödeme hesapları': 'Sakinlerin aidat ve borçlarını yatıracağı banka hesapları.',
    'Borçlar': 'Dairelere yazılmış borçlar. Sakin yalnızca kendi dairesinin borçlarını görür.',
    'Kasa özeti': 'Bu yılın aylara göre gelir, gider ve bakiyesi. Genel kurulda sunmak için yazdırabilirsin.',
    'Başlangıç adımları': 'Sitenin kullanıma hazır olması için önerilen ilk adımlar. Tamamlananlar işaretlenir.',
    'Daire bilgilendirmesi gönder': 'Tüm siteye değil, yalnızca seçtiğin bina ya da daireye mesaj gönderir.',
    'Giriş / çıkış kaydı': 'Siteye giren ve çıkan araç ve ziyaretçilerin defteri. Yalnızca yönetim ve personel görür.'
  };

  function norm(t) { return String(t || '').replace(/\s+/g, ' ').replace(/[:*]\s*$/, '').trim(); }
  function lookup(key, el) {
    var v = TIPS[key];
    if (!v) return '';
    if (typeof v === 'string') return v;
    var form = el.closest && el.closest('form');
    var fid = form ? (form.id || (form.dataset && form.dataset.teamForm ? 'team-' + form.dataset.teamForm : '')) : '';
    return v[fid] || v['*'] || '';
  }
  function makeBtn(tip, key) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'mh-info';
    b.setAttribute('aria-label', key + ' hakkında bilgi');
    b.setAttribute('aria-expanded', 'false');
    b.dataset.tip = tip;
    b.textContent = 'i';
    return b;
  }
  function firstText(node) {
    for (var i = 0; i < node.childNodes.length; i++) {
      var c = node.childNodes[i];
      if (c.nodeType === 3 && c.nodeValue.trim()) return c;
    }
    return null;
  }
  function apply(root) {
    if (!root || !root.querySelectorAll) return;
    root.querySelectorAll('label, h2, h3').forEach(function (el) {
      if (el.dataset.tipDone) return;
      el.dataset.tipDone = '1';
      if (el.closest('.mh-tip-skip')) return;
      var span = el.tagName === 'LABEL' ? el.querySelector(':scope > span') : null;
      var host = span && (el.classList.contains('prod-field') || !firstText(el)) ? span : el;
      var tn = firstText(host);
      if (!tn) return;
      var key = norm(tn.nodeValue);
      var tip = lookup(key, el);
      if (!tip) return;
      var btn = makeBtn(tip, key);
      if (host === span || el.tagName !== 'LABEL') {
        tn.parentNode.insertBefore(btn, tn.nextSibling);
      } else {
        var wrap = document.createElement('span');
        wrap.className = 'mh-tip-label';
        tn.parentNode.insertBefore(wrap, tn);
        wrap.appendChild(tn);
        wrap.appendChild(btn);
      }
    });
  }

  /* ---- açıklama balonu ---- */
  var pop = null, cur = null, pinned = false;
  function hide() {
    if (pop) { pop.remove(); pop = null; }
    if (cur) { cur.setAttribute('aria-expanded', 'false'); cur.removeAttribute('aria-describedby'); }
    cur = null; pinned = false;
  }
  function show(btn) {
    if (cur === btn && pop) return;
    hide();
    cur = btn;
    pop = document.createElement('div');
    pop.className = 'mh-tip-pop';
    pop.id = 'mh-tip-pop';
    pop.setAttribute('role', 'tooltip');
    pop.textContent = btn.dataset.tip;
    document.body.appendChild(pop);
    btn.setAttribute('aria-describedby', 'mh-tip-pop');
    btn.setAttribute('aria-expanded', 'true');
    var r = btn.getBoundingClientRect();
    var vw = window.innerWidth || document.documentElement.clientWidth;
    pop.style.maxWidth = Math.min(300, vw - 24) + 'px';
    var w = pop.offsetWidth, h = pop.offsetHeight;
    var left = Math.max(12, Math.min(r.left + r.width / 2 - w / 2, vw - w - 12));
    var top = r.top - h - 8;
    if (top < 8) top = r.bottom + 8;
    pop.style.left = left + 'px';
    pop.style.top = top + 'px';
  }
  document.addEventListener('mouseover', function (e) {
    var b = e.target.closest && e.target.closest('.mh-info');
    if (b && !pinned) show(b);
  });
  document.addEventListener('mouseout', function (e) {
    var b = e.target.closest && e.target.closest('.mh-info');
    if (b && !pinned && (!e.relatedTarget || !b.contains(e.relatedTarget))) hide();
  });
  document.addEventListener('focusin', function (e) { if (e.target.classList && e.target.classList.contains('mh-info')) show(e.target); });
  document.addEventListener('focusout', function (e) { if (e.target.classList && e.target.classList.contains('mh-info') && !pinned) hide(); });
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('.mh-info');
    if (b) {
      e.preventDefault(); e.stopPropagation();
      if (cur === b && pinned) { hide(); return; }
      show(b); pinned = true;
      return;
    }
    if (pop) hide();
  }, true);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && pop) hide(); });
  window.addEventListener('scroll', function () { if (pop) hide(); }, true);

  window.MHTips = { apply: apply, hide: hide };
})();
