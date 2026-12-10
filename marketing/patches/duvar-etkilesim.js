const fs = require('fs');
function load(p) { return fs.readFileSync(p, 'utf8').replace(/\r\n/g, '\n'); }
function rep(s, a, b, label, all) { const n = s.split(a).length - 1; if (all ? n < 1 : n !== 1) throw new Error(label + ': ' + n + ' eşleşme'); return all ? s.split(a).join(b) : s.replace(a, b); }

/* ---------- app-postx.js düzeltmeleri ---------- */
let px = load('prod/app-postx.js');
px = rep(px, "      X[p.id] = Object.assign({}, X[p.id] || {}, { can_comment: !!p.can_comment, confirms: p.confirm_count });\n      delete X[p.id].fetched;\n      delete loading[p.id];\n      delete X[p.id];\n",
  "      // etkileşim bilgisi taze getirilsin; o gelene kadar yorum izni ve teyit sayısı buradan\n      delete X[p.id]; delete loading[p.id];\n      p._x = { can_comment: !!p.can_comment, confirms: Number(p.confirm_count) || 0 };\n", 'open');
px = rep(px, "var back = '<button type=\"button\" class=\"prod-back\" data-px=\"back\">' + ic('chevron-right', 16).replace('chevron-right', 'chevron-left') + '<span>Akışa dön</span></button>';",
  "var back = '<button type=\"button\" class=\"prod-back\" data-px=\"back\">' + ic('back', 16) + '<span>Akışa dön</span></button>';", 'back');
px = rep(px, "+ ic('download') + '<span>' + (x.saved ? 'Kaydedildi' : 'Kaydet')", "+ ic('bookmark') + '<span>' + (x.saved ? 'Kaydedildi' : 'Kaydet')", 'save icon');
px = rep(px, "<summary class=\"prod-post-action\" aria-label=\"Paylaş\">' + ic('send') +", "<summary class=\"prod-post-action\" aria-label=\"Paylaş\">' + ic('share') +", 'share icon');
px = rep(px, "data-px=\"share\" data-px-id=\"' + C.esc(id) + '\">' + ic('send')", "data-px=\"share\" data-px-id=\"' + C.esc(id) + '\">' + ic('share')", 'share item');
px = rep(px, "data-px=\"copy\" data-px-id=\"' + C.esc(id) + '\">' + ic('layers')", "data-px=\"copy\" data-px-id=\"' + C.esc(id) + '\">' + ic('link')", 'copy icon');
px = rep(px, "data-px=\"repost\" data-px-id=\"' + C.esc(id) + '\">' + ic('refresh')", "data-px=\"repost\" data-px-id=\"' + C.esc(id) + '\">' + ic('repost')", 'repost icon');
px = rep(px, "aria-label=\"Diğer işlemler\">' + ic('layers') + '<span class=\"px-sr\">Diğer</span>", "aria-label=\"Diğer işlemler\">' + ic('more', 16) + '<span class=\"px-sr\">Diğer</span>", 'more icon');
px = rep(px, "var head = '<div class=\"px-repost-head\">' + ic('refresh', 13)", "var head = '<div class=\"px-repost-head\">' + ic('repost', 13)", 'repost head');
fs.writeFileSync('prod/app-postx.js', px);

/* ---------- app.js: yeni simgeler, kabuğa bağlama ---------- */
let app = load('prod/app.js');
app = rep(app, "    var paths = {\n      home: ",
  "    var paths = {\n" +
  "      bookmark: '<path d=\"M6 3h12a1 1 0 0 1 1 1v17l-7-4.5L5 21V4a1 1 0 0 1 1-1z\"/>',\n" +
  "      share: '<circle cx=\"18\" cy=\"5\" r=\"2.6\"/><circle cx=\"6\" cy=\"12\" r=\"2.6\"/><circle cx=\"18\" cy=\"19\" r=\"2.6\"/><path d=\"m8.3 10.8 7.4-4.3M8.3 13.2l7.4 4.3\"/>',\n" +
  "      repost: '<path d=\"M17 2.5 20.5 6 17 9.5\"/><path d=\"M3.5 11V9a3 3 0 0 1 3-3h14\"/><path d=\"M7 21.5 3.5 18 7 14.5\"/><path d=\"M20.5 13v2a3 3 0 0 1-3 3h-14\"/>',\n" +
  "      link: '<path d=\"M10 14a4.5 4.5 0 0 0 6.4 0l3-3a4.5 4.5 0 0 0-6.4-6.4l-1 1\"/><path d=\"M14 10a4.5 4.5 0 0 0-6.4 0l-3 3a4.5 4.5 0 0 0 6.4 6.4l1-1\"/>',\n" +
  "      more: '<circle cx=\"5\" cy=\"12\" r=\"1.4\"/><circle cx=\"12\" cy=\"12\" r=\"1.4\"/><circle cx=\"19\" cy=\"12\" r=\"1.4\"/>',\n" +
  "      back: '<path d=\"m15 18-6-6 6-6\"/>',\n" +
  "      home: ", 'icons');
