const fs = require('fs');
function rep(s, a, b, label) { const n = s.split(a).length - 1; if (n !== 1) throw new Error(label + ': ' + n + ' eşleşme'); return s.replace(a, b); }
let px = fs.readFileSync('prod/app-postx.js', 'utf8').replace(/\r\n/g, '\n');
// Doğru yalnızca sakin paylaşımlarında ve paylaşımın ilindeki sakinlerde (kurum duyurusunda "Okudum" zaten var)
px = rep(px, "    var canConfirm = inResident() && !guest() && !own && !(x.original && x.original.author_id === me());",
  "    var src = x.original || p;\n    var residentPost = !src.institution_id && !src.business_id;\n    var canConfirm = residentPost && inResident() && !guest() && !own && x.can_comment !== false && !(x.original && x.original.author_id === me());", 'confirm rule');
px = rep(px, "      : (cnt ? '<span class=\"prod-post-action px-confirm px-ro\"", "      : (residentPost && cnt ? '<span class=\"prod-post-action px-confirm px-ro\"", 'ro rule');
fs.writeFileSync('prod/app-postx.js', px);
console.log('ok');
