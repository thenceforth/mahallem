(function () {
  'use strict';
  // sitepanel modülü. app.js içinden window.MHMods.sitepanel(ctx) ile kurulur.
  window.MHMods = window.MHMods || {};
  window.MHMods.sitepanel = function (ctx) {
    var esc = ctx.esc, icon = ctx.icon, siteConfirm = ctx.siteConfirm, toast = ctx.toast, publicName = function (n) { return String(n || '').trim() || 'Komşu'; } /* adlar sunucuda kurala göre gelir */, api = ctx.api, refreshUnreadNotifications = ctx.refreshUnreadNotifications, renderApp = ctx.renderApp, openGroupDetail = ctx.openGroupDetail, groupParts = ctx.groupParts, bindGroupDetail = ctx.bindGroupDetail, openGroupChat = ctx.openGroupChat, siteMoney = ctx.siteMoney, siteDate = ctx.siteDate, siteDateTime = ctx.siteDateTime, pollOptions = ctx.pollOptions, state = ctx.state;
    var ops = window.MHMods.ops({ esc: esc, api: api, toast: toast, siteConfirm: siteConfirm, siteDate: siteDate, siteDateTime: siteDateTime, publicName: publicName, state: state, reload: function () { return state.sitePanel && state.sitePanel.staffOnly ? loadStaffData() : loadSitePanel(); } });
    var finance = window.MHMods.sitefinance ? window.MHMods.sitefinance(ctx) : null;

    function openBizStaffPanel(bizId, name, title) {
      state.sitePanel = { groupId: bizId, bizId: bizId, group: { id: bizId, name: name || 'İşletme', kind: 'business' }, staffTitle: title || 'Personel', tab: 'gorev', staffOnly: true, loading: false, canManage: false, isOwner: false, shifts: [], plates: [], opsTasks: [], incidents: [], staff: [] };
      state.view = 'groupSite';
      renderApp();
    }

    async function openStaffPanel(groupId, name, title) {
      state.sitePanel = { groupId: groupId, group: { id: groupId, name: name || 'Site', kind: 'site' }, staffTitle: title || 'Personel', tab: 'ogorev', staffOnly: true, loading: true, canManage: false, isOwner: false, shifts: [], plates: [], opsTasks: [], incidents: [], staff: [] };
      state.view = 'groupSite';
      renderApp();
      await loadStaffData();
    }

    async function loadStaffData() {
      if (state.sitePanel && state.sitePanel.bizId) return;
      var sp = state.sitePanel;
      sp.loading = true; sp.error = '';
      try {
        try { sp.shifts = await api('/rest/v1/rpc/group_shift_list', { method: 'POST', body: JSON.stringify({ p_group_id: sp.groupId }) }) || []; } catch (e) { sp.shifts = []; }
        try { sp.plates = await api('/rest/v1/rpc/group_plate_list', { method: 'POST', body: JSON.stringify({ p_group_id: sp.groupId, p_q: sp.plateQ || null, p_limit: 100 }) }) || []; } catch (e) { sp.plates = []; }
        await ops.load(sp, false);
      } catch (e) { sp.error = e.message || 'Veriler yüklenemedi.'; }
      finally { sp.loading = false; renderApp(); }
    }

    function renderStaffPanel(sp) {
      if (sp.bizId) return '<div class="site-admin"><div class="site-admin-head"><button type="button" class="prod-back" data-nav-back="1" data-site-back="1"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg><span>Geri</span></button><div class="site-admin-logo">' + icon('shield', 24) + '</div><div class="site-admin-head-b"><p class="prod-eyebrow">Personel paneli</p><h1>' + esc(sp.group.name) + '</h1><p class="prod-sub">' + esc(sp.staffTitle) + ' olarak çalışıyorsun</p></div></div><div id="bizops-slot" class="bz-sec bo" data-biz="' + esc(sp.bizId) + '" data-mode="staff"></div></div>';
      var tabs = [['ogorev', 'Görevlerim', 'check'], ['vardiya', 'Vardiya', 'clock'], ['plaka', 'Plaka Defteri', 'shield'], ['olay', 'Olay & Arıza', 'bell']];
      var open = (sp.opsTasks || []).filter(function (t) { return !t.done_at; }).length;
      var nav = '<nav class="site-nav" aria-label="Operasyon bölümleri"><div class="site-nav-group"><small>Operasyon</small><div class="site-admin-tabs">' + tabs.map(function (t) {
        return '<button type="button" class="site-admin-tab' + (sp.tab === t[0] ? ' on' : '') + '" data-site-tab="' + t[0] + '">' + icon(t[2], 15) + '<span>' + t[1] + '</span>' + (t[0] === 'ogorev' && open ? '<b>' + open + '</b>' : '') + '</button>';
      }).join('') + '</div></div></nav>';
      var content;
      if (sp.loading) content = '<section class="prod-card"><div class="prod-empty">Operasyon verileri yükleniyor…</div></section>';
      else if (sp.error) content = '<section class="prod-card"><p class="prod-error">' + esc(sp.error) + '</p></section>';
      else if (sp.tab === 'vardiya') content = renderSiteShifts();
      else if (sp.tab === 'plaka') content = renderSitePlates();
      else if (sp.tab === 'olay') content = ops.render('olay', sp, false);
      else content = ops.render('ogorev', sp, false);
      return '<div class="site-admin"><div class="site-admin-head"><button type="button" class="prod-back" data-nav-back="1" data-site-back="1"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg><span>Geri</span></button><div class="site-admin-logo">' + icon('shield', 24) + '</div>' +
        '<div class="site-admin-head-b"><p class="prod-eyebrow">Personel paneli</p><h1>' + esc(sp.group.name) + '</h1><p class="prod-sub">' + esc(sp.staffTitle) + ' olarak çalışıyorsun</p></div>' +
        '</div>' + nav + '<div class="site-admin-content">' + content + '</div></div>';
    }

    function bindStaffPanel() {
      var sp = state.sitePanel;
      document.querySelectorAll('[data-site-back]').forEach(function (b) { b.onclick = function () { state.view = 'groups'; renderApp(); }; });
      document.querySelectorAll('[data-site-tab]').forEach(function (b) { b.onclick = function () { sp.tab = b.dataset.siteTab; renderApp(); }; });
      var plateForm = document.getElementById('plate-form');
      if (plateForm) plateForm.onsubmit = function (e) { e.preventDefault(); addSitePlate(); };
      var plateSearch = document.getElementById('plate-search-form');
      if (plateSearch) plateSearch.onsubmit = function (e) { e.preventDefault(); sp.plateQ = (document.getElementById('plate-q') || {}).value || ''; loadStaffData(); };
      ops.bind(sp);
    }

    async function openGroupSitePanel(groupId) {
      if (!state.groups.detail || state.groups.detail.group.id !== groupId) {
        await openGroupDetail(groupId, true);
      }
      if (!state.groups.detail) { toast('Grup bulunamadı.'); return; }
      var d = state.groups.detail;
      state.sitePanel = { groupId: groupId, group: d.group, tab: 'ozet', loading: true, error: '',
        canManage: !!d.canManage, isOwner: !!d.isOwner, isTeacher: !!((state.groups.members || []).filter(function (m) { return m.profile_id === state.session.user_id; })[0] || {}).is_teacher,
        ledger: [], editLedger: null, polls: [], votes: [], feedback: [], events: [], meetings: [], announcements: [], tasks: [], rsvps: [], buildings: [], units: [], unitNotices: [], dues: [], requests: [], students: [], forms: [], formResponses: [], fin: null, siteChat: null, setupWizard: null, structureLoaded: false };
      state.view = 'groupSite';
      renderApp();
      await loadSitePanel();
    }

    async function loadSitePanel() {
      if (state.sitePanel && state.sitePanel.staffOnly) return loadStaffData();
      var sp = state.sitePanel;
      var gid = sp.groupId;
      sp.loading = true; sp.error = '';
      renderApp();
      try {
        var base = '/rest/v1/';
        var q = '&group_id=eq.' + encodeURIComponent(gid);
        // Birbirinden bağımsız yüklemeler aynı anda yapılır (önceden 7 ayrı tur bekleniyordu)
        await Promise.all([
          (async function () {
            var res = await Promise.all([
              api(base + 'group_ledger?select=id,created_by,kind,title,amount,entry_date,note,created_at' + q + '&order=entry_date.desc&limit=100'),
              api(base + 'group_polls?select=id,created_by,question,options,closed,created_at' + q + '&order=created_at.desc&limit=50'),
              api(base + 'group_poll_votes?select=poll_id,profile_id,option_index,custom_text&limit=500'),
              api(base + 'group_feedback?select=id,created_by,kind,title,body,status,published,published_at,created_at' + q + '&order=created_at.desc&limit=100'),
              api(base + 'group_events?select=id,created_by,kind,title,description,starts_at,place,meeting_id,created_at' + q + '&order=created_at.desc&limit=100')
            ]);
            sp.ledger = res[0] || [];
            sp.polls = res[1] || [];
            sp.votes = res[2] || [];
            sp.feedback = res[3] || [];
            sp.events = res[4] || [];
          })(),
          (async function () {
            if (sp.group && sp.group.kind === 'veli') {
              try { sp.meetings = await api('/rest/v1/rpc/veli_meeting_slots', { method: 'POST', body: JSON.stringify({ p_group_id: gid }) }) || []; }
              catch (e) { sp.meetings = []; }
            } else { sp.meetings = []; }
          })(),
          (async function () {
            try {
              var extra = await Promise.all([
                api('/rest/v1/rpc/group_announcements_list', { method: 'POST', body: JSON.stringify({ p_group_id: gid }) }),
                api('/rest/v1/rpc/group_tasks_list', { method: 'POST', body: JSON.stringify({ p_group_id: gid }) }),
                api('/rest/v1/rpc/group_event_rsvps_list', { method: 'POST', body: JSON.stringify({ p_group_id: gid }) })
              ]);
              sp.announcements = extra[0] || [];
              sp.tasks = extra[1] || [];
              sp.rsvps = extra[2] || [];
            } catch (e) {
              sp.announcements = []; sp.tasks = []; sp.rsvps = [];
            }
          })(),
          (async function () {
            sp.buildings = []; sp.units = []; sp.unitNotices = [];
            if (sp.group && sp.group.kind === 'site') {
              try {
                var structure = await Promise.all([
                  api('/rest/v1/rpc/site_building_list', { method: 'POST', body: JSON.stringify({ p_group_id: gid }) }),
                  api('/rest/v1/rpc/site_unit_list', { method: 'POST', body: JSON.stringify({ p_group_id: gid }) }),
                  api('/rest/v1/rpc/site_unit_notices_list', { method: 'POST', body: JSON.stringify({ p_group_id: gid }) }),
                  api('/rest/v1/rpc/site_dues_list', { method: 'POST', body: JSON.stringify({ p_group_id: gid }) }),
                  api('/rest/v1/rpc/site_requests_list', { method: 'POST', body: JSON.stringify({ p_group_id: gid }) })
                ]);
                sp.buildings = structure[0] || [];
                sp.units = structure[1] || [];
                sp.unitNotices = structure[2] || [];
                sp.dues = structure[3] || [];
                sp.requests = structure[4] || [];
              } catch (e) { sp.buildings = []; sp.units = []; sp.unitNotices = []; sp.dues = []; sp.requests = []; }
            }
          })(),
          (async function () {
            if (sp.group && sp.group.kind === 'site') {
              sp.shifts = []; sp.opsTasks = []; sp.incidents = []; sp.staff = [];
              if (sp.canManage) {
                try { sp.shifts = await api('/rest/v1/rpc/group_shift_list', { method: 'POST', body: JSON.stringify({ p_group_id: gid }) }) || []; } catch (e) { sp.shifts = []; }
                await ops.load(sp, true);
              }
              sp.plates = [];
              if (sp.canManage) {
                try { sp.plates = await api('/rest/v1/rpc/group_plate_list', { method: 'POST', body: JSON.stringify({ p_group_id: gid, p_q: sp.plateQ || null, p_limit: 100 }) }) || []; } catch (e) { sp.plates = []; }
              }
            }
          })(),
          (async function () {
            if (sp.group && sp.group.kind === 'veli') {
              try {
                var cls = await Promise.all([
                  api('/rest/v1/rpc/veli_students_list', { method: 'POST', body: JSON.stringify({ p_group_id: gid }) }),
                  api('/rest/v1/rpc/veli_forms_list', { method: 'POST', body: JSON.stringify({ p_group_id: gid }) }),
                  api('/rest/v1/rpc/veli_form_responses_list', { method: 'POST', body: JSON.stringify({ p_group_id: gid }) })
                ]);
                sp.students = cls[0] || [];
                sp.forms = cls[1] || [];
                sp.formResponses = cls[2] || [];
              } catch (e) { sp.students = []; sp.forms = []; sp.formResponses = []; }
            }
          })(),
          (async function () {
            if (sp.group && sp.group.kind === 'site' && finance) {
              try { await finance.load(sp); } catch (finErr) { sp.fin = sp.fin || { tab: 'ozet', error: finErr.message || 'Mali işler yüklenemedi.' }; }
            }
          })()
        ]);
      } catch (e) {
        sp.error = e.message || 'Site yönetimi verileri yüklenemedi.';
      } finally {
        sp.structureLoaded = true;
        sp.loading = false; renderApp();
        refreshUnreadNotifications();
      }
    }

    function renderGroupTab(tab, sp) {
      if (!state.groups.detail || state.groups.detailLoading) return '<section class="prod-card"><div class="prod-empty">Grup yükleniyor…</div></section>';
      var P = groupParts();
      if (tab === 'uyeler') return P.members;
      if (tab === 'davet') return P.inviteNo + P.inviteLink;
      return (P.d.isOwner ? '<section class="prod-card"><h2>Yönetimi devret</h2><p class="prod-sub" style="margin-top:-3px">Grubu yönetmeyi aktif bir üyeye devredebilirsin.</p>' + P.transfer + '</section>' : '') + P.danger;
    }

    function siteExpandIcon(expanded) {
      return '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
        (expanded ? '<path d="M8 3H3v5M16 3h5v5M8 21H3v-5M16 21h5v-5"/>' : '<path d="M3 8V3h5M21 8V3h-5M3 16v5h5M21 16v5h-5"/>') + '</svg>';
    }

    function openSiteNavGroupForTab(sp, tab) {
      var target = document.querySelector('.site-nav [data-site-tab="' + tab + '"]');
      if (!target) return;
      var gi = target.dataset.siteNavGroup;
      if (gi == null) return;
      sp.siteNavOpen = {};
      var groups = document.querySelectorAll('[data-site-nav-toggle]');
      for (var i = 0; i < groups.length; i++) sp.siteNavOpen[i] = false;
      sp.siteNavOpen[Number(gi)] = true;
    }

    function bindSiteNav() {
      var sp = state.sitePanel;
      if (!sp) return;
      var groups = document.querySelectorAll('[data-site-nav-toggle]');
      document.querySelectorAll('[data-site-nav-toggle]').forEach(function (btn) {
        btn.onclick = function () {
          var gi = Number(btn.dataset.siteNavToggle);
          var wasOpen = btn.getAttribute('aria-expanded') === 'true';
          sp.siteNavOpen = {};
          for (var i = 0; i < groups.length; i++) sp.siteNavOpen[i] = false;
          if (!wasOpen) sp.siteNavOpen[gi] = true;
          renderApp();
        };
      });
    }

    function bindSiteFullscreen() {
      var admin = document.querySelector('.site-admin');
      var btn = document.querySelector('[data-site-fullscreen]');
      if (!admin || !btn) return;
      function fallbackOn() { try { return document.body.dataset.siteFsFallback === '1'; } catch (x) { return false; } }
      function setFallback(on) {
        try {
          document.body.classList.toggle('site-admin-fs', !!on);
          if (on) document.body.dataset.siteFsFallback = '1'; else delete document.body.dataset.siteFsFallback;
        } catch (x) {}
      }
      function sync() {
        var native = document.fullscreenElement === document.documentElement;
        var fb = fallbackOn();
        var on = native || fb;
        try { document.body.classList.toggle('site-admin-fs', on); } catch (x) {}
        btn.setAttribute('aria-pressed', on ? 'true' : 'false');
        btn.innerHTML = siteExpandIcon(on) + '<span>' + (on ? 'Tam ekrandan çık' : 'Tam ekran') + '</span>';
      }
      btn.onclick = async function () {
        if (document.fullscreenElement) {
          try { if (document.exitFullscreen) await document.exitFullscreen(); } catch (e) {}
          sync();
          return;
        }
        if (fallbackOn()) { setFallback(false); sync(); return; }
        try {
          if (document.documentElement.requestFullscreen) await document.documentElement.requestFullscreen();
          else setFallback(true);
        } catch (e) {
          // Tarayıcı/iframe tam ekran izni vermediyse modülü görünüm tam ekranına al.
          setFallback(true);
        }
        sync();
      };
      if (!window.__mhSiteFsBound) {
        document.addEventListener('fullscreenchange', function () {
          var b = document.querySelector('[data-site-fullscreen]');
          var native = document.fullscreenElement === document.documentElement;
          try { document.body.classList.toggle('site-admin-fs', native || fallbackOn()); } catch (x) {}
          var on = native || fallbackOn();
          if (!b) return;
          b.setAttribute('aria-pressed', on ? 'true' : 'false');
          b.innerHTML = siteExpandIcon(on) + '<span>' + (on ? 'Tam ekrandan çık' : 'Tam ekran') + '</span>';
        });
        document.addEventListener('keydown', function (e) {
          if (e.key === 'Escape' && fallbackOn() && !document.fullscreenElement) { setFallback(false); var b = document.querySelector('[data-site-fullscreen]'); if (b) sync(); }
        });
        window.__mhSiteFsBound = true;
      }
      sync();
    }

    function siteChatInitials(name) {
      var parts = String(name || 'Komşu').trim().split(/\s+/).filter(Boolean);
      return ((parts[0] || 'K')[0] + (parts.length > 1 ? (parts[parts.length - 1] || '')[0] : '')).toUpperCase();
    }

    function siteChatDay(iso) {
      var d = new Date(iso); if (isNaN(d.getTime())) return '';
      var today = new Date(); var a = new Date(d.getFullYear(), d.getMonth(), d.getDate()); var b = new Date(today.getFullYear(), today.getMonth(), today.getDate());
      var diff = Math.round((b - a) / 86400000);
      return diff === 0 ? 'Bugün' : diff === 1 ? 'Dün' : d.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' });
    }

    function renderSiteChat() {
      var sp = state.sitePanel;
      var c = sp.siteChat || { messages: [], loading: true, error: '' };
      var lastDay = '';
      var thread = '';
      if (c.loading && !c.messages.length) thread = '<div class="prod-empty">Mesajlar yükleniyor…</div>';
      else if (!c.messages.length) thread = '<div class="chat-empty-wrap"><div class="chat-empty-ic">' + icon('message', 26) + '</div><b>Henüz mesaj yok</b><p>Site grubunun ilk mesajını sen yaz. Mesajlar yalnızca bu grubun üyelerine görünür.</p></div>';
      else {
        thread = c.messages.map(function (m) {
          var mine = !!m.is_mine;
          var sender = publicName(m.sender_display || 'Komşu');
          var day = siteChatDay(m.created_at);
          var sep = day !== lastDay ? '<div class="chat-day"><span>' + esc(day) + '</span></div>' : '';
          lastDay = day;
          var time = new Date(m.created_at).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' }) + (m.edited_at ? ' · düzenlendi' : '');
          return sep + '<div class="chat-row ' + (mine ? 'mine' : '') + '">' +
            (mine ? '' : '<span class="chat-avatar">' + esc(siteChatInitials(m.sender_display)) + '</span>') +
            '<div class="chat-bubble">' + (mine ? '' : '<div class="chat-sender">' + esc(sender) + '</div>') +
            '<p>' + esc(m.body) + '</p><time>' + esc(time) + '</time></div></div>';
        }).join('');
      }
      return '<section class="prod-card site-chat-card"><div class="chat-screen site-chat-screen">' +
        '<div class="chat-head"><span class="chat-head-avatar">🏢</span><div class="chat-head-b"><h1>' + esc(sp.group ? sp.group.name : 'Site sohbeti') + '</h1><small>Site yönetimi sohbeti · yalnızca üyeler</small></div>' +
        '<button class="chat-refresh" type="button" data-site-chat-refresh="1" aria-label="Yenile">↻</button></div>' +
        (c.error ? '<p class="prod-error">' + esc(c.error) + '</p>' : '') +
        '<div class="chat-thread" id="site-chat-thread" aria-live="polite">' + thread + '</div>' +
        '<form id="site-chat-form" class="chat-composer"><div class="chat-composer-in"><input class="prod-input" id="site-chat-body" maxlength="2000" placeholder="Site grubuna mesaj yaz…" autocomplete="off" required><button class="chat-send" type="submit" aria-label="Gönder">' + icon('send', 18) + '</button></div><small class="chat-hint">Grup üyeleri bu mesajı görebilir.</small></form></div></section>';
    }

    async function loadSiteChat() {
      var sp = state.sitePanel;
      if (!sp || !sp.groupId) return;
      if (!sp.siteChat) sp.siteChat = { messages: [], loading: true, error: '' };
      sp.siteChat.loading = true; sp.siteChat.error = '';
      renderApp();
      try {
        sp.siteChat.messages = await api('/rest/v1/rpc/group_chat_messages', { method: 'POST', body: JSON.stringify({ p_group_id: sp.groupId, p_limit: 100 }) }) || [];
      } catch (e) { sp.siteChat.error = e.message || 'Mesajlar yüklenemedi.'; }
      finally { sp.siteChat.loading = false; renderApp(); }
      if (!sp.siteChat.error) {
        try { await api('/rest/v1/rpc/mark_group_read', { method: 'POST', body: JSON.stringify({ p_group_id: sp.groupId }) }); } catch (e2) {}
        state.groupUnread = state.groupUnread || {}; state.groupUnread[sp.groupId] = 0;
        if (window.MHBadges) window.MHBadges();
      }
      setTimeout(function () { var t = document.getElementById('site-chat-thread'); if (t) t.scrollTop = t.scrollHeight; }, 30);
    }

    async function sendSiteChatMessage() {
      var sp = state.sitePanel;
      var input = document.getElementById('site-chat-body');
      var text = input ? input.value.trim() : '';
      if (!text || !sp) return;
      var btn = document.querySelector('#site-chat-form button[type="submit"]');
      if (btn) btn.disabled = true;
      try {
        await api('/rest/v1/rpc/send_group_message', { method: 'POST', body: JSON.stringify({ p_group_id: sp.groupId, p_body: text }) });
        input.value = '';
        await loadSiteChat();
      } catch (e) { toast(e.message || 'Mesaj gönderilemedi.'); if (btn) btn.disabled = false; }
    }

    function renderGroupSite() {
      if (state.sitePanel && state.sitePanel.staffOnly) return renderStaffPanel(state.sitePanel);
      var sp = state.sitePanel;
      var g = sp.group;
      if (!g) return '<div class="prod-card"><div class="prod-empty">Grup yükleniyor…</div></div>';
      var isVeli = g.kind === 'veli';
      var gd = state.groups.detail;
      if (gd && gd.group.id === sp.groupId) { sp.canManage = !!gd.canManage; sp.isOwner = !!gd.isOwner; }
      var members = state.groups.members || [];
      var balance = 0;
      sp.ledger.forEach(function (x) { balance += x.kind === 'income' ? Number(x.amount) || 0 : -(Number(x.amount) || 0); });
      var openPolls = sp.polls.filter(function (p) { return !p.closed; }).length;
      var pendingFeedback = sp.feedback.filter(function (f) { return f.status === 'new'; }).length;
      var mgr = !!sp.canManage;
      if (sp.tab === 'finans') sp.tab = 'finborc';
      if (sp.tab === 'hizmet') sp.tab = 'talep';
      var FIN_TABS = { finsakin: 'daireler', finborc: 'borclar', finkalip: 'kalip', finhesap: 'hesaplar', finodeme: 'odemeler', fingecmis: 'gecmis' };
      var fin = sp.fin || {};
      var openRequests = (sp.requests || []).filter(function (r) { return r.status === 'open' || r.status === 'in_progress'; }).length;
      var pendingPayments = (fin.payments || []).filter(function (p) { return p.status === 'pending'; }).length;
      var G = isVeli ? [
        ['Genel', [['ozet', 'Özet', 'home'], ['duyuru', 'Duyurular', 'bell'], ['sohbet', 'Sohbet', 'message']]],
        ['Sınıf', [['sinif', 'Sınıf listesi', 'users'], ['gorusme', 'Veli görüşmeleri', 'calendar'], ['gorev', 'Ödev ve görevler', 'check'], ['kasa', 'Sınıf kasası', 'bank']]],
        ['Katılım', [['anket', 'Anketler', 'chart'], ['gorus', 'Öneri ve şikâyet', 'message'], ['toplanti', 'Toplantı ve etkinlik', 'calendar']]],
        ['Grup', [['uyeler', 'Üyeler', 'users']].concat(mgr ? [['davet', 'Davet', 'plus'], ['ayar', 'Ayarlar', 'gear']] : [])]
      ] : [
        ['Genel', [['ozet', 'Özet', 'home'], ['duyuru', 'Duyurular', 'bell'], ['sohbet', 'Sohbet', 'message']]],
        ['Daireler', mgr ? [['birim', 'Bina, daire ve dükkan', 'home'], ['finsakin', 'Daire sakinleri', 'users'], ['uyeler', 'Grup üyeleri', 'users'], ['davet', 'Davet', 'plus']] : [['birim', 'Dairem', 'home'], ['uyeler', 'Grup üyeleri', 'users']]],
        ['Finans', mgr ? [['finborc', 'Borç ve aidatlar', 'wallet'], ['finodeme', 'Ödemeler ve itirazlar', 'check'], ['kasa', 'Kasa defteri', 'bank'], ['finhesap', 'Ödeme hesapları', 'bank'], ['finkalip', 'Maliyet kalıpları', 'refresh'], ['fingecmis', 'İşlem geçmişi', 'clock']] : [['finborc', 'Borçlarım', 'wallet'], ['finodeme', 'Ödemelerim', 'check'], ['kasa', 'Kasa defteri', 'bank']]],
        ['Talepler', [['talep', 'Arıza ve talepler', 'flag'], ['gorus', 'Öneri ve şikâyet', 'message'], ['anket', 'Anketler', 'chart'], ['toplanti', 'Toplantı ve etkinlik', 'calendar']]]
      ].concat(mgr ? [
        ['Operasyon', [['ogorev', 'Görevler', 'check'], ['vardiya', 'Vardiya', 'clock'], ['plaka', 'Plaka defteri', 'shield'], ['olay', 'Olay defteri', 'bell'], ['personel', 'Personel', 'users']]],
        ['Yönetim', [['ayar', 'Grup ayarları', 'gear']]]
      ] : []);
      if (!finance) G = G.map(function (grp) { return [grp[0], grp[1].filter(function (t) { return !FIN_TABS[t[0]]; })]; });
      var BADGE = { anket: openPolls, gorus: mgr ? pendingFeedback : 0, talep: mgr ? openRequests : 0, finodeme: mgr ? pendingPayments : 0 };
      var currentTabLabel = '', currentSection = '';
      G.forEach(function (grp) { grp[1].forEach(function (t) { if (t[0] === sp.tab) { currentTabLabel = t[1]; currentSection = grp[0]; } }); });
      if (!currentTabLabel) { currentTabLabel = sp.tab === 'gorev' ? 'Görevler' : 'Özet'; currentSection = 'Genel'; }
      var activeGroup = 0;
      G.forEach(function (grp, gi) { if (grp[1].some(function (t) { return t[0] === sp.tab; })) activeGroup = gi; });
      var tabHtml = '<button type="button" class="site-nav-switch" data-site-nav-switch aria-expanded="' + (sp.navSheet ? 'true' : 'false') + '" aria-controls="site-nav">' + icon('layers', 16) + '<span>' + esc(currentSection) + '</span><b>' + esc(currentTabLabel) + '</b>' + icon('chevron-right', 14) + '</button>' +
        '<nav class="site-nav site-nav--v2' + (sp.navSheet ? ' site-nav--open' : '') + '" id="site-nav" aria-label="Panel bölümleri">' + G.map(function (grp, gi) {
          var sectionOpen = sp.siteNavOpen && typeof sp.siteNavOpen[gi] === 'boolean' ? sp.siteNavOpen[gi] : gi === activeGroup;
          var sectionId = 'site-nav-section-' + gi;
          return '<div class="site-nav-group' + (sectionOpen ? ' open' : '') + '"><button type="button" class="site-nav-head" data-site-nav-toggle="' + gi + '" aria-expanded="' + (sectionOpen ? 'true' : 'false') + '" aria-controls="' + sectionId + '"><span>' + esc(grp[0]) + '</span><span class="site-nav-caret" aria-hidden="true">' + icon('chevron-right', 14) + '</span></button><div class="site-admin-tabs" id="' + sectionId + '" role="group" aria-label="' + esc(grp[0]) + '"' + (sectionOpen ? '' : ' hidden') + '>' + grp[1].map(function (t) {
            var n = BADGE[t[0]] || 0;
            return '<button type="button" class="site-admin-tab' + (sp.tab === t[0] ? ' on' : '') + '" data-site-tab="' + t[0] + '" data-site-nav-group="' + gi + '"' + (sp.tab === t[0] ? ' aria-current="page"' : '') + '>' + icon(t[2], 16) + '<span>' + esc(t[1]) + '</span>' + (n ? '<b>' + n + '</b>' : '') + '</button>';
          }).join('') + '</div></div>';
        }).join('') + '</nav>';
      var content = '';
      if (sp.loading) content = '<section class="prod-card"><div class="prod-empty">' + (isVeli ? 'Veli grubu' : 'Site yönetimi') + ' verileri yükleniyor…</div></section>';
      else if (sp.error) content = '<section class="prod-card"><p class="prod-error">' + esc(sp.error) + '</p></section>';
      else if (sp.tab === 'ozet') content = renderSiteOverview(isVeli);
      else if (sp.tab === 'birim') content = renderSiteStructure();
      else if (FIN_TABS[sp.tab] && finance) { sp.finEmbedded = true; if (!sp.fin) sp.fin = { tab: 'ozet' }; sp.fin.tab = FIN_TABS[sp.tab]; content = finance.render(sp); }
      else if (sp.tab === 'talep') content = renderSiteServices();
      else if (sp.tab === 'sohbet') content = renderSiteChat();
      else if (sp.tab === 'hizmet') content = renderSiteServices();
      else if (sp.tab === 'kasa') content = renderSiteLedger();
      else if (sp.tab === 'duyuru') content = renderSiteAnnouncements();
      else if (sp.tab === 'gorev') content = renderSiteTasks();
      else if (sp.tab === 'anket') content = renderSitePolls();
      else if (sp.tab === 'gorus') content = renderSiteFeedback();
      else if (sp.tab === 'vardiya' && sp.canManage) content = renderSiteShifts();
      else if (sp.tab === 'plaka' && sp.canManage) content = renderSitePlates();
      else if ((sp.tab === 'ogorev' || sp.tab === 'olay' || sp.tab === 'personel') && sp.canManage && !isVeli) content = ops.render(sp.tab, sp, true);
      else if (sp.tab === 'gorusme') content = renderVeliMeetings();
      else if (sp.tab === 'sinif') content = renderVeliClass();
      else if (sp.tab === 'uyeler' || sp.tab === 'davet' || sp.tab === 'ayar') content = renderGroupTab(sp.tab, sp);
      else content = renderSiteEvents();
      var showKpis = sp.tab === 'ozet';
      var todayK = new Date().toISOString().slice(0, 10);
      var fsum = (fin.summary && fin.summary[0]) || {};
      var kpis;
      if (isVeli) {
        kpis = [['kasa', 'Sınıf kasası', siteMoney(balance), 'Gelir − gider', ''], ['sinif', 'Veli', members.length, 'Aktif veli', ''], ['anket', 'Açık anket', openPolls, sp.polls.length + ' anket', openPolls ? 'hot' : ''], ['gorus', 'Bekleyen öneri', pendingFeedback, sp.feedback.length + ' kayıt', pendingFeedback ? 'hot' : '']];
      } else if (mgr) {
        var openTotal = Number(fsum.open_charge_total || 0), overdueTotal = Number(fsum.overdue_charge_total || 0);
        kpis = [['finborc', 'Açık borç', siteMoney(openTotal), Number(fsum.open_charge_count || 0) + ' açık kalem', openTotal > 0 ? 'warn' : ''], ['finborc', 'Gecikmiş borç', siteMoney(overdueTotal), 'Vadesi geçmiş', overdueTotal > 0 ? 'bad' : ''], ['talep', 'Açık arıza ve talep', openRequests, (sp.requests || []).length + ' kayıt', openRequests ? 'hot' : ''], ['kasa', 'Kasa bakiyesi', siteMoney(balance), 'Gelir − gider', '']];
      } else {
        var myOpen = 0, myOver = 0, myN = 0;
        (fin.charges || []).forEach(function (c) { if (c.status === 'open' || c.status === 'partial' || c.status === 'disputed') { var rest = Number(c.amount || 0) - Number(c.paid_amount || 0); myOpen += rest; myN++; if (c.due_date && String(c.due_date).slice(0, 10) < todayK) myOver += rest; } });
        kpis = [['finborc', 'Borcum', siteMoney(myOpen), myN + ' açık kalem', myOpen > 0 ? 'warn' : ''], ['finborc', 'Gecikmiş borcum', siteMoney(myOver), 'Vadesi geçmiş', myOver > 0 ? 'bad' : ''], ['talep', 'Açık talepler', openRequests, 'Arıza ve talepler', ''], ['anket', 'Açık anket', openPolls, sp.polls.length + ' anket', openPolls ? 'hot' : '']];
      }
      if (!finance && !isVeli) kpis = kpis.filter(function (k) { return k[0] !== 'finborc'; });
      var kpiHtml = '<div class="site-kpis">' + kpis.map(function (k) {
        return '<button type="button" class="site-kpi' + (k[4] ? ' ' + k[4] : '') + '" data-site-tab="' + k[0] + '"><span>' + esc(k[1]) + '</span><b>' + esc(String(k[2])) + '</b><small>' + esc(k[3]) + '</small></button>';
      }).join('') + '</div>';
      return '<div class="site-admin site-admin--v2' + (showKpis ? '' : ' site-admin--focus') + '">' +
        '<div class="site-admin-head">' + '<button type="button" class="prod-back" data-nav-back="1" data-site-back="1"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg><span>Geri</span></button>' + '<div class="site-admin-logo">' + icon(isVeli ? 'users' : 'bank', 24) + '</div>' +
          '<div class="site-admin-head-b"><p class="prod-eyebrow">' + (isVeli ? 'Veli grubu' : 'Site yönetimi') + '</p><h1>' + esc(g.name) + '</h1>' +
          '<p class="prod-sub">' + members.length + ' üye <span class="site-role-chip">' + (mgr ? 'Yönetici' : 'Üye') + '</span></p></div>' +
          '<div class="site-admin-head-actions"><button type="button" class="prod-btn ghost sm site-fs-btn" data-site-fullscreen aria-pressed="false">' + siteExpandIcon(false) + '<span>Tam ekran</span></button>' +
          '</div></div>' +
        kpiHtml + tabHtml + '<div class="site-admin-content"><div class="site-breadcrumb"><span>' + esc(currentSection) + '</span><i>/</i><b>' + esc(currentTabLabel) + '</b></div>' + content + '</div></div>';
    }

    function renderSiteOverview(isVeli) {
      var sp = state.sitePanel;
      var today = new Date().toISOString().slice(0, 10);
      var members = state.groups.members || [];
      var canManage = !!sp.canManage;
      var canPublish = canManage || !!sp.isTeacher;
      var fin = sp.fin || {};
      var attn = [];
      function add(n, text, tab, tone) { if (n > 0) attn.push({ n: n, text: text, tab: tab, tone: tone || '' }); }
      if (!isVeli && finance) {
        if (canManage) {
          add((fin.payments || []).filter(function (p) { return p.status === 'pending'; }).length, 'ödeme bildirimi onay bekliyor', 'finodeme', 'warn');
          add((fin.disputes || []).filter(function (d) { return d.status === 'pending' || d.status === 'open'; }).length, 'borç itirazı yanıt bekliyor', 'finodeme', 'warn');
          add((fin.charges || []).filter(function (c) { return (c.status === 'open' || c.status === 'partial') && c.due_date && String(c.due_date).slice(0, 10) < today; }).length, 'vadesi geçmiş borç', 'finborc', 'bad');
          add((fin.outbox || []).length, 'toplu bildirim gönderilmeyi bekliyor', 'fingecmis');
          add((fin.removed || []).length, 'üyelik 30 gün içinde geri alınabilir', 'finsakin');
        } else {
          add((fin.charges || []).filter(function (c) { return c.status === 'open' || c.status === 'partial'; }).length, 'ödenmemiş borç kalemin var', 'finborc', 'warn');
        }
      }
      if (!isVeli) add((sp.requests || []).filter(function (r) { return r.status === 'open'; }).length, canManage ? 'yeni arıza / talep' : 'açık talebin var', 'talep', canManage ? 'warn' : '');
      if (canManage) add((sp.feedback || []).filter(function (f) { return f.status === 'new'; }).length, 'yeni öneri / şikâyet', 'gorus', 'warn');
      add((sp.polls || []).filter(function (p) { return !p.closed; }).length, 'açık anket', 'anket');
      if (isVeli) add((sp.tasks || []).filter(function (x) { return !x.closed_at && x.due_date && x.due_date < today; }).length, 'geciken ödev / görev', 'gorev', 'warn');
      if (!isVeli && canManage) add((sp.shifts || []).filter(function (x) { return x.shift_date === today; }).length, 'bugünkü vardiya', 'vardiya');
      add((sp.events || []).filter(function (e) { return e.starts_at && String(e.starts_at).slice(0, 10) >= today; }).length, 'yaklaşan toplantı / etkinlik', 'toplanti');
      var attnHtml = attn.length ? '<div class="site-attn">' + attn.map(function (x) {
        return '<button type="button" class="site-attn-item ' + x.tone + '" data-site-tab="' + x.tab + '"><b>' + x.n + '</b><span>' + esc(x.text) + '</span>' + icon('chevron-right', 14) + '</button>';
      }).join('') + '</div>' : '<div class="site-allclear">' + icon('check', 18) + '<span>Bekleyen iş yok.</span></div>';

      var steps = [];
      if (canManage) {
        if (isVeli) {
          steps = [
            ['Sınıf listesine öğrenci ekle', (sp.students || []).length > 0, 'sinif'],
            ['İlk duyuruyu yayınla', (sp.announcements || []).length > 0, 'duyuru'],
            ['Bir ödev veya görev ekle', (sp.tasks || []).length > 0, 'gorev'],
            ['Veli görüşme saatlerini aç', (sp.meetings || []).length > 0, 'gorusme'],
            ['Velileri gruba davet et', members.length > 1, 'davet']
          ];
        } else {
          var units = sp.units || [];
          steps = [
            ['Bina ve daireleri oluştur', units.length > 0, 'birim'],
            finance ? ['Daire sakinlerini ekle', (fin.people || []).some(function (p) { return p.person_id; }), 'finsakin'] : ['Daireleri sakinlere ata', units.some(function (u) { return u.resident_id; }), 'birim'],
            finance ? ['Ödeme hesabı (IBAN) ekle', (fin.accounts || []).length > 0, 'finhesap'] : null,
            finance ? ['İlk aidatı oluştur', (fin.charges || []).length > 0 || (fin.templates || []).length > 0, 'finborc'] : null,
            ['İlk duyuruyu yayınla', (sp.announcements || []).length > 0, 'duyuru'],
            ['Komşuları gruba davet et', members.length > 1, 'davet']
          ].filter(Boolean);
        }
      }
      var done = steps.filter(function (x) { return x[1]; }).length;
      var checkHtml = steps.length && done < steps.length ? '<section class="prod-card site-ov-card"><div class="site-section-head"><div><p class="prod-eyebrow site-eyebrow-tight">Kurulum</p><h2 class="site-h-tight">Başlangıç adımları</h2></div><span class="prod-badge">' + done + ' / ' + steps.length + '</span></div>' +
        '<div class="site-progress"><i style="width:' + Math.round(done * 100 / steps.length) + '%"></i></div>' +
        steps.map(function (x) {
          return '<button type="button" class="site-check-row' + (x[1] ? ' done' : '') + '" data-site-tab="' + x[2] + '"><span class="site-check-dot" aria-hidden="true">' + (x[1] ? icon('check', 12) : '') + '</span><span>' + esc(x[0]) + '</span>' + (x[1] ? '<small>Tamam</small>' : icon('chevron-right', 14)) + '</button>';
        }).join('') + '</section>' : '';

      var quick = [];
      if (isVeli) {
        if (canPublish) { quick.push(['duyuru', 'Duyuru yayınla', 'bell']); quick.push(['anket', 'Anket aç', 'chart']); quick.push(['gorev', 'Ödev ekle', 'check']); }
        if (canManage) quick.push(['kasa', 'Kasa hareketi', 'bank']);
      } else if (canManage) {
        quick.push(['duyuru', 'Duyuru yayınla', 'bell']);
        if (finance) quick.push(['finborc', 'Aidat veya borç ekle', 'wallet']);
        quick.push(['kasa', 'Kasa hareketi ekle', 'bank']);
        quick.push(['anket', 'Anket aç', 'chart']);
        quick.push(['birim', 'Daireye bilgi gönder', 'home']);
        quick.push(['talep', 'Arıza kaydı aç', 'flag']);
      } else {
        quick.push(['talep', 'Arıza bildir', 'flag']);
        if (finance) quick.push(['finborc', 'Borcumu öde', 'wallet']);
        quick.push(['gorus', 'Öneri gönder', 'message']);
        quick.push(['sohbet', 'Sohbete yaz', 'message']);
      }
      var quickHtml = quick.length ? '<section class="prod-card site-ov-card"><h2 class="site-h-tight">Hızlı işlemler</h2><div class="site-quick">' + quick.map(function (q) {
        return '<button type="button" class="site-quick-btn" data-site-tab="' + q[0] + '">' + icon(q[2], 16) + '<span>' + esc(q[1]) + '</span></button>';
      }).join('') + '</div></section>' : '';

      var recent = (sp.announcements || []).slice(0, 3);
      var recentHtml = '<section class="prod-card site-ov-card"><div class="site-section-head"><h2 class="site-h-tight">Son duyurular</h2><button type="button" class="prod-linkbtn" data-site-tab="duyuru">Tümünü gör</button></div>' +
        (recent.length ? recent.map(function (a) {
          return '<div class="site-log-row"><div><b>' + (a.pinned ? '<span class="site-pin">Sabit</span> ' : '') + esc(a.title || 'Duyuru') + '</b><small>' + (a.created_at ? siteDate(String(a.created_at).slice(0, 10)) : '') + '</small></div></div>';
        }).join('') : '<p class="prod-note">Henüz duyuru yok.</p>') + '</section>';

      var mine = isVeli ? (sp.tasks || []).filter(function (x) { return !x.closed_at && !x.completed_by_me && (!x.assigned_to || x.assigned_to === state.session.user_id); }).slice(0, 3) : [];
      var mineHtml = mine.length ? '<section class="prod-card site-ov-card"><div class="site-section-head"><h2 class="site-h-tight">Benim görevlerim</h2><button type="button" class="prod-linkbtn" data-site-tab="gorev">Tümünü gör</button></div>' + mine.map(function (x) {
        return '<div class="site-log-row"><div><b>' + esc(x.title) + '</b><small>' + (x.due_date ? 'Son tarih: ' + siteDate(x.due_date) : 'Son tarih yok') + '</small></div></div>';
      }).join('') + '</section>' : '';

      return '<div class="site-ov"><div class="site-ov-main"><section class="prod-card site-ov-card"><h2 class="site-h-tight">Bugün dikkat</h2>' + attnHtml + '</section>' + recentHtml + mineHtml + '</div>' +
        '<div class="site-ov-side">' + checkHtml + quickHtml + '</div></div>';
    }

    function siteWizardData(sp, buildings, units) {
      if (!sp.structureLoaded) return null;
      if (!sp.setupWizard) {
        if (buildings.length && units.length) return null;
        sp.setupWizard = { active: true, step: buildings.length ? 2 : 1, buildingId: buildings[0] ? buildings[0].building_id : null, createdCount: 0, kind: 'daire' };
      }
      return sp.setupWizard.active ? sp.setupWizard : null;
    }

    function renderSiteWizard(sp, w, buildings) {
      var steps = [['1', 'Bina'], ['2', 'Daireler'], ['3', 'Hazır']];
      var stepHtml = steps.map(function (x) {
        var n = Number(x[0]);
        return '<div class="site-wizard-step' + (n === w.step ? ' on' : '') + (n < w.step ? ' done' : '') + '"><b>' + (n < w.step ? '✓' : x[0]) + '</b><span>' + x[1] + '</span></div>';
      }).join('');
      var body = '';
      if (w.step === 1) {
        body = '<form id="site-wizard-building-form" class="site-wizard-form"><label class="prod-field"><span>İlk bina / apartman adı</span><input class="prod-input" id="site-wizard-building-name" maxlength="80" required placeholder="Örn. A Blok" value=""></label><button class="prod-btn site-wizard-primary" type="submit">Devam et <span aria-hidden="true">→</span></button></form>' +
          '<button class="prod-linkbtn site-wizard-skip" type="button" data-site-wizard-dismiss>Daha sonra devam ederim</button>';
      } else if (w.step === 2) {
        var isShop = w.kind === 'dukkan';
        var noun = isShop ? 'Dükkan' : 'Daire';
        var buildingOpts = buildings.map(function (b) { return '<option value="' + esc(b.building_id) + '"' + (w.buildingId === b.building_id ? ' selected' : '') + '>' + esc(b.name) + '</option>'; }).join('');
        body = '<form id="site-wizard-unit-form" class="site-wizard-form"><input type="hidden" id="site-wizard-kind" value="' + (isShop ? 'dukkan' : 'daire') + '"><div class="site-wizard-grid">' +
          '<label class="prod-field"><span>Bina</span><select class="prod-select" id="site-wizard-building" required>' + buildingOpts + '</select></label>' +
          '<label class="prod-field"><span>İlk ' + noun.toLowerCase() + ' no</span><input class="prod-input" type="number" id="site-wizard-start" min="1" value="1" required></label>' +
          '<label class="prod-field"><span>' + noun + ' adedi</span><input class="prod-input" type="number" id="site-wizard-count" min="1" max="100" value="' + (isShop ? '1' : '10') + '" required></label>' +
          '<label class="prod-field"><span>Bina kat sayısı</span><input class="prod-input" type="number" id="site-wizard-floors" min="1" max="50" value="1" required><small>' + noun + 'lar katlara eşit dağıtılır.</small></label></div>' +
          '<p class="prod-note" id="site-wizard-range-hint">1–' + (isShop ? '1' : '10') + ' arası ' + (isShop ? '1 dükkan' : '10 daire') + ' oluşturulacak. Bina kat sayısına göre katlara dağıtılır.</p><button class="prod-btn site-wizard-primary" type="submit">' + (isShop ? 'Dükkanları oluştur' : 'Daireleri oluştur') + ' <span aria-hidden="true">→</span></button></form>' +
          '<div class="site-wizard-back"><button class="prod-linkbtn" type="button" data-site-wizard-dismiss>Daha sonra devam ederim</button></div>';
      } else {
        var selectedBuilding = buildings.filter(function (b) { return b.building_id === w.buildingId; })[0] || buildings[0];
        var createdNoun = w.createdKind === 'dukkan' ? 'dükkan' : 'daire';
        body = '<div class="site-wizard-done"><div class="site-wizard-done-ic">' + icon('check', 24) + '</div><h3>Yapı hazır</h3><p>' + esc((selectedBuilding && selectedBuilding.name) || 'Bina') + ' için ' + Number(w.createdCount || 0) + ' ' + createdNoun + ' oluşturuldu.</p><div class="site-wizard-done-actions"><button class="prod-btn site-wizard-primary" type="button" data-site-wizard-complete>Kurulumu tamamla</button><button class="prod-btn ghost" type="button" data-site-tab="davet">Sakinleri davet et</button></div></div>';
      }
      return '<section class="site-wizard"><div class="site-wizard-head"><div><p class="prod-eyebrow">Site kurulum sihirbazı</p><h2> Site yapısını oluştur</h2><p>Birkaç adımda bina ve daireleri hazırla. Sonra sakinleri davet edip borçları oluşturabilirsin.</p></div><span class="site-wizard-badge">Adım ' + w.step + ' / 3</span></div><div class="site-wizard-steps">' + stepHtml + '</div>' + body + '</section>';
    }

    async function wizardCreateBuilding() {
      var sp = state.sitePanel;
      var input = document.getElementById('site-wizard-building-name');
      if (!input || input.value.trim().length < 2) { toast('Bina adı gerekli.'); return; }
      try {
        var bid = await api('/rest/v1/rpc/site_add_building', { method: 'POST', body: JSON.stringify({ p_group_id: sp.groupId, p_name: input.value.trim() }) });
        await loadSitePanel();
        sp.setupWizard = { active: true, step: 2, buildingId: (typeof bid === 'string' ? bid : null), createdCount: 0 };
        if (!sp.setupWizard.buildingId && sp.buildings && sp.buildings.length) sp.setupWizard.buildingId = sp.buildings[sp.buildings.length - 1].building_id;
        renderApp(); toast('Bina eklendi. Şimdi daireleri oluştur.');
      } catch (e) { toast(e.message || 'Bina eklenemedi.'); }
    }

    async function wizardCreateUnits() {
      var sp = state.sitePanel;
      var building = document.getElementById('site-wizard-building');
      var start = document.getElementById('site-wizard-start');
      var count = document.getElementById('site-wizard-count');
      var floorsInput = document.getElementById('site-wizard-floors');
      var kindInput = document.getElementById('site-wizard-kind');
      var kind = kindInput && kindInput.value === 'dukkan' ? 'dukkan' : 'daire';
      if (!building || !building.value) { toast('Bina seç.'); return; }
      var n = Number(count && count.value);
      if (!n || n < 1) { toast('Daire adedi gerekli.'); return; }
      var startNo = Math.max(1, Number(start && start.value) || 1);
      var floors = Math.max(1, Number(floorsInput && floorsInput.value) || 1);
      if ((sp.units || []).length + n > 500) { toast('Toplam 500 daire sınırı aşılıyor.'); return; }
      try {
        var addedTotal = 0;
        var base = Math.floor(n / floors);
        var extra = n % floors;
        var offset = 0;
        for (var f = 1; f <= floors; f++) {
          var part = base + (f <= extra ? 1 : 0);
          if (!part) continue;
          var added = await api('/rest/v1/rpc/site_add_units_kind', { method: 'POST', body: JSON.stringify({ p_group_id: sp.groupId, p_building_id: building.value, p_start_no: startNo + offset, p_count: part, p_floor: String(f), p_kind: kind }) });
          addedTotal += Number(added) || part;
          offset += part;
        }
        sp.setupWizard = { active: true, step: 3, buildingId: building.value, createdCount: addedTotal || n, kind: kind, createdKind: kind };
        await loadSitePanel();
        renderApp(); toast((addedTotal || n) + (kind === 'dukkan' ? ' dükkan' : ' daire') + ', ' + floors + ' kata dağıtılarak oluşturuldu.');
      } catch (e) { toast(e.message || 'Daireler oluşturulamadı.'); }
    }

    function renderSiteStructure() {
      var sp = state.sitePanel;
      var canManage = sp.canManage;
      var buildings = sp.buildings || [];
      var units = sp.units || [];
      var notices = sp.unitNotices || [];
      var members = (state.groups.members || []).filter(function (m) { return m.status === 'active'; });
      var assigned = units.filter(function (u) { return u.resident_id; }).length;
      var unitOptions = units.map(function (u) { var isShop = (u.kind || 'daire') === 'dukkan'; return '<option value="' + u.unit_id + '">' + esc(u.building_name) + ' · ' + (isShop ? 'Dükkan ' : 'Daire ') + esc(u.unit_no) + '</option>'; }).join('');
      var setupWizard = canManage ? siteWizardData(sp, buildings, units) : null;
      if (setupWizard) return renderSiteWizard(sp, setupWizard, buildings);

      if (!canManage) {
        var myCards = units.length ? units.map(function (u) {
          var isShop = (u.kind || 'daire') === 'dukkan';
          return '<section class="prod-card site-unit-card mine"><span class="site-unit-ic">' + icon(isShop ? 'store' : 'home', 18) + '</span><div><h3>' + esc(u.building_name) + ' · ' + (isShop ? 'Dükkan ' : 'Daire ') + esc(u.unit_no) + '</h3><p class="prod-sub" style="margin:3px 0 0">' + (u.floor ? 'Kat ' + esc(u.floor) + ' · ' : '') + 'Sorumlu: ' + esc(publicName(u.resident_display || 'Sen')) + '</p></div></section>';
        }).join('') : '<section class="prod-card"><div class="prod-empty"><b>Henüz bir daireye atanmadın</b>Site yöneticisi daire atamasını yaptığında burada görünecek.</div></section>';
        var noticeCards = notices.length ? notices.map(function (n) {
          return '<section class="prod-card group-ann-card"><div class="group-ann-head"><div><span class="site-type-pill">' + esc(n.target_type === 'all' ? 'Tüm site' : n.target_type === 'building' ? n.building_name || 'Bina' : n.unit_no ? 'Daire ' + n.unit_no : 'Daire') + '</span><h3>' + esc(n.title) + '</h3><small>' + esc(publicName(n.creator_display || 'Yönetici')) + ' · ' + siteDateTime(n.created_at) + '</small></div></div>' + (n.body ? '<p class="group-ann-body">' + esc(n.body) + '</p>' : '') + '</section>';
        }).join('') : '<section class="prod-card"><div class="prod-empty">Henüz daire bilgilendirmesi yok.</div></section>';
        return '<div class="site-admin-grid"><div class="prod-feed-list"><div class="site-structure-stats"><div><b>' + units.length + '</b><span>Dairem</span></div><div><b>' + notices.length + '</b><span>Bilgilendirme</span></div></div>' + myCards + '<p class="prod-eyebrow" style="margin:14px 0 6px">Daire bilgilendirmeleri</p>' + noticeCards + '</div></div>';
      }

      var buildingCards = buildings.length ? buildings.map(function (b) {
        var bu = units.filter(function (u) { return u.building_id === b.building_id; });
        var unitRowHtml = function (u) {
          var isShop = (u.kind || 'daire') === 'dukkan';
          var noun = isShop ? 'Dükkan' : 'Daire';
          var opts = '<option value="">Atanmamış</option>' + members.map(function (m) {
            return '<option value="' + m.profile_id + '"' + (u.resident_id === m.profile_id ? ' selected' : '') + '>' + esc(publicName(m.display_name)) + ' · ' + esc(m.user_no) + '</option>';
          }).join('');
          return '<div class="site-unit-row"><div class="site-unit-info"><b>' + noun + ' ' + esc(u.unit_no) + '</b><small>' + (u.floor ? 'Kat ' + esc(u.floor) + ' · ' : '') + (u.resident_display ? esc(publicName(u.resident_display)) : 'Atanmamış') + '</small></div><div class="site-unit-controls"><select class="prod-select site-unit-assign" data-unit-assign="' + u.unit_id + '">' + opts + '</select><div class="site-unit-actions"><button class="prod-linkbtn site-unit-edit" type="button" data-unit-edit="' + u.unit_id + '">Düzenle</button><button class="prod-linkbtn site-danger-link" type="button" data-unit-delete="' + u.unit_id + '">Sil</button></div></div></div>';
        };
        var daireler = bu.filter(function (u) { return (u.kind || 'daire') !== 'dukkan'; });
        var dukkanlar = bu.filter(function (u) { return (u.kind || 'daire') === 'dukkan'; });
        var rows = '';
        if (daireler.length) rows += '<div class="site-unit-group-label">Daireler</div>' + daireler.map(unitRowHtml).join('');
        if (dukkanlar.length) rows += '<div class="site-unit-group-label">Dükkanlar</div>' + dukkanlar.map(unitRowHtml).join('');
        if (!bu.length) rows = '<p class="prod-note">Bu binada henüz daire veya dükkan yok.</p>';
        return '<section class="prod-card site-building-card"><div class="site-building-head"><div><h3>' + icon('home', 16) + ' ' + esc(b.name) + '</h3><small>' + Number(b.unit_count || 0) + ' birim · ' + Number(b.assigned_count || 0) + ' atama</small></div><button class="prod-linkbtn site-danger-link" type="button" data-building-delete="' + b.building_id + '">Binayı sil</button></div><div class="site-unit-list">' + rows + '</div></section>';
      }).join('') : '<section class="prod-card"><div class="prod-empty"><b>Henüz bina yok</b>Önce bina ekleyerek daire ve dükkanları oluştur.</div></section>';

      var buildingOptions = buildings.map(function (b) { return '<option value="' + b.building_id + '">' + esc(b.name) + '</option>'; }).join('');
      var forms = '<section class="prod-card site-form-card"><h2>Daire bilgilendirmesi gönder</h2><p class="prod-sub site-sub-tight">Yalnızca hedef dairelerin sorumlularına bildirim gider.</p><form id="site-unit-notice-form"><label class="prod-field"><span>Başlık</span><input class="prod-input" id="site-notice-title" maxlength="160" required></label><label class="prod-field"><span>Mesaj</span><textarea class="prod-textarea" id="site-notice-body" rows="3" maxlength="3000"></textarea></label><label class="prod-field"><span>Hedef</span><select class="prod-select" id="site-notice-target"><option value="all">Tüm site</option><option value="building">Belirli bina</option><option value="unit">Belirli daire</option></select></label><label class="prod-field" id="site-notice-building-wrap" style="display:none"><span>Bina</span><select class="prod-select" id="site-notice-building">' + buildingOptions + '</select></label><label class="prod-field" id="site-notice-unit-wrap" style="display:none"><span>Daire</span><select class="prod-select" id="site-notice-unit">' + unitOptions + '</select></label><button class="prod-btn" type="submit">Bilgilendirmeyi gönder</button></form></section>';

      var noticeCards = notices.length ? notices.map(function (n) {
        var target = n.target_type === 'all' ? 'Tüm site' : n.target_type === 'building' ? (n.building_name || 'Bina') : (n.unit_no ? 'Daire ' + n.unit_no : 'Daire');
        return '<div class="site-notice-row"><div><b>' + esc(n.title) + '</b><small>' + esc(target) + ' · ' + esc(publicName(n.creator_display || 'Yönetici')) + ' · ' + siteDateTime(n.created_at) + '</small>' + (n.body ? '<p>' + esc(n.body) + '</p>' : '') + '</div></div>';
      }).join('') : '<p class="prod-note">Henüz daire bilgilendirmesi gönderilmedi.</p>';

      var daireCount = units.filter(function (u) { return (u.kind || 'daire') !== 'dukkan'; }).length;
      var shopCount = units.filter(function (u) { return (u.kind || 'daire') === 'dukkan'; }).length;
      var stats = '<div class="site-structure-stats"><div><b>' + buildings.length + '</b><span>Bina / 30</span></div><div><b>' + daireCount + '</b><span>Daire</span></div><div><b>' + shopCount + '</b><span>Dükkan</span></div><div><b>' + assigned + '</b><span>Atanmış</span></div><div><b>' + (units.length - assigned) + '</b><span>Boş</span></div><div><b>' + notices.length + '</b><span>Bilgilendirme</span></div></div>';
      var structureHead = '<div class="site-page-head"><div><p class="prod-eyebrow">Yapı yönetimi</p><h2>Bina, Daire & Dükkan</h2><p>Binaları, daireleri ve dükkanları tek yerden yönet.</p></div><div class="site-page-actions"><button class="prod-btn ghost sm" type="button" data-site-wizard-new-building>' + icon('plus', 15) + '<span>Bina ekle</span></button><button class="prod-btn sm" type="button" data-site-wizard-new-units>' + icon('plus', 15) + '<span>Daire ekle</span></button><button class="prod-btn ghost sm" type="button" data-site-wizard-new-shops>' + icon('plus', 15) + '<span>Dükkan ekle</span></button></div></div>';
      return structureHead + '<div class="site-admin-grid"><div class="prod-feed-list">' + stats + buildingCards + '<section class="prod-card"><h2>Daire bilgilendirme geçmişi</h2>' + noticeCards + '</section></div>' + forms + '</div>';
    }

    function sitePeriodLabel(v) {
      if (!v) return '—';
      var d = new Date(String(v) + 'T00:00:00');
      if (isNaN(d.getTime())) return String(v);
      return d.toLocaleDateString('tr-TR', { month: 'long', year: 'numeric' });
    }

    function renderSiteServices() {
      var sp = state.sitePanel;
      var canManage = sp.canManage;
      var dues = sp.dues || [];
      var requests = sp.requests || [];
      var units = sp.units || [];
      var members = (state.groups.members || []).filter(function (m) { return m.status === 'active'; });
      var selectedUnits = units.length ? units.map(function (u) { return '<option value="' + u.unit_id + '">' + esc(u.building_name) + ' · Daire ' + esc(u.unit_no) + '</option>'; }).join('') : '';
      var totalDue = 0, totalPaid = 0, pending = 0;
      dues.forEach(function (d) { totalDue += Number(d.amount || 0); if (d.status === 'paid') totalPaid += Number(d.paid_amount || 0); else pending++; });
      var requestStatus = { open: 'Açık', in_progress: 'İşlemde', resolved: 'Çözüldü', closed: 'Kapatıldı' };
      var priorityLabel = { low: 'Düşük', normal: 'Normal', high: 'Yüksek', urgent: 'Acil' };
      var categoryLabel = { ariza: 'Arıza', temizlik: 'Temizlik', guvenlik: 'Güvenlik', diger: 'Diğer' };

      var stats = '<div class="site-structure-stats"><div><b>' + siteMoney(totalPaid) + '</b><span>Tahsil edilen</span></div><div><b>' + siteMoney(totalDue - totalPaid) + '</b><span>Bekleyen tutar</span></div><div><b>' + pending + '</b><span>Bekleyen aidat</span></div><div><b>' + requests.filter(function (r) { return r.status === 'open' || r.status === 'in_progress'; }).length + '</b><span>Açık talep</span></div></div>';

      var dueRows = dues.length ? dues.map(function (d) {
        var isPaid = d.status === 'paid';
        var dueState = 'pending', dueLabel = 'Bekliyor';
        if (isPaid) { dueState = 'paid'; dueLabel = 'Ödendi'; }
        else if (d.due_date) {
          var dueTime = new Date(String(d.due_date) + 'T23:59:59').getTime();
          var daysLeft = Math.ceil((dueTime - Date.now()) / 86400000);
          if (daysLeft < 0) { dueState = 'overdue'; dueLabel = 'Geciken'; }
          else if (daysLeft <= 7) { dueState = 'soon'; dueLabel = 'Yaklaşıyor'; }
        }
        return '<div class="site-due-row site-due-row--' + dueState + '"><div><b>' + esc(d.building_name) + ' · Daire ' + esc(d.unit_no) + '</b><small>' + esc(sitePeriodLabel(d.period)) + ' · ' + esc(publicName(d.resident_display || 'Atanmamış')) + (d.due_date ? ' · Son ödeme: ' + siteDate(d.due_date) : '') + '</small></div>' +
          '<div class="site-due-side"><strong>' + siteMoney(d.amount) + '</strong><span class="site-status-pill ' + dueState + '">' + dueLabel + '</span>' +
          (canManage && !isPaid ? '<button class="prod-linkbtn" type="button" data-due-paid="' + d.due_id + '">Ödendi işaretle</button>' : '') + '</div></div>';
      }).join('') : '<div class="prod-empty" style="padding:16px">Bu dönem için aidat kaydı yok.</div>';

      var requestCards = requests.length ? requests.map(function (r) {
        return '<div class="site-request-card"><div class="site-request-head"><div><span class="site-status-pill ' + (r.status === 'open' ? 'new' : r.status === 'resolved' ? 'resolved' : 'reviewing') + '">' + esc(requestStatus[r.status] || r.status) + '</span><span class="site-request-priority ' + r.priority + '">' + esc(priorityLabel[r.priority] || r.priority) + '</span><h3>' + esc(r.title) + '</h3><small>' + esc(categoryLabel[r.category] || r.category) + ' · ' + esc(publicName(r.creator_display || 'Sakin')) + (r.building_name ? ' · ' + esc(r.building_name) + (r.unit_no ? ' / ' + esc(r.unit_no) : '') : '') + ' · ' + siteDateTime(r.created_at) + '</small></div></div>' +
          (r.description ? '<p class="prod-sub" style="margin:7px 0 0">' + esc(r.description) + '</p>' : '') +
          (r.manager_note ? '<p class="site-request-note">Yönetici notu: ' + esc(r.manager_note) + '</p>' : '') +
          (canManage ? '<div class="site-request-manage"><select class="prod-select" data-request-status="' + r.request_id + '"><option value="open"' + (r.status === 'open' ? ' selected' : '') + '>Açık</option><option value="in_progress"' + (r.status === 'in_progress' ? ' selected' : '') + '>İşlemde</option><option value="resolved"' + (r.status === 'resolved' ? ' selected' : '') + '>Çözüldü</option><option value="closed"' + (r.status === 'closed' ? ' selected' : '') + '>Kapatıldı</option></select><input class="prod-input" id="request-note-' + r.request_id + '" maxlength="300" placeholder="Yönetici notu" value="' + esc(r.manager_note || '') + '"><button class="prod-btn sm" type="button" data-request-update="' + r.request_id + '">Kaydet</button></div>' : '') + '</div>';
      }).join('') : '<div class="prod-empty" style="padding:16px">Henüz talep yok.</div>';

      var managerForms = canManage ? '<section class="prod-card site-form-card"><h2>Aidat dönemi oluştur</h2><p class="prod-sub site-sub-tight">Tüm daireler için aylık aidat borcu oluşturur.</p><form id="site-dues-form"><label class="prod-field"><span>Dönem</span><input class="prod-input" type="month" id="dues-period" value="' + new Date().toISOString().slice(0, 7) + '" required></label><div class="prod-row site-row-top"><label class="prod-field site-f1"><span>Daire aidatı (₺)</span><input class="prod-input" type="number" id="dues-amount" min="1" step="0.01" required placeholder="500"></label><label class="prod-field site-f1"><span>Son ödeme</span><input class="prod-input" type="date" id="dues-due"></label></div><button class="prod-btn" type="submit">Aidatları oluştur</button></form><button class="prod-linkbtn" type="button" data-dues-remind="1">Bekleyenlere hatırlatma gönder</button></section>' : '';
      var requestForm = '<section class="prod-card site-form-card"><h2>Arıza / talep bildir</h2><p class="prod-sub site-sub-tight">Site yönetimine ilet; durum değiştiğinde bildirim al.</p><form id="site-request-form"><label class="prod-field"><span>Başlık</span><input class="prod-input" id="request-title" maxlength="160" required></label><label class="prod-field"><span>Açıklama</span><textarea class="prod-textarea" id="request-desc" rows="3" maxlength="2000"></textarea></label><div class="prod-row site-row-top"><label class="prod-field site-f1"><span>Kategori</span><select class="prod-select" id="request-category"><option value="ariza">Arıza</option><option value="temizlik">Temizlik</option><option value="guvenlik">Güvenlik</option><option value="diger">Diğer</option></select></label><label class="prod-field site-f1"><span>Öncelik</span><select class="prod-select" id="request-priority"><option value="normal">Normal</option><option value="low">Düşük</option><option value="high">Yüksek</option><option value="urgent">Acil</option></select></label></div><label class="prod-field"><span>Daire <small>isteğe bağlı</small></span><select class="prod-select" id="request-unit"><option value="">Ortak alan / genel</option>' + selectedUnits + '</select></label><button class="prod-btn" type="submit">Talebi gönder</button></form></section>';

      return '<div class="site-admin-grid"><div class="prod-feed-list">' +
        '<div class="site-structure-stats"><div><b>' + requests.filter(function (r) { return r.status === 'open'; }).length + '</b><span>Yeni</span></div><div><b>' + requests.filter(function (r) { return r.status === 'in_progress'; }).length + '</b><span>İşlemde</span></div><div><b>' + requests.filter(function (r) { return r.status === 'resolved' || r.status === 'closed'; }).length + '</b><span>Çözüldü</span></div></div>' +
        (canManage && finance ? '<p class="prod-note site-moved-note">Aidat ve borçlar <button type="button" class="prod-linkbtn" data-site-tab="finborc">Finans → Borç ve aidatlar</button> bölümünde.</p>' : '') +
        '<section class="prod-card"><h2>Arıza ve talepler</h2>' + requestCards + '</section></div>' + requestForm + '</div>';
    }

    function renderSiteLedger() {
      var sp = state.sitePanel;
      var edit = sp.editLedger;
      var total = 0, income = 0, expense = 0;
      sp.ledger.forEach(function (x) { var a = Number(x.amount) || 0; total += x.kind === 'income' ? a : -a; if (x.kind === 'income') income += a; else expense += a; });
      var rows = sp.ledger.length ? sp.ledger.map(function (x) {
        return '<div class="site-table-row"><span>' + siteDate(x.entry_date) + '</span>' +
          '<span><b>' + esc(x.title) + '</b>' + (x.note ? '<small>' + esc(x.note) + '</small>' : '') + '</span>' +
          '<span class="site-type-tag ' + (x.kind === 'income' ? 'in' : 'out') + '">' + (x.kind === 'income' ? 'Gelir' : 'Gider') + '</span>' +
          '<strong class="' + (x.kind === 'income' ? 'in' : 'out') + '">' + (x.kind === 'income' ? '+' : '−') + siteMoney(x.amount) + '</strong>' +
          (sp.canManage ? '<span class="site-row-actions"><button class="prod-linkbtn" data-ledger-edit="' + x.id + '">Düzenle</button><button class="prod-linkbtn site-danger-link" data-ledger-delete="' + x.id + '">Sil</button></span>' : '<span></span>') + '</div>';
      }).join('') : '<div class="prod-empty" style="padding:18px">Henüz kasa hareketi yok.</div>';
      var form = sp.canManage ? '<section class="prod-card site-form-card"><h2>' + (edit ? 'Kasa kaydını düzenle' : 'Yeni hareket') + '</h2><p class="prod-sub site-sub-tight">' + (edit ? 'Kaydı güncelle veya vazgeç.' : 'Gelir veya gider kaydı ekle.') + '</p><form id="site-ledger-form">' +
        '<div class="prod-row site-row-top"><label class="prod-field site-f1"><span>Tür</span><select class="prod-select" id="site-ledger-kind"><option value="income"' + (edit && edit.kind === 'income' ? ' selected' : '') + '>Gelir</option><option value="expense"' + (edit && edit.kind === 'expense' ? ' selected' : '') + '>Gider</option></select></label>' +
        '<label class="prod-field site-f1"><span>Tutar (₺)</span><input class="prod-input" type="number" id="site-ledger-amount" min="0.01" step="0.01" required value="' + (edit ? esc(edit.amount) : '') + '"></label></div>' +
        '<label class="prod-field"><span>Açıklama</span><input class="prod-input" id="site-ledger-title" maxlength="120" required value="' + (edit ? esc(edit.title) : '') + '" placeholder="Örn. Aidat tahsilatı"></label>' +
        '<div class="prod-row site-row-top"><label class="prod-field site-f1"><span>Tarih</span><input class="prod-input" type="date" id="site-ledger-date" value="' + (edit ? esc(edit.entry_date) : new Date().toISOString().slice(0, 10)) + '"></label>' +
        '<label class="prod-field site-f1"><span>Not</span><input class="prod-input" id="site-ledger-note" maxlength="200" value="' + (edit ? esc(edit.note || '') : '') + '" placeholder="İsteğe bağlı"></label></div>' +
        '<div class="prod-row"><button class="prod-btn" type="submit">' + (edit ? 'Güncelle' : 'Hareketi kaydet') + '</button>' + (edit ? '<button class="prod-btn ghost" type="button" data-ledger-cancel="1">Vazgeç</button>' : '') + '</div></form></section>' : '';
      var reportYear = new Date().getFullYear();
      var monthNames = ['Ocak','Şubat','Mart','Nisan','Mayıs','Haziran','Temmuz','Ağustos','Eylül','Ekim','Kasım','Aralık'];
      var monthly = monthNames.map(function (name, i) { return { name: name, income: 0, expense: 0, month: i }; });
      sp.ledger.forEach(function (x) {
        if (!x.entry_date || String(x.entry_date).slice(0, 4) !== String(reportYear)) return;
        var m = Number(String(x.entry_date).slice(5, 7)) - 1;
        if (!monthly[m]) return;
        if (x.kind === 'income') monthly[m].income += Number(x.amount) || 0; else monthly[m].expense += Number(x.amount) || 0;
      });
      var yearIncome = monthly.reduce(function (a, m) { return a + m.income; }, 0);
      var yearExpense = monthly.reduce(function (a, m) { return a + m.expense; }, 0);
      var annualHtml = '<section class="prod-card site-annual-report"><div class="site-section-head"><div><p class="prod-eyebrow site-eyebrow-tight">Yıllık rapor · ' + reportYear + '</p><h2 class="site-h-tight">Kasa özeti</h2><p class="prod-sub site-sub-tight">Gelir, gider ve net bakiye; genel kurul için yazdırılabilir.</p></div><button class="prod-btn ghost sm" type="button" id="site-annual-print">Yazdır / PDF</button></div><div class="site-annual-totals"><div><b>' + siteMoney(yearIncome) + '</b><span>Gelir</span></div><div><b>' + siteMoney(yearExpense) + '</b><span>Gider</span></div><div><b>' + siteMoney(yearIncome - yearExpense) + '</b><span>Net bakiye</span></div></div><div class="site-table site-annual-table"><div class="site-table-head"><span>Ay</span><span>Gelir</span><span>Gider</span><span>Net</span></div>' + monthly.map(function (m) { return '<div class="site-table-row"><span><b>' + m.name + '</b></span><span>' + siteMoney(m.income) + '</span><span>' + siteMoney(m.expense) + '</span><span>' + siteMoney(m.income - m.expense) + '</span></div>'; }).join('') + '</div></section>';
      return '<div class="site-admin-grid"><section class="prod-card site-main-card"><div class="site-section-head"><div><p class="prod-eyebrow site-eyebrow-tight">Mali özet</p><h2 class="site-h-tight">' + (state.sitePanel.group && state.sitePanel.group.kind === 'veli' ? 'Sınıf kasası hareketleri' : 'Kasa hareketleri') + '</h2></div><span class="prod-badge">' + sp.ledger.length + ' kayıt</span></div>' +
        '<div class="site-kasa-mini"><div><span>Gelir</span><b class="in">' + siteMoney(income) + '</b></div><div><span>Gider</span><b class="out">' + siteMoney(expense) + '</b></div><div><span>Bakiye</span><b>' + siteMoney(total) + '</b></div></div>' +
        (sp.ledger.length ? '<div class="site-table"><div class="site-table-head"><span>Tarih</span><span>Açıklama</span><span>Tür</span><span>Tutar</span><span>İşlem</span></div>' + rows + '</div>' : '<div class="prod-empty site-empty"><b>Henüz kasa hareketi yok</b>' + (sp.canManage ? 'Sağdaki formdan ilk gelir veya gider kaydını ekle.' : 'Yönetici kayıt eklediğinde burada görünecek.') + '</div>') + '</section>' + form + '</div>' + annualHtml;
    }

    function renderSiteAnnouncements() {
      var sp = state.sitePanel;
      var canPublish = sp.canManage || sp.isTeacher;
      var list = sp.announcements || [];
      var cards = list.length ? list.map(function (a) {
        return '<section class="prod-card group-ann-card' + (a.pinned ? ' pinned' : '') + '"><div class="group-ann-head"><div><span class="site-type-pill">' + (a.pinned ? 'Sabit duyuru' : 'Duyuru') + '</span><h3>' + esc(a.title) + '</h3><small>' + esc(publicName(a.creator_display || 'Yönetici')) + ' · ' + siteDateTime(a.created_at) + '</small></div>' +
          (canPublish ? '<div class="group-ann-actions"><button class="prod-linkbtn" type="button" data-ann-pin="' + a.id + '" data-pinned="' + (a.pinned ? '1' : '0') + '">' + (a.pinned ? 'Sabit kaldır' : 'Sabitle') + '</button><button class="prod-linkbtn site-danger-link" type="button" data-ann-delete="' + a.id + '">Sil</button></div>' : '') + '</div>' +
          (a.body ? '<p class="group-ann-body">' + esc(a.body) + '</p>' : '') + '</section>';
      }).join('') : '<section class="prod-card"><div class="prod-empty"><b>Henüz duyuru yok</b>' + (canPublish ? 'İlk duyuruyu yayınlayarak grubu bilgilendir.' : 'Yönetici duyuru yayınladığında burada görünecek.') + '</div></section>';
      var form = canPublish ? '<section class="prod-card site-form-card"><h2>Yeni duyuru</h2><p class="prod-sub site-sub-tight">Şablon seç, düzenle; istersen ileri bir tarihte yayınlanmak üzere planla.</p><form id="group-announcement-form">' +
        '<label class="prod-field"><span>Hazır şablon <small>isteğe bağlı</small></span><select class="prod-select" id="ann-template"><option value="">Şablon seç…</option><option value="aidat">Aidat hatırlatması</option><option value="su">Su / elektrik kesintisi</option><option value="toplanti">Toplantı çağrısı</option><option value="temizlik">Temizlik / ortak alan</option><option value="guvenlik">Güvenlik bilgilendirmesi</option></select></label>' +
        '<label class="prod-field"><span>Başlık</span><input class="prod-input" id="ann-title" maxlength="160" required placeholder="Örn. Asansör bakımı hakkında"></label>' +
        '<label class="prod-field"><span>Duyuru metni</span><textarea class="prod-textarea" id="ann-body" rows="5" maxlength="5000" placeholder="Duyuru detayları…"></textarea></label>' +
        '<label class="prod-field"><span>Yayın zamanı <small>boş bırakırsan hemen yayınlanır</small></span><input class="prod-input" type="datetime-local" id="ann-schedule"></label>' +
        '<label class="prod-consent"><input type="checkbox" id="ann-pinned"><span>Önemli — panonun üstüne sabitle</span></label><button class="prod-btn" type="submit">Duyuruyu yayınla / planla</button></form></section>' : '';
      return '<div class="site-admin-grid"><div class="prod-feed-list">' + cards + '</div>' + form + '</div>';
    }

    function renderSiteTasks() {
      var sp = state.sitePanel;
      var canPublish = sp.canManage || sp.isTeacher;
      var list = sp.tasks || [];
      var members = (state.groups.members || []).filter(function (m) { return m.status === 'active'; });
      var today = new Date().toISOString().slice(0, 10);
      var cards = list.length ? list.map(function (t) {
        var total = Number(t.total_count || 0) || 1;
        var done = Number(t.completed_count || 0);
        var pct = Math.min(100, Math.round(done * 100 / total));
        var overdue = t.due_date && t.due_date < today && !t.closed_at;
        var mineAssigned = !t.assigned_to || t.assigned_to === state.session.user_id;
        var canToggle = !t.closed_at && (mineAssigned || canPublish);
        return '<section class="prod-card group-task-card' + (t.closed_at ? ' closed' : '') + '"><div class="group-task-head"><div><span class="site-type-pill">' + (t.closed_at ? 'Kapandı' : overdue ? 'Gecikti' : (sp.group && sp.group.kind === 'veli' ? 'Ödev' : 'Görev')) + '</span><h3>' + esc(t.title) + '</h3>' +
          '<small>' + (t.due_date ? 'Son tarih: ' + siteDate(t.due_date) : 'Son tarih yok') + ' · ' + (t.assigned_to ? esc(publicName(t.assigned_display || 'Üye')) : 'Tüm grup') + ' · ' + esc(publicName(t.creator_display || 'Yönetici')) + '</small></div>' +
          (canPublish ? '<div class="group-task-manage"><button class="prod-linkbtn" type="button" data-task-close="' + t.id + '" data-closed="' + (t.closed_at ? '1' : '0') + '">' + (t.closed_at ? 'Yeniden aç' : 'Kapat') + '</button><button class="prod-linkbtn site-danger-link" type="button" data-task-delete="' + t.id + '">Sil</button></div>' : '') + '</div>' +
          (t.description ? '<p class="prod-sub" style="margin:7px 0 0">' + esc(t.description) + '</p>' : '') +
          '<div class="group-task-progress"><div><i style="width:' + pct + '%"></i></div><span>' + done + '/' + total + ' tamamlandı</span></div>' +
          (canToggle ? '<div class="group-task-actions"><button class="prod-btn sm ' + (t.completed_by_me ? 'ghost' : '') + '" type="button" data-task-toggle="' + t.id + '">' + (t.completed_by_me ? 'Geri al' : 'Tamamladım') + '</button></div>' : '') + '</section>';
      }).join('') : '<section class="prod-card"><div class="prod-empty"><b>Henüz görev yok</b>' + (canPublish ? 'Gruba bir görev veya ödev ekle.' : 'Yönetici görev eklediğinde burada görünecek.') + '</div></section>';
      var form = canPublish ? '<section class="prod-card site-form-card"><h2>' + (state.sitePanel.group && state.sitePanel.group.kind === 'veli' ? 'Yeni ödev / görev' : 'Yeni görev') + '</h2><p class="prod-sub site-sub-tight">Sorumluluk ver, ilerlemeyi takip et.</p><form id="group-task-form">' +
        '<label class="prod-field"><span>Başlık</span><input class="prod-input" id="task-title" maxlength="160" required placeholder="Örn. Merdiven temizliği"></label>' +
        '<label class="prod-field"><span>Detay</span><textarea class="prod-textarea" id="task-desc" rows="3" maxlength="2000"></textarea></label>' +
        '<div class="prod-row site-row-top"><label class="prod-field site-f1"><span>Son tarih</span><input class="prod-input" type="date" id="task-due" min="' + today + '"></label>' +
        '<label class="prod-field site-f1"><span>Kime?</span><select class="prod-select" id="task-assigned"><option value="">Tüm grup</option>' + members.map(function (m) { return '<option value="' + m.profile_id + '">' + esc(publicName(m.display_name)) + '</option>'; }).join('') + '</select></label></div>' +
        '<button class="prod-btn" type="submit">Görevi ekle</button></form></section>' : '';
      return '<div class="site-admin-grid"><div class="prod-feed-list">' + cards + '</div>' + form + '</div>';
    }

    function renderSiteShifts() {
      var sp = state.sitePanel;
      var list = sp.shifts || [];
      var today = new Date().toISOString().slice(0, 10);
      var byDay = {};
      list.forEach(function (x) { (byDay[x.shift_date] = byDay[x.shift_date] || []).push(x); });
      var days = Object.keys(byDay).sort();
      var cards = days.length ? days.map(function (day) {
        var label = new Date(day + 'T12:00:00').toLocaleDateString('tr-TR', { weekday: 'long', day: 'numeric', month: 'long' });
        return '<section class="prod-card"><h3>' + esc(label) + (day === today ? ' · Bugün' : '') + '</h3>' + byDay[day].map(function (x) {
          return '<div class="site-log-row"><div><b>' + esc(String(x.start_time).slice(0, 5)) + ' – ' + esc(String(x.end_time).slice(0, 5)) + '</b> · ' + esc(x.person_name) + (x.note ? '<small>' + esc(x.note) + '</small>' : '') + '</div>' +
            (sp.canManage ? '<button class="prod-linkbtn site-danger-link" type="button" data-shift-delete="' + x.id + '">Sil</button>' : '') + '</div>';
        }).join('') + '</section>';
      }).join('') : '<section class="prod-card"><div class="prod-empty"><b>Planlı vardiya yok</b>' + (sp.canManage ? 'Güvenlik veya nöbet çizelgesine ilk vardiyayı ekle.' : 'Yönetici vardiya eklediğinde burada görünecek.') + '</div></section>';
      var form = sp.canManage ? '<section class="prod-card site-form-card"><h2>Vardiya ekle</h2><form id="shift-form">' +
        '<label class="prod-field"><span>Personel</span><select class="prod-select" id="shift-staff"><option value="">Listeden seçmeden yaz</option>' + (sp.staff || []).map(function (s) { return '<option value="' + s.profile_id + '">' + esc(publicName(s.display_name)) + ' · ' + esc(s.title) + '</option>'; }).join('') + '<option value="__goto:personel">+ Personel ekle</option></select></label>' +
        '<label class="prod-field"><span>Görevli adı <small>personel seçtiysen boş bırakabilirsin</small></span><input class="prod-input" id="shift-person" maxlength="80" placeholder="Örn. Ahmet Bey"></label>' +
        '<div class="prod-row" style="gap:8px"><label class="prod-field site-f1"><span>Tarih</span><input class="prod-input" type="date" id="shift-date" value="' + today + '" required></label>' +
        '<label class="prod-field site-f1"><span>Başlangıç</span><input class="prod-input" type="time" id="shift-start" value="08:00" required></label>' +
        '<label class="prod-field site-f1"><span>Bitiş</span><input class="prod-input" type="time" id="shift-end" value="16:00" required></label></div>' +
        '<label class="prod-field"><span>Not</span><input class="prod-input" id="shift-note" maxlength="200" placeholder="İsteğe bağlı"></label>' +
        '<button class="prod-btn" type="submit">Vardiyayı ekle</button></form></section>' : '';
      return '<div class="site-admin-grid"><div class="prod-feed-list">' + cards + '</div>' + form + '</div>';
    }

    function renderSitePlates() {
      var sp = state.sitePanel;
      var list = sp.plates || [];
      var rows = list.length ? list.map(function (x) {
        return '<div class="site-log-row"><div><span class="site-type-pill">' + (x.direction === 'giris' ? 'Giriş' : 'Çıkış') + '</span> <b>' + esc(x.plate || '—') + '</b>' + (x.person_name ? ' · ' + esc(x.person_name) : '') +
          '<small>' + esc(siteDateTime(x.created_at)) + (x.note ? ' · ' + esc(x.note) : '') + '</small></div>' + (sp.canManage ? '<button class="prod-linkbtn site-danger-link" type="button" data-plate-delete="' + x.id + '">Sil</button>' : '') + '</div>';
      }).join('') : '<div class="prod-empty"><b>Kayıt yok</b>Giren veya çıkan araç ve ziyaretçileri buraya yaz.</div>';
      return '<div class="site-admin-grid"><div class="prod-feed-list"><section class="prod-card"><form id="plate-search-form" class="prod-row" style="gap:8px"><input class="prod-input" id="plate-q" value="' + esc(sp.plateQ || '') + '" placeholder="Plaka veya kişi ara" style="flex:1"><button class="prod-btn ghost sm" type="submit">Ara</button></form></section>' +
        '<section class="prod-card">' + rows + '</section>' +
        '<section class="prod-card"><p class="prod-sub">Bu defter yalnızca yönetim ve personele görünür, yalnızca metin tutar ve son 90 günü gösterir.</p>' + (sp.canManage ? '<button class="prod-linkbtn site-danger-link" type="button" data-plate-purge="1">90 günden eski kayıtları kalıcı sil</button>' : '') + '</section></div>' +
        '<section class="prod-card site-form-card"><h2>Giriş / çıkış kaydı</h2><form id="plate-form">' +
        '<label class="prod-field"><span>Plaka</span><input class="prod-input" id="plate-no" maxlength="14" placeholder="16 ABC 123"></label>' +
        '<label class="prod-field"><span>Kişi (isteğe bağlı)</span><input class="prod-input" id="plate-person" maxlength="80" placeholder="Ziyaretçi adı"></label>' +
        '<label class="prod-field"><span>Yön</span><select class="prod-select" id="plate-dir"><option value="giris">Giriş</option><option value="cikis">Çıkış</option></select></label>' +
        '<label class="prod-field"><span>Not</span><input class="prod-input" id="plate-note" maxlength="200" placeholder="Örn. B Blok 4 numaraya misafir"></label>' +
        '<button class="prod-btn" type="submit">Kaydet</button></form></section></div>';
    }

    async function addSiteShift() {
      var v = function (id) { var el = document.getElementById(id); return el ? el.value : ''; };
      try {
        await api('/rest/v1/rpc/group_shift_add', { method: 'POST', body: JSON.stringify({ p_group_id: state.sitePanel.groupId, p_date: v('shift-date'), p_start: v('shift-start'), p_end: v('shift-end'), p_person: v('shift-person'), p_note: v('shift-note'), p_staff_id: v('shift-staff') || null }) });
        await loadSitePanel(); toast('Vardiya eklendi.');
      } catch (e) { toast(e.message || 'Vardiya eklenemedi.'); }
    }

    async function addSitePlate() {
      var v = function (id) { var el = document.getElementById(id); return el ? el.value : ''; };
      try {
        await api('/rest/v1/rpc/group_plate_add', { method: 'POST', body: JSON.stringify({ p_group_id: state.sitePanel.groupId, p_plate: v('plate-no'), p_person: v('plate-person'), p_direction: v('plate-dir'), p_note: v('plate-note') }) });
        await loadSitePanel(); toast('Kayıt eklendi.');
      } catch (e) { toast(e.message || 'Kayıt eklenemedi.'); }
    }

    function renderSitePolls() {
      var sp = state.sitePanel;
      var list = sp.polls.length ? sp.polls.map(function (p) {
        var opts = pollOptions(p);
        var customIndex = -1;
        for (var oi = 0; oi < opts.length; oi++) { if (!String(opts[oi]).trim()) { customIndex = oi; break; } }
        var votes = sp.votes.filter(function (v) { return v.poll_id === p.id; });
        var mine = votes.filter(function (v) { return v.profile_id === state.session.user_id; })[0];
        var total = votes.length;
        var optHtml = opts.map(function (o, i) {
          if (!String(o).trim()) return '';
          var count = votes.filter(function (v) { return v.option_index === i; }).length;
          var pct = total ? Math.round(count * 100 / total) : 0;
          return '<button type="button" class="site-poll-option' + (mine && mine.option_index === i ? ' on' : '') + '" data-site-vote-poll="' + p.id + '" data-site-vote-option="' + i + '"' + (p.closed ? ' disabled' : '') + '>' +
            '<span><b>' + esc(o) + '</b><small>' + count + ' oy · %' + pct + '</small></span><i style="width:' + pct + '%"></i></button>';
        }).join('');
        var customVotes = votes.filter(function (v) { return v.option_index === customIndex && v.custom_text; });
        var customHtml = customIndex >= 0 ? '<div class="site-custom-answer"><div class="site-custom-head"><b>Yazılı cevap</b><small>' + customVotes.length + ' yanıt</small></div>' +
          (!p.closed ? '<div class="prod-row site-custom-form"><input class="prod-input" id="site-custom-answer-' + p.id + '" maxlength="300" placeholder="Cevabını yaz…" value="' + (mine && mine.option_index === customIndex ? esc(mine.custom_text || '') : '') + '"><button class="prod-btn sm" type="button" data-site-vote-custom-poll="' + p.id + '" data-site-vote-custom-option="' + customIndex + '">Gönder</button></div>' : '') +
          (customVotes.length ? '<div class="site-custom-answers">' + customVotes.map(function (v) { return '<span>' + esc(v.custom_text) + '</span>'; }).join('') + '</div>' : '') + '</div>' : '';
        return '<section class="prod-card site-poll-card"><div class="site-item-head"><div><span class="site-status-pill ' + (p.closed ? 'closed' : 'open') + '">' + (p.closed ? 'Kapandı' : 'Açık') + '</span><h3>' + esc(p.question) + '</h3><small>' + total + ' oy kullanıldı</small></div>' +
          '<div class="site-poll-actions">' + (sp.canManage && !p.closed ? '<button class="prod-linkbtn" data-site-close-poll="' + p.id + '">Anketi kapat</button>' : '') +
          (sp.canManage ? '<button class="prod-linkbtn site-danger-link" data-site-delete-poll="' + p.id + '">Sil</button>' : '') + '</div></div>' +
          '<div class="site-poll-options">' + optHtml + '</div>' + customHtml + '</section>';
      }).join('') : '<section class="prod-card"><div class="prod-empty">Henüz anket açılmadı.</div></section>';
      var form = sp.canManage ? '<section class="prod-card site-form-card"><h2>Yeni anket</h2><p class="prod-sub site-sub-tight">Grup üyelerinin oyuna sun.</p><form id="site-poll-form">' +
        '<label class="prod-field"><span>Soru</span><input class="prod-input" id="site-poll-question" maxlength="160" required placeholder="Örn. Asansör bakımı yapılsın mı?"></label>' +
        '<label class="prod-field"><span>Seçenekler <small>her satıra bir seçenek, en az 2</small></span><textarea class="prod-textarea" id="site-poll-options" rows="4" required placeholder="Evet&#10;Hayır&#10;Fikrim yok"></textarea></label>' +
        '<label class="prod-consent"><input type="checkbox" id="site-poll-custom"><span>Yazılı cevap seçeneği ekle</span></label>' +
        '<button class="prod-btn" type="submit">Anketi aç</button></form></section>' : '';
      return '<div class="site-admin-grid"><div class="prod-feed-list">' + list + '</div>' + form + '</div>';
    }

    function renderSiteFeedback() {
      var sp = state.sitePanel;
      var isVeli = !!(sp.group && sp.group.kind === 'veli');
      var kinds = { suggestion: 'Öneri', complaint: 'Şikâyet' };
      var statuses = { new: 'Yeni', reviewing: 'İnceleniyor', resolved: 'Çözüldü' };
      var list = sp.feedback.length ? sp.feedback.map(function (x) {
        var publication = x.published ? '<span class="site-status-pill resolved">Yayında</span>' : '<span class="site-status-pill new">Onay bekliyor</span>';
        return '<section class="prod-card site-feedback-card"><div class="site-item-head"><div><div class="site-badge-line">' + publication + '<span class="site-status-pill ' + x.status + '">' + esc(statuses[x.status] || x.status) + '</span></div><h3>' + esc(x.title) + '</h3><small>' + esc(kinds[x.kind] || '') + ' · ' + siteDate(x.created_at) + (x.published_at ? ' · Yayın: ' + siteDate(x.published_at) : '') + '</small></div>' +
          (sp.canManage ? '<div class="site-feedback-actions">' +
            '<button class="prod-linkbtn ' + (x.published ? 'site-danger-link' : '') + '" data-feedback-publish="' + x.id + '" data-feedback-published="' + (x.published ? '1' : '0') + '">' + (x.published ? 'Yayından kaldır' : 'Yayınla') + '</button>' +
            '<select class="prod-select site-status-select" data-feedback-status="' + x.id + '"><option value="new"' + (x.status === 'new' ? ' selected' : '') + '>Yeni</option><option value="reviewing"' + (x.status === 'reviewing' ? ' selected' : '') + '>İnceleniyor</option><option value="resolved"' + (x.status === 'resolved' ? ' selected' : '') + '>Çözüldü</option></select>' +
            '<button class="prod-linkbtn site-danger-link" type="button" data-feedback-delete="' + x.id + '">Sil</button></div>' : '') + '</div>' +
          (x.body ? '<p class="prod-sub" style="margin:8px 0 0">' + esc(x.body) + '</p>' : '') + '</section>';
      }).join('') : '<section class="prod-card"><div class="prod-empty">Henüz öneri veya şikâyet yok.</div></section>';
      var feedbackIntro = isVeli
        ? 'Sınıf yönetimine veya öğretmene iletmek istediğin konuyu yaz. Gönderin öğretmen onayından sonra veli grubuna yayınlanır.'
        : 'Site yönetimine iletmek istediğin konuyu yaz. Gönderin yönetici onayından sonra gruba yayınlanır.';
      var form = '<section class="prod-card site-form-card"><h2>' + (isVeli ? 'Öğretmene öneri / şikâyet gönder' : 'Öneri / şikâyet gönder') + '</h2><p class="prod-sub site-sub-tight">' + feedbackIntro + '</p><form id="site-feedback-form">' +
        '<label class="prod-field"><span>Tür</span><select class="prod-select" id="site-feedback-kind"><option value="suggestion">Öneri</option><option value="complaint">Şikâyet</option></select></label>' +
        '<label class="prod-field"><span>Başlık</span><input class="prod-input" id="site-feedback-title" maxlength="120" required></label>' +
        '<label class="prod-field"><span>Detay</span><textarea class="prod-textarea" id="site-feedback-body" rows="4" maxlength="1000"></textarea></label>' +
        '<button class="prod-btn" type="submit">Gönder</button></form>' +
        '<p class="prod-note">' + (sp.canManage ? (isVeli ? 'Yayınla dediğin kayıtlar tüm velilere görünür.' : 'Yayınla dediğin kayıtlar tüm grup üyelerine görünür.') : (isVeli ? 'Yalnızca kendi gönderilerini ve öğretmenin yayınladığı kayıtları görürsün.' : 'Yalnızca kendi gönderilerini ve yöneticinin yayınladığı kayıtları görürsün.')) + '</p></section>';
      return '<div class="site-admin-grid"><div class="prod-feed-list">' + list + '</div>' + form + '</div>';
    }

    function veliMeetingTime(v) { return String(v || '').slice(0, 5); }
    function veliMeetingDay(v) {
      var d = new Date(String(v) + 'T00:00:00');
      if (isNaN(d.getTime())) return '';
      return d.toLocaleDateString('tr-TR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
    }

    function renderVeliClass() {
      var sp = state.sitePanel;
      var canManage = sp.canManage || sp.isTeacher;
      var students = sp.students || [];
      var forms = sp.forms || [];
      var responses = sp.formResponses || [];
      var members = (state.groups.members || []).filter(function (m) { return m.status === 'active'; });
      var childrenForParent = students; // parent RPC already filters own children

      var roster = students.length ? students.map(function (s) {
        return '<div class="veli-student-row"><div><b>' + esc(s.full_name) + '</b><small>' + esc(publicName(s.parent_display || 'Veli atanmadı')) + (s.parent_no ? ' · ' + esc(s.parent_no) : '') + '</small></div>' +
          (canManage ? '<button class="prod-linkbtn site-danger-link" type="button" data-student-delete="' + s.student_id + '">Sil</button>' : '') + '</div>';
      }).join('') : '<div class="prod-empty" style="padding:16px">' + (canManage ? 'Henüz öğrenci eklenmedi.' : 'Sınıf listesinde kaydınız yok.') + '</div>';

      var teacherStudentForm = canManage ? '<section class="prod-card site-form-card"><h2>Öğrenci ekle</h2><p class="prod-sub site-sub-tight">Öğrenciyi bir veliyle eşleştir; veli yalnızca kendi çocuğunu görür.</p><form id="veli-student-form"><label class="prod-field"><span>Öğrenci adı</span><input class="prod-input" id="veli-student-name" maxlength="80" required placeholder="Örn. Elif Yılmaz"></label><label class="prod-field"><span>Veli</span><select class="prod-select" id="veli-student-parent"><option value="">Veli seçilmedi</option>' + members.map(function (m) { return '<option value="' + m.profile_id + '">' + esc(publicName(m.display_name)) + ' · ' + esc(m.user_no) + '</option>'; }).join('') + '</select></label><button class="prod-btn" type="submit">Öğrenciyi ekle</button></form></section>' : '';

      var formCreate = canManage ? '<section class="prod-card site-form-card"><h2>İzin formu oluştur</h2><p class="prod-sub site-sub-tight">Veliler her öğrenci için onay/red yanıtı verir.</p><form id="veli-form-create"><label class="prod-field"><span>Form başlığı</span><input class="prod-input" id="veli-form-title" maxlength="160" required placeholder="Örn. Müze gezisi izin formu"></label><label class="prod-field"><span>Açıklama</span><textarea class="prod-textarea" id="veli-form-desc" rows="3" maxlength="3000"></textarea></label><div class="prod-row site-row-top"><label class="prod-field site-f1"><span>Etkinlik tarihi</span><input class="prod-input" type="date" id="veli-form-event"></label><label class="prod-field site-f1"><span>Son yanıt</span><input class="prod-input" type="date" id="veli-form-due"></label></div><button class="prod-btn" type="submit">Formu yayınla</button></form></section>' : '';

      var formCards = forms.length ? forms.map(function (f) {
        var fr = responses.filter(function (r) { return r.form_id === f.form_id; });
        var yes = fr.filter(function (r) { return r.status === 'yes'; });
        var no = fr.filter(function (r) { return r.status === 'no'; });
        var myChildren = canManage ? '' : childrenForParent.map(function (s) {
          var mine = fr.filter(function (r) { return r.student_id === s.student_id; })[0];
          return '<div class="veli-form-child"><span>' + esc(s.full_name) + '</span><div class="veli-form-actions"><button type="button" class="rsvp-btn' + (mine && mine.status === 'yes' ? ' on' : '') + '" data-form-respond="' + f.form_id + '" data-form-student="' + s.student_id + '" data-form-answer="yes">Onayla</button><button type="button" class="rsvp-btn' + (mine && mine.status === 'no' ? ' on' : '') + '" data-form-respond="' + f.form_id + '" data-form-student="' + s.student_id + '" data-form-answer="no">Reddet</button></div></div>';
        }).join('');
        var responseRows = canManage && fr.length ? '<div class="veli-form-responses">' + fr.map(function (r) { return '<span>' + esc(r.student_name) + ' · ' + (r.status === 'yes' ? 'Onay' : 'Ret') + ' · ' + esc(publicName(r.parent_display || 'Veli')) + '</span>'; }).join('') + '</div>' : '';
        return '<section class="prod-card veli-form-card"><div class="site-item-head"><div><span class="site-type-pill">İzin formu</span><h3>' + esc(f.title) + '</h3><small>' + (f.event_date ? 'Etkinlik: ' + siteDate(f.event_date) + ' · ' : '') + (f.due_date ? 'Son yanıt: ' + siteDate(f.due_date) + ' · ' : '') + fr.length + ' yanıt · ' + yes.length + ' onay · ' + no.length + ' ret</small></div></div>' + (f.description ? '<p class="prod-sub" style="margin:7px 0 0">' + esc(f.description) + '</p>' : '') + '<div class="veli-form-children">' + myChildren + '</div>' + responseRows + '</section>';
      }).join('') : '<section class="prod-card"><div class="prod-empty">Henüz izin formu yok.</div></section>';

      return '<div class="site-admin-grid"><div class="prod-feed-list"><section class="prod-card"><div class="prod-row" style="justify-content:space-between;align-items:center"><h2 class="site-h-tight">Sınıf listesi</h2><span class="prod-badge">' + students.length + ' öğrenci</span></div><p class="prod-sub" style="margin-top:6px">Öğrencileri ve veli eşleştirmelerini buradan yönetebilirsin. Yoklama tutulmaz.</p><div class="site-structure-stats" style="margin-top:8px"><div><b>' + students.length + '</b><span>Öğrenci</span></div><div><b>' + members.length + '</b><span>Veli</span></div><div><b>' + forms.length + '</b><span>İzin formu</span></div></div><div class="veli-student-list">' + roster + '</div></section>' + formCards + '</div>' + teacherStudentForm + formCreate + '</div>';
    }

    function renderVeliMeetings() {
      var sp = state.sitePanel;
      var list = sp.meetings || [];
      var canManage = sp.canManage || sp.isTeacher;
      var today = new Date().toISOString().slice(0, 10);
      var dayMap = {};
      list.forEach(function (x) {
        var key = x.meeting_date;
        if (!dayMap[key]) dayMap[key] = [];
        dayMap[key].push(x);
      });
      var days = Object.keys(dayMap).sort();
      var slotHtml = days.length ? days.map(function (day) {
        return '<div class="veli-meeting-day"><div class="veli-meeting-day-head"><b>' + esc(veliMeetingDay(day)) + '</b><small>' + dayMap[day].length + ' görüşme saati</small></div>' +
          dayMap[day].map(function (x) {
            var past = x.meeting_date < today;
            var booked = !!x.is_booked;
            var actions = '';
            var who = '';
            if (booked) {
              if (x.is_teacher_view) who = '<div class="veli-meeting-booked"><b>Dolu</b><small>' + esc(x.parent_display || 'Veli') + (x.student_name ? ' · ' + esc(x.student_name) : '') + (x.booking_note ? ' · ' + esc(x.booking_note) : '') + '</small></div>';
              else if (x.is_mine) who = '<div class="veli-meeting-booked mine"><b>Randevunuz</b><small>' + (x.student_name ? esc(x.student_name) : '') + '</small></div>';
              else who = '<div class="veli-meeting-booked"><b>Dolu</b></div>';
              if (x.is_teacher_view || x.is_mine) actions += '<button class="prod-linkbtn site-danger-link" type="button" data-veli-cancel-booking="' + x.booking_id + '">İptal</button>';
            } else if (x.slot_status === 'closed') {
              who = '<div class="veli-meeting-booked"><b>Kapalı</b></div>';
            } else if (past) {
              who = '<div class="veli-meeting-booked"><b>Geçmiş</b></div>';
            } else if (canManage) {
              actions += '<button class="prod-linkbtn" type="button" data-veli-close-slot="' + x.slot_id + '">Kapat</button>';
            } else {
              actions += '<button class="prod-btn sm" type="button" data-veli-book="' + x.slot_id + '">Randevu al</button>';
            }
            return '<div class="veli-meeting-slot' + (booked ? ' booked' : '') + (x.is_mine ? ' mine' : '') + '"><div class="veli-meeting-time"><b>' + esc(veliMeetingTime(x.start_time)) + '</b><span>–</span><b>' + esc(veliMeetingTime(x.end_time)) + '</b></div>' +
              '<div class="veli-meeting-slot-b"><b>' + esc(x.teacher_display || 'Öğretmen') + '</b><small>' + esc(x.location || 'Görüşme') + (x.note ? ' · ' + esc(x.note) : '') + '</small>' + who + '</div>' +
              '<div class="veli-meeting-slot-actions">' + actions + '</div></div>';
          }).join('') + '</div>';
      }).join('') : '<section class="prod-card"><div class="prod-empty"><b>Henüz görüşme saati yok</b>' + (canManage ? 'Yukarıdaki formdan gün ve saatleri belirleyebilirsin.' : 'Öğretmen saatleri açtığında burada görünecek.') + '</div></section>';
      var form = canManage ? '<section class="prod-card site-form-card"><h2>Görüşme saatleri oluştur</h2><p class="prod-sub site-sub-tight">Gün ve saat aralığını belirle; sistem seçtiğin aralıkta randevu saatleri oluşturur.</p><form id="veli-meeting-form">' +
        '<label class="prod-field"><span>Tarih</span><input class="prod-input" type="date" id="veli-meet-date" min="' + today + '" value="' + today + '" required></label>' +
        '<div class="prod-row site-row-top"><label class="prod-field site-f1"><span>Başlangıç</span><input class="prod-input" type="time" id="veli-meet-start" value="15:00" required></label>' +
        '<label class="prod-field site-f1"><span>Bitiş</span><input class="prod-input" type="time" id="veli-meet-end" value="17:00" required></label></div>' +
        '<div class="prod-row site-row-top"><label class="prod-field site-f1"><span>Görüşme süresi</span><select class="prod-select" id="veli-meet-interval"><option value="10">10 dakika</option><option value="15">15 dakika</option><option value="20" selected>20 dakika</option><option value="30">30 dakika</option></select></label>' +
        '<label class="prod-field site-f1"><span>Yer</span><input class="prod-input" id="veli-meet-location" maxlength="120" placeholder="Örn. 3A sınıfı"></label></div>' +
        '<label class="prod-field"><span>Not <small>isteğe bağlı</small></span><input class="prod-input" id="veli-meet-note" maxlength="200" placeholder="Örn. Kitap ve defter getirmeyi unutmayın"></label>' +
        '<button class="prod-btn" type="submit">Saatleri oluştur</button></form></section>' : '<section class="prod-card"><h2>Görüşmeler hakkında</h2><p class="prod-sub">Uygun saatleri seçerek randevu alabilirsin. Randevun öğretmene bildirilir; aynı saati başka bir veli alamaz.</p></section>';
      return '<div class="site-admin-grid"><div class="prod-feed-list">' + slotHtml + '</div>' + form + '</div>';
    }

    async function createVeliMeetingSlots() {
      var date = document.getElementById('veli-meet-date');
      var start = document.getElementById('veli-meet-start');
      var end = document.getElementById('veli-meet-end');
      var interval = document.getElementById('veli-meet-interval');
      var location = document.getElementById('veli-meet-location');
      var note = document.getElementById('veli-meet-note');
      if (!date || !start || !end || !interval) return;
      try {
        var count = await api('/rest/v1/rpc/veli_meeting_create_slots', { method: 'POST', body: JSON.stringify({
          p_group_id: state.sitePanel.groupId, p_date: date.value, p_start: start.value, p_end: end.value,
          p_interval: Number(interval.value), p_location: location ? location.value : '', p_note: note ? note.value : ''
        }) });
        await loadSitePanel();
        toast(count + ' görüşme saati oluşturuldu.');
      } catch (e) { toast(e.message || 'Görüşme saatleri oluşturulamadı.'); }
    }

    function openVeliBookingModal(slotId) {
      var slot = (state.sitePanel.meetings || []).filter(function (x) { return x.slot_id === slotId; })[0];
      if (!slot) return;
      var overlay = document.createElement('div');
      overlay.className = 'prod-confirm-overlay';
      overlay.innerHTML = '<div class="prod-confirm veli-book-modal" role="dialog" aria-modal="true"><h3>Veli görüşmesi randevusu</h3>' +
        '<p class="prod-sub">' + esc(veliMeetingDay(slot.meeting_date)) + ' · ' + esc(veliMeetingTime(slot.start_time)) + '–' + esc(veliMeetingTime(slot.end_time)) + ' · ' + esc(slot.teacher_display || 'Öğretmen') + '</p>' +
        '<form id="veli-book-form"><label class="prod-field"><span>Öğrenci adı</span><input class="prod-input" id="veli-student-name" maxlength="80" required placeholder="Örn. Elif Y."></label>' +
        '<label class="prod-field"><span>Not <small>isteğe bağlı</small></span><input class="prod-input" id="veli-book-note" maxlength="200" placeholder="Görüşmek istediğin konu"></label>' +
        '<div class="prod-row"><button class="prod-btn sm" type="submit">Randevuyu al</button><button class="prod-btn ghost sm" type="button" data-veli-book-close="1">Vazgeç</button></div></form></div>';
      document.body.appendChild(overlay);
      var close = function () { overlay.remove(); };
      overlay.addEventListener('click', function (e) { if (e.target === overlay) close(); });
      overlay.querySelector('[data-veli-book-close]').onclick = close;
      var form = overlay.querySelector('#veli-book-form');
      var input = overlay.querySelector('#veli-student-name');
      if (input) input.focus();
      form.onsubmit = async function (e) {
        e.preventDefault();
        var nameEl = overlay.querySelector('#veli-student-name');
        var noteEl = overlay.querySelector('#veli-book-note');
        try {
          await api('/rest/v1/rpc/veli_meeting_book', { method: 'POST', body: JSON.stringify({ p_slot_id: slotId, p_student_name: nameEl.value, p_note: noteEl ? noteEl.value : '' }) });
          close();
          await loadSitePanel();
          toast('Randevunuz alındı.');
        } catch (err) { toast(err.message || 'Randevu alınamadı.'); }
      };
    }

    async function cancelVeliBooking(bookingId) {
      var sure = await siteConfirm({ title: 'Randevuyu iptal et?', text: 'Bu görüşme randevusu iptal edilecek.', confirmLabel: 'İptal et', cancelLabel: 'Vazgeç', danger: true });
      if (!sure) return;
      try { await api('/rest/v1/rpc/veli_meeting_cancel_booking', { method: 'POST', body: JSON.stringify({ p_booking_id: bookingId }) }); await loadSitePanel(); toast('Randevu iptal edildi.'); }
      catch (e) { toast(e.message || 'Randevu iptal edilemedi.'); }
    }

    async function closeVeliSlot(slotId) {
      var sure = await siteConfirm({ title: 'Görüşme saatini kapat?', text: 'Bu saat yeni veli randevularına kapatılacak.', confirmLabel: 'Kapat', cancelLabel: 'Vazgeç' });
      if (!sure) return;
      try { await api('/rest/v1/rpc/veli_meeting_close_slot', { method: 'POST', body: JSON.stringify({ p_slot_id: slotId }) }); await loadSitePanel(); toast('Görüşme saati kapatıldı.'); }
      catch (e) { toast(e.message || 'Görüşme saati kapatılamadı.'); }
    }

    function renderSiteEvents() {
      var sp = state.sitePanel;
      var labels = { meeting: 'Toplantı duyurusu', general_meeting: 'Genel kurul', event: 'Etkinlik duyurusu', decision: 'Toplantı kararı' };
      var meetings = sp.events.filter(function (x) { return x.kind === 'meeting' || x.kind === 'general_meeting'; });
      var events = sp.events.filter(function (x) { return x.kind === 'event'; });
      var decisions = sp.events.filter(function (x) { return x.kind === 'decision'; });
      function localInput(iso) {
        if (!iso) return '';
        var d = new Date(iso); if (isNaN(d)) return '';
        function z(n) { return (n < 10 ? '0' : '') + n; }
        return d.getFullYear() + '-' + z(d.getMonth() + 1) + '-' + z(d.getDate()) + 'T' + z(d.getHours()) + ':' + z(d.getMinutes());
      }
      function evActions(x) {
        if (!sp.canManage) return '';
        return '<div class="site-item-actions"><button type="button" class="prod-btn ghost small" data-event-edit="' + x.id + '">Düzenle</button><button type="button" class="prod-btn ghost small danger" data-event-del="' + x.id + '" data-event-kind="' + x.kind + '">Sil</button></div>';
      }
      function evEditForm(x) {
        var isDec = x.kind === 'decision';
        return '<form class="site-event-edit" data-event-edit-form="' + x.id + '">' +
          (isDec ? '' : '<label class="prod-field"><span>Tür</span><select class="prod-select" name="kind"><option value="meeting"' + (x.kind === 'meeting' ? ' selected' : '') + '>Toplantı duyurusu</option><option value="general_meeting"' + (x.kind === 'general_meeting' ? ' selected' : '') + '>Genel kurul</option><option value="event"' + (x.kind === 'event' ? ' selected' : '') + '>Etkinlik duyurusu</option></select></label>') +
          '<label class="prod-field"><span>Başlık</span><input class="prod-input" name="title" maxlength="160" required value="' + esc(x.title) + '"></label>' +
          (isDec ? '' : '<label class="prod-field"><span>Tarih / saat</span><input class="prod-input" type="datetime-local" name="date" value="' + localInput(x.starts_at) + '"></label><label class="prod-field"><span>Yer</span><input class="prod-input" name="place" maxlength="120" value="' + esc(x.place || '') + '"></label>') +
          '<label class="prod-field"><span>Açıklama</span><textarea class="prod-textarea" name="desc" rows="3" maxlength="2000">' + esc(x.description || '') + '</textarea></label>' +
          '<div class="site-item-actions"><button class="prod-btn" type="submit">Kaydet</button><button type="button" class="prod-btn ghost" data-event-edit-cancel>Vazgeç</button></div></form>';
      }
      function decisionHtml(x) {
        if (sp.editEvent === x.id) return '<div class="site-decision">' + evEditForm(x) + '</div>';
        return '<div class="site-decision"><b>✓ ' + esc(x.title) + '</b>' + (x.description ? '<p>' + esc(x.description) + '</p>' : '') + evActions(x) + '</div>';
      }
      function rsvpHtml(eventId) {
        var rows = (sp.rsvps || []).filter(function (r) { return r.event_id === eventId; });
        var yes = rows.filter(function (r) { return r.status === 'yes'; });
        var no = rows.filter(function (r) { return r.status === 'no'; });
        var mine = rows.filter(function (r) { return r.profile_id === state.session.user_id; })[0];
        var canSeeNames = sp.canManage || sp.isTeacher;
        return '<div class="event-rsvp"><div class="event-rsvp-info"><b>Katılım</b><small>' + yes.length + ' katılıyor · ' + no.length + ' katılmıyor' + (canSeeNames && yes.length ? ' · ' + yes.map(function (r) { return esc(publicName(r.display_name)); }).join(', ') : '') + '</small></div>' +
          '<div class="event-rsvp-actions"><button type="button" class="rsvp-btn' + (mine && mine.status === 'yes' ? ' on' : '') + '" data-event-rsvp="' + eventId + '" data-rsvp-status="yes">Katılıyorum</button><button type="button" class="rsvp-btn' + (mine && mine.status === 'no' ? ' on' : '') + '" data-event-rsvp="' + eventId + '" data-rsvp-status="no">Katılmıyorum</button></div></div>';
      }
      function meetingHtml(m) {
        var ds = decisions.filter(function (d) { return d.meeting_id === m.id; });
        if (sp.editEvent === m.id) return '<section class="prod-card site-meeting-card"><span class="site-type-pill">' + esc(labels[m.kind]) + '</span>' + evEditForm(m) + '</section>';
        return '<section class="prod-card site-meeting-card"><div class="site-item-head"><div><span class="site-type-pill">' + esc(labels[m.kind]) + '</span><h3>' + esc(m.title) + '</h3><small>' + (m.starts_at ? siteDateTime(m.starts_at) : 'Tarih belirtilmedi') + (m.place ? ' · ' + esc(m.place) : '') + '</small></div>' + evActions(m) + '</div>' +
          (m.description ? '<p class="prod-sub" style="margin:8px 0 0">' + esc(m.description) + '</p>' : '') +
          rsvpHtml(m.id) +
          (ds.length ? '<div class="site-decisions"><p class="prod-eyebrow" style="margin:12px 0 6px">Toplantı kararları</p>' + ds.map(decisionHtml).join('') + '</div>' : '<p class="prod-note" style="margin-top:10px">Henüz karar yazılmadı.</p>') + '</section>';
      }
      var html = '';
      if (meetings.length) html += meetings.map(meetingHtml).join('');
      if (events.length) html += events.map(function (x) {
        if (sp.editEvent === x.id) return '<section class="prod-card site-meeting-card"><span class="site-type-pill event">' + esc(labels[x.kind]) + '</span>' + evEditForm(x) + '</section>';
        return '<section class="prod-card site-meeting-card"><div class="site-item-head"><div><span class="site-type-pill event">' + esc(labels[x.kind]) + '</span><h3>' + esc(x.title) + '</h3><small>' + (x.starts_at ? siteDateTime(x.starts_at) : 'Tarih belirtilmedi') + (x.place ? ' · ' + esc(x.place) : '') + '</small></div>' + evActions(x) + '</div>' +
          (x.description ? '<p class="prod-sub" style="margin:8px 0 0">' + esc(x.description) + '</p>' : '') + rsvpHtml(x.id) + '</section>';
      }).join('');
      var orphanDecisions = decisions.filter(function (x) { return !x.meeting_id; });
      if (orphanDecisions.length) html += '<section class="prod-card"><h2>Diğer kararlar</h2>' + orphanDecisions.map(decisionHtml).join('') + '</section>';
      if (!html) html = '<section class="prod-card"><div class="prod-empty">Henüz toplantı, etkinlik veya karar kaydı yok.</div></section>';
      var forms = '';
      if (sp.canManage) {
        forms = '<section class="prod-card site-form-card"><h2>Yeni duyuru</h2><form id="site-event-form">' +
          '<label class="prod-field"><span>Tür</span><select class="prod-select" id="site-event-kind"><option value="meeting">Toplantı duyurusu</option><option value="general_meeting">Genel kurul</option><option value="event">Etkinlik duyurusu</option></select></label>' +
          '<label class="prod-field"><span>Başlık</span><input class="prod-input" id="site-event-title" maxlength="140" required></label>' +
          '<label class="prod-field"><span>Tarih / saat</span><input class="prod-input" type="datetime-local" id="site-event-date"></label>' +
          '<label class="prod-field"><span>Yer</span><input class="prod-input" id="site-event-place" maxlength="120" placeholder="İsteğe bağlı"></label>' +
          '<label class="prod-field"><span>Açıklama</span><textarea class="prod-textarea" id="site-event-desc" rows="3" maxlength="1500"></textarea></label>' +
          '<button class="prod-btn" type="submit">Duyuruyu yayınla</button></form></section>' +
          (meetings.length ? '<section class="prod-card site-form-card"><h2>Toplantı kararı ekle</h2><p class="prod-sub site-sub-tight">Kararı ilgili toplantı duyurusuna bağla.</p><form id="site-decision-form">' +
            '<label class="prod-field"><span>Toplantı</span><select class="prod-select" id="site-decision-meeting">' +
            meetings.map(function (m) { return '<option value="' + m.id + '">' + esc(m.title) + (m.starts_at ? ' · ' + siteDate(m.starts_at) : '') + '</option>'; }).join('') +
            '</select></label>' +
            '<label class="prod-field"><span>Karar başlığı</span><input class="prod-input" id="site-decision-title" maxlength="160" required></label>' +
            '<label class="prod-field"><span>Karar açıklaması</span><textarea class="prod-textarea" id="site-decision-desc" rows="3" maxlength="2000"></textarea></label>' +
            '<button class="prod-btn" type="submit">Kararı ekle</button></form></section>'
            : '<p class="prod-note">Toplantı kararı eklemek için önce toplantı duyurusu yap.</p>');
      }
      return '<div class="site-admin-grid"><div class="prod-feed-list">' + html + '</div>' + forms + '</div>';
    }

    async function addGroupAnnouncement() {
      var title = document.getElementById('ann-title');
      var body = document.getElementById('ann-body');
      var pinned = document.getElementById('ann-pinned');
      if (!title || title.value.trim().length < 2) { toast('Duyuru başlığı gerekli.'); return; }
      try {
        var schedule = document.getElementById('ann-schedule');
        var scheduledIso = schedule && schedule.value ? new Date(schedule.value).toISOString() : null;
        await api('/rest/v1/rpc/group_announcement_add', { method: 'POST', body: JSON.stringify({ p_group_id: state.sitePanel.groupId, p_title: title.value, p_body: body ? body.value : '', p_pinned: !!(pinned && pinned.checked), p_scheduled_at: scheduledIso }) });
        await loadSitePanel();
        toast(scheduledIso && new Date(scheduledIso) > new Date() ? 'Duyuru planlandı.' : 'Duyuru yayınlandı.');
      } catch (e) { toast(e.message || 'Duyuru yayınlanamadı.'); }
    }

    async function pinGroupAnnouncement(id, pinned) {
      try { await api('/rest/v1/rpc/group_announcement_pin', { method: 'POST', body: JSON.stringify({ p_announcement_id: id, p_pinned: pinned }) }); await loadSitePanel(); }
      catch (e) { toast(e.message || 'Duyuru güncellenemedi.'); }
    }

    async function deleteGroupAnnouncement(id) {
      var sure = await siteConfirm({ title: 'Duyuruyu sil?', text: 'Bu duyuru gruptan kaldırılacak.', confirmLabel: 'Sil', cancelLabel: 'Vazgeç', danger: true });
      if (!sure) return;
      try { await api('/rest/v1/rpc/group_announcement_delete', { method: 'POST', body: JSON.stringify({ p_announcement_id: id }) }); await loadSitePanel(); toast('Duyuru silindi.'); }
      catch (e) { toast(e.message || 'Duyuru silinemedi.'); }
    }

    async function addGroupTask() {
      var title = document.getElementById('task-title');
      var desc = document.getElementById('task-desc');
      var due = document.getElementById('task-due');
      var assigned = document.getElementById('task-assigned');
      if (!title || title.value.trim().length < 2) { toast('Görev başlığı gerekli.'); return; }
      try {
        await api('/rest/v1/rpc/group_task_add', { method: 'POST', body: JSON.stringify({ p_group_id: state.sitePanel.groupId, p_title: title.value, p_description: desc ? desc.value : '', p_due_date: due && due.value ? due.value : null, p_assigned_to: assigned && assigned.value ? assigned.value : null }) });
        await loadSitePanel();
        toast('Görev eklendi.');
      } catch (e) { toast(e.message || 'Görev eklenemedi.'); }
    }

    async function toggleGroupTask(id) {
      try { var done = await api('/rest/v1/rpc/group_task_toggle_complete', { method: 'POST', body: JSON.stringify({ p_task_id: id }) }); await loadSitePanel(); toast(done ? 'Görev tamamlandı.' : 'Görev geri alındı.'); }
      catch (e) { toast(e.message || 'Görev güncellenemedi.'); }
    }

    async function closeGroupTask(id, closed) {
      try { await api('/rest/v1/rpc/group_task_close', { method: 'POST', body: JSON.stringify({ p_task_id: id, p_closed: !!closed }) }); await loadSitePanel(); toast(closed ? 'Görev kapatıldı.' : 'Görev yeniden açıldı.'); }
      catch (e) { toast(e.message || 'Görev güncellenemedi.'); }
    }

    async function deleteGroupTask(id) {
      var sure = await siteConfirm({ title: 'Görevi sil?', text: 'Görev ve tamamlama kayıtları silinecek.', confirmLabel: 'Sil', cancelLabel: 'Vazgeç', danger: true });
      if (!sure) return;
      try { await api('/rest/v1/rpc/group_task_delete', { method: 'POST', body: JSON.stringify({ p_task_id: id }) }); await loadSitePanel(); toast('Görev silindi.'); }
      catch (e) { toast(e.message || 'Görev silinemedi.'); }
    }

    async function setGroupEventRsvp(eventId, status) {
      try { await api('/rest/v1/rpc/group_event_rsvp_set', { method: 'POST', body: JSON.stringify({ p_event_id: eventId, p_status: status }) }); await loadSitePanel(); }
      catch (e) { toast(e.message || 'Katılım kaydedilemedi.'); }
    }

    async function addSiteBuilding() {
      var input = document.getElementById('site-building-name');
      if (!input || input.value.trim().length < 2) { toast('Bina adı gerekli.'); return; }
      try {
        await api('/rest/v1/rpc/site_add_building', { method: 'POST', body: JSON.stringify({ p_group_id: state.sitePanel.groupId, p_name: input.value }) });
        await loadSitePanel();
        toast('Bina eklendi.');
      } catch (e) { toast(e.message || 'Bina eklenemedi.'); }
    }

    async function deleteSiteBuilding(id) {
      var sure = await siteConfirm({ title: 'Binayı sil?', text: 'Bu binaya bağlı daire ve dükkanlar da silinecek. Bu işlem geri alınamaz.', confirmLabel: 'Binayı sil', cancelLabel: 'Vazgeç', danger: true });
      if (!sure) return;
      try { await api('/rest/v1/rpc/site_delete_building', { method: 'POST', body: JSON.stringify({ p_building_id: id }) }); await loadSitePanel(); toast('Bina silindi.'); }
      catch (e) { toast(e.message || 'Bina silinemedi.'); }
    }

    async function addSiteUnits() {
      var building = document.getElementById('site-unit-building');
      var start = document.getElementById('site-unit-start');
      var count = document.getElementById('site-unit-count');
      var floor = document.getElementById('site-unit-floor');
      if (!building || !building.value) { toast('Önce bina ekle.'); return; }
      try {
        var added = await api('/rest/v1/rpc/site_add_units', { method: 'POST', body: JSON.stringify({ p_group_id: state.sitePanel.groupId, p_building_id: building.value, p_start_no: Number(start.value), p_count: Number(count.value), p_floor: floor ? floor.value : '' }) });
        await loadSitePanel();
        toast(added + ' daire oluşturuldu.');
      } catch (e) { toast(e.message || 'Daireler oluşturulamadı.'); }
    }

    function openSiteUnitEditor(unitId) {
      var sp = state.sitePanel;
      var u = (sp.units || []).filter(function (x) { return x.unit_id === unitId; })[0];
      if (!u) { toast('Birim bulunamadı.'); return; }
      var isShop = (u.kind || 'daire') === 'dukkan';
      var noun = isShop ? 'Dükkan' : 'Daire';
      var overlay = document.createElement('div');
      overlay.className = 'prod-confirm-overlay';
      overlay.innerHTML = '<div class="prod-confirm site-unit-editor" role="dialog" aria-modal="true" aria-labelledby="site-unit-edit-title">' +
        '<h3 id="site-unit-edit-title">' + noun + (isShop ? 'ı' : 'yi') + ' düzenle</h3><p>' + esc(u.building_name || 'Bina') + ' · birim bilgilerini güncelle.</p>' +
        '<form id="site-unit-edit-form"><label class="prod-field"><span>' + noun + ' no</span><input class="prod-input" id="site-unit-edit-no" maxlength="20" required value="' + esc(u.unit_no) + '"></label>' +
        '<label class="prod-field"><span>Kat</span><input class="prod-input" id="site-unit-edit-floor" maxlength="20" placeholder="Örn. 3 veya Zemin" value="' + esc(u.floor || '') + '"><small>Görünümde “Kat …” olarak gösterilir.</small></label>' +
        '<p class="prod-error" id="site-unit-edit-error" hidden></p>' +
        '<div class="prod-confirm-actions"><button class="prod-btn ghost" type="button" data-unit-edit-cancel="1">Vazgeç</button><button class="prod-btn" type="submit">Kaydet</button></div></form></div>';
      document.body.appendChild(overlay);
      var form = overlay.querySelector('#site-unit-edit-form');
      var err = overlay.querySelector('#site-unit-edit-error');
      function close() { if (overlay.parentNode) overlay.parentNode.removeChild(overlay); document.removeEventListener('keydown', onKey); }
      function onKey(e) { if (e.key === 'Escape') close(); }
      document.addEventListener('keydown', onKey);
      overlay.addEventListener('click', function (e) { if (e.target === overlay) close(); });
      overlay.querySelector('[data-unit-edit-cancel]').onclick = close;
      overlay.querySelector('#site-unit-edit-no').focus();
      form.onsubmit = async function (e) {
        e.preventDefault();
        var no = overlay.querySelector('#site-unit-edit-no').value.trim();
        var floor = overlay.querySelector('#site-unit-edit-floor').value.trim();
        if (!no) { err.textContent = 'Daire numarası gerekli.'; err.hidden = false; return; }
        try {
          await api('/rest/v1/rpc/site_update_unit', { method: 'POST', body: JSON.stringify({ p_unit_id: unitId, p_unit_no: no, p_floor: floor }) });
          close(); await loadSitePanel(); toast(noun + ' güncellendi.');
        } catch (e2) { err.textContent = e2.message || 'Daire güncellenemedi.'; err.hidden = false; }
      };
    }

    async function deleteSiteUnit(unitId) {
      var sp = state.sitePanel;
      var u = (sp.units || []).filter(function (x) { return x.unit_id === unitId; })[0];
      var isShop = u && (u.kind || 'daire') === 'dukkan';
      var noun = isShop ? 'Dükkan' : 'Daire';
      var label = u ? (u.building_name + ' · ' + noun + ' ' + u.unit_no) : 'Bu birim';
      var sure = await siteConfirm({ title: noun + 'ı sil?', text: label + ' kalıcı olarak silinecek. Birime bağlı borç kaydı varsa silme işlemi reddedilir.', confirmLabel: noun + 'ı sil', cancelLabel: 'Vazgeç', danger: true });
      if (!sure) return;
      try { await api('/rest/v1/rpc/site_delete_unit', { method: 'POST', body: JSON.stringify({ p_unit_id: unitId }) }); await loadSitePanel(); toast(noun + ' silindi.'); }
      catch (e) { toast(e.message || (noun + ' silinemedi.')); }
    }

    async function assignSiteUnit(unitId, profileId) {
      try { await api('/rest/v1/rpc/site_assign_unit', { method: 'POST', body: JSON.stringify({ p_unit_id: unitId, p_profile_id: profileId || null }) }); await loadSitePanel(); toast(profileId ? 'Daire ataması kaydedildi.' : 'Daire ataması kaldırıldı.'); }
      catch (e) { toast(e.message || 'Daire atanamadı.'); }
    }

    async function sendSiteUnitNotice() {
      var title = document.getElementById('site-notice-title');
      var body = document.getElementById('site-notice-body');
      var target = document.getElementById('site-notice-target');
      var building = document.getElementById('site-notice-building');
      var unit = document.getElementById('site-notice-unit');
      if (!title || title.value.trim().length < 2) { toast('Bilgilendirme başlığı gerekli.'); return; }
      try {
        await api('/rest/v1/rpc/site_unit_notice_add', { method: 'POST', body: JSON.stringify({
          p_group_id: state.sitePanel.groupId, p_title: title.value, p_body: body ? body.value : '',
          p_target_type: target.value,
          p_building_id: target.value === 'building' && building ? building.value : null,
          p_unit_id: target.value === 'unit' && unit ? unit.value : null
        }) });
        await loadSitePanel();
        toast('Daire bilgilendirmesi gönderildi.');
      } catch (e) { toast(e.message || 'Bilgilendirme gönderilemedi.'); }
    }

    async function generateSiteDues() {
      var period = document.getElementById('dues-period');
      var amount = document.getElementById('dues-amount');
      var due = document.getElementById('dues-due');
      if (!period || !period.value) { toast('Dönem seç.'); return; }
      try {
        var count = await api('/rest/v1/rpc/site_dues_generate', { method: 'POST', body: JSON.stringify({ p_group_id: state.sitePanel.groupId, p_period: period.value + '-01', p_amount: Number(amount.value), p_due_date: due && due.value ? due.value : null }) });
        await loadSitePanel();
        toast(count + ' daire için aidat oluşturuldu.');
      } catch (e) { toast(e.message || 'Aidat oluşturulamadı.'); }
    }

    async function markSiteDuePaid(id) {
      try { await api('/rest/v1/rpc/site_due_mark_paid', { method: 'POST', body: JSON.stringify({ p_due_id: id, p_note: '' }) }); await loadSitePanel(); toast('Aidat ödendi olarak kaydedildi.'); }
      catch (e) { toast(e.message || 'Aidat işaretlenemedi.'); }
    }

    async function remindSiteDues() {
      var period = document.getElementById('dues-period');
      var p = period && period.value ? period.value + '-01' : new Date().toISOString().slice(0, 7) + '-01';
      try { var count = await api('/rest/v1/rpc/site_dues_remind', { method: 'POST', body: JSON.stringify({ p_group_id: state.sitePanel.groupId, p_period: p }) }); toast(count + ' sakine hatırlatma gönderildi.'); }
      catch (e) { toast(e.message || 'Hatırlatma gönderilemedi.'); }
    }

    async function addSiteRequest() {
      var title = document.getElementById('request-title');
      var desc = document.getElementById('request-desc');
      var cat = document.getElementById('request-category');
      var prio = document.getElementById('request-priority');
      var unit = document.getElementById('request-unit');
      if (!title || title.value.trim().length < 2) { toast('Talep başlığı gerekli.'); return; }
      try {
        await api('/rest/v1/rpc/site_request_add', { method: 'POST', body: JSON.stringify({ p_group_id: state.sitePanel.groupId, p_title: title.value, p_description: desc ? desc.value : '', p_category: cat.value, p_priority: prio.value, p_unit_id: unit && unit.value ? unit.value : null }) });
        await loadSitePanel();
        toast('Talebiniz iletildi.');
      } catch (e) { toast(e.message || 'Talep gönderilemedi.'); }
    }

    async function updateSiteRequest(id) {
      var sel = document.querySelector('[data-request-status="' + id + '"]');
      var note = document.getElementById('request-note-' + id);
      try { await api('/rest/v1/rpc/site_request_update', { method: 'POST', body: JSON.stringify({ p_request_id: id, p_status: sel ? sel.value : 'open', p_manager_note: note ? note.value : '' }) }); await loadSitePanel(); toast('Talep güncellendi.'); }
      catch (e) { toast(e.message || 'Talep güncellenemedi.'); }
    }

    async function addVeliStudent() {
      var name = document.getElementById('veli-student-name');
      var parent = document.getElementById('veli-student-parent');
      if (!name || name.value.trim().length < 2) { toast('Öğrenci adı gerekli.'); return; }
      try { await api('/rest/v1/rpc/veli_student_add', { method: 'POST', body: JSON.stringify({ p_group_id: state.sitePanel.groupId, p_full_name: name.value, p_parent_id: parent && parent.value ? parent.value : null }) }); await loadSitePanel(); toast('Öğrenci eklendi.'); }
      catch (e) { toast(e.message || 'Öğrenci eklenemedi.'); }
    }

    async function deleteVeliStudent(id) {
      var sure = await siteConfirm({ title: 'Öğrenciyi sil?', text: 'Öğrenci kaydı ve form yanıtları da silinecek.', confirmLabel: 'Sil', cancelLabel: 'Vazgeç', danger: true });
      if (!sure) return;
      try { await api('/rest/v1/rpc/veli_student_delete', { method: 'POST', body: JSON.stringify({ p_student_id: id }) }); await loadSitePanel(); toast('Öğrenci silindi.'); }
      catch (e) { toast(e.message || 'Öğrenci silinemedi.'); }
    }

    async function addVeliForm() {
      var title = document.getElementById('veli-form-title');
      var desc = document.getElementById('veli-form-desc');
      var event = document.getElementById('veli-form-event');
      var due = document.getElementById('veli-form-due');
      if (!title || title.value.trim().length < 2) { toast('Form başlığı gerekli.'); return; }
      try { await api('/rest/v1/rpc/veli_form_add', { method: 'POST', body: JSON.stringify({ p_group_id: state.sitePanel.groupId, p_title: title.value, p_description: desc ? desc.value : '', p_event_date: event && event.value ? event.value : null, p_due_date: due && due.value ? due.value : null }) }); await loadSitePanel(); toast('İzin formu yayınlandı.'); }
      catch (e) { toast(e.message || 'Form yayınlanamadı.'); }
    }

    async function respondVeliForm(formId, studentId, answer) {
      try { await api('/rest/v1/rpc/veli_form_respond', { method: 'POST', body: JSON.stringify({ p_form_id: formId, p_student_id: studentId, p_status: answer, p_note: '' }) }); await loadSitePanel(); toast('Yanıtınız kaydedildi.'); }
      catch (e) { toast(e.message || 'Yanıt kaydedilemedi.'); }
    }

    function bindGroupSite() {
      if (state.sitePanel && state.sitePanel.staffOnly) { bindStaffPanel(); return; }
      bindGroupDetail();
      bindSiteNav();
      document.querySelectorAll('[data-site-nav-switch]').forEach(function (b) { b.onclick = function () { state.sitePanel.navSheet = !state.sitePanel.navSheet; renderApp(); }; });
      bindSiteFullscreen();
      document.querySelectorAll('[data-site-back]').forEach(function (b) {
        b.onclick = function () { try { document.body.classList.remove('site-admin-fs'); delete document.body.dataset.siteFsFallback; } catch (x) {} state.view = 'groups'; renderApp(); };
      });
      document.querySelectorAll('[data-site-tab]').forEach(function (b) {
        b.onclick = function () {
          state.sitePanel.tab = b.dataset.siteTab;
          state.sitePanel.navSheet = false;
          try { if (window.matchMedia && window.matchMedia('(max-width: 900px)').matches) window.scrollTo(0, 0); } catch (x) {}
          if (b.dataset.siteNavGroup != null) {
            state.sitePanel.siteNavOpen = {};
            document.querySelectorAll('[data-site-nav-toggle]').forEach(function (x) { state.sitePanel.siteNavOpen[Number(x.dataset.siteNavToggle)] = false; });
            state.sitePanel.siteNavOpen[Number(b.dataset.siteNavGroup)] = true;
          } else {
            openSiteNavGroupForTab(state.sitePanel, b.dataset.siteTab);
          }
          renderApp();
          if (state.sitePanel.tab === 'sohbet') loadSiteChat();
        };
      });
      var veliMeetingForm = document.getElementById('veli-meeting-form');
      if (veliMeetingForm) veliMeetingForm.onsubmit = function (e) { e.preventDefault(); createVeliMeetingSlots(); };
      document.querySelectorAll('[data-veli-book]').forEach(function (b) {
        b.onclick = function () { openVeliBookingModal(b.dataset.veliBook); };
      });
      document.querySelectorAll('[data-veli-cancel-booking]').forEach(function (b) {
        b.onclick = function () { cancelVeliBooking(b.dataset.veliCancelBooking); };
      });
      document.querySelectorAll('[data-veli-close-slot]').forEach(function (b) {
        b.onclick = function () { closeVeliSlot(b.dataset.veliCloseSlot); };
      });
      var annTemplate = document.getElementById('ann-template');
      var annTemplateData = {
        aidat: ['Aidat ödeme hatırlatması', 'Sayın sakinler, bu dönem aidat ödemelerinizi son ödeme tarihine kadar yapmanızı rica ederiz. Ödeme yaptıysanız bu mesajı dikkate almayınız.'],
        su: ['Planlı su/elektrik kesintisi', 'Sayın sakinler, bakım çalışması nedeniyle belirtilen saatlerde su/elektrik kesintisi yaşanabilir. Önleminizi almanızı rica ederiz.'],
        toplanti: ['Olağan toplantı çağrısı', 'Sayın sakinler, site yönetimi olarak olağan toplantımızı belirtilen tarih ve saatte yapacağız. Katılımınızı bekleriz.'],
        temizlik: ['Ortak alan temizliği', 'Sayın sakinler, ortak alan temizliği belirtilen tarihte yapılacaktır. Eşyalarınızı kaldırmanızı rica ederiz.'],
        guvenlik: ['Güvenlik bilgilendirmesi', 'Sayın sakinler, site güvenliği için giriş-çıkış kurallarına ve kapıların kapatılmasına özen göstermenizi rica ederiz.']
      };
      if (annTemplate) annTemplate.onchange = function () {
        var t = annTemplateData[annTemplate.value]; if (!t) return;
        var tt = document.getElementById('ann-title'); var bb = document.getElementById('ann-body');
        if (tt) tt.value = t[0]; if (bb) bb.value = t[1];
      };
      var annForm = document.getElementById('group-announcement-form');
      if (annForm) annForm.onsubmit = function (e) { e.preventDefault(); addGroupAnnouncement(); };
      document.querySelectorAll('[data-ann-pin]').forEach(function (b) {
        b.onclick = function () { pinGroupAnnouncement(b.dataset.annPin, b.dataset.pinned !== '1'); };
      });
      document.querySelectorAll('[data-ann-delete]').forEach(function (b) {
        b.onclick = function () { deleteGroupAnnouncement(b.dataset.annDelete); };
      });
      var taskForm = document.getElementById('group-task-form');
      if (taskForm) taskForm.onsubmit = function (e) { e.preventDefault(); addGroupTask(); };
      var shiftForm = document.getElementById('shift-form');
      if (shiftForm) shiftForm.onsubmit = function (e) { e.preventDefault(); addSiteShift(); };
      var plateForm = document.getElementById('plate-form');
      if (plateForm) plateForm.onsubmit = function (e) { e.preventDefault(); addSitePlate(); };
      var plateSearch = document.getElementById('plate-search-form');
      if (plateSearch) plateSearch.onsubmit = function (e) { e.preventDefault(); state.sitePanel.plateQ = (document.getElementById('plate-q') || {}).value || ''; loadSitePanel(); };
      document.querySelectorAll('[data-shift-delete]').forEach(function (b) {
        b.onclick = async function () {
          try { await api('/rest/v1/rpc/group_shift_delete', { method: 'POST', body: JSON.stringify({ p_id: b.dataset.shiftDelete }) }); await loadSitePanel(); toast('Vardiya silindi.'); }
          catch (e) { toast(e.message || 'Silinemedi.'); }
        };
      });
      document.querySelectorAll('[data-plate-delete]').forEach(function (b) {
        b.onclick = async function () {
          try { await api('/rest/v1/rpc/group_plate_delete', { method: 'POST', body: JSON.stringify({ p_id: b.dataset.plateDelete }) }); await loadSitePanel(); toast('Kayıt silindi.'); }
          catch (e) { toast(e.message || 'Silinemedi.'); }
        };
      });
      document.querySelectorAll('[data-plate-purge]').forEach(function (b) {
        b.onclick = async function () {
          var sure = await siteConfirm({ title: 'Eski kayıtlar silinsin mi?', text: '90 günden eski tüm giriş-çıkış kayıtları kalıcı olarak silinecek.', confirmLabel: 'Sil', cancelLabel: 'Vazgeç', danger: true });
          if (!sure) return;
          try { var c = await api('/rest/v1/rpc/group_plate_purge', { method: 'POST', body: JSON.stringify({ p_group_id: state.sitePanel.groupId, p_days: 90 }) }); await loadSitePanel(); toast(c + ' kayıt silindi.'); }
          catch (e) { toast(e.message || 'Silinemedi.'); }
        };
      });
      document.querySelectorAll('[data-task-toggle]').forEach(function (b) {
        b.onclick = function () { b.disabled = true; toggleGroupTask(b.dataset.taskToggle); };
      });
      document.querySelectorAll('[data-task-close]').forEach(function (b) {
        b.onclick = function () { closeGroupTask(b.dataset.taskClose, b.dataset.closed !== '1'); };
      });
      document.querySelectorAll('[data-task-delete]').forEach(function (b) {
        b.onclick = function () { deleteGroupTask(b.dataset.taskDelete); };
      });
      document.querySelectorAll('[data-event-rsvp]').forEach(function (b) {
        b.onclick = function () { setGroupEventRsvp(b.dataset.eventRsvp, b.dataset.rsvpStatus); };
      });
      var siteBuildingForm = document.getElementById('site-building-form');
      if (siteBuildingForm) siteBuildingForm.onsubmit = function (e) { e.preventDefault(); addSiteBuilding(); };
      document.querySelectorAll('[data-building-delete]').forEach(function (b) {
        b.onclick = function () { deleteSiteBuilding(b.dataset.buildingDelete); };
      });
      document.querySelectorAll('[data-site-wizard-new-building]').forEach(function (b) { b.onclick = function () { state.sitePanel.setupWizard = { active: true, step: 1, buildingId: null, createdCount: 0, kind: 'daire' }; renderApp(); }; });
      document.querySelectorAll('[data-site-wizard-new-units]').forEach(function (b) { b.onclick = function () { var sp = state.sitePanel, bs = sp.buildings || []; sp.setupWizard = { active: true, step: 2, buildingId: bs[0] ? bs[0].building_id : null, createdCount: 0, kind: 'daire' }; renderApp(); }; });
      document.querySelectorAll('[data-site-wizard-new-shops]').forEach(function (b) { b.onclick = function () { var sp = state.sitePanel, bs = sp.buildings || []; sp.setupWizard = { active: true, step: 2, buildingId: bs[0] ? bs[0].building_id : null, createdCount: 0, kind: 'dukkan' }; renderApp(); }; });
      var wizardBuildingForm = document.getElementById('site-wizard-building-form');
      if (wizardBuildingForm) wizardBuildingForm.onsubmit = function (e) { e.preventDefault(); wizardCreateBuilding(); };
      var wizardUnitForm = document.getElementById('site-wizard-unit-form');
      if (wizardUnitForm) wizardUnitForm.onsubmit = function (e) { e.preventDefault(); wizardCreateUnits(); };
      function syncWizardRangeHint() {
        var st = document.getElementById('site-wizard-start'), co = document.getElementById('site-wizard-count'), fl = document.getElementById('site-wizard-floors'), ki = document.getElementById('site-wizard-kind'), hi = document.getElementById('site-wizard-range-hint');
        if (!st || !co || !hi) return;
        var a = Math.max(1, parseInt(st.value, 10) || 1), b = Math.max(1, parseInt(co.value, 10) || 1);
        var f = fl ? Math.max(1, parseInt(fl.value, 10) || 1) : 1;
        var noun = ki && ki.value === 'dukkan' ? 'dükkan' : 'daire';
        hi.textContent = a + '–' + (a + b - 1) + ' arası ' + b + ' ' + noun + ', ' + f + ' kata dağıtılarak oluşturulacak.';
      }
      var wStart = document.getElementById('site-wizard-start'), wCount = document.getElementById('site-wizard-count'), wFloors = document.getElementById('site-wizard-floors');
      if (wStart) wStart.oninput = syncWizardRangeHint;
      if (wCount) wCount.oninput = syncWizardRangeHint;
      if (wFloors) wFloors.oninput = syncWizardRangeHint;
      syncWizardRangeHint();
      document.querySelectorAll('[data-site-wizard-dismiss]').forEach(function (b) { b.onclick = function () { state.sitePanel.setupWizard = { active: false }; renderApp(); }; });
      document.querySelectorAll('[data-site-wizard-complete]').forEach(function (b) { b.onclick = function () { state.sitePanel.setupWizard = { active: false }; renderApp(); toast('Site yapısı hazır.'); }; });
      document.querySelectorAll('[data-site-wizard-open]').forEach(function (b) { b.onclick = function () {
        var sp = state.sitePanel;
        var bs = sp.buildings || [];
        sp.setupWizard = { active: true, step: bs.length ? 2 : 1, buildingId: bs[0] ? bs[0].building_id : null, createdCount: 0 };
        renderApp();
      }; });
      var siteUnitsForm = document.getElementById('site-units-form');
      if (siteUnitsForm) siteUnitsForm.onsubmit = function (e) { e.preventDefault(); addSiteUnits(); };
      function syncUnitRangeHint() {
        var start = document.getElementById('site-unit-start'), count = document.getElementById('site-unit-count'), hint = document.getElementById('site-unit-range-hint');
        if (!start || !count || !hint) return;
        var a = Math.max(1, parseInt(start.value, 10) || 1);
        var b = Math.max(1, parseInt(count.value, 10) || 1);
        hint.textContent = a + '–' + (a + b - 1) + ' arası ' + b + ' daire oluşturulacak. Kat bilgisi tüm bu dairelere uygulanır.';
      }
      var unitStartInput = document.getElementById('site-unit-start');
      var unitCountInput = document.getElementById('site-unit-count');
      if (unitStartInput) unitStartInput.oninput = syncUnitRangeHint;
      if (unitCountInput) unitCountInput.oninput = syncUnitRangeHint;
      syncUnitRangeHint();
      document.querySelectorAll('[data-unit-assign]').forEach(function (s) {
        s.onchange = function () { assignSiteUnit(s.dataset.unitAssign, s.value); };
      });
      document.querySelectorAll('[data-unit-edit]').forEach(function (b) { b.onclick = function () { openSiteUnitEditor(b.dataset.unitEdit); }; });
      document.querySelectorAll('[data-unit-delete]').forEach(function (b) { b.onclick = function () { deleteSiteUnit(b.dataset.unitDelete); }; });
      var siteNoticeForm = document.getElementById('site-unit-notice-form');
      if (siteNoticeForm) siteNoticeForm.onsubmit = function (e) { e.preventDefault(); sendSiteUnitNotice(); };
      var noticeTarget = document.getElementById('site-notice-target');
      if (noticeTarget) {
        noticeTarget.onchange = function () {
          var buildingWrap = document.getElementById('site-notice-building-wrap');
          var unitWrap = document.getElementById('site-notice-unit-wrap');
          if (buildingWrap) buildingWrap.style.display = noticeTarget.value === 'building' ? '' : 'none';
          if (unitWrap) unitWrap.style.display = noticeTarget.value === 'unit' ? '' : 'none';
        };
      }
      var duesForm = document.getElementById('site-dues-form');
      if (duesForm) duesForm.onsubmit = function (e) { e.preventDefault(); generateSiteDues(); };
      document.querySelectorAll('[data-due-paid]').forEach(function (b) { b.onclick = function () { markSiteDuePaid(b.dataset.duePaid); }; });
      document.querySelectorAll('[data-dues-remind]').forEach(function (b) { b.onclick = remindSiteDues; });
      var requestForm = document.getElementById('site-request-form');
      if (requestForm) requestForm.onsubmit = function (e) { e.preventDefault(); addSiteRequest(); };
      document.querySelectorAll('[data-request-update]').forEach(function (b) { b.onclick = function () { updateSiteRequest(b.dataset.requestUpdate); }; });
      var studentForm = document.getElementById('veli-student-form');
      if (studentForm) studentForm.onsubmit = function (e) { e.preventDefault(); addVeliStudent(); };
      document.querySelectorAll('[data-student-delete]').forEach(function (b) { b.onclick = function () { deleteVeliStudent(b.dataset.studentDelete); }; });
      var formCreate = document.getElementById('veli-form-create');
      if (formCreate) formCreate.onsubmit = function (e) { e.preventDefault(); addVeliForm(); };
      document.querySelectorAll('[data-form-respond]').forEach(function (b) { b.onclick = function () { respondVeliForm(b.dataset.formRespond, b.dataset.formStudent, b.dataset.formAnswer); }; });
      var annualPrint = document.getElementById('site-annual-print');
      if (annualPrint) annualPrint.onclick = function () { window.print(); };
      var ledgerForm = document.getElementById('site-ledger-form');
      if (ledgerForm) ledgerForm.onsubmit = async function (e) {
        e.preventDefault();
        var editing = state.sitePanel.editLedger;
        var payload = {
          p_kind: document.getElementById('site-ledger-kind').value,
          p_title: document.getElementById('site-ledger-title').value,
          p_amount: Number(document.getElementById('site-ledger-amount').value),
          p_date: document.getElementById('site-ledger-date').value || null,
          p_note: document.getElementById('site-ledger-note').value
        };
        if (editing) payload.p_id = editing.id; else payload.p_group_id = state.sitePanel.groupId;
        try {
          await api(editing ? '/rest/v1/rpc/site_update_ledger' : '/rest/v1/rpc/site_add_ledger', { method: 'POST', body: JSON.stringify(payload) });
          state.sitePanel.editLedger = null;
          toast(editing ? 'Kasa kaydı güncellendi.' : 'Kasa kaydı eklendi.');
          await loadSitePanel();
        } catch (err) { toast(err.message || 'Kasa kaydı kaydedilemedi.'); }
      };
      document.querySelectorAll('[data-ledger-edit]').forEach(function (b) {
        b.onclick = function () {
          var row = (state.sitePanel.ledger || []).filter(function (x) { return x.id === b.dataset.ledgerEdit; })[0];
          if (!row) return;
          state.sitePanel.editLedger = row;
          renderApp();
        };
      });
      document.querySelectorAll('[data-ledger-cancel]').forEach(function (b) {
        b.onclick = function () { state.sitePanel.editLedger = null; renderApp(); };
      });
      document.querySelectorAll('[data-ledger-delete]').forEach(function (b) {
        b.onclick = async function () {
          var sure = await siteConfirm({
            title: 'Kasa kaydını sil?',
            text: 'Bu kasa hareketi kalıcı olarak silinecek. Kasa bakiyesi buna göre güncellenecek.',
            confirmLabel: 'Kaydı sil',
            cancelLabel: 'Vazgeç',
            danger: true
          });
          if (!sure) return;
          try {
            await api('/rest/v1/rpc/site_delete_ledger', { method: 'POST', body: JSON.stringify({ p_id: b.dataset.ledgerDelete }) });
            if (state.sitePanel.editLedger && state.sitePanel.editLedger.id === b.dataset.ledgerDelete) state.sitePanel.editLedger = null;
            toast('Kasa kaydı silindi.');
            await loadSitePanel();
          } catch (err) { toast(err.message || 'Kasa kaydı silinemedi.'); }
        };
      });
      var pollForm = document.getElementById('site-poll-form');
      if (pollForm) pollForm.onsubmit = async function (e) {
        e.preventDefault();
        var options = document.getElementById('site-poll-options').value.split('\n').map(function (x) { return x.trim(); }).filter(Boolean);
        if (document.getElementById('site-poll-custom') && document.getElementById('site-poll-custom').checked) options.push('');
        try {
          await api('/rest/v1/rpc/site_add_poll', { method: 'POST', body: JSON.stringify({ p_group_id: state.sitePanel.groupId, p_question: document.getElementById('site-poll-question').value, p_options: options }) });
          toast('Anket açıldı.');
          await loadSitePanel();
        } catch (err) { toast(err.message || 'Anket açılamadı.'); }
      };
      document.querySelectorAll('[data-site-vote-poll]').forEach(function (b) {
        b.onclick = async function () {
          try {
            await api('/rest/v1/rpc/site_vote_poll', { method: 'POST', body: JSON.stringify({ p_poll_id: b.dataset.siteVotePoll, p_option: Number(b.dataset.siteVoteOption), p_custom_text: null }) });
            await loadSitePanel();
          } catch (err) { toast(err.message || 'Oy verilemedi.'); }
        };
      });
      document.querySelectorAll('[data-site-vote-custom-poll]').forEach(function (b) {
        b.onclick = async function () {
          var input = document.getElementById('site-custom-answer-' + b.dataset.siteVoteCustomPoll);
          var text = input ? input.value.trim() : '';
          if (!text) { toast('Yazılı cevabını yaz.'); return; }
          try {
            await api('/rest/v1/rpc/site_vote_poll', { method: 'POST', body: JSON.stringify({ p_poll_id: b.dataset.siteVoteCustomPoll, p_option: Number(b.dataset.siteVoteCustomOption), p_custom_text: text }) });
            await loadSitePanel();
          } catch (err) { toast(err.message || 'Oy verilemedi.'); }
        };
      });
      document.querySelectorAll('[data-site-close-poll]').forEach(function (b) {
        b.onclick = async function () {
          try {
            await api('/rest/v1/rpc/site_close_poll', { method: 'POST', body: JSON.stringify({ p_poll_id: b.dataset.siteClosePoll }) });
            await loadSitePanel();
          } catch (err) { toast(err.message || 'Anket kapatılamadı.'); }
        };
      });
      document.querySelectorAll('[data-site-delete-poll]').forEach(function (b) {
        b.onclick = async function () {
          var sure = await siteConfirm({
            title: 'Anketi sil?',
            text: 'Anket ve verilen oylar kalıcı olarak silinecek. Bu işlem geri alınamaz.',
            confirmLabel: 'Anketi sil',
            cancelLabel: 'Vazgeç',
            danger: true
          });
          if (!sure) return;
          try {
            await api('/rest/v1/rpc/site_delete_poll', { method: 'POST', body: JSON.stringify({ p_poll_id: b.dataset.siteDeletePoll }) });
            toast('Anket silindi.');
            await loadSitePanel();
          } catch (err) { toast(err.message || 'Anket silinemedi.'); }
        };
      });
      document.querySelectorAll('[data-feedback-publish]').forEach(function (b) {
        b.onclick = async function () {
          var publishing = b.dataset.feedbackPublished !== '1';
          if (!publishing) {
            var sure = await siteConfirm({ title: 'Yayından kaldır?', text: 'Bu kayıt grup üyelerinin göremeyeceği şekilde gizlenecek.', confirmLabel: 'Yayından kaldır', cancelLabel: 'Vazgeç', danger: true });
            if (!sure) return;
          }
          try {
            await api('/rest/v1/rpc/site_publish_feedback', { method: 'POST', body: JSON.stringify({ p_feedback_id: b.dataset.feedbackPublish, p_publish: publishing }) });
            toast(publishing ? 'Kayıt gruba yayınlandı.' : 'Kayıt yayından kaldırıldı.');
            await loadSitePanel();
          } catch (err) { toast(err.message || 'İşlem yapılamadı.'); }
        };
      });
      var feedbackForm = document.getElementById('site-feedback-form');
      if (feedbackForm) feedbackForm.onsubmit = async function (e) {
        e.preventDefault();
        try {
          await api('/rest/v1/rpc/site_add_feedback', { method: 'POST', body: JSON.stringify({ p_group_id: state.sitePanel.groupId, p_kind: document.getElementById('site-feedback-kind').value, p_title: document.getElementById('site-feedback-title').value, p_body: document.getElementById('site-feedback-body').value }) });
          toast('Gönderin ' + (state.sitePanel.group && state.sitePanel.group.kind === 'veli' ? 'öğretmene' : 'site yönetimine') + ' iletildi.');
          await loadSitePanel();
        } catch (err) { toast(err.message || 'Gönderilemedi.'); }
      };
      document.querySelectorAll('[data-feedback-status]').forEach(function (s) {
        s.onchange = async function () {
          try {
            await api('/rest/v1/rpc/site_set_feedback_status', { method: 'POST', body: JSON.stringify({ p_feedback_id: s.dataset.feedbackStatus, p_status: s.value }) });
            toast('Durum güncellendi.');
          } catch (err) { toast(err.message || 'Durum güncellenemedi.'); }
        };
      });
      document.querySelectorAll('[data-feedback-delete]').forEach(function (b) {
        b.onclick = async function () {
          var sure = await siteConfirm({ title: 'Kaydı sil?', text: 'Bu öneri/şikâyet kaydı gruptan tamamen kaldırılacak. Bu işlem geri alınamaz.', confirmLabel: 'Sil', cancelLabel: 'Vazgeç', danger: true });
          if (!sure) return;
          try {
            await api('/rest/v1/rpc/site_delete_feedback', { method: 'POST', body: JSON.stringify({ p_feedback_id: b.dataset.feedbackDelete }) });
            toast('Kayıt silindi.');
            await loadSitePanel();
          } catch (err) { toast(err.message || 'Kayıt silinemedi.'); }
        };
      });
      document.querySelectorAll('[data-event-edit]').forEach(function (b) {
        b.onclick = function () { state.sitePanel.editEvent = b.dataset.eventEdit; renderApp(); };
      });
      document.querySelectorAll('[data-event-edit-cancel]').forEach(function (b) {
        b.onclick = function () { state.sitePanel.editEvent = null; renderApp(); };
      });
      document.querySelectorAll('[data-event-edit-form]').forEach(function (f) {
        f.onsubmit = async function (e) {
          e.preventDefault();
          var v = function (n) { var el = f.elements[n]; return el ? el.value : null; };
          var d = v('date');
          try {
            await api('/rest/v1/rpc/group_event_update', { method: 'POST', body: JSON.stringify({ p_event_id: f.dataset.eventEditForm, p_title: v('title'), p_description: v('desc') || '', p_starts_at: d ? new Date(d).toISOString() : null, p_place: v('place') || '', p_kind: v('kind') }) });
            state.sitePanel.editEvent = null;
            toast('Güncellendi.');
            await loadSitePanel();
          } catch (err) { toast(err.message || 'Güncellenemedi.'); }
        };
      });
      document.querySelectorAll('[data-event-del]').forEach(function (b) {
        b.onclick = async function () {
          var isDec = b.dataset.eventKind === 'decision';
          var sure = await siteConfirm({ title: isDec ? 'Karar silinsin mi?' : 'Duyuru silinsin mi?', text: isDec ? 'Bu karar kaydı kalıcı olarak silinir.' : 'Duyuru, bağlı kararlar ve katılım yanıtları kalıcı olarak silinir.', confirmLabel: 'Sil', cancelLabel: 'Vazgeç' });
          if (!sure) return;
          try {
            await api('/rest/v1/rpc/group_event_delete', { method: 'POST', body: JSON.stringify({ p_event_id: b.dataset.eventDel }) });
            toast('Silindi.');
            await loadSitePanel();
          } catch (err) { toast(err.message || 'Silinemedi.'); }
        };
      });
      ops.bind(state.sitePanel);
      var eventForm = document.getElementById('site-event-form');
      if (eventForm) eventForm.onsubmit = async function (e) {
        e.preventDefault();
        var dateVal = document.getElementById('site-event-date').value;
        try {
          await api('/rest/v1/rpc/site_add_event', { method: 'POST', body: JSON.stringify({ p_group_id: state.sitePanel.groupId, p_kind: document.getElementById('site-event-kind').value, p_title: document.getElementById('site-event-title').value, p_description: document.getElementById('site-event-desc').value, p_starts_at: dateVal ? new Date(dateVal).toISOString() : null, p_place: document.getElementById('site-event-place').value }) });
          toast('Duyuru yayınlandı.');
          await loadSitePanel();
        } catch (err) { toast(err.message || 'Duyuru yayınlanamadı.'); }
      };
      var siteChatForm = document.getElementById('site-chat-form');
      if (siteChatForm) siteChatForm.onsubmit = function (e) { e.preventDefault(); sendSiteChatMessage(); };
      document.querySelectorAll('[data-site-chat-refresh]').forEach(function (b) { b.onclick = function () { loadSiteChat(); }; });
      var siteChatThread = document.getElementById('site-chat-thread');
      if (siteChatThread) siteChatThread.scrollTop = siteChatThread.scrollHeight;
      if (finance) finance.bind(state.sitePanel);
      var decisionForm = document.getElementById('site-decision-form');
      if (decisionForm) decisionForm.onsubmit = async function (e) {
        e.preventDefault();
        try {
          await api('/rest/v1/rpc/site_add_decision', { method: 'POST', body: JSON.stringify({
            p_group_id: state.sitePanel.groupId,
            p_meeting_id: document.getElementById('site-decision-meeting').value,
            p_title: document.getElementById('site-decision-title').value,
            p_description: document.getElementById('site-decision-desc').value
          }) });
          toast('Toplantı kararı eklendi.');
          await loadSitePanel();
        } catch (err) { toast(err.message || 'Karar eklenemedi.'); }
      };
    }

    return { openGroupSitePanel: openGroupSitePanel, renderGroupSite: renderGroupSite, bindGroupSite: bindGroupSite, openStaffPanel: openStaffPanel, openBizStaffPanel: openBizStaffPanel };
  };
})();
