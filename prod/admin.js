(function () {
  'use strict';

  var CFG = window.MH_CONFIG || {};
  var SESSION_KEY = 'mh.prod.session.v1';
  var ROOT = document.getElementById('admin-root');
  var state = {
    session: null,
    profile: null,
    businesses: [],
    institutions: [],
    residents: [],
    verifications: [],
    tab: 'business',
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
  function kindLabel(kind) {
    return kind === 'belediye' ? 'Belediye' : kind === 'muhtar' ? 'Muhtar' : esc(kind || '');
  }

  async function loadAll() {
    var res = await Promise.all([
      api('/rest/v1/rpc/admin_business_applications', { method: 'POST', body: '{}' }),
      api('/rest/v1/rpc/admin_institution_applications', { method: 'POST', body: '{}' }),
      api('/rest/v1/rpc/admin_residents', { method: 'POST', body: '{}' }),
      api('/rest/v1/rpc/admin_resident_verifications', { method: 'POST', body: '{}' })
    ]);
    state.businesses = res[0] || [];
    state.institutions = res[1] || [];
    state.residents = res[2] || [];
    state.verifications = res[3] || [];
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
    var tabs = [
      { id: 'business', label: 'İşletme başvuruları', count: state.businesses.length, pending: pendingBiz },
      { id: 'belediye', label: 'Belediye başvuruları', count: belediyeler.length, pending: pendInstFor(belediyeler) },
      { id: 'muhtar', label: 'Muhtar başvuruları', count: muhtarlar.length, pending: pendInstFor(muhtarlar) },
      { id: 'residents', label: 'Sakin başvuruları', count: state.residents.length, pending: 0 },
      { id: 'verification', label: 'Sakin doğrulama', count: state.verifications.length, pending: pendingVer }
    ];
    var body = '';
    if (state.loading) body = '<div class="adm-empty">Başvurular yükleniyor…</div>';
    else if (state.error) body = '<div class="adm-empty" style="color:#A33A2A">' + esc(state.error) + '</div>';
    else if (state.tab === 'business') body = listBusinesses();
    else if (state.tab === 'belediye') body = listInstitutions(belediyeler, 'Belediye');
    else if (state.tab === 'muhtar') body = listInstitutions(muhtarlar, 'Muhtar');
    else if (state.tab === 'verification') body = listVerifications();
    else body = listResidents();
    ROOT.innerHTML =
      '<div class="adm-wrap">' +
        '<header class="adm-top"><a class="prod-brand" href="/">Mahallemiz</a><span class="prod-badge">Yönetim</span>' +
          '<div class="adm-top-right"><span class="adm-user"><span class="prod-avatar">' + esc(avatar(state.profile.display_name)) + '</span>' +
            esc(state.profile.display_name) + ' · ' + esc(state.profile.user_no) + '</span>' +
            '<a class="prod-btn ghost sm" href="/">Siteye dön</a>' +
            '<button class="prod-btn ghost sm" id="adm-logout">Çıkış</button></div></header>' +
        '<div class="adm-head"><div><h1>Başvuru yönetimi</h1>' +
          '<p>İşletme, belediye, muhtar ve onaylı sakin kayıtlarını buradan görüntüle.</p></div></div>' +
        '<div class="adm-stats">' +
          '<div class="adm-stat"><b>' + pendingBiz + '</b><span>Bekleyen işletme</span></div>' +
          '<div class="adm-stat"><b>' + pendingInst + '</b><span>Bekleyen kurum</span></div>' +
          '<div class="adm-stat"><b>' + (activeBiz + activeInst) + '</b><span>Onaylı işletme + kurum</span></div>' +
          '<div class="adm-stat"><b>' + state.residents.filter(function (x) { return x.verified; }).length + '</b><span>Onaylı sakin</span></div>' +
          '<div class="adm-stat"><b>' + pendingVer + '</b><span>Bekleyen doğrulama</span></div>' +
        '</div>' +
        '<div class="adm-tabs">' + tabs.map(function (t) {
          return '<button class="adm-tab' + (state.tab === t.id ? ' on' : '') + '" data-tab="' + t.id + '">' + t.label +
            ' <span style="opacity:.7">' + t.count + (t.pending ? ' · ' + t.pending + ' bekliyor' : '') + '</span></button>';
        }).join('') + '</div>' +
        '<div class="adm-list">' + body + '</div>' +
      '</div>';

    document.getElementById('adm-logout').onclick = function () {
      clearSession();
      gate('Çıkış yapıldı', 'Yönetim sayfasından çıkış yaptın.', 'login');
    };
    document.querySelectorAll('[data-tab]').forEach(function (b) {
      b.onclick = function () { state.tab = b.dataset.tab; render(); };
    });
    bindActions();
  }

  function pendInstFor(rows) {
    return rows.filter(function (x) { return x.status === 'pending'; }).length;
  }

  function listBusinesses() {
    if (!state.businesses.length) return '<div class="adm-empty"><b>Henüz işletme başvurusu yok</b>Yeni başvurular burada görünecek.</div>';
    return state.businesses.map(function (r) {
      return '<div class="adm-card"><div class="adm-card-top"><div>' +
        '<h3>' + esc(r.name) + '</h3>' +
        '<div class="adm-meta">' + esc(r.kind) + (r.address_public ? ' · ' + esc(r.address_public) : '') + '<br>' +
          'Sahip: ' + esc(publicName(r.owner_display)) + ' · ' + esc(r.owner_no) + ' · ' + esc(r.hood_name || '—') + ' · ' + fmtDate(r.applied_at) + '</div>' +
        '</div><span class="adm-badge ' + statusClass(r.status) + '">' + statusLabel(r.status) + '</span></div>' +
        '<div class="adm-actions">' +
          (r.document_path ? '<button class="prod-btn sm" data-doc="business-documents"' + ' data-path="' + esc(r.document_path) + '">Vergi levhasını gör</button>' : '') +
          (r.status === 'pending' ? '<button class="prod-btn sm" data-approve-biz="' + r.business_id + '">Onayla</button>' +
            '<button class="prod-btn ghost sm" data-reject-biz="' + r.business_id + '">Reddet</button>' : '') +
        '</div></div>';
    }).join('');
  }

  function listInstitutions(rows, label) {
    if (!rows.length) return '<div class="adm-empty"><b>Henüz ' + label.toLowerCase() + ' başvurusu yok</b>Yeni başvurular burada görünecek.</div>';
    return rows.map(function (r) {
      return '<div class="adm-card"><div class="adm-card-top"><div>' +
        '<h3>' + esc(r.name) + '</h3>' +
        '<div class="adm-meta">' + esc(r.il) + ' / ' + esc(r.ilce) + (r.hood_name ? ' · ' + esc(r.hood_name) + ' Mahallesi' : '') + '<br>' +
          'Yetkili sakin: ' + esc(publicName(r.owner_display)) + ' · ' + esc(r.owner_no) + ' · ' + fmtDate(r.applied_at) + '</div>' +
        '</div><span class="adm-badge ' + statusClass(r.status) + '">' + statusLabel(r.status) + '</span></div>' +
        '<div class="adm-actions">' +
          (r.document_path ? '<button class="prod-btn sm" data-doc="institution-documents"' + ' data-path="' + esc(r.document_path) + '">Yetki belgesini gör</button>' : '') +
          (r.status === 'pending' ? '<button class="prod-btn sm" data-approve-inst="' + r.institution_id + '">Onayla</button>' +
            '<button class="prod-btn ghost sm" data-reject-inst="' + r.institution_id + '">Reddet</button>' : '') +
        '</div></div>';
    }).join('');
  }

  function listVerifications() {
    if (!state.verifications.length) return '<div class="adm-empty"><b>Doğrulama başvurusu yok</b>Onaylı sakin başvuruları burada görünecek.</div>';
    return state.verifications.map(function (r) {
      return '<div class="adm-card"><div class="adm-card-top"><div>' +
        '<h3>' + esc(publicName(r.display_name)) + ' · ' + esc(r.user_no) + '</h3>' +
        '<div class="adm-meta">' + esc(r.hood_name || 'Mahalle yok') + ' · ' + fmtDate(r.applied_at) + '</div>' +
        (r.note ? '<div class="adm-meta" style="margin-top:6px">“' + esc(r.note) + '”</div>' : '') +
        (r.review_note ? '<div class="adm-meta">Not: ' + esc(r.review_note) + '</div>' : '') +
        '</div><span class="adm-badge ' + statusClass(r.status) + '">' + statusLabel(r.status) + '</span></div>' +
        (r.status === 'pending'
          ? '<div class="adm-actions"><button class="prod-btn sm" data-approve-ver="' + r.verification_id + '">Onayla</button>' +
            '<button class="prod-btn ghost sm" data-reject-ver="' + r.verification_id + '">Reddet</button></div>'
          : '') +
        '</div>';
    }).join('');
  }

  function listResidents() {
    if (!state.residents.length) return '<div class="adm-empty"><b>Sakin kaydı yok</b>Kayıtlı sakinler burada görünecek.</div>';
    return state.residents.map(function (r) {
      return '<div class="adm-card"><div class="adm-card-top"><div>' +
        '<h3>' + esc(publicName(r.display_name)) + '</h3>' +
        '<div class="adm-meta">' + esc(r.user_no) + ' · ' + esc(r.hood_name || 'Mahalle seçilmedi') + ' · ' +
          esc(r.role === 'admin' ? 'Platform yöneticisi' : r.role === 'sakin' ? 'Sakin' : r.role) + ' · ' + fmtDate(r.created_at) + '</div>' +
        '</div><span class="adm-badge ' + (r.verified ? 'active' : 'pending') + '">' + (r.verified ? 'Onaylı sakin' : 'Sakin') + '</span></div></div>';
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
    state.loading = true; render();
    await loadAll(); state.loading = false; render();
  }
  async function reviewInstitution(id, approved) {
    var note = approved ? '' : (window.prompt('Red gerekçesi (isteğe bağlı):', '') || '');
    await api('/rest/v1/rpc/review_institution', {
      method: 'POST',
      body: JSON.stringify({ p_institution_id: id, p_approved: approved, p_note: note })
    });
    state.loading = true; render();
    await loadAll(); state.loading = false; render();
  }

  async function reviewVerification(id, approved) {
    var note = approved ? '' : (window.prompt('Red gerekçesi (isteğe bağlı):', '') || '');
    await api('/rest/v1/rpc/review_resident_verification', {
      method: 'POST',
      body: JSON.stringify({ p_verification_id: id, p_approved: approved, p_note: note })
    });
    state.loading = true; render();
    await loadAll(); state.loading = false; render();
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