// Bildirimden doğrudan ilgili paylaşımı aç
app = rep(app, "        if (view) go(view); else renderApp();\n      };\n    });\n  }",
  "        if (view && view.indexOf('post:') === 0 && window.MHPostX) { window.MHPostX.open(view.slice(5)); return; }\n        if (view) go(view); else renderApp();\n      };\n    });\n  }", 'notif open');
// Ekran çizildikten sonra etkileşim bilgisini getir
app = rep(app, "syncHistory(); if (window.MHSiteExport) {", "syncHistory(); if (window.MHPostX) { try { window.MHPostX.after(); } catch (_px) {} } if (window.MHSiteExport) {", 'render hook');
// Akışa dönünce açık tek paylaşım görünümü kapansın
app = rep(app, "  function updatePostState(postId, patch) {\n    [state.feed.posts || [], state.events.items || []].forEach(function (list) {",
  "  function updatePostState(postId, patch) {\n    [state.feed.posts || [], state.events.items || [], (state.feed.alt && state.feed.alt.posts) || []].forEach(function (list) {", 'updatePostState');
// "Çözüldü" onayı artık app-postx içinde; eski düğme yalnızca geriye dönük
app = rep(app, "title: 'İlanı kapat?', text: 'Bu kayıp/yardım ilanı “Bulundu” olarak işaretlenecek. Akışta kapanmış görünecek.', confirmLabel: 'Bulundu olarak kapat'",
  "title: 'Paylaşım kapatılsın mı?', text: 'Paylaşım çözüldü olarak işaretlenecek. Akışta kapanmış görünecek.', confirmLabel: 'Çözüldü olarak işaretle'", 'resolve text');
fs.writeFileSync('prod/app.js', app);

/* ---------- app-feed.js: eylem satırı, yeniden paylaşım, tek paylaşım, yorum kuralı ---------- */
let feed = load('prod/app-feed.js');
// modüle yardımcıları ver
feed = rep(feed, "  function inResidentContext() { return !activeInstitutionAccount() && !currentBusinessAccount(); }\n",
  "  function inResidentContext() { return !activeInstitutionAccount() && !currentBusinessAccount(); }\n" +
  "  if (window.MHPostX) window.MHPostX.setup({ state: state, api: api, esc: esc, icon: icon, toast: toast, siteConfirm: siteConfirm, renderApp: renderApp, loadFeed: loadFeed, loadComments: function (id) { return loadComments(id); }, timeAgo: timeAgo, publicName: publicName, verifyBadge: verifyBadge, canWriteFeed: canWriteFeed, activeInstitutionAccount: activeInstitutionAccount, currentBusinessAccount: currentBusinessAccount });\n", 'setup');
// tek paylaşım / kaydettiklerim görünümü
feed = rep(feed, "    function renderFeed() {\n      var f = state.feed;\n",
  "    function renderFeed() {\n      var f = state.feed;\n      if (f.alt && window.MHPostX) return window.MHPostX.renderAlt(renderPost);\n", 'alt');
// kaydettiklerim düğmesi arama satırında
feed = rep(feed, "          (f.search ? '<button class=\"prod-feed-search-clear\" id=\"feed-clear\" type=\"button\" aria-label=\"Aramayı temizle\">' + icon('x', 14) + '</button>' : '') +\n        '</form>' +\n",
  "          (f.search ? '<button class=\"prod-feed-search-clear\" id=\"feed-clear\" type=\"button\" aria-label=\"Aramayı temizle\">' + icon('x', 14) + '</button>' : '') +\n        '</form>' +\n" +
  "        (inResidentContext() ? '<button type=\"button\" class=\"prod-btn ghost sm px-saved-btn\" data-px=\"saved\">' + icon('bookmark', 14) + '<span>Kaydettiklerim</span></button>' : '') +\n", 'saved btn');
