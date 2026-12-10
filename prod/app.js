/* Mahallemiz — gerçek Supabase istemcisi (vanilla JS, bağımlılıksız) */
(function () {
  'use strict';

  var CFG = window.MH_CONFIG || {};
  var APP = document.getElementById('app');
  var TOAST = document.getElementById('toast');
  var SESSION_KEY = 'mh.prod.session.v1';

  var unreadPollTimer = null;
  var deviceWatchTimer = null;
  var state = {
    session: null,
    user: null,
    profile: null,
    accountContext: (function () { try { return localStorage.getItem('mh.prod.accountContext') || 'resident'; } catch (e) { return 'resident'; } })(),
    businessContext: (function () { try { return localStorage.getItem('mh.prod.businessContext') || null; } catch (e) { return null; } })(),
    blockedIds: {},
    blockedUsers: [],
    view: 'feed',
    navOpen: 'feed',
    tabMenu: null,
    messageTab: 'messages',
    mobileNotifOpen: false,
    mobileWaOpen: false,
    otherInstitutions: { rows: [], loading: false, error: '' },
    authBusy: false,
    consentChecked: false,
    authMessage: '',
    authError: '',
    onboard: { il: '', ilce: '', q: '', results: [], ils: [], ilceler: [], mode: 'home' },
    feed: { posts: [], loading: false, error: '', comments: {}, editId: null, stats: null, regionStats: [], scope: 'mahalle', switching: false, guestMode: false, viewHoodId: null, baseHoodId: null, contextKey: null, search: '', sort: 'recent', scopeLoading: false, scopeError: '', wide: null, nextCursor: null, hasMore: true, loadingMore: false, loadMoreError: '' },
    instProfile: { loading: false, row: null, error: '', data: null },
    profilePosts: { loading: false, rows: [], comments: [], error: '' },
    profileMode: 'activity',
    profileTab: 'posts',
    businesses: { rows: [], owned: [], loading: false, error: '', panel: null, panelLoading: false, panelError: '', site: null, siteLoading: false, siteError: '' },
    admin: { rows: [], institutions: [], loading: false, error: '' },
    pendingAccount: '',
    writeAccess: null,
  pendingInviteToken: null,
  pendingRef: null,
  inviteInfo: null,
  inviteError: '',
  inviteJoining: false,
    inst: { kind: '', hood: null, loading: false, error: '', done: false, form: { name: '' } },
    verify: { error: '' },
    kurumlar: { rows: [], loading: false, error: '', hood: null },
    mahalle: { hood: null, loading: false, error: '' },
    messages: { loading: false, error: '', conversations: [], chat: null, chatLoading: false, chatError: '' },
    notifications: { items: [], loading: false, error: '', unread: 0, filter: 'all', marking: false },
    events: { items: [], nearby: [], loading: false, error: '', month: null, selectedDate: null },
    widget: { items: [], loading: false, error: '' },
    sitePanel: { groupId: null, group: null, tab: 'kasa', loading: false, error: '', canManage: false, isOwner: false, isTeacher: false, ledger: [], editLedger: null, polls: [], votes: [], feedback: [], events: [], meetings: [], announcements: [], tasks: [], rsvps: [], buildings: [], units: [], unitNotices: [], dues: [], requests: [], students: [], attendanceDate: new Date().toISOString().slice(0, 10), attendance: [], forms: [], formResponses: [] },
    groups: { mine: [], all: [], discover: [], deleted: [], invites: [], requests: [], loading: false, error: '', formOpen: false, detail: null, detailLoading: false, detailError: '', members: [], candidateQuery: '', inviteLink: null, inviteLoading: false },
  };

  function exitSiteFullscreen() {
    try {
      document.body.classList.remove('site-admin-fs');
      delete document.body.dataset.siteFsFallback;
      if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen();
    } catch (x) {}
  }
  document.addEventListener('click', function (e) {
    var nb = e.target && e.target.closest && e.target.closest('[data-nav-back]');
    if (!nb) return;
    exitSiteFullscreen();
    if (!window.MHNav || !window.MHNav.canBack()) return;
    e.preventDefault(); e.stopImmediatePropagation();
    try { history.back(); } catch (x) {}
  }, true);

  var NAV_TREE = [
    { id: 'feed', label: 'Akış', icon: 'home', view: 'feed' },
    { id: 'mahalle', label: 'Mahalle', icon: 'pin', view: 'mahalle' },
    { id: 'kurumlar', label: 'Kurumlar', icon: 'bank', view: 'kurumlar' },
    { id: 'talep', label: 'Talepler', icon: 'message', view: 'talep' },
    { id: 'widget', label: 'Widget', icon: 'layers', view: 'widget' },
    { id: 'businesses', label: 'İşletmeler', icon: 'store', view: 'businesses' },
    { id: 'groups', label: 'Gruplarım', icon: 'users', view: 'groups' },
    { id: 'messages', label: 'Mesajlar', icon: 'message', view: 'messages' },
    { id: 'notifications', label: 'Bildirimler', icon: 'bell', view: 'notifications' },
    { id: 'profile', label: 'Profil', icon: 'user', view: 'profile' }
  ];

  function navGroupOfView(view) {
    if (view === 'feed' || view === 'events') return 'feed';
    if (view === 'mahalle') return 'mahalle';
    if (view === 'talep') return 'talep';
    if (view === 'ilanlar') return 'businesses';
    if (view === 'kurumlar' || view === 'kurumlarDiger') return 'kurumlar';
    if (view === 'widget') return 'widget';
    if (view === 'businesses' || view === 'businessApply' || view === 'businessPanel' || view === 'businessSite') return 'businesses';
    if (view === 'groups' || view === 'groupDetail' || view === 'groupSite' || view === 'groupChat') return 'groups';
    if (view === 'messages' || view === 'dmThread') return 'messages';
    if (view === 'notifications') return 'notifications';
    if (view === 'profile' || view === 'admin') return 'profile';
    return '';
  }
  function hasOnlyResidentAccount() {
    if (!state.profile) return false;
    if (state.profile.guest_hood_id) return false;
    if (businessContexts().length) return false;
    if (institutionContexts().length) return false;
    return true;
  }
  function navItemActive(item) {
    if (item.scope) return state.view === 'feed' && (state.feed.scope || 'mahalle') === item.scope;
    if (item.filter && item.view === 'notifications') return state.view === 'notifications' && (state.notifications.filter || 'all') === item.filter;
    if (item.view === 'profile') return state.view === 'profile' || state.view === 'admin';
    return state.view === item.view;
  }
  function navSubHtml(group) {
    return '<div class="prod-nav-sub">' + group.items.map(function (item) {
      return '<button type="button" class="' + (navItemActive(item) ? 'on' : '') + '" data-nav-item data-nav-view="' + (item.view || '') + '" data-nav-scope="' + (item.scope || '') + '" data-nav-filter="' + (item.filter || '') + '">' + icon(item.icon || group.icon, 15) + '<span>' + esc(item.label) + '</span></button>';
    }).join('') + '</div>';
  }
  function renderNavGroups() {
    return NAV_TREE.filter(function (g) { return !(g.id === 'talep' && currentBusinessAccount()); }).map(function (group) {
      var active = navGroupOfView(state.view) === group.id;
      if (group.view) {
        return '<div class="prod-nav-group"><button type="button" class="prod-nav-toggle prod-nav-toggle--direct' + (active ? ' on' : '') + '" data-nav-item data-nav-view="' + group.view + '"' + (active ? ' aria-current="page"' : '') + '>' + icon(group.icon, 19) + '<span class="prod-nav-label">' + esc(group.label) + '</span>' + (group.id === 'notifications' ? '<span class="prod-nav-badge" data-nav-notif-badge style="display:none"></span>' : '') + (group.id === 'talep' ? '<span class="prod-nav-badge" data-nav-talep-badge style="display:none"></span>' : '') + (group.id === 'messages' ? '<span class="prod-nav-badge" data-nav-msg-badge style="display:none"></span>' : '') + (group.id === 'groups' ? '<span class="prod-nav-badge" data-nav-group-badge style="display:none"></span>' : '') + '</button></div>';
      }
      var open = state.navOpen === group.id;
      return '<div class="prod-nav-group' + (open ? ' open' : '') + '"><button type="button" class="prod-nav-toggle' + (active ? ' on' : '') + '" data-nav-toggle="' + group.id + '" aria-expanded="' + open + '">' + icon(group.icon, 19) + '<span class="prod-nav-label">' + esc(group.label) + '</span>' + (group.id === 'notifications' ? '<span class="prod-nav-badge" data-nav-notif-badge style="display:none"></span>' : '') + (group.id === 'talep' ? '<span class="prod-nav-badge" data-nav-talep-badge style="display:none"></span>' : '') + (group.id === 'messages' ? '<span class="prod-nav-badge" data-nav-msg-badge style="display:none"></span>' : '') + (group.id === 'groups' ? '<span class="prod-nav-badge" data-nav-group-badge style="display:none"></span>' : '') + '<span class="prod-nav-caret" aria-hidden="true">›</span></button>' + (open ? navSubHtml(group) : '') + '</div>';
    }).join('');
  }
  function tabmenuShell(title, subtitle, body) {
    return '<div class="prod-tabmenu-backdrop" data-tabmenu-close="1"></div><section class="prod-tabmenu" role="dialog" aria-label="' + esc(title) + '"><div class="prod-tabmenu-handle"></div><div class="prod-tabmenu-head"><div><b>' + esc(title) + '</b>' + (subtitle ? '<small>' + esc(subtitle) + '</small>' : '') + '</div><button type="button" data-tabmenu-close="1">Kapat</button></div><div class="prod-tabmenu-list">' + body + '</div></section>';
  }
  function tabmenuEmpty(text, cta, ctaLabel) {
    return '<div class="prod-tabmenu-empty">' + esc(text) + (cta ? '<button type="button" class="prod-tabmenu-cta" data-mobile-more="' + esc(cta) + '">' + esc(ctaLabel || 'Sayfayı aç') + '</button>' : '') + '</div>';
  }
  function mobileKurumlarSheet() {
    var k = state.kurumlar;
    var rows = (k.rows || []).filter(function (x) { return x.status === 'active'; });
    var body = '';
    if (k.loading && !rows.length) body = '<div class="prod-tabmenu-empty">Kurumlar yükleniyor…</div>';
    else if (k.error) body = '<div class="prod-tabmenu-empty">' + esc(k.error) + '</div>';
    else if (!rows.length) body = '<div class="prod-tabmenu-empty">' + (isBel() ? 'Belediye sınırlarında aktif kurum hesabı yok.' : 'Bu mahallede aktif kurum hesabı yok.') + '</div>';
    else body = rows.map(function (x) {
      return '<button type="button" class="prod-tabmenu-item" data-mobile-inst="' + esc(x.id) + '"><span class="prod-tabmenu-ic">' + icon(x.kind === 'belediye' ? 'bank' : 'pin', 16) + '</span><span class="prod-tabmenu-txt"><b>' + esc(x.name) + '</b><small>' + (x.kind === 'belediye' ? 'Belediye' : 'Muhtar') + ' · ' + esc(x.il) + ' / ' + esc(x.ilce) + '</small></span>' + icon('arrow', 14) + '</button>';
    }).join('');
    body += '<div class="prod-tabmenu-sep"></div><button type="button" class="prod-tabmenu-item" data-mobile-other-inst="1"><span class="prod-tabmenu-ic">' + icon('globe', 16) + '</span><span class="prod-tabmenu-txt"><b>Diğer kurumlar</b><small>İldeki ve diğer ilçelerdeki kurumları gör</small></span>' + icon('arrow', 14) + '</button>';
    return tabmenuShell('Kurumlar', (state.feed.hoodName || 'Mahalle') + ' · belediye ve muhtarlık', body);
  }
  function mobileBusinessesSheet() {
    var b = state.businesses;
    var own = (b.owned || []).filter(function (x) { return x.business; });
    var ownIds = {};
    own.forEach(function (x) { if (x.business) ownIds[x.business.id] = 1; });
    var rows = (b.rows || []).filter(function (x) { return !ownIds[x.id]; });
    var body = '';
    if (own.length) {
      body += '<div class="prod-tabmenu-section">İşletmem</div>' + own.map(function (x) {
        var biz = x.business;
        var status = biz.status === 'active' ? 'Yayında' : 'İncelemede';
        return '<button type="button" class="prod-tabmenu-item" data-mobile-more="businesses"><span class="prod-tabmenu-ic">' + icon('store', 16) + '</span><span class="prod-tabmenu-txt"><b>' + esc(biz.name) + '</b><small>' + esc(biz.kind || 'İşletme') + ' · ' + status + '</small></span>' + icon('arrow', 14) + '</button>';
      }).join('');
    } else {
      if (!state.feed.guestMode && !activeInstitutionAccount() && !currentBusinessAccount()) body += '<button type="button" class="prod-tabmenu-item prod-tabmenu-item--cta" data-mobile-biz-apply="1"><span class="prod-tabmenu-ic">' + icon('plus', 16) + '</span><span class="prod-tabmenu-txt"><b>İşletme başvurusu yap</b><small>İşletmeni mahallene ekle</small></span>' + icon('arrow', 14) + '</button>';
    }
    body += '<div class="prod-tabmenu-section">' + (isBel() ? 'Belediye sınırlarındaki işletmeler' : 'Mahallemdeki işletmeler') + '</div>';
    if (b.loading && !rows.length) body += '<div class="prod-tabmenu-empty">İşletmeler yükleniyor…</div>';
    else if (b.error) body += '<div class="prod-tabmenu-empty">' + esc(b.error) + '</div>';
    else if (!rows.length) body += '<div class="prod-tabmenu-empty">' + (isBel() ? 'Belediye sınırlarında henüz yayında işletme yok.' : 'Mahallende henüz yayında işletme yok.') + '</div>';
    else body += rows.slice(0, 6).map(function (x) {
      return '<button type="button" class="prod-tabmenu-item" data-acct="business:' + esc(x.id) + '"><span class="prod-tabmenu-ic">' + icon('store', 16) + '</span><span class="prod-tabmenu-txt"><b>' + esc(x.name) + '</b><small>' + esc(x.kind || 'İşletme') + (x.address_public ? ' · ' + esc(x.address_public) : '') + '</small></span>' + icon('arrow', 14) + '</button>';
    }).join('');
    body += '<div class="prod-tabmenu-sep"></div><button type="button" class="prod-tabmenu-item" data-mobile-biz-all="1"><span class="prod-tabmenu-ic">' + icon('globe', 16) + '</span><span class="prod-tabmenu-txt"><b>Diğer işletmeler</b><small>İlçe ve il kırılımı yakında ayrıca gösterilecek</small></span>' + icon('arrow', 14) + '</button>';
    return tabmenuShell('İşletmeler', isBel() ? 'Belediye sınırlarındaki işletmeler' : 'Mahallemdeki işletmeler ve başvurular', body);
  }
  function mobileMessagesSheet() {
    var m = state.messages;
    var g = state.groups;
    var groups = (g.mine && g.mine.length ? g.mine : (g.all || []).slice(0, 8));
    var tabs = '<div class="prod-tabmenu-tabs"><button type="button" class="' + (state.messageTab === 'messages' ? 'on' : '') + '" data-message-tab="messages">Mesajlar</button><button type="button" class="' + (state.messageTab === 'groups' ? 'on' : '') + '" data-message-tab="groups">Gruplar</button></div>';
    var body = '';
    if (state.messageTab === 'groups') {
      if (g.loading && !groups.length) body = '<div class="prod-tabmenu-empty">Gruplar yükleniyor…</div>';
      else if (g.error) body = '<div class="prod-tabmenu-empty">' + esc(g.error) + '</div>';
      else if (!groups.length) body = '<div class="prod-tabmenu-empty">Henüz bir grubun yok.</div>';
      else body = groups.map(function (x) {
        return '<button type="button" class="prod-tabmenu-item" data-mobile-group="' + esc(x.id) + '"><span class="prod-tabmenu-ic">' + icon('users', 16) + '</span><span class="prod-tabmenu-txt"><b>' + esc(x.name) + '</b><small>' + esc(groupKindLabel(x.kind)) + ' · ' + esc(groupVisibility(x.visibility)) + ' grup</small></span>' + icon('arrow', 14) + '</button>';
      }).join("");
    } else {
      var convs = m.conversations || [];
      if (m.loading && !convs.length) body = '<div class="prod-tabmenu-empty">Mesajlar yükleniyor…</div>';
      else if (m.error) body = '<div class="prod-tabmenu-empty">' + esc(m.error) + '</div>';
      else if (!convs.length) body = '<div class="prod-tabmenu-empty">Henüz mesajın yok.</div>';
      else body = convs.slice(0, 8).map(function (c) {
        var preview = c.last ? (publicName(c.last.sender_display || 'Komşu') + ': ' + c.last.body) : 'Henüz mesaj yok. İlk mesajı sen yaz.';
        return '<button type="button" class="prod-tabmenu-item" data-mobile-chat="' + esc(c.group_id) + '" data-mobile-name="' + esc(c.name) + '" data-mobile-kind="' + esc(c.kind || '') + '"><span class="prod-tabmenu-ic">' + icon('message', 16) + '</span><span class="prod-tabmenu-txt"><b>' + esc(c.name) + '</b><small>' + esc(preview) + '</small></span><time>' + (c.last ? esc(timeAgo(c.last.created_at)) : '') + '</time></button>';
      }).join("");
    }
    return tabmenuShell('Mesajlar ve Gruplar', 'Sohbetler ve mahalle grupların', tabs + body);
  }
  function mobileWidgetSheet() {
    var w = state.widget;
    var body = '';
    if (w.loading) body = '<div class="prod-tabmenu-empty">Widget’lar yükleniyor…</div>';
    else if (w.error) body = '<div class="prod-tabmenu-empty">' + esc(w.error) + '</div>';
    else if (w.items && w.items.length) body = w.items.slice(0, 8).map(function (x) {
      return '<button type="button" class="prod-tabmenu-item" data-mobile-more="widget"><span class="prod-tabmenu-ic">' + icon('layers', 16) + '</span><span class="prod-tabmenu-txt"><b>' + esc(x.module.name) + '</b><small>' + esc(x.business.name) + ' · işletme modülü</small></span>' + icon('arrow', 14) + '</button>';
    }).join("");
    else body = '<div class="prod-tabmenu-empty">' + (isBel() ? 'Belediye sınırlarında açık işletme modülü yok.' : 'Mahallende açık işletme modülü yok.') + '</div>';
    body += '<div class="prod-tabmenu-sep"></div><button type="button" class="prod-tabmenu-item" data-mobile-more="widget"><span class="prod-tabmenu-ic">' + icon('layers', 16) + '</span><span class="prod-tabmenu-txt"><b>Widget sayfasını aç</b><small>Tüm mahalle araçlarını gör</small></span>' + icon('arrow', 14) + '</button>';
    return tabmenuShell('Widget', isBel() ? 'Belediye sınırındaki işletme modülleri' : 'Mahalle araçları ve işletme modülleri', body);
  }
  function mobileWaPopHtml() {
    if (!state.mobileWaOpen) return '';
    var no = state.profile && state.profile.user_no ? state.profile.user_no : 'üye numaram';
    return '<div class="prod-mobile-notif-backdrop" data-mobile-wa-close="1"></div><section class="prod-mobile-notif-pop prod-mobile-wa-pop" role="dialog" aria-label="WhatsApp ile davet"><div class="prod-mobile-notif-head"><div><b>Komşunu davet et</b><small>WhatsApp üzerinden paylaş</small></div><button type="button" data-mobile-wa-close="1" aria-label="Kapat">Kapat</button></div><div class="prod-mobile-wa-list"><a class="prod-mobile-wa-row" href="' + whatsappInviteUrl() + '" target="_blank" rel="noopener" data-mobile-wa-close="1"><span class="prod-mobile-notif-ic">' + icon('users', 16) + '</span><span><b>Komşumu Davet Et</b><small>Mahalle davet linkini WhatsApp’tan gönder</small></span>' + icon('whatsapp', 16) + '</a><a class="prod-mobile-wa-row" href="' + whatsappMemberNumberUrl() + '" target="_blank" rel="noopener" data-mobile-wa-close="1"><span class="prod-mobile-notif-ic">' + icon('user', 16) + '</span><span><b>Üye numaramı WhatsApp’tan gönder</b><small>' + esc(no) + ' numaranı komşunla paylaş</small></span>' + icon('whatsapp', 16) + '</a></div></section>';
  }
  function tabMenuHtml() {
    if (!state.tabMenu) return '';
    if (state.tabMenu === 'kurumlar') return mobileKurumlarSheet();
    if (state.tabMenu === 'businesses') return mobileBusinessesSheet();
    if (state.tabMenu === 'messages') return mobileMessagesSheet();
    if (state.tabMenu === 'widget') return mobileWidgetSheet();
    return '';
  }
  function openMobileTab(id) {
    if (state.tabMenu === id) { state.tabMenu = null; renderApp(); return; }
    state.tabMenu = id;
    state.messageTab = 'messages';
    state.mobileNotifOpen = false;
    state.mobileWaOpen = false;
    renderApp();
    if (id === 'kurumlar') loadKurumlar().then(renderApp);
    else if (id === 'businesses') loadBusinesses().then(renderApp);
    else if (id === 'messages') { loadMessages(); loadGroups(); }
    else if (id === 'widget') loadWidget().then(renderApp);
  }
  async function openMobileCompose() {
    state.tabMenu = null;
    state.mobileNotifOpen = false;
    state.mobileWaOpen = false;
    function focusComposer() {
      var bar = document.getElementById('inst-composer-bar') || document.getElementById('biz-composer-bar') || document.getElementById('post-composer-bar');
      if (!bar) {
        toast(state.feed.guestMode ? 'Misafir mahallede paylaşım yapılamaz.' : 'Paylaşım alanı için onaylı sakin olmalısın.');
        return;
      }
      bar.scrollIntoView({ block: 'center', behavior: 'smooth' });
      bar.click();
      setTimeout(function () {
        var body = document.getElementById('post-body') || document.getElementById('biz-post-body') || document.querySelector('#inst-announce-form textarea');
        if (body) body.focus();
      }, 220);
    }
    if (state.view !== 'feed') {
      state.view = 'feed';
      state.feed.scope = defaultFeedScope();
      await loadFeed();
      renderApp();
      setTimeout(focusComposer, 120);
    } else {
      focusComposer();
    }
  }

  function mobileNotifPopHtml() {
    if (!state.mobileNotifOpen) return '';
    var n = state.notifications || {};
    var items = (n.items || []).slice(0, 5);
    var count = n.unread || 0;
    var body = '';
    if (n.loading && !items.length) body = '<div class="prod-mobile-notif-empty">Bildirimler yükleniyor…</div>';
    else if (!items.length) body = '<div class="prod-mobile-notif-empty">Yeni bildirim yok.</div>';
    else body = items.map(function (x) {
      var meta = notifMeta(x.kind);
      return '<button type="button" class="prod-mobile-notif-row' + (!x.read_at ? ' unread' : '') + '" data-mobile-notif-open="1"><span class="prod-mobile-notif-ic">' + icon(meta.icon, 15) + '</span><span><b>' + esc(x.title) + '</b><small>' + esc(x.note || meta.label) + '</small></span><time>' + (x.created_at ? esc(timeAgo(x.created_at)) : '') + '</time></button>';
    }).join("");
    return '<div class="prod-mobile-notif-backdrop" data-mobile-notif-close="1"></div><section class="prod-mobile-notif-pop" role="dialog" aria-label="Bildirimler"><div class="prod-mobile-notif-head"><div><b>Bildirimler</b><small>' + (count ? count + ' okunmamış' : 'Tümü okundu') + '</small></div><button type="button" data-mobile-notif-close="1" aria-label="Kapat">Kapat</button></div><div class="prod-mobile-notif-list">' + body + '</div><button type="button" class="prod-mobile-notif-all" data-mobile-notif-open="1">Tüm bildirimleri gör</button></section>';
  }
  function runNavItem(el) {
    var view = el.dataset.navView || '';
    var scope = el.dataset.navScope || '';
    var filter = el.dataset.navFilter || '';
    state.tabMenu = null;
    if (scope) {
      state.view = 'feed';
      state.feed.scope = scope;
      state.navOpen = 'feed';
      loadFeed().then(renderApp);
      return;
    }
    if (view === 'notifications' && filter) state.notifications.filter = filter;
    state.navOpen = navGroupOfView(view);
    go(view);
  }

  // ------------------------------------------------------------------
  // yardımcılar
  // ------------------------------------------------------------------
  // ------------------------------------------------------------------
  // onay sürümü
  // ------------------------------------------------------------------
  function needsConsent() {
    var v = CFG.consentVersion || '2026-12-02';
    return !state.profile || !state.profile.terms_accepted_at || state.profile.terms_version !== v;
  }
  function isVerifiedResident() {
    return !!(state.profile && (state.profile.verified || state.profile.role === 'admin'));
  }
  function canWriteFeed() {
    return isVerifiedResident();
  }

  function canWriteHere() {
    return canWriteFeed() && !state.feed.guestMode;
  }

  // ------------------------------------------------------------------
  // hesap açılış türü
  // ------------------------------------------------------------------
  function accountTypeLabel(type) {
    return type === 'business' ? 'İşletme' : type === 'belediye' ? 'Belediye' : type === 'muhtar' ? 'Muhtar' : '';
  }
  function getPendingAccount() {
    if (state.pendingAccount) return state.pendingAccount;
    try { return localStorage.getItem('mh_pending_account') || ''; } catch (e) { return ''; }
  }
  function setPendingAccount(type) {
    state.pendingAccount = type;
    try { localStorage.setItem('mh_pending_account', type); } catch (e) {}
  }
  function clearPendingAccount() {
    state.pendingAccount = '';
    try { localStorage.removeItem('mh_pending_account'); } catch (e) {}
  }
  function startAccount(type) {
    setPendingAccount(type);
    if (state.session && state.profile && state.profile.active_hood_id && !needsConsent() && state.profile.display_name_set) {
      if (type === 'business') {
        state.view = 'businessApply';
        state.businesses.error = '';
        renderApp();
      } else {
        openInstitutionApply(type);
      }
      return;
    }
    state.authError = '';
    state.authMessage = '';
    showAuth();
  }

  function esc(v) {
    return String(v == null ? '' : v)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function icon(name, size) {
    var s = size || 16;
    var paths = {
      bookmark: '<path d="M6 3h12a1 1 0 0 1 1 1v17l-7-4.5L5 21V4a1 1 0 0 1 1-1z"/>',
      share: '<circle cx="18" cy="5" r="2.6"/><circle cx="6" cy="12" r="2.6"/><circle cx="18" cy="19" r="2.6"/><path d="m8.3 10.8 7.4-4.3M8.3 13.2l7.4 4.3"/>',
      repost: '<path d="M17 2.5 20.5 6 17 9.5"/><path d="M3.5 11V9a3 3 0 0 1 3-3h14"/><path d="M7 21.5 3.5 18 7 14.5"/><path d="M20.5 13v2a3 3 0 0 1-3 3h-14"/>',
      link: '<path d="M10 14a4.5 4.5 0 0 0 6.4 0l3-3a4.5 4.5 0 0 0-6.4-6.4l-1 1"/><path d="M14 10a4.5 4.5 0 0 0-6.4 0l-3 3a4.5 4.5 0 0 0 6.4 6.4l1-1"/>',
      more: '<circle cx="5" cy="12" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="19" cy="12" r="1.4"/>',
      back: '<path d="m15 18-6-6 6-6"/>',
      home: '<path d="M3 10.5 12 3l9 7.5V21a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z"/>',
      wallet: '<rect x="3" y="6" width="18" height="14" rx="2"/><path d="M3 10h18M16 15h2"/>',
      clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
      chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
  briefcase: '<rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/>',
      store: '<path d="M4 10h16v10a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1z"/><path d="M3 10 5 4h14l2 6M9 21v-6h6v6"/>',
      user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/>',
      send: '<path d="m22 2-7 20-4-9-9-4Z"/><path d="M22 2 11 13"/>',
      pin: '<path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="3"/>',
      gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.6 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.6a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09A1.65 1.65 0 0 0 15 4.6a1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9c.14.35.5.6.9.6H21a2 2 0 1 1 0 4h-.09c-.4 0-.76.25-.9.6Z"/>',
      eye: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z"/><circle cx="12" cy="12" r="2.5"/>',
      info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
      phone: '<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.4 2.1L8.1 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.8 2.1Z"/>',
      mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
      globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a15 15 0 0 1 0 18M12 3a15 15 0 0 0 0 18"/>',
      check: '<path d="m5 12 4 4L19 6"/>',
      x: '<path d="M18 6 6 18M6 6l12 12"/>',
  instagram: '<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><path d="M17.5 6.5h.01"/>',
  facebook: '<path d="M14 8h3V5h-3c-2.2 0-4 1.8-4 4v2H7v3h3v7h3v-7h3l1-3h-4V9c0-.6.4-1 1-1z"/>',
  youtube: '<path d="M21.6 7.2a2.8 2.8 0 0 0-2-2C17.9 4.7 12 4.7 12 4.7s-5.9 0-7.6.5a2.8 2.8 0 0 0-2 2C1.9 8.9 1.9 12 1.9 12s0 3.1.5 4.8a2.8 2.8 0 0 0 2 2c1.7.5 7.6.5 7.6.5s5.9 0 7.6-.5a2.8 2.8 0 0 0 2-2c.5-1.7.5-4.8.5-4.8s0-3.1-.5-4.8ZM9.8 15.2V8.8L15.4 12l-5.6 3.2Z"/>',
  tiktok: '<path d="M15 3c.5 3.2 2.4 4.8 5 5v4c-2 0-3.6-.6-5-1.7V15a5 5 0 1 1-5-5c.3 0 .7 0 1 .1v4.2a1.4 1.4 0 1 0 1.4 1.4V3H15z"/>',
      plus: '<path d="M12 5v14M5 12h14"/>',
      whatsapp: '<path d="M21 11.5a8.5 8.5 0 0 1-12.6 7.4L3 21l2.1-5.4A8.5 8.5 0 1 1 21 11.5Z"/><path d="M8.5 8.2c.2-.4.4-.4.6-.4h.5c.2 0 .4 0 .6.4l.8 1.8c.1.2 0 .4-.1.6l-.5.6c-.1.2-.2.3 0 .6.3.5.7 1.1 1.2 1.5.5.4 1 .7 1.4.9.3.1.5.1.7-.1l.6-.7c.2-.2.4-.3.6-.2l1.7.8c.2.1.4.2.4.4v.5c0 .5-.3 1.2-.7 1.5-.4.3-1.1.5-1.8.4-1.5-.3-2.9-1-4-2.2-1.1-1.1-1.9-2.6-2.1-4-.1-.8 0-1.5.4-1.9Z"/>',
      message: '<path d="M21 15a4 4 0 0 1-4 4H8l-5 3V7a4 4 0 0 1 4-4h10a4 4 0 0 1 4 4z"/>',
      flag: '<path d="M4 22V4h11l-2 4 2 4H4"/>',
      bank: '<path d="M3 10 12 3l9 7"/><path d="M5 10v9M9 10v9M15 10v9M19 10v9M3 21h18"/>',
      bell: '<path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9"/><path d="M10 21h4"/>',
      layers: '<path d="m12 3 9 5-9 5-9-5z"/><path d="m3 12 9 5 9-5"/><path d="m3 16 9 5 9-5"/>',
      calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 11h18"/>',
      trash: '<path d="M3 6h18M8 6V4h8v2M19 6l-1 15H6L5 6M10 11v6M14 11v6"/>',
      edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>',
      users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
      lock: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
      shield: '<path d="M12 3 20 6v5c0 5-3.4 8.5-8 10-4.6-1.5-8-5-8-10V6z"/><path d="m9 12 2 2 4-4"/>',
      out: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>',
      download: '<path d="M12 3v12"/><path d="m7 10 5 5 5-5"/><path d="M4 21h16"/>',
      search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>',
      fingerprint: '<path d="M12 10.5a2 2 0 0 0-2 2v3.5"/><path d="M8.5 8.7a5 5 0 0 1 7.5 4.3v2"/><path d="M5.2 7.5a9 9 0 0 1 13.6 6.6v1.5"/><path d="M9 19.5c.7-1.4 1-3.2 1-5"/>',
      logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5"/><path d="M21 12H9"/>',
      pause: '<rect x="7" y="4" width="3.5" height="16" rx="1"/><rect x="13.5" y="4" width="3.5" height="16" rx="1"/>',
      refresh: '<path d="M21 12a9 9 0 1 1-2.6-6.4"/><path d="M21 3v6h-6"/>',
      'chevron-left': '<path d="m15 18-6-6 6-6"/>',
      'chevron-right': '<path d="m9 18 6-6-6-6"/>',
      arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>'
    };
    return '<svg width="' + s + '" height="' + s + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (paths[name] || '') + '</svg>';
  }
  function verifyBadge(text, label) {
  var tip = label || 'Onaylı sakin';
  return '<span class="prod-badge prod-verify-badge" data-tip="' + esc(tip) + '" tabindex="0" aria-label="' + esc(tip) + '">' + text + '</span>';
}
function siteConfirm(options) {
  var opts = options || {};
  return new Promise(function (resolve) {
    var previous = document.activeElement;
    var overlay = document.createElement('div');
    overlay.className = 'prod-confirm-overlay';
    overlay.setAttribute('role', 'presentation');
    var box = document.createElement('div');
    box.className = 'prod-confirm';
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-modal', 'true');
    box.setAttribute('aria-labelledby', 'mh-confirm-title');
    var title = document.createElement('h3');
    title.id = 'mh-confirm-title';
    title.textContent = opts.title || 'Emin misin?';
    var text = document.createElement('p');
    text.textContent = opts.text || '';
    var actions = document.createElement('div');
    actions.className = 'prod-confirm-actions';
    var cancel = document.createElement('button');
    cancel.type = 'button';
    cancel.className = 'prod-btn ghost sm';
    cancel.textContent = opts.cancelLabel || 'Vazgeç';
    var ok = document.createElement('button');
    ok.type = 'button';
    ok.className = 'prod-btn sm' + (opts.danger ? ' prod-confirm-danger' : '');
    ok.textContent = opts.confirmLabel || 'Onayla';
    actions.appendChild(cancel);
    actions.appendChild(ok);
    box.appendChild(title);
    if (opts.text) box.appendChild(text);
    box.appendChild(actions);
    overlay.appendChild(box);
    function close(value) {
      document.removeEventListener('keydown', onKey);
      overlay.remove();
      if (previous && previous.focus) previous.focus();
      resolve(value);
    }
    function onKey(e) {
      if (e.key === 'Escape') close(false);
      if (e.key === 'Tab') {
        var focusables = [cancel, ok];
        var i = focusables.indexOf(document.activeElement);
        e.preventDefault();
        var next = e.shiftKey ? (i <= 0 ? focusables[focusables.length - 1] : focusables[i - 1]) : (i >= focusables.length - 1 ? focusables[0] : focusables[i + 1]);
        next.focus();
      }
    }
    cancel.onclick = function () { close(false); };
    ok.onclick = function () { close(true); };
    overlay.addEventListener('click', function (e) { if (e.target === overlay) close(false); });
    document.addEventListener('keydown', onKey);
    document.body.appendChild(overlay);
    setTimeout(function () { cancel.focus(); }, 30);
  });
}

function sitePrompt(options) {
  var opts = options || {};
  return new Promise(function (resolve) {
    var previous = document.activeElement;
    var overlay = document.createElement('div');
    overlay.className = 'prod-confirm-overlay';
    overlay.setAttribute('role', 'presentation');
    var box = document.createElement('div');
    box.className = 'prod-confirm';
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-modal', 'true');
    box.setAttribute('aria-labelledby', 'mh-prompt-title');
    var title = document.createElement('h3');
    title.id = 'mh-prompt-title';
    title.textContent = opts.title || 'Bilgi gir';
    box.appendChild(title);
    if (opts.text) {
      var text = document.createElement('p');
      text.textContent = opts.text;
      box.appendChild(text);
    }
    var input = document.createElement(opts.inputType === 'text' ? 'input' : 'textarea');
    input.className = opts.inputType === 'text' ? 'prod-input' : 'prod-textarea';
    input.value = opts.value || '';
    input.maxLength = opts.maxLength || 500;
    input.placeholder = opts.placeholder || '';
    input.rows = opts.rows || 3;
    input.style.margin = '11px 0 2px';
    box.appendChild(input);
    var actions = document.createElement('div');
    actions.className = 'prod-confirm-actions';
    var cancel = document.createElement('button');
    cancel.type = 'button';
    cancel.className = 'prod-btn ghost sm';
    cancel.textContent = opts.cancelLabel || 'Vazgeç';
    var ok = document.createElement('button');
    ok.type = 'button';
    ok.className = 'prod-btn sm' + (opts.danger ? ' prod-confirm-danger' : '');
    ok.textContent = opts.confirmLabel || 'Gönder';
    actions.appendChild(cancel);
    actions.appendChild(ok);
    box.appendChild(actions);
    overlay.appendChild(box);
    function close(value) {
      document.removeEventListener('keydown', onKey);
      overlay.remove();
      if (previous && previous.focus) previous.focus();
      resolve(value);
    }
    function onKey(e) {
      if (e.key === 'Escape') close(null);
      if (e.key === 'Tab') {
        var focusables = [input, cancel, ok];
        var i = focusables.indexOf(document.activeElement);
        e.preventDefault();
        var next = e.shiftKey ? (i <= 0 ? focusables[focusables.length - 1] : focusables[i - 1]) : (i >= focusables.length - 1 ? focusables[0] : focusables[i + 1]);
        next.focus();
      }
    }
    cancel.onclick = function () { close(null); };
    ok.onclick = function () {
      var value = input.value.trim();
      if (opts.required && !value) { input.focus(); return; }
      close(value);
    };
    overlay.addEventListener('click', function (e) { if (e.target === overlay) close(null); });
    document.addEventListener('keydown', onKey);
    document.body.appendChild(overlay);
    setTimeout(function () { input.focus(); }, 30);
  });
}

function toast(text) {
    TOAST.textContent = text;
    TOAST.classList.add('show');
    clearTimeout(toast.t);
    toast.t = setTimeout(function () { TOAST.classList.remove('show'); }, 2600);
  }
  function timeAgo(iso) {
    var t = Date.parse(iso);
    if (!t) return '';
    var diff = Math.max(0, Date.now() - t);
    var min = Math.floor(diff / 60000);
    if (min < 1) return 'az önce';
    if (min < 60) return min + ' dk önce';
    var h = Math.floor(min / 60);
    if (h < 24) return h + ' saat önce';
    var d = Math.floor(h / 24);
    if (d < 7) return d + ' gün önce';
    var opts = { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' };
    if (d >= 365) opts.year = 'numeric';
    return new Date(t).toLocaleString('tr-TR', opts);
  }
  function postTimeLabel(iso) {
    var t = Date.parse(iso);
    if (!t) return '';
    return timeAgo(iso);
  }
  function initials(name) {
    return String(name || '?').trim().split(/\s+/).slice(0, 2).map(function (x) { return x[0] || ''; }).join('').toLocaleUpperCase('tr');
  }
  function publicName(name) {
    var n = String(name == null ? '' : name).trim().replace(/\s+/g, ' ');
    if (!n) return 'Komşu';
    if (n === 'Yeni komşu') return n;
    var parts = n.split(' ');
    if (parts.length === 1) return parts[0];
    var last = parts[parts.length - 1].replace(/\./g, '');
    return parts[0] + ' ' + last.charAt(0).toLocaleUpperCase('tr') + '.';
  }
  function decodeJwt(token) {
    try {
      var b = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
      while (b.length % 4) b += '=';
      return JSON.parse(decodeURIComponent(escape(atob(b))));
    } catch (e) { return {}; }
  }

  // ------------------------------------------------------------------
  // oturum + API
  // ------------------------------------------------------------------
  function saveSession(s) {
    state.session = s;
    try { localStorage.setItem(SESSION_KEY, JSON.stringify(s)); } catch (e) {}
  }
  function clearSession() {
    state.session = null; state.user = null; state.profile = null;
    try { localStorage.removeItem(SESSION_KEY); } catch (e) {}
  }
  function loadStoredSession() {
    try {
      var raw = localStorage.getItem(SESSION_KEY);
      if (!raw) return null;
      var s = JSON.parse(raw);
      if (!s || !s.access_token) return null;
      return s;
    } catch (e) { return null; }
  }
  function sessionExpired(s) {
    return !s || !s.expires_at || (Date.now() / 1000) > (s.expires_at - 45);
  }

  async function authFetch(path, options) {
    var opts = options || {};
    var headers = Object.assign({ apikey: CFG.supabaseKey, 'Content-Type': 'application/json' }, opts.headers || {});
    var res = await fetch(CFG.supabaseUrl.replace(/\/$/, '') + path, Object.assign({}, opts, { headers: headers }));
    var text = await res.text();
    var data = null;
    try { data = text ? JSON.parse(text) : null; } catch (e) { data = text; }
    if (!res.ok) {
      var msg = (data && (data.msg || data.error_description || data.error || data.message)) || ('HTTP ' + res.status);
      throw new Error(msg);
    }
    return data;
  }

  async function refreshSession() {
    if (!state.session || !state.session.refresh_token) return false;
    try {
      var data = await authFetch('/auth/v1/token?grant_type=refresh_token', {
        method: 'POST',
        body: JSON.stringify({ refresh_token: state.session.refresh_token })
      });
      saveSession(normalizeSession(data));
      return true;
    } catch (e) { clearSession(); return false; }
  }

  async function api(path, options) {
    var opts = options || {};
    var headers = Object.assign({
      apikey: CFG.supabaseKey,
      'Content-Type': 'application/json',
    }, opts.headers || {});
    if (state.session && state.session.access_token) headers.Authorization = 'Bearer ' + state.session.access_token;
    var res = await fetch(CFG.supabaseUrl.replace(/\/$/, '') + path, Object.assign({}, opts, { headers: headers }));
    if (res.status === 401 && state.session) {
      var ok = await refreshSession();
      if (ok) {
        headers.Authorization = 'Bearer ' + state.session.access_token;
        res = await fetch(CFG.supabaseUrl.replace(/\/$/, '') + path, Object.assign({}, opts, { headers: headers }));
      }
    }
    var text = await res.text();
    var data = null;
    try { data = text ? JSON.parse(text) : null; } catch (e) { data = text; }
    if (!res.ok) {
      var msg = (data && (data.msg || data.message || data.error_description || data.details)) || ('HTTP ' + res.status);
      throw new Error(msg);
    }
    return data;
  }

  // ------------------------------------------------------------------
  // içerik yazma doğrulaması (7 gün / 30 dk kayan izin)
  // ------------------------------------------------------------------
  async function loadWriteAccess() {
    if (!state.session || !state.session.access_token) return null;
    try {
      var rows = await api('/rest/v1/rpc/write_access_status', { method: 'POST', body: '{}' });
      state.writeAccess = rows && rows[0] ? rows[0] : null;
      return state.writeAccess;
    } catch (e) {
      return null;
    }
  }

  async function passkeyStepUpToken() {
    if (!passkeySupported()) throw new Error('Bu cihaz passkey doğrulamasını desteklemiyor.');
    await loadPasskeyLibrary();
    var client = newPasskeyClient();
    var started = await client.auth.passkey.startAuthentication();
    if (!started || started.error || !started.data) throw new Error('Passkey doğrulaması başlatılamadı.');
    var credential = await navigator.credentials.get({ publicKey: passkeyRequestOptions(started.data.options) });
    if (!credential) throw new Error('Passkey seçilmedi.');
    var verified = await client.auth.passkey.verifyAuthentication({ challengeId: started.data.challenge_id, credential: passkeyCredentialJson(credential) });
    if (verified && verified.error) throw verified.error;
    var session = verified && verified.data && verified.data.session;
    if (!session || !session.access_token) throw new Error('Passkey oturumu alınamadı.');
    var sub = decodeJwt(session.access_token).sub;
    if (sub && state.session && sub !== state.session.user_id) throw new Error('Doğrulama farklı bir hesaba ait.');
    return session.access_token;
  }

  async function passwordStepUpToken(password) {
    var email = (state.user && state.user.email) || '';
    if (!email) throw new Error('Hesap e-postası bulunamadı.');
    var data = await authFetch('/auth/v1/token?grant_type=password', {
      method: 'POST',
      body: JSON.stringify({ email: email, password: password })
    });
    if (!data || !data.access_token) throw new Error('Şifre doğrulanamadı.');
    return data.access_token;
  }

  async function exchangeWriteGrant(stepupToken) {
    var cur = (state.session && state.session.access_token) || (loadStoredSession() || {}).access_token || '';
    if (!cur) throw new Error('Oturum bulunamadı. Lütfen yeniden giriş yap.');
    if (!stepupToken) throw new Error('Doğrulama anahtarı alınamadı. Lütfen tekrar dene.');
    var res = await fetch('/api/write-grant', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + cur, 'X-Stepup-Token': stepupToken, 'Content-Type': 'application/json' },
      body: JSON.stringify({ stepup_access_token: stepupToken })
    });
    var data = null;
    try { data = await res.json(); } catch (e) {}
    if (!res.ok) throw new Error((data && data.error) || 'Yazma izni alınamadı.');
    state.writeAccess = {
      write_allowed: true,
      reason: 'write_grant',
      write_until: data.write_until,
      grant_seconds: data.grant_seconds,
      threshold_seconds: data.threshold_seconds
    };
    return state.writeAccess;
  }

  function writeGateBackdrop() {
    var wrap = document.createElement('div');
    wrap.className = 'prod-modal-backdrop write-gate-backdrop';
    wrap.id = 'write-gate-modal';
    wrap.innerHTML = '<section class="prod-modal write-gate-modal" role="dialog" aria-modal="true" aria-labelledby="write-gate-title">' +
      '<div class="write-gate-icon">' + icon('fingerprint', 24) + '</div>' +
      '<p class="write-gate-kicker">Kimlik doğrulama</p>' +
      '<h2 id="write-gate-title">Yazmak için kimliğini doğrula</h2>' +
      '<p class="write-gate-copy">Okumaya devam edebilirsin. Paylaşım, yorum veya mesaj göndermek için kısa bir doğrulama yeterli.</p>' +
      '<div class="write-gate-security"><b>Neden?</b> Oturumun uzun süredir açık. Hesabının hâlâ senin kontrolünde olduğunu doğruluyoruz.</div>' +
      '<p class="write-gate-error" id="write-gate-error" style="display:none"></p>' +
      '<div class="write-gate-actions">' +
        '<button class="prod-btn" type="button" id="write-gate-passkey">' + icon('fingerprint', 17) + ' Parmak izi / yüz ile doğrula</button>' +
        '<button class="prod-btn ghost" type="button" id="write-gate-password-toggle">Şifreyle doğrula</button>' +
      '</div>' +
      '<form class="write-gate-password" id="write-gate-password-form" style="display:none">' +
        '<label class="prod-field"><span>Hesap şifren</span><input class="prod-input" id="write-gate-password" type="password" autocomplete="current-password" placeholder="Şifreni gir"></label>' +
        '<button class="prod-btn sm" type="submit" id="write-gate-password-submit">Şifreyle doğrula</button>' +
      '</form>' +
      '<div class="write-gate-foot"><button class="prod-linkbtn" type="button" id="write-gate-cancel">Şimdi değil, sadece okuyorum</button></div>' +
      '<div class="write-gate-foot"><button class="prod-linkbtn" type="button" id="write-gate-relogin">Farklı yöntemle giriş yap</button></div>' +
      '<p class="write-gate-note">Bu kontrol yalnızca yazma işlemlerinde uygulanır.</p>' +
    '</section>';
    return wrap;
  }

  function openWriteGate(actionLabel) {
    return new Promise(function (resolve) {
      var existing = document.getElementById('write-gate-modal');
      if (existing) existing.remove();
      var wrap = writeGateBackdrop();
      document.body.appendChild(wrap);
      var passkeyBtn = document.getElementById('write-gate-passkey');
      var passToggle = document.getElementById('write-gate-password-toggle');
      var passForm = document.getElementById('write-gate-password-form');
      var passBtn = document.getElementById('write-gate-password-submit');
      var err = document.getElementById('write-gate-error');
      var cancel = document.getElementById('write-gate-cancel');
      var busy = false;
      function close(ok) {
        if (document.getElementById('write-gate-modal')) wrap.remove();
        document.removeEventListener('keydown', onKey);
        resolve(!!ok);
      }
      function error(msg) {
        err.style.display = 'block';
        err.textContent = msg;
      }
      function setBusy(value) {
        busy = value;
        if (passkeyBtn) passkeyBtn.disabled = value;
        if (passBtn) passBtn.disabled = value;
      }
      async function complete(token) {
        setBusy(true);
        err.style.display = 'none';
        try {
          await exchangeWriteGrant(token);
          close(true);
          var grantSecs = (state.writeAccess && state.writeAccess.grant_seconds) || 1800;
          var grantMins = Math.max(1, Math.round(grantSecs / 60));
          toast('Kimliğin doğrulandı. ' + grantMins + ' dakika yazabilirsin.');
        } catch (e) {
          setBusy(false);
          error(e.message || 'Doğrulama tamamlanamadı.');
          if (passForm) passForm.style.display = 'block';
        }
      }
      if (passkeyBtn) {
        if (!passkeySupported()) passkeyBtn.style.display = 'none';
        passkeyBtn.onclick = async function () {
          if (busy) return;
          setBusy(true);
          err.style.display = 'none';
          try {
            var token = await passkeyStepUpToken();
            await complete(token);
          } catch (e) {
            setBusy(false);
            error((e && e.message) || 'Parmak izi doğrulanamadı.');
            if (passForm) passForm.style.display = 'block';
          }
        };
      }
      if (passToggle) passToggle.onclick = function () {
        if (busy) return;
        passForm.style.display = 'block';
        var input = document.getElementById('write-gate-password');
        if (input) input.focus();
      };
      if (passForm) passForm.onsubmit = async function (e) {
        e.preventDefault();
        if (busy) return;
        var input = document.getElementById('write-gate-password');
        var password = input ? input.value : '';
        if (!password) { error('Şifreni gir.'); return; }
        err.style.display = 'none';
        try {
          var token = await passwordStepUpToken(password);
          await complete(token);
        } catch (ex) {
          setBusy(false);
          error(ex.message || 'Şifre doğrulanamadı.');
        }
      };
      if (cancel) cancel.onclick = function () { close(false); toast('Okumaya devam edebilirsin. Yazmak istediğinde tekrar sorulur.'); };
      var relogin = document.getElementById('write-gate-relogin');
      if (relogin) relogin.onclick = async function () {
        if (!(await siteConfirm({ title: 'Yeniden giriş yapılsın mı?', text: 'Yazmak için sayfadan ayrılıp yeniden giriş yapacaksın.', confirmLabel: 'Devam et', cancelLabel: 'Vazgeç' }))) return;
        clearSession();
        location.href = '/?giris=1';
      };
      wrap.addEventListener('click', function (e) { if (e.target === wrap) close(false); });
      function onKey(e) { if (e.key === 'Escape') close(false); }
      document.addEventListener('keydown', onKey);
      if (passkeyBtn && passkeyBtn.style.display !== 'none') passkeyBtn.focus();
      else if (passForm) { passForm.style.display = 'block'; var pin = document.getElementById('write-gate-password'); if (pin) pin.focus(); }
      var copy = wrap.querySelector('.write-gate-copy');
      if (copy && actionLabel) copy.textContent = actionLabel + ' için kısa bir doğrulama gerekiyor. Okumaya devam edebilirsin.';
    });
  }

  function openExpiredSessionGate() {
    var wrap = document.createElement('div');
    wrap.className = 'prod-modal-backdrop write-gate-backdrop';
    wrap.id = 'write-expired-modal';
    wrap.innerHTML = '<section class="prod-modal write-gate-modal" role="dialog" aria-modal="true" aria-labelledby="write-expired-title">' +
      '<div class="write-gate-icon">' + icon('lock', 24) + '</div>' +
      '<p class="write-gate-kicker">Oturum süresi</p>' +
      '<h2 id="write-expired-title">Oturumun sona erdi</h2>' +
      '<p class="write-gate-copy">30 günlük güvenli oturum süresi doldu. Devam etmek için yeniden giriş yapmalısın.</p>' +
      '<div class="write-gate-actions"><button class="prod-btn" type="button" id="write-expired-login">Giriş ekranına git</button></div>' +
    '</section>';
    document.body.appendChild(wrap);
    document.getElementById('write-expired-login').onclick = function () {
      clearSession();
      location.href = '/?giris=1';
    };
  }

  async function ensureWriteAccess(actionLabel) {
    if (!state.session) { renderAuth(); return false; }
    var status = await loadWriteAccess();
    if (status && status.write_allowed) return true;
    if (status && (status.reason === 'session_expired' || status.reason === 'no_session')) {
      openExpiredSessionGate();
      return false;
    }
    return await openWriteGate(actionLabel || 'Yazmak');
  }

  function normalizeSession(data) {
    var jwt = decodeJwt(data.access_token || '');
    return {
      access_token: data.access_token,
      refresh_token: data.refresh_token,
      expires_at: Math.floor(Date.now() / 1000) + parseInt(data.expires_in || 3600, 10),
      user_id: jwt.sub || (data.user && data.user.id) || null,
    };
  }

  async function loadUser() {
    if (!state.session) return null;
    if (!state.session.user_id) {
      var u = await authFetch('/auth/v1/user', { headers: { Authorization: 'Bearer ' + state.session.access_token } });
      state.session.user_id = u.id;
      state.user = u;
    } else {
      state.user = await authFetch('/auth/v1/user', { headers: { Authorization: 'Bearer ' + state.session.access_token } }).catch(function () { return { id: state.session.user_id }; });
    }
    return state.user;
  }

  async function loadProfile() {
    var rows = await api('/rest/v1/profiles?select=id,display_name,user_no,role,active_hood_id,guest_hood_id,verified,trust_level,account_frozen_until,created_at,display_name_set,terms_accepted_at,terms_version&id=eq.' + encodeURIComponent(state.session.user_id));
    if (!rows || !rows.length) throw new Error('Profil kaydı bulunamadı. Lütfen tekrar giriş yap.');
    state.profile = rows[0];
    state.profile.password_set = false;
    try {
      var sec = await api('/rest/v1/user_security?select=password_set&profile_id=eq.' + encodeURIComponent(state.session.user_id));
      if (sec && sec[0]) state.profile.password_set = !!sec[0].password_set;
    } catch (e) {}
    state.profile.mfa_enabled = false;
    state.profile.mfa_factor_id = null;
    try {
      var mf = await api('/rest/v1/user_mfa?select=factor_id,enabled&profile_id=eq.' + encodeURIComponent(state.session.user_id));
      if (mf && mf[0] && mf[0].enabled) { state.profile.mfa_enabled = true; state.profile.mfa_factor_id = mf[0].factor_id; }
    } catch (e) {}
    state.profile.active_hood_name = '';
    if (state.profile.active_hood_id) {
      try {
        var ah = await api('/rest/v1/hoods?select=id,name&id=eq.' + encodeURIComponent(state.profile.active_hood_id));
        if (ah && ah[0]) state.profile.active_hood_name = ah[0].name;
      } catch (e) {}
    }
    state.profile.guest_hood_name = '';
    state.profile.guest_hood_il = '';
    state.profile.guest_hood_ilce = '';
    if (state.profile.guest_hood_id) {
      try {
        var gh = await api('/rest/v1/hoods?select=id,name,il,ilce&id=eq.' + encodeURIComponent(state.profile.guest_hood_id));
        if (gh && gh[0]) { state.profile.guest_hood_name = gh[0].name; state.profile.guest_hood_il = gh[0].il; state.profile.guest_hood_ilce = gh[0].ilce; }
      } catch (e) {}
    }
    try {
      var ac = await api('/rest/v1/age_confirmations?select=confirmed_at,policy_version&profile_id=eq.' + encodeURIComponent(state.session.user_id));
      state.profile.age_confirmed_at = ac && ac[0] ? ac[0].confirmed_at : null;
    } catch (e) {
      state.profile.age_confirmed_at = null;
    }
    try {
      var rc = await api('/rest/v1/rpc/my_referral_count', { method: 'POST', body: '{}' });
      state.profile.referral_count = Number(rc) || 0;
    } catch (e) {
      state.profile.referral_count = 0;
    }
    try {
      var ps = await api('/rest/v1/push_subscriptions?select=id&profile_id=eq.' + encodeURIComponent(state.session.user_id) + '&limit=1');
      state.profile.push_enabled = !!(ps && ps.length);
    } catch (e) {
      state.profile.push_enabled = false;
    }
    try {
      var np = await api('/rest/v1/notification_preferences?select=push_comments,push_replies,push_groups,push_security,push_official,quiet_hours_enabled,quiet_start,quiet_end,email_activity&profile_id=eq.' + encodeURIComponent(state.session.user_id));
      var pref = np && np[0] ? np[0] : null;
      state.profile.push_comments = !pref || pref.push_comments !== false;
      state.profile.push_replies = !pref || pref.push_replies !== false;
      state.profile.push_groups = !pref || pref.push_groups !== false;
      state.profile.push_security = !pref || pref.push_security !== false;
      state.profile.push_official = !pref || pref.push_official !== false;
      state.profile.quiet_hours_enabled = !!(pref && pref.quiet_hours_enabled);
      state.profile.email_activity = !pref || pref.email_activity !== false;
      state.profile.quiet_start = (pref && pref.quiet_start ? String(pref.quiet_start).slice(0, 5) : '22:00');
      state.profile.quiet_end = (pref && pref.quiet_end ? String(pref.quiet_end).slice(0, 5) : '08:00');
    } catch (e) {
      state.profile.push_comments = true; state.profile.push_replies = true; state.profile.push_groups = true; state.profile.push_security = true; state.profile.push_official = true;
      state.profile.quiet_hours_enabled = false; state.profile.quiet_start = '22:00'; state.profile.quiet_end = '08:00';
    }
    try {
      var dg = await api('/rest/v1/digest_preferences?select=enabled,include_mahalle,include_ilce,include_il&profile_id=eq.' + encodeURIComponent(state.session.user_id));
      state.profile.digest_enabled = !!(dg && dg[0] && dg[0].enabled);
      state.profile.digest_mahalle = !dg || !dg[0] || dg[0].include_mahalle !== false;
      state.profile.digest_ilce = !dg || !dg[0] || dg[0].include_ilce !== false;
      state.profile.digest_il = !dg || !dg[0] || dg[0].include_il !== false;
    } catch (e) {
      state.profile.digest_enabled = false;
    }
    try {
      var im = await api('/rest/v1/institution_members?select=role,status,can_publish,can_create_groups,institution:institutions(id,kind,name,il,ilce,hood_id,belde,alert_scope,alert_ilce,status,verified,avatar_url,contact_phone,contact_email,contact_website)&profile_id=eq.' + encodeURIComponent(state.session.user_id) + '&status=eq.active');
      state.profile.institutions = (im || []).map(function (x) {
        var inst = x.institution;
        if (!inst) return null;
        inst.member_role = x.role;
        inst.can_publish = !!x.can_publish;
        inst.can_create_groups = x.role === 'sahip' || !!x.can_create_groups;
        return inst;
      }).filter(Boolean);
    } catch (e) {
      state.profile.institutions = [];
    }
    try {
      var bm = await api('/rest/v1/business_members?select=role,status,business:businesses(id,name,kind,address_public,hood_id,avatar_url,status,verified)&profile_id=eq.' + encodeURIComponent(state.session.user_id) + '&status=eq.active&order=created_at.desc');
      state.profile.businesses = (bm || []).map(function (x) {
        var biz = x.business;
        if (!biz || biz.status !== 'active') return null;
        biz.member_role = x.role;
        return biz;
      }).filter(Boolean);
    } catch (e) {
      state.profile.businesses = [];
    }
    if (state.businessContext && !businessContexts().some(function (b) { return b.id === state.businessContext; })) {
      state.businessContext = null;
      try { localStorage.removeItem('mh.prod.businessContext'); } catch (e2) {}
    }
    if (state.accountContext !== 'resident') {
      var ctxValid = (state.profile.institutions || []).some(function (x) {
        return x && x.id === state.accountContext && x.status === 'active' && x.verified;
      });
      if (!ctxValid) {
        state.accountContext = 'resident';
        try { localStorage.removeItem('mh.prod.accountContext'); } catch (e2) {}
      }
    }
    try {
      state.profile.passkeys = null;
      state.profile.passkey_count = null;
      if (passkeySupported() && state.session && state.session.access_token) {
        var pk = await authFetch('/auth/v1/passkeys', { headers: { Authorization: 'Bearer ' + state.session.access_token } });
        state.profile.passkeys = Array.isArray(pk) ? pk : [];
        state.profile.passkey_count = state.profile.passkeys.length;
      }
    } catch (e) {
      state.profile.passkeys = null;
      state.profile.passkey_count = null;
    }
    try {
      var vr = await api('/rest/v1/resident_verifications?select=id,status,note,applied_at,review_note&profile_id=eq.' + encodeURIComponent(state.session.user_id) + '&order=applied_at.desc&limit=1');
      state.profile.verification = vr && vr[0] ? vr[0] : null;
    } catch (e) {
      state.profile.verification = null;
    }
    try {
      var dv = await api('/rest/v1/user_devices?select=device_id,user_agent,last_seen,first_seen&profile_id=eq.' + encodeURIComponent(state.session.user_id) + '&revoked_at=is.null&order=last_seen.desc&limit=20');
      state.profile.devices = dv || [];
    } catch (e) {
      state.profile.devices = [];
    }
    return state.profile;
  }

  // ------------------------------------------------------------------
  // auth / sihirli bağlantı
  // ------------------------------------------------------------------
  var authMod = window.MHMods.auth({ needsConsent: function () { return needsConsent.apply(this, arguments); }, accountTypeLabel: function () { return accountTypeLabel.apply(this, arguments); }, getPendingAccount: function () { return getPendingAccount.apply(this, arguments); }, clearPendingAccount: function () { return clearPendingAccount.apply(this, arguments); }, startAccount: function () { return startAccount.apply(this, arguments); }, esc: function () { return esc.apply(this, arguments); }, icon: function () { return icon.apply(this, arguments); }, siteConfirm: function () { return siteConfirm.apply(this, arguments); }, toast: function () { return toast.apply(this, arguments); }, timeAgo: function () { return timeAgo.apply(this, arguments); }, publicName: function () { return publicName.apply(this, arguments); }, decodeJwt: function () { return decodeJwt.apply(this, arguments); }, saveSession: function () { return saveSession.apply(this, arguments); }, clearSession: function () { return clearSession.apply(this, arguments); }, loadStoredSession: function () { return loadStoredSession.apply(this, arguments); }, sessionExpired: function () { return sessionExpired.apply(this, arguments); }, authFetch: function () { return authFetch.apply(this, arguments); }, refreshSession: function () { return refreshSession.apply(this, arguments); }, api: function () { return api.apply(this, arguments); }, loadWriteAccess: function () { return loadWriteAccess.apply(this, arguments); }, normalizeSession: function () { return normalizeSession.apply(this, arguments); }, loadUser: function () { return loadUser.apply(this, arguments); }, loadProfile: function () { return loadProfile.apply(this, arguments); }, refreshUnreadNotifications: function () { return refreshUnreadNotifications.apply(this, arguments); }, startUnreadPolling: function () { return startUnreadPolling.apply(this, arguments); }, defaultFeedScope: function () { return defaultFeedScope.apply(this, arguments); }, renderApp: function () { return renderApp.apply(this, arguments); }, ensureDeviceGate: function () { return ensureDeviceGate.apply(this, arguments); }, loadBlockedUsers: function () { return loadBlockedUsers.apply(this, arguments); }, loadFeed: function () { return loadFeed.apply(this, arguments); }, openInstitutionApply: function () { return openInstitutionApply.apply(this, arguments); }, loadGroups: function () { return loadGroups.apply(this, arguments); }, signOut: function () { return signOut.apply(this, arguments); }, CFG: CFG, APP: APP, state: state, isAccountFrozen: function () { return isAccountFrozen.apply(this, arguments); }, renderFrozenAccount: function () { return renderFrozenAccount.apply(this, arguments); } });
  var startMfaEnrollment = authMod.startMfaEnrollment, dismissPasskeyNudge = authMod.dismissPasskeyNudge, shouldShowPasskeyNudge = authMod.shouldShowPasskeyNudge, renderPasskeyNudge = authMod.renderPasskeyNudge, openPasskeyManager = authMod.openPasskeyManager, openPasswordModal = authMod.openPasswordModal, disableMfa = authMod.disableMfa, boot = authMod.boot, authRequested = authMod.authRequested, showAuth = authMod.showAuth, stopLandingPopups = authMod.stopLandingPopups, renderLanding = authMod.renderLanding, passkeySupported = authMod.passkeySupported, loadPasskeyLibrary = authMod.loadPasskeyLibrary, passkeyRequestOptions = authMod.passkeyRequestOptions, passkeyCredentialJson = authMod.passkeyCredentialJson, newPasskeyClient = authMod.newPasskeyClient, renderAuth = authMod.renderAuth, openOnboarding = authMod.openOnboarding;

  async function markGroupNotificationsRead() {
    if (!state.session || !state.notifications || !state.notifications.unreadGroup) return;
    var now = new Date().toISOString();
    try {
      await api('/rest/v1/notifications?profile_id=eq.' + encodeURIComponent(state.session.user_id) + notifCtxParam() + '&kind=like.group_*&read_at=is.null', {
        method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ read_at: now })
      });
      (state.notifications.items || []).forEach(function (x) { if (!x.read_at && String(x.kind || '').indexOf('group_') === 0) x.read_at = now; });
      state.notifications.unread = Math.max(0, (state.notifications.unread || 0) - state.notifications.unreadGroup);
      state.notifications.unreadGroup = 0;
      updateNavBadges();
    } catch (e) {}
  }
  window.MHBadges = function () { updateNavBadges(); };

  async function markTalepNotificationsRead() {
    if (!state.session || !state.notifications || !state.notifications.unreadTalep) return;
    var now = new Date().toISOString();
    try {
      await api('/rest/v1/notifications?profile_id=eq.' + encodeURIComponent(state.session.user_id) + notifCtxParam() + '&kind=eq.complaint&read_at=is.null', {
        method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ read_at: now })
      });
      (state.notifications.items || []).forEach(function (x) { if (!x.read_at && x.kind === 'complaint') x.read_at = now; });
      state.notifications.unread = Math.max(0, (state.notifications.unread || 0) - state.notifications.unreadTalep);
      state.notifications.unreadTalep = 0;
      updateNavBadges();
    } catch (e) {}
  }

  function setBadge(sel, n, label) {
    document.querySelectorAll(sel).forEach(function (el) {
      el.textContent = n > 99 ? '99+' : String(n);
      el.style.display = n > 0 ? 'inline-flex' : 'none';
      el.setAttribute('aria-label', n + ' ' + label);
    });
  }

  function notifCtx() {
    var inst = activeInstitutionAccount();
    if (inst) return 'inst:' + inst.id;
    var biz = currentBusinessAccount();
    if (biz) return 'biz:' + biz.id;
    return 'resident';
  }
  function notifCtxParam() { return '&context=eq.' + encodeURIComponent(notifCtx()); }

  function updateNavBadges() {
    var gu = state.groupUnread || {};
    var chatN = Object.keys(gu).reduce(function (s, k) { return s + (Number(gu[k]) || 0); }, 0);
    var groupN = state.notifications.unreadGroup || 0;
    chatN += (window.MHDM ? window.MHDM.unreadForContext() : 0);
    setBadge('[data-nav-msg-badge]', chatN, 'okunmamış mesaj');
    setBadge('[data-nav-group-badge]', groupN, 'okunmamış grup bildirimi');
    setBadge('[data-nav-tab-msg-badge]', chatN + groupN, 'okunmamış mesaj ve grup bildirimi');
    var anyMenu = chatN + groupN + (state.notifications.unreadTalep || 0) > 0;
    document.querySelectorAll('[data-nav-menu-dot]').forEach(function (el) { el.hidden = !anyMenu; });
    var tn = state.notifications.unreadTalep || 0;
    document.querySelectorAll('[data-nav-talep-badge]').forEach(function (el) {
      el.textContent = tn > 99 ? '99+' : String(tn);
      el.style.display = tn > 0 ? 'inline-flex' : 'none';
      el.setAttribute('aria-label', tn + ' okunmamış talep bildirimi');
    });
    var n = state.notifications.unread || 0;
    document.querySelectorAll('[data-nav-notif-badge]').forEach(function (el) {
      el.textContent = n > 99 ? '99+' : String(n);
      el.style.display = n > 0 ? 'inline-flex' : 'none';
    });
  }

  async function refreshUnreadNotifications() {
    if (!state.session || !state.profile) return;
    try {
      var rows = await api('/rest/v1/notifications?select=id,kind&profile_id=eq.' + encodeURIComponent(state.session.user_id) + notifCtxParam() + '&read_at=is.null&limit=100');
      state.notifications.unread = (rows || []).length;
      state.notifications.unreadTalep = (rows || []).filter(function (x) { return x.kind === 'complaint'; }).length;
      state.notifications.unreadGroup = (rows || []).filter(function (x) { return String(x.kind || '').indexOf('group_') === 0; }).length;
      try {
        var gc = await api('/rest/v1/rpc/group_unread_counts', { method: 'POST', body: '{}' });
        var map = {};
        var gctx = activeGroupContext();
        (gc || []).forEach(function (x) { if (groupBelongsToContext({ institution_id: x.institution_id, business_id: x.business_id, hood_id: x.hood_id }, gctx)) map[x.group_id] = Number(x.unread) || 0; });
        if (state.messages && state.messages.chat && state.view === 'groupChat') map[state.messages.chat.groupId] = 0;
        state.groupUnread = map;
      } catch (e2) {}
      if (window.MHDM) { try { await window.MHDM.refreshUnread(); } catch (e3) {} }
      updateNavBadges();
    } catch (e) {}
  }

  function startUnreadPolling() {
    if (unreadPollTimer) return;
    unreadPollTimer = setInterval(function () { if (state.session) refreshUnreadNotifications(); }, 30000);
    if (!deviceWatchTimer) {
      deviceWatchTimer = setInterval(async function () {
        if (!state.session || !state.profile) return;
        try {
          var d = await deviceCall('check');
          if (d && d.revoked) {
            clearSession();
            renderLanding();
            toast('Bu cihazdaki oturum kapatıldı.');
          }
        } catch (e) {}
      }, 60000);
    }
  }

  var pwaDeferredPrompt = null;
  var pwaInstalled = false;
  var pwaDismissed = false;
  try { pwaDismissed = localStorage.getItem('mh.prod.pwaDismissed') === '1'; } catch (e) {}

  function pwaStandalone() {
    return (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;
  }

  function pwaIos() {
    var ua = navigator.userAgent || '';
    return /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  }

  function updatePwaUi() {
    var canShow = !pwaStandalone() && !pwaInstalled;
    document.querySelectorAll('[data-pwa-install]').forEach(function (el) {
      el.style.display = canShow ? '' : 'none';
    });
    var chip = document.getElementById('pwa-install-chip');
    if (chip) {
      var mobile = window.matchMedia && window.matchMedia('(max-width: 900px)').matches;
      chip.style.display = (canShow && !pwaDismissed && mobile) ? 'flex' : 'none';
    }
  }

  function pwaInstallHelp() {
    var ios = pwaIos();
    var text = ios
      ? 'Safari’de alttaki Paylaş simgesine dokun, menüden “Ana Ekrana Ekle”yi seç. Adı “Mahallemiz” olarak kaydedebilirsin.'
      : 'Tarayıcı menüsündeki “Uygulamayı yükle” veya “Ana ekrana ekle” seçeneğini kullan. Kurulumdan sonra Mahallemiz kendi penceresinde açılır.';
    return siteConfirm({
      title: 'Mahallemiz’i ana ekrana ekle',
      text: text,
      confirmLabel: 'Anladım',
      cancelLabel: 'Kapat'
    });
  }

  async function installMahallemizApp() {
    if (pwaStandalone() || pwaInstalled) return;
    if (pwaDeferredPrompt) {
      var prompt = pwaDeferredPrompt;
      pwaDeferredPrompt = null;
      try {
        await prompt.prompt();
        var choice = await prompt.userChoice;
        if (choice && choice.outcome === 'accepted') toast('Mahallemiz ana ekrana ekleniyor…');
        updatePwaUi();
        return;
      } catch (e) {
        pwaDeferredPrompt = null;
        updatePwaUi();
        pwaInstallHelp().catch(function () {});
        return;
      }
    }
    pwaInstallHelp().catch(function () {});
  }

  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault();
    pwaDeferredPrompt = e;
    updatePwaUi();
  });
  window.addEventListener('appinstalled', function () {
    pwaInstalled = true;
    pwaDeferredPrompt = null;
    updatePwaUi();
  });
  document.addEventListener('click', function (e) {
    var installBtn = e.target.closest && e.target.closest('[data-pwa-install]');
    if (installBtn) {
      e.preventDefault();
      installMahallemizApp();
      return;
    }
    var dismissBtn = e.target.closest && e.target.closest('[data-pwa-dismiss]');
    if (dismissBtn) {
      e.preventDefault();
      pwaDismissed = true;
      try { localStorage.setItem('mh.prod.pwaDismissed', '1'); } catch (err) {}
      updatePwaUi();
    }
  });
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('/sw.js').catch(function () {});
    });
  }
  if (window.MutationObserver) {
    new MutationObserver(function () { updatePwaUi(); }).observe(document.getElementById('app'), { childList: true });
  }

  function isBel() { var i = activeInstitutionAccount(); return !!(i && i.kind === 'belediye'); }
  function belediyeScopes() {
    var i = activeInstitutionAccount();
    if (!i || i.kind !== 'belediye') return null;
    return i.belde ? ['belde', 'ilce', 'il'] : ['ilce', 'il'];
  }
  function defaultFeedScope() {
    var bs = belediyeScopes();
    if (bs) return bs[0];
    if (activeInstitutionAccount() || currentBusinessAccount()) return 'il';
    return 'mahalle';
  }
  async function hoodInfoById(id) {
    if (!id) return null;
    var rows = await api('/rest/v1/hoods?select=id,name,il,ilce&status=eq.active&id=eq.' + encodeURIComponent(id));
    return rows && rows[0] ? rows[0] : null;
  }
  async function resolveAccountFeedHood() {
    var inst = activeInstitutionAccount();
    if (inst) {
      if (inst._feedHood) return inst._feedHood;
      if (inst.hood_id && inst.kind !== 'belediye') {
        inst._feedHood = await hoodInfoById(inst.hood_id);
        if (inst._feedHood) return inst._feedHood;
      }
      if (inst.belde && inst.ilce) {
        var byBelde = await api('/rest/v1/hoods?select=id,name,il,ilce,belde&status=eq.active&il=eq.' + encodeURIComponent(inst.il || '') + '&ilce=eq.' + encodeURIComponent(inst.ilce) + '&belde=eq.' + encodeURIComponent(inst.belde) + '&order=name.asc&limit=1');
        if (byBelde && byBelde[0]) { inst._feedHood = byBelde[0]; return inst._feedHood; }
      }
      var byIlce = await api('/rest/v1/hoods?select=id,name,il,ilce&status=eq.active&il=eq.' + encodeURIComponent(inst.il || '') + (inst.ilce ? '&ilce=eq.' + encodeURIComponent(inst.ilce) : '') + '&order=name.asc&limit=1');
      if (!byIlce || !byIlce.length) byIlce = await api('/rest/v1/hoods?select=id,name,il,ilce&status=eq.active&il=eq.' + encodeURIComponent(inst.il || '') + '&order=name.asc&limit=1');
      inst._feedHood = byIlce && byIlce[0] ? byIlce[0] : null;
      if (inst._feedHood) return inst._feedHood;
    }
    var biz = currentBusinessAccount();
    if (biz) {
      if (biz._hood) return biz._hood;
      if (biz.hood_id) {
        biz._hood = await hoodInfoById(biz.hood_id);
        if (biz._hood) return biz._hood;
      }
    }
    var p = state.profile || {};
    var viewHoodId = state.feed.guestMode && p.guest_hood_id ? p.guest_hood_id : p.active_hood_id;
    if (!viewHoodId) throw new Error('Akış için mahalle bulunamadı.');
    var hood = await hoodInfoById(viewHoodId);
    if (!hood) throw new Error('Akış konumu bulunamadı.');
    return hood;
  }
  function activeAccountVisual() {
    var p = state.profile || {};
    var hood = state.feed.hoodName || (p.active_hood_name || 'Mahalle');
    var inst = activeInstitutionAccount();
    if (inst) return { type: 'institution', icon: 'bank', title: inst.name, subtitle: 'Kurum hesabı · ' + [inst.il, inst.ilce].filter(Boolean).join(' / ') };
    var biz = currentBusinessAccount();
    if (biz) {
      var bizLoc = biz._hood ? [biz._hood.il, biz._hood.ilce].filter(Boolean).join(' / ') : (biz.address_public || hood);
      return { type: 'business', icon: 'store', title: biz.name, subtitle: 'İşletme hesabı · ' + bizLoc };
    }
    if (state.feed.guestMode) return { type: 'guest', icon: 'eye', title: p.guest_hood_name || hood, subtitle: 'Misafir görünümü · yalnızca okuma' };
    return { type: 'resident', icon: 'home', title: publicName(p.display_name), subtitle: 'Sakin hesabı · ' + hood };
  }
  function activeAccountCard() {
    var a = activeAccountVisual();
    return '<div class="prod-shell-hood prod-shell-hood--split">' +
      '<button type="button" class="prod-shell-hood-main" id="context-switcher" aria-haspopup="dialog" aria-label="Aktif hesap: ' + esc(a.title) + '. Bağlam değiştir"><span class="prod-shell-hood-ic">' + icon(a.icon, 16) + '</span>' +
      '<div><b>' + esc(a.title) + '</b><small>' + esc(a.subtitle) + '</small></div></button><button type="button" class="prod-shell-hood-gear" data-open-settings="1" aria-label="Ayarlar" title="Ayarlar">' + icon('gear', 15) + '</button></div>';
  }
  function mobileActiveAccountCard() {
    var a = activeAccountVisual();
    return '<div class="prod-ctx-active-card"><span class="prod-ctx-active-ic">' + icon(a.icon, 16) + '</span><div class="prod-ctx-active-txt"><b>' + esc(a.title) + '</b><small>' + esc(a.subtitle) + '</small></div><span class="prod-ctx-active-badge">Aktif</span><button type="button" class="prod-ctx-gear" data-ctx-settings="' + esc(currentAccountTargetId()) + '" aria-label="Aktif hesap ayarları" title="Ayarlar">' + icon('gear', 14) + '</button></div>';
  }

  var railStatsFetching = false;
  async function ensureRailStats() {
    if (railStatsFetching || state.feed.guestMode || !state.profile || !state.profile.active_hood_id) return;
    if (state.feed.stats || state.feed.railStatsTried) return;
    railStatsFetching = true;
    try {
      var hoodId = state.profile.active_hood_id;
      try {
        var st = await api('/rest/v1/rpc/hood_stats', { method: 'POST', body: JSON.stringify({ p_hood_id: hoodId }) });
        state.feed.stats = st && st[0] ? st[0] : null;
      } catch (e1) { state.feed.stats = null; }
      try {
        var rs = await api('/rest/v1/rpc/hood_region_stats', { method: 'POST', body: JSON.stringify({ p_hood_id: hoodId }) });
        state.feed.regionStats = rs || [];
      } catch (e2) { state.feed.regionStats = []; }
      state.feed.railStatsTried = true;
      renderApp();
    } finally { railStatsFetching = false; }
  }

  function renderApp() {
    stopLandingPopups();
    var p = state.profile;
    var hood = p && p.active_hood_id ? (state.feed.hoodName || 'Mahalle') : 'Mahalle';
    var isFeed = state.view === 'feed';
    var isBusinessPanel = state.view === 'businessPanel';
    var isInstitutionProfile = state.view === 'institutionProfile';
    var railViews = {
      feed: 1, mahalle: 1, kurumlar: 1, kurumlarDiger: 1, widget: 1, businesses: 1,
      groups: 1, groupDetail: 1, groupSite: 1, messages: 1, groupChat: 1,
      notifications: 1, events: 1, talep: 1, ilanlar: 1, businessPanel: 1
    };
    var shellHasRail = !!(railViews[state.view] || isInstitutionProfile);
    var acctInst = activeInstitutionAccount();
    var acctContexts = institutionContexts();
    APP.innerHTML =
      '<div class="prod-shell' + (shellHasRail ? '' : ' no-rail') + '">' +
        '<aside class="prod-shell-side">' +
          '<a class="prod-brand" href="./">' + (window.MHBrand ? window.MHBrand.logoImg(22) : '<img class="prod-brand-logo" src="/brand/logo-mark.svg" width="22" height="22" alt="">') + ' Mahallemiz</a>' +
          (window.MHTheme ? window.MHTheme.html() : '') +
          activeAccountCard() +
          '<nav class="prod-shell-nav">' + renderNavGroups() + '</nav>' +
          '<button class="prod-shell-user" id="go-profile">' +
            '<span class="prod-avatar">' + esc(initials(p.display_name)) + '</span>' +
            '<span><b>' + esc(publicName(p.display_name)) + '</b><small>' + esc(hood) + ' · ' + esc(p.user_no || 'sakin') + '</small></span>' +
            (isVerifiedResident() ? verifyBadge('✓') : '') +
          '</button>' +
          '<button type="button" class="prod-install-side" data-pwa-install="1" aria-label="Uygulamayı yükle" title="Uygulamayı yükle">' + icon('download', 16) + '<span class="prod-install-label">Uygulamayı yükle</span></button>' +
          '<button type="button" class="prod-mobile-wa" id="mobile-wa-btn" aria-label="WhatsApp ile davet et" aria-haspopup="dialog">' + icon('whatsapp', 19) + '</button>' +
          '<button type="button" class="prod-mobile-notif" id="mobile-notif-btn" aria-label="Bildirimler" aria-haspopup="dialog">' + icon('bell', 19) + '<span class="prod-nav-badge" data-nav-notif-badge style="display:none"></span></button>' +
          '<button type="button" class="prod-mobile-notif prod-mobile-settings" data-open-settings="1" aria-label="Ayarlar" title="Ayarlar">' + icon('gear', 18) + '</button>' +
          '<button type="button" class="prod-mobile-menu" id="mobile-menu-btn" aria-label="Hesap menüsü" aria-expanded="false">' +
            '<span class="prod-mobile-menu-lines" aria-hidden="true"><i></i><i></i><i></i></span><span class="prod-menu-dot" data-nav-menu-dot hidden></span>' +
            '<span class="prod-mobile-menu-initials">' + esc(initials(p.display_name)) + '</span>' +
          '</button>' +
          '<div class="prod-mobile-menu-pop" id="mobile-menu-pop" hidden>' +
            '<div class="prod-mobile-menu-user"><span class="prod-avatar">' + esc(initials(p.display_name)) + '</span><div><b>' + esc(publicName(p.display_name)) + '</b><small>' + esc(hood) + ' · ' + esc(p.user_no || 'sakin') + '</small></div><span class="prod-mobile-menu-verified">' + (isVerifiedResident() ? verifyBadge('✓') : '') + '</span>' + (currentContextInfo().id === 'home' ? '<button type="button" class="prod-mobile-menu-settings" id="mobile-menu-settings" aria-label="Ayarlar" title="Ayarlar">' + icon('gear', 15) + '</button>' : '') + '</div>' +
            '<div class="prod-mobile-menu-label">Hesap</div>' +
            '<button type="button" class="prod-mobile-menu-item" data-view="profile">' + icon('user', 16) + '<span>Profilim</span></button>' +
            '<button type="button" class="prod-mobile-menu-item" id="mobile-context-switcher">' + icon('refresh', 16) + '<span>Bağlam: ' + esc(currentContextInfo().title) + '</span></button>' +
            '<div class="prod-mobile-menu-label">Keşfet</div>' +
            (currentBusinessAccount() ? '' : '<button type="button" class="prod-mobile-menu-item" data-view="talep">' + icon('message', 16) + '<span>Talepler</span><span class="prod-nav-badge" data-nav-talep-badge style="display:none"></span></button>') +
            '<button type="button" class="prod-mobile-menu-item" data-view="events">' + icon('calendar', 16) + '<span>Etkinlikler</span></button>' +
            '<button type="button" class="prod-mobile-menu-item" data-view="mahalle">' + icon('pin', 16) + '<span>Mahallem</span></button>' +
            '<button type="button" class="prod-mobile-menu-item" data-view="widget">' + icon('layers', 16) + '<span>Widget</span></button>' +
            '<button type="button" class="prod-mobile-menu-item" data-view="groups">' + icon('users', 16) + '<span>Gruplarım</span><span class="prod-nav-badge" data-nav-group-badge style="display:none"></span></button>' +
            '<button type="button" class="prod-mobile-menu-item" data-view="messages">' + icon('message', 16) + '<span>Mesajlar</span><span class="prod-nav-badge" data-nav-msg-badge style="display:none"></span></button>' +
            '<button type="button" class="prod-mobile-menu-item" data-theme-toggle="1"><span>Açık / koyu görünüm</span></button>' +
            '<button type="button" class="prod-mobile-menu-item prod-mobile-menu-signout" id="mobile-signout">' + icon('out', 16) + '<span>Çıkış yap</span></button>' +
          '</div>' +
        '</aside>' +
        '<main class="prod-shell-main">' + renderView() + '</main>' +
        (shellHasRail ? '<aside class="prod-shell-rail">' + (isInstitutionProfile ? renderInstitutionProfileRail() : isBusinessPanel ? renderBusinessRail() : renderRail()) + '</aside>' : '') +
      '</div>' +
      mobileNotifPopHtml() +
      mobileWaPopHtml() +
      tabMenuHtml() +
      '<nav class="prod-tabbar" aria-label="Mobil menü">' +
        (hasOnlyResidentAccount()
          ? '<button type="button" data-tab-feed="1" class="' + (state.view === 'feed' ? 'on' : '') + '">' + icon('home', 19) + '<span>Akış</span></button>'
          : (function () {
            var ti = activeInstitutionAccount(), tb = currentBusinessAccount();
            var tName = ti ? ti.name : tb ? tb.name : state.feed.guestMode ? 'Misafir' : 'Sakin';
            var tIcon = ti ? 'bank' : tb ? 'store' : 'user';
            return '<button type="button" class="prod-tabbar-acct' + ((ti || tb) ? ' is-org' : '') + '" data-tab-account="1" aria-label="Aktif hesap: ' + esc(tName) + '. Hesap değiştir" title="' + esc(tName) + '">' + icon(tIcon, 19) + '<span class="prod-tabbar-acct-name">' + esc(tName) + '</span></button>';
          })()) +
        '<button type="button" data-tab-menu="kurumlar" class="' + (state.view === 'kurumlar' || state.view === 'kurumlarDiger' ? 'on' : '') + '">' + icon('bank', 19) + '<span>Kurumlar</span></button>' +
        ((!hasOnlyResidentAccount() && state.view !== 'feed') ? '<button type="button" data-tab-feed="1" class="prod-tabbar-compose" aria-label="Akışa dön">' + icon('home', 24) + '<span>Akış</span></button>' : '<button type="button" data-tab-compose="1" class="prod-tabbar-compose" aria-label="Paylaşım yaz">' + icon('plus', 24) + '<span>Yaz</span></button>') +
        '<button type="button" data-tab-menu="businesses" class="' + (state.view.indexOf('business') === 0 ? 'on' : '') + '">' + icon('store', 19) + '<span>İşletmeler</span></button>' +
        '<button type="button" data-tab-menu="messages" class="' + (state.view === 'messages' || state.view === 'dmThread' || state.view === 'groupChat' || state.view === 'groups' ? 'on' : '') + '">' + icon('message', 19) + '<span class="prod-nav-badge" data-nav-tab-msg-badge style="display:none"></span><span>Mesajlar</span><small class="prod-tabbar-sub">Gruplar</small></button>' +
      '</nav>' +
      '<div class="prod-install-chip" id="pwa-install-chip"><button type="button" class="prod-install-chip-main" data-pwa-install="1">' + icon('download', 16) + '<span>Uygulamayı yükle</span></button><button type="button" class="prod-install-chip-x" data-pwa-dismiss="1" aria-label="Kapat">' + icon('x', 12) + '</button></div>';
    document.getElementById('go-profile').onclick = function () { go('profile'); };
    var contextSwitcher = document.getElementById('context-switcher');
    if (contextSwitcher) contextSwitcher.onclick = function () { openContextSwitcher(contextSwitcher); };
    var railContextSwitcher = document.getElementById('rail-context-switcher');
    if (railContextSwitcher) railContextSwitcher.onclick = function () { openContextSwitcher(railContextSwitcher); };
    document.querySelectorAll('[data-rail-biz]').forEach(function (b) {
      b.onclick = async function () {
        state.businessContext = b.dataset.railBiz;
        try { localStorage.setItem('mh.prod.businessContext', b.dataset.railBiz); } catch (e2) {}
        state.accountContext = 'resident';
        try { localStorage.removeItem('mh.prod.accountContext'); } catch (e) {}
        state.feed.guestMode = false;
        state.feed.scope = 'il';
        state.view = 'feed';
        await loadFeed();
        renderApp();
        toast('İşletme bağlamına geçildi.');
      };
    });
    document.querySelectorAll('[data-view]').forEach(function (b) {
      b.onclick = function () { go(b.dataset.view); };
    });
    document.querySelectorAll('[data-nav-toggle]').forEach(function (b) {
      b.onclick = function () {
        state.navOpen = state.navOpen === b.dataset.navToggle ? null : b.dataset.navToggle;
        renderApp();
      };
    });
    document.querySelectorAll('[data-nav-item]').forEach(function (b) {
      b.onclick = function () { runNavItem(b); };
    });
    var accountTab = document.querySelector('[data-tab-account]');
    if (accountTab) accountTab.onclick = function () { state.tabMenu = null; openContextSwitcher(accountTab); };
    var feedTab = document.querySelector('[data-tab-feed]');
    if (feedTab) feedTab.onclick = function () {
      state.tabMenu = null;
      state.mobileNotifOpen = false;
      if (state.view === 'feed') { window.scrollTo({ top: 0, behavior: 'smooth' }); return; }
      go('feed');
    };
    document.querySelectorAll('[data-tab-go]').forEach(function (b) {
      b.onclick = function () { state.tabMenu = null; go(b.dataset.tabGo); };
    });
    var composeTab = document.querySelector('[data-tab-compose]');
    if (composeTab) composeTab.onclick = function (e) { e.preventDefault(); e.stopPropagation(); openMobileCompose(); };
    document.querySelectorAll('[data-tab-menu]').forEach(function (b) {
      b.onclick = function () { openMobileTab(b.dataset.tabMenu); };
    });
    document.querySelectorAll('[data-tabmenu-close]').forEach(function (b) {
      b.onclick = function () { state.tabMenu = null; renderApp(); };
    });
    document.querySelectorAll('[data-message-tab]').forEach(function (b) {
      b.onclick = function () { state.messageTab = b.dataset.messageTab; renderApp(); };
    });
    document.querySelectorAll('[data-mobile-inst]').forEach(function (b) {
      b.onclick = function () { state.tabMenu = null; openInstitutionInfo(b.dataset.mobileInst); };
    });
    document.querySelectorAll('[data-mobile-other-inst]').forEach(function (b) {
      b.onclick = function () { state.tabMenu = null; loadOtherInstitutions(); };
    });
    document.querySelectorAll('[data-mobile-chat]').forEach(function (b) {
      b.onclick = function () { state.tabMenu = null; openGroupChat(b.dataset.mobileChat, b.dataset.mobileName, 'messages', b.dataset.mobileKind || ''); };
    });
    document.querySelectorAll('[data-mobile-group]').forEach(function (b) {
      b.onclick = function () { state.tabMenu = null; openGroupDetail(b.dataset.mobileGroup); };
    });
    document.querySelectorAll('[data-mobile-biz-apply]').forEach(function (b) {
      b.onclick = function () { state.tabMenu = null; go('businessApply'); };
    });
    document.querySelectorAll('[data-mobile-biz-all]').forEach(function (b) {
      b.onclick = function () { state.tabMenu = null; go('businesses'); };
    });
    document.querySelectorAll('[data-mobile-more]').forEach(function (b) {
      b.onclick = function () { state.tabMenu = null; go(b.dataset.mobileMore); };
    });
    var mobileNotifBtn = document.getElementById('mobile-notif-btn');
    if (mobileNotifBtn) mobileNotifBtn.onclick = function () {
      state.mobileNotifOpen = !state.mobileNotifOpen;
      state.mobileWaOpen = false;
      renderApp();
      if (state.mobileNotifOpen) loadNotifications().then(renderApp);
    };
    var mobileWaBtn = document.getElementById('mobile-wa-btn');
    if (mobileWaBtn) mobileWaBtn.onclick = function () {
      state.mobileWaOpen = !state.mobileWaOpen;
      state.mobileNotifOpen = false;
      renderApp();
    };
    document.querySelectorAll('[data-mobile-wa-close]').forEach(function (b) {
      b.onclick = function () {
        state.mobileWaOpen = false;
        if (b.tagName === 'A') { setTimeout(function () { renderApp(); }, 120); return; }
        renderApp();
      };
    });
    document.querySelectorAll('[data-mobile-notif-close]').forEach(function (b) {
      b.onclick = function () { state.mobileNotifOpen = false; renderApp(); };
    });
    document.querySelectorAll('[data-mobile-notif-open]').forEach(function (b) {
      b.onclick = function () { state.mobileNotifOpen = false; go('notifications'); };
    });
    var mobileMenuSettings = document.getElementById('mobile-menu-settings');
    if (mobileMenuSettings) mobileMenuSettings.onclick = function (e) {
      e.preventDefault();
      e.stopPropagation();
      state.profileMode = 'settings';
      state.view = 'profile';
      renderApp();
    };
    var mobileMenuBtn = document.getElementById('mobile-menu-btn');
    var mobileMenuPop = document.getElementById('mobile-menu-pop');
    if (mobileMenuBtn && mobileMenuPop) {
      mobileMenuBtn.onclick = function (e) {
        e.stopPropagation();
        var willOpen = mobileMenuPop.hidden;
        mobileMenuPop.hidden = !willOpen;
        mobileMenuBtn.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
      };
    }
    var mobileContextSwitcher = document.getElementById('mobile-context-switcher');
    if (mobileContextSwitcher) mobileContextSwitcher.onclick = function (e) {
      e.stopPropagation();
      if (mobileMenuPop) mobileMenuPop.hidden = true;
      if (mobileMenuBtn) mobileMenuBtn.setAttribute('aria-expanded', 'false');
      openContextSwitcher(mobileContextSwitcher);
    };
    var mobileSignout = document.getElementById('mobile-signout');
    if (mobileSignout) mobileSignout.onclick = async function () { var ok = await siteConfirm({ title: 'Çıkış yapılsın mı?', text: 'Bu cihazdaki oturumun kapatılacak. Yeniden giriş yapman gerekecek.', confirmLabel: 'Çıkış yap', cancelLabel: 'Vazgeç', danger: true }); if (ok) signOut(); };
    bindView();
    bindFeedInteractions();
    if (shellHasRail) setTimeout(ensureRailStats, 0);
  }

  function railInviteCard() {
    return '<section class="prod-rail-card prod-rail-invite">' +
      '<div class="prod-rail-invite-top"><span class="prod-rail-invite-ic">' + icon('users', 20) + '</span><div><h3>Mahallene komşu davet et</h3><p>WhatsApp’tan tek dokunuşla paylaş; mahallen büyüsün.</p></div></div>' +
      '<a class="prod-btn sm" href="' + whatsappInviteUrl() + '" target="_blank" rel="noopener">WhatsApp’tan davet et</a></section>';
  }

  function railSocialCard() {
    return '<section class="prod-rail-card prod-rail-social"><h3>Bizi takip et</h3>' +
      '<p class="prod-rail-sub">Mahallemiz’den haberler, yeni mahalleler ve etkinlikler.</p>' +
      '<div class="prod-rail-social-links">' +
        '<a class="prod-rail-social-link" href="https://x.com/mahallemiznet" target="_blank" rel="me noopener" aria-label="Mahallemiz X hesabı"><span class="prod-rail-social-ic x">' + icon('x', 15) + '</span><span><b>X</b><small>@mahallemiznet</small></span>' + icon('arrow', 13) + '</a>' +
        '<a class="prod-rail-social-link" href="https://www.instagram.com/mahallemiz_net/" target="_blank" rel="me noopener" aria-label="Mahallemiz Instagram hesabı"><span class="prod-rail-social-ic instagram">' + icon('instagram', 15) + '</span><span><b>Instagram</b><small>@mahallemiz_net</small></span>' + icon('arrow', 13) + '</a>' +
        '<a class="prod-rail-social-link" href="https://www.facebook.com/mahallemiznet/" target="_blank" rel="me noopener" aria-label="Mahallemiz Facebook sayfası"><span class="prod-rail-social-ic facebook">' + icon('facebook', 15) + '</span><span><b>Facebook</b><small>Mahallemiz</small></span>' + icon('arrow', 13) + '</a>' +
        '<a class="prod-rail-social-link" href="https://www.tiktok.com/@mahallemiz.net" target="_blank" rel="me noopener" aria-label="Mahallemiz TikTok hesabı"><span class="prod-rail-social-ic tiktok">' + icon('tiktok', 15) + '</span><span><b>TikTok</b><small>Mahallemiz</small></span>' + icon('arrow', 13) + '</a>' +
        '<a class="prod-rail-social-link" href="https://www.youtube.com/@mahallemiznet" target="_blank" rel="me noopener" aria-label="Mahallemiz YouTube kanalı"><span class="prod-rail-social-ic youtube">' + icon('youtube', 15) + '</span><span><b>YouTube</b><small>@mahallemiznet</small></span>' + icon('arrow', 13) + '</a>' +
      '</div></section>';
  }

  function renderRail() {
    if (state.feed.guestMode) {
      return '<section class="prod-rail-card"><h3>Misafir mahalle</h3><p class="prod-rail-sub">' + esc(state.feed.hoodName || 'Mahalle') + '</p><p class="prod-sub" style="margin:0 0 10px">Misafir görünümde yalnızca okuyabilirsin; paylaşım ve yorum yapılamaz.</p><button class="prod-btn ghost sm" id="leave-guest-rail" type="button">Ana mahalleme dön</button></section>' +
        railInviteCard() + railSocialCard();
    }
    var s = state.feed.stats;
    var rs = state.feed.regionStats || [];
    var labels = { mahalle: 'Mahalle', ilce: 'İlçe', il: 'İl' };
    function num(n) { return Number(n || 0).toLocaleString('tr-TR'); }
    var regionTable = rs.length
      ? '<table class="prod-region-table"><thead><tr><th>Bölge</th><th>Sakin</th><th>Onaylı</th><th>Gönderi</th><th>İşl.</th><th>Kurum</th></tr></thead><tbody>' +
        rs.map(function (r) {
          return '<tr class="' + (state.feed.scope === r.scope ? 'on' : '') + '"><th><b>' + esc(labels[r.scope] || r.scope) + '</b><small>' + esc(r.label || '') + '</small></th>' +
            '<td>' + num(r.residents) + '</td><td>' + num(r.verified_residents) + '</td><td>' + num(r.posts) + '</td><td>' + num(r.businesses) + '</td><td>' + num(r.institutions) + '</td></tr>';
        }).join('') + '</tbody></table>'
      : (s
        ? '<div class="prod-stat-grid">' +
            '<div><b>' + num(s.residents) + '</b><span>Sakin</span></div>' +
            '<div><b>' + num(s.verified_residents) + '</b><span>Onaylı sakin</span></div>' +
            '<div><b>' + num(s.posts) + '</b><span>Gönderi</span></div>' +
            '<div><b>' + num(s.businesses) + '</b><span>İşletme</span></div>' +
            '<div><b>' + num(s.institutions) + '</b><span>Kurum</span></div>' +
          '</div>'
        : '<div class="prod-empty" style="padding:14px 0 2px">İstatistikler yükleniyor…</div>');
    return '<section class="prod-rail-card"><h3>Bölge istatistikleri</h3>' +
      '<p class="prod-rail-sub">Mahalle · İlçe · İl</p>' +
      regionTable +
      '</section>' +
      railInviteCard() +
      railSocialCard() +
      '<section class="prod-rail-card"><h3>Mahalle işletmeleri</h3>' +
      '<p>Gerçek esnafı bul; işletme sahibiysen sakin hesabınla vergi levhanı yükleyerek başvur.</p>' +
      '<button class="prod-btn ghost sm" data-view="businesses">İşletmelere git</button></section>' +
      '<section class="prod-rail-card"><h3>Etkinlik takvimi</h3><p>Mahallendeki yaklaşan etkinlikleri ve katılım durumlarını gör.</p><button class="prod-btn ghost sm" data-view="events">Etkinlikleri gör</button></section>';
  }

  function renderInstitutionProfileRail() {
    var p = state.instProfile || {};
    var x = p.row || {};
    var members = (p.data && p.data.members) ? p.data.members.length : 0;
    var avatar = x.id ? instAvatar(x) : icon('bank', 18);
    var body = p.loading
      ? '<div class="prod-empty" style="padding:12px 0 2px">Kurum yükleniyor…</div>'
      : '<div class="prod-rail-inst-card"><span class="prod-rail-inst-avatar">' + avatar + '</span><div><b>' + esc(x.name || 'Kurum') + '</b><small>' + esc([x.il, x.ilce].filter(Boolean).join(' / ')) + '</small><span class="prod-rail-inst-badge">' + (x.verified ? 'Onaylı kurum' : 'Kurum') + '</span></div></div>' +
        '<div class="prod-rail-inst-meta"><span><b>' + members + '</b><small>Ekip üyesi</small></span><span><b>' + esc(x.kind === 'belediye' ? 'Belediye' : 'Muhtar') + '</b><small>Hesap türü</small></span></div>';
    return '<section class="prod-rail-card"><h3>Kurum hesabı</h3><p class="prod-rail-sub">Yönetim merkezi</p>' + body +
      '<div class="prod-row" style="margin-top:9px"><button class="prod-btn ghost sm" type="button" data-inst-back="1">Profile dön</button><button class="prod-btn ghost sm" type="button" data-view="kurumlar">Kurumlar</button></div></section>' +
      railInviteCard() + railSocialCard() +
      '<section class="prod-rail-card"><h3>Kurum yönetimi</h3><p>Kurum adına paylaşım yap, ekibini yönet ve paylaşım kayıtlarını görüntüle.</p></section>';
  }

  function renderView() {
    if (state.view === 'onboarding') return '';
    if (state.view === 'businesses') return renderBusinesses();
    if (state.view === 'businessApply') return renderBusinessApply();
    if (state.view === 'businessPanel') return renderBusinessPanel();
    if (state.view === 'businessSite') return renderBusinessSiteEditor();
    if (state.view === 'institutionProfile') return renderInstitutionProfile();
    if (state.view === 'institutionApply') return renderInstitutionApply();
    if (state.view === 'verificationApply') return renderVerificationApply();
    if (state.view === 'mahalle') return renderMahalle();
    if (state.view === 'kurumlar') return renderKurumlar();
    if (state.view === 'kurumlarDiger') return renderOtherInstitutions();
    if (state.view === 'widget') return renderWidget();
    if (state.view === 'groups') return renderGroups();
    if (state.view === 'groupDetail') return renderGroupDetail();
    if (state.view === 'groupSite') return renderGroupSite();
    if (state.view === 'messages') return (state.dm && state.dm.tab === 'groups') ? renderMessages() : dmMod.renderInbox();
    if (state.view === 'dmThread') return dmMod.renderThread();
    if (state.view === 'groupChat') return renderGroupChat();
    if (state.view === 'notifications') return renderNotifications();
    if (state.view === 'events') return renderEvents();
    if (state.view === 'talep' && currentBusinessAccount()) return '<div class="prod-page-h"><div><p class="prod-eyebrow">Talepler</p><h1 class="prod-title">Talepler</h1><p class="prod-sub">Belediye ve muhtarlığa talep, sakin hesabından açılır ve takip edilir. İşletme hesabının talep kutusu yoktur.</p></div></div><section class="prod-card"><div class="prod-empty"><b>' + esc(currentBusinessAccount().name) + ' hesabındasın</b>Kendi taleplerini görmek ya da yeni talep açmak için sakin hesabına geç.<div class="prod-row" style="justify-content:center;margin-top:12px"><button class="prod-btn sm" type="button" data-switch-ctx="home">Sakin hesabına geç</button></div></div></section>';
    if (state.view === 'talep') return complaintsMod.render();
    if (state.view === 'ilanlar') return jobsMod.render();
    if (state.view === 'admin') return renderAdmin();
    if (state.view === 'account') return accountMod.render();
    if (state.view === 'profile') return renderProfile();
    return renderFeed();
  }

  function go(view) {
    if (view === 'businessApply' && (activeInstitutionAccount() || currentBusinessAccount())) view = 'businesses';
    var keepTabScroll = (state.view === 'businesses' || state.view === 'ilanlar') && (view === 'businesses' || view === 'ilanlar');
    var tabScrollY = keepTabScroll ? window.scrollY : 0;
    state.view = view;
    state.tabMenu = null;
    state.navOpen = navGroupOfView(view);
    function restoreTabScroll() {
      if (!keepTabScroll) return;
      requestAnimationFrame(function () {
        window.scrollTo(0, tabScrollY);
        setTimeout(function () { window.scrollTo(0, tabScrollY); }, 0);
      });
    }
    if (view === 'feed') { state.feed.scope = defaultFeedScope(); loadFeed().then(renderApp); return; }
    if (view === 'businesses') {
      loadBusinesses().then(function () { renderApp(); restoreTabScroll(); });
      return;
    }
    if (view === 'businessApply') { renderApp(); return; }
    if (view === 'businessPanel') { renderApp(); return; }
    if (view === 'mahalle') { loadMahalle().then(renderApp); return; }
    if (view === 'kurumlar') { loadKurumlar().then(renderApp); return; }
    if (view === 'kurumlarDiger') { loadOtherInstitutions(); return; }
    if (view === 'widget') { loadWidget().then(renderApp); return; }
    if (view === 'groups') { loadGroups().then(renderApp); markGroupNotificationsRead(); return; }
    if (view === 'profile') { state.profileMode = 'activity'; loadProfilePosts().then(renderApp); return; }
    if (view === 'notifications') { loadNotifications().then(renderApp); return; }
    if (view === 'events') { loadEvents().then(renderApp); return; }
    if (view === 'talep') { renderApp(); if (!currentBusinessAccount()) complaintsMod.load().then(renderApp); markTalepNotificationsRead(); return; }
    if (view === 'ilanlar') {
      renderApp();
      jobsMod.load().then(function () { renderApp(); restoreTabScroll(); });
      return;
    }
    if (view === 'messages') { dmMod.stopPoll(); loadMessages().then(renderApp); dmMod.loadInbox().then(renderApp); return; }
    if (view === 'admin') { loadAdmin().then(renderApp); return; }
    renderApp();
  }

  // ------------------------------------------------------------------
  // akış
  // ------------------------------------------------------------------
  function getDeviceId() {
    try {
      var key = 'mh.device.id.v1';
      var id = localStorage.getItem(key);
      if (!id) {
        id = (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : (Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 14));
        localStorage.setItem(key, id);
      }
      return id;
    } catch (e) { return ''; }
  }

  function deviceLabel(ua) {
    var u = String(ua || '');
    if (/iPhone|iPad|iPod/i.test(u)) return 'iPhone / iPad';
    if (/Android/i.test(u)) return 'Android cihaz';
    if (/Windows/i.test(u)) return 'Windows bilgisayar';
    if (/Macintosh|Mac OS/i.test(u)) return 'Mac bilgisayar';
    if (/Linux/i.test(u)) return 'Linux bilgisayar';
    return 'Bilinmeyen cihaz';
  }

  async function deviceCall(action) {
    var deviceId = getDeviceId();
    if (!deviceId || !state.session) return null;
    var res = await fetch('/api/security/device', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + state.session.access_token },
      body: JSON.stringify({ device_id: deviceId, action: action || 'check' })
    });
    var data = await res.json().catch(function () { return {}; });
    if (!res.ok) throw new Error(data.error || 'Cihaz doğrulanamadı.');
    return data;
  }

  async function trustDevice() {
    try { return await deviceCall('trust'); } catch (e) { return null; }
  }

  function resolvePasswordGate(value) {
    if (state._passwordResolve) { var r = state._passwordResolve; state._passwordResolve = null; r(value); }
  }

  function renderPasswordGate(errorText) {
    APP.innerHTML =
      '<div class="prod-top"><div class="prod-top-in"><a class="prod-brand" href="./">' + (window.MHBrand ? window.MHBrand.logoImg(22) : '<img class="prod-brand-logo" src="/brand/logo-mark.svg" width="22" height="22" alt="">') + ' Mahallemiz</a>' +
        '<div class="prod-top-actions"><button class="prod-btn ghost sm" id="device-signout" type="button">Çıkış</button></div></div></div>' +
      '<main class="prod-main"><div class="prod-auth-wrap mfa-gate-wrap password-gate-wrap">' +
        '<span class="mfa-gate-icon">' + icon('lock', 27) + '</span>' +
        '<p class="prod-eyebrow">Yeni cihaz doğrulaması</p><h1 class="prod-title">Cihazı doğrula</h1>' +
        '<p class="prod-sub">Bu cihazı daha önce görmedik. Güvenliğin için Mahallemiz parolanı gir.</p>' +
        '<section class="prod-card mfa-gate-card"><form id="device-password-form">' +
          '<div class="mfa-gate-app-row"><span class="mfa-gate-app-ic">' + icon('shield', 17) + '</span><div><b>Mahallemiz parolası</b><small>Yalnızca senin bildiğin giriş parolası</small></div><span class="prod-badge">Yeni cihaz</span></div>' +
          '<label class="mfa-gate-label" for="device-password">Parola</label>' +
          '<input class="prod-input" id="device-password" type="password" autocomplete="current-password" required>' +
          (errorText ? '<p class="prod-error" id="device-password-error">' + esc(errorText) + '</p>' : '<p class="prod-error" id="device-password-error" hidden></p>') +
          '<button class="prod-btn mfa-gate-submit" id="device-password-submit" type="submit">Cihazı doğrula</button>' +
        '</form></section>' +
        '<p class="prod-note">Parolanı hatırlamıyorsan <a href="mailto:destek@mahallemiz.net?subject=Mahallemiz%20parola%20deste%C4%9Fi">destek@mahallemiz.net</a> adresine yaz.</p>' +
      '</div></main>';
    document.getElementById('device-signout').onclick = function () { clearSession(); renderLanding(); };
    var form = document.getElementById('device-password-form');
    var btn = document.getElementById('device-password-submit');
    var err = document.getElementById('device-password-error');
    var attempts = 0;
    form.onsubmit = async function (e) {
      e.preventDefault();
      var pwd = document.getElementById('device-password').value || '';
      if (!pwd) { err.hidden = false; err.textContent = 'Parolanı gir.'; return; }
      btn.disabled = true;
      err.hidden = true;
      try {
        await authFetch('/auth/v1/token?grant_type=password', { method: 'POST', body: JSON.stringify({ email: state.user && state.user.email, password: pwd }) });
        await trustDevice();
        resolvePasswordGate(true);
      } catch (ex) {
        attempts++;
        btn.disabled = false;
        err.hidden = false;
        err.textContent = 'Parola doğrulanamadı. Tekrar dene.';
        if (attempts >= 5) { clearSession(); renderLanding(); resolvePasswordGate(false); }
      }
    };
    setTimeout(function () { var i = document.getElementById('device-password'); if (i) i.focus(); }, 40);
  }

  async function ensureDeviceGate() {
    try {
      var data = await deviceCall('check');
      if (data && data.revoked) {
        clearSession();
        renderLanding();
        toast('Bu cihazdaki oturum kapatıldı.');
        return false;
      }
      if (!data || !data.new_device) return true;
      if (!data.password_set) {
        await trustDevice();
        toast('Yeni cihaz kaydedildi.');
        return true;
      }
      state._passwordResolve = null;
      return await new Promise(function (resolve) {
        state._passwordResolve = resolve;
        renderPasswordGate('');
      });
    } catch (e) { return true; }
  }

  async function loadBlockedUsers() {
    if (!state.session || !state.profile) return;
    try {
      var rows = await api('/rest/v1/rpc/my_blocked_users', { method: 'POST', body: '{}' });
      state.blockedUsers = rows || [];
      state.blockedIds = {};
      state.blockedUsers.forEach(function (u) { state.blockedIds[u.blocked_id] = true; });
    } catch (e) {
      state.blockedUsers = [];
      state.blockedIds = {};
    }
    if (window.MHAccount) { try { await window.MHAccount.loadMine(); } catch (e2) {} }
  }

  var FEED_PAGE_SIZE = 20;
  var feedMoreObserver = null;

  function mapFeedRows(rows) {
    return (rows || []).map(function (r) {
      if (r.institution_id) {
        r.institution = { id: r.institution_id, name: r.institution_name, kind: r.institution_kind, avatar_url: r.institution_avatar_url, verified: r.institution_verified };
      }
      if (r.business_id) {
        r.business = { id: r.business_id, name: r.business_name, kind: r.business_kind, avatar_url: r.business_avatar_url, verified: r.business_verified };
      }
      return r;
    });
  }

  function trackPostViews(rows) {
    if (!rows || !rows.length) return;
    var key = 'mh.prod.viewedPosts.v1';
    var seen = {};
    try { seen = JSON.parse(localStorage.getItem(key) || '{}') || {}; } catch (e) { seen = {}; }
    var fresh = [];
    rows.forEach(function (p) { if (p && p.id && !seen[p.id]) fresh.push(p.id); });
    if (!fresh.length) return;
    fresh.forEach(function (id) { seen[id] = Date.now(); });
    var keys = Object.keys(seen);
    if (keys.length > 2000) {
      keys.sort(function (a, b) { return seen[a] - seen[b]; });
      keys.slice(0, keys.length - 2000).forEach(function (id) { delete seen[id]; });
    }
    try { localStorage.setItem(key, JSON.stringify(seen)); } catch (e) {}
    api('/rest/v1/rpc/record_post_views', { method: 'POST', body: JSON.stringify({ p_post_ids: fresh }) }).catch(function () {});
  }

  function feedCursor(row) {
    return row ? { created_at: row.created_at, id: row.id } : null;
  }

  async function hydratePollRows(rows) {
    var pollRows = (rows || []).filter(function (p) { return p && p.poll_options && Array.isArray(p.poll_options) && p.poll_options.length; });
    if (!pollRows.length) return rows;
    var ids = pollRows.map(function (p) { return p.id; }).join(',');
    try {
      var metas = await api('/rest/v1/posts?select=id,poll_multiple&id=in.(' + ids + ')');
      var votes = await api('/rest/v1/post_poll_votes?select=post_id,option_index&post_id=in.(' + ids + ')&profile_id=eq.' + encodeURIComponent(state.session.user_id));
      var metaMap = {}, voteMap = {};
      (metas || []).forEach(function (m) { metaMap[m.id] = !!m.poll_multiple; });
      (votes || []).forEach(function (v) {
        if (!voteMap[v.post_id]) voteMap[v.post_id] = [];
        voteMap[v.post_id].push(Number(v.option_index));
      });
      pollRows.forEach(function (p) {
        p.poll_multiple = !!metaMap[p.id];
        p.poll_my_votes = voteMap[p.id] || [];
        p.poll_my_vote = p.poll_my_votes.length ? p.poll_my_votes[0] : null;
      });
    } catch (e) {
      pollRows.forEach(function (p) {
        p.poll_multiple = !!p.poll_multiple;
        p.poll_my_votes = p.poll_my_vote == null ? [] : [Number(p.poll_my_vote)];
      });
    }
    return rows;
  }

  async function fetchFeedPage(cursor, limit) {
    var viewHoodId = state.feed.baseHoodId;
    if (!viewHoodId) throw new Error('Mahalle seçilmedi.');
    var body = {
      p_hood_id: viewHoodId,
      p_scope: state.feed.scope || 'mahalle',
      p_limit: limit || FEED_PAGE_SIZE
    };
    if (cursor) {
      body.p_before_created_at = cursor.created_at;
      body.p_before_id = cursor.id;
    }
    var rows = await api('/rest/v1/rpc/hood_scope_feed_page', { method: 'POST', body: JSON.stringify(body) });
    var mapped = mapFeedRows(rows);
    await hydratePollRows(mapped);
    await hydrateHelpOffers(mapped);
    await hydrateAcknowledgements(mapped);
    return mapped;
  }

  async function hydrateHelpOffers(rows) {
    var ids = (rows || []).filter(function (p) { return p.category === 'yardim'; }).map(function (p) { return p.id; });
    if (!ids.length) return;
    try {
      var summary = await api('/rest/v1/rpc/help_offer_summary', { method: 'POST', body: JSON.stringify({ p_post_ids: ids }) });
      var map = {};
      (summary || []).forEach(function (x) { map[x.post_id] = x; });
      rows.forEach(function (p) {
        if (p.category !== 'yardim') return;
        var x = map[p.id];
        p.help_offers_count = x ? Number(x.count) || 0 : 0;
        p.help_my_offer = !!(x && x.mine);
      });
    } catch (e) {
      rows.forEach(function (p) { if (p.category === 'yardim') { p.help_offers_count = 0; p.help_my_offer = false; } });
    }
  }

  async function hydrateAcknowledgements(rows) {
    var ids = (rows || []).filter(function (p) { return p.institution_id || p.official_alert; }).map(function (p) { return p.id; });
    if (!ids.length) return;
    try {
      var summary = await api('/rest/v1/rpc/acknowledgement_summary', { method: 'POST', body: JSON.stringify({ p_post_ids: ids }) });
      var map = {};
      (summary || []).forEach(function (x) { map[x.post_id] = x; });
      rows.forEach(function (p) {
        if (!p.institution_id && !p.official_alert) return;
        var x = map[p.id];
        p.ack_count = x ? Number(x.count) || 0 : 0;
        p.ack_mine = !!(x && x.mine);
      });
    } catch (e) {
      rows.forEach(function (p) { if (p.institution_id || p.official_alert) { p.ack_count = 0; p.ack_mine = false; } });
    }
  }

  async function loadMoreFeed() {
    var f = state.feed;
    if (f.loadingMore || f.loading || !f.hasMore || !f.nextCursor) return;
    var scrollY = window.scrollY;
    f.loadingMore = true;
    f.loadMoreError = '';
    var btn = document.getElementById('feed-load-more');
    if (btn) { btn.disabled = true; btn.textContent = 'Yükleniyor…'; }
    try {
      var rows = await fetchFeedPage(f.nextCursor, FEED_PAGE_SIZE);
      var existing = {};
      (f.posts || []).forEach(function (p) { existing[p.id] = true; });
      var added = 0;
      rows.forEach(function (p) {
        if (!existing[p.id]) { f.posts.push(p); existing[p.id] = true; added++; }
      });
      f.hasMore = rows.length >= FEED_PAGE_SIZE;
      f.nextCursor = rows.length ? feedCursor(rows[rows.length - 1]) : null;
      trackPostViews(rows);
      f.loadingMore = false;
      renderApp();
      requestAnimationFrame(function () { window.scrollTo(0, scrollY); });
    } catch (e) {
      f.loadingMore = false;
      f.loadMoreError = e.message || 'Daha fazla gönderi yüklenemedi.';
      renderApp();
    }
  }

  async function loadFeed(opts) {
    var withStats = !opts || opts.withStats !== false;
    state.feed.loading = true;
    state.feed.error = '';
    try {
      var p = state.profile;
      var feedCtx = activeInstitutionAccount();
      var feedBiz = currentBusinessAccount();
      var contextKey = feedCtx ? 'inst:' + feedCtx.id : feedBiz ? 'biz:' + feedBiz.id : state.feed.guestMode ? 'guest' : 'home';
      if (state.feed.contextKey !== contextKey) {
        state.feed.contextKey = contextKey;
        state.feed.scope = defaultFeedScope();
        state.feed.baseHoodId = null;
      }
      var baseHood = await resolveAccountFeedHood();
      var viewHoodId = baseHood.id;
      state.feed.baseHoodId = viewHoodId;
      state.feed.hoodName = baseHood.name || '';
      state.feed.hoodIl = baseHood.il || '';
      state.feed.hoodIlce = baseHood.ilce || '';
      state.feed.viewHoodId = viewHoodId;
      var feedRows = await fetchFeedPage(null, FEED_PAGE_SIZE);
      state.feed.posts = feedRows;
      trackPostViews(feedRows);
      state.feed.hasMore = feedRows.length >= FEED_PAGE_SIZE;
      state.feed.nextCursor = feedRows.length ? feedCursor(feedRows[feedRows.length - 1]) : null;
      state.feed.loadingMore = false;
      state.feed.loadMoreError = '';
    if (withStats && !state.feed.guestMode && !activeInstitutionAccount() && !currentBusinessAccount()) {
      try {
        var st = await api('/rest/v1/rpc/hood_stats', { method: 'POST', body: JSON.stringify({ p_hood_id: p.active_hood_id }) });
        state.feed.stats = st && st[0] ? st[0] : null;
      } catch (e) {
        state.feed.stats = null;
      }
      try {
        var rs = await api('/rest/v1/rpc/hood_region_stats', { method: 'POST', body: JSON.stringify({ p_hood_id: p.active_hood_id }) });
        state.feed.regionStats = rs || [];
      } catch (e) {
        state.feed.regionStats = [];
      }
    } else if (state.feed.guestMode) {
      state.feed.stats = null;
      state.feed.regionStats = [];
    }
    } catch (e) {
      state.feed.error = e.message || 'Akış yüklenemedi.';
      state.feed.hasMore = false;
      state.feed.nextCursor = null;
    } finally {
      state.feed.loading = false;
    }
  }

  async function setFeedScope(scope) {
    if (scope !== 'mahalle' && scope !== 'belde' && scope !== 'ilce' && scope !== 'il') return;
    if (scope === state.feed.scope || state.feed.switching) return;
    state.feed.switching = true;
    state.view = 'feed';
    state.feed.scope = scope;
    state.feed.error = '';
    state.feed.posts = [];
    state.feed.loading = true;
    try {
      renderApp();
      window.scrollTo(0, 0);
      await loadFeed({ withStats: false });
      renderApp();
    } catch (e) {
      state.feed.error = e.message || 'Akış yüklenemedi.';
      renderApp();
    } finally {
      state.feed.switching = false;
    }
  }

  async function loadWideScope(scope) {
    state.feed.scopeLoading = true;
    state.feed.scopeError = '';
    state.feed.wide = null;
    state.view = 'feed';
    renderApp();
    try {
      var h = await fetchHoodMeta();
      if (!h) throw new Error('Mahalle bulunamadı.');
      state.feed.hoodName = h.name;
      state.feed.hoodIl = h.il;
      state.feed.hoodIlce = h.ilce;
      var params = 'select=id,name,kind,il,ilce,hood_id,verified,avatar_url&status=eq.active&il=eq.' + encodeURIComponent(h.il);
      if (scope !== 'il') params += '&ilce=eq.' + encodeURIComponent(h.ilce);
      var institutions = await api('/rest/v1/institutions?' + params + '&order=name.asc&limit=200');
      state.feed.wide = { scope: scope, il: h.il, ilce: h.ilce, institutions: institutions || [] };
    } catch (e) {
      state.feed.scopeError = e.message || 'Kapsam yüklenemedi.';
    } finally {
      state.feed.scopeLoading = false;
      renderApp();
    }
  }

  function renderWideScope(scope) {
    if (state.feed.scopeLoading) return '<div class="prod-card"><div class="prod-empty">Kurumlar yükleniyor…</div></div>';
    if (state.feed.scopeError) return '<div class="prod-card"><p class="prod-error">' + esc(state.feed.scopeError) + '</p></div>';
    var w = state.feed.wide;
    if (!w) return '<div class="prod-card"><div class="prod-empty">Kapsam yükleniyor…</div></div>';
    var institutions = w.institutions || [];
    var belediyeler = institutions.filter(function (x) { return x.kind === 'belediye'; });
    var muhtarlar = institutions.filter(function (x) { return x.kind === 'muhtar'; });
    function instCard(x) {
      return '<div class="prod-biz group-inst-row"><span class="prod-biz-ic">' + instAvatar(x) + '</span>' +
        '<div class="prod-biz-b"><b>' + esc(x.name) + (x.verified ? ' ' + verifyBadge('✓ Onaylı işletme', 'Onaylı işletme') : '') + '</b>' +
        '<small>' + (x.kind === 'belediye' ? 'Belediye' : 'Muhtarlık') + ' · ' + esc(x.il) + ' / ' + esc(x.ilce) + '</small></div></div>';
    }
    var html = '';
    html += '<section class="prod-card"><h2>Belediye</h2>' +
      (belediyeler.length ? '<div class="prod-wide-inst-list">' + belediyeler.map(instCard).join('') + '</div>' : '<div class="prod-empty" style="padding:12px 0 2px">Bu kapsamda aktif belediye hesabı yok.</div>') + '</section>';
    html += '<section class="prod-card"><h2>Muhtarlıklar</h2>' +
      (muhtarlar.length ? '<div class="prod-wide-inst-list">' + muhtarlar.map(instCard).join('') + '</div>' : '<div class="prod-empty" style="padding:12px 0 2px">Bu kapsamda aktif muhtarlık hesabı yok.</div>') + '</section>';
    html += '<p class="prod-note">Kurum hesapları resmî belgeyle doğrulanır. İlçe ve il kapsamında yalnızca herkese açık kurum bilgileri görünür.</p>';
    return '<div class="prod-feed-list">' + html + '</div>';
  }

  function institutionContexts() {
    return (state.profile && state.profile.institutions ? state.profile.institutions : []).filter(function (x) {
      return x && x.status === 'active' && x.verified && (x.kind === 'belediye' || x.kind === 'muhtar');
    });
  }

  function activeInstitutionAccount() {
    if (!state.accountContext || state.accountContext === 'resident') return null;
    return institutionContexts().filter(function (x) { return x.id === state.accountContext; })[0] || null;
  }

  function setAccountContext(id) {
    var target = String(id || 'resident');
    if (target !== 'resident') {
      var found = institutionContexts().filter(function (x) { return x.id === target; })[0];
      if (!found) return false;
    }
    state.accountContext = target;
    try {
      if (target === 'resident') localStorage.removeItem('mh.prod.accountContext');
      else localStorage.setItem('mh.prod.accountContext', target);
    } catch (e) {}
    return true;
  }

  function institutionRoleLabel(role) {
    return role === 'sahip' ? 'Kurum sahibi' : role === 'yonetici' ? 'Yetkili' : 'Personel';
  }

  function businessRoleLabel(role) {
    return ({ sahip: 'İşletme sahibi', yonetici: 'Yetkili', operasyon: 'Operasyon', randevu: 'Randevu', personel: 'Personel', icerik: 'İçerik', analitik: 'Analitik', goruntule: 'Görüntüle' })[role] || 'Yetkili';
  }

  function businessContexts() {
    return (state.profile && state.profile.businesses ? state.profile.businesses : []).filter(function (b) {
      return b && b.status === 'active';
    });
  }

  function currentBusinessAccount() {
    if (!state.businessContext) return null;
    return businessContexts().filter(function (b) { return b.id === state.businessContext; })[0] || null;
  }
  function activeBusinessAccount() {
    var b = currentBusinessAccount();
    if (!b) return null;
    if (state.view !== 'businessPanel' && state.view !== 'businessSite') return null;
    return b;
  }
  function activeGroupContext() {
    var inst = activeInstitutionAccount();
    if (inst) return { kind: 'institution', id: inst.id, label: inst.name, hoodId: inst.hood_id || null };
    var biz = currentBusinessAccount();
    if (biz) return { kind: 'business', id: biz.id, label: biz.name, hoodId: biz.hood_id || null };
    if (state.feed.guestMode) return { kind: 'guest', id: null, label: 'Misafir mahalle', hoodId: state.profile && state.profile.guest_hood_id || null };
    return { kind: 'resident', id: null, label: 'Sakin hesabı', hoodId: state.profile && state.profile.active_hood_id || null };
  }
  function currentAccountTargetId() {
    var inst = activeInstitutionAccount();
    if (inst) return 'inst:' + inst.id;
    var biz = currentBusinessAccount();
    if (biz) return 'biz:' + biz.id;
    if (state.feed.guestMode) return 'guest';
    return 'home';
  }
  function groupBelongsToContext(g, ctx) {
    if (!g || !ctx) return false;
    if (ctx.kind === 'institution') return g.institution_id === ctx.id;
    if (ctx.kind === 'business') return g.business_id === ctx.id;
    if (g.institution_id || g.business_id) return ctx.kind === 'resident' && !managesOrgOfGroup(g);
    return !ctx.hoodId || g.hood_id === ctx.hoodId;
  }
  function managesOrgOfGroup(g) {
    if (g.institution_id && institutionContexts().some(function (x) { return x.id === g.institution_id; })) return true;
    if (g.business_id && businessContexts().some(function (x) { return x.id === g.business_id; })) return true;
    return false;
  }
  function accountCommentIdentity() {
    var inst = activeInstitutionAccount();
    if (inst) return { kind: 'institution', id: inst.id, name: inst.name };
    var biz = currentBusinessAccount();
    if (biz) return { kind: 'business', id: biz.id, name: biz.name };
    return null;
  }
  async function submitPostComment(postId, body, parentId) {
    var identity = accountCommentIdentity();
    if (identity) {
      await api('/rest/v1/rpc/create_account_comment', { method: 'POST', body: JSON.stringify({
        p_post_id: postId,
        p_body: body,
        p_parent_comment_id: parentId || null,
        p_institution_id: identity.kind === 'institution' ? identity.id : null,
        p_business_id: identity.kind === 'business' ? identity.id : null
      }) });
      return;
    }
    await api('/rest/v1/comments', { method: 'POST', body: JSON.stringify({ post_id: postId, author_id: state.session.user_id, parent_comment_id: parentId || null, body: body }) });
  }

  function contextInfoForTarget(targetId) {
    var p = state.profile || {};
    if (targetId === 'home') {
      return {
        id: 'home', type: 'resident', mode: 'Ana mahalle',
        title: p.active_hood_name || state.feed.hoodName || 'Mahalle',
        subtitle: 'Ana mahalle · paylaşım, oy ve yorum',
        role: 'Sakin', capability: 'Paylaşım · oy · yorum'
      };
    }
    if (targetId === 'guest') {
      if (!p.guest_hood_id) return null;
      return {
        id: 'guest', type: 'guest', mode: 'Misafir mahalle',
        title: p.guest_hood_name || state.feed.hoodName || 'Misafir mahalle',
        subtitle: 'Misafir mahalle · yalnızca okuma',
        role: 'Misafir', capability: 'Yalnızca okuma'
      };
    }
    if (targetId.indexOf('inst:') === 0) {
      var instId = targetId.slice(5);
      var inst = institutionContexts().filter(function (x) { return x.id === instId; })[0];
      if (!inst) return null;
      return {
        id: 'inst:' + inst.id, type: 'institution', mode: 'Kurum modu',
        title: inst.name, subtitle: (inst.il ? inst.il + ' / ' + inst.ilce + ' · ' : '') + institutionRoleLabel(inst.member_role),
        role: institutionRoleLabel(inst.member_role), capability: inst.can_publish || inst.member_role === 'sahip' ? 'Resmî duyuru · paylaşım' : 'Kurum bilgileri'
      };
    }
    if (targetId.indexOf('biz:') === 0) {
      var bizId = targetId.slice(4);
      var biz = businessContexts().filter(function (x) { return x.id === bizId; })[0];
      if (!biz) return null;
      return {
        id: 'biz:' + biz.id, type: 'business', mode: 'İşletme modu',
        title: biz.name, subtitle: (biz.kind || 'İşletme') + (biz.address_public ? ' · ' + biz.address_public : ''),
        role: businessRoleLabel(biz.member_role), capability: 'İşletme profili · duyuru · web sitesi'
      };
    }
    return null;
  }

  function currentContextInfo() {
    var inst = activeInstitutionAccount();
    if (inst) return contextInfoForTarget('inst:' + inst.id);
    var biz = currentBusinessAccount();
    if (biz) return contextInfoForTarget('biz:' + biz.id);
    if (state.feed.guestMode) return contextInfoForTarget('guest');
    return contextInfoForTarget('home');
  }

  function contextAvatarHtml(info, extraClass) {
    var cls = 'prod-ctx-avatar' + (extraClass ? ' ' + extraClass : '');
    if (info.type === 'institution') {
      var inst = institutionContexts().filter(function (x) { return 'inst:' + x.id === info.id; })[0];
      return '<span class="' + cls + '" data-type="institution">' + (inst ? instAvatar(inst) : icon('bank', 14)) + '</span>';
    }
    if (info.type === 'business') {
      var biz = businessContexts().filter(function (x) { return 'biz:' + x.id === info.id; })[0];
      return '<span class="' + cls + '" data-type="business">' + (biz ? bizAvatar(biz) : icon('store', 14)) + '</span>';
    }
    if (info.type === 'guest') return '<span class="' + cls + '" data-type="guest">' + icon('pin', 14) + '</span>';
    return '<span class="' + cls + '" data-type="resident">' + esc(initials(state.profile && state.profile.display_name ? state.profile.display_name : 'Sakin')) + '</span>';
  }

  function contextTriggerHtml(compact, triggerId) {
    var c = currentContextInfo();
    var btnId = triggerId || (compact ? 'feed-context-switcher' : 'context-switcher');
    return '<button type="button" class="prod-context-trigger' + (compact ? ' prod-context-trigger--compact' : '') + '" id="' + esc(btnId) + '" aria-haspopup="dialog">' +
      contextAvatarHtml(c, 'prod-context-avatar') +
      '<span class="prod-context-txt"><b>' + esc(c.title) + '</b><small>' + esc(c.role) + ' · ' + esc(c.mode) + '</small></span>' +
      '<span class="prod-context-switch">' + icon('refresh', 14) + '</span></button>';
  }

  function contextRowHtml(info, active, missingGuest) {
    var target = info ? info.id : 'guest-missing';
    var gear = info ? '<button type="button" class="prod-ctx-gear" data-ctx-settings="' + esc(target) + '" aria-label="' + esc(info.title) + ' ayarları" title="Ayarlar">' + icon('gear', 14) + '</button>' : '';
    return '<div class="prod-ctx-row-wrap"><button type="button" class="prod-ctx-row' + (active ? ' on' : '') + '" data-ctx-target="' + esc(target) + '">' +
      (info ? contextAvatarHtml(info) : '<span class="prod-ctx-avatar" data-type="guest">' + icon('pin', 14) + '</span>') +
      '<span class="prod-ctx-row-txt"><b>' + esc(info ? info.title : 'Misafir mahalle seç') + '</b><small>' + esc(info ? info.subtitle : 'Misafir görünüm · yalnızca okuma') + '</small></span>' +
      '<span class="prod-ctx-row-role" data-type="' + (info ? info.type : 'guest') + '">' + esc(info ? info.role : 'Seç') + '</span>' +
      '<span class="prod-ctx-row-check"' + (active ? '' : ' style="visibility:hidden"') + '>' + icon('check', 14) + '</span></button>' + gear + '</div>';
  }

  function openContextSwitcher(anchorEl) {
    var existing = document.getElementById('context-switch-modal');
    if (existing) existing.remove();
    var cur = currentContextInfo();
    var groups = '';
    var home = contextInfoForTarget('home');
    var guest = contextInfoForTarget('guest');
    groups += '<div class="prod-ctx-group"><div class="prod-ctx-group-head"><b>Kişisel</b><span>2 bağlam</span></div>' +
      contextRowHtml(home, cur.id === 'home') +
      (guest ? contextRowHtml(guest, cur.id === 'guest') : contextRowHtml(null, false, true)) + '</div>';
    var bizList = businessContexts();
    if (bizList.length) {
      groups += '<div class="prod-ctx-group"><div class="prod-ctx-group-head"><b>İşletmelerim</b><span>' + bizList.length + ' bağlam</span></div>' +
        bizList.map(function (b) { var info = contextInfoForTarget('biz:' + b.id); return contextRowHtml(info, cur.id === info.id); }).join('') + '</div>';
    }
    var instList = institutionContexts();
    if (instList.length) {
      groups += '<div class="prod-ctx-group"><div class="prod-ctx-group-head"><b>Kurumlarım</b><span>' + instList.length + ' bağlam</span></div>' +
        instList.map(function (x) { var info = contextInfoForTarget('inst:' + x.id); return contextRowHtml(info, cur.id === info.id); }).join('') + '</div>';
    }
    var mobileActiveCard = window.matchMedia('(max-width: 1040px)').matches ? mobileActiveAccountCard() : '';
    var wrap = document.createElement('div');
    wrap.className = 'prod-ctx-backdrop';
    wrap.id = 'context-switch-modal';
    wrap.innerHTML = '<section class="prod-ctx-panel" role="dialog" aria-modal="true" aria-labelledby="context-switch-title"><div class="prod-ctx-panel-head"><div><p class="prod-eyebrow">Bağlam değiştir</p><h2 id="context-switch-title">Hangi bağlama geçiyorsun?</h2><p>Kişisel mahalle, işletme ve kurum bağlamların. Seçimden sonra el değiştirme ekranı açılır.</p></div><button type="button" class="prod-ctx-x" data-ctx-close="1" aria-label="Kapat">' + icon('x', 15) + '</button></div>' + mobileActiveCard + '<div class="prod-ctx-groups">' + groups + '</div><div class="prod-ctx-panel-foot">' + icon('shield', 13) + '<span>Yalnızca bu hesabın yetkili olduğu bağlamlar gösterilir. Seçim yaptığında rolüne göre yazma/okuma yetkileri değişir.</span></div></section>';
    document.body.appendChild(wrap);
    function positionPanel() {
      var panel = wrap.querySelector('.prod-ctx-panel');
      if (!panel) return;
      var gap = 10;
      var vw = window.innerWidth;
      var vh = window.innerHeight;
      var pw = Math.min(430, vw - gap * 2);
      panel.style.width = pw + 'px';
      var anchor = anchorEl && anchorEl.getBoundingClientRect ? anchorEl : null;
      var rect = anchor ? anchor.getBoundingClientRect() : null;
      if (!rect || (!rect.width && !rect.height)) {
        panel.style.left = (vw - pw - gap) + 'px';
        panel.style.top = '58px';
        panel.classList.remove('prod-ctx-panel--up');
        return;
      }
      var ph = Math.min(panel.offsetHeight || 360, vh - gap * 2);
      var left = rect.left > vw - pw - gap ? (vw - pw - gap) : Math.max(gap, rect.left);
      var below = vh - rect.bottom - gap;
      var above = rect.top - gap;
      var openUp = below < ph + 10 && above > below;
      var top = openUp ? Math.max(gap, rect.top - ph - 8) : Math.min(vh - ph - gap, rect.bottom + 8);
      panel.style.left = left + 'px';
      panel.style.top = Math.max(gap, top) + 'px';
      panel.classList.toggle('prod-ctx-panel--up', openUp);
    }
    positionPanel();
    setTimeout(positionPanel, 30);
    function close() {
      wrap.remove();
      document.removeEventListener('keydown', onKey);
      window.removeEventListener('resize', positionPanel);
    }
    function onKey(e) { if (e.key === 'Escape') close(); }
    document.addEventListener('keydown', onKey);
    window.addEventListener('resize', positionPanel);
    wrap.addEventListener('click', function (e) { if (e.target === wrap) close(); });
    wrap.querySelectorAll('[data-ctx-close]').forEach(function (b) { b.onclick = close; });
    wrap.querySelectorAll('[data-ctx-target]').forEach(function (b) {
      b.onclick = function () {
        var target = b.dataset.ctxTarget;
        close();
        if (target === 'guest-missing') { openOnboarding('guest'); return; }
        switchContext(target, cur, false);
      };
    });
    wrap.querySelectorAll('[data-ctx-settings]').forEach(function (b) {
      b.onclick = function (e) {
        e.preventDefault();
        e.stopPropagation();
        close();
        openAccountSettings(b.dataset.ctxSettings);
      };
    });
  }

  function showContextTransition(from, to) {
    var wrap = document.createElement('div');
    wrap.className = 'prod-ctx-transition';
    wrap.id = 'context-transition';
    var caption = to.type === 'business' ? 'İşletme moduna geçiliyor' : to.type === 'institution' ? 'Kurum moduna geçiliyor' : to.id === 'guest' ? 'Misafir mahalleye geçiliyor' : 'Ana mahalleye dönülüyor';
    wrap.innerHTML = '<div class="prod-ctx-transition-card"><div class="prod-ctx-route"><div class="prod-ctx-route-node">' + contextAvatarHtml(from) + '<div><b>' + esc(from.title) + '</b><small>' + esc(from.role) + ' · ' + esc(from.mode) + '</small></div></div><span class="prod-ctx-route-arrow">→</span><div class="prod-ctx-route-node">' + contextAvatarHtml(to) + '<div><b>' + esc(to.title) + '</b><small>' + esc(to.role) + ' · ' + esc(to.mode) + '</small></div></div></div><p class="prod-ctx-transition-caption">' + esc(caption) + '</p><div class="prod-ctx-progress"><i></i></div><p class="prod-ctx-transition-note">Bağlam ve yetkiler hazırlanıyor…</p></div>';
    document.body.appendChild(wrap);
    return wrap;
  }

  async function switchContext(targetId, fromInfo, silent) {
    if (state.contextSwitching) return;
    var to = contextInfoForTarget(targetId);
    if (!to) { if (targetId === 'guest') openOnboarding('guest'); return; }
    var from = fromInfo || currentContextInfo();
    if (from.id === to.id) return;
    state.contextSwitching = true;
    var overlay = showContextTransition(from, to);
    var started = Date.now();
    try {
      if (targetId === 'home') {
        state.accountContext = 'resident';
        try { localStorage.removeItem('mh.prod.accountContext'); } catch (e) {}
        state.businessContext = null;
        try { localStorage.removeItem('mh.prod.businessContext'); } catch (e) {}
        state.feed.guestMode = false;
        state.feed.scope = 'mahalle';
        state.view = 'feed';
        await loadFeed();
        renderApp();
        await refreshUnreadNotifications();
      } else if (targetId === 'guest') {
        state.accountContext = 'resident';
        try { localStorage.removeItem('mh.prod.accountContext'); } catch (e) {}
        state.businessContext = null;
        try { localStorage.removeItem('mh.prod.businessContext'); } catch (e) {}
        state.feed.guestMode = true;
        state.feed.scope = 'mahalle';
        state.view = 'feed';
        await loadFeed();
        renderApp();
      } else if (targetId.indexOf('inst:') === 0) {
        var instId = targetId.slice(5);
        if (!setAccountContext(instId)) throw new Error('Kurum bağlamına geçilemedi.');
        state.businessContext = null;
        try { localStorage.removeItem('mh.prod.businessContext'); } catch (e) {}
        state.feed.guestMode = false;
        state.feed.scope = defaultFeedScope();
        state.view = 'feed';
        await loadFeed();
        renderApp();
        await refreshUnreadNotifications();
      } else if (targetId.indexOf('biz:') === 0) {
        var bizId = targetId.slice(4);
        state.accountContext = 'resident';
        try { localStorage.removeItem('mh.prod.accountContext'); } catch (e) {}
        state.businessContext = bizId;
        try { localStorage.setItem('mh.prod.businessContext', bizId); } catch (e) {}
        state.feed.guestMode = false;
        state.feed.scope = 'il';
        state.view = 'feed';
        await loadFeed();
        renderApp();
      }
      var elapsed = Date.now() - started;
      if (!silent && elapsed < 900) await new Promise(function (resolve) { setTimeout(resolve, 900 - elapsed); });
      overlay.remove();
      state.contextSwitching = false;
      state.notifications.items = [];
      state.notifications.unread = 0; state.notifications.unreadTalep = 0; state.notifications.unreadGroup = 0;
      refreshUnreadNotifications();
      if (!silent) {
        if (to.type === 'business') toast(to.title + ' işletme hesabına geçildi.');
        else if (to.type === 'institution') toast(to.title + ' kurum bağlamına geçildi.');
        else if (to.id === 'guest') toast('Misafir mahalleye geçildi. Burada yalnızca okuyabilirsin.');
        else toast('Ana mahalleye dönüldü.');
      }
    } catch (err) {
      overlay.remove();
      state.contextSwitching = false;
      toast(err.message || 'Bağlam değiştirilemedi.');
    }
  }

  async function openAccountSettings(target) {
    var current = currentContextInfo().id;
    if (target !== current) {
      await switchContext(target, currentContextInfo(), true);
    }
    if (target === 'home' || target === 'guest') {
      state.view = 'profile';
      state.profileMode = 'settings';
      renderApp();
      return;
    }
    if (target.indexOf('inst:') === 0) {
      var instId = target.slice(5);
      var inst = institutionContexts().filter(function (x) { return x.id === instId; })[0];
      if (inst && (inst.member_role === 'sahip' || inst.member_role === 'yonetici' || inst.can_publish)) {
        openInstitutionProfile(instId);
      } else {
        openInstitutionInfo(instId);
      }
      return;
    }
    if (target.indexOf('biz:') === 0) {
      var bizId = target.slice(4);
      state.businessContext = bizId;
      try { localStorage.setItem('mh.prod.businessContext', bizId); } catch (e) {}
      state.view = 'businessPanel';
      state.businesses.panelLoading = true;
      state.businesses.panelError = '';
      renderApp();
      await loadBusinessPanel(bizId);
      renderApp();
    }
  }

  function myAnnouncementInstitution() {
    var active = activeInstitutionAccount();
    if (active && (active.member_role === 'sahip' || active.can_publish)) return active;
    return null;
  }

  function institutionAlertIlce(inst) {
    return String((inst && (inst.alert_ilce || inst.ilce)) || '').trim();
  }
  function institutionAlertMaxScope(inst) {
    if (!inst) return 'mahalle';
    if (inst.kind === 'muhtar') return 'mahalle';
    if (inst.alert_scope === 'il') return 'il';
    if (inst.alert_scope === 'ilce') return 'ilce';
    var il = String(inst.il || '').trim().toLocaleLowerCase('tr-TR');
    var ilce = String(inst.ilce || '').trim().toLocaleLowerCase('tr-TR');
    if (!ilce || ilce.indexOf('merkez') >= 0 || ilce === il) return 'il';
    return 'ilce';
  }

  var feedMod = window.MHMods.feed({ canWriteFeed: function () { return canWriteFeed.apply(this, arguments); }, canWriteHere: function () { return canWriteHere.apply(this, arguments); }, esc: function () { return esc.apply(this, arguments); }, icon: function () { return icon.apply(this, arguments); }, verifyBadge: function () { return verifyBadge.apply(this, arguments); }, siteConfirm: function () { return siteConfirm.apply(this, arguments); }, toast: function () { return toast.apply(this, arguments); }, timeAgo: function () { return timeAgo.apply(this, arguments); }, postTimeLabel: function () { return postTimeLabel.apply(this, arguments); }, initials: function () { return initials.apply(this, arguments); }, publicName: function () { return publicName.apply(this, arguments); }, api: function () { return api.apply(this, arguments); }, renderApp: function () { return renderApp.apply(this, arguments); }, loadFeed: function () { return loadFeed.apply(this, arguments); }, activeInstitutionAccount: function () { return activeInstitutionAccount.apply(this, arguments); }, currentBusinessAccount: function () { return currentBusinessAccount.apply(this, arguments); }, accountCommentIdentity: function () { return accountCommentIdentity.apply(this, arguments); }, myAnnouncementInstitution: function () { return myAnnouncementInstitution.apply(this, arguments); }, institutionAlertIlce: function () { return institutionAlertIlce.apply(this, arguments); }, institutionAlertMaxScope: function () { return institutionAlertMaxScope.apply(this, arguments); }, bizAvatar: function () { return bizAvatar.apply(this, arguments); }, instAvatar: function () { return instAvatar.apply(this, arguments); }, updatePostState: function () { return updatePostState.apply(this, arguments); }, state: state, shouldShowPasskeyNudge: function () { return shouldShowPasskeyNudge.apply(this, arguments); }, renderPasskeyNudge: function () { return renderPasskeyNudge.apply(this, arguments); } });
  var loadInstTargetOptions = feedMod.loadInstTargetOptions, syncInstAnnounceScope = feedMod.syncInstAnnounceScope, whatsappInviteUrl = feedMod.whatsappInviteUrl, whatsappMemberNumberUrl = feedMod.whatsappMemberNumberUrl, pollOptionRowHtml = feedMod.pollOptionRowHtml, renderFeed = feedMod.renderFeed, renderRsvpBlock = feedMod.renderRsvpBlock, loadComments = feedMod.loadComments, saveEditedPost = feedMod.saveEditedPost, bindFeedInteractions = feedMod.bindFeedInteractions;

  function bindView() {
    if (state.view === 'businesses') { bindBusinessList(); return; }
    if (state.view === 'businessApply') { bindBusinessApply(); return; }
    if (state.view === 'businessPanel') { bindBusinessPanel(); return; }
    if (state.view === 'businessSite') { bindBusinessSiteEditor(); return; }
    if (state.view === 'institutionProfile') { bindInstitutionProfile(); return; }
    if (state.view === 'institutionApply') { bindInstitutionApply(); return; }
    if (state.view === 'verificationApply') { bindVerificationApply(); return; }
    if (state.view === 'kurumlar') { bindKurumlar(); return; }
    if (state.view === 'kurumlarDiger') { bindOtherInstitutions(); return; }
    if (state.view === 'groups') { bindGroups(); return; }
    if (state.view === 'groupDetail') { bindGroupDetail(); return; }
    if (state.view === 'groupSite') { bindGroupSite(); return; }
    if (state.view === 'talep') { complaintsMod.bind(); return; }
    if (state.view === 'ilanlar') { jobsMod.bind(); return; }
    if (state.view === 'messages') { bindMessages(); return; }
    if (state.view === 'notifications') { bindNotifications(); return; }
    if (state.view === 'groupChat') { bindGroupChat(); return; }
    if (state.view === 'admin') { bindAdmin(); return; }
    if (state.view !== 'feed') return;
    var cat = document.getElementById('post-cat');
    var eventFields = document.getElementById('event-fields');
    function syncEventFields() {
      if (!cat || !eventFields) return;
      eventFields.style.display = cat.value === 'etkinlik' ? 'grid' : 'none';
      var pollFields = document.getElementById('poll-fields');
      if (pollFields) pollFields.style.display = cat.value === 'anket' ? 'grid' : 'none';
    }
    document.querySelectorAll('[data-feed-scope]').forEach(function (b) {
      b.onclick = function () { setFeedScope(b.dataset.feedScope); };
    });
    var catPills = document.querySelectorAll('[data-post-cat]');
    var h4Composer = document.getElementById('post-composer');
    var h4Bar = document.getElementById('post-composer-bar');
    var h4OpenBtn = document.getElementById('post-composer-open');
    function setH4Open(open) {
      if (!h4Composer) return;
      h4Composer.classList.toggle('open', open);
      if (h4Bar) h4Bar.setAttribute('aria-expanded', open ? 'true' : 'false');
      if (open) setTimeout(function () { var body = document.getElementById('post-body'); if (body) body.focus(); }, 180);
    }
    function syncQuickCategory() {
      var activeCat = cat ? cat.value : 'sohbet';
      document.querySelectorAll('[data-post-quick-cat]').forEach(function (b) {
        b.classList.toggle('on', b.dataset.postQuickCat === activeCat);
      });
    }
    function chooseH4Category(value) {
      if (cat) cat.value = value;
      catPills.forEach(function (p) { p.classList.toggle('on', p.dataset.postCat === value); });
      syncEventFields();
      syncQuickCategory();
      setH4Open(true);
    }
    catPills.forEach(function (pill) {
      pill.onclick = function () {
        if (cat) cat.value = pill.dataset.postCat;
        catPills.forEach(function (p) { p.classList.toggle('on', p === pill); });
        syncEventFields();
        syncQuickCategory();
      };
    });
    if (cat) { cat.onchange = function () { syncEventFields(); syncQuickCategory(); }; syncEventFields(); }
    if (h4Bar) {
      h4Bar.addEventListener('click', function (e) {
        if (e.target.closest('[data-post-quick-cat]') || e.target.closest('#post-composer-open')) return;
        setH4Open(!h4Composer.classList.contains('open'));
      });
      h4Bar.addEventListener('keydown', function (e) {
        if (e.target.closest('button')) return;
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setH4Open(!h4Composer.classList.contains('open')); }
      });
    }
    document.querySelectorAll('[data-post-quick-cat]').forEach(function (b) {
      b.addEventListener('click', function (e) {
        e.stopPropagation();
        chooseH4Category(b.dataset.postQuickCat);
      });
    });
    if (h4OpenBtn) h4OpenBtn.addEventListener('click', function (e) {
      e.stopPropagation();
      setH4Open(!h4Composer.classList.contains('open'));
    });
    document.querySelectorAll('[data-empty-compose]').forEach(function (b) {
      b.onclick = function (e) {
        e.preventDefault(); e.stopPropagation();
        if (h4Bar) { h4Bar.scrollIntoView({ block: 'center', behavior: 'smooth' }); setH4Open(true); }
        else toast('Paylaşım alanı için onaylı sakin olmalısın.');
      };
    });
    syncQuickCategory();
    var pollList = document.getElementById('poll-option-list');
    var pollAdd = document.getElementById('poll-add-option');
    var pollMultipleInput = document.getElementById('poll-multiple');
    function refreshPollBuilder() {
      if (!pollList) return;
      var rows = Array.prototype.slice.call(pollList.querySelectorAll('.prod-poll-option-row'));
      rows.forEach(function (row, idx) {
        var no = row.querySelector('.prod-poll-option-no');
        var input = row.querySelector('[data-poll-opt]');
        if (no) no.textContent = String(idx + 1).padStart(2, '0');
        if (input) input.placeholder = (idx + 1) + '. seçenek';
        var up = row.querySelector('[data-poll-up]');
        var down = row.querySelector('[data-poll-down]');
        var rm = row.querySelector('[data-poll-remove]');
        if (up) up.disabled = idx === 0;
        if (down) down.disabled = idx === rows.length - 1;
        if (rm) rm.disabled = rows.length <= 2;
      });
      var count = document.getElementById('poll-option-count');
      if (count) count.textContent = rows.length + ' / 12';
      if (pollAdd) pollAdd.disabled = rows.length >= 12;
    }
    if (pollAdd) pollAdd.onclick = function () {
      if (!pollList || pollList.querySelectorAll('.prod-poll-option-row').length >= 12) return;
      pollList.insertAdjacentHTML('beforeend', pollOptionRowHtml(''));
      refreshPollBuilder();
      var rows = pollList.querySelectorAll('.prod-poll-option-row');
      var lastInput = rows.length ? rows[rows.length - 1].querySelector('[data-poll-opt]') : null;
      if (lastInput) lastInput.focus();
    };
    if (pollList) pollList.addEventListener('click', function (e) {
      var move = e.target.closest('[data-poll-up], [data-poll-down]');
      var remove = e.target.closest('[data-poll-remove]');
      var row = e.target.closest('.prod-poll-option-row');
      if (!row) return;
      if (move) {
        e.preventDefault();
        if (move.hasAttribute('data-poll-up') && row.previousElementSibling) pollList.insertBefore(row, row.previousElementSibling);
        if (move.hasAttribute('data-poll-down') && row.nextElementSibling) pollList.insertBefore(row.nextElementSibling, row);
        refreshPollBuilder();
      }
      if (remove) {
        e.preventDefault();
        if (pollList.querySelectorAll('.prod-poll-option-row').length <= 2) return;
        var focusTarget = row.previousElementSibling ? row.previousElementSibling.querySelector('[data-poll-opt]') : null;
        row.remove();
        refreshPollBuilder();
        if (focusTarget) focusTarget.focus();
      }
    });
    document.querySelectorAll('[data-poll-mode]').forEach(function (b) {
      b.onclick = function () {
        var mode = b.dataset.pollMode;
        if (pollMultipleInput) pollMultipleInput.value = mode === 'multiple' ? '1' : '0';
        document.querySelectorAll('[data-poll-mode]').forEach(function (x) { x.classList.toggle('on', x === b); });
      };
    });
    refreshPollBuilder();
    var bizComposer = document.getElementById('biz-composer');
    var bizComposerBar = document.getElementById('biz-composer-bar');
    var bizComposerOpen = document.getElementById('biz-composer-open');
    function setBizComposerOpen(open) {
      if (!bizComposer) return;
      bizComposer.classList.toggle('open', open);
      if (bizComposerBar) bizComposerBar.setAttribute('aria-expanded', open ? 'true' : 'false');
      if (open) setTimeout(function () { var body = document.getElementById('biz-post-body'); if (body) body.focus(); }, 180);
    }
    if (bizComposerBar) {
      bizComposerBar.addEventListener('click', function (e) {
        if (e.target.closest('#biz-composer-open')) return;
        setBizComposerOpen(!bizComposer.classList.contains('open'));
      });
      bizComposerBar.addEventListener('keydown', function (e) {
        if (e.target.closest('button')) return;
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setBizComposerOpen(!bizComposer.classList.contains('open')); }
      });
    }
    if (bizComposerOpen) bizComposerOpen.addEventListener('click', function (e) {
      e.stopPropagation();
      setBizComposerOpen(!bizComposer.classList.contains('open'));
    });
    var bizPostForm = document.getElementById('biz-post-form');
    var bizPostCat = document.getElementById('biz-post-cat');
    var bizEventFields = document.getElementById('biz-event-fields');
    function syncBizEventFields() {
      if (bizEventFields) bizEventFields.style.display = bizPostCat && bizPostCat.value === 'etkinlik' ? 'grid' : 'none';
    }
    if (bizPostCat) { bizPostCat.onchange = syncBizEventFields; syncBizEventFields(); }
    if (bizPostForm) bizPostForm.onsubmit = async function (e) {
      e.preventDefault();
      var bodyEl = document.getElementById('biz-post-body');
      var body = bodyEl ? bodyEl.value.trim() : '';
      if (body.length < 2) { toast('Paylaşım metni çok kısa.'); return; }
      var category = bizPostCat ? bizPostCat.value : 'duyuru';
      var eventAt = null, eventPlace = null;
      if (category === 'etkinlik') {
        var d = document.getElementById('biz-event-date').value;
        var t = document.getElementById('biz-event-time').value;
        eventPlace = document.getElementById('biz-event-place').value.trim();
        if (!d || !t) { toast('Etkinlik için tarih ve saat seç.'); return; }
        if (eventPlace.length < 2) { toast('Etkinlik için bir yer yaz.'); return; }
        var parsed = new Date(d + 'T' + t);
        if (isNaN(parsed.getTime())) { toast('Geçerli bir tarih ve saat seç.'); return; }
        eventAt = parsed.toISOString();
      }
      if (!(await ensureWriteAccess('Paylaşım yapmak için'))) return;
      var sendBtn = document.getElementById('biz-post-send');
      if (sendBtn) { sendBtn.disabled = true; sendBtn.textContent = 'Paylaşılıyor…'; }
      try {
        await api('/rest/v1/rpc/create_business_post', { method: 'POST', body: JSON.stringify({ p_business_id: bizComposer ? bizComposer.dataset.bizId : '', p_body: body, p_category: category, p_event_at: eventAt, p_event_place: eventPlace }) });
        if (bodyEl) bodyEl.value = '';
        var dateEl = document.getElementById('biz-event-date'); if (dateEl) dateEl.value = '';
        var timeEl = document.getElementById('biz-event-time'); if (timeEl) timeEl.value = '';
        var placeEl = document.getElementById('biz-event-place'); if (placeEl) placeEl.value = '';
        await loadFeed();
        renderApp();
        toast('Paylaşım işletme adına yayınlandı.');
      } catch (err) {
        toast(err.message || 'İşletme paylaşımı yapılamadı.');
        if (sendBtn) { sendBtn.disabled = false; sendBtn.innerHTML = icon('send', 14) + ' Paylaş'; }
      }
    };
    var instComposer = document.getElementById('inst-composer');
    var instComposerBar = document.getElementById('inst-composer-bar');
    var instComposerOpen = document.getElementById('inst-composer-open');
    function setInstComposerOpen(open) {
      if (!instComposer) return;
      instComposer.classList.toggle('open', open);
      if (instComposerBar) instComposerBar.setAttribute('aria-expanded', open ? 'true' : 'false');
      if (open) setTimeout(function () { var body = document.getElementById('inst-announce-body'); if (body) body.focus(); }, 180);
    }
    if (instComposerBar) {
      instComposerBar.addEventListener('click', function (e) {
        if (e.target.closest('#inst-composer-open')) return;
        setInstComposerOpen(!instComposer.classList.contains('open'));
      });
      instComposerBar.addEventListener('keydown', function (e) {
        if (e.target.closest('button')) return;
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setInstComposerOpen(!instComposer.classList.contains('open')); }
      });
    }
    if (instComposerOpen) instComposerOpen.addEventListener('click', function (e) {
      e.stopPropagation();
      setInstComposerOpen(!instComposer.classList.contains('open'));
    });
    var instForm = document.getElementById('inst-announce-form');
    var instAlert = document.getElementById('inst-official-alert');
    if (instAlert) instAlert.onchange = function () {
      var fields = document.getElementById('inst-alert-fields');
      if (fields) fields.hidden = !instAlert.checked;
      syncInstAnnounceScope();
    };
    var instScope = document.getElementById('inst-announce-scope');
    if (instScope) { instScope.onchange = syncInstAnnounceScope; syncInstAnnounceScope(); }
    if (instForm && myAnnouncementInstitution() && myAnnouncementInstitution().kind === 'belediye') loadInstTargetOptions(myAnnouncementInstitution());
    var instTargetAll = document.getElementById('inst-target-all');
    if (instTargetAll) instTargetAll.onclick = function () {
      var scope = document.getElementById('inst-announce-scope');
      var listId = scope && scope.value === 'ilce' ? 'inst-district-list' : 'inst-hood-list';
      var list = document.getElementById(listId);
      if (!list) return;
      var checks = list.querySelectorAll('input[type="checkbox"]');
      var allOn = Array.prototype.every.call(checks, function (c) { return c.checked; });
      checks.forEach(function (c) { c.checked = !allOn; });
      instTargetAll.textContent = allOn ? 'Tümünü seç' : 'Temizle';
    };
    if (instForm) instForm.onsubmit = async function (e) {
      e.preventDefault();
      var inst = myAnnouncementInstitution();
      var bodyEl = document.getElementById('inst-announce-body');
      var body = bodyEl ? bodyEl.value.trim() : '';
      if (!inst) return;
      if (body.length < 2) { toast('Duyuru metni çok kısa.'); return; }
      var official = !!(document.getElementById('inst-official-alert') && document.getElementById('inst-official-alert').checked);
      var scope = 'il';
      var hoodIds = [];
      var ilceler = [];
      if (official) {
        var scopeEl = document.getElementById('inst-announce-scope');
        scope = inst.kind === 'muhtar' ? 'mahalle' : (scopeEl ? scopeEl.value : (institutionAlertMaxScope(inst) === 'il' ? 'il' : 'ilce_tum'));
        hoodIds = Array.prototype.map.call(document.querySelectorAll('[data-inst-hood]:checked'), function (c) { return Number(c.value); }).filter(Boolean);
        ilceler = Array.prototype.map.call(document.querySelectorAll('[data-inst-district]:checked'), function (c) { return c.value; }).filter(Boolean);
        if (scope === 'mahalle' && !hoodIds.length) { toast('En az bir mahalle seç.'); return; }
        if (scope === 'ilce' && !ilceler.length) { toast('En az bir ilçe seç.'); return; }
      }
      var alertLevel = official && document.getElementById('inst-alert-level') ? document.getElementById('inst-alert-level').value : 'info';
      var alertUntilEl = document.getElementById('inst-alert-until');
      var alertUntil = null;
      if (official && alertUntilEl && alertUntilEl.value) { var ad = new Date(alertUntilEl.value); if (!isNaN(ad.getTime())) alertUntil = ad.toISOString(); }
      var confirmed = await siteConfirm({
        title: 'Kurum adına paylaşılsın mı?',
        text: 'Bu gönderi ' + inst.name + ' adına yayınlanacak.' + (official ? ' Resmî uyarı bandı da yayınlanacak.' : '') + ' Kişisel hesabından paylaşmak istiyorsan önce bağlamı “Ana mahalle” olarak değiştir.',
        confirmLabel: 'Kurum adına paylaş',
        cancelLabel: 'Vazgeç'
      });
      if (!confirmed) { setInstComposerOpen(true); return; }
      var sendBtn = document.getElementById('inst-announce-send');
      if (sendBtn) { sendBtn.disabled = true; sendBtn.textContent = 'Gönderiliyor…'; }
      try {
        var count = await api('/rest/v1/rpc/publish_institution_announcement', {
          method: 'POST',
          body: JSON.stringify({ p_institution_id: inst.id, p_body: body, p_category: 'duyuru', p_official_alert: official, p_alert_level: alertLevel, p_alert_until: alertUntil, p_scope: scope, p_hood_id: null, p_hood_ids: hoodIds, p_ilceler: ilceler })
        });
        if (bodyEl) bodyEl.value = '';
        await loadFeed();
        renderApp();
        toast(official
          ? 'Duyuru il geneline gönderildi; resmî uyarı bandı seçilen kapsamda yayınlandı.'
          : 'Duyuru il genelindeki ' + (Number(count) || 0) + ' mahalle duvarına gönderildi.');
      } catch (err) {
        toast(err.message || 'Duyuru gönderilemedi.');
        if (sendBtn) { sendBtn.disabled = false; sendBtn.innerHTML = icon('send', 14) + ' Paylaş'; }
      }
    };
    var form = document.getElementById('post-form');
    if (form) form.onsubmit = async function (e) {
      e.preventDefault();
      var body = document.getElementById('post-body').value.trim();
      if (!body) return;
      var category = document.getElementById('post-cat').value;
      var eventAt = null;
      var eventPlace = null;
      var pollOptions = null;
      var pollEndsAt = null;
      var pollMultiple = false;
      if (category === 'etkinlik') {
        var d = document.getElementById('post-event-date').value;
        var t = document.getElementById('post-event-time').value;
        var place = document.getElementById('post-event-place').value.trim();
        if (!d || !t) { toast('Etkinlik için tarih ve saat seç.'); return; }
        if (!place) { toast('Etkinlik için bir yer yaz.'); return; }
        var parsed = new Date(d + 'T' + t);
        if (isNaN(parsed.getTime())) { toast('Geçerli bir tarih ve saat seç.'); return; }
        eventAt = parsed.toISOString();
        eventPlace = place;
      }
      if (category === 'anket') {
        pollOptions = Array.prototype.map.call(document.querySelectorAll('[data-poll-opt]'), function (el) { return el.value.trim(); }).filter(Boolean);
        if (pollOptions.length < 2) { toast('Anket için en az 2 seçenek gir.'); return; }
        if (pollOptions.length > 12) { toast('Anket en fazla 12 seçenek içerebilir.'); return; }
        var seen = {};
        for (var pi = 0; pi < pollOptions.length; pi++) {
          var pk = pollOptions[pi].toLocaleLowerCase('tr-TR');
          if (seen[pk]) { toast('Aynı seçeneği birden fazla ekleyemezsin.'); return; }
          seen[pk] = true;
        }
        var pm = document.getElementById('poll-multiple');
        pollMultiple = !!(pm && pm.value === '1');
        var pe = document.getElementById('poll-ends-at');
        if (pe && pe.value) { var pd = new Date(pe.value); if (!isNaN(pd.getTime())) pollEndsAt = pd.toISOString(); }
      }
      if (!(await ensureWriteAccess('Paylaşım yapmak için'))) return;
      var btn = document.getElementById('post-send');
      btn.disabled = true;
      try {
        await api('/rest/v1/posts', {
          method: 'POST',
          headers: { Prefer: 'return=minimal' },
          body: JSON.stringify({ hood_id: state.profile.active_hood_id, author_id: state.session.user_id, body: body, category: category, event_at: eventAt, event_place: eventPlace, poll_options: pollOptions, poll_ends_at: pollEndsAt, poll_multiple: pollMultiple })
        });
        document.getElementById('post-body').value = '';
        await loadFeed();
        renderApp();
        toast('Paylaşımın il genelinde yayınlandı.');
      } catch (err) { toast(err.message || 'Paylaşım gönderilemedi.'); btn.disabled = false; }
    };
    document.querySelectorAll('[data-edit-post]').forEach(function (b) {
      b.onclick = function () { state.feed.editId = b.dataset.editPost; renderApp(); };
    });
    document.querySelectorAll('[data-edit-cancel]').forEach(function (b) {
      b.onclick = function () { state.feed.editId = null; renderApp(); };
    });
    var editCat = document.getElementById('edit-cat');
    var editEventFields = document.getElementById('edit-event-fields');
    function syncEditEventFields() {
      if (!editCat || !editEventFields) return;
      editEventFields.style.display = editCat.value === 'etkinlik' ? 'grid' : 'none';
    }
    document.querySelectorAll('[data-edit-cat]').forEach(function (pill) {
      pill.onclick = function () {
        if (editCat) editCat.value = pill.dataset.editCat;
        document.querySelectorAll('[data-edit-cat]').forEach(function (p) { p.classList.toggle('on', p === pill); });
        syncEditEventFields();
      };
    });
    var editForm = document.querySelector('[data-edit-form]');
    if (editForm) editForm.onsubmit = async function (e) {
      e.preventDefault();
      await saveEditedPost(editForm.dataset.editForm);
    };
    document.querySelectorAll('[data-delete-post]').forEach(function (b) {
      b.onclick = async function () {
        var sure = await siteConfirm({
          title: 'Gönderiyi sil?',
          text: 'Bu gönderi ve altındaki yorumlar kalıcı olarak silinecek. Bu işlem geri alınamaz.',
          confirmLabel: 'Gönderiyi sil',
          cancelLabel: 'Vazgeç',
          danger: true
        });
        if (!sure) return;
        b.disabled = true;
        try {
          await api('/rest/v1/posts?id=eq.' + encodeURIComponent(b.dataset.deletePost), { method: 'DELETE' });
          await loadFeed();
          renderApp();
          toast('Gönderin silindi.');
        } catch (e) {
          toast(e.message || 'Gönderi silinemedi.');
          b.disabled = false;
        }
      };
    });
    document.querySelectorAll('[data-comments]').forEach(function (b) {
      b.onclick = function () {
        api('/rest/v1/rpc/record_post_comment_click', { method: 'POST', body: JSON.stringify({ p_post_id: b.dataset.comments }) }).catch(function () {});
        loadComments(b.dataset.comments);
      };
    });
    var feedSearchForm = document.getElementById('feed-search-form');
    if (feedSearchForm) {
      feedSearchForm.onsubmit = function (e) {
        e.preventDefault();
        var inp = document.getElementById('feed-search');
        state.feed.search = inp ? inp.value.trim() : '';
        renderApp();
      };
    }
    var feedSort = document.getElementById('feed-sort');
    if (feedSort) {
      feedSort.onchange = function () {
        state.feed.sort = feedSort.value;
        renderApp();
      };
    }
    var feedClear = document.getElementById('feed-clear');
    if (feedClear) {
      feedClear.onclick = function () { state.feed.search = ''; state.feed.sort = 'recent'; renderApp(); };
    }
    var feedMore = document.getElementById('feed-load-more');
    if (feedMore) feedMore.onclick = loadMoreFeed;
    if (feedMoreObserver) { feedMoreObserver.disconnect(); feedMoreObserver = null; }
    if (feedMore && 'IntersectionObserver' in window) {
      feedMoreObserver = new IntersectionObserver(function (entries) {
        if (entries.some(function (e) { return e.isIntersecting; })) loadMoreFeed();
      }, { rootMargin: '500px 0px' });
      feedMoreObserver.observe(feedMore);
    }
    document.querySelectorAll('[data-reply-comment]').forEach(function (b) {
      b.onclick = function () {
        var form = document.querySelector('[data-rform="' + b.dataset.replyComment + '"]');
        if (!form) return;
        form.style.display = form.style.display === 'none' ? 'flex' : 'none';
        if (form.style.display === 'flex') { var inp = form.querySelector('[data-rinput]'); if (inp) inp.focus(); }
      };
    });
    document.querySelectorAll('[data-rform]').forEach(function (f) {
      f.onsubmit = async function (e) {
        e.preventDefault();
        var parentId = f.dataset.rform;
        var input = f.querySelector('[data-rinput]');
        var body = input.value.trim();
        if (!body) return;
        var post = f.closest('[data-post-id]');
        var postId = post ? post.dataset.postId : null;
        if (!postId) return;
        if (!(await ensureWriteAccess('Yorum yapmak için'))) return;
        try {
          await submitPostComment(postId, body, parentId);
          input.value = '';
          var source = (state.feed.posts || []).filter(function (x) { return x.id === postId; })[0];
          if (source) source.comment_count = (Number(source.comment_count) || 0) + 1;
          await loadComments(postId);
        } catch (err) { toast(err.message || 'Yanıt gönderilemedi.'); }
      };
    });
    document.querySelectorAll('[data-edit-comment]').forEach(function (b) {
      b.onclick = async function () {
        var post = b.closest('[data-post-id]');
        var postId = post ? post.dataset.postId : null;
        var list = postId && state.feed.comments[postId] ? state.feed.comments[postId] : [];
        var current = list.filter(function (c) { return c.id === b.dataset.editComment; })[0];
        if (!current) return;
        var next = await sitePrompt({ title: 'Yorumu düzenle', text: 'Yorumunu düzenleyebilirsin.', value: current.body, inputType: 'textarea', rows: 3, required: true, confirmLabel: 'Kaydet' });
        if (next === null) return;
        next = next.trim();
        if (!next) { toast('Yorum boş olamaz.'); return; }
        try {
          await api('/rest/v1/comments?id=eq.' + encodeURIComponent(current.id), { method: 'PATCH', body: JSON.stringify({ body: next }) });
          await loadComments(postId);
          toast('Yorumun güncellendi.');
        } catch (e) { toast(e.message || 'Yorum güncellenemedi.'); }
      };
    });
    document.querySelectorAll('[data-delete-comment]').forEach(function (b) {
      b.onclick = async function () {
        var post = b.closest('[data-post-id]');
        var postId = post ? post.dataset.postId : null;
        var sureComment = await siteConfirm({
          title: 'Yorumu sil?',
          text: 'Bu yorum ve altındaki yanıtlar kalıcı olarak silinecek.',
          confirmLabel: 'Yorumu sil',
          cancelLabel: 'Vazgeç',
          danger: true
        });
        if (!sureComment) return;
        try {
          await api('/rest/v1/comments?id=eq.' + encodeURIComponent(b.dataset.deleteComment), { method: 'DELETE' });
          await loadComments(postId);
          var source = (state.feed.posts || []).filter(function (x) { return x.id === postId; })[0];
          if (source && state.feed.comments[postId]) source.comment_count = state.feed.comments[postId].length;
          toast('Yorumun silindi.');
        } catch (e) { toast(e.message || 'Yorum silinemedi.'); }
      };
    });
    document.querySelectorAll('[data-resolve-post]').forEach(function (b) {
      b.onclick = async function () {
        var sure = await siteConfirm({ title: 'Paylaşım kapatılsın mı?', text: 'Paylaşım çözüldü olarak işaretlenecek. Akışta kapanmış görünecek.', confirmLabel: 'Çözüldü olarak işaretle', cancelLabel: 'Vazgeç' });
        if (!sure) return;
        b.disabled = true;
        try {
          await api('/rest/v1/rpc/resolve_post', { method: 'POST', body: JSON.stringify({ p_post_id: b.dataset.resolvePost, p_resolved: true }) });
          await loadFeed(); renderApp();
          toast('İlan bulundu olarak kapatıldı.');
        } catch (e) { b.disabled = false; toast(e.message || 'İlan kapatılamadı.'); }
      };
    });
    document.querySelectorAll('[data-ack-post]').forEach(function (b) {
      b.onclick = async function () {
        b.disabled = true;
        try { await api('/rest/v1/rpc/acknowledge_post', { method: 'POST', body: JSON.stringify({ p_post_id: b.dataset.ackPost }) }); await loadFeed(); renderApp(); toast('Okundu olarak işaretlendi.'); }
        catch (e) { b.disabled = false; toast(e.message || 'İşaretlenemedi.'); }
      };
    });
    document.querySelectorAll('[data-help-offer]').forEach(function (b) {
      b.onclick = async function () {
        var postId = b.dataset.helpOffer;
        var mine = b.dataset.helpMine === '1';
        b.disabled = true;
        try {
          await api('/rest/v1/rpc/' + (mine ? 'withdraw_help' : 'offer_help'), { method: 'POST', body: JSON.stringify(mine ? { p_post_id: postId } : { p_post_id: postId, p_note: '' }) });
          toast(mine ? 'Yardım teklifin geri alındı.' : 'Yardım teklifin kaydedildi. Teşekkürler!');
          await loadFeed(); renderApp();
        } catch (e) { b.disabled = false; toast(e.message || 'Yardım teklifi kaydedilemedi.'); }
      };
    });
    document.querySelectorAll('[data-report]').forEach(function (b) {
      b.onclick = async function () {
        var reason = await sitePrompt({
          title: 'Gönderiyi şikâyet et',
          text: 'Bu gönderiyi neden şikâyet ediyorsun?',
          inputType: 'textarea',
          rows: 3,
          maxLength: 500,
          required: true,
          placeholder: 'Örn. hakaret, spam, yanıltıcı içerik…',
          confirmLabel: 'Şikâyeti gönder'
        });
        if (reason === null) return;
        if (!reason) { toast('Şikâyet nedeni yazmalısın.'); return; }
        try {
          await api('/rest/v1/reports', { method: 'POST', body: JSON.stringify({ reporter_id: state.session.user_id, target_type: 'post', target_id: b.dataset.report, reason: reason }) });
          toast('Şikâyetin moderasyona iletildi.');
        } catch (err) { toast(err.message || 'Şikâyet gönderilemedi.'); }
      };
    });

    document.querySelectorAll('[data-report-comment]').forEach(function (b) {
      b.onclick = async function () {
        var reason = await sitePrompt({ title: 'Yorumu şikâyet et', text: 'Bu yorumu neden şikâyet ediyorsun?', inputType: 'textarea', rows: 3, maxLength: 500, required: true, placeholder: 'Örn. hakaret, spam, yanıltıcı içerik…', confirmLabel: 'Şikâyeti gönder' });
        if (reason === null) return;
        if (!reason) { toast('Şikâyet nedeni yazmalısın.'); return; }
        try {
          await api('/rest/v1/reports', { method: 'POST', body: JSON.stringify({ reporter_id: state.session.user_id, target_type: 'comment', target_id: b.dataset.reportComment, reason: reason }) });
          toast('Şikâyetin moderasyona iletildi.');
        } catch (err) { toast(err.message || 'Şikâyet gönderilemedi.'); }
      };
    });
    document.querySelectorAll('[data-cform]').forEach(function (f) {
      f.onsubmit = async function (e) {
        e.preventDefault();
        var id = f.dataset.cform;
        var input = f.querySelector('[data-cinput]');
        var body = input.value.trim();
        if (!body) return;
        if (!(await ensureWriteAccess('Yorum yapmak için'))) return;
        try {
          await submitPostComment(id, body, null);
          input.value = '';
          var source = (state.feed.posts || []).filter(function (x) { return x.id === id; })[0];
          if (source) source.comment_count = (Number(source.comment_count) || 0) + 1;
          await loadComments(id);
        } catch (err) { toast(err.message || 'Yorum gönderilemedi.'); }
      };
    });
  }

  // ------------------------------------------------------------------
  // işletmeler
  // ------------------------------------------------------------------
  var bizlistMod = window.MHMods.bizlist({ hoodFilter: function () { return areaHoodFilter.apply(this, arguments); }, resolveHood: function () { return resolveAccountFeedHood.apply(this, arguments); }, api: function () { return api.apply(this, arguments); }, activeInstitutionAccount: function () { return activeInstitutionAccount.apply(this, arguments); }, currentBusinessAccount: function () { return currentBusinessAccount.apply(this, arguments); }, state: state });
  var loadBusinesses = bizlistMod.loadBusinesses, loadDutyPharmacies = bizlistMod.loadDutyPharmacies, loadNearbyPharmacies = bizlistMod.loadNearbyPharmacies;

  function openImageCrop(file, opts) {
    opts = opts || {};
    return new Promise(function (resolve, reject) {
      var allowed = ['image/jpeg', 'image/png', 'image/webp'];
      if (!file || allowed.indexOf(file.type) < 0) { reject(new Error('Sadece JPG, PNG veya WebP yükleyebilirsin.')); return; }
      if (file.size > 2 * 1024 * 1024) { reject(new Error('Profil fotoğrafı en fazla 2 MB olabilir.')); return; }
      var objectUrl = URL.createObjectURL(file);
      var img = new Image();
      var wrap = document.createElement('div');
      wrap.className = 'prod-modal-backdrop avatar-crop-backdrop';
      wrap.id = 'avatar-crop-modal';
      wrap.innerHTML = '<section class="prod-modal avatar-crop-modal" role="dialog" aria-modal="true" aria-labelledby="avatar-crop-title">' +
        '<div class="avatar-crop-head"><div><p class="prod-eyebrow">Profil fotoğrafı</p><h2 id="avatar-crop-title">' + esc(opts.title || 'Fotoğrafı kare olarak kırp') + '</h2><p>Kartlarda düzgün görünmesi için fotoğrafı kareye getir. Sürükleyerek konumlandır, yakınlaştırmak için kaydırıcıyı kullan.</p></div><button class="mfa-modal-close" type="button" id="avatar-crop-close" aria-label="Kapat">' + icon('x', 16) + '</button></div>' +
        '<div class="avatar-crop-stage" id="avatar-crop-stage"><img id="avatar-crop-image" alt="Kırpılacak fotoğraf" draggable="false"><div class="avatar-crop-grid" aria-hidden="true"></div></div>' +
        '<div class="avatar-crop-controls"><label for="avatar-crop-zoom">Yakınlaştır</label><input type="range" id="avatar-crop-zoom" min="100" max="250" step="1" value="100"><span id="avatar-crop-zoom-val">100%</span></div>' +
        '<p class="avatar-crop-hint">Sonuç 512 × 512 px kare olarak kaydedilir. En fazla 2 MB; JPG, PNG veya WebP.</p>' +
        '<div class="avatar-crop-actions"><button class="prod-btn ghost" type="button" id="avatar-crop-cancel">Vazgeç</button><button class="prod-btn" type="button" id="avatar-crop-apply">Kare olarak kırp</button></div></section>';
      document.body.appendChild(wrap);
      var stage = document.getElementById('avatar-crop-stage');
      var imageEl = document.getElementById('avatar-crop-image');
      var zoomEl = document.getElementById('avatar-crop-zoom');
      var zoomVal = document.getElementById('avatar-crop-zoom-val');
      var size = 0, baseScale = 1, scale = 1, x = 0, y = 0, drag = null;
      function finish(result) {
        document.removeEventListener('keydown', onKey);
        try { URL.revokeObjectURL(objectUrl); } catch (e) {}
        wrap.remove();
        if (result instanceof Error) reject(result);
        else resolve(result);
      }
      function onKey(e) { if (e.key === 'Escape') finish(null); }
      document.addEventListener('keydown', onKey);
      document.getElementById('avatar-crop-close').onclick = function () { finish(null); };
      document.getElementById('avatar-crop-cancel').onclick = function () { finish(null); };
      wrap.addEventListener('click', function (e) { if (e.target === wrap) finish(null); });
      function clampPosition() {
        var w = img.naturalWidth * scale;
        var h = img.naturalHeight * scale;
        x = Math.min(0, Math.max(size - w, x));
        y = Math.min(0, Math.max(size - h, y));
      }
      function draw() {
        clampPosition();
        imageEl.style.width = (img.naturalWidth * scale) + 'px';
        imageEl.style.height = (img.naturalHeight * scale) + 'px';
        imageEl.style.left = x + 'px';
        imageEl.style.top = y + 'px';
      }
      function setZoom(nextZoom, focusX, focusY) {
        var nextScale = baseScale * nextZoom;
        var fx = typeof focusX === 'number' ? focusX : size / 2;
        var fy = typeof focusY === 'number' ? focusY : size / 2;
        x = fx - (fx - x) * (nextScale / scale);
        y = fy - (fy - y) * (nextScale / scale);
        scale = nextScale;
        zoomVal.textContent = Math.round(nextZoom * 100) + '%';
        draw();
      }
      img.onload = function () {
        if (img.naturalWidth < 200 || img.naturalHeight < 200) {
          finish(new Error('Profil fotoğrafı en az 200 × 200 px olmalı.'));
          return;
        }
        imageEl.src = objectUrl;
        size = stage.clientWidth;
        baseScale = Math.max(size / img.naturalWidth, size / img.naturalHeight);
        scale = baseScale;
        x = (size - img.naturalWidth * scale) / 2;
        y = (size - img.naturalHeight * scale) / 2;
        draw();
      };
      img.onerror = function () { finish(new Error('Fotoğraf açılamadı. Başka bir JPG, PNG veya WebP dosyası dene.')); };
      img.src = objectUrl;
      zoomEl.oninput = function () { setZoom(Number(zoomEl.value) / 100); };
      stage.addEventListener('pointerdown', function (e) {
        if (e.button !== 0) return;
        drag = { px: e.clientX, py: e.clientY, ix: x, iy: y };
        stage.classList.add('dragging');
        try { stage.setPointerCapture(e.pointerId); } catch (err) {}
      });
      stage.addEventListener('pointermove', function (e) {
        if (!drag) return;
        x = drag.ix + (e.clientX - drag.px);
        y = drag.iy + (e.clientY - drag.py);
        draw();
      });
      function endDrag() { drag = null; stage.classList.remove('dragging'); }
      stage.addEventListener('pointerup', endDrag);
      stage.addEventListener('pointercancel', endDrag);
      document.getElementById('avatar-crop-apply').onclick = function () {
        if (!size || !img.naturalWidth) return;
        var canvas = document.createElement('canvas');
        canvas.width = 512;
        canvas.height = 512;
        var ctx = canvas.getContext('2d');
        var srcSize = size / scale;
        var sx = (-x) / scale;
        var sy = (-y) / scale;
        ctx.drawImage(img, sx, sy, srcSize, srcSize, 0, 0, 512, 512);
        canvas.toBlob(function (blob) {
          if (!blob) { finish(new Error('Fotoğraf kırpılamadı.')); return; }
          finish(new File([blob], 'profil-fotografi-kare.png', { type: 'image/png' }));
        }, 'image/png');
      };
    });
  }

  async function uploadProfileImage(file, prefix) {
    var allowed = ['image/jpeg', 'image/png', 'image/webp'];
    if (!file || allowed.indexOf(file.type) < 0) throw new Error('Sadece JPG, PNG veya WebP yükleyebilirsin.');
    if (file.size > 2 * 1024 * 1024) throw new Error('Profil fotoğrafı en fazla 2 MB olabilir.');
    var ext = file.type === 'image/png' ? 'png' : file.type === 'image/webp' ? 'webp' : 'jpg';
    var rand = (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : String(Date.now()) + Math.random().toString(16).slice(2);
    var path = state.session.user_id + '/' + prefix + '-' + rand + '.' + ext;
    var encoded = path.split('/').map(encodeURIComponent).join('/');
    var res = await fetch(CFG.supabaseUrl.replace(/\/$/, '') + '/storage/v1/object/profile-media/' + encoded, {
      method: 'POST',
      headers: { apikey: CFG.supabaseKey, Authorization: 'Bearer ' + state.session.access_token, 'Content-Type': file.type },
      body: file
    });
    var data = await res.json().catch(function () { return null; });
    if (!res.ok) throw new Error((data && (data.message || data.error)) || 'Fotoğraf yüklenemedi.');
    return CFG.supabaseUrl.replace(/\/$/, '') + '/storage/v1/object/public/profile-media/' + encoded;
  }

  function bizAvatar(x) {
    var emoji = x.kind === 'Kafe' ? '☕' : x.kind === 'Restoran' ? '🍽️' : x.kind === 'Berber' ? '💈' : '🏪';
    return x.avatar_url ? '<img class="prod-avatar-img" src="' + esc(x.avatar_url) + '" alt="">' : emoji;
  }

  function instAvatar(x) {
    return x.avatar_url ? '<img class="prod-avatar-img" src="' + esc(x.avatar_url) + '" alt="">' : (x.kind === 'belediye' ? '🏛️' : '🏘️');
  }

  function bizStatus(b) {
    if (!b) return '';
    if (b.status === 'pending') return 'İnceleniyor';
    if (b.status === 'active') return b.verified ? 'Onaylı işletme' : 'Yayında';
    if (b.status === 'suspended') return 'Askıda';
    if (b.status === 'closed') return 'Başvuru reddedildi';
    return b.status || '';
  }

  function renderBusinessRail() {
    var activeInst = activeInstitutionAccount();
    var activeBiz = currentBusinessAccount();
    var owned = activeInst ? [] : activeBiz ? [activeBiz] : businessContexts();
    var active = activeBusinessAccount() || activeBiz;
    if (!active && state.businesses.panel && state.businesses.panel.biz) active = state.businesses.panel.biz;
    var current = active
      ? '<section class="prod-rail-card"><div class="prod-biz-rail-head"><span class="prod-biz-ic">' + bizAvatar(active) + '</span><div><h3>' + esc(active.name) + '</h3><small>' + esc(active.kind || 'İşletme') + ' · ' + esc(bizStatus(active)) + '</small></div></div>' +
        '<p class="prod-note">' + esc(businessRoleLabel(active.member_role)) + ' · İşletme bağlamındasın.</p>' +
        '<button class="prod-btn ghost sm" type="button" id="rail-context-switcher">Bağlam değiştir</button></section>'
      : '<section class="prod-rail-card"><h3>İşletme bağlamı</h3><p class="prod-sub" style="margin:0 0 9px">Yetkili olduğun işletmeye geçerek panelini yönetebilirsin.</p><button class="prod-btn ghost sm" type="button" id="rail-context-switcher">Bağlam değiştir</button></section>';
    var ownedSection = activeInst ? '' : '<section class="prod-rail-card"><h3>İşletmelerim</h3><p class="prod-rail-sub">' + owned.length + ' yetkili işletme</p>' +
      (owned.length ? '<div class="prod-rail-biz-list">' + owned.slice(0, 4).map(function (b) {
        return '<button type="button" class="prod-rail-biz-row" data-rail-biz="' + b.id + '"><span class="prod-biz-ic">' + bizAvatar(b) + '</span><span><b>' + esc(b.name) + '</b><small>' + esc(businessRoleLabel(b.member_role)) + '</small></span></button>';
      }).join('') + '</div>' : '<p class="prod-sub" style="margin:0">Henüz yetkili olduğun bir işletme yok.</p>') +
      '<button class="prod-btn ghost sm" type="button" data-view="businesses" style="margin-top:9px">İşletmeleri gör</button></section>';
    return current + ownedSection + railSocialCard() + '<section class="prod-rail-card"><h3>Bağlam notu</h3><p class="prod-sub" style="margin:0">İşletme bağlamında yalnızca bu işletme için yetkilerin görünür. Diğer bağlamlara geçmek için yukarıdaki düğmeyi kullan.</p></section>';
  }

  function pharmTime(iso) {
    if (!iso) return '';
    try { return new Intl.DateTimeFormat('tr-TR', { timeZone: 'Europe/Istanbul', hour: '2-digit', minute: '2-digit' }).format(new Date(iso)); } catch (e) { return ''; }
  }
  function pharmHours(x) { var a = pharmTime(x.dutyStart), b = pharmTime(x.dutyEnd); return a && b ? a + '–' + b : 'Gece boyunca'; }
  function pharmMapsUrl(x) {
    var destination;
    if (x.lat != null && x.lng != null) destination = Number(x.lat) + ',' + Number(x.lng);
    else {
      var name = String(x.name || 'Eczane');
      if (name.slice(-8).toLocaleLowerCase('tr-TR') !== 'eczanesi') name += ' Eczanesi';
      destination = [name, x.address, x.district, x.city].filter(Boolean).join(', ');
    }
    return 'https://www.google.com/maps/dir/?api=1&destination=' + encodeURIComponent(destination) + '&travelmode=driving';
  }
  function pharmLocal(x) {
    var hood = (state.profile && state.profile.active_hood_name) || state.feed.hoodName || '';
    return hood && String(x.address || '').toLocaleLowerCase('tr-TR').indexOf(hood.toLocaleLowerCase('tr-TR')) > -1;
  }
  function pharmacySectionHtml() {
    var ph = state.businesses.pharmacies || {};
    var rows = ph.rows || [];
    var mode = state.businesses.pharmacyMode || 'duty';
    var body;
    if (ph.loading) body = '<div class="prod-empty">Eczane listesi alınıyor…</div>';
    else if (ph.error) body = '<div class="prod-empty"><b>Liste alınamadı</b>' + esc(ph.error) + '<div class="prod-row" style="justify-content:center;margin-top:8px"><button class="prod-btn sm" type="button" data-pharm-mode="' + (ph.nearby ? 'nearby' : 'duty') + '">Tekrar dene</button><button class="prod-linkbtn" type="button" data-pharm-mode="' + (ph.nearby ? 'duty' : 'nearby') + '">' + (ph.nearby ? 'İlçemdeki nöbetçiler' : 'Yakınımdakiler') + '</button></div></div>';
    else if (!rows.length) body = '<div class="prod-empty"><b>Bugün için nöbetçi eczane bulunamadı</b>Liste gün içinde yayınlanabilir; biraz sonra tekrar deneyin.</div>';
    else body = '<div class="pharm-grid">' + rows.map(function (x) {
      var name = String(x.name || 'Eczane');
      if (name.slice(-8).toLocaleLowerCase('tr-TR') !== 'eczanesi') name += ' Eczanesi';
      return '<article class="pharm-card"><div class="pharm-head"><span class="pharm-ic">' + icon('plus', 18) + '</span><div><h3>' + esc(name) + '</h3><small>' + esc(x.district || '') + (x.city ? ' / ' + esc(x.city) : '') + '</small></div><span class="pharm-duty">' + (pharmLocal(x) ? 'Mahallende' : 'Nöbetçi') + '</span></div><p class="pharm-addr">' + esc(x.address || 'Adres bilgisi yok') + '</p><div class="pharm-meta"><span>' + icon('clock', 12) + ' ' + esc(pharmHours(x)) + '</span>' + (x.phoneE164 || x.phone ? '<span>' + icon('phone', 12) + ' ' + esc(x.phone || x.phoneE164) + '</span>' : '') + '</div><div class="pharm-actions">' + (x.phoneE164 ? '<a class="prod-btn sm" href="tel:' + esc(x.phoneE164) + '">Ara</a>' : '') + (x.mapsUrl || x.address ? '<a class="prod-btn ghost sm" href="' + esc(pharmMapsUrl(x)) + '" target="_blank" rel="noopener">Yol tarifi</a>' : '') + '</div></article>';
    }).join('') + '</div>';
    return '<section class="prod-card pharm-section"><div class="pharm-title"><div><span class="prod-eyebrow">Sağlık</span><h2>Nöbetçi eczaneler</h2><p class="prod-sub">' + (mode === 'nearby' ? 'Konumuna en yakın nöbetçi eczaneler.' : 'İlçendeki bugünkü nöbetçi eczaneler.') + '</p></div><div class="pharm-switch"><button type="button" class="' + (mode === 'duty' ? 'on' : '') + '" data-pharm-mode="duty">İlçemdekiler</button><button type="button" class="' + (mode === 'nearby' ? 'on' : '') + '" data-pharm-mode="nearby">Yakınımdakiler</button></div></div>' + body + '<p class="pharm-source">Kaynak: <a href="https://eczaneadresi.com" target="_blank" rel="noopener">Eczane Adresi</a> · e-Devlet/TİTCK nöbet verisi. Gitmeden önce eczaneyi arayıp teyit edin. Acil durumda 112.</p></section>';
  }
  function renderBusinesses() {
    var b = state.businesses;
    var owned = b.owned || [];
    var canApplyBusiness = !state.feed.guestMode && !activeInstitutionAccount() && !currentBusinessAccount();
    var pending = owned.filter(function (x) { return x.business && x.business.status === 'pending'; });
    var activeOwned = owned.filter(function (x) { return x.business && x.business.status === 'active'; });
    return '<div class="prod-grid"><div class="prod-stack">' +
      '<div class="prod-page-h"><div><p class="prod-eyebrow">' + esc(state.feed.hoodName || 'Mahallen') + '</p><h1 class="prod-title">İşletmeler</h1>' +
        '<p class="prod-sub">' + (canApplyBusiness ? 'Mahallendeki gerçek işletmeler. İşletme açmak için önce sakin hesabınla giriş yapmalı; vergi levhanı yükleyerek başvurmalısın.' : (isBel() ? 'Belediye sınırlarındaki gerçek işletmeler.' : 'Mahallendeki gerçek işletmeler.')) + '</p></div></div>' +
      '<div class="jb-seg jb-tabs" role="group" aria-label="İşletmeler ve iş ilanları"><button type="button" data-view="businesses" aria-pressed="true">İşletmeler</button><button type="button" data-view="ilanlar" aria-pressed="false">İş ilanları</button></div>' +
      pharmacySectionHtml() +
      (owned.length ? '<section class="prod-card"><h2>Benim işletmelerim</h2>' + owned.map(function (x) {
        var biz = x.business;
        if (!biz) return '';
        return '<div class="prod-biz"><span class="prod-biz-ic">' + bizAvatar(biz) + '</span>' +
          '<div class="prod-biz-b"><b>' + esc(biz.name) + ' <span class="prod-badge">' + esc(bizStatus(biz)) + '</span></b>' +
          '<small>' + esc(biz.kind) + (biz.address_public ? ' · ' + esc(biz.address_public) : '') + '</small></div>' +
          (biz.status === 'active' ? '<button class="prod-btn sm" data-biz-manage="' + biz.id + '">Yönet</button>' : '') + '</div>';
      }).join('') +
      (pending.length ? '<p class="prod-note">Vergi levhası incelemesi tamamlanınca işletmen yayına alınır. Durumu işletme panelinden takip edebilirsin.</p>' : '') +
      '</section>' : '') +
      (canApplyBusiness ? '<div class="prod-row"><button class="prod-btn" data-biz-apply="1">' + icon('store', 14) + ' Yeni işletme başvurusu</button></div>' : '') +
      '<section class="prod-card"><h2>' + (isBel() ? 'Belediye sınırlarındaki işletmeler' : 'Mahalle işletmeleri') + '</h2>' +
        (b.error ? '<p class="prod-error">' + esc(b.error) + '</p>' : '') +
        (b.loading ? '<div class="prod-empty">Yükleniyor…</div>' :
          b.rows.length ? b.rows.map(function (x) {
            var inner = '<span class="prod-biz-ic">' + bizAvatar(x) + '</span>' +
              '<div class="prod-biz-b"><b>' + esc(x.name) + (x.verified ? ' ' + verifyBadge('✓ Onaylı işletme', 'Onaylı işletme') : '') + '</b><small>' + esc(x.kind) + (x.address_public ? ' · ' + esc(x.address_public) : '') + '</small></div>' +
              '';
            return '<div class="prod-biz prod-biz-row"><button type="button" class="prod-biz-main" data-acct="business:' + esc(x.id) + '">' + inner + '</button>' +
              (x.site_slug ? '<a class="prod-biz-open" href="https://' + esc(x.site_slug) + '.mahallemiz.net/" target="_blank" rel="noopener">Siteyi aç ↗</a>' : '') + '</div>';
          }).join('') : '<div class="prod-empty"><b>Henüz yayında işletme yok</b>' + (canApplyBusiness ? 'İlk gerçek işletme başvurusunu sen yapabilirsin.' : 'Bu bölgede henüz yayında işletme yok.') + '</div>') +
      '</section></div>' +
      '<aside class="prod-side">' +
        (canApplyBusiness ? '<section class="prod-card"><h2>İşletme açmak</h2><p class="prod-sub" style="margin:0 0 8px">Önce sakin olarak kayıtlı olmalısın. Ardından işletme bilgilerini ve vergi levhanı yükle.</p>' +
          '<p class="prod-note">Belge herkese açık değildir; yalnızca platform incelemesinde kullanılır.</p></section>' : '') +
        '<section class="prod-card"><h2>Ücretsiz</h2><p class="prod-sub" style="margin:0">İşletme hesabı, vitrin ve tüm modüller ücretsizdir. Reklam veya komisyon alınmaz.</p></section>' +
      '</aside></div>';
  }

  function renderBusinessApply() {
    var f = state.businesses.form;
    var kinds = ['Kafe', 'Restoran', 'Berber', 'Kuaför', 'Güzellik salonu', 'Terzi', 'Fırın', 'Bakkal', 'Veteriner', 'Klinik', 'Ayakkabı tamircisi', 'Diğer'];
    return '<div class="prod-business-apply">' +
      '<button type="button" class="prod-back" data-nav-back="1" data-biz-back="1"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg><span>Geri</span></button>' +
      '<p class="prod-eyebrow" style="margin-top:16px">Sakin hesabıyla başvuru</p><h1 class="prod-title">İşletme başvurusu</h1>' +
      '<p class="prod-sub">Önce sakin olarak kayıtlı olduğun doğrulanır. İşletmen, vergi levhası incelendikten sonra yayına alınır.</p>' +
      (state.businesses.error ? '<p class="prod-error" style="margin-top:12px">' + esc(state.businesses.error) + '</p>' : '') +
      '<section class="prod-card" style="margin-top:16px"><form id="biz-apply-form">' +
        '<label class="prod-field"><span>İşletme adı</span><input class="prod-input" id="biz-name" maxlength="80" required placeholder="Örn. Moda Lokantası"></label>' +
        '<label class="prod-field"><span>İşletme türü</span><select class="prod-select" id="biz-kind">' +
          kinds.map(function (k) { return '<option value="' + esc(k) + '">' + esc(k) + '</option>'; }).join('') +
        '</select></label>' +
        '<label class="prod-field"><span>Herkese açık işletme adresi <small>isteğe bağlı</small></span><input class="prod-input" id="biz-address" maxlength="120" placeholder="Örn. Moda Cad. No:42, Caferağa"></label>' +
        '<label class="prod-field"><span>Vergi levhası <small>PDF, JPG veya PNG · en fazla 5 MB</small></span>' +
          '<input class="prod-input" type="file" id="biz-doc" accept="application/pdf,image/jpeg,image/png" required></label>' +
        '<p class="prod-note">Vergi levhası özel bir kasada tutulur; herkese açık işletme sayfasında görünmez. Belgeyi yalnızca yetkili platform incelemesi görür.</p>' +
        '<div class="prod-row"><button class="prod-btn" type="submit">Belgeyi gönder ve başvur</button>' +
          '<button class="prod-btn ghost" type="button" data-biz-back="1">Vazgeç</button></div>' +
      '</form></section></div>';
  }

  async function uploadPrivateDocument(file, bucket) {
    var ext = '';
    if (file.type === 'application/pdf') ext = '.pdf';
    else if (file.type === 'image/jpeg') ext = '.jpg';
    else if (file.type === 'image/png') ext = '.png';
    else throw new Error('Yalnızca PDF, JPG veya PNG yükleyebilirsin.');
    if (file.size > 5 * 1024 * 1024) throw new Error('Belge en fazla 5 MB olabilir.');
    var path = state.session.user_id + '/' + crypto.randomUUID() + ext;
    var encodedPath = path.split('/').map(encodeURIComponent).join('/');
    var res = await fetch(CFG.supabaseUrl.replace(/\/$/, '') + '/storage/v1/object/' + bucket + '/' + encodedPath, {
      method: 'POST',
      headers: {
        apikey: CFG.supabaseKey,
        Authorization: 'Bearer ' + state.session.access_token,
        'Content-Type': file.type,
        'x-upsert': 'false'
      },
      body: file
    });
    if (!res.ok) {
      var text = await res.text();
      var msg = text;
      try { msg = JSON.parse(text).message || JSON.parse(text).error || text; } catch (e) {}
      throw new Error(msg || 'Belge yüklenemedi.');
    }
    return path;
  }
  async function uploadBusinessDocument(file) { return uploadPrivateDocument(file, 'business-documents'); }
  async function uploadInstitutionDocument(file) { return uploadPrivateDocument(file, 'institution-documents'); }

  async function submitBusinessApplication() {
    var name = document.getElementById('biz-name').value.trim();
    var kind = document.getElementById('biz-kind').value;
    var address = document.getElementById('biz-address').value.trim();
    var file = document.getElementById('biz-doc').files[0];
    if (!name || name.length < 2) { toast('İşletme adı en az 2 karakter olmalı.'); return; }
    if (!file) { toast('Vergi levhasını yükle.'); return; }
    var btn = document.querySelector('#biz-apply-form button[type="submit"]');
    btn.disabled = true; btn.textContent = 'Belge yükleniyor…';
    state.businesses.error = '';
    try {
      var path = await uploadBusinessDocument(file);
      btn.textContent = 'Başvuru gönderiliyor…';
      await api('/rest/v1/rpc/apply_business', {
        method: 'POST',
        body: JSON.stringify({ p_name: name, p_kind: kind, p_address: address, p_document_path: path })
      });
      state.businesses.form = { name: '', kind: '', address: '' };
      clearPendingAccount();
      state.view = 'businesses';
      await loadBusinesses();
      renderApp();
      toast('Başvurun alındı; vergi levhası incelenecek.');
    } catch (err) {
      state.businesses.error = err.message || 'Başvuru gönderilemedi.';
      renderApp();
    }
  }

  var businessMod = window.MHMods.business({ esc: function () { return esc.apply(this, arguments); }, toast: function () { return toast.apply(this, arguments); }, api: function () { return api.apply(this, arguments); }, renderApp: function () { return renderApp.apply(this, arguments); }, contextTriggerHtml: function () { return contextTriggerHtml.apply(this, arguments); }, bizAvatar: function () { return bizAvatar.apply(this, arguments); }, bizStatus: function () { return bizStatus.apply(this, arguments); }, siteDate: function () { return siteDate.apply(this, arguments); }, state: state });
  var loadBusinessPanel = businessMod.loadBusinessPanel, renderBusinessPanel = businessMod.renderBusinessPanel, bindBizCatalog = businessMod.bindBizCatalog;

  var bizsiteMod = window.MHMods.bizsite({ esc: function () { return esc.apply(this, arguments); }, toast: function () { return toast.apply(this, arguments); }, api: function () { return api.apply(this, arguments); }, renderApp: function () { return renderApp.apply(this, arguments); }, CFG: CFG, state: state, loadBusinessPanel: function () { return loadBusinessPanel.apply(this, arguments); } });
  var openWebsiteEditorForBusiness = bizsiteMod.openWebsiteEditorForBusiness, openBusinessSiteEditor = bizsiteMod.openBusinessSiteEditor, renderBusinessSiteEditor = bizsiteMod.renderBusinessSiteEditor, bindBusinessSiteEditor = bizsiteMod.bindBusinessSiteEditor;

  async function loadAdmin() {
    state.admin.loading = true;
    state.admin.error = '';
    try {
      var res = await Promise.all([
        api('/rest/v1/rpc/admin_pending_businesses', { method: 'POST', body: '{}' }),
        api('/rest/v1/rpc/admin_pending_institutions', { method: 'POST', body: '{}' })
      ]);
      state.admin.rows = res[0] || [];
      state.admin.institutions = res[1] || [];
    } catch (e) {
      state.admin.error = e.message || 'Başvurular yüklenemedi.';
    } finally {
      state.admin.loading = false;
    }
  }

  async function openPrivateDocument(bucket, path) {
    var encoded = path.split('/').map(encodeURIComponent).join('/');
    var res = await fetch(CFG.supabaseUrl.replace(/\/$/, '') + '/storage/v1/object/sign/' + bucket + '/' + encoded, {
      method: 'POST',
      headers: {
        apikey: CFG.supabaseKey,
        Authorization: 'Bearer ' + state.session.access_token,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ expiresIn: 600 })
    });
    var data = await res.json().catch(function () { return {}; });
    if (!res.ok) throw new Error(data.message || data.error || 'Belge bağlantısı oluşturulamadı.');
    var signed = data.signedURL || data.signedUrl;
    if (!signed) throw new Error('Belge bağlantısı alınamadı.');
    var full = signed.indexOf('http') === 0 ? signed : CFG.supabaseUrl.replace(/\/$/, '') + '/storage/v1' + signed;
    window.open(full, '_blank', 'noopener');
  }
  function openBusinessDocument(path) { return openPrivateDocument('business-documents', path); }
  function openInstitutionDocument(path) { return openPrivateDocument('institution-documents', path); }

  async function reviewBusiness(id, approved) {
    var note = '';
    if (!approved) { var rn = await sitePrompt({ title: 'Başvuru reddedilsin mi?', text: 'Red gerekçesini yazabilirsin (isteğe bağlı).', inputType: 'textarea', rows: 3, maxLength: 300, confirmLabel: 'Reddet', cancelLabel: 'Vazgeç' }); if (rn === null) return; note = rn || ''; }
    await api('/rest/v1/rpc/review_business', {
      method: 'POST',
      body: JSON.stringify({ p_business_id: id, p_approved: approved, p_note: note })
    });
    await loadAdmin();
    renderApp();
    toast(approved ? 'İşletme onaylandı ve yayına alındı.' : 'Başvuru reddedildi.');
  }

  async function reviewInstitution(id, approved) {
    var note = '';
    if (!approved) { var rn = await sitePrompt({ title: 'Başvuru reddedilsin mi?', text: 'Red gerekçesini yazabilirsin (isteğe bağlı).', inputType: 'textarea', rows: 3, maxLength: 300, confirmLabel: 'Reddet', cancelLabel: 'Vazgeç' }); if (rn === null) return; note = rn || ''; }
    await api('/rest/v1/rpc/review_institution', {
      method: 'POST',
      body: JSON.stringify({ p_institution_id: id, p_approved: approved, p_note: note })
    });
    await loadAdmin();
    renderApp();
    toast(approved ? 'Kurum hesabı onaylandı.' : 'Kurum başvurusu reddedildi.');
  }

  function renderAdmin() {
    var a = state.admin;
    var bizRows = (a.rows || []).map(function (r) {
      return '<div class="prod-biz" style="align-items:flex-start"><div class="prod-biz-b"><b>' + esc(r.name) + '</b>' +
        '<small>' + esc(r.kind) + (r.address_public ? ' · ' + esc(r.address_public) : '') + '</small>' +
        '<small>Sahip: ' + esc(publicName(r.owner_display)) + ' · ' + esc(r.owner_no) + ' · ' + esc(r.applied_at ? new Date(r.applied_at).toLocaleDateString('tr-TR') : '') + '</small>' +
        '<div class="prod-row" style="margin-top:8px">' +
          (r.document_path ? '<button class="prod-btn sm" data-admin-doc="' + esc(r.document_path) + '">Vergi levhasını gör</button>' : '') +
          '<button class="prod-btn sm" data-admin-approve="' + r.business_id + '">Onayla</button>' +
          '<button class="prod-btn ghost sm" data-admin-reject="' + r.business_id + '">Reddet</button>' +
        '</div></div></div>';
    }).join('');
    var instRows = (a.institutions || []).map(function (r) {
      var kind = r.kind === 'belediye' ? 'Belediye' : 'Muhtar';
      return '<div class="prod-biz" style="align-items:flex-start"><div class="prod-biz-b"><b>' + kind + ' · ' + esc(r.name) + '</b>' +
        '<small>' + esc(r.il) + ' / ' + esc(r.ilce) + (r.hood_name ? ' · ' + esc(r.hood_name) + ' Mahallesi' : '') + '</small>' +
        '<small>Sahip: ' + esc(publicName(r.owner_display)) + ' · ' + esc(r.owner_no) + ' · ' + esc(r.applied_at ? new Date(r.applied_at).toLocaleDateString('tr-TR') : '') + '</small>' +
        '<div class="prod-row" style="margin-top:8px">' +
          (r.document_path ? '<button class="prod-btn sm" data-admin-inst-doc="' + esc(r.document_path) + '">Yetki belgesini gör</button>' : '') +
          '<button class="prod-btn sm" data-admin-inst-approve="' + r.institution_id + '">Onayla</button>' +
          '<button class="prod-btn ghost sm" data-admin-inst-reject="' + r.institution_id + '">Reddet</button>' +
        '</div></div></div>';
    }).join('');
    return '<div class="prod-business-apply"><p class="prod-eyebrow">Platform yönetimi</p><h1 class="prod-title">Hesap başvuruları</h1>' +
      '<p class="prod-sub">Vergi levhası ve yetki belgelerini incele; onayla veya reddet.</p>' +
      (a.error ? '<p class="prod-error" style="margin-top:12px">' + esc(a.error) + '</p>' : '') +
      (a.loading ? '<div class="prod-empty">Başvurular yükleniyor…</div>' :
        '<section class="prod-card" style="margin-top:16px"><h2>İşletme başvuruları</h2>' +
          (bizRows || '<div class="prod-empty"><b>Bekleyen işletme başvurusu yok</b>Yeni başvurular burada görünür.</div>') + '</section>' +
        '<section class="prod-card" style="margin-top:14px"><h2>Belediye ve muhtar başvuruları</h2>' +
          (instRows || '<div class="prod-empty"><b>Bekleyen kurum başvurusu yok</b>Yeni başvurular burada görünür.</div>') + '</section>') +
      '<div class="prod-row" style="margin-top:14px"><button type="button" class="prod-back" data-nav-back="1" data-admin-back="1"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg><span>Geri</span></button></div></div>';
  }

  function bindAdmin() {
    document.querySelectorAll('[data-admin-back]').forEach(function (b) { b.onclick = function () { go('profile'); }; });
    document.querySelectorAll('[data-admin-doc]').forEach(function (b) {
      b.onclick = async function () {
        try { await openBusinessDocument(b.dataset.adminDoc); }
        catch (e) { toast(e.message || 'Belge açılamadı.'); }
      };
    });
    document.querySelectorAll('[data-admin-approve]').forEach(function (b) {
      b.onclick = async function () {
        if (!(await siteConfirm({ title: 'İşletme onaylansın mı?', text: 'Vergi levhasını inceledin ve işletmeyi yayına almak istiyorsun.', confirmLabel: 'Onayla', cancelLabel: 'Vazgeç' }))) return;
        try { await reviewBusiness(b.dataset.adminApprove, true); } catch (e) { toast(e.message || 'Onaylanamadı.'); }
      };
    });
    document.querySelectorAll('[data-admin-reject]').forEach(function (b) {
      b.onclick = async function () {
        try { await reviewBusiness(b.dataset.adminReject, false); } catch (e) { toast(e.message || 'Reddedilemedi.'); }
      };
    });
    document.querySelectorAll('[data-admin-inst-doc]').forEach(function (b) {
      b.onclick = async function () {
        try { await openInstitutionDocument(b.dataset.adminInstDoc); }
        catch (e) { toast(e.message || 'Belge açılamadı.'); }
      };
    });
    document.querySelectorAll('[data-admin-inst-approve]').forEach(function (b) {
      b.onclick = async function () {
        if (!(await siteConfirm({ title: 'Kurum hesabı onaylansın mı?', text: 'Yetki belgesini inceledin ve kurum hesabını açmak istiyorsun.', confirmLabel: 'Onayla', cancelLabel: 'Vazgeç' }))) return;
        try { await reviewInstitution(b.dataset.adminInstApprove, true); } catch (e) { toast(e.message || 'Onaylanamadı.'); }
      };
    });
    document.querySelectorAll('[data-admin-inst-reject]').forEach(function (b) {
      b.onclick = async function () {
        try { await reviewInstitution(b.dataset.adminInstReject, false); } catch (e) { toast(e.message || 'Reddedilemedi.'); }
      };
    });
  }

  var appliesMod = window.MHMods.applies({ isVerifiedResident: function () { return isVerifiedResident.apply(this, arguments); }, setPendingAccount: function () { return setPendingAccount.apply(this, arguments); }, clearPendingAccount: function () { return clearPendingAccount.apply(this, arguments); }, esc: function () { return esc.apply(this, arguments); }, icon: function () { return icon.apply(this, arguments); }, toast: function () { return toast.apply(this, arguments); }, api: function () { return api.apply(this, arguments); }, loadProfile: function () { return loadProfile.apply(this, arguments); }, renderApp: function () { return renderApp.apply(this, arguments); }, go: function () { return go.apply(this, arguments); }, uploadInstitutionDocument: function () { return uploadInstitutionDocument.apply(this, arguments); }, state: state });
  var openInstitutionApply = appliesMod.openInstitutionApply, renderInstitutionApply = appliesMod.renderInstitutionApply, bindInstitutionApply = appliesMod.bindInstitutionApply, openVerificationApply = appliesMod.openVerificationApply, renderVerificationApply = appliesMod.renderVerificationApply, bindVerificationApply = appliesMod.bindVerificationApply;

  async function areaHoodFilter() {
    var inst = activeInstitutionAccount();
    var h = await resolveAccountFeedHood();
    if (inst && inst.kind === 'belediye' && h) {
      try {
        var q = '/rest/v1/hoods?select=id&status=eq.active&il=eq.' + encodeURIComponent(h.il) + '&ilce=eq.' + encodeURIComponent(inst.ilce || h.ilce) + (inst.belde ? '&belde=eq.' + encodeURIComponent(inst.belde) : '') + '&limit=2000';
        var rows = await api(q);
        var ids = (rows || []).map(function (x) { return x.id; });
        if (ids.length) return 'hood_id=in.(' + ids.join(',') + ')';
      } catch (e0) {}
    }
    return 'hood_id=eq.' + encodeURIComponent(h ? h.id : state.profile.active_hood_id);
  }

  async function fetchHoodMeta() {
    var h = [await resolveAccountFeedHood()];
    var row = h && h[0] ? h[0] : null;
    var bInst = activeInstitutionAccount();
    if (row && bInst && bInst.kind === 'belediye') row = { id: row.id, il: row.il, ilce: bInst.ilce || row.ilce, name: bInst.belde || bInst.ilce || row.name };
    if (row) {
      state.feed.hoodName = row.name;
      state.feed.hoodIl = row.il;
      state.feed.hoodIlce = row.ilce;
    }
    return row;
  }

  async function loadKurumlar() {
    state.kurumlar.loading = true;
    state.kurumlar.error = '';
    try {
      var h = await fetchHoodMeta();
      state.kurumlar.hood = h;
      if (!h) throw new Error('Mahalle bulunamadı.');
      var base = '/rest/v1/institutions?select=id,kind,name,il,ilce,hood_id,status,verified,avatar_url,contact_phone,contact_email,contact_website,contact_address&status=eq.active';
      var muhtar = await api(base + '&kind=eq.muhtar&' + await areaHoodFilter());
      var belediye = await api(base + '&kind=eq.belediye&il=eq.' + encodeURIComponent(h.il) + '&ilce=eq.' + encodeURIComponent(h.ilce));
      state.kurumlar.rows = (belediye || []).concat(muhtar || []);
    } catch (e) {
      state.kurumlar.error = e.message || 'Kurumlar yüklenemedi.';
      state.kurumlar.rows = [];
    } finally {
      state.kurumlar.loading = false;
    }
  }

  function renderKurumlar() {
    var k = state.kurumlar;
    var empty = !k.loading && !k.error && !k.rows.length;
    var orgMode = !!(activeInstitutionAccount() || currentBusinessAccount());
    return '<div class="prod-page-h"><div><p class="prod-eyebrow">' + esc(state.feed.hoodName || 'Mahallen') + ' · ' + esc(state.feed.hoodIlce || '') + '</p>' +
      '<h1 class="prod-title">Kurumlar</h1><p class="prod-sub">' + (isBel() ? 'Belediye sınırlarınızdaki belediye ve muhtarlık hesapları.' : 'Mahallenizin bağlı olduğu belediye ve muhtarlık hesapları.') + '</p></div></div>' +
      (k.loading ? '<div class="prod-card"><div class="prod-empty">Kurumlar yükleniyor…</div></div>' :
        k.error ? '<div class="prod-card"><div class="prod-empty" style="color:#A33A2A">' + esc(k.error) + '</div></div>' :
        empty ? '<section class="prod-card"><div class="prod-empty"><b>' + (isBel() ? 'Belediye sınırlarınızdaki kurum hesapları henüz aktif olmamıştır' : 'Mahallenizin bağlı olduğu kurumların hesapları henüz aktif olmamıştır') + '</b>' +
          'Belediye veya muhtarlık henüz Mahallemiz’de resmî hesap açmamış.' + (orgMode ? '</div></section>' :
          ' Kurum yetkilisiysen ücretsiz hesap başvurusu yapabilirsin.' +
          '<div class="prod-row" style="justify-content:center;margin-top:12px"><button class="prod-btn sm" data-kurum-account="belediye">Belediye hesabı aç</button>' +
          '<button class="prod-btn ghost sm" data-kurum-account="muhtar">Muhtar hesabı aç</button></div></div></section>') :
        '<div class="prod-feed-list">' + k.rows.map(function (x) {
          return '<section class="prod-card prod-inst-card" data-inst-card="' + x.id + '" role="button" tabindex="0">' +
            '<div class="prod-biz"><span class="prod-biz-ic">' + instAvatar(x) + '</span>' +
            '<div class="prod-biz-b"><b>' + esc(x.name) + ' <span class="prod-badge">' + (x.verified ? 'Onaylı kurum' : 'Kurum') + '</span></b>' +
            '<small>' + (x.kind === 'belediye' ? 'Belediye' : 'Muhtar') + ' · ' + esc(x.il) + ' / ' + esc(x.ilce) + '</small>' +
            (x.contact_phone ? '<small class="prod-inst-contact-hint">' + icon('phone', 11) + ' ' + esc(x.contact_phone) + '</small>' : '') +
            '</div><button class="prod-btn ghost sm" type="button">Profili gör</button></div></section>';
        }).join('') + '</div>') +
      (orgMode ? '' : '<p class="prod-note" style="margin-top:14px">Kurum hesapları ücretsizdir. Resmî hesap açmak için sakin girişi ve yetki belgesi gerekir.</p>');
  }

  function bindKurumlar() {
    document.querySelectorAll('[data-kurum-account]').forEach(function (b) {
      b.onclick = function () { startAccount(b.dataset.kurumAccount); };
    });
    document.querySelectorAll('[data-inst-card]').forEach(function (card) {
      var open = function () { openInstitutionInfo(card.dataset.instCard); };
      card.onclick = open;
      card.onkeydown = function (e) {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); }
      };
    });
  }

  async function loadMahalle() {
    state.mahalle.loading = true;
    try {
      var h = await fetchHoodMeta();
      var biz = await api('/rest/v1/businesses?select=id&hood_id=eq.' + encodeURIComponent(h.id) + '&status=eq.active');
      var muhtar = await api('/rest/v1/institutions?select=id&status=eq.active&kind=eq.muhtar&hood_id=eq.' + encodeURIComponent(h.id));
      var belediye = await api('/rest/v1/institutions?select=id&status=eq.active&kind=eq.belediye&il=eq.' + encodeURIComponent(h.il) + '&ilce=eq.' + encodeURIComponent(h.ilce));
      var posts = await api('/rest/v1/posts?select=id&hood_id=eq.' + encodeURIComponent(h.id) + '&status=eq.published');
      state.mahalle.hood = h;
      state.mahalle.bizCount = (biz || []).length;
      state.mahalle.instCount = (muhtar || []).length + (belediye || []).length;
      state.mahalle.postCount = (posts || []).length;
    } catch (e) {
      state.mahalle.error = e.message || 'Mahalle yüklenemedi.';
    } finally {
      state.mahalle.loading = false;
    }
  }

  function renderMahalle() {
    var m = state.mahalle;
    if (m.loading) return '<div class="prod-card"><div class="prod-empty">Mahalle yükleniyor…</div></div>';
    if (m.error || !m.hood) return '<div class="prod-card"><div class="prod-empty" style="color:#A33A2A">' + esc(m.error || 'Mahalle bulunamadı.') + '</div></div>';
    var h = m.hood;
    return '<div class="prod-page-h"><div><p class="prod-eyebrow">Mahalle</p><h1 class="prod-title">' + esc(h.name) + '</h1>' +
      '<p class="prod-sub">' + esc(h.ilce) + ' / ' + esc(h.il) + ' · Mahallemiz’deki komşuluk alanın.</p></div>' +
      '<button class="prod-btn ghost sm" id="change-hood">Mahalle değiştir</button></div>' +
      '<div class="prod-account-grid" style="margin-top:2px">' +
        '<div class="prod-account-card"><span class="prod-account-ic">' + icon('home', 20) + '</span><h3>' + esc(h.name) + '</h3><p>Sadece bu mahallenin akışını ve komşularını görürsün.</p><button class="prod-btn ghost" data-view="feed">Akışa git</button></div>' +
        '<div class="prod-account-card"><span class="prod-account-ic">' + icon('store', 20) + '</span><h3>Mahalle işletmeleri</h3><p>' + m.bizCount + ' gerçek işletme kaydı.</p><button class="prod-btn ghost" data-view="businesses">İşletmeleri gör</button></div>' +
        '<div class="prod-account-card"><span class="prod-account-ic">' + icon('bank', 20) + '</span><h3>Resmî kurumlar</h3><p>' + (m.instCount ? m.instCount + ' aktif kurum hesabı.' : 'Bağlı kurum hesapları henüz aktif değil.') + '</p><button class="prod-btn ghost" data-view="kurumlar">Kurumları gör</button></div>' +
      '</div>' +
      '<div class="prod-row" style="margin-top:16px"><span class="prod-badge">' + m.postCount + ' yayınlanmış gönderi</span><span class="prod-badge">' + m.bizCount + ' işletme</span><span class="prod-badge">' + m.instCount + ' kurum</span></div>';
  }

  async function loadNotifications() {
    state.notifications.loading = true;
    state.notifications.error = '';
    var accountItems = [];
    var noteItems = [];
    try {
      var p = state.profile;
      if (p.verification) {
        if (p.verification.status === 'pending') accountItems.push({ kind: 'account', title: 'Onaylı sakin başvurun inceleniyor', note: 'Başvurun platform yöneticisi tarafından değerlendirilecek.', view: 'profile' });
        else if (p.verification.status === 'approved') accountItems.push({ kind: 'account', title: 'Onaylı sakin oldun', note: 'Artık mahalle akışına gönderi ve yorum yazabilirsin.', view: 'profile' });
        else if (p.verification.status === 'rejected') accountItems.push({ kind: 'account', title: 'Onaylı sakin başvurun reddedildi', note: p.verification.review_note || 'Profilinden yeniden başvurabilirsin.', view: 'profile' });
      }
      var bm = await api('/rest/v1/business_members?select=business:businesses(id,name,status,verified)&profile_id=eq.' + encodeURIComponent(state.session.user_id) + '&status=eq.active');
      (bm || []).forEach(function (x) {
        if (!x.business) return;
        if (x.business.status === 'pending') accountItems.push({ kind: 'account', title: x.business.name + ' başvurusu inceleniyor', note: 'Vergi levhası incelemesi tamamlanınca yayına alınacak.', view: 'profile' });
        else if (x.business.status === 'active') accountItems.push({ kind: 'account', title: x.business.name + ' yayında', note: 'İşletmen mahalle dizininde görünüyor.', view: 'businesses' });
      });
      (p.institutions || []).forEach(function (x) {
        if (x.status === 'pending') accountItems.push({ kind: 'account', title: x.name + ' başvurusu inceleniyor', note: 'Yetki belgesi incelemesi tamamlanınca hesap açılacak.', view: 'profile' });
        else if (x.status === 'active') accountItems.push({ kind: 'account', title: x.name + ' hesabı aktif', note: 'Kurum hesabın onaylandı.', view: 'kurumlar' });
      });
      var ownInst = await api('/rest/v1/institutions?select=id,name,kind,status&owner_id=eq.' + encodeURIComponent(state.session.user_id));
      (ownInst || []).forEach(function (x) {
        if (p.institutions && p.institutions.some(function (y) { return y.id === x.id; })) return;
        if (x.status === 'pending') accountItems.push({ kind: 'account', title: x.name + ' başvurusu inceleniyor', note: 'Yetki belgesi incelemesi tamamlanınca hesap açılacak.', view: 'profile' });
      });
      var now = new Date().toISOString();
      accountItems = accountItems.map(function (x) {
        return Object.assign({ id: null, read_at: now, created_at: now }, x);
      });
      try {
        var notes = await api('/rest/v1/notifications?select=id,kind,title,body,link_view,created_at,read_at&profile_id=eq.' + encodeURIComponent(state.session.user_id) + notifCtxParam() + '&order=created_at.desc&limit=40');
        noteItems = (notes || []).map(function (n) {
          return { id: n.id, kind: n.kind || 'info', title: n.title, note: n.body || '', view: n.link_view || '', created_at: n.created_at, read_at: n.read_at };
        });
      } catch (e) { noteItems = []; }
      state.notifications.items = noteItems.concat(accountItems);
      state.notifications.unread = noteItems.filter(function (x) { return !x.read_at; }).length;
      state.notifications.unreadTalep = noteItems.filter(function (x) { return !x.read_at && x.kind === 'complaint'; }).length;
      state.notifications.unreadGroup = noteItems.filter(function (x) { return !x.read_at && String(x.kind || '').indexOf('group_') === 0; }).length;
      updateNavBadges();
    } catch (e) {
      state.notifications.error = e.message || 'Bildirimler yüklenemedi.';
    } finally {
      state.notifications.loading = false;
    }
  }

  function notifMeta(kind) {
    var map = {
      comment: { icon: 'message', label: 'Yorum' },
      group_invite: { icon: 'users', label: 'Grup daveti' },
      group_join: { icon: 'users', label: 'Grup' },
      security: { icon: 'shield', label: 'Güvenlik' },
      hood_change: { icon: 'pin', label: 'Mahalle' },
      account: { icon: 'user', label: 'Hesap' },
      business: { icon: 'store', label: 'İşletme' },
      institution: { icon: 'bank', label: 'Kurum' },
      complaint: { icon: 'message', label: 'Talep' },
      job: { icon: 'briefcase', label: 'İş ilanı' }
    };
    return map[kind] || { icon: 'bell', label: 'Bildirim' };
  }

  function notifGroupLabel(iso) {
    var d = new Date(iso);
    if (isNaN(d.getTime())) return 'Daha önce';
    var now = new Date();
    var start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    if (d >= start) return 'Bugün';
    var week = new Date(start.getTime() - 6 * 24 * 60 * 60 * 1000);
    if (d >= week) return 'Bu hafta';
    return 'Daha önce';
  }

  function renderNotifications() {
    var n = state.notifications;
    var all = n.items || [];
    var filter = n.filter || 'all';
    var unreadCount = all.filter(function (x) { return !x.read_at; }).length;
    var securityCount = all.filter(function (x) { return x.kind === 'security'; }).length;
    var visible = all.filter(function (x) {
      if (filter === 'unread') return !x.read_at;
      if (filter === 'security') return x.kind === 'security';
      return true;
    });
    var filters = [
      { id: 'all', label: 'Tümü', count: all.length },
      { id: 'unread', label: 'Okunmamış', count: unreadCount },
      { id: 'security', label: 'Güvenlik', count: securityCount }
    ];
    var header = '<div class="prod-page-h prod-notif-head"><div><p class="prod-eyebrow">Hesap</p><h1 class="prod-title">Bildirimler</h1>' +
      '<p class="prod-sub">Yorumlar, grup hareketleri, güvenlik uyarıları ve hesap durumların tek yerde.</p></div>' +
      '<div class="prod-notif-head-actions"><span class="prod-notif-unread-pill"><i></i>' + unreadCount + ' okunmamış</span>' +
        (unreadCount ? '<button class="prod-btn ghost sm" id="notif-read-all" type="button">Tümünü okundu işaretle</button>' : '') +
      '</div></div>';
    var toolbar = '<div class="prod-notif-toolbar"><div class="prod-notif-tabs">' + filters.map(function (f) {
      return '<button class="prod-notif-tab' + (filter === f.id ? ' on' : '') + '" type="button" data-notif-filter="' + f.id + '">' + f.label + '<span>' + f.count + '</span></button>';
    }).join('') + '</div>' +
      '<span class="prod-notif-toolbar-note">' + (filter === 'unread' ? 'Okunmamış bildirimler' : filter === 'security' ? 'Güvenlik bildirimleri' : 'Son 40 bildirim') + '</span></div>';
    var body = '';
    if (n.loading) {
      body = '<div class="prod-notif-skeleton-list">' + [0, 1, 2].map(function (i) {
        return '<div class="prod-notif-skeleton" style="--i:' + i + '"><span></span><div><i></i><i></i><i></i></div></div>';
      }).join('') + '</div>';
    } else if (n.error) {
      body = '<div class="prod-notif-empty"><span class="prod-notif-empty-ic">' + icon('bell', 22) + '</span><b>Bildirimler yüklenemedi</b><p>' + esc(n.error) + '</p></div>';
    } else if (!visible.length) {
      body = '<div class="prod-notif-empty"><span class="prod-notif-empty-ic">' + icon(filter === 'unread' ? 'check' : 'bell', 22) + '</span><b>' + (filter === 'unread' ? 'Okunmamış bildirim yok' : filter === 'security' ? 'Güvenlik bildirimi yok' : 'Henüz bildirim yok') + '</b><p>' + (filter === 'all' ? 'Yorumlar, grup davetleri ve hesap durumları burada görünecek.' : 'Bu filtrede gösterilecek bir bildirim bulunmuyor.') + '</p></div>';
    } else {
      var groups = {};
      visible.forEach(function (x) {
        var label = notifGroupLabel(x.created_at);
        (groups[label] = groups[label] || []).push(x);
      });
      var order = ['Bugün', 'Bu hafta', 'Daha önce'];
      var index = 0;
      body = order.filter(function (label) { return groups[label]; }).map(function (label) {
        return '<section class="prod-notif-group"><h2 class="prod-notif-group-title">' + label + '<span>' + groups[label].length + '</span></h2><div class="prod-notif-list">' +
          groups[label].map(function (x) {
            var meta = notifMeta(x.kind);
            var unread = !x.read_at;
            var full = new Date(x.created_at).toLocaleString('tr-TR');
            var delay = index++ * 45;
            return '<article class="prod-notif-card' + (unread ? ' is-unread' : '') + '" style="--notif-delay:' + delay + 'ms">' +
              '<span class="prod-notif-ic is-' + esc(x.kind) + '">' + icon(meta.icon, 18) + '</span>' +
              '<div class="prod-notif-body"><div class="prod-notif-meta"><span class="prod-notif-kind">' + esc(meta.label) + '</span><time datetime="' + esc(x.created_at || '') + '" title="' + esc(full) + '">' + esc(timeAgo(x.created_at)) + '</time></div>' +
                '<b>' + esc(x.title) + '</b>' + (x.note ? '<p>' + esc(x.note) + '</p>' : '') +
                (x.view ? '<button class="prod-notif-open" type="button" data-notif-open="' + esc(x.id || '') + '" data-notif-view="' + esc(x.view) + '">Aç ' + icon('arrow', 12) + '</button>' : '') +
              '</div>' + (unread ? '<span class="prod-notif-dot" aria-label="Okunmamış"></span>' : '') + '</article>';
          }).join('') + '</div></section>';
      }).join('');
    }
    return header + toolbar + body;
  }

  async function bindNotifications() {
    document.querySelectorAll('[data-notif-filter]').forEach(function (b) {
      b.onclick = function () { state.notifications.filter = b.dataset.notifFilter; renderApp(); };
    });
    var readAll = document.getElementById('notif-read-all');
    if (readAll) readAll.onclick = async function () {
      if (state.notifications.marking) return;
      state.notifications.marking = true;
      readAll.disabled = true;
      try {
        await api('/rest/v1/notifications?profile_id=eq.' + encodeURIComponent(state.session.user_id) + notifCtxParam() + '&read_at=is.null', {
          method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ read_at: new Date().toISOString() })
        });
        (state.notifications.items || []).forEach(function (x) { if (!x.read_at) x.read_at = new Date().toISOString(); });
        state.notifications.unread = 0;
        updateNavBadges();
        renderApp();
        toast('Tüm bildirimler okundu.');
      } catch (e) { toast(e.message || 'Bildirimler güncellenemedi.'); readAll.disabled = false; }
      state.notifications.marking = false;
    };
    document.querySelectorAll('[data-notif-open]').forEach(function (b) {
      b.onclick = async function () {
        var id = b.dataset.notifOpen;
        var view = b.dataset.notifView;
        if (id) {
          try {
            await api('/rest/v1/notifications?id=eq.' + encodeURIComponent(id), {
              method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ read_at: new Date().toISOString() })
            });
            var item = (state.notifications.items || []).filter(function (x) { return x.id === id; })[0];
            if (item && !item.read_at) { item.read_at = new Date().toISOString(); state.notifications.unread = Math.max(0, (state.notifications.unread || 1) - 1); if (item.kind === 'complaint') state.notifications.unreadTalep = Math.max(0, (state.notifications.unreadTalep || 1) - 1); if (String(item.kind || '').indexOf('group_') === 0) state.notifications.unreadGroup = Math.max(0, (state.notifications.unreadGroup || 1) - 1); updateNavBadges(); }
          } catch (e) {}
        }
        if (view && view.indexOf('post:') === 0 && window.MHPostX) { window.MHPostX.open(view.slice(5)); return; }
        if (view) go(view); else renderApp();
      };
    });
  }

  var complaintsMod = window.MHMods.complaints({ state: state, api: function () { return api.apply(this, arguments); }, esc: function () { return esc.apply(this, arguments); }, icon: function () { return icon.apply(this, arguments); }, toast: function () { return toast.apply(this, arguments); }, renderApp: function () { return renderApp(); }, activeInstitution: function () { return activeInstitutionAccount(); } });
  var bizopsMod = window.MHMods.bizops({ state: state, api: function () { return api.apply(this, arguments); }, esc: function () { return esc.apply(this, arguments); }, toast: function () { return toast.apply(this, arguments); }, siteConfirm: function () { return siteConfirm.apply(this, arguments); }, siteDate: function () { return siteDate.apply(this, arguments); }, siteDateTime: function () { return siteDateTime.apply(this, arguments); }, publicName: function () { return publicName.apply(this, arguments); } });
  var jobsMod = window.MHMods.jobs({ orgMode: function () { return !!(activeInstitutionAccount() || currentBusinessAccount()); }, confirm: function () { return siteConfirm.apply(this, arguments); }, state: state, api: function () { return api.apply(this, arguments); }, esc: function () { return esc.apply(this, arguments); }, icon: function () { return icon.apply(this, arguments); }, toast: function () { return toast.apply(this, arguments); }, renderApp: function () { return renderApp(); } });
  var eventsMod = window.MHMods.events({ state: state, api: function () { return api.apply(this, arguments); }, esc: function () { return esc.apply(this, arguments); }, icon: function () { return icon.apply(this, arguments); }, publicName: function () { return publicName.apply(this, arguments); }, renderRsvpBlock: function () { return renderRsvpBlock.apply(this, arguments); } });
  var loadEvents = eventsMod.load, renderEvents = eventsMod.render, eventDateKey = eventsMod.dateKey, renderEventCalendar = eventsMod.calendar;

  var messagesMod = window.MHMods.messages({ esc: function () { return esc.apply(this, arguments); }, icon: function () { return icon.apply(this, arguments); }, siteConfirm: function () { return siteConfirm.apply(this, arguments); }, toast: function () { return toast.apply(this, arguments); }, timeAgo: function () { return timeAgo.apply(this, arguments); }, initials: function () { return initials.apply(this, arguments); }, publicName: function () { return publicName.apply(this, arguments); }, api: function () { return api.apply(this, arguments); }, ensureWriteAccess: function () { return ensureWriteAccess.apply(this, arguments); }, renderApp: function () { return renderApp.apply(this, arguments); }, activeGroupContext: function () { return activeGroupContext.apply(this, arguments); }, groupBelongsToContext: function () { return groupBelongsToContext.apply(this, arguments); }, state: state });
  var loadMessages = messagesMod.loadMessages, renderMessages = messagesMod.renderMessages, bindMessages = messagesMod.bindMessages, openGroupChat = messagesMod.openGroupChat, renderGroupChat = messagesMod.renderGroupChat, bindGroupChat = messagesMod.bindGroupChat;

  async function loadOtherInstitutions() {
    state.otherInstitutions.loading = true;
    state.otherInstitutions.error = '';
    state.otherInstitutions.rows = [];
    state.view = 'kurumlarDiger';
    state.tabMenu = null;
    renderApp();
    try {
      var h = await fetchHoodMeta();
      if (!h) throw new Error('Mahalle bulunamadı.');
      var base = '/rest/v1/institutions?select=id,kind,name,il,ilce,hood_id,status,verified,avatar_url,contact_phone&status=eq.active';
      var rows = await api(base + '&il=eq.' + encodeURIComponent(h.il) + '&order=ilce.asc,name.asc');
      state.otherInstitutions.rows = rows || [];
    } catch (e) {
      state.otherInstitutions.error = e.message || 'Diğer kurumlar yüklenemedi.';
    } finally {
      state.otherInstitutions.loading = false;
      renderApp();
    }
  }
  function renderOtherInstitutions() {
    var o = state.otherInstitutions;
    var rows = o.rows || [];
    return '<div class="prod-page-h"><div><button type="button" class="prod-back" data-nav-back="1" data-view="kurumlar"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg><span>Geri</span></button><p class="prod-eyebrow" style="margin-top:8px">İl geneli</p><h1 class="prod-title">Diğer kurumlar</h1><p class="prod-sub">İldeki ve diğer ilçelerdeki belediye ve muhtarlık hesapları.</p></div></div>' +
      (o.loading ? '<div class="prod-card"><div class="prod-empty">Kurumlar yükleniyor…</div></div>' :
        o.error ? '<div class="prod-card"><div class="prod-empty" style="color:#A33A2A">' + esc(o.error) + '</div></div>' :
        rows.length ? '<div class="prod-feed-list">' + rows.map(function (x) {
          return '<section class="prod-card prod-inst-card" data-other-inst-card="' + esc(x.id) + '" role="button" tabindex="0"><div class="prod-biz"><span class="prod-biz-ic">' + instAvatar(x) + '</span><div class="prod-biz-b"><b>' + esc(x.name) + ' <span class="prod-badge">' + (x.verified ? 'Onaylı kurum' : 'Kurum') + '</span></b><small>' + (x.kind === 'belediye' ? 'Belediye' : 'Muhtar') + ' · ' + esc(x.il) + ' / ' + esc(x.ilce) + '</small></div><button class="prod-btn ghost sm" type="button">Profili gör</button></div></section>';
        }).join('') + '</div>' : '<section class="prod-card"><div class="prod-empty"><b>Başka kurum bulunamadı</b>Bu ilde aktif belediye veya muhtarlık hesabı yok.</div></section>');
  }
  function bindOtherInstitutions() {
    document.querySelectorAll('[data-other-inst-card]').forEach(function (card) {
      var open = function () { openInstitutionInfo(card.dataset.otherInstCard); };
      card.onclick = open;
      card.onkeydown = function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } };
    });
  }

  async function loadWidget() {
    state.widget.loading = true;
    state.widget.error = '';
    try {
      var h = await fetchHoodMeta();
      var biz = await api('/rest/v1/businesses?select=id,name,kind&' + await areaHoodFilter() + '&status=eq.active');
      var mods = await api('/rest/v1/modules?select=id,name,description&status=eq.active');
      var bm = [];
      if (biz && biz.length) {
        var ids = biz.map(function (x) { return x.id; }).join(',');
        bm = await api('/rest/v1/business_modules?select=business_id,module_id&business_id=in.(' + ids + ')');
      }
      var bizMap = {};
      (biz || []).forEach(function (x) { bizMap[x.id] = x; });
      var modMap = {};
      (mods || []).forEach(function (x) { modMap[x.id] = x; });
      state.widget.items = (bm || []).map(function (x) {
        return { business: bizMap[x.business_id], module: modMap[x.module_id] };
      }).filter(function (x) { return x.business && x.module; });
    } catch (e) {
      state.widget.error = e.message || 'Widget’lar yüklenemedi.';
      state.widget.items = [];
    } finally {
      state.widget.loading = false;
    }
  }

  function renderWidget() {
    var w = state.widget;
    return '<div class="prod-page-h"><div><p class="prod-eyebrow">' + (isBel() ? 'Belediye sınırı araçları' : 'Mahalle araçları') + '</p><h1 class="prod-title">Widget</h1>' +
      '<p class="prod-sub">Mahallendeki işletmelerin açık modülleri ve hızlı mahalle erişimleri.</p></div></div>' +
      (w.loading ? '<div class="prod-card"><div class="prod-empty">Widget’lar yükleniyor…</div></div>' :
        w.error ? '<div class="prod-card"><div class="prod-error">' + esc(w.error) + '</div></div>' :
        w.items.length ? '<div class="prod-account-grid">' + w.items.map(function (x) {
          return '<div class="prod-account-card"><span class="prod-account-ic">' + icon('layers', 20) + '</span>' +
            '<h3>' + esc(x.module.name) + '</h3><p>' + esc(x.business.name) + ' · ' + esc(x.business.kind) + '<br>' + esc(x.module.description || '') + '</p>' +
            '<span class="prod-badge">İşletme modülü</span></div>';
        }).join('') + '</div>' :
        '<div class="prod-card"><div class="prod-empty"><b>Henüz açık işletme modülü yok</b>Mahallendeki işletmeler modül açtığında burada görünür.</div></div>') +
      '<div class="prod-account-grid" style="margin-top:16px">' +
        '<div class="prod-account-card"><span class="prod-account-ic">' + icon('pin', 20) + '</span><h3>Mahalle</h3><p>Mahalle bilgileri ve gündemine git.</p><button class="prod-btn ghost" data-view="mahalle">Mahalleyi aç</button></div>' +
        '<div class="prod-account-card"><span class="prod-account-ic">' + icon('bank', 20) + '</span><h3>Kurumlar</h3><p>Belediye ve muhtarlık hesaplarını gör.</p><button class="prod-btn ghost" data-view="kurumlar">Kurumlara git</button></div>' +
        '<div class="prod-account-card"><span class="prod-account-ic">' + icon('bell', 20) + '</span><h3>Bildirimler</h3><p>Başvuru ve hesap durumlarını takip et.</p><button class="prod-btn ghost" data-view="notifications">Bildirimlere git</button></div>' +
      '</div>';
  }

  async function loadGroups() {
    state.groups.loading = true;
    state.groups.error = '';
    try {
      var ctx = activeGroupContext();
      var base = '/rest/v1/groups?select=id,name,description,kind,visibility,owner_id,created_at,institution_id,business_id,hood_id&order=created_at.desc';
      if (ctx.kind === 'institution') base += '&institution_id=eq.' + encodeURIComponent(ctx.id);
      else if (ctx.kind === 'business') base += '&business_id=eq.' + encodeURIComponent(ctx.id);
      else base += '&institution_id=is.null&business_id=is.null&hood_id=eq.' + encodeURIComponent(ctx.hoodId || 0);
      var all = await api(base);
      var mem = await api('/rest/v1/group_members?select=group_id,role,status&profile_id=eq.' + encodeURIComponent(state.session.user_id) + '&status=eq.active');
      var roles = {};
      (mem || []).forEach(function (x) { roles[x.group_id] = x.role; });
      if (ctx.kind === 'resident' && mem && mem.length) {
        try {
          var orgGroups = await api('/rest/v1/groups?select=id,name,description,kind,visibility,owner_id,created_at,institution_id,business_id,hood_id&or=(institution_id.not.is.null,business_id.not.is.null)&id=in.(' + mem.map(function (x) { return x.group_id; }).join(',') + ')');
          all = (all || []).concat(orgGroups || []);
        } catch (oe) {}
      }
      all = (all || []).filter(function (g) { return groupBelongsToContext(g, ctx); });
      state.groups.roles = roles;
      state.groups.context = ctx;
      state.groups.all = all;
      state.groups.mine = all.filter(function (g) { return !!roles[g.id] || (ctx.kind !== 'resident' && ctx.kind !== 'guest'); });
      state.groups.discover = all.filter(function (g) { return (ctx.kind === 'resident' || ctx.kind === 'guest') && g.visibility === 'hood' && !roles[g.id]; });
      try {
        try { state.groups.staffSites = await api('/rest/v1/rpc/my_staff_sites', { method: 'POST', body: '{}' }) || []; } catch (se) { state.groups.staffSites = []; }
        try { state.groups.staffBiz = await api('/rest/v1/rpc/my_staff_businesses', { method: 'POST', body: '{}' }) || []; } catch (se2) { state.groups.staffBiz = []; }
        var inv = await api('/rest/v1/rpc/group_pending_invitations', { method: 'POST', body: '{}' });
        state.groups.invites = inv || [];
      } catch (e) {
        state.groups.invites = [];
      }
      try {
        var deletedRows = await api('/rest/v1/rpc/group_deleted_list', { method: 'POST', body: '{}' });
        state.groups.deleted = deletedRows || [];
      } catch (e) {
        state.groups.deleted = [];
      }
      try {
        var joinRequests = await api('/rest/v1/rpc/group_my_join_requests', { method: 'POST', body: '{}' });
        state.groups.requests = joinRequests || [];
      } catch (e) {
        state.groups.requests = [];
      }
      if (ctx.kind !== 'resident') {
        state.groups.invites = [];
        state.groups.deleted = [];
        state.groups.requests = [];
      }
    } catch (e) {
      state.groups.error = e.message || 'Gruplar yüklenemedi.';
      state.groups.all = [];
      state.groups.mine = [];
    } finally {
      state.groups.loading = false;
    }
  }

  function groupKindLabel(kind) {
    if (teamMod && teamMod.kindLabel(kind)) return teamMod.kindLabel(kind);
    return kind === 'site' ? 'Site yönetimi' : kind === 'veli' ? 'Veli grubu' : kind === 'okul' ? 'Okul' : kind === 'hobi' ? 'Hobi' : kind === 'diger' ? 'Diğer' : 'Topluluk';
  }

  function groupVisibility(v) {
    return v === 'private' ? 'Özel' : v === 'invite' ? 'Davetli' : 'Mahalle';
  }

  function groupPurgeDays(x) {
    var at = x && x.deleted_at ? new Date(x.deleted_at).getTime() : 0;
    if (!at) return 30;
    var left = Math.ceil((at + 30 * 86400000 - Date.now()) / 86400000);
    return Math.max(0, left);
  }

  function renderGroups() {
    var g = state.groups;
    function card(x) {
      var joined = !!(g.roles && g.roles[x.id]);
      var canJoin = x.visibility === 'hood' && !joined;
      return '<section class="prod-card"><div class="prod-biz" style="align-items:flex-start"><span class="prod-biz-ic">👥</span>' +
        '<div class="prod-biz-b"><b>' + esc(x.name) + ' <span class="prod-badge">' + esc(groupKindLabel(x.kind)) + '</span></b>' +
        '<small>' + esc(groupVisibility(x.visibility)) + ' grup' + (joined ? ' · Üyesin' : '') + '</small>' +
        (x.description ? '<p style="margin:5px 0 0;color:var(--prod-muted);font-size:12.5px;line-height:1.5">' + esc(x.description) + '</p>' : '') + '</div>' +
        (joined ? '<button class="prod-btn sm" data-group-open="' + x.id + '">Gruba gir</button>' : canJoin ? '<button class="prod-btn sm" data-group-join="' + x.id + '">Katıl</button>' : '') + '</div></section>';
    }
    var instG = activeInstitutionAccount();
    var canNewGroup = !instG || !!instG.can_create_groups;
    return '<div class="prod-page-h"><div><p class="prod-eyebrow">' + (instG ? 'Kurum grupları' : 'Mahalle toplulukları') + '</p><h1 class="prod-title">Gruplarım</h1>' +
      '<p class="prod-sub">' + (instG ? 'Kurumunun gruplarına yalnızca davetle ve yönetici onayıyla katılınır; mahallede keşfet listesinde görünmez.' : 'Üye olduğun gruplar ve mahallendeki açık topluluklar.') + '</p></div>' +
      (canNewGroup ? '<button class="prod-btn sm" data-group-new="1">+ Yeni grup</button>' : '') + '</div>' +
      (!canNewGroup ? '<p class="prod-note" style="margin:-4px 0 12px">Kurum adına grup açma iznin yok. Kurum sahibi, Kurumu yönet → Ekip bölümünden “Grup açma izni” verebilir.</p>' : '') +
      teamMod.requestsSection() +
      (g.formOpen ? '<section class="prod-card" style="margin-bottom:14px"><h2>Yeni grup</h2><form id="group-form">' +
        '<label class="prod-field"><span>Grup adı</span><input class="prod-input" id="group-name" maxlength="80" required placeholder="Örn. Site sakinleri"></label>' +
        '<div class="prod-row" style="gap:8px;align-items:flex-end"><label class="prod-field" style="flex:1"><span>Tür</span><select class="prod-select" id="group-kind">' +
          (instG ? '<option value="topluluk">Topluluk</option>' + teamMod.kindOptions(true) + '<option value="diger">Diğer</option>' : '<option value="topluluk">Topluluk</option><option value="site">Site yönetimi</option><option value="veli">Veli grubu</option><option value="okul">Okul</option><option value="hobi">Hobi</option>' + (currentBusinessAccount() ? '' : teamMod.kindOptions(false)) + '<option value="diger">Diğer</option>') + '</select></label>' +
          (instG
            ? '<label class="prod-field" style="flex:1"><span>Görünürlük</span><select class="prod-select" id="group-visibility" data-locked="1" disabled><option value="invite">Davetli — davet ve onayla</option></select><small id="group-visibility-hint">Kurum grupları her zaman davetlidir.</small></label></div>'
            : '<label class="prod-field" style="flex:1"><span>Görünürlük</span><select class="prod-select" id="group-visibility">' +
              '<option value="hood">Mahalle (herkes görebilir)</option><option value="invite">Davetli</option><option value="private">Özel</option></select><small id="group-visibility-hint"></small></label></div>') +
          '<p class="prod-note team-kind-info" id="team-kind-info" hidden></p>' + (instG || currentBusinessAccount() ? '' : teamMod.instSelectHtml()) +
        '<label class="prod-field"><span>Açıklama <small>isteğe bağlı</small></span><textarea class="prod-textarea" id="group-desc" maxlength="500" rows="2"></textarea></label>' +
        '<div class="prod-row"><button class="prod-btn" type="submit">Grubu oluştur</button><button class="prod-btn ghost" type="button" data-group-cancel="1">Vazgeç</button></div>' +
      '</form></section>' : '') +
      (g.error ? '<p class="prod-error">' + esc(g.error) + '</p>' : '') +
      (g.loading ? '<div class="prod-card"><div class="prod-empty">Gruplar yükleniyor…</div></div>' :
        '<div class="prod-feed-list">' +
          (g.requests && g.requests.length ? '<section class="prod-card" style="margin-bottom:14px"><h2>Katılım isteklerin</h2><p class="prod-sub" style="margin-top:-3px">Grup yöneticisinin onayı bekleniyor.</p>' + g.requests.map(function (x) {
        return '<div class="group-archive-row"><div><b>' + esc(x.group_name) + '</b><small>' + esc(groupKindLabel(x.kind)) + ' · ' + siteDate(x.requested_at) + ' tarihinde istek gönderildi</small></div><span class="prod-badge">Onay bekliyor</span></div>';
      }).join('') + '</section>' : '') +
      (g.deleted && g.deleted.length ? '<section class="prod-card group-archive-card" style="margin-bottom:14px"><h2>Silinen gruplar</h2><p class="prod-sub" style="margin-top:-3px">Gruplar 30 gün boyunca verileriyle birlikte burada bekler. Süre dolunca kalıcı olarak silinir.</p>' + g.deleted.map(function (x) {
        var left = groupPurgeDays(x);
        var leftText = left > 0 ? left + ' gün içinde kalıcı silinir' : 'Süre doldu, en kısa sürede kalıcı silinecek';
        return '<div class="group-archive-row"><div><b>' + esc(x.name) + '</b><small>' + esc(groupKindLabel(x.kind)) + ' · ' + esc(x.member_count || 0) + ' üye · ' + siteDate(x.deleted_at) + ' tarihinde silindi · ' + leftText + '</small></div><button class="prod-btn ghost sm" type="button" data-group-restore="' + x.id + '">Geri al</button></div>';
      }).join('') + '</section>' : '') +
      (g.invites.length ? '<section class="prod-card" style="margin-bottom:14px"><h2>Grup davetlerin</h2>' + g.invites.map(function (inv) {
        return '<div class="group-invite-row"><div class="group-member-b"><b>' + esc(inv.group_name) + '</b><small>' + esc(publicName(inv.owner_name)) + ' seni davet etti' + (inv.kind ? ' · ' + esc(inv.kind) : '') + '</small>' +
          (inv.description ? '<p style="margin:4px 0 0;color:var(--prod-muted);font-size:12px;line-height:1.5">' + esc(inv.description) + '</p>' : '') + '</div>' +
          '<div class="prod-row" style="gap:6px;flex-wrap:nowrap"><button class="prod-btn sm" data-group-accept="' + inv.group_id + '">Kabul et</button><button class="prod-btn ghost sm" data-group-decline="' + inv.group_id + '">Reddet</button></div></div>';
      }).join('') + '</section>' : '') +
      (g.staffSites && g.staffSites.length ? '<section class="prod-card" style="margin-bottom:14px"><h2>Personel olarak çalıştığın siteler</h2><p class="prod-sub" style="margin-top:-3px">Yalnızca operasyon paneline (görev, vardiya, plaka ve olay defteri) erişimin var.</p>' + g.staffSites.map(function (s) { return '<div class="group-archive-row"><div><b>' + esc(s.group_name) + '</b><small>' + esc(s.title) + '</small></div><button class="prod-btn sm" data-staff-open="' + s.group_id + '" data-staff-name="' + esc(s.group_name) + '" data-staff-title="' + esc(s.title) + '">Operasyon paneli</button></div>'; }).join('') + '</section>' : '') +
      (g.staffBiz && g.staffBiz.length ? '<section class="prod-card" style="margin-bottom:14px"><h2>Personel olarak çalıştığın işletmeler</h2><p class="prod-sub" style="margin-top:-3px">Görev, vardiya, izin ve günlük defter ekranına erişimin var.</p>' + g.staffBiz.map(function (s) { return '<div class="group-archive-row"><div><b>' + esc(s.business_name) + '</b><small>' + esc(s.title) + '</small></div><button class="prod-btn sm" data-bizstaff-open="' + s.business_id + '" data-bizstaff-name="' + esc(s.business_name) + '" data-bizstaff-title="' + esc(s.title) + '">Personel paneli</button></div>'; }).join('') + '</section>' : '') +
      (g.mine.length ? '<div><p class="prod-eyebrow">Üye olduğun gruplar</p>' + g.mine.map(card).join('') + '</div>' : '') +
          '<div style="margin-top:4px"><p class="prod-eyebrow">Mahalle grupları</p>' +
            (g.discover.length ? g.discover.map(card).join('') : '<div class="prod-card"><div class="prod-empty"><b>Henüz açık grup yok</b>Özel ve davetli gruplar burada listelenmez.</div></div>') +
          '</div>' +
        '</div>');
  }

  async function createGroup() {
    var name = document.getElementById('group-name').value.trim();
    if (name.length < 2) { toast('Grup adı en az 2 karakter olmalı.'); return; }
    var groupKind = document.getElementById('group-kind').value;
    var visibility = (groupKind === 'site' || groupKind === 'veli') ? 'private' : document.getElementById('group-visibility').value;
    if (teamMod.isTeamKind(groupKind) && !activeInstitutionAccount()) {
      try {
        var sentReq = await teamMod.submitRequest(name, document.getElementById('group-desc').value.trim(), groupKind);
        if (sentReq) { state.groups.formOpen = false; renderApp(); }
      } catch (reqErr) { toast(reqErr.message || 'Başvuru gönderilemedi.'); }
      return;
    }
    var btn = document.querySelector('#group-form button[type="submit"]');
    btn.disabled = true; btn.textContent = 'Oluşturuluyor…';
    state.groups.error = '';
    try {
      var gctx = activeGroupContext();
      var groupId = await api('/rest/v1/rpc/create_context_group', {
        method: 'POST',
        body: JSON.stringify({
          p_context_kind: gctx.kind,
          p_context_id: gctx.id,
          p_name: name,
          p_description: document.getElementById('group-desc').value.trim() || null,
          p_kind: groupKind,
          p_visibility: visibility
        })
      });
      if (!groupId) throw new Error('Grup oluşturulamadı.');
      state.groups.formOpen = false;
      await loadGroups();
      renderApp();
      toast('Grup oluşturuldu.');
    } catch (err) {
      state.groups.error = err.message || 'Grup oluşturulamadı.';
      renderApp();
    }
  }

  async function joinGroup(id) {
    try {
      await api('/rest/v1/group_members', {
        method: 'POST',
        headers: { Prefer: 'resolution=ignore-duplicates,return=minimal' },
        body: JSON.stringify({ group_id: id, profile_id: state.session.user_id, role: 'uye', status: 'active' })
      });
      await loadGroups();
      renderApp();
      toast('Gruba katıldın.');
    } catch (e) {
      toast(e.message || 'Gruba katılınamadı.');
    }
  }

  async function respondGroupInvitation(groupId, accept) {
    try {
      await api('/rest/v1/rpc/group_respond_invitation', {
        method: 'POST',
        body: JSON.stringify({ p_group_id: groupId, p_accept: accept })
      });
      await loadGroups();
      renderApp();
      toast(accept ? 'Gruba katıldın.' : 'Davet reddedildi.');
    } catch (e) {
      toast(e.message || 'Davet yanıtlanamadı.');
    }
  }

  function syncGroupVisibility() {
    var kind = document.getElementById('group-kind');
    var vis = document.getElementById('group-visibility');
    var hint = document.getElementById('group-visibility-hint');
    if (!kind || !vis || vis.dataset.locked) return;
    if (kind.value === 'site' || kind.value === 'veli') {
      vis.innerHTML = '<option value="private">Özel — yalnızca grup üyeleri görebilir</option>';
      vis.value = 'private';
      vis.disabled = true;
      if (hint) hint.textContent = 'Site yönetimi ve veli grupları her zaman özel kurulur.';
    } else if (vis.disabled) {
      vis.disabled = false;
      vis.innerHTML = '<option value="hood">Mahalle (herkes görebilir)</option><option value="invite">Davetli</option><option value="private">Özel</option>';
      vis.value = 'hood';
      if (hint) hint.textContent = '';
    }
  }

  function bindGroups() {
    document.querySelectorAll('[data-group-new]').forEach(function (b) {
      b.onclick = function () { state.groups.formOpen = true; renderApp(); };
    });
    document.querySelectorAll('[data-group-cancel]').forEach(function (b) {
      b.onclick = function () { state.groups.formOpen = false; renderApp(); };
    });
    document.querySelectorAll('[data-group-join]').forEach(function (b) {
      b.onclick = function () { b.disabled = true; joinGroup(b.dataset.groupJoin); };
    });
    document.querySelectorAll('[data-group-restore]').forEach(function (b) {
      b.onclick = function () { b.disabled = true; restoreGroup(b.dataset.groupRestore); };
    });
    document.querySelectorAll('[data-bizstaff-open]').forEach(function (b) { b.onclick = function () { openBizStaffPanel(b.dataset.bizstaffOpen, b.dataset.bizstaffName, b.dataset.bizstaffTitle); }; });
    document.querySelectorAll('[data-staff-open]').forEach(function (b) { b.onclick = function () { openStaffPanel(b.dataset.staffOpen, b.dataset.staffName, b.dataset.staffTitle); }; });
    document.querySelectorAll('[data-group-open]').forEach(function (b) {
      b.onclick = function () { openGroup(b.dataset.groupOpen); };
    });
    document.querySelectorAll('[data-group-accept]').forEach(function (b) {
      b.onclick = function () { b.disabled = true; respondGroupInvitation(b.dataset.groupAccept, true); };
    });
    document.querySelectorAll('[data-group-decline]').forEach(function (b) {
      b.onclick = function () { b.disabled = true; respondGroupInvitation(b.dataset.groupDecline, false); };
    });
    var form = document.getElementById('group-form');
    if (form) form.onsubmit = function (e) { e.preventDefault(); createGroup(); };
    var groupKind = document.getElementById('group-kind');
    if (groupKind) { groupKind.onchange = syncGroupVisibility; syncGroupVisibility(); }
    teamMod.afterFormRender();
  }

  async function deleteGroup(groupId) {
    if (!groupId) return;
    var g = state.groups.detail && state.groups.detail.group;
    var sure = await siteConfirm({
      title: 'Grubu sil?',
      text: '“' + (g ? g.name : 'Bu grup') + '” arşivlenecek. Üyeler, kasa, anketler, mesajlar ve diğer tüm veriler korunur. 30 gün içinde geri alabilirsin; süre dolunca kalıcı olarak silinir.',
      confirmLabel: 'Grubu sil',
      cancelLabel: 'Vazgeç',
      danger: true
    });
    if (!sure) return;
    try {
      await api('/rest/v1/rpc/group_soft_delete', { method: 'POST', body: JSON.stringify({ p_group_id: groupId }) });
      state.groups.detail = null;
      state.view = 'groups';
      await loadGroups();
      renderApp();
      toast('Grup silindi. Silinen gruplardan geri alabilirsin.');
    } catch (e) {
      toast(e.message || 'Grup silinemedi.');
    }
  }

  async function restoreGroup(groupId) {
    try {
      await api('/rest/v1/rpc/group_restore', { method: 'POST', body: JSON.stringify({ p_group_id: groupId }) });
      await loadGroups();
      renderApp();
      toast('Grup geri alındı. Tüm verileri korunuyor.');
    } catch (e) {
      toast(e.message || 'Grup geri alınamadı.');
    }
  }

  function openGroup(id) {
    var gr = (state.groups.all || []).filter(function (x) { return x.id === id; })[0];
    if (gr && (gr.kind === 'site' || gr.kind === 'veli')) { state.sitePanel = { group: null, tab: 'ozet' }; state.view = 'groupSite'; renderApp(); openGroupSitePanel(id); return; }
    openGroupDetail(id);
  }

  async function openGroupDetail(id, plain) {
    if (state.view !== 'groupSite') state.view = 'groupDetail';
    state.groups.detailLoading = true;
    state.groups.detailError = '';
    state.groups.detail = null;
    state.groups.inviteLink = null;
    state.groups.inviteLoading = false;
    state.groups.members = [];
    renderApp();
    try {
      var group = (state.groups.all || []).filter(function (x) { return x.id === id; })[0];
      if (!group) {
        var rows = await api('/rest/v1/groups?select=id,name,description,kind,visibility,owner_id,created_at,institution_id,business_id,hood_id&id=eq.' + encodeURIComponent(id));
        group = rows && rows[0];
      }
      if (!group) throw new Error('Grup bulunamadı.');
      var members = await api('/rest/v1/rpc/group_members_detail', { method: 'POST', body: JSON.stringify({ p_group_id: id }) });
      var self = (members || []).filter(function (m) { return m.profile_id === state.session.user_id; })[0];
      var instMgr = activeInstitutionAccount();
      var canManage = group.owner_id === state.session.user_id || !!(self && (self.role === 'kurucu' || self.role === 'yonetici')) || !!(instMgr && group.institution_id && instMgr.id === group.institution_id && instMgr.can_create_groups);
      var isOwner = group.owner_id === state.session.user_id;
      var modules = [];
      try {
        var modRows = await api('/rest/v1/group_modules?select=module_id&group_id=eq.' + encodeURIComponent(id));
        modules = (modRows || []).map(function (m) { return m.module_id; });
      } catch (e) { modules = []; }
      var adminModule = group.kind === 'site' ? 'site_yonetimi' : (group.kind === 'veli' ? 'veli_yonetimi' : '');
      if (adminModule && modules.indexOf(adminModule) < 0) modules.push(adminModule);
      state.groups.detail = { group: group, canManage: canManage, isOwner: isOwner, modules: modules, adminModule: adminModule };
      state.groups.members = members || [];
    } catch (e) {
      state.groups.detailError = e.message || 'Grup yüklenemedi.';
    } finally {
      state.groups.detailLoading = false;
      renderApp();
    }
    if (!plain && state.view === 'groupDetail' && state.groups.detail && state.groups.detail.adminModule && state.groups.detail.group.id === id) openGroupSitePanel(id);
  }

  function groupRoleLabel(role, kind) {
    return role === 'kurucu' ? (kind === 'site' ? 'Site yöneticisi' : kind === 'veli' ? 'Veli grubu yöneticisi' : 'Kurucu') : role === 'yonetici' ? 'Yönetici' : 'Üye';
  }

  function siteMoney(n) {
    return Number(n || 0).toLocaleString('tr-TR', { style: 'currency', currency: 'TRY', minimumFractionDigits: 2 });
  }
  function siteDate(v) {
    if (!v) return '';
    var d = new Date(v);
    return isNaN(d.getTime()) ? '' : d.toLocaleDateString('tr-TR');
  }
  function siteDateTime(v) {
    if (!v) return '';
    var d = new Date(v);
    return isNaN(d.getTime()) ? '' : d.toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' }) + ' · ' + d.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
  }
  function pollOptions(p) {
    if (Array.isArray(p.options)) return p.options;
    if (Array.isArray(p.options && p.options.value)) return p.options.value;
    if (typeof p.options === 'string') {
      try { var o = JSON.parse(p.options); return Array.isArray(o) ? o : []; } catch (e) { return []; }
    }
    return [];
  }

  var sitepanelMod = window.MHMods.sitepanel({ esc: function () { return esc.apply(this, arguments); }, icon: function () { return icon.apply(this, arguments); }, siteConfirm: function () { return siteConfirm.apply(this, arguments); }, toast: function () { return toast.apply(this, arguments); }, publicName: function () { return publicName.apply(this, arguments); }, api: function () { return api.apply(this, arguments); }, refreshUnreadNotifications: function () { return refreshUnreadNotifications.apply(this, arguments); }, renderApp: function () { return renderApp.apply(this, arguments); }, openGroupDetail: function () { return openGroupDetail.apply(this, arguments); }, groupParts: function () { return groupDetailParts.apply(this, arguments); }, bindGroupDetail: function () { return bindGroupDetail.apply(this, arguments); }, openGroupChat: function () { return openGroupChat.apply(this, arguments); }, siteMoney: function () { return siteMoney.apply(this, arguments); }, siteDate: function () { return siteDate.apply(this, arguments); }, siteDateTime: function () { return siteDateTime.apply(this, arguments); }, pollOptions: function () { return pollOptions.apply(this, arguments); }, state: state });
  var openBizStaffPanel = sitepanelMod.openBizStaffPanel, openStaffPanel = sitepanelMod.openStaffPanel, openGroupSitePanel = sitepanelMod.openGroupSitePanel, renderGroupSite = sitepanelMod.renderGroupSite, bindGroupSite = sitepanelMod.bindGroupSite;

  function groupDetailParts() {
    var d = state.groups.detail;
    var g = d.group;
    var members = state.groups.members || [];
    var isVeli = g.kind === 'veli';
    var adminTitle = isVeli ? 'Veli Grubu Yönetimi' : 'Site Yönetimi';
    var adminDesc = isVeli ? 'Veli grubu olarak oluşturuldu. Kurucu veli grubu yöneticisidir; yönetim aktif bir üyeye devredilebilir.' : 'Site yönetimi grubu olarak oluşturuldu. Kurucu site yöneticisidir; yönetim aktif bir üyeye devredilebilir.';
    var adminPanelLabel = isVeli ? 'Veli grubu panelini aç' : 'Site yönetimi panelini aç';
    var pHead = '<div class="prod-business-apply"><button type="button" class="prod-back" data-nav-back="1" data-group-back="1"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg><span>Geri</span></button>' +
      '<div class="prod-page-h" style="margin-top:16px"><div><p class="prod-eyebrow">' + esc(groupVisibility(g.visibility)) + ' grup · ' + esc(groupKindLabel(g.kind)) + '</p>' +
      '<h1 class="prod-title">' + esc(g.name) + '</h1><p class="prod-sub">' + (g.description ? esc(g.description) : 'Bu grubun henüz açıklaması yok.') + '</p></div></div>';
    var pTransfer =
        (d.isOwner ? (function () {
          var others = members.filter(function (m) { return m.status === 'active' && m.profile_id !== g.owner_id; });
          if (!others.length) return '<p class="prod-note" style="margin-top:12px">Yönetimi devretmek için önce aktif bir üye eklemelisin.</p>';
          return '<div style="border-top:1px solid var(--prod-line);margin-top:12px;padding-top:12px"><label class="prod-field"><span>Yönetimi devret</span><select class="prod-select" id="group-transfer-member"><option value="">Aktif üye seç</option>' +
            others.map(function (m) { return '<option value="' + m.profile_id + '">' + esc(publicName(m.display_name)) + ' · ' + esc(m.user_no || 'sakin') + '</option>'; }).join('') +
            '</select></label><button class="prod-btn sm" type="button" data-group-transfer="1">Yönetimi devret</button></div>';
        })() : '');
    var pAdmin =
      (d.modules && d.adminModule && d.modules.indexOf(d.adminModule) >= 0 ? '<section class="prod-card" style="margin-bottom:14px"><div class="prod-row" style="justify-content:space-between;align-items:flex-start"><div><p class="prod-eyebrow" style="margin:0 0 4px">Otomatik modül</p><h2 style="margin:0">' + esc(adminTitle) + '</h2><p class="prod-sub" style="margin:4px 0 0">' + esc(adminDesc) + '</p>' + '<button class="prod-btn sm" style="margin-top:10px" data-site-panel="' + g.id + '">' + esc(adminPanelLabel) + '</button>' + '</div><span class="prod-badge">Yüklü</span></div>' + pTransfer + '</section>' : '');
    var pMembers =
      '<section class="prod-card"><div class="prod-row" style="justify-content:space-between;align-items:center"><h2 style="margin:0">Üyeler</h2><span class="prod-badge">' + members.length + ' kişi</span></div>' +
        '<div class="group-member-list">' + members.map(function (m) {
          var isMe = m.profile_id === state.session.user_id;
          var roleText = groupRoleLabel(m.role, g.kind) + (m.is_teacher ? ' · Öğretmen' : '');
          return '<div class="group-member-row"><span class="prod-avatar">' + esc(initials(m.display_name)) + '</span>' +
            '<div class="group-member-b"><b><button type="button" class="acct-link" data-acct="resident:' + esc(m.profile_id) + '">' + esc(d.canManage || isMe ? (m.display_name || 'Komşu') : publicName(m.display_name)) + '</button>' + (isMe ? ' <small>(sen)</small>' : '') + (m.verified ? ' ' + verifyBadge('✓', 'Onaylı sakin') : '') + '</b>' +
            '<small>' + esc(m.user_no || 'sakin') + ' · ' + esc(roleText) + (m.status === 'invited' ? ' · Davetli' : '') + (m.status === 'requested' ? ' · Katılım isteği' : '') + '</small></div>' +
            '<div class="group-member-actions">' +
            (d.canManage && m.status === 'requested' ? '<button class="prod-btn sm" data-group-request-approve="' + m.profile_id + '">Onayla</button><button class="prod-btn ghost sm" data-group-request-reject="' + m.profile_id + '">Reddet</button>' :
              (d.canManage && g.kind === 'veli' && m.status === 'active' ? '<button class="prod-linkbtn" data-group-teacher="' + m.profile_id + '" data-teacher-state="' + (m.is_teacher ? '1' : '0') + '">' + (m.is_teacher ? 'Öğretmenliği kaldır' : 'Öğretmen yap') + '</button>' : '') +
              (d.canManage && m.profile_id !== g.owner_id && m.status !== 'requested' ? '<button class="prod-linkbtn group-member-remove" data-group-remove="' + m.profile_id + '" data-member-name="' + esc(m.display_name) + '">' + (m.status === 'invited' ? 'Daveti iptal et' : 'Çıkar') + '</button>' : '')) + '</div></div>';
        }).join('') + '</div></section>';
    var pChat =
      '<section class="prod-card" style="margin-top:14px"><h2>Grup sohbeti</h2><p class="prod-sub" style="margin-top:-3px">Grup üyeleriyle yalnızca bu gruba özel sohbet edin.</p><button class="prod-btn sm" data-group-chat="' + g.id + '" style="margin-top:8px">Sohbeti aç</button></section>';
    var pInviteNo =
      (d.canManage ? '<section class="prod-card" style="margin-top:14px"><h2>Kişi davet et</h2>' +
        '<p class="prod-sub" style="margin-top:-3px">Yalnızca MH- numarasıyla davet gönderebilirsin. Davet edilen kişi bildirim alır; kabul ederse gruba katılır.</p>' +
        '<form id="group-invite-no-form" class="prod-row" style="margin-top:10px"><input class="prod-input" id="group-invite-no" maxlength="20" placeholder="MH-212489"><button class="prod-btn sm" type="submit">Davet et</button></form>' +
        '<p class="prod-note">İsimle sakin arama, kişi listesi veya personel kaydı yapılamaz. Gruba katılım yalnızca MH numarasına gönderilen davetin kabulüyle olur.</p></section>' : '');
    var pInviteLink =
      (d.canManage ? '<section class="prod-card group-invite-card" style="margin-top:14px"><h2>Davet linki ve karekod</h2><p class="prod-sub" style="margin-top:-3px">Bağlantıyı veya karekodu paylaş. Daveti alan kişi üye değilse kayıt olduktan sonra katılım isteği gönderir; grup yöneticisinin onayıyla gruba katılır.</p>' +
        (state.groups.inviteLink
          ? '<div class="group-invite-link-row"><input class="prod-input" id="group-invite-link" readonly value="' + esc(state.groups.inviteLink.url) + '"><button class="prod-btn sm" type="button" data-copy-invite="1">Kopyala</button><button class="prod-btn ghost sm" type="button" data-wa-invite="1">WhatsApp</button></div>' +
            '<div class="group-invite-qr" id="group-invite-qr"></div>' +
            '<div class="group-invite-share-row"><button class="prod-btn sm" type="button" data-wa-qr="1">Karekodu WhatsApp’ta paylaş</button><button class="prod-btn ghost sm" type="button" data-download-qr="1">Karekodu indir</button></div>' +
            '<p class="prod-note">Karekod 30 gün geçerlidir. Yeni link oluşturmak için tekrar oluşturabilirsin.</p>'
          : '<button class="prod-btn sm" type="button" data-create-invite-link="' + g.id + '"' + (state.groups.inviteLoading ? ' disabled' : '') + '>' + (state.groups.inviteLoading ? 'Oluşturuluyor…' : 'Davet linki oluştur') + '</button>') +
        '</section>' : '');
    var pDanger =
      (d.canManage ? '<section class="prod-card group-danger-zone" style="margin-top:14px"><h2>Grubu sil</h2><p class="prod-sub">Grup arşivlenir; üyeler, mesajlar, kasa, anketler ve diğer veriler 30 gün boyunca korunur. Bu süre içinde geri alabilirsin; süre dolunca kalıcı olarak silinir.</p><button class="prod-btn sm group-delete-btn" type="button" data-group-delete="' + g.id + '">Grubu sil</button></section>' : '');
    return { g: g, d: d, head: pHead, admin: pAdmin, transfer: pTransfer, members: pMembers, chat: pChat, inviteNo: pInviteNo, inviteLink: pInviteLink, danger: pDanger };
  }

  function renderGroupDetail() {
    if (state.groups.detailLoading) return '<div class="prod-card"><div class="prod-empty">Grup yükleniyor…</div></div>';
    if (!state.groups.detail) return '<div class="prod-card"><p class="prod-error">' + esc(state.groups.detailError || 'Grup bulunamadı.') + '</p><button class="prod-btn ghost" data-group-back="1">Gruplarıma dön</button></div>';
    var P = groupDetailParts();
    return P.head + teamMod.panel(state.groups.detail.group) + P.admin + P.members + P.chat + P.inviteNo + P.inviteLink + P.danger + '</div>';
  }

  async function inviteGroupByNo(userNo) {
    if (!state.groups.detail) return;
    var groupId = state.groups.detail.group.id;
    var no = String(userNo || '').trim();
    if (!no) { toast('MH- numarası gir.'); return; }
    try {
      await api('/rest/v1/rpc/group_invite_by_user_no', {
        method: 'POST',
        body: JSON.stringify({ p_group_id: groupId, p_user_no: no })
      });
      await openGroupDetail(groupId);
      toast('Davet gönderildi.');
    } catch (e) {
      toast(e.message || 'Davet gönderilemedi.');
    }
  }

  async function transferGroupManagement(profileId) {
    if (!state.groups.detail) return;
    var groupId = state.groups.detail.group.id;
    var target = (state.groups.members || []).filter(function (m) { return m.profile_id === profileId; })[0];
    var sure = await siteConfirm({
      title: 'Yönetimi devret?',
      text: (target ? publicName(target.display_name) : 'Seçilen kişi') + ' grup yöneticisi olacak. Bu işlemden sonra yönetim yetkilerin karşı tarafa geçer.',
      confirmLabel: 'Yönetimi devret',
      cancelLabel: 'Vazgeç'
    });
    if (!sure) return;
    try {
      await api('/rest/v1/rpc/group_transfer_management', { method: 'POST', body: JSON.stringify({ p_group_id: groupId, p_profile_id: profileId }) });
      await loadGroups();
      await openGroupDetail(groupId);
      toast('Grup yönetimi devredildi.');
    } catch (e) {
      toast(e.message || 'Yönetim devredilemedi.');
    }
  }

  async function removeGroupMember(profileId, displayName) {
    if (!state.groups.detail) return;
    var groupId = state.groups.detail.group.id;
    var sure = await siteConfirm({
      title: 'Kişiyi gruptan çıkar?',
      text: publicName(displayName) + ' bu gruptan çıkarılacak. İstediğin zaman tekrar davet edebilirsin.',
      confirmLabel: 'Gruptan çıkar',
      cancelLabel: 'Vazgeç',
      danger: true
    });
    if (!sure) return;
    try {
      await api('/rest/v1/rpc/group_remove_member', {
        method: 'POST',
        body: JSON.stringify({ p_group_id: groupId, p_profile_id: profileId })
      });
      await openGroupDetail(groupId);
      toast('Kişi gruptan çıkarıldı.');
    } catch (e) {
      toast(e.message || 'Kişi gruptan çıkarılamadı.');
    }
  }

  async function generateGroupInviteLink(groupId) {
    state.groups.inviteLoading = true;
    renderApp();
    try {
      var token = await api('/rest/v1/rpc/create_group_invite', { method: 'POST', body: JSON.stringify({ p_group_id: groupId }) });
      state.groups.inviteLink = { token: token, url: location.origin + '/?grup=' + encodeURIComponent(token) };
      state.groups.inviteLoading = false;
      renderApp();
      toast('Davet linki oluşturuldu.');
    } catch (e) {
      state.groups.inviteLoading = false;
      renderApp();
      toast(e.message || 'Davet linki oluşturulamadı.');
    }
  }

  function renderGroupInviteQr() {
    var box = document.getElementById('group-invite-qr');
    var link = state.groups.inviteLink;
    if (!box || !link) return;
    try {
      if (!window.qrcode) { box.textContent = 'Karekod için qr.js yüklenemedi.'; return; }
      var qr = qrcode(0, 'M');
      qr.addData(link.url);
      qr.make();
      box.innerHTML = qr.createSvgTag({ cellSize: 4, margin: 4 });
    } catch (e) {
      box.textContent = 'Karekod oluşturulamadı. Linki kopyalayabilirsin.';
    }
  }

  function inviteShareText() {
    var g = state.groups.detail && state.groups.detail.group;
    var link = state.groups.inviteLink;
    if (!g || !link) return '';
    return '“' + g.name + '” grubuna davetlisin! Mahallemiz’de gruba katılmak için: ' + link.url;
  }

  function inviteWhatsAppUrl() {
    return 'https://wa.me/?text=' + encodeURIComponent(inviteShareText());
  }

  function qrPngBlob() {
    return new Promise(function (resolve, reject) {
      var svg = document.querySelector('#group-invite-qr svg');
      if (!svg) { reject(new Error('Önce karekodu oluştur.')); return; }
      var xml = new XMLSerializer().serializeToString(svg);
      var blob = new Blob([xml], { type: 'image/svg+xml;charset=utf-8' });
      var url = URL.createObjectURL(blob);
      var img = new Image();
      img.onload = function () {
        var canvas = document.createElement('canvas');
        canvas.width = 640; canvas.height = 640;
        var ctx = canvas.getContext('2d');
        ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, 640, 640);
        ctx.drawImage(img, 0, 0, 640, 640);
        URL.revokeObjectURL(url);
        canvas.toBlob(function (png) { png ? resolve(png) : reject(new Error('Karekod oluşturulamadı.')); }, 'image/png');
      };
      img.onerror = function () { URL.revokeObjectURL(url); reject(new Error('Karekod görseli oluşturulamadı.')); };
      img.src = url;
    });
  }

  function downloadQrBlob(blob) {
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'mahallemiz-grup-daveti.png';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
  }

  async function shareQrWhatsApp() {
    var g = state.groups.detail && state.groups.detail.group;
    if (!state.groups.inviteLink) return;
    try {
      var png = await qrPngBlob();
      var file = new File([png], 'mahallemiz-grup-daveti.png', { type: 'image/png' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file], title: 'Mahallemiz grup daveti', text: inviteShareText() });
        return;
      }
      downloadQrBlob(png);
      toast('Karekod indirildi. WhatsApp’a fotoğraf olarak ekleyebilirsin.');
      window.open(inviteWhatsAppUrl(), '_blank', 'noopener');
    } catch (e) {
      if (e && e.name === 'AbortError') return;
      toast(e.message || 'Karekod paylaşılamadı.');
    }
  }

  async function downloadQr() {
    try { downloadQrBlob(await qrPngBlob()); toast('Karekod indirildi.'); }
    catch (e) { toast(e.message || 'Karekod indirilemedi.'); }
  }

  async function setGroupTeacher(profileId, isTeacher) {
    var gid = state.groups.detail && state.groups.detail.group ? state.groups.detail.group.id : null;
    if (!gid) return;
    try {
      await api('/rest/v1/rpc/group_set_teacher', { method: 'POST', body: JSON.stringify({ p_group_id: gid, p_profile_id: profileId, p_is_teacher: !!isTeacher }) });
      await openGroupDetail(gid);
      toast(isTeacher ? 'Üye öğretmen olarak atandı.' : 'Öğretmen ataması kaldırıldı.');
    } catch (e) { toast(e.message || 'Öğretmen ataması yapılamadı.'); }
  }

  async function reviewGroupJoinRequest(profileId, approved) {
    var gid = state.groups.detail && state.groups.detail.group ? state.groups.detail.group.id : null;
    if (!gid) return;
    try {
      await api('/rest/v1/rpc/group_review_join_request', { method: 'POST', body: JSON.stringify({ p_group_id: gid, p_profile_id: profileId, p_approved: !!approved }) });
      await openGroupDetail(gid);
      toast(approved ? 'Katılım isteği onaylandı.' : 'Katılım isteği reddedildi.');
    } catch (e) { toast(e.message || 'Katılım isteği yanıtlanamadı.'); }
  }

  function bindGroupDetail() {
    document.querySelectorAll('[data-group-back]').forEach(function (b) {
      b.onclick = function () { state.view = 'groups'; renderApp(); };
    });

    document.querySelectorAll('[data-group-remove]').forEach(function (b) {
      b.onclick = function () { removeGroupMember(b.dataset.groupRemove, b.dataset.memberName); };
    });
    document.querySelectorAll('[data-group-teacher]').forEach(function (b) {
      b.onclick = function () { b.disabled = true; setGroupTeacher(b.dataset.groupTeacher, b.dataset.teacherState !== '1'); };
    });
    document.querySelectorAll('[data-group-request-approve]').forEach(function (b) {
      b.onclick = function () { b.disabled = true; reviewGroupJoinRequest(b.dataset.groupRequestApprove, true); };
    });
    document.querySelectorAll('[data-group-request-reject]').forEach(function (b) {
      b.onclick = function () { b.disabled = true; reviewGroupJoinRequest(b.dataset.groupRequestReject, false); };
    });
    document.querySelectorAll('[data-group-chat]').forEach(function (b) {
      b.onclick = function () { var dg = state.groups.detail && state.groups.detail.group; openGroupChat(b.dataset.groupChat, dg ? dg.name : 'Grup', 'groupDetail', dg ? dg.kind : ''); };
    });
    document.querySelectorAll('[data-create-invite-link]').forEach(function (b) {
      b.onclick = function () { generateGroupInviteLink(b.dataset.createInviteLink); };
    });
    document.querySelectorAll('[data-group-delete]').forEach(function (b) {
      b.onclick = function () { b.disabled = true; deleteGroup(b.dataset.groupDelete); b.disabled = false; };
    });
    document.querySelectorAll('[data-copy-invite]').forEach(function (b) {
      b.onclick = async function () {
        var link = state.groups.inviteLink;
        if (!link) return;
        try { await navigator.clipboard.writeText(link.url); toast('Davet linki kopyalandı.'); }
        catch (e) { var input = document.getElementById('group-invite-link'); if (input) { input.focus(); input.select(); } toast('Linki elle kopyalayabilirsin.'); }
      };
    });
    document.querySelectorAll('[data-wa-invite]').forEach(function (b) {
      b.onclick = function () {
        if (!state.groups.inviteLink) return;
        window.open(inviteWhatsAppUrl(), '_blank', 'noopener');
      };
    });
    document.querySelectorAll('[data-wa-qr]').forEach(function (b) {
      b.onclick = function () { shareQrWhatsApp(); };
    });
    document.querySelectorAll('[data-download-qr]').forEach(function (b) {
      b.onclick = function () { downloadQr(); };
    });
    renderGroupInviteQr();
    document.querySelectorAll('[data-bizstaff-open]').forEach(function (b) { b.onclick = function () { openBizStaffPanel(b.dataset.bizstaffOpen, b.dataset.bizstaffName, b.dataset.bizstaffTitle); }; });
    document.querySelectorAll('[data-staff-open]').forEach(function (b) { b.onclick = function () { openStaffPanel(b.dataset.staffOpen, b.dataset.staffName, b.dataset.staffTitle); }; });
  document.querySelectorAll('[data-site-panel]').forEach(function (b) {
      b.onclick = function () { openGroupSitePanel(b.dataset.sitePanel); };
    });
    document.querySelectorAll('[data-group-transfer]').forEach(function (b) {
      b.onclick = function () {
        var sel = document.getElementById('group-transfer-member');
        if (!sel || !sel.value) { toast('Devredilecek aktif üyeyi seç.'); return; }
        b.disabled = true;
        transferGroupManagement(sel.value);
      };
    });
    var noForm = document.getElementById('group-invite-no-form');
    if (noForm) noForm.onsubmit = function (e) {
      e.preventDefault();
      inviteGroupByNo(document.getElementById('group-invite-no').value);
    };
  }

  function bindBusinessList() {
    document.querySelectorAll('[data-pharm-mode]').forEach(function (button) {
      button.onclick = async function () {
        if (button.dataset.pharmMode === 'nearby') await loadNearbyPharmacies();
        else await loadDutyPharmacies();
        renderApp();
      };
    });
    document.querySelectorAll('[data-biz-apply]').forEach(function (b) {
      b.onclick = function () { state.view = 'businessApply'; state.businesses.error = ''; renderApp(); };
    });
    document.querySelectorAll('[data-biz-manage]').forEach(function (b) {
      b.onclick = function () { openAccountSettings('biz:' + b.dataset.bizManage); };
    });
  }
  function bindBusinessApply() {
    document.querySelectorAll('[data-biz-back]').forEach(function (b) {
      b.onclick = function () { clearPendingAccount(); go('businesses'); };
    });
    var form = document.getElementById('biz-apply-form');
    if (form) form.onsubmit = function (e) { e.preventDefault(); submitBusinessApplication(); };
  }
  function bindBusinessPanel() {
    document.querySelectorAll('[data-biz-back]').forEach(function (b) {
      b.onclick = function () { go('businesses'); };
    });
    document.querySelectorAll('[data-biz-avatar-pick]').forEach(function (b) {
      b.onclick = function () { var i = document.getElementById('biz-avatar-input'); if (i) i.click(); };
    });
    var bizAvInput = document.getElementById('biz-avatar-input');
    if (bizAvInput) bizAvInput.onchange = async function () {
      var panel = state.businesses.panel;
      var file = bizAvInput.files && bizAvInput.files[0];
      if (!file || !panel || !panel.biz) return;
      try {
        var cropped = await openImageCrop(file, { title: 'İşletme profil fotoğrafını kırp' });
        if (!cropped) return;
        toast('Fotoğraf yükleniyor…');
        var url = await uploadProfileImage(cropped, 'business-' + panel.biz.id);
        await api('/rest/v1/rpc/set_business_avatar', { method: 'POST', body: JSON.stringify({ p_business_id: panel.biz.id, p_avatar_url: url }) });
        await loadBusinessPanel(panel.biz.id);
        renderApp();
        toast('İşletme fotoğrafı güncellendi.');
      } catch (e) { toast(e.message || 'Fotoğraf yüklenemedi.'); }
      finally { bizAvInput.value = ''; }
    };
    document.querySelectorAll('[data-biz-avatar-remove]').forEach(function (b) {
      b.onclick = async function () {
        var panel = state.businesses.panel;
        if (!panel || !panel.biz) return;
        try {
          await api('/rest/v1/rpc/set_business_avatar', { method: 'POST', body: JSON.stringify({ p_business_id: panel.biz.id, p_avatar_url: null }) });
          await loadBusinessPanel(panel.biz.id);
          renderApp();
          toast('İşletme fotoğrafı kaldırıldı.');
        } catch (e) { toast(e.message || 'Fotoğraf kaldırılamadı.'); }
      };
    });
    bindBizCatalog();
    document.querySelectorAll('[data-open-site]').forEach(function (b) {
      b.onclick = function () { openWebsiteEditorForBusiness(b.dataset.openSite); };
    });
    document.querySelectorAll('[data-edit-site]').forEach(function (b) {
      b.onclick = function () { openBusinessSiteEditor(b.dataset.editSite); };
    });
    document.querySelectorAll('[data-mod-toggle]').forEach(function (b) {
      b.onclick = async function () {
        var p = state.businesses.panel;
        if (!p || !p.biz || p.biz.status !== 'active') return;
        var id = b.dataset.modToggle;
        var on = p.active.indexOf(id) > -1;
        b.disabled = true;
        try {
          if (on) {
            await api('/rest/v1/business_modules?business_id=eq.' + encodeURIComponent(p.biz.id) + '&module_id=eq.' + encodeURIComponent(id), { method: 'DELETE' });
          } else {
            await api('/rest/v1/business_modules', { method: 'POST', body: JSON.stringify({ business_id: p.biz.id, module_id: id }) });
          }
          await loadBusinessPanel(p.biz.id);
          renderApp();
          toast('Modül güncellendi.');
        } catch (err) {
          toast(err.message || 'Modül güncellenemedi.');
          b.disabled = false;
        }
      };
    });
  }

  // ------------------------------------------------------------------
  // profil
  // ------------------------------------------------------------------
  var institutionMod = window.MHMods.institution({ esc: function () { return esc.apply(this, arguments); }, icon: function () { return icon.apply(this, arguments); }, verifyBadge: function () { return verifyBadge.apply(this, arguments); }, siteConfirm: function () { return siteConfirm.apply(this, arguments); }, toast: function () { return toast.apply(this, arguments); }, initials: function () { return initials.apply(this, arguments); }, api: function () { return api.apply(this, arguments); }, renderApp: function () { return renderApp.apply(this, arguments); }, openImageCrop: function () { return openImageCrop.apply(this, arguments); }, uploadProfileImage: function () { return uploadProfileImage.apply(this, arguments); }, instAvatar: function () { return instAvatar.apply(this, arguments); }, state: state });
  var teamModStub = { isTeamKind: function () { return false; }, kindLabel: function () { return ''; }, kindOptions: function () { return ''; }, instSelectHtml: function () { return ''; }, afterFormRender: function () {}, submitRequest: function () { return Promise.resolve(false); }, requestsSection: function () { return ''; }, panel: function () { return ''; }, reset: function () {} };
  var teamMod = !window.MHMods.team ? teamModStub : window.MHMods.team({ state: state, esc: function () { return esc.apply(this, arguments); }, icon: function () { return icon.apply(this, arguments); }, api: function () { return api.apply(this, arguments); }, toast: function () { return toast.apply(this, arguments); }, renderApp: function () { return renderApp.apply(this, arguments); }, activeInstitutionAccount: function () { return activeInstitutionAccount.apply(this, arguments); }, currentBusinessAccount: function () { return currentBusinessAccount.apply(this, arguments); }, siteConfirm: function () { return siteConfirm.apply(this, arguments); }, sitePrompt: function () { return sitePrompt.apply(this, arguments); }, loadGroups: function () { return loadGroups.apply(this, arguments); } });
  var accountMod = window.MHMods.account({ state: state, esc: function () { return esc.apply(this, arguments); }, icon: function () { return icon.apply(this, arguments); }, api: function () { return api.apply(this, arguments); }, toast: function () { return toast.apply(this, arguments); }, initials: function () { return initials.apply(this, arguments); }, verifyBadge: function () { return verifyBadge.apply(this, arguments); }, timeAgo: function () { return timeAgo.apply(this, arguments); }, currentBusinessAccount: function () { return currentBusinessAccount.apply(this, arguments); }, activeInstitutionAccount: function () { return activeInstitutionAccount.apply(this, arguments); }, renderApp: function () { return renderApp.apply(this, arguments); }, go: function () { return go.apply(this, arguments); }, openInstitutionProfile: function () { return openInstitutionProfile.apply(this, arguments); }, siteConfirm: function () { return siteConfirm.apply(this, arguments); }, sitePrompt: function () { return sitePrompt.apply(this, arguments); }, loadBlockedUsers: function () { return loadBlockedUsers.apply(this, arguments); } });
  var dmMod = window.MHMods.dm({ state: state, esc: function () { return esc.apply(this, arguments); }, icon: function () { return icon.apply(this, arguments); }, api: function () { return api.apply(this, arguments); }, toast: function () { return toast.apply(this, arguments); }, initials: function () { return initials.apply(this, arguments); }, timeAgo: function () { return timeAgo.apply(this, arguments); }, currentBusinessAccount: function () { return currentBusinessAccount.apply(this, arguments); }, activeInstitutionAccount: function () { return activeInstitutionAccount.apply(this, arguments); }, renderApp: function () { return renderApp.apply(this, arguments); }, go: function () { return go.apply(this, arguments); }, siteConfirm: function () { return siteConfirm.apply(this, arguments); }, sitePrompt: function () { return sitePrompt.apply(this, arguments); } });
  var openInstitutionInfo = function (id) { return accountMod.open('institution', id); }, openInstitutionProfile = function (id) { var ai = activeInstitutionAccount(); if (!ai || ai.id !== id) return openAccountSettings('inst:' + id); return institutionMod.openInstitutionProfile(id); }, renderInstitutionProfile = institutionMod.renderInstitutionProfile, bindInstitutionProfile = institutionMod.bindInstitutionProfile;

  var profileMod = window.MHMods.profile({ isVerifiedResident: function () { return isVerifiedResident.apply(this, arguments); }, clearPendingAccount: function () { return clearPendingAccount.apply(this, arguments); }, esc: function () { return esc.apply(this, arguments); }, icon: function () { return icon.apply(this, arguments); }, verifyBadge: function () { return verifyBadge.apply(this, arguments); }, siteConfirm: function () { return siteConfirm.apply(this, arguments); }, toast: function () { return toast.apply(this, arguments); }, timeAgo: function () { return timeAgo.apply(this, arguments); }, initials: function () { return initials.apply(this, arguments); }, publicName: function () { return publicName.apply(this, arguments); }, clearSession: function () { return clearSession.apply(this, arguments); }, api: function () { return api.apply(this, arguments); }, loadProfile: function () { return loadProfile.apply(this, arguments); }, stopLandingPopups: function () { return stopLandingPopups.apply(this, arguments); }, renderLanding: function () { return renderLanding.apply(this, arguments); }, passkeySupported: function () { return passkeySupported.apply(this, arguments); }, renderApp: function () { return renderApp.apply(this, arguments); }, getDeviceId: function () { return getDeviceId.apply(this, arguments); }, deviceLabel: function () { return deviceLabel.apply(this, arguments); }, activeInstitutionAccount: function () { return activeInstitutionAccount.apply(this, arguments); }, currentBusinessAccount: function () { return currentBusinessAccount.apply(this, arguments); }, instAvatar: function () { return instAvatar.apply(this, arguments); }, CFG: CFG, state: state });
  var loadProfilePosts = profileMod.loadProfilePosts, renderProfile = profileMod.renderProfile, isAccountFrozen = profileMod.isAccountFrozen, renderFrozenAccount = profileMod.renderFrozenAccount, freezeAccount = profileMod.freezeAccount, unfreezeAccount = profileMod.unfreezeAccount, openDeleteAccount = profileMod.openDeleteAccount, enablePush = profileMod.enablePush, disablePush = profileMod.disablePush, saveNotificationPrefs = profileMod.saveNotificationPrefs, toggleDigestScope = profileMod.toggleDigestScope, toggleDigest = profileMod.toggleDigest;

  function signOut() {
    try { sessionStorage.removeItem('mh.prod.route.v1'); } catch (e) {}
    clearSession();
    state.consentChecked = false;
    clearPendingAccount();
    history.replaceState(null, '', location.pathname);
    renderLanding();
    toast('Çıkış yapıldı.');
  }

  // ------------------------------------------------------------------
  // global event delegation (view değişimlerinden sonra)
  // ------------------------------------------------------------------
  document.addEventListener('change', function (e) {
    var el = e.target;
    if (!el || !el.dataset) return;
    if (el.dataset.pushPref) {
      if (el.dataset.pushPref === 'quiet') {
        state.profile.quiet_hours_enabled = el.checked;
        var times = document.getElementById('quiet-times');
        if (times) times.hidden = !el.checked;
      } else {
        var key = 'push_' + el.dataset.pushPref;
        state.profile[key] = el.checked;
      }
      saveNotificationPrefs();
      return;
    }
    if (el.id === 'quiet-start') { state.profile.quiet_start = el.value || '22:00'; saveNotificationPrefs(); return; }
    if (el.id === 'quiet-end') { state.profile.quiet_end = el.value || '08:00'; saveNotificationPrefs(); return; }
  });

  function updatePostState(postId, patch) {
    [state.feed.posts || [], state.events.items || [], (state.feed.alt && state.feed.alt.posts) || []].forEach(function (list) {
      list.forEach(function (p) { if (p.id === postId) Object.assign(p, patch); });
    });
  }

  document.addEventListener('click', async function (e) {
    var openH4 = document.querySelector('.prod-h4-composer.open');
    if (openH4 && !(e.target.closest && e.target.closest('.prod-h4-composer'))) {
      openH4.classList.remove('open');
      var h4BarEl = openH4.querySelector('.prod-h4-bar');
      if (h4BarEl) h4BarEl.setAttribute('aria-expanded', 'false');
    }
    var mobilePop = document.getElementById('mobile-menu-pop');
    if (mobilePop && !mobilePop.hidden && !e.target.closest('#mobile-menu-btn') && !e.target.closest('#mobile-menu-pop')) {
      mobilePop.hidden = true;
      var mb = document.getElementById('mobile-menu-btn');
      if (mb) mb.setAttribute('aria-expanded', 'false');
    }
    var el = e.target.closest('button, [data-join]');
    if (!el) return;
    if (el.dataset && el.dataset.switchCtx) { e.preventDefault(); switchContext(el.dataset.switchCtx); return; }
    if (el.dataset && el.dataset.ctxOpenSettings) { e.preventDefault(); openAccountSettings(el.dataset.ctxOpenSettings); return; }
    if (el.dataset && el.dataset.openSettings) { e.preventDefault(); state.tabMenu = null; state.profileMode = 'settings'; state.view = 'profile'; state.navOpen = navGroupOfView('profile'); renderApp(); window.scrollTo(0, 0); return; }
    if (el.dataset && el.dataset.instOpen) { e.preventDefault(); openInstitutionInfo(el.dataset.instOpen); return; }
    if (el.dataset && el.dataset.profileBack) { e.preventDefault(); state.profileMode = 'activity'; go('profile'); return; }
    if (el.dataset && el.dataset.profileTab) { e.preventDefault(); state.profileTab = el.dataset.profileTab; renderApp(); return; }
    if (el && el.id === 'inst-dashboard-open-posts') { var postsSection = document.querySelector('.inst-posts-section'); if (postsSection) postsSection.scrollIntoView({ behavior: 'smooth', block: 'start' }); return; }
    if (el.dataset && el.dataset.instSimpleToggle) { e.preventDefault(); state.instProfile.simple = !state.instProfile.simple; try { localStorage.setItem('mh.prod.instSimple', state.instProfile.simple ? '1' : '0'); } catch (x) {} renderApp(); return; }
    if (el.dataset && el.dataset.instSimpleCompose) { e.preventDefault(); openMobileCompose(); return; }
    if (el.dataset && el.dataset.uiTheme) { e.preventDefault(); try { localStorage.setItem('mh.prod.theme', el.dataset.uiTheme); } catch (x) {} applyUiPrefs(); renderApp(); return; }
    if (el.dataset && el.dataset.uiFont) { e.preventDefault(); try { localStorage.setItem('mh.prod.fontLarge', el.dataset.uiFont === 'large' ? '1' : '0'); } catch (x) {} applyUiPrefs(); renderApp(); return; }
    if (el.dataset && el.dataset.accountSwitcher) { e.preventDefault(); openContextSwitcher(el); return; }
    if (el.id === 'passkey-promo-add' || el.id === 'passkey-nudge-add') { openPasskeyManager(); return; }
    if (el.id === 'passkey-nudge-dismiss') { dismissPasskeyNudge(); return; }
    if (el.id === 'freeze-account') { freezeAccount(); return; }
    if (el.id === 'unfreeze-account') { unfreezeAccount(); return; }
    if (el.dataset && el.dataset.calNav) {
      e.preventDefault();
      var cur = state.events.month || new Date(new Date().getFullYear(), new Date().getMonth(), 1);
      state.events.month = new Date(cur.getFullYear(), cur.getMonth() + Number(el.dataset.calNav), 1);
      state.events.selectedDate = null;
      renderApp();
      return;
    }
    if (el.dataset && el.dataset.calDay) {
      e.preventDefault();
      state.events.selectedDate = state.events.selectedDate === el.dataset.calDay ? null : el.dataset.calDay;
      renderApp();
      return;
    }
    if (el.dataset && el.dataset.calToday) {
      e.preventDefault();
      var now = new Date();
      state.events.month = new Date(now.getFullYear(), now.getMonth(), 1);
      state.events.selectedDate = eventDateKey(now);
      renderApp();
      return;
    }
    if (el.dataset && el.dataset.calClear) {
      e.preventDefault();
      state.events.selectedDate = null;
      renderApp();
      return;
    }
    if (el.id === 'signout' || el.id === 'signout-hero' || el.id === 'signout-account') {
      var sureSignOut = await siteConfirm({ title: 'Çıkış yapılsın mı?', text: 'Bu cihazdaki oturumun kapatılacak. Yeniden giriş yapman gerekecek.', confirmLabel: 'Çıkış yap', cancelLabel: 'Vazgeç', danger: true });
      if (sureSignOut) signOut();
      return;
    }
    if (el.id === 'delete-account') { openDeleteAccount(); return; }
    if (el.id === 'digest-toggle') { toggleDigest(); return; }
    if (el.id === 'push-toggle') { if (state.profile && state.profile.push_enabled) disablePush(); else enablePush(); return; }
    if (el.id === 'mfa-toggle') { if (state.profile && state.profile.mfa_enabled) disableMfa(); else startMfaEnrollment(); return; }
    if (el.id === 'passkey-manage') { openPasskeyManager(); return; }
    if (el.id === 'password-toggle') { openPasswordModal(); return; }
    if (el.dataset && el.dataset.deviceLogout) {
      var targetDevice = el.dataset.deviceLogout;
      var sureDevice = await siteConfirm({ title: 'Cihazdan çıkış yap?', text: 'Bu cihazdaki oturum kapatılacak. Cihaz bir sonraki açılışta yeniden giriş istemek zorunda kalacak.', confirmLabel: 'Çıkış yap', cancelLabel: 'Vazgeç', danger: true });
      if (!sureDevice) return;
      try {
        var rev = await fetch('/api/security/device', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + state.session.access_token }, body: JSON.stringify({ device_id: targetDevice, action: 'revoke' }) });
        var revData = await rev.json().catch(function () { return {}; });
        if (!rev.ok) throw new Error(revData.error || 'Cihazdan çıkış yapılamadı.');
        await loadProfile();
        renderApp();
        toast('Cihazdan çıkış yapıldı.');
      } catch (e) { toast(e.message || 'Cihazdan çıkış yapılamadı.'); }
      return;
    }
    if (el.dataset && el.dataset.digestScope) { toggleDigestScope(el.dataset.digestScope); return; }
    if (el.dataset && el.dataset.blockUser) {
      var blockId = el.dataset.blockUser;
      var sureBlock = await siteConfirm({
        title: 'Komşuyu engelle?',
        text: 'Bu komşunun gönderileri ve yorumları sana görünmez. Engeli istediğin zaman Profil > Engellenenler bölümünden kaldırabilirsin.',
        confirmLabel: 'Engelle',
        cancelLabel: 'Vazgeç',
        danger: true
      });
      if (!sureBlock) return;
      api('/rest/v1/user_blocks', { method: 'POST', body: JSON.stringify({ blocker_id: state.session.user_id, blocked_id: blockId }) }).then(async function () {
        await loadBlockedUsers(); renderApp(); toast('Komşu engellendi.');
      }).catch(function (e) { toast(e.message || 'Engelleme kaydedilemedi.'); });
      return;
    }
    if (el.dataset && el.dataset.unblockUser) {
      var sureUnblock = await siteConfirm({
        title: 'Engeli kaldır?',
        text: 'Bu komşunun gönderileri ve yorumları yeniden görünür olacak.',
        confirmLabel: 'Engeli kaldır',
        cancelLabel: 'Vazgeç'
      });
      if (!sureUnblock) return;
      api('/rest/v1/user_blocks?blocker_id=eq.' + encodeURIComponent(state.session.user_id) + '&blocked_id=eq.' + encodeURIComponent(el.dataset.unblockUser), { method: 'DELETE' }).then(async function () {
        await loadBlockedUsers(); renderApp(); toast('Engel kaldırıldı.');
      }).catch(function (e) { toast(e.message || 'Engel kaldırılamadı.'); });
      return;
    }
    if (el.id === 'copy-invite') {
      var inviteInput = document.getElementById('invite-link');
      if (inviteInput) {
        var inviteText = inviteInput.value;
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(inviteText).then(function () { toast('Davet bağlantısı kopyalandı.'); }).catch(function () { toast('Bağlantıyı seçip kopyalayabilirsin.'); });
        } else {
          inviteInput.select();
          try { document.execCommand('copy'); toast('Davet bağlantısı kopyalandı.'); } catch (e) { toast('Bağlantıyı seçip kopyalayabilirsin.'); }
        }
      }
      return;
    }
    if (el.id === 'open-admin') { go('admin'); return; }
    if (el.dataset && el.dataset.profileAccount) { startAccount(el.dataset.profileAccount); return; }
    if (el.dataset && el.dataset.openVerification !== undefined) { openVerificationApply(); return; }
    if (el.dataset && el.dataset.instPhoto) { openInstitutionProfile(el.dataset.instPhoto); return; }
    if (el.id === 'change-hood') { openOnboarding('change'); return; }
    if (el.id === 'select-guest' || el.id === 'select-guest-profile') { openOnboarding('guest'); return; }
    if (el.id === 'enter-guest') { switchContext('guest'); return; }
    if (el.id === 'leave-guest' || el.id === 'leave-guest-rail') { switchContext('home'); return; }
    if (el.id === 'clear-guest') {
      api('/rest/v1/rpc/clear_guest_hood', { method: 'POST', body: '{}' }).then(async function () {
        await loadProfile(); state.feed.guestMode = false; await loadFeed(); renderApp(); toast('Misafir mahalle kaldırıldı.');
      }).catch(function (e) { toast(e.message || 'Misafir mahalle kaldırılamadı.'); });
      return;
    }
  });

  // render sonrası profil bağlarını yeniden kur
  window.addEventListener('popstate', function () {
    if (!state.session) {
      if (authRequested()) renderAuth(); else renderLanding();
    }
  });

  var _renderApp = renderApp;
  var _renderLanding = renderLanding;
  renderLanding = function () { _renderLanding.apply(this, arguments); setTimeout(loadLandingStats, 0); };
  try {
    new MutationObserver(function () {
      if (document.getElementById('landing-real-counter')) loadLandingStats();
    }).observe(document.body, { childList: true, subtree: true });
  } catch (e) {}
  setTimeout(loadLandingStats, 0);
  async function loadLandingStats() {
    var el = document.getElementById('landing-real-counter');
    if (!el || el.dataset.loading === '1') return;
    el.dataset.loading = '1';
    try {
      var r = await fetch(CFG.supabaseUrl.replace(/\/$/, '') + '/rest/v1/rpc/public_platform_stats', { method: 'POST', headers: { apikey: CFG.supabaseKey, 'Content-Type': 'application/json' }, body: '{}' });
      if (!r.ok) throw new Error('stats');
      var x = await r.json();
      el.innerHTML = '<span class="prod-real-dot"></span><b>' + Number(x.profiles || 0).toLocaleString('tr-TR') + '</b> kayıtlı komşu · <b>' + Number(x.neighborhoods || 0).toLocaleString('tr-TR') + '</b> mahallede · son 24 saatte <b>' + Number(x.posts_24h || 0).toLocaleString('tr-TR') + '</b> paylaşım, <b>' + Number(x.comments_24h || 0).toLocaleString('tr-TR') + '</b> yorum';
    } catch (e) { el.hidden = true; }
  }
  // Sayfa yenilenince kalınan yere dönme
  var ROUTE_KEY = 'mh.prod.route.v1';
  var ROUTE_SIMPLE = { mahalle: 1, kurumlar: 1, kurumlarDiger: 1, widget: 1, businesses: 1, groups: 1, messages: 1, notifications: 1, events: 1, talep: 1, ilanlar: 1, profile: 1, admin: 1 };
  function routeSnapshot() {
    var v = state.view;
    var r = { v: v, ctx: state.accountContext || 'resident', biz: state.businessContext || null, guest: !!(state.feed && state.feed.guestMode), at: Date.now() };
    if (v === 'groupDetail' && state.groups.detail && state.groups.detail.group) r.id = state.groups.detail.group.id;
    if (v === 'groupSite' && state.sitePanel && !state.sitePanel.staffOnly) { r.id = state.sitePanel.groupId; r.tab = state.sitePanel.tab; }
    if (v === 'groupChat' && state.messages.chat) { r.id = state.messages.chat.groupId; r.name = state.messages.chat.groupName; r.kind = state.messages.chat.groupKind; r.back = state.messages.chat.returnView; }
    if (v === 'dmThread' && state.dm && state.dm.thread && state.dm.thread.id) r.id = state.dm.thread.id;
    if (v === 'account' && state.account) { r.kind = state.account.kind; r.id = state.account.id; }
    if (v === 'profile') r.mode = state.profileMode;
    if (v === 'notifications') r.filter = state.notifications.filter;
    return r;
  }
  function saveRoute() {
    if (!state.session || !state.profile || !state.view) return;
    try { sessionStorage.setItem(ROUTE_KEY, JSON.stringify(routeSnapshot())); } catch (e) {}
  }
  async function restoreRoute() {
    var r = null;
    try { r = JSON.parse(sessionStorage.getItem(ROUTE_KEY) || 'null'); } catch (e) { r = null; }
    if (!r || !r.v || r.v === 'feed' || r.guest) return false;
    if (Date.now() - (Number(r.at) || 0) > 12 * 3600 * 1000) return false;
    return applyRoute(r, false);
  }
  async function applyRoute(r, fromPop) {
    if (!r || !r.v) return false;
    if ((r.ctx || 'resident') !== (state.accountContext || 'resident') || (r.biz || null) !== (state.businessContext || null)) return false;
    if (!!r.guest !== !!(state.feed && state.feed.guestMode)) return false;
    try {
      if (r.v === 'feed') {
        if (!fromPop) return false;
        if (state.feed.posts && state.feed.posts.length) { state.view = 'feed'; state.navOpen = navGroupOfView('feed'); renderApp(); }
        else go('feed');
        return true;
      }
      if (r.v === 'groupSite' && state.view === 'groupSite' && state.sitePanel && state.sitePanel.groupId === r.id && r.tab) { state.sitePanel.tab = r.tab; state.sitePanel.navSheet = false; renderApp(); return true; }
      if (r.v === 'account' && state.view === 'account' && state.account && state.account.kind === r.kind && state.account.id === r.id) return true;
      if (ROUTE_SIMPLE[r.v]) {
        if (r.v === 'notifications' && r.filter) state.notifications.filter = r.filter;
        go(r.v);
        if (r.v === 'profile' && r.mode === 'settings') { state.profileMode = 'settings'; renderApp(); }
        return true;
      }
      if (r.v === 'groupDetail' && r.id) {
        await openGroupDetail(r.id, true);
        var gk = state.groups.detail && state.groups.detail.group ? state.groups.detail.group.kind : '';
        if (gk === 'site' || gk === 'veli') { await openGroupSitePanel(r.id); return true; }
        return !!state.groups.detail;
      }
      if (r.v === 'groupSite' && r.id) {
        await openGroupSitePanel(r.id);
        if (state.sitePanel && state.sitePanel.groupId === r.id && r.tab) { state.sitePanel.tab = r.tab; renderApp(); }
        return true;
      }
      if (r.v === 'groupChat' && r.id) { openGroupChat(r.id, r.name, r.back || 'messages', r.kind || ''); return true; }
      if (r.v === 'dmThread' && r.id) { dmMod.openThread(r.id); return true; }
      if (r.v === 'account' && r.kind && r.id) { accountMod.open(r.kind, r.id); return true; }
      if (r.v === 'businessPanel' && state.businessContext && currentBusinessAccount()) {
        state.view = 'businessPanel'; state.businesses.panelLoading = true; state.businesses.panelError = '';
        renderApp(); await loadBusinessPanel(state.businessContext); renderApp();
        return true;
      }
      if (r.v === 'institutionProfile' && activeInstitutionAccount()) { openInstitutionProfile(activeInstitutionAccount().id); return true; }
    } catch (e) { return false; }
    return false;
  }
  window.MHRoute = { restore: restoreRoute };
  var NEEDS_ID = { groupDetail: 1, groupSite: 1, groupChat: 1, dmThread: 1, account: 1 };
  var navLastKey = null, navLastRoute = null, navDepth = 0, navApplying = false, navScrollY = 0;
  window.addEventListener('scroll', function () { navScrollY = window.scrollY || 0; }, { passive: true });
  try { if (history.state && history.state.mh) navDepth = Number(history.state.mh.depth) || 0; } catch (e) {}
  function routeKey(r) { return [r.v, r.id || '', r.tab || '', r.kind || '', r.mode || '', r.ctx || '', r.biz || '', r.guest ? 'g' : ''].join('|'); }
  function syncHistory() {
    if (!state.session || !state.profile || !state.view || state.view === 'onboarding') return;
    var r = routeSnapshot();
    if (NEEDS_ID[r.v] && !r.id) return;
    // Site/veli grubunun ara grup sayfası geçmişe yazılmaz (panel kendiliğinden açılır)
    if (r.v === 'groupDetail' && state.groups.detail && state.groups.detail.group && (state.groups.detail.group.kind === 'site' || state.groups.detail.group.kind === 'veli')) return;
    var k = routeKey(r);
    if (k === navLastKey) return;
    // Aynı site panelinde bölüm değişimi: yeni adım değil, mevcut adım güncellenir
    var samePanel = r.v === 'groupSite' && navLastRoute && navLastRoute.v === 'groupSite' && navLastRoute.id === r.id;
    try {
      if (navLastKey === null || navApplying || samePanel) { r.depth = navDepth; history.replaceState({ mh: r }, ''); }
      else {
        var cs = history.state;
        if (cs && cs.mh) { cs.mh.sy = navScrollY; history.replaceState(cs, ''); }
        navDepth += 1; r.depth = navDepth; history.pushState({ mh: r }, '');
      }
    } catch (e) {}
    navLastKey = k;
    navLastRoute = r;
  }
  window.addEventListener('popstate', function (e) {
    if (!state.session || !e.state || !e.state.mh) return;
    var r = e.state.mh;
    navDepth = Number(r.depth) || 0;
    navApplying = true;
    exitSiteFullscreen();
    state.tabMenu = null; state.mobileNotifOpen = false;
    function done() { setTimeout(function () { navApplying = false; var cur = routeSnapshot(); if (!(NEEDS_ID[cur.v] && !cur.id)) { navLastKey = routeKey(cur); navLastRoute = cur; } }, 0); }
    applyRoute(r, true).then(function (ok) {
      if (!ok) go('feed');
      done();
      var y = Number(r.sy) || 0;
      if (ok && y) { setTimeout(function () { window.scrollTo(0, y); }, 60); setTimeout(function () { if (Math.abs((window.scrollY || 0) - y) > 40) window.scrollTo(0, y); }, 500); }
    }, function () { go('feed'); done(); });
  });
  window.MHNav = { canBack: function () { return navDepth > 0; } };
  var _talepOpened = false;
  function maybeOpenTalep() {
    if (_talepOpened || !state.session || !state.profile || !/[?&]v=(talep|ilanlar)(&|$)/.test(location.search)) return;
    _talepOpened = true; var _vw = /[?&]v=ilanlar(&|$)/.test(location.search) ? 'ilanlar' : 'talep';
    try { history.replaceState(history.state, '', location.pathname); } catch (e) {}
    setTimeout(function () { go(_vw); }, 0);
  }
  renderApp = function () { _renderApp(); saveRoute(); syncHistory(); if (window.MHPostX) { try { window.MHPostX.after(); } catch (_px) {} } if (window.MHSiteExport) { try { window.MHSiteExport.mount(state, api); } catch (_e) {} } if (window.MHTips) { window.MHTips.hide(); window.MHTips.apply(document.getElementById('app')); } maybeOpenTalep(); var _js = document.getElementById('biz-jobs-slot'); if (_js) jobsMod.mountPanel(_js); var _bo = document.getElementById('bizops-slot'); if (_bo) bizopsMod.mount(_bo, _bo.dataset.biz, _bo.dataset.mode || 'manager'); updateNavBadges(); updatePwaUi(); if (document.getElementById('landing-real-counter')) setTimeout(loadLandingStats, 0); if (state.view === 'profile') { var s = document.getElementById('signout'); if (s) s.onclick = signOut; var c = document.getElementById('change-hood'); if (c) c.onclick = function () { openOnboarding('change'); }; } };

  function applyUiPrefs() {
    var theme = 'light';
    var large = false;
    try { theme = localStorage.getItem('mh.prod.theme') || (window.MHTheme ? window.MHTheme.current() : 'light'); large = localStorage.getItem('mh.prod.fontLarge') === '1'; } catch (e) {}
    document.documentElement.setAttribute('data-theme', theme === 'dark' ? 'dark' : 'light');
    document.documentElement.setAttribute('data-font', large ? 'large' : 'normal');
  }
  applyUiPrefs();

  boot();
})();









