(function () {
  "use strict";
  var MAX = 12, MIN = 2, MAXLEN = 80;
  var demos = [
    { id: 1, title: "WhatsApp tarzı temel akış", tag: "Temel", desc: "İki seçenekle başla, ihtiyaç oldukça seçenek ekle. En fazla 12 seçenek; tek seçim.", multipleSwitch: false, reorder: false, bulk: false, wizard: false },
    { id: 2, title: "Tek / çok seçim", tag: "Esnek", desc: "Aynı seçenek yönetimi, tek veya birden fazla cevap seçilebilen anketlere uyarlanır.", multipleSwitch: true, reorder: false, bulk: false, wizard: false },
    { id: 3, title: "Sıralanabilir seçenekler", tag: "Sıralama", desc: "Seçenekleri yukarı/aşağı taşıyın; önizleme ve yayın sırası değişsin.", multipleSwitch: false, reorder: true, bulk: false, wizard: false },
    { id: 4, title: "Toplu seçenek ekleme", tag: "Hızlı giriş", desc: "Her satıra bir seçenek yazıp tek seferde ekleyin. Uzun anketleri hızlı oluşturun.", multipleSwitch: false, reorder: false, bulk: true, wizard: false },
    { id: 5, title: "Adım adım anket sihirbazı", tag: "Sihirbaz", desc: "Soru → seçenekler → önizleme adımlarıyla ilerleyin; son adımda anketi yayınlayın.", multipleSwitch: true, reorder: false, bulk: false, wizard: true },
    { id: 6, title: "Birleşik akış · 1 + 2 + 3", tag: "Birleşik", desc: "Seçenek ekle/kaldır, tek/çok seçim ve seçenek sıralama aynı anket oluşturucuda. Önerilen akış.", multipleSwitch: true, reorder: true, bulk: false, wizard: false }
  ];
  var seeds = {
    1: { q: "Mahallemizde hangi etkinliği görmek istersiniz?", opts: ["Kahve buluşması", "Çocuk atölyesi", "Sokak temizliği"], counts: [18, 11, 7] },
    2: { q: "Mahalle parkı için hangi iyileştirmeler öncelikli?", opts: ["Daha fazla bank", "Çocuk oyun alanı", "Gece aydınlatması"], counts: [16, 13, 9], multiple: true },
    3: { q: "Mahalle buluşması için en uygun gün hangisi?", opts: ["Cumartesi öğleden sonra", "Pazar sabahı", "Cuma akşamı"], counts: [14, 10, 6] },
    4: { q: "Sokak temizliği için hangi saat daha uygun?", opts: ["Sabah 08.00", "Öğleden sonra 14.00"], counts: [12, 9] },
    5: { q: "Yeni mahalle bülteninde neler görmek istersiniz?", opts: ["Yerel etkinlikler", "Mahalle haberleri", "İşletme duyuruları"], counts: [15, 12, 8] },
    6: { q: "Mahallemizde hangi etkinlikleri görmek istersiniz?", opts: ["Kahve buluşması", "Çocuk atölyesi", "Sokak temizliği", "Mahalle pikniği"], counts: [16, 12, 9, 5], multiple: true }
  };
  var states = {};
  demos.forEach(function (m) {
    var seed = seeds[m.id];
    states[m.id] = {
      question: seed.q,
      options: seed.opts.slice(),
      counts: seed.counts.slice(),
      multiple: !!seed.multiple,
      selected: [],
      step: 1,
      published: false,
      error: "",
      notice: "",
      bulk: ""
    };
  });
  var active = (function () {
    var n = Number((location.hash || "").replace("#", ""));
    return n >= 1 && n <= demos.length ? n : 1;
  })();
  var app = document.getElementById("demo-app");
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function seedTotal(d) { return d.counts.reduce(function (a, b) { return a + Number(b || 0); }, 0); }
  function tabsHtml() {
    return '<div class="demo-tabs" aria-label="Anket demoları">' + demos.map(function (m) {
      return '<button type="button" class="demo-tab' + (m.id === active ? " on" : "") + '" data-demo-tab="' + m.id + '">' + m.id + " · " + esc(m.title.split(" ").slice(0, 2).join(" ")) + "</button>";
    }).join("") + "</div>";
  }
  function previewHtml(d, m) {
    var isMulti = !!d.multiple;
    var options = d.options;
    var total = seedTotal(d);
    var rows = options.map(function (text, i) {
      var count = Number(d.counts[i] || 0);
      var pct = total ? Math.round(count / total * 100) : 0;
      var selected = d.selected.indexOf(i) > -1;
      return '<button type="button" class="poll-option' + (selected ? " selected" : "") + (isMulti ? " multiple" : "") + '" data-vote="' + i + '">' +
        '<span class="poll-check"></span><span class="poll-option-main"><span class="poll-opt-text">' + esc(text.trim() || "Seçenek " + (i + 1)) + '</span><span class="poll-bar"><i style="width:' + pct + '%"></i></span></span><span class="poll-pct">' + pct + '%</span></button>';
    }).join("");
    if (!options.length) rows = '<div class="poll-empty">Önce en az iki seçenek ekleyin.</div>';
    return '<p class="poll-q">' + esc(d.question.trim() || "Anket sorunuz") + '</p>' +
      '<p class="poll-meta">' + (isMulti ? "Birden fazla seçim" : "Tek seçim") + " · " + options.length + " seçenek · demo anket</p>" +
      '<div class="poll-options">' + rows + '</div>' +
      '<p class="poll-total">' + (total ? "Toplam " + total + " demo oyu" : "Henüz oy yok; bir seçeneğe tıklayın.") + "</p>" +
      '<div class="preview-footer"><button type="button" class="btn ghost sm" data-reset-votes="1">Oyları sıfırla</button></div>';
  }
  function optionRows(d, m) {
    return d.options.map(function (text, i) {
      var up = m.reorder ? '<button type="button" class="icon-btn" data-move="' + i + '" data-dir="-1" title="Yukarı taşı" ' + (i === 0 ? "disabled" : "") + '>↑</button><button type="button" class="icon-btn" data-move="' + i + '" data-dir="1" title="Aşağı taşı" ' + (i === d.options.length - 1 ? "disabled" : "") + '>↓</button>' : "";
      var remove = '<button type="button" class="icon-btn remove" data-remove-option="' + i + '" title="Seçeneği kaldır" ' + (d.options.length <= MIN ? "disabled" : "") + '>×</button>';
      return '<div class="opt-row"><span class="opt-num">' + String(i + 1).padStart(2, "0") + '</span><input class="input" data-opt-input="' + i + '" maxlength="' + MAXLEN + '" value="' + esc(text) + '" placeholder="Seçenek ' + (i + 1) + '"><span class="opt-tools">' + up + remove + '</span></div>';
    }).join("");
  }
  function optionsBlock(d, m) {
    var maxed = d.options.length >= MAX;
    return '<div class="label">Seçenekler <span style="font-weight:600;letter-spacing:0;text-transform:none;color:#98A49B">(en az ' + MIN + ", en fazla " + MAX + ')</span></div>' +
      '<div class="option-list">' + optionRows(d, m) + '</div>' +
      '<div class="add-row"><button type="button" class="add-option" data-add-option="1" ' + (maxed ? "disabled" : "") + '>+ Seçenek ekle</button><span class="counter">' + d.options.length + " / " + MAX + '</span></div>' +
      (maxed ? '<p class="limit-note">En fazla ' + MAX + ' seçenek eklenebilir.</p>' : "");
  }
  function modeBlock(d) {
    return '<div class="label">Cevap biçimi</div><div class="mode-switch"><button type="button" data-mode="single" class="' + (!d.multiple ? "on" : "") + '">Tek seçim</button><button type="button" data-mode="multiple" class="' + (d.multiple ? "on" : "") + '">Çok seçim</button></div>';
  }
  function builderHtml(d, m) {
    var extra = "";
    if (m.multipleSwitch) extra += modeBlock(d);
    if (m.bulk) extra += '<div class="field bulk-box"><label class="label" for="bulk-options">Toplu ekleme</label><textarea class="textarea" id="bulk-options" data-bulk-input="1" placeholder="Her satıra bir seçenek yazın…">' + esc(d.bulk) + '</textarea><div class="bulk-actions"><button type="button" class="btn sm" data-bulk-add="1">Satırlardan ekle</button><span class="counter">' + d.options.length + " / " + MAX + '</span></div></div>';
    return '<div class="builder"><label class="field"><span class="label">Anket sorusu</span><input class="input" data-question="1" maxlength="180" value="' + esc(d.question) + '" placeholder="Ne sormak istiyorsunuz?"></label>' + optionsBlock(d, m) + extra + (d.notice ? '<p class="limit-note">' + esc(d.notice) + '</p>' : "") + (d.error ? '<p class="limit-note">' + esc(d.error) + '</p>' : "") + '<div class="builder-foot"><span class="counter">Değişiklikler otomatik önizlenir</span><button type="button" class="btn ghost sm" data-reset-demo="1">Sıfırla</button></div></div>';
  }
  function previewColHtml(d, m) {
    return '<div class="preview-col"><div class="preview-head"><b>Anket önizlemesi</b><small>Oylar simülasyondur</small></div><div id="poll-preview">' + previewHtml(d, m) + '</div></div>';
  }
  function headHtml(m) {
    return '<div class="demo-head"><div><h2>' + String(m.id).padStart(2, "0") + " · " + esc(m.title) + '</h2><p>' + esc(m.desc) + '</p></div><span class="demo-tag">' + esc(m.tag) + '</span></div>';
  }
  function wizardHtml(d, m) {
    var steps = '<div class="wizard-steps"><span class="wstep ' + (d.step === 1 ? "on" : "done") + '"><i>' + (d.step > 1 ? "✓" : "1") + '</i> Soru</span><span class="wstep ' + (d.step === 2 ? "on" : d.step > 2 ? "done" : "") + '"><i>' + (d.step > 2 ? "✓" : "2") + '</i> Seçenekler</span><span class="wstep ' + (d.step === 3 ? "on" : "") + '"><i>3</i> Önizleme</span></div>';
    var body = "";
    if (d.step === 1) {
      body = '<label class="field"><span class="label">Anket sorusu</span><input class="input" data-question="1" maxlength="180" value="' + esc(d.question) + '" placeholder="Ne sormak istiyorsunuz?"></label><p class="feature-note">Soru net ve tek cümlelik olduğunda katılım artar. Sonraki adımda seçenekleri ekleyeceksiniz.</p>' + (d.error ? '<p class="limit-note">' + esc(d.error) + '</p>' : "") + '<div class="wizard-nav"><button type="button" class="btn" data-wizard-next="1">Seçeneklere geç</button></div>';
    } else if (d.step === 2) {
      body = modeBlock(d) + optionsBlock(d, m) + '<p class="feature-note">En az iki boş olmayan seçenek gerekir. Seçenekleri istediğiniz zaman kaldırabilirsiniz.</p>' + (d.error ? '<p class="limit-note">' + esc(d.error) + '</p>' : "") + '<div class="wizard-nav"><button type="button" class="btn ghost" data-wizard-back="1">Geri</button><button type="button" class="btn" data-wizard-next="2">Önizlemeye geç</button></div>';
    } else {
      body = '<div class="preview-col"><div class="preview-head"><b>Anket önizlemesi</b><small>Yayın öncesi kontrol</small></div><div id="poll-preview">' + previewHtml(d, m) + '</div></div>' + (d.published ? '<p class="feature-note">Demo anketi yayınlandı. Seçeneklere tıklayarak oy simülasyonunu deneyebilirsiniz.</p>' : '<p class="feature-note">Her şey yolundaysa anketi yayınlayın. Demo olduğu için gerçek veri kaydedilmez.</p>') + '<div class="wizard-nav"><button type="button" class="btn ghost" data-wizard-back="1">Geri</button><button type="button" class="btn" data-wizard-publish="1">' + (d.published ? "Tekrar oluştur" : "Anketi yayınla (demo)") + '</button></div>';
    }
    return '<div class="demo-body" style="grid-template-columns:1fr"><div class="builder">' + steps + body + '</div></div>';
  }
  function render() {
    var m = demos[active - 1];
    var d = states[active];
    var content = m.wizard ? wizardHtml(d, m) : '<div class="demo-body">' + builderHtml(d, m) + previewColHtml(d, m) + '</div>';
    app.innerHTML = tabsHtml() + '<section class="demo-shell">' + headHtml(m) + content + '</section>';
    bind();
  }
  function paintPreview() {
    var el = document.getElementById("poll-preview");
    if (!el) return;
    el.innerHTML = previewHtml(states[active], demos[active - 1]);
    bindVotes();
  }
  function bindVotes() {
    document.querySelectorAll("[data-vote]").forEach(function (b) {
      b.onclick = function () {
        var d = states[active], m = demos[active - 1];
        var i = Number(b.dataset.vote);
        d.error = "";
        if (d.multiple) {
          var at = d.selected.indexOf(i);
          if (at > -1) { d.selected.splice(at, 1); d.counts[i] = Math.max(0, Number(d.counts[i] || 0) - 1); }
          else { d.selected.push(i); d.counts[i] = Number(d.counts[i] || 0) + 1; }
        } else {
          d.selected = [i];
          d.counts[i] = Number(d.counts[i] || 0) + 1;
        }
        paintPreview();
      };
    });
    var reset = document.querySelector("[data-reset-votes]");
    if (reset) reset.onclick = function () { var d = states[active]; d.counts = d.options.map(function () { return 0; }); d.selected = []; paintPreview(); };
  }
  function bind() {
    document.querySelectorAll("[data-demo-tab]").forEach(function (b) {
      b.onclick = function () {
        active = Number(b.dataset.demoTab);
        history.replaceState(null, "", "#" + active);
        render();
      };
    });
    var d = states[active], m = demos[active - 1];
    document.querySelectorAll("[data-question]").forEach(function (input) {
      input.addEventListener("input", function () { d.question = input.value; d.error = ""; paintPreview(); });
    });
    document.querySelectorAll("[data-opt-input]").forEach(function (input) {
      input.addEventListener("input", function () { d.options[Number(input.dataset.optInput)] = input.value; paintPreview(); });
    });
    var add = document.querySelector("[data-add-option]");
    if (add) add.onclick = function () {
      if (d.options.length >= MAX) return;
      d.options.push(""); d.counts.push(0); d.notice = ""; d.error = ""; render();
      var last = document.querySelector('[data-opt-input="' + (d.options.length - 1) + '"]');
      if (last) last.focus();
    };
    document.querySelectorAll("[data-remove-option]").forEach(function (b) {
      b.onclick = function () {
        var i = Number(b.dataset.removeOption);
        if (d.options.length <= MIN) return;
        d.options.splice(i, 1); d.counts.splice(i, 1); d.selected = []; d.error = ""; render();
      };
    });
    document.querySelectorAll("[data-move]").forEach(function (b) {
      b.onclick = function () {
        var i = Number(b.dataset.move), j = i + Number(b.dataset.dir);
        if (j < 0 || j >= d.options.length) return;
        var tmp = d.options[i]; d.options[i] = d.options[j]; d.options[j] = tmp;
        var tc = d.counts[i]; d.counts[i] = d.counts[j] || 0; d.counts[j] = tc || 0;
        d.selected = []; d.error = ""; render();
      };
    });
    document.querySelectorAll("[data-mode]").forEach(function (b) {
      b.onclick = function () {
        d.multiple = b.dataset.mode === "multiple";
        d.selected = [];
        render();
      };
    });
    var bulkInput = document.querySelector("[data-bulk-input]");
    if (bulkInput) bulkInput.addEventListener("input", function () { d.bulk = bulkInput.value; });
    var bulkAdd = document.querySelector("[data-bulk-add]");
    if (bulkAdd) bulkAdd.onclick = function () {
      var lines = String(d.bulk || "").split(/[\n,;]+/).map(function (x) { return x.trim(); }).filter(Boolean);
      var room = MAX - d.options.length;
      if (!lines.length) { d.error = "Önce en az bir seçenek yazın."; render(); return; }
      if (room <= 0) { d.error = "En fazla " + MAX + " seçenek eklenebilir."; render(); return; }
      var added = 0;
      lines.forEach(function (line) {
        if (added >= room) return;
        if (d.options.indexOf(line) > -1) return;
        d.options.push(line.slice(0, MAXLEN)); d.counts.push(0); added++;
      });
      d.bulk = ""; d.notice = added + " seçenek eklendi."; d.error = ""; render();
    };
    document.querySelectorAll("[data-reset-demo]").forEach(function (b) {
      b.onclick = function () {
        var seed = seeds[active];
        d.question = seed.q; d.options = seed.opts.slice(); d.counts = seed.counts.slice(); d.multiple = !!seed.multiple; d.selected = []; d.step = 1; d.published = false; d.error = ""; d.notice = ""; d.bulk = ""; render();
      };
    });
    var wnext = document.querySelector("[data-wizard-next]");
    if (wnext) wnext.onclick = function () {
      if (d.step === 1) {
        if (d.question.trim().length < 3) { d.error = "Anket sorusu en az 3 karakter olmalı."; render(); return; }
        d.error = ""; d.step = 2; render();
      } else {
        if (d.options.filter(function (x) { return x.trim().length > 0; }).length < 2) { d.error = "En az iki boş olmayan seçenek girin."; render(); return; }
        d.error = ""; d.step = 3; render();
      }
    };
    var wback = document.querySelector("[data-wizard-back]");
    if (wback) wback.onclick = function () { d.error = ""; d.step = Math.max(1, d.step - 1); render(); };
    var wpublish = document.querySelector("[data-wizard-publish]");
    if (wpublish) wpublish.onclick = function () { d.published = true; d.counts = d.options.map(function () { return 0; }); d.selected = []; render(); };
    bindVotes();
  }
  window.addEventListener("hashchange", function () {
    var n = Number((location.hash || "").replace("#", ""));
    if (n >= 1 && n <= demos.length && n !== active) { active = n; render(); }
  });
  render();
})();
