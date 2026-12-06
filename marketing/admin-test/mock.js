/* Yönetim paneli test düzeneği: sahte oturum + sahte Supabase yanıtları.
   Canlı veriye dokunmaz. Kullanım: /marketing/admin-test/index.html#/profiles
   Ek parametreler: ?missing=admin_hood_overview,admin_mail_overview  ?act=open-profile&data={"id":"p3"}  ?fail=admin_posts */
(function () {
  var now = Date.now(), DAY = 86400000, qs = new URLSearchParams(location.search);
  function ago(d, h) { return new Date(now - d * DAY - (h || 0) * 3600000).toISOString(); }
  function day(n) { return new Date(now - n * DAY).toISOString().slice(0, 10); }

  var payload = btoa(JSON.stringify({ sub: 'p0' })).replace(/=/g, '');
  localStorage.setItem('mh.prod.session.v1', JSON.stringify({ access_token: 'h.' + payload + '.s', refresh_token: 'r', expires_at: Math.floor(now / 1000) + 3600, user_id: 'p0' }));

  var NAMES = ['Mehmet Yılmaz', 'Ayşe Demir', 'Mustafa Kaya', 'Fatma Çelik', 'Ali Şahin', 'Zeynep Aydın', 'Hasan Öztürk', 'Elif Arslan', 'İbrahim Doğan', 'Merve Kılıç', 'Emre Yıldız', 'Selin Polat', 'Burak Koç', 'Deniz Aksoy', 'Cem Erdem', 'Gül Tekin', 'Test Kullanıcı', 'Yusuf Güneş', 'Esra Bulut', 'Kemal Acar', 'Pınar Özkan', 'Oğuz Kurt', 'Seda Çakır', 'Tolga Işık', 'Hülya Aslan', 'Volkan Uçar', 'Derya Karaca', 'Barış Tunç'];
  var HOODS = [['Kızılay', 'Ankara', 'Çankaya'], ['Bahçelievler', 'Ankara', 'Çankaya'], ['Moda', 'İstanbul', 'Kadıköy'], ['Cihangir', 'İstanbul', 'Beyoğlu'], ['Alsancak', 'İzmir', 'Konak']];
  var profiles = NAMES.map(function (n, i) {
    var h = i % 7 === 6 ? null : HOODS[i % HOODS.length];
    return { profile_id: 'p' + i, display_name: n, user_no: 'MH-' + String(1000 + i), role: i === 0 ? 'admin' : 'sakin', email: n.toLowerCase().replace(/[^a-z]/g, '') + '@example.com', registered_at: ago(40 - i), last_sign_in_at: ago(i % 9, i), hood_name: h ? h[0] : null, verified: i % 3 === 0, business_count: i === 3 ? 1 : i === 5 ? 2 : 0, institution_count: i === 7 ? 1 : 0, posts_count: i * 2 % 11, kvkk_accepted_at: i % 5 === 4 ? null : ago(30), terms_accepted_at: ago(30), terms_version: '2026-12-03', kvkk_current: i % 5 !== 4 };
  });
  var posts = [];
  for (var i = 0; i < 14; i++) {
    posts.push({ post_id: 'po' + i, author_id: 'p' + (i + 1), author_display: NAMES[i + 1], author_no: 'MH-' + (1001 + i), author_verified: i % 2 === 0, hood_name: HOODS[i % 5][0], il: HOODS[i % 5][1], ilce: HOODS[i % 5][2], category: ['sohbet', 'soru', 'etkinlik', 'duyuru', 'kayip'][i % 5], scope: ['mahalle', 'ilce', 'il'][i % 3], body: ['Mahallede dün akşam elektrik kesintisi oldu, sizde de var mıydı?', 'Hafta sonu çocuk parkında temizlik etkinliği düzenliyoruz, herkes davetli.', 'Kayıp kedi: Sarman, sarı gözlü, Moda sahil çevresinde kayboldu.', 'Bu apartmanın girişindeki ışık yine yanmıyor, yönetimle konuşan var mı?', 'İyi bir ekmek fırını öneren var mı?'][i % 5] + (i > 8 ? ' (ek metin ' + i + ')' : ''), status: i === 3 ? 'hidden' : i === 7 ? 'removed' : 'published', created_at: ago(i * 0.6, i), event_at: i % 5 === 2 ? ago(-3) : null, event_place: i % 5 === 2 ? 'Mahalle parkı' : null, comment_count: i % 4, report_count: i === 2 ? 2 : i === 5 ? 1 : 0 });
  }
  var businesses = [
    { business_id: 'b1', name: 'Fırın Sokağı Ekmek', kind: 'Fırın', address_public: 'Moda Cad. 12', status: 'pending', verified: false, applied_at: ago(5), reviewed_at: null, owner_display: NAMES[3], owner_no: 'MH-1003', owner_id: 'p3', hood_name: 'Moda', document_path: 'u/p3/vergi.pdf' },
    { business_id: 'b2', name: 'Çiçek Dünyası', kind: 'Çiçekçi', address_public: 'Kızılay Sk. 4', status: 'pending', verified: false, applied_at: ago(1), reviewed_at: null, owner_display: NAMES[5], owner_no: 'MH-1005', owner_id: 'p5', hood_name: 'Kızılay', document_path: null },
    { business_id: 'b3', name: 'Test İşletmesi', kind: 'Diğer', address_public: null, status: 'active', verified: true, applied_at: ago(20), reviewed_at: ago(19), owner_display: NAMES[5], owner_no: 'MH-1005', owner_id: 'p5', hood_name: 'Kızılay', document_path: null },
    { business_id: 'b4', name: 'Güneş Market', kind: 'Market', address_public: 'Alsancak 7', status: 'active', verified: true, applied_at: ago(30), reviewed_at: ago(28), owner_display: NAMES[9], owner_no: 'MH-1009', owner_id: 'p9', hood_name: 'Alsancak', document_path: 'u/p9/vergi.pdf' },
    { business_id: 'b5', name: 'Eski Dükkan', kind: 'Hediyelik', address_public: null, status: 'closed', verified: false, applied_at: ago(25), reviewed_at: ago(24), owner_display: NAMES[11], owner_no: 'MH-1011', owner_id: 'p11', hood_name: 'Moda', document_path: 'u/p11/x.pdf' }
  ];
  var institutions = [
    { institution_id: 'i1', kind: 'belediye', name: 'Çankaya Belediyesi', il: 'Ankara', ilce: 'Çankaya', hood_name: null, status: 'pending', verified: false, applied_at: ago(4), reviewed_at: null, owner_display: NAMES[7], owner_no: 'MH-1007', owner_id: 'p7', document_path: 'u/p7/yetki.pdf', alert_scope: 'ilce', alert_ilce: 'Çankaya' },
    { institution_id: 'i2', kind: 'muhtar', name: 'Moda Mahallesi Muhtarlığı', il: 'İstanbul', ilce: 'Kadıköy', hood_name: 'Moda', status: 'pending', verified: false, applied_at: ago(0.5), reviewed_at: null, owner_display: NAMES[12], owner_no: 'MH-1012', owner_id: 'p12', document_path: null, alert_scope: null, alert_ilce: null },
    { institution_id: 'i3', kind: 'belediye', name: 'Konak Belediyesi', il: 'İzmir', ilce: 'Konak', hood_name: null, status: 'active', verified: true, applied_at: ago(15), reviewed_at: ago(14), owner_display: NAMES[13], owner_no: 'MH-1013', owner_id: 'p13', document_path: 'u/p13/yetki.pdf', alert_scope: 'il', alert_ilce: null }
  ];
  var sites = [
    { site_id: 's1', business_id: 'b4', business_name: 'Güneş Market', business_kind: 'Market', business_status: 'active', slug: 'gunes-market', headline: 'Mahallenin taze marketi', description: 'Taze sebze, meyve ve günlük ihtiyaçlar. Hafta içi 08:00-22:00 açığız.', published: true, cover_url: null, updated_at: ago(2), owner_id: 'p9', owner_display: NAMES[9], owner_no: 'MH-1009', hood_name: 'Alsancak' },
    { site_id: 's2', business_id: 'b3', business_name: 'Test İşletmesi', business_kind: 'Diğer', business_status: 'active', slug: 'test', headline: null, description: null, published: true, cover_url: null, updated_at: ago(9), owner_id: 'p5', owner_display: NAMES[5], owner_no: 'MH-1005', hood_name: 'Kızılay' }
  ];
  var verifications = [
    { verification_id: 'v1', profile_id: 'p2', display_name: NAMES[2], user_no: 'MH-1002', hood_name: 'Moda', note: 'Moda Cad. 45 numarada oturuyorum.', status: 'pending', applied_at: ago(3), reviewed_at: null, review_note: null },
    { verification_id: 'v2', profile_id: 'p4', display_name: NAMES[4], user_no: 'MH-1004', hood_name: 'Alsancak', note: null, status: 'pending', applied_at: ago(0.2), reviewed_at: null, review_note: null },
    { verification_id: 'v3', profile_id: 'p6', display_name: NAMES[6], user_no: 'MH-1006', hood_name: 'Kızılay', note: 'Muhtarlıktan ikametgah belgem var.', status: 'approved', applied_at: ago(10), reviewed_at: ago(9.9), review_note: null },
    { verification_id: 'v4', profile_id: 'p8', display_name: NAMES[8], user_no: 'MH-1008', hood_name: 'Cihangir', note: 'deneme', status: 'rejected', applied_at: ago(12), reviewed_at: ago(11), review_note: 'Yetersiz bilgi' }
  ];
  var recovery = [
    { id: 'r1', reference: 'HK-2026-0001', profile_id: 'p10', email: 'merve@example.com', contact_email: 'merve2@example.com', user_no: 'MH-1010', display_name: NAMES[10], hood: 'Moda', issue: 'email_lost', details: 'Eski e-posta adresime erişemiyorum, yeni adresle giriş yapmak istiyorum.', status: 'new', admin_note: null, created_at: ago(1), updated_at: ago(1), banned_until: null },
    { id: 'r2', reference: 'HK-2026-0002', profile_id: null, email: 'bilinmeyen@example.com', contact_email: null, user_no: null, display_name: null, hood: null, issue: 'stolen', details: 'Hesabım çalındı.', status: 'reviewing', admin_note: 'Profil eşleşmedi', created_at: ago(2), updated_at: ago(1), banned_until: null },
    { id: 'r3', reference: 'HK-2026-0003', profile_id: 'p14', email: 'cem@example.com', contact_email: null, user_no: 'MH-1014', display_name: NAMES[14], hood: 'Kızılay', issue: 'mfa_lost', details: 'Telefon kayboldu.', status: 'resolved', admin_note: 'Çözüldü', created_at: ago(8), updated_at: ago(7), banned_until: ago(-10) }
  ];
  var reports = [
    { id: 'rp1', reporter_id: 'p3', reporter_name: NAMES[3], reporter_no: 'MH-1003', target_type: 'post', target_id: 'po2', reason: 'Spam veya reklam', note: null, status: 'open', created_at: ago(0.3), preview: 'Kayıp kedi: Sarman…', author_id: 'p3', author_name: NAMES[3], author_no: 'MH-1003', report_count: 2 },
    { id: 'rp2', reporter_id: 'p4', reporter_name: NAMES[4], reporter_no: 'MH-1004', target_type: 'comment', target_id: 'c9', reason: 'Hakaret', note: 'İncelendi', status: 'reviewing', created_at: ago(2), preview: 'Saygısız bir yorum örneği', author_id: 'p9', author_name: NAMES[9], author_no: 'MH-1009', report_count: 1 },
    { id: 'rp3', reporter_id: 'p6', reporter_name: NAMES[6], reporter_no: 'MH-1006', target_type: 'post', target_id: 'po5', reason: 'Yanıltıcı bilgi', note: null, status: 'resolved', created_at: ago(9), preview: 'Eski bir duyuru', author_id: 'p5', author_name: NAMES[5], author_no: 'MH-1005', report_count: 1 }
  ];
  var reviews = [
    { id: 'rv1', target_type: 'post', target_id: 'po9', author_id: 'p15', author_name: NAMES[15], author_no: 'MH-1015', reason: 'IBAN içeriyor', preview: 'Bana TR12 0006 … numarasına para gönderin, kefil olurum', created_at: ago(0.1) },
    { id: 'rv2', target_type: 'comment', target_id: 'c4', author_id: 'p16', author_name: NAMES[16], author_no: 'MH-1016', reason: 'Filtre kelimesi: kumar', preview: 'Kumar sitesi için tıklayın', created_at: ago(1.5) }
  ];
  var terms = ['kumar', 'bahis', 'iban', 'kredi', 'dolandırıcı', 'küfür1', 'casino', 'ucuz ilaç'].map(function (t, i) { return { term: t, action: i % 3 === 0 ? 'flag' : 'block', active: true, category: ['spam', 'fraud', 'adult', 'general'][i % 4], severity: 2, auto_generated: i % 2 === 0, created_at: ago(20) }; });
  var leads = [
    { id: 'l1', created_at: ago(0.4), kind: 'belediye', name: 'Etimesgut Belediyesi', il: 'Ankara', ilce: 'Etimesgut', contact_name: 'Ahmet Bey', email: 'ahmet@etimesgut.example', phone: '0312 555 11 22', note: 'Sistemi tanıtmak için görüşmek isteriz.', status: 'new', consent_at: ago(0.4) },
    { id: 'l2', created_at: ago(6), kind: 'muhtar', name: 'Alsancak Muhtarlığı', il: 'İzmir', ilce: 'Konak', contact_name: 'Muhtar Selim', email: null, phone: '0532 000 00 00', note: null, status: 'contacted', consent_at: ago(6) },
    { id: 'l3', created_at: ago(12), kind: 'belediye', name: 'Seyhan Belediyesi', il: 'Adana', ilce: 'Seyhan', contact_name: 'Hatice Hn.', email: 'hatice@seyhan.example', phone: null, note: 'Bilgi talep ediyoruz', status: 'converted', consent_at: ago(12) }
  ];
  var audit = [
    { occurred_at: ago(0.05), source: 'audit', actor_id: 'p0', actor_name: NAMES[0], actor_no: 'MH-1000', action: 'user_ban', target: 'profile:p10aaaaaaaa', detail: '{"reason":"Spam hesabı","via":"recovery"}' },
    { occurred_at: ago(0.5), source: 'moderation', actor_id: 'p0', actor_name: NAMES[0], actor_no: 'MH-1000', action: 'hide', target: 'post:po3bbbbbbbb', detail: 'Topluluk kuralları' },
    { occurred_at: ago(1), source: 'audit', actor_id: 'p0', actor_name: NAMES[0], actor_no: 'MH-1000', action: 'document_viewed', target: 'business-documents', detail: '{"path":"u/p3/vergi.pdf"}' },
    { occurred_at: ago(3), source: 'audit', actor_id: null, actor_name: null, actor_no: null, action: 'lead_status', target: 'l2', detail: '{"status":"contacted"}' }
  ];
  var mail = {
    queue: { total: 14, sent: 12, pending: 1, failed: 1 },
    recent: [{ id: 'm1', ref_type: 'business', subject: 'İşletmeniz onaylandı', created_at: ago(1), sent_at: ago(1), attempts: 1, last_error: null }, { id: 'm2', ref_type: 'resident', subject: 'Sakin onayınız tamamlandı', created_at: ago(2), sent_at: null, attempts: 3, last_error: 'SMTP 550 mailbox unavailable' }, { id: 'm3', ref_type: 'institution', subject: 'Kurum başvurunuz onaylandı', created_at: ago(0.1), sent_at: null, attempts: 0, last_error: null }],
    newsletter: { pending: 2, confirmed: 31, unsubscribed: 3 },
    subscribers: [{ id: 'n1', email: 'abone1@example.com', name: 'Abone Bir', status: 'confirmed', source: 'landing', created_at: ago(5), confirmed_at: ago(5), unsubscribed_at: null }, { id: 'n2', email: 'abone2@example.com', name: null, status: 'pending', source: 'footer', created_at: ago(1), confirmed_at: null, unsubscribed_at: null }],
    digest_enabled: 17,
    inactivity: [{ display_name: 'Eski Üye', email: 'eski@example.com', status: 'final_warned', last_seen_at: ago(300), first_warned_at: ago(40), final_warned_at: ago(10), delete_after: ago(-5), last_error: null }]
  };
  var hoods = HOODS.map(function (h, i) { return { hood_id: i + 1, il: h[1], ilce: h[2], name: h[0], members: 12 - i * 2, verified: 4 - i, posts_30d: i === 4 ? 0 : 9 - i, last_post_at: ago(i) }; });
  var system = { generated_at: new Date().toISOString(), db_size_mb: 48.3, counts: { profiles: 28, posts: 14, comments: 40, groups: 3, hoods_with_members: 5, notifications: 210, push_subscriptions: 9, traffic_logs: 5400 }, traffic: { oldest: ago(250), newest: ago(0) }, cron: [{ name: 'hesap-saklama', schedule: '0 3 * * *', active: true, last_status: 'succeeded', last_run: ago(0.4), last_message: 'ok' }, { name: 'trafik-temizle', schedule: '30 3 * * 0', active: true, last_status: 'failed', last_run: ago(2), last_message: 'permission denied' }, { name: 'ozet-mail', schedule: '0 8 * * 1', active: false, last_status: null, last_run: null, last_message: null }] };
  var daily = []; for (var d = 13; d >= 0; d--) daily.push({ day: day(d), signups: (d * 3) % 5, posts: (d * 7) % 9 + 1, comments: (d * 5) % 7, reports: d % 4 === 0 ? 1 : 0 });
  var traffic = {
    totals: { today: 142, live_now: 3, opens_range: 1830, sessions_range: 910, logged_range: 520, session_opens_range: 1830, anonymous_range: 1310 },
    daily: daily.map(function (r, i) { return { day: r.day, opens: 80 + i * 9, sessions: 40 + i * 4, unique: 30 + i * 3, logged: 20 + i }; }),
    events: [{ event: 'app_open', count: 900 }, { event: 'landing_view', count: 700 }, { event: 'auth_view', count: 230 }],
    paths: [{ path: '/', count: 800, unique: 500 }, { path: '/kvkk-aydinlatma', count: 90, unique: 70 }, { path: '/hesap-kurtarma', count: 12, unique: 10 }],
    devices: [{ device: 'Mobil', count: 1200 }, { device: 'Masaüstü', count: 600 }, { device: 'Tablet', count: 30 }],
    browsers: [{ browser: 'Chrome', count: 1000 }, { browser: 'Safari', count: 700 }, { browser: 'Diğer', count: 130 }],
    countries: [{ country: 'TR', count: 1700 }, { country: 'DE', count: 90 }],
    referrers: [{ source: 'Doğrudan', count: 900 }, { source: 'google.com', count: 600 }, { source: 'instagram.com', count: 300 }],
    hours: Array.from({ length: 24 }, function (_, h) { return { hour: h, count: Math.round(40 + 30 * Math.sin(h / 4)) }; }),
    heatmap: [].concat.apply([], [1, 2, 3, 4, 5, 6, 7].map(function (dd) { return Array.from({ length: 24 }, function (_, h) { return { day: dd, hour: h, count: (dd * h) % 13 }; }); })),
    funnel: { landing: 900, auth: 300, app: 220 }
  };
  var metrics = { members_total: 28, members_new_7d: 5, verified_members: 10, posts_7d: 14, comments_7d: 22, active_members_7d: 17, page_opens_7d: 1200, referrals_7d: 4, digest_optins: 17, institutions_active: 1, institution_leads_new: 1, pending_verifications: 2 };

  function byId(arr, key, id) { return arr.filter(function (x) { return x[key] === id; })[0]; }
  var H = {
    admin_profiles: function () { return profiles; }, admin_posts: function () { return posts; }, admin_business_applications: function () { return businesses; },
    admin_institution_applications: function () { return institutions; }, admin_business_sites: function () { return sites; }, admin_resident_verifications: function () { return verifications; },
    admin_recovery_requests: function () { return recovery; }, admin_reports: function () { return reports; }, admin_moderation_reviews: function () { return reviews; }, admin_moderation_terms: function () { return terms; },
    admin_product_metrics: function () { return metrics; }, admin_daily_metrics: function () { return daily; }, admin_traffic_stats: function () { return traffic; },
    admin_traffic_users: function () { return profiles.slice(1, 6).map(function (p, i) { return { id: p.profile_id, display_name: p.display_name, user_no: p.user_no, role: 'sakin', opens: 30 - i * 4, last_seen: ago(i) }; }); },
    admin_institution_leads: function () { return leads; }, admin_audit_feed: function () { return audit; }, admin_mail_overview: function () { return mail; }, admin_hood_overview: function () { return hoods; }, admin_system_overview: function () { return system; },
    admin_profile_detail: function (a) { var p = byId(profiles, 'profile_id', a.p_profile_id) || profiles[1]; return [Object.assign({}, p, { last_activity_at: ago(0.3), email_confirmed_at: ago(30), profile_created_at: p.registered_at, il: 'İstanbul', ilce: 'Kadıköy', comments_count: 6, groups_count: 1, businesses: p.business_count ? [{ name: 'Çiçek Dünyası', status: 'pending' }] : [], institutions: p.institution_count ? [{ name: 'Çankaya Belediyesi', status: 'pending' }] : [], verification_status: p.verified ? 'approved' : 'none', verification_note: null })]; },
    admin_user_security: function (a) { return { banned_until: a.p_profile_id === 'p14' ? ago(-10) : null, email_confirmed_at: ago(30), last_sign_in_at: ago(1), providers: ['google', 'email'], devices: 2, mfa_enabled: true, password_set: true }; },
    admin_institution_managers: function (a) { return { institution: { id: a.p_institution_id, kind: 'belediye', name: 'Çankaya Belediyesi', il: 'Ankara', ilce: 'Çankaya', status: 'active', verified: true, owner_id: 'p7', owner_name: NAMES[7], owner_no: 'MH-1007', owner_email: 'elif@example.com' }, managers: [{ profile_id: 'p7', display_name: NAMES[7], user_no: 'MH-1007', email: 'elif@example.com', role: 'sahip', can_publish: true, is_owner: true, joined_at: ago(10) }, { profile_id: 'p8', display_name: NAMES[8], user_no: 'MH-1008', email: 'ibrahim@example.com', role: 'yonetici', can_publish: true, is_owner: false, joined_at: ago(5) }, { profile_id: 'p9', display_name: NAMES[9], user_no: 'MH-1009', email: null, role: 'personel', can_publish: false, is_owner: false, joined_at: ago(2) }] }; },
    admin_seed_moderation_terms: function () { return 12; }
  };
  ['review_business', 'review_institution', 'review_resident_verification', 'admin_set_institution_boundary', 'admin_grant_resident_verification', 'admin_revoke_resident_verification', 'admin_moderate_content', 'admin_update_report', 'admin_review_moderation', 'admin_add_moderation_term', 'admin_delete_moderation_term', 'admin_update_recovery_request', 'admin_revoke_user_sessions', 'admin_reset_user_mfa', 'admin_set_user_ban', 'institution_member_update', 'institution_member_remove', 'institution_member_add', 'admin_institution_transfer_owner', 'admin_update_institution_lead', 'admin_log_action'].forEach(function (n) { H[n] = function () { return null; }; });

  window.__calls = [];
  var missing = (qs.get('missing') || '').split(',').filter(Boolean), failing = (qs.get('fail') || '').split(',').filter(Boolean);
  function json(o, status) { return Promise.resolve(new Response(JSON.stringify(o), { status: status || 200, headers: { 'content-type': 'application/json' } })); }
  var realFetch = window.fetch.bind(window);
  window.fetch = function (url, opts) {
    var u = String(url), m = /\/rest\/v1\/rpc\/([a-z_]+)/.exec(u);
    if (m) {
      var args = {}; try { args = opts && opts.body ? JSON.parse(opts.body) : {}; } catch (e) { /* boş */ }
      window.__calls.push({ rpc: m[1], args: args });
      if (missing.indexOf(m[1]) >= 0 || !H[m[1]]) return json({ code: 'PGRST202', message: 'Could not find the function public.' + m[1] }, 404);
      if (failing.indexOf(m[1]) >= 0) return json({ message: 'Sunucu hatası (test)' }, 500);
      return new Promise(function (res) { setTimeout(function () { res(json(H[m[1]](args))); }, 60); }).then(function (r) { return r; });
    }
    if (/\/rest\/v1\/profiles/.test(u)) return json([{ id: 'p0', display_name: NAMES[0], user_no: 'MH-1000', role: 'admin' }]);
    if (/\/api\/health/.test(u)) return json({ ok: true, service: 'mahallemiz', status: 'ok' });
    if (/\/auth\/v1\/health/.test(u)) return json({ version: 'v2.6' });
    if (/\/api\/admin\//.test(u)) { window.__calls.push({ fn: u, body: opts && opts.body }); return json({ ok: true }); }
    if (/storage\/v1\/object\/sign/.test(u)) return json({ signedURL: '/object/sign/x?token=1' });
    return realFetch(url, opts);
  };

  /* ?act=...&data={...}: sayfa yüklendikten sonra bir eylemi tetikler (çekmece/pencere ekran görüntüsü için) */
  if (qs.get('act')) {
    window.addEventListener('load', function () {
      setTimeout(function () {
        var data = {}; try { data = JSON.parse(qs.get('data') || '{}'); } catch (e) { /* boş */ }
        var fn = window.MHA && window.MHA.actions[qs.get('act')];
        if (fn) fn({ dataset: data, isFake: true, classList: { add: function () {}, remove: function () {} } });
        else document.title = 'EYLEM YOK: ' + qs.get('act');
      }, 900);
    });
  }
})();
