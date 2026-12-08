// app-tips.js: site geneline yayma — yeni alanlar, bağlama göre açıklama, tüm görünümlerde uygulama
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..', '..');
function load(f) { return fs.readFileSync(path.join(root, f), 'utf8').replace(/\r\n/g, '\n'); }
function save(f, s) { fs.writeFileSync(path.join(root, f), s, 'utf8'); }
function rep(s, from, to, label) { if (s.split(from).length !== 2) throw new Error(label); return s.replace(from, () => to); }

let t = load('prod/app-tips.js');

// Zayıf genel açıklamaları kaldır, bağlama bağla
t = rep(t, "      'group-task-form': 'Yapılacak işin kısa adı.',\n      '*': 'Kısa ve anlaşılır bir başlık yaz.'\n",
  "      'group-task-form': 'Yapılacak işin kısa adı.',\n      'tlp-form': 'Sorunu kısaca yaz. Örn. “Okul önündeki sokak lambası yanmıyor”.',\n      'ops-inc-form': 'Olayı ya da arızayı kısaca yaz. Örn. “Otopark kapısı kapanmıyor”.'\n", 'baslik');
t = rep(t, "      'site-ledger-form': 'Bu para hareketinin ne olduğu. Örn. “Aralık aidat tahsilatı”, “Asansör bakımı”.',\n      '*': 'İsteğe bağlı ek bilgi.'\n",
  "      'site-ledger-form': 'Bu para hareketinin ne olduğu. Örn. “Aralık aidat tahsilatı”, “Asansör bakımı”.',\n" +
  "      'group-form': 'Grubun ne için kurulduğu. Katılmak isteyenler bunu okur.',\n" +
  "      'prod-form': 'Kısa tanım. Vitrinde ürün ya da hizmetin altında görünür.',\n" +
  "      'promo-form': 'Kampanyanın koşulları. Örn. “Yalnızca hafta içi geçerli”.',\n" +
  "      'jobp-form': 'İşin tanımı, çalışma saatleri ve aranan özellikler.',\n" +
  "      'tlp-form': 'Sorunun yerini ve ayrıntısını yaz. Kurumun yanıtını bildirim olarak alırsın.',\n" +
  "      'ops-task-form': 'İşin ayrıntısı. Personel görevi açınca bunu görür.'\n", 'aciklama');
t = rep(t, "      'fin-manual-form': 'Borcun ait olduğu ay. Raporlar bu aya göre gruplanır; aynı ay için aynı borcu iki kez oluşturmamana yardım eder.',\n      '*': 'İşlemin ait olduğu ay.'\n",
  "      'fin-manual-form': 'Borcun ait olduğu ay. Raporlar bu aya göre gruplanır; aynı ay için aynı borcu iki kez oluşturmamana yardım eder.'\n", 'donem');
t = rep(t, "'site-wizard-unit-form': 'Dairelerin ekleneceği bina.', '*': 'İşlemin yapılacağı bina.' }", "'site-wizard-unit-form': 'Dairelerin ekleneceği bina.' }", 'bina');
t = rep(t, "      'site-request-form': 'Sorunun olduğu daire. Ortak alandaysa boş bırak.',\n      '*': 'İlgili daire.'\n", "      'site-request-form': 'Sorunun olduğu daire. Ortak alandaysa boş bırak.'\n", 'daire');
t = rep(t, "      'site-request-form': 'Talebin konusu. Yönetim talepleri buna göre ayırır.',\n      '*': 'Kaydın konusu.'\n", "      'site-request-form': 'Talebin konusu. Yönetim talepleri buna göre ayırır.'\n", 'kategori');
t = rep(t, "      'site-feedback-form': '“Öneri”: bir fikir ya da iyileştirme. “Şikâyet”: bir sorunu bildirmek. Yönetici onaylarsa grupta yayınlanır.',\n      '*': 'Kaydın türü.'\n",
  "      'site-feedback-form': '“Öneri”: bir fikir ya da iyileştirme. “Şikâyet”: bir sorunu bildirmek. Yönetici onaylarsa grupta yayınlanır.',\n" +
  "      'group-form': 'Grubun amacı. “Site yönetimi” ve “Veli grubu” seçilirse grubun içinde yönetim paneli açılır. Gönüllü, yardım ve afet ekipleri kurum çatısı altında açılır.',\n" +
  "      'biz-post-form': 'Paylaşımın türü: duyuru, kampanya, etkinlik gibi. Etkinlik seçersen tarih ve yer de sorulur.',\n" +
  "      'ops-inc-form': 'Kaydın türü: arıza, güvenlik olayı, devir notu gibi. Yönetim kayıtları türe göre izler.'\n", 'tur');
t = rep(t, "      'fin-account-form': 'Pasif hesaplar sakinlere gösterilmez.',\n      '*': 'Kaydın kullanımda olup olmadığı.'\n", "      'fin-account-form': 'Pasif hesaplar sakinlere gösterilmez.'\n", 'aktif');
t = rep(t, "    'Rol': '“Malik”: dairenin sahibi. “Kiracı”: dairede kirada oturan. “Oturan”: sahibi olmayan ama dairede yaşayan (aile bireyi gibi). Borçlar sorumlu role göre yönlenir.',",
  "    'Rol': {\n      'fin-person-form': '“Malik”: dairenin sahibi. “Kiracı”: dairede kirada oturan. “Oturan”: sahibi olmayan ama dairede yaşayan (aile bireyi gibi). Borçlar sorumlu role göre yönlenir.',\n      'inst-member-form': '“Yetkili”: kurum bilgilerini düzenleyebilir. “Personel”: düzenleyemez. Paylaşım, mesaj ve grup açma izinleri ekip listesinde ayrıca verilir.'\n    },", 'rol');
