/* Mahallemiz — duvar paylaşımlarında etkileşim: teyit, kaydet, paylaş, mahallemde paylaş, takip et, gizle, çözüldü.
   Kural: kimin teyit ettiği / kaydettiği hiçbir yerde gösterilmez; yalnızca toplam teyit sayısı. */
(function () {
  'use strict';
  // Paylaşılan bağlantıyla gelindiyse (?post=…) açılış adresi temizlenmeden önce yakala
  var pendingOpen = null;
  try { var qp = new URLSearchParams(location.search).get('post'); if (qp && /^[0-9a-f-]{36}$/i.test(qp)) pendingOpen = qp; } catch (e) {}

  var C = null;          // akış modülünün yardımcıları
  var X = {};            // paylaşım id -> etkileşim bilgisi
  var loading = {};
  var fetching = false;
  var CX = {};           // yorum id -> { count, mine }
  var MP = {}, MC = {};  // paylaşım / yorum id -> [{ kind, id, name }]
  var cFetching = false;
  var RESOLVABLE = { kayip: 'Bulundu', yardim: 'Yardım alındı', soru: 'Cevaplandı', duyuru: 'Çözüldü', sohbet: 'Çözüldü' };

  function setup(ctx) { C = ctx; }
  function st() { return C && C.state; }
  function inResident() { return !!C && !C.activeInstitutionAccount() && !C.currentBusinessAccount(); }
  function guest() { var s = st(); return !!(s && s.feed && s.feed.guestMode); }
  function me() { var s = st(); return s && s.session ? s.session.user_id : null; }
  function rpc(name, body) { return C.api('/rest/v1/rpc/' + name, { method: 'POST', body: JSON.stringify(body || {}) }); }
  function shareUrl(id) { return location.origin + '/paylasim?id=' + encodeURIComponent(id); }
  function origId(p) { return p.repost_of || p.id; }

  function mapRow(r) {
    if (!r) return r;
    if (r.institution_id && !r.institution) r.institution = { id: r.institution_id, name: r.institution_name, kind: r.institution_kind, avatar_url: r.institution_avatar_url, verified: r.institution_verified };
    if (r.business_id && !r.business) r.business = { id: r.business_id, name: r.business_name, kind: r.business_kind, avatar_url: r.business_avatar_url, verified: r.business_verified };
    return r;
  }

  function allPosts() {
    var s = st(); if (!s || !s.feed) return [];
    var list = (s.feed.posts || []).slice();
    if (s.feed.alt && s.feed.alt.posts) list = list.concat(s.feed.alt.posts);
    return list;
  }
  function applyAll() { allPosts().forEach(function (p) { if (X[p.id]) p._x = X[p.id]; }); }

  // Akış çizildikten sonra eksik etkileşim bilgisini tek istekte getir
  async function after() {
    var s = st();
    if (!C || !s || !s.session || s.view !== 'feed') return;
    if (pendingOpen && s.profile) { var id = pendingOpen; pendingOpen = null; open(id); return; }
    loadCommentThanks();
    if (fetching) return;
    var need = allPosts().filter(function (p) { return p && p.id && !X[p.id] && !loading[p.id]; }).map(function (p) { return p.id; });
    if (!need.length) { applyAll(); return; }
    need = need.slice(0, 80);
    fetching = true;
    need.forEach(function (id) { loading[id] = 1; });
    try {
      var both = await Promise.all([rpc('post_engagement', { p_post_ids: need }), rpc('content_mentions_for', { p_post_ids: need, p_comment_ids: [] }).catch(function () { return null; })]);
      var res = both[0] || {};
      need.forEach(function (id) { MP[id] = (both[1] && both[1].posts && both[1].posts[id]) || []; });
      var origs = [];
      Object.keys(res).forEach(function (k) { var o = res[k] && res[k].original; if (o && !MP[o.id] && origs.indexOf(o.id) < 0) origs.push(o.id); });
      if (origs.length) { try { var mo = await rpc('content_mentions_for', { p_post_ids: origs, p_comment_ids: [] }); origs.forEach(function (oid) { MP[oid] = (mo && mo.posts && mo.posts[oid]) || []; }); } catch (eo) {} }
      Object.keys(res).forEach(function (k) { X[k] = res[k]; if (X[k].original) mapRow(X[k].original); });
      need.forEach(function (id) { if (!X[id]) X[id] = { confirms: 0, my_confirm: false, saved: false, following: false, can_comment: true }; });
      applyAll();
      C.renderApp();
    } catch (e) {
      need.forEach(function (id) { delete loading[id]; });
    } finally { fetching = false; }
  }

  async function loadCommentThanks() {
    var s = st();
    if (cFetching || !s || !s.feed || !s.feed.comments) return;
    var ids = [];
    Object.keys(s.feed.comments).forEach(function (k) { (s.feed.comments[k] || []).forEach(function (c) { if (c && c.id && !CX[c.id]) ids.push(c.id); }); });
    if (!ids.length) return;
    ids = ids.slice(0, 300);
    cFetching = true;
    ids.forEach(function (id) { CX[id] = { count: 0, mine: false, pending: true }; });
    try {
      var both = await Promise.all([rpc('comment_thanks_info', { p_comment_ids: ids }), rpc('content_mentions_for', { p_post_ids: [], p_comment_ids: ids }).catch(function () { return null; })]);
      var res = both[0] || {};
      ids.forEach(function (id) { CX[id] = res[id] || { count: 0, mine: false }; MC[id] = (both[1] && both[1].comments && both[1].comments[id]) || []; });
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

  function rich(text, list) {
    var html = C.esc(text || '');
    if (!list || !list.length) return html;
    list.slice().sort(function (a, b) { return String(b.name).length - String(a.name).length; }).forEach(function (m) {
      var needle = '@' + C.esc(m.name);
      var low = html.toLocaleLowerCase('tr-TR'), n = needle.toLocaleLowerCase('tr-TR');
      var out = '', i = 0, j;
      while ((j = low.indexOf(n, i)) >= 0) {
        // önceki bir etiketin içinde değilse değiştir
        var before = html.slice(0, j);
        if ((before.match(/<button/g) || []).length > (before.match(/<\/button>/g) || []).length) { out += html.slice(i, j + n.length); i = j + n.length; continue; }
        out += html.slice(i, j) + '<button type="button" class="acct-link px-mention px-mention--' + (m.kind === 'institution' ? 'inst' : m.kind === 'business' ? 'biz' : 'res') + '" data-acct="' + C.esc(m.kind + ':' + m.id) + '">' + html.slice(j, j + n.length) + '</button>';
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
    var m = v.match(/(^|\s)@([^\s@][^@\n]{0,40})$/);
    if (!m) return null;
    var q = m[2];
    if (q.split(/\s+/).length > 4) return null;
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
    sug.innerHTML = '<div class="px-mention-head">Etiketle' + (sugItems.some(function (x) { return x.kind === 'resident'; }) ? ' · bu paylaşıma yazanlar ve kurumlar' : '') + '</div>' + sugItems.map(function (x, i) {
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
        // yorum alanındaysa o paylaşıma yazmış kişiler de önerilir
        var art = el.closest && el.closest('[data-post-id]');
        var postId = el.dataset && el.dataset.cinput ? el.dataset.cinput : (art && (el.matches('[data-rinput]') || el.closest('.prod-comments')) ? art.dataset.postId : null);
        var rows = await rpc('mention_search', { p_q: t.q.trim(), p_post_id: postId || null }) || [];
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

  /* ---------- çizim ---------- */
  function ic(n, s) { return C.icon(n, s || 13); }

  function shareMenu(p) {
    var id = origId(p);
    var x = p._x || X[p.id] || {};
    var canRepost = inResident() && !guest() && C.canWriteFeed() && p.author_id !== me() && !(x.original && x.original.author_id === me())
      && !x.reposted && !p.repost_of && !p.institution_id && !p.business_id;
    var s = st();
    var myHood = s && s.profile ? s.profile.active_hood_id : null;
    if (canRepost && myHood && Number(p.hood_id) === Number(myHood)) canRepost = false;
    return '<details class="px-menu"><summary class="prod-post-action" aria-label="Paylaş">' + ic('share') + '<span>Paylaş</span></summary><div class="px-pop" role="menu">' +
      '<button type="button" class="px-item" data-px="share" data-px-id="' + C.esc(id) + '">' + ic('share') + '<span><b>Bağlantıyı paylaş</b><small>Herkes açabilir; yorumlar görünmez</small></span></button>' +
      '<button type="button" class="px-item" data-px="copy" data-px-id="' + C.esc(id) + '">' + ic('link') + '<span><b>Bağlantıyı kopyala</b></span></button>' +
      (canRepost ? '<button type="button" class="px-item" data-px="repost" data-px-id="' + C.esc(id) + '">' + ic('repost') + '<span><b>Mahallemde paylaş</b><small>Kendi mahalle akışına taşınır, yorumları taşınmaz</small></span></button>' : '') +
      '</div></details>';
  }

  // Ana eylem satırı: Yorumlar · Doğru · Kaydet · Paylaş · ⋯
  function bar(p, extra) {
    if (!C) return '';
    var x = p._x || X[p.id] || {};
    var own = p.author_id === me() && !p.institution_id && !p.business_id;
    var cnt = Number(x.confirms) || 0;
    var src = x.original || p;
    var residentPost = !src.institution_id && !src.business_id;
    var canConfirm = residentPost && inResident() && !guest() && !own && x.can_comment !== false && !(x.original && x.original.author_id === me());
    var confirmBtn = canConfirm
      ? '<button type="button" class="prod-post-action px-confirm' + (x.my_confirm ? ' on' : '') + '" data-px="confirm" data-px-id="' + C.esc(p.id) + '" aria-pressed="' + (x.my_confirm ? 'true' : 'false') + '" title="Teşekkür et (kim bastığı görünmez)" aria-label="Teşekkürler"><span class="px-emoji" aria-hidden="true">🙏</span><span>Teşekkürler</span>' + (cnt ? '<b class="prod-post-action-count">' + cnt + '</b>' : '') + '</button>'
      : (residentPost && cnt ? '<span class="prod-post-action px-confirm px-ro" title="Kaç kişinin teşekkür ettiği"><span class="px-emoji" aria-hidden="true">🙏</span><span>' + cnt + ' teşekkür</span></span>' : '');
    var saveBtn = inResident() ? '<button type="button" class="prod-post-action px-save' + (x.saved ? ' on' : '') + '" data-px="save" data-px-id="' + C.esc(p.id) + '" aria-pressed="' + (x.saved ? 'true' : 'false') + '">' + ic('bookmark') + '<span>' + (x.saved ? 'Kaydedildi' : 'Kaydet') + '</span></button>' : '';
    var more = [];
    if (inResident()) {
      more.push('<button type="button" class="px-item" data-px="follow" data-px-id="' + C.esc(p.id) + '">' + ic('bell') + '<span><b>' + (x.following ? 'Takibi bırak' : 'Takip et') + '</b><small>' + (x.following ? 'Yeni yorum bildirimi gelmez' : 'Yeni yorum gelince haber ver') + '</small></span></button>');
      if (!own) more.push('<button type="button" class="px-item" data-px="hide" data-px-id="' + C.esc(p.id) + '">' + ic('x') + '<span><b>Bu paylaşımı gizle</b><small>Yalnızca senin akışından kalkar</small></span></button>');
    }
    var cat = p.category || 'sohbet';
    if (own && inResident() && !guest() && !p.repost_of && RESOLVABLE[cat]) {
      more.push(p.resolved_at
        ? '<button type="button" class="px-item" data-px="unresolve" data-px-id="' + C.esc(p.id) + '">' + ic('refresh') + '<span><b>Yeniden aç</b><small>“' + RESOLVABLE[cat] + '” işaretini kaldır</small></span></button>'
        : '<button type="button" class="px-item" data-px="resolve" data-px-id="' + C.esc(p.id) + '" data-px-label="' + C.esc(RESOLVABLE[cat]) + '">' + ic('check') + '<span><b>' + RESOLVABLE[cat] + ' olarak işaretle</b><small>Paylaşım kapanmış görünür</small></span></button>');
    }
    if (own && p.repost_of) more.push('<button type="button" class="px-item px-danger" data-px="unrepost" data-px-id="' + C.esc(p.id) + '">' + ic('trash') + '<span><b>Paylaşımı geri al</b><small>Mahalle akışından kaldırılır</small></span></button>');
    var menuExtra = extra || '';
    var moreMenu = (more.length || menuExtra) ? '<details class="px-menu px-more"><summary class="prod-post-action" aria-label="Diğer işlemler">' + ic('more', 16) + '<span class="px-sr">Diğer</span></summary><div class="px-pop" role="menu">' + more.join('') + menuExtra + '</div></details>' : '';
    return confirmBtn + saveBtn + shareMenu(p) + moreMenu;
  }

  function resolvedLabel(p) { return RESOLVABLE[p.category || 'sohbet'] || 'Çözüldü'; }

  // Yeniden paylaşım kartı: üstte kim paylaştı, altında orijinal paylaşım olduğu gibi
  function renderRepost(p) {
    var x = p._x || X[p.id] || {};
    var o = x.original;
    var who = C.publicName(p.author_display || 'Komşu');
    var head = '<div class="px-repost-head">' + ic('repost', 13) + '<span><b>' + C.esc(who) + '</b> mahallede paylaştı</span><time>' + C.esc(C.timeAgo(p.created_at)) + '</time></div>';
    if (!o) return '<article class="prod-post px-repost" data-post-id="' + C.esc(p.id) + '">' + head + '<div class="px-embed px-embed--loading">Paylaşım yükleniyor…</div></article>';
    var name = o.institution ? o.institution.name : o.business ? o.business.name : C.publicName(o.author_display || 'Komşu');
    var badge = o.institution ? ' ' + C.verifyBadge('✓ Resmî', 'Onaylı kurum') : o.business ? ' ' + C.verifyBadge('✓ Onaylı işletme', 'Onaylı işletme') : (o.author_verified ? ' ' + C.verifyBadge('✓ Onaylı', 'Onaylı sakin') : '');
    var catLabels = { sohbet: 'Sohbet', duyuru: 'Duyuru', etkinlik: 'Etkinlik', yardim: 'Yardım', kayip: 'Kayıp', anket: 'Anket', soru: 'Soru' };
    var cc = Number(o.comment_count) || 0;
    return '<article class="prod-post px-repost" data-post-id="' + C.esc(p.id) + '">' + head +
      '<button type="button" class="px-embed" data-px="open" data-px-id="' + C.esc(o.id) + '">' +
        '<span class="px-embed-top"><b>' + C.esc(name) + '</b>' + badge + '<span class="prod-post-cat prod-post-cat--' + C.esc(o.category || 'sohbet') + '">' + C.esc(catLabels[o.category] || o.category || '') + '</span>' +
        (o.resolved_at ? '<span class="prod-post-resolved">✓ ' + C.esc(RESOLVABLE[o.category] || 'Çözüldü') + '</span>' : '') + '</span>' +
        '<span class="px-embed-body">' + rich(o.body, MP[o.id]) + '</span>' +
        '<span class="px-embed-foot">' + ic('pin', 12) + ' ' + C.esc([o.hood_name, o.hood_ilce, o.hood_il].filter(Boolean).join(', ')) + ' · ' + C.esc(C.timeAgo(o.created_at)) + '</span>' +
      '</button>' +
      '<div class="prod-post-actions"><button type="button" class="prod-post-action" data-px="open" data-px-id="' + C.esc(o.id) + '">' + ic('message', 14) + '<span>Yorumlar</span>' + (cc ? '<b class="prod-post-action-count">' + cc + '</b>' : '') + '</button>' + bar(p) + '</div></article>';
  }

  // Tek paylaşım ya da Kaydettiklerim görünümü (akışın içinde)
  function renderAlt(renderPost) {
    var a = st().feed.alt;
    var back = '<button type="button" class="prod-back" data-px="back">' + ic('back', 16) + '<span>Akışa dön</span></button>';
    if (a.mode === 'saved') {
      var list = a.loading ? '<section class="prod-card"><div class="prod-empty">Yükleniyor…</div></section>'
        : a.error ? '<p class="prod-error">' + C.esc(a.error) + '</p>'
        : (a.posts || []).length ? a.posts.map(function (p) { return '<section class="prod-card prod-feed-card">' + renderPost(p) + '</section>'; }).join('')
        : '<section class="prod-card"><div class="prod-empty"><b>Henüz kaydettiğin paylaşım yok</b>Bir paylaşımdaki “Kaydet” düğmesiyle buraya eklersin. Kaydettiklerini yalnızca sen görürsün.</div></section>';
      return '<div class="prod-page-h"><div>' + back + '<p class="prod-eyebrow">Yalnızca sen görürsün</p><h1 class="prod-title">Kaydettiklerim</h1></div></div><div class="prod-feed-list">' + list + '</div>';
    }
    var body = a.loading ? '<section class="prod-card"><div class="prod-empty">Paylaşım yükleniyor…</div></section>'
      : a.error ? '<section class="prod-card"><div class="prod-empty"><b>Paylaşım açılamadı</b>' + C.esc(a.error) + '</div></section>'
      : '<section class="prod-card prod-feed-card">' + renderPost(a.posts[0]) + '</section>';
    var p = a.posts && a.posts[0];
    var where = p ? [p.hood_name, p.hood_ilce, p.hood_il].filter(Boolean).join(', ') : '';
    return '<div class="prod-page-h"><div>' + back + '<p class="prod-eyebrow">' + C.esc(where || 'Paylaşım') + '</p><h1 class="prod-title">Paylaşım</h1></div></div><div class="prod-feed-list">' + body + '</div>';
  }

  // Başka ilin paylaşımı: yorum yazılamaz
  function commentLocked(p) {
    var x = p._x || X[p.id] || {};
    if (x.can_comment === false) return '<div class="prod-comment-locked">Bu paylaşım başka bir ilde. Yorum yazmak yalnızca o ildeki sakinlere açık; sen okuyabilirsin.</div>';
    return '';
  }

  /* ---------- işlemler ---------- */
  async function open(id) {
    var s = st();
    s.view = 'feed';
    s.feed.alt = { mode: 'post', id: id, loading: true, posts: [] };
    C.renderApp();
    window.scrollTo(0, 0);
    try {
      var p = await rpc('post_view', { p_post_id: id });
      if (!p) throw new Error('Bu paylaşım kaldırılmış ya da artık yayında değil.');
      mapRow(p);
      // etkileşim bilgisi taze getirilsin; o gelene kadar yorum izni ve teyit sayısı buradan
      delete X[p.id]; delete loading[p.id];
      p._x = { can_comment: !!p.can_comment, confirms: Number(p.confirm_count) || 0 };
      s.feed.alt = { mode: 'post', id: p.id, loading: false, posts: [p] };
      p.comment_count = Number(p.comment_count) || 0;
      if (p.can_read) C.loadComments(p.id); else C.renderApp();
    } catch (e) {
      s.feed.alt = { mode: 'post', id: id, loading: false, posts: [], error: e.message || 'Paylaşım açılamadı.' };
      C.renderApp();
    }
  }
  async function openSaved() {
    var s = st();
    s.view = 'feed';
    s.feed.alt = { mode: 'saved', loading: true, posts: [] };
    C.renderApp();
    window.scrollTo(0, 0);
    try {
      var rows = await rpc('my_saved_posts', { p_limit: 60 }) || [];
      rows.forEach(mapRow);
      rows.forEach(function (r) { delete X[r.id]; delete loading[r.id]; });
      s.feed.alt = { mode: 'saved', loading: false, posts: rows };
    } catch (e) { s.feed.alt = { mode: 'saved', loading: false, posts: [], error: e.message || 'Kaydedilenler yüklenemedi.' }; }
    C.renderApp();
  }
  function closeAlt() { var s = st(); if (s.feed) s.feed.alt = null; C.renderApp(); }

  async function toggle(id, kind, on) {
    var x = X[id] || (X[id] = {});
    var prev = JSON.parse(JSON.stringify(x));
    if (kind === 'confirm') { x.my_confirm = on; x.confirms = Math.max(0, (Number(x.confirms) || 0) + (on ? 1 : -1)); }
    if (kind === 'save') x.saved = on;
    if (kind === 'follow') x.following = on;
    syncSiblings(id, x);
    C.renderApp();
    try {
      var r = await rpc('post_toggle', { p_post_id: id, p_kind: kind, p_on: on });
      if (kind === 'confirm' && r && r.count != null) { x.confirms = Number(r.count); syncSiblings(id, x); C.renderApp(); }
      if (kind === 'save') C.toast(on ? 'Kaydedildi. Profil menüsündeki “Kaydettiklerim”de bulursun.' : 'Kaydedilenlerden çıkarıldı.');
      if (kind === 'follow') C.toast(on ? 'Takip ediyorsun. Yeni yorum gelince haber vereceğiz.' : 'Takibi bıraktın.');
    } catch (e) {
      X[id] = prev; syncSiblings(id, prev); C.renderApp();
      C.toast(e.message || 'İşlem yapılamadı.');
    }
  }
  // Aynı orijinali gösteren kartlar (paylaşımın kendisi ve yeniden paylaşımları) aynı durumu göstersin
  function syncSiblings(id, x) {
    allPosts().forEach(function (p) {
      if (p.id === id || origId(p) === id || (X[id] && X[id].original && X[id].original.id === origId(p))) {
        var t = X[p.id] || (X[p.id] = {});
        ['my_confirm', 'confirms', 'saved', 'following'].forEach(function (k) { if (k in x) t[k] = x[k]; });
        p._x = t;
      }
    });
  }

  async function hide(id) {
    var ok = await C.siteConfirm({ title: 'Paylaşım gizlensin mi?', text: 'Bu paylaşım yalnızca senin akışından kalkar; başkaları görmeye devam eder. Uygunsuzsa “Şikâyet” kullan.', confirmLabel: 'Gizle', cancelLabel: 'Vazgeç' });
    if (!ok) return;
    try {
      await rpc('post_toggle', { p_post_id: id, p_kind: 'hide', p_on: true });
      var s = st();
      s.feed.posts = (s.feed.posts || []).filter(function (p) { return p.id !== id; });
      if (s.feed.alt && s.feed.alt.posts) s.feed.alt.posts = s.feed.alt.posts.filter(function (p) { return p.id !== id; });
      C.renderApp();
      C.toast('Paylaşım akışından gizlendi.');
    } catch (e) { C.toast(e.message || 'Gizlenemedi.'); }
  }

  async function share(id) {
    var url = shareUrl(id);
    if (navigator.share) {
      try { await navigator.share({ title: 'Mahallemiz’de bir paylaşım', url: url }); return; } catch (e) { if (e && e.name === 'AbortError') return; }
    }
    copy(id);
  }
  async function copy(id) {
    var url = shareUrl(id);
    try { await navigator.clipboard.writeText(url); C.toast('Bağlantı kopyalandı. Açan kişi yorumları göremez.'); }
    catch (e) { window.prompt && C.toast(url); }
  }

  async function repost(id) {
    var ok = await C.siteConfirm({ title: 'Mahallende paylaşılsın mı?', text: 'Paylaşım olduğu gibi kendi mahalle akışına gelir; yazarın adı ve orijinal paylaşım görünür, yorumları taşınmaz. İstediğin zaman geri alabilirsin.', confirmLabel: 'Mahallemde paylaş', cancelLabel: 'Vazgeç' });
    if (!ok) return;
    try {
      await rpc('post_repost', { p_post_id: id });
      if (X[id]) X[id].reposted = true;
      syncSiblings(id, { reposted: true });
      closeAltSilently();
      await C.loadFeed();
      C.renderApp();
      C.toast('Mahallende paylaşıldı.');
    } catch (e) { C.toast(e.message || 'Paylaşılamadı.'); }
  }
  function closeAltSilently() { var s = st(); if (s.feed) s.feed.alt = null; }

  async function unrepost(id) {
    var ok = await C.siteConfirm({ title: 'Paylaşımı geri al?', text: 'Mahalle akışından kaldırılır. Orijinal paylaşım etkilenmez.', confirmLabel: 'Geri al', cancelLabel: 'Vazgeç', danger: true });
    if (!ok) return;
    try {
      await C.api('/rest/v1/posts?id=eq.' + encodeURIComponent(id), { method: 'DELETE' });
      await C.loadFeed(); C.renderApp();
      C.toast('Paylaşım geri alındı.');
    } catch (e) { C.toast(e.message || 'Geri alınamadı.'); }
  }

  async function resolve(id, on, label) {
    if (on) {
      var ok = await C.siteConfirm({ title: (label || 'Çözüldü') + ' olarak işaretlensin mi?', text: 'Paylaşım akışta kapanmış görünür. İstersen yeniden açabilirsin.', confirmLabel: 'İşaretle', cancelLabel: 'Vazgeç' });
      if (!ok) return;
    }
    try {
      await rpc('resolve_post', { p_post_id: id, p_resolved: !!on });
      var now = on ? new Date().toISOString() : null;
      allPosts().forEach(function (p) { if (p.id === id) p.resolved_at = now; });
      C.renderApp();
      C.toast(on ? 'İşaretlendi.' : 'Paylaşım yeniden açıldı.');
    } catch (e) { C.toast(e.message || 'İşaretlenemedi.'); }
  }

  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-px]');
    if (!b || !C) {
      // menüdeki başka bir işlem (düzenle, sil, şikâyet, engelle) seçildiyse menüyü kapat
      var inPop = e.target.closest && e.target.closest('.px-pop button, .px-pop a');
      if (inPop) { var dd = inPop.closest('details'); if (dd) dd.open = false; }
      // dışarı tıklayınca açık menüleri kapat
      document.querySelectorAll('details.px-menu[open]').forEach(function (d) { if (!d.contains(e.target)) d.open = false; });
      return;
    }
    var k = b.dataset.px, id = b.dataset.pxId;
    var menu = b.closest('details.px-menu'); if (menu) menu.open = false;
    if (k === 'confirm') { e.preventDefault(); var xc = X[id] || {}; toggle(id, 'confirm', !xc.my_confirm); }
    else if (k === 'cthanks') { e.preventDefault(); toggleCommentThanks(id); }
    else if (k === 'save') { e.preventDefault(); var xs = X[id] || {}; toggle(id, 'save', !xs.saved); }
    else if (k === 'follow') { e.preventDefault(); var xf = X[id] || {}; toggle(id, 'follow', !xf.following); }
    else if (k === 'hide') { e.preventDefault(); hide(id); }
    else if (k === 'share') { e.preventDefault(); share(id); }
    else if (k === 'copy') { e.preventDefault(); copy(id); }
    else if (k === 'repost') { e.preventDefault(); repost(id); }
    else if (k === 'unrepost') { e.preventDefault(); unrepost(id); }
    else if (k === 'resolve') { e.preventDefault(); resolve(id, true, b.dataset.pxLabel); }
    else if (k === 'unresolve') { e.preventDefault(); resolve(id, false); }
    else if (k === 'open') { e.preventDefault(); open(id); }
    else if (k === 'saved') { e.preventDefault(); openSaved(); }
    else if (k === 'back') { e.preventDefault(); closeAlt(); }
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') document.querySelectorAll('details.px-menu[open]').forEach(function (d) { d.open = false; });
  });

  /* Telefonda menüler alt menünün üstünde açılan bir alt sayfa (bottom sheet) olarak görünür */
  function mobile() { try { return window.matchMedia('(max-width: 760px)').matches; } catch (e) { return false; } }
  var sheetWrap = null;
  function closeSheet() {
    if (!sheetWrap) return;
    sheetWrap.remove(); sheetWrap = null;
    document.documentElement.classList.remove('px-sheet-lock');
  }
  function openSheet(d) {
    closeSheet();
    var pop = d.querySelector('.px-pop');
    if (!pop) return;
    var title = d.classList.contains('px-more') ? 'Diğer işlemler' : 'Paylaş';
    sheetWrap = document.createElement('div');
    sheetWrap.className = 'px-sheet-backdrop';
    sheetWrap.innerHTML = '<section class="px-sheet" role="dialog" aria-modal="true" aria-label="' + title + '"><div class="px-sheet-grip" aria-hidden="true"></div><div class="px-sheet-head"><b>' + title + '</b><button type="button" class="px-sheet-close" aria-label="Kapat">×</button></div><div class="px-sheet-body"></div></section>';
    var body = sheetWrap.querySelector('.px-sheet-body');
    Array.prototype.forEach.call(pop.children, function (orig) {
      if (orig.hidden) return;
      var clone = orig.cloneNode(true);
      clone.addEventListener('click', function (ev) {
        // data-px işlemleri belgeye düşen tıklamayla çalışır; diğerleri (düzenle, sil, şikâyet, engelle) asıl düğmeye iletilir
        if (!orig.dataset.px && orig.tagName !== 'A') { ev.preventDefault(); ev.stopPropagation(); closeSheet(); orig.click(); return; }
        setTimeout(closeSheet, 0);
      });
      body.appendChild(clone);
    });
    sheetWrap.addEventListener('click', function (ev) { if (ev.target === sheetWrap || ev.target.closest('.px-sheet-close')) closeSheet(); });
    document.body.appendChild(sheetWrap);
    document.documentElement.classList.add('px-sheet-lock');
    var first = sheetWrap.querySelector('.px-item'); if (first) first.focus();
  }
  document.addEventListener('toggle', function (e) {
    var d = e.target;
    if (!d || !d.matches || !d.matches('details.px-menu') || !d.open || !mobile()) return;
    d.open = false;
    openSheet(d);
  }, true);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeSheet(); });

  // Profil → Bildirimler: yorum / etiket e-postası aç-kapat
  document.addEventListener('change', async function (e) {
    var el = e.target;
    if (!C || !el || !el.matches || !el.matches('[data-email-pref="activity"]')) return;
    var on = !!el.checked;
    try {
      await rpc('set_email_activity', { p_on: on });
      var s = st(); if (s && s.profile) s.profile.email_activity = on;
      C.toast(on ? 'Yorum ve etiket e-postaları açıldı.' : 'Yorum ve etiket e-postaları kapatıldı.');
    } catch (er) { el.checked = !on; C.toast(er.message || 'Tercih kaydedilemedi.'); }
  });

  window.MHPostX = { rich: rich, postBody: postBody, commentBody: commentBody, commentThanks: commentThanks, setup: setup, after: after, bar: bar, renderRepost: renderRepost, renderAlt: renderAlt, commentLocked: commentLocked, resolvedLabel: resolvedLabel, open: open, openSaved: openSaved, closeAlt: closeAlt, mapRow: mapRow };
})();
