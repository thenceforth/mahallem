(function () {
  'use strict';
  // Belediyeye talep / şikayet modülü (uygulama içi görünüm: view = 'talep').
  // app.js içinden window.MHMods.complaints(ctx) ile kurulur.
  // Gizlilik: talepler varsayılan olarak yalnızca kurum + talep sahibi arasındadır. Kurum yayına alırsa
  // sınırlarındaki sakinler kimlik gösterilmeden görür ve yazabilir.
  window.MHMods = window.MHMods || {};
  window.MHMods.complaints = function (ctx) {
    var state = ctx.state, api = ctx.api, esc = ctx.esc, icon = ctx.icon, toast = ctx.toast;
    var CATS = [['yol', 'Yol / kaldırım'], ['temizlik', 'Temizlik'], ['aydinlatma', 'Aydınlatma'], ['su', 'Su / altyapı'], ['park', 'Park'], ['guvenlik', 'Güvenlik'], ['diger', 'Diğer']];
    var CAT_LABEL = {}; CATS.forEach(function (c) { CAT_LABEL[c[0]] = c[1]; });
    var STATUS = { open: ['Açık', 'new'], in_progress: ['İşlemde', 'reviewing'], resolved: ['Çözüldü', 'resolved'], closed: ['Kapatıldı', 'closed'] };
    var STATUS_ORDER = ['open', 'in_progress', 'resolved', 'closed'];

    function S() {
      if (!state.complaints) state.complaints = { loading: false, error: '', targets: [], mine: [], pub: [], inbox: [], filter: 'active', cat: 'diger', draft: { title: '', body: '' }, busy: false, formNote: '', quota: null, openId: null, threadId: null, threads: {}, confirmDel: null };
      return state.complaints;
    }
    function rpc(name, body) { return api('/rest/v1/rpc/' + name, { method: 'POST', body: JSON.stringify(body || {}) }); }
    function fmt(iso) { try { var d = new Date(iso); return d.toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' }) + ' ' + d.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' }); } catch (e) { return ''; } }
    function pill(status) { var x = STATUS[status] || [status, 'new']; return '<span class="site-status-pill ' + x[1] + '">' + esc(x[0]) + '</span>'; }
    function inst() { return ctx.activeInstitution(); }
    function find(list, id) { return list.filter(function (x) { return x.id === id; })[0]; }
    function findAny(id) { var c = S(); return find(c.inbox, id) || find(c.mine, id) || find(c.pub, id); }

    async function load() {
      var c = S();
      c.loading = true; c.error = '';
      try {
        var i = inst();
        if (i) {
          c.inbox = (await rpc('institution_complaints', { p_institution_id: i.id })) || [];
        } else {
          var r = await Promise.all([rpc('complaint_targets', {}), rpc('my_complaints', {}), rpc('public_complaints', {})]);
          c.targets = r[0] || []; c.mine = r[1] || []; c.pub = (r[2] || []).filter(function (x) { return !x.mine; });
          try { c.quota = await rpc('complaint_quota', {}); } catch (eq) { c.quota = null; }
        }
      } catch (e) { c.error = e.message || 'Talepler yüklenemedi.'; }
      c.loading = false;
    }

    async function loadThread(id) {
      var c = S();
      c.threads[id] = c.threads[id] || { items: [], loading: true };
      c.threads[id].loading = true;
      try { c.threads[id].items = (await rpc('complaint_thread', { p_id: id })) || []; } catch (e) { toast(e.message || 'Mesajlar yüklenemedi.'); }
      c.threads[id].loading = false;
    }

    function recipientLine(c) {
      if (!c.targets.length) return '';
      return '<p class="tlp-to">' + icon('bank', 15) + '<span>Gideceği yer: <b>' + c.targets.map(function (t) { return esc(t.name); }).join('</b> veya <b>') + '</b></span></p>';
    }

    // ---- yazışma paneli ----
    function threadHtml(x, mode) {
      var c = S(), t = c.threads[x.id];
      var sideLabel = { institution: mode === 'inbox' ? 'Sen (kurum)' : esc(x.institution_name || 'Belediye'), author: 'Talep sahibi', resident: 'Komşu' };
      var rows;
      if (!t || t.loading) rows = '<div class="prod-empty">Yükleniyor…</div>';
      else if (!t.items.length) rows = '<div class="prod-empty">' + (mode === 'inbox' ? 'Henüz yazışma yok. Talep sahibine ilk mesajı sen yaz.' : 'Henüz mesaj yok.') + '</div>';
      else rows = t.items.map(function (m) {
        var who = m.mine ? 'Sen' : (sideLabel[m.side] || 'Komşu');
        return '<div class="tlp-msg ' + (m.mine ? 'me' : '') + ' s-' + esc(m.side) + '"><div class="tlp-msg-h"><b>' + who + '</b>' + (!m.is_public && x.visibility === 'public' ? '<em>özel</em>' : '') + '<time>' + fmt(m.created_at) + '</time></div><p>' + esc(m.body) + '</p></div>';
      }).join('');
      var canPrivate = x.visibility === 'public' && (mode === 'inbox' || mode === 'mine');
      var hint = mode === 'pub' ? 'Bu yazışma mahalledeki herkese açıktır. Kişisel bilgi paylaşma.' : (x.visibility === 'public' ? 'Talep yayında: mesajın herkese açık olur. Özel yazmak için kutuyu işaretle.' : 'Bu yazışma yalnızca sizin aranızda kalır.');
      return '<div class="tlp-thread"><div class="tlp-msgs">' + rows + '</div><p class="tlp-hint">' + hint + '</p>' +
        '<form class="tlp-send" data-tlp-send="' + x.id + '"><input class="prod-input" maxlength="1000" placeholder="Mesajını yaz…" required>' +
        '<button class="prod-btn sm" type="submit">Gönder</button>' +
        (canPrivate ? '<label class="tlp-priv"><input type="checkbox"> Yalnızca ' + (mode === 'inbox' ? 'talep sahibi' : 'kurum') + ' görsün</label>' : '') + '</form></div>';
    }

    function visBadge(x, mode) {
      if (mode === 'pub') return '';
      return x.visibility === 'public' ? '<span class="tlp-vis pub">Mahallede yayında</span>' : '<span class="tlp-vis">Yalnızca ' + (mode === 'inbox' ? 'sen ve talep sahibi' : 'belediye') + ' görür</span>';
    }

    function itemHtml(x, mode) {
      var c = S(), openT = c.threadId === x.id, openM = c.openId === x.id;
      var meta = mode === 'inbox' ? esc(x.author_no || 'Sakin') : esc(x.institution_name || '');
      var head = '<div class="tlp-item-top"><div><span class="site-type-pill">' + esc(CAT_LABEL[x.category] || 'Diğer') + '</span><h4>' + esc(x.title) + '</h4><small>' + meta + ' · ' + fmt(x.published_at && mode === 'pub' ? x.published_at : x.created_at) + '</small></div>' + pill(x.status) + '</div>';
      var body = (x.body ? '<p class="prod-sub">' + esc(x.body) + '</p>' : '') +
        (x.resolution_text ? '<p class="tlp-fix"><b>' + (mode === 'inbox' ? 'Yayınladığın çözüm' : 'Belediye') + ':</b> ' + esc(x.resolution_text) + '</p>' : '') +
        (x.institution_note && mode !== 'pub' ? '<p class="tlp-reply"><b>' + (mode === 'inbox' ? 'Notun' : 'Yanıt') + ':</b> ' + esc(x.institution_note) + '</p>' : '');
      var n = Number(x.message_count || 0);
      var bar = '<div class="tlp-bar">' + visBadge(x, mode) + '<span class="tlp-bar-gap"></span>' +
        '<button type="button" class="prod-btn ghost sm" data-tlp-thread="' + x.id + '">' + icon('message', 13) + ' ' + (mode === 'pub' ? 'Yorumlar' : 'Mesajlar') + (n ? ' · ' + n : '') + '</button>' +
        (mode === 'inbox' ? '<button type="button" class="prod-btn ghost sm" data-tlp-toggle="' + x.id + '">' + (openM ? 'Yönetimi kapat' : 'Yönet') + '</button>' : '') + '</div>';
      var manage = '';
      if (mode === 'inbox' && openM) {
        var isPub = x.visibility === 'public';
        manage = '<div class="tlp-act"><div class="tlp-seg" role="group" aria-label="Durum">' + STATUS_ORDER.map(function (k) { return '<button type="button" class="' + (x.status === k ? 'on' : '') + '" data-tlp-set="' + x.id + '|' + k + '">' + STATUS[k][0] + '</button>'; }).join('') + '</div>' +
          '<div class="tlp-note-row"><input class="prod-input" maxlength="300" data-tlp-note="' + x.id + '" placeholder="Talep sahibine görünecek kısa yanıt" value="' + esc(x.institution_note || '') + '"><button class="prod-btn sm" type="button" data-tlp-save="' + x.id + '">Kaydet</button></div>' +
          '<div class="tlp-pub-box"><b>' + (isPub ? 'Bu talep mahallede yayında' : 'Mahalleye duyur: “çözüyoruz”') + '</b>' +
          '<p class="tlp-hint">' + (isPub ? 'Sınırlarındaki sakinler başlığı, açıklamayı ve çözüm notunu görür; talep sahibinin kimliği gösterilmez.' : 'Yayınlarsan sınırlarındaki sakinler talebi ve çözüm notunu görür, yorum yapabilir. Talep sahibi bilgilendirilir, kimliği gösterilmez.') + '</p>' +
          '<input class="prod-input" maxlength="500" data-tlp-res="' + x.id + '" placeholder="Çözüm / bilgilendirme notu (örn. Ekip bu hafta çalışacak)" value="' + esc(x.resolution_text || '') + '">' +
          '<div class="tlp-pub-row"><button type="button" class="prod-btn sm" data-tlp-vis="' + x.id + '|' + (isPub ? '0' : '1') + '">' + (isPub ? 'Notu güncelle' : 'Yayına al') + '</button>' + (isPub ? '<button type="button" class="prod-btn ghost sm" data-tlp-vis="' + x.id + '|off">Yayından kaldır</button>' : '') + '</div></div>' +
          '<div class="tlp-del"><button type="button" class="prod-btn ghost sm tlp-danger" data-tlp-del="' + x.id + '">' + (c.confirmDel === x.id ? 'Emin misin? Evet, sil' : 'Uygunsuz talebi sil') + '</button>' + (c.confirmDel === x.id ? '<input class="prod-input" maxlength="300" data-tlp-delreason="' + x.id + '" placeholder="Gerekçe (talep sahibine iletilir, isteğe bağlı)">' : '') + '</div></div>';
      }
      return '<article class="tlp-item">' + head + body + bar + manage + (openT ? threadHtml(x, mode) : '') + '</article>';
    }

    function quotaInfo() {
      var c = S(), q = c.quota;
      if (!q) return { html: '', blocked: false };
      var du = Number(q.daily_used) || 0, dl = Number(q.daily_limit) || 2;
      var wu = Number(q.weekly_used) || 0, wl = Number(q.weekly_limit) || 3;
      var mu = Number(q.monthly_used) || 0, ml = Number(q.monthly_limit) || 10;
      var blocked = du >= dl || wu >= wl || mu >= ml;
      var reason = du >= dl ? ('Bugünkü talep hakkın doldu (' + du + '/' + dl + '). Yarın yeni talep gönderebilirsin.')
        : wu >= wl ? ('Bu haftaki talep hakkın doldu (' + wu + '/' + wl + '). Gelecek hafta yeni talep gönderebilirsin.')
        : ('Bu ayki talep hakkın doldu (' + mu + '/' + ml + '). Gelecek ay yeni talep gönderebilirsin.');
      var summary = 'Bugün ' + du + '/' + dl + ' · Bu hafta ' + wu + '/' + wl + ' · Bu ay ' + mu + '/' + ml;
      return { blocked: blocked, html: '<p class="tlp-quota' + (blocked ? ' is-blocked' : '') + '">' + (blocked ? esc(reason) : 'Talep hakkın: ' + summary) + '</p>' };
    }

    function renderResident() {
      var c = S();
      var hero = '<section class="prod-card tlp-hero"><p class="prod-eyebrow">Belediyeye talep</p><h2 class="tlp-h">Mahallenden bir talep</h2>' +
        '<p class="prod-sub">Talebin önce yalnızca belediyeye ulaşır; sadece ikiniz görürsünüz ve yazışabilirsiniz. Belediye uygun görürse çözümünü kimliğin gösterilmeden mahallede paylaşabilir.</p>' + recipientLine(c) + '</section>';
      var form;
      if (!c.targets.length && !c.loading) {
        form = '<section class="prod-card tlp-empty"><span class="tlp-empty-ic">' + icon('bank', 22) + '</span><h3>Belediyen henüz Mahallemiz\'de değil</h3>' +
          '<p class="prod-sub">Talebini iletebilmen için mahallendeki belediye veya muhtarlığın doğrulanmış hesabı olmalı. Davet edersen ilk talep onlara ulaşır.</p>' +
          '<div class="prod-row"><button class="prod-btn" type="button" data-tlp-invite="1">' + icon('message', 15) + ' Davet metnini kopyala</button></div></section>';
      } else {
        var qinfo = quotaInfo();
        var chips = CATS.map(function (x) { return '<button type="button" class="tlp-chip' + (c.cat === x[0] ? ' on' : '') + '" data-tlp-cat="' + x[0] + '">' + esc(x[1]) + '</button>'; }).join('');
        var pick = c.targets.length > 1 ? '<label class="prod-field"><span>Kime</span><select class="prod-select" id="tlp-target">' + c.targets.map(function (t) { return '<option value="' + esc(t.id) + '">' + esc(t.name) + (t.kind === 'muhtar' ? ' (muhtar)' : '') + '</option>'; }).join('') + '</select></label>' : '';
        form = '<section class="prod-card"><h3>Yeni talep</h3><form id="tlp-form" novalidate><div class="tlp-chips" role="group" aria-label="Kategori">' + chips + '</div>' + pick +
          '<label class="prod-field"><span>Başlık</span><input class="prod-input" id="tlp-title" maxlength="160" placeholder="Örn. Park lambası yanmıyor" value="' + esc(c.draft.title) + '"></label>' +
          '<label class="prod-field"><span>Açıklama <small>isteğe bağlı</small></span><textarea class="prod-textarea" id="tlp-body" rows="4" maxlength="3000" placeholder="Yeri ve durumu kısaca anlat…">' + esc(c.draft.body) + '</textarea></label>' +
          '<button class="prod-btn" type="submit"' + (c.busy || qinfo.blocked ? ' disabled' : '') + '>' + (c.busy ? 'Gönderiliyor…' : qinfo.blocked ? 'Talep hakkı doldu' : 'Talebi gönder') + '</button>' +
          qinfo.html +
          (c.formNote ? '<p class="prod-note tlp-note">' + esc(c.formNote) + '</p>' : '') + '</form></section>';
      }
      var mine = '<section class="prod-card"><div class="prod-section-head"><div><h3>Taleplerim</h3><p class="prod-sub tlp-tight">Gönderdiklerin, yanıtlar ve yazışmalar.</p></div><span class="prod-badge">' + c.mine.length + '</span></div>' +
        (c.mine.length ? '<div class="tlp-list">' + c.mine.map(function (x) { return itemHtml(x, 'mine'); }).join('') + '</div>' : '<div class="prod-empty">Henüz talep göndermedin.</div>') + '</section>';
      var pub = c.pub.length ? '<section class="prod-card"><div class="prod-section-head"><div><h3>Mahallende çözülen ve takip edilen talepler</h3><p class="prod-sub tlp-tight">Belediyenin herkese açık paylaştığı talepler.</p></div><span class="prod-badge">' + c.pub.length + '</span></div><div class="tlp-list">' + c.pub.map(function (x) { return itemHtml(x, 'pub'); }).join('') + '</div></section>' : '';
      return '<div class="tlp-wrap">' + hero + '<div class="tlp-cols">' + form + mine + '</div>' + pub + '</div>';
    }

    function renderInbox() {
      var c = S(), i = inst();
      var cnt = { open: 0, in_progress: 0, resolved: 0, closed: 0, pub: 0 };
      c.inbox.forEach(function (x) { if (cnt[x.status] != null) cnt[x.status]++; if (x.visibility === 'public') cnt.pub++; });
      var filters = [['active', 'Bekleyen', cnt.open + cnt.in_progress], ['open', 'Açık', cnt.open], ['in_progress', 'İşlemde', cnt.in_progress], ['resolved', 'Çözüldü', cnt.resolved], ['pub', 'Yayında', cnt.pub], ['all', 'Tümü', c.inbox.length]];
      var rows = c.inbox.filter(function (x) { return c.filter === 'all' ? true : c.filter === 'active' ? (x.status === 'open' || x.status === 'in_progress') : c.filter === 'pub' ? x.visibility === 'public' : x.status === c.filter; });
      var head = '<section class="prod-card tlp-hero"><p class="prod-eyebrow">' + esc(i ? i.name : 'Kurum') + '</p><h2 class="tlp-h">Gelen talepler</h2>' +
        '<p class="prod-sub">Talepler önce yalnızca sana düşer. Sakinle yazışabilir, uygunsuz olanı silebilir, uygun gördüğünü çözümüyle birlikte mahallede yayınlayabilirsin. Sakinler anonim numarayla görünür.</p>' +
        '<div class="tlp-stats"><div><b>' + cnt.open + '</b><span>Açık</span></div><div><b>' + cnt.in_progress + '</b><span>İşlemde</span></div><div><b>' + cnt.resolved + '</b><span>Çözüldü</span></div><div><b>' + cnt.pub + '</b><span>Yayında</span></div></div></section>';
      var bar = '<div class="tlp-chips">' + filters.map(function (f) { return '<button type="button" class="tlp-chip' + (c.filter === f[0] ? ' on' : '') + '" data-tlp-filter="' + f[0] + '">' + f[1] + ' <em>' + f[2] + '</em></button>'; }).join('') + '</div>';
      var list = rows.length ? rows.map(function (x) { return itemHtml(x, 'inbox'); }).join('') : '<div class="prod-empty">Bu filtrede talep yok.</div>';
      return '<div class="tlp-wrap">' + head + bar + '<div class="tlp-list">' + list + '</div></div>';
    }

    function render() {
      var c = S();
      if (c.loading && !c.targets.length && !c.mine.length && !c.inbox.length) return '<div class="tlp-wrap"><div class="prod-empty">Yükleniyor…</div></div>';
      if (c.error) return '<div class="tlp-wrap"><div class="prod-card"><div class="prod-empty">' + esc(c.error) + '</div></div></div>';
      return inst() ? renderInbox() : renderResident();
    }

    function keepDraft() {
      var c = S(), t = document.getElementById('tlp-title'), b = document.getElementById('tlp-body');
      if (t) c.draft.title = t.value;
      if (b) c.draft.body = b.value;
    }

    async function act(fn, okMsg) {
      try { await fn(); if (okMsg) toast(okMsg); } catch (e) { toast(e.message || 'İşlem tamamlanamadı.'); }
      await load(); ctx.renderApp();
    }

    function bind() {
      var c = S();
      function on(sel, fn) { document.querySelectorAll(sel).forEach(function (b) { b.onclick = function () { fn(b); }; }); }
      on('[data-tlp-cat]', function (b) { keepDraft(); c.cat = b.dataset.tlpCat; ctx.renderApp(); });
      on('[data-tlp-filter]', function (b) { c.filter = b.dataset.tlpFilter; ctx.renderApp(); });
      on('[data-tlp-toggle]', function (b) { c.openId = c.openId === b.dataset.tlpToggle ? null : b.dataset.tlpToggle; c.confirmDel = null; ctx.renderApp(); });
      on('[data-tlp-thread]', async function (b) {
        var id = b.dataset.tlpThread;
        if (c.threadId === id) { c.threadId = null; ctx.renderApp(); return; }
        c.threadId = id; c.threads[id] = { items: [], loading: true }; ctx.renderApp();
        await loadThread(id); ctx.renderApp();
      });
      on('[data-tlp-set]', function (b) { var p = b.dataset.tlpSet.split('|'); saveStatus(p[0], p[1]); });
      on('[data-tlp-save]', function (b) { var id = b.dataset.tlpSave, row = find(c.inbox, id); saveStatus(id, row ? row.status : 'open'); });
      on('[data-tlp-vis]', function (b) {
        var p = b.dataset.tlpVis.split('|'), id = p[0], res = document.querySelector('[data-tlp-res="' + id + '"]');
        var makePublic = p[1] !== 'off';
        act(function () { return rpc('set_complaint_visibility', { p_id: id, p_public: makePublic, p_resolution: res ? res.value : '' }); }, makePublic ? 'Talep mahallede yayınlandı.' : 'Yayından kaldırıldı.');
      });
      on('[data-tlp-del]', function (b) {
        var id = b.dataset.tlpDel;
        if (c.confirmDel !== id) { c.confirmDel = id; ctx.renderApp(); return; }
        var r = document.querySelector('[data-tlp-delreason="' + id + '"]');
        c.confirmDel = null; c.openId = null;
        act(function () { return rpc('delete_complaint', { p_id: id, p_reason: r ? r.value : '' }); }, 'Talep silindi.');
      });
      on('[data-tlp-invite]', function () {
        var text = 'Mahallemizdeki park, yol ve temizlik taleplerini tek yerden takip edebileceğimiz Mahallemiz.net\'e belediyemizin katılmasını rica ediyoruz. Ücretsiz: https://mahallemiz.net/belediyeler';
        try { navigator.clipboard.writeText(text).then(function () { toast('Davet metni kopyalandı.'); }, function () { toast(text); }); } catch (e) { toast(text); }
      });
      document.querySelectorAll('[data-tlp-send]').forEach(function (f) {
        f.onsubmit = async function (e) {
          e.preventDefault();
          var id = f.dataset.tlpSend, input = f.querySelector('input.prod-input'), chk = f.querySelector('input[type=checkbox]');
          var body = input.value.trim(); if (!body) return;
          input.disabled = true;
          try {
            await rpc('post_complaint_message', { p_id: id, p_body: body, p_private: !!(chk && chk.checked) });
            var row = findAny(id); if (row) row.message_count = Number(row.message_count || 0) + 1;
            await loadThread(id);
          } catch (err) { toast(err.message || 'Mesaj gönderilemedi.'); }
          ctx.renderApp();
        };
      });
      var form = document.getElementById('tlp-form');
      if (form) form.onsubmit = async function (e) {
        e.preventDefault(); keepDraft();
        var t = c.draft.title.trim();
        if (t.length < 3) { c.formNote = 'Başlık en az 3 karakter olmalı.'; ctx.renderApp(); return; }
        var sel = document.getElementById('tlp-target');
        c.busy = true; c.formNote = ''; ctx.renderApp();
        try {
          await rpc('create_municipal_complaint', { p_title: t, p_body: c.draft.body.trim(), p_category: c.cat, p_institution_id: sel ? sel.value : null });
          c.draft = { title: '', body: '' }; c.cat = 'diger'; c.formNote = 'Talebin ilgili kuruma iletildi. Yalnızca siz ikiniz görürsünüz.';
          await load();
        } catch (err) { c.formNote = err.message || 'Talep gönderilemedi.'; }
        c.busy = false; ctx.renderApp();
      };
    }

    async function saveStatus(id, status) {
      var c = S(), n = document.querySelector('[data-tlp-note="' + id + '"]'), row = find(c.inbox, id);
      var note = n ? n.value : (row && row.institution_note) || '';
      try {
        await rpc('update_complaint_status', { p_id: id, p_status: status, p_note: note });
        if (row) { row.status = status; row.institution_note = note.trim() || null; }
        toast('Talep güncellendi.');
      } catch (e) { toast(e.message || 'Güncellenemedi.'); }
      ctx.renderApp();
    }

    return { load: load, render: render, bind: bind };
  };
})();