// yeniden paylaşım kartı
feed = rep(feed, "      if (state.feed.editId === p.id) return renderEditPost(p);\n",
  "      if (state.feed.editId === p.id) return renderEditPost(p);\n      if (p.repost_of && window.MHPostX) return window.MHPostX.renderRepost(p);\n", 'repost');
// çözüldü etiketi türe göre
feed = rep(feed, "(resolved ? '<span class=\"prod-post-resolved\">✓ Bulundu</span>' : '')",
  "(resolved ? '<span class=\"prod-post-resolved\">✓ ' + esc(window.MHPostX ? window.MHPostX.resolvedLabel(p) : 'Bulundu') + '</span>' : '')", 'resolved label');
// eylem satırı: Yorumlar · Doğru · Kaydet · Paylaş · ⋯ (şikâyet, engelle, düzenle, sil menüye)
const oldActions = feed.slice(feed.indexOf("        '<div class=\"prod-post-actions\"><button class=\"prod-post-action prod-post-action--comments\""), feed.indexOf("        (comments !== undefined ? '<div class=\"prod-comments\">"));
if (oldActions.length < 200) throw new Error('eylem satırı bulunamadı');
const newActions =
"        (function () {\n" +
"          var menu = '';\n" +
"          if (!inst && !biz && !p.poll_options && !state.feed.guestMode && p.author_id === state.session.user_id && inResidentContext()) menu += '<button type=\"button\" class=\"px-item\" data-edit-post=\"' + p.id + '\">' + icon('edit', 13) + '<span><b>Düzenle</b></span></button>';\n" +
"          if (!inst && !biz && !state.feed.guestMode && p.author_id === state.session.user_id && inResidentContext()) menu += '<button type=\"button\" class=\"px-item px-danger\" data-delete-post=\"' + p.id + '\">' + icon('trash', 13) + '<span><b>Sil</b></span></button>';\n" +
"          if (canManageInstPost) menu += '<button type=\"button\" class=\"px-item\" data-inst-post-edit=\"' + p.id + '\">' + icon('edit', 13) + '<span><b>Düzenle</b></span></button><button type=\"button\" class=\"px-item px-danger\" data-inst-post-delete=\"' + p.id + '\">' + icon('trash', 13) + '<span><b>Sil</b></span></button>';\n" +
"          if (canManageBizPost) menu += '<button type=\"button\" class=\"px-item\" data-biz-post-edit=\"' + p.id + '\">' + icon('edit', 13) + '<span><b>Düzenle</b></span></button><button type=\"button\" class=\"px-item px-danger\" data-biz-post-delete=\"' + p.id + '\">' + icon('trash', 13) + '<span><b>Sil</b></span></button>';\n" +
"          if (p.author_id !== state.session.user_id || inst || biz) menu += '<button type=\"button\" class=\"px-item\" data-report=\"' + p.id + '\">' + icon('flag', 13) + '<span><b>Şikâyet et</b><small>Kurallara aykırıysa yönetime bildir</small></span></button>';\n" +
"          if (!inst && !biz && p.author_id !== state.session.user_id) menu += '<button type=\"button\" class=\"px-item\" data-block-user=\"' + p.author_id + '\">' + icon('x', 13) + '<span><b>Yazarı engelle</b><small>Paylaşımlarını görmezsin</small></span></button>';\n" +
"          return '<div class=\"prod-post-actions\"><button class=\"prod-post-action prod-post-action--comments\" data-comments=\"' + p.id + '\">' + icon('message', 14) + '<span>Yorumlar</span>' + (commentCount > 0 ? '<b class=\"prod-post-action-count\">' + commentCount + '</b>' : '') + '</button>' +\n" +
"            (window.MHPostX ? window.MHPostX.bar(p, menu) : '<button class=\"prod-post-action\" data-report=\"' + p.id + '\">' + icon('flag', 13) + '<span>Şikâyet</span></button>') + '</div>';\n" +
"        })() +\n";
feed = feed.replace(oldActions, newActions);
// başka ilin paylaşımında yorum yazılamaz
feed = rep(feed, "          (canWriteHere()\n            ? '<form class=\"prod-comment-composer\"",
  "          (window.MHPostX && window.MHPostX.commentLocked(p) ? window.MHPostX.commentLocked(p) : canWriteHere()\n            ? '<form class=\"prod-comment-composer\"", 'comment lock');
