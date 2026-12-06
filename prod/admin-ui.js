/* Mahallemiz Yönetim — arayüz parçaları: simgeler, tablo, grafik, bildirim, pencere, onay, arama paleti. */
(function () {
  'use strict';
  var MHA = window.MHA, U = MHA.u, S = MHA.state, esc = U.esc;
  var UI = MHA.ui = {};

  /* ── Simgeler (24x24 çizgi) ───────────────────── */
  var ICONS = {
    home: 'M3 10.5 12 3l9 7.5V21a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z',
    chart: 'M3 3v18h18M8 16v-4M13 16V8M18 16v-7',
    map: 'M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0zM12 13a3 3 0 1 0 0-6 3 3 0 0 0 0 6',
    users: 'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75',
    message: 'M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z',
    store: 'M3 9l1-5h16l1 5M3 9v11h18V9M3 9a3 3 0 0 0 6 0 3 3 0 0 0 6 0 3 3 0 0 0 6 0M9 20v-6h6v6',
    landmark: 'M3 21h18M5 21V10M9 21V10M15 21V10M19 21V10M2 10l10-7 10 7',
    inbox: 'M22 12h-6l-2 3h-4l-2-3H2M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z',
    shield: 'M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z',
    verified: 'M22 11.08V12a10 10 0 1 1-5.93-9.14M22 4 12 14.01l-3-3',
    lifebuoy: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4.93 4.93l4.24 4.24M14.83 14.83l4.24 4.24M14.83 9.17l4.24-4.24M4.93 19.07l4.24-4.24',
    scroll: 'M8 21h12a2 2 0 0 0 2-2v-2H10v2a2 2 0 1 1-4 0V5a2 2 0 1 0-4 0v3h4M19 17V5a2 2 0 0 0-2-2H4',
    mail: 'M4 4h16a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zM22 6l-10 7L2 6',
    pulse: 'M22 12h-4l-3 9L9 3l-3 9H2',
    search: 'M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM21 21l-4.35-4.35',
    refresh: 'M3 12a9 9 0 0 1 15-6.7L21 8M21 3v5h-5M21 12a9 9 0 0 1-15 6.7L3 16M3 21v-5h5',
    download: 'M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3',
    x: 'M18 6 6 18M6 6l12 12',
    menu: 'M3 6h18M3 12h18M3 18h18',
    external: 'M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6M15 3h6v6M10 14 21 3',
    logout: 'M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9',
    alert: 'M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0zM12 9v4M12 17h.01',
    check: 'M20 6 9 17l-5-5',
    db: 'M12 8c4.97 0 9-1.34 9-3s-4.03-3-9-3-9 1.34-9 3 4.03 3 9 3zM3 5v14c0 1.66 4.03 3 9 3s9-1.34 9-3V5M3 12c0 1.66 4.03 3 9 3s9-1.34 9-3',
    dot: 'M12 12h.01'
  };
  UI.icon = function (name, size) {
    size = size || 18;
    return '<svg class="adm-ic" width="' + size + '" height="' + size + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + (ICONS[name] || ICONS.dot) + '"/></svg>';
  };

  /* ── Küçük HTML üreticileri ───────────────────── */
  UI.attrs = function (data) {
    var out = '';
    Object.keys(data || {}).forEach(function (k) {
      if (data[k] == null) return;
      out += ' data-' + k.replace(/[A-Z]/g, function (c) { return '-' + c.toLowerCase(); }) + '="' + esc(data[k]) + '"';
    });
    return out;
  };
  UI.badge = function (text, tone) { return '<span class="adm-badge t-' + (tone || 'info') + '">' + esc(text) + '</span>'; };
  UI.statusBadge = function (s) { return UI.badge(MHA.statusLabel(s), MHA.statusTone(s)); };
  /* UI.btn('Onayla', 'biz-approve', { id: 1 }, { tone: 'ghost danger', sm: true, icon: 'check' }) */
  UI.btn = function (label, act, data, o) {
    o = o || {};
    return '<button type="button" class="adm-btn' + (o.tone ? ' ' + o.tone : '') + (o.sm === false ? '' : ' sm') + (o.iconOnly ? ' icon' : '') + '" data-act="' + act + '"' + UI.attrs(data) +
      (o.title || o.iconOnly ? ' aria-label="' + esc(o.title || label) + '" title="' + esc(o.title || label) + '"' : '') + '>' +
      (o.icon ? UI.icon(o.icon, 16) : '') + (o.iconOnly ? '' : esc(label)) + '</button>';
  };
  UI.kpi = function (o) {
    var inner = '<span>' + esc(o.label) + '</span><b>' + esc(o.value) + '</b>' + (o.sub ? '<small>' + esc(o.sub) + '</small>' : '');
    return o.act ? '<button type="button" class="adm-kpi t-' + (o.tone || 'neutral') + '" data-act="' + o.act + '"' + UI.attrs(o.data) + '>' + inner + '</button>'
      : '<div class="adm-kpi t-' + (o.tone || 'neutral') + '">' + inner + '</div>';
  };
  UI.panel = function (o) {
    return '<section class="adm-panel' + (o.cls ? ' ' + o.cls : '') + '"><div class="adm-panelhead"><div>' + (o.eyebrow ? '<div class="adm-eyebrow">' + esc(o.eyebrow) + '</div>' : '') +
      '<h3>' + esc(o.title) + '</h3></div>' + (o.right || '') + '</div>' + o.body + '</section>';
  };
  UI.empty = function (title, text, cls) { return '<div class="adm-empty' + (cls ? ' ' + cls : '') + '"><b>' + esc(title) + '</b>' + (text || '') + '</div>'; };
  UI.skeleton = function (n) { var s = ''; for (var i = 0; i < (n || 4); i++) s += '<i></i>'; return '<div class="adm-skel" aria-busy="true" aria-label="Yükleniyor">' + s + '</div>'; };
  UI.kv = function (label, value) { return '<div class="adm-kv"><span>' + esc(label) + '</span><b>' + value + '</b></div>'; };
  UI.person = function (name, no, sub) {
    return '<div class="adm-cell"><span class="adm-av">' + esc(U.initials(name)) + '</span><div><b>' + esc(U.publicName(name)) + '</b><small>' + esc(no || '') + (sub ? ' · ' + esc(sub) : '') + '</small></div></div>';
  };

  /* ── Süzgeç / sekme / arama ───────────────────── */
  UI.f = function (id, def) { var v = S.ui['f:' + id]; return v == null ? def : v; };
  UI.setF = function (id, v) { S.ui['f:' + id] = v; UI.resetPages(); };
  UI.resetPages = function () { Object.keys(S.ui).forEach(function (k) { if (k.indexOf('t:') === 0) S.ui[k].page = 0; }); };
  UI.chips = function (id, items, def) {
    var cur = UI.f(id, def);
    return '<div class="adm-chips" role="group">' + items.map(function (it) {
      return '<button type="button" class="adm-chip' + (cur === it.v ? ' on' : '') + '" data-act="chip" data-f="' + id + '" data-v="' + esc(it.v) + '" aria-pressed="' + (cur === it.v) + '">' + esc(it.label) + (it.n != null ? ' <b>' + it.n + '</b>' : '') + '</button>';
    }).join('') + '</div>';
  };
  UI.seg = function (id, items, def) {
    var cur = UI.f(id, def);
    return '<div class="adm-seg" role="tablist">' + items.map(function (it) {
      return '<button type="button" role="tab" class="' + (cur === it.v ? 'on' : '') + '" aria-selected="' + (cur === it.v) + '" data-act="chip" data-f="' + id + '" data-v="' + esc(it.v) + '">' + esc(it.label) + (it.n ? '<b>' + it.n + '</b>' : '') + '</button>';
    }).join('') + '</div>';
  };
  UI.q = function () { return S.q[S.view] || ''; };
  UI.search = function (placeholder) {
    return '<label class="adm-search">' + UI.icon('search', 17) + '<span class="sr-only">Ara</span><input type="search" id="adm-q" data-keep="1" autocomplete="off" placeholder="' + esc(placeholder || 'Ara…') + '" value="' + esc(UI.q()) + '"></label>';
  };
  MHA.act('chip', function (el) { UI.setF(el.dataset.f, el.dataset.v); MHA.app.body(); });

  /* ── Tablo (sıralama + sayfalama) ─────────────── */
  UI.table = function (o) {
    var key = 't:' + o.id;
    var st = S.ui[key] || (S.ui[key] = { sort: o.sort || null, dir: o.dir || -1, page: 0 });
    var rows = o.rows.slice();
    if (!rows.length) return UI.empty(o.emptyTitle || 'Kayıt bulunamadı', o.emptyText || '');
    var col = st.sort && o.cols.filter(function (c) { return c.k === st.sort; })[0];
    if (col && col.sort) {
      var gv = typeof col.sort === 'function' ? col.sort : function (r) { return r[col.k]; };
      rows.sort(function (a, b) {
        var x = gv(a), y = gv(b);
        if (x == null && y == null) return 0;
        if (x == null) return 1;
        if (y == null) return -1;
        if (typeof x === 'string' || typeof y === 'string') return String(x).localeCompare(String(y), 'tr') * st.dir;
        return (x - y) * st.dir;
      });
    }
    var size = o.pageSize || 25, pages = Math.max(1, Math.ceil(rows.length / size));
    if (st.page >= pages) st.page = pages - 1;
    var slice = rows.slice(st.page * size, st.page * size + size);
    var head = o.cols.map(function (c) {
      var on = st.sort === c.k;
      var inner = c.sort ? '<button type="button" class="adm-th' + (on ? ' on' : '') + '" data-act="tsort" data-t="' + o.id + '" data-k="' + c.k + '">' + esc(c.label) + (on ? (st.dir > 0 ? ' ↑' : ' ↓') : '') + '</button>' : esc(c.label);
      return '<th scope="col"' + (c.cls ? ' class="' + c.cls + '"' : '') + (on ? ' aria-sort="' + (st.dir > 0 ? 'ascending' : 'descending') + '"' : '') + '>' + inner + '</th>';
    }).join('');
    var body = slice.map(function (r) {
      return '<tr' + (o.row ? ' ' + o.row(r) : '') + '>' + o.cols.map(function (c) { return '<td' + (c.cls ? ' class="' + c.cls + '"' : '') + '>' + c.html(r) + '</td>'; }).join('') + '</tr>';
    }).join('');
    var pager = rows.length > size ? '<div class="adm-pager"><span>' + (st.page * size + 1) + '–' + Math.min(rows.length, st.page * size + size) + ' / ' + rows.length + '</span>' +
      '<button type="button" class="adm-btn ghost sm" data-act="tpage" data-t="' + o.id + '" data-d="-1"' + (st.page === 0 ? ' disabled' : '') + ' aria-label="Önceki sayfa">‹</button>' +
      '<button type="button" class="adm-btn ghost sm" data-act="tpage" data-t="' + o.id + '" data-d="1"' + (st.page >= pages - 1 ? ' disabled' : '') + ' aria-label="Sonraki sayfa">›</button></div>' : '';
    return '<div class="adm-tablewrap"><table class="adm-table"><thead><tr>' + head + '</tr></thead><tbody>' + body + '</tbody></table></div>' + pager;
  };
  MHA.act('tsort', function (el) {
    var st = S.ui['t:' + el.dataset.t];
    if (!st) return;
    if (st.sort === el.dataset.k) st.dir *= -1; else { st.sort = el.dataset.k; st.dir = 1; }
    st.page = 0; MHA.app.body();
  });
  MHA.act('tpage', function (el) {
    var st = S.ui['t:' + el.dataset.t];
    if (!st) return;
    st.page = Math.max(0, st.page + Number(el.dataset.d)); MHA.app.body();
  });

  /* ── Grafikler ────────────────────────────────── */
  /* o.rows: [{label, title, vals:[..]}], o.series: ['Gönderi', ...] */
  UI.bars = function (o) {
    var max = 1;
    o.rows.forEach(function (r) { r.vals.forEach(function (v) { if (v > max) max = v; }); });
    var cols = o.rows.map(function (r) {
      return '<div class="adm-bcol" title="' + esc(r.title || r.label) + '"><div class="adm-bstack">' + r.vals.map(function (v, i) {
        return '<i class="s' + i + '" style="height:' + Math.max(2, Math.round(v / max * 100)) + '%"></i>';
      }).join('') + '</div><span>' + esc(r.label) + '</span></div>';
    }).join('');
    return '<div class="adm-bars" role="img" aria-label="' + esc(o.alt || 'Grafik') + '">' + cols + '</div><div class="adm-legend">' + o.series.map(function (s, i) { return '<span><i class="s' + i + '"></i>' + esc(s) + '</span>'; }).join('') + '</div>';
  };
  UI.breakdown = function (items, key, labelFn, pct) {
    if (!items || !items.length) return '<div class="adm-meta">Veri yok.</div>';
    var total = items.reduce(function (n, x) { return n + U.num(x.count); }, 0) || 1;
    return '<div class="adm-bd">' + items.map(function (x) {
      var p = Math.round(U.num(x.count) / total * 100);
      return '<div><div class="adm-bdtop"><span>' + esc(labelFn ? labelFn(x[key]) : x[key]) + '</span><b>' + U.nf(x.count) + (pct ? '<small>' + p + '%</small>' : '') + '</b></div><div class="adm-bdbar"><i style="width:' + Math.max(1, p) + '%"></i></div></div>';
    }).join('') + '</div>';
  };

  /* ── Bildirim (toast) ─────────────────────────── */
  UI.toast = function (msg, tone, ms) {
    var box = document.getElementById('adm-toasts');
    if (!box) { box = document.createElement('div'); box.id = 'adm-toasts'; box.className = 'adm-toasts'; box.setAttribute('aria-live', 'polite'); document.body.appendChild(box); }
    var t = document.createElement('div');
    t.className = 'adm-toast t-' + (tone || 'info');
    t.setAttribute('role', tone === 'bad' ? 'alert' : 'status');
    t.innerHTML = '<span>' + esc(msg) + '</span><button type="button" aria-label="Kapat">×</button>';
    box.appendChild(t);
    function kill() { t.classList.add('out'); setTimeout(function () { t.remove(); }, 200); }
    t.querySelector('button').onclick = kill;
    setTimeout(kill, ms || (tone === 'bad' ? 8000 : 4000));
  };

  /* ── Pencere / çekmece ────────────────────────── */
  var stack = [];
  UI.open = function (html, o) {
    o = o || {};
    var wrap = document.createElement('div');
    wrap.className = 'adm-overlay' + (o.drawer ? ' is-drawer' : '') + (o.palette ? ' is-palette' : '');
    var cls = o.palette ? '' : 'adm-dialog' + (o.drawer ? ' adm-drawer' : '') + (o.wide ? ' wide' : '');
    wrap.innerHTML = '<div class="' + cls + '" role="dialog" aria-modal="true" aria-label="' + esc(o.label || '') + '" tabindex="-1">' + (o.palette ? '' : '<button type="button" class="adm-x" data-act="close" aria-label="Kapat">' + UI.icon('x', 18) + '</button>') + html + '</div>';
    var prev = document.activeElement;
    document.body.appendChild(wrap); document.body.classList.add('adm-lock');
    var h = {
      el: wrap, box: wrap.firstChild,
      set: function (inner) { h.box.innerHTML = (o.palette ? '' : '<button type="button" class="adm-x" data-act="close" aria-label="Kapat">' + UI.icon('x', 18) + '</button>') + inner; },
      close: function () {
        var i = stack.indexOf(h); if (i < 0) return;
        stack.splice(i, 1); wrap.remove();
        if (!stack.length) document.body.classList.remove('adm-lock');
        if (o.onClose) o.onClose();
        if (prev && prev.focus && prev.isConnected) { try { prev.focus(); } catch (e) {} }
      }
    };
    wrap.addEventListener('mousedown', function (e) { if (e.target === wrap) h.close(); });
    stack.push(h);
    var first = h.box.querySelector('[autofocus], input:not([type=hidden]), textarea, select');
    (first || h.box).focus();
    return h;
  };
  UI.closeAll = function () { stack.slice().forEach(function (h) { h.close(); }); };
  MHA.act('close', function (el) {
    var h = stack.filter(function (x) { return x.el.contains(el); })[0];
    if (h) h.close();
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && stack.length) { e.preventDefault(); stack[stack.length - 1].close(); }
  });

  /* ── Onay penceresi (confirm/prompt yerine) ───── */
  /* UI.confirm({ title, body, ok, tone, reason:{label,placeholder,required,value}, select:{label,options:[[v,l]],value}, typed:'MH-123' }) → { ok, reason, select } */
  UI.confirm = function (o) {
    return new Promise(function (resolve) {
      var done = false, fields = '';
      if (o.select) fields += '<div class="adm-field"><label for="cf-sel">' + esc(o.select.label) + '</label><select class="adm-select" id="cf-sel">' + o.select.options.map(function (op) { return '<option value="' + esc(op[0]) + '"' + (op[0] === o.select.value ? ' selected' : '') + '>' + esc(op[1]) + '</option>'; }).join('') + '</select></div>';
      if (o.reason) fields += '<div class="adm-field"><label for="cf-reason">' + esc(o.reason.label || 'Gerekçe') + (o.reason.required ? '' : ' (isteğe bağlı)') + '</label><textarea class="adm-textarea" id="cf-reason" maxlength="400" placeholder="' + esc(o.reason.placeholder || '') + '">' + esc(o.reason.value || '') + '</textarea></div>';
      if (o.typed) fields += '<div class="adm-field"><label for="cf-typed">Onaylamak için <b>' + esc(o.typed) + '</b> yaz</label><input class="adm-input" id="cf-typed" autocomplete="off"></div>';
      var h = UI.open('<form novalidate><h2>' + esc(o.title) + '</h2><div class="adm-meta" style="margin-top:8px;font-size:14px">' + (o.body || '') + '</div>' + fields + '<div class="adm-err" id="cf-err" role="alert"></div>' +
        '<div class="adm-dlg-foot"><button type="button" class="adm-btn ghost" data-act="close">Vazgeç</button><button type="submit" class="adm-btn ' + (o.tone || '') + '">' + esc(o.ok || 'Onayla') + '</button></div></form>',
        { label: o.title, onClose: function () { if (!done) resolve({ ok: false }); } });
      h.box.querySelector('form').addEventListener('submit', function (e) {
        e.preventDefault();
        var reason = h.box.querySelector('#cf-reason'), sel = h.box.querySelector('#cf-sel'), typed = h.box.querySelector('#cf-typed'), err = h.box.querySelector('#cf-err');
        if (o.reason && o.reason.required && !reason.value.trim()) { err.textContent = 'Lütfen bir gerekçe yaz.'; reason.focus(); return; }
        if (o.typed && typed.value.trim() !== o.typed) { err.textContent = 'Yazdığın değer eşleşmiyor.'; typed.focus(); return; }
        done = true;
        var out = { ok: true, reason: reason ? reason.value.trim() : '', select: sel ? sel.value : null };
        h.close(); resolve(out);
      });
    });
  };

  /* ── Komut / arama paleti (Ctrl+K) ────────────── */
  UI.palette = function () {
    if (document.getElementById('adm-pal-q')) return;
    var items = MHA.app.searchIndex();
    var h = UI.open('<div class="adm-palette"><div class="adm-pal-in">' + UI.icon('search', 20) + '<input id="adm-pal-q" autocomplete="off" placeholder="Üye, MH no, e-posta, işletme, kurum, gönderi veya sayfa ara…" aria-label="Ara"></div><div class="adm-pal-list" id="adm-pal-list" role="listbox"></div><div class="adm-pal-foot"><span><kbd>↑</kbd> <kbd>↓</kbd> seç</span><span><kbd>Enter</kbd> aç</span><span><kbd>Esc</kbd> kapat</span></div></div>', { palette: true, label: 'Ara' });
    var input = h.box.querySelector('#adm-pal-q'), list = h.box.querySelector('#adm-pal-list'), shown = [], idx = 0;
    var TYPES = { page: 'Sayfalar', profile: 'Üyeler', business: 'İşletmeler', institution: 'Kurumlar', post: 'Gönderiler' };
    function render() {
      var tokens = U.lc(input.value).split(/\s+/).filter(Boolean);
      shown = items.filter(function (it) { return tokens.every(function (t) { return it.hay.indexOf(t) >= 0; }); });
      if (!tokens.length) shown = items.filter(function (it) { return it.type === 'page'; });
      shown = shown.slice(0, 14); if (idx >= shown.length) idx = 0;
      if (!shown.length) { list.innerHTML = '<div class="adm-pal-empty">Eşleşen kayıt yok.</div>'; return; }
      var last = '';
      list.innerHTML = shown.map(function (it, i) {
        var head = it.type !== last ? '<div class="adm-pal-h">' + TYPES[it.type] + '</div>' : ''; last = it.type;
        return head + '<button type="button" class="adm-pal-item' + (i === idx ? ' on' : '') + '" role="option" data-i="' + i + '"><span class="adm-av">' + (it.type === 'page' ? UI.icon(it.icon || 'dot', 17) : esc(U.initials(it.title))) + '</span><span class="grow"><b>' + esc(it.title) + '</b><small>' + esc(it.sub || '') + '</small></span></button>';
      }).join('');
      var on = list.querySelector('.on'); if (on && on.scrollIntoView) on.scrollIntoView({ block: 'nearest' });
    }
    function pick(i) {
      var it = shown[i]; if (!it) return;
      h.close();
      var fn = MHA.actions[it.act];
      if (fn) fn({ dataset: it.data || {}, isFake: true });
    }
    input.addEventListener('input', function () { idx = 0; render(); });
    input.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowDown') { e.preventDefault(); idx = Math.min(shown.length - 1, idx + 1); render(); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); idx = Math.max(0, idx - 1); render(); }
      else if (e.key === 'Enter') { e.preventDefault(); pick(idx); }
    });
    list.addEventListener('click', function (e) { var b = e.target.closest('[data-i]'); if (b) pick(Number(b.dataset.i)); });
    render(); input.focus();
  };
})();
