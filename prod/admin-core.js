/* Mahallemiz Yönetim — çekirdek: durum, oturum, API, veri kaynakları, yardımcılar.
   Diğer dosyalar window.MHA üzerine eklenir (admin-ui.js, admin-views-*.js, admin-app.js). */
(function () {
  'use strict';

  var CFG = window.MH_CONFIG || {};
  var SESSION_KEY = 'mh.prod.session.v1';
  var BASE = String(CFG.supabaseUrl || '').replace(/\/$/, '');

  var MHA = window.MHA = {
    cfg: CFG,
    views: {}, order: [], actions: {}, resources: {},
    groups: [
      { id: 'genel', label: 'Genel' },
      { id: 'topluluk', label: 'Topluluk' },
      { id: 'kurumlar', label: 'Kurumlar' },
      { id: 'guven', label: 'Güven ve destek' },
      { id: 'sistem', label: 'Sistem' }
    ],
    state: { session: null, profile: null, data: {}, status: {}, pending: {}, q: {}, ui: {}, view: 'overview', loadedAt: null, rpcMs: null, health: null }
  };
  var S = MHA.state;
  var U = MHA.u = {};

  /* ── Yardımcılar ───────────────────────────────── */
  U.esc = function (v) {
    return String(v == null ? '' : v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  };
  U.num = function (v) { var n = Number(v); return isFinite(n) ? n : 0; };
  U.nf = function (v) { return U.num(v).toLocaleString('tr-TR'); };
  U.lc = function (v) { return String(v == null ? '' : v).toLocaleLowerCase('tr'); };
  U.match = function (q, parts) {
    q = U.lc(q).trim();
    if (!q) return true;
    return U.lc(parts.join(' ')).indexOf(q) >= 0;
  };
  U.publicName = function (name) {
    var n = String(name == null ? '' : name).trim().replace(/\s+/g, ' ');
    if (!n) return 'Komşu';
    var parts = n.split(' ');
    if (parts.length === 1) return parts[0];
    return parts[0] + ' ' + parts[parts.length - 1].replace(/\./g, '').charAt(0).toLocaleUpperCase('tr') + '.';
  };
  U.initials = function (name) {
    return String(name || '?').trim().split(/\s+/).slice(0, 2).map(function (x) { return x.charAt(0); }).join('').toLocaleUpperCase('tr') || '?';
  };
  function toDate(v) { var d = new Date(v); return isNaN(d.getTime()) ? null : d; }
  U.date = function (v) {
    var d = v && toDate(v); if (!d) return '—';
    return d.toLocaleDateString('tr-TR', { day: '2-digit', month: 'short', year: 'numeric' });
  };
  U.dateTime = function (v) {
    var d = v && toDate(v); if (!d) return '—';
    return d.toLocaleString('tr-TR', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  };
  U.time = function (v) {
    var d = v ? toDate(v) : new Date(); if (!d) return '—';
    return d.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
  };
  U.span = function (ms) {
    var s = Math.max(0, Math.round(ms / 1000));
    if (s < 60) return s + ' sn';
    var m = Math.round(s / 60); if (m < 60) return m + ' dk';
    var h = Math.round(m / 60); if (h < 48) return h + ' sa';
    return Math.round(h / 24) + ' gün';
  };
  U.ago = function (v) {
    var d = v && toDate(v); if (!d) return '—';
    var ms = Date.now() - d.getTime();
    if (ms < 60000) return 'az önce';
    if (ms < 30 * 86400000) return U.span(ms) + ' önce';
    return U.date(v);
  };
  U.ageMs = function (v) { var d = v && toDate(v); return d ? Date.now() - d.getTime() : 0; };
  U.median = function (arr) {
    var a = arr.filter(function (x) { return isFinite(x); }).sort(function (x, y) { return x - y; });
    if (!a.length) return null;
    var mid = Math.floor(a.length / 2);
    return a.length % 2 ? a[mid] : (a[mid - 1] + a[mid]) / 2;
  };
  U.debounce = function (fn, ms) {
    var t; return function () { var a = arguments, c = this; clearTimeout(t); t = setTimeout(function () { fn.apply(c, a); }, ms); };
  };
  U.csv = function (filename, rows) {
    var csv = rows.map(function (r) {
      return r.map(function (v) { return '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"'; }).join(';');
    }).join('\n');
    var blob = new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = filename;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
  };

  /* ── Oturum ────────────────────────────────────── */
  function decodeJwt(token) {
    try {
      var b = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
      while (b.length % 4) b += '=';
      return JSON.parse(decodeURIComponent(escape(atob(b))));
    } catch (e) { return {}; }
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
  MHA.session = {
    load: function () {
      try {
        var s = JSON.parse(localStorage.getItem(SESSION_KEY) || 'null');
        S.session = s && s.access_token ? s : null;
      } catch (e) { S.session = null; }
      return S.session;
    },
    save: function (s) { S.session = s; try { localStorage.setItem(SESSION_KEY, JSON.stringify(s)); } catch (e) {} },
    clear: function () { S.session = null; try { localStorage.removeItem(SESSION_KEY); } catch (e) {} }
  };
  MHA.refreshSession = async function () {
    var s = S.session;
    if (!s || !s.refresh_token) return false;
    try {
      var res = await fetch(BASE + '/auth/v1/token?grant_type=refresh_token', {
        method: 'POST',
        headers: { apikey: CFG.supabaseKey, 'Content-Type': 'application/json' },
        body: JSON.stringify({ refresh_token: s.refresh_token })
      });
      var data = await res.json();
      if (!res.ok || !data.access_token) return false;
      MHA.session.save(normalizeSession(data));
      return true;
    } catch (e) { return false; }
  };
  MHA.ensureSession = async function () {
    if (!MHA.session.load()) return false;
    if (S.session.expires_at && Date.now() / 1000 > S.session.expires_at - 45) {
      if (!(await MHA.refreshSession())) { MHA.session.clear(); return false; }
    }
    return true;
  };

  /* ── API ───────────────────────────────────────── */
  MHA.api = async function (path, options, retried) {
    var opts = Object.assign({}, options || {});
    var timeout = opts.timeout || 25000; delete opts.timeout;
    if (S.session && S.session.expires_at && Date.now() / 1000 > S.session.expires_at - 60 && !retried) await MHA.refreshSession();
    var headers = Object.assign({ apikey: CFG.supabaseKey, 'Content-Type': 'application/json' }, opts.headers || {});
    if (S.session && S.session.access_token) headers.Authorization = 'Bearer ' + S.session.access_token;
    var ctl = new AbortController();
    var timer = setTimeout(function () { ctl.abort(); }, timeout);
    var t0 = performance.now(), res, err;
    try {
      res = await fetch(BASE + path, Object.assign({}, opts, { headers: headers, signal: ctl.signal }));
    } catch (e) {
      clearTimeout(timer);
      err = new Error(e && e.name === 'AbortError' ? 'İstek zaman aşımına uğradı.' : 'Sunucuya ulaşılamadı. Bağlantını kontrol et.');
      err.network = true; throw err;
    }
    clearTimeout(timer);
    S.rpcMs = Math.round(performance.now() - t0);
    var text = await res.text(), data = null;
    try { data = text ? JSON.parse(text) : null; } catch (e) { data = text; }
    if (res.status === 401 && !retried && await MHA.refreshSession()) return MHA.api(path, options, true);
    if (!res.ok) {
      var msg = (data && (data.message || data.error_description || data.error || data.msg)) || ('HTTP ' + res.status);
      err = new Error(msg);
      err.status = res.status; err.code = data && data.code;
      err.missing = res.status === 404 || /PGRST202|Could not find the function/i.test(String(msg) + String(err.code || ''));
      throw err;
    }
    return data;
  };
  MHA.rpc = function (name, args, o) {
    return MHA.api('/rest/v1/rpc/' + name, Object.assign({ method: 'POST', body: JSON.stringify(args || {}) }, o || {}));
  };
  /* Sunucu fonksiyonları (Cloudflare Pages Functions) */
  MHA.fn = async function (path, body) {
    if (!S.session) throw new Error('Yönetici oturumu bulunamadı.');
    var res = await fetch(path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + S.session.access_token },
      body: JSON.stringify(body || {})
    });
    if (res.status === 204) return {};
    var data = await res.json().catch(function () { return {}; });
    if (!res.ok) throw new Error(data.error || ('HTTP ' + res.status));
    return data;
  };
  MHA.audit = function (action, target, meta) {
    MHA.rpc('admin_log_action', { p_action: action, p_target: target || null, p_meta: meta || {} }).catch(function () {});
  };

  /* ── Veri kaynakları ───────────────────────────── */
  var range = function () { return { p_days: S.ui.trafficRange || 7 }; };
  var defs = {
    profiles: ['admin_profiles'], posts: ['admin_posts'], businesses: ['admin_business_applications'],
    institutions: ['admin_institution_applications'], sites: ['admin_business_sites'],
    verifications: ['admin_resident_verifications'], recovery: ['admin_recovery_requests'],
    reports: ['admin_reports'], reviews: ['admin_moderation_reviews'], terms: ['admin_moderation_terms'],
    metrics: ['admin_product_metrics', { object: true }], daily: ['admin_daily_metrics', { args: { p_days: 14 } }],
    traffic: ['admin_traffic_stats', { object: true, args: range }], trafficUsers: ['admin_traffic_users', { args: range }],
    leads: ['admin_institution_leads'], audit: ['admin_audit_feed', { args: { p_limit: 300 } }],
    mail: ['admin_mail_overview', { object: true }], hoods: ['admin_hood_overview'], system: ['admin_system_overview', { object: true }]
  };
  Object.keys(defs).forEach(function (k) {
    MHA.resources[k] = Object.assign({ rpc: defs[k][0] }, defs[k][1] || {});
  });
  MHA.core = ['profiles', 'posts', 'businesses', 'institutions', 'sites', 'verifications', 'recovery', 'reports', 'reviews', 'terms', 'metrics', 'daily'];

  function loadOne(key, force) {
    var def = MHA.resources[key];
    if (!def) return Promise.resolve();
    if (S.pending[key]) return S.pending[key];
    var st = S.status[key];
    if (!force && st && st.state === 'ok') return Promise.resolve();
    S.status[key] = { state: 'loading' };
    var p = (async function () {
      try {
        var args = typeof def.args === 'function' ? def.args() : (def.args || {});
        var data = await MHA.rpc(def.rpc, args);
        S.data[key] = data == null ? (def.object ? null : []) : data;
        S.status[key] = { state: 'ok', at: Date.now() };
      } catch (e) {
        S.status[key] = { state: e.missing ? 'missing' : 'error', error: e.message, at: Date.now() };
        if (!(key in S.data)) S.data[key] = def.object ? null : [];
      } finally { delete S.pending[key]; }
    })();
    S.pending[key] = p;
    return p;
  }
  MHA.load = function (keys, opts) {
    var force = !!(opts && opts.force);
    return Promise.all([].concat(keys).map(function (k) { return loadOne(k, force); }));
  };
  MHA.ready = function (keys) {
    /* 'ok' | 'loading' | 'missing' | 'error' — birden çok kaynağın en kötü durumu */
    var worst = 'ok';
    [].concat(keys || []).forEach(function (k) {
      var st = (S.status[k] && S.status[k].state) || 'loading';
      if (st === 'error' || st === 'missing') worst = st;
      else if (st === 'loading' && worst === 'ok') worst = 'loading';
    });
    return worst;
  };
  MHA.d = function (key) { return S.data[key] || (MHA.resources[key] && MHA.resources[key].object ? {} : []); };

  /* ── Eylem kayıt defteri (tek tıklama dinleyicisi) ─ */
  MHA.act = function (name, fn) { MHA.actions[name] = fn; };
  document.addEventListener('click', function (e) {
    var el = e.target && e.target.closest ? e.target.closest('[data-act]') : null;
    if (!el || el.disabled) return;
    var fn = MHA.actions[el.getAttribute('data-act')];
    if (!fn) return;
    e.preventDefault();
    fn(el, e);
  });
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Enter') return;
    var el = e.target;
    if (el && el.matches && el.matches('tr[data-act][tabindex]')) { e.preventDefault(); el.click(); }
  });
  /* Düğmeyi meşgul yapıp işlemi çalıştırır; hata olursa bildirim gösterir. { ok, value } döner. */
  MHA.run = async function (el, fn, okMsg) {
    if (el && el.disabled) return { ok: false };
    if (el) { el.disabled = true; if (el.classList) el.classList.add('is-busy'); }
    try {
      var value = await fn();
      if (okMsg) MHA.ui.toast(okMsg, 'ok');
      return { ok: true, value: value };
    } catch (e) {
      MHA.ui.toast((e && e.message) || 'İşlem tamamlanamadı.', 'bad');
      return { ok: false, error: e };
    } finally {
      if (el) { el.disabled = false; if (el.classList) el.classList.remove('is-busy'); }
    }
  };

  /* ── Görünüm kaydı ve ortak hesaplar ───────────── */
  MHA.view = function (def) { MHA.views[def.id] = def; MHA.order.push(def.id); };

  /* Bekleyen iş kuyrukları: sayı + en eski kaydın yaşı */
  MHA.queues = function () {
    var d = S.data;
    function q(id, view, label, rows, dateKey, slaDays) {
      var oldest = rows.reduce(function (m, r) { var a = U.ageMs(r[dateKey]); return a > m ? a : m; }, 0);
      return { id: id, view: view, label: label, count: rows.length, oldest: oldest, late: rows.length > 0 && oldest > slaDays * 86400000 };
    }
    var leadsOk = S.status.leads && S.status.leads.state === 'ok';
    var leadRows = leadsOk ? (d.leads || []).filter(function (x) { return x.status === 'new'; }) : [];
    var out = [
      q('business', 'business', 'İşletme başvuruları', (d.businesses || []).filter(function (x) { return x.status === 'pending'; }), 'applied_at', 3),
      q('institution', 'institutions', 'Kurum başvuruları', (d.institutions || []).filter(function (x) { return x.status === 'pending'; }), 'applied_at', 3),
      q('verification', 'verification', 'Sakin doğrulamaları', (d.verifications || []).filter(function (x) { return x.status === 'pending'; }), 'applied_at', 2),
      q('reports', 'moderation', 'Açık şikâyetler', (d.reports || []).filter(function (x) { return x.status === 'open' || x.status === 'reviewing'; }), 'created_at', 1),
      q('reviews', 'moderation', 'Otomatik engellenen içerik', d.reviews || [], 'created_at', 1),
      q('recovery', 'recovery', 'Hesap kurtarma talepleri', (d.recovery || []).filter(function (x) { return x.status === 'new' || x.status === 'reviewing'; }), 'created_at', 1),
      q('leads', 'leads', 'Kurumsal talepler', leadRows, 'created_at', 3)
    ];
    if (!leadsOk) out[out.length - 1].count = U.num(d.metrics && d.metrics.institution_leads_new);
    return out;
  };
  MHA.pendingTotal = function () {
    return MHA.queues().reduce(function (n, x) { return n + x.count; }, 0);
  };

  /* Mahalle kapsamı: RPC varsa onu, yoksa profillerden hesapla */
  MHA.hoodRows = function () {
    if (S.status.hoods && S.status.hoods.state === 'ok') return { full: true, rows: S.data.hoods || [] };
    var by = {};
    (S.data.profiles || []).forEach(function (p) {
      if (!p.hood_name) return;
      var h = by[p.hood_name] || (by[p.hood_name] = { name: p.hood_name, members: 0, verified: 0 });
      h.members++; if (p.verified) h.verified++;
    });
    return { full: false, rows: Object.keys(by).map(function (k) { return by[k]; }).sort(function (a, b) { return b.members - a.members; }) };
  };

  /* Yönetici panelinde gösterilen etiketler */
  MHA.labels = {
    status: { pending: 'İnceleniyor', active: 'Onaylı', suspended: 'Askıda', closed: 'Reddedildi', approved: 'Onaylı', rejected: 'Reddedildi' },
    tone: { pending: 'warn', active: 'ok', approved: 'ok', suspended: 'violet', closed: 'bad', rejected: 'bad', published: 'ok', hidden: 'warn', removed: 'bad' },
    category: { etkinlik: 'Etkinlik', kayip: 'Kayıp', soru: 'Soru', duyuru: 'Duyuru', sohbet: 'Sohbet' },
    scope: { ilce: 'İlçe', il: 'İl', mahalle: 'Mahalle' }
  };
  MHA.statusLabel = function (s) { return MHA.labels.status[s] || s || '—'; };
  MHA.statusTone = function (s) { return MHA.labels.tone[s] || 'info'; };
})();
