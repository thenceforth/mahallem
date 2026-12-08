const fs = require('fs');
function load(p) { return fs.readFileSync(p, 'utf8').replace(/\r\n/g, '\n'); }
function rep(s, a, b, label) { const n = s.split(a).length - 1; if (n !== 1) throw new Error(label + ': ' + n + ' eşleşme'); return s.replace(a, b); }
let css = load('prod/styles.css');

// 1) Site yönetimi açıkken Mahallemiz logosu, menü ve üst düğmeler gizlenmesin; yalnızca sağ sütun kalksın.
css = rep(css,
  "/* Site yönetimi açıkken uygulama kabuğunu sadeleştir: tek gezinme alanı kalsın */\n" +
  "body:has(.site-admin) .prod-shell { grid-template-columns: minmax(0, 1fr); }\n" +
  "body:has(.site-admin) .prod-shell-side, body:has(.site-admin) .prod-shell-rail { display: none !important; }\n",
  "/* Site yönetimi açıkken sağ sütun kalkar; Mahallemiz logosu, ana menü ve üst düğmeler yerinde kalır */\n" +
  "body:has(.site-admin) .prod-shell { grid-template-columns: 238px minmax(0, 1fr); }\n" +
  "body:has(.site-admin) .prod-shell-rail { display: none !important; }\n", 'shell');

// 2) Başlık satırı: "Geri" kendi satırında, altında logo + site adı. v2'deki "nowrap" bunu bozuyordu:
//    site adı sıfır genişliğe sıkışıp harf harf alt alta diziliyor, logo ekran dışına itiliyordu (üstteki büyük boşluk).
css = rep(css, ".site-admin--v2 .site-admin-head { flex-wrap: nowrap; align-items: center; }",
  ".site-admin--v2 .site-admin-head { flex-wrap: wrap; align-items: center; row-gap: 0; margin-top: 4px; }", 'head wrap');
css += "\n/* Site yönetimi başlığı: geri düğmesinden sonra logo, ad ve tam ekran aynı satırda */\n" +
  ".site-admin--v2 .site-admin-head > .prod-back { margin: 0 100% 10px 0; }\n" +
  ".site-admin--v2 .site-admin-head-b { flex: 1 1 200px; min-width: 0; }\n" +
  ".site-admin--v2 .site-admin-head-b h1 { overflow-wrap: anywhere; }\n" +
  "@media (max-width: 1100px) { body:has(.site-admin) .prod-shell { grid-template-columns: 210px minmax(0, 1fr); } }\n";
fs.writeFileSync('prod/styles.css', css);
console.log('ok');
