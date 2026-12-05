(function () {
  "use strict";
  var icons = {
    pin: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>',
    send: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="m22 2-7 20-4-9-9-4Z"/><path d="M22 2 11 13"/></svg>',
    message: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M21 15a4 4 0 0 1-4 4H8l-5 3V7a4 4 0 0 1 4-4h10a4 4 0 0 1 4 4z"/></svg>',
    bell: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9"/><path d="M10 21h4"/></svg>',
    calendar: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 11h18"/></svg>'
  };
  var cats = ["Sohbet", "Duyuru", "Etkinlik", "Yardım", "Kayıp", "Anket"];
  var quick = [["Sohbet", "message"], ["Duyuru", "bell"], ["Etkinlik", "calendar"]];
  var meta = [
    { id: "H1", title: "Tek satır hibrit", tag: "Dengeli", height: "~52 px", desc: "Konum + İl geneli rozeti, üç hızlı kategori ikonu ve gönder balonu tek satırda. En dengeli birleşim." },
    { id: "H2", title: "Bölümlü hibrit", tag: "Yapılı", height: "~52 px", desc: "Sol tarafta yeşil kapsam bölümü, ortada yazma daveti, sağda hızlı ikonlar ve gönder. Daha kurumsal bir ritim." },
    { id: "H3", title: "Etiketli kısayol", tag: "Anlaşılır", height: "~54 px", desc: "Hızlı kategoriler ikon + etiket olarak görünür: Sohbet, Duyuru, Etkinlik. Ne yaptığı ilk bakışta anlaşılır." },
    { id: "H4", title: "Yüzen hibrit", tag: "Hafif", height: "~52 px", desc: "Açık yeşil zemin, yüzen kapsam pini ve beyaz kısayol grubu. Daha yumuşak ve davetkâr bir görünüm." },
    { id: "H5", title: "İki satır hibrit", tag: "Kısayol", height: "~70 px", desc: "Üstte kapsam + gönder; altta ikonlu mini kategori satırı. Biraz daha yüksek, ama kategoriye en hızlı erişim." }
  ];
  var states = {};
  meta.forEach(function (m) {
    states[m.id] = { cat: "Sohbet", text: "Bu hafta sonu mahalle parkında küçük bir buluşma düzenleyelim mi?", open: false };
  });
  var active = (function () { var v = (location.hash || "").replace("#", "").toUpperCase(); return meta.some(function (m) { return m.id === v; }) ? v : "H1"; })();
  var root = document.getElementById("hybrid-demo");
  var toastEl = document.getElementById("demo-toast");
  var toastTimer = null;
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function cur() { return states[active]; }
  function curMeta() { return meta.filter(function (m) { return m.id === active; })[0]; }
  function showToast(msg) { toastEl.textContent = msg; toastEl.classList.add("show"); clearTimeout(toastTimer); toastTimer = setTimeout(function () { toastEl.classList.remove("show"); }, 2300); }
  function catsHtml(d) { return '<div class="cats">' + cats.map(function (c) { return '<button type="button" class="cat' + (d.cat === c ? " on" : "") + '" data-cat="' + esc(c) + '">' + esc(c) + '</button>'; }).join("") + '</div>'; }
  function expanded(d) {
    return '<div class="hexpand"><div class="hbody">' + catsHtml(d) + '<div class="text-wrap"><textarea data-composer-text="1" maxlength="5000" placeholder="Ne paylaşmak istersin?">' + esc(d.text) + '</textarea></div><div class="foot"><span class="scope">' + icons.pin + ' Paylaşımın il geneli görünür</span><span class="count" data-char-count="1">' + d.text.length + ' / 5000</span><button type="button" class="publish" data-publish="1">' + icons.send + ' Paylaş</button></div></div></div>';
  }
  function quickIcons() {
    return '<span class="quick-group">' + quick.map(function (q) { return '<button type="button" class="qbtn" data-quick-cat="' + q[0] + '" title="' + q[0] + '" aria-label="' + q[0] + '">' + icons[q[1]] + '</button>'; }).join("") + '</span>';
  }
  function quickLabels() {
    return '<span class="quick-group">' + quick.map(function (q) { return '<button type="button" class="qbtn" data-quick-cat="' + q[0] + '">' + icons[q[1]] + '<span>' + q[0] + '</span></button>'; }).join("") + '</span>';
  }
  function scopeCopy() { return '<span class="scope-copy"><b>Sahil Mahallesi’ne yaz…</b><span class="scope-badge">İl geneli</span></span>'; }
  function sendOrb() { return '<button type="button" class="send-orb" data-open-focus="1" aria-label="Paylaşım alanını aç">' + icons.send + '</button>'; }
  function wrapper(d, inner, cls) {
    return '<div class="hybrid ' + (cls || "") + (d.open ? " open" : "") + '" data-hybrid="1"><div class="hbar" data-bar="1" role="button" tabindex="0" aria-expanded="' + (d.open ? "true" : "false") + '">' + inner + '</div>' + expanded(d) + '</div>';
  }
  function h1(d) { return wrapper(d, '<span class="scope-pin">' + icons.pin + '</span>' + scopeCopy() + quickIcons() + sendOrb(), 'h1'); }
  function h2(d) { return wrapper(d, '<span class="scope-left"><span class="scope-pin">' + icons.pin + '</span><span class="scope-copy"><b>Sahil Mahallesi</b><span class="scope-badge">İl geneli</span></span></span><span class="middle"><span class="placeholder">Ne paylaşmak istersin?</span></span>' + quickIcons() + sendOrb(), 'h2'); }
  function h3(d) { return wrapper(d, '<span class="scope-pin">' + icons.pin + '</span>' + scopeCopy() + quickLabels() + sendOrb(), 'h3'); }
  function h4(d) { return wrapper(d, '<span class="scope-pin">' + icons.pin + '</span>' + scopeCopy() + quickIcons() + sendOrb(), 'h4'); }
  function h5(d) {
    var inner = '<div class="topline"><span class="scope-pin">' + icons.pin + '</span>' + scopeCopy() + sendOrb() + '</div><div class="mini-cats">' + quick.map(function (q) { return '<button type="button" class="mini-cat" data-quick-cat="' + q[0] + '">' + icons[q[1]] + q[0] + '</button>'; }).join("") + '</div>';
    return '<div class="hybrid h5' + (d.open ? " open" : "") + '" data-hybrid="1"><div class="hbar" data-bar="1" role="button" tabindex="0" aria-expanded="' + (d.open ? "true" : "false") + '">' + inner + '</div>' + expanded(d) + '</div>';
  }
  function tabsHtml() {
    return '<div class="tabs" aria-label="Hibrit odak varyasyonları">' + meta.map(function (m) { return '<button type="button" class="tab' + (m.id === active ? " on" : "") + '" data-tab="' + m.id + '">' + m.id + ' · ' + esc(m.title) + '</button>'; }).join("") + '</div>';
  }
  function compareHtml() {
    return '<div class="compare"><div class="compare-head"><b>Kapalı yükseklik karşılaştırması</b><span>Tıkla ve aç</span></div><div class="compare-grid">' + meta.map(function (m) { return '<button type="button" class="compare-item' + (m.id === active ? " on" : "") + '" data-compare="' + m.id + '"><b>' + m.id + ' · ' + esc(m.title) + '</b><i>' + esc(m.height) + ' · tek satır</i></button>'; }).join("") + '</div></div>';
  }
  function render() {
    var d = cur(), m = curMeta();
    var body = active === "H1" ? h1(d) : active === "H2" ? h2(d) : active === "H3" ? h3(d) : active === "H4" ? h4(d) : h5(d);
    root.innerHTML = tabsHtml() + '<section class="shell"><div class="head"><div><h2>' + m.id + ' · ' + esc(m.title) + '</h2><p>' + esc(m.desc) + '</p></div><span class="tag">' + esc(m.tag) + '</span></div><div class="stage"><div class="stage-inner"><div class="feed-context"><i></i> Sahil Mahallesi · akış</div><div class="height-note"><b>Kapalı: ' + esc(m.height) + '</b> · tıklayınca açılır</div>' + body + compareHtml() + '</div></div><p class="design-note"><b>Dene:</b> kategori kısayoluna bas, çubuğa tıkla, yaz ve Paylaş’a bas. Gerçek paylaşım gönderilmez.</p></section>';
    bind();
  }
  function setOpen(open) {
    var d = cur();
    d.open = open;
    var box = document.querySelector("[data-hybrid]");
    if (box) box.classList.toggle("open", open);
    var bar = document.querySelector("[data-bar]");
    if (bar) bar.setAttribute("aria-expanded", open ? "true" : "false");
    if (open) setTimeout(function () { var t = document.querySelector("[data-composer-text]"); if (t) t.focus(); }, 180);
  }
  function bind() {
    document.querySelectorAll("[data-tab]").forEach(function (b) { b.onclick = function () { active = b.dataset.tab; history.replaceState(null, "", "#" + active); cur().open = false; render(); }; });
    document.querySelectorAll("[data-compare]").forEach(function (b) { b.onclick = function () { active = b.dataset.compare; history.replaceState(null, "", "#" + active); cur().open = false; render(); }; });
    var bar = document.querySelector("[data-bar]");
    if (bar) {
      bar.addEventListener("click", function (e) { if (e.target.closest("[data-quick-cat]") || e.target.closest("[data-open-focus]")) return; setOpen(!cur().open); });
      bar.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setOpen(!cur().open); } });
    }
    document.querySelectorAll("[data-quick-cat]").forEach(function (b) { b.addEventListener("click", function (e) { e.stopPropagation(); cur().cat = b.dataset.quickCat; cur().open = true; render(); }); });
    document.querySelectorAll("[data-cat]").forEach(function (b) { b.onclick = function () { cur().cat = b.dataset.cat; render(); }; });
    document.querySelectorAll("[data-open-focus]").forEach(function (b) { b.addEventListener("click", function (e) { e.stopPropagation(); setOpen(true); }); });
    var area = document.querySelector("[data-composer-text]");
    if (area) area.addEventListener("input", function () { cur().text = area.value; var c = document.querySelector("[data-char-count]"); if (c) c.textContent = area.value.length + " / 5000"; });
    var pub = document.querySelector("[data-publish]");
    if (pub) pub.onclick = function () {
      if (!cur().text.trim()) { showToast("Önce bir şeyler yaz."); return; }
      pub.disabled = true; pub.innerHTML = icons.send + " Paylaşılıyor…";
      setTimeout(function () { showToast("Demo: paylaşım gönderilmedi. Seçtiğin hibrit onaylanınca üretime alınacak."); pub.disabled = false; pub.innerHTML = icons.send + " Paylaş"; }, 650);
    };
  }
  window.addEventListener("hashchange", function () { var v = (location.hash || "").replace("#", "").toUpperCase(); if (meta.some(function (m) { return m.id === v; }) && v !== active) { active = v; render(); } });
  render();
})();
