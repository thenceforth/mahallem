(function () {
  "use strict";
  var ICONS = {
    home: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="m3 10 9-7 9 7v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M9 21v-7h6v7"/></svg>',
    compass: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="m16 8-2.5 5.5L8 16l2.5-5.5Z"/></svg>',
    store: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M3 9 5 4h14l2 5"/><path d="M3 9h18v11H3z"/><path d="M8 20v-6h8v6"/></svg>',
    bank: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="m3 9 9-5 9 5"/><path d="M5 10v8M9.5 10v8M14.5 10v8M19 10v8M3 21h18"/></svg>',
    landmark: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M4 21h16M5 21V9l7-5 7 5v12"/><path d="M9 21v-7h6v7"/></svg>',
    check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" aria-hidden="true"><path d="m5 12 4 4L19 6"/></svg>',
    x: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>',
    chevron: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>',
    search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></svg>',
    lock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/></svg>',
    send: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="m22 2-7 20-4-9-9-4Z"/><path d="M22 2 11 13"/></svg>',
    shield: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M12 3 5 6v5c0 5 3.5 8 7 10 3.5-2 7-5 7-10V6Z"/><path d="m9 12 2 2 4-4"/></svg>',
    arrow: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
    user: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/></svg>'
  };
  var CONTEXTS = [
    { id: "home", group: "Kişisel", type: "resident", mode: "Ana mahalle", title: "Sahil", subtitle: "Ana mahallem · Yalova / Çiftlikköy", role: "Sakin", capability: "Paylaşım, oy ve yorum", icon: "home", canWrite: true },
    { id: "guest", group: "Kişisel", type: "guest", mode: "Misafir mahalle", title: "Dikilitaş", subtitle: "Misafir görünüm · Yalova / Çiftlikköy", role: "Misafir", capability: "Yalnızca okuma", icon: "compass", canWrite: false },
    { id: "biz-kahve", group: "İşletmelerim", type: "business", mode: "İşletme modu", title: "Kahve Durağı", subtitle: "Sahil Mahallesi · Kafe", role: "İşletme sahibi", capability: "Profil, web sitesi ve duyurular", icon: "store", canWrite: true },
    { id: "biz-firin", group: "İşletmelerim", type: "business", mode: "İşletme modu", title: "Yalova Fırın", subtitle: "Çiftlikköy · Fırın", role: "Yetkili", capability: "Profil ve duyuru yönetimi", icon: "store", canWrite: true },
    { id: "inst-belediye", group: "Kurumlarım", type: "institution", mode: "Kurum modu", title: "Test Belediyesi", subtitle: "Deneme kurumu · Yalova / Çiftlikköy", role: "Kurum sahibi", capability: "Resmî duyuru ve paylaşım", icon: "bank", canWrite: true },
    { id: "inst-muhtar", group: "Kurumlarım", type: "institution", mode: "Kurum modu", title: "Sahil Muhtarlığı", subtitle: "Yalova / Çiftlikköy", role: "Yetkili", capability: "Duyuru ve paylaşım", icon: "landmark", canWrite: true }
  ];
  var GROUP_ORDER = ["Kişisel", "İşletmelerim", "Kurumlarım"];
  var META = [
    { id: "G1", title: "Açılır panel", tag: "Hızlı", desc: "Sağ üstteki bağlam düğmesi, gruplanmış bir açılır panel açar. Sakin, işletme ve kurum bağlamları tek listede; seçim el değiştirme ekranıyla tamamlanır." },
    { id: "G2", title: "Bağlam kartları", tag: "Net", desc: "Merkezî modalda kişisel bağlamlar, işletmeler ve kurumlar kart grupları hâlinde. Roller ve yetkiler daha görünür; kalabalık hesaplarda seçim kolaylaşır." },
    { id: "G3", title: "Komut paleti", tag: "Hızlı arama", desc: "Arama kutusuna mahalle, işletme veya kurum adı yazarak bağlam değiştir. Çok sayıda işletme/kurum yetkisi olanlar için en hızlı yöntem." },
    { id: "G4", title: "Alt sayfa", tag: "Mobil", desc: "Bağlam düğmesi alttan açılan sayfayı açar. Mevcut bağlam özeti üstte, tüm bağlamlar altta; mobilde tek elle kullanım için tasarlandı." },
    { id: "G5", title: "Bağlam rayı", tag: "Tek tık", desc: "Bağlamlar üstte yatay bir ray olarak görünür. Sakin, işletme ve kurum bağlamlarına tek tıkla geçilir; sık değiştirenler için en hızlı görünür yol." }
  ];
  var POSTS = {
    home: [
      { av: "MK", name: "Merve K.", meta: "Sahil · 12 dk", text: "Cumartesi sabahı parkta çocuklar için küçük bir etkinlik düzenliyoruz. Katılmak isteyen komşular yazabilir." },
      { av: "AÖ", name: "Alper Ö.", meta: "Sahil · 1 sa", text: "Kahve Durağı’nın yeni açılış saatleri mahalle için çok daha uygun olmuş." }
    ],
    guest: [
      { av: "SD", name: "Selin D.", meta: "Dikilitaş · 20 dk", text: "Dikilitaş sahilinde hafta sonu temizlik buluşması var. Misafir olarak takip edebilirsin." },
      { av: "EY", name: "Emre Y.", meta: "Dikilitaş · 2 sa", text: "Yeni park düzenlemesi hakkında mahalle sakinlerinin görüşlerini merak ediyoruz." }
    ]
  };
  var initialDemo = (function () { var h = (location.hash || "").replace("#", "").toUpperCase(); return META.some(function (m) { return m.id === h; }) ? h : "G1"; })();
  var state = { demo: initialDemo, activeId: "home", open: false, query: "", busy: false, from: null, to: null };
  var root = document.getElementById("context-demo");
  var toastEl = document.getElementById("demo-toast");
  var toastTimer = null;
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function byId(id) { return CONTEXTS.filter(function (x) { return x.id === id; })[0]; }
  function activeCtx() { return byId(state.activeId) || CONTEXTS[0]; }
  function showToast(msg) { toastEl.textContent = msg; toastEl.classList.add("show"); clearTimeout(toastTimer); toastTimer = setTimeout(function () { toastEl.classList.remove("show"); }, 2400); }
  function iconBox(ctx, cls) { return '<span class="' + (cls || "ctx-row-ic") + '" data-type="' + ctx.type + '">' + ICONS[ctx.icon] + '</span>'; }
  function triggerHtml() {
    var a = activeCtx();
    return '<button type="button" class="ctx-trigger" data-open-switch="1" aria-haspopup="dialog" aria-expanded="' + (state.open ? "true" : "false") + '">' + iconBox(a, "ctx-trigger-ic") +
      '<span class="ctx-trigger-txt"><b>' + esc(a.title) + '</b><small>' + esc(a.role) + ' · ' + esc(a.mode) + '</small></span>' + ICONS.chevron + '</button>';
  }
  function railHtml() {
    return '<div class="ctx-rail-wrap"><div class="ctx-rail">' + CONTEXTS.map(function (c) {
      return '<button type="button" class="ctx-rail-item' + (c.id === state.activeId ? " on" : "") + '" data-select-context="' + c.id + '">' + iconBox(c, "ctx-row-ic") +
        '<span class="ctx-rail-txt"><b>' + esc(c.title) + '</b><small>' + esc(c.role) + '</small></span>' + (c.id === state.activeId ? '<span class="ctx-rail-check">' + ICONS.check + '</span>' : '') + '</button>';
    }).join("") + '</div></div>';
  }
  function rowHtml(c) {
    var active = c.id === state.activeId;
    return '<button type="button" class="ctx-row' + (active ? " on" : "") + '" data-select-context="' + c.id + '">' + iconBox(c) +
      '<span class="ctx-row-txt"><b>' + esc(c.title) + '</b><small>' + esc(c.mode) + ' · ' + esc(c.capability) + '</small></span>' +
      '<span class="ctx-row-role" data-type="' + c.type + '">' + esc(c.role) + '</span>' +
      '<span class="ctx-row-check" style="' + (active ? "" : "visibility:hidden") + '">' + ICONS.check + '</span></button>';
  }
  function groupsHtml(filter) {
    var groups = GROUP_ORDER.map(function (g) { return { name: g, items: CONTEXTS.filter(function (c) { return c.group === g && (!filter || (c.title + " " + c.subtitle + " " + c.role + " " + c.mode).toLocaleLowerCase("tr-TR").indexOf(filter) > -1); }) }; }).filter(function (g) { return g.items.length; });
    if (!groups.length) return '<div class="ctx-empty">Bu aramaya uygun bağlam bulunamadı.</div>';
    return groups.map(function (g) {
      return '<div class="ctx-group"><div class="ctx-group-head"><b>' + esc(g.name) + '</b><span>' + g.items.length + ' bağlam</span></div>' + g.items.map(rowHtml).join("") + '</div>';
    }).join("");
  }
  function panelHead(title, sub) {
    return '<div class="ctx-panel-head"><div><p class="prod-eyebrow" style="margin:0 0 3px">Bağlam değiştir</p><h3>' + esc(title) + '</h3><p>' + esc(sub) + '</p></div><button type="button" class="ctx-x" data-close-switch="1" aria-label="Kapat">' + ICONS.x + '</button></div>';
  }
  function switcherHtml() {
    if (!state.open || state.demo === "G5") return "";
    var head;
    if (state.demo === "G2") head = panelHead("Hangi bağlamla devam ediyorsun?", "Sakin hesabın, yetkili olduğun işletmeler ve kurumlar bir arada. Geçiş yalnızca bu listeyle sınırlı.");
    else if (state.demo === "G3") head = panelHead("Bağlam ara ve geç", "Mahalle, işletme veya kurum adı yaz. Geçiş yaptığında yetkilerin ve akışın değişir.");
    else if (state.demo === "G4") head = panelHead("Bağlam değiştir", "Mevcut bağlamın üstte; aşağıdan yeni bağlama geçebilirsin.");
    else head = panelHead("Hangi bağlama geçiyorsun?", "Kişisel mahalle, işletme ve kurum bağlamların. Seçimden sonra el değiştirme ekranı açılır.");
    var body = "";
    if (state.demo === "G4") {
      var a = activeCtx();
      body = '<div class="ctx-sheet-current">' + iconBox(a) + '<div><b>' + esc(a.title) + '</b><small>' + esc(a.role) + ' · ' + esc(a.mode) + '</small></div><span class="ctx-sheet-status">Aktif</span></div>';
    }
    if (state.demo === "G3") {
      body += '<div class="ctx-search-wrap"><div class="ctx-search">' + ICONS.search + '<input data-ctx-search="1" placeholder="Sahil, Kahve Durağı, Belediye…" aria-label="Bağlam ara" value="' + esc(state.query) + '"><kbd>ESC</kbd></div></div>';
    }
    body += '<div class="ctx-groups"' + (state.demo === "G3" ? ' data-ctx-results="1"' : '') + '>' + groupsHtml(state.demo === "G3" ? state.query.toLocaleLowerCase("tr-TR") : "") + '</div>';
    var foot = '<div class="ctx-panel-foot">' + ICONS.shield + '<span>Yalnızca bu hesabın yetkili olduğu bağlamlar gösterilir. Seçim yaptığında rolüne göre yazma/okuma yetkileri değişir.</span></div>';
    return '<div class="ctx-overlay" data-backdrop="1"><section class="ctx-panel" role="dialog" aria-modal="true" aria-label="Bağlam değiştir">' + (state.demo === "G4" ? '<div class="ctx-sheet-handle"></div>' : '') + head + body + foot + '</section></div>';
  }
  function transitionHtml() {
    if (!state.busy) return "";
    var from = byId(state.from), to = byId(state.to);
    if (!from || !to) return "";
    var caption = to.type === "business" ? "İşletme moduna geçiliyor" : to.type === "institution" ? "Kurum moduna geçiliyor" : to.id === "guest" ? "Misafir mahalleye geçiliyor" : "Ana mahalleye dönülüyor";
    return '<div class="ctx-transition"><div class="ctx-transition-card"><div class="ctx-route"><div class="ctx-route-node">' + iconBox(from) + '<div><b>' + esc(from.title) + '</b><small>' + esc(from.mode) + '</small></div></div><span class="ctx-route-arrow">→</span><div class="ctx-route-node">' + iconBox(to) + '<div><b>' + esc(to.title) + '</b><small>' + esc(to.mode) + '</small></div></div></div><p class="ctx-transition-caption">' + esc(caption) + '</p><div class="ctx-progress"><i></i></div><p class="ctx-transition-note">Bağlam ve yetkiler hazırlanıyor…</p></div></div>';
  }
  function postsHtml(ctx) {
    var list = POSTS[ctx.id] || POSTS.home;
    return list.map(function (p) {
      return '<div class="ctx-mock-post"><div class="ctx-mock-post-top"><span class="ctx-mock-av">' + esc(p.av) + '</span><b>' + esc(p.name) + '</b><span>' + esc(p.meta) + '</span></div><p>' + esc(p.text) + '</p></div>';
    }).join("");
  }
  function workspaceHtml(ctx) {
    var title = ctx.title, sub = ctx.group + " · " + ctx.mode;
    var body = "";
    if (ctx.type === "business") {
      body = '<div class="ctx-workspace-mode"><div class="ctx-compose-mini"><span class="mini-avatar">' + esc(ctx.title.slice(0,2).toUpperCase()) + '</span><span><b>' + esc(ctx.title) + '</b> işletme profili hazır. Durumunu ve duyurularını yönet.</span></div><div class="ctx-business-actions"><button type="button"><b>' + ICONS.store + '</b>Profili düzenle</button><button type="button"><b>' + ICONS.home + '</b>Web sitesi</button><button type="button"><b>' + ICONS.send + '</b>Duyuru hazırla</button></div><p class="ctx-mode-note">' + ICONS.shield + ' Bu alanda yalnızca işletme yetkilerin görünür.</p></div>';
    } else if (ctx.type === "institution") {
      body = '<div class="ctx-workspace-mode"><div class="ctx-inst-banner">' + ICONS.shield + ' Resmî kurum modu · ' + esc(ctx.role) + '</div><div class="ctx-compose-mini"><span class="mini-avatar">TB</span><span>Mahalle sakinlerine resmî duyuru yaz…</span><span class="mini-send">' + ICONS.send + '</span></div><p class="ctx-mode-note">' + ICONS.lock + ' Duyurular kurum adına yayınlanır.</p></div>';
    } else if (ctx.id === "guest") {
      body = '<div class="ctx-guest-banner"><span class="guest-ic">' + ICONS.lock + '</span><div><b>Misafir görünüm</b><small>Bu mahallede yalnızca okuyabilirsin; paylaşım ve yorum kapalı.</small></div><button type="button" data-select-context="home">Ana mahalleme dön</button></div><div class="ctx-workspace-mode" style="padding-top:0"><div class="ctx-mock-post" style="border-top:0"><div class="ctx-mock-post-top"><span class="ctx-mock-av">SD</span><b>Selin D.</b><span>Dikilitaş · 20 dk</span></div><p>Dikilitaş sahilinde hafta sonu temizlik buluşması var. Misafir olarak takip edebilirsin.</p></div></div>';
    } else {
      body = '<div class="ctx-workspace-mode"><div class="ctx-compose-mini"><span class="mini-avatar">AÖ</span><span>Sahil mahallesine yaz…</span><span class="mini-send">' + ICONS.send + '</span></div>' + postsHtml(ctx) + '</div>';
    }
    return '<div class="ctx-mode-head">' + iconBox(ctx, "ctx-avatar") + '<div class="ctx-mode-title"><p class="eyebrow">' + esc(ctx.group) + ' · ' + esc(ctx.role) + '</p><h3>' + esc(title) + '</h3><p>' + esc(sub) + '</p><div class="ctx-capability">' + ICONS.shield + '<strong>Yetki:</strong> ' + esc(ctx.capability) + '</div></div><span class="ctx-role-pill">' + esc(ctx.mode) + '</span></div>' + body;
  }
  function tabsHtml() {
    return '<div class="tabs" aria-label="Bağlam geçiş tasarımları">' + META.map(function (m) { return '<button type="button" class="tab' + (m.id === state.demo ? " on" : "") + '" data-demo-tab="' + m.id + '">' + m.id + ' · ' + esc(m.title) + '</button>'; }).join("") + '</div>';
  }
  function render() {
    var m = META.filter(function (x) { return x.id === state.demo; })[0];
    var a = activeCtx();
    var rail = state.demo === "G5" ? railHtml() : "";
    root.innerHTML = tabsHtml() + '<section class="shell"><div class="head"><div><h2>' + m.id + ' · ' + esc(m.title) + '</h2><p>' + esc(m.desc) + '</p></div><span class="tag">' + esc(m.tag) + '</span></div><div class="stage ' + m.id.toLowerCase() + '"><div class="ctx-app"><div class="ctx-appbar"><div class="ctx-brand"><span>M</span> Mahallemiz</div><div class="ctx-appbar-right"><span class="ctx-active-mini">' + (state.demo === "G5" ? 'Bağlam seç' : 'Aktif bağlam') + '</span>' + (state.demo === "G5" ? "" : triggerHtml()) + '</div></div>' + rail + '<div class="ctx-body">' + workspaceHtml(a) + '</div>' + switcherHtml() + transitionHtml() + '</div></div><p class="design-note"><b>Dene:</b> bağlamı değiştir; sakin → misafir mahalle, sakin → işletme ve sakin → kurum geçişlerini ayrı ayrı gör. Gerçek hesap veya veri değişmez.</p></section>';
    bind();
  }
  function beginSwitch(id) {
    if (state.busy) return;
    if (id === state.activeId) { state.open = false; render(); return; }
    state.open = false;
    state.from = state.activeId;
    state.to = id;
    state.busy = true;
    render();
    setTimeout(function () {
      var target = byId(id);
      state.activeId = id;
      state.busy = false;
      state.from = null;
      state.to = null;
      render();
      showToast(target.title + ' bağlamına geçildi.');
    }, 950);
  }
  function bindRows(scope) {
    (scope || document).querySelectorAll("[data-select-context]").forEach(function (b) {
      b.onclick = function (e) { e.stopPropagation(); beginSwitch(b.dataset.selectContext); };
    });
  }
  function bind() {
    document.querySelectorAll("[data-demo-tab]").forEach(function (b) { b.onclick = function () { state.demo = b.dataset.demoTab; state.open = false; state.query = ""; render(); }; });
    var openBtn = document.querySelector("[data-open-switch]");
    if (openBtn) openBtn.onclick = function () { state.open = !state.open; render(); };
    document.querySelectorAll("[data-close-switch]").forEach(function (b) { b.onclick = function (e) { e.stopPropagation(); state.open = false; render(); }; });
    var backdrop = document.querySelector("[data-backdrop]");
    if (backdrop) backdrop.addEventListener("click", function (e) { if (e.target === backdrop) { state.open = false; render(); } });
    bindRows();
    var search = document.querySelector("[data-ctx-search]");
    if (search) {
      setTimeout(function () { search.focus(); }, 30);
      search.addEventListener("input", function () {
        state.query = search.value;
        var box = document.querySelector("[data-ctx-results]");
        if (box) {
          box.innerHTML = groupsHtml(state.query.toLocaleLowerCase("tr-TR"));
          bindRows(box);
        }
      });
    }
  }
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && state.open) { state.open = false; render(); } });
  window.addEventListener("hashchange", function () {
    var h = (location.hash || "").replace("#", "").toUpperCase();
    if (META.some(function (m) { return m.id === h; }) && h !== state.demo) { state.demo = h; state.open = false; state.query = ""; render(); }
  });
  render();
})();
