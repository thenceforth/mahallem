var __QS = location.search; try { localStorage.setItem('mh.prod.theme', __QS.indexOf('theme=dark') > -1 ? 'dark' : 'light'); } catch (e) {}
try { if (__QS.indexOf('ctx=biz') > -1) localStorage.setItem('mh.prod.businessContext','b1'); else localStorage.removeItem('mh.prod.businessContext'); } catch (e) {}
try { if (__QS.indexOf('ctx=inst') > -1) localStorage.setItem('mh.prod.accountContext','i1'); else localStorage.removeItem('mh.prod.accountContext'); } catch (e) {}
/* Ana uygulama test düzeneği: sahte oturum + sahte Supabase yanıtları.
   Canlı veriye dokunmaz; ağ istekleri Supabase adresine gitmeden burada yanıtlanır.
   Parametreler: ?role=sakin|admin  ?empty=1 (boş akış)  ?fail=<rpc adı> */
(function () {
  'use strict';
  var Q = new URLSearchParams(location.search);
  var NOW = Date.now();
  function ago(min) { return new Date(NOW - min * 60000).toISOString(); }
  function ahead(min) { return new Date(NOW + min * 60000).toISOString(); }
  var HOOD = 31566;
  window.__calls = [];
  window.__unknown = [];

  try {
    localStorage.setItem('mh.prod.session.v1', JSON.stringify({
      access_token: 'test-token', refresh_token: 'test-refresh',
      expires_at: Math.floor(NOW / 1000) + 3600, user_id: 'p0',
      user: { id: 'p0', email: 'alper@example.com' }
    }));
  } catch (e) {}

  var profile = {
    id: 'p0', display_name: 'Alper Ö.', user_no: 'MH-100001', role: Q.get('role') || 'sakin',
    active_hood_id: HOOD, guest_hood_id: null, verified: true, trust_level: 2,
    account_frozen_until: null, created_at: ago(60 * 24 * 40), display_name_set: true,
    terms_accepted_at: ago(60 * 24 * 40), terms_version: '2026-12-03', kvkk_accepted_at: ago(60 * 24 * 40)
  };

  function post(o) {
    return Object.assign({
      id: 'x' + Math.random().toString(16).slice(2, 10), hood_id: HOOD, author_id: 'u1', body: '', category: 'sohbet', scope: 'mahalle',
      author_display: 'Ayşe D.', author_no: 'MH-100002', author_verified: true, event_at: null, event_place: null,
      created_at: ago(30), edited_at: null, comment_count: 0, institution_id: null, institution_name: null, institution_kind: null,
      institution_avatar_url: null, institution_verified: null, business_id: null, business_name: null, business_kind: null,
      business_avatar_url: null, business_verified: null, poll_options: null, poll_ends_at: null, poll_counts: null, poll_my_vote: null,
      rsvp_going: 0, rsvp_interested: 0, rsvp_my_status: null, official_alert: false, alert_level: null, alert_until: null
    }, o);
  }

  var feed = [
    post({ id: 'f1', body: 'Yarın sabah 09:00-13:00 arası Sahil Mahallesi’nde planlı su kesintisi olacaktır. Lütfen su ihtiyacınızı önceden karşılayınız.', category: 'duyuru', scope: 'ilce', author_display: null, institution_id: 'i1', institution_name: 'Çiftlikköy Belediyesi', institution_kind: 'belediye', institution_verified: true, official_alert: true, alert_level: 'uyari', alert_until: ahead(60 * 20), created_at: ago(18), comment_count: 2 }),
    post({ id: 'f2', body: 'Dün akşam parkta bir anahtarlık kaybettim, üzerinde mavi bir kedi figürü var. Bulan olursa haber verirse çok sevinirim.', category: 'kayip', created_at: ago(55), comment_count: 3 }),
    post({ id: 'f3', body: 'Mahalle temizlik günü: Cumartesi 10:00’da sahil parkında buluşuyoruz. Eldiven ve çöp torbası bizden.', category: 'etkinlik', scope: 'mahalle', author_display: 'Mehmet K.', event_at: ahead(60 * 40), event_place: 'Sahil Parkı', rsvp_going: 14, rsvp_interested: 6, created_at: ago(120), comment_count: 5 }),
    post({ id: 'f4', body: 'Mahallemizdeki çocuk parkına yeni bir kaydırak konulmasını destekliyor musunuz?', category: 'anket', author_display: 'Zeynep A.', poll_options: ['Evet', 'Hayır', 'Fikrim yok'], poll_counts: [31, 4, 7], poll_my_vote: null, poll_ends_at: ahead(60 * 48), created_at: ago(200), comment_count: 1 }),
    post({ id: 'f5', body: 'Bu hafta tüm ekmek çeşitlerinde %20 indirim. Randevusuz uğrayabilirsiniz.', category: 'duyuru', scope: 'ilce', author_display: null, business_id: 'b1', business_name: 'Sahil Fırın', business_kind: 'firin', business_verified: true, created_at: ago(300), comment_count: 0 }),
    post({ id: 'f6', body: 'Komşular merhaba, ikinci katta oturan yaşlı komşumuz için market alışverişine yardım edebilecek var mı? Haftada bir yeterli.', category: 'yardim', author_display: 'Selin T.', created_at: ago(520), comment_count: 4 }),
    post({ id: 'f7', body: 'Akşam sahilde yürüyüş yapan var mı? Hava çok güzel.', category: 'sohbet', author_display: 'Burak Y.', created_at: ago(900), comment_count: 2, scope: 'mahalle' }),
    post({ id: 'f8', body: 'İlimizde bu hafta sonu kitap fuarı başlıyor, giriş ücretsiz.', category: 'etkinlik', scope: 'il', author_display: null, institution_id: 'i2', institution_name: 'Yalova Belediyesi', institution_kind: 'belediye', institution_verified: true, event_at: ahead(60 * 70), event_place: 'Kültür Merkezi', rsvp_going: 40, rsvp_interested: 22, created_at: ago(1500), comment_count: 0 })
  ];

  var myPosts = [
    { id: 'mp1', body: 'Sahil yolundaki çukur için belediyeye bildirim yaptım, aynı sorunu yaşayanlar yorumlara yazabilir.', created_at: ago(60 * 5), edited_at: null, views: 128, comments: 9, comment_clicks: 31 },
    { id: 'mp2', body: 'Cumartesi mahalle pazarı için ortak servis düşünüyorum, ilgilenen var mı?', created_at: ago(60 * 30), edited_at: ago(60 * 29), views: 64, comments: 3, comment_clicks: 7 },
    { id: 'mp3', body: 'Park aydınlatması bu akşam da çalışmıyor.', created_at: ago(60 * 80), edited_at: null, views: 12, comments: 0, comment_clicks: 0 }
  ];
  var myComments = [
    { id: 'mc1', body: 'Ben de aynı sorunu yaşıyorum, geçen hafta bildirmiştim.', created_at: ago(120), post_id: 'f1', post_body: 'Yarın sabah planlı su kesintisi olacaktır.', post_author: 'Çiftlikköy Belediyesi' },
    { id: 'mc2', body: 'Katılıyorum, çok güzel bir fikir olur.', created_at: ago(60 * 20), post_id: 'f4', post_body: 'Mahallemizdeki çocuk parkına yeni bir kaydırak konulmasını destekliyor musunuz?', post_author: 'Zeynep A.' }
  ];
  var commentStats = [{ comment_id: 'mc1', replies: 2, post_views: 240 }, { comment_id: 'mc2', replies: 0, post_views: 96 }];

  var routes = {
    'rest/profiles': function () { return [profile]; },
    'rest/hoods': function (u) { return [{ id: HOOD, name: 'Sahil', il: 'Yalova', ilce: 'Çiftlikköy' }]; },
    'rest/age_confirmations': function () { return [{ confirmed_at: ago(60 * 24 * 40), policy_version: '2026-12-03' }]; },
    'rest/user_security': function () { return [{ password_set: true }]; },
    'rpc/write_access_status': function () { return [{ write_allowed: true, reason: 'ok', session_started_at: ago(60), session_age_seconds: 3600, threshold_seconds: 600, grant_seconds: 2592000, write_until: ahead(60 * 24 * 7), absolute_expires_at: ahead(60 * 24 * 30) }]; },
    'rpc/hood_scope_feed_page': function (u, b) { if (Q.get('empty')) return []; var s = (b && b.p_scope) || 'mahalle'; return feed.filter(function (p) { return s === 'il' || (s === 'ilce' ? p.scope !== 'il' || true : p.scope === 'mahalle' || p.official_alert); }); },
    'rpc/hood_scope_feed': function () { return feed; },
    'rpc/hood_stats': function () { return [{ residents: 128, verified_residents: 71, posts: 84, businesses: 6, institutions: 2 }]; },
    'rpc/hood_region_stats': function () { return [{ scope: 'mahalle', label: 'Sahil', residents: 128, verified_residents: 71, posts: 84, businesses: 6, institutions: 2 }, { scope: 'ilce', label: 'Çiftlikköy', residents: 940, verified_residents: 420, posts: 612, businesses: 58, institutions: 4 }, { scope: 'il', label: 'Yalova', residents: 3100, verified_residents: 1400, posts: 2200, businesses: 190, institutions: 11 }]; },
    'rpc/account_profile_posts': function () { return myPosts; },
    'rpc/account_profile_comments': function () { return myComments; },
'rpc/neighbor_province_events': function () { var t=Date.now(); return [{id:'n1',hood_id:2,il:'Bursa',ilce:'Nilüfer',body:'Nilüfer Belediyesi Bahar Şenliği',event_at:new Date(t+3*864e5).toISOString(),event_place:'Özlüce Parkı',created_at:new Date(t).toISOString(),institution_id:'i9',institution_name:'Nilüfer Belediyesi',institution_kind:'belediye',business_id:null,business_name:null},{id:'n2',hood_id:3,il:'Kocaeli',ilce:'İzmit',body:'Kafe Mola akustik gece',event_at:new Date(t+5*864e5).toISOString(),event_place:'Kafe Mola',created_at:new Date(t).toISOString(),institution_id:null,business_id:'b9',business_name:'Kafe Mola'}]; },
      'rpc/my_comment_stats': function () { return commentStats; },
    'rpc/my_referral_count': function () { return 3; },
    'rpc/my_blocked_users': function () { return []; },
    'rpc/record_post_views': function () { return null; },
    'rpc/record_post_comment_click': function () { return null; },
    'rest/business_members': function () { return [{ business_id: 'b1', role: 'sahip', status: 'active', business: { id: 'b1', name: 'Kafe Mola', kind: 'Kafe', address_public: 'Sahil Mah.', avatar_url: null, status: 'active', verified: true, hood_id: HOOD } }]; },
    'rest/businesses': function () { return [{ id: 'b1', name: 'Kafe Mola', kind: 'Kafe', address_public: 'Sahil Mah.', avatar_url: null, status: 'active', verified: true }]; },
    'rest/modules': function () { return [{ id: 'ekip', name: 'Ekip & işleyiş', description: 'Personelini ekle; görev, vardiya, izin ve defter.', status: 'active' }, { id: 'sayfa', name: 'Tek sayfa web sitesi', description: 'Vitrin', status: 'active' }, { id: 'satis', name: 'Ürün ve fiyat listesi', description: 'Fiyatlı katalog', status: 'active' }, { id: 'ilan', name: 'İş ilanları', description: 'İlan ve başvurular', status: 'active' }, { id: 'promosyon', name: 'Promosyon ve kampanya', description: 'Kampanya', status: 'active' }]; },
    'rest/business_modules': function () { return [{ module_id: 'sayfa' }, { module_id: 'satis' }, { module_id: 'promosyon' }, { module_id: 'ilan' }, { module_id: 'ekip' }]; },
    'rest/business_documents': function () { return [{ kind: 'vergi', status: 'approved', created_at: ago(60 * 24 * 3) }]; },
    'rpc/business_products_list': function () { return [{ id: 'p1', name: 'Filtre kahve', description: 'Günün çekirdeği', price_cents: 8500, available: true }, { id: 'p2', name: 'Cheesecake', description: null, price_cents: null, available: false }]; },
    'rest/institution_members': function () { return __QS.indexOf('ctx=inst') > -1 ? [{ role: 'sahip', status: 'active', can_publish: true, institution: { id: 'i1', belde: __QS.indexOf('belde=1') > -1 ? 'Çamlık' : null, kind: 'belediye', name: 'Çiftlikköy Belediyesi', il: 'Yalova', ilce: 'Çiftlikköy', hood_id: HOOD, alert_scope: 'ilce', alert_ilce: 'Çiftlikköy', status: 'active', verified: true, avatar_url: null } }] : []; },
  'rest/groups': function () { return [{ id: 'g1', name: 'Güneş Sitesi', description: 'A ve B blok', kind: (__QS.indexOf('veli=1') > -1 ? 'veli' : 'site'), visibility: 'private', owner_id: 'p0', created_at: ago(60 * 24 * 90), hood_id: HOOD }]; },
    'rest/group_members': function () { return [{ group_id: 'g1', role: 'kurucu', status: 'active', group: { id: 'g1', name: 'Güneş Sitesi', kind: (__QS.indexOf('veli=1') > -1 ? 'veli' : 'site'), hood_id: HOOD } }]; },
    'rest/group_modules': function () { return [{ module_id: 'site_yonetimi' }, { module_id: 'kasa' }, { module_id: 'plaka_defteri' }, { module_id: 'guvenlik_vardiya' }]; },
    'rpc/group_members_detail': function () { return [{ profile_id: 'p0', display_name: 'Alper Ö.', role: 'kurucu', status: 'active', is_teacher: false }]; },
    'rpc/my_staff_sites': function () { return Q.get('staff') ? [{ group_id: 'g9', group_name: 'Deniz Sitesi', title: 'Güvenlik' }] : []; },
  'rpc/group_staff_list': function () { return [{ profile_id: 'p5', display_name: 'Ahmet Yılmaz', user_no: 'MH-200123', title: 'Güvenlik', created_at: new Date().toISOString() }]; },
  'rpc/group_ops_tasks_list': function () { return [{ id: 't1', title: 'Havuz kontrolü', description: 'Klor seviyesi', due_date: '2020-01-01', assigned_to: 'p5', assigned_name: 'Ahmet Yılmaz', done_at: null, created_at: new Date().toISOString() }]; },
  'rpc/group_incident_list': function () { return [{ id: 'i1', kind: 'ariza', title: 'B blok asansörü çalışmıyor', note: 'Kat 3', reporter: 'Ahmet Yılmaz', resolved_at: null, created_at: new Date().toISOString() }]; },
  'rpc/group_plate_list': function () { return [{ id: 'l1', plate: '16ABC123', person_name: null, direction: 'giris', note: 'Misafir', created_at: new Date().toISOString() }]; },
  'rpc/group_staff_add': function () { return 'p5'; },
  'rpc/my_staff_businesses': function () { return Q.get('staff') ? [{ business_id: 'b1', business_name: 'Kafe Mola', title: 'Kasiyer' }] : []; },
  'rpc/business_staff_list': function () { return [{ profile_id: 'p5', display_name: 'Ahmet Yılmaz', user_no: 'MH-200123', title: 'Kasiyer', created_at: new Date().toISOString() }, { profile_id: 'p6', display_name: 'Zeynep Kaya', user_no: 'MH-200456', title: 'Garson', created_at: new Date().toISOString() }]; },
  'rpc/business_task_list': function () { return [{ id: 't1', title: 'Vitrin düzenlemesi', description: 'Yeni kampanya afişleri', due_date: '2020-01-01', assigned_to: 'p5', assigned_name: 'Ahmet Yılmaz', done_at: null, created_at: new Date().toISOString() }, { id: 't2', title: 'Kasa sayımı', description: null, due_date: null, assigned_to: null, assigned_name: null, done_at: new Date().toISOString(), created_at: new Date().toISOString() }]; },
  'rpc/business_shift_list': function () { var d = new Date().toISOString().slice(0, 10); return [{ id: 's1', staff_id: 'p5', staff_name: 'Ahmet Yılmaz', shift_date: d, start_time: '09:00:00', end_time: '17:00:00', note: 'Kasa' }, { id: 's2', staff_id: 'p6', staff_name: 'Zeynep Kaya', shift_date: d, start_time: '12:00:00', end_time: '20:00:00', note: null }]; },
  'rpc/business_leave_list': function () { var d = new Date().toISOString().slice(0, 10); return [{ id: 'l1', staff_id: 'p6', staff_name: 'Zeynep Kaya', from_date: d, to_date: d, reason: 'Doktor randevusu', status: 'pending', created_at: new Date().toISOString() }]; },
  'rpc/business_log_list': function () { return [{ id: 'g1', kind: 'eksik', title: 'Kasa kağıdı bitti', note: 'Yarın sabah sipariş verilecek', author: 'Ahmet Yılmaz', resolved_at: null, created_at: new Date().toISOString() }]; },
  'rpc/group_shift_list': function () { return [{ id: 's1', shift_date: new Date().toISOString().slice(0, 10), start_time: '08:00:00', end_time: '16:00:00', person_name: 'Ahmet Bey', note: 'Ana kapı' }]; },
    'rpc/group_plate_list': function () { return [{ id: 'l1', plate: '77ABC123', person_name: 'Misafir', direction: 'giris', note: 'B Blok 4', created_at: ago(30) }, { id: 'l2', plate: '34XYZ987', person_name: null, direction: 'cikis', note: null, created_at: ago(90) }]; },
    'rpc/complaint_targets': function () { return Q.get('notarget') ? [] : [{ id: 'i1', name: 'Nilüfer Belediyesi', kind: 'belediye' }, { id: 'm1', name: 'Sahil Mahallesi Muhtarlığı', kind: 'muhtar' }]; },
    'rpc/my_complaints': function () { return window.__cmp = window.__cmp || [{ id: 'c1', title: 'Park lambası yanmıyor', body: 'Sahil Parkı girişindeki iki lamba üç gündür yanmıyor.', category: 'aydinlatma', status: 'in_progress', visibility: 'public', resolution_text: 'Armatür değişimi bu hafta tamamlanacak.', message_count: 2, institution_name: 'Nilüfer Belediyesi', institution_note: 'Ekip yönlendirildi, yarın değişecek.', created_at: ago(3000) }, { id: 'c2', title: 'Çöp konteyneri taşıyor', body: '', category: 'temizlik', status: 'resolved', visibility: 'private', message_count: 0, institution_name: 'Nilüfer Belediyesi', institution_note: 'Toplama sıklığı artırıldı.', created_at: ago(9000) }]; },
    'rpc/create_municipal_complaint': function (u, b) { window.__cmp = window.__cmp || []; window.__cmp.unshift({ id: 'cn' + Date.now(), title: b.p_title, body: b.p_body, category: b.p_category, status: 'open', institution_name: 'Nilüfer Belediyesi', created_at: new Date().toISOString() }); return 'ok'; },
    'rpc/institution_complaints': function () { return window.__inb = window.__inb || [{ id: 'k1', title: 'Kaldırım taşları çökmüş', body: 'Okul önündeki kaldırımda çökme var, yaşlılar için tehlikeli.', category: 'yol', status: 'open', author_no: 'MH-48213', created_at: ago(120) }, { id: 'k2', title: 'Park lambası yanmıyor', body: 'Sahil Parkı girişi.', category: 'aydinlatma', status: 'in_progress', institution_note: 'Ekip yönlendirildi.', author_no: 'MH-30771', created_at: ago(3000) }, { id: 'k3', title: 'Sokak köpekleri için mama noktası', body: '', category: 'diger', status: 'open', author_no: 'MH-11902', created_at: ago(5400) }, { id: 'k4', title: 'Çöp konteyneri taşıyor', body: '', category: 'temizlik', status: 'resolved', institution_note: 'Çözüldü.', author_no: 'MH-22456', created_at: ago(9000) }]; },
    'rpc/public_complaints': function () { return [{ id: 'p1', title: 'Okul önü kaldırım çökmesi', body: 'Kaldırım taşları oturmuş, yaşlılar için tehlikeli.', category: 'yol', status: 'in_progress', resolution_text: 'Zemin etüdü yapıldı, taşlar bu hafta yenilenecek.', institution_name: 'Nilüfer Belediyesi', published_at: ago(600), mine: false, message_count: 3 }, { id: 'p2', title: 'Park çöp konteyneri taşıyor', body: '', category: 'temizlik', status: 'resolved', resolution_text: 'Toplama sıklığı günde 2 kez yapıldı.', institution_name: 'Nilüfer Belediyesi', published_at: ago(5000), mine: false, message_count: 1 }]; },
    'rpc/complaint_thread': function () { return [{ id: 'm1', side: 'author', body: 'Fotoğraf ekleyemedim, park girişindeki iki lamba.', is_public: false, mine: true, created_at: ago(300) }, { id: 'm2', side: 'institution', body: 'Teşekkürler, ekibimizi yönlendirdik. Yarın değişecek.', is_public: false, mine: false, created_at: ago(200) }]; },
    'rpc/post_complaint_message': function () { return null; },
    'rpc/set_complaint_visibility': function () { return null; },
    'rpc/delete_complaint': function () { return null; },
    'rpc/jobs_list': function () { return [{ id: 'j1', title: 'Tezgâh görevlisi', description: 'Sabah vardiyası (07:00-15:00). Müşteri ilişkileri güçlü, takım çalışmasına yatkın.', employment: 'tam', salary_text: '25.000 ₺ + yemek', expires_at: new Date(Date.now() + 12 * 864e5).toISOString().slice(0, 10), business_name: 'Kafe Mola', hood_name: 'Sahil', ilce: 'Çiftlikköy', applied: false, mine: false }, { id: 'j2', title: 'Hafta sonu kurye', description: 'Mahalle içi teslimat, kendi motoru olan tercih edilir.', employment: 'yari', salary_text: '', expires_at: new Date(Date.now() + 5 * 864e5).toISOString().slice(0, 10), business_name: 'Sahil Eczanesi', hood_name: 'Sahil', ilce: 'Çiftlikköy', applied: true, mine: false }]; },
    'rpc/my_job_applications': function () { return [{ id: 'a1', job_id: 'j2', title: 'Hafta sonu kurye', business_name: 'Sahil Eczanesi', status: 'shortlisted', reply: 'Cumartesi 10:00\'da uğrayabilirsiniz.', created_at: ago(900), job_active: true }]; },
    'rpc/job_apply': function () { return 'x'; },
  'rpc/job_report': function () { return null; },
    'rpc/job_application_withdraw': function () { return null; },
    'rpc/business_jobs_list': function () { return [{ id: 'j1', title: 'Tezgâh görevlisi', employment: 'tam', salary_text: '25.000 ₺ + yemek', status: 'active', expires_at: new Date(Date.now() + 12 * 864e5).toISOString().slice(0, 10), expired: false, applications: 3, new_applications: 2 }]; },
    'rpc/job_applications_list': function () { return [{ id: 'ap1', applicant_no: 'MH-48213', note: 'Üç yıl kafe deneyimim var, sabah vardiyasına uygunum.', contact: '', status: 'new', created_at: ago(120) }, { id: 'ap2', applicant_no: 'MH-30771', note: '', contact: 'ahmet@example.com', status: 'seen', created_at: ago(2000) }]; },
    'rpc/job_application_update': function () { return null; },
    'rpc/job_save': function () { return 'x'; },
    'rpc/job_delete': function () { return null; },
    'rpc/update_complaint_status': function () { return null; },
    'rpc/business_promos_list': function () { return [{ id: 'q1', title: 'Hafta sonu 2 al 1 öde', description: 'Tüm içeceklerde', valid_until: '2026-12-20', active: true }]; }
  };

  var realFetch = window.fetch.bind(window);
  window.fetch = function (input, init) {
    var url = typeof input === 'string' ? input : (input && input.url) || '';
    if (url.indexOf('supabase.co') === -1) return realFetch(input, init);
    var path = url.replace(/^https?:\/\/[^/]+/, '');
    var key = null, body = null;
    try { body = init && init.body ? JSON.parse(init.body) : null; } catch (e) {}
    var m = path.match(/^\/rest\/v1\/rpc\/([a-z0-9_]+)/);
    if (m) key = 'rpc/' + m[1];
    else { m = path.match(/^\/rest\/v1\/([a-z0-9_]+)/); if (m) key = 'rest/' + m[1]; }
    window.__calls.push(key || path);
    function reply(status, data) { return Promise.resolve(new Response(data == null ? '' : JSON.stringify(data), { status: status, headers: { 'Content-Type': 'application/json' } })); }
    if (path.indexOf('/auth/v1/') === 0) {
      if (path.indexOf('/auth/v1/user') === 0) return reply(200, { id: 'p0', email: 'alper@example.com' });
      return reply(200, []);
    }
    if (Q.get('fail') && key === Q.get('fail')) return reply(500, { message: 'Sahte sunucu hatası' });
    if (key && routes[key]) return reply(200, routes[key](path, body));
    window.__unknown.push(key || path);
    return reply(200, key && key.indexOf('rpc/') === 0 ? null : []);
  };

  // ?go=<görünüm> : yüklenince ilgili menü düğmesine bir kez tıkla (örn. profile, groups, businesses)
  var goView = Q.get('go');
  if (goView) {
    var tries = 0;
    var timer = setInterval(function () {
      tries++;
      var btn = (document.querySelector('[data-nav-view="' + goView + '"]') || document.querySelector('[data-view="' + goView + '"]'));
      if (btn) { clearInterval(timer); btn.click(); var sels = (Q.get('click') || '').split('|').filter(Boolean); (function next(i) { if (i >= sels.length) return; var t2 = 0, h2 = setInterval(function () { t2++; var el = document.querySelector(sels[i]); if (el) { clearInterval(h2); el.click(); next(i + 1); } else if (t2 > 60) clearInterval(h2); }, 200); })(0); }
      else if (tries > 80) clearInterval(timer);
    }, 150);
  }
})();