t = rep(t, "    'Sakin': 'Daireye bağlanacak kişi.", "    'Sakin': { 'fin-person-form': 'Daireye bağlanacak kişi.", 'sakin1');
t = rep(t, "Yalnızca grup üyeleri seçilebilir; listede yoksa önce gruba davet et.',\n    'Rol':", "Yalnızca grup üyeleri seçilebilir; listede yoksa önce gruba davet et.' },\n    'Rol':", 'sakin2');
t = rep(t, "    'Üye': 'Gruptan çıkarılacak kişi. Daire ilişkileri de kapanır; üyelik 30 gün içinde geri alınabilir.',",
  "    'Üye': { 'fin-remove-member-form': 'Gruptan çıkarılacak kişi. Daire ilişkileri de kapanır; üyelik 30 gün içinde geri alınabilir.' },", 'uye');
t = rep(t, "    'Mesaj': 'Bilgilendirmenin metni.',", "    'Mesaj': { 'site-unit-notice-form': 'Bilgilendirmenin metni. Yalnızca hedefteki dairelerin sorumlularına gider.' },", 'mesaj');
t = rep(t, "    'Tarih': { 'site-ledger-form': 'Para hareketinin gerçekleştiği gün. Yıllık kasa raporunda bu tarihe göre yer alır.', '*': 'İşlemin tarihi.' },",
  "    'Tarih': {\n      'site-ledger-form': 'Para hareketinin gerçekleştiği gün. Yıllık kasa raporunda bu tarihe göre yer alır.',\n      'post-form': 'Etkinliğin tarihi. Etkinlik takviminde de görünür.',\n      'biz-post-form': 'Etkinliğin tarihi. Etkinlik takviminde de görünür.',\n      'site-appt-form': 'Randevu saatlerinin açılacağı gün.'\n    },", 'tarih');
t = rep(t, "    'Not': { 'site-ledger-form': 'İsteğe bağlı. Örn. fatura ya da dekont numarası.', '*': 'İsteğe bağlı kısa not.' },",
  "    'Not': { 'site-ledger-form': 'İsteğe bağlı. Örn. fatura ya da dekont numarası.', 'site-appt-form': 'Randevu alanların göreceği not. Örn. “Lütfen 5 dakika önce gelin”.' },", 'not');
t = rep(t, "    'Personel': 'Vardiyayı alacak site personeli. Listede yoksa “+ Personel ekle” ile personel bölümüne geç.',",
  "    'Personel': 'Vardiyayı alacak personel. Listede yoksa önce personel olarak ekle.',", 'personel');
t = rep(t, "    'Başlangıç': 'Başlama saati.',\n    'Bitiş': 'Bitiş saati.',",
  "    'Başlangıç': { 'shift-form': 'Vardiyanın başlama saati.', 'site-appt-form': 'Randevu verilecek saat aralığının başı.', 'veli-meeting-form': 'Görüşmelerin başlayacağı saat.' },\n    'Bitiş': { 'shift-form': 'Vardiyanın bitiş saati.', 'site-appt-form': 'Randevu verilecek saat aralığının sonu.', 'veli-meeting-form': 'Son görüşmenin biteceği saat.' },", 'saat');
t = rep(t, "    'Görüşme süresi': 'Her veliye ayrılacak süre. Seçtiğin saat aralığı bu süreye bölünerek randevu saatleri oluşturulur.',",
  "    'Görüşme süresi': { 'veli-meeting-form': 'Her veliye ayrılacak süre. Seçtiğin saat aralığı bu süreye bölünerek randevu saatleri oluşturulur.', 'site-appt-form': 'Her randevunun süresi. Seçtiğin saat aralığı bu süreye bölünerek randevu saatleri oluşturulur.' },", 'gorusme');
t = rep(t, "    'Ayrıntı': 'Ek bilgi.',", "    'Ayrıntı': { 'ops-inc-form': 'Ne oldu, nerede, kim gördü? Sonraki vardiya da okuyabilsin diye açık yaz.' },", 'ayrinti');

// Yeni alanlar
t = rep(t, "    /* --- Başlıklar --- */\n", `    /* --- Gruplar --- */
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
    'Saat': 'Etkinliğin başlama saati.',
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
`, 'yeni');

// Etiket içinde metin doğrudan değil de <span> içindeyse (onay kutulu etiketler) onu kullan; gönüllü formlarını da tanı
t = rep(t, "      var span = el.tagName === 'LABEL' ? el.querySelector(':scope > span') : null;\n      var host = span && el.classList.contains('prod-field') ? span : el;",
  "      var span = el.tagName === 'LABEL' ? el.querySelector(':scope > span') : null;\n      var host = span && (el.classList.contains('prod-field') || !firstText(el)) ? span : el;", 'host');
t = rep(t, "    var fid = form && form.id ? form.id : '';", "    var fid = form ? (form.id || (form.dataset && form.dataset.teamForm ? 'team-' + form.dataset.teamForm : '')) : '';", 'fid');
save('prod/app-tips.js', t);

// Tüm uygulama görünümlerinde uygula
let a = load('prod/app.js');
a = rep(a, "if (window.MHTips) { window.MHTips.hide(); if (state.view === 'groupSite') window.MHTips.apply(document.getElementById('app')); }",
  "if (window.MHTips) { window.MHTips.hide(); window.MHTips.apply(document.getElementById('app')); }", 'hook');
save('prod/app.js', a);
console.log('ok');
