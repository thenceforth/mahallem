const fs = require('fs');
function rep(s, a, b, label) { const n = s.split(a).length - 1; if (n !== 1) throw new Error(label + ': ' + n + ' eşleşme'); return s.replace(a, b); }

let px = fs.readFileSync('prod/app-postx.js', 'utf8').replace(/\r\n/g, '\n');
// yorum teşekkürleri: önbellek, getirme, çizim, tıklama
px = rep(px, "  var fetching = false;\n",
  "  var fetching = false;\n  var CX = {};           // yorum id -> { count, mine }\n  var cFetching = false;\n", 'vars');
px = rep(px, "    if (fetching) return;\n    var need = allPosts()",
  "    loadCommentThanks();\n    if (fetching) return;\n    var need = allPosts()", 'after hook');
px = rep(px, "  /* ---------- çizim ---------- */",
`  async function loadCommentThanks() {
    var s = st();
    if (cFetching || !s || !s.feed || !s.feed.comments) return;
    var ids = [];
    Object.keys(s.feed.comments).forEach(function (k) { (s.feed.comments[k] || []).forEach(function (c) { if (c && c.id && !CX[c.id]) ids.push(c.id); }); });
    if (!ids.length) return;
    ids = ids.slice(0, 300);
    cFetching = true;
    ids.forEach(function (id) { CX[id] = { count: 0, mine: false, pending: true }; });
    try {
      var res = await rpc('comment_thanks_info', { p_comment_ids: ids }) || {};
      ids.forEach(function (id) { CX[id] = res[id] || { count: 0, mine: false }; });
      C.renderApp();
    } catch (e) { ids.forEach(function (id) { delete CX[id]; }); }
    finally { cFetching = false; }
  }
  function commentThanks(c) {
    if (!C || !c || !c.id) return '';
    var x = CX[c.id] || {};
    var cnt = Number(x.count) || 0;
    var own = c.author_id === me();
    var can = inResident() && !guest() && !own;
    if (!can) return cnt ? '<span class="prod-comment-action px-cthanks px-ro" title="Kaç kişinin teşekkür ettiği"><span class="px-emoji" aria-hidden="true">🙏</span> ' + cnt + '</span>' : '';
    return '<button type="button" class="prod-comment-action px-cthanks' + (x.mine ? ' on' : '') + '" data-px="cthanks" data-px-id="' + C.esc(c.id) + '" aria-pressed="' + (x.mine ? 'true' : 'false') + '" title="Teşekkür et (kim bastığı görünmez)"><span class="px-emoji" aria-hidden="true">🙏</span> Teşekkürler' + (cnt ? ' <b>' + cnt + '</b>' : '') + '</button>';
  }
  async function toggleCommentThanks(id) {
    var x = CX[id] || (CX[id] = { count: 0, mine: false });
    var prev = { count: x.count, mine: x.mine };
    x.mine = !x.mine; x.count = Math.max(0, (Number(x.count) || 0) + (x.mine ? 1 : -1));
    C.renderApp();
    try {
      var r = await rpc('comment_thanks_toggle', { p_comment_id: id, p_on: x.mine });
      if (r && r.count != null) { x.count = Number(r.count); C.renderApp(); }
    } catch (e) { CX[id] = prev; C.renderApp(); C.toast(e.message || 'İşlem yapılamadı.'); }
  }

  /* ---------- çizim ---------- */`, 'funcs');
px = rep(px, "    else if (k === 'save') {", "    else if (k === 'cthanks') { e.preventDefault(); toggleCommentThanks(id); }\n    else if (k === 'save') {", 'click');
px = rep(px, "  window.MHPostX = { setup: setup,", "  window.MHPostX = { commentThanks: commentThanks, setup: setup,", 'export');
fs.writeFileSync('prod/app-postx.js', px);

// yorum satırına düğme
let feed = fs.readFileSync('prod/app-feed.js', 'utf8').replace(/\r\n/g, '\n');
feed = rep(feed, "      var actions = '';\n      if (own) {",
  "      var actions = window.MHPostX ? window.MHPostX.commentThanks(c) : '';\n      if (own) {", 'comment row');
fs.writeFileSync('prod/app-feed.js', feed);

let css = fs.readFileSync('prod/styles.css', 'utf8').replace(/\r\n/g, '\n');
css += "\n/* Yorumda teşekkür */\n.px-cthanks { display: inline-flex; align-items: center; gap: 4px; }\n.px-cthanks b { font-weight: 700; }\n.px-cthanks.on { color: var(--prod-brand); }\n.px-cthanks.on .px-emoji { filter: none; transform: scale(1.12); }\n.px-cthanks .px-emoji { font-size: 13px; }\n.px-cthanks.px-ro { cursor: default; }\n";
fs.writeFileSync('prod/styles.css', css);
console.log('ok');
