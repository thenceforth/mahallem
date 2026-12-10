const fs = require('fs');
function rep(s, a, b, label) { const n = s.split(a).length - 1; if (n !== 1) throw new Error(label + ': ' + n + ' eşleşme'); return s.replace(a, b); }
let px = fs.readFileSync('prod/app-postx.js', 'utf8').replace(/\r\n/g, '\n');
px = rep(px, "'</b> mahallesinde paylaştı</span>", "'</b> mahallede paylaştı</span>", 'label');
fs.writeFileSync('prod/app-postx.js', px);
let sw = fs.readFileSync('prod/sw.js', 'utf8').replace(/\r\n/g, '\n');
const m = sw.match(/const CACHE = 'mahallemiz-shell-v(\d+)';/);
sw = sw.replace(m[0], "const CACHE = 'mahallemiz-shell-v" + (Number(m[1]) + 1) + "';");
sw = rep(sw, "'/app-siteexport.js',", "'/app-siteexport.js', '/app-postx.js',", 'sw');
fs.writeFileSync('prod/sw.js', sw);
console.log('ok');