fs.writeFileSync('prod/app-feed.js', feed);

/* ---------- stil ---------- */
let css = load('prod/styles.css');
css += `
/* Duvar etkileşimleri: doğru, kaydet, paylaş, menü, yeniden paylaşım */
.prod-post-actions { flex-wrap: wrap; }
.px-confirm.on, .px-save.on { color: var(--prod-brand); border-color: color-mix(in srgb, var(--prod-brand) 40%, transparent); background: color-mix(in srgb, var(--prod-brand) 9%, transparent); }
.px-confirm.px-ro { cursor: default; opacity: .85; }
.px-menu { position: relative; display: inline-block; }
.px-menu > summary { list-style: none; cursor: pointer; }
.px-menu > summary::-webkit-details-marker { display: none; }
.px-menu[open] > summary { color: var(--prod-ink); }
.px-more > summary { padding-left: 9px; padding-right: 9px; }
.px-sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); }
.px-pop { position: absolute; z-index: 40; top: calc(100% + 6px); left: 0; min-width: 250px; max-width: min(320px, 86vw); padding: 6px; border: 1px solid var(--prod-line); border-radius: 14px; background: var(--prod-card); box-shadow: 0 18px 44px -18px rgba(21,32,25,.45); display: grid; gap: 2px; }
.px-more .px-pop { left: auto; right: 0; }
.px-item { display: flex; align-items: flex-start; gap: 10px; width: 100%; padding: 9px 10px; border: 0; border-radius: 10px; background: transparent; color: var(--prod-ink); font: inherit; font-size: 13.5px; text-align: left; text-decoration: none; cursor: pointer; }
.px-item:hover, .px-item:focus-visible { background: color-mix(in srgb, var(--prod-brand) 8%, transparent); outline: none; }
.px-item svg { flex: none; margin-top: 2px; color: var(--prod-muted); }
.px-item span { display: grid; gap: 1px; min-width: 0; }
.px-item b { font-weight: 650; }
.px-item small { color: var(--prod-muted); font-size: 11.5px; line-height: 1.35; }
.px-item.px-danger, .px-item.px-danger svg { color: var(--prod-danger, #b3261e); }
.px-repost-head { display: flex; align-items: center; gap: 7px; color: var(--prod-muted); font-size: 12.5px; margin-bottom: 9px; }
.px-repost-head b { color: var(--prod-ink); font-weight: 650; }
.px-repost-head time { margin-left: auto; }
.px-embed { display: grid; gap: 7px; width: 100%; padding: 13px 14px; border: 1px solid var(--prod-line); border-radius: 14px; background: color-mix(in srgb, var(--prod-ink) 2.5%, transparent); color: var(--prod-ink); font: inherit; text-align: left; cursor: pointer; }
.px-embed:hover { border-color: color-mix(in srgb, var(--prod-brand) 45%, var(--prod-line)); }
.px-embed--loading { color: var(--prod-muted); font-size: 13px; cursor: default; }
.px-embed-top { display: flex; align-items: center; flex-wrap: wrap; gap: 7px; font-size: 13.5px; }
.px-embed-body { white-space: pre-wrap; overflow-wrap: anywhere; font-size: 14.5px; line-height: 1.55; display: -webkit-box; -webkit-line-clamp: 8; -webkit-box-orient: vertical; overflow: hidden; }
.px-embed-foot { display: flex; align-items: center; gap: 5px; color: var(--prod-muted); font-size: 12px; }
.px-repost .prod-post-actions { margin-top: 10px; }
.px-saved-btn { display: inline-flex; align-items: center; gap: 6px; white-space: nowrap; }
.prod-feed-tools { display: flex; align-items: center; gap: 8px; }
.prod-feed-tools .prod-feed-search { flex: 1; min-width: 0; }
@media (max-width: 560px) { .px-saved-btn span { display: none; } .px-pop { position: fixed; left: 10px !important; right: 10px !important; top: auto; bottom: 12px; max-width: none; min-width: 0; } }
`;
fs.writeFileSync('prod/styles.css', css);

/* ---------- index: modülü app-auth'tan önce yükle (paylaşılan bağlantı adresi silinmeden yakalansın) ---------- */
let idx = load('prod/index.html');
idx = rep(idx, '<script src="app-auth.js?v=', '<script src="app-postx.js?v=1"></script><script src="app-auth.js?v=', 'index');
fs.writeFileSync('prod/index.html', idx);
console.log('ok');
