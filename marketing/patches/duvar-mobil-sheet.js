const fs = require('fs');
function rep(s, a, b, label) { const n = s.split(a).length - 1; if (n !== 1) throw new Error(label + ': ' + n + ' eşleşme'); return s.replace(a, b); }

let px = fs.readFileSync('prod/app-postx.js', 'utf8').replace(/\r\n/g, '\n');
px = rep(px, "  window.MHPostX = {",
`  /* Telefonda menüler alt menünün üstünde açılan bir alt sayfa (bottom sheet) olarak görünür */
  function mobile() { try { return window.matchMedia('(max-width: 760px)').matches; } catch (e) { return false; } }
  var sheetWrap = null;
  function closeSheet() {
    if (!sheetWrap) return;
    sheetWrap.remove(); sheetWrap = null;
    document.documentElement.classList.remove('px-sheet-lock');
  }
  function openSheet(d) {
    closeSheet();
    var pop = d.querySelector('.px-pop');
    if (!pop) return;
    var title = d.classList.contains('px-more') ? 'Diğer işlemler' : 'Paylaş';
    sheetWrap = document.createElement('div');
    sheetWrap.className = 'px-sheet-backdrop';
    sheetWrap.innerHTML = '<section class="px-sheet" role="dialog" aria-modal="true" aria-label="' + title + '"><div class="px-sheet-grip" aria-hidden="true"></div><div class="px-sheet-head"><b>' + title + '</b><button type="button" class="px-sheet-close" aria-label="Kapat">×</button></div><div class="px-sheet-body"></div></section>';
    var body = sheetWrap.querySelector('.px-sheet-body');
    Array.prototype.forEach.call(pop.children, function (orig) {
      if (orig.hidden) return;
      var clone = orig.cloneNode(true);
      clone.addEventListener('click', function (ev) {
        // data-px işlemleri belgeye düşen tıklamayla çalışır; diğerleri (düzenle, sil, şikâyet, engelle) asıl düğmeye iletilir
        if (!orig.dataset.px && orig.tagName !== 'A') { ev.preventDefault(); ev.stopPropagation(); closeSheet(); orig.click(); return; }
        setTimeout(closeSheet, 0);
      });
      body.appendChild(clone);
    });
    sheetWrap.addEventListener('click', function (ev) { if (ev.target === sheetWrap || ev.target.closest('.px-sheet-close')) closeSheet(); });
    document.body.appendChild(sheetWrap);
    document.documentElement.classList.add('px-sheet-lock');
    var first = sheetWrap.querySelector('.px-item'); if (first) first.focus();
  }
  document.addEventListener('toggle', function (e) {
    var d = e.target;
    if (!d || !d.matches || !d.matches('details.px-menu') || !d.open || !mobile()) return;
    d.open = false;
    openSheet(d);
  }, true);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeSheet(); });

  window.MHPostX = {`, 'sheet');
fs.writeFileSync('prod/app-postx.js', px);

let css = fs.readFileSync('prod/styles.css', 'utf8').replace(/\r\n/g, '\n');
css = rep(css, "@media (max-width: 560px) { .px-saved-btn span { display: none; } .px-pop { position: fixed; left: 10px !important; right: 10px !important; top: auto; bottom: 12px; max-width: none; min-width: 0; } }",
  "@media (max-width: 560px) { .px-saved-btn span { display: none; } }\n" +
  "/* Telefonda menü: alt menünün (tab bar) üstünde açılan alt sayfa */\n" +
  ".px-sheet-backdrop { position: fixed; inset: 0; z-index: 10010; background: rgba(20,28,24,.45); display: flex; align-items: flex-end; animation: pxFade .15s ease-out; }\n" +
  ".px-sheet { width: 100%; max-height: 82vh; overflow-y: auto; background: var(--prod-card); border-radius: 20px 20px 0 0; border-top: 1px solid var(--prod-line); padding: 8px 12px calc(16px + env(safe-area-inset-bottom)); box-shadow: 0 -18px 40px -20px rgba(0,0,0,.45); animation: pxUp .2s ease-out; }\n" +
  ".px-sheet-grip { width: 40px; height: 4px; border-radius: 99px; background: var(--prod-line); margin: 2px auto 8px; }\n" +
  ".px-sheet-head { display: flex; align-items: center; justify-content: space-between; padding: 2px 6px 8px; }\n" +
  ".px-sheet-head b { font-size: 16px; }\n" +
  ".px-sheet-close { width: 34px; height: 34px; border: 0; border-radius: 50%; background: color-mix(in srgb, var(--prod-ink) 6%, transparent); color: var(--prod-ink); font-size: 22px; line-height: 1; cursor: pointer; }\n" +
  ".px-sheet-body { display: grid; gap: 2px; }\n" +
  ".px-sheet .px-item { padding: 13px 10px; font-size: 15px; }\n" +
  ".px-sheet .px-item small { font-size: 12.5px; }\n" +
  "html.px-sheet-lock, html.px-sheet-lock body { overflow: hidden; }\n" +
  "@keyframes pxUp { from { transform: translateY(24px); opacity: .6; } to { transform: none; opacity: 1; } }\n" +
  "@keyframes pxFade { from { opacity: 0; } to { opacity: 1; } }\n" +
  "@media (prefers-reduced-motion: reduce) { .px-sheet, .px-sheet-backdrop { animation: none; } }", 'css');
fs.writeFileSync('prod/styles.css', css);
console.log('ok');
