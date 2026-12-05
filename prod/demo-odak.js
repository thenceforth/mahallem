(function () {
  "use strict";
  var icons = {
    plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
    pin: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>',
    send: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="m22 2-7 20-4-9-9-4Z"/><path d="M22 2 11 13"/></svg>',
    message: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M21 15a4 4 0 0 1-4 4H8l-5 3V7a4 4 0 0 1 4-4h10a4 4 0 0 1 4 4z"/></svg>',
    bell: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9"/><path d="M10 21h4"/></svg>',
    calendar: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 11h18"/></svg>'
  };
  var cats = ["Sohbet", "Duyuru", "Etkinlik", "Yardım", "Kayıp", "Anket"];
  var meta = [
    { id: "2A", title: "Sade odak çubuğu", tag: "Minimal", height: "~51 px", desc: "Avatar, tek satır davet ve artı. Açıldığında kategori + yazma alanı. En sade ve en az dikkat dağıtan varyasyon." },
    { id: "2B", title: "Hızlı kategori çubuğu", tag: "Hızlı", height: "~51 px", desc: "Kapalı çubukta sohbet, duyuru ve etkinlik kısayolları var. Kategoriye basınca o seçimle açılır." },
    { id: "2C", title: "Kapsam odaklı çubuk", tag: "Bağlam", height: "~51 px", desc: "Konum ikonu ve “İl geneli” rozetiyle paylaşımın kapsamını kapalıyken de gösterir." },
    { id: "2D", title: "Gönder çubuğu", tag: "Aksiyon", height: "~51 px", desc: "Sağdaki yeşil gönder balonu çubuğa eylem hissi veriyor. Tıklayınca aynı kompakt oluşturucu açılır." },
    { id: "2E", title: "Mini kategori satırı", tag: "İki satır", height: "~70 px", desc: "Kapalıyken bile duyuru, etkinlik ve anket kısayolları görünür. Biraz daha yüksek ama kategoriye daha hızlı erişim." }
  ];
  var states = {};
  meta.forEach(function (m) {
    states[m.id] = { cat: "Sohbet", text: "Bu hafta sonu mahalle parkında küçük bir buluşma düzenleyelim mi?", open: false };
  });
  var active = (function () { var n = (location.hash || "").replace("#", "").toUpperCase(); var found = meta.filter(function (m) { return m.id === n; })[0]; return found ? found.id : meta[0].id; })();
  var root = document.getElementById("focus-demo");
  var toastEl = document.getElementById("demo-toast");
  var toastTimer = null;
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function current() { return states[active]; }
  function currentMeta() { return meta.filter(function (m) { return m.id === active; })[0]; }
  function showToast(msg) { toastEl.textContent = msg; toastEl.classList.add("show"); clearTimeout(toastTimer); toastTimer = setTimeout(function () { toastEl.classList.remove("show"); }, 2300); }
  function catsHtml(d) { return '<div class="cats">' + cats.map(function (c) { return '<button type="button" class="cat' + (d.cat === c ? " on" : "") + '" data-cat="' + esc(c) + '">' + esc(c) + '</button>'; }).join("") + '</div>'; }
  function expandedHtml(d) {
    return '<div class="focus-expand"><div class="focus-body">' + catsHtml(d) +
      '<div class="text-wrap"><textarea data-composer-text="1" maxlength="5000" placeholder="Ne paylaşmak istersin?">' + esc(d.text) + '</textarea></div>' +
      '<div class="foot"><span class="scope">' + icons.pin + ' Paylaşımın il geneli görünür</span><span class="count" data-char-count="1">' + d.text.length + ' / 5000</span><button type="button" class="publish" data-publish="1">' + icons.send + ' Paylaş</button></div>' +
      '</div></div>';
  }
  function barShell(d, inner, cls) {
    return '<div class="focus-composer ' + (cls || "") + (d.open ? ' open' : '') + '" data-focus-composer="1">' +
      '<div class="focus-bar" data-focus-toggle="1" role="button" tabindex="0" aria-expanded="' + (d.open ? 'true' : 'false') + '">' + inner + '</div>' +
      expandedHtml(d) + '</div>';
  }
  function v2a(d) {
    return barShell(d, '<span class="avatar">AÖ</span><span class="prompt"><b>Mahallene bir şey söyle…</b></span><span class="plus">' + icons.plus + '</span>', 'v2a');
  }
  function v2b(d) {
    return barShell(d, '<span class="avatar">AÖ</span><span class="prompt"><b>Ne paylaşmak istersin?</b> Kategori seç veya aç.</span><span class="quick-cats">' +
      '<button type="button" class="quick" data-quick-cat="Sohbet" title="Sohbet">' + icons.message + '</button>' +
      '<button type="button" class="quick" data-quick-cat="Duyuru" title="Duyuru">' + icons.bell + '</button>' +
      '<button type="button" class="quick" data-quick-cat="Etkinlik" title="Etkinlik">' + icons.calendar + '</button></span>' +
      '<span class="plus">' + icons.plus + '</span>', 'v2b');
  }
  function v2c(d) {
    return barShell(d, '<span class="avatar" style="background:#EAF3ED;color:#1B6C50">' + icons.pin + '</span><span class="prompt"><b>Sahil Mahallesi’ne yaz…</b></span><span class="scope-badge">İl geneli</span><span class="plus">' + icons.plus + '</span>', 'v2c');
  }
  function v2d(d) {
    return barShell(d, '<span class="avatar">AÖ</span><span class="prompt"><b>Mahallene bir şey paylaş…</b></span><span class="send-bubble">' + icons.send + '</span>', 'v2d');
  }
  function v2e(d) {
    return '<div class="focus-composer v2e' + (d.open ? ' open' : '') + '" data-focus-composer="1">' +
      '<div class="focus-bar" data-focus-toggle="1" role="button" tabindex="0" aria-expanded="' + (d.open ? 'true' : 'false') + '"><div class="prompt-line"><span class="avatar">AÖ</span><span class="prompt"><b>Ne paylaşmak istersin?</b></span><span class="plus">' + icons.plus + '</span></div><div class="mini-cats">' +
      ['Duyuru', 'Etkinlik', 'Anket'].map(function (c) { return '<button type="button" class="mini-cat" data-quick-cat="' + c + '">' + c + '</button>'; }).join("") +
      '</div></div>' + expandedHtml(d) + '</div>';
  }
  function tabsHtml() {
    return '<div class="tabs" aria-label="Odak modu varyasyonları">' + meta.map(function (m) {
      return '<button type="button" class="tab' + (m.id === active ? ' on' : '') + '" data-tab="' + m.id + '">' + m.id + ' · ' + esc(m.title) + '</button>';
    }).join("") + '</div>';
  }
  function compareHtml() {
    return '<div class="compare"><div class="compare-head"><b>Kapalı yükseklik karşılaştırması</b><span>Tıkla ve aç</span></div><div class="compare-grid">' + meta.map(function (m) {
      return '<button type="button" class="compare-item' + (m.id === active ? ' on' : '') + '" data-compare="' + m.id + '"><b>' + m.id + ' · ' + esc(m.title) + '</b><i>' + esc(m.height) + ' · tek satır</i></button>';
    }).join("") + '</div></div>';
  }
  function render() {
    var d = current(), m = currentMeta();
    var body = active === "2A" ? v2a(d) : active === "2B" ? v2b(d) : active === "2C" ? v2c(d) : active === "2D" ? v2d(d) : v2e(d);
    root.innerHTML = tabsHtml() + '<section class="shell"><div class="head"><div><h2>' + m.id + ' · ' + esc(m.title) + '</h2><p>' + esc(m.desc) + '</p></div><span class="tag">' + esc(m.tag) + '</span></div><div class="stage"><div class="stage-inner"><div class="feed-context"><i></i> Sahil Mahallesi · akış</div><div class="height-note"><b>Kapalı: ' + esc(m.height) + '</b> · tıklayınca açılır</div>' + body + compareHtml() + '</div></div><p class="design-note"><b>Dene:</b> çubuğa tıkla, kategori seç, yaz ve Paylaş’a bas. ' + (active === "2B" || active === "2E" ? 'Kapalıyken kategori kısayollarını da deneyebilirsin.' : '') + '</p></section>';
    bind();
  }
  function setOpen(open) {
    var d = current();
    d.open = open;
    var card = document.querySelector("[data-focus-composer]");
    if (card) card.classList.toggle("open", open);
    var bar = document.querySelector("[data-focus-toggle]");
    if (bar) bar.setAttribute("aria-expanded", open ? "true" : "false");
    if (open) setTimeout(function () { var t = document.querySelector("[data-composer-text]"); if (t) t.focus(); }, 180);
  }
  function bind() {
    document.querySelectorAll("[data-tab]").forEach(function (b) { b.onclick = function () { active = b.dataset.tab; history.replaceState(null, "", "#" + active); current().open = false; render(); }; });
    document.querySelectorAll("[data-compare]").forEach(function (b) { b.onclick = function () { active = b.dataset.compare; history.replaceState(null, "", "#" + active); current().open = false; render(); }; });
    var bar = document.querySelector("[data-focus-toggle]");
    if (bar) {
      bar.addEventListener("click", function (e) {
        if (e.target.closest("[data-quick-cat]")) return;
        setOpen(!current().open);
      });
      bar.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setOpen(!current().open); } });
    }
    document.querySelectorAll("[data-quick-cat]").forEach(function (b) {
      b.addEventListener("click", function (e) { e.stopPropagation(); current().cat = b.dataset.quickCat; current().open = true; render(); });
    });
    document.querySelectorAll("[data-cat]").forEach(function (b) {
      b.onclick = function () { current().cat = b.dataset.cat; render(); };
    });
    var area = document.querySelector("[data-composer-text]");
    if (area) area.addEventListener("input", function () { current().text = area.value; var c = document.querySelector("[data-char-count]"); if (c) c.textContent = area.value.length + " / 5000"; });
    var pub = document.querySelector("[data-publish]");
    if (pub) pub.onclick = function () {
      if (!current().text.trim()) { showToast("Önce bir şeyler yaz."); return; }
      pub.disabled = true; pub.innerHTML = icons.send + " Paylaşılıyor…";
      setTimeout(function () { showToast("Demo: paylaşım gönderilmedi. Seçtiğin varyasyon onaylanınca üretime alınacak."); pub.disabled = false; pub.innerHTML = icons.send + " Paylaş"; }, 650);
    };
  }
  window.addEventListener("hashchange", function () { var id = (location.hash || "").replace("#", "").toUpperCase(); if (meta.some(function (m) { return m.id === id; }) && id !== active) { active = id; render(); } });
  render();
})();
