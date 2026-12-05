(function () {
  "use strict";
  var icons = {
    pin: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>',
    send: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="m22 2-7 20-4-9-9-4Z"/><path d="M22 2 11 13"/></svg>',
    plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
    users: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>',
    message: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M21 15a4 4 0 0 1-4 4H8l-5 3V7a4 4 0 0 1 4-4h10a4 4 0 0 1 4 4z"/></svg>'
  };
  var cats = ["Sohbet", "Duyuru", "Etkinlik", "Yardım", "Kayıp", "Anket"];
  var demoMeta = [
    { id: 1, title: "Dengeli kart", tag: "Net", desc: "Kategori seçimi, yazma alanı ve paylaş butonu dengeli bir kartta. Alt satırda görünürlük bilgisi ve karakter sayacı var." },
    { id: 2, title: "Odak modu", tag: "Etkileşimli", desc: "Kapalıyken ince bir davet çubuğu; tıklanınca kategori ve yazma alanı açılıyor. Akışı kalabalıklaştırmayan bir yaklaşım." },
    { id: 3, title: "Sohbet kartı", tag: "Sıcak", desc: "Avatar ve doğrudan hitap ile daha kişisel bir kart. Kategori seçimi üstte, geniş paylaş butonu altta." },
    { id: 4, title: "Editör kartı", tag: "Kurumsal", desc: "Başlık, altı çizili kategoriler ve daha ferah bir yazma alanı. Kurumsal ve sakin bir görünüm." },
    { id: 5, title: "Kompakt araç çubuğu", tag: "Mobil", desc: "Kategori şeridi, kısa yazma alanı ve tek satır eylem çubuğu. Özellikle mobilde hızlı paylaşım için." }
  ];
  var states = {};
  demoMeta.forEach(function (m) {
    states[m.id] = { cat: "Sohbet", text: "Bu hafta sonu mahalle parkında küçük bir buluşma düzenleyelim mi?", expanded: false };
  });
  var active = (function () { var n = Number((location.hash || "").replace("#", "")); return n >= 1 && n <= 5 ? n : 1; })();
  var root = document.getElementById("composer-demo");
  var toastEl = document.getElementById("demo-toast");
  var toastTimer = null;
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function showToast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove("show"); }, 2300);
  }
  function safeText(d) { return esc(d.text || ""); }
  function chars(d) { return String(d.text || "").length; }
  function countHtml(d) { return '<span class="count" data-char-count="1">' + chars(d) + ' / 5000</span>'; }
  function scopeHtml() { return '<span class="scope">' + icons.pin + ' Paylaşımın il genelinde görünür</span>'; }
  function publishHtml(label) { return '<button type="button" class="publish" data-publish="1">' + icons.send + ' ' + (label || "Paylaş") + '</button>'; }
  function catButtons(d, extraClass) {
    return '<div class="cats ' + (extraClass || "") + '">' + cats.map(function (c) {
      return '<button type="button" class="cat' + (d.cat === c ? ' on' : '') + '" data-cat="' + esc(c) + '">' + esc(c) + '</button>';
    }).join("") + '</div>';
  }
  function area(d, cls) {
    return '<div class="' + (cls || "textarea-wrap") + '"><textarea data-composer-text="1" maxlength="5000" placeholder="Ne paylaşmak istersin?">' + safeText(d) + '</textarea></div>';
  }
  function v1(d) {
    return '<div class="composer v1">' + catButtons(d) + area(d) + '<div class="composer-foot">' + scopeHtml() + countHtml(d) + publishHtml() + '</div></div>';
  }
  function v2(d) {
    return '<div class="composer v2' + (d.expanded ? ' expanded' : '') + '">' +
      '<div class="focus-collapsed"><span class="focus-avatar">AÖ</span><button type="button" class="focus-trigger" data-focus-toggle="1">' + (d.expanded ? 'Yazmayı tamamla…' : 'Mahallene bir şey söyle…') + '</button><span class="focus-plus">' + icons.plus + '</span></div>' +
      '<div class="focus-open">' + catButtons(d) + area(d) + '<div class="composer-foot">' + scopeHtml() + countHtml(d) + publishHtml() + '</div></div></div>';
  }
  function v3(d) {
    return '<div class="composer v3"><div class="v3-head"><span class="v3-av">AÖ</span><div><b>Alper Ö.</b><small>Sahil Mahallesi · komşu</small></div></div>' + catButtons(d) + area(d) + '<div class="composer-foot">' + scopeHtml() + countHtml(d) + publishHtml() + '</div></div>';
  }
  function v4(d) {
    return '<div class="composer v4"><div class="editorial-kicker">Mahalle akışı</div><h3>Mahallene ne söylemek istersin?</h3><div class="editorial-tabs">' + cats.map(function (c) { return '<button type="button" class="etab' + (d.cat === c ? ' on' : '') + '" data-cat="' + esc(c) + '">' + esc(c) + '</button>'; }).join("") + '</div>' + area(d, "editorial-area") + '<div class="composer-foot">' + scopeHtml() + countHtml(d) + publishHtml("Paylaş") + '</div></div>';
  }
  function v5(d) {
    return '<div class="composer v5"><div class="v5-top">' + catButtons(d) + '<span class="count v5-count" data-char-count="1">' + chars(d) + ' / 5000</span></div>' + area(d) + '<div class="composer-foot"><span class="v5-active"><i></i>' + esc(d.cat) + '</span>' + scopeHtml() + publishHtml("Gönder") + '</div></div>';
  }
  function renderTabs() {
    return '<div class="demo-tabs" aria-label="Paylaşım alanı tasarımları">' + demoMeta.map(function (m) {
      return '<button type="button" class="demo-tab' + (m.id === active ? ' on' : '') + '" data-demo-tab="' + m.id + '">' + m.id + ' · ' + esc(m.title) + '</button>';
    }).join("") + '</div>';
  }
  function render() {
    var m = demoMeta[active - 1], d = states[active];
    var body = active === 1 ? v1(d) : active === 2 ? v2(d) : active === 3 ? v3(d) : active === 4 ? v4(d) : v5(d);
    root.innerHTML = renderTabs() + '<section class="demo-shell"><div class="demo-head"><div><h2>' + String(m.id).padStart(2, "0") + ' · ' + esc(m.title) + '</h2><p>' + esc(m.desc) + '</p></div><span class="demo-tag">' + esc(m.tag) + '</span></div><div class="stage"><div class="stage-inner"><div class="feed-context"><i></i> Sahil Mahallesi · akış</div>' + body + '</div></div><p class="design-note"><b>Dene:</b> kategori seç, yaz, sayaç ve buton davranışını gör. ' + (active === 2 ? 'Karta tıklayınca açılır.' : '') + '</p></section>';
    bind();
  }
  function bind() {
    var d = states[active];
    document.querySelectorAll("[data-demo-tab]").forEach(function (b) {
      b.onclick = function () { active = Number(b.dataset.demoTab); history.replaceState(null, "", "#" + active); render(); };
    });
    document.querySelectorAll("[data-cat]").forEach(function (b) {
      b.onclick = function () { d.cat = b.dataset.cat; render(); };
    });
    var area = document.querySelector("[data-composer-text]");
    if (area) {
      area.addEventListener("input", function () {
        d.text = area.value;
        document.querySelectorAll("[data-char-count]").forEach(function (el) { el.textContent = String(d.text.length) + " / 5000"; });
      });
      if (active === 2 && d.expanded) setTimeout(function () { area.focus(); }, 20);
    }
    var focusToggle = document.querySelector("[data-focus-toggle]");
    if (focusToggle) focusToggle.onclick = function () { d.expanded = !d.expanded; render(); };
    document.querySelectorAll("[data-publish]").forEach(function (b) {
      b.onclick = function () {
        if (!String(d.text || "").trim()) { showToast("Önce bir şeyler yazmalısın."); return; }
        b.disabled = true; b.innerHTML = icons.send + " Paylaşılıyor…";
        setTimeout(function () { showToast("Demo: paylaşım gönderilmedi. Tasarım onaylanınca üretime alınacak."); b.disabled = false; b.innerHTML = icons.send + " Paylaş"; }, 650);
      };
    });
  }
  window.addEventListener("hashchange", function () {
    var n = Number((location.hash || "").replace("#", ""));
    if (n >= 1 && n <= 5 && n !== active) { active = n; render(); }
  });
  render();
})();
