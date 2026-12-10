const fs = require('fs');
function rep(s, a, b, label) { const n = s.split(a).length - 1; if (n !== 1) throw new Error(label + ': ' + n + ' eşleşme'); return s.replace(a, b); }
let px = fs.readFileSync('prod/app-postx.js', 'utf8').replace(/\r\n/g, '\n');
px = rep(px, "      Object.keys(res).forEach(function (k) { var o = res[k] && res[k].original; if (o && !MP[o.id]) need.push(o.id); });\n",
  "      var origs = [];\n      Object.keys(res).forEach(function (k) { var o = res[k] && res[k].original; if (o && !MP[o.id] && origs.indexOf(o.id) < 0) origs.push(o.id); });\n" +
  "      if (origs.length) { try { var mo = await rpc('content_mentions_for', { p_post_ids: origs, p_comment_ids: [] }); origs.forEach(function (oid) { MP[oid] = (mo && mo.posts && mo.posts[oid]) || []; }); } catch (eo) {} }\n", 'origs');
fs.writeFileSync('prod/app-postx.js', px);
console.log('ok');
