const fs = require('fs');
function rep(s, a, b, label) { const n = s.split(a).length - 1; if (n !== 1) throw new Error(label + ': ' + n + ' eşleşme'); return s.replace(a, b); }
let px = fs.readFileSync('prod/app-postx.js', 'utf8').replace(/\r\n/g, '\n');
px = rep(px, "        var rows = await rpc('mention_search', { p_q: t.q.trim() }) || [];",
  "        // yorum alanındaysa o paylaşıma yazmış kişiler de önerilir\n" +
  "        var art = el.closest && el.closest('[data-post-id]');\n" +
  "        var postId = el.dataset && el.dataset.cinput ? el.dataset.cinput : (art && (el.matches('[data-rinput]') || el.closest('.prod-comments')) ? art.dataset.postId : null);\n" +
  "        var rows = await rpc('mention_search', { p_q: t.q.trim(), p_post_id: postId || null }) || [];", 'search');
px = rep(px, "class=\"acct-link px-mention px-mention--' + (m.kind === 'institution' ? 'inst' : 'biz') + '\"",
  "class=\"acct-link px-mention px-mention--' + (m.kind === 'institution' ? 'inst' : m.kind === 'business' ? 'biz' : 'res') + '\"", 'cls');
px = rep(px, "    sug.innerHTML = '<div class=\"px-mention-head\">Etiketle</div>' +",
  "    sug.innerHTML = '<div class=\"px-mention-head\">Etiketle' + (sugItems.some(function (x) { return x.kind === 'resident'; }) ? ' · bu paylaşıma yazanlar ve kurumlar' : '') + '</div>' +", 'head');
fs.writeFileSync('prod/app-postx.js', px);
let feed = fs.readFileSync('prod/app-feed.js', 'utf8').replace(/\r\n/g, '\n');
feed = rep(feed, "'Bir yorum yaz… (@ ile etiketle)'", "'Bir yorum yaz… (@ ile bu paylaşıma yazanları, kurum veya işletmeleri etiketle)'", 'ph');
fs.writeFileSync('prod/app-feed.js', feed);
console.log('ok');
