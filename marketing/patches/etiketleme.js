const fs = require('fs');
function rep(s, a, b, label) { const n = s.split(a).length - 1; if (n !== 1) throw new Error(label + ': ' + n + ' eşleşme'); return s.replace(a, b); }

/* ---------- app-postx.js: etiket gösterimi + @ önerileri ---------- */
let px = fs.readFileSync('prod/app-postx.js', 'utf8').replace(/\r\n/g, '\n');
px = rep(px, "  var CX = {};           // yorum id -> { count, mine }\n",
  "  var CX = {};           // yorum id -> { count, mine }\n  var MP = {}, MC = {};  // paylaşım / yorum id -> [{ kind, id, name }]\n", 'vars');
// paylaşım etiketlerini etkileşimle birlikte getir
px = rep(px, "      var res = await rpc('post_engagement', { p_post_ids: need }) || {};\n",
  "      var both = await Promise.all([rpc('post_engagement', { p_post_ids: need }), rpc('content_mentions_for', { p_post_ids: need, p_comment_ids: [] }).catch(function () { return null; })]);\n" +
  "      var res = both[0] || {};\n" +
  "      need.forEach(function (id) { MP[id] = (both[1] && both[1].posts && both[1].posts[id]) || []; });\n" +
  "      Object.keys(res).forEach(function (k) { var o = res[k] && res[k].original; if (o && !MP[o.id]) need.push(o.id); });\n", 'post mentions');
// yorum etiketleri teşekkürlerle birlikte
px = rep(px, "      var res = await rpc('comment_thanks_info', { p_comment_ids: ids }) || {};\n      ids.forEach(function (id) { CX[id] = res[id] || { count: 0, mine: false }; });\n",
  "      var both = await Promise.all([rpc('comment_thanks_info', { p_comment_ids: ids }), rpc('content_mentions_for', { p_post_ids: [], p_comment_ids: ids }).catch(function () { return null; })]);\n" +
  "      var res = both[0] || {};\n" +
  "      ids.forEach(function (id) { CX[id] = res[id] || { count: 0, mine: false }; MC[id] = (both[1] && both[1].comments && both[1].comments[id]) || []; });\n", 'comment mentions');
// metni etiketlerle çiz
px = rep(px, "  /* ---------- çizim ---------- */",
`  function rich(text, list) {
    var html = C.esc(text || '');
    if (!list || !list.length) return html;
    list.slice().sort(function (a, b) { return String(b.name).length - String(a.name).length; }).forEach(function (m) {
      var needle = '@' + C.esc(m.name);
      var low = html.toLocaleLowerCase('tr-TR'), n = needle.toLocaleLowerCase('tr-TR');
      var out = '', i = 0, j;
      while ((j = low.indexOf(n, i)) >= 0) {
        // önceki bir etiketin içinde değilse değiştir
        var before = html.slice(0, j);
        if ((before.match(/<button/g) || []).length > (before.match(/<\\/button>/g) || []).length) { out += html.slice(i, j + n.length); i = j + n.length; continue; }
        out += html.slice(i, j) + '<button type="button" class="acct-link px-mention px-mention--' + (m.kind === 'institution' ? 'inst' : 'biz') + '" data-acct="' + C.esc(m.kind + ':' + m.id) + '">' + html.slice(j, j + n.length) + '</button>';
        i = j + n.length;
      }
      html = out + html.slice(i);
    });
    return html;
  }
  function postBody(p) { return rich(p.body, MP[p.id]); }
  function commentBody(c) { return rich(c.body, MC[c.id]); }

  /* ---------- @ ile kurum / işletme önerisi ---------- */
  var MENTION_FIELDS = '#post-body, #biz-post-body, #inst-announce-body, #edit-body, [data-cinput], [data-rinput], #comment-edit-input, .prod-comment-edit input, .prod-comment-edit textarea';
  var sug = null, sugField = null, sugItems = [], sugIndex = 0, sugTimer = null, sugSeq = 0;
  function tokenAt(el) {
    var pos = el.selectionStart, v = el.value.slice(0, pos);
    var m = v.match(/(^|\\s)@([^\\s@][^@\\n]{0,40})$/);
    if (!m) return null;
    var q = m[2];
    if (q.split(/\\s+/).length > 4) return null;
    return { q: q, start: pos - q.length - 1, end: pos };
  }
  function closeSug() { if (sug) sug.remove(); sug = null; sugField = null; sugItems = []; }
  function placeSug() {
    if (!sug || !sugField) return;
    var r = sugField.getBoundingClientRect();
    sug.style.left = Math.max(8, Math.min(r.left, window.innerWidth - sug.offsetWidth - 8)) + 'px';
    var below = r.bottom + 6, h = sug.offsetHeight;
    sug.style.top = (below + h > window.innerHeight - 70 ? Math.max(8, r.top - h - 6) : below) + 'px';
  }
  function drawSug() {
    if (!sugItems.length) { closeSug(); return; }
    if (!sug) { sug = document.createElement('div'); sug.className = 'px-mention-pop'; sug.setAttribute('role', 'listbox'); document.body.appendChild(sug); }
    sug.innerHTML = '<div class="px-mention-head">Etiketle</div>' + sugItems.map(function (x, i) {
      var av = x.avatar ? '<img src="' + C.esc(x.avatar) + '" alt="">' : C.esc(String(x.name || '?').charAt(0).toLocaleUpperCase('tr-TR'));
      return '<button type="button" class="px-mention-item' + (i === sugIndex ? ' on' : '') + '" data-mi="' + i + '" role="option" aria-selected="' + (i === sugIndex) + '"><span class="px-mention-av">' + av + '</span><span><b>' + C.esc(x.name) + '</b><small>' + C.esc(x.sub || '') + '</small></span></button>';
    }).join('');
    placeSug();
  }
  function pick(i) {
    var x = sugItems[i], el = sugField;
    if (!x || !el) return;
    var t = tokenAt(el);
    if (!t) { closeSug(); return; }
    var ins = '@' + x.name + ' ';
    el.value = el.value.slice(0, t.start) + ins + el.value.slice(t.end);
    var caret = t.start + ins.length;
    el.focus(); el.setSelectionRange(caret, caret);
    el.dispatchEvent(new Event('input', { bubbles: true }));
    closeSug();
  }
  document.addEventListener('input', function (e) {
    var el = e.target;
    if (!C || !el || !el.matches || !el.matches(MENTION_FIELDS)) return;
    var t = tokenAt(el);
    if (!t || t.q.trim().length < 1) { if (sugField === el) closeSug(); return; }
    clearTimeout(sugTimer);
    var seq = ++sugSeq;
    sugTimer = setTimeout(async function () {
      try {
        var rows = await rpc('mention_search', { p_q: t.q.trim() }) || [];
        if (seq !== sugSeq) return;
        sugField = el; sugItems = rows; sugIndex = 0; drawSug();
      } catch (er) { closeSug(); }
    }, 180);
  });
  document.addEventListener('keydown', function (e) {
    if (!sug || e.target !== sugField) return;
    if (e.key === 'ArrowDown') { e.preventDefault(); sugIndex = (sugIndex + 1) % sugItems.length; drawSug(); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); sugIndex = (sugIndex - 1 + sugItems.length) % sugItems.length; drawSug(); }
    else if (e.key === 'Enter' || e.key === 'Tab') { e.preventDefault(); e.stopPropagation(); pick(sugIndex); }
    else if (e.key === 'Escape') { closeSug(); }
  }, true);
  document.addEventListener('mousedown', function (e) {
    var it = e.target.closest && e.target.closest('.px-mention-item');
    if (it) { e.preventDefault(); pick(Number(it.dataset.mi)); return; }
    if (sug && !sug.contains(e.target) && e.target !== sugField) closeSug();
  }, true);
  window.addEventListener('scroll', placeSug, true);
  window.addEventListener('resize', placeSug);

  /* ---------- çizim ---------- */`, 'funcs');
