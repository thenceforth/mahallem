const fs = require('fs');
function rep(s, a, b, label) { const n = s.split(a).length - 1; if (n !== 1) throw new Error(label + ': ' + n + ' eşleşme'); return s.replace(a, b); }

let f = fs.readFileSync('functions/paylasim.js', 'utf8').replace(/\r\n/g, '\n');
f = rep(f, "    const set = (attr) => ({ element(el) { el.setAttribute('content', attr); } });\n",
  "    const set = (attr) => ({ element(el) { el.setAttribute('content', attr); } });\n" +
  "    const origin = new URL(request.url).origin;\n" +
  "    const ver = String(p.edited_at || p.created_at || '').replace(/[^0-9]/g, '').slice(0, 14) + (p.resolved_at ? 'r' : '');\n" +
  "    const image = origin + '/og/paylasim?id=' + encodeURIComponent(p.id) + '&v=' + ver;\n" +
  "    const pageUrl = origin + '/paylasim?id=' + encodeURIComponent(p.id);\n", 'vars');
f = rep(f, "      .on('meta[name=\"description\"]', set(desc))\n",
  "      .on('meta[name=\"description\"]', set(desc))\n" +
  "      .on('meta[property=\"og:image\"]', set(image))\n" +
  "      .on('head', { element(el) { el.append('<meta property=\"og:url\" content=\"' + pageUrl + '\"><meta property=\"og:image:width\" content=\"1200\"><meta property=\"og:image:height\" content=\"630\"><meta property=\"og:image:type\" content=\"image/png\"><meta name=\"twitter:image\" content=\"' + image + '\">', { html: true }); } })\n", 'image');
fs.writeFileSync('functions/paylasim.js', f);

let px = fs.readFileSync('prod/app-postx.js', 'utf8').replace(/\r\n/g, '\n');
const a = px.indexOf("      '<a class=\"px-item\" href=\"https://wa.me/?text=");
const b = px.indexOf("\n", a);
if (a < 0) throw new Error('wa satırı yok');
px = px.slice(0, a) + px.slice(b + 1);
fs.writeFileSync('prod/app-postx.js', px);
console.log('ok');
