(function () {
  'use strict';

  var CFG = window.MH_CONFIG || {};
  var SESSION_KEY = 'mh.prod.session.v1';
  var ROOT = document.getElementById('admin-root');
  var state = {
    session: null,
    profile: null,
    profiles: [],
    posts: [],
    businessSites: [],
    detail: null,
    detailLoading: false,
    search: '',
    businesses: [],
    institutions: [],
    residents: [],
    verifications: [],
    metrics: null,
    recovery: [],
    reports: [],
    moderationTerms: [],
    moderationReviews: [],
    consentFilter: 'all',
    daily: [],
    traffic: null,
    trafficUsers: [],
    trafficRange: 30,
    tab: 'overview',
    loading: false,
    error: ''
  };

  function esc(v) {
    return String(v == null ? '' : v)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function publicName(name) {
    var n = String(name == null ? '' : name).trim().replace(/\s+/g, ' ');
    if (!n) return 'Komşu';
    if (n === 'Yeni komşu') return n;
    var parts = n.split(' ');
    if (parts.length === 1) return parts[0];
    var last = parts[parts.length - 1].replace(/\./g, '');
    return parts[0] + ' ' + last.charAt(0).toLocaleUpperCase('tr') + '.';
  }
  function avatar(name) {
    return String(name || '?').trim().split(/\s+/).slice(0, 2).map(function (x) { return x[0] || ''; }).join('').toLocaleUpperCase('tr');
  }
  function decodeJwt(token) {
    try {
      var b = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
      while (b.length % 4) b += '=';
      return JSON.parse(decodeURIComponent(escape(atob(b))));
    } catch (e) { return {}; }
  }
  function saveSession(s) {
    state.session = s;
    try { localStorage.setItem(SESSION_KEY, JSON.stringify(s)); } catch (e) {}
  }
  function loadSession() {
    try {
      var raw = localStorage.getItem(SESSION_KEY);
      if (!raw) return null;
      var s = JSON.parse(raw);
      return s && s.access_token ? s : null;
    } catch (e) { return null; }
  }
  function clearSession() {
    state.session = null;
    try { localStorage.removeItem(SESSION_KEY); } catch (e) {}
  }
  function normalizeSession(data) {
    var jwt = decodeJwt(data.access_token || '');
    return {
      access_token: data.access_token,
      refresh_token: data.refresh_token,
      expires_at: Math.floor(Date.now() / 1000) + parseInt(data.expires_in || 3600, 10),
      user_id: jwt.sub || (data.user && data.user.id) || null
    };
  }

  async function api(path, options) {
    var opts = options || {};
    var headers = Object.assign({ apikey: CFG.supabaseKey, 'Content-Type': 'application/json' }, opts.headers || {});
    if (state.session && state.session.access_token) headers.Authorization = 'Bearer ' + state.session.access_token;
    var res = await fetch(CFG.supabaseUrl.replace(/\/$/, '') + path, Object.assign({}, opts, { headers: headers }));
    var text = await res.text();
    var data = null;
    try { data = text ? JSON.parse(text) : null; } catch (e) { data = text; }
    if (!res.ok) {
      throw new Error((data && (data.message || data.error_description || data.error || data.msg)) || ('HTTP ' + res.status));
    }
    return data;
  }

  async function sendApprovalEmail(kind, id) {
    if (!state.session || !state.session.access_token) return { ok: false, error: 'Yönetici oturumu bulunamadı.' };
    try {
      var res = await fetch('/api/admin/approval-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + state.session.access_token },
        body: JSON.stringify({ kind: kind, id: id })
      });
      var data = await res.json().catch(function () { return {}; });
      if (!res.ok) return { ok: false, error: data.error || ('HTTP ' + res.status) };
      return { ok: true };
    } catch (e) {
      return { ok: false, error: e.message || 'E-posta gönderilemedi.' };
    }
  }

  async function ensureSession() {
    state.session = loadSession();
    if (!state.session) return false;
    if (state.session.expires_at && Date.now() / 1000 > state.session.expires_at - 45 && state.session.refresh_token) {
      try {
        var data = await fetch(CFG.supabaseUrl.replace(/\/$/, '') + '/auth/v1/token?grant_type=refresh_token', {
          method: 'POST',
          headers: { apikey: CFG.supabaseKey, 'Content-Type': 'application/json' },
          body: JSON.stringify({ refresh_token: state.session.refresh_token })
        }).then(function (r) { return r.json(); });
        if (!data || !data.access_token) throw new Error('Oturum yenilenemedi.');
        saveSession(normalizeSession(data));
      } catch (e) {
        clearSession();
        return false;
      }
    }
    return true;
  }

  function statusLabel(status) {
    if (status === 'pending') return 'İnceleniyor';
    if (status === 'active') return 'Onaylı';
    if (status === 'suspended') return 'Askıda';
    if (status === 'closed') return 'Reddedildi';
    return status || '—';
  }
  function statusClass(status) {
    return status === 'active' ? 'active' : status === 'pending' ? 'pending' : status === 'suspended' ? 'suspended' : 'closed';
  }
  function fmtDate(v) {
    if (!v) return '—';
    try { return new Date(v).toLocaleDateString('tr-TR', { day: '2-digit', month: 'short', year: 'numeric' }); } catch (e) { return '—'; }
  }
  function fmtDateTime(v) {
    if (!v) return '—';
    try { return new Date(v).toLocaleString('tr-TR', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }); } catch (e) { return '—'; }
  }
  function kindLabel(kind) {
    return kind === 'belediye' ? 'Belediye' : kind === 'muhtar' ? 'Muhtar' : esc(kind || '');
  }
  function roleLabel(role) {
    return role === 'admin' ? 'Platform yöneticisi' : role === 'isletme' ? 'İşletme sahibi' : role === 'kurum' ? 'Kurum yetkilisi' : 'Sakin';
  }
  function profileTypeLabel(p) {
    if (p.role === 'admin') return 'Yönetici';
    if (Number(p.business_count || 0) > 0) return 'İşletme sahibi';
    if (Number(p.institution_count || 0) > 0) return 'Kurum yetkilisi';
    return 'Sakin';
  }
  function profileMatches(p) {
    var q = (state.search || '').trim().toLocaleLowerCase('tr');
    if (!q) return true;
    return [p.display_name, p.user_no, p.email, p.hood_name, p.role].join(' ').toLocaleLowerCase('tr').indexOf(q) >= 0;
  }
  function businessMatches(r) {
    var q = (state.search || '').trim().toLocaleLowerCase('tr');
    if (!q) return true;
    return [r.name, r.kind, r.address_public, r.owner_display, r.owner_no, r.hood_name, r.status].join(' ').toLocaleLowerCase('tr').indexOf(q) >= 0;
  }
  function institutionMatches(r) {
    var q = (state.search || '').trim().toLocaleLowerCase('tr');
    if (!q) return true;
    return [r.name, r.il, r.ilce, r.hood_name, r.owner_display, r.owner_no, r.status].join(' ').toLocaleLowerCase('tr').indexOf(q) >= 0;
  }
  function verificationMatches(r) {
    var q = (state.search || '').trim().toLocaleLowerCase('tr');
    if (!q) return true;
    return [r.display_name, r.user_no, r.hood_name, r.status, r.note, r.review_note].join(' ').toLocaleLowerCase('tr').indexOf(q) >= 0;
  }
  function postMatches(r) {
    var q = (state.search || '').trim().toLocaleLowerCase('tr');
    if (!q) return true;
    return [r.author_display, r.author_no, r.hood_name, r.body, r.category, r.scope, r.status].join(' ').toLocaleLowerCase('tr').indexOf(q) >= 0;
  }
  function siteMatches(r) {
    var q = (state.search || '').trim().toLocaleLowerCase('tr');
    if (!q) return true;
    return [r.business_name, r.headline, r.slug, r.owner_display, r.owner_no, r.hood_name, r.published ? 'yayında' : 'kapalı'].join(' ').toLocaleLowerCase('tr').indexOf(q) >= 0;
  }
  function postCategoryLabel(v) { return v === 'etkinlik' ? 'Etkinlik' : v === 'kayip' ? 'Kayıp' : v === 'soru' ? 'Soru' : v === 'duyuru' ? 'Duyuru' : 'Sohbet'; }
  function postScopeLabel(v) { return v === 'ilce' ? 'İlçe' : v === 'il' ? 'İl' : 'Mahalle'; }

  async function loadAll() {
    var res = await Promise.all([
      api('/rest/v1/rpc/admin_business_applications', { method: 'POST', body: '{}' }),
      api('/rest/v1/rpc/admin_institution_applications', { method: 'POST', body: '{}' }),
      api('/rest/v1/rpc/admin_residents', { method: 'POST', body: '{}' }),
      api('/rest/v1/rpc/admin_resident_verifications', { method: 'POST', body: '{}' }),
      api('/rest/v1/rpc/admin_profiles', { method: 'POST', body: '{}' }),
      api('/rest/v1/rpc/admin_posts', { method: 'POST', body: '{}' }),
      api('/rest/v1/rpc/admin_business_sites', { method: 'POST', body: '{}' }),
      api('/rest/v1/rpc/admin_product_metrics', { method: 'POST', body: '{}' }),
      api('/rest/v1/rpc/admin_recovery_requests', { method: 'POST', body: '{}' }),
      api('/rest/v1/rpc/admin_reports', { method: 'POST', body: '{}' }),
      api('/rest/v1/rpc/admin_moderation_terms', { method: 'POST', body: '{}' }),
      api('/rest/v1/rpc/admin_daily_metrics', { method: 'POST', body: JSON.stringify({ p_days: 14 }) }),
      api('/rest/v1/rpc/admin_traffic_stats', { method: 'POST', body: JSON.stringify({ p_days: state.trafficRange }) }),
      api('/rest/v1/rpc/admin_moderation_reviews', { method: 'POST', body: '{}' }),
      api('/rest/v1/rpc/admin_traffic_users', { method: 'POST', body: JSON.stringify({ p_days: state.trafficRange }) })
    ]);
    state.businesses = res[0] || [];
    state.institutions = res[1] || [];
    state.residents = res[2] || [];
    state.verifications = res[3] || [];
    state.profiles = res[4] || [];
    state.posts = res[5] || [];
    state.businessSites = res[6] || [];
    state.metrics = res[7] || null;
    state.recovery = res[8] || [];
    state.reports = res[9] || [];
    state.moderationTerms = res[10] || [];
    state.daily = res[11] || [];
    state.traffic = res[12] || null;
    state.moderationReviews = res[13] || [];
    state.trafficUsers = res[14] || [];
  }

  function gate(title, text, kind) {
    ROOT.innerHTML =
      '<div class="adm-gate">' +
        '<div class="prod-brand" style="justify-content:center;margin-bottom:14px"><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10.5 12 3l9 7.5V21a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z"/></svg> Mahallemiz</div>' +
        '<h1>' + esc(title) + '</h1><p>' + esc(text) + '</p>' +
        (kind === 'login'
          ? '<a class="prod-btn" href="/?giris=1">Yönetici girişi yap</a><p class="adm-note">Giriş yaptıktan sonra bu sayfaya dön.</p>'
          : '<a class="prod-btn ghost" href="/">Ana sayfaya dön</a>') +
      '</div>';
  }

  var ADMIN_TAB_META = {
    overview: { title: 'Genel bakış', eyebrow: 'Kontrol merkezi', desc: 'Topluluğun günlük nabzı, bekleyen işler ve son hareketler.' },
    traffic: { title: 'Site trafiği', eyebrow: 'Analitik', desc: 'Ziyaretçi hareketleri, sayfa açılışları ve cihaz dağılımı.' },
    profiles: { title: 'Profiller', eyebrow: 'Topluluk', desc: 'Platformdaki tüm hesapları görüntüle, detayları incele ve yönet.' },
    residents: { title: 'Sakinler', eyebrow: 'Topluluk', desc: 'Mahalle sakinlerinin üyelik ve doğrulama durumları.' },
    posts: { title: 'Gönderiler', eyebrow: 'Topluluk', desc: 'Mahalle akışındaki gönderileri ve moderasyon durumlarını incele.' },
    sites: { title: 'İşletme siteleri', eyebrow: 'Kurumlar', desc: 'İşletme sahiplerinin yayınladığı mahalle siteleri.' },
    business: { title: 'İşletme başvuruları', eyebrow: 'Kurumlar', desc: 'Yeni işletme başvurularını incele ve onayla.' },
    belediye: { title: 'Belediyeler', eyebrow: 'Kurumlar', desc: 'Doğrulanmış belediye hesapları ve duyuru yetkileri.' },
    muhtar: { title: 'Muhtarlıklar', eyebrow: 'Kurumlar', desc: 'Mahalle muhtarlıkları ve resmî hesap durumları.' },
    verification: { title: 'Doğrulamalar', eyebrow: 'Güven', desc: 'Onaylı sakin başvurularını değerlendir.' },
    reports: { title: 'Moderasyon', eyebrow: 'Güven', desc: 'Şikâyet kuyruğu, içerik işlemleri ve anahtar kelime filtreleri.' },
    recovery: { title: 'Hesap kurtarma', eyebrow: 'Destek', desc: 'Erişim sorunu yaşayan kullanıcıların kurtarma talepleri.' }
  };

  function admTabCount(tabs, id) {
    var t = tabs.filter(function (x) { return x.id === id; })[0];
    return t ? t.count : 0;
  }
  function admTabPending(tabs, id) {
    var t = tabs.filter(function (x) { return x.id === id; })[0];
    return t ? t.pending : 0;
  }

  function renderSidebar(tabs) {
    var groups = [
      { label: 'Genel', items: ['overview', 'traffic'] },
      { label: 'Topluluk', items: ['profiles', 'residents', 'posts'] },
      { label: 'Kurumlar', items: ['business', 'sites', 'belediye', 'muhtar'] },
      { label: 'Güven ve destek', items: ['reports', 'verification', 'recovery'] }
    ];
    var nav = groups.map(function (g) {
      return '<div class="adm-nav-group"><div class="adm-nav-label">' + g.label + '</div>' + g.items.map(function (id) {
        var meta = ADMIN_TAB_META[id] || { title: id };
        var pending = admTabPending(tabs, id);
        return '<button type="button" class="adm-nav-item' + (state.tab === id ? ' on' : '') + '" data-tab="' + id + '"><span>' + meta.title + '</span>' +
          (id === 'overview' ? '' : '<small>' + admTabCount(tabs, id) + '</small>') +
          (pending ? '<i class="adm-nav-pending">' + pending + '</i>' : '') + '</button>';
      }).join('') + '</div>';
    }).join('');
    return '<aside class="adm-sidebar"><a class="adm-brand" href="/"><span class="adm-brand-mark"><svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10.5 12 3l9 7.5V21a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z"/><path d="M9 21v-7h6v7"/></svg></span><span><b>Mahallemiz</b><small>Yönetim merkezi</small></span></a>' +
      '<div class="adm-side-user"><span class="adm-side-avatar">' + esc(avatar(state.profile.display_name)) + '</span><div><b>' + esc(state.profile.display_name) + '</b><small>' + esc(state.profile.user_no) + ' · Yönetici</small></div></div>' +
      '<nav class="adm-side-nav">' + nav + '</nav>' +
      '<div class="adm-side-foot"><span class="adm-live-dot"></span> Canlı bağlantı<small>Supabase · otomatik yenileme yok</small><a href="/" class="adm-side-link">Siteye dön →</a></div></aside>';
  }

  function admTrend(cur, prev) {
    if (!prev) return cur ? 'Yeni hareket' : 'Değişim yok';
    var diff = Math.round((cur - prev) / prev * 100);
    return (diff > 0 ? '+' : '') + diff + '% önceki 7 güne göre';
  }

  function renderActivityChart(daily) {
    if (!daily || !daily.length) return '<div class="adm-chart-empty">Grafik verisi hazırlanıyor…</div>';
    var max = 1;
    daily.forEach(function (d) { max = Math.max(max, (Number(d.posts) || 0) + (Number(d.comments) || 0)); });
    var bars = daily.map(function (d, i) {
      var p = Number(d.posts) || 0, c = Number(d.comments) || 0;
      var ph = Math.round(p / max * 100), ch = Math.round(c / max * 100);
      var label = new Date(d.day + 'T12:00:00').toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' });
      return '<div class="adm-chart-col" title="' + esc(label) + ': ' + p + ' gönderi, ' + c + ' yorum"><div class="adm-chart-bars"><i class="post" style="height:' + Math.max(2, ph) + '%"></i><i class="comment" style="height:' + Math.max(2, ch) + '%"></i></div><span>' + (i === daily.length - 1 ? 'Bugün' : esc(label)) + '</span></div>';
    }).join('');
    return '<div class="adm-chart"><div class="adm-chart-bars-wrap">' + bars + '</div><div class="adm-chart-legend"><span><i class="post"></i> Gönderi</span><span><i class="comment"></i> Yorum</span></div></div>';
  }

  function renderOverview(tabs, pending) {
    var m = state.metrics || {};
    var daily = state.daily || [];
    var last7 = daily.slice(-7), prev7 = daily.slice(-14, -7);
    function sum(arr, key) { return arr.reduce(function (n, x) { return n + (Number(x[key]) || 0); }, 0); }
    var posts7 = Number(m.posts_7d || sum(last7, 'posts'));
    var comments7 = Number(m.comments_7d || sum(last7, 'comments'));
    var signups7 = sum(last7, 'signups');
    var pendingTotal = pending.biz + pending.inst + pending.ver + pending.recovery + pending.reports + (pending.reviews || 0);
    var kpis = [
      { label: 'Toplam profil', value: state.profiles.length, sub: state.profiles.filter(function (x) { return x.verified; }).length + ' onaylı sakin', tone: 'brand' },
      { label: '7 günlük aktif üye', value: Number(m.active_members_7d || 0), sub: 'Son 7 günde etkileşim', tone: 'blue' },
      { label: 'Son 7 gün gönderi', value: posts7, sub: admTrend(posts7, sum(prev7, 'posts')), tone: 'green' },
      { label: 'Son 7 gün yorum', value: comments7, sub: admTrend(comments7, sum(prev7, 'comments')), tone: 'green' },
      { label: 'Bekleyen işlem', value: pendingTotal, sub: pendingTotal ? 'İşlem gerektiriyor' : 'Kuyruk temiz', tone: pendingTotal ? 'amber' : 'muted' },
      { label: 'Açık şikâyet', value: pending.reports, sub: pending.reports ? 'Moderasyon bekliyor' : 'Şikâyet yok', tone: pending.reports ? 'red' : 'muted' }
    ];
    var queues = [
      { id: 'business', label: 'İşletme başvuruları', count: pending.biz },
      { id: 'belediye', label: 'Belediye başvuruları', count: pending.inst },
      { id: 'verification', label: 'Sakin doğrulamaları', count: pending.ver },
      { id: 'reports', label: 'Şikâyetler', count: pending.reports },
      { id: 'reports', label: 'Otomatik engellenenler', count: pending.reviews || 0 },
      { id: 'recovery', label: 'Hesap kurtarma', count: pending.recovery }
    ];
    var recentPosts = (state.posts || []).slice(0, 4).map(function (p) {
      return '<button type="button" class="adm-activity-row" data-tab="posts"><span class="adm-activity-dot"></span><span class="adm-activity-txt"><b>' + esc(publicName(p.author_display || 'Komşu')) + '</b><small>' + esc(String(p.body || '').slice(0, 95)) + '</small></span><time>' + esc(fmtDateTime(p.created_at)) + '</time></button>';
    }).join('');
    var queueRows = queues.map(function (q) {
      return '<button type="button" class="adm-queue-row" data-tab="' + q.id + '"><span class="adm-queue-ic adm-queue-ic--' + (q.count ? 'pending' : 'ok') + '">' + (q.count || '✓') + '</span><span><b>' + q.label + '</b><small>' + (q.count ? 'İnceleme bekliyor' : 'Bekleyen yok') + '</small></span><span class="adm-queue-arrow">→</span></button>';
    }).join('');
    return '<div class="adm-overview">' +
      '<section class="adm-welcome"><div><p class="adm-eyebrow">' + new Date().toLocaleDateString('tr-TR', { weekday: 'long', day: 'numeric', month: 'long' }) + '</p><h2>Hoş geldin, ' + esc(publicName(state.profile.display_name)) + '.</h2><p>Topluluğun nabzı aşağıda. Önce bekleyen işleri, sonra son hareketleri kontrol edebilirsin.</p></div><div class="adm-welcome-actions"><button class="prod-btn sm" data-tab="reports">Moderasyonu aç</button><button class="prod-btn ghost sm" data-tab="verification">Doğrulamalar</button></div></section>' +
      '<div class="adm-kpi-grid">' + kpis.map(function (k) { return '<div class="adm-kpi adm-kpi--' + k.tone + '"><span>' + k.label + '</span><b>' + k.value + '</b><small>' + esc(k.sub) + '</small></div>'; }).join('') + '</div>' +
      '<div class="adm-overview-grid"><section class="adm-panel adm-chart-panel"><div class="adm-panel-head"><div><span class="adm-eyebrow">Son 14 gün</span><h3>Topluluk hareketi</h3></div><span class="adm-panel-note">Gönderi + yorum</span></div>' + renderActivityChart(daily) + '</section>' +
        '<section class="adm-panel"><div class="adm-panel-head"><div><span class="adm-eyebrow">İşlem merkezi</span><h3>Bekleyen işler</h3></div><span class="adm-badge ' + (pendingTotal ? 'pending' : 'active') + '">' + (pendingTotal ? pendingTotal + ' açık' : 'Temiz') + '</span></div><div class="adm-queue-list">' + queueRows + '</div></section></div>' +
      '<div class="adm-overview-grid"><section class="adm-panel"><div class="adm-panel-head"><div><span class="adm-eyebrow">Akış</span><h3>Son gönderiler</h3></div><button class="prod-linkbtn" data-tab="posts">Tümünü gör</button></div><div class="adm-activity-list">' + (recentPosts || '<div class="adm-meta">Henüz gönderi yok.</div>') + '</div></section>' +
        '<section class="adm-panel adm-system-panel"><div class="adm-panel-head"><div><span class="adm-eyebrow">Sistem</span><h3>Platform durumu</h3></div><span class="adm-badge active">Çevrimiçi</span></div><div class="adm-system-row"><span>Veritabanı</span><b>Supabase bağlı</b></div><div class="adm-system-row"><span>Haftalık özet abonesi</span><b>' + Number(m.digest_optins || 0) + '</b></div><div class="adm-system-row"><span>Davetle gelen (7g)</span><b>' + Number(m.referrals_7d || 0) + '</b></div><div class="adm-system-row"><span>Yeni kurum başvurusu</span><b>' + Number(m.institution_leads_new || 0) + '</b></div><div class="adm-system-row"><span>Son yenileme</span><b>az önce</b></div></section></div>' +
      '</div>';
  }

  function trafficEventLabel(v) {
    return v === 'app_open' ? 'Uygulama açılışı' : v === 'landing_view' ? 'Açılış sayfası' : v === 'auth_view' ? 'Giriş ekranı' : v === 'page_view' ? 'Sayfa görüntüleme' : (v || 'Diğer');
  }
  function trafficPathLabel(v) {
    if (!v || v === '/') return 'Ana sayfa';
    return String(v).replace(/^\//, '').replace(/-/g, ' ');
  }
  function trafficRangeLabel() { return state.trafficRange + ' gün'; }
  function renderTrafficChart(daily) {
    if (!daily || !daily.length) return '<div class="adm-chart-empty">Trafik verisi hazırlanıyor…</div>';
    var max = 1;
    daily.forEach(function (d) { max = Math.max(max, Number(d.opens) || 0, Number(d.sessions) || 0); });
    var bars = daily.map(function (d, i) {
      var opens = Number(d.opens) || 0, sessions = Number(d.sessions) || 0, unique = Number(d.unique) || 0;
      var label = new Date(d.day + 'T12:00:00').toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' });
      var showLabel = i === daily.length - 1 ? 'Bugün' : (i % Math.ceil(daily.length / 7) === 0 ? label : '');
      return '<div class="adm-chart-col" title="' + esc(label) + ': ' + opens + ' açılış, ' + sessions + ' oturum, ' + unique + ' tekil"><div class="adm-chart-bars"><i class="traffic-opens" style="height:' + Math.max(2, Math.round(opens / max * 100)) + '%"></i><i class="traffic-sessions" style="height:' + Math.max(2, Math.round(sessions / max * 100)) + '%"></i><i class="traffic-unique" style="height:' + Math.max(2, Math.round(unique / max * 100)) + '%"></i></div><span>' + showLabel + '</span></div>';
    }).join('');
    return '<div class="adm-chart adm-traffic-chart"><div class="adm-chart-bars-wrap">' + bars + '</div><div class="adm-chart-legend"><span><i class="traffic-opens"></i> Açılış</span><span><i class="traffic-sessions"></i> Oturum</span><span><i class="traffic-unique"></i> Tekil</span></div></div>';
  }
  function trafficBreakdown(items, key, labelFn, showPct) {
    if (!items || !items.length) return '<div class="adm-meta">Veri yok.</div>';
    var total = items.reduce(function (n, x) { return n + (Number(x.count) || 0); }, 0) || 1;
    return '<div class="adm-breakdown">' + items.map(function (x) {
      var pct = Math.round((Number(x.count) || 0) / total * 100);
      return '<div class="adm-breakdown-row"><div class="adm-breakdown-top"><span>' + esc(labelFn(x[key])) + '</span><b>' + Number(x.count) + (showPct ? ' <small>' + pct + '%</small>' : '') + '</b></div><div class="adm-breakdown-bar"><i style="width:' + Math.max(1,pct) + '%"></i></div></div>';
    }).join('') + '</div>';
  }
  function renderTrafficFunnel(t) {
    var f = (t && t.funnel) || {};
    var landing = Number(f.landing) || 0, auth = Number(f.auth) || 0, app = Number(f.app) || 0;
    var stages = [
      { key: 'landing', label: 'Açılış sayfası', value: landing, pct: 100 },
      { key: 'auth', label: 'Giriş ekranı', value: auth, pct: landing ? Math.round(auth / landing * 100) : 0 },
      { key: 'app', label: 'Uygulama açılışı', value: app, pct: landing ? Math.round(app / landing * 100) : 0 }
    ];
    return '<div class="adm-funnel">' + stages.map(function (s, i) {
      return '<div class="adm-funnel-stage"><div class="adm-funnel-meta"><span>' + s.label + '</span><b>' + s.value + ' <small>oturum</small></b></div><div class="adm-funnel-track"><i style="width:' + Math.max(s.value ? 4 : 0, s.pct) + '%"></i></div><div class="adm-funnel-pct">' + (i === 0 ? 'Başlangıç' : s.pct + '% dönüşüm') + '</div></div>';
    }).join('') + '</div>';
  }
  function renderTrafficHeatmap(t) {
    var cells = (t && t.heatmap) || [];
    var map = {};
    cells.forEach(function (c) { map[c.day + '-' + c.hour] = Number(c.count) || 0; });
    var max = 1; cells.forEach(function (c) { max = Math.max(max, Number(c.count) || 0); });
    var days = ['Pzt','Sal','Çar','Per','Cum','Cmt','Paz'];
    var out = '<div class="adm-heatmap"><div class="adm-heatmap-hours"><span></span>' + [0,3,6,9,12,15,18,21].map(function (h) { return '<span>' + String(h).padStart(2,'0') + '</span>'; }).join('') + '</div>';
    for (var d = 1; d <= 7; d++) {
      out += '<div class="adm-heatmap-row"><b>' + days[d-1] + '</b>' + [0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23].map(function (h) {
        var v = map[d + '-' + h] || 0;
        var level = v ? Math.min(5, Math.max(1, Math.ceil(v / max * 5))) : 0;
        return '<i class="hm l' + level + '" title="' + days[d-1] + ' ' + String(h).padStart(2,'0') + ':00 · ' + v + ' açılış"></i>';
      }).join('') + '</div>';
    }
    return out + '<div class="adm-heatmap-legend"><span>Az</span>' + [0,1,2,3,4,5].map(function (l) { return '<i class="hm l' + l + '"></i>'; }).join('') + '<span>Çok</span></div></div>';
  }
  function renderTraffic() {
    var t = state.traffic || {};
    var totals = t.totals || {};
    var daily = t.daily || [];
    var events = t.events || [];
    var paths = t.paths || [];
    var devices = t.devices || [];
    var browsers = t.browsers || [];
    var countries = t.countries || [];
    var referrers = t.referrers || [];
    var hours = t.hours || [];
    var opensRange = Number(totals.opens_range) || 0;
    var sessionsRange = Number(totals.sessions_range) || 0;
    var loggedRange = Number(totals.logged_range) || 0;
    var ratio = opensRange ? Math.round(loggedRange / opensRange * 100) : 0;
    var sessionOpens = Number(totals.session_opens_range) || 0;
    var pagesPerSession = sessionsRange ? (sessionOpens / sessionsRange).toFixed(1) : '0';
    var maxHour = 1; hours.forEach(function (h) { maxHour = Math.max(maxHour, Number(h.count) || 0); });
    var kpis = [
      ['Bugün', Number(totals.today) || 0, 'sayfa açılışı', 'green'],
      ['Canlı', Number(totals.live_now) || 0, 'son 5 dakika', 'live'],
      [trafficRangeLabel(), opensRange, 'toplam açılış', 'brand'],
      ['Oturum', sessionsRange, 'tekil ziyaretçi', 'blue'],
      ['Sayfa / oturum', pagesPerSession, 'etkileşim derinliği', 'neutral'],
      ['Giriş yapmış', ratio + '%', 'açılışlarda', 'amber'],
      ['7 gün', Number(totals.opens_7d) || 0, 'toplam açılış', 'neutral'],
      ['30 gün', Number(totals.opens_30d) || 0, 'toplam açılış', 'neutral']
    ];
    return '<div class="adm-traffic">' +
      '<div class="adm-traffic-top"><div><span class="adm-eyebrow">Trafik analizi</span><h2>Site performansı</h2></div><div class="adm-traffic-controls"><div class="adm-range">' + [1,7,30,90].map(function (d) { return '<button type="button" class="' + (state.trafficRange === d ? 'on' : '') + '" data-traffic-range="' + d + '">' + d + ' gün</button>'; }).join('') + '</div><button class="prod-btn ghost sm" type="button" id="adm-traffic-export">CSV</button></div></div>' +
      '<div class="adm-kpi-grid adm-kpi-grid--traffic">' + kpis.map(function (k) { return '<div class="adm-kpi adm-kpi--' + k[3] + '"><span>' + k[0] + '</span><b>' + k[1] + '</b><small>' + k[2] + '</small></div>'; }).join('') + '</div>' +
      (function () {
        var users = state.trafficUsers || [];
        var rows = users.length ? users.map(function (u) {
          return '<button type="button" class="adm-visitor-row" data-profile="' + esc(u.id) + '"><span class="adm-profile-avatar sm">' + esc(avatar(u.display_name || 'Komşu')) + '</span><span class="adm-visitor-main"><b>' + esc(publicName(u.display_name || 'Komşu')) + '</b><small>' + esc(u.user_no || '—') + ' · ' + esc(u.role === 'admin' ? 'Yönetici' : u.role === 'moderator' ? 'Moderatör' : 'Sakin') + '</small></span><span class="adm-visitor-meta"><b>' + Number(u.opens || 0) + '</b><small>açılış</small></span><span class="adm-visitor-meta"><b>' + esc(fmtDateTime(u.last_seen)) + '</b><small>son görülme</small></span></button>';
        }).join('') : '<div class="adm-empty">Bugün giriş yapmış ziyaretçi kaydı yok.</div>';
        var visitorTitle = state.trafficRange === 1 ? 'Bugün ziyaret eden üyeler' : 'Son ' + state.trafficRange + ' günde ziyaret eden üyeler';
        return '<section class="adm-panel adm-visitors-panel"><div class="adm-panel-head"><div><span class="adm-eyebrow">' + (state.trafficRange === 1 ? 'Bugün' : state.trafficRange + ' gün') + '</span><h3>' + visitorTitle + '</h3></div><span class="adm-badge active">' + users.length + ' üye</span></div><div class="adm-visitors-list">' + rows + '</div><p class="adm-meta" style="margin:10px 0 0">Yalnızca giriş yapmış üyeler listelenir; anonim ziyaretçiler kimliklendirilmez. Yöneticinin kendi ziyaretleri hariçtir.</p></section>';
      })() +
      '<div class="adm-overview-grid"><section class="adm-panel"><div class="adm-panel-head"><div><span class="adm-eyebrow">' + trafficRangeLabel() + '</span><h3>Ziyaretçi hareketi</h3></div><span class="adm-panel-note">Açılış · oturum · tekil</span></div>' + renderTrafficChart(daily) + '</section>' +
        '<section class="adm-panel"><div class="adm-panel-head"><div><span class="adm-eyebrow">Dönüşüm</span><h3>Ziyaretçi yolculuğu</h3></div></div>' + renderTrafficFunnel(t) + '</section></div>' +
      '<div class="adm-overview-grid"><section class="adm-panel"><div class="adm-panel-head"><div><span class="adm-eyebrow">' + trafficRangeLabel() + '</span><h3>En çok açılan sayfalar</h3></div></div>' + (paths.length ? '<div class="adm-traffic-table">' + paths.map(function (p) { return '<div class="adm-traffic-tr"><span><b>' + esc(trafficPathLabel(p.path)) + '</b><small>' + esc(p.path || '/') + '</small></span><span><b>' + Number(p.count) + '</b><small>açılış</small></span><span><b>' + Number(p.unique) + '</b><small>tekil</small></span></div>'; }).join('') + '</div>' : '<div class="adm-meta">Veri yok.</div>') + '</section>' +
        '<section class="adm-panel"><div class="adm-panel-head"><div><span class="adm-eyebrow">' + trafficRangeLabel() + '</span><h3>Trafik kaynakları</h3></div></div>' + trafficBreakdown(referrers, 'source', function (v) { return v; }, true) + '<div class="adm-panel-divider"></div>' + trafficBreakdown(countries, 'country', function (v) { return v; }, false) + '</section></div>' +
      '<div class="adm-overview-grid"><section class="adm-panel"><div class="adm-panel-head"><div><span class="adm-eyebrow">' + trafficRangeLabel() + '</span><h3>Sayfa türleri</h3></div></div>' + trafficBreakdown(events, 'event', trafficEventLabel, true) + '</section>' +
        '<section class="adm-panel"><div class="adm-panel-head"><div><span class="adm-eyebrow">' + trafficRangeLabel() + '</span><h3>Cihaz ve tarayıcı</h3></div></div><div class="adm-split-breakdown"><div>' + trafficBreakdown(devices, 'device', function (v) { return v; }, false) + '</div><div>' + trafficBreakdown(browsers, 'browser', function (v) { return v; }, false) + '</div></div></section></div>' +
      '<div class="adm-overview-grid"><section class="adm-panel"><div class="adm-panel-head"><div><span class="adm-eyebrow">Son 7 gün</span><h3>Saatlik yoğunluk</h3></div><span class="adm-panel-note">Europe/Istanbul</span></div><div class="adm-hour-chart">' + hours.map(function (h) { return '<div class="adm-hour-col" title="' + String(h.hour).padStart(2,'0') + ':00 · ' + Number(h.count) + ' açılış"><i style="height:' + Math.max(2, Math.round((Number(h.count)||0) / maxHour * 100)) + '%"></i><span>' + (h.hour % 3 === 0 ? String(h.hour).padStart(2,'0') : '') + '</span></div>'; }).join('') + '</div></section>' +
        '<section class="adm-panel"><div class="adm-panel-head"><div><span class="adm-eyebrow">' + trafficRangeLabel() + '</span><h3>Haftalık yoğunluk haritası</h3></div></div>' + renderTrafficHeatmap(t) + '</section></div>' +
      '<section class="adm-panel adm-traffic-note-panel"><div class="adm-panel-head"><div><span class="adm-eyebrow">Gizlilik</span><h3>Toplu trafik verisi</h3></div><span class="adm-badge active">Anonim</span></div><p class="adm-traffic-note">IP adresi ve tam kullanıcı aracısı gösterilmez. Yöneticinin kendi ziyaretleri istatistiklere ve ziyaretçi listesine dahil edilmez. Giriş yapmış diğer üyelerin bugünkü ziyaretleri ve son görülme zamanı gösterilir; anonim ziyaretçiler kimliklendirilmez. Bot trafiği hariç tutulur; ham kayıtlar 2 yıl sonra otomatik temizlenir.</p><div class="adm-system-row"><span>Giriş yapmış / anonim</span><b>' + loggedRange + ' / ' + (Number(totals.anonymous_range) || 0) + '</b></div><div class="adm-system-row"><span>Sayfa / oturum</span><b>' + pagesPerSession + '</b></div><div class="adm-system-row"><span>Veri aralığı</span><b>' + trafficRangeLabel() + '</b></div></section>' +
      '</div>';
  }

  async function loadTraffic() {
    try {
      var res = await Promise.all([
        api('/rest/v1/rpc/admin_traffic_stats', { method: 'POST', body: JSON.stringify({ p_days: state.trafficRange }) }),
        api('/rest/v1/rpc/admin_traffic_users', { method: 'POST', body: JSON.stringify({ p_days: state.trafficRange }) })
      ]);
      state.traffic = res[0] || null;
      state.trafficUsers = res[1] || [];
    } catch (e) { state.traffic = null; state.trafficUsers = []; }
  }

  function exportTrafficCsv() {
    var t = state.traffic || {};
    var rows = [['Gün', 'Açılış', 'Oturum', 'Tekil', 'Giriş yapmış']];
    (t.daily || []).forEach(function (d) { rows.push([d.day, d.opens, d.sessions, d.unique, d.logged]); });
    var csv = rows.map(function (r) { return r.map(function (v) { return '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"'; }).join(';'); }).join('\n');
    var blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8' });
    var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'mahallemiz-trafik-' + state.trafficRange + 'g.csv';
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
  }

  function render() {
    if (!state.profile || state.profile.role !== 'admin') {
      gate('Yönetim erişimi yok', 'Bu sayfa yalnızca platform yöneticileri içindir.', 'denied');
      return;
    }
    var pendingBiz = state.businesses.filter(function (x) { return x.status === 'pending'; }).length;
    var pendingInst = state.institutions.filter(function (x) { return x.status === 'pending'; }).length;
    var activeBiz = state.businesses.filter(function (x) { return x.status === 'active'; }).length;
    var activeInst = state.institutions.filter(function (x) { return x.status === 'active'; }).length;
    var belediyeler = state.institutions.filter(function (x) { return x.kind === 'belediye'; });
    var muhtarlar = state.institutions.filter(function (x) { return x.kind === 'muhtar'; });
    var pendingVer = state.verifications.filter(function (x) { return x.status === 'pending'; }).length;
    var pendingRecovery = state.recovery.filter(function (x) { return x.status === 'new' || x.status === 'reviewing'; }).length;
    var pendingReports = state.reports.filter(function (x) { return x.status === 'open' || x.status === 'reviewing'; }).length;
    var pendingReviews = (state.moderationReviews || []).length;
    var verifiedResidents = state.profiles.filter(function (x) { return x.verified; }).length;
    var businessOwners = state.profiles.filter(function (x) { return Number(x.business_count || 0) > 0; }).length;
    var tabs = [
      { id: 'profiles', label: 'Profiller', count: state.profiles.length, pending: 0 },
      { id: 'residents', label: 'Sakinler', count: state.residents.length, pending: 0 },
      { id: 'posts', label: 'Gönderiler', count: state.posts.length, pending: 0 },
      { id: 'sites', label: 'İşletme Siteleri', count: state.businessSites.length, pending: 0 },
      { id: 'business', label: 'İşletme başvuruları', count: state.businesses.length, pending: pendingBiz },
      { id: 'belediye', label: 'Belediye', count: belediyeler.length, pending: pendInstFor(belediyeler) },
      { id: 'muhtar', label: 'Muhtar', count: muhtarlar.length, pending: pendInstFor(muhtarlar) },
      { id: 'verification', label: 'Doğrulama', count: state.verifications.length, pending: pendingVer },
      { id: 'recovery', label: 'Hesap kurtarma', count: state.recovery.length, pending: pendingRecovery },
      { id: 'reports', label: 'Moderasyon', count: state.reports.length + pendingReviews, pending: pendingReports + pendingReviews },
      { id: 'traffic', label: 'Site trafiği', count: Number((state.traffic && state.traffic.totals && state.traffic.totals.opens_7d) || 0), pending: 0 }
    ];
    var body = '';
    if (state.loading) body = '<div class="adm-empty">Yönetim verileri yükleniyor…</div>';
    else if (state.tab === 'overview') body = renderOverview(tabs, { biz: pendingBiz, inst: pendingInst, ver: pendingVer, recovery: pendingRecovery, reports: pendingReports, reviews: pendingReviews });
    else if (state.tab === 'traffic') body = renderTraffic();
    else if (state.error) body = '<div class="adm-empty" style="color:#A33A2A">' + esc(state.error) + '</div>';
    else if (state.tab === 'profiles') body = listProfiles();
    else if (state.tab === 'posts') body = listPosts();
    else if (state.tab === 'sites') body = listBusinessSites();
    else if (state.tab === 'business') body = listBusinesses();
    else if (state.tab === 'belediye') body = listInstitutions(belediyeler, 'Belediye');
    else if (state.tab === 'muhtar') body = listInstitutions(muhtarlar, 'Muhtar');
    else if (state.tab === 'verification') body = listVerifications();
    else if (state.tab === 'recovery') body = listRecovery();
    else if (state.tab === 'reports') body = listModeration();
    else body = listResidents();
    var meta = ADMIN_TAB_META[state.tab] || { title: 'Yönetim', eyebrow: 'Yönetim', desc: '' };
    var showSearch = state.tab !== 'overview' && state.tab !== 'traffic';
    var toolbar = showSearch ? '<div class="adm-toolbar"><div class="adm-search-wrap"><span>⌕</span><input class="prod-input adm-search" id="adm-search" placeholder="Ad, MH no, e-posta veya mahalle ara…" value="' + esc(state.search) + '"></div>' +
      (state.tab === 'profiles' ? '<button class="prod-btn ghost sm" type="button" data-export-profiles="1">CSV indir</button>' : '') +
      '<span class="adm-result">' + (/^\s*$/.test(state.search) ? 'Tüm kayıtlar' : 'Arama sonuçları') + '</span></div>' : '';
    ROOT.innerHTML =
      '<div class="adm-shell">' + renderSidebar(tabs) +
        '<main class="adm-main"><header class="adm-topbar"><div><div class="adm-crumb">Yönetim <span>/</span> ' + esc(meta.eyebrow) + '</div><h1>' + esc(meta.title) + '</h1><p>' + esc(meta.desc) + '</p></div><div class="adm-top-actions"><span class="adm-live"><i></i> Canlı veri · ' + new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' }) + '</span><button class="prod-btn ghost sm" type="button" id="adm-refresh">Yenile</button><a class="prod-btn ghost sm" href="/">Siteye dön</a><button class="prod-btn ghost sm" id="adm-logout">Çıkış</button></div></header>' +
        toolbar + '<div class="adm-content' + (state.tab === 'overview' ? ' adm-content--overview' : '') + '">' + body + '</div>' +
      '</main></div>' + renderProfileModal();

    document.getElementById('adm-logout').onclick = function () {
      clearSession();
      gate('Çıkış yapıldı', 'Yönetim sayfasından çıkış yaptın.', 'login');
    };
    var refresh = document.getElementById('adm-refresh');
    if (refresh) refresh.onclick = async function () { refresh.disabled = true; await loadAll(); render(); };
    document.querySelectorAll('[data-traffic-range]').forEach(function (b) {
      b.onclick = async function () { state.trafficRange = Number(b.dataset.trafficRange); b.disabled = true; await loadTraffic(); render(); };
    });
    var exportTraffic = document.getElementById('adm-traffic-export');
    if (exportTraffic) exportTraffic.onclick = exportTrafficCsv;
    document.querySelectorAll('[data-tab]').forEach(function (b) {
      b.onclick = function () { state.tab = b.dataset.tab; render(); };
    });
    var search = document.getElementById('adm-search');
    if (search) {
      search.oninput = function () {
        var pos = this.selectionStart;
        state.search = this.value;
        render();
        var again = document.getElementById('adm-search');
        if (again) { again.focus(); try { again.setSelectionRange(pos, pos); } catch (e) {} }
      };
    }
    bindActions();
    document.querySelectorAll('[data-recovery-revoke]').forEach(function (b) {
      b.onclick = async function () {
        if (!confirm('Bu hesabın tüm oturumları kapatılsın mı?')) return;
        b.disabled = true;
        try { await api('/rest/v1/rpc/admin_revoke_user_sessions', { method: 'POST', body: JSON.stringify({ p_profile_id: b.dataset.recoveryProfile }) }); await loadAll(); render(); }
        catch (e) { alert(e.message || 'Oturumlar kapatılamadı.'); b.disabled = false; }
      };
    });
    document.querySelectorAll('[data-recovery-mfa]').forEach(function (b) {
      b.onclick = async function () {
        if (!confirm('Bu hesabın 2FA ayarları sıfırlansın mı?')) return;
        b.disabled = true;
        try { await api('/rest/v1/rpc/admin_reset_user_mfa', { method: 'POST', body: JSON.stringify({ p_profile_id: b.dataset.recoveryProfile }) }); await loadAll(); render(); }
        catch (e) { alert(e.message || '2FA sıfırlanamadı.'); b.disabled = false; }
      };
    });
    document.querySelectorAll('[data-recovery-ban]').forEach(function (b) {
      b.onclick = async function () {
        var banned = b.dataset.recoveryBanned === '1';
        if (!confirm(banned ? 'Hesabın dondurulması kaldırılsın mı?' : 'Hesap 30 gün süreyle dondurulsun mu?')) return;
        b.disabled = true;
        try { await api('/rest/v1/rpc/admin_set_user_ban', { method: 'POST', body: JSON.stringify({ p_profile_id: b.dataset.recoveryProfile, p_banned: !banned }) }); await loadAll(); render(); }
        catch (e) { alert(e.message || 'Hesap durumu değiştirilemedi.'); b.disabled = false; }
      };
    });
    document.querySelectorAll('[data-recovery-status]').forEach(function (b) {
      b.onclick = async function () {
        var note = null;
        if (b.dataset.recoveryStatus === 'resolved' || b.dataset.recoveryStatus === 'rejected') note = prompt('Yönetici notu (opsiyonel):', '') || null;
        b.disabled = true;
        try { await api('/rest/v1/rpc/admin_update_recovery_request', { method: 'POST', body: JSON.stringify({ p_id: b.dataset.recoveryId, p_status: b.dataset.recoveryStatus, p_note: note }) }); await loadAll(); render(); }
        catch (e) { alert(e.message || 'Talep güncellenemedi.'); b.disabled = false; }
      };
    });
    document.querySelectorAll('[data-mod-action]').forEach(function (b) {
      b.onclick = async function () {
        var action = b.dataset.modAction;
        var reason = action === 'remove' ? (prompt('Kaldırma gerekçesi:', 'Topluluk kuralları') || 'Topluluk kuralları') : null;
        b.disabled = true;
        try { await api('/rest/v1/rpc/admin_moderate_content', { method: 'POST', body: JSON.stringify({ p_target_type: b.dataset.modType, p_target_id: b.dataset.modTarget, p_action: action, p_reason: reason }) }); await loadAll(); render(); }
        catch (e) { alert(e.message || 'İçerik güncellenemedi.'); b.disabled = false; }
      };
    });
    document.querySelectorAll('[data-report-status]').forEach(function (b) {
      b.onclick = async function () {
        var note = prompt('Moderatör notu (opsiyonel):', '') || null;
        b.disabled = true;
        try { await api('/rest/v1/rpc/admin_update_report', { method: 'POST', body: JSON.stringify({ p_id: b.dataset.reportId, p_status: b.dataset.reportStatus, p_note: note }) }); await loadAll(); render(); }
        catch (e) { alert(e.message || 'Şikâyet güncellenemedi.'); b.disabled = false; }
      };
    });
    document.querySelectorAll('[data-review-action]').forEach(function (b) {
      b.onclick = async function () {
        var decision = b.dataset.reviewAction;
        if (decision === 'ban' && !confirm('Hesap 30 gün süreyle dondurulsun mu? İçerik gizli kalacak.')) return;
        if (decision === 'reject' && !confirm('İçerik gizli tutulsun mu?')) return;
        b.disabled = true;
        try {
          await api('/rest/v1/rpc/admin_review_moderation', { method: 'POST', body: JSON.stringify({ p_review_id: b.dataset.reviewId, p_decision: decision }) });
          await loadAll(); render();
          alert(decision === 'approve' ? 'İçerik yayınlandı.' : decision === 'ban' ? 'Hesap 30 gün donduruldu.' : 'İçerik gizli tutuldu.');
        } catch (e) { alert(e.message || 'İnceleme kaydedilemedi.'); b.disabled = false; }
      };
    });
    document.querySelectorAll('[data-review-profile]').forEach(function (b) {
      b.onclick = function () { openProfile(b.dataset.reviewProfile); };
    });
    var termAdd = document.getElementById('adm-term-add');
    if (termAdd) termAdd.onclick = async function () {
      var input = document.getElementById('adm-term-input');
      var word = input ? input.value.trim() : '';
      if (!word) return;
      try { await api('/rest/v1/rpc/admin_add_moderation_term', { method: 'POST', body: JSON.stringify({ p_term: word, p_action: document.getElementById('adm-term-action').value }) }); await loadAll(); render(); }
      catch (e) { alert(e.message || 'Kelime eklenemedi.'); }
    };
    var termSearch = document.getElementById('adm-term-search');
    if (termSearch) termSearch.oninput = function () {
      var termTotal = (state.moderationTerms || []).length;
      var q = termSearch.value.trim().toLocaleLowerCase('tr');
      var visible = 0;
      document.querySelectorAll('.adm-term-chip').forEach(function (chip) {
        var show = !q || (chip.getAttribute('data-term-search') || '').indexOf(q) >= 0;
        chip.style.display = show ? '' : 'none';
        if (show) visible++;
      });
      var count = document.getElementById('adm-term-visible-count');
      if (count) count.textContent = visible + ' / ' + termTotal;
    };
    var termSeed = document.getElementById('adm-term-seed');
    if (termSeed) termSeed.onclick = async function () {
      termSeed.disabled = true;
      try {
        var count = await api('/rest/v1/rpc/admin_seed_moderation_terms', { method: 'POST', body: '{}' });
        await loadAll(); render();
        alert((Number(count) || 0) + ' varsayılan filtre eklendi/güncellendi.');
      } catch (e) { alert(e.message || 'Varsayılan filtreler oluşturulamadı.'); termSeed.disabled = false; }
    };
    document.querySelectorAll('[data-term-delete]').forEach(function (b) {
      b.onclick = async function () {
        try { await api('/rest/v1/rpc/admin_delete_moderation_term', { method: 'POST', body: JSON.stringify({ p_term: b.dataset.termDelete }) }); await loadAll(); render(); }
        catch (e) { alert(e.message || 'Kelime kaldırılamadı.'); }
      };
    });

  }

  function moderationCatLabel(v) {
    return v === 'spam' ? 'Spam' : v === 'fraud' ? 'Dolandırıcılık' : v === 'illegal' ? 'Yasa dışı' : v === 'threat' ? 'Tehdit' : v === 'adult' ? 'Uygunsuz' : 'Genel';
  }

  function reportStatusLabel(v) {
    return v === 'resolved' ? 'Çözüldü' : v === 'rejected' ? 'Reddedildi' : v === 'reviewing' ? 'İnceleniyor' : 'Açık';
  }
  function listModeration() {
    var q = (state.search || '').trim().toLocaleLowerCase('tr');
    var rows = state.reports.filter(function (r) {
      if (!q) return true;
      return [r.reason, r.note, r.preview, r.reporter_name, r.reporter_no, r.author_name, r.author_no].join(' ').toLocaleLowerCase('tr').indexOf(q) >= 0;
    });
    var terms = state.moderationTerms || [];
    var reviews = state.moderationReviews || [];
    var reviewCard = '<div class="adm-card adm-review-card"><div class="adm-card-top"><div><h3>Otomatik engellenenler <span class="adm-term-count">' + reviews.length + ' bekliyor</span></h3><div class="adm-meta">Anahtar kelime veya IBAN filtresine takılan içerikler. Yayınlayabilir, gizli tutabilir veya yazarın hesabını 30 gün dondurabilirsin.</div></div></div>' +
      (reviews.length ? '<div class="adm-auto-list">' + reviews.map(function (r) {
        return '<div class="adm-auto-review"><div class="adm-auto-review-head"><span class="adm-badge pending">' + esc(r.target_type === 'post' ? 'Gönderi' : 'Yorum') + '</span><b>' + esc(r.author_name || 'Bilinmeyen kullanıcı') + '</b><small>' + esc(r.author_no || '') + ' · ' + esc(fmtDateTime(r.created_at)) + '</small></div>' +
          '<p class="adm-auto-preview">' + esc(r.preview || 'İçerik önizlemesi yok.') + '</p>' +
          '<div class="adm-auto-reason"><b>Sebep:</b> ' + esc(r.reason || '—') + '</div>' +
          '<div class="adm-actions"><button class="prod-btn sm" type="button" data-review-action="approve" data-review-id="' + esc(r.id) + '">Yayınla</button>' +
          '<button class="prod-btn ghost sm" type="button" data-review-action="reject" data-review-id="' + esc(r.id) + '">Gizli tut</button>' +
          '<button class="prod-btn ghost sm" type="button" data-review-action="ban" data-review-id="' + esc(r.id) + '">Hesabı dondur</button>' +
          (r.author_id ? '<button class="prod-btn ghost sm" type="button" data-review-profile="' + esc(r.author_id) + '">Profili gör</button>' : '') + '</div></div>';
      }).join('') + '</div>' : '<div class="adm-empty"><b>Bekleyen otomatik engel yok</b>Filtreye takılan içerikler burada incelenir.</div>') + '</div>';
    var keywordCard = '<div class="adm-card adm-term-card"><div class="adm-card-top"><div><h3>Anahtar kelime filtresi <span class="adm-term-count">' + terms.length + ' terim</span></h3><div class="adm-meta">Eşleşen yeni gönderi ve yorumlar otomatik gizlenir. IBAN numaraları ayrıca otomatik engellenir.</div></div></div>' +
      '<div class="adm-term-add"><input class="prod-input" id="adm-term-input" maxlength="60" placeholder="Kelime veya ifade"><select class="prod-select" id="adm-term-action"><option value="block">Gizle</option><option value="flag">İncelemeye al</option></select><button class="prod-btn sm" type="button" id="adm-term-add">Ekle</button><button class="prod-btn ghost sm" type="button" id="adm-term-seed">Varsayılan filtreleri oluştur</button></div>' +
      '<div class="adm-term-filter"><input class="prod-input" id="adm-term-search" maxlength="80" placeholder="Filtrelerde ara…"><span class="adm-term-visible" id="adm-term-visible-count">' + terms.length + ' / ' + terms.length + '</span></div>' +
      '<div class="adm-term-list">' + (terms.length ? terms.map(function (t) { return '<span class="adm-term-chip" data-term-search="' + esc((t.term + ' ' + moderationCatLabel(t.category) + ' ' + (t.severity || '')).toLocaleLowerCase('tr')) + '"><b>' + esc(t.term) + '</b><i class="adm-term-cat">' + esc(moderationCatLabel(t.category)) + '</i><button type="button" data-term-delete="' + esc(t.term) + '" aria-label="Kaldır">×</button></span>'; }).join('') : '<span class="adm-meta">Henüz filtre kelimesi yok. Varsayılan filtreleri oluşturabilirsin.</span>') + '</div></div>';
    var cards = rows.length ? rows.map(function (r) {
      var statusClass = r.status === 'resolved' ? 'active' : r.status === 'rejected' ? 'closed' : r.status === 'reviewing' ? 'suspended' : 'pending';
      return '<div class="adm-card adm-report-card"><div class="adm-card-top"><div><div class="adm-report-type">' + esc(r.target_type === 'post' ? 'Gönderi' : r.target_type === 'comment' ? 'Yorum' : r.target_type) + ' · ' + Number(r.report_count || 0) + ' şikâyet</div><h3>' + esc(r.reason) + '</h3><div class="adm-meta">Şikâyet eden: ' + esc(r.reporter_name || '—') + ' (' + esc(r.reporter_no || '—') + ') · ' + fmtDateTime(r.created_at) + '</div></div><span class="adm-badge ' + statusClass + '">' + reportStatusLabel(r.status) + '</span></div>' +
        (r.preview ? '<div class="adm-report-preview">' + esc(r.preview) + '</div>' : '') +
        (r.note ? '<div class="adm-recovery-note"><b>Not:</b> ' + esc(r.note) + '</div>' : '') +
        '<div class="adm-actions"><button class="prod-btn sm" type="button" data-mod-action="hide" data-mod-type="' + esc(r.target_type) + '" data-mod-target="' + esc(r.target_id) + '">Gizle</button>' +
          '<button class="prod-btn ghost sm" type="button" data-mod-action="remove" data-mod-type="' + esc(r.target_type) + '" data-mod-target="' + esc(r.target_id) + '">Kaldır</button>' +
          '<button class="prod-btn ghost sm" type="button" data-mod-action="restore" data-mod-type="' + esc(r.target_type) + '" data-mod-target="' + esc(r.target_id) + '">Geri yükle</button>' +
          '<button class="prod-btn ghost sm" type="button" data-report-status="resolved" data-report-id="' + r.id + '">Çözüldü</button>' +
          '<button class="prod-btn ghost sm" type="button" data-report-status="rejected" data-report-id="' + r.id + '">Reddet</button></div></div>';
    }).join('') : '<div class="adm-empty"><b>Şikâyet yok</b>Yeni şikâyetler burada listelenir.</div>';
    return reviewCard + keywordCard + '<div class="adm-list">' + cards + '</div>';
  }

  function recoveryStatusLabel(v) {
    return v === 'resolved' ? 'Çözüldü' : v === 'rejected' ? 'Reddedildi' : v === 'reviewing' ? 'İnceleniyor' : 'Yeni';
  }
  function recoveryStatusClass(v) {
    return v === 'resolved' ? 'active' : v === 'rejected' ? 'closed' : v === 'reviewing' ? 'suspended' : 'pending';
  }
  function recoveryIssueLabel(v) {
    return v === 'email_lost' ? 'E-posta erişimi yok' : v === 'mfa_lost' ? '2FA cihazı kayıp' : v === 'other' ? 'Diğer erişim sorunu' : 'Hesap çalındı';
  }
  function listRecovery() {
    var q = (state.search || '').trim().toLocaleLowerCase('tr');
    var rows = state.recovery.filter(function (r) {
      if (!q) return true;
      return [r.reference, r.email, r.contact_email, r.user_no, r.display_name, r.hood, r.details].join(' ').toLocaleLowerCase('tr').indexOf(q) >= 0;
    });
    if (!rows.length) return '<div class="adm-empty"><b>Kurtarma talebi yok</b>Yeni talepler burada listelenir.</div>';
    return rows.map(function (r) {
      var banned = r.banned_until && new Date(r.banned_until) > new Date();
      return '<div class="adm-card adm-recovery-card"><div class="adm-card-top"><div><div class="adm-recovery-ref">' + esc(r.reference) + ' <span class="adm-badge ' + recoveryStatusClass(r.status) + '">' + recoveryStatusLabel(r.status) + '</span>' + (banned ? ' <span class="adm-badge closed">Donduruldu</span>' : '') + '</div>' +
        '<h3>' + esc(recoveryIssueLabel(r.issue)) + ' · ' + esc(r.email) + '</h3>' +
        '<div class="adm-meta">' + (r.display_name ? esc(r.display_name) + ' · ' : '') + (r.user_no ? esc(r.user_no) + ' · ' : '') + (r.hood ? esc(r.hood) + ' · ' : '') + 'Talep: ' + fmtDateTime(r.created_at) + '</div></div>' +
        '<div class="adm-meta" style="text-align:right">' + (r.profile_id ? 'Profil eşleşti' : 'Profil eşleşmedi') + '</div></div>' +
        '<div class="adm-recovery-detail">' + esc(r.details || '—') + '</div>' +
        (r.admin_note ? '<div class="adm-recovery-note"><b>Not:</b> ' + esc(r.admin_note) + '</div>' : '') +
        '<div class="adm-actions">' +
          (r.profile_id ? '<button class="prod-btn sm" type="button" data-recovery-revoke="' + r.id + '" data-recovery-profile="' + r.profile_id + '">Oturumları kapat</button>' +
            '<button class="prod-btn ghost sm" type="button" data-recovery-mfa="' + r.id + '" data-recovery-profile="' + r.profile_id + '">2FA sıfırla</button>' +
            '<button class="prod-btn ghost sm" type="button" data-recovery-ban="' + r.id + '" data-recovery-profile="' + r.profile_id + '" data-recovery-banned="' + (banned ? '1' : '0') + '">' + (banned ? 'Dondurmayı kaldır' : 'Hesabı dondur') + '</button>' : '') +
          '<button class="prod-btn ghost sm" type="button" data-recovery-status="reviewing" data-recovery-id="' + r.id + '">İnceleniyor</button>' +
          '<button class="prod-btn ghost sm" type="button" data-recovery-status="resolved" data-recovery-id="' + r.id + '">Çözüldü</button>' +
          '<button class="prod-btn ghost sm" type="button" data-recovery-status="rejected" data-recovery-id="' + r.id + '">Reddet</button>' +
        '</div></div>';
    }).join('');
  }

  function renderProfileModal() {
    if (!state.detail) return '';
    var d = state.detail;
    if (d.loading) return '<div class="adm-modal-backdrop" data-profile-close="1"><div class="adm-profile-modal"><div class="adm-empty">Profil yükleniyor…</div></div></div>';
    if (d.error) return '<div class="adm-modal-backdrop" data-profile-close="1"><div class="adm-profile-modal"><p class="prod-error">' + esc(d.error) + '</p><button class="prod-btn ghost sm" type="button" data-profile-close="1">Kapat</button></div></div>';
    var businesses = Array.isArray(d.businesses) ? d.businesses : [];
    var institutions = Array.isArray(d.institutions) ? d.institutions : [];
    var ver = d.verification_status === 'approved' ? 'Onaylı' : d.verification_status === 'pending' ? 'Bekliyor' : d.verification_status === 'rejected' ? 'Reddedildi' : 'Başvuru yok';
    return '<div class="adm-modal-backdrop" data-profile-close="1"><section class="adm-profile-modal" role="dialog" aria-modal="true" aria-label="Profil detayı">' +
      '<button class="adm-modal-x" type="button" data-profile-close="1" aria-label="Kapat">×</button>' +
      '<div class="adm-profile-head"><span class="adm-profile-avatar">' + esc(avatar(d.display_name)) + '</span><div><h2>' + esc(publicName(d.display_name)) + '</h2>' +
        '<p>' + esc(d.user_no) + ' · ' + esc(d.role === 'admin' ? 'Platform yöneticisi' : businesses.length ? 'İşletme sahibi' : institutions.length ? 'Kurum yetkilisi' : 'Sakin') + ' · ' + esc(d.hood_name || 'Mahalle seçilmedi') + '</p>' +
        '<div class="adm-profile-badges"><span class="adm-badge ' + (d.verified ? 'active' : 'pending') + '">' + (d.verified ? 'Onaylı sakin' : 'Sakin') + '</span>' +
        '<span class="adm-badge ' + (d.email_confirmed_at ? 'active' : 'pending') + '">' + (d.email_confirmed_at ? 'E-posta doğrulandı' : 'E-posta bekliyor') + '</span></div></div></div>' +
      '<div class="adm-profile-info">' +
        '<div><span>E-posta</span><b>' + esc(d.email || '—') + '</b></div>' +
        '<div><span>Kayıt tarihi</span><b>' + fmtDateTime(d.registered_at) + '</b></div>' +
        '<div><span>Son oturum açma</span><b>' + fmtDateTime(d.last_sign_in_at) + '</b></div>' +
        '<div><span>Son aktivite</span><b>' + fmtDateTime(d.last_activity_at) + '</b></div>' +
        '<div><span>Mahalle</span><b>' + esc(d.hood_name || '—') + (d.il ? '<small>' + esc(d.il) + (d.ilce ? ' / ' + esc(d.ilce) : '') + '</small>' : '') + '</div>' +
        '<div><span>KVKK onayı</span><b>' + fmtDateTime(d.kvkk_accepted_at) + '</b></div>' +
        '<div><span>Kullanım koşulları</span><b>' + fmtDateTime(d.terms_accepted_at) + '</b></div>' +
      '</div>' +
      '<div class="adm-profile-stats"><div><b>' + (d.posts_count || 0) + '</b><span>Gönderi</span></div><div><b>' + (d.comments_count || 0) + '</b><span>Yorum</span></div><div><b>' + (d.groups_count || 0) + '</b><span>Grup</span></div><div><b>' + businesses.length + '</b><span>İşletme</span></div><div><b>' + institutions.length + '</b><span>Kurum</span></div></div>' +
      '<div class="adm-profile-section"><h3>Doğrulama</h3><p>' + esc(ver) + (d.verification_note ? ' · ' + esc(d.verification_note) : '') + '</p></div>' +
      (businesses.length ? '<div class="adm-profile-section"><h3>İşletmeler</h3>' + businesses.map(function (b) { return '<div class="adm-mini-row"><span>' + esc(b.name) + '</span><span class="adm-badge ' + statusClass(b.status) + '">' + statusLabel(b.status) + '</span></div>'; }).join('') + '</div>' : '') +
      (institutions.length ? '<div class="adm-profile-section"><h3>Kurumlar</h3>' + institutions.map(function (i) { return '<div class="adm-mini-row"><span>' + esc(i.name) + '</span><span class="adm-badge ' + statusClass(i.status) + '">' + statusLabel(i.status) + '</span></div>'; }).join('') + '</div>' : '') +
      '<div class="adm-profile-foot">' +
        (d.role !== 'admin' && d.profile_id !== (state.profile && state.profile.id)
          ? '<button class="prod-btn danger sm" type="button" data-admin-delete-profile="' + esc(d.profile_id) + '" data-admin-delete-no="' + esc(d.user_no) + '">Hesabı sil</button>'
          : '') +
        '<button class="prod-btn ghost sm" type="button" data-copy-email="' + esc(d.email || '') + '">E-postayı kopyala</button><button class="prod-btn sm" type="button" data-profile-close="1">Kapat</button></div></section></div>';
  }

  function listProfiles() {
    var total = state.profiles.length;
    var current = state.profiles.filter(function (p) { return !!p.kvkk_current; }).length;
    var missing = total - current;
    var filter = state.consentFilter || 'all';
    var source = state.profiles.filter(function (p) {
      if (filter === 'current') return !!p.kvkk_current;
      if (filter === 'missing') return !p.kvkk_current;
      return true;
    });
    var rows = source.filter(profileMatches);
    var bar = '<div class="adm-consent-bar"><div><b>KVKK onay durumu</b><span class="adm-consent-sum">' + current + ' güncel · ' + missing + ' eksik</span></div><div class="adm-consent-filters">' +
      '<button class="adm-consent-btn' + (filter === 'all' ? ' on' : '') + '" type="button" data-consent-filter="all">Tümü <b>' + total + '</b></button>' +
      '<button class="adm-consent-btn' + (filter === 'current' ? ' on' : '') + '" type="button" data-consent-filter="current">KVKK güncel <b>' + current + '</b></button>' +
      '<button class="adm-consent-btn' + (filter === 'missing' ? ' on' : '') + '" type="button" data-consent-filter="missing">KVKK eksik <b>' + missing + '</b></button>' +
      '</div></div>';
    if (!rows.length) return bar + '<div class="adm-empty"><b>Sonuç bulunamadı</b>Arama veya KVKK filtresini değiştirerek tekrar dene.</div>';
    return bar + rows.map(function (r) {
      var consentBadge = r.kvkk_current
        ? '<span class="adm-badge active">KVKK güncel</span>'
        : '<span class="adm-badge pending">KVKK eksik</span>';
      return '<div class="adm-card adm-profile-card"><div class="adm-card-top"><div class="adm-profile-line"><span class="adm-profile-avatar sm">' + esc(avatar(r.display_name)) + '</span><div>' +
        '<h3>' + esc(publicName(r.display_name)) + ' <span class="adm-badge ' + (r.role === 'admin' ? 'suspended' : r.verified ? 'active' : 'pending') + '">' + esc(profileTypeLabel(r)) + '</span> ' + consentBadge + '</h3>' +
        '<div class="adm-meta">' + esc(r.user_no) + ' · ' + esc(r.email || 'E-posta yok') + '<br>' + esc(r.hood_name || 'Mahalle seçilmedi') + ' · Kayıt: ' + fmtDate(r.registered_at) + ' · KVKK: ' + esc(r.kvkk_current ? fmtDate(r.kvkk_accepted_at) : 'Onay yok') + '</div></div></div>' +
        '<div class="adm-meta" style="text-align:right">' + Number(r.business_count || 0) + ' işletme · ' + Number(r.posts_count || 0) + ' gönderi</div></div>' +
        '<div class="adm-actions"><button class="prod-btn sm" type="button" data-profile="' + r.profile_id + '">Profili gör</button></div></div>';
    }).join('');
  }

  function pendInstFor(rows) {
    return rows.filter(function (x) { return x.status === 'pending'; }).length;
  }

  function listBusinesses() {
    var rows = state.businesses.filter(businessMatches);
    if (!rows.length) return '<div class="adm-empty"><b>Sonuç bulunamadı</b>Bu filtreye uygun işletme yok.</div>';
    return rows.map(function (r) {
      return '<div class="adm-card"><div class="adm-card-top"><div>' +
        '<h3>' + esc(r.name) + '</h3>' +
        '<div class="adm-meta">' + esc(r.kind) + (r.address_public ? ' · ' + esc(r.address_public) : '') + '<br>' +
          'Sahip: ' + esc(publicName(r.owner_display)) + ' · ' + esc(r.owner_no) + ' · ' + esc(r.hood_name || '—') + ' · ' + fmtDate(r.applied_at) + '</div>' +
        '</div><span class="adm-badge ' + statusClass(r.status) + '">' + statusLabel(r.status) + '</span></div>' +
        '<div class="adm-actions">' +
          '<button class="prod-btn ghost sm" type="button" data-profile="' + r.owner_id + '">Sahip profilini gör</button>' +
          (r.document_path ? '<button class="prod-btn sm" data-doc="business-documents"' + ' data-path="' + esc(r.document_path) + '">Vergi levhasını gör</button>' : '') +
          (r.status === 'pending' ? '<button class="prod-btn sm" data-approve-biz="' + r.business_id + '">Onayla</button>' +
            '<button class="prod-btn ghost sm" data-reject-biz="' + r.business_id + '">Reddet</button>' : '') +
        '</div></div>';
    }).join('');
  }

  function listInstitutions(rows, label) {
    var rows = rows.filter(institutionMatches);
    if (!rows.length) return '<div class="adm-empty"><b>Sonuç bulunamadı</b>Bu filtreye uygun ' + label.toLowerCase() + ' başvurusu yok.</div>';
    return rows.map(function (r) {
      var boundary = '';
      if (label === 'Belediye') {
        var bScope = r.alert_scope === 'il' ? 'il' : 'ilce';
        var bIlce = r.alert_ilce || r.ilce || 'İlçe';
        boundary = '<div class="adm-actions" style="align-items:center;gap:8px;border-top:1px solid #F2EEE5;padding-top:10px;margin-top:10px">' +
          '<span class="adm-meta" style="margin:0;font-weight:700;color:var(--prod-ink)">Resmî uyarı sınırı</span>' +
          '<select class="prod-select" style="max-width:230px;padding:7px 9px;font-size:12px" data-inst-boundary-scope="' + r.institution_id + '">' +
            '<option value="ilce"' + (bScope === 'ilce' ? ' selected' : '') + '>İlçe sınırı · ' + esc(bIlce) + '</option>' +
            '<option value="il"' + (bScope === 'il' ? ' selected' : '') + '>İl geneli · ' + esc(r.il) + '</option>' +
          '</select>' +
          '<button class="prod-btn sm" type="button" data-inst-boundary-save="' + r.institution_id + '">Sınırı kaydet</button>' +
        '</div>';
      }
      return '<div class="adm-card"><div class="adm-card-top"><div>' +
        '<h3>' + esc(r.name) + '</h3>' +
        '<div class="adm-meta">' + esc(r.il) + ' / ' + esc(r.ilce) + (r.hood_name ? ' · ' + esc(r.hood_name) + ' Mahallesi' : '') + '<br>' +
          'Yetkili sakin: ' + esc(publicName(r.owner_display)) + ' · ' + esc(r.owner_no) + ' · ' + fmtDate(r.applied_at) + '</div>' +
        '</div><span class="adm-badge ' + statusClass(r.status) + '">' + statusLabel(r.status) + '</span></div>' +
        '<div class="adm-actions">' +
          '<button class="prod-btn ghost sm" type="button" data-inst-managers="' + r.institution_id + '">Yetkililer</button>' +
          '<button class="prod-btn ghost sm" type="button" data-profile="' + r.owner_id + '">Yetkili profilini gör</button>' +
          (r.document_path ? '<button class="prod-btn sm" data-doc="institution-documents"' + ' data-path="' + esc(r.document_path) + '">Yetki belgesini gör</button>' : '') +
          (r.status === 'pending' ? '<button class="prod-btn sm" data-approve-inst="' + r.institution_id + '">Onayla</button>' +
            '<button class="prod-btn ghost sm" data-reject-inst="' + r.institution_id + '">Reddet</button>' : '') +
        '</div>' + boundary + '</div>';
    }).join('');
  }

  function listVerifications() {
    var rows = state.verifications.filter(verificationMatches);
    if (!rows.length) return '<div class="adm-empty"><b>Sonuç bulunamadı</b>Bu filtreye uygun doğrulama yok.</div>';
    return rows.map(function (r) {
      return '<div class="adm-card"><div class="adm-card-top"><div>' +
        '<h3>' + esc(publicName(r.display_name)) + ' · ' + esc(r.user_no) + '</h3>' +
        '<div class="adm-meta">' + esc(r.hood_name || 'Mahalle yok') + ' · ' + fmtDate(r.applied_at) + '</div>' +
        (r.note ? '<div class="adm-meta" style="margin-top:6px">“' + esc(r.note) + '”</div>' : '') +
        (r.review_note ? '<div class="adm-meta">Not: ' + esc(r.review_note) + '</div>' : '') +
        '</div><span class="adm-badge ' + statusClass(r.status) + '">' + statusLabel(r.status) + '</span></div>' +
        '<div class="adm-actions"><button class="prod-btn ghost sm" type="button" data-profile="' + r.profile_id + '">Profili gör</button></div>' +
        (r.status === 'pending'
          ? '<div class="adm-actions"><button class="prod-btn sm" data-approve-ver="' + r.verification_id + '">Onay ekle</button>' +
            '<button class="prod-btn ghost sm" data-reject-ver="' + r.verification_id + '">Reddet</button></div>'
          : r.status === 'approved'
            ? '<div class="adm-actions"><button class="prod-btn ghost sm" data-revoke-ver="' + r.profile_id + '">Onayı kaldır</button></div>'
            : r.status === 'rejected'
              ? '<div class="adm-actions"><button class="prod-btn sm" data-grant-ver="' + r.profile_id + '">Onay ekle</button></div>'
              : '') +
        '</div>';
    }).join('');
  }

  function listResidents() {
    var rows = state.residents.filter(profileMatches);
    if (!rows.length) return '<div class="adm-empty"><b>Sonuç bulunamadı</b>Bu filtreye uygun sakin yok.</div>';
    return rows.map(function (r) {
      return '<div class="adm-card"><div class="adm-card-top"><div>' +
        '<h3>' + esc(publicName(r.display_name)) + '</h3>' +
        '<div class="adm-meta">' + esc(r.user_no) + ' · ' + esc(r.hood_name || 'Mahalle seçilmedi') + ' · ' +
          esc(r.role === 'admin' ? 'Platform yöneticisi' : r.role === 'sakin' ? 'Sakin' : r.role) + ' · ' + fmtDate(r.created_at) + '</div>' +
        '</div><span class="adm-badge ' + (r.verified ? 'active' : 'pending') + '">' + (r.verified ? 'Onaylı sakin' : 'Sakin') + '</span></div>' +
        '<div class="adm-actions"><button class="prod-btn ghost sm" type="button" data-profile="' + r.profile_id + '">Profili gör</button>' +
        (r.role !== 'admin'
          ? (r.verified
            ? '<button class="prod-btn ghost sm" type="button" data-revoke-ver="' + r.profile_id + '">Onayı kaldır</button>'
            : '<button class="prod-btn sm" type="button" data-grant-ver="' + r.profile_id + '">Onay ekle</button>')
          : '') +
        '</div></div>';
    }).join('');
  }

  async function openDoc(bucket, path) {
    var encoded = path.split('/').map(encodeURIComponent).join('/');
    var res = await fetch(CFG.supabaseUrl.replace(/\/$/, '') + '/storage/v1/object/sign/' + bucket + '/' + encoded, {
      method: 'POST',
      headers: {
        apikey: CFG.supabaseKey,
        Authorization: 'Bearer ' + state.session.access_token,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ expiresIn: 600 })
    });
    var data = await res.json().catch(function () { return {}; });
    if (!res.ok) throw new Error(data.message || data.error || 'Belge bağlantısı oluşturulamadı.');
    var signed = data.signedURL || data.signedUrl;
    if (!signed) throw new Error('Belge bağlantısı alınamadı.');
    var full = signed.indexOf('http') === 0 ? signed : CFG.supabaseUrl.replace(/\/$/, '') + '/storage/v1' + signed;
    window.open(full, '_blank', 'noopener');
  }

  async function reviewBusiness(id, approved) {
    var note = approved ? '' : (window.prompt('Red gerekçesi (isteğe bağlı):', '') || '');
    await api('/rest/v1/rpc/review_business', {
      method: 'POST',
      body: JSON.stringify({ p_business_id: id, p_approved: approved, p_note: note })
    });
    var mail = approved ? await sendApprovalEmail('business', id) : { ok: true };
    state.loading = true; render();
    await loadAll(); state.loading = false; render();
    if (!mail.ok) alert('İşletme onaylandı ancak onay e-postası gönderilemedi: ' + mail.error);
  }
  async function reviewInstitution(id, approved) {
    var note = approved ? '' : (window.prompt('Red gerekçesi (isteğe bağlı):', '') || '');
    var boundaryEl = document.querySelector('[data-inst-boundary-scope="' + id + '"]');
    if (approved && boundaryEl) {
      await api('/rest/v1/rpc/admin_set_institution_boundary', {
        method: 'POST',
        body: JSON.stringify({ p_institution_id: id, p_alert_scope: boundaryEl.value, p_alert_ilce: null })
      });
    }
    await api('/rest/v1/rpc/review_institution', {
      method: 'POST',
      body: JSON.stringify({ p_institution_id: id, p_approved: approved, p_note: note })
    });
    var mail = approved ? await sendApprovalEmail('institution', id) : { ok: true };
    state.loading = true; render();
    await loadAll(); state.loading = false; render();
    if (!mail.ok) alert('Kurum onaylandı ancak onay e-postası gönderilemedi: ' + mail.error);
  }

  async function reviewVerification(id, approved) {
    var note = approved ? '' : (window.prompt('Red gerekçesi (isteğe bağlı):', '') || '');
    var row = state.verifications.filter(function (x) { return x.verification_id === id; })[0];
    await api('/rest/v1/rpc/review_resident_verification', {
      method: 'POST',
      body: JSON.stringify({ p_verification_id: id, p_approved: approved, p_note: note })
    });
    var mail = approved && row && row.profile_id ? await sendApprovalEmail('resident', row.profile_id) : { ok: true };
    state.loading = true; render();
    await loadAll(); state.loading = false; render();
    if (!mail.ok) alert('Kullanıcı onaylandı ancak onay e-postası gönderilemedi: ' + mail.error);
  }

  function listPosts() {
    var rows = state.posts.filter(postMatches);
    if (!rows.length) return '<div class="adm-empty"><b>Gönderi bulunamadı</b>' + (state.posts.length ? 'Arama kriterlerini değiştir.' : 'Sakinler henüz gönderi paylaşmadı.') + '</div>';
    return rows.map(function (p) {
      var status = p.status === 'removed' ? 'Kaldırıldı' : 'Yayında';
      return '<div class="adm-card adm-post-card"><div class="adm-card-top"><div class="adm-profile-line"><span class="adm-profile-avatar sm">' + esc(avatar(p.author_display)) + '</span><div>' +
        '<h3>' + esc(publicName(p.author_display)) + ' <span class="adm-badge ' + (p.status === 'removed' ? 'closed' : 'active') + '">' + esc(status) + '</span></h3>' +
        '<div class="adm-meta">' + esc(p.author_no) + ' · ' + esc(p.hood_name || 'Mahalle yok') + ' · ' + esc(postCategoryLabel(p.category)) + ' · ' + esc(postScopeLabel(p.scope)) + ' · ' + fmtDateTime(p.created_at) + '</div></div></div>' +
        '<div class="adm-post-counts"><b>' + Number(p.comment_count || 0) + '</b> yorum' + (Number(p.report_count || 0) ? ' · <span class="adm-report-count">' + Number(p.report_count) + ' şikayet</span>' : '') + '</div></div>' +
        '<p class="adm-post-body">' + esc(p.body) + '</p>' +
        (p.event_at || p.event_place ? '<div class="adm-meta">Etkinlik: ' + esc(fmtDateTime(p.event_at)) + (p.event_place ? ' · ' + esc(p.event_place) : '') + '</div>' : '') +
        '<div class="adm-actions"><button class="prod-btn ghost sm" type="button" data-profile="' + p.author_id + '">Yazar profilini gör</button></div></div>';
    }).join('');
  }

  function listBusinessSites() {
    var rows = state.businessSites.filter(siteMatches);
    if (!rows.length) return '<div class="adm-empty"><b>İşletme sitesi bulunamadı</b>' + (state.businessSites.length ? 'Arama kriterlerini değiştir.' : 'Henüz yayınlanmış işletme sitesi yok.') + '</div>';
    return rows.map(function (s) {
      var url = 'https://' + s.slug + '.mahallemiz.net/';
      return '<div class="adm-card adm-site-card"><div class="adm-card-top"><div class="adm-site-main">' +
        (s.cover_url ? '<img class="adm-site-cover" src="' + esc(s.cover_url) + '" alt="" loading="lazy">' : '<span class="adm-site-cover adm-site-cover-empty">' + esc(initials(s.business_name)) + '</span>') +
        '<div><h3>' + esc(s.business_name) + ' <span class="adm-badge ' + (s.published ? 'active' : 'pending') + '">' + (s.published ? 'Yayında' : 'Taslak') + '</span></h3>' +
        '<div class="adm-meta">' + esc(s.slug) + '.mahallemiz.net · ' + esc(s.business_kind || '') + ' · ' + esc(s.hood_name || 'Mahalle yok') + '<br>' +
        esc(publicName(s.owner_display)) + ' · ' + esc(s.owner_no) + ' · Son güncelleme: ' + fmtDateTime(s.updated_at) + '</div>' +
        (s.headline ? '<p class="adm-site-headline">' + esc(s.headline) + '</p>' : '') + '</div></div>' +
        '<div class="adm-site-actions"><a class="prod-btn sm" href="' + esc(url) + '" target="_blank" rel="noopener">Siteyi aç ↗</a>' +
        '<button class="prod-btn ghost sm" type="button" data-profile="' + s.owner_id + '">Sahip profilini gör</button></div></div>' +
        (s.description ? '<p class="adm-site-desc">' + esc(s.description) + '</p>' : '') + '</div>';
    }).join('');
  }

  async function openProfile(profileId) {
    if (!profileId) return;
    state.detail = { loading: true };
    render();
    try {
      var rows = await api('/rest/v1/rpc/admin_profile_detail', { method: 'POST', body: JSON.stringify({ p_profile_id: profileId }) });
      state.detail = rows && rows[0] ? rows[0] : { error: 'Profil bulunamadı.' };
    } catch (e) {
      state.detail = { error: e.message || 'Profil yüklenemedi.' };
    }
    render();
  }

  function instManagerRoleLabel(role) {
    return role === 'sahip' ? 'Kurum sahibi' : role === 'yonetici' ? 'Yetkili' : 'Personel';
  }

  function instManagersHtml(data) {
    var i = data.institution || {};
    var managers = data.managers || [];
    var rows = managers.map(function (m) {
      var isOwner = !!m.is_owner || m.role === 'sahip';
      return '<div class="adm-inst-mgr-row"><span class="adm-inst-mgr-avatar">' + esc(avatar(m.display_name || 'Yetkili')) + '</span><div class="adm-inst-mgr-main"><b>' + esc(publicName(m.display_name || 'Yetkili')) + (isOwner ? ' <span class="adm-badge active">Sahip</span>' : '') + '</b><small>' + esc(m.user_no || '') + ' · ' + esc(instManagerRoleLabel(m.role)) + (m.email ? ' · ' + esc(m.email) : '') + '</small></div>' +
        '<label class="adm-inst-publish"><input type="checkbox" data-inst-mgr-publish="' + m.profile_id + '" data-inst-mgr-role="' + esc(m.role) + '" ' + (m.can_publish ? 'checked' : '') + ' ' + (isOwner ? 'disabled' : '') + '> Paylaşım</label>' +
        (isOwner ? '' : '<button class="adm-link-danger" type="button" data-inst-mgr-remove="' + m.profile_id + '">Çıkar</button>') + '</div>';
    }).join('');
    return '<div class="adm-inst-mgr-head"><span class="adm-inst-mgr-mark">' + (i.kind === 'belediye' ? '🏛️' : '🏘️') + '</span><div><h2>' + esc(i.name || 'Kurum') + '</h2><p>' + esc(i.il || '') + ' / ' + esc(i.ilce || '') + ' · ' + esc(i.verified ? 'Onaylı' : statusLabel(i.status)) + '</p></div></div>' +
      '<div class="adm-inst-owner-note"><b>Kurum sahibi:</b> ' + esc(publicName(i.owner_name || '—')) + ' · ' + esc(i.owner_no || '') + (i.owner_email ? ' · ' + esc(i.owner_email) : '') + '</div>' +
      '<section class="adm-profile-section"><h3>Yetkililer (' + managers.length + ')</h3><p>Kurum adına yetkili sakinler. Paylaşım yetkisini değiştirebilir, yetkiliyi çıkarabilirsin.</p><div class="adm-inst-mgr-list">' + (rows || '<div class="adm-empty">Yönetici kaydı yok.</div>') + '</div></section>' +
      '<section class="adm-profile-section"><h3>Sahiplik devri</h3><p>Kurum sahibi bir sakinin hesabı silinmek istenirse önce sahiplik devredilmelidir. Eski sahip yetkili olarak kalır; istersen ardından çıkarabilirsin.</p><form id="inst-transfer-form" class="adm-inst-inline-form"><input class="prod-input" id="inst-transfer-no" maxlength="20" placeholder="Yeni sahip MH numarası" autocomplete="off"><button class="prod-btn sm" type="submit">Sahipliği devret</button></form></section>' +
      '<section class="adm-profile-section"><h3>Yetkili ekle</h3><p>Onaylı bir sakini kurum yetkilisi yap. Yetki verdiğin sakin kurum adına paylaşım yapabilir; personel yalnızca paylaşım yapar.</p><form id="inst-add-manager-form" class="adm-inst-inline-form"><input class="prod-input" id="inst-add-manager-no" maxlength="20" placeholder="MH-000000" autocomplete="off"><select class="prod-select" id="inst-add-manager-role"><option value="yonetici">Yetkili</option><option value="personel">Personel</option></select><label class="adm-inst-check"><input type="checkbox" id="inst-add-manager-publish" checked> Paylaşım</label><button class="prod-btn sm" type="submit">Ekle</button></form></section>' +
      '<div class="adm-profile-foot"><button class="prod-btn ghost sm" type="button" data-inst-mgr-close="1">Kapat</button></div>';
  }

  async function openInstitutionManagers(institutionId) {
    if (!institutionId) return;
    var old = document.getElementById('inst-managers-overlay');
    if (old) old.remove();
    var wrap = document.createElement('div');
    wrap.className = 'adm-modal-backdrop';
    wrap.id = 'inst-managers-overlay';
    wrap.innerHTML = '<section class="adm-profile-modal adm-inst-managers" role="dialog" aria-modal="true" aria-labelledby="inst-managers-title"><div class="adm-empty">Yetkililer yükleniyor…</div></section>';
    document.body.appendChild(wrap);
    function close() { wrap.remove(); document.removeEventListener('keydown', onKey); }
    function onKey(e) { if (e.key === 'Escape') close(); }
    document.addEventListener('keydown', onKey);
    wrap.addEventListener('click', function (e) { if (e.target === wrap) close(); });

    async function load() {
      var data = await api('/rest/v1/rpc/admin_institution_managers', { method: 'POST', body: JSON.stringify({ p_institution_id: institutionId }) });
      wrap.innerHTML = '<section class="adm-profile-modal adm-inst-managers" role="dialog" aria-modal="true" aria-labelledby="inst-managers-title"><button class="adm-modal-x" type="button" data-inst-mgr-close="1" aria-label="Kapat">×</button><h2 id="inst-managers-title" class="sr-only">Kurum yetkilileri</h2>' + instManagersHtml(data) + '</section>';
      bind(data);
    }
    async function refresh(message) {
      await load();
      await loadAll();
      render();
      if (message) alert(message);
    }
    function bind(data) {
      wrap.querySelectorAll('[data-inst-mgr-close]').forEach(function (b) { b.onclick = close; });
      wrap.querySelectorAll('[data-inst-mgr-publish]').forEach(function (box) {
        box.onchange = async function () {
          try {
            await api('/rest/v1/rpc/institution_member_update', { method: 'POST', body: JSON.stringify({ p_institution_id: institutionId, p_profile_id: box.dataset.instMgrPublish, p_can_publish: box.checked, p_role: box.dataset.instMgrRole }) });
            await refresh(box.checked ? 'Paylaşım yetkisi verildi.' : 'Paylaşım yetkisi kaldırıldı.');
          } catch (e) { alert(e.message || 'Yetki güncellenemedi.'); await load(); }
        };
      });
      wrap.querySelectorAll('[data-inst-mgr-remove]').forEach(function (b) {
        b.onclick = async function () {
          if (!confirm('Bu sakin kurumdan çıkarılsın mı? Kurum hesabına erişimi kalmayacak.')) return;
          b.disabled = true;
          try {
            await api('/rest/v1/rpc/institution_member_remove', { method: 'POST', body: JSON.stringify({ p_institution_id: institutionId, p_profile_id: b.dataset.instMgrRemove }) });
            await refresh('Yetkili kurumdan çıkarıldı.');
          } catch (e) { alert(e.message || 'Yetkili çıkarılamadı.'); b.disabled = false; }
        };
      });
      var transferForm = document.getElementById('inst-transfer-form');
      if (transferForm) transferForm.onsubmit = async function (e) {
        e.preventDefault();
        var no = document.getElementById('inst-transfer-no').value.trim();
        if (!no) { alert('Yeni sahibin MH numarasını gir.'); return; }
        if (!confirm('Kurum sahipliği ' + no + ' numaralı sakine devredilsin mi? Eski sahip yetkili olarak kalacak.')) return;
        try {
          await api('/rest/v1/rpc/admin_institution_transfer_owner', { method: 'POST', body: JSON.stringify({ p_institution_id: institutionId, p_user_no: no }) });
          await refresh('Kurum sahipliği devredildi.');
        } catch (err) { alert(err.message || 'Sahiplik devredilemedi.'); }
      };
      var addForm = document.getElementById('inst-add-manager-form');
      if (addForm) addForm.onsubmit = async function (e) {
        e.preventDefault();
        var no = document.getElementById('inst-add-manager-no').value.trim();
        if (!no) { alert('Sakin MH numarasını gir.'); return; }
        try {
          await api('/rest/v1/rpc/institution_member_add', { method: 'POST', body: JSON.stringify({ p_institution_id: institutionId, p_user_no: no, p_role: document.getElementById('inst-add-manager-role').value, p_can_publish: document.getElementById('inst-add-manager-publish').checked }) });
          await refresh('Yetkili eklendi.');
        } catch (err) { alert(err.message || 'Yetkili eklenemedi.'); }
      };
    }
    try { await load(); }
    catch (e) {
      wrap.innerHTML = '<section class="adm-profile-modal adm-inst-managers"><h2>Yetkililer yüklenemedi</h2><p class="adm-meta">' + esc(e.message || 'Bilinmeyen hata') + '</p><button class="prod-btn ghost sm" type="button" data-inst-mgr-close="1">Kapat</button></section>';
      wrap.querySelectorAll('[data-inst-mgr-close]').forEach(function (b) { b.onclick = close; });
    }
  }

  function exportProfiles() {
    var rows = [['Ad Soyad', 'MH No', 'E-posta', 'Rol', 'Mahalle', 'Kayıt Tarihi', 'Sakin Onayı', 'İşletme Sayısı']];
    state.profiles.forEach(function (p) {
      rows.push([p.display_name || '', p.user_no || '', p.email || '', profileTypeLabel(p), p.hood_name || '', fmtDate(p.registered_at), p.verified ? 'Evet' : 'Hayır', p.business_count || 0]);
    });
    var csv = rows.map(function (r) { return r.map(function (v) { return '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"'; }).join(';'); }).join('\n');
    var blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'mahallemiz-profiller.csv';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
  }

  function bindActions() {
    document.querySelectorAll('[data-doc]').forEach(function (b) {
      b.onclick = async function () {
        try { await openDoc(b.dataset.doc, b.dataset.path); }
        catch (e) { alert(e.message || 'Belge açılamadı.'); }
      };
    });
    document.querySelectorAll('[data-approve-biz]').forEach(function (b) {
      b.onclick = async function () {
        if (!confirm('Bu işletmeyi vergi levhasını inceleyip onaylıyor musun?')) return;
        try { await reviewBusiness(b.dataset.approveBiz, true); }
        catch (e) { alert(e.message || 'Onaylanamadı.'); }
      };
    });
    document.querySelectorAll('[data-reject-biz]').forEach(function (b) {
      b.onclick = async function () {
        try { await reviewBusiness(b.dataset.rejectBiz, false); }
        catch (e) { alert(e.message || 'Reddedilemedi.'); }
      };
    });
    document.querySelectorAll('[data-approve-inst]').forEach(function (b) {
      b.onclick = async function () {
        if (!confirm('Bu kurum hesabını yetki belgesini inceleyip onaylıyor musun?')) return;
        try { await reviewInstitution(b.dataset.approveInst, true); }
        catch (e) { alert(e.message || 'Onaylanamadı.'); }
      };
    });
    document.querySelectorAll('[data-reject-inst]').forEach(function (b) {
      b.onclick = async function () {
        try { await reviewInstitution(b.dataset.rejectInst, false); }
        catch (e) { alert(e.message || 'Reddedilemedi.'); }
      };
    });
    document.querySelectorAll('[data-approve-ver]').forEach(function (b) {
      b.onclick = async function () {
        if (!confirm('Bu sakini onaylı sakin yapıyor musun?')) return;
        try { await reviewVerification(b.dataset.approveVer, true); }
        catch (e) { alert(e.message || 'Onaylanamadı.'); }
      };
    });
    document.querySelectorAll('[data-reject-ver]').forEach(function (b) {
      b.onclick = async function () {
        try { await reviewVerification(b.dataset.rejectVer, false); }
        catch (e) { alert(e.message || 'Reddedilemedi.'); }
      };
    });
    document.querySelectorAll('[data-revoke-ver]').forEach(function (b) {
      b.onclick = async function () {
        if (!confirm('Bu hesabın “Onaylı sakin” statüsü kaldırılsın mı? Hesap yeniden başvuru yapabilir.')) return;
        b.disabled = true;
        try {
          await api('/rest/v1/rpc/admin_revoke_resident_verification', { method: 'POST', body: JSON.stringify({ p_profile_id: b.dataset.revokeVer, p_note: '' }) });
          await loadAll(); render();
          alert('Onaylı sakin statüsü kaldırıldı.');
        } catch (e) { alert(e.message || 'Onay kaldırılamadı.'); b.disabled = false; }
      };
    });
    document.querySelectorAll('[data-consent-filter]').forEach(function (b) {
      b.onclick = function () { state.consentFilter = b.dataset.consentFilter; render(); };
    });
    document.querySelectorAll('[data-grant-ver]').forEach(function (b) {
      b.onclick = async function () {
        if (!confirm('Bu hesap “Onaylı sakin” yapılsın mı?')) return;
        b.disabled = true;
        try {
          await api('/rest/v1/rpc/admin_grant_resident_verification', { method: 'POST', body: JSON.stringify({ p_profile_id: b.dataset.grantVer, p_note: '' }) });
          var mail = await sendApprovalEmail('resident', b.dataset.grantVer);
          await loadAll(); render();
          alert(mail.ok ? 'Hesap onaylı sakin yapıldı. Onay e-postası gönderildi.' : 'Hesap onaylı sakin yapıldı ancak onay e-postası gönderilemedi: ' + mail.error);
        } catch (e) { alert(e.message || 'Onay eklenemedi.'); b.disabled = false; }
      };
    });
    document.querySelectorAll('[data-inst-boundary-save]').forEach(function (b) {
      b.onclick = async function () {
        var id = b.dataset.instBoundarySave;
        var sel = document.querySelector('[data-inst-boundary-scope="' + id + '"]');
        if (!sel) return;
        b.disabled = true;
        try {
          await api('/rest/v1/rpc/admin_set_institution_boundary', {
            method: 'POST',
            body: JSON.stringify({ p_institution_id: id, p_alert_scope: sel.value, p_alert_ilce: null })
          });
          await loadAll(); render();
          alert('Belediye resmî uyarı sınırı kaydedildi.');
        } catch (e) {
          alert(e.message || 'Sınır kaydedilemedi.');
          b.disabled = false;
        }
      };
    });
    document.querySelectorAll('[data-inst-managers]').forEach(function (b) {
      b.onclick = function () { openInstitutionManagers(b.dataset.instManagers); };
    });
    document.querySelectorAll('[data-profile]').forEach(function (b) {
      b.onclick = function () { openProfile(b.dataset.profile); };
    });
    document.querySelectorAll('[data-profile-close]').forEach(function (b) {
      b.onclick = function (e) {
        if (e.target !== b) return;
        state.detail = null; render();
      };
    });
    document.querySelectorAll('[data-admin-delete-profile]').forEach(function (b) {
      b.onclick = async function () {
        var no = b.dataset.adminDeleteNo || '';
        if (!confirm('Bu hesap kalıcı olarak silinsin mi? Profil, içerikler ve ilişkili bağlantılar silinecek.')) return;
        var typed = prompt('Onaylamak için kullanıcı numarasını yazın: ' + no);
        if (typed !== no) { alert('Kullanıcı numarası eşleşmedi. Silme iptal edildi.'); return; }
        b.disabled = true;
        try {
          var res = await fetch('/api/admin/delete-account', {
            method: 'POST',
            headers: { Authorization: 'Bearer ' + state.session.access_token, 'Content-Type': 'application/json' },
            body: JSON.stringify({ profile_id: b.dataset.adminDeleteProfile })
          });
          if (res.status !== 204) {
            var data = {}; try { data = await res.json(); } catch (e) {}
            throw new Error(data.error || 'Hesap silinemedi.');
          }
          state.detail = null;
          await loadAll(); render();
          alert('Hesap kalıcı olarak silindi.');
        } catch (e) { alert(e.message || 'Hesap silinemedi.'); b.disabled = false; }
      };
    });
    document.querySelectorAll('[data-copy-email]').forEach(function (b) {
      b.onclick = async function () {
        var email = b.dataset.copyEmail || '';
        if (!email) { alert('E-posta adresi yok.'); return; }
        try { await navigator.clipboard.writeText(email); alert('E-posta kopyalandı.'); }
        catch (e) { alert(email); }
      };
    });
    document.querySelectorAll('[data-export-profiles]').forEach(function (b) {
      b.onclick = exportProfiles;
    });
  }

  async function boot() {
    try {
      if (!(await ensureSession())) {
        gate('Yönetici girişi', 'Yönetim sayfasını görmek için platform yöneticisi hesabıyla giriş yapmalısın.', 'login');
        return;
      }
      var rows = await api('/rest/v1/profiles?select=id,display_name,user_no,role&id=eq.' + encodeURIComponent(state.session.user_id));
      if (!rows || !rows.length) throw new Error('Profil bulunamadı.');
      state.profile = rows[0];
      if (state.profile.role !== 'admin') {
        gate('Yönetim erişimi yok', 'Bu sayfa yalnızca platform yöneticileri içindir.', 'denied');
        return;
      }
      state.loading = true;
      render();
      await loadAll();
      state.loading = false;
      render();
    } catch (e) {
      ROOT.innerHTML = '<div class="adm-gate"><h1>Yönetim yüklenemedi</h1><p>' + esc(e.message || 'Bilinmeyen hata') + '</p><a class="prod-btn ghost" href="/">Ana sayfaya dön</a></div>';
    }
  }

  boot();
})();


