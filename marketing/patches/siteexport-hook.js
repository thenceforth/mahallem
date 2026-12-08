const fs = require('fs');
function load(p) { return fs.readFileSync(p, 'utf8').replace(/\r\n/g, '\n'); }
function rep(s, a, b, label) { const n = s.split(a).length - 1; if (n !== 1) throw new Error(label + ': ' + n + ' eşleşme'); return s.replace(a, b); }

let app = load('prod/app.js');
app = rep(app, "syncHistory(); if (window.MHTips) {", "syncHistory(); if (window.MHSiteExport) { try { window.MHSiteExport.mount(state, api); } catch (_e) {} } if (window.MHTips) {", 'app hook');
fs.writeFileSync('prod/app.js', app);

let ex = load('prod/app-siteexport.js');
ex = rep(ex, "    var crumb = content.querySelector('.site-breadcrumb');\n    if (crumb && crumb.nextSibling) content.insertBefore(card, crumb.nextSibling); else content.insertBefore(card, content.firstChild);",
  "    var danger = content.querySelector('.group-danger-zone');\n    if (danger) content.insertBefore(card, danger); else content.appendChild(card);", 'placement');
fs.writeFileSync('prod/app-siteexport.js', ex);

let css = load('prod/styles.css');
css += `
/* Site verilerini Excel olarak indir */
.site-export-card{border-left:3px solid var(--green,#2f7d4f)}
.site-export-card .prod-note{font-size:13px;color:var(--muted,#5b6470);margin:8px 0 12px}
.site-export-next{display:flex;flex-wrap:wrap;align-items:center;gap:6px 12px;margin-top:14px;padding:12px 14px;border-radius:10px;background:#f2f8f4;font-size:14px}
.site-export-next[hidden]{display:none}
.site-export-next b{flex:0 0 100%}
.site-export-next span{flex:1 1 260px;color:var(--muted,#5b6470)}
`;
fs.writeFileSync('prod/styles.css', css);

let idx = load('prod/index.html');
idx = rep(idx, '<script src="app-tips.js?v=2"></script>', '<script src="app-tips.js?v=2"></script><script src="app-siteexport.js?v=1"></script>', 'index');
fs.writeFileSync('prod/index.html', idx);
console.log('ok');
