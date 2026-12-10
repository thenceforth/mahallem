const fs = require('fs');
function load(p) { return fs.readFileSync(p, 'utf8').replace(/\r\n/g, '\n'); }
function rep(s, a, b, label, all) { const n = s.split(a).length - 1; if (all ? n < 1 : n !== 1) throw new Error(label + ': ' + n + ' eşleşme'); return all ? s.split(a).join(b) : s.replace(a, b); }
let px = load('prod/app-postx.js');
px = rep(px, "var x = p._x || {};", "var x = p._x || X[p.id] || {};", 'x', true);
px = rep(px, "    var b = e.target.closest && e.target.closest('[data-px]');\n    if (!b || !C) {\n",
  "    var b = e.target.closest && e.target.closest('[data-px]');\n    if (!b || !C) {\n      // menüdeki başka bir işlem (düzenle, sil, şikâyet, engelle) seçildiyse menüyü kapat\n      var inPop = e.target.closest && e.target.closest('.px-pop button, .px-pop a');\n      if (inPop) { var dd = inPop.closest('details'); if (dd) dd.open = false; }\n", 'close');
fs.writeFileSync('prod/app-postx.js', px);
console.log('ok');
