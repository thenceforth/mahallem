const fs = require('fs');
function rep(s, a, b, label) { const n = s.split(a).length - 1; if (n !== 1) throw new Error(label + ': ' + n + ' eşleşme'); return s.replace(a, b); }
// Statik sayfa ayrı adla durur; /paylasim adresini fonksiyon karşılar ve önizleme bilgisini ekler
fs.renameSync('prod/paylasim.html', 'prod/paylasim-sayfa.html');
let f = fs.readFileSync('functions/paylasim.js', 'utf8').replace(/\r\n/g, '\n');
f = rep(f, "  const res = await context.next();\n",
  "  const page = new URL('/paylasim-sayfa', request.url);\n  let res = await env.ASSETS.fetch(new Request(page.toString(), { headers: request.headers }));\n  if (res.status >= 300 && res.status < 400 && res.headers.get('location')) res = await env.ASSETS.fetch(new Request(new URL(res.headers.get('location'), page).toString()));\n", 'asset');
fs.writeFileSync('functions/paylasim.js', f);
console.log('ok');
