/* Mahallemiz — özel mesajlar (sakin <-> işletme / kurum) */
(function () {
  'use strict';
  window.MHMods = window.MHMods || {};
  window.MHMods.dm = function (ctx) {
    var state = ctx.state, esc = ctx.esc, icon = ctx.icon, api = ctx.api, toast = ctx.toast;
    state.dm = state.dm || { tab: 'dm', inbox: [], loading: false, error: '', thread: null };
    state.dmUnread = state.dmUnread || { resident: 0, orgs: {} };
    var pollTimer = null;

    function rpc(name, args) { return api('/rest/v1/rpc/' + name, { method: 'POST', body: JSON.stringify(args || {}) }); }
    function orgCtx() {
      var inst = ctx.activeInstitutionAccount && ctx.activeInstitutionAccount();
      if (inst) return { kind: 'institution', id: inst.id, name: inst.name };
      var biz = ctx.currentBusinessAccount && ctx.currentBusinessAccount();
      if (biz) return { kind: 'business', id: biz.id, name: biz.name };
      return null;
    }
    function unreadForContext() {
      var o = orgCtx();
      if (o) return Number((state.dmUnread.orgs || {})[o.kind + ':' + o.id]) || 0;
      return Number(state.dmUnread.resident) || 0;
    }
    async function refreshUnread() {
      if (!state.session) return;
      try { state.dmUnread = (await rpc('dm_unread')) || { resident: 0, orgs: {} }; } catch (e) {}
    }
    function timeAgo(v) { return ctx.timeAgo ? ctx.timeAgo(v) : ''; }
    function avatar(x) {
      if (x.kind === 'institution') return x.avatar_url ? '<img src="' + esc(x.avatar_url) + '" alt="">' : (x.org_type === 'belediye' ? '🏛️' : '🏘️');
      if (x.kind === 'business') return x.avatar_url ? '<img src="' + esc(x.avatar_url) + '" alt="">' : '🏪';
      return esc(ctx.initials ? ctx.initials(x.name || '?') : String(x.name || '?').charAt(0));
    }
    function linkify(text) {
      return esc(text).replace(/(https?:\/\/[^\s<]+)/g, function (u) {
        return '<a href="' + u + '" data-dm-ext="1" rel="noopener nofollow" target="_blank">' + u + '</a>';
      }).replace(/\n/g, '<br>');
    }
    function badge(n) { return n > 0 ? '<span class="prod-nav-badge">' + (n > 99 ? '99+' : n) + '</span>' : ''; }

    /* ---------- sekmeler ---------- */
    function tabsHtml(active) {
      var gu = state.groupUnread || {};
      var gN = Object.keys(gu).reduce(function (s, k) { return s + (Number(gu[k]) || 0); }, 0);
      var dN = unreadForContext();
      return '<div class="dm-tabs" role="tablist">' +
        '<button type="button" role="tab" aria-selected="' + (active === 'dm') + '" class="' + (active === 'dm' ? 'on' : '') + '" data-dm-tab="dm">Mesajlar' + badge(dN) + '</button>' +
        '<button type="button" role="tab" aria-selected="' + (active === 'groups') + '" class="' + (active === 'groups' ? 'on' : '') + '" data-dm-tab="groups">Gruplar' + badge(gN) + '</button></div>';
    }

    /* ---------- gelen kutusu ---------- */
    async function loadInbox() {
      var o = orgCtx();
      state.dm.loading = true; state.dm.error = '';
      try {
        state.dm.inbox = (await rpc('dm_inbox', o ? { p_org_kind: o.kind, p_org_id: o.id } : {})) || [];
      } catch (e) { state.dm.error = e.message || 'Mesajlar yüklenemedi.'; state.dm.inbox = []; }
      state.dm.loading = false;
      await refreshUnread();
      if (window.MHBadges) window.MHBadges();
    }

    function renderInbox() {
      var o = orgCtx();
      var d = state.dm;
      var sub = o ? o.name + ' adına gelen ve gönderilen mesajlar. Yalnızca yetkili kişiler görür.' : 'İşletmeler ve kurumlarla yazışmaların. Yalnızca sen ve karşı taraf görür.';
      var list;
      if (d.loading && !d.inbox.length) list = '<section class="prod-card"><div class="prod-empty">Mesajlar yükleniyor…</div></section>';
      else if (!d.inbox.length) list = '<section class="prod-card"><div class="prod-empty"><b>Henüz mesajın yok</b>' + (o ? 'Sakinler size yazdığında burada görünür.' : 'Bir işletme ya da belediye profilindeki "Mesaj gönder" ile yazışma başlatabilirsin.') + '</div></section>';
      else list = '<div class="prod-feed-list">' + d.inbox.map(function (t) {
        var mySide = o ? 'org' : 'resident';
        var last = t.last || {};
        var prev = last.deleted ? 'Bu mesaj silindi' : (last.side === mySide ? 'Sen: ' : '') + (last.body || '');
        var sub2 = t.kind === 'resident' ? (t.hood_name ? t.hood_name + ' Mah.' : 'Sakin') : (t.kind === 'institution' ? (t.org_type === 'belediye' ? 'Belediye' : 'Muhtarlık') : 'İşletme');
        var n = Number(t.unread) || 0;
        return '<button type="button" class="chat-convo dm-convo' + (n ? ' unread' : '') + '" data-dm-open="' + esc(t.id) + '">' +
          '<span class="chat-convo-ic dm-ic dm-ic--' + esc(t.kind) + '">' + avatar(t) + '</span>' +
          '<span class="chat-convo-b"><b>' + esc(t.name) + ' <i>' + esc(sub2) + '</i>' + (t.blocked ? ' <i>Engelli</i>' : '') + '</b><small>' + esc(prev) + '</small></span>' +
          '<span class="chat-convo-side"><small>' + esc(timeAgo(t.last_message_at)) + '</small>' + badge(n) + icon('arrow', 14) + '</span></button>';
      }).join('') + '</div>';
      return '<div class="prod-page-h"><div><p class="prod-eyebrow">İletişim</p><h1 class="prod-title">Mesajlar</h1><p class="prod-sub">' + esc(sub) + '</p></div></div>' +
        tabsHtml('dm') + (d.error ? '<p class="prod-error">' + esc(d.error) + '</p>' : '') + list;
    }

    /* ---------- sohbet ---------- */
    function stopPoll() { if (pollTimer) { clearInterval(pollTimer); pollTimer = null; } }
    function startPoll() {
      stopPoll();
      pollTimer = setInterval(function () {
        if (state.view !== 'dmThread' || !state.dm.thread || !state.dm.thread.id) { stopPoll(); return; }
        if (document.hidden) return;
        var input = document.getElementById('dm-input');
        if (input && document.activeElement === input && input.value) return;
        loadThread(true);
      }, 10000);
    }
    async function openThread(id) {
      state.dm.thread = { id: id, data: null, loading: true, error: '' };
      state.view = 'dmThread';
      ctx.renderApp();
      window.scrollTo(0, 0);
      await loadThread();
      startPoll();
    }
    async function loadThread(silent) {
      var th = state.dm.thread;
      if (!th || !th.id) return;
      try {
        var d = await rpc('dm_thread', { p_thread_id: th.id });
        var changed = !th.data || JSON.stringify(th.data.messages) !== JSON.stringify(d.messages) || th.data.send_block !== d.send_block;
        th.data = d; th.error = '';
        if (!silent || changed) { th.loading = false; if (state.view === 'dmThread') { ctx.renderApp(); scrollEnd(); } }
        await refreshUnread();
        if (window.MHBadges) window.MHBadges();
      } catch (e) {
        th.loading = false; th.error = e.message || 'Sohbet yüklenemedi.';
        if (!silent && state.view === 'dmThread') ctx.renderApp();
      }
    }
    function scrollEnd() { var el = document.getElementById('dm-thread'); if (el) el.scrollTop = el.scrollHeight; }

    function startCompose(spec) {
      var s = String(spec || '').split(':');
      if (s.length !== 2) return;
      var o = orgCtx();
      var c;
      var acc = state.account && state.account.data && state.account.data.id === s[1] ? state.account.data : null;
      if (s[0] === 'resident') {
        if (!o) { toast('Sakinlere yalnızca işletme ya da kurum hesabı adına yazılabilir.'); return; }
        c = { org_kind: o.kind, org_id: o.id, resident_id: s[1], as_org: true, name: acc ? acc.name : 'Sakin', kind: 'resident', counterpart_id: s[1] };
      } else {
        if (o) { toast('Bu yazışmayı başlatmak için sakin hesabına geç.'); return; }
        c = { org_kind: s[0], org_id: s[1], resident_id: null, as_org: false, name: acc ? acc.name : (s[0] === 'business' ? 'İşletme' : 'Kurum'), kind: s[0], counterpart_id: s[1], org_type: acc ? acc.type : null, avatar_url: acc ? acc.avatar_url : null };
      }
      // mevcut sohbet varsa onu aç
      var existing = (state.dm.inbox || []).filter(function (t) { return t.counterpart_id === c.counterpart_id && t.kind === c.kind; })[0];
      if (existing) { openThread(existing.id); return; }
      stopPoll();
      state.dm.thread = { id: null, compose: c, data: null, loading: false, error: '' };
      state.view = 'dmThread';
      ctx.renderApp();
      window.scrollTo(0, 0);
    }

    function renderThread() {
      var th = state.dm.thread;
      var back = '<div class="acct-topbar"><button type="button" class="prod-back" data-nav-back="1" data-dm-back="1"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg><span>Geri</span></button></div>';
      if (!th) return back + '<section class="prod-card"><div class="prod-empty">Sohbet bulunamadı.</div></section>';
      if (th.loading) return back + '<section class="prod-card"><div class="prod-empty">Sohbet yükleniyor…</div></section>';
      if (th.error && !th.data) return back + '<p class="prod-error">' + esc(th.error) + '</p>';
      var head, msgs = [], side, block = null, menu = [];
      if (th.compose) {
        var c = th.compose;
        head = { kind: c.kind, counterpart_id: c.counterpart_id, name: c.name, org_type: c.org_type, avatar_url: c.avatar_url };
        side = c.as_org ? 'org' : 'resident';
      } else {
        var d = th.data;
        head = d.head; msgs = d.messages || []; side = d.side; block = d.send_block;
        menu.push('<button type="button" class="prod-linkbtn" data-dm-report="' + esc(d.id) + '">Şikâyet et</button>');
        menu.push('<button type="button" class="prod-linkbtn" data-dm-hide="' + esc(d.id) + '">Sohbeti sil</button>');
        if (side === 'org' && d.org_kind === 'business') {
          menu.push(head.blocked
            ? '<button type="button" class="prod-linkbtn" data-dm-resblock="0">Engeli kaldır</button>'
            : '<button type="button" class="prod-linkbtn" data-dm-resblock="1">Sakini engelle</button>');
        }
        if (side === 'resident' && d.org_kind === 'business') menu.push('<button type="button" class="prod-linkbtn" data-acct-bizblock="' + esc(d.org_id) + '">İşletmeyi engelle</button>');
      }
      var o = orgCtx();
      var who = side === 'org'
        ? 'Bu yazışmayı yalnızca ' + head.name + ' ve ' + (head.org_name || (o && o.name) || 'hesabınız') + ' adına mesaj yetkisi olan kişiler görür.'
        : 'Bu yazışmayı yalnızca sen ve ' + head.name + ' görür.';
      var instNote = (side === 'resident' && head.kind === 'institution') ? '<p class="dm-note">Arıza, şikâyet ve resmî başvurular için <button type="button" class="prod-linkbtn" data-view="talep">Talep oluştur</button>. Mesajlar resmî kayıt yerine geçmez.</p>' : '';
      var header = '<section class="prod-card dm-head"><span class="chat-convo-ic dm-ic dm-ic--' + esc(head.kind) + '">' + avatar(head) + '</span>' +
        '<div class="dm-head-main"><button type="button" class="acct-link" data-acct="' + esc(head.kind + ':' + head.counterpart_id) + '"><b>' + esc(head.name) + '</b></button>' +
        '<small>' + esc(head.kind === 'resident' ? (head.hood_name ? head.hood_name + ' Mah. · Sakin' : 'Sakin') : head.kind === 'institution' ? (head.org_type === 'belediye' ? 'Belediye' : 'Muhtarlık') : 'İşletme') + '</small></div>' +
        (menu.length ? '<div class="dm-menu">' + menu.join('') + '</div>' : '') + '</section>' +
        '<p class="dm-privacy">' + icon('lock', 12) + ' ' + esc(who) + '</p>' + instNote;
      var lastDay = '';
      var thread = msgs.length ? msgs.map(function (m) {
        var dt = new Date(m.created_at);
        var day = dt.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' });
        var sep = day !== lastDay ? '<div class="chat-day">' + esc(day) + '</div>' : '';
        lastDay = day;
        var mineSide = m.side === side;
        var body = m.deleted ? '<i class="dm-deleted">Bu mesaj silindi</i>' : linkify(m.body || '');
        return sep + '<div class="dm-msg ' + (mineSide ? 'mine' : 'theirs') + '"><div class="dm-bubble">' + body + '</div>' +
          '<div class="dm-meta"><time>' + esc(dt.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })) + '</time>' +
          (m.mine && !m.deleted ? '<button type="button" class="prod-linkbtn" data-dm-del="' + esc(m.id) + '">Sil</button>' : '') + '</div></div>';
      }).join('') : '<div class="prod-empty dm-empty">İlk mesajı yaz. ' + (side === 'org' && head.kind === 'resident' && th.compose && th.compose.org_kind === 'business' ? 'Sakin yanıt verene kadar yalnızca bir mesaj gönderebilirsin.' : '') + '</div>';
      var composer = block
        ? '<p class="dm-block">' + esc(block) + '</p>'
        : '<form class="dm-composer" id="dm-form"><label class="sr-only" for="dm-input">Mesaj</label><textarea id="dm-input" class="prod-input" rows="2" maxlength="2000" placeholder="Mesaj yaz…"></textarea><button class="prod-btn" type="submit" id="dm-send">' + icon('send', 15) + ' Gönder</button></form>';
      return back + header + '<section class="prod-card dm-thread-card"><div class="dm-thread" id="dm-thread">' + thread + '</div>' + composer + '</section>';
    }

    var SENSITIVE = [
      { re: /\b[1-9]\d{10}\b/, label: 'T.C. kimlik numarası' },
      { re: /\bTR\s?\d{2}(?:\s?\d{4}){5}\s?\d{2}\b/i, label: 'IBAN' },
      { re: /\b(?:\d{4}[ -]?){3}\d{4}\b/, label: 'kart numarası' },
      { re: /(?:\+?90|0)?\s?5\d{2}\s?\d{3}\s?\d{2}\s?\d{2}\b/, label: 'telefon numarası' }
    ];
    async function send() {
      var input = document.getElementById('dm-input');
      var btn = document.getElementById('dm-send');
      if (!input) return;
      var body = input.value.trim();
      if (!body) return;
      var hit = SENSITIVE.filter(function (s) { return s.re.test(body); })[0];
      if (hit) {
        var ok = await ctx.siteConfirm({ title: 'Hassas bilgi paylaşıyorsun', text: 'Mesajında ' + hit.label + ' olabilir. Bu tür bilgileri yalnızca gerçekten gerekliyse paylaş. Göndermek istediğine emin misin?', confirmLabel: 'Yine de gönder', cancelLabel: 'Düzenle' });
        if (!ok) { input.focus(); return; }
      }
      if (btn) btn.disabled = true;
      var th = state.dm.thread;
      try {
        if (th.compose) {
          var c = th.compose;
          var id = await rpc('dm_start', { p_org_kind: c.org_kind, p_org_id: c.org_id, p_resident_id: c.resident_id, p_body: body, p_as_org: c.as_org });
          state.dm.thread = { id: id, data: null, loading: true, error: '' };
          await loadThread();
          startPoll();
          loadInbox();
        } else {
          await rpc('dm_send', { p_thread_id: th.id, p_body: body });
          input.value = '';
          await loadThread();
        }
      } catch (e) {
        toast(e.message || 'Mesaj gönderilemedi.');
        if (btn) btn.disabled = false;
      }
    }

    /* ---------- olaylar ---------- */
    document.addEventListener('submit', function (e) {
      if (e.target && e.target.id === 'dm-form') { e.preventDefault(); send(); }
    });
    document.addEventListener('keydown', function (e) {
      if (e.target && e.target.id === 'dm-input' && e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); send(); }
    });
    document.addEventListener('click', async function (e) {
      var el = e.target.closest && e.target.closest('[data-dm-tab], [data-dm-open], [data-dm-start], [data-dm-back], [data-dm-del], [data-dm-hide], [data-dm-report], [data-dm-resblock], [data-dm-ext]');
      if (!el) return;
      var ds = el.dataset;
      if (ds.dmExt) {
        e.preventDefault();
        var ok = await ctx.siteConfirm({ title: 'Dış bağlantı', text: 'Mahallemiz dışındaki bir sayfaya gidiyorsun:\n' + el.getAttribute('href') + '\nBağlantıyı gönderen kişiye güveniyorsan devam et.', confirmLabel: 'Aç', cancelLabel: 'Vazgeç' });
        if (ok) window.open(el.getAttribute('href'), '_blank', 'noopener');
        return;
      }
      e.preventDefault(); e.stopPropagation();
      if (ds.dmTab) { state.dm.tab = ds.dmTab; ctx.renderApp(); return; }
      if (ds.dmOpen) { openThread(ds.dmOpen); return; }
      if (ds.dmStart) { if (!state.dm.inbox.length) { try { await loadInbox(); } catch (x) {} } startCompose(ds.dmStart); return; }
      if (ds.dmBack) { stopPoll(); state.dm.tab = 'dm'; ctx.go('messages'); return; }
      var th = state.dm.thread;
      if (ds.dmDel) {
        if (!(await ctx.siteConfirm({ title: 'Mesaj silinsin mi?', text: 'Karşı tarafta "Bu mesaj silindi" yazacak.', confirmLabel: 'Sil', cancelLabel: 'Vazgeç', danger: true }))) return;
        try { await rpc('dm_delete_message', { p_message_id: ds.dmDel }); await loadThread(); } catch (err) { toast(err.message || 'Silinemedi.'); }
        return;
      }
      if (ds.dmHide) {
        if (!(await ctx.siteConfirm({ title: 'Sohbet silinsin mi?', text: 'Sohbet yalnızca senin listenden kalkar. Karşı taraf yeni mesaj yazarsa yeniden görünür.', confirmLabel: 'Sil', cancelLabel: 'Vazgeç', danger: true }))) return;
        try { await rpc('dm_hide_thread', { p_thread_id: ds.dmHide }); stopPoll(); toast('Sohbet silindi.'); ctx.go('messages'); } catch (err) { toast(err.message || 'Silinemedi.'); }
        return;
      }
      if (ds.dmReport) {
        var reason = await ctx.sitePrompt({ title: 'Sohbeti şikâyet et', text: 'Şikâyet nedenini seç ya da yaz (spam, taciz, dolandırıcılık, uygunsuz içerik). Moderasyon yalnızca bu sohbetin son mesajlarını görebilir.', rows: 3, maxLength: 500, required: true, placeholder: 'Örn. Dolandırıcılık: ödeme istiyor…', confirmLabel: 'Şikâyeti gönder' });
        if (reason === null || reason === undefined || !String(reason).trim()) return;
        try {
          await api('/rest/v1/reports', { method: 'POST', body: JSON.stringify({ reporter_id: state.session.user_id, target_type: 'message', target_id: ds.dmReport, reason: String(reason).trim() }) });
          toast('Şikâyetin moderasyona iletildi.');
        } catch (err) { toast(err.message || 'Şikâyet gönderilemedi.'); }
        return;
      }
      if (ds.dmResblock && th && th.data) {
        var block = ds.dmResblock === '1';
        if (block && !(await ctx.siteConfirm({ title: 'Sakin engellensin mi?', text: 'Bu sakin işletmenize mesaj gönderemez. Engeli istediğiniz zaman kaldırabilirsiniz.', confirmLabel: 'Engelle', cancelLabel: 'Vazgeç', danger: true }))) return;
        try { await rpc('dm_business_block_resident', { p_business_id: th.data.org_id, p_profile_id: th.data.head.counterpart_id, p_block: block }); toast(block ? 'Sakin engellendi.' : 'Engel kaldırıldı.'); await loadThread(); } catch (err) { toast(err.message || 'İşlem yapılamadı.'); }
      }
    }, true);

    var out = { tabsHtml: tabsHtml, loadInbox: loadInbox, renderInbox: renderInbox, renderThread: renderThread, openThread: openThread, refreshUnread: refreshUnread, unreadForContext: unreadForContext, stopPoll: stopPoll };
    window.MHDM = out;
    return out;
  };
})();
