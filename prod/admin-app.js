/* Mahallemiz Yönetim — uygulama kabuğu: menü, yönlendirme, açılış, arama paleti, yenileme.
   Yükleme sırası: config.js → admin-core.js → admin-ui.js → admin-views-*.js → admin-app.js */
(function () {
  'use strict';
  var MHA = window.MHA, U = MHA.u, S = MHA.state, UI = MHA.ui, esc = U.esc;
  var ROOT = document.getElementById('admin-root');
  var APP = MHA.app = {};

  function $(id) { return document.getElementById(id); }
  function view() { return MHA.views[S.view] || MHA.views.overview; }

  /* ── Yönlendirme (#/gorunum) ───────────────────── */
  function parseHash() {
    var h = String(location.hash || '').replace(/^#\/?/, '').split(/[?&]/)[0];
    return MHA.views[h] ? h : 'overview';
  }
  APP.go = function (id) {
    if (!MHA.views[id]) id = 'overview';
    UI.closeAll();
    var h = '#/' + id;
    if (location.hash === h) enter(id); else location.hash = h;
  };
  window.addEventListener('hashchange', function () { if (S.profile && S.profile.role === 'admin') enter(parseHash()); });

  /* ── Açılış ekranları ──────────────────────────── */
  var MARK = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 10.5 12 3l9 7.5V21a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z"/></svg>';
  function gate(title, text, kind) {
    ROOT.innerHTML = '<div class="adm-gate"><span class="adm-brand-mark">' + MARK + '</span><h1>' + esc(title) + '</h1><p>' + esc(text) + '</p>' +
      (kind === 'login' ? '<a class="adm-btn" href="/?giris=1">Yönetici girişi yap</a><p class="adm-note" style="margin-top:12px">Giriş yaptıktan sonra bu sayfaya dön.</p>'
        : kind === 'error' ? '<button type="button" class="adm-btn" data-act="reload-page">Yeniden dene</button> <a class="adm-btn ghost" href="/">Ana sayfa</a>'
        : '<a class="adm-btn ghost" href="/">Ana sayfaya dön</a>') + '</div>';
  }
  MHA.act('reload-page', function () { location.reload(); });

  function userIdFromToken(token) {
    try { var b = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'); while (b.length % 4) b += '='; return JSON.parse(atob(b)).sub || null; } catch (e) { return null; }
  }

  async function boot() {
    ROOT.innerHTML = '<div class="adm-boot">Yönetim yükleniyor…</div>';
    try {
      if (!(await MHA.ensureSession())) { gate('Yönetici girişi', 'Yönetim sayfasını görmek için platform yöneticisi hesabıyla giriş yapmalısın.', 'login'); return; }
      var uid = S.session.user_id || userIdFromToken(S.session.access_token);
      var rows = await MHA.api('/rest/v1/profiles?select=id,display_name,user_no,role&id=eq.' + encodeURIComponent(uid || ''));
      if (!rows || !rows.length) throw new Error('Profil bulunamadı.');
      S.profile = rows[0];
      if (S.profile.role !== 'admin') { gate('Yönetim erişimi yok', 'Bu sayfa yalnızca platform yöneticileri içindir.', 'denied'); return; }
      shell();
      var loads = MHA.core.map(function (k) { return MHA.load([k]).then(soft); });
      enter(parseHash());
      await Promise.all(loads);
      S.loadedAt = Date.now();
      APP.refresh();
      APP.checkHealth();
    } catch (e) {
      gate('Yönetim yüklenemedi', (e && e.message) || 'Bilinmeyen hata', 'error');
    }
  }
  var soft = U.debounce(function () { if (S.profile) APP.refresh(); }, 90);

  /* ── Kabuk ─────────────────────────────────────── */
  function shell() {
    ROOT.innerHTML = '<div class="adm-app" id="adm-app"><aside class="adm-side" id="adm-side" aria-label="Yönetim menüsü"></aside><div class="adm-scrim" data-act="menu"></div>' +
      '<div class="adm-main"><header class="adm-top"><button type="button" class="adm-btn ghost icon adm-menu" data-act="menu" aria-label="Menüyü aç">' + UI.icon('menu', 20) + '</button>' +
      '<button type="button" class="adm-cmdk" data-act="palette">' + UI.icon('search', 18) + '<span>Üye, işletme, kurum veya sayfa ara…</span><kbd>Ctrl K</kbd></button><div class="adm-topr" id="adm-topr"></div></header>' +
      '<main class="adm-view" id="adm-view" tabindex="-1"></main></div></div>';
  }
  MHA.act('menu', function () { var a = $('adm-app'); if (a) a.classList.toggle('nav-open'); });
  MHA.act('palette', function () { UI.palette(); });
  MHA.act('logout', async function () {
    var c = await UI.confirm({ title: 'Çıkış yapılsın mı?', body: 'Yönetim oturumu ana siteyle ortaktır; çıkış yapınca ana sitedeki oturum da kapanır.', ok: 'Çıkış yap' });
    if (!c.ok) return;
    MHA.session.clear(); location.href = '/';
  });

  function infoCount(id) {
    var D = S.data;
    return { profiles: (D.profiles || []).length, posts: (D.posts || []).length, business: (D.businesses || []).length, institutions: (D.institutions || []).length }[id];
  }
  function renderSide() {
    var side = $('adm-side'); if (!side) return;
    var pend = {}; MHA.queues().forEach(function (q) { pend[q.view] = (pend[q.view] || 0) + q.count; });
    var nav = MHA.groups.map(function (g) {
      var items = MHA.order.filter(function (id) { return MHA.views[id].group === g.id; });
      if (!items.length) return '';
      return '<div class="adm-navgroup"><div class="adm-navlabel">' + esc(g.label) + '</div>' + items.map(function (id) {
        var v = MHA.views[id], p = pend[id], n = infoCount(id);
        return '<button type="button" class="adm-navitem' + (S.view === id ? ' on' : '') + '" data-act="go" data-view="' + id + '"' + (S.view === id ? ' aria-current="page"' : '') + '>' + UI.icon(v.icon, 18) + '<span>' + esc(v.title) + '</span>' +
          (p ? '<b class="p" title="' + p + ' bekleyen">' + p + '</b>' : n ? '<em class="n" style="font-style:normal">' + U.nf(n) + '</em>' : '') + '</button>';
      }).join('') + '</div>';
    }).join('');
    var p = S.profile || {};
    side.innerHTML = '<a class="adm-brand" href="#/overview"><span class="adm-brand-mark">' + MARK + '</span><div><b>Mahallemiz</b><small>Yönetim paneli</small></div></a>' +
      '<div class="adm-me"><span class="adm-me-av">' + esc(U.initials(p.display_name)) + '</span><div><b>' + esc(p.display_name || 'Yönetici') + '</b><small>' + esc(p.user_no || '') + ' · Yönetici</small></div></div>' +
      '<nav class="adm-nav" aria-label="Bölümler">' + nav + '</nav>' +
      '<div class="adm-sidefoot"><a href="/">Siteye dön</a> · <button type="button" data-act="logout" style="border:0;background:none;padding:0;color:#CDE3D3;font-weight:700">Çıkış yap</button><br>Ctrl+K ile her şeyi ara</div>';
  }
  function renderTop() {
    var t = $('adm-topr'); if (!t) return;
    var bad = MHA.core.filter(function (k) { var s = S.status[k]; return s && (s.state === 'error' || s.state === 'missing'); }).length;
    t.innerHTML = '<span class="adm-fresh' + (bad ? ' is-bad' : '') + '" title="' + (bad ? bad + ' veri kaynağı yüklenemedi' : 'Veriler güncel') + '"><i></i><span>' + (S.loadedAt ? 'Güncellendi ' + esc(U.time(S.loadedAt)) : 'Yükleniyor…') + '</span></span>' +
      '<button type="button" class="adm-btn ghost sm" data-act="reload-all">' + UI.icon('refresh', 16) + '<span class="hide-s">Yenile</span></button>';
  }

  /* ── Görünüm ───────────────────────────────────── */
  function failedCore() {
    return MHA.core.filter(function (k) { var s = S.status[k]; return s && (s.state === 'error' || s.state === 'missing'); });
  }
  function stateBox(def, st, needs) {
    var bad = needs.filter(function (k) { var s = S.status[k]; return s && s.state === st; });
    if (st === 'missing') {
      return UI.empty('Kurulum bekliyor', '<p>Bu ekranın veritabanı fonksiyonu (' + bad.map(function (k) { return '<code>' + esc(MHA.resources[k].rpc) + '</code>'; }).join(', ') + ') henüz kurulu değil.</p>' +
        '<p style="margin-top:6px"><code>marketing/admin-panel-v2.sql</code> dosyasını Supabase SQL düzenleyicisinde çalıştırdıktan sonra sayfayı yenile.</p>', 'is-setup');
    }
    return UI.empty('Veriler yüklenemedi', '<p>' + esc((S.status[bad[0]] || {}).error || 'Bilinmeyen hata') + '</p><div style="margin-top:12px">' + UI.btn('Yeniden dene', 'retry', null, { sm: false, icon: 'refresh' }) + '</div>', 'is-error');
  }
  MHA.act('retry', async function (el) {
    var def = view(), keys = (def.needs || MHA.core).concat(def.lazy || [], def.optional || []);
    await MHA.run(el, function () { return MHA.load(keys, { force: true }); });
    S.loadedAt = Date.now(); APP.refresh();
  });

  APP.body = function () {
    var root = $('adm-view'); if (!root) return;
    var def = view(), needs = def.needs || MHA.core;
    var st = MHA.ready(needs);
    if (!def.needs && st !== 'loading') st = 'ok';
    var content = '', actions = '';
    if (st === 'loading') content = UI.skeleton(5);
    else if (st === 'missing' || st === 'error') content = stateBox(def, st, needs);
    else {
      try { var out = def.render() || {}; content = out.html || ''; actions = out.actions || ''; }
      catch (e) {
        if (window.console) console.error('[admin] ' + def.id, e);
        content = UI.empty('Bu ekran görüntülenemedi', '<p>' + esc((e && e.message) || 'Bilinmeyen hata') + '</p><div style="margin-top:12px">' + UI.btn('Yeniden dene', 'retry', null, { sm: false, icon: 'refresh' }) + '</div>', 'is-error');
      }
    }
    var failed = failedCore();
    var banner = failed.length && def.needs === undefined || (failed.length && st === 'ok') ? '<div class="adm-empty is-error" style="margin-bottom:14px;padding:12px 16px;text-align:left"><b style="display:inline">Bazı veriler yüklenemedi.</b> ' + esc(failed.map(function (k) { return k; }).join(', ')) + ' ' + UI.btn('Yeniden dene', 'reload-all', null, { tone: 'ghost' }) + '</div>' : '';
    var ae = document.activeElement, keep = ae && ae.id === 'adm-q' ? { s: ae.selectionStart, e: ae.selectionEnd } : null;
    var y = window.scrollY;
    root.innerHTML = '<div class="adm-pagehead"><div><div class="adm-crumb">' + esc(def.eyebrow || '') + '</div><h1>' + esc(def.title) + '</h1><p>' + esc(def.desc || '') + '</p></div><div class="adm-pageactions">' + actions + '</div></div>' + banner + content;
    if (keep) { var q = $('adm-q'); if (q) { q.focus(); try { q.setSelectionRange(keep.s, keep.e); } catch (e) { /* bazı tarayıcılarda type=search desteklemez */ } } }
    if (y) window.scrollTo(0, y);
  };
  APP.refresh = function () { renderSide(); renderTop(); APP.body(); setTitle(); };

  function setTitle() {
    var n = MHA.pendingTotal();
    document.title = (n ? '(' + n + ') ' : '') + view().title + ' · Yönetim · Mahallemiz';
  }
  function enter(id) {
    if (!MHA.views[id]) id = 'overview';
    S.view = id;
    var def = MHA.views[id], a = $('adm-app');
    if (a) a.classList.remove('nav-open');
    var todo = (def.lazy || []).concat(def.optional || []).filter(function (k) { return !(S.status[k] && S.status[k].state === 'ok'); });
    if (todo.length) MHA.load(todo).then(function () { if (S.view === id) { renderSide(); APP.body(); } });
    renderSide(); renderTop(); setTitle();
    var y = window.scrollY; window.scrollTo(0, 0); APP.body(); if (!y) window.scrollTo(0, 0);
    var main = $('adm-view'); if (main) { try { main.focus({ preventScroll: true }); } catch (e) { /* eski tarayıcı */ } }
  }

  /* ── Yenileme ──────────────────────────────────── */
  MHA.act('reload-all', async function (el) {
    var keys = MHA.core.slice();
    Object.keys(S.status).forEach(function (k) { if (keys.indexOf(k) < 0 && S.status[k] && S.status[k].state !== 'missing') keys.push(k); });
    await MHA.run(el, function () { return MHA.load(keys, { force: true }); });
    S.loadedAt = Date.now(); APP.refresh(); APP.checkHealth();
  });
  function silentReload() {
    if (document.hidden || document.body.classList.contains('adm-lock')) return;
    var ae = document.activeElement;
    if (ae && /^(INPUT|TEXTAREA|SELECT)$/.test(ae.tagName) && ae.id !== 'adm-q') return;
    var keys = MHA.core.slice();
    Object.keys(S.status).forEach(function (k) { if (keys.indexOf(k) < 0 && S.status[k] && S.status[k].state === 'ok') keys.push(k); });
    MHA.load(keys, { force: true }).then(function () { S.loadedAt = Date.now(); APP.refresh(); });
  }
  setInterval(function () { if (S.profile && S.loadedAt && Date.now() - S.loadedAt > 4 * 60 * 1000) silentReload(); }, 60 * 1000);
  document.addEventListener('visibilitychange', function () { if (!document.hidden && S.profile && S.loadedAt && Date.now() - S.loadedAt > 10 * 60 * 1000) silentReload(); });

  APP.checkHealth = async function () {
    var t0 = performance.now();
    try {
      var r = await fetch('/api/health', { cache: 'no-store' });
      var j = await r.json().catch(function () { return {}; });
      S.health = { ok: r.ok && j.ok !== false, ms: Math.round(performance.now() - t0) };
    } catch (e) { S.health = { ok: false, ms: null }; }
    if (S.view === 'overview') APP.body();
  };

  /* ── Arama kutusu (sayfa içi) ──────────────────── */
  var applySearch = U.debounce(function () { APP.body(); }, 120);
  document.addEventListener('input', function (e) {
    var t = e.target;
    if (t && t.id === 'adm-q') { S.q[S.view] = t.value; UI.resetPages(); applySearch(); }
  });

  /* ── Komut paleti verisi ───────────────────────── */
  MHA.act('go-q', function (el) {
    var ds = el.dataset || {};
    if (ds.q != null) S.q[ds.view] = ds.q;
    if (ds.f) { var p = String(ds.f).split(':'); S.ui['f:' + p[0]] = p[1]; UI.resetPages(); }
    APP.go(ds.view);
  });
  APP.searchIndex = function () {
    var D = S.data, items = [];
    function lc(a) { return U.lc(a.join(' ')); }
    MHA.order.forEach(function (id) {
      var v = MHA.views[id];
      items.push({ type: 'page', title: v.title, sub: v.desc, hay: lc([v.title, v.eyebrow, v.desc]), act: 'go', data: { view: id }, icon: v.icon });
    });
    (D.profiles || []).forEach(function (p) {
      items.push({ type: 'profile', title: U.publicName(p.display_name), sub: [p.user_no, p.email, p.hood_name].filter(Boolean).join(' · '), hay: lc([p.display_name, p.user_no, p.email, p.hood_name]), act: 'open-profile', data: { id: p.profile_id } });
    });
    (D.businesses || []).forEach(function (b) {
      items.push({ type: 'business', title: b.name, sub: MHA.statusLabel(b.status) + ' · ' + U.publicName(b.owner_display) + (b.hood_name ? ' · ' + b.hood_name : ''), hay: lc([b.name, b.kind, b.owner_display, b.owner_no, b.hood_name]), act: 'go-q', data: { view: 'business', q: b.name, f: 'bizTab:all' } });
    });
    (D.institutions || []).forEach(function (i) {
      items.push({ type: 'institution', title: i.name, sub: MHA.statusLabel(i.status) + ' · ' + [i.il, i.ilce].filter(Boolean).join(' / '), hay: lc([i.name, i.il, i.ilce, i.owner_display, i.owner_no]), act: 'go-q', data: { view: 'institutions', q: i.name, f: 'instSt:all' } });
    });
    (D.posts || []).slice(0, 400).forEach(function (p) {
      var snippet = String(p.body || '').replace(/\s+/g, ' ').trim();
      items.push({ type: 'post', title: snippet.slice(0, 70) || 'Gönderi', sub: U.publicName(p.author_display) + ' · ' + U.dateTime(p.created_at), hay: lc([p.body, p.author_display, p.author_no]), act: 'go-q', data: { view: 'posts', q: snippet.slice(0, 40), f: 'post:all' } });
    });
    return items;
  };
  document.addEventListener('keydown', function (e) {
    if (!S.profile || S.profile.role !== 'admin') return;
    if ((e.ctrlKey || e.metaKey) && String(e.key).toLowerCase() === 'k') { e.preventDefault(); UI.palette(); return; }
    var t = e.target, typing = t && (/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.isContentEditable);
    if (e.key === '/' && !typing && !e.ctrlKey && !e.metaKey && !e.altKey) { e.preventDefault(); UI.palette(); }
  });

  boot();
})();