// yeniden paylaşım kartında da etiketler
px = rep(px, "'<span class=\"px-embed-body\">' + C.esc(o.body || '') + '</span>'", "'<span class=\"px-embed-body\">' + rich(o.body, MP[o.id]) + '</span>'", 'embed');
px = rep(px, "  window.MHPostX = { commentThanks: commentThanks,", "  window.MHPostX = { postBody: postBody, commentBody: commentBody, commentThanks: commentThanks,", 'export');
fs.writeFileSync('prod/app-postx.js', px);

/* ---------- app-feed.js: gövdeler + ipucu ---------- */
let feed = fs.readFileSync('prod/app-feed.js', 'utf8').replace(/\r\n/g, '\n');
feed = rep(feed, "'<div class=\"prod-post-body\">' + esc(p.body) + '</div>'", "'<div class=\"prod-post-body\">' + (window.MHPostX ? window.MHPostX.postBody(p) : esc(p.body)) + '</div>'", 'post body');
feed = rep(feed, "'<div class=\"prod-comment-body\">' + esc(c.body) + '</div>'", "'<div class=\"prod-comment-body\">' + (window.MHPostX ? window.MHPostX.commentBody(c) : esc(c.body)) + '</div>'", 'comment body');
feed = rep(feed, "placeholder=\"Ne paylaşmak istersin?\"", "placeholder=\"Ne paylaşmak istersin? @ ile işletme veya kurum etiketleyebilirsin\"", 'ph post');
feed = rep(feed, "'Bir yorum yaz…'", "'Bir yorum yaz… (@ ile etiketle)'", 'ph comment');
fs.writeFileSync('prod/app-feed.js', feed);

let css = fs.readFileSync('prod/styles.css', 'utf8').replace(/\r\n/g, '\n');
css += `
/* İşletme / kurum etiketleri */
.px-mention { display: inline; padding: 0 2px; margin: 0; border: 0; border-radius: 5px; background: color-mix(in srgb, var(--prod-brand) 10%, transparent); color: var(--prod-brand); font: inherit; font-weight: 650; cursor: pointer; }
.px-mention:hover { background: color-mix(in srgb, var(--prod-brand) 18%, transparent); text-decoration: none; }
.px-mention-pop { position: fixed; z-index: 10020; width: min(320px, calc(100vw - 16px)); max-height: 300px; overflow-y: auto; padding: 6px; border: 1px solid var(--prod-line); border-radius: 14px; background: var(--prod-card); box-shadow: 0 18px 44px -18px rgba(21,32,25,.45); }
.px-mention-head { padding: 4px 8px 6px; color: var(--prod-muted); font-size: 11.5px; font-weight: 650; }
.px-mention-item { display: flex; align-items: center; gap: 10px; width: 100%; padding: 8px; border: 0; border-radius: 10px; background: transparent; color: var(--prod-ink); font: inherit; text-align: left; cursor: pointer; }
.px-mention-item.on, .px-mention-item:hover { background: color-mix(in srgb, var(--prod-brand) 9%, transparent); }
.px-mention-item b { display: block; font-size: 14px; font-weight: 650; }
.px-mention-item small { display: block; color: var(--prod-muted); font-size: 12px; }
.px-mention-av { width: 32px; height: 32px; flex: none; display: grid; place-items: center; border-radius: 9px; overflow: hidden; background: var(--prod-brand-soft); color: var(--prod-brand); font-weight: 750; }
.px-mention-av img { width: 100%; height: 100%; object-fit: cover; }
`;
fs.writeFileSync('prod/styles.css', css);
console.log('ok');
