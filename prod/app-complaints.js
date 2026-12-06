(function () {
  'use strict';
  // Belediyeye talep / şikayet modülü (uygulama içi görünüm: view = 'talep').
  // app.js içinden window.MHMods.complaints(ctx) ile kurulur.
  window.MHMods = window.MHMods || {};
  window.MHMods.complaints = function (ctx) {
    var state = ctx.state, api = ctx.api, esc = ctx.esc, icon = ctx.icon, toast = ctx.toast;
    var CATS = [['yol', 'Yol / kaldırım'], ['temizlik', 'Temizlik'], ['aydinlatma', 'Aydınlatma'], ['su', 'Su / altyapı'], ['park', 'Park'], ['guvenlik', 'Güvenlik'], ['diger', 'Diğer']];
    var CAT_LABEL = {}; CATS.forEach(function (c) { CAT_LABEL[c[0]] = c[1]; });
    var STATUS = { open: ['Açık', 'new'], in_progress: ['İşlemde', 'reviewing'], resolved: ['Çözüldü', 'resolved'], closed: ['Kapatıldı', 'closed'] };
    var STATUS_ORDER = ['open', 'in_progress', 'resolved', 'closed'];

    function S() {
      if (!state.complaints) state.complaints = { loading: false, error: '', targets: [], mine: [], inbox: [], filter: 'active', cat: 'diger', draft: { title: '', body: '' }, busy: false, formNote: '', openId: null };
      return state.complaints;
    }
    function rpc(name, body) { return api('/rest/v1/rpc/' + name, { method: 'POST', body: JSON.stringify(body || {}) }); }
    function fmt(iso) { try { return new Date(iso).toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' }) + ' ' + new Date(iso).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' }); } catch (e) { return ''; } }
    function pill(status) { var x = STATUS[status] || [status, 'new']; return '<span class="site-status-pill ' + x[1] + '">' + esc(x[0]) + '</span>'; }
    function inst() { return ctx.activeInstitution(); }

    async function load() {
      var c = S();
      c.loading = true; c.error = '';
      try {
        var i = inst();
        if (i) {
          c.inbox = (await rpc('institution_complaints', { p_institution_id: i.id })) || [];
        } else {
          var r = await Promise.all([rpc('complaint_targets', {}), rpc('my_complaints', {})]);
          c.targets = r[0] || []; c.mine = r[1] || [];
        }
      } catch (e) { c.error = e.message || 'Talepler yüklenemedi.'; }
      c.loading = false;
    }

    function recipientLine(c) {
      if (!c.targets.length) return '';
      return '<p class="tlp-to">' + icon('bank', 15) + '<span>Gideceği yer: <b>' + c.targets.map(function (t) { return esc(t.name); }).join('</b> veya <b>') + '</b></span></p>';
    }

    function renderResident() {
      var c = S();
      var hero = '<section class="prod-card tlp-hero"><p class="prod-eyebrow">Belediyeye talep</p><h2 class="tlp-h">Mahallenden bir talep</h2>' +
        '<p class="prod-sub">Park, yol, temizlik, aydınlatma veya güvenlikle ilgili talebini ilet. Belediyenin ekranına düşer; durumu değişince bildirim alırsın.</p>' + recipientLine(c) + '</section>';
      var form;
      if (!c.targets.length && !c.loading) {
        form = '<section class="prod-card tlp-empty"><span class="tlp-empty-ic">' + icon('bank', 22) + '</span><h3>Belediyen henüz Mahallemiz\'de değil</h3>' +
          '<p class="prod-sub">Talebini iletebilmen için mahallendeki belediye veya muhtarlığın doğrulanmış hesabı olmalı. Davet edersen ilk talep onlara ulaşır.</p>' +
          '<div class="prod-row"><button class="prod-btn" type="button" data-tlp-invite="1">' + icon('message', 15) + ' Davet metnini kopyala</button></div></section>';
      } else {
        var chips = CATS.map(function (x) { return '<button type="button" class="tlp-chip' + (c.cat === x[0] ? ' on' : '') + '" data-tlp-cat="' + x[0] + '">' + esc(x[1]) + '</button>'; }).join('');
        var pick = c.targets.length > 1 ? '<label class="prod-field"><span>Kime</span><select class="prod-select" id="tlp-target">' + c.targets.map(function (t) { return '<option value="' + esc(t.id) + '">' + esc(t.name) + (t.kind === 'muhtar' ? ' (muhtar)' : '') + '</option>'; }).join('') + '</select></label>' : '';
        form = '<section class="prod-card"><h3>Yeni talep</h3><form id="tlp-form" novalidate><div class="tlp-chips" role="group" aria-label="Kategori">' + chips + '</div>' + pick +
          '<label class="prod-field"><span>Başlık</span><input class="prod-input" id="tlp-title" maxlength="160" placeholder="Örn. Park lambası yanmıyor" value="' + esc(c.draft.title) + '"></label>' +
          '<label class="prod-field"><span>Açıklama <small>isteğe bağlı</small></span><textarea class="prod-textarea" id="tlp-body" rows="4" maxlength="3000" placeholder="Yeri ve durumu kısaca anlat…">' + esc(c.draft.body) + '</textarea></label>' +
          '<button class="prod-btn" type="submit"' + (c.busy ? ' disabled' : '') + '>' + (c.busy ? 'Gönderiliyor…' : 'Talebi gönder') + '</button>' +
          (c.formNote ? '<p class="prod-note tlp-note">' + esc(c.formNote) + '</p>' : '') + '</form></section>';
      }
      var mine = '<section class="prod-card"><div class="prod-section-head"><div><h3>Taleplerim</h3><p class="prod-sub tlp-tight">Gönderdiklerin ve son durumları.</p></div><span class="prod-badge">' + c.mine.length + '</span></div>' +
        (c.mine.length ? '<div class="tlp-list">' + c.mine.map(function (x) {
          return '<article class="tlp-item"><div class="tlp-item-top"><div><span class="site-type-pill">' + esc(CAT_LABEL[x.category] || 'Diğer') + '</span><h4>' + esc(x.title) + '</h4><small>' + esc(x.institution_name || '') + ' · ' + fmt(x.created_at) + '</small></div>' + pill(x.status) + '</div>' +
            (x.body ? '<p class="prod-sub">' + esc(x.body) + '</p>' : '') +
            (x.institution_note ? '<p class="tlp-reply"><b>Yanıt:</b> ' + esc(x.institution_note) + '</p>' : '') + '</article>';
        }).join('') + '</div>' : '<div class="prod-empty">Henüz talep göndermedin.</div>') + '</section>';
      return '<div class="tlp-wrap">' + hero + '<div class="tlp-cols">' + form + mine + '</div></div>';
    }

    function renderInbox() {
      var c = S(), i = inst();
      var cnt = { open: 0, in_progress: 0, resolved: 0, closed: 0 };
      c.inbox.forEach(function (x) { if (cnt[x.status] != null) cnt[x.status]++; });
      var filters = [['active', 'Bekleyen', cnt.open + cnt.in_progress], ['open', 'Açık', cnt.open], ['in_progress', 'İşlemde', cnt.in_progress], ['resolved', 'Çözüldü', cnt.resolved], ['all', 'Tümü', c.inbox.length]];
      var rows = c.inbox.filter(function (x) { return c.filter === 'all' ? true : c.filter === 'active' ? (x.status === 'open' || x.status === 'in_progress') : x.status === c.filter; });
      var head = '<section class="prod-card tlp-hero"><p class="prod-eyebrow">' + esc(i ? i.name : 'Kurum') + '</p><h2 class="tlp-h">Gelen talepler</h2>' +
        '<p class="prod-sub">Sakinlerin ilettiği talepler anonim numarayla görünür. Durumu güncelleyince talep sahibine bildirim gider.</p>' +
        '<div class="tlp-stats"><div><b>' + cnt.open + '</b><span>Açık</span></div><div><b>' + cnt.in_progress + '</b><span>İşlemde</span></div><div><b>' + cnt.resolved + '</b><span>Çözüldü</span></div></div></section>';
      var bar = '<div class="tlp-chips">' + filters.map(function (f) { return '<button type="button" class="tlp-chip' + (c.filter === f[0] ? ' on' : '') + '" data-tlp-filter="' + f[0] + '">' + f[1] + ' <em>' + f[2] + '</em></button>'; }).join('') + '</div>';
      var list = rows.length ? rows.map(function (x) {
        var open = c.openId === x.id;
        var act = open ? '<div class="tlp-act"><div class="tlp-seg" role="group" aria-label="Durum">' + STATUS_ORDER.map(function (k) { return '<button type="button" class="' + (x.status === k ? 'on' : '') + '" data-tlp-set="' + x.id + '|' + k + '">' + STATUS[k][0] + '</button>'; }).join('') + '</div>' +
          '<div class="tlp-note-row"><input class="prod-input" maxlength="300" data-tlp-note="' + x.id + '" placeholder="Sakine görünecek kısa yanıt" value="' + esc(x.institution_note || '') + '"><button class="prod-btn sm" type="button" data-tlp-save="' + x.id + '">Kaydet</button></div></div>' : '';
        return '<article class="tlp-item"><div class="tlp-item-top"><div><span class="site-type-pill">' + esc(CAT_LABEL[x.category] || 'Diğer') + '</span><h4>' + esc(x.title) + '</h4><small>' + esc(x.author_no || 'Sakin') + ' · ' + fmt(x.created_at) + '</small></div>' + pill(x.status) + '</div>' +
          (x.body ? '<p class="prod-sub">' + esc(x.body) + '</p>' : '') + (x.institution_note && !open ? '<p class="tlp-reply"><b>Notun:</b> ' + esc(x.institution_note) + '</p>' : '') +
          '<button type="button" class="prod-btn ghost sm" data-tlp-toggle="' + x.id + '">' + (open ? 'Kapat' : 'Yanıtla / durum değiştir') + '</button>' + act + '</article>';
      }).join('') : '<div class="prod-empty">Bu filtrede talep yok.</div>';
      return '<div class="tlp-wrap">' + head + bar + '<div class="tlp-list">' + list + '</div></div>';
    }

    function render() {
      var c = S();
      if (c.loading && !c.targets.length && !c.mine.length && !c.inbox.length) return '<div class="tlp-wrap"><div class="prod-empty">Yükleniyor…</div></div>';
      if (c.error) return '<div class="tlp-wrap"><div class="prod-card"><div class="prod-empty">' + esc(c.error) + '</div></div></div>';
      return inst() ? renderInbox() : renderResident();
    }

    function bind() {
      var c = S();
      document.querySelectorAll('[data-tlp-cat]').forEach(function (b) { b.onclick = function () { keepDraft(); c.cat = b.dataset.tlpCat; ctx.renderApp(); }; });
      document.querySelectorAll('[data-tlp-filter]').forEach(function (b) { b.onclick = function () { c.filter = b.dataset.tlpFilter; ctx.renderApp(); }; });
      document.querySelectorAll('[data-tlp-toggle]').forEach(function (b) { b.onclick = function () { c.openId = c.openId === b.dataset.tlpToggle ? null : b.dataset.tlpToggle; ctx.renderApp(); }; });
      document.querySelectorAll('[data-tlp-set]').forEach(function (b) {
        b.onclick = function () { var p = b.dataset.tlpSet.split('|'); save(p[0], p[1]); };
      });
      document.querySelectorAll('[data-tlp-save]').forEach(function (b) {
        b.onclick = function () { var id = b.dataset.tlpSave; var row = c.inbox.filter(function (x) { return x.id === id; })[0]; save(id, row ? row.status : 'open'); };
      });
      var inv = document.querySelector('[data-tlp-invite]');
      if (inv) inv.onclick = function () {
        var text = 'Mahallemizdeki park, yol ve temizlik taleplerini tek yerden takip edebileceğimiz Mahallemiz.net\'e belediyemizin katılmasını rica ediyoruz. Ücretsiz: https://mahallemiz.net/belediyeler';
        try { navigator.clipboard.writeText(text).then(function () { toast('Davet metni kopyalandı.'); }, function () { toast(text); }); } catch (e) { toast(text); }
      };
      var form = document.getElementById('tlp-form');
      if (form) form.onsubmit = async function (e) {
        e.preventDefault(); keepDraft();
        var t = c.draft.title.trim();
        if (t.length < 3) { c.formNote = 'Başlık en az 3 karakter olmalı.'; ctx.renderApp(); return; }
        var sel = document.getElementById('tlp-target');
        c.busy = true; c.formNote = ''; ctx.renderApp();
        try {
          await rpc('create_municipal_complaint', { p_title: t, p_body: c.draft.body.trim(), p_category: c.cat, p_institution_id: sel ? sel.value : null });
          c.draft = { title: '', body: '' }; c.cat = 'diger'; c.formNote = 'Talebin ilgili kuruma iletildi.';
          await load();
        } catch (err) { c.formNote = err.message || 'Talep gönderilemedi.'; }
        c.busy = false; ctx.renderApp();
      };
    }

    function keepDraft() {
      var c = S(), t = document.getElementById('tlp-title'), b = document.getElementById('tlp-body');
      if (t) c.draft.title = t.value; if (b) c.draft.body = b.value;
    }

    async function save(id, status) {
      var c = S();
      var n = document.querySelector('[data-tlp-note="' + id + '"]');
      var row = c.inbox.filter(function (x) { return x.id === id; })[0];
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
