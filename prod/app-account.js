/* Mahallemiz — hesap özet kartı (üzerine gelince) ve hesap profil sayfası (sakin / işletme / kurum) */
(function () {
  'use strict';
  window.MHMods = window.MHMods || {};
  window.MHMods.account = function (ctx) {
    var state = ctx.state, esc = ctx.esc, icon = ctx.icon, api = ctx.api, toast = ctx.toast;

    var CAT = { sohbet: 'Sohbet', duyuru: 'Duyuru', etkinlik: 'Etkinlik', yardim: 'Yardım', kayip: 'Kayıp', anket: 'Anket', soru: 'Soru' };
    var cache = {};
    var CACHE_MS = 60000;

    function ctxIds() {
      var biz = ctx.currentBusinessAccount && ctx.currentBusinessAccount();
      var inst = ctx.activeInstitutionAccount && ctx.activeInstitutionAccount();
      return { biz: biz ? biz.id : null, inst: inst ? inst.id : null };
    }
    function viewingAsResident() { var c = ctxIds(); return !c.biz && !c.inst; }

    async function fetchCard(kind, id, full) {
      var c = ctxIds();
      var key = kind + ':' + id + ':' + (c.biz || '') + ':' + (c.inst || '');
      if (!full && cache[key] && Date.now() - cache[key].t < CACHE_MS) return cache[key].d;
      var d = await api('/rest/v1/rpc/account_card', { method: 'POST', body: JSON.stringify({ p_kind: kind, p_id: id, p_full: !!full, p_as_business: c.biz, p_as_institution: c.inst }) });
      cache[key] = { t: Date.now(), d: d };
      return d;
    }
    function dropCache() { cache = {}; }

    /* ---------- yardımcılar ---------- */
    function initialsOf(name) { return ctx.initials ? ctx.initials(name || '?') : String(name || '?').charAt(0); }
    function avatarHtml(d, cls) {
      var inner;
      if (d.kind === 'institution') inner = d.avatar_url ? '<img src="' + esc(d.avatar_url) + '" alt="">' : (d.type === 'belediye' ? '🏛️' : '🏘️');
      else if (d.kind === 'business') inner = d.avatar_url ? '<img src="' + esc(d.avatar_url) + '" alt="">' : '🏪';
      else inner = esc(initialsOf(d.name));
      return '<span class="acct-av ' + (cls || '') + ' acct-av--' + d.kind + '" aria-hidden="true">' + inner + '</span>';
    }
    function badgeHtml(d) {
      if (!d.verified) return '';
      var t = d.kind === 'institution' ? '✓ Resmî' : d.kind === 'business' ? '✓ Onaylı işletme' : '✓ Onaylı sakin';
      return ctx.verifyBadge ? ctx.verifyBadge(t, t.replace('✓ ', '')) : '<span class="acct-badge">' + esc(t) + '</span>';
    }
    function kindLabel(d) {
      if (d.kind === 'institution') return d.type === 'belediye' ? 'Belediye' : 'Muhtarlık';
      if (d.kind === 'business') return 'İşletme' + (d.type ? ' · ' + d.type : '');
      return 'Sakin';
    }
    function placeLine(d) {
      if (d.kind === 'institution') return [d.belde, d.ilce, d.il].filter(Boolean).join(', ');
      if (d.kind === 'business') return [d.hood_name ? d.hood_name + ' Mah.' : '', d.ilce].filter(Boolean).join(', ');
      return d.hood_name ? d.hood_name + ' Mahallesi' : '';
    }
    function monthYear(ym) {
      if (!ym) return '';
      var p = String(ym).split('-');
      var dt = new Date(Number(p[0]), Number(p[1]) - 1, 1);
      return isNaN(dt.getTime()) ? '' : dt.toLocaleDateString('tr-TR', { month: 'long', year: 'numeric' });
    }
    function restrictedText(reason) {
      if (reason === 'kimse') return 'Bu sakin profilini gizli tutuyor.';
      if (reason === 'isletme') return 'Bu sakin profilini işletme hesaplarına kapatmış.';
      return 'Bu sakin profilini yalnızca kendi mahallesindeki komşulara açıyor.';
    }
    function safeUrl(u) {
      var s = String(u || '').trim();
      if (!s) return '';
      if (!/^https?:\/\//i.test(s)) s = 'https://' + s;
      try { var x = new URL(s); return (x.protocol === 'https:' || x.protocol === 'http:') ? x.toString() : ''; } catch (e) { return ''; }
    }
    function timeAgo(v) { return ctx.timeAgo ? ctx.timeAgo(v) : ''; }

    /* ---------- özet kart (masaüstünde üzerine gelince) ---------- */
    var hoverTimer = null, hideTimer = null, popEl = null, popFor = null;
    var canHover = window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches;

    function cardInner(d) {
      if (!d || d.error) return '<div class="acct-pop-empty">Hesap bulunamadı.</div>';
      var lines = [];
      var place = placeLine(d);
      if (d.kind === 'resident' && d.restricted) {
        lines.push('<p class="acct-pop-note">' + icon('lock', 13) + ' ' + esc(restrictedText(d.restricted_reason)) + '</p>');
      } else {
        if (place) lines.push('<p class="acct-pop-line">' + icon('pin', 13) + ' ' + esc(place) + '</p>');
        if (d.kind === 'business' && d.description) lines.push('<p class="acct-pop-desc">' + esc(String(d.description).slice(0, 140)) + '</p>');
        if (d.kind === 'business' && d.hours) lines.push('<p class="acct-pop-line">' + icon('clock', 13) + ' ' + esc(String(d.hours).slice(0, 80)) + '</p>');
        if (d.kind === 'institution' && d.phone) lines.push('<p class="acct-pop-line">' + icon('phone', 13) + ' ' + esc(d.phone) + '</p>');
        if (d.kind === 'resident') {
          var meta = [];
          if (d.joined) meta.push(monthYear(d.joined) + "'den beri üye");
          if (d.post_count) meta.push(d.post_count + ' paylaşım');
          if (meta.length) lines.push('<p class="acct-pop-line">' + esc(meta.join(' · ')) + '</p>');
          if (d.common_groups && d.common_groups.length) lines.push('<p class="acct-pop-line">' + icon('users', 13) + ' Ortak grup: ' + esc(d.common_groups.slice(0, 2).join(', ')) + (d.common_groups.length > 2 ? ' +' + (d.common_groups.length - 2) : '') + '</p>');
        }
      }
      return '<div class="acct-pop-head">' + avatarHtml(d, 'md') + '<div><b>' + esc(d.name) + '</b> ' + badgeHtml(d) + '<small>' + esc(kindLabel(d)) + '</small></div></div>' +
        lines.join('') +
        '<button type="button" class="prod-btn sm ghost acct-pop-open" data-acct="' + esc(d.kind + ':' + d.id) + '">Profili gör</button>';
    }

    function ensurePop() {
      if (popEl && document.body.contains(popEl)) return popEl;
      popEl = document.createElement('div');
      popEl.className = 'acct-pop';
      popEl.setAttribute('role', 'dialog');
      popEl.hidden = true;
      popEl.addEventListener('mouseenter', function () { clearTimeout(hideTimer); });
      popEl.addEventListener('mouseleave', scheduleHide);
      document.body.appendChild(popEl);
      return popEl;
    }
    function placePop(anchor) {
      var r = anchor.getBoundingClientRect();
      var w = 300;
      var left = Math.min(Math.max(12, r.left), window.innerWidth - w - 12);
      var below = r.bottom + 8;
      var top = below + 220 > window.innerHeight ? Math.max(12, r.top - 8 - popEl.offsetHeight) : below;
      popEl.style.left = (left + window.scrollX) + 'px';
      popEl.style.top = (top + window.scrollY) + 'px';
    }
    function scheduleHide() {
      clearTimeout(hideTimer);
      hideTimer = setTimeout(function () { if (popEl) popEl.hidden = true; popFor = null; }, 220);
    }
    async function showPop(anchor) {
      var spec = String(anchor.dataset.acct || '').split(':');
      if (spec.length !== 2) return;
      var pop = ensurePop();
      popFor = anchor;
      pop.innerHTML = '<div class="acct-pop-empty">Yükleniyor…</div>';
      pop.hidden = false;
      placePop(anchor);
      try {
        var d = await fetchCard(spec[0], spec[1], false);
        if (popFor !== anchor) return;
        pop.innerHTML = cardInner(d);
        placePop(anchor);
      } catch (e) {
        if (popFor === anchor) pop.innerHTML = '<div class="acct-pop-empty">' + esc(e.message || 'Bilgi alınamadı.') + '</div>';
      }
    }
    if (canHover) {
      document.addEventListener('mouseover', function (e) {
        var a = e.target.closest && e.target.closest('[data-acct]');
        if (!a || a.classList.contains('acct-pop-open') || (popEl && popEl.contains(a))) return;
        if (a === popFor) { clearTimeout(hideTimer); return; }
        clearTimeout(hoverTimer); clearTimeout(hideTimer);
        hoverTimer = setTimeout(function () { showPop(a); }, 450);
      });
      document.addEventListener('mouseout', function (e) {
        var a = e.target.closest && e.target.closest('[data-acct]');
        if (!a || (popEl && popEl.contains(a))) return;
        if (e.relatedTarget && a.contains(e.relatedTarget)) return;
        clearTimeout(hoverTimer);
        if (popFor) scheduleHide();
      });
      window.addEventListener('scroll', function () { if (popEl && !popEl.hidden) { popEl.hidden = true; popFor = null; } }, { passive: true });
    }

    /* ---------- profil sayfası ---------- */
    async function open(kind, id) {
      if (!kind || !id) return;
      if (popEl) popEl.hidden = true;
      state.tabMenu = null;
      var back = state.view === 'account' && state.account ? state.account.returnView : state.view;
      state.account = { kind: kind, id: id, data: null, loading: true, error: '', returnView: back || 'feed', returnScroll: window.scrollY };
      state.view = 'account';
      ctx.renderApp();
      window.scrollTo(0, 0);
      try {
        state.account.data = await fetchCard(kind, id, true);
      } catch (e) {
        state.account.error = e.message || 'Profil yüklenemedi.';
      } finally {
        state.account.loading = false;
        if (state.view === 'account') ctx.renderApp();
      }
    }
    async function reload() {
      var a = state.account;
      if (!a) return;
      dropCache();
      try { a.data = await fetchCard(a.kind, a.id, true); } catch (e) {}
      if (state.view === 'account') ctx.renderApp();
    }
    function goBack() {
      var a = state.account || {};
      var y = a.returnScroll || 0;
      ctx.go(a.returnView || 'feed');
      requestAnimationFrame(function () { window.scrollTo(0, y); });
    }

    function postsHtml(d) {
      var posts = d.posts || [];
      var title = d.kind === 'resident' ? 'Paylaşımları' : 'Son paylaşımlar';
      if (!posts.length) return '<section class="prod-card acct-section"><h3>' + title + '</h3><p class="acct-muted">Görüntülenebilecek paylaşım yok.</p></section>';
      return '<section class="prod-card acct-section"><h3>' + title + '</h3><div class="acct-posts">' + posts.map(function (p) {
        var cat = CAT[p.category] || p.category || 'Sohbet';
        var ev = p.event_at ? '<p class="acct-post-ev">' + icon('calendar', 13) + ' ' + esc(new Date(p.event_at).toLocaleString('tr-TR', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })) + (p.event_place ? ' · ' + esc(p.event_place) : '') + '</p>' : '';
        return '<article class="acct-post"><div class="acct-post-top"><span class="prod-post-cat prod-post-cat--' + esc(p.category || 'sohbet') + '">' + esc(cat) + '</span>' +
          (p.official_alert ? '<span class="acct-alert">Resmî uyarı</span>' : '') +
          '<time datetime="' + esc(p.created_at || '') + '">' + esc(timeAgo(p.created_at)) + '</time>' + (p.hood_name ? '<small>' + esc(p.hood_name) + '</small>' : '') + '</div>' +
          '<p class="acct-post-body">' + esc(String(p.body || '').slice(0, 500)) + (String(p.body || '').length > 500 ? '…' : '') + '</p>' + ev +
          (Number(p.comment_count) ? '<small class="acct-muted">' + Number(p.comment_count) + ' yorum</small>' : '') + '</article>';
      }).join('') + '</div></section>';
    }

    function infoRows(rows) {
      rows = rows.filter(function (r) { return r && r[1]; });
      if (!rows.length) return '';
      return '<section class="prod-card acct-section"><h3>Bilgiler</h3><dl class="acct-info">' + rows.map(function (r) {
        return '<dt>' + esc(r[0]) + '</dt><dd>' + r[1] + '</dd>';
      }).join('') + '</dl></section>';
    }

    function actionsHtml(d) {
      var b = [];
      var resident = viewingAsResident();
      if (d.kind === 'resident') {
        if (d.is_self) {
          b.push('<button type="button" class="prod-btn sm" data-open-settings="1">' + icon('gear', 14) + ' Gizlilik ayarlarım</button>');
        } else {
          if (window.MHDM && !resident) { if (d.org_dm_reason) b.push('<span class="acct-muted acct-dm-note">' + esc(d.org_dm_reason) + '</span>'); else b.push('<button type="button" class="prod-btn sm" data-dm-start="resident:' + esc(d.id) + '">' + icon('message', 14) + ' Mesaj gönder</button>'); }
          if (resident) b.push(d.blocked ? '<button type="button" class="prod-btn sm ghost" data-acct-unblock="' + esc(d.id) + '">Engeli kaldır</button>' : '<button type="button" class="prod-btn sm ghost" data-acct-block="' + esc(d.id) + '">Engelle</button>');
          else if (ctxIds().biz) b.push(d.biz_blocked
            ? '<button type="button" class="prod-btn sm ghost" data-acct-resblock="0:' + esc(d.id) + '">Engeli kaldır</button>'
            : '<button type="button" class="prod-btn sm ghost" data-acct-resblock="1:' + esc(d.id) + '">Sakini engelle</button>');
          b.push('<button type="button" class="prod-btn sm ghost" data-acct-report="profile:' + esc(d.id) + '">Şikâyet et</button>');
        }
      } else if (d.kind === 'business') {
        if (window.MHDM && resident && !d.can_manage) b.push('<button type="button" class="prod-btn sm" data-dm-start="business:' + esc(d.id) + '">' + icon('message', 14) + ' Mesaj gönder</button>');
        if (d.site_slug) b.push('<a class="prod-btn sm ghost" href="https://' + encodeURIComponent(d.site_slug) + '.mahallemiz.net/" target="_blank" rel="noopener">' + icon('arrow', 14) + ' Web sayfası</a>');
        if (resident && !d.can_manage) {
          b.push('<button type="button" class="prod-btn sm ghost" data-acct-bizblock="' + esc(d.id) + '">' + (d.block ? 'Engel ayarları' : 'Engelle') + '</button>');
          b.push('<button type="button" class="prod-btn sm ghost" data-acct-report="business:' + esc(d.id) + '">Şikâyet et</button>');
        }
      } else if (d.kind === 'institution') {
        if (window.MHDM && resident && !d.can_manage) b.push('<button type="button" class="prod-btn sm" data-dm-start="institution:' + esc(d.id) + '">' + icon('message', 14) + ' Mesaj gönder</button>');
        if (resident) b.push('<button type="button" class="prod-btn sm ghost" data-view="talep">' + icon('message', 14) + ' Talep oluştur</button>');
        if (d.can_manage && ctxIds().inst === d.id) b.push('<button type="button" class="prod-btn sm ghost" data-acct-manage="' + esc(d.id) + '">' + icon('gear', 14) + ' Kurumu yönet</button>');
      }
      return b.length ? '<div class="acct-actions">' + b.join('') + '</div>' : '';
    }

    function render() {
      var a = state.account || {};
      var head = '<div class="acct-topbar"><button type="button" class="prod-back" data-nav-back="1" data-acct-back="1"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg><span>Geri</span></button></div>';
      if (a.loading) return head + '<section class="prod-card"><div class="prod-empty">Profil yükleniyor…</div></section>';
      if (a.error) return head + '<p class="prod-error">' + esc(a.error) + '</p>';
      var d = a.data;
      if (!d || d.error) return head + '<section class="prod-card"><div class="prod-empty"><b>Hesap bulunamadı</b>Bu hesap kapatılmış ya da artık yayında değil.</div></section>';

      var sub = [kindLabel(d)];
      var place = placeLine(d);
      if (place && !(d.kind === 'resident' && d.restricted)) sub.push(place);
      var hero = '<section class="prod-card acct-hero acct-hero--' + d.kind + '">' + avatarHtml(d, 'lg') +
        '<div class="acct-hero-main"><h1>' + esc(d.name) + '</h1>' + badgeHtml(d) + '<p>' + esc(sub.join(' · ')) + '</p></div>' + actionsHtml(d) + '</section>';

      if (d.kind === 'resident') {
        if (d.restricted) return head + hero + '<section class="prod-card acct-section acct-locked">' + icon('lock', 18) + '<p>' + esc(restrictedText(d.restricted_reason)) + '</p></section>';
        var facts = [];
        if (d.joined) facts.push('<span><b>' + esc(monthYear(d.joined)) + '</b>katılım</span>');
        facts.push('<span><b>' + (Number(d.post_count) || 0) + '</b>paylaşım</span>');
        if (d.common_groups && d.common_groups.length) facts.push('<span><b>' + d.common_groups.length + '</b>ortak grup</span>');
        var groups = d.common_groups && d.common_groups.length
          ? '<section class="prod-card acct-section"><h3>Ortak gruplarınız</h3><div class="acct-chips">' + d.common_groups.map(function (g) { return '<span class="acct-chip">' + icon('users', 12) + ' ' + esc(g) + '</span>'; }).join('') + '</div></section>' : '';
        var selfNote = d.is_self ? '<p class="acct-selfnote">Komşuların profilini bu şekilde görür. Görünürlüğü Profil → Profil gizliliği bölümünden değiştirebilirsin.</p>' : '';
        return head + hero + selfNote + '<div class="acct-facts">' + facts.join('') + '</div>' + groups + postsHtml(d);
      }
      if (d.kind === 'business') {
        var site = d.site_slug ? '<a href="https://' + encodeURIComponent(d.site_slug) + '.mahallemiz.net/" target="_blank" rel="noopener">İşletmenin web sayfası</a>' : '';
        var blockNote = d.block ? '<p class="acct-selfnote">Bu işletme için: ' + [d.block.block_messages ? 'mesajlar engelli' : '', d.block.hide_posts ? 'paylaşımlar gizli' : ''].filter(Boolean).join(', ') + '.</p>' : '';
        return head + hero + blockNote +
          (d.description ? '<section class="prod-card acct-section"><h3>Hakkında</h3><p>' + esc(d.description) + '</p></section>' : '') +
          infoRows([
            ['Adres', d.address ? esc(d.address) : ''],
            ['Çalışma saatleri', d.hours ? esc(d.hours) : ''],
            ['Telefon', d.phone ? '<a href="tel:' + esc(String(d.phone).replace(/[^0-9+]/g, '')) + '">' + esc(d.phone) + '</a>' : ''],
            ['Web', site]
          ]) + postsHtml(d);
      }
      var web = safeUrl(d.website);
      var talepNote = viewingAsResident() ? '<p class="acct-selfnote">Arıza, şikâyet ve resmî başvurular için <button type="button" class="prod-linkbtn" data-view="talep">Talep oluştur</button>. Talepler kayıt altına alınır ve takip edilir.</p>' : '';
      return head + hero + talepNote + infoRows([
        ['Telefon', d.phone ? '<a href="tel:' + esc(String(d.phone).replace(/[^0-9+]/g, '')) + '">' + esc(d.phone) + '</a>' : ''],
        ['E-posta', d.email ? '<a href="mailto:' + esc(d.email) + '">' + esc(d.email) + '</a>' : ''],
        ['Web', web ? '<a href="' + esc(web) + '" target="_blank" rel="noopener">' + esc(String(d.website).replace(/^https?:\/\//i, '')) + '</a>' : ''],
        ['Adres', d.address ? esc(d.address) : '']
      ]) + postsHtml(d);
    }

    /* ---------- işletme engelleme penceresi ---------- */
    function openBizBlock(bizId) {
      var d = (state.account && state.account.data && state.account.data.id === bizId) ? state.account.data : null;
      var cur = (d && d.block) || { block_messages: true, hide_posts: false };
      var wrap = document.createElement('div');
      wrap.className = 'prod-modal-backdrop';
      wrap.innerHTML = '<section class="prod-modal acct-modal" role="dialog" aria-modal="true" aria-labelledby="acct-bb-t">' +
        '<h2 id="acct-bb-t">' + esc(d ? d.name : 'İşletme') + ' için engelleme</h2>' +
        '<label class="acct-check"><input type="checkbox" id="acct-bb-msg"' + (cur.block_messages ? ' checked' : '') + '><span><b>Mesajlarını engelle</b><small>Bu işletme sana mesaj gönderemez.</small></span></label>' +
        '<label class="acct-check"><input type="checkbox" id="acct-bb-posts"' + (cur.hide_posts ? ' checked' : '') + '><span><b>Paylaşımlarını gizle</b><small>Bu işletmenin paylaşımları akışında görünmez.</small></span></label>' +
        '<div class="acct-modal-actions"><button type="button" class="prod-btn ghost" data-bb-cancel="1">Vazgeç</button><button type="button" class="prod-btn" data-bb-save="1">Kaydet</button></div></section>';
      document.body.appendChild(wrap);
      function close() { wrap.remove(); document.removeEventListener('keydown', onKey); }
      function onKey(e) { if (e.key === 'Escape') close(); }
      document.addEventListener('keydown', onKey);
      wrap.addEventListener('click', async function (e) {
        if (e.target === wrap || e.target.closest('[data-bb-cancel]')) { close(); return; }
        var save = e.target.closest('[data-bb-save]');
        if (!save) return;
        save.disabled = true;
        try {
          await api('/rest/v1/rpc/set_business_block', { method: 'POST', body: JSON.stringify({ p_business_id: bizId, p_block_messages: document.getElementById('acct-bb-msg').checked, p_hide_posts: document.getElementById('acct-bb-posts').checked }) });
          close();
          await loadMine();
          toast('Tercihin kaydedildi.');
          reload();
        } catch (err) { save.disabled = false; toast(err.message || 'Kaydedilemedi.'); }
      });
      var first = document.getElementById('acct-bb-msg');
      if (first) first.focus();
    }

    /* ---------- gizlilik ayarları (Profil sayfasında) ---------- */
    async function loadMine() {
      if (!state.session) return;
      try {
        var p = await api('/rest/v1/rpc/my_privacy', { method: 'POST', body: '{}' });
        state.privacy = p || { visibility: 'mahalle', hide_from_businesses: false, block_business_messages: false, business_blocks: [] };
      } catch (e) {
        state.privacy = state.privacy || null;
      }
      var hidden = {};
      ((state.privacy && state.privacy.business_blocks) || []).forEach(function (b) { if (b.hide_posts) hidden[b.business_id] = true; });
      state.hiddenBizIds = hidden;
    }

    function privacyCardHtml() {
      var p = state.privacy;
      if (!p) return '';
      var opt = function (v, t, s) {
        return '<label class="acct-radio"><input type="radio" name="acct-vis" value="' + v + '"' + (p.visibility === v ? ' checked' : '') + '><span><b>' + t + '</b><small>' + s + '</small></span></label>';
      };
      var blocks = (p.business_blocks || []).map(function (b) {
        var what = [b.block_messages ? 'mesaj' : '', b.hide_posts ? 'paylaşım' : ''].filter(Boolean).join(' + ');
        return '<div class="acct-blockrow"><button type="button" class="prod-linkbtn" data-acct="business:' + esc(b.business_id) + '">' + esc(b.name) + '</button><small>' + esc(what) + '</small><button type="button" class="prod-linkbtn" data-acct-bizunblock="' + esc(b.business_id) + '">Kaldır</button></div>';
      }).join('');
      return '<section class="prod-card prod-profile-mini acct-privacy"><h3>Profil gizliliği</h3>' +
        '<p class="acct-muted">Profilinde adın, soyadının baş harfi, mahallen, katılım tarihin ve paylaşımların görünür. E-posta, telefon, adres ve tam soyadın asla görünmez. <a class="prod-linkbtn" href="/legal#mesajlasma">Ayrıntılar</a></p>' +
        '<fieldset><legend>Profilimi kimler görebilir?</legend>' +
          opt('herkes', 'Herkes', 'Giriş yapmış tüm kullanıcılar') +
          opt('mahalle', 'Sadece mahallem', 'Yalnızca aynı mahalledeki komşular') +
          opt('kimse', 'Kimse', 'Yalnızca adın ve onay rozetin görünür') +
        '</fieldset>' +
        '<p class="acct-muted">Belediye ve muhtarlıklar, kendi ilindeki sakinlerin profilini bu ayardan bağımsız görebilir.</p>' +
        '<fieldset><legend>İşletmeler</legend>' +
          '<label class="acct-check"><input type="checkbox" data-privacy-flag="hide_from_businesses"' + (p.hide_from_businesses ? ' checked' : '') + '><span><b>İşletmeler profil detaylarımı görmesin</b></span></label>' +
          '<label class="acct-check"><input type="checkbox" data-privacy-flag="block_business_messages"' + (p.block_business_messages ? ' checked' : '') + '><span><b>İşletmeler bana mesaj göndermesin</b></span></label>' +
        '</fieldset>' +
        (blocks ? '<div class="acct-blocklist"><h4>Engellediğin işletmeler</h4>' + blocks + '</div>' : '') +
      '</section>';
    }

    async function savePrivacy() {
      var vis = document.querySelector('input[name="acct-vis"]:checked');
      var hide = document.querySelector('[data-privacy-flag="hide_from_businesses"]');
      var msg = document.querySelector('[data-privacy-flag="block_business_messages"]');
      if (!vis) return;
      try {
        await api('/rest/v1/rpc/set_my_privacy', { method: 'POST', body: JSON.stringify({ p_visibility: vis.value, p_hide_from_businesses: !!(hide && hide.checked), p_block_business_messages: !!(msg && msg.checked) }) });
        if (state.privacy) { state.privacy.visibility = vis.value; state.privacy.hide_from_businesses = !!(hide && hide.checked); state.privacy.block_business_messages = !!(msg && msg.checked); }
        dropCache();
        toast('Gizlilik ayarın kaydedildi.');
      } catch (e) { toast(e.message || 'Kaydedilemedi.'); }
    }

    document.addEventListener('change', function (e) {
      if (e.target && (e.target.name === 'acct-vis' || (e.target.dataset && e.target.dataset.privacyFlag))) savePrivacy();
    });

    /* ---------- tıklamalar ---------- */
    document.addEventListener('click', async function (e) {
      var el = e.target.closest && e.target.closest('[data-acct], [data-acct-back], [data-acct-block], [data-acct-unblock], [data-acct-report], [data-acct-bizblock], [data-acct-bizunblock], [data-acct-manage], [data-acct-resblock]');
      if (!el) return;
      var ds = el.dataset;
      if (ds.acct) {
        e.preventDefault(); e.stopPropagation();
        var s = ds.acct.split(':');
        if (s.length === 2 && s[1]) open(s[0], s[1]);
        return;
      }
      if (ds.acctBack) { e.preventDefault(); goBack(); return; }
      if (ds.acctManage) { e.preventDefault(); ctx.openInstitutionProfile(ds.acctManage); return; }
      if (ds.acctBlock) {
        e.preventDefault();
        var ok = await ctx.siteConfirm({ title: 'Bu komşuyu engelle?', text: 'Gönderileri ve yorumları sana görünmez. Engeli istediğin zaman kaldırabilirsin.', confirmLabel: 'Engelle', cancelLabel: 'Vazgeç', danger: true });
        if (!ok) return;
        try {
          await api('/rest/v1/user_blocks', { method: 'POST', body: JSON.stringify({ blocker_id: state.session.user_id, blocked_id: ds.acctBlock }) });
          await ctx.loadBlockedUsers(); toast('Komşu engellendi.'); reload();
        } catch (err) { toast(err.message || 'Engellenemedi.'); }
        return;
      }
      if (ds.acctUnblock) {
        e.preventDefault();
        try {
          await api('/rest/v1/user_blocks?blocker_id=eq.' + encodeURIComponent(state.session.user_id) + '&blocked_id=eq.' + encodeURIComponent(ds.acctUnblock), { method: 'DELETE' });
          await ctx.loadBlockedUsers(); toast('Engel kaldırıldı.'); reload();
        } catch (err) { toast(err.message || 'Engel kaldırılamadı.'); }
        return;
      }
      if (ds.acctBizblock) { e.preventDefault(); openBizBlock(ds.acctBizblock); return; }
      if (ds.acctResblock) {
        e.preventDefault();
        var rb = ds.acctResblock.split(':'), bz = ctxIds().biz;
        if (!bz || !rb[1]) return;
        if (rb[0] === '1') {
          var okRb = await ctx.siteConfirm({ title: 'Bu sakini engelle?', text: 'İşletmen bu sakinle mesajlaşamaz. Engeli istediğin zaman kaldırabilirsin.', confirmLabel: 'Engelle', cancelLabel: 'Vazgeç', danger: true });
          if (!okRb) return;
        }
        try {
          await api('/rest/v1/rpc/dm_business_block_resident', { method: 'POST', body: JSON.stringify({ p_business_id: bz, p_profile_id: rb[1], p_block: rb[0] === '1' }) });
          dropCache(); toast(rb[0] === '1' ? 'Sakin engellendi.' : 'Engel kaldırıldı.'); reload();
        } catch (err) { toast(err.message || 'İşlem tamamlanamadı.'); }
        return;
      }
      if (ds.acctBizunblock) {
        e.preventDefault();
        try {
          await api('/rest/v1/rpc/set_business_block', { method: 'POST', body: JSON.stringify({ p_business_id: ds.acctBizunblock, p_block_messages: false, p_hide_posts: false }) });
          await loadMine(); dropCache(); ctx.renderApp(); toast('Engel kaldırıldı.');
        } catch (err) { toast(err.message || 'Engel kaldırılamadı.'); }
        return;
      }
      if (ds.acctReport) {
        e.preventDefault();
        var t = ds.acctReport.split(':');
        var reason = await ctx.sitePrompt({ title: t[0] === 'business' ? 'İşletmeyi şikâyet et' : 'Profili şikâyet et', text: 'Şikâyet nedenini kısaca yaz.', rows: 3, maxLength: 500, required: true, placeholder: 'Örn. sahte hesap, taciz, spam…', confirmLabel: 'Şikâyeti gönder' });
        if (reason === null || reason === undefined) return;
        if (!String(reason).trim()) { toast('Şikâyet nedenini yazmalısın.'); return; }
        try {
          await api('/rest/v1/reports', { method: 'POST', body: JSON.stringify({ reporter_id: state.session.user_id, target_type: t[0], target_id: t[1], reason: String(reason).trim() }) });
          toast('Şikâyetin moderasyona iletildi.');
        } catch (err) { toast(err.message || 'Şikâyet gönderilemedi.'); }
      }
    }, true);

    var api_ = { open: open, render: render, loadMine: loadMine, privacyCardHtml: privacyCardHtml, dropCache: dropCache, fetchCard: fetchCard };
    window.MHAccount = api_;
    return api_;
  };
})();
