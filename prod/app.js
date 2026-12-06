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

  var NAV_TREE = [
    { id: 'feed', label: 'Akış', icon: 'home', view: 'feed' },
    { id: 'mahalle', label: 'Mahalle', icon: 'pin', view: 'mahalle' },
    { id: 'kurumlar', label: 'Kurumlar', icon: 'bank', view: 'kurumlar' },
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
    if (view === 'kurumlar' || view === 'kurumlarDiger') return 'kurumlar';
    if (view === 'widget') return 'widget';
    if (view === 'businesses' || view === 'businessApply' || view === 'businessPanel' || view === 'businessSite') return 'businesses';
    if (view === 'groups' || view === 'groupDetail' || view === 'groupSite' || view === 'groupChat') return 'groups';
    if (view === 'messages') return 'messages';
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
    return NAV_TREE.map(function (group) {
      var active = navGroupOfView(state.view) === group.id;
      if (group.view) {
        return '<div class="prod-nav-group"><button type="button" class="prod-nav-toggle prod-nav-toggle--direct' + (active ? ' on' : '') + '" data-nav-item data-nav-view="' + group.view + '"' + (active ? ' aria-current="page"' : '') + '>' + icon(group.icon, 19) + '<span class="prod-nav-label">' + esc(group.label) + '</span>' + (group.id === 'notifications' ? '<span class="prod-nav-badge" data-nav-notif-badge style="display:none"></span>' : '') + '</button></div>';
      }
      var open = state.navOpen === group.id;
      return '<div class="prod-nav-group' + (open ? ' open' : '') + '"><button type="button" class="prod-nav-toggle' + (active ? ' on' : '') + '" data-nav-toggle="' + group.id + '" aria-expanded="' + open + '">' + icon(group.icon, 19) + '<span class="prod-nav-label">' + esc(group.label) + '</span>' + (group.id === 'notifications' ? '<span class="prod-nav-badge" data-nav-notif-badge style="display:none"></span>' : '') + '<span class="prod-nav-caret" aria-hidden="true">›</span></button>' + (open ? navSubHtml(group) : '') + '</div>';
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
    else if (!rows.length) body = '<div class="prod-tabmenu-empty">Bu mahallede aktif kurum hesabı yok.</div>';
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
      if (!activeInstitutionAccount() && !currentBusinessAccount()) body += '<button type="button" class="prod-tabmenu-item prod-tabmenu-item--cta" data-mobile-biz-apply="1"><span class="prod-tabmenu-ic">' + icon('plus', 16) + '</span><span class="prod-tabmenu-txt"><b>İşletme başvurusu yap</b><small>İşletmeni mahallene ekle</small></span>' + icon('arrow', 14) + '</button>';
    }
    body += '<div class="prod-tabmenu-section">Mahallemdeki işletmeler</div>';
    if (b.loading && !rows.length) body += '<div class="prod-tabmenu-empty">İşletmeler yükleniyor…</div>';
    else if (b.error) body += '<div class="prod-tabmenu-empty">' + esc(b.error) + '</div>';
    else if (!rows.length) body += '<div class="prod-tabmenu-empty">Mahallende henüz yayında işletme yok.</div>';
    else body += rows.slice(0, 6).map(function (x) {
      return '<button type="button" class="prod-tabmenu-item" data-mobile-biz-all="1"><span class="prod-tabmenu-ic">' + icon('store', 16) + '</span><span class="prod-tabmenu-txt"><b>' + esc(x.name) + '</b><small>' + esc(x.kind || 'İşletme') + (x.address_public ? ' · ' + esc(x.address_public) : '') + '</small></span>' + icon('arrow', 14) + '</button>';
    }).join('');
    body += '<div class="prod-tabmenu-sep"></div><button type="button" class="prod-tabmenu-item" data-mobile-biz-all="1"><span class="prod-tabmenu-ic">' + icon('globe', 16) + '</span><span class="prod-tabmenu-txt"><b>Diğer işletmeler</b><small>İlçe ve il kırılımı yakında ayrıca gösterilecek</small></span>' + icon('arrow', 14) + '</button>';
    return tabmenuShell('İşletmeler', 'Mahallemdeki işletmeler ve başvurular', body);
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
    else body = '<div class="prod-tabmenu-empty">Mahallende açık işletme modülü yok.</div>';
    body += '<div class="prod-tabmenu-sep"></div><button type="button" class="prod-tabmenu-item" data-mobile-more="widget"><span class="prod-tabmenu-ic">' + icon('layers', 16) + '</span><span class="prod-tabmenu-txt"><b>Widget sayfasını aç</b><small>Tüm mahalle araçlarını gör</small></span>' + icon('arrow', 14) + '</button>';
    return tabmenuShell('Widget', 'Mahalle araçları ve işletme modülleri', body);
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
      home: '<path d="M3 10.5 12 3l9 7.5V21a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z"/>',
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
    if (h < 24) return h + ' sa önce';
    var d = Math.floor(h / 24);
    return d + ' gün önce';
  }
  function postTimeLabel(iso) {
    var t = Date.parse(iso);
    if (!t) return '';
    if (Date.now() - t < 24 * 60 * 60 * 1000) return timeAgo(iso);
    var d = new Date(t);
    return d.toLocaleString('tr-TR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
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
    var res = await fetch('/api/write-grant', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + state.session.access_token, 'Content-Type': 'application/json' },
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
      if (relogin) relogin.onclick = function () {
        if (!confirm('Yazmak için sayfadan ayrılıp yeniden giriş yapacaksın. Devam edilsin mi?')) return;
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
      var np = await api('/rest/v1/notification_preferences?select=push_comments,push_replies,push_groups,push_security,push_official,quiet_hours_enabled,quiet_start,quiet_end&profile_id=eq.' + encodeURIComponent(state.session.user_id));
      var pref = np && np[0] ? np[0] : null;
      state.profile.push_comments = !pref || pref.push_comments !== false;
      state.profile.push_replies = !pref || pref.push_replies !== false;
      state.profile.push_groups = !pref || pref.push_groups !== false;
      state.profile.push_security = !pref || pref.push_security !== false;
      state.profile.push_official = !pref || pref.push_official !== false;
      state.profile.quiet_hours_enabled = !!(pref && pref.quiet_hours_enabled);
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
      var im = await api('/rest/v1/institution_members?select=role,status,can_publish,institution:institutions(id,kind,name,il,ilce,hood_id,alert_scope,alert_ilce,status,verified,avatar_url,contact_phone,contact_email,contact_website)&profile_id=eq.' + encodeURIComponent(state.session.user_id) + '&status=eq.active');
      state.profile.institutions = (im || []).map(function (x) {
        var inst = x.institution;
        if (!inst) return null;
        inst.member_role = x.role;
        inst.can_publish = !!x.can_publish;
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
  var turnstileScriptPromise = null;
  var authTurnstileWidgetId = null;
  function loadTurnstileScript() {
    if (window.turnstile) return Promise.resolve();
    if (turnstileScriptPromise) return turnstileScriptPromise;
    turnstileScriptPromise = new Promise(function (resolve, reject) {
      var s = document.createElement('script');
      s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
      s.async = true;
      s.onload = resolve;
      s.onerror = reject;
      document.head.appendChild(s);
    });
    return turnstileScriptPromise;
  }
  function renderAuthTurnstile() {
    var el = document.getElementById('auth-turnstile');
    if (!el || el.getAttribute('data-rendered')) return;
    el.setAttribute('data-rendered', '1');
    authTurnstileWidgetId = null;
    loadTurnstileScript().then(function () {
      if (window.turnstile) authTurnstileWidgetId = window.turnstile.render(el, { sitekey: CFG.turnstileSiteKey, theme: 'light' });
    }).catch(function () {});
  }
  function authTurnstileToken() {
    if (window.turnstile && authTurnstileWidgetId !== null) {
      var token = window.turnstile.getResponse(authTurnstileWidgetId);
      if (token) return token;
    }
    var el = document.querySelector('#auth-turnstile [name="cf-turnstile-response"]');
    return el ? el.value : '';
  }
  async function sendMagicLink(email, displayName, turnstileToken) {
    var res = await fetch('/api/auth/send-link', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: email, display_name: displayName || '', turnstile_token: turnstileToken || '' })
    });
    var data = {};
    try { data = await res.json(); } catch (e) {}
    if (!res.ok) throw new Error(data.error || 'Giriş bağlantısı gönderilemedi.');
    return data;
  }

  function cleanOAuthUrl() {
    try {
      var u = new URL(location.href);
      u.hash = '';
      ['access_token', 'refresh_token', 'expires_in', 'expires_at', 'token_type', 'type', 'error', 'error_code', 'error_description', 'code', 'state'].forEach(function (key) {
        u.searchParams.delete(key);
      });
      return u.pathname + (u.search ? u.search : '');
    } catch (e) { return location.pathname + location.search; }
  }

  function consumeHashSession() {
    var hash = location.hash && location.hash.length > 1 ? new URLSearchParams(location.hash.slice(1)) : new URLSearchParams();
    var query = new URLSearchParams(location.search);
    var oauthError = hash.get('error_description') || query.get('error_description') || hash.get('error') || query.get('error');
    if (oauthError) {
      var clean = cleanOAuthUrl();
      try { sessionStorage.setItem('mh.oauth.error', oauthError); } catch (e) {}
      try { history.replaceState(null, '', clean); } catch (e2) {}
      window.location.replace(clean);
      return null;
    }
    var access = hash.get('access_token') || query.get('access_token');
    var refresh = hash.get('refresh_token') || query.get('refresh_token');
    if (!access) return null;
    var s = normalizeSession({
      access_token: access,
      refresh_token: refresh,
      expires_in: hash.get('expires_in') || query.get('expires_in') || 3600,
    });
    saveSession(s);
    var cleanUrl = cleanOAuthUrl();
    try { history.replaceState(null, '', cleanUrl); } catch (e3) {}
    // OAuth dönüşünde uygulamayı temiz URL ile baştan ayağa kaldır.
    // Böylece hash/geçici oturum durumu yüzünden boş ekranda kalma olmaz.
    window.location.replace(cleanUrl);
    return s;
  }

  // ------------------------------------------------------------------
  // yükleme
  // ------------------------------------------------------------------
  function captureInviteToken() {
    try {
      var key = 'mh.prod.groupInvite.v1';
      var token = new URLSearchParams(location.search).get('grup');
      if (token) {
        localStorage.setItem(key, token);
        state.pendingInviteToken = token;
        var u = new URL(location.href);
        u.searchParams.delete('grup');
        history.replaceState(null, '', u.pathname + (u.search || ''));
      } else {
        state.pendingInviteToken = localStorage.getItem(key) || null;
      }
    } catch (e) {
      state.pendingInviteToken = null;
    }
  }

  function captureReferral() {
    try {
      var key = 'mh.prod.referral.v1';
      var ref = new URLSearchParams(location.search).get('ref');
      if (ref) {
        localStorage.setItem(key, ref);
        state.pendingRef = ref;
        var u = new URL(location.href);
        u.searchParams.delete('ref');
        history.replaceState(null, '', u.pathname + (u.search || ''));
      } else {
        state.pendingRef = localStorage.getItem(key) || null;
      }
    } catch (e) {
      state.pendingRef = null;
    }
  }

  async function claimPendingReferral() {
    if (!state.pendingRef || !state.session) return;
    var ref = state.pendingRef;
    try {
      var name = await api('/rest/v1/rpc/claim_referral', { method: 'POST', body: JSON.stringify({ p_inviter_no: ref }) });
      try { localStorage.removeItem('mh.prod.referral.v1'); } catch (e) {}
      state.pendingRef = null;
      if (name) toast(name + ' seni Mahallemiz’e davet etti.');
    } catch (e) {}
  }

  async function prepareInviteInfo() {
    if (!state.pendingInviteToken) return;
    try {
      var rows = await api('/rest/v1/rpc/group_invite_info', { method: 'POST', body: JSON.stringify({ p_token: state.pendingInviteToken }) });
      state.inviteInfo = rows && rows[0] ? rows[0] : null;
    } catch (e) {
      state.inviteInfo = null;
    }
  }

  function clearPendingInvite() {
    try { localStorage.removeItem('mh.prod.groupInvite.v1'); } catch (e) {}
    state.pendingInviteToken = null;
    state.inviteInfo = null;
  }

  async function processPendingGroupInvite() {
    if (!state.pendingInviteToken || state.inviteJoining) return null;
    var token = state.pendingInviteToken;
    state.inviteJoining = true;
    try {
      var rows = await api('/rest/v1/rpc/accept_group_invite', { method: 'POST', body: JSON.stringify({ p_token: token }) });
      var g = rows && rows[0] ? rows[0] : null;
      clearPendingInvite();
      return g;
    } catch (e) {
      state.inviteError = e.message || 'Grup daveti kabul edilemedi.';
      clearPendingInvite();
      return null;
    } finally {
      state.inviteJoining = false;
    }
  }

  function inviteBanner() {
    if (!state.inviteInfo) return '';
    var i = state.inviteInfo;
    return '<div class="prod-invite-banner"><span class="prod-invite-ic">' + icon('users', 20) + '</span>' +
      '<div><b>' + esc(i.group_name) + ' grubuna davet edildin</b><small>' + esc(publicName(i.inviter_name || 'Bir komşu')) + ' seni davet etti. Üye olduktan sonra katılım isteğin grup yöneticisinin onayına gönderilecek.</small></div>' +
      '<span class="prod-badge">Davet</span></div>';
  }

  function trafficSessionId() {
    try {
      var key = 'mh.traffic.sid.v1';
      var sid = localStorage.getItem(key);
      if (!sid) {
        sid = window.crypto && window.crypto.randomUUID ? window.crypto.randomUUID() : 's-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 12);
        localStorage.setItem(key, sid);
      }
      return sid;
    } catch (e) { return null; }
  }

  function logTrafficEvent(event) {
    try {
      if (navigator.doNotTrack === '1' || navigator.globalPrivacyControl) return;
      if (location.pathname.indexOf('/admin') === 0) return;
      var uid = state.profile && state.profile.id ? state.profile.id : null;
      fetch('/api/traffic', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        keepalive: true,
        body: JSON.stringify({ event: event, path: location.pathname, user_id: uid, session_id: trafficSessionId(), referrer: document.referrer || '' })
      }).catch(function () {});
    } catch (e) {}
  }

  async function getMfaFactor() {
    try {
      var rows = await api('/rest/v1/user_mfa?select=factor_id,enabled&profile_id=eq.' + encodeURIComponent(state.session.user_id));
      if (rows && rows[0] && rows[0].enabled) return rows[0];
    } catch (e) {}
    return null;
  }

  function renderMfaGate(errorText) {
    APP.innerHTML =
      '<div class="prod-top"><div class="prod-top-in"><a class="prod-brand" href="./">' + icon('home', 22) + ' Mahallemiz</a>' +
        '<div class="prod-top-actions"><button class="prod-btn ghost sm" id="mfa-signout" type="button">Çıkış</button></div></div></div>' +
      '<main class="prod-main"><div class="prod-auth-wrap mfa-gate-wrap">' +
        '<span class="mfa-gate-icon">' + icon('shield', 28) + '</span>' +
        '<p class="prod-eyebrow">Güvenlik doğrulaması</p><h1 class="prod-title">İki adımlı doğrulama</h1>' +
        '<p class="prod-sub">Hesabın korunuyor. Devam etmek için authenticator uygulamandaki 6 haneli kodu gir.</p>' +
        '<section class="prod-card mfa-gate-card"><form id="mfa-gate-form">' +
          '<div class="mfa-gate-app-row"><span class="mfa-gate-app-ic">' + icon('lock', 17) + '</span><div><b>Authenticator kodu</b><small>Google Authenticator · Microsoft Authenticator · Authy</small></div><span class="prod-badge">2/2</span></div>' +
          '<label class="mfa-gate-label" for="mfa-gate-code">Doğrulama kodu</label>' +
          '<input class="prod-input mfa-code-input" id="mfa-gate-code" inputmode="numeric" autocomplete="one-time-code" maxlength="6" placeholder="000000" required>' +
          (errorText ? '<p class="prod-error" id="mfa-gate-error">' + esc(errorText) + '</p>' : '<p class="prod-error" id="mfa-gate-error" hidden></p>') +
          '<button class="prod-btn mfa-gate-submit" id="mfa-gate-submit" type="submit">Doğrula ve devam et</button>' +
        '</form></section>' +
        '<p class="prod-note">Koduna ulaşamıyorsan destek@mahallemiz.net adresine yaz.</p>' +
      '</div></main>';
    document.getElementById('mfa-signout').onclick = function () { clearSession(); renderLanding(); };
    var form = document.getElementById('mfa-gate-form');
    var btn = document.getElementById('mfa-gate-submit');
    var err = document.getElementById('mfa-gate-error');
    form.onsubmit = async function (e) {
      e.preventDefault();
      var code = String(document.getElementById('mfa-gate-code').value || '').replace(/\D/g, '');
      if (code.length !== 6) { err.hidden = false; err.textContent = '6 haneli kodu gir.'; return; }
      btn.disabled = true;
      err.hidden = true;
      try {
        var ch = await api('/auth/v1/factors/' + encodeURIComponent(state.mfaFactorId) + '/challenge', { method: 'POST', body: '{}' });
        var data = await api('/auth/v1/factors/' + encodeURIComponent(state.mfaFactorId) + '/verify', { method: 'POST', body: JSON.stringify({ challenge_id: ch.id, code: code }) });
        saveSession(normalizeSession(data));
        resolveMfaGate(true);
      } catch (ex) {
        btn.disabled = false;
        err.hidden = false;
        err.textContent = 'Kod doğrulanamadı. Yeni kodu dene.';
      }
    };
    setTimeout(function () { var i = document.getElementById('mfa-gate-code'); if (i) i.focus(); }, 40);
  }

  function resolveMfaGate(value) {
    if (state._mfaResolve) { var r = state._mfaResolve; state._mfaResolve = null; r(value); }
  }

  async function ensureMfaGate() {
    var claims = decodeJwt(state.session.access_token || '');
    if (claims.aal === 'aal2') return true;
    var factor = await getMfaFactor();
    if (!factor) return true;
    state.mfaFactorId = factor.factor_id;
    return await new Promise(function (resolve) {
      state._mfaResolve = resolve;
      renderMfaGate('');
    });
  }

  async function startMfaEnrollment() {
    try {
      var factor = await api('/auth/v1/factors', { method: 'POST', body: JSON.stringify({ factor_type: 'totp', friendly_name: 'Mahallemiz' }) });
      openMfaEnrollModal(factor);
    } catch (e) { toast(e.message || '2FA başlatılamadı.'); }
  }

  function openMfaEnrollModal(factor) {
    var wrap = document.createElement('div');
    wrap.className = 'prod-confirm-overlay';
    wrap.setAttribute('role', 'presentation');
    var qr = String(factor.totp && factor.totp.qr_code || '').replace(/<\?xml[^>]*\?>/, '');
    var secret = factor.totp && factor.totp.secret || '';
    wrap.innerHTML = '<div class="prod-confirm mfa-modal" role="dialog" aria-modal="true" aria-labelledby="mfa-modal-title">' +
      '<div class="mfa-modal-head"><span class="mfa-modal-icon">' + icon('shield', 24) + '</span><div class="mfa-modal-heading"><p class="mfa-modal-eyebrow">Hesap güvenliği</p><h3 id="mfa-modal-title">İki adımlı doğrulamayı aç</h3><p>Her girişte authenticator uygulamasından tek kullanımlık kod istenir.</p></div><button class="mfa-modal-close" id="mfa-enroll-close" type="button" aria-label="Kapat">' + icon('x', 16) + '</button></div>' +
      '<div class="mfa-steps"><span class="on"><i>1</i> QR kodu okut</span><span><i>2</i> Kodu doğrula</span></div>' +
      '<div class="mfa-setup-grid">' +
        '<div class="mfa-qr-panel"><div class="mfa-qr">' + qr + '</div><b>QR kodu okut</b><small>Uygulamanın “tara” özelliğini kullan.</small></div>' +
        '<div class="mfa-setup-side">' +
          '<div class="mfa-secret-box"><span>QR okutamıyor musun?</span><div class="mfa-secret-line"><code>' + esc(secret) + '</code><button type="button" id="mfa-copy-secret">Kopyala</button></div></div>' +
          '<label class="mfa-gate-label" for="mfa-enroll-code">Uygulamadaki 6 haneli kod</label>' +
          '<input class="prod-input mfa-code-input" id="mfa-enroll-code" inputmode="numeric" autocomplete="one-time-code" maxlength="6" placeholder="000000">' +
          '<p class="prod-error" id="mfa-enroll-error" hidden></p>' +
        '</div>' +
      '</div>' +
      '<div class="mfa-modal-note">' + icon('lock', 14) + '<span>Doğrulama kodu 30 saniyede bir yenilenir. Bu yöntemi kaldırmadığın sürece hesabın iki katmanlı korunur.</span></div>' +
      '<div class="prod-confirm-actions"><button class="prod-btn ghost sm" id="mfa-enroll-cancel" type="button">Vazgeç</button><button class="prod-btn sm" id="mfa-enroll-submit" type="button">Doğrula ve aç</button></div>' +
      '</div>';
    document.body.appendChild(wrap);
    var btn = document.getElementById('mfa-enroll-submit');
    var err = document.getElementById('mfa-enroll-error');
    function close() { wrap.remove(); }
    function cancelEnrollment() { close(); api('/auth/v1/factors/' + encodeURIComponent(factor.id), { method: 'DELETE' }).catch(function () {}); }
    document.getElementById('mfa-enroll-close').onclick = cancelEnrollment;
    document.getElementById('mfa-enroll-cancel').onclick = cancelEnrollment;
    var copyBtn = document.getElementById('mfa-copy-secret');
    copyBtn.onclick = function () {
      var done = function () { copyBtn.textContent = 'Kopyalandı'; setTimeout(function () { copyBtn.textContent = 'Kopyala'; }, 1800); };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(secret).then(done).catch(done);
      else done();
    };
    wrap.addEventListener('click', function (e) { if (e.target === wrap) { close(); api('/auth/v1/factors/' + encodeURIComponent(factor.id), { method: 'DELETE' }).catch(function () {}); } });
    btn.onclick = async function () {
      var code = String(document.getElementById('mfa-enroll-code').value || '').replace(/\D/g, '');
      if (code.length !== 6) { err.hidden = false; err.textContent = '6 haneli kodu gir.'; return; }
      btn.disabled = true;
      err.hidden = true;
      try {
        var ch = await api('/auth/v1/factors/' + encodeURIComponent(factor.id) + '/challenge', { method: 'POST', body: '{}' });
        var data = await api('/auth/v1/factors/' + encodeURIComponent(factor.id) + '/verify', { method: 'POST', body: JSON.stringify({ challenge_id: ch.id, code: code }) });
        saveSession(normalizeSession(data));
        await api('/rest/v1/user_mfa?on_conflict=profile_id', {
          method: 'POST',
          headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
          body: JSON.stringify({ profile_id: state.session.user_id, factor_id: factor.id, friendly_name: 'Mahallemiz', enabled: true, updated_at: new Date().toISOString() })
        });
        close();
        await loadProfile();
        renderApp();
        toast('İki adımlı doğrulama açıldı.');
      } catch (e) { btn.disabled = false; err.hidden = false; err.textContent = e.message || 'Kod doğrulanamadı.'; }
    };
    setTimeout(function () { var i = document.getElementById('mfa-enroll-code'); if (i) i.focus(); }, 40);
  }

  function passkeyNudgeDismissed() {
    try {
      var t = Number(localStorage.getItem('mh.passkey.nudge.v1') || 0);
      return t && Date.now() - t < 7 * 24 * 60 * 60 * 1000;
    } catch (e) { return false; }
  }

  function dismissPasskeyNudge() {
    try { localStorage.setItem('mh.passkey.nudge.v1', String(Date.now())); } catch (e) {}
    renderApp();
  }

  function shouldShowPasskeyNudge() {
    return !state.feed.guestMode && passkeySupported() && state.profile && state.profile.passkey_count === 0 && !passkeyNudgeDismissed();
  }

  function renderPasskeyNudge() {
    return '<section class="prod-passkey-nudge"><span class="prod-passkey-nudge-ic">' + icon('fingerprint', 21) + '</span><div class="prod-passkey-nudge-txt"><span>Önerilen güvenlik adımı</span><b>Parmak iziyle 30 saniyede giriş</b><p>Her girişte e-posta bağlantısı beklemeden, cihazının parmak izi veya yüz tanımasıyla giriş yap. Anahtar cihazında kalır.</p></div><div class="prod-passkey-nudge-actions"><button class="prod-btn sm" type="button" id="passkey-nudge-add">' + icon('fingerprint', 14) + ' Parmak izi ekle</button><button class="prod-linkbtn" type="button" id="passkey-nudge-dismiss">Daha sonra</button></div></section>';
  }

  async function openPasskeyManager() {
    if (!passkeySupported()) { toast('Bu tarayıcı passkey özelliğini desteklemiyor.'); return; }
    var wrap = document.createElement('div');
    wrap.className = 'prod-confirm-overlay';
    wrap.setAttribute('role', 'presentation');
    wrap.innerHTML = '<div class="prod-confirm mfa-modal passkey-modal" role="dialog" aria-modal="true" aria-labelledby="passkey-title">' +
      '<div class="mfa-modal-head"><span class="mfa-modal-icon">' + icon('fingerprint', 23) + '</span><div class="mfa-modal-heading"><p class="mfa-modal-eyebrow">Hesap güvenliği</p><h3 id="passkey-title">Parmak iziyle giriş</h3><p>Bu hesaba bağlı passkey’leri yönet. Özel anahtar cihazından ayrılmaz.</p></div><button class="mfa-modal-close" id="passkey-close" type="button" aria-label="Kapat">' + icon('x', 16) + '</button></div>' +
      '<div class="passkey-body"><div class="passkey-intro"><span class="passkey-intro-ic">' + icon('fingerprint', 22) + '</span><div><b>Parolasız ve hızlı giriş</b><p>Parmak izi, yüz tanıma veya cihaz PIN’iyle doğrulanırsın. Passkey bu cihazda veya güvenli parola yöneticinde saklanır.</p></div></div>' +
        '<div id="passkey-list" class="passkey-list"><div class="passkey-loading">Kayıtlı passkey’ler yükleniyor…</div></div>' +
        '<button class="prod-btn passkey-register" id="passkey-register" type="button">' + icon('fingerprint', 16) + ' Bu cihazda parmak izi ekle</button>' +
        '<p class="passkey-note">Desteklenen cihazlar: Windows Hello, Touch ID, Face ID, Android ekran kilidi ve güvenlik anahtarları.</p>' +
      '</div>' +
      '<div class="prod-confirm-actions"><button class="prod-btn ghost sm" id="passkey-done" type="button">Kapat</button></div>' +
      '</div>';
    document.body.appendChild(wrap);
    function close() { wrap.remove(); }
    document.getElementById('passkey-close').onclick = close;
    document.getElementById('passkey-done').onclick = close;
    wrap.addEventListener('click', function (e) { if (e.target === wrap) close(); });
    var client = null;
    var listEl = document.getElementById('passkey-list');
    try { client = await createPasskeyClient(true); } catch (e) {
      listEl.innerHTML = '<div class="passkey-empty"><b>Passkey yüklenemedi</b><p>' + esc(passkeyErrorMessage(e)) + '</p></div>';
      return;
    }
    preparePasskeyRegistrationOptions(client);
    async function refresh() {
      listEl.innerHTML = '<div class="passkey-loading">Kayıtlı passkey’ler yükleniyor…</div>';
      try {
        var res = await client.auth.passkey.list();
        if (res.error) throw res.error;
        var items = Array.isArray(res.data) ? res.data : (res.data && res.data.passkeys) || [];
        state.profile.passkeys = items;
        state.profile.passkey_count = items.length;
        if (!items.length) {
          listEl.innerHTML = '<div class="passkey-empty"><span>' + icon('fingerprint', 22) + '</span><b>Henüz passkey yok</b><p>Bu cihazda parmak izi ekleyerek başla.</p></div>';
          return;
        }
        listEl.innerHTML = items.map(function (pk) {
          var name = pk.friendly_name || 'Passkey';
          var created = pk.created_at ? new Date(pk.created_at).toLocaleDateString('tr-TR') : '';
          var used = pk.last_used_at ? ' · Son kullanım ' + timeAgo(pk.last_used_at) : '';
          return '<div class="passkey-row"><span class="passkey-row-ic">' + icon('fingerprint', 18) + '</span><div><b>' + esc(name) + '</b><small>Eklendi: ' + esc(created) + used + '</small></div><button class="prod-linkbtn passkey-delete" type="button" data-passkey-delete="' + esc(pk.id || '') + '" data-passkey-name="' + esc(name) + '">Kaldır</button></div>';
        }).join('');
        listEl.querySelectorAll('[data-passkey-delete]').forEach(function (b) {
          b.onclick = async function () {
            var sure = await siteConfirm({ title: 'Passkey’i kaldır?', text: 'Bu cihazdaki parmak izi girişi kaldırılacak. Diğer giriş yöntemlerin etkilenmez.', confirmLabel: 'Kaldır', cancelLabel: 'Vazgeç', danger: true });
            if (!sure) return;
            b.disabled = true;
            try {
              var del = await client.auth.passkey.delete({ passkeyId: b.dataset.passkeyDelete });
              if (del && del.error) throw del.error;
              toast('Passkey kaldırıldı.');
              await refresh();
            } catch (e) { toast(passkeyErrorMessage(e)); b.disabled = false; }
          };
        });
      } catch (e) {
        listEl.innerHTML = '<div class="passkey-empty"><b>Passkey listesi alınamadı</b><p>' + esc(passkeyErrorMessage(e)) + '</p></div>';
      }
    }
    document.getElementById('passkey-register').onclick = async function () {
      var btn = this;
      btn.disabled = true;
      btn.textContent = 'Cihaz doğrulanıyor…';
      try {
        if (!passkeyRegOptions) await preparePasskeyRegistrationOptions(client);
        if (!passkeyRegOptions) throw new Error('Passkey kayıt seçenekleri alınamadı.');
        var reg = passkeyRegOptions;
        var credential = await navigator.credentials.create({ publicKey: passkeyCreationOptions(reg.options) });
        if (!credential) throw new Error('Parmak izi kaydı tamamlanmadı.');
        var res = await client.auth.passkey.verifyRegistration({ challengeId: reg.challenge_id, credential: passkeyCredentialJson(credential) });
        if (res.error) throw res.error;
        passkeyRegOptions = null;
        toast('Parmak izi girişi eklendi.');
        await refresh();
      } catch (e) {
        passkeyRegOptions = null;
        preparePasskeyRegistrationOptions(client);
        toast(passkeyErrorMessage(e));
      }
      btn.disabled = false;
      btn.innerHTML = icon('fingerprint', 16) + ' Bu cihazda parmak izi ekle';
    };
    await refresh();
  }

  function openPasswordModal() {
    var wrap = document.createElement('div');
    wrap.className = 'prod-confirm-overlay';
    wrap.setAttribute('role', 'presentation');
    wrap.innerHTML = '<div class="prod-confirm mfa-modal password-modal" role="dialog" aria-modal="true" aria-labelledby="password-modal-title">' +
      '<div class="mfa-modal-head"><span class="mfa-modal-icon">' + icon('lock', 23) + '</span><div class="mfa-modal-heading"><p class="mfa-modal-eyebrow">Hesap güvenliği</p><h3 id="password-modal-title">' + (state.profile.password_set ? 'Parolayı değiştir' : 'Giriş parolası belirle') + '</h3><p>Yeni cihazlarda giriş sırasında istenecek Mahallemiz parolanı belirle.</p></div><button class="mfa-modal-close" id="password-modal-close" type="button" aria-label="Kapat">' + icon('x', 16) + '</button></div>' +
      '<div class="password-modal-body">' +
        '<label class="prod-field"><span>Yeni parola</span><input class="prod-input" id="new-password" type="password" autocomplete="new-password" minlength="8"></label>' +
        '<label class="prod-field"><span>Yeni parola (tekrar)</span><input class="prod-input" id="new-password-2" type="password" autocomplete="new-password" minlength="8"></label>' +
        '<p class="prod-error" id="password-modal-error" hidden></p>' +
      '</div>' +
      '<div class="mfa-modal-note">' + icon('shield', 14) + '<span>En az 8 karakter kullan. Parolanı kimseyle paylaşma; destek ekibi hiçbir zaman parolanı istemez.</span></div>' +
      '<div class="prod-confirm-actions"><button class="prod-btn ghost sm" id="password-modal-cancel" type="button">Vazgeç</button><button class="prod-btn sm" id="password-modal-save" type="button">Kaydet</button></div>' +
      '</div>';
    document.body.appendChild(wrap);
    function close() { wrap.remove(); }
    document.getElementById('password-modal-cancel').onclick = close;
    document.getElementById('password-modal-close').onclick = close;
    wrap.addEventListener('click', function (e) { if (e.target === wrap) close(); });
    var save = document.getElementById('password-modal-save');
    var err = document.getElementById('password-modal-error');
    save.onclick = async function () {
      var pwd = document.getElementById('new-password').value || '';
      var pwd2 = document.getElementById('new-password-2').value || '';
      err.hidden = true;
      if (pwd.length < 8) { err.hidden = false; err.textContent = 'Parola en az 8 karakter olmalı.'; return; }
      if (pwd !== pwd2) { err.hidden = false; err.textContent = 'Parolalar aynı değil.'; return; }
      save.disabled = true;
      try {
        await authFetch('/auth/v1/user', { method: 'PUT', headers: { Authorization: 'Bearer ' + state.session.access_token }, body: JSON.stringify({ password: pwd }) });
        await api('/rest/v1/user_security?on_conflict=profile_id', {
          method: 'POST',
          headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
          body: JSON.stringify({ profile_id: state.session.user_id, password_set: true, updated_at: new Date().toISOString() })
        });
        state.profile.password_set = true;
        close();
        renderApp();
        toast('Giriş parolan kaydedildi.');
      } catch (e) { save.disabled = false; err.hidden = false; err.textContent = e.message || 'Parola kaydedilemedi.'; }
    };
    setTimeout(function () { var i = document.getElementById('new-password'); if (i) i.focus(); }, 40);
  }

  async function disableMfa() {
    var sure = await siteConfirm({ title: '2FA’yı kapat?', text: 'İki adımlı doğrulama kapatılacak. Bir sonraki girişte yalnızca e-posta/Google doğrulaması kullanılacak.', confirmLabel: '2FA’yı kapat', cancelLabel: 'Vazgeç', danger: true });
    if (!sure) return;
    try {
      await api('/auth/v1/factors/' + encodeURIComponent(state.profile.mfa_factor_id), { method: 'DELETE' });
      await api('/rest/v1/user_mfa?profile_id=eq.' + encodeURIComponent(state.session.user_id), { method: 'DELETE' });
      state.profile.mfa_enabled = false;
      state.profile.mfa_factor_id = null;
      renderApp();
      toast('İki adımlı doğrulama kapatıldı.');
    } catch (e) { toast(e.message || '2FA kapatılamadı.'); }
  }

  function clearRecoveryQuery() {
    try { localStorage.removeItem('mh.reset.pending.v1'); } catch (e) {}
    try { history.replaceState(null, '', location.pathname); } catch (e) {}
  }

  function renderPasswordReset(errorText) {
    APP.innerHTML =
      '<div class="prod-top"><div class="prod-top-in"><a class="prod-brand" href="./">' + icon('home', 22) + ' Mahallemiz</a>' +
        '<div class="prod-top-actions"><button class="prod-btn ghost sm" id="reset-cancel" type="button">Giriş ekranı</button></div></div></div>' +
      '<main class="prod-main"><div class="prod-auth-wrap mfa-gate-wrap reset-password-wrap">' +
        '<span class="mfa-gate-icon">' + icon('lock', 28) + '</span>' +
        '<p class="prod-eyebrow">Hesap güvenliği</p><h1 class="prod-title">Yeni parola belirle</h1>' +
        '<p class="prod-sub">Mahallemiz parolanı güncelle. En az 8 karakter kullan; bu parola yeni cihazlarda istenecek.</p>' +
        '<section class="prod-card mfa-gate-card"><form id="reset-password-form">' +
          '<label class="mfa-gate-label" for="reset-new">Yeni parola</label>' +
          '<input class="prod-input" id="reset-new" type="password" autocomplete="new-password" minlength="8" required>' +
          '<label class="mfa-gate-label" for="reset-new2" style="margin-top:11px">Yeni parola (tekrar)</label>' +
          '<input class="prod-input" id="reset-new2" type="password" autocomplete="new-password" minlength="8" required>' +
          '<p class="prod-error" id="reset-error" ' + (errorText ? '' : 'hidden') + '>' + esc(errorText || '') + '</p>' +
          '<button class="prod-btn mfa-gate-submit" id="reset-submit" type="submit">Parolamı güncelle</button>' +
        '</form></section>' +
        '<p class="prod-note">Parolanı güncelledikten sonra güvenlik için tüm oturumlar kapatılır ve yeniden giriş yapman istenir.</p>' +
      '</div></main>';
    document.getElementById('reset-cancel').onclick = async function () {
      try { await authFetch('/auth/v1/logout?scope=local', { method: 'POST', headers: { Authorization: 'Bearer ' + state.session.access_token } }); } catch (e) {}
      clearSession(); clearRecoveryQuery(); renderAuth();
    };
    var form = document.getElementById('reset-password-form');
    var btn = document.getElementById('reset-submit');
    var err = document.getElementById('reset-error');
    form.onsubmit = async function (e) {
      e.preventDefault();
      var pwd = document.getElementById('reset-new').value || '';
      var pwd2 = document.getElementById('reset-new2').value || '';
      err.hidden = true;
      if (pwd.length < 8) { err.hidden = false; err.textContent = 'Parola en az 8 karakter olmalı.'; return; }
      if (pwd !== pwd2) { err.hidden = false; err.textContent = 'Parolalar aynı değil.'; return; }
      btn.disabled = true;
      btn.textContent = 'Güncelleniyor…';
      try {
        var token = state.session.access_token;
        await authFetch('/auth/v1/user', { method: 'PUT', headers: { Authorization: 'Bearer ' + token }, body: JSON.stringify({ password: pwd }) });
        await api('/rest/v1/user_security?on_conflict=profile_id', {
          method: 'POST',
          headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
          body: JSON.stringify({ profile_id: state.session.user_id, password_set: true, updated_at: new Date().toISOString() })
        });
        try { await authFetch('/auth/v1/logout?scope=others', { method: 'POST', headers: { Authorization: 'Bearer ' + token } }); } catch (e2) {}
        try { await authFetch('/auth/v1/logout?scope=local', { method: 'POST', headers: { Authorization: 'Bearer ' + token } }); } catch (e3) {}
        clearSession(); clearRecoveryQuery();
        state.authMessage = 'Parolan güncellendi. Yeni parolanla giriş yapabilirsin.';
        renderAuth();
      } catch (ex) {
        btn.disabled = false;
        btn.textContent = 'Parolamı güncelle';
        err.hidden = false;
        err.textContent = ex.message || 'Parola güncellenemedi.';
      }
    };
    setTimeout(function () { var i = document.getElementById('reset-new'); if (i) i.focus(); }, 40);
  }

  async function boot() {
    try {
      captureInviteToken();
      captureReferral();
      state.session = consumeHashSession() || loadStoredSession();
      var oauthStoredError = '';
      try { oauthStoredError = sessionStorage.getItem('mh.oauth.error') || ''; sessionStorage.removeItem('mh.oauth.error'); } catch (e) {}
      if (oauthStoredError) {
        if (!state.session) renderAuth('Google ile giriş tamamlanamadı: ' + oauthStoredError);
        else renderAuth(oauthStoredError);
        return;
      }
      if (state.session && sessionExpired(state.session)) {
        var ok = await refreshSession();
        if (!ok) state.session = null;
      }
      if (!state.session) {
        try { localStorage.removeItem('mh.reset.pending.v1'); } catch (e) {}
        if (state.pendingInviteToken) await prepareInviteInfo();
        if (authRequested()) renderAuth(); else renderLanding();
        logTrafficEvent(authRequested() ? 'auth_view' : 'landing_view');
        return;
      }
      var resetRequested = false;
      try { resetRequested = localStorage.getItem('mh.reset.pending.v1') === '1'; localStorage.removeItem('mh.reset.pending.v1'); } catch (e) {}
      if (!resetRequested && new URLSearchParams(location.search).get('sifre') === 'sifirla') resetRequested = true;
      history.replaceState(null, '', location.pathname);
      await loadUser();
      if (resetRequested) { renderPasswordReset(); return; }
      if (!(await ensureDeviceGate())) return;
      if (!(await ensureMfaGate())) return;
      await loadProfile();
      var initialWriteAccess = await loadWriteAccess();
      if (initialWriteAccess && (initialWriteAccess.reason === 'session_expired' || initialWriteAccess.reason === 'no_session')) {
        clearSession();
        renderAuth(initialWriteAccess.reason === 'session_expired' ? '30 günlük güvenli oturum süren doldu. Lütfen yeniden giriş yap.' : 'Oturumun sona erdi. Lütfen yeniden giriş yap.');
        return;
      }
      if (isAccountFrozen()) { renderFrozenAccount(); return; }
      await loadBlockedUsers();
      logTrafficEvent('app_open');
      if (!state.profile.age_confirmed_at) { renderAgeGate(); return; }
      if (needsConsent()) { renderConsent(); return; }
      if (!state.profile.display_name_set) { renderDisplayName(); return; }
      if (!state.profile.active_hood_id) { await openOnboarding(); return; }
      await claimPendingReferral();
      var joinedInvite = await processPendingGroupInvite();
      if (joinedInvite) {
        await loadGroups();
        state.view = 'groups';
        await refreshUnreadNotifications();
        renderApp();
        startUnreadPolling();
        toast(joinedInvite.approval_required ? 'Katılım isteğin gönderildi. Grup yöneticisinin onayı bekleniyor.' : (joinedInvite.group_name || 'Gruba') + ' katıldın.');
        return;
      }
      state.view = 'feed';
      await loadFeed();
      await refreshUnreadNotifications();
      renderApp();
      startUnreadPolling();
    } catch (e) {
      clearSession();
      renderAuth(String(e.message || e));
    } finally {
      document.getElementById('loading')?.remove();
    }
  }

  // ------------------------------------------------------------------
  // tanıtım / landing
  // ------------------------------------------------------------------
  function authRequested() {
    return new URLSearchParams(location.search).get('giris') === '1';
  }
  function showAuth(error) {
    history.pushState(null, '', location.pathname + '?giris=1');
    renderAuth(error);
  }
  function showLanding() {
    history.pushState(null, '', location.pathname);
    renderLanding();
  }

  var landingPopupTimer = null;
  var landingPopupIndex = 0;
  var LANDING_POPUPS = [
    { emoji: '🔑', tag: 'Mahalle duvarı', q: 'Anahtarlarınızı mı kaybettiniz?', a: 'Belki de mahallenizdeki sakinlerden biri bulmuş ve mahalle duvarında paylaşmıştır.', accent: '#B58B5A' },
    { emoji: '🗞️', tag: 'Yerel gündem', q: 'Türkiye ve Dünya gündeminden sıkıldınız mı?', a: 'Yereldeki gündemi takip edin. Çevrenizden bir haber, mahallenizde oturmayın.', accent: '#16694C' },
    { emoji: '🐈', tag: 'Kayıp dost', q: 'Kediniz evden mi kaçtı?', a: 'Belki de bir komşunuzu ziyarete gitmiştir.', accent: '#8A5A2B' },
    { emoji: '🌙', tag: 'Mahalle gündemi', q: 'Dün gece evinizin sokağında bir olay mı oldu?', a: 'Ama ne olduğunu bilemiyorsunuz değil mi? Mahalle duvarında sakinler konuşuyorlar ama.', accent: '#5D4E86' },
    { emoji: '✂️', tag: 'Yerel esnaf', q: 'Mahallenizde terzi varmış ama senin haberin mi yoktu?', a: 'Artık haberin var.', accent: '#A33A2A' },
    { emoji: '🎪', tag: 'Etkinlikler', q: 'Ya da çevrenizdeki etkinliklerden haberiniz mi yok?', a: 'Belki de çok yakınınızda insanlar etkinliklerde buluşuyor ve iletişimlerini kaybetmiyor. Siz de katılın.', accent: '#B58B5A' },
    { emoji: '💃', tag: 'Dans gösterisi', q: 'Belki de bir dans gösterisini mahallenin meydanında sergilemek istiyorsunuz?', a: 'Kime haber vereceksiniz? Tabii ki mahallenin duvarında etkinlik paylaşacaksınız.', accent: '#8A5A2B' },
    { emoji: '🤝', tag: 'Dayanışma', q: 'Mahallenizde ne var?', a: 'Burada siyaset yok! Kırgınlık yok! Dayanışma ve yardımlaşma var!', accent: '#16694C' }
  ];

  function stopLandingPopups() {
    if (landingPopupTimer) { clearInterval(landingPopupTimer); landingPopupTimer = null; }
    var host = document.getElementById('landing-live-popups');
    if (host) host.innerHTML = '';
  }

  var landingPopupOrder = [];
  var landingBubbleBands = [0, 1];

  function nextLandingPopup() {
    if (!landingPopupOrder.length) {
      landingPopupOrder = LANDING_POPUPS.map(function (_, i) { return i; });
      for (var i = landingPopupOrder.length - 1; i > 0; i--) {
        var j = Math.floor(Math.random() * (i + 1));
        var tmp = landingPopupOrder[i];
        landingPopupOrder[i] = landingPopupOrder[j];
        landingPopupOrder[j] = tmp;
      }
    }
    return LANDING_POPUPS[landingPopupOrder.pop()];
  }

  function spawnLandingBubble() {
    var host = document.getElementById('landing-live-popups');
    if (!host) { stopLandingPopups(); return; }
    var p = nextLandingPopup();
    var existing = [].slice.call(host.querySelectorAll('.landing-bubble'));
    if (window.innerWidth < 700) {
      existing.forEach(function (b) { b.remove(); });
      existing = [];
    }
    var usedBands = existing.map(function (b) { return Number(b.dataset.band); });
    var availableBands = landingBubbleBands.filter(function (b) { return usedBands.indexOf(b) < 0; });
    var band = availableBands.length ? availableBands[Math.floor(Math.random() * availableBands.length)] : landingBubbleBands[Math.floor(Math.random() * landingBubbleBands.length)];
    existing.forEach(function (b) { if (Number(b.dataset.band) === band) b.remove(); });

    var side = Math.random() < 0.5 ? 'left' : 'right';
    var top = band === 0 ? (9 + Math.random() * 12) : (58 + Math.random() * 12);
    var offset = 0.8 + Math.random() * 4;
    var bubble = document.createElement('div');
    bubble.className = 'landing-bubble ' + side;
    bubble.dataset.band = String(band);
    bubble.style.setProperty('--bubble-accent', p.accent);
    bubble.style.top = top + 'vh';
    bubble.style[side] = offset + 'vw';
    bubble.style.setProperty('--bubble-rot', ((Math.random() * 3) - 1.5) + 'deg');
    bubble.innerHTML = '<span class="landing-bubble-label"><i></i>Mahallemiz · ' + esc(p.tag) + '</span><span class="landing-bubble-body"><span class="landing-bubble-emoji">' + p.emoji + '</span><span class="landing-bubble-copy">' +
      '<span class="landing-bubble-q"><span class="qa-mark">?</span><span class="qa-copy"><span class="qa-label">Soru</span>' + esc(p.q) + '</span></span>' +
      '<span class="landing-bubble-a"><span class="qa-mark">↳</span><span class="qa-copy"><span class="qa-label">Cevap</span>' + esc(p.a) + '</span></span></span></span>';
    host.appendChild(bubble);
    bubble.classList.add('show');
    setTimeout(function () {
      bubble.classList.remove('show');
      setTimeout(function () { bubble.remove(); }, 650);
    }, 5200);
  }

  function renderLandingSlogans() {
    return '<section class="prod-landing-sec prod-landing-slogans" id="mahalle-duvari">' +
      '<div class="prod-sec-head"><span class="prod-kicker">Mahalle duvarı</span><h2>Mahallemizde neler var?</h2><p>Gündelik mahalle hayatının soruları ve Mahallemiz’deki karşılıkları.</p></div>' +
      '<div class="prod-slogan-grid">' + LANDING_POPUPS.map(function (p) {
        return '<article class="prod-slogan-card" style="--slogan-accent:' + esc(p.accent) + '">' +
          '<div class="prod-slogan-top"><span class="prod-slogan-emoji">' + p.emoji + '</span><span class="prod-slogan-tag">' + esc(p.tag) + '</span></div>' +
          '<h3 class="prod-slogan-q">' + esc(p.q) + '</h3><p class="prod-slogan-a">' + esc(p.a) + '</p></article>';
      }).join('') + '</div></section>';
  }

  function startLandingPopups() {
    stopLandingPopups();
    var host = document.getElementById('landing-live-popups');
    if (!host) return;
    landingPopupOrder = [];
    setTimeout(spawnLandingBubble, 400);
    landingPopupTimer = setInterval(spawnLandingBubble, 3000);
  }

  async function submitNewsletter(e) {
    if (e) e.preventDefault();
    var email = document.getElementById('newsletter-email');
    var consent = document.getElementById('newsletter-consent');
    var status = document.getElementById('newsletter-status');
    var button = e && e.target ? e.target.querySelector('button[type="submit"]') : null;
    if (!email || !consent) return;
    function setNewsletterStatus(message, type) {
      if (!status) return;
      status.textContent = message;
      status.className = 'prod-newsletter-status' + (type ? ' is-' + type : '');
      if (type === 'error' && message) toast(message);
    }
    if (!email.value.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.value.trim())) {
      setNewsletterStatus('Geçerli bir e-posta adresi gir.', 'error');
      email.focus();
      return;
    }
    if (!consent.checked) {
      setNewsletterStatus('Devam etmek için KVKK onayını işaretle.', 'error');
      consent.focus();
      return;
    }
    setNewsletterStatus('Gönderiliyor…', 'pending');
    if (button) button.disabled = true;
    try {
      var res = await fetch('/api/newsletter/subscribe', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: email.value.trim(), consent: true }) });
      var data = await res.json().catch(function () { return {}; });
      if (!res.ok || !data.ok) throw new Error(data.error || 'Abonelik başlatılamadı.');
      setNewsletterStatus(data.status === 'already' ? 'Bu e-posta zaten onaylı bülten abonesi.' : 'Onay bağlantısı e-posta adresine gönderildi. Gelen kutunu kontrol et.', 'ok');
      toast(data.status === 'already' ? 'Bu e-posta zaten bülten abonesi.' : 'Onay bağlantısı gönderildi.');
      if (data.status !== 'already' && e && e.target) e.target.reset();
    } catch (err) {
      setNewsletterStatus(err.message || 'Bir hata oluştu; lütfen tekrar dene.', 'error');
    } finally {
      if (button) button.disabled = false;
    }
  }

  function shareLanding(platform) {
    var url = 'https://mahallemiz.net/';
    var text = 'Mahallemiz — mahallenin komşuluk ağı. Mahallene katıl, komşularınla tanış:';
    var target = '';
    if (platform === 'whatsapp') target = 'https://wa.me/?text=' + encodeURIComponent(text + ' ' + url);
    else if (platform === 'x') target = 'https://twitter.com/intent/tweet?text=' + encodeURIComponent(text) + '&url=' + encodeURIComponent(url);
    else if (platform === 'facebook') target = 'https://www.facebook.com/sharer/sharer.php?u=' + encodeURIComponent(url);
    else if (platform === 'linkedin') target = 'https://www.linkedin.com/sharing/share-offsite/?url=' + encodeURIComponent(url);
    if (target) { window.open(target, '_blank', 'noopener,noreferrer'); return; }
    var status = document.getElementById('share-status');
    var copyTimer = null;
    if (status) status.textContent = 'Bağlantı kopyalanıyor…';
    function done() { if (copyTimer) clearTimeout(copyTimer); if (status) { status.textContent = 'Bağlantı kopyalandı. Komşunla paylaşabilirsin.'; setTimeout(function () { status.textContent = ''; }, 4000); } }
    function fallbackCopy() { if (copyTimer) clearTimeout(copyTimer);
      var input = document.createElement('textarea');
      input.value = url;
      input.setAttribute('readonly', '');
      input.style.position = 'fixed'; input.style.opacity = '0';
      document.body.appendChild(input);
      input.select();
      var ok = false;
      try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
      input.remove();
      if (ok) done();
      else if (status) { status.textContent = 'Bağlantı: ' + url; }
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      copyTimer = setTimeout(fallbackCopy, 1200);
      navigator.clipboard.writeText(url).then(done).catch(fallbackCopy);
    } else { fallbackCopy(); }
  }

  function renderLanding() {
  APP.innerHTML =
    '<div class="prod-landing">' +
    '<header class="prod-landing-top"><a class="prod-brand" href="./">' + icon('home', 22) + ' Mahallemiz</a>' +
      '<div class="prod-row"><button class="prod-btn ghost sm" id="landing-login">Giriş yap</button>' +
      '<button class="prod-btn sm" id="landing-cta-top">Ücretsiz katıl</button></div></header>' +
    inviteBanner() +

    '<section class="prod-hero">' +
      '<div class="prod-hero-l">' +
        '<span class="prod-kicker">Mahallenin ücretsiz komşuluk ağı</span>' +
        '<h1>Mahalle,<br><em>yeniden komşuluk.</em></h1>' +
        '<p class="prod-hero-motto">Mahallen, artık cebinde.</p>' +
        '<p class="prod-hero-lead">Komşularını bul, mahalle gündemini takip et, gerçek yerel işletmeleri keşfet. ' +
        'Telefon, adres, konum veya fotoğraf istemiyoruz; sadece e-posta ve mahalle.</p>' +
        '<div class="prod-hero-actions"><button class="prod-btn lg" id="landing-cta">Ücretsiz katıl ' + icon('arrow', 15) + '</button>' +
        '<a class="prod-btn ghost lg" href="#nasil">Nasıl çalışır?</a><button class="prod-btn ghost lg" type="button" data-pwa-install="1">' + icon('download', 15) + ' Uygulamayı yükle</button></div>' +
        '<div class="prod-account-quick"><span>Hesap aç:</span>' +
          '<button class="prod-btn ghost sm" data-account="business">İşletme</button>' +
          '<button class="prod-btn ghost sm" data-account="belediye">Belediye</button>' +
          '<button class="prod-btn ghost sm" data-account="muhtar">Muhtar</button></div>' +
        '<div class="prod-stats"><div><b>81</b><span>il</span></div><div><b>1.010</b><span>ilçe</span></div>' +
        '<div><b>32.000</b><span>mahalle</span></div><div><b>%100</b><span>ücretsiz</span></div></div>' +
        '<div class="prod-hero-note">' + icon('check', 13) + ' Sadece e-posta + mahalle · reklamsız · takip yok</div>' +
        '<a class="prod-directory-link" href="./mahalleler">Türkiye’nin mahalle rehberini keşfet ' + icon('arrow', 12) + '</a>' +
      '</div>' +
      '<div class="prod-hero-r">' +
        '<div class="prod-preview">' +
          '<div class="prod-preview-top"><b>Mahalle akışı</b><span>gerçek mahalle</span></div>' +
          '<div class="prod-preview-post"><article class="prod-post">' +
            '<div class="prod-post-h"><span class="prod-avatar">MH</span><div class="prod-post-b"><b>Mahallemiz</b><small>az önce · duyuru</small></div></div>' +
            '<div class="prod-post-body">Mahalle gündemi, komşuluk ve yerel işletmeler tek yerde. Mahallene katıl, komşularınla buluş.</div>' +
            '<div class="prod-post-actions"><span>' + icon('message', 13) + ' Yorumlar</span><span>' + icon('flag', 13) + ' Şikâyet</span></div>' +
          '</article></div>' +
          '<div class="prod-preview-rail">' +
            '<div class="prod-preview-tile"><b>Mahalle akışı</b><small>yalnızca kendi mahallen</small></div>' +
            '<div class="prod-preview-tile"><b>Gerçek işletmeler</b><small>vergi levhasıyla doğrulanır</small></div>' +
            '<div class="prod-preview-tile"><b>KVKK önce</b><small>telefon, adres, konum yok</small></div>' +
            '<div class="prod-preview-tile"><b>Ücretsiz</b><small>reklam ve komisyon yok</small></div>' +
          '</div>' +
        '</div>' +
      '</div>' +
    '</section>' +

    '<span id="hesap" aria-hidden="true"></span><section class="prod-account-band" id="hesap-ac">' +
      '<div class="prod-sec-head"><span class="prod-kicker">Hesap türü</span><h2>Hangi hesabı açacaksın?</h2>' +
      '<p>Hepsi tek bir sakin hesabıyla başlar. Önce sakin girişi yaparsın; ardından seçtiğin hesabın başvuru formu açılır.</p></div>' +
      '<div class="prod-account-grid">' +
        '<article class="prod-account-card"><span class="prod-account-ic">' + icon('store', 20) + '</span><h3>İşletme hesabı</h3>' +
        '<p>Mahallendeki gerçek esnaf için. Sakin hesabı + vergi levhası + platform incelemesi.</p>' +
        '<button class="prod-btn" data-account="business">İşletme hesabı aç</button></article>' +
        '<article class="prod-account-card"><span class="prod-account-ic">' + icon('bank', 20) + '</span><h3>Belediye hesabı</h3>' +
        '<p>İlçe belediyesi için resmî kanal. Resmî belediye e-posta alan adıyla otomatik onay.</p>' +
        '<button class="prod-btn" data-account="belediye">Belediye hesabı aç</button></article>' +
        '<article class="prod-account-card"><span class="prod-account-ic">' + icon('flag', 20) + '</span><h3>Muhtar hesabı</h3>' +
        '<p>Mahalle muhtarlığı için resmî kanal. Sakin hesabı + yetki belgesi + platform incelemesi.</p>' +
        '<button class="prod-btn" data-account="muhtar">Muhtar hesabı aç</button></article>' +
      '</div>' +
    '</section>' +

    '<section class="prod-landing-sec" id="nasil">' +
      '<div class="prod-sec-head"><span class="prod-kicker">Neden Mahallemiz?</span><h2>Mahalle, yeniden komşuluk.</h2>' +
      '<p>Büyük şehirde kaybolmadan; aynı mahallenin insanlarıyla gerçek bir dijital komşuluk.</p></div>' +
      '<div class="prod-feature-grid">' +
        '<article class="prod-feature"><span class="prod-feature-ic">' + icon('home', 20) + '</span><h3>Yalnızca kendi mahallen</h3>' +
        '<p>Kendi mahallenin gönderilerini ve yorumlarını gör. Mahalle gündemi dağınık gruplarda değil, tek yerde.</p></article>' +
        '<article class="prod-feature"><span class="prod-feature-ic">' + icon('store', 20) + '</span><h3>Gerçek işletmeler</h3>' +
        '<p>İşletme açmak için önce sakin hesabı; ardından vergi levhası ve platform incelemesi. Doğrulanmış işletmeler yayında.</p></article>' +
        '<article class="prod-feature"><span class="prod-feature-ic">' + icon('lock', 20) + '</span><h3>Gizlilik önce gelir</h3>' +
        '<p>Telefon, adres, konum ve fotoğraf istemiyoruz. Profil fotoğrafı bilinçli olarak yok; yalnızca e-posta, görünen ad ve mahalle.</p></article>' +
        '<article class="prod-feature"><span class="prod-feature-ic">' + icon('pin', 20) + '</span><h3>32.000 mahalle</h3>' +
        '<p>81 il, 1.010 ilçe, 32.000 mahalle. Hangi mahallede yaşıyorsan oradan başla; üyelik ve tüm modüller ücretsiz.</p></article>' +
        '<article class="prod-feature"><span class="prod-feature-ic">' + icon('check', 20) + '</span><h3>KVKK ve rıza</h3>' +
        '<p>Girişte KVKK aydınlatma metni ve kullanım koşulları onayı zorunlu. Onayın hesabına tarih ve sürümüyle kaydedilir.</p></article>' +
        '<article class="prod-feature"><span class="prod-feature-ic">' + icon('shield', 20) + '</span><h3>Ücretsiz, reklamsız</h3>' +
        '<p>Kullanıcı, işletme ve kurum hesapları ücretsiz. Reklam, komisyon, puan ve yıldız yok; komşuluk güveni önce gelir.</p></article>' +
      '</div>' +
    '</section>' +

    renderLandingSlogans() +
    '<section class="prod-landing-sec prod-how">' +
      '<div class="prod-sec-head"><span class="prod-kicker">Üç adım</span><h2>Nasıl katılırım?</h2></div>' +
      '<div class="prod-step-grid">' +
        '<div class="prod-step"><b>01</b><h3>E-postanla doğrula</h3><p>E-posta adresini yaz; tek kullanımlık giriş bağlantısı gönderelim. Şifre yok.</p></div>' +
        '<div class="prod-step"><b>02</b><h3>Mahalleni seç</h3><p>Türkiye’deki il, ilçe ve mahalle listesinden kendi mahalleni seç.</p></div>' +
        '<div class="prod-step"><b>03</b><h3>Komşularınla buluş</h3><p>Mahalle akışına katıl; gönderi paylaş, yorum yap, mahalle gündemini takip et.</p></div>' +
      '</div>' +
    '</section>' +

    '<section class="prod-privacy-band"><div><span class="prod-kicker">Gizlilik önce gelir</span><h2>Seni tanımlayan veri değil, komşuluğun.</h2>' +
      '<p>Telefon numarası, açık adres, konum, doğum tarihi ve profil fotoğrafı istemiyoruz. Yalnızca e-posta, görünen ad ve mahalle bilgisiyle çalışıyoruz.</p></div>' +
      '<div class="prod-privacy-list"><span>✓ Telefon yok</span><span>✓ Adres yok</span><span>✓ Konum yok</span><span>✓ Fotoğraf yok</span></div></section>' +

    '<section class="prod-faq" id="sss"><div class="prod-faq-head"><span class="prod-kicker">Merak edilenler</span><h2>Mahallemiz hakkında sık sorulan sorular</h2><p>Komşuluk, gizlilik, gruplar ve yerel işletmeler hakkında kısa cevaplar.</p></div><div class="prod-faq-list">' +
    '<details><summary>Mahallemiz nedir?</summary><p>Mahallemiz, aynı mahallede yaşayan komşuların birbirini bulduğu, yerel gündemi takip ettiği ve dayanıştığı ücretsiz komşuluk ağıdır.</p></details>' +
    '<details><summary>Mahallemiz ücretsiz mi?</summary><p>Evet. Sakinler, işletmeler ve kurumlar için temel özellikler ücretsizdir; reklam, komisyon ve üyelik ücreti yoktur.</p></details>' +
    '<details><summary>Hangi bilgiler isteniyor?</summary><p>Yalnızca e-posta, görünen ad ve mahalle bilgisi istenir. Telefon numarası, açık adres, konum veya profil fotoğrafı zorunlu değildir.</p></details>' +
    '<details><summary>Site yönetimi ve veli grupları neler yapabilir?</summary><p>Site yönetimi aidat, bina/daire, arıza talebi, duyuru ve toplantıları yönetebilir; veli grupları öğretmen-veli görüşmesi, yoklama, izin formları, duyuru ve ödev takibi yapabilir.</p></details>' +
    '<details><summary>Yerel işletmeler nasıl katılır?</summary><p>İşletme sahipleri sakin hesabıyla başvurup vergi levhasını yükleyebilir; onay sonrası işletme profili ve mahallemiz.net alt alanında web sitesi oluşturabilir.</p></details>' +
    '</div></section>' +
    '<section class="prod-final-cta"><h2>Mahallenin komşuluk ağına katıl.</h2>' +
      '<p>Ücretsiz. Reklamsız. Mahallene ait.</p><button class="prod-btn lg" id="landing-cta-bottom">Ücretsiz katıl ' + icon('arrow', 15) + '</button></section>' +
    '<section class="prod-share"><div class="prod-share-copy"><span class="prod-kicker">Mahallemizi büyüt</span><h2>Bir komşunu davet et.</h2><p>Mahalleni WhatsApp’ta, X’te veya kopyaladığın bağlantıyla paylaş; komşuluk ağı mahallede büyüsün.</p><span id="share-status" class="prod-share-status" role="status"></span></div><div class="prod-share-actions">' +
    '<button type="button" class="prod-share-btn wa" data-share="whatsapp">WhatsApp’ta paylaş</button>' +
    '<button type="button" class="prod-share-btn" data-share="x">X’te paylaş</button>' +
    '<button type="button" class="prod-share-btn" data-share="facebook">Facebook’ta paylaş</button>' +
    '<button type="button" class="prod-share-btn" data-share="linkedin">LinkedIn’de paylaş</button>' +
    '<button type="button" class="prod-share-btn ghost" data-share="copy">Bağlantıyı kopyala</button></div></section>' +

    '<section class="prod-newsletter" id="bulten"><div class="prod-newsletter-copy"><span class="prod-kicker">Mahallemiz bülteni</span><h2>Mahalledeki yenilikler e-postanda.</h2><p>Yeni özellikler, yerel rehber ve tanıtım haberleri için abone ol. Yalnızca onay verdiğin adrese göndeririz.</p></div>' +
    '<form id="newsletter-form" class="prod-newsletter-form" novalidate><label>E-posta adresin<input id="newsletter-email" type="email" autocomplete="email" placeholder="ornek@eposta.com" required></label><label class="prod-newsletter-consent"><input id="newsletter-consent" type="checkbox" required> <span><a href="legal#kvkk" target="_blank" rel="noopener">KVKK aydınlatma metnini</a> okudum; tanıtım e-postası almak istiyorum.</span></label><span id="newsletter-status" class="prod-newsletter-status" role="status" aria-live="polite"></span><button class="prod-btn" type="submit">Bültene abone ol</button></form></section>' +
    '<footer class="prod-landing-footer"><a class="prod-brand" href="./">' + icon('home', 18) + ' Mahallemiz</a>' +
      '<div class="prod-row"><a href="https://x.com/mahallemiznet" target="_blank" rel="me noopener">X</a><a href="https://www.instagram.com/mahallemiznet/" target="_blank" rel="me noopener">Instagram</a><a href="kurumsal">Kurumsal</a><a href="hakkinda">Hakkımızda</a><a href="destek">Destek</a><a href="iletisim">İletişim</a><a href="guvenlik">Güvenlik</a><a href="durum">Durum</a><a href="belediyeler">Belediyeler</a><a href="mahalleler">Mahalle rehberi</a><a href="#bulten">Bülten</a><a href="basin">Basın</a><a href="#sss">SSS</a><a href="legal#kvkk">KVKK</a><a href="legal#gizlilik">Gizlilik</a><a href="legal#kullanim">Kullanım koşulları</a></div>' +
      '<span>© 2026 Mahallemiz · Tüm hesaplar ve modüller ücretsiz</span></footer>' +
    '<div id="landing-live-popups" class="landing-bubble-layer" aria-hidden="true"></div>' +
    '</div>';

  ['landing-login'].forEach(function (id) {
    var el = document.getElementById(id);
    if (el) el.onclick = function () { showAuth(); };
  });
  ['landing-cta', 'landing-cta-top', 'landing-cta-bottom'].forEach(function (id) {
    var el = document.getElementById(id);
    if (el) el.onclick = function () { showAuth(); };
  });
  document.querySelectorAll('[data-account]').forEach(function (b) {
    b.onclick = function () { startAccount(b.dataset.account); };
  });
  document.querySelectorAll('[data-share]').forEach(function (b) {
    b.onclick = function () { shareLanding(b.dataset.share); };
  });
  var newsletterForm = document.getElementById('newsletter-form');
  if (newsletterForm) newsletterForm.onsubmit = submitNewsletter;
  document.querySelectorAll('a[href="#bulten"]').forEach(function (link) {
    link.onclick = function (e) {
      e.preventDefault();
      var section = document.getElementById('bulten');
      if (!section) return;
      section.scrollIntoView({ behavior: 'smooth', block: 'center' });
      history.replaceState(null, '', '#bulten');
      setTimeout(function () { var input = document.getElementById('newsletter-email'); if (input) input.focus({ preventScroll: true }); }, 420);
    };
  });
  startLandingPopups();
  if (location.hash && location.hash.length > 1) {
    setTimeout(function () {
      var id = decodeURIComponent(location.hash.slice(1));
      var target = document.getElementById(id);
      if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 80);
  }
}

  // ------------------------------------------------------------------
  // Google Identity Services
  // ------------------------------------------------------------------
  var googleScriptPromise = null;
  function loadGoogleScript() {
    if (window.google && window.google.accounts && window.google.accounts.id) return Promise.resolve();
    if (googleScriptPromise) return googleScriptPromise;
    googleScriptPromise = new Promise(function (resolve, reject) {
      var s = document.createElement('script');
      s.src = 'https://accounts.google.com/gsi/client';
      s.async = true;
      s.defer = true;
      s.onload = resolve;
      s.onerror = reject;
      document.head.appendChild(s);
    });
    return googleScriptPromise;
  }
  async function acceptTerms() {
    await api('/rest/v1/rpc/accept_terms', {
      method: 'POST',
      body: JSON.stringify({ p_version: CFG.consentVersion || '2026-12-02' })
    });
    await loadProfile();
  }

  var passkeyLibPromise = null;
  var passkeyLoginClient = null;
  var passkeyLoginReady = false;
  var passkeyAuthOptions = null;
  var passkeyAuthLoading = false;
  var passkeyRegOptions = null;
  var passkeyRegLoading = false;
  var passkeyRegPromise = null;
  var passkeyAuthPromise = null;
  function passkeySupported() {
    return !!(window.PublicKeyCredential && navigator.credentials);
  }
  function loadPasskeyLibrary() {
    if (window.supabase && window.supabase.createClient) return Promise.resolve();
    if (passkeyLibPromise) return passkeyLibPromise;
    passkeyLibPromise = new Promise(function (resolve, reject) {
      var script = document.createElement('script');
      script.src = '/vendor/supabase-passkeys.js?v=1';
      script.async = true;
      script.onload = function () { resolve(); };
      script.onerror = function () { passkeyLibPromise = null; reject(new Error('Passkey modülü yüklenemedi.')); };
      document.head.appendChild(script);
    });
    return passkeyLibPromise;
  }

  function passkeyB64urlToBytes(value) {
    var str = String(value || '').replace(/-/g, '+').replace(/_/g, '/');
    while (str.length % 4) str += '=';
    var bin = atob(str);
    var bytes = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return bytes;
  }
  function passkeyBytesToB64url(buffer) {
    var bytes = new Uint8Array(buffer || new ArrayBuffer(0));
    var bin = '';
    for (var i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  function passkeyCreationOptions(options) {
    if (window.PublicKeyCredential && typeof PublicKeyCredential.parseCreationOptionsFromJSON === 'function') {
      return PublicKeyCredential.parseCreationOptionsFromJSON(options);
    }
    var out = Object.assign({}, options);
    out.challenge = passkeyB64urlToBytes(options.challenge);
    out.user = Object.assign({}, options.user, { id: passkeyB64urlToBytes(options.user.id) });
    out.excludeCredentials = (options.excludeCredentials || []).map(function (c) {
      return Object.assign({}, c, { id: passkeyB64urlToBytes(c.id), type: c.type || 'public-key' });
    });
    return out;
  }
  function passkeyRequestOptions(options) {
    if (window.PublicKeyCredential && typeof PublicKeyCredential.parseRequestOptionsFromJSON === 'function') {
      return PublicKeyCredential.parseRequestOptionsFromJSON(options);
    }
    var out = Object.assign({}, options);
    out.challenge = passkeyB64urlToBytes(options.challenge);
    if (options.allowCredentials && options.allowCredentials.length) {
      out.allowCredentials = options.allowCredentials.map(function (c) {
        return Object.assign({}, c, { id: passkeyB64urlToBytes(c.id), type: c.type || 'public-key' });
      });
    }
    return out;
  }
  function passkeyCredentialJson(credential) {
    if (credential && typeof credential.toJSON === 'function') return credential.toJSON();
    if (!credential) return null;
    var r = credential.response || {};
    var json = { id: credential.id, rawId: passkeyBytesToB64url(credential.rawId), type: credential.type || 'public-key', clientExtensionResults: credential.getClientExtensionResults ? credential.getClientExtensionResults() : {}, response: {} };
    ['clientDataJSON','attestationObject','authenticatorData','signature','userHandle'].forEach(function (k) {
      if (r[k]) json.response[k] = passkeyBytesToB64url(r[k]);
    });
    if (credential.authenticatorAttachment) json.authenticatorAttachment = credential.authenticatorAttachment;
    return json;
  }
  async function preparePasskeyAuthOptions() {
    if (!passkeyLoginClient || passkeyAuthOptions) return;
    if (passkeyAuthPromise) return passkeyAuthPromise;
    passkeyAuthPromise = (async function () {
      passkeyAuthLoading = true;
      try {
        var res = await passkeyLoginClient.auth.passkey.startAuthentication();
        if (res && !res.error && res.data) passkeyAuthOptions = res.data;
      } catch (e) {} finally { passkeyAuthLoading = false; }
    })();
    try { await passkeyAuthPromise; } finally { passkeyAuthPromise = null; }
  }
  async function preparePasskeyRegistrationOptions(client) {
    if (!client || passkeyRegOptions) return;
    if (passkeyRegPromise) return passkeyRegPromise;
    passkeyRegPromise = (async function () {
      passkeyRegLoading = true;
      try {
        var res = await client.auth.passkey.startRegistration();
        if (res && !res.error && res.data) passkeyRegOptions = res.data;
      } catch (e) {} finally { passkeyRegLoading = false; }
    })();
    try { await passkeyRegPromise; } finally { passkeyRegPromise = null; }
  }
  function newPasskeyClient() {
    return window.supabase.createClient(CFG.supabaseUrl, CFG.supabaseKey, {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false, experimental: { passkey: true } }
    });
  }

  async function createPasskeyClient(withSession) {
    await loadPasskeyLibrary();
    var client = newPasskeyClient();
    if (withSession) {
      if (!state.session || !state.session.refresh_token) throw new Error('Giriş oturumu bulunamadı.');
      var set = await client.auth.setSession({ access_token: state.session.access_token, refresh_token: state.session.refresh_token });
      if (set.error) throw set.error;
    }
    return client;
  }

  function passkeyErrorMessage(error) {
    var msg = String((error && (error.message || error.error_description || error.code)) || error || '');
    if (/not allowed|NotAllowed|abort/i.test(msg)) return 'Passkey bulunamadı veya işlem iptal edildi. Bu cihazda kayıtlı passkey yoksa önce giriş yapıp Profil → Güvenlik → Parmak izi bölümünden eklemelisin.';
    if (/passkey_disabled/i.test(msg)) return 'Passkey girişi henüz etkin değil.';
    if (/webauthn_credential_not_found/i.test(msg)) return 'Bu cihazda kayıtlı bir passkey bulunamadı.';
    if (/challenge.*expired/i.test(msg)) return 'Doğrulama süresi doldu; tekrar dene.';
    if (/aal2|assurance/i.test(msg)) return 'Passkey yönetmek için önce iki adımlı doğrulamayı tamamlamalısın.';
    return msg || 'Passkey işlemi tamamlanamadı.';
  }

  async function completePasskeySession(data) {
    saveSession(normalizeSession(data));
    history.replaceState(null, '', location.pathname);
    await loadUser();
    if (!(await ensureDeviceGate())) return;
    if (!(await ensureMfaGate())) return;
    await loadProfile();
    if (isAccountFrozen()) { renderFrozenAccount(); return; }
    if (!state.profile.age_confirmed_at) { renderAgeGate(); return; }
    if (needsConsent()) { renderConsent(); return; }
    if (!state.profile.display_name_set) { renderDisplayName(); return; }
    await routeAfterProfile();
  }

  async function loginWithPasskey() {
    if (!passkeySupported()) { state.authError = 'Bu tarayıcı passkey girişini desteklemiyor.'; renderAuth(); return; }
    if (!passkeyLoginReady || !passkeyLoginClient) { state.authError = 'Parmak izi hazırlanıyor. Bir saniye sonra tekrar dene.'; renderAuth(); return; }
    var btn = document.getElementById('passkey-login');
    if (btn) { btn.disabled = true; btn.textContent = 'Parmak izi bekleniyor…'; }
    try {
      var session = null;
      if (passkeyAuthOptions) {
        var credential = await navigator.credentials.get({ publicKey: passkeyRequestOptions(passkeyAuthOptions.options) });
        if (!credential) throw new Error('Passkey seçilmedi.');
        var verified = await passkeyLoginClient.auth.passkey.verifyAuthentication({ challengeId: passkeyAuthOptions.challenge_id, credential: passkeyCredentialJson(credential) });
        if (verified.error) throw verified.error;
        session = verified.data && verified.data.session;
        passkeyAuthOptions = null;
      } else {
        var result = await passkeyLoginClient.auth.signInWithPasskey();
        if (result.error) throw result.error;
        session = result.data && result.data.session;
      }
      if (!session) throw new Error('Passkey oturumu alınamadı.');
      await completePasskeySession(session);
    } catch (e) {
      passkeyAuthOptions = null;
      preparePasskeyAuthOptions();
      state.authError = passkeyErrorMessage(e);
      renderAuth();
    }
  }

  function initPasskeyLogin() {
    var wrap = document.getElementById('passkey-login-wrap');
    if (!wrap || !passkeySupported()) return;
    wrap.hidden = false;
    var btn = document.getElementById('passkey-login');
    if (!btn) return;
    if (passkeyLoginReady && passkeyLoginClient) {
      btn.disabled = true; btn.textContent = 'Parmak izi hazırlanıyor…';
      preparePasskeyAuthOptions().then(function () {
        var again = document.getElementById('passkey-login');
        if (again) { again.disabled = false; again.innerHTML = icon('fingerprint', 18) + ' Parmak izi / passkey ile giriş yap'; again.onclick = loginWithPasskey; }
      });
      return;
    }
    btn.disabled = true;
    btn.textContent = 'Parmak izi hazırlanıyor…';
    loadPasskeyLibrary().then(function () {
      passkeyLoginClient = newPasskeyClient();
      passkeyLoginReady = true;
      preparePasskeyAuthOptions().then(function () {
        var again = document.getElementById('passkey-login');
        if (again) {
          again.disabled = false;
          again.innerHTML = icon('fingerprint', 18) + ' Parmak izi / passkey ile giriş yap';
          again.onclick = loginWithPasskey;
        }
      });
    }).catch(function () {
      var again = document.getElementById('passkey-login');
      if (again) { again.disabled = true; again.textContent = 'Parmak izi kullanılamıyor'; }
    });
  }

  async function completeGoogleSession(data) {
    saveSession(normalizeSession(data));
    try { history.replaceState(null, '', location.pathname); } catch (e) {}
    // Google popup yanıtından sonra sayfayı temiz URL ile yenile; boş ekranda kalma.
    window.location.replace(location.pathname + (location.search || ''));
  }
  async function routeAfterProfile() {
    if (needsConsent()) { renderConsent(); return; }
    if (!state.profile.active_hood_id) { await openOnboarding(); return; }
    var pending = getPendingAccount();
    if (pending === 'business') {
      state.view = 'businessApply';
      state.businesses.error = '';
      renderApp();
      return;
    }
    if (pending === 'belediye' || pending === 'muhtar') {
      await openInstitutionApply(pending);
      return;
    }
    var joinedInvite = await processPendingGroupInvite();
    if (joinedInvite) {
      await loadGroups();
      state.view = 'groups';
      renderApp();
      startUnreadPolling();
      toast(joinedInvite.approval_required ? 'Katılım isteğin gönderildi. Grup yöneticisinin onayı bekleniyor.' : (joinedInvite.group_name || 'Gruba') + ' katıldın.');
      return;
    }
    state.view = 'feed';
    state.feed.scope = defaultFeedScope();
    await loadFeed();
    await refreshUnreadNotifications();
    renderApp();
    startUnreadPolling();
  }
  window.mhGoogleCredential = async function (response) {
    try {
      if (!response || !response.credential) throw new Error('Google kimlik bilgisi alınamadı.');
      toast('Google hesabı doğrulanıyor…');
      var data = await authFetch('/auth/v1/token?grant_type=id_token', {
        method: 'POST',
        body: JSON.stringify({ provider: 'google', id_token: response.credential })
      });
      await completeGoogleSession(data);
    } catch (err) {
      state.authError = err.message || 'Google ile giriş yapılamadı.';
      renderAuth(state.authError);
    }
  };
  function startGoogleRedirectAuth() {
    var token = state.pendingInviteToken;
    var redirect = 'https://mahallemiz.net/' + (token ? '?grup=' + encodeURIComponent(token) : '');
    var base = CFG.supabaseUrl.replace(/\/$/, '');
    window.location.href = base + '/auth/v1/authorize?provider=google&flow_type=implicit&redirect_to=' + encodeURIComponent(redirect);
  }

  function showGoogleFallback() {
    var slot = document.getElementById('google-btn');
    if (!slot) return;
    var native = document.getElementById('google-native');
    if (native) native.hidden = true;
    var fallback = document.getElementById('google-fallback-btn');
    if (!fallback) {
      slot.insertAdjacentHTML('beforeend', '<button type="button" class="prod-btn prod-google-fallback" id="google-fallback-btn" style="width:100%"><span style="font-weight:800;color:#fff">G</span> Google ile devam et</button>');
      fallback = document.getElementById('google-fallback-btn');
    }
    fallback.hidden = false;
    fallback.onclick = startGoogleRedirectAuth;
  }

  async function initGoogleButton() {
    var slot = document.getElementById('google-btn');
    if (!slot) return;
    slot.innerHTML = '<div class="prod-google-native" id="google-native"><div class="prod-google-loading">Google hazırlanıyor…</div></div>';
    try {
      await loadGoogleScript();
      if (!(window.google && google.accounts && google.accounts.id)) throw new Error('Google istemcisi yüklenemedi.');
      google.accounts.id.initialize({
        client_id: CFG.googleClientId,
        callback: window.mhGoogleCredential,
        auto_select: false,
        cancel_on_tap_outside: true,
        ux_mode: 'popup'
      });
      var native = document.getElementById('google-native');
      if (!native) return;
      native.innerHTML = '';
      google.accounts.id.renderButton(native, {
        type: 'standard',
        theme: 'outline',
        size: 'large',
        text: 'continue_with',
        shape: 'pill',
        width: Math.min(340, Math.max(260, native.clientWidth || 320)),
        locale: 'tr'
      });
      setTimeout(function () {
        if (!native.querySelector('iframe') && !native.querySelector('[role="button"]')) showGoogleFallback();
      }, 1200);
    } catch (e) {
      showGoogleFallback();
    }
  }

  // ------------------------------------------------------------------
  // auth ekranı
  // ------------------------------------------------------------------
  function renderAgeGate() {
    stopLandingPopups();
    APP.innerHTML = '<div class="prod-auth-wrap">' +
      '<div class="prod-auth-brand"><a class="prod-brand" href="./">' + icon('home', 22) + ' Mahallemiz</a>' +
      '<p class="prod-sub">Mahallenin gerçek komşuluk ağı.</p></div>' +
      '<section class="prod-card">' +
        '<span class="prod-kicker">Yaş doğrulaması</span>' +
        '<h2>18 yaş ve üzeri</h2>' +
        '<p class="prod-sub" style="margin-top:-3px">Mahallemiz yalnızca 18 yaşını doldurmuş kullanıcılar içindir. Devam etmek için aşağıdaki onayı vermen gerekiyor.</p>' +
        '<label class="prod-field" style="flex-direction:row;align-items:flex-start;gap:8px;margin-top:14px"><input type="checkbox" id="age-confirm-check" style="margin-top:3px;accent-color:var(--prod-brand)"><span style="font-size:12px;line-height:1.5">18 yaşını doldurduğumu onaylıyorum. <a href="legal" target="_blank" rel="noopener">Kullanım koşulları</a></span></label>' +
        '<p class="prod-error" id="age-confirm-error" style="display:none;margin-top:10px"></p>' +
        '<button class="prod-btn" id="age-confirm-btn" type="button" style="width:100%;margin-top:12px">Devam et</button>' +
        '<p class="prod-auth-help" style="margin-top:12px">18 yaşından küçük olduğu tespit edilen hesaplar kapatılır. Yanlış yaş beyanı hesabın kapatılmasına yol açabilir.</p>' +
      '</section></div>';
    var btn = document.getElementById('age-confirm-btn');
    var check = document.getElementById('age-confirm-check');
    var err = document.getElementById('age-confirm-error');
    if (btn) btn.onclick = async function () {
      if (!check || !check.checked) {
        if (err) { err.textContent = 'Devam etmek için 18 yaş onayını işaretle.'; err.style.display = 'block'; }
        return;
      }
      btn.disabled = true; btn.textContent = 'Kaydediliyor…';
      try {
        await api('/rest/v1/rpc/confirm_age', { method: 'POST', body: JSON.stringify({ p_policy_version: '2026-12-03' }) });
        await boot();
      } catch (e) {
        btn.disabled = false; btn.textContent = 'Devam et';
        if (err) { err.textContent = e.message || 'Yaş onayı kaydedilemedi.'; err.style.display = 'block'; }
      }
    };
  }

  function authErrorMessage(message) {
    var m = String(message || '');
    if (/email rate limit|rate limit exceeded/i.test(m)) return 'Çok fazla giriş bağlantısı istendi. Lütfen birkaç dakika sonra tekrar dene.';
    if (/email address not authorized|not authorized/i.test(m)) return 'Bu e-posta adresine giriş bağlantısı gönderilemiyor. Lütfen destek ile iletişime geç.';
    if (/invalid email/i.test(m)) return 'Geçerli bir e-posta adresi gir.';
    return m;
  }

  function renderAuth(error) {
    stopLandingPopups();
    state.authError = authErrorMessage(error);
    var pending = getPendingAccount();
    var pendingLabel = accountTypeLabel(pending);
    APP.innerHTML =
      '<div class="prod-auth-wrap">' +
        '<div class="prod-auth-brand"><button class="prod-linkbtn" id="auth-back" type="button">← Ana sayfa</button><br><a class="prod-brand" href="./">' + icon('home', 22) + ' Mahallemiz</a>' +
          '<p class="prod-sub">Mahallenin gerçek komşuluk ağı. E-posta ile giriş yap, mahalleni seç, komşularınla buluş.</p></div>' +
        '<section class="prod-card">' +
          '<h2>' + (pending ? 'Önce sakin girişi' : 'Hızlı giriş') + '</h2>' +
          '<p class="prod-sub" style="margin-top:-3px">' + (pending ? pendingLabel + ' hesabı açmak için önce sakin hesabınla giriş yapmalısın. Girişten sonra başvuru formu otomatik açılacak.' : 'Google ile devam et veya e-posta bağlantısıyla giriş yap. Giriş için parola gerekmez. Mahallemiz 18 yaş ve üzeri kullanıcılar içindir.') + '</p>' +
  (pending ? '<p class="prod-account-pending">' + icon('check', 13) + ' Seçilen hesap türü: <b>' + esc(pendingLabel) + '</b></p>' : '') +
          (state.authError ? '<p class="prod-error" style="margin-top:12px">' + esc(state.authError) + '</p>' : '') +
          (state.authMessage ? '<p class="prod-error" style="margin-top:12px;background:#E7F1EA;border-color:#CFE3D6;color:#16694C">' + esc(state.authMessage) + '</p>' : '') +
          '<div class="prod-auth-note"><b>Güvenli giriş bilgisi</b><br>Google ile devam ettiğinizde hesabınızı Google’ın güvenli ekranında seçersiniz. Mahallemiz yalnızca e-posta adresinizi ve doğrulanmış kimliğinizi kullanır; şifrenizi görmez. Kurumsal e-postalarımız yalnızca <b>@mahallemiz.net</b> uzantılı adreslerden gönderilir. Sorularınız için: <a href="mailto:destek@mahallemiz.net">destek@mahallemiz.net</a>.</div>' +
          '<div class="prod-oauth" id="google-wrap"><div id="google-btn"></div></div>' +
          '<div class="prod-passkey-login" id="passkey-login-wrap" hidden><button class="prod-btn ghost passkey-login-btn" id="passkey-login" type="button">' + icon('fingerprint', 18) + ' Parmak izi / passkey ile giriş yap</button><p class="prod-auth-help" style="margin:6px 0 0">Passkey yalnızca daha önce bu hesap için eklediysen çalışır. Eklemediysen normal giriş yapıp <b>Profil → Güvenlik → Parmak izi</b> bölümünden ekleyebilirsin. WhatsApp/Instagram gibi uygulama içi tarayıcılarda çalışmaz; <b>Safari</b> veya <b>Chrome</b> ile aç.</p></div>' +
          '<p class="prod-auth-help" style="margin-top:-4px">Google düğmesi açılmıyorsa aşağıdaki e-posta bağlantısıyla da giriş yapabilirsin.</p>' +
          '<div class="prod-divider"><span>veya e-posta ile</span></div>' +
          '<form id="auth-form" style="margin-top:10px">' +
            '<label class="prod-field"><span>Görünen ad</span><input class="prod-input" id="auth-name" maxlength="40" autocomplete="name" placeholder="Örn. Merve K."></label>' +
            '<label class="prod-field"><span>E-posta</span><input class="prod-input" id="auth-email" type="email" maxlength="120" autocomplete="email" placeholder="ornek@eposta.com" required></label>' +
            '<div class="turnstile-group"><span class="turnstile-label">Güvenlik doğrulaması</span><div id="auth-turnstile" class="auth-turnstile"></div></div>' +
            '<button class="prod-btn" id="auth-send" type="submit" style="width:100%">Giriş bağlantısı gönder</button>' +
          '</form>' +
          '<p class="prod-auth-help">Telefon, adres, konum veya fotoğraf istemiyoruz. Yalnızca e-posta ve mahalle.</p>' +
          '<p class="prod-auth-help" style="margin-top:-2px">Parolanı mı unuttun? <a href="/sifremi-unuttum" style="font-weight:800;color:var(--prod-brand)">Parola sıfırla</a></p>' +
        '<p class="prod-auth-help">Girişten sonra yalnızca gerekliyse <a href="legal#kvkk" target="_blank" rel="noopener">KVKK</a> ve <a href="legal#kullanim" target="_blank" rel="noopener">kullanım koşulları</a> onayı istenir.</p>' +
        '<p class="prod-auth-help" style="margin-top:9px">Hesabına erişemiyor musun? <a href="/hesap-kurtarma" style="font-weight:800;color:var(--prod-brand)">Hesap kurtarma talebi oluştur</a></p>' +
        '</section>' +
      '</div>';
    var back = document.getElementById('auth-back');
    if (back) back.onclick = function () { clearPendingAccount(); showLanding(); };
    document.getElementById('auth-form').addEventListener('submit', async function (e) {
      e.preventDefault();
      if (state.authBusy) return;
      var email = document.getElementById('auth-email').value.trim();
      var name = document.getElementById('auth-name').value.trim();
      if (!email || email.indexOf('@') < 1) { renderAuth('Geçerli bir e-posta yaz.'); return; }
      var turnstileToken = authTurnstileToken();
      if (!turnstileToken) { renderAuth('Güvenlik doğrulaması tamamlanıyor; birkaç saniye sonra tekrar dene.'); return; }
      state.authBusy = true;
      var btn = document.getElementById('auth-send');
      btn.disabled = true; btn.textContent = 'Gönderiliyor…';
      try {
        await sendMagicLink(email, name, turnstileToken);
        renderAuth();
        document.querySelector('.prod-card')?.classList.add('sent');
        state.authMessage = 'Giriş bağlantısı gönderildi. E-postanı kontrol et.';
        renderAuth();
      } catch (err) {
        state.authBusy = false;
        renderAuth(err.message || 'Bağlantı gönderilemedi.');
      }
    });
    initGoogleButton();
    initPasskeyLogin();
    renderAuthTurnstile();
  }

  // ------------------------------------------------------------------
  // KVKK / kullanım koşulları onay ekranı
  // ------------------------------------------------------------------
  function renderConsent() {
    APP.innerHTML =
      '<div class="prod-auth-wrap">' +
        '<div class="prod-auth-brand"><a class="prod-brand" href="./">' + icon('home', 22) + ' Mahallemiz</a>' +
          '<p class="prod-sub">Devam etmeden önce iki metni kabul etmen gerekiyor. Onayın hesabına kaydedilir.</p></div>' +
        '<section class="prod-card">' +
          '<h2>Kullanım koşulları</h2>' +
          '<p class="prod-sub" style="margin-top:-3px">Mahallemiz’i kullanmak için KVKK aydınlatma metnini ve kullanım koşullarını okumalısın.</p>' +
          '<label class="prod-consent prod-consent-page"><input type="checkbox" id="consent-page-check"><span>' +
            '<a href="legal#kvkk" target="_blank" rel="noopener">KVKK aydınlatma metnini</a> ve ' +
            '<a href="legal#kullanim" target="_blank" rel="noopener">kullanım koşullarını</a> okudum; kabul ediyorum.</span></label>' +
          '<button class="prod-btn" id="consent-continue" style="width:100%">Kabul et ve devam et</button>' +
          '<div class="prod-row" style="margin-top:12px"><button class="prod-btn ghost sm" id="consent-signout">Çıkış yap</button></div>' +
          '<p class="prod-note">Metin sürümü: ' + esc(CFG.consentVersion || '2026-12-02') + '</p>' +
        '</section>' +
      '</div>';
    document.getElementById('consent-signout').onclick = signOut;
    document.getElementById('consent-continue').onclick = async function () {
      var cb = document.getElementById('consent-page-check');
      if (!cb || !cb.checked) { toast('Devam etmek için onay kutusunu işaretle.'); return; }
      var btn = document.getElementById('consent-continue');
      btn.disabled = true; btn.textContent = 'Kaydediliyor…';
      try {
        await acceptTerms();
        if (!state.profile.display_name_set) { renderDisplayName(); return; }
        await routeAfterProfile();
      } catch (err) {
        toast(err.message || 'Onay kaydedilemedi.');
        btn.disabled = false; btn.textContent = 'Kabul et ve devam et';
      }
    };
  }

  // ------------------------------------------------------------------
  // görünen ad seçimi (Google dahil)
  // ------------------------------------------------------------------
  function renderDisplayName() {
    APP.innerHTML =
      '<div class="prod-auth-wrap">' +
        '<div class="prod-auth-brand"><a class="prod-brand" href="./">' + icon('home', 22) + ' Mahallemiz</a>' +
          '<p class="prod-sub">Mahallemiz’e hoş geldin. Google hesabındaki adın otomatik kullanılmaz; mahallede görünecek adı sen seçersin.</p></div>' +
        '<section class="prod-card">' +
          '<h2>Mahallede görünecek adın</h2>' +
          '<p class="prod-sub" style="margin-top:-3px">Bu ad komşularına görünür. Gerçek adını kullanmak zorunda değilsin; en az 2 karakter yeterli.</p>' +
          '<form id="name-form" style="margin-top:14px">' +
            '<label class="prod-field"><span>Görünen ad</span><input class="prod-input" id="display-name" maxlength="40" minlength="2" autocomplete="nickname" placeholder="Örn. Merve K." required></label>' +
            '<button class="prod-btn" type="submit" style="width:100%">Adımı kaydet ve devam et</button>' +
          '</form>' +
          '<div class="prod-row" style="margin-top:12px"><button class="prod-btn ghost sm" id="name-signout">Çıkış yap</button></div>' +
        '</section>' +
      '</div>';
    document.getElementById('name-signout').onclick = signOut;
    document.getElementById('name-form').addEventListener('submit', async function (e) {
      e.preventDefault();
      var name = document.getElementById('display-name').value.trim();
      if (name.length < 2) { toast('En az 2 karakterlik bir ad yaz.'); return; }
      var btn = e.target.querySelector('button[type="submit"]');
      btn.disabled = true; btn.textContent = 'Kaydediliyor…';
      try {
        await api('/rest/v1/profiles?id=eq.' + encodeURIComponent(state.session.user_id), {
          method: 'PATCH',
          headers: { Prefer: 'return=representation' },
          body: JSON.stringify({ display_name: name, display_name_set: true })
        });
        state.profile.display_name = name;
        state.profile.display_name_set = true;
        await routeAfterProfile();
      } catch (err) {
        toast(err.message || 'Ad kaydedilemedi.');
        btn.disabled = false; btn.textContent = 'Adımı kaydet ve devam et';
      }
    });
  }

  // ------------------------------------------------------------------
  // onboarding
  // ------------------------------------------------------------------
  async function openOnboarding(mode) {
    state.view = 'onboarding';
    state.onboard.mode = mode || 'home';
    try {
      if (!state.onboard.ils.length) {
        state.onboard.ils = await api('/rest/v1/rpc/hood_ils', { method: 'POST', body: '{}' });
      }
    } catch (e) {
      state.onboard.ils = [];
    }
    renderOnboarding();
    if (state.onboard.il) await loadIlceler(state.onboard.il);
  }

  async function loadIlceler(il) {
    state.onboard.il = il;
    state.onboard.ilce = '';
    state.onboard.results = [];
    try {
      state.onboard.ilceler = await api('/rest/v1/rpc/hood_ilceler', { method: 'POST', body: JSON.stringify({ p_il: il }) });
    } catch (e) { state.onboard.ilceler = []; }
    renderOnboarding();
  }

  async function searchHoods(il, ilce, q) {
    try {
      state.onboard.results = await api('/rest/v1/rpc/hood_search', {
        method: 'POST',
        body: JSON.stringify({ p_il: il, p_ilce: ilce, p_q: q || '' }),
      });
    } catch (e) { state.onboard.results = []; }
    renderOnboarding();
  }

  async function joinHood(id) {
    var mode = state.onboard.mode || 'home';
    try {
      if (mode === 'guest') {
        await api('/rest/v1/rpc/set_guest_hood', { method: 'POST', body: JSON.stringify({ p_hood_id: id }) });
        await loadProfile();
        state.feed.guestMode = true;
        state.view = 'feed';
        await loadFeed();
        renderApp();
        toast('Misafir mahalle seçildi. Burada yalnızca okuyabilirsin.');
        return;
      }
      await api('/rest/v1/rpc/join_hood', { method: 'POST', body: JSON.stringify({ p_hood_id: id }) });
      await loadProfile();
      await claimPendingReferral();
      if (mode === 'change') {
        state.feed.guestMode = false;
        state.view = 'feed';
        await loadFeed();
        renderApp();
        await refreshUnreadNotifications();
        toast('Mahallen değişti. Yeni akışın hazır.');
      } else {
        await routeAfterProfile();
        toast('Mahallene katıldın. Hoş geldin!');
      }
    } catch (e) { toast(e.message || 'Mahalleye katılınamadı.'); }
  }

  function renderOnboarding() {
    var o = state.onboard;
    var mode = o.mode || 'home';
    var obTitle = mode === 'guest' ? 'Misafir mahalle seç' : mode === 'change' ? 'Mahalle değiştir' : 'Mahallenizi seçin';
    var obEyebrow = mode === 'guest' ? 'Misafir görünüm' : mode === 'change' ? 'Mahalle değişikliği' : 'İlk adım';
    var obSub = mode === 'guest'
      ? 'Misafir mahallede yalnızca okuyabilirsin; paylaşım ve yorum yapılamaz. İstediğin zaman sınırsız değiştirebilirsin.'
      : mode === 'change'
        ? 'Mahallen yılda en fazla 2 kez değiştirilebilir. Değişiklikte bildirim alırsın.'
        : 'Mahallemiz Türkiye’nin 81 ilindeki mahalleleri kapsar. Kaydınız mahallenizle eşleşir; adres veya konum istemiyoruz.';
    var obAction = mode === 'guest' ? 'Misafir mahalle yap' : mode === 'change' ? 'Bu mahalleye geç' : 'Katıl';
    APP.innerHTML =
      '<div class="prod-top"><div class="prod-top-in"><a class="prod-brand" href="./">' + icon('home', 22) + ' Mahallemiz</a>' +
        '<div class="prod-top-actions">' + (mode !== 'home' ? '<button class="prod-btn ghost sm" id="ob-cancel" type="button">Vazgeç</button>' : '') + '<button class="prod-btn ghost sm" id="signout">Çıkış</button></div></div></div>' +
      '<main class="prod-main"><div class="prod-onboard">' +
        '<p class="prod-eyebrow">' + esc(obEyebrow) + '</p><h1 class="prod-title">' + esc(obTitle) + '</h1>' +
        '<p class="prod-sub">' + esc(obSub) + '</p>' +
        '<section class="prod-card" style="margin-top:16px">' +
          '<label class="prod-field"><span>İl</span><select class="prod-select" id="ob-il"><option value="">İl seç</option>' +
            o.ils.map(function (x) { return '<option value="' + esc(x) + '"' + (o.il === x ? ' selected' : '') + '>' + esc(x) + '</option>'; }).join('') +
          '</select></label>' +
          '<label class="prod-field"><span>İlçe</span><select class="prod-select" id="ob-ilce"><option value="">İlçe seç</option>' +
            o.ilceler.map(function (x) { return '<option value="' + esc(x) + '"' + (o.ilce === x ? ' selected' : '') + '>' + esc(x) + '</option>'; }).join('') +
          '</select></label>' +
          '<label class="prod-field"><span>Mahalle ara</span><input class="prod-input" id="ob-q" placeholder="Mahalle adı" value="' + esc(o.q) + '"></label>' +
          '<div class="prod-search-results" id="ob-results">' +
            (o.results.length ? o.results.map(function (h) {
              return '<div class="prod-hood-option"><span><b>' + esc(h.name) + '</b><br><small>' + esc(h.ilce) + ' / ' + esc(h.il) + '</small></span>' +
                '<button class="prod-btn sm" data-join="' + h.id + '">' + obAction + '</button></div>';
            }).join('') : '<div class="prod-empty">' + (o.il && o.ilce ? 'Mahalle seçmek için ara.' : 'Önce il ve ilçe seç.') + '</div>') +
          '</div>' +
        '</section>' +
      '</div></main>';
    document.getElementById('signout').onclick = signOut;
    var obCancel = document.getElementById('ob-cancel');
    if (obCancel) obCancel.onclick = function () { state.onboard.mode = 'home'; state.view = 'feed'; renderApp(); };
    document.getElementById('ob-il').onchange = function (e) { if (e.target.value) loadIlceler(e.target.value); };
    document.getElementById('ob-ilce').onchange = function (e) {
      state.onboard.ilce = e.target.value;
      if (state.onboard.il && e.target.value) searchHoods(state.onboard.il, e.target.value, document.getElementById('ob-q').value.trim());
    };
    var qTimer;
    document.getElementById('ob-q').oninput = function (e) {
      clearTimeout(qTimer);
      var val = e.target.value;
      qTimer = setTimeout(function () {
        if (state.onboard.il && state.onboard.ilce) searchHoods(state.onboard.il, state.onboard.ilce, val.trim());
      }, 280);
    };
    document.querySelectorAll('[data-join]').forEach(function (b) {
      b.onclick = function () { b.disabled = true; joinHood(Number(b.dataset.join)); };
    });
  }

  // ------------------------------------------------------------------
  // uygulama kabuğu
  // ------------------------------------------------------------------
  function updateNavBadges() {
    var n = state.notifications.unread || 0;
    document.querySelectorAll('[data-nav-notif-badge]').forEach(function (el) {
      el.textContent = n > 99 ? '99+' : String(n);
      el.style.display = n > 0 ? 'inline-flex' : 'none';
    });
  }

  async function refreshUnreadNotifications() {
    if (!state.session || !state.profile) return;
    try {
      var rows = await api('/rest/v1/notifications?select=id&profile_id=eq.' + encodeURIComponent(state.session.user_id) + '&read_at=is.null&limit=100');
      state.notifications.unread = (rows || []).length;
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

  function defaultFeedScope() {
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
      if (inst.hood_id) {
        inst._feedHood = await hoodInfoById(inst.hood_id);
        if (inst._feedHood) return inst._feedHood;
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
    return '<button type="button" class="prod-shell-hood" id="context-switcher" aria-haspopup="dialog" aria-label="Aktif hesap: ' + esc(a.title) + '. Bağlam değiştir"><span class="prod-shell-hood-ic">' + icon(a.icon, 16) + '</span>' +
      '<div><b>' + esc(a.title) + '</b><small>' + esc(a.subtitle) + '</small></div></button>';
  }
  function mobileActiveAccountCard() {
    var a = activeAccountVisual();
    return '<div class="prod-ctx-active-card"><span class="prod-ctx-active-ic">' + icon(a.icon, 16) + '</span><div class="prod-ctx-active-txt"><b>' + esc(a.title) + '</b><small>' + esc(a.subtitle) + '</small></div><span class="prod-ctx-active-badge">Aktif</span><button type="button" class="prod-ctx-gear" data-ctx-settings="' + esc(currentAccountTargetId()) + '" aria-label="Aktif hesap ayarları" title="Ayarlar">' + icon('gear', 14) + '</button></div>';
  }

  function renderApp() {
    stopLandingPopups();
    var p = state.profile;
    var hood = p && p.active_hood_id ? (state.feed.hoodName || 'Mahalle') : 'Mahalle';
    var isFeed = state.view === 'feed';
    var isBusinessView = state.view === 'businesses' || state.view === 'businessPanel';
    var isEventsView = state.view === 'events';
    var isInstitutionProfile = state.view === 'institutionProfile';
    var shellHasRail = isFeed || isBusinessView || isEventsView || isInstitutionProfile;
    var acctInst = activeInstitutionAccount();
    var acctContexts = institutionContexts();
    APP.innerHTML =
      '<div class="prod-shell' + (shellHasRail ? '' : ' no-rail') + '">' +
        '<aside class="prod-shell-side">' +
          '<a class="prod-brand" href="./">' + icon('home', 22) + ' Mahallemiz</a>' +
          activeAccountCard() +
          '<nav class="prod-shell-nav">' + renderNavGroups() + '</nav>' +
          '<button class="prod-shell-user" id="go-profile">' +
            '<span class="prod-avatar">' + esc(initials(p.display_name)) + '</span>' +
            '<span><b>' + esc(publicName(p.display_name)) + '</b><small>' + esc(hood) + ' · ' + esc(p.user_no || 'sakin') + '</small></span>' +
            (isVerifiedResident() ? verifyBadge('✓') : '') +
          '</button>' +
          '<button type="button" class="prod-install-side" data-pwa-install="1">' + icon('download', 16) + '<span class="prod-install-label">Uygulamayı yükle</span></button>' +
          '<button type="button" class="prod-mobile-wa" id="mobile-wa-btn" aria-label="WhatsApp ile davet et" aria-haspopup="dialog">' + icon('whatsapp', 19) + '</button>' +
          '<button type="button" class="prod-mobile-notif" id="mobile-notif-btn" aria-label="Bildirimler" aria-haspopup="dialog">' + icon('bell', 19) + '<span class="prod-nav-badge" data-nav-notif-badge style="display:none"></span></button>' +
          '<button type="button" class="prod-mobile-menu" id="mobile-menu-btn" aria-label="Hesap menüsü" aria-expanded="false">' +
            '<span class="prod-mobile-menu-lines" aria-hidden="true"><i></i><i></i><i></i></span>' +
            '<span class="prod-mobile-menu-initials">' + esc(initials(p.display_name)) + '</span>' +
          '</button>' +
          '<div class="prod-mobile-menu-pop" id="mobile-menu-pop" hidden>' +
            '<div class="prod-mobile-menu-user"><span class="prod-avatar">' + esc(initials(p.display_name)) + '</span><div><b>' + esc(publicName(p.display_name)) + '</b><small>' + esc(hood) + ' · ' + esc(p.user_no || 'sakin') + '</small></div><span class="prod-mobile-menu-verified">' + (isVerifiedResident() ? verifyBadge('✓') : '') + '</span>' + (currentContextInfo().id === 'home' ? '<button type="button" class="prod-mobile-menu-settings" id="mobile-menu-settings" aria-label="Ayarlar" title="Ayarlar">' + icon('gear', 15) + '</button>' : '') + '</div>' +
            '<div class="prod-mobile-menu-label">Hesap</div>' +
            '<button type="button" class="prod-mobile-menu-item" data-view="profile">' + icon('user', 16) + '<span>Profilim</span></button>' +
            '<button type="button" class="prod-mobile-menu-item" id="mobile-context-switcher">' + icon('refresh', 16) + '<span>Bağlam: ' + esc(currentContextInfo().title) + '</span></button>' +
            '<div class="prod-mobile-menu-label">Keşfet</div>' +
            '<button type="button" class="prod-mobile-menu-item" data-view="events">' + icon('calendar', 16) + '<span>Etkinlikler</span></button>' +
            '<button type="button" class="prod-mobile-menu-item" data-view="mahalle">' + icon('pin', 16) + '<span>Mahallem</span></button>' +
            '<button type="button" class="prod-mobile-menu-item" data-view="groups">' + icon('users', 16) + '<span>Gruplarım</span></button>' +
            '<button type="button" class="prod-mobile-menu-item" data-view="messages">' + icon('message', 16) + '<span>Mesajlar</span></button>' +
            '<button type="button" class="prod-mobile-menu-item prod-mobile-menu-signout" id="mobile-signout">' + icon('out', 16) + '<span>Çıkış yap</span></button>' +
          '</div>' +
        '</aside>' +
        '<main class="prod-shell-main">' + renderView() + '</main>' +
        (shellHasRail ? '<aside class="prod-shell-rail">' + (isBusinessView ? renderBusinessRail() : isInstitutionProfile ? renderInstitutionProfileRail() : renderRail()) + '</aside>' : '') +
      '</div>' +
      mobileNotifPopHtml() +
      mobileWaPopHtml() +
      tabMenuHtml() +
      '<nav class="prod-tabbar" aria-label="Mobil menü">' +
        (hasOnlyResidentAccount()
          ? '<button data-tab-feed="1" class="' + (state.view === 'feed' ? 'on' : '') + '">' + icon('home', 19) + '<span>Akış</span></button>'
          : '<button data-tab-account="1">' + icon('refresh', 19) + '<span>Hesap</span></button>') +
        '<button data-tab-menu="kurumlar" class="' + (state.view === 'kurumlar' || state.view === 'kurumlarDiger' ? 'on' : '') + '">' + icon('bank', 19) + '<span>Kurumlar</span></button>' +
        '<button data-tab-menu="widget" class="' + (state.view === 'widget' ? 'on' : '') + '">' + icon('layers', 19) + '<span>Widget</span></button>' +
        '<button data-tab-menu="businesses" class="' + (state.view.indexOf('business') === 0 ? 'on' : '') + '">' + icon('store', 19) + '<span>İşletmeler</span></button>' +
        '<button data-tab-menu="messages" class="' + (state.view === 'messages' || state.view === 'groupChat' || state.view === 'groups' ? 'on' : '') + '">' + icon('message', 19) + '<span>Mesajlar</span><small class="prod-tabbar-sub">Gruplar</small></button>' +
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
    if (mobileSignout) mobileSignout.onclick = async function () { var ok = await siteConfirm({ title: 'Oturumu kapat?', text: 'Bu cihazdaki oturumun kapatılacak. Yeniden giriş yapman gerekecek.', confirmLabel: 'Çıkış yap', cancelLabel: 'Vazgeç', danger: true }); if (ok) signOut(); };
    bindView();
    bindFeedInteractions();
  }

  function railInviteCard() {
    return '<section class="prod-rail-card prod-rail-invite">' +
      '<div class="prod-rail-invite-top"><span class="prod-rail-invite-ic">' + icon('users', 20) + '</span><div><h3>Mahallene komşu davet et</h3><p>WhatsApp’tan tek dokunuşla paylaş; mahallen büyüsün.</p></div></div>' +
      '<a class="prod-btn sm" href="' + whatsappInviteUrl() + '" target="_blank" rel="noopener">WhatsApp’tan davet et</a></section>';
  }

  function renderRail() {
    if (state.feed.guestMode) {
      return '<section class="prod-rail-card"><h3>Misafir mahalle</h3><p class="prod-rail-sub">' + esc(state.feed.hoodName || 'Mahalle') + '</p><p class="prod-sub" style="margin:0 0 10px">Misafir görünümde yalnızca okuyabilirsin; paylaşım ve yorum yapılamaz.</p><button class="prod-btn ghost sm" id="leave-guest-rail" type="button">Ana mahalleme dön</button></section>' +
        railInviteCard();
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
      railInviteCard() +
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
    if (state.view === 'messages') return renderMessages();
    if (state.view === 'groupChat') return renderGroupChat();
    if (state.view === 'notifications') return renderNotifications();
    if (state.view === 'events') return renderEvents();
    if (state.view === 'admin') return renderAdmin();
    if (state.view === 'profile') return renderProfile();
    return renderFeed();
  }

  function go(view) {
    if (view === 'businessApply' && (activeInstitutionAccount() || currentBusinessAccount())) view = 'businesses';
    state.view = view;
    state.tabMenu = null;
    state.navOpen = navGroupOfView(view);
    if (view === 'feed') { state.feed.scope = defaultFeedScope(); loadFeed().then(renderApp); return; }
    if (view === 'businesses') { loadBusinesses().then(renderApp); return; }
    if (view === 'businessApply') { renderApp(); return; }
    if (view === 'businessPanel') { renderApp(); return; }
    if (view === 'mahalle') { loadMahalle().then(renderApp); return; }
    if (view === 'kurumlar') { loadKurumlar().then(renderApp); return; }
    if (view === 'kurumlarDiger') { loadOtherInstitutions(); return; }
    if (view === 'widget') { loadWidget().then(renderApp); return; }
    if (view === 'groups') { loadGroups().then(renderApp); return; }
    if (view === 'profile') { state.profileMode = 'activity'; loadProfilePosts().then(renderApp); return; }
    if (view === 'notifications') { loadNotifications().then(renderApp); return; }
    if (view === 'events') { loadEvents().then(renderApp); return; }
    if (view === 'messages') { loadMessages().then(renderApp); return; }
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
      '<div class="prod-top"><div class="prod-top-in"><a class="prod-brand" href="./">' + icon('home', 22) + ' Mahallemiz</a>' +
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
    return mapped;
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
    if (scope !== 'mahalle' && scope !== 'ilce' && scope !== 'il') return;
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
    return !g.institution_id && !g.business_id && (!ctx.hoodId || g.hood_id === ctx.hoodId);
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
        state.feed.scope = 'il';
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

  function renderBusinessComposer(biz) {
    if (!biz) return '';
    return '<section class="prod-card prod-compose-card prod-h4-composer" id="biz-composer" data-biz-id="' + esc(biz.id) + '">' +
      '<div class="prod-h4-bar" id="biz-composer-bar" role="button" tabindex="0" aria-expanded="false" aria-label="İşletme adına paylaşım alanını aç">' +
        '<span class="prod-h4-scope-pin">' + icon('store', 14) + '</span>' +
        '<span class="prod-h4-scope-copy"><b>' + esc(biz.name) + ' adına yaz…</b><span class="prod-h4-scope-badge">İşletme</span></span>' +
        '<button type="button" class="prod-h4-send" id="biz-composer-open" aria-label="İşletme adına paylaşım alanını aç">' + icon('send', 13) + '</button>' +
      '</div>' +
      '<div class="prod-h4-expand"><form id="biz-post-form" class="prod-composer">' +
        '<div class="prod-composer-top"><div><span class="prod-badge">İşletme paylaşımı</span> <b>' + esc(biz.name) + '</b></div><span class="prod-muted" style="font-size:11.5px">İşletme adına</span></div>' +
        '<textarea class="prod-textarea" id="biz-post-body" maxlength="5000" rows="3" placeholder="İşletmen adına bir paylaşım yaz…"></textarea>' +
        '<p class="prod-note">Bu paylaşım ' + esc(biz.name) + ' işletmesi adına yayınlanır.</p>' +
        '<div class="prod-row"><button class="prod-btn" id="biz-post-send" type="submit">' + icon('send', 14) + ' Paylaş</button></div>' +
      '</form></div></section>';
  }
  function renderInstitutionComposer(inst) {
    if (!inst) return '';
    var isMuni = inst.kind === 'belediye';
    var maxScope = institutionAlertMaxScope(inst);
    var scopeSelect;
    if (!isMuni) {
      scopeSelect = '<div class="prod-inst-scope-note">' + icon('pin', 14) + ' Resmî uyarı bandı yalnızca kendi mahallesinde görünür.</div>';
    } else if (maxScope === 'il') {
      scopeSelect = '<div class="prod-inst-scope"><label class="prod-field"><span>Uyarı bandı kapsamı</span><select class="prod-select" id="inst-announce-scope"><option value="il" selected>Tüm il geneli</option><option value="ilce">Birden fazla ilçe seç</option><option value="ilce_tum">Kendi ilçemdeki tüm mahalleler</option><option value="mahalle">Birden fazla mahalle seç</option></select></label></div>' +
        '<div class="prod-inst-targets" id="inst-target-panel" hidden><div class="prod-target-head"><span id="inst-target-title">Mahalleler</span><button class="prod-linkbtn" type="button" id="inst-target-all">Tümünü seç</button></div><div class="prod-target-list" id="inst-hood-list"><span class="prod-muted">Mahalleler yükleniyor…</span></div><div class="prod-target-list" id="inst-district-list" hidden><span class="prod-muted">İlçeler yükleniyor…</span></div></div>';
    } else {
      scopeSelect = '<div class="prod-inst-scope"><label class="prod-field"><span>Uyarı bandı kapsamı</span><select class="prod-select" id="inst-announce-scope"><option value="ilce_tum" selected>' + esc(institutionAlertIlce(inst)) + ' ilçesindeki tüm mahalleler</option><option value="mahalle">' + esc(institutionAlertIlce(inst)) + ' içinde mahalle seç</option></select></label></div>' +
        '<div class="prod-inst-targets" id="inst-target-panel" hidden><div class="prod-target-head"><span id="inst-target-title">Mahalleler</span><button class="prod-linkbtn" type="button" id="inst-target-all">Tümünü seç</button></div><div class="prod-target-list" id="inst-hood-list"><span class="prod-muted">Mahalleler yükleniyor…</span></div><div class="prod-target-list" id="inst-district-list" hidden></div></div>';
    }
    var alertOption = isMuni
      ? '<label class="prod-alert-check"><input type="checkbox" id="inst-official-alert"> <span>Resmî uyarı bandında göster</span></label>' +
        '<div class="prod-alert-fields" id="inst-alert-fields" hidden><label class="prod-field"><span>Uyarı seviyesi</span><select class="prod-select" id="inst-alert-level"><option value="info">Bilgilendirme</option><option value="warning">Dikkat</option><option value="critical">Acil</option></select></label><label class="prod-field"><span>Geçerlilik bitişi <small>(isteğe bağlı)</small></span><input class="prod-input" type="datetime-local" id="inst-alert-until"></label>' + scopeSelect + '<p class="prod-note" id="inst-announce-target-note">Uyarı bandı seçilen kapsamda görünür.</p></div>'
      : '';
    return '<section class="prod-card prod-compose-card prod-h4-composer" id="inst-composer">' +
      '<div class="prod-h4-bar" id="inst-composer-bar" role="button" tabindex="0" aria-expanded="false" aria-label="Kurum adına paylaşım alanını aç">' +
        '<span class="prod-h4-scope-pin">' + icon(isMuni ? 'bank' : 'pin', 14) + '</span>' +
        '<span class="prod-h4-scope-copy"><b>' + esc(inst.name) + ' adına yaz…</b><span class="prod-h4-scope-badge">İl geneli</span></span>' +
        '<button type="button" class="prod-h4-send" id="inst-composer-open" aria-label="Kurum adına paylaşım alanını aç">' + icon('send', 13) + '</button>' +
      '</div>' +
      '<div class="prod-h4-expand"><form id="inst-announce-form" class="prod-composer">' +
        '<div class="prod-composer-top"><div><span class="prod-badge">Resmî duyuru</span> <b>' + esc(inst.name) + '</b></div><span class="prod-muted" style="font-size:11.5px">İl geneli yayın</span></div>' +
        '<textarea class="prod-textarea" id="inst-announce-body" maxlength="5000" rows="3" placeholder="Mahalle sakinlerine resmî duyurunu yaz…"></textarea>' +
        '<p class="prod-note">Duyuru ' + esc(inst.il) + ' il genelindeki tüm mahalle duvarlarında yayınlanır.</p>' +
        alertOption +
        '<div class="prod-row"><button class="prod-btn" id="inst-announce-send" type="submit">' + icon('send', 14) + ' Paylaş</button></div>' +
      '</form></div></section>';
  }

  async function loadInstTargetOptions(inst) {
    if (!inst || inst.kind !== 'belediye') return;
    var hoodList = document.getElementById('inst-hood-list');
    var distList = document.getElementById('inst-district-list');
    if (!hoodList || !distList) return;
    var maxScope = institutionAlertMaxScope(inst);
    try {
      var url = '/rest/v1/hoods?select=id,name,ilce&status=eq.active&il=eq.' + encodeURIComponent(inst.il) + '&order=name.asc&limit=500';
      if (maxScope === 'ilce') url += '&ilce=eq.' + encodeURIComponent(institutionAlertIlce(inst));
      var rows = await api(url);
      if (!rows || !rows.length) { hoodList.innerHTML = '<span class="prod-muted">Uygun mahalle bulunamadı.</span>'; distList.innerHTML = hoodList.innerHTML; return; }
      hoodList.innerHTML = rows.map(function (h) {
        return '<label class="prod-target-chip"><input type="checkbox" data-inst-hood value="' + h.id + '"><span><b>' + esc(h.name) + '</b><small>' + esc(h.ilce || institutionAlertIlce(inst) || '') + '</small></span></label>';
      }).join('');
      var districts = [];
      rows.forEach(function (h) { if (h.ilce && districts.indexOf(h.ilce) < 0) districts.push(h.ilce); });
      districts.sort(function (a, b) { return a.localeCompare(b, 'tr'); });
      distList.innerHTML = districts.map(function (d) {
        return '<label class="prod-target-chip"><input type="checkbox" data-inst-district value="' + esc(d) + '"><span><b>' + esc(d) + '</b><small>İlçedeki tüm mahalleler</small></span></label>';
      }).join('');
    } catch (e) { hoodList.innerHTML = '<span class="prod-muted">Mahalleler yüklenemedi.</span>'; }
  }

  function syncInstAnnounceScope() {
    var scopeEl = document.getElementById('inst-announce-scope');
    var inst = myAnnouncementInstitution();
    var panel = document.getElementById('inst-target-panel');
    var hoodList = document.getElementById('inst-hood-list');
    var distList = document.getElementById('inst-district-list');
    var title = document.getElementById('inst-target-title');
    var note = document.getElementById('inst-announce-target-note');
    if (!inst) return;
    if (!scopeEl) {
      if (panel) panel.hidden = true;
      if (note) note.textContent = 'Uyarı bandı yalnızca ' + esc(institutionAlertIlce(inst) || inst.il) + ' mahallesinde görünür.';
      return;
    }
    var scope = scopeEl.value;
    var needsList = scope === 'mahalle' || scope === 'ilce';
    if (panel) panel.hidden = !needsList;
    if (hoodList) hoodList.hidden = scope !== 'mahalle';
    if (distList) distList.hidden = scope !== 'ilce';
    if (title) title.textContent = scope === 'ilce' ? 'İlçeler' : 'Mahalleler';
    if (note) {
      var area = scope === 'il' ? inst.il : scope === 'ilce_tum' ? (inst.il + ' / ' + (institutionAlertIlce(inst) || 'ilçe')) : '';
      note.textContent = scope === 'mahalle' ? 'Seçtiğin mahallelerde resmî uyarı bandı görünür; duyuru yine il geneline gider.'
        : scope === 'ilce' ? 'Seçtiğin ilçelerdeki tüm mahallelerde resmî uyarı bandı görünür; duyuru yine il geneline gider.'
        : 'Resmî uyarı bandı ' + area + ' kapsamında görünür; duyuru yine il geneline gider.';
    }
  }

  function whatsappInviteUrl() {
    var code = state.profile && state.profile.user_no ? state.profile.user_no : '';
    var url = location.origin + '/?ref=' + encodeURIComponent(code);
    var text = 'Mahallemiz’e katıl, mahallendeki komşularla buluş: ' + url;
    return 'https://wa.me/?text=' + encodeURIComponent(text);
  }
  function whatsappMemberNumberUrl() {
    var no = state.profile && state.profile.user_no ? state.profile.user_no : '';
    var text = 'Mahallemiz üye numaram: ' + no + ' · mahallemiz.net';
    return 'https://wa.me/?text=' + encodeURIComponent(text);
  }

  function whatsappInviteCard() {
    return '<section class="prod-invite-banner">' +
      '<span class="prod-invite-banner-ic">' + icon('users', 20) + '</span>' +
      '<div class="prod-invite-banner-txt"><b>Mahallene komşu davet et</b><span>WhatsApp’tan tek dokunuşla paylaş; mahallen büyüsün.</span></div>' +
      '<a class="prod-btn" href="' + whatsappInviteUrl() + '" target="_blank" rel="noopener">WhatsApp’tan davet et</a>' +
      '</section>';
  }

  function pollOptionRowHtml(value) {
    return '<div class="prod-poll-option-row"><span class="prod-poll-option-no">1</span><input class="prod-input" data-poll-opt maxlength="80" value="' + esc(value || '') + '" placeholder="Seçenek">' +
      '<span class="prod-poll-option-tools"><button type="button" class="prod-poll-tool" data-poll-up="1" title="Yukarı taşı" aria-label="Seçeneği yukarı taşı">↑</button><button type="button" class="prod-poll-tool" data-poll-down="1" title="Aşağı taşı" aria-label="Seçeneği aşağı taşı">↓</button><button type="button" class="prod-poll-tool prod-poll-tool--remove" data-poll-remove="1" title="Seçeneği kaldır" aria-label="Seçeneği kaldır">×</button></span></div>';
  }

  function renderFeed() {
    var f = state.feed;
    var scope = f.scope || 'mahalle';
    var guestMode = !!f.guestMode;
    var activeInst = activeInstitutionAccount();
    var activeBiz = currentBusinessAccount();
    var instCanPublish = !!(activeInst && (activeInst.member_role === 'sahip' || activeInst.can_publish));
    var scopeTitles = { mahalle: 'Mahalle akışı', ilce: 'İlçe akışı', il: 'İl akışı' };
    var scopeSub = guestMode
      ? 'Misafir mahalledesin. Yalnızca okuyabilirsin; paylaşım ve yorum yapılamaz.'
      : '';
    if (guestMode && scope === 'mahalle') scopeTitles.mahalle = 'Misafir mahalle akışı';
    var filterHood = f.hoodName || 'Mahalle';
    var filterIlce = f.hoodIlce || 'İlçe';
    var filterIl = f.hoodIl || 'İl';
    var feedFilter = '<section class="prod-feed-filter" aria-label="Akış konumu filtresi">' +
      '<div class="prod-feed-filter-head"><b>Akış konumu</b><span class="prod-feed-filter-badge">Filtre</span></div>' +
      '<div class="prod-feed-filter-crumbs"><span class="prod-filter-crumb' + (scope === 'il' ? ' on' : '') + '">' + esc(filterIl) + '</span>' + icon('chevron-right', 11) + '<span class="prod-filter-crumb' + (scope === 'ilce' ? ' on' : '') + '">' + esc(filterIlce) + '</span>' + icon('chevron-right', 11) + '<span class="prod-filter-crumb' + (scope === 'mahalle' ? ' on' : '') + '">' + esc(filterHood) + '</span></div>' +
      '<div class="prod-feed-filter-tabs">' +
        '<button type="button" class="prod-feed-filter-tab' + (scope === 'mahalle' ? ' on' : '') + '" data-feed-scope="mahalle"><b>Mahallem</b><small>' + esc(filterHood) + '</small></button>' +
        '<button type="button" class="prod-feed-filter-tab' + (scope === 'ilce' ? ' on' : '') + '" data-feed-scope="ilce"><b>İlçem</b><small>' + esc(filterIlce) + '</small></button>' +
        '<button type="button" class="prod-feed-filter-tab' + (scope === 'il' ? ' on' : '') + '" data-feed-scope="il"><b>İlim</b><small>' + esc(filterIl) + '</small></button>' +
      '</div>' +
      '<p class="prod-feed-filter-hint">' + icon('info', 12) + '<span>Buradaki seçim <b>yalnızca görünen akışı</b> filtreler; paylaşım kapsamını değiştirmez.</span></p>' +
    '</section>';
    var header = '<div class="prod-page-h"><div>' +
      '<p class="prod-eyebrow">' + esc(scope === 'mahalle' ? (f.hoodName || 'Mahallen') : (scope === 'il' ? (f.hoodIl || 'İl') : (f.hoodIlce || 'İlçe'))) + ' · kapsam</p>' +
      '<h1 class="prod-title">' + scopeTitles[scope] + '</h1>' +
      (scopeSub ? '<p class="prod-sub">' + scopeSub + '</p>' : '') + '</div></div>';
    var activeAlerts = scope === 'mahalle' ? (f.posts || []).filter(function (p) {
      return p.official_alert && (!p.alert_until || new Date(p.alert_until).getTime() > Date.now());
    }).slice(0, 2) : [];
    var alertBanner = activeAlerts.length ? '<div class="prod-alert-stack">' + activeAlerts.map(function (a) {
      var inst = a.institution ? (Array.isArray(a.institution) ? a.institution[0] : a.institution) : null;
      var level = a.alert_level === 'critical' ? 'critical' : a.alert_level === 'warning' ? 'warning' : 'info';
      var canManageAlert = !!(inst && activeInst && instCanPublish && inst.id === activeInst.id);
      var alertActions = canManageAlert
        ? '<span class="prod-alert-actions"><button type="button" class="prod-alert-action" data-alert-edit="' + esc(a.id) + '">Düzenle</button><button type="button" class="prod-alert-action prod-alert-action--danger" data-alert-remove="' + esc(a.id) + '">Sil</button></span>'
        : '';
      return '<article class="prod-alert prod-alert--' + level + '"><span class="prod-alert-ic">' + icon('shield', 18) + '</span><div class="prod-alert-body"><div class="prod-alert-top"><b>Resmî uyarı</b><span>' + esc(inst ? inst.name : 'Yetkili kurum') + '</span><time>' + esc(timeAgo(a.created_at)) + '</time>' + alertActions + '</div><button type="button" class="prod-alert-text" data-alert-expand="' + esc(a.id) + '" aria-expanded="false"><span class="prod-alert-line">' + esc(String(a.body || '')) + '</span><span class="prod-alert-chevron" aria-hidden="true">⌄</span></button></div></article>';
    }).join('') + '</div>' : '';
    var instComposer = !guestMode && activeInst && instCanPublish ? renderInstitutionComposer(activeInst) : '';
    var bizComposer = !guestMode && activeBiz ? renderBusinessComposer(activeBiz) : '';
    var accountBanner = '';
    var noInstPublish = activeInst && !instCanPublish
      ? '<section class="prod-card prod-inst-no-publish"><b>Bu kurumda paylaşım yetkin yok.</b><p>Kurum adına paylaşım yapmak için kurum sahibinden paylaşım yetkisi isteyebilirsin.</p><div class="prod-row"><button class="prod-btn ghost sm" type="button" data-inst-open="' + activeInst.id + '">Kurum bilgileri</button><button class="prod-btn ghost sm" type="button" data-account-switcher="1">Bağlam değiştir</button></div></section>'
      : '';
    var q = String(f.search || '').toLocaleLowerCase('tr-TR').trim();
    var visiblePosts = (f.posts || []).filter(function (p) {
      if (!q) return true;
      var inst = p.institution ? (Array.isArray(p.institution) ? p.institution[0] : p.institution) : null;
      var hay = [p.body, p.author_display, inst && inst.name, p.event_place].filter(Boolean).join(' ').toLocaleLowerCase('tr-TR');
      return hay.indexOf(q) >= 0;
    });
    visiblePosts = visiblePosts.filter(function (p) { return !state.blockedIds || !state.blockedIds[p.author_id]; });
    if (f.sort === 'trending') visiblePosts = visiblePosts.slice().sort(function (a, b) { return (Number(b.comment_count) || 0) - (Number(a.comment_count) || 0); });
    var feedTools = (f.posts && f.posts.length) ? '<div class="prod-feed-tools" role="search">' +
      '<form class="prod-feed-search" id="feed-search-form">' +
        '<span class="prod-feed-search-icon" aria-hidden="true">' + icon('search', 16) + '</span>' +
        '<input id="feed-search" maxlength="80" placeholder="Paylaşım, kişi veya yer ara" aria-label="Akışta ara" value="' + esc(f.search || '') + '">' +
        (f.search ? '<button class="prod-feed-search-clear" id="feed-clear" type="button" aria-label="Aramayı temizle">' + icon('x', 14) + '</button>' : '') +
      '</form>' +
      '</div>' : '';
    var passkeyNudge = state.view === 'feed' && shouldShowPasskeyNudge() ? renderPasskeyNudge() : '';
    return header + accountBanner + alertBanner + passkeyNudge + '<div class="prod-feed-swipe-clip" id="feed-swipe-clip"><div id="feed-anim-panel">' + instComposer + bizComposer +
      (guestMode
        ? '<section class="prod-card"><div class="prod-empty"><b>Misafir mahalledesin</b>Bu mahallede yalnızca okuyabilirsin; paylaşım ve yorum yapılamaz. Ana mahallene dönerek paylaşım yapabilirsin.</div></section>'
        : activeInst
        ? noInstPublish
        : activeBiz
        ? ''
        : canWriteFeed()
        ? '<section class="prod-card prod-compose-card prod-h4-composer" id="post-composer">' +
            '<div class="prod-h4-bar" id="post-composer-bar" role="button" tabindex="0" aria-expanded="false" aria-label="Paylaşım alanını aç">' +
              '<span class="prod-h4-scope-pin">' + icon('pin', 14) + '</span>' +
              '<span class="prod-h4-scope-copy"><b>' + esc(filterHood) + ' mahallesine yaz…</b><span class="prod-h4-scope-badge">İl geneli</span></span>' +
              '<span class="prod-h4-quick">' +
                [['sohbet','Sohbet','message'],['duyuru','Duyuru','bell'],['etkinlik','Etkinlik','calendar']].map(function (q) {
                  return '<button type="button" class="prod-h4-quick-btn' + (q[0] === 'sohbet' ? ' on' : '') + '" data-post-quick-cat="' + q[0] + '" title="' + q[1] + '" aria-label="' + q[1] + '">' + icon(q[2], 13) + '</button>';
                }).join('') +
              '</span>' +
              '<button type="button" class="prod-h4-send" id="post-composer-open" aria-label="Paylaşım alanını aç">' + icon('send', 13) + '</button>' +
            '</div>' +
            '<div class="prod-h4-expand"><form id="post-form" class="prod-composer">' +
            '<div class="prod-composer-top"><div class="prod-cat-pills" id="post-cat-pills">' +
              [['sohbet','Sohbet'],['duyuru','Duyuru'],['etkinlik','Etkinlik'],['yardim','Yardım'],['kayip','Kayıp'],['anket','Anket']].map(function (c, i) {
                return '<button type="button" class="prod-cat-pill' + (i === 0 ? ' on' : '') + '" data-post-cat="' + c[0] + '">' + c[1] + '</button>';
              }).join('') +
            '</div></div>' +
            '<input type="hidden" id="post-cat" value="sohbet">' +
            '<textarea class="prod-textarea" id="post-body" maxlength="5000" rows="3" placeholder="Ne paylaşmak istersin?"></textarea>' +
            '<p class="prod-note" style="margin:7px 0 0">Paylaşımın il genelinde görünür. Mahalle ve ilçe sekmeleri yalnızca görünümü daraltır.</p>' +
            '<div class="prod-event-fields" id="event-fields" style="display:none">' +
              '<label class="prod-field"><span>Tarih</span><input class="prod-input" type="date" id="post-event-date"></label>' +
              '<label class="prod-field"><span>Saat</span><input class="prod-input" type="time" id="post-event-time"></label>' +
              '<label class="prod-field" style="grid-column:1/-1"><span>Yer</span><input class="prod-input" id="post-event-place" maxlength="120" placeholder="Örn. Mahalle parkı, kahve önü"></label>' +
            '</div>' +
            '<div class="prod-poll-fields" id="poll-fields" style="display:none">' +
              '<div class="prod-poll-builder-head"><span>Anket seçenekleri</span><small id="poll-option-count">2 / 12</small></div>' +
              '<div class="prod-poll-option-list" id="poll-option-list">' + pollOptionRowHtml('') + pollOptionRowHtml('') + '</div>' +
              '<button class="prod-poll-add" type="button" id="poll-add-option">+ Seçenek ekle</button>' +
              '<p class="prod-poll-builder-hint">2–12 seçenek · sıralamayı yukarı/aşağı düğmeleriyle değiştir</p>' +
              '<div class="prod-poll-mode"><span>Cevap biçimi</span><div class="prod-poll-mode-btns"><button class="on" type="button" data-poll-mode="single">Tek seçim</button><button type="button" data-poll-mode="multiple">Çok seçim</button></div></div>' +
              '<input type="hidden" id="poll-multiple" value="0">' +
              '<label class="prod-field" style="grid-column:1/-1"><span>Anket bitişi <small>(isteğe bağlı)</small></span><input class="prod-input" type="datetime-local" id="poll-ends-at"></label>' +
            '</div>' +
            '<div class="prod-row"><button class="prod-btn" id="post-send" type="submit">' + icon('send', 14) + ' Paylaş</button></div>' +
          '</form></div></section>'
        : (instComposer ? '' : '<section class="prod-card"><div class="prod-empty"><b>Onaylı sakin olmadan akışa yazamazsın</b>Mahalle gündemini okuyabilirsin; gönderi ve yorum için onaylı sakin olmalısın.<br><button class="prod-btn sm" style="margin-top:10px" data-open-verification="1">Onaylı sakin ol</button></div></section>')) +
      (f.error ? '<p class="prod-error">' + esc(f.error) + '</p>' : '') +
      feedFilter +
      feedTools +
      '<div class="prod-feed-list" id="feed-swipe-area">' +
        (f.loading ? '<section class="prod-card"><div class="prod-empty">Yükleniyor…</div></section>' :
          visiblePosts.length ? visiblePosts.map(function (p) {
            return '<section class="prod-card prod-feed-card">' + renderPost(p) + '</section>';
          }).join('') :
          '<section class="prod-card"><div class="prod-empty"><b>' + (q ? 'Eşleşen paylaşım yok' : 'Henüz paylaşım yok') + '</b>' + (q ? 'Arama kelimeni değiştirip tekrar dene.' : 'İlk paylaşımı sen yap; bir merhaba yeter.') + '</div></section>') +
      '</div>' +
      (!f.loading && f.posts && f.posts.length
        ? '<div class="prod-feed-more">' +
          (f.loadMoreError ? '<p class="prod-feed-more-error">' + esc(f.loadMoreError) + '</p>' : '') +
          (f.hasMore
            ? '<button class="prod-btn ghost sm" id="feed-load-more" type="button">' + (f.loadingMore ? 'Yükleniyor…' : 'Daha fazla yükle') + '</button><p class="prod-feed-more-note">Aşağı kaydırdıkça daha eski gönderiler yüklenir.</p>'
            : '<p class="prod-feed-end">Akışın sonuna geldin.</p>') +
          '</div>'
        : '') +
      '</div></div>';
  }

  function two(n) { return String(n).padStart(2, '0'); }
  function dateInputValue(iso) {
    if (!iso) return '';
    var d = new Date(iso);
    if (isNaN(d.getTime())) return '';
    return d.getFullYear() + '-' + two(d.getMonth() + 1) + '-' + two(d.getDate());
  }
  function timeInputValue(iso) {
    if (!iso) return '';
    var d = new Date(iso);
    if (isNaN(d.getTime())) return '';
    return two(d.getHours()) + ':' + two(d.getMinutes());
  }
  function renderEditPost(p) {
    var cats = [['sohbet','Sohbet'],['duyuru','Duyuru'],['etkinlik','Etkinlik'],['yardim','Yardım'],['kayip','Kayıp'],['anket','Anket']];
    var category = p.category || 'sohbet';
    return '<article class="prod-post"><div class="prod-post-h"><span class="prod-avatar">' + esc(initials(p.author_display)) + '</span>' +
      '<div class="prod-post-b"><b>' + esc(publicName(p.author_display || 'Komşu')) + ' <span class="prod-badge">Düzenleniyor</span></b>' +
      '<small>' + esc(postTimeLabel(p.created_at)) + '</small></div></div>' +
      '<form class="prod-edit-post" data-edit-form="' + p.id + '">' +
        '<div class="prod-cat-pills">' + cats.map(function (c) {
          return '<button type="button" class="prod-cat-pill' + (c[0] === category ? ' on' : '') + '" data-edit-cat="' + c[0] + '">' + c[1] + '</button>';
        }).join('') + '</div>' +
        '<input type="hidden" id="edit-cat" value="' + esc(category) + '">' +
        '<textarea class="prod-textarea" id="edit-body" maxlength="5000" rows="3">' + esc(p.body) + '</textarea>' +
        '<div class="prod-event-fields" id="edit-event-fields" style="display:' + (category === 'etkinlik' ? 'grid' : 'none') + '">' +
          '<label class="prod-field"><span>Tarih</span><input class="prod-input" type="date" id="edit-event-date" value="' + dateInputValue(p.event_at) + '"></label>' +
          '<label class="prod-field"><span>Saat</span><input class="prod-input" type="time" id="edit-event-time" value="' + timeInputValue(p.event_at) + '"></label>' +
          '<label class="prod-field" style="grid-column:1/-1"><span>Yer</span><input class="prod-input" id="edit-event-place" maxlength="120" value="' + esc(p.event_place || '') + '"></label>' +
        '</div>' +
        '<div class="prod-row"><button class="prod-btn sm" type="submit">Kaydet</button><button class="prod-btn ghost sm" type="button" data-edit-cancel="1">Vazgeç</button></div>' +
      '</form></article>';
  }

  function renderCommentRow(c, postId, replies, isReply) {
    var own = c.author_id === state.session.user_id;
    var accountComment = !!(c.institution_id || c.business_id);
    var name = accountComment ? (c.author_display || 'Kurum') : publicName(c.author_display || 'Komşu');
    var accountBadge = c.institution_id ? verifyBadge('✓ Kurum', 'Kurum hesabı') : c.business_id ? verifyBadge('✓ İşletme', 'İşletme hesabı') : '';
    var commentTime = timeAgo(c.created_at);
    var fullTime = c.created_at ? new Date(c.created_at).toLocaleString('tr-TR') : '';
    var actions = '';
    if (own) {
      actions += '<button class="prod-comment-action" type="button" data-edit-comment="' + c.id + '">Düzenle</button>';
      actions += '<button class="prod-comment-action prod-comment-action--danger" type="button" data-delete-comment="' + c.id + '">Sil</button>';
    }
    if (!isReply && canWriteHere()) actions += '<button class="prod-comment-action" type="button" data-reply-comment="' + c.id + '">Yanıtla</button>';
    if (!isReply && c.author_id !== state.session.user_id) actions += '<button class="prod-comment-action" type="button" data-report-comment="' + c.id + '">Şikâyet</button>';
    var html = '<div class="prod-comment' + (isReply ? ' prod-comment--reply' : '') + '" data-comment-row="' + c.id + '">' +
      '<span class="prod-comment-avatar" aria-hidden="true">' + esc(initials(name)) + '</span>' +
      '<div class="prod-comment-main">' +
        '<div class="prod-comment-top"><span class="prod-comment-author">' + esc(name) + '</span>' + (accountComment ? accountBadge : (c.author_verified ? verifyBadge('✓', 'Onaylı sakin') : '')) +
          '<time class="prod-comment-time" title="' + esc(fullTime) + '" datetime="' + esc(c.created_at || '') + '">' + esc(commentTime) + '</time></div>' +
        '<div class="prod-comment-body">' + esc(c.body) + '</div>' +
        (actions ? '<div class="prod-comment-actions">' + actions + '</div>' : '') +
      '</div></div>';
    if (replies && replies.length) {
      html += '<div class="prod-comment-replies">' + replies.map(function (r) { return renderCommentRow(r, postId, [], true); }).join('') + '</div>';
    }
    if (!isReply && canWriteHere()) {
      html += '<form class="prod-comment-reply-form" data-rform="' + c.id + '" style="display:none"><span class="prod-comment-avatar prod-comment-avatar--sm" aria-hidden="true">' + esc(initials((accountCommentIdentity() ? accountCommentIdentity().name : state.profile.display_name) || 'Ben')) + '</span><input class="prod-input" data-rinput="' + c.id + '" maxlength="2000" placeholder="Yanıt yaz…"><button class="prod-btn sm" type="submit">Gönder</button></form>';
    }
    return html;
  }

  function renderPollBlock(p) {
    if (!p.poll_options) return '';
    var options = Array.isArray(p.poll_options) ? p.poll_options : [];
    if (!options.length) return '';
    var counts = Array.isArray(p.poll_counts) ? p.poll_counts.map(function (x) { return Number(x) || 0; }) : options.map(function () { return 0; });
    var total = counts.reduce(function (a, b) { return a + b; }, 0);
    var multiple = !!p.poll_multiple;
    var myVotes = Array.isArray(p.poll_my_votes) ? p.poll_my_votes.map(Number) : (p.poll_my_vote == null ? [] : [Number(p.poll_my_vote)]);
    var ended = p.poll_ends_at && new Date(p.poll_ends_at).getTime() <= Date.now();
    var endLabel = ended ? 'Anket sona erdi' : p.poll_ends_at ? 'Bitiş: ' + new Date(p.poll_ends_at).toLocaleString('tr-TR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : 'Anket açık';
    var foot = ended
      ? 'Oylama kapandı.'
      : multiple
        ? (myVotes.length ? myVotes.length + ' seçenek işaretledin. Değiştirmek için seçeneklere dokun.' : 'Birden fazla seçenek işaretleyebilirsin.')
        : (myVotes.length ? 'Oyun kaydedildi. Değiştirmek için başka seçeneğe dokun.' : 'Bir seçenek seçerek oy ver.');
    return '<div class="prod-poll' + (multiple ? ' prod-poll--multiple' : '') + '" data-poll-post="' + esc(p.id) + '"><div class="prod-poll-head"><span>' + icon('layers', 14) + ' Mahalle anketi' + (multiple ? ' · Çok seçim' : '') + '</span><small>' + total + ' oy · ' + esc(endLabel) + '</small></div><div class="prod-poll-options">' +
      options.map(function (label, i) {
        var pct = total ? Math.round((counts[i] || 0) / total * 100) : 0;
        var mine = myVotes.indexOf(i) > -1;
        return '<button type="button" class="prod-poll-option' + (mine ? ' mine' : '') + (ended ? ' ended' : '') + '" data-poll-vote="' + esc(p.id) + '" data-poll-option="' + i + '" aria-pressed="' + (mine ? 'true' : 'false') + '"' + (ended ? ' disabled' : '') + '><span class="prod-poll-bar" style="width:' + pct + '%"></span><span class="prod-poll-label">' + esc(label) + '</span><span class="prod-poll-pct">' + (mine ? icon('check', 12) + ' ' : '') + pct + '%</span></button>';
      }).join('') + '</div><div class="prod-poll-foot">' + esc(foot) + '</div></div>';
  }

  function renderRsvpBlock(p) {
    if (p.category !== 'etkinlik' || !p.event_at) return '';
    var going = Number(p.rsvp_going) || 0;
    var interested = Number(p.rsvp_interested) || 0;
    var mine = p.rsvp_my_status || '';
    return '<div class="prod-rsvp" data-rsvp-post="' + esc(p.id) + '"><span class="prod-rsvp-title">' + icon('users', 14) + ' Etkinliğe katılım</span><div class="prod-rsvp-actions">' +
      '<button type="button" class="prod-rsvp-btn' + (mine === 'going' ? ' on' : '') + '" data-rsvp-status="going">Katılıyorum <b>' + going + '</b></button>' +
      '<button type="button" class="prod-rsvp-btn' + (mine === 'interested' ? ' on' : '') + '" data-rsvp-status="interested">İlgileniyorum <b>' + interested + '</b></button>' +
      '</div></div>';
  }

  function renderPost(p) {
    if (state.feed.editId === p.id) return renderEditPost(p);
    var comments = state.feed.comments[p.id];
    if (comments && state.blockedIds) comments = comments.filter(function (c) { return !state.blockedIds[c.author_id]; });
    var commentCount = Number(p.comment_count) || (comments ? comments.length : 0);
    var inst = p.institution ? (Array.isArray(p.institution) ? p.institution[0] : p.institution) : null;
    var biz = p.business ? (Array.isArray(p.business) ? p.business[0] : p.business) : null;
    var myInst = myAnnouncementInstitution();
    var canManageInstPost = !!(inst && myInst && myInst.id === inst.id && !p.official_alert);
    var myBiz = currentBusinessAccount();
    var canManageBizPost = !!(biz && myBiz && myBiz.id === biz.id);
    var authorName = inst ? inst.name : biz ? biz.name : publicName(p.author_display || 'Komşu');
    var authorNameHtml = inst ? '<button class="prod-post-inst-link" type="button" data-inst-open="' + inst.id + '">' + esc(inst.name) + '</button>' : esc(authorName);
    var authorBadge = inst ? ' ' + verifyBadge('✓ Resmî', 'Onaylı kurum') : biz ? ' ' + verifyBadge('✓ Onaylı işletme', 'Onaylı işletme') : (p.author_verified ? ' ' + verifyBadge('✓ Onaylı', 'Onaylı sakin') : '');
    var authorAvatar = inst ? instAvatar(inst) : biz ? bizAvatar(biz) : esc(initials(p.author_display));
    var metaPrefix = inst ? ((inst.kind === 'belediye' ? 'Belediye' : 'Muhtarlık') + ' · ') : biz ? 'İşletme · ' : '';
    var category = p.category || 'sohbet';
    var categoryLabels = { sohbet: 'Sohbet', duyuru: 'Duyuru', etkinlik: 'Etkinlik', yardim: 'Yardım', kayip: 'Kayıp', anket: 'Anket', soru: 'Soru' };
    var categoryLabel = categoryLabels[category] || category;
    var postFullTime = p.created_at ? new Date(p.created_at).toLocaleString('tr-TR') : '';
    return '<article class="prod-post" data-post-id="' + p.id + '"><div class="prod-post-head"><span class="prod-post-avatar">' + authorAvatar + '</span>' +
      '<div class="prod-post-ident"><div class="prod-post-author-line"><span class="prod-post-author">' + authorNameHtml + '</span>' + authorBadge + '</div>' +
      '<div class="prod-post-meta"><span class="prod-post-cat prod-post-cat--' + esc(category) + '">' + esc(categoryLabel) + '</span>' +
      '<time class="prod-post-time" title="' + esc(postFullTime) + '" datetime="' + esc(p.created_at || '') + '">' + esc(postTimeLabel(p.created_at)) + '</time>' +
      (p.edited_at ? '<span class="prod-post-edited" title="' + esc(new Date(p.edited_at).toLocaleString('tr-TR')) + '">· düzenlenmiştir</span>' : '') + '</div></div></div>' +
      '<div class="prod-post-body">' + esc(p.body) + '</div>' +
    (p.category === 'etkinlik' && (p.event_at || p.event_place) ? '<div class="prod-event-meta">' +
      (p.event_at ? icon('calendar', 14) + ' ' + esc(new Date(p.event_at).toLocaleDateString('tr-TR', { weekday: 'short', day: 'numeric', month: 'short' })) + ' · ' + esc(new Date(p.event_at).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })) : '') +
      (p.event_place ? (p.event_at ? ' · ' : '') + icon('pin', 14) + ' ' + esc(p.event_place) : '') +
    '</div>' : '') +
      (p.poll_options ? renderPollBlock(p) : '') +
      (p.category === 'etkinlik' && p.event_at ? renderRsvpBlock(p) : '') +
      '<div class="prod-post-actions"><button class="prod-post-action prod-post-action--comments" data-comments="' + p.id + '">' + icon('message', 14) + '<span>Yorumlar</span>' + (commentCount > 0 ? '<b class="prod-post-action-count">' + commentCount + '</b>' : '') + '</button>' +
        '<button class="prod-post-action" data-report="' + p.id + '">' + icon('flag', 13) + '<span>Şikâyet</span></button>' +
        (!inst && !biz && p.author_id !== state.session.user_id ? '<button class="prod-post-action" data-block-user="' + p.author_id + '">' + icon('x', 13) + '<span>Engelle</span></button>' : '') +
        (!inst && !biz && !p.poll_options && !state.feed.guestMode && p.author_id === state.session.user_id ? '<button class="prod-post-action" data-edit-post="' + p.id + '">' + icon('edit', 13) + '<span>Düzenle</span></button>' : '') +
        (!inst && !biz && !state.feed.guestMode && p.author_id === state.session.user_id ? '<button class="prod-post-action prod-post-action--danger" data-delete-post="' + p.id + '">' + icon('trash', 13) + '<span>Sil</span></button>' : '') +
        (canManageInstPost ? '<button class="prod-post-action" data-inst-post-edit="' + p.id + '">' + icon('edit', 13) + '<span>Düzenle</span></button><button class="prod-post-action prod-post-action--danger" data-inst-post-delete="' + p.id + '">' + icon('trash', 13) + '<span>Sil</span></button>' : '') +
        (canManageBizPost ? '<button class="prod-post-action" data-biz-post-edit="' + p.id + '">' + icon('edit', 13) + '<span>Düzenle</span></button><button class="prod-post-action prod-post-action--danger" data-biz-post-delete="' + p.id + '">' + icon('trash', 13) + '<span>Sil</span></button>' : '') + '</div>' +
      (comments !== undefined ? '<div class="prod-comments">' +
        '<div class="prod-comments-head"><span class="prod-comments-title">Yorumlar</span><span class="prod-comments-count">' + commentCount + '</span></div>' +
        (comments.length ? (function () {
          var roots = comments.filter(function (c) { return !c.parent_comment_id; });
          var byParent = {};
          comments.forEach(function (c) {
            if (c.parent_comment_id) {
              if (!byParent[c.parent_comment_id]) byParent[c.parent_comment_id] = [];
              byParent[c.parent_comment_id].push(c);
            }
          });
          return roots.map(function (c) { return renderCommentRow(c, p.id, byParent[c.id] || []); }).join('');
        })() : '<div class="prod-comments-empty">Henüz yorum yok. İlk yorumu sen yaz.</div>') +
        (canWriteHere()
          ? '<form class="prod-comment-composer" data-cform="' + p.id + '"><span class="prod-comment-avatar prod-comment-avatar--sm" aria-hidden="true">' + esc(initials((accountCommentIdentity() ? accountCommentIdentity().name : state.profile.display_name) || 'Ben')) + '</span><input class="prod-input" data-cinput="' + p.id + '" maxlength="2000" placeholder="' + esc(accountCommentIdentity() ? accountCommentIdentity().name + ' adına yorum yaz…' : 'Bir yorum yaz…') + '"><button class="prod-btn sm" type="submit">Gönder</button></form>'
          : '<div class="prod-comment-locked">Yorum yapmak için onaylı sakin olmalısın. <button class="prod-linkbtn" data-open-verification="1">Başvur</button></div>') +
        '</div>' : '') + '</article>';
  }

  async function loadComments(postId) {
    try {
      var rows = await api('/rest/v1/comments?select=id,body,author_id,author_display,author_verified,created_at,parent_comment_id,institution_id,business_id&post_id=eq.' + encodeURIComponent(postId) + '&status=eq.published&order=created_at.asc&limit=50');
      state.feed.comments[postId] = rows || [];
      var sourcePost = (state.feed.posts || []).filter(function (x) { return x.id === postId; })[0];
      if (sourcePost) sourcePost.comment_count = (rows || []).length;
    } catch (e) { state.feed.comments[postId] = []; }
    renderApp();
  }

  async function saveEditedPost(id) {
    var body = document.getElementById('edit-body').value.trim();
    if (!body) { toast('Gönderi boş olamaz.'); return; }
    var category = document.getElementById('edit-cat').value;
    var eventAt = null;
    var eventPlace = null;
    if (category === 'etkinlik') {
      var d = document.getElementById('edit-event-date').value;
      var t = document.getElementById('edit-event-time').value;
      var place = document.getElementById('edit-event-place').value.trim();
      if (!d || !t) { toast('Etkinlik için tarih ve saat seç.'); return; }
      if (!place) { toast('Etkinlik için bir yer yaz.'); return; }
      var parsed = new Date(d + 'T' + t);
      if (isNaN(parsed.getTime())) { toast('Geçerli bir tarih ve saat seç.'); return; }
      eventAt = parsed.toISOString();
      eventPlace = place;
    }
    try {
      await api('/rest/v1/posts?id=eq.' + encodeURIComponent(id), {
        method: 'PATCH',
        headers: { Prefer: 'return=minimal' },
        body: JSON.stringify({ body: body, category: category, event_at: eventAt, event_place: eventPlace })
      });
      state.feed.editId = null;
      await loadFeed();
      renderApp();
      toast('Gönderin güncellendi.');
    } catch (e) {
      toast(e.message || 'Gönderi güncellenemedi.');
    }
  }

  var pollVoteQueues = {};
  var pollVoteBusy = {};
  async function processPollVoteQueue(postId) {
    if (pollVoteBusy[postId]) return;
    var queue = pollVoteQueues[postId] || [];
    if (!queue.length) return;
    pollVoteBusy[postId] = true;
    try {
      while (queue.length) {
        var optionIndex = queue.shift();
        try {
          var res = await api('/rest/v1/rpc/vote_post_poll', { method: 'POST', body: JSON.stringify({ p_post_id: postId, p_option_index: optionIndex }) });
          updatePostState(postId, { poll_counts: res.counts, poll_my_vote: res.my_vote, poll_my_votes: Array.isArray(res.my_votes) ? res.my_votes : (res.my_vote == null ? [] : [Number(res.my_vote)]) });
          renderApp();
        } catch (ex) {
          toast(ex.message || 'Oy kaydedilemedi.');
        }
      }
    } finally {
      pollVoteBusy[postId] = false;
      if ((pollVoteQueues[postId] || []).length) processPollVoteQueue(postId);
    }
  }

  function alertLocalInputValue(iso) {
    if (!iso) return '';
    var d = new Date(iso);
    if (isNaN(d.getTime())) return '';
    var local = new Date(d.getTime() - d.getTimezoneOffset() * 60000);
    return local.toISOString().slice(0, 16);
  }
  function findFeedPost(postId) {
    return (state.feed.posts || []).filter(function (p) { return String(p.id) === String(postId); })[0] || null;
  }
  function openAlertEditor(postId) {
    var post = findFeedPost(postId);
    var inst = activeInstitutionAccount();
    if (!post || !inst || !post.official_alert) return;
    var wrap = document.createElement('div');
    wrap.className = 'prod-modal-backdrop alert-edit-backdrop';
    wrap.innerHTML = '<section class="prod-modal alert-edit-modal" role="dialog" aria-modal="true" aria-labelledby="alert-edit-title"><p class="prod-eyebrow">Resmî uyarı</p><h2 id="alert-edit-title">Uyarı bandını düzenle</h2><p class="prod-sub">Bu değişiklik tüm mahallelerdeki uyarı bandına yansır; duyuru yayınlanmaya devam eder.</p><label class="prod-field"><span>Uyarı metni</span><textarea class="prod-textarea" id="alert-edit-body" maxlength="5000" rows="4">' + esc(post.body || '') + '</textarea></label><div class="prod-row alert-edit-row"><label class="prod-field"><span>Seviye</span><select class="prod-select" id="alert-edit-level"><option value="info">Bilgilendirme</option><option value="warning">Dikkat</option><option value="critical">Acil</option></select></label><label class="prod-field"><span>Geçerlilik bitişi <small>(isteğe bağlı)</small></span><input class="prod-input" type="datetime-local" id="alert-edit-until" value="' + esc(alertLocalInputValue(post.alert_until)) + '"></label></div><div class="prod-row alert-edit-actions"><button class="prod-btn" type="button" id="alert-edit-save">Kaydet</button><button class="prod-btn ghost" type="button" id="alert-edit-cancel">Vazgeç</button></div></section>';
    document.body.appendChild(wrap);
    var levelEl = document.getElementById('alert-edit-level');
    if (levelEl) levelEl.value = post.alert_level || 'info';
    var close = function () { wrap.remove(); document.removeEventListener('keydown', onKey); };
    var onKey = function (e) { if (e.key === 'Escape') close(); };
    document.addEventListener('keydown', onKey);
    wrap.addEventListener('click', function (e) { if (e.target === wrap) close(); });
    document.getElementById('alert-edit-cancel').onclick = close;
    document.getElementById('alert-edit-save').onclick = async function () {
      var bodyEl = document.getElementById('alert-edit-body');
      var body = bodyEl ? bodyEl.value.trim() : '';
      if (body.length < 2) { toast('Uyarı metni çok kısa.'); return; }
      var untilEl = document.getElementById('alert-edit-until');
      var until = null;
      if (untilEl && untilEl.value) { var d = new Date(untilEl.value); if (!isNaN(d.getTime())) until = d.toISOString(); }
      var save = this;
      save.disabled = true;
      try {
        await api('/rest/v1/rpc/update_institution_alert', { method: 'POST', body: JSON.stringify({ p_post_id: post.id, p_body: body, p_alert_level: levelEl ? levelEl.value : 'info', p_alert_until: until }) });
        close();
        await loadFeed();
        renderApp();
        toast('Resmî uyarı güncellendi.');
      } catch (e) {
        toast(e.message || 'Uyarı güncellenemedi.');
        save.disabled = false;
      }
    };
  }
  async function removeAlertBand(postId) {
    var post = findFeedPost(postId);
    if (!post) return;
    var sure = await siteConfirm({ title: 'Resmî uyarıyı sil?', text: 'Uyarı bandı tüm mahallelerden kaldırılacak. Duyuru paylaşımı akışta kalmaya devam eder.', confirmLabel: 'Uyarıyı sil', cancelLabel: 'Vazgeç', danger: true });
    if (!sure) return;
    try {
      await api('/rest/v1/rpc/delete_institution_alert', { method: 'POST', body: JSON.stringify({ p_post_id: post.id }) });
      await loadFeed();
      renderApp();
      toast('Resmî uyarı bandı kaldırıldı.');
    } catch (e) {
      toast(e.message || 'Uyarı silinemedi.');
    }
  }
  function openInstitutionPostEditor(postId) {
    var post = findFeedPost(postId);
    var inst = myAnnouncementInstitution();
    if (!post || !inst || !post.institution_id || post.institution_id !== inst.id) return;
    var wrap = document.createElement('div');
    wrap.className = 'prod-modal-backdrop alert-edit-backdrop';
    wrap.innerHTML = '<section class="prod-modal alert-edit-modal" role="dialog" aria-modal="true" aria-labelledby="inst-post-edit-title"><p class="prod-eyebrow">Kurum paylaşımı</p><h2 id="inst-post-edit-title">Paylaşımı düzenle</h2><p class="prod-sub">Bu değişiklik duyurunun tüm mahalle kopyalarına yansır.</p><label class="prod-field"><span>Paylaşım metni</span><textarea class="prod-textarea" id="inst-post-edit-body" maxlength="5000" rows="4">' + esc(post.body || '') + '</textarea></label><div class="prod-row alert-edit-actions"><button class="prod-btn" type="button" id="inst-post-edit-save">Kaydet</button><button class="prod-btn ghost" type="button" id="inst-post-edit-cancel">Vazgeç</button></div></section>';
    document.body.appendChild(wrap);
    var close = function () { wrap.remove(); document.removeEventListener('keydown', onKey); };
    var onKey = function (e) { if (e.key === 'Escape') close(); };
    document.addEventListener('keydown', onKey);
    wrap.addEventListener('click', function (e) { if (e.target === wrap) close(); });
    document.getElementById('inst-post-edit-cancel').onclick = close;
    document.getElementById('inst-post-edit-save').onclick = async function () {
      var bodyEl = document.getElementById('inst-post-edit-body');
      var body = bodyEl ? bodyEl.value.trim() : '';
      if (body.length < 2) { toast('Paylaşım metni çok kısa.'); return; }
      var save = this;
      save.disabled = true;
      try {
        await api('/rest/v1/rpc/update_institution_post', { method: 'POST', body: JSON.stringify({ p_post_id: post.id, p_body: body }) });
        close();
        await loadFeed();
        renderApp();
        toast('Kurum paylaşımı güncellendi.');
      } catch (e) {
        toast(e.message || 'Kurum paylaşımı güncellenemedi.');
        save.disabled = false;
      }
    };
  }
  async function deleteInstitutionPost(postId) {
    var post = findFeedPost(postId);
    if (!post) return;
    var sure = await siteConfirm({ title: 'Kurum paylaşımını sil?', text: 'Paylaşım tüm mahallelerden kaldırılacak. Silinme kaydı kurum yönetim listesinde görünecek.', confirmLabel: 'Paylaşımı sil', cancelLabel: 'Vazgeç', danger: true });
    if (!sure) return;
    try {
      await api('/rest/v1/rpc/delete_institution_post', { method: 'POST', body: JSON.stringify({ p_post_id: post.id }) });
      await loadFeed();
      renderApp();
      toast('Kurum paylaşımı silindi.');
    } catch (e) {
      toast(e.message || 'Kurum paylaşımı silinemedi.');
    }
  }
  function openBusinessPostEditor(postId) {
    var post = findFeedPost(postId);
    var biz = currentBusinessAccount();
    if (!post || !biz || !post.business_id || post.business_id !== biz.id) return;
    var wrap = document.createElement('div');
    wrap.className = 'prod-modal-backdrop alert-edit-backdrop';
    wrap.innerHTML = '<section class="prod-modal alert-edit-modal" role="dialog" aria-modal="true" aria-labelledby="biz-post-edit-title"><p class="prod-eyebrow">İşletme paylaşımı</p><h2 id="biz-post-edit-title">Paylaşımı düzenle</h2><p class="prod-sub">Bu paylaşım işletme adına görünür.</p><label class="prod-field"><span>Paylaşım metni</span><textarea class="prod-textarea" id="biz-post-edit-body" maxlength="5000" rows="4">' + esc(post.body || '') + '</textarea></label><div class="prod-row alert-edit-actions"><button class="prod-btn" type="button" id="biz-post-edit-save">Kaydet</button><button class="prod-btn ghost" type="button" id="biz-post-edit-cancel">Vazgeç</button></div></section>';
    document.body.appendChild(wrap);
    var close = function () { wrap.remove(); document.removeEventListener('keydown', onKey); };
    var onKey = function (e) { if (e.key === 'Escape') close(); };
    document.addEventListener('keydown', onKey);
    wrap.addEventListener('click', function (e) { if (e.target === wrap) close(); });
    document.getElementById('biz-post-edit-cancel').onclick = close;
    document.getElementById('biz-post-edit-save').onclick = async function () {
      var bodyEl = document.getElementById('biz-post-edit-body');
      var body = bodyEl ? bodyEl.value.trim() : '';
      if (body.length < 2) { toast('Paylaşım metni çok kısa.'); return; }
      var save = this;
      save.disabled = true;
      try {
        await api('/rest/v1/rpc/update_business_post', { method: 'POST', body: JSON.stringify({ p_post_id: post.id, p_body: body }) });
        close();
        await loadFeed();
        renderApp();
        toast('İşletme paylaşımı güncellendi.');
      } catch (e) {
        toast(e.message || 'İşletme paylaşımı güncellenemedi.');
        save.disabled = false;
      }
    };
  }
  async function deleteBusinessPost(postId) {
    var post = findFeedPost(postId);
    if (!post) return;
    var sure = await siteConfirm({ title: 'İşletme paylaşımını sil?', text: 'Paylaşım işletme akışından kaldırılacak.', confirmLabel: 'Paylaşımı sil', cancelLabel: 'Vazgeç', danger: true });
    if (!sure) return;
    try {
      await api('/rest/v1/rpc/delete_business_post', { method: 'POST', body: JSON.stringify({ p_post_id: post.id }) });
      await loadFeed();
      renderApp();
      toast('İşletme paylaşımı silindi.');
    } catch (e) {
      toast(e.message || 'İşletme paylaşımı silinemedi.');
    }
  }
  function bindFeedInteractions() {
    document.querySelectorAll('[data-biz-post-edit]').forEach(function (b) {
      b.onclick = function (e) { e.preventDefault(); openBusinessPostEditor(b.dataset.bizPostEdit); };
    });
    document.querySelectorAll('[data-biz-post-delete]').forEach(function (b) {
      b.onclick = function (e) { e.preventDefault(); deleteBusinessPost(b.dataset.bizPostDelete); };
    });
    document.querySelectorAll('[data-inst-post-edit]').forEach(function (b) {
      b.onclick = function (e) { e.preventDefault(); openInstitutionPostEditor(b.dataset.instPostEdit); };
    });
    document.querySelectorAll('[data-inst-post-delete]').forEach(function (b) {
      b.onclick = function (e) { e.preventDefault(); deleteInstitutionPost(b.dataset.instPostDelete); };
    });
    document.querySelectorAll('[data-alert-expand]').forEach(function (b) {
      b.onclick = function (e) {
        e.preventDefault();
        e.stopPropagation();
        var alert = b.closest('.prod-alert');
        if (!alert) return;
        var open = alert.classList.toggle('is-expanded');
        b.setAttribute('aria-expanded', open ? 'true' : 'false');
      };
    });
    document.querySelectorAll('[data-alert-edit]').forEach(function (b) {
      b.onclick = function (e) { e.preventDefault(); openAlertEditor(b.dataset.alertEdit); };
    });
    document.querySelectorAll('[data-alert-remove]').forEach(function (b) {
      b.onclick = function (e) { e.preventDefault(); removeAlertBand(b.dataset.alertRemove); };
    });
    document.querySelectorAll('[data-poll-vote]').forEach(function (b) {
      if (b.__mhBound) return;
      b.__mhBound = true;
      b.addEventListener('click', async function (e) {
        e.preventDefault(); e.stopPropagation();
        if (state.feed.guestMode) { toast('Misafir mahallede oy veremezsin.'); return; }
        var pollPostId = b.dataset.pollVote;
        var pollOption = Number(b.dataset.pollOption);
        if (!pollVoteQueues[pollPostId]) pollVoteQueues[pollPostId] = [];
        pollVoteQueues[pollPostId].push(pollOption);
        processPollVoteQueue(pollPostId);
      });
    });
    document.querySelectorAll('[data-rsvp-status]').forEach(function (b) {
      if (b.__mhBound) return;
      b.__mhBound = true;
      b.addEventListener('click', async function (e) {
        e.preventDefault(); e.stopPropagation();
        if (state.feed.guestMode) { toast('Misafir mahallede katılım bildiremezsin.'); return; }
        var box = b.closest('[data-rsvp-post]');
        var rsvpId = box ? box.dataset.rsvpPost : '';
        if (!rsvpId) return;
        var status = b.dataset.rsvpStatus;
        var current = [state.feed.posts || [], state.events.items || []].reduce(function (found, list) { return found || list.filter(function (p) { return p.id === rsvpId; })[0]; }, null);
        if (current && current.rsvp_my_status === status) status = 'none';
        try {
          var r = await api('/rest/v1/rpc/set_post_rsvp', { method: 'POST', body: JSON.stringify({ p_post_id: rsvpId, p_status: status }) });
          updatePostState(rsvpId, { rsvp_going: r.going, rsvp_interested: r.interested, rsvp_my_status: r.my_status });
          renderApp();
        } catch (ex) { toast(ex.message || 'Katılım kaydedilemedi.'); }
      });
    });
  }

  function bindView() {
    var pageContextSwitcher = document.getElementById('business-context-switcher');
    if (pageContextSwitcher) pageContextSwitcher.onclick = function () { openContextSwitcher(pageContextSwitcher); };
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
    if (state.view === 'messages') { bindMessages(); return; }
    if (state.view === 'notifications') { bindNotifications(); return; }
    if (state.view === 'groupChat') { bindGroupChat(); return; }
    if (state.view === 'admin') { bindAdmin(); return; }
    if (state.view !== 'feed') return;
    var feedContextBtn = document.getElementById('feed-context-switcher');
    if (feedContextBtn) feedContextBtn.onclick = function () { openContextSwitcher(feedContextBtn); };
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
    if (bizPostForm) bizPostForm.onsubmit = async function (e) {
      e.preventDefault();
      var bodyEl = document.getElementById('biz-post-body');
      var body = bodyEl ? bodyEl.value.trim() : '';
      if (body.length < 2) { toast('Paylaşım metni çok kısa.'); return; }
      if (!(await ensureWriteAccess('Paylaşım yapmak için'))) return;
      var sendBtn = document.getElementById('biz-post-send');
      if (sendBtn) { sendBtn.disabled = true; sendBtn.textContent = 'Paylaşılıyor…'; }
      try {
        await api('/rest/v1/rpc/create_business_post', { method: 'POST', body: JSON.stringify({ p_business_id: bizComposer ? bizComposer.dataset.bizId : '', p_body: body, p_category: 'duyuru' }) });
        if (bodyEl) bodyEl.value = '';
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
  async function loadBusinesses() {
    state.businesses.loading = true;
    state.businesses.error = '';
    try {
      var hood = state.profile.active_hood_id;
      var uid = state.session.user_id;
      state.businesses.rows = await api('/rest/v1/businesses?select=id,name,kind,address_public,avatar_url,verified&hood_id=eq.' + encodeURIComponent(hood) + '&status=eq.active&order=name');
      var rowList = state.businesses.rows || [];
      if (rowList.length) {
        try {
          var ids = rowList.map(function (x) { return x.id; }).join(',');
          var sites = await api('/rest/v1/business_sites?select=business_id,slug&published=eq.true&business_id=in.(' + encodeURIComponent(ids) + ')');
          var siteMap = {};
          (sites || []).forEach(function (x) { siteMap[x.business_id] = x.slug; });
          rowList.forEach(function (x) { x.site_slug = siteMap[x.id] || ''; });
        } catch (e) {}
      }
      try {
        var own = await api('/rest/v1/business_members?select=business_id,role,status,business:businesses(id,name,kind,address_public,avatar_url,status,verified,review_note,applied_at)&profile_id=eq.' + encodeURIComponent(uid) + '&status=eq.active&order=created_at.desc');
        var ownedRows = own || [];
        var activeInst = activeInstitutionAccount();
        var activeBiz = currentBusinessAccount();
        if (activeInst) ownedRows = [];
        else if (activeBiz) ownedRows = ownedRows.filter(function (x) { return x.business && x.business.id === activeBiz.id; });
        state.businesses.owned = ownedRows;
      } catch (e) {
        state.businesses.owned = [];
        state.businesses.error = e.message;
      }
    } catch (e) {
      state.businesses.error = e.message || 'İşletmeler yüklenemedi.';
    } finally {
      state.businesses.loading = false;
    }
  }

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
    return current + ownedSection + '<section class="prod-rail-card"><h3>Bağlam notu</h3><p class="prod-sub" style="margin:0">İşletme bağlamında yalnızca bu işletme için yetkilerin görünür. Diğer bağlamlara geçmek için yukarıdaki düğmeyi kullan.</p></section>';
  }

  function renderBusinesses() {
    var b = state.businesses;
    var owned = b.owned || [];
    var canApplyBusiness = !activeInstitutionAccount() && !currentBusinessAccount();
    var pending = owned.filter(function (x) { return x.business && x.business.status === 'pending'; });
    var activeOwned = owned.filter(function (x) { return x.business && x.business.status === 'active'; });
    return '<div class="prod-grid"><div class="prod-stack">' +
      '<div class="prod-page-h"><div><p class="prod-eyebrow">' + esc(state.feed.hoodName || 'Mahallen') + '</p><h1 class="prod-title">İşletmeler</h1>' +
        '<p class="prod-sub">' + (canApplyBusiness ? 'Mahallendeki gerçek işletmeler. İşletme açmak için önce sakin hesabınla giriş yapmalı; vergi levhanı yükleyerek başvurmalısın.' : 'Mahallendeki gerçek işletmeler.') + '</p></div>' + contextTriggerHtml(true, 'business-context-switcher') + '</div>' +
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
      '<section class="prod-card"><h2>Mahalle işletmeleri</h2>' +
        (b.error ? '<p class="prod-error">' + esc(b.error) + '</p>' : '') +
        (b.loading ? '<div class="prod-empty">Yükleniyor…</div>' :
          b.rows.length ? b.rows.map(function (x) {
            var inner = '<span class="prod-biz-ic">' + bizAvatar(x) + '</span>' +
              '<div class="prod-biz-b"><b>' + esc(x.name) + (x.verified ? ' ' + verifyBadge('✓ Onaylı işletme', 'Onaylı işletme') : '') + '</b><small>' + esc(x.kind) + (x.address_public ? ' · ' + esc(x.address_public) : '') + '</small></div>' +
              (x.site_slug ? '<span class="prod-biz-open">Siteyi aç ↗</span>' : '');
            return x.site_slug
              ? '<a class="prod-biz prod-biz-link" href="https://' + esc(x.site_slug) + '.mahallemiz.net/" target="_blank" rel="noopener">' + inner + '</a>'
              : '<div class="prod-biz">' + inner + '</div>';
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
      '<button class="prod-linkbtn" data-biz-back="1">← İşletmelere dön</button>' +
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

  async function loadBusinessPanel(id) {
    state.businesses.panelLoading = true;
    state.businesses.panelError = '';
    try {
      var b = await api('/rest/v1/businesses?select=id,name,kind,address_public,avatar_url,status,verified,review_note,applied_at&id=eq.' + encodeURIComponent(id));
      if (!b || !b.length) throw new Error('İşletme bulunamadı.');
      var mods = await api('/rest/v1/modules?select=id,name,description,status&order=name');
      var active = await api('/rest/v1/business_modules?select=module_id&business_id=eq.' + encodeURIComponent(id));
      var docs = await api('/rest/v1/business_documents?select=kind,status,created_at&business_id=eq.' + encodeURIComponent(id));
      var activeIds = (active || []).map(function (x) { return x.module_id; });
      var products = [], promos = [];
      if (b[0].status === 'active' && activeIds.indexOf('satis') > -1) {
        try { products = await api('/rest/v1/rpc/business_products_list', { method: 'POST', body: JSON.stringify({ p_business_id: id }) }) || []; } catch (e1) { products = []; }
      }
      if (b[0].status === 'active' && activeIds.indexOf('promosyon') > -1) {
        try { promos = await api('/rest/v1/rpc/business_promos_list', { method: 'POST', body: JSON.stringify({ p_business_id: id }) }) || []; } catch (e2) { promos = []; }
      }
      state.businesses.panel = { biz: b[0], modules: mods || [], active: activeIds, docs: docs || [], products: products, promos: promos };
    } catch (e) {
      state.businesses.panelError = e.message || 'İşletme paneli yüklenemedi.';
      state.businesses.panel = null;
    } finally {
      state.businesses.panelLoading = false;
    }
  }

  function renderBusinessPanel() {
    var p = state.businesses.panel;
    if (state.businesses.panelLoading) return '<div class="prod-empty">İşletme paneli yükleniyor…</div>';
    if (!p) return '<section class="prod-card"><p class="prod-error">' + esc(state.businesses.panelError || 'İşletme bulunamadı.') + '</p><button class="prod-btn ghost" data-biz-back="1">Geri</button></section>';
    var biz = p.biz;
    var canManage = biz.status === 'active';
    return '<div class="prod-business-apply"><div class="prod-page-h"><button class="prod-linkbtn" data-biz-back="1">← İşletmeler</button>' + contextTriggerHtml(true, 'business-context-switcher') + '</div>' +
      '<p class="prod-eyebrow" style="margin-top:16px">İşletme paneli</p><h1 class="prod-title">' + esc(biz.name) + '</h1>' +
      '<p class="prod-sub">' + esc(biz.kind) + ' · ' + esc(bizStatus(biz)) + (biz.address_public ? ' · ' + esc(biz.address_public) : '') + '</p>' +
      (canManage ? '<section class="prod-card" style="margin-top:14px"><h2>Tek sayfa web siten</h2>' +
        '<p class="prod-sub" style="margin-top:-3px">İşletmen için mahallemiz.net üzerinde herkese açık bir vitrin oluştur. Modül kapalıysa otomatik açılır.</p>' +
        '<button class="prod-btn sm" style="margin-top:10px" data-open-site="' + biz.id + '">Site oluştur / düzenle</button></section>' : '') +
      (canManage ? '<section class="prod-card" style="margin-top:14px"><h2>Profil fotoğrafı</h2>' +
        '<div class="prod-row" style="align-items:center;gap:12px;margin-top:4px"><span class="prod-profile-photo">' + bizAvatar(biz) + '</span>' +
        '<div><p class="prod-sub" style="margin:0 0 6px">İşletme kartında görünen logo veya fotoğraf.</p>' +
        '<p class="prod-avatar-size-note">Kare fotoğraf · önerilen <b>512×512 px</b> · en az 200×200 · maks. 2 MB · JPG/PNG/WebP<br>Yüklemeden önce kare kırpma ekranı açılır.</p>' +
        '<input type="file" id="biz-avatar-input" accept="image/jpeg,image/png,image/webp" hidden><button class="prod-btn ghost sm" type="button" data-biz-avatar-pick="1">Fotoğraf seç</button>' +
        (biz.avatar_url ? ' <button class="prod-linkbtn" type="button" data-biz-avatar-remove="1" style="margin-left:8px;color:#A33A2A">Kaldır</button>' : '') + '</div></div></section>' : '') +
      (biz.status === 'pending' ? '<p class="prod-note" style="padding:12px;border:1px solid var(--prod-line);border-radius:10px;background:#fff">Vergi levhası inceleniyor. Onaydan sonra modüllerini açabilirsin.</p>' : '') +
      '<section class="prod-card" style="margin-top:16px"><h2>Belge durumu</h2>' + (p.docs.length ? p.docs.map(function (d) {
        return '<div class="prod-row" style="justify-content:space-between;border-bottom:1px solid var(--prod-line);padding:8px 0"><span>Vergi levhası</span><span class="prod-badge">' + (d.status === 'approved' ? 'Onaylandı' : d.status === 'rejected' ? 'Reddedildi' : 'İnceleniyor') + '</span></div>';
      }).join('') : '<p class="prod-sub">Belge kaydı yok.</p>') +
      '<p class="prod-note">Belge herkese açık değildir; işletme sayfasında gösterilmez.</p></section>' +
      '<section class="prod-card" style="margin-top:14px"><h2>Modüller</h2>' +
      '<p class="prod-sub" style="margin-top:-3px">Tüm modüller ücretsizdir. Yalnızca açık modüller işletme panelinde görünür.</p>' +
      (canManage ? '<div class="prod-mod-list">' + p.modules.filter(function (m) { return m.status === 'active'; }).map(function (m) {
        var on = p.active.indexOf(m.id) > -1;
        return '<div class="prod-mod-row"><div><b>' + esc(m.name) + '</b><small>' + esc(m.description || '') + '</small></div>' +
          '<div class="prod-row" style="gap:6px;flex-wrap:nowrap;align-items:center">' +
          (on && m.id === 'sayfa' ? '<button class="prod-btn sm" data-edit-site="' + biz.id + '">Siteyi düzenle</button>' : '') +
          '<button class="prod-btn ' + (on ? 'ghost ' : '') + 'sm" data-mod-toggle="' + esc(m.id) + '">' + (on ? 'Kapat' : 'Ücretsiz aç') + '</button></div></div>';
      }).join('') + '</div>' : '<p class="prod-note">Başvuru onaylanınca modüller açılır.</p>') +
      '</section>' + renderBizCatalog(p) + '</div>';
  }

  function bizPrice(cents) {
    if (cents == null) return 'Fiyat için sorun';
    return (Number(cents) / 100).toLocaleString('tr-TR', { style: 'currency', currency: 'TRY' });
  }

  function renderBizCatalog(p) {
    var out = '';
    if (p.biz.status !== 'active') return out;
    if (p.active.indexOf('satis') > -1) {
      var rows = (p.products || []).map(function (x) {
        return '<div class="site-log-row"><div><b>' + esc(x.name) + '</b> · ' + esc(bizPrice(x.price_cents)) + (x.available ? '' : ' · <em>Tükendi</em>') + (x.description ? '<small>' + esc(x.description) + '</small>' : '') + '</div>' +
          '<div class="prod-row" style="gap:6px;flex-wrap:nowrap"><button class="prod-linkbtn" type="button" data-prod-toggle="' + x.id + '">' + (x.available ? 'Tükendi yap' : 'Satışa aç') + '</button><button class="prod-linkbtn site-danger-link" type="button" data-prod-delete="' + x.id + '">Sil</button></div></div>';
      }).join('') || '<p class="prod-sub">Henüz ürün yok.</p>';
      out += '<section class="prod-card" style="margin-top:14px"><h2>Ürün ve fiyat listesi</h2><p class="prod-sub" style="margin-top:-3px">Tek sayfa sitende gösterilir. Sipariş ve ödeme alınmaz; yalnızca katalog.</p>' + rows +
        '<form id="prod-form" style="margin-top:12px"><label class="prod-field"><span>Ürün / hizmet adı</span><input class="prod-input" id="prod-name" maxlength="120" required></label>' +
        '<div class="prod-row" style="gap:8px"><label class="prod-field" style="flex:1"><span>Fiyat (₺, boş = sorun)</span><input class="prod-input" id="prod-price" inputmode="decimal" maxlength="12" placeholder="125,50"></label>' +
        '<label class="prod-field" style="flex:2"><span>Açıklama</span><input class="prod-input" id="prod-desc" maxlength="500"></label></div>' +
        '<button class="prod-btn sm" type="submit">Ürünü ekle</button></form></section>';
    }
    if (p.active.indexOf('promosyon') > -1) {
      var prow = (p.promos || []).map(function (x) {
        return '<div class="site-log-row"><div><b>' + esc(x.title) + '</b>' + (x.active ? '' : ' · <em>Kapalı</em>') + '<small>' + (x.valid_until ? 'Son gün: ' + esc(siteDate(x.valid_until)) : 'Süresiz') + (x.description ? ' · ' + esc(x.description) : '') + '</small></div>' +
          '<div class="prod-row" style="gap:6px;flex-wrap:nowrap"><button class="prod-linkbtn" type="button" data-promo-toggle="' + x.id + '">' + (x.active ? 'Kapat' : 'Aç') + '</button><button class="prod-linkbtn site-danger-link" type="button" data-promo-delete="' + x.id + '">Sil</button></div></div>';
      }).join('') || '<p class="prod-sub">Henüz kampanya yok.</p>';
      out += '<section class="prod-card" style="margin-top:14px"><h2>Promosyon ve kampanyalar</h2><p class="prod-sub" style="margin-top:-3px">Süresi dolan kampanyalar sitede otomatik gizlenir.</p>' + prow +
        '<form id="promo-form" style="margin-top:12px"><label class="prod-field"><span>Kampanya başlığı</span><input class="prod-input" id="promo-title" maxlength="120" required></label>' +
        '<div class="prod-row" style="gap:8px"><label class="prod-field" style="flex:1"><span>Son gün</span><input class="prod-input" type="date" id="promo-until"></label>' +
        '<label class="prod-field" style="flex:2"><span>Açıklama</span><input class="prod-input" id="promo-desc" maxlength="500"></label></div>' +
        '<button class="prod-btn sm" type="submit">Kampanyayı ekle</button></form></section>';
    }
    return out;
  }

  async function bizCatalogCall(fn, body, okMsg) {
    var p = state.businesses.panel;
    try {
      await api('/rest/v1/rpc/' + fn, { method: 'POST', body: JSON.stringify(body) });
      await loadBusinessPanel(p.biz.id);
      renderApp();
      toast(okMsg);
    } catch (e) { toast(e.message || 'İşlem tamamlanamadı.'); }
  }

  function bindBizCatalog() {
    var p = state.businesses.panel;
    if (!p || !p.biz) return;
    var pf = document.getElementById('prod-form');
    if (pf) pf.onsubmit = function (e) {
      e.preventDefault();
      var raw = (document.getElementById('prod-price').value || '').trim().replace(/\./g, '').replace(',', '.');
      var price = raw === '' ? null : Number(raw);
      if (price !== null && (isNaN(price) || price < 0)) { toast('Fiyat geçersiz.'); return; }
      bizCatalogCall('business_product_save', { p_business_id: p.biz.id, p_id: null, p_name: document.getElementById('prod-name').value, p_description: document.getElementById('prod-desc').value, p_price: price, p_available: true }, 'Ürün eklendi.');
    };
    var qf = document.getElementById('promo-form');
    if (qf) qf.onsubmit = function (e) {
      e.preventDefault();
      var until = document.getElementById('promo-until').value;
      bizCatalogCall('business_promo_save', { p_business_id: p.biz.id, p_id: null, p_title: document.getElementById('promo-title').value, p_description: document.getElementById('promo-desc').value, p_valid_until: until || null, p_active: true }, 'Kampanya eklendi.');
    };
    document.querySelectorAll('[data-prod-delete]').forEach(function (b) { b.onclick = function () { bizCatalogCall('business_product_delete', { p_id: b.dataset.prodDelete }, 'Ürün silindi.'); }; });
    document.querySelectorAll('[data-promo-delete]').forEach(function (b) { b.onclick = function () { bizCatalogCall('business_promo_delete', { p_id: b.dataset.promoDelete }, 'Kampanya silindi.'); }; });
    document.querySelectorAll('[data-prod-toggle]').forEach(function (b) {
      b.onclick = function () {
        var x = (p.products || []).filter(function (r) { return r.id === b.dataset.prodToggle; })[0];
        if (!x) return;
        bizCatalogCall('business_product_save', { p_business_id: p.biz.id, p_id: x.id, p_name: x.name, p_description: x.description, p_price: x.price_cents == null ? null : x.price_cents / 100, p_available: !x.available }, 'Ürün güncellendi.');
      };
    });
    document.querySelectorAll('[data-promo-toggle]').forEach(function (b) {
      b.onclick = function () {
        var x = (p.promos || []).filter(function (r) { return r.id === b.dataset.promoToggle; })[0];
        if (!x) return;
        bizCatalogCall('business_promo_save', { p_business_id: p.biz.id, p_id: x.id, p_title: x.title, p_description: x.description, p_valid_until: x.valid_until, p_active: !x.active }, 'Kampanya güncellendi.');
      };
    });
  }

  function slugify(text) {
    return String(text || '').toLowerCase()
      .replace(/ı/g, 'i').replace(/İ/g, 'i')
      .replace(/ş/g, 's').replace(/Ş/g, 's')
      .replace(/ğ/g, 'g').replace(/Ğ/g, 'g')
      .replace(/ü/g, 'u').replace(/Ü/g, 'u')
      .replace(/ö/g, 'o').replace(/Ö/g, 'o')
      .replace(/ç/g, 'c').replace(/Ç/g, 'c')
      .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80);
  }

  async function openWebsiteEditorForBusiness(id) {
    try {
      var p = state.businesses.panel;
      if (!p || !p.active || p.active.indexOf('sayfa') < 0) {
        await api('/rest/v1/business_modules', {
          method: 'POST',
          headers: { Prefer: 'resolution=ignore-duplicates,return=minimal' },
          body: JSON.stringify({ business_id: id, module_id: 'sayfa' })
        });
        await loadBusinessPanel(id);
      }
      await openBusinessSiteEditor(id);
    } catch (e) {
      toast(e.message || 'Web sitesi açılamadı.');
    }
  }

  async function openBusinessSiteEditor(id) {
    state.businesses.siteLoading = true;
    state.businesses.siteError = '';
    state.view = 'businessSite';
    renderApp();
    try {
      var rows = await api('/rest/v1/business_sites?select=slug,headline,description,services,address,hours,phone,whatsapp,cover_url,gallery,published&business_id=eq.' + encodeURIComponent(id));
      state.businesses.site = rows && rows[0] ? rows[0] : null;
    } catch (e) {
      state.businesses.siteError = e.message || 'Site bilgisi yüklenemedi.';
      state.businesses.site = null;
    } finally {
      state.businesses.siteLoading = false;
      renderApp();
    }
  }

  async function uploadSiteImage(file) {
    var allowed = ['image/jpeg', 'image/png', 'image/webp'];
    if (!file || allowed.indexOf(file.type) < 0) throw new Error('Sadece JPG, PNG veya WebP yükleyebilirsin.');
    if (file.size > 5 * 1024 * 1024) throw new Error('Fotoğraf en fazla 5 MB olabilir.');
    var ext = file.type === 'image/png' ? 'png' : file.type === 'image/webp' ? 'webp' : 'jpg';
    var rand = (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : String(Date.now()) + Math.random().toString(16).slice(2);
    var path = state.session.user_id + '/' + rand + '.' + ext;
    var encodedPath = path.split('/').map(encodeURIComponent).join('/');
    var res = await fetch(CFG.supabaseUrl.replace(/\/$/, '') + '/storage/v1/object/business-site-media/' + encodedPath, {
      method: 'POST',
      headers: {
        apikey: CFG.supabaseKey,
        Authorization: 'Bearer ' + state.session.access_token,
        'Content-Type': file.type
      },
      body: file
    });
    var data = await res.json().catch(function () { return null; });
    if (!res.ok) throw new Error((data && (data.message || data.error)) || 'Fotoğraf yüklenemedi.');
    return CFG.supabaseUrl.replace(/\/$/, '') + '/storage/v1/object/public/business-site-media/' + encodedPath;
  }

  function siteGalleryHtml(urls) {
    if (!urls || !urls.length) return '<div class="site-gallery-empty">Henüz fotoğraf yok.</div>';
    return urls.map(function (url, i) {
      return '<div class="site-gallery-thumb"><img src="' + esc(url) + '" alt=""><button type="button" class="site-gallery-remove" data-remove-gallery="' + i + '" aria-label="Fotoğrafı kaldır">×</button></div>';
    }).join('');
  }

  function sitePreviewGalleryHtml(urls) {
    if (!urls || !urls.length) return '';
    return '<div class="site-preview-gallery">' + urls.slice(0, 6).map(function (url) {
      return '<img src="' + esc(url) + '" alt="">';
    }).join('') + '</div>';
  }

  function renderBusinessSiteEditor() {
    var p = state.businesses.panel;
    var biz = p && p.biz ? p.biz : null;
    if (state.businesses.siteLoading) return '<div class="prod-card"><div class="prod-empty">Site yükleniyor…</div></div>';
    if (!biz) return '<div class="prod-card"><p class="prod-error">İşletme bulunamadı.</p><button class="prod-btn ghost" data-site-back="1">Geri</button></div>';
    var s = state.businesses.site || {};
    var slug = s.slug || slugify(biz.name);
    var headline = s.headline || biz.name;
    var gallery = Array.isArray(s.gallery) ? s.gallery : [];
    var cover = s.cover_url || '';
    var publicUrl = slug ? ('https://' + slug + '.mahallemiz.net/') : '';
    return '<div class="prod-site-editor"><button class="prod-linkbtn" data-site-back="1">← İşletme paneline dön</button>' +
      '<div class="site-editor-head"><div><p class="prod-eyebrow" style="margin-top:16px">Tek sayfa web sitesi</p><h1 class="prod-title">' + esc(biz.name) + '</h1>' +
      '<p class="prod-sub">Bilgileri yazdıkça sağdaki canlı önizleme güncellenir. Fotoğraf ekleyebilir, kapak seçebilirsin.</p></div>' +
      (publicUrl ? '<a class="prod-btn ghost sm" href="' + esc(publicUrl) + '" target="_blank" rel="noopener">Siteyi aç</a>' : '') + '</div>' +
      (state.businesses.siteError ? '<p class="prod-error" style="margin-top:12px">' + esc(state.businesses.siteError) + '</p>' : '') +
      '<div class="site-editor-grid"><form id="business-site-form" class="site-editor-form">' +
        '<section class="prod-card"><h2>Temel bilgiler</h2>' +
          '<label class="prod-field"><span>Site adresi <small>adresin.mahallemiz.net</small></span><input class="prod-input" id="site-slug" maxlength="80" required value="' + esc(slug) + '" placeholder="ornek-isletme"></label>' +
          '<label class="prod-field"><span>Vitrin başlığı</span><input class="prod-input" id="site-headline" maxlength="120" required value="' + esc(headline) + '" placeholder="Örn. Mahallenin en taze fırını"></label>' +
          '<label class="prod-field"><span>Hakkında</span><textarea class="prod-textarea" id="site-description" maxlength="2000" rows="3" placeholder="İşletmeni ve hizmetlerini anlat…">' + esc(s.description || '') + '</textarea></label>' +
          '<label class="prod-field"><span>Hizmetler <small>virgül veya satırla ayır</small></span><textarea class="prod-textarea" id="site-services" maxlength="1000" rows="3" placeholder="Taze ekmek, Kahvaltı, Pastane">' + esc(s.services || '') + '</textarea></label>' +
        '</section>' +
        '<section class="prod-card"><h2>Fotoğraflar</h2>' +
          '<div class="site-media-block"><div class="site-media-copy"><b>Kapak fotoğrafı</b><small>Sayfanın en üstünde görünür. Yatay fotoğraf daha iyi durur.</small></div>' +
            '<div class="site-cover-editor"><div id="site-cover-preview">' + (cover ? '<img src="' + esc(cover) + '" alt="">' : '<div class="site-gallery-empty">Kapak fotoğrafı seçilmedi.</div>') + '</div>' +
              '<input type="file" id="site-cover-input" accept="image/jpeg,image/png,image/webp" hidden><input type="hidden" id="site-cover-url" value="' + esc(cover) + '"></div>' +
            '<button type="button" class="prod-btn ghost sm" data-cover-pick="1">Kapak fotoğrafı seç</button></div>' +
          '<div class="site-media-block"><div class="site-media-copy"><b>Galeri</b><small>En fazla 12 fotoğraf. İlk fotoğraflar önizlemede görünür.</small></div>' +
            '<input type="file" id="site-gallery-input" accept="image/jpeg,image/png,image/webp" multiple hidden><input type="hidden" id="site-gallery-urls" value="' + esc(JSON.stringify(gallery)) + '">' +
            '<div class="site-gallery-editor" id="site-gallery-preview">' + siteGalleryHtml(gallery) + '</div>' +
            '<button type="button" class="prod-btn ghost sm" data-gallery-pick="1" style="margin-top:8px">+ Fotoğraf ekle</button></div>' +
        '</section>' +
        '<section class="prod-card"><h2>İletişim</h2>' +
          '<label class="prod-field"><span>Açık adres <small>herkese açık</small></span><input class="prod-input" id="site-address" maxlength="160" value="' + esc(s.address || biz.address_public || '') + '"></label>' +
          '<div class="prod-row" style="gap:8px;align-items:flex-start"><label class="prod-field" style="flex:1"><span>Çalışma saatleri</span><input class="prod-input" id="site-hours" maxlength="160" value="' + esc(s.hours || '') + '" placeholder="Örn. Her gün 08:00–20:00"></label>' +
          '<label class="prod-field" style="flex:1"><span>Telefon <small>isteğe bağlı</small></span><input class="prod-input" id="site-phone" maxlength="30" value="' + esc(s.phone || '') + '" placeholder="05xx xxx xx xx"></label></div>' +
          '<label class="prod-field"><span>WhatsApp <small>isteğe bağlı</small></span><input class="prod-input" id="site-whatsapp" maxlength="30" value="' + esc(s.whatsapp || '') + '" placeholder="05xx xxx xx xx"></label>' +
          '<label class="prod-consent"><input type="checkbox" id="site-published"' + (s.published ? ' checked' : '') + '><span>Siteyi yayında tut</span></label>' +
          '<div class="prod-row" style="margin-top:12px"><button class="prod-btn" type="submit">Kaydet</button><button class="prod-btn ghost" type="button" data-site-back="1">Vazgeç</button></div>' +
          '<p class="prod-note">Fotoğraflar yalnızca işletme sahibi tarafından yüklenebilir. Yayınlanan sayfa herkes tarafından görülebilir.</p>' +
        '</section>' +
      '</form>' +
      '<aside class="site-live-preview"><div class="site-preview-label">Canlı önizleme</div>' +
        '<div class="site-preview-card"><div class="site-preview-cover" id="preview-cover">' + (cover ? '<img src="' + esc(cover) + '" alt="">' : '<div class="site-preview-cover-empty">Kapak fotoğrafı</div>') + '</div>' +
          '<div class="site-preview-in"><span class="site-preview-kind">' + esc(biz.kind) + '</span>' +
            '<h1 id="preview-headline">' + esc(headline) + '</h1><p class="site-preview-desc" id="preview-description">' + esc(s.description || 'İşletme açıklaması burada görünecek.') + '</p>' +
            '<div class="site-preview-meta" id="preview-meta"></div>' +
            '<div class="site-preview-services" id="preview-services"></div>' +
            '<div id="preview-gallery">' + sitePreviewGalleryHtml(gallery) + '</div>' +
          '</div></div></aside>' +
      '</div></div>';
  }

  async function saveBusinessSite() {
    var p = state.businesses.panel;
    if (!p || !p.biz) return;
    var slug = slugify(document.getElementById('site-slug').value);
    var headline = document.getElementById('site-headline').value.trim();
    var gallery = [];
    try { gallery = JSON.parse(document.getElementById('site-gallery-urls').value || '[]'); } catch (e) { gallery = []; }
    var btn = document.querySelector('#business-site-form button[type="submit"]');
    if (!slug || slug.length < 3) { toast('Site adresi en az 3 karakter olmalı.'); return; }
    if (!headline) { toast('Vitrin başlığı gerekli.'); return; }
    btn.disabled = true; btn.textContent = 'Kaydediliyor…';
    state.businesses.siteError = '';
    try {
      await api('/rest/v1/rpc/save_business_site', {
        method: 'POST',
        body: JSON.stringify({
          p_business_id: p.biz.id,
          p_slug: slug,
          p_headline: headline,
          p_description: document.getElementById('site-description').value.trim(),
          p_services: document.getElementById('site-services').value.trim(),
          p_address: document.getElementById('site-address').value.trim(),
          p_hours: document.getElementById('site-hours').value.trim(),
          p_phone: document.getElementById('site-phone').value.trim(),
          p_whatsapp: document.getElementById('site-whatsapp').value.trim(),
          p_published: document.getElementById('site-published').checked,
          p_cover_url: document.getElementById('site-cover-url').value,
          p_gallery: gallery
        })
      });
      await openBusinessSiteEditor(p.biz.id);
      toast('Web siten kaydedildi.');
    } catch (e) {
      state.businesses.siteError = e.message || 'Site kaydedilemedi.';
      btn.disabled = false; btn.textContent = 'Kaydet';
      renderApp();
    }
  }

  function bindBusinessSiteEditor() {
    document.querySelectorAll('[data-site-back]').forEach(function (b) {
      b.onclick = function () { state.view = 'businessPanel'; renderApp(); };
    });
    var form = document.getElementById('business-site-form');
    if (!form) return;
    var coverInput = document.getElementById('site-cover-input');
    var coverUrl = document.getElementById('site-cover-url');
    var galleryInput = document.getElementById('site-gallery-input');
    var galleryUrls = document.getElementById('site-gallery-urls');
    var galleryPreview = document.getElementById('site-gallery-preview');
    var coverPreview = document.getElementById('site-cover-preview');
    function currentGallery() {
      try { var v = JSON.parse(galleryUrls.value || '[]'); return Array.isArray(v) ? v : []; } catch (e) { return []; }
    }
    function setGallery(list) {
      galleryUrls.value = JSON.stringify(list);
      galleryPreview.innerHTML = siteGalleryHtml(list);
      bindRemoveGallery();
      updatePreview();
    }
    function bindRemoveGallery() {
      galleryPreview.querySelectorAll('[data-remove-gallery]').forEach(function (b) {
        b.onclick = function () {
          var list = currentGallery();
          list.splice(Number(b.dataset.removeGallery), 1);
          setGallery(list);
        };
      });
    }
    function updatePreview() {
      var h = document.getElementById('site-headline').value.trim();
      var d = document.getElementById('site-description').value.trim();
      var svc = document.getElementById('site-services').value.split(/[\n,]+/).map(function (x) { return x.trim(); }).filter(Boolean);
      var addr = document.getElementById('site-address').value.trim();
      var hrs = document.getElementById('site-hours').value.trim();
      document.getElementById('preview-headline').textContent = h || 'Vitrin başlığı';
      document.getElementById('preview-description').textContent = d || 'İşletme açıklaması burada görünecek.';
      var meta = [];
      if (addr) meta.push('📍 ' + addr);
      if (hrs) meta.push('🕘 ' + hrs);
      document.getElementById('preview-meta').innerHTML = meta.map(function (x) { return '<span>' + esc(x) + '</span>'; }).join('');
      document.getElementById('preview-services').innerHTML = svc.slice(0, 4).map(function (x) { return '<span>✓ ' + esc(x) + '</span>'; }).join('');
      var cover = coverUrl.value;
      document.getElementById('preview-cover').innerHTML = cover ? '<img src="' + esc(cover) + '" alt="">' : '<div class="site-preview-cover-empty">Kapak fotoğrafı</div>';
      document.getElementById('preview-gallery').innerHTML = sitePreviewGalleryHtml(currentGallery());
    }
    ['site-headline', 'site-description', 'site-services', 'site-address', 'site-hours'].forEach(function (id) {
      var el = document.getElementById(id);
      if (el) el.addEventListener('input', updatePreview);
    });
    document.querySelectorAll('[data-cover-pick]').forEach(function (b) {
      b.onclick = function () { coverInput.click(); };
    });
    coverInput.onchange = async function () {
      var file = coverInput.files && coverInput.files[0];
      if (!file) return;
      try {
        toast('Kapak fotoğrafı yükleniyor…');
        coverUrl.value = await uploadSiteImage(file);
        coverPreview.innerHTML = '<img src="' + esc(coverUrl.value) + '" alt="">';
        updatePreview();
        toast('Kapak fotoğrafı eklendi.');
      } catch (e) {
        toast(e.message || 'Fotoğraf yüklenemedi.');
      } finally {
        coverInput.value = '';
      }
    };
    document.querySelectorAll('[data-gallery-pick]').forEach(function (b) {
      b.onclick = function () { galleryInput.click(); };
    });
    galleryInput.onchange = async function () {
      var files = Array.prototype.slice.call(galleryInput.files || []);
      if (!files.length) return;
      var list = currentGallery();
      try {
        for (var i = 0; i < files.length && list.length < 12; i++) {
          toast('Fotoğraf yükleniyor…');
          list.push(await uploadSiteImage(files[i]));
          setGallery(list);
        }
        toast('Fotoğraflar eklendi.');
      } catch (e) {
        toast(e.message || 'Fotoğraf yüklenemedi.');
      } finally {
        galleryInput.value = '';
      }
    };
    bindRemoveGallery();
    updatePreview();
    form.onsubmit = function (e) { e.preventDefault(); saveBusinessSite(); };
  }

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
    if (!approved) { note = window.prompt('Red gerekçesi (isteğe bağlı):', '') || ''; }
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
    if (!approved) { note = window.prompt('Red gerekçesi (isteğe bağlı):', '') || ''; }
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
      '<div class="prod-row" style="margin-top:14px"><button class="prod-btn ghost" data-admin-back="1">← Profil</button></div></div>';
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
        if (!confirm('Bu işletmeyi vergi levhasını inceleyip onaylıyor musun?')) return;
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
        if (!confirm('Bu kurum hesabını yetki belgesini inceleyip onaylıyor musun?')) return;
        try { await reviewInstitution(b.dataset.adminInstApprove, true); } catch (e) { toast(e.message || 'Onaylanamadı.'); }
      };
    });
    document.querySelectorAll('[data-admin-inst-reject]').forEach(function (b) {
      b.onclick = async function () {
        try { await reviewInstitution(b.dataset.adminInstReject, false); } catch (e) { toast(e.message || 'Reddedilemedi.'); }
      };
    });
  }

  function municipalEmailDomain() {
    var email = state.user && state.user.email ? String(state.user.email).toLowerCase() : '';
    var at = email.lastIndexOf('@');
    return at > 0 ? email.slice(at + 1) : '';
  }
  function isMunicipalDomainEmail() {
    var d = municipalEmailDomain();
    var u = state.user || {};
    if (!u.email_confirmed_at && !u.confirmed_at) return false;
    return /\.bel\.tr$/.test(d) || /\.bld\.tr$/.test(d) || /\.bel\.gov\.tr$/.test(d);
  }

  async function openInstitutionApply(kind) {
    state.pendingAccount = kind;
    setPendingAccount(kind);
    state.inst.kind = kind;
    state.inst.done = false;
    state.inst.auto = kind === 'belediye' && isMunicipalDomainEmail();
    state.inst.autoApproved = false;
    state.inst.error = '';
    state.inst.loading = true;
    state.view = 'institutionApply';
    renderApp();
    try {
      var h = await api('/rest/v1/hoods?select=id,il,ilce,name&id=eq.' + encodeURIComponent(state.profile.active_hood_id));
      state.inst.hood = h && h[0] ? h[0] : null;
      state.inst.form.name = kind === 'belediye'
        ? ((state.inst.hood && state.inst.hood.ilce) ? state.inst.hood.ilce + ' Belediyesi' : '')
        : ((state.inst.hood && state.inst.hood.name) ? state.inst.hood.name + ' Mahallesi Muhtarlığı' : '');
    } catch (e) {
      state.inst.error = e.message || 'Mahalle bilgisi alınamadı.';
    } finally {
      state.inst.loading = false;
      renderApp();
    }
  }

  function renderInstitutionApply() {
    var i = state.inst;
    var label = i.kind === 'belediye' ? 'Belediye' : 'Muhtar';
    if (i.loading) return '<div class="prod-card"><div class="prod-empty">Başvuru hazırlanıyor…</div></div>';
    if (i.done) {
      return '<div class="prod-account-band" style="padding-top:20px"><div class="prod-account-card" style="max-width:620px;margin:0 auto;text-align:center">' +
        '<span class="prod-account-ic" style="margin:0 auto 12px">' + icon('check', 22) + '</span>' +
        '<h2>' + (i.autoApproved ? esc(label) + ' hesabın açıldı' : esc(label) + ' başvurun alındı') + '</h2>' +
        '<p>' + (i.autoApproved ? 'Resmî belediye e-posta alan adın doğrulandı. Hesabın otomatik onaylandı; artık resmî kanal olarak kullanabilirsin.' : 'Yetki belgen platform incelemesine düştü. Onaylandığında ' + esc(label.toLowerCase()) + ' hesabın açılır ve resmî kanal olarak kullanılabilir.') + '</p>' +
        '<div class="prod-row" style="justify-content:center;margin-top:14px"><button class="prod-btn" data-inst-profile="1">Profile git</button>' +
        '<button class="prod-btn ghost" data-inst-home="1">Akışa dön</button></div></div></div>';
    }
    var hood = i.hood || {};
    return '<div class="prod-business-apply">' +
      '<button class="prod-linkbtn" data-inst-back="1">← Vazgeç</button>' +
      '<p class="prod-eyebrow" style="margin-top:16px">Sakin hesabı doğrulandı</p>' +
      '<h1 class="prod-title">' + esc(label) + ' hesabı açılışı</h1>' +
      '<p class="prod-sub">Bu hesap yalnızca resmî kanal için kullanılır. ' + (i.auto ? 'Resmî belediye e-posta alan adın algılandı; yetki belgesi istemiyoruz. Başvurun otomatik onaylanacak.' : 'Önce sakin olarak kayıtlı olduğun kontrol edildi; şimdi kurum bilgilerini ve yetki belgeni yükle.') + '</p>' +
      (i.error ? '<p class="prod-error" style="margin-top:12px">' + esc(i.error) + '</p>' : '') +
      '<section class="prod-card" style="margin-top:16px"><form id="inst-form">' +
        '<label class="prod-field"><span>' + esc(label) + ' adı</span><input class="prod-input" id="inst-name" maxlength="120" required value="' + esc(i.form.name) + '" placeholder="' + (i.kind === 'belediye' ? 'Örn. Kadıköy Belediyesi' : 'Örn. Caferağa Mahallesi Muhtarlığı') + '"></label>' +
        '<div class="prod-kv" style="margin:12px 0"><span>İl</span><b>' + esc(hood.il || '—') + '</b><span>İlçe</span><b>' + esc(hood.ilce || '—') + '</b>' +
          (i.kind === 'muhtar' ? '<span>Mahalle</span><b>' + esc(hood.name || '—') + '</b>' : '') + '</div>' +
        (i.auto
          ? '<div class="prod-note" style="color:var(--prod-brand);font-weight:600;margin:10px 0">✓ ' + esc(municipalEmailDomain()) + ' alan adı resmî belediye e-postası olarak doğrulandı. Belge gerekmiyor.</div>' +
            '<label class="prod-field"><span>Yetki belgesi <small>isteğe bağlı · PDF, JPG veya PNG · en fazla 5 MB</small></span>' +
            '<input class="prod-input" type="file" id="inst-doc" accept="application/pdf,image/jpeg,image/png"></label>' +
            '<p class="prod-note">İstersen belgeyi yine de ekleyebilirsin; otomatik onay için gerekli değil.</p>'
          : '<label class="prod-field"><span>Yetki belgesi <small>PDF, JPG veya PNG · en fazla 5 MB</small></span>' +
            '<input class="prod-input" type="file" id="inst-doc" accept="application/pdf,image/jpeg,image/png" required></label>' +
            '<p class="prod-note">Belge özel kasada tutulur; herkese açık değildir. Yalnızca platform yetkilisi inceleyebilir.</p>') +
        '<div class="prod-row"><button class="prod-btn" type="submit">' + (i.auto ? 'Belediyemi otomatik onayla' : 'Belgeyi gönder ve başvur') + '</button>' +
          '<button class="prod-btn ghost" type="button" data-inst-back="1">Vazgeç</button></div>' +
      '</form></section></div>';
  }

  async function submitInstitutionApplication() {
    var name = document.getElementById('inst-name').value.trim();
    var fileEl = document.getElementById('inst-doc');
    var file = fileEl && fileEl.files ? fileEl.files[0] : null;
    var auto = state.inst.kind === 'belediye' && isMunicipalDomainEmail();
    if (!name || name.length < 2) { toast('Kurum adı en az 2 karakter olmalı.'); return; }
    if (!file && !auto) { toast('Yetki belgesini yükle.'); return; }
    var btn = document.querySelector('#inst-form button[type="submit"]');
    btn.disabled = true;
    state.inst.error = '';
    try {
      var path = '';
      if (file) {
        btn.textContent = 'Belge yükleniyor…';
        path = await uploadInstitutionDocument(file);
      }
      btn.textContent = auto ? 'Otomatik onaylanıyor…' : 'Başvuru gönderiliyor…';
      await api('/rest/v1/rpc/apply_institution', {
        method: 'POST',
        body: JSON.stringify({ p_kind: state.inst.kind, p_name: name, p_document_path: path })
      });
      state.inst.done = true;
      state.inst.autoApproved = auto;
      clearPendingAccount();
      if (auto) {
        try { await loadProfile(); } catch (e) {}
      }
      renderApp();
      toast(auto ? 'Belediye hesabın otomatik onaylandı.' : 'Başvurun alındı; yetki belgesi incelenecek.');
    } catch (err) {
      state.inst.error = err.message || 'Başvuru gönderilemedi.';
      renderApp();
    }
  }

  function bindInstitutionApply() {
    document.querySelectorAll('[data-inst-back]').forEach(function (b) {
      b.onclick = function () { clearPendingAccount(); go('profile'); };
    });
    document.querySelectorAll('[data-inst-profile]').forEach(function (b) {
      b.onclick = function () { go('profile'); };
    });
    document.querySelectorAll('[data-inst-home]').forEach(function (b) {
      b.onclick = function () { go('feed'); };
    });
    var form = document.getElementById('inst-form');
    if (form) form.onsubmit = function (e) { e.preventDefault(); submitInstitutionApplication(); };
  }

  function openVerificationApply() {
    if (isVerifiedResident()) { state.view = 'profile'; renderApp(); return; }
    if (state.profile && state.profile.verification && state.profile.verification.status === 'pending') {
      state.view = 'profile'; renderApp(); return;
    }
    state.verify.error = '';
    state.view = 'verificationApply';
    renderApp();
  }

  function renderVerificationApply() {
    return '<div class="prod-business-apply"><button class="prod-linkbtn" data-verify-back="1">← Profile dön</button>' +
      '<p class="prod-eyebrow" style="margin-top:16px">Onaylı sakin</p><h1 class="prod-title">Onaylı sakin başvurusu</h1>' +
      '<p class="prod-sub">Onaylı sakinler mahalle akışına gönderi ve yorum yazabilir. Başvurunda adres, telefon veya belge istemiyoruz; mahallede yaşadığını kısaca beyan etmen yeterli.</p>' +
      (state.verify.error ? '<p class="prod-error" style="margin-top:12px">' + esc(state.verify.error) + '</p>' : '') +
      '<section class="prod-card" style="margin-top:16px"><form id="verify-form">' +
        '<label class="prod-field"><span>Kısa beyan <small>en az 10 karakter</small></span>' +
          '<textarea class="prod-textarea" id="verify-note" maxlength="600" minlength="10" rows="4" required placeholder="Mahallende ne zamandır yaşadığını kısaca yazabilirsin."></textarea></label>' +
        '<p class="prod-note">Başvurun platform yöneticisi tarafından incelenir. Onaylanınca hesabın onaylı sakin olur ve akışa yazabilirsin.</p>' +
        '<div class="prod-row"><button class="prod-btn" type="submit">Başvuruyu gönder</button><button class="prod-btn ghost" type="button" data-verify-back="1">Vazgeç</button></div>' +
      '</form></section></div>';
  }

  async function submitResidentVerification() {
    var note = document.getElementById('verify-note').value.trim();
    if (note.length < 10) { toast('En az 10 karakterlik kısa bir beyan yaz.'); return; }
    var btn = document.querySelector('#verify-form button[type="submit"]');
    btn.disabled = true; btn.textContent = 'Gönderiliyor…';
    state.verify.error = '';
    try {
      await api('/rest/v1/rpc/apply_resident_verification', {
        method: 'POST',
        body: JSON.stringify({ p_note: note })
      });
      await loadProfile();
      state.view = 'profile';
      renderApp();
      toast('Başvurun alındı; incelenecek.');
    } catch (err) {
      state.verify.error = err.message || 'Başvuru gönderilemedi.';
      renderApp();
    }
  }

  function bindVerificationApply() {
    document.querySelectorAll('[data-verify-back]').forEach(function (b) {
      b.onclick = function () { go('profile'); };
    });
    var form = document.getElementById('verify-form');
    if (form) form.onsubmit = function (e) { e.preventDefault(); submitResidentVerification(); };
  }

  async function fetchHoodMeta() {
    var h = await api('/rest/v1/hoods?select=id,il,ilce,name&id=eq.' + encodeURIComponent(state.profile.active_hood_id));
    var row = h && h[0] ? h[0] : null;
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
      var muhtar = await api(base + '&kind=eq.muhtar&hood_id=eq.' + encodeURIComponent(h.id));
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
    return '<div class="prod-page-h"><div><p class="prod-eyebrow">' + esc(state.feed.hoodName || 'Mahallen') + ' · ' + esc(state.feed.hoodIlce || '') + '</p>' +
      '<h1 class="prod-title">Kurumlar</h1><p class="prod-sub">Mahallenizin bağlı olduğu belediye ve muhtarlık hesapları.</p></div></div>' +
      (k.loading ? '<div class="prod-card"><div class="prod-empty">Kurumlar yükleniyor…</div></div>' :
        k.error ? '<div class="prod-card"><div class="prod-empty" style="color:#A33A2A">' + esc(k.error) + '</div></div>' :
        empty ? '<section class="prod-card"><div class="prod-empty"><b>Mahallenizin bağlı olduğu kurumların hesapları henüz aktif olmamıştır</b>' +
          'Belediye veya muhtarlık henüz Mahallemiz’de resmî hesap açmamış. Kurum yetkilisiysen ücretsiz hesap başvurusu yapabilirsin.' +
          '<div class="prod-row" style="justify-content:center;margin-top:12px"><button class="prod-btn sm" data-kurum-account="belediye">Belediye hesabı aç</button>' +
          '<button class="prod-btn ghost sm" data-kurum-account="muhtar">Muhtar hesabı aç</button></div></div></section>' :
        '<div class="prod-feed-list">' + k.rows.map(function (x) {
          return '<section class="prod-card prod-inst-card" data-inst-card="' + x.id + '" role="button" tabindex="0">' +
            '<div class="prod-biz"><span class="prod-biz-ic">' + instAvatar(x) + '</span>' +
            '<div class="prod-biz-b"><b>' + esc(x.name) + ' <span class="prod-badge">' + (x.verified ? 'Onaylı kurum' : 'Kurum') + '</span></b>' +
            '<small>' + (x.kind === 'belediye' ? 'Belediye' : 'Muhtar') + ' · ' + esc(x.il) + ' / ' + esc(x.ilce) + '</small>' +
            (x.contact_phone ? '<small class="prod-inst-contact-hint">' + icon('phone', 11) + ' ' + esc(x.contact_phone) + '</small>' : '') +
            '</div><button class="prod-btn ghost sm" type="button">Bilgileri gör</button></div></section>';
        }).join('') + '</div>') +
      '<p class="prod-note" style="margin-top:14px">Kurum hesapları ücretsizdir. Resmî hesap açmak için sakin girişi ve yetki belgesi gerekir.</p>';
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
        var notes = await api('/rest/v1/notifications?select=id,kind,title,body,link_view,created_at,read_at&profile_id=eq.' + encodeURIComponent(state.session.user_id) + '&order=created_at.desc&limit=40');
        noteItems = (notes || []).map(function (n) {
          return { id: n.id, kind: n.kind || 'info', title: n.title, note: n.body || '', view: n.link_view || '', created_at: n.created_at, read_at: n.read_at };
        });
      } catch (e) { noteItems = []; }
      state.notifications.items = noteItems.concat(accountItems);
      state.notifications.unread = noteItems.filter(function (x) { return !x.read_at; }).length;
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
      institution: { icon: 'bank', label: 'Kurum' }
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
        await api('/rest/v1/notifications?profile_id=eq.' + encodeURIComponent(state.session.user_id) + '&read_at=is.null', {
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
            if (item && !item.read_at) { item.read_at = new Date().toISOString(); state.notifications.unread = Math.max(0, (state.notifications.unread || 1) - 1); updateNavBadges(); }
          } catch (e) {}
        }
        if (view) go(view); else renderApp();
      };
    });
  }

  async function loadEvents() {
    state.events.loading = true;
    state.events.error = '';
    try {
      var p = state.profile;
      var viewHoodId = state.feed.guestMode && p.guest_hood_id ? p.guest_hood_id : p.active_hood_id;
      var rows = await api('/rest/v1/rpc/hood_scope_feed', {
        method: 'POST',
        body: JSON.stringify({ p_hood_id: viewHoodId, p_scope: state.feed.guestMode ? 'mahalle' : 'il', p_limit: 50 })
      });
      state.events.items = (rows || []).filter(function (r) {
        return r.category === 'etkinlik' && r.event_at && new Date(r.event_at).getTime() >= Date.now() - 60 * 60 * 1000;
      }).map(function (r) {
        if (r.institution_id) r.institution = { id: r.institution_id, name: r.institution_name, kind: r.institution_kind, avatar_url: r.institution_avatar_url, verified: r.institution_verified };
        return r;
      }).sort(function (a, b) { return new Date(a.event_at) - new Date(b.event_at); });
      try {
        var near = await api('/rest/v1/rpc/neighbor_province_events', { method: 'POST', body: JSON.stringify({ p_hood_id: viewHoodId, p_limit: 30 }) });
        state.events.nearby = near || [];
      } catch (ne) { state.events.nearby = []; }
    } catch (e) { state.events.error = e.message || 'Etkinlikler yüklenemedi.'; }
    state.events.loading = false;
  }

  function eventDateKey(d) {
    var x = new Date(d);
    return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0');
  }

  function renderEventCalendar() {
    var month = state.events.month || new Date(new Date().getFullYear(), new Date().getMonth(), 1);
    if (!state.events.month) state.events.month = month;
    var year = month.getFullYear();
    var m = month.getMonth();
    var first = new Date(year, m, 1);
    var startOffset = (first.getDay() + 6) % 7;
    var daysInMonth = new Date(year, m + 1, 0).getDate();
    var todayKey = eventDateKey(new Date());
    var byDay = {};
    (state.events.items || []).forEach(function (ev) {
      var d = new Date(ev.event_at);
      if (d.getFullYear() === year && d.getMonth() === m) {
        var k = eventDateKey(d);
        (byDay[k] = byDay[k] || []).push(ev);
      }
    });
    var cells = '';
    for (var i = 0; i < startOffset; i++) cells += '<span class="prod-cal-day prod-cal-day--blank"></span>';
    for (var day = 1; day <= daysInMonth; day++) {
      var key = year + '-' + String(m + 1).padStart(2, '0') + '-' + String(day).padStart(2, '0');
      var count = (byDay[key] || []).length;
      var cls = 'prod-cal-day' + (key === todayKey ? ' today' : '') + (key === state.events.selectedDate ? ' selected' : '') + (count ? ' has-event' : '');
      cells += '<button type="button" class="' + cls + '" data-cal-day="' + key + '" aria-label="' + day + ' ' + esc(month.toLocaleDateString('tr-TR', { month: 'long' })) + (count ? ', ' + count + ' etkinlik' : '') + '"><span>' + day + '</span>' + (count ? '<i class="prod-cal-dot"></i>' : '') + '</button>';
    }
    var total = daysInMonth + startOffset;
    var trailing = (7 - (total % 7)) % 7;
    for (var t = 0; t < trailing; t++) cells += '<span class="prod-cal-day prod-cal-day--blank"></span>';
    var monthLabel = month.toLocaleDateString('tr-TR', { month: 'long', year: 'numeric' });
    monthLabel = monthLabel.charAt(0).toLocaleUpperCase('tr-TR') + monthLabel.slice(1);
    var monthCount = Object.keys(byDay).reduce(function (n, k) { return n + byDay[k].length; }, 0);
    return '<section class="prod-calendar-card"><div class="prod-calendar-head"><div><p class="prod-eyebrow">Takvim</p><h2>' + esc(monthLabel) + '</h2></div><div class="prod-calendar-nav"><button class="prod-cal-today" type="button" data-cal-today="1">Bugün</button><button class="prod-cal-nav" type="button" data-cal-nav="-1" aria-label="Önceki ay">' + icon('chevron-left', 14) + '</button><button class="prod-cal-nav" type="button" data-cal-nav="1" aria-label="Sonraki ay">' + icon('chevron-right', 14) + '</button></div></div><div class="prod-calendar-weekdays"><span>Pzt</span><span>Sal</span><span>Çar</span><span>Per</span><span>Cum</span><span>Cmt</span><span>Paz</span></div><div class="prod-calendar-grid">' + cells + '</div>' + (state.events.selectedDate ? '<div class="prod-calendar-selection"><span>' + icon('calendar', 13) + ' ' + new Date(state.events.selectedDate + 'T12:00:00').toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', weekday: 'long' }) + '</span><button class="prod-linkbtn" type="button" data-cal-clear="1">Tümünü göster</button></div>' : '') + '<div class="prod-calendar-foot"><span class="prod-calendar-legend"><i></i> Etkinlik günü</span><span>Bu ay <b>' + monthCount + '</b> etkinlik</span></div></section>';
  }

  function renderNearbyEvents() {
    var list = state.events.nearby || [];
    if (!list.length) return '';
    return '<section class="prod-event-group prod-event-nearby"><h2 class="prod-event-group-title">Çevre illerde<span>' + list.length + '</span></h2><p class="prod-event-nearby-note">Komşu illerdeki belediye ve işletme etkinlikleri.</p><div class="prod-event-list">' + list.map(function (ev) {
      var d = new Date(ev.event_at);
      var by = ev.institution_name || ev.business_name || '';
      return '<article class="prod-event-card"><div class="prod-event-date"><b>' + d.getDate() + '</b><span>' + d.toLocaleDateString('tr-TR', { month: 'short' }) + '</span></div><div class="prod-event-main"><div class="prod-event-top"><span class="prod-post-cat">' + esc(ev.il) + (ev.ilce ? ' · ' + esc(ev.ilce) : '') + '</span><time>' + d.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' }) + '</time></div><h3>' + esc(ev.body) + '</h3><p>' + icon('pin', 13) + ' ' + esc(ev.event_place || 'Yer belirtilmedi') + (by ? ' · ' + esc(by) : '') + '</p></div></article>';
    }).join('') + '</div></section>';
  }

  function renderEvents() {
    var main = renderEventsMain();
    return state.events.loading || state.events.error ? main : main + renderNearbyEvents();
  }

  function renderEventsMain() {
    var e = state.events;
    var header = '<div class="prod-page-h"><div><p class="prod-eyebrow">Mahalle</p><h1 class="prod-title">Etkinlik takvimi</h1><p class="prod-sub">Mahallendeki yaklaşan etkinlikleri takvimde gör ve katılımını bildir.</p></div><button class="prod-btn ghost sm" type="button" data-view="feed">Akışa dön</button></div>';
    if (e.loading) return header + '<div class="prod-notif-skeleton-list">' + [0,1,2].map(function (i) { return '<div class="prod-notif-skeleton" style="--i:' + i + '"><span></span><div><i></i><i></i><i></i></div></div>'; }).join('') + '</div>';
    if (e.error) return header + '<div class="prod-card"><div class="prod-error">' + esc(e.error) + '</div></div>';
    var calendar = renderEventCalendar();
    var items = e.items;
    if (e.selectedDate) items = items.filter(function (ev) { return eventDateKey(ev.event_at) === e.selectedDate; });
    if (!e.items.length) {
      return header + calendar + '<div class="prod-notif-empty"><span class="prod-notif-empty-ic">' + icon('calendar', 22) + '</span><b>Yaklaşan etkinlik yok</b><p>Mahallende yeni bir etkinlik paylaşıldığında burada görünecek.</p><button class="prod-btn sm" type="button" data-view="feed" style="margin-top:12px">Akışa dön</button></div>';
    }
    if (e.selectedDate && !items.length) {
      return header + calendar + '<div class="prod-calendar-empty"><b>Bu gün etkinlik yok</b><p>Başka bir güne dokun veya tüm etkinlikleri gör.</p><button class="prod-btn ghost sm" type="button" data-cal-clear="1">Tüm etkinlikleri göster</button></div>';
    }
    var groups = {};
    items.forEach(function (ev) {
      var d = new Date(ev.event_at);
      var key = d.toLocaleDateString('tr-TR', { weekday: 'long', day: 'numeric', month: 'long' });
      (groups[key] = groups[key] || []).push(ev);
    });
    return header + calendar + (e.selectedDate ? '<div class="prod-calendar-empty" style="display:none"></div>' : '') + Object.keys(groups).map(function (label) {
      return '<section class="prod-event-group"><h2 class="prod-event-group-title">' + esc(label) + '<span>' + groups[label].length + '</span></h2><div class="prod-event-list">' + groups[label].map(function (ev) {
        var d = new Date(ev.event_at);
        var inst = ev.institution;
        return '<article class="prod-event-card" data-post-id="' + ev.id + '"><div class="prod-event-date"><b>' + d.getDate() + '</b><span>' + d.toLocaleDateString('tr-TR', { month: 'short' }) + '</span></div><div class="prod-event-main"><div class="prod-event-top"><span class="prod-post-cat">Etkinlik</span><time>' + d.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' }) + '</time></div><h3>' + esc(ev.body) + '</h3><p>' + icon('pin', 13) + ' ' + esc(ev.event_place || 'Yer belirtilmedi') + (inst ? ' · ' + esc(inst.name) : ' · ' + esc(publicName(ev.author_display || 'Komşu'))) + '</p>' + renderRsvpBlock(ev) + '</div></article>';
      }).join('') + '</div></section>';
    }).join('');
  }

  async function loadMessages() {
    state.messages.loading = true;
    state.messages.error = '';
    renderApp();
    try {
      var gm = await api('/rest/v1/group_members?select=group_id,role,group:groups(id,name,kind,institution_id,business_id,hood_id)&profile_id=eq.' + encodeURIComponent(state.session.user_id) + '&status=eq.active');
      var msgCtx = activeGroupContext();
      var convos = (gm || []).filter(function (x) { return x.group && groupBelongsToContext(x.group, msgCtx); }).map(function (x) {
        return { group_id: x.group_id, name: x.group.name, kind: x.group.kind, role: x.role, last: null };
      });
      var ids = convos.map(function (x) { return x.group_id; });
      var latest = {};
      if (ids.length) {
        var msgs = await api('/rest/v1/group_messages?select=group_id,sender_display,body,created_at&group_id=in.(' + encodeURIComponent(ids.join(',')) + ')&order=created_at.desc&limit=300');
        (msgs || []).forEach(function (m) { if (!latest[m.group_id]) latest[m.group_id] = m; });
      }
      convos.forEach(function (c) { c.last = latest[c.group_id] || null; });
      convos.sort(function (a, b) {
        var at = a.last ? new Date(a.last.created_at).getTime() : 0;
        var bt = b.last ? new Date(b.last.created_at).getTime() : 0;
        return bt - at || a.name.localeCompare(b.name, 'tr');
      });
      state.messages.conversations = convos;
    } catch (e) {
      state.messages.error = e.message || 'Mesajlar yüklenemedi.';
      state.messages.conversations = [];
    } finally {
      state.messages.loading = false;
      renderApp();
    }
  }

  function renderMessages() {
    var m = state.messages;
    var list = m.conversations.length ? m.conversations.map(function (c) {
      var preview = c.last ? (publicName(c.last.sender_display || 'Komşu') + ': ' + c.last.body) : 'Henüz mesaj yok. İlk mesajı sen yaz.';
      var role = c.role === 'kurucu' ? 'Kurucu' : c.role === 'yonetici' ? 'Yönetici' : '';
      return '<button type="button" class="chat-convo" data-chat-open="' + c.group_id + '" data-chat-name="' + esc(c.name) + '" data-chat-kind="' + esc(c.kind || '') + '">' +
        '<span class="chat-convo-ic ' + (c.kind === 'site' ? 'site' : '') + '">' + (c.kind === 'site' ? '🏢' : '👥') + '</span>' +
        '<span class="chat-convo-b"><b>' + esc(c.name) + (role ? ' <i>' + role + '</i>' : '') + '</b><small>' + esc(preview) + '</small></span>' +
        '<span class="chat-convo-side"><small>' + (c.last ? timeAgo(c.last.created_at) : 'Yeni') + '</small>' + icon('arrow', 14) + '</span></button>';
    }).join('') : '<section class="prod-card"><div class="prod-empty"><b>Henüz grup sohbetin yok</b>Bir gruba katıldığında grup sohbeti burada görünecek.<div class="prod-row" style="justify-content:center;margin-top:12px"><button class="prod-btn sm" data-view="groups">Gruplarım</button></div></div></section>';
    return '<div class="prod-page-h"><div><p class="prod-eyebrow">İletişim</p><h1 class="prod-title">Mesajlar</h1>' +
      '<p class="prod-sub">Grup içi sohbetlerin. Mesajlar yalnızca ilgili grubun üyelerine görünür.</p></div>' + (m.conversations.length ? '<span class="prod-badge">' + m.conversations.length + ' sohbet</span>' : '') + '</div>' +
      (m.error ? '<p class="prod-error">' + esc(m.error) + '</p>' : '') +
      (m.loading ? '<div class="prod-card"><div class="prod-empty">Sohbetler yükleniyor…</div></div>' : '<div class="prod-feed-list">' + list + '</div>');
  }

  function bindMessages() {
    document.querySelectorAll('[data-chat-open]').forEach(function (b) {
      b.onclick = function () { openGroupChat(b.dataset.chatOpen, b.dataset.chatName, 'messages', b.dataset.chatKind || ''); };
    });
  }

  async function openGroupChat(groupId, groupName, returnView, groupKind) {
    state.messages.chat = {
      groupId: groupId, groupName: groupName || 'Grup', returnView: returnView || 'messages', groupKind: groupKind || '',
      messages: [], loading: true, error: '', editId: null
    };
    state.view = 'groupChat';
    renderApp();
    await loadGroupChat();
  }

  async function loadGroupChat() {
    var c = state.messages.chat;
    if (!c) return;
    c.loading = true; c.error = '';
    renderApp();
    try {
      c.messages = await api('/rest/v1/group_messages?select=id,sender_id,sender_display,body,edited_at,created_at&group_id=eq.' + encodeURIComponent(c.groupId) + '&order=created_at.asc&limit=100') || [];
    } catch (e) {
      c.error = e.message || 'Mesajlar yüklenemedi.';
    } finally {
      c.loading = false;
      renderApp();
    }
  }

  function chatDayLabel(iso) {
    var d = new Date(iso);
    if (isNaN(d.getTime())) return '';
    var today = new Date();
    var a = new Date(d.getFullYear(), d.getMonth(), d.getDate());
    var b = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    var diff = Math.round((b - a) / 86400000);
    if (diff === 0) return 'Bugün';
    if (diff === 1) return 'Dün';
    return d.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' });
  }

  var CHAT_EMOJIS = ['😀','😃','😄','😁','😆','😅','😂','🤣','😊','😇','🙂','😉','😍','🤩','😘','😋','😜','🤪','🤨','🧐','🤓','😎','🥳','😏','😒','😞','😔','😟','😕','🙁','😣','😖','😫','😩','🥺','😢','😭','😤','😠','😡','🤯','😳','🥵','🥶','😱','😨','😰','😥','🤔','🤭','🤫','😶','😐','😑','😬','🙄','😮','😲','🥱','😴','🤤','😪','😵','🤐','🥴','🤢','🤮','🤧','😷','🤒','🤕','🤑','🤠','😈','👻','💀','👽','🤖','💩','👍','👎','👌','✌️','🤞','🤟','🤘','🤙','👈','👉','👆','👇','☝️','👋','🤚','🖐️','🖖','🙌','👏','🙏','💪','❤️','🧡','💛','💚','💙','💜','🖤','🤍','💔','💯','✅','❌','🎉','🎊','🔥','⭐','🌟','✨','🎂','☕','🌸','🌹','🌞','🌙'];
  function chatEmojiPickerHtml() {
    return '<div class="chat-emoji-panel" id="chat-emoji-panel" hidden><div class="chat-emoji-title">Emoji seç</div><div class="chat-emoji-grid">' +
      CHAT_EMOJIS.map(function (e) { return '<button type="button" data-emoji="' + esc(e) + '" aria-label="' + esc(e) + '">' + e + '</button>'; }).join('') + '</div></div>';
  }

  function renderGroupChat() {
    var c = state.messages.chat;
    if (!c) return '<div class="prod-card"><div class="prod-empty">Sohbet bulunamadı.</div></div>';
    var lastDay = '';
    var thread = c.messages.length ? c.messages.map(function (m) {
      var mine = m.sender_id === state.session.user_id;
      var day = chatDayLabel(m.created_at);
      var sep = day !== lastDay ? '<div class="chat-day"><span>' + esc(day) + '</span></div>' : '';
      lastDay = day;
      var time = new Date(m.created_at).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' }) + (m.edited_at ? ' · düzenlendi' : '');
      var bodyHtml;
      if (c.editId === m.id) {
        bodyHtml = '<form class="chat-edit-form" data-chat-edit-form="' + m.id + '"><input class="prod-input" id="chat-edit-input" maxlength="2000" value="' + esc(m.body) + '" required><div class="chat-edit-actions"><button class="prod-btn sm" type="submit">Kaydet</button><button class="prod-btn ghost sm" type="button" data-chat-edit-cancel="1">Vazgeç</button></div></form>';
      } else {
        bodyHtml = '<p>' + esc(m.body) + '</p><time>' + esc(time) + '</time>' +
          (mine ? '<div class="chat-actions"><button type="button" class="prod-linkbtn" data-chat-edit="' + m.id + '">Düzenle</button><button type="button" class="prod-linkbtn site-danger-link" data-chat-delete="' + m.id + '">Sil</button></div>' : '');
      }
      return sep + '<div class="chat-row ' + (mine ? 'mine' : '') + '">' +
        (mine ? '' : '<span class="chat-avatar">' + esc(initials(m.sender_display)) + '</span>') +
        '<div class="chat-bubble">' +
        (mine ? '' : '<div class="chat-sender">' + esc(publicName(m.sender_display || 'Komşu')) + '</div>') +
        bodyHtml + '</div></div>';
    }).join('') : '<div class="chat-empty-wrap"><div class="chat-empty-ic">' + icon('message', 26) + '</div><b>Henüz mesaj yok</b><p>Grubun ilk mesajını sen yaz. Mesajlar yalnızca bu grubun üyelerine görünür.</p></div>';
    var backLabel = c.returnView === 'groupDetail' ? 'Gruba dön' : 'Mesajlar';
    var headIcon = c.groupKind === 'site' ? '🏢' : '👥';
    return '<div class="chat-screen"><div class="chat-head">' +
      '<button class="chat-back" data-chat-back="1" aria-label="' + backLabel + '">' + icon('arrow', 18) + '</button>' +
      '<span class="chat-head-avatar">' + headIcon + '</span>' +
      '<div class="chat-head-b"><h1>' + esc(c.groupName) + '</h1><small>Grup sohbeti · yalnızca üyeler</small></div>' +
      '<button class="chat-refresh" type="button" data-chat-refresh="1" aria-label="Yenile">↻</button></div>' +
      (c.error ? '<p class="prod-error">' + esc(c.error) + '</p>' : '') +
      (c.loading ? '<div class="chat-thread chat-loading"><div class="prod-empty">Mesajlar yükleniyor…</div></div>' : '<div class="chat-thread" id="chat-thread">' + thread + '</div>') +
      '<form id="chat-form" class="chat-composer"><div class="chat-composer-in"><div class="chat-emoji-wrap"><button type="button" class="chat-emoji-btn" data-emoji-toggle="1" aria-label="Emoji ekle" aria-expanded="false">☺️</button>' + chatEmojiPickerHtml() + '</div><input class="prod-input" id="chat-body" maxlength="2000" placeholder="Gruba mesaj yaz…" autocomplete="off">' +
      '<button class="chat-send" type="submit" aria-label="Gönder">' + icon('send', 18) + '</button></div>' +
      '<small class="chat-hint">Grup üyeleri bu mesajı görebilir.</small></form></div>';
  }

  async function sendGroupChatMessage() {
    var c = state.messages.chat;
    var input = document.getElementById('chat-body');
    if (!c || !input) return;
    var body = input.value.trim();
    if (!body) return;
    if (!(await ensureWriteAccess('Mesaj göndermek için'))) return;
    var btn = document.querySelector('#chat-form button[type="submit"]');
    if (btn) btn.disabled = true;
    try {
      await api('/rest/v1/rpc/send_group_message', { method: 'POST', body: JSON.stringify({ p_group_id: c.groupId, p_body: body }) });
      await loadGroupChat();
    } catch (e) {
      toast(e.message || 'Mesaj gönderilemedi.');
      if (btn) btn.disabled = false;
    }
  }

  async function editGroupChatMessage(messageId, body) {
    var c = state.messages.chat;
    if (!c) return;
    var text = String(body || '').trim();
    if (!text) { toast('Mesaj boş olamaz.'); return; }
    try {
      await api('/rest/v1/rpc/edit_group_message', { method: 'POST', body: JSON.stringify({ p_message_id: messageId, p_body: text }) });
      c.editId = null;
      await loadGroupChat();
      toast('Mesaj güncellendi.');
    } catch (e) {
      toast(e.message || 'Mesaj güncellenemedi.');
    }
  }

  async function deleteGroupChatMessage(messageId) {
    var c = state.messages.chat;
    if (!c) return;
    var sure = await siteConfirm({ title: 'Mesajı sil?', text: 'Bu mesaj gruptan kalıcı olarak silinecek.', confirmLabel: 'Mesajı sil', cancelLabel: 'Vazgeç', danger: true });
    if (!sure) return;
    try {
      await api('/rest/v1/rpc/delete_group_message', { method: 'POST', body: JSON.stringify({ p_message_id: messageId }) });
      c.editId = null;
      await loadGroupChat();
      toast('Mesaj silindi.');
    } catch (e) {
      toast(e.message || 'Mesaj silinemedi.');
    }
  }

  document.addEventListener('click', function (e) {
    var panel = document.getElementById('chat-emoji-panel');
    if (!panel || panel.hidden) return;
    if (e.target.closest && e.target.closest('.chat-emoji-wrap')) return;
    panel.hidden = true;
    var toggle = document.querySelector('[data-emoji-toggle]');
    if (toggle) toggle.setAttribute('aria-expanded', 'false');
  });

  function bindGroupChat() {
    document.querySelectorAll('[data-chat-back]').forEach(function (b) {
      b.onclick = function () {
        var c = state.messages.chat;
        if (c && c.returnView === 'groupDetail') {
          state.view = 'groupDetail'; renderApp();
        } else {
          state.view = 'messages'; loadMessages();
        }
      };
    });
    document.querySelectorAll('[data-chat-refresh]').forEach(function (b) {
      b.onclick = function () { b.disabled = true; loadGroupChat(); };
    });
    document.querySelectorAll('[data-chat-edit]').forEach(function (b) {
      b.onclick = function () {
        var c = state.messages.chat;
        if (!c) return;
        c.editId = b.dataset.chatEdit;
        renderApp();
        var input = document.getElementById('chat-edit-input');
        if (input) { input.focus(); input.select(); }
      };
    });
    document.querySelectorAll('[data-chat-edit-cancel]').forEach(function (b) {
      b.onclick = function () { if (state.messages.chat) state.messages.chat.editId = null; renderApp(); };
    });
    document.querySelectorAll('[data-chat-edit-form]').forEach(function (form) {
      form.onsubmit = function (e) {
        e.preventDefault();
        var input = document.getElementById('chat-edit-input');
        editGroupChatMessage(form.dataset.chatEditForm, input ? input.value : '');
      };
    });
    document.querySelectorAll('[data-chat-delete]').forEach(function (b) {
      b.onclick = function () { deleteGroupChatMessage(b.dataset.chatDelete); };
    });
    document.querySelectorAll('[data-emoji-toggle]').forEach(function (b) {
      b.onclick = function (e) {
        e.preventDefault();
        var panel = document.getElementById('chat-emoji-panel');
        if (!panel) return;
        panel.hidden = !panel.hidden;
        b.setAttribute('aria-expanded', panel.hidden ? 'false' : 'true');
      };
    });
    document.querySelectorAll('[data-emoji]').forEach(function (b) {
      b.onclick = function (e) {
        e.preventDefault();
        var input = document.getElementById('chat-body');
        if (!input) return;
        var emoji = b.dataset.emoji || '';
        var start = typeof input.selectionStart === 'number' ? input.selectionStart : input.value.length;
        var end = typeof input.selectionEnd === 'number' ? input.selectionEnd : start;
        if (input.value.length + emoji.length > 2000) { toast('Mesaj çok uzun.'); return; }
        input.value = input.value.slice(0, start) + emoji + input.value.slice(end);
        input.focus();
        var pos = start + emoji.length;
        try { input.setSelectionRange(pos, pos); } catch (err) {}
        var panel = document.getElementById('chat-emoji-panel');
        if (panel) panel.hidden = true;
        var toggle = document.querySelector('[data-emoji-toggle]');
        if (toggle) toggle.setAttribute('aria-expanded', 'false');
      };
    });
    var form = document.getElementById('chat-form');
    if (form) form.onsubmit = function (e) { e.preventDefault(); sendGroupChatMessage(); };
    var thread = document.getElementById('chat-thread');
    if (thread) thread.scrollTop = thread.scrollHeight;
  }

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
    return '<div class="prod-page-h"><div><button class="prod-linkbtn" type="button" data-view="kurumlar">← Kurumlar</button><p class="prod-eyebrow" style="margin-top:8px">İl geneli</p><h1 class="prod-title">Diğer kurumlar</h1><p class="prod-sub">İldeki ve diğer ilçelerdeki belediye ve muhtarlık hesapları.</p></div></div>' +
      (o.loading ? '<div class="prod-card"><div class="prod-empty">Kurumlar yükleniyor…</div></div>' :
        o.error ? '<div class="prod-card"><div class="prod-empty" style="color:#A33A2A">' + esc(o.error) + '</div></div>' :
        rows.length ? '<div class="prod-feed-list">' + rows.map(function (x) {
          return '<section class="prod-card prod-inst-card" data-other-inst-card="' + esc(x.id) + '" role="button" tabindex="0"><div class="prod-biz"><span class="prod-biz-ic">' + instAvatar(x) + '</span><div class="prod-biz-b"><b>' + esc(x.name) + ' <span class="prod-badge">' + (x.verified ? 'Onaylı kurum' : 'Kurum') + '</span></b><small>' + (x.kind === 'belediye' ? 'Belediye' : 'Muhtar') + ' · ' + esc(x.il) + ' / ' + esc(x.ilce) + '</small></div><button class="prod-btn ghost sm" type="button">Bilgileri gör</button></div></section>';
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
      var biz = await api('/rest/v1/businesses?select=id,name,kind&hood_id=eq.' + encodeURIComponent(h.id) + '&status=eq.active');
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
    return '<div class="prod-page-h"><div><p class="prod-eyebrow">Mahalle araçları</p><h1 class="prod-title">Widget</h1>' +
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
      all = (all || []).filter(function (g) { return groupBelongsToContext(g, ctx); });
      state.groups.roles = roles;
      state.groups.context = ctx;
      state.groups.all = all;
      state.groups.mine = all.filter(function (g) { return !!roles[g.id] || (ctx.kind !== 'resident' && ctx.kind !== 'guest'); });
      state.groups.discover = all.filter(function (g) { return (ctx.kind === 'resident' || ctx.kind === 'guest') && g.visibility === 'hood' && !roles[g.id]; });
      try {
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
    return '<div class="prod-page-h"><div><p class="prod-eyebrow">Mahalle toplulukları</p><h1 class="prod-title">Gruplarım</h1>' +
      '<p class="prod-sub">Üye olduğun gruplar ve mahallendeki açık topluluklar.</p></div>' +
      '<button class="prod-btn sm" data-group-new="1">+ Yeni grup</button></div>' +
      (g.formOpen ? '<section class="prod-card" style="margin-bottom:14px"><h2>Yeni grup</h2><form id="group-form">' +
        '<label class="prod-field"><span>Grup adı</span><input class="prod-input" id="group-name" maxlength="80" required placeholder="Örn. Site sakinleri"></label>' +
        '<div class="prod-row" style="gap:8px;align-items:flex-end"><label class="prod-field" style="flex:1"><span>Tür</span><select class="prod-select" id="group-kind">' +
          '<option value="topluluk">Topluluk</option><option value="site">Site yönetimi</option><option value="veli">Veli grubu</option><option value="okul">Okul</option><option value="hobi">Hobi</option><option value="diger">Diğer</option></select></label>' +
          '<label class="prod-field" style="flex:1"><span>Görünürlük</span><select class="prod-select" id="group-visibility">' +
          '<option value="hood">Mahalle (herkes görebilir)</option><option value="invite">Davetli</option><option value="private">Özel</option></select><small id="group-visibility-hint"></small></label></div>' +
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
    if (!kind || !vis) return;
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
    document.querySelectorAll('[data-group-open]').forEach(function (b) {
      b.onclick = function () { openGroupDetail(b.dataset.groupOpen); };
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

  async function openGroupDetail(id) {
    state.view = 'groupDetail';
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
        var rows = await api('/rest/v1/groups?select=id,name,description,kind,visibility,owner_id,created_at&id=eq.' + encodeURIComponent(id));
        group = rows && rows[0];
      }
      if (!group) throw new Error('Grup bulunamadı.');
      var members = await api('/rest/v1/rpc/group_members_detail', { method: 'POST', body: JSON.stringify({ p_group_id: id }) });
      var self = (members || []).filter(function (m) { return m.profile_id === state.session.user_id; })[0];
      var canManage = group.owner_id === state.session.user_id || !!(self && (self.role === 'kurucu' || self.role === 'yonetici'));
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

  async function openGroupSitePanel(groupId) {
    if (!state.groups.detail || state.groups.detail.group.id !== groupId) {
      await openGroupDetail(groupId);
    }
    if (!state.groups.detail) { toast('Grup bulunamadı.'); return; }
    var d = state.groups.detail;
    state.sitePanel = { groupId: groupId, group: d.group, tab: 'kasa', loading: true, error: '',
      canManage: !!d.canManage, isOwner: !!d.isOwner, isTeacher: !!((state.groups.members || []).filter(function (m) { return m.profile_id === state.session.user_id; })[0] || {}).is_teacher,
      ledger: [], editLedger: null, polls: [], votes: [], feedback: [], events: [], meetings: [], announcements: [], tasks: [], rsvps: [], buildings: [], units: [], unitNotices: [], dues: [], requests: [], students: [], attendanceDate: new Date().toISOString().slice(0, 10), attendance: [], forms: [], formResponses: [] };
    state.view = 'groupSite';
    renderApp();
    await loadSitePanel();
  }

  async function loadSitePanel() {
    var sp = state.sitePanel;
    var gid = sp.groupId;
    sp.loading = true; sp.error = '';
    renderApp();
    try {
      var base = '/rest/v1/';
      var q = '&group_id=eq.' + encodeURIComponent(gid);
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
      if (sp.group && sp.group.kind === 'veli') {
        try { sp.meetings = await api('/rest/v1/rpc/veli_meeting_slots', { method: 'POST', body: JSON.stringify({ p_group_id: gid }) }) || []; }
        catch (e) { sp.meetings = []; }
      } else { sp.meetings = []; }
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
      if (sp.group && sp.group.kind === 'site') {
        try { sp.shifts = await api('/rest/v1/rpc/group_shift_list', { method: 'POST', body: JSON.stringify({ p_group_id: gid }) }) || []; } catch (e) { sp.shifts = []; }
        sp.plates = [];
        if (sp.canManage) {
          try { sp.plates = await api('/rest/v1/rpc/group_plate_list', { method: 'POST', body: JSON.stringify({ p_group_id: gid, p_q: sp.plateQ || null, p_limit: 100 }) }) || []; } catch (e) { sp.plates = []; }
        }
      }
      if (sp.group && sp.group.kind === 'veli') {
        try {
          var cls = await Promise.all([
            api('/rest/v1/rpc/veli_students_list', { method: 'POST', body: JSON.stringify({ p_group_id: gid }) }),
            api('/rest/v1/rpc/veli_attendance_day', { method: 'POST', body: JSON.stringify({ p_group_id: gid, p_date: sp.attendanceDate || new Date().toISOString().slice(0, 10) }) }),
            api('/rest/v1/rpc/veli_forms_list', { method: 'POST', body: JSON.stringify({ p_group_id: gid }) }),
            api('/rest/v1/rpc/veli_form_responses_list', { method: 'POST', body: JSON.stringify({ p_group_id: gid }) })
          ]);
          sp.students = cls[0] || [];
          sp.attendance = cls[1] || [];
          sp.forms = cls[2] || [];
          sp.formResponses = cls[3] || [];
        } catch (e) { sp.students = []; sp.attendance = []; sp.forms = []; sp.formResponses = []; }
      }
    } catch (e) {
      sp.error = e.message || 'Site yönetimi verileri yüklenemedi.';
    } finally {
      sp.loading = false; renderApp();
      refreshUnreadNotifications();
    }
  }

  function renderGroupSite() {
    var sp = state.sitePanel;
    var g = sp.group;
    if (!g) return '<div class="prod-card"><div class="prod-empty">Grup yükleniyor…</div></div>';
    var isVeli = g.kind === 'veli';
    var members = state.groups.members || [];
    var balance = 0;
    sp.ledger.forEach(function (x) { balance += x.kind === 'income' ? Number(x.amount) || 0 : -(Number(x.amount) || 0); });
    var openPolls = sp.polls.filter(function (p) { return !p.closed; }).length;
    var pendingFeedback = sp.feedback.filter(function (f) { return f.status === 'new'; }).length;
    var tabs = [
      ['kasa', isVeli ? 'Sınıf Kasası' : 'Kasa ve Harcamalar', 'bank'],
      ['duyuru', 'Duyurular', 'bell'],
      ['gorev', isVeli ? 'Ödev & Görevler' : 'Görevler', 'check'],
      ['anket', 'Anketler', 'layers'],
      ['gorus', 'Öneri & Şikayet', 'message'],
      ['toplanti', 'Toplantı & Etkinlik', 'calendar']
    ];
    if (!isVeli) tabs.unshift(['birim', 'Bina & Daire', 'home']);
    if (!isVeli) tabs.push(['hizmet', 'Aidat & Talepler', 'bank']);
    if (!isVeli) tabs.push(['vardiya', 'Güvenlik Vardiyası', 'calendar']);
    if (!isVeli && sp.canManage) tabs.push(['plaka', 'Plaka Defteri', 'shield']);
    if (isVeli) tabs.push(['gorusme', 'Veli Görüşmeleri', 'users']);
    if (isVeli) tabs.push(['sinif', 'Sınıf & Yoklama', 'users']);
    var tabHtml = '<div class="site-admin-tabs">' + tabs.map(function (t) {
      return '<button type="button" class="site-admin-tab' + (sp.tab === t[0] ? ' on' : '') + '" data-site-tab="' + t[0] + '">' + icon(t[2], 15) + '<span>' + t[1] + '</span>' +
        (t[0] === 'anket' && openPolls ? '<b>' + openPolls + '</b>' : '') +
        (t[0] === 'gorus' && pendingFeedback ? '<b>' + pendingFeedback + '</b>' : '') + '</button>';
    }).join('') + '</div>';
    var content = '';
    if (sp.loading) content = '<section class="prod-card"><div class="prod-empty">' + (isVeli ? 'Veli grubu' : 'Site yönetimi') + ' verileri yükleniyor…</div></section>';
    else if (sp.error) content = '<section class="prod-card"><p class="prod-error">' + esc(sp.error) + '</p></section>';
    else if (sp.tab === 'birim') content = renderSiteStructure();
    else if (sp.tab === 'hizmet') content = renderSiteServices();
    else if (sp.tab === 'kasa') content = renderSiteLedger();
    else if (sp.tab === 'duyuru') content = renderSiteAnnouncements();
    else if (sp.tab === 'gorev') content = renderSiteTasks();
    else if (sp.tab === 'anket') content = renderSitePolls();
    else if (sp.tab === 'gorus') content = renderSiteFeedback();
    else if (sp.tab === 'vardiya') content = renderSiteShifts();
    else if (sp.tab === 'plaka') content = renderSitePlates();
    else if (sp.tab === 'gorusme') content = renderVeliMeetings();
    else if (sp.tab === 'sinif') content = renderVeliClass();
    else content = renderSiteEvents();
    return '<div class="site-admin">' +
      '<div class="site-admin-head"><div class="site-admin-logo">' + icon(isVeli ? 'users' : 'bank', 24) + '</div>' +
        '<div class="site-admin-head-b"><p class="prod-eyebrow">' + (isVeli ? 'Veli grubu yönetimi paneli' : 'Site yönetimi paneli') + '</p><h1>' + esc(g.name) + '</h1>' +
        '<p class="prod-sub">' + members.length + ' üye · ' + (sp.canManage ? 'Yönetici görünümü' : 'Üye görünümü') + '</p></div>' +
        '<button class="prod-btn ghost sm" data-site-back="1">← Gruba dön</button></div>' +
      '<div class="site-kpis">' +
        '<div class="site-kpi"><span>' + (isVeli ? 'Sınıf kasası' : 'Kasa bakiyesi') + '</span><b>' + siteMoney(balance) + '</b><small>Gelir − gider</small></div>' +
        '<div class="site-kpi"><span>' + (isVeli ? 'Veli sayısı' : 'Grup üyesi') + '</span><b>' + members.length + '</b><small>' + (isVeli ? 'Aktif veli' : 'Aktif sakin') + '</small></div>' +
        '<div class="site-kpi"><span>Açık anket</span><b>' + openPolls + '</b><small>' + sp.polls.length + ' toplam anket</small></div>' +
        '<div class="site-kpi"><span>Bekleyen talep</span><b>' + pendingFeedback + '</b><small>' + sp.feedback.length + ' toplam kayıt</small></div>' +
      '</div>' + tabHtml + '<div class="site-admin-content">' + content + '</div></div>';
  }

  function renderSiteStructure() {
    var sp = state.sitePanel;
    var canManage = sp.canManage;
    var buildings = sp.buildings || [];
    var units = sp.units || [];
    var notices = sp.unitNotices || [];
    var members = (state.groups.members || []).filter(function (m) { return m.status === 'active'; });
    var assigned = units.filter(function (u) { return u.resident_id; }).length;
    var unitOptions = units.map(function (u) { return '<option value="' + u.unit_id + '">' + esc(u.building_name) + ' · Daire ' + esc(u.unit_no) + '</option>'; }).join('');

    if (!canManage) {
      var myCards = units.length ? units.map(function (u) {
        return '<section class="prod-card site-unit-card mine"><span class="site-unit-ic">🏠</span><div><h3>' + esc(u.building_name) + ' · Daire ' + esc(u.unit_no) + '</h3><p class="prod-sub" style="margin:3px 0 0">' + (u.floor ? esc(u.floor) + ' · ' : '') + 'Daire sorumlusu: ' + esc(publicName(u.resident_display || 'Sen')) + '</p></div></section>';
      }).join('') : '<section class="prod-card"><div class="prod-empty"><b>Henüz bir daireye atanmadın</b>Site yöneticisi daire atamasını yaptığında burada görünecek.</div></section>';
      var noticeCards = notices.length ? notices.map(function (n) {
        return '<section class="prod-card group-ann-card"><div class="group-ann-head"><div><span class="site-type-pill">' + esc(n.target_type === 'all' ? 'Tüm site' : n.target_type === 'building' ? n.building_name || 'Bina' : n.unit_no ? 'Daire ' + n.unit_no : 'Daire') + '</span><h3>' + esc(n.title) + '</h3><small>' + esc(publicName(n.creator_display || 'Yönetici')) + ' · ' + siteDateTime(n.created_at) + '</small></div></div>' + (n.body ? '<p class="group-ann-body">' + esc(n.body) + '</p>' : '') + '</section>';
      }).join('') : '<section class="prod-card"><div class="prod-empty">Henüz daire bilgilendirmesi yok.</div></section>';
      return '<div class="site-admin-grid"><div class="prod-feed-list"><div class="site-structure-stats"><div><b>' + units.length + '</b><span>Dairem</span></div><div><b>' + notices.length + '</b><span>Bilgilendirme</span></div></div>' + myCards + '<p class="prod-eyebrow" style="margin:14px 0 6px">Daire bilgilendirmeleri</p>' + noticeCards + '</div></div>';
    }

    var buildingCards = buildings.length ? buildings.map(function (b) {
      var bu = units.filter(function (u) { return u.building_id === b.building_id; });
      var rows = bu.length ? bu.map(function (u) {
        var opts = '<option value="">Atanmamış</option>' + members.map(function (m) {
          return '<option value="' + m.profile_id + '"' + (u.resident_id === m.profile_id ? ' selected' : '') + '>' + esc(publicName(m.display_name)) + ' · ' + esc(m.user_no) + '</option>';
        }).join('');
        return '<div class="site-unit-row"><div><b>Daire ' + esc(u.unit_no) + '</b><small>' + (u.floor ? esc(u.floor) + ' · ' : '') + (u.resident_display ? esc(publicName(u.resident_display)) : 'Atanmamış') + '</small></div><select class="prod-select site-unit-assign" data-unit-assign="' + u.unit_id + '">' + opts + '</select></div>';
      }).join('') : '<p class="prod-note">Bu binada henüz daire yok.</p>';
      return '<section class="prod-card site-building-card"><div class="site-building-head"><div><h3>🏢 ' + esc(b.name) + '</h3><small>' + Number(b.unit_count || 0) + ' daire · ' + Number(b.assigned_count || 0) + ' atama</small></div><button class="prod-linkbtn site-danger-link" type="button" data-building-delete="' + b.building_id + '">Binayı sil</button></div><div class="site-unit-list">' + rows + '</div></section>';
    }).join('') : '<section class="prod-card"><div class="prod-empty"><b>Henüz bina yok</b>Önce bina ekleyerek daireleri oluştur.</div></section>';

    var buildingOptions = buildings.map(function (b) { return '<option value="' + b.building_id + '">' + esc(b.name) + '</option>'; }).join('');
    var forms = '<section class="prod-card site-form-card"><h2>Bina ekle</h2><p class="prod-sub" style="margin-top:-4px">Bir sitede en fazla 30 bina kaydı olabilir.</p><form id="site-building-form"><label class="prod-field"><span>Bina adı</span><input class="prod-input" id="site-building-name" maxlength="80" required placeholder="Örn. A Blok"></label><button class="prod-btn" type="submit">Bina ekle</button></form></section>' +
      '<section class="prod-card site-form-card"><h2>Daire ekle</h2><p class="prod-sub" style="margin-top:-4px">Toplam 500 daire sınırı vardır.</p><form id="site-units-form"><label class="prod-field"><span>Bina</span><select class="prod-select" id="site-unit-building" required>' + buildingOptions + '</select></label><div class="prod-row" style="gap:8px;align-items:flex-start"><label class="prod-field" style="flex:1"><span>Başlangıç no</span><input class="prod-input" type="number" id="site-unit-start" min="1" value="1" required></label><label class="prod-field" style="flex:1"><span>Adet</span><input class="prod-input" type="number" id="site-unit-count" min="1" max="100" value="10" required></label><label class="prod-field" style="flex:1"><span>Kat</span><input class="prod-input" id="site-unit-floor" maxlength="20" placeholder="Örn. 3"></label></div><button class="prod-btn" type="submit">Daireleri oluştur</button></form></section>' +
      '<section class="prod-card site-form-card"><h2>Daire bilgilendirmesi gönder</h2><p class="prod-sub" style="margin-top:-4px">Yalnızca hedef dairelerin sorumlularına bildirim gider.</p><form id="site-unit-notice-form"><label class="prod-field"><span>Başlık</span><input class="prod-input" id="site-notice-title" maxlength="160" required></label><label class="prod-field"><span>Mesaj</span><textarea class="prod-textarea" id="site-notice-body" rows="3" maxlength="3000"></textarea></label><label class="prod-field"><span>Hedef</span><select class="prod-select" id="site-notice-target"><option value="all">Tüm site</option><option value="building">Belirli bina</option><option value="unit">Belirli daire</option></select></label><label class="prod-field" id="site-notice-building-wrap" style="display:none"><span>Bina</span><select class="prod-select" id="site-notice-building">' + buildingOptions + '</select></label><label class="prod-field" id="site-notice-unit-wrap" style="display:none"><span>Daire</span><select class="prod-select" id="site-notice-unit">' + unitOptions + '</select></label><button class="prod-btn" type="submit">Bilgilendirmeyi gönder</button></form></section>';

    var noticeCards = notices.length ? notices.map(function (n) {
      var target = n.target_type === 'all' ? 'Tüm site' : n.target_type === 'building' ? (n.building_name || 'Bina') : (n.unit_no ? 'Daire ' + n.unit_no : 'Daire');
      return '<div class="site-notice-row"><div><b>' + esc(n.title) + '</b><small>' + esc(target) + ' · ' + esc(publicName(n.creator_display || 'Yönetici')) + ' · ' + siteDateTime(n.created_at) + '</small>' + (n.body ? '<p>' + esc(n.body) + '</p>' : '') + '</div></div>';
    }).join('') : '<p class="prod-note">Henüz daire bilgilendirmesi gönderilmedi.</p>';

    var stats = '<div class="site-structure-stats"><div><b>' + buildings.length + '</b><span>Bina / 30</span></div><div><b>' + units.length + '</b><span>Daire / 500</span></div><div><b>' + assigned + '</b><span>Atanmış daire</span></div><div><b>' + (units.length - assigned) + '</b><span>Boş daire</span></div><div><b>' + notices.length + '</b><span>Bilgilendirme</span></div></div>';
    return '<div class="site-admin-grid"><div class="prod-feed-list">' + stats + buildingCards + '<section class="prod-card"><h2>Daire bilgilendirme geçmişi</h2>' + noticeCards + '</section></div>' + forms + '</div>';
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
      return '<div class="site-due-row"><div><b>' + esc(d.building_name) + ' · Daire ' + esc(d.unit_no) + '</b><small>' + esc(sitePeriodLabel(d.period)) + ' · ' + esc(publicName(d.resident_display || 'Atanmamış')) + (d.due_date ? ' · Son ödeme: ' + siteDate(d.due_date) : '') + '</small></div>' +
        '<div class="site-due-side"><strong>' + siteMoney(d.amount) + '</strong><span class="site-status-pill ' + (isPaid ? 'resolved' : 'new') + '">' + (isPaid ? 'Ödendi' : 'Bekliyor') + '</span>' +
        (canManage && !isPaid ? '<button class="prod-linkbtn" type="button" data-due-paid="' + d.due_id + '">Ödendi işaretle</button>' : '') + '</div></div>';
    }).join('') : '<div class="prod-empty" style="padding:16px">Bu dönem için aidat kaydı yok.</div>';

    var requestCards = requests.length ? requests.map(function (r) {
      return '<div class="site-request-card"><div class="site-request-head"><div><span class="site-status-pill ' + (r.status === 'open' ? 'new' : r.status === 'resolved' ? 'resolved' : 'reviewing') + '">' + esc(requestStatus[r.status] || r.status) + '</span><span class="site-request-priority ' + r.priority + '">' + esc(priorityLabel[r.priority] || r.priority) + '</span><h3>' + esc(r.title) + '</h3><small>' + esc(categoryLabel[r.category] || r.category) + ' · ' + esc(publicName(r.creator_display || 'Sakin')) + (r.building_name ? ' · ' + esc(r.building_name) + (r.unit_no ? ' / ' + esc(r.unit_no) : '') : '') + ' · ' + siteDateTime(r.created_at) + '</small></div></div>' +
        (r.description ? '<p class="prod-sub" style="margin:7px 0 0">' + esc(r.description) + '</p>' : '') +
        (r.manager_note ? '<p class="site-request-note">Yönetici notu: ' + esc(r.manager_note) + '</p>' : '') +
        (canManage ? '<div class="site-request-manage"><select class="prod-select" data-request-status="' + r.request_id + '"><option value="open"' + (r.status === 'open' ? ' selected' : '') + '>Açık</option><option value="in_progress"' + (r.status === 'in_progress' ? ' selected' : '') + '>İşlemde</option><option value="resolved"' + (r.status === 'resolved' ? ' selected' : '') + '>Çözüldü</option><option value="closed"' + (r.status === 'closed' ? ' selected' : '') + '>Kapatıldı</option></select><input class="prod-input" id="request-note-' + r.request_id + '" maxlength="300" placeholder="Yönetici notu" value="' + esc(r.manager_note || '') + '"><button class="prod-btn sm" type="button" data-request-update="' + r.request_id + '">Kaydet</button></div>' : '') + '</div>';
    }).join('') : '<div class="prod-empty" style="padding:16px">Henüz talep yok.</div>';

    var managerForms = canManage ? '<section class="prod-card site-form-card"><h2>Aidat dönemi oluştur</h2><p class="prod-sub" style="margin-top:-4px">Tüm daireler için aylık aidat borcu oluşturur.</p><form id="site-dues-form"><label class="prod-field"><span>Dönem</span><input class="prod-input" type="month" id="dues-period" value="' + new Date().toISOString().slice(0, 7) + '" required></label><div class="prod-row" style="gap:8px;align-items:flex-start"><label class="prod-field" style="flex:1"><span>Daire aidatı (₺)</span><input class="prod-input" type="number" id="dues-amount" min="1" step="0.01" required placeholder="500"></label><label class="prod-field" style="flex:1"><span>Son ödeme</span><input class="prod-input" type="date" id="dues-due"></label></div><button class="prod-btn" type="submit">Aidatları oluştur</button></form><button class="prod-linkbtn" type="button" data-dues-remind="1">Bekleyenlere hatırlatma gönder</button></section>' : '';
    var requestForm = '<section class="prod-card site-form-card"><h2>Arıza / talep bildir</h2><p class="prod-sub" style="margin-top:-4px">Site yönetimine ilet; durum değiştiğinde bildirim al.</p><form id="site-request-form"><label class="prod-field"><span>Başlık</span><input class="prod-input" id="request-title" maxlength="160" required></label><label class="prod-field"><span>Açıklama</span><textarea class="prod-textarea" id="request-desc" rows="3" maxlength="2000"></textarea></label><div class="prod-row" style="gap:8px;align-items:flex-start"><label class="prod-field" style="flex:1"><span>Kategori</span><select class="prod-select" id="request-category"><option value="ariza">Arıza</option><option value="temizlik">Temizlik</option><option value="guvenlik">Güvenlik</option><option value="diger">Diğer</option></select></label><label class="prod-field" style="flex:1"><span>Öncelik</span><select class="prod-select" id="request-priority"><option value="normal">Normal</option><option value="low">Düşük</option><option value="high">Yüksek</option><option value="urgent">Acil</option></select></label></div><label class="prod-field"><span>Daire <small>isteğe bağlı</small></span><select class="prod-select" id="request-unit"><option value="">Ortak alan / genel</option>' + selectedUnits + '</select></label><button class="prod-btn" type="submit">Talebi gönder</button></form></section>';

    return '<div class="site-admin-grid"><div class="prod-feed-list">' + stats + '<section class="prod-card"><div class="prod-row" style="justify-content:space-between;align-items:center"><h2 style="margin:0">Aidatlar</h2><span class="prod-badge">' + dues.length + ' kayıt</span></div>' + dueRows + '</section><section class="prod-card"><h2>Arıza ve talepler</h2>' + requestCards + '</section></div>' + managerForms + requestForm + '</div>';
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
    var form = sp.canManage ? '<section class="prod-card site-form-card"><h2>' + (edit ? 'Kasa kaydını düzenle' : 'Yeni hareket') + '</h2><p class="prod-sub" style="margin-top:-4px">' + (edit ? 'Kaydı güncelle veya vazgeç.' : 'Gelir veya gider kaydı ekle.') + '</p><form id="site-ledger-form">' +
      '<div class="prod-row" style="gap:8px;align-items:flex-start"><label class="prod-field" style="flex:1"><span>Tür</span><select class="prod-select" id="site-ledger-kind"><option value="income"' + (edit && edit.kind === 'income' ? ' selected' : '') + '>Gelir</option><option value="expense"' + (edit && edit.kind === 'expense' ? ' selected' : '') + '>Gider</option></select></label>' +
      '<label class="prod-field" style="flex:1"><span>Tutar (₺)</span><input class="prod-input" type="number" id="site-ledger-amount" min="0.01" step="0.01" required value="' + (edit ? esc(edit.amount) : '') + '"></label></div>' +
      '<label class="prod-field"><span>Açıklama</span><input class="prod-input" id="site-ledger-title" maxlength="120" required value="' + (edit ? esc(edit.title) : '') + '" placeholder="Örn. Aidat tahsilatı"></label>' +
      '<div class="prod-row" style="gap:8px;align-items:flex-start"><label class="prod-field" style="flex:1"><span>Tarih</span><input class="prod-input" type="date" id="site-ledger-date" value="' + (edit ? esc(edit.entry_date) : new Date().toISOString().slice(0, 10)) + '"></label>' +
      '<label class="prod-field" style="flex:1"><span>Not</span><input class="prod-input" id="site-ledger-note" maxlength="200" value="' + (edit ? esc(edit.note || '') : '') + '" placeholder="İsteğe bağlı"></label></div>' +
      '<div class="prod-row"><button class="prod-btn" type="submit">' + (edit ? 'Güncelle' : 'Hareketi kaydet') + '</button>' + (edit ? '<button class="prod-btn ghost" type="button" data-ledger-cancel="1">Vazgeç</button>' : '') + '</div></form></section>' : '';
    return '<div class="site-admin-grid"><section class="prod-card site-main-card"><div class="site-section-head"><div><p class="prod-eyebrow" style="margin:0 0 2px">Mali özet</p><h2 style="margin:0">' + (state.sitePanel.group && state.sitePanel.group.kind === 'veli' ? 'Sınıf kasası hareketleri' : 'Kasa hareketleri') + '</h2></div><span class="prod-badge">' + sp.ledger.length + ' kayıt</span></div>' +
      '<div class="site-kasa-mini"><div><span>Gelir</span><b class="in">' + siteMoney(income) + '</b></div><div><span>Gider</span><b class="out">' + siteMoney(expense) + '</b></div><div><span>Bakiye</span><b>' + siteMoney(total) + '</b></div></div>' +
      '<div class="site-table"><div class="site-table-head"><span>Tarih</span><span>Açıklama</span><span>Tür</span><span>Tutar</span><span>İşlem</span></div>' + rows + '</div></section>' + form + '</div>';
  }

  function renderSiteAnnouncements() {
    var sp = state.sitePanel;
    var canPublish = sp.canManage || sp.isTeacher;
    var list = sp.announcements || [];
    var cards = list.length ? list.map(function (a) {
      return '<section class="prod-card group-ann-card' + (a.pinned ? ' pinned' : '') + '"><div class="group-ann-head"><div><span class="site-type-pill">' + (a.pinned ? '📌 Sabit duyuru' : 'Duyuru') + '</span><h3>' + esc(a.title) + '</h3><small>' + esc(publicName(a.creator_display || 'Yönetici')) + ' · ' + siteDateTime(a.created_at) + '</small></div>' +
        (canPublish ? '<div class="group-ann-actions"><button class="prod-linkbtn" type="button" data-ann-pin="' + a.id + '" data-pinned="' + (a.pinned ? '1' : '0') + '">' + (a.pinned ? 'Sabit kaldır' : 'Sabitle') + '</button><button class="prod-linkbtn site-danger-link" type="button" data-ann-delete="' + a.id + '">Sil</button></div>' : '') + '</div>' +
        (a.body ? '<p class="group-ann-body">' + esc(a.body) + '</p>' : '') + '</section>';
    }).join('') : '<section class="prod-card"><div class="prod-empty"><b>Henüz duyuru yok</b>' + (canPublish ? 'İlk duyuruyu yayınlayarak grubu bilgilendir.' : 'Yönetici duyuru yayınladığında burada görünecek.') + '</div></section>';
    var form = canPublish ? '<section class="prod-card site-form-card"><h2>Yeni duyuru</h2><p class="prod-sub" style="margin-top:-4px">Grubun tamamına görünür ve bildirim gönderilir.</p><form id="group-announcement-form">' +
      '<label class="prod-field"><span>Başlık</span><input class="prod-input" id="ann-title" maxlength="160" required placeholder="Örn. Asansör bakımı hakkında"></label>' +
      '<label class="prod-field"><span>Duyuru metni</span><textarea class="prod-textarea" id="ann-body" rows="5" maxlength="5000" placeholder="Duyuru detayları…"></textarea></label>' +
      '<label class="prod-consent"><input type="checkbox" id="ann-pinned"><span>Önemli — panonun üstüne sabitle</span></label><button class="prod-btn" type="submit">Duyuruyu yayınla</button></form></section>' : '';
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
    var form = canPublish ? '<section class="prod-card site-form-card"><h2>' + (state.sitePanel.group && state.sitePanel.group.kind === 'veli' ? 'Yeni ödev / görev' : 'Yeni görev') + '</h2><p class="prod-sub" style="margin-top:-4px">Sorumluluk ver, ilerlemeyi takip et.</p><form id="group-task-form">' +
      '<label class="prod-field"><span>Başlık</span><input class="prod-input" id="task-title" maxlength="160" required placeholder="Örn. Merdiven temizliği"></label>' +
      '<label class="prod-field"><span>Detay</span><textarea class="prod-textarea" id="task-desc" rows="3" maxlength="2000"></textarea></label>' +
      '<div class="prod-row" style="gap:8px;align-items:flex-start"><label class="prod-field" style="flex:1"><span>Son tarih</span><input class="prod-input" type="date" id="task-due" min="' + today + '"></label>' +
      '<label class="prod-field" style="flex:1"><span>Kime?</span><select class="prod-select" id="task-assigned"><option value="">Tüm grup</option>' + members.map(function (m) { return '<option value="' + m.profile_id + '">' + esc(publicName(m.display_name)) + '</option>'; }).join('') + '</select></label></div>' +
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
      '<label class="prod-field"><span>Görevli</span><input class="prod-input" id="shift-person" maxlength="80" required placeholder="Örn. Ahmet Bey"></label>' +
      '<div class="prod-row" style="gap:8px"><label class="prod-field" style="flex:1"><span>Tarih</span><input class="prod-input" type="date" id="shift-date" value="' + today + '" required></label>' +
      '<label class="prod-field" style="flex:1"><span>Başlangıç</span><input class="prod-input" type="time" id="shift-start" value="08:00" required></label>' +
      '<label class="prod-field" style="flex:1"><span>Bitiş</span><input class="prod-input" type="time" id="shift-end" value="16:00" required></label></div>' +
      '<label class="prod-field"><span>Not</span><input class="prod-input" id="shift-note" maxlength="200" placeholder="İsteğe bağlı"></label>' +
      '<button class="prod-btn" type="submit">Vardiyayı ekle</button></form></section>' : '';
    return '<div class="site-admin-grid"><div class="prod-feed-list">' + cards + '</div>' + form + '</div>';
  }

  function renderSitePlates() {
    var sp = state.sitePanel;
    var list = sp.plates || [];
    var rows = list.length ? list.map(function (x) {
      return '<div class="site-log-row"><div><span class="site-type-pill">' + (x.direction === 'giris' ? 'Giriş' : 'Çıkış') + '</span> <b>' + esc(x.plate || '—') + '</b>' + (x.person_name ? ' · ' + esc(x.person_name) : '') +
        '<small>' + esc(siteDateTime(x.created_at)) + (x.note ? ' · ' + esc(x.note) : '') + '</small></div><button class="prod-linkbtn site-danger-link" type="button" data-plate-delete="' + x.id + '">Sil</button></div>';
    }).join('') : '<div class="prod-empty"><b>Kayıt yok</b>Giren veya çıkan araç ve ziyaretçileri buraya yaz.</div>';
    return '<div class="site-admin-grid"><div class="prod-feed-list"><section class="prod-card"><form id="plate-search-form" class="prod-row" style="gap:8px"><input class="prod-input" id="plate-q" value="' + esc(sp.plateQ || '') + '" placeholder="Plaka veya kişi ara" style="flex:1"><button class="prod-btn ghost sm" type="submit">Ara</button></form></section>' +
      '<section class="prod-card">' + rows + '</section>' +
      '<section class="prod-card"><p class="prod-sub">Bu defter yalnızca yöneticiye görünür, yalnızca metin tutar ve son 90 günü gösterir.</p><button class="prod-linkbtn site-danger-link" type="button" data-plate-purge="1">90 günden eski kayıtları kalıcı sil</button></section></div>' +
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
      await api('/rest/v1/rpc/group_shift_add', { method: 'POST', body: JSON.stringify({ p_group_id: state.sitePanel.groupId, p_date: v('shift-date'), p_start: v('shift-start'), p_end: v('shift-end'), p_person: v('shift-person'), p_note: v('shift-note') }) });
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
    var form = sp.canManage ? '<section class="prod-card site-form-card"><h2>Yeni anket</h2><p class="prod-sub" style="margin-top:-4px">Grup üyelerinin oyuna sun.</p><form id="site-poll-form">' +
      '<label class="prod-field"><span>Soru</span><input class="prod-input" id="site-poll-question" maxlength="160" required placeholder="Örn. Asansör bakımı yapılsın mı?"></label>' +
      '<label class="prod-field"><span>Seçenekler <small>her satıra bir seçenek, en az 2</small></span><textarea class="prod-textarea" id="site-poll-options" rows="4" required placeholder="Evet&#10;Hayır&#10;Fikrim yok"></textarea></label>' +
      '<label class="prod-consent"><input type="checkbox" id="site-poll-custom"><span>Yazılı cevap seçeneği ekle</span></label>' +
      '<button class="prod-btn" type="submit">Anketi aç</button></form></section>' : '';
    return '<div class="site-admin-grid"><div class="prod-feed-list">' + list + '</div>' + form + '</div>';
  }

  function renderSiteFeedback() {
    var sp = state.sitePanel;
    var kinds = { suggestion: 'Öneri', complaint: 'Şikayet' };
    var statuses = { new: 'Yeni', reviewing: 'İnceleniyor', resolved: 'Çözüldü' };
    var list = sp.feedback.length ? sp.feedback.map(function (x) {
      var publication = x.published ? '<span class="site-status-pill resolved">Yayında</span>' : '<span class="site-status-pill new">Onay bekliyor</span>';
      return '<section class="prod-card site-feedback-card"><div class="site-item-head"><div><div class="site-badge-line">' + publication + '<span class="site-status-pill ' + x.status + '">' + esc(statuses[x.status] || x.status) + '</span></div><h3>' + (x.kind === 'complaint' ? '⚠️ ' : '💡 ') + esc(x.title) + '</h3><small>' + esc(kinds[x.kind] || '') + ' · ' + siteDate(x.created_at) + (x.published_at ? ' · Yayın: ' + siteDate(x.published_at) : '') + '</small></div>' +
        (sp.canManage ? '<div class="site-feedback-actions">' +
          '<button class="prod-linkbtn ' + (x.published ? 'site-danger-link' : '') + '" data-feedback-publish="' + x.id + '" data-feedback-published="' + (x.published ? '1' : '0') + '">' + (x.published ? 'Yayından kaldır' : 'Yayınla') + '</button>' +
          '<select class="prod-select site-status-select" data-feedback-status="' + x.id + '"><option value="new"' + (x.status === 'new' ? ' selected' : '') + '>Yeni</option><option value="reviewing"' + (x.status === 'reviewing' ? ' selected' : '') + '>İnceleniyor</option><option value="resolved"' + (x.status === 'resolved' ? ' selected' : '') + '>Çözüldü</option></select></div>' : '') + '</div>' +
        (x.body ? '<p class="prod-sub" style="margin:8px 0 0">' + esc(x.body) + '</p>' : '') + '</section>';
    }).join('') : '<section class="prod-card"><div class="prod-empty">Henüz öneri veya şikayet yok.</div></section>';
    var form = '<section class="prod-card site-form-card"><h2>Öneri / şikayet gönder</h2><p class="prod-sub" style="margin-top:-4px">Site yönetimine iletmek istediğin konuyu yaz. Gönderin yönetici onayından sonra gruba yayınlanır.</p><form id="site-feedback-form">' +
      '<label class="prod-field"><span>Tür</span><select class="prod-select" id="site-feedback-kind"><option value="suggestion">Öneri</option><option value="complaint">Şikayet</option></select></label>' +
      '<label class="prod-field"><span>Başlık</span><input class="prod-input" id="site-feedback-title" maxlength="120" required></label>' +
      '<label class="prod-field"><span>Detay</span><textarea class="prod-textarea" id="site-feedback-body" rows="4" maxlength="1000"></textarea></label>' +
      '<button class="prod-btn" type="submit">Gönder</button></form>' +
      '<p class="prod-note">' + (sp.canManage ? 'Yayınla dediğin kayıtlar tüm grup üyelerine görünür.' : 'Yalnızca kendi gönderilerini ve yöneticinin yayınladığı kayıtları görürsün.') + '</p></section>';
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
    var attendance = sp.attendance || [];
    var forms = sp.forms || [];
    var responses = sp.formResponses || [];
    var members = (state.groups.members || []).filter(function (m) { return m.status === 'active'; });
    var attMap = {};
    attendance.forEach(function (a) { attMap[a.student_id] = a; });
    var today = sp.attendanceDate || new Date().toISOString().slice(0, 10);
    var present = attendance.filter(function (a) { return a.status === 'present'; }).length;
    var absent = attendance.filter(function (a) { return a.status === 'absent' || a.status === 'late' || a.status === 'excused'; }).length;
    var attLabels = { present: 'Var', absent: 'Yok', late: 'Geç', excused: 'İzinli' };
    var attClass = { present: 'present', absent: 'absent', late: 'late', excused: 'excused' };
    var childrenForParent = students; // parent RPC already filters own children

    var roster = students.length ? students.map(function (s) {
      var a = attMap[s.student_id];
      var statuses = canManage ? ['present','absent','late','excused'].map(function (st) {
        return '<button type="button" class="att-btn ' + attClass[st] + (a && a.status === st ? ' on' : '') + '" data-att-student="' + s.student_id + '" data-att-status="' + st + '">' + attLabels[st] + '</button>';
      }).join('') : (a ? '<span class="att-result ' + attClass[a.status] + '">' + attLabels[a.status] + '</span>' : '<span class="att-result">İşaretlenmedi</span>');
      return '<div class="veli-student-row"><div><b>' + esc(s.full_name) + '</b><small>' + esc(publicName(s.parent_display || 'Veli atanmadı')) + (s.parent_no ? ' · ' + esc(s.parent_no) : '') + '</small></div>' +
        '<div class="att-actions">' + statuses + '</div>' +
        (canManage ? '<button class="prod-linkbtn site-danger-link" type="button" data-student-delete="' + s.student_id + '">Sil</button>' : '') + '</div>';
    }).join('') : '<div class="prod-empty" style="padding:16px">' + (canManage ? 'Henüz öğrenci eklenmedi.' : 'Sınıf listesinde kaydınız yok.') + '</div>';

    var teacherStudentForm = canManage ? '<section class="prod-card site-form-card"><h2>Öğrenci ekle</h2><p class="prod-sub" style="margin-top:-4px">Öğrenciyi bir veliyle eşleştir; veli yalnızca kendi çocuğunu görür.</p><form id="veli-student-form"><label class="prod-field"><span>Öğrenci adı</span><input class="prod-input" id="veli-student-name" maxlength="80" required placeholder="Örn. Elif Yılmaz"></label><label class="prod-field"><span>Veli</span><select class="prod-select" id="veli-student-parent"><option value="">Veli seçilmedi</option>' + members.map(function (m) { return '<option value="' + m.profile_id + '">' + esc(publicName(m.display_name)) + ' · ' + esc(m.user_no) + '</option>'; }).join('') + '</select></label><button class="prod-btn" type="submit">Öğrenciyi ekle</button></form></section>' : '';

    var formCreate = canManage ? '<section class="prod-card site-form-card"><h2>İzin formu oluştur</h2><p class="prod-sub" style="margin-top:-4px">Veliler her öğrenci için onay/red yanıtı verir.</p><form id="veli-form-create"><label class="prod-field"><span>Form başlığı</span><input class="prod-input" id="veli-form-title" maxlength="160" required placeholder="Örn. Müze gezisi izin formu"></label><label class="prod-field"><span>Açıklama</span><textarea class="prod-textarea" id="veli-form-desc" rows="3" maxlength="3000"></textarea></label><div class="prod-row" style="gap:8px;align-items:flex-start"><label class="prod-field" style="flex:1"><span>Etkinlik tarihi</span><input class="prod-input" type="date" id="veli-form-event"></label><label class="prod-field" style="flex:1"><span>Son yanıt</span><input class="prod-input" type="date" id="veli-form-due"></label></div><button class="prod-btn" type="submit">Formu yayınla</button></form></section>' : '';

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

    var teacherAttendance = canManage ? '<div class="veli-attendance-date"><label class="prod-field" style="max-width:220px"><span>Yoklama tarihi</span><input class="prod-input" type="date" id="veli-class-date" value="' + today + '"></label></div>' : '<div class="veli-attendance-date"><span class="prod-badge">Yoklama: ' + siteDate(today) + '</span></div>';

    return '<div class="site-admin-grid"><div class="prod-feed-list"><section class="prod-card"><div class="prod-row" style="justify-content:space-between;align-items:center"><h2 style="margin:0">Yoklama ve sınıf</h2><span class="prod-badge">' + students.length + ' öğrenci</span></div>' + teacherAttendance + '<div class="site-structure-stats" style="margin-top:8px"><div><b>' + present + '</b><span>Var</span></div><div><b>' + absent + '</b><span>Devamsız / geç</span></div><div><b>' + forms.length + '</b><span>İzin formu</span></div></div><div class="veli-student-list">' + roster + '</div></section>' + formCards + '</div>' + teacherStudentForm + formCreate + '</div>';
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
    var form = canManage ? '<section class="prod-card site-form-card"><h2>Görüşme saatleri oluştur</h2><p class="prod-sub" style="margin-top:-4px">Gün ve saat aralığını belirle; sistem seçtiğin aralıkta randevu saatleri oluşturur.</p><form id="veli-meeting-form">' +
      '<label class="prod-field"><span>Tarih</span><input class="prod-input" type="date" id="veli-meet-date" min="' + today + '" value="' + today + '" required></label>' +
      '<div class="prod-row" style="gap:8px;align-items:flex-start"><label class="prod-field" style="flex:1"><span>Başlangıç</span><input class="prod-input" type="time" id="veli-meet-start" value="15:00" required></label>' +
      '<label class="prod-field" style="flex:1"><span>Bitiş</span><input class="prod-input" type="time" id="veli-meet-end" value="17:00" required></label></div>' +
      '<div class="prod-row" style="gap:8px;align-items:flex-start"><label class="prod-field" style="flex:1"><span>Görüşme süresi</span><select class="prod-select" id="veli-meet-interval"><option value="10">10 dakika</option><option value="15">15 dakika</option><option value="20" selected>20 dakika</option><option value="30">30 dakika</option></select></label>' +
      '<label class="prod-field" style="flex:1"><span>Yer</span><input class="prod-input" id="veli-meet-location" maxlength="120" placeholder="Örn. 3A sınıfı"></label></div>' +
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
    var labels = { meeting: 'Toplantı duyurusu', event: 'Etkinlik duyurusu', decision: 'Toplantı kararı' };
    var meetings = sp.events.filter(function (x) { return x.kind === 'meeting'; });
    var events = sp.events.filter(function (x) { return x.kind === 'event'; });
    var decisions = sp.events.filter(function (x) { return x.kind === 'decision'; });
    function decisionHtml(x) {
      return '<div class="site-decision"><b>✓ ' + esc(x.title) + '</b>' + (x.description ? '<p>' + esc(x.description) + '</p>' : '') + '</div>';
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
      return '<section class="prod-card site-meeting-card"><div class="site-item-head"><div><span class="site-type-pill">' + esc(labels[m.kind]) + '</span><h3>' + esc(m.title) + '</h3><small>' + (m.starts_at ? siteDateTime(m.starts_at) : 'Tarih belirtilmedi') + (m.place ? ' · ' + esc(m.place) : '') + '</small></div></div>' +
        (m.description ? '<p class="prod-sub" style="margin:8px 0 0">' + esc(m.description) + '</p>' : '') +
        rsvpHtml(m.id) +
        (ds.length ? '<div class="site-decisions"><p class="prod-eyebrow" style="margin:12px 0 6px">Toplantı kararları</p>' + ds.map(decisionHtml).join('') + '</div>' : '<p class="prod-note" style="margin-top:10px">Henüz karar yazılmadı.</p>') + '</section>';
    }
    var html = '';
    if (meetings.length) html += meetings.map(meetingHtml).join('');
    if (events.length) html += events.map(function (x) {
      return '<section class="prod-card site-meeting-card"><div class="site-item-head"><div><span class="site-type-pill event">' + esc(labels[x.kind]) + '</span><h3>' + esc(x.title) + '</h3><small>' + (x.starts_at ? siteDateTime(x.starts_at) : 'Tarih belirtilmedi') + (x.place ? ' · ' + esc(x.place) : '') + '</small></div></div>' +
        (x.description ? '<p class="prod-sub" style="margin:8px 0 0">' + esc(x.description) + '</p>' : '') + rsvpHtml(x.id) + '</section>';
    }).join('');
    var orphanDecisions = decisions.filter(function (x) { return !x.meeting_id; });
    if (orphanDecisions.length) html += '<section class="prod-card"><h2>Diğer kararlar</h2>' + orphanDecisions.map(decisionHtml).join('') + '</section>';
    if (!html) html = '<section class="prod-card"><div class="prod-empty">Henüz toplantı, etkinlik veya karar kaydı yok.</div></section>';
    var forms = '';
    if (sp.canManage) {
      forms = '<section class="prod-card site-form-card"><h2>Yeni duyuru</h2><form id="site-event-form">' +
        '<label class="prod-field"><span>Tür</span><select class="prod-select" id="site-event-kind"><option value="meeting">Toplantı duyurusu</option><option value="event">Etkinlik duyurusu</option></select></label>' +
        '<label class="prod-field"><span>Başlık</span><input class="prod-input" id="site-event-title" maxlength="140" required></label>' +
        '<label class="prod-field"><span>Tarih / saat</span><input class="prod-input" type="datetime-local" id="site-event-date"></label>' +
        '<label class="prod-field"><span>Yer</span><input class="prod-input" id="site-event-place" maxlength="120" placeholder="İsteğe bağlı"></label>' +
        '<label class="prod-field"><span>Açıklama</span><textarea class="prod-textarea" id="site-event-desc" rows="3" maxlength="1500"></textarea></label>' +
        '<button class="prod-btn" type="submit">Duyuruyu yayınla</button></form></section>' +
        (meetings.length ? '<section class="prod-card site-form-card"><h2>Toplantı kararı ekle</h2><p class="prod-sub" style="margin-top:-4px">Kararı ilgili toplantı duyurusuna bağla.</p><form id="site-decision-form">' +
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
      await api('/rest/v1/rpc/group_announcement_add', { method: 'POST', body: JSON.stringify({ p_group_id: state.sitePanel.groupId, p_title: title.value, p_body: body ? body.value : '', p_pinned: !!(pinned && pinned.checked) }) });
      await loadSitePanel();
      toast('Duyuru yayınlandı.');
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
    var sure = await siteConfirm({ title: 'Binayı sil?', text: 'Bu binaya bağlı daireler de silinecek. Bu işlem geri alınamaz.', confirmLabel: 'Binayı sil', cancelLabel: 'Vazgeç', danger: true });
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
    var sure = await siteConfirm({ title: 'Öğrenciyi sil?', text: 'Yoklama ve form yanıtları da silinecek.', confirmLabel: 'Sil', cancelLabel: 'Vazgeç', danger: true });
    if (!sure) return;
    try { await api('/rest/v1/rpc/veli_student_delete', { method: 'POST', body: JSON.stringify({ p_student_id: id }) }); await loadSitePanel(); toast('Öğrenci silindi.'); }
    catch (e) { toast(e.message || 'Öğrenci silinemedi.'); }
  }

  async function loadVeliAttendance(date) {
    var sp = state.sitePanel;
    sp.attendanceDate = date;
    try { sp.attendance = await api('/rest/v1/rpc/veli_attendance_day', { method: 'POST', body: JSON.stringify({ p_group_id: sp.groupId, p_date: date }) }) || []; }
    catch (e) { sp.attendance = []; }
    renderApp();
  }

  async function markVeliAttendance(studentId, status) {
    var sp = state.sitePanel;
    try { await api('/rest/v1/rpc/veli_attendance_set', { method: 'POST', body: JSON.stringify({ p_student_id: studentId, p_date: sp.attendanceDate, p_status: status, p_note: '' }) }); await loadVeliAttendance(sp.attendanceDate); }
    catch (e) { toast(e.message || 'Yoklama kaydedilemedi.'); }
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
    document.querySelectorAll('[data-site-back]').forEach(function (b) {
      b.onclick = function () { state.view = 'groupDetail'; renderApp(); };
    });
    document.querySelectorAll('[data-site-tab]').forEach(function (b) {
      b.onclick = function () { state.sitePanel.tab = b.dataset.siteTab; renderApp(); };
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
    var siteUnitsForm = document.getElementById('site-units-form');
    if (siteUnitsForm) siteUnitsForm.onsubmit = function (e) { e.preventDefault(); addSiteUnits(); };
    document.querySelectorAll('[data-unit-assign]').forEach(function (s) {
      s.onchange = function () { assignSiteUnit(s.dataset.unitAssign, s.value); };
    });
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
    var classDate = document.getElementById('veli-class-date');
    if (classDate) classDate.onchange = function () { loadVeliAttendance(classDate.value); };
    document.querySelectorAll('[data-att-student]').forEach(function (b) { b.onclick = function () { markVeliAttendance(b.dataset.attStudent, b.dataset.attStatus); }; });
    var formCreate = document.getElementById('veli-form-create');
    if (formCreate) formCreate.onsubmit = function (e) { e.preventDefault(); addVeliForm(); };
    document.querySelectorAll('[data-form-respond]').forEach(function (b) { b.onclick = function () { respondVeliForm(b.dataset.formRespond, b.dataset.formStudent, b.dataset.formAnswer); }; });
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
        toast('Gönderin site yönetimine iletildi.');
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

  function renderGroupDetail() {
    if (state.groups.detailLoading) return '<div class="prod-card"><div class="prod-empty">Grup yükleniyor…</div></div>';
    if (!state.groups.detail) return '<div class="prod-card"><p class="prod-error">' + esc(state.groups.detailError || 'Grup bulunamadı.') + '</p><button class="prod-btn ghost" data-group-back="1">Gruplarıma dön</button></div>';
    var d = state.groups.detail;
    var g = d.group;
    var members = state.groups.members || [];
    var isVeli = g.kind === 'veli';
    var adminTitle = isVeli ? 'Veli Grubu Yönetimi' : 'Site Yönetimi';
    var adminDesc = isVeli ? 'Veli grubu olarak oluşturuldu. Kurucu veli grubu yöneticisidir; yönetim aktif bir üyeye devredilebilir.' : 'Site yönetimi grubu olarak oluşturuldu. Kurucu site yöneticisidir; yönetim aktif bir üyeye devredilebilir.';
    var adminPanelLabel = isVeli ? 'Veli grubu panelini aç' : 'Site yönetimi panelini aç';
    return '<div class="prod-business-apply"><button class="prod-linkbtn" data-group-back="1">← Gruplarım</button>' +
      '<div class="prod-page-h" style="margin-top:16px"><div><p class="prod-eyebrow">' + esc(groupVisibility(g.visibility)) + ' grup · ' + esc(groupKindLabel(g.kind)) + '</p>' +
      '<h1 class="prod-title">' + esc(g.name) + '</h1><p class="prod-sub">' + (g.description ? esc(g.description) : 'Bu grubun henüz açıklaması yok.') + '</p></div></div>' +
      (d.modules && d.adminModule && d.modules.indexOf(d.adminModule) >= 0 ? '<section class="prod-card" style="margin-bottom:14px"><div class="prod-row" style="justify-content:space-between;align-items:flex-start"><div><p class="prod-eyebrow" style="margin:0 0 4px">Otomatik modül</p><h2 style="margin:0">' + esc(adminTitle) + '</h2><p class="prod-sub" style="margin:4px 0 0">' + esc(adminDesc) + '</p>' + '<button class="prod-btn sm" style="margin-top:10px" data-site-panel="' + g.id + '">' + esc(adminPanelLabel) + '</button>' + '</div><span class="prod-badge">Yüklü</span></div>' +
        (d.isOwner ? (function () {
          var others = members.filter(function (m) { return m.status === 'active' && m.profile_id !== g.owner_id; });
          if (!others.length) return '<p class="prod-note" style="margin-top:12px">Yönetimi devretmek için önce aktif bir üye eklemelisin.</p>';
          return '<div style="border-top:1px solid var(--prod-line);margin-top:12px;padding-top:12px"><label class="prod-field"><span>Yönetimi devret</span><select class="prod-select" id="group-transfer-member"><option value="">Aktif üye seç</option>' +
            others.map(function (m) { return '<option value="' + m.profile_id + '">' + esc(publicName(m.display_name)) + ' · ' + esc(m.user_no || 'sakin') + '</option>'; }).join('') +
            '</select></label><button class="prod-btn sm" type="button" data-group-transfer="1">Yönetimi devret</button></div>';
        })() : '') + '</section>' : '') +
      '<section class="prod-card"><div class="prod-row" style="justify-content:space-between;align-items:center"><h2 style="margin:0">Üyeler</h2><span class="prod-badge">' + members.length + ' kişi</span></div>' +
        '<div class="group-member-list">' + members.map(function (m) {
          var isMe = m.profile_id === state.session.user_id;
          var roleText = groupRoleLabel(m.role, g.kind) + (m.is_teacher ? ' · Öğretmen' : '');
          return '<div class="group-member-row"><span class="prod-avatar">' + esc(initials(m.display_name)) + '</span>' +
            '<div class="group-member-b"><b>' + esc(publicName(m.display_name)) + (isMe ? ' <small>(sen)</small>' : '') + (m.verified ? ' ' + verifyBadge('✓', 'Onaylı sakin') : '') + '</b>' +
            '<small>' + esc(m.user_no || 'sakin') + ' · ' + esc(roleText) + (m.status === 'invited' ? ' · Davetli' : '') + (m.status === 'requested' ? ' · Katılım isteği' : '') + '</small></div>' +
            '<div class="group-member-actions">' +
            (d.canManage && m.status === 'requested' ? '<button class="prod-btn sm" data-group-request-approve="' + m.profile_id + '">Onayla</button><button class="prod-btn ghost sm" data-group-request-reject="' + m.profile_id + '">Reddet</button>' :
              (d.canManage && g.kind === 'veli' && m.status === 'active' ? '<button class="prod-linkbtn" data-group-teacher="' + m.profile_id + '" data-teacher-state="' + (m.is_teacher ? '1' : '0') + '">' + (m.is_teacher ? 'Öğretmenliği kaldır' : 'Öğretmen yap') + '</button>' : '') +
              (d.canManage && m.profile_id !== g.owner_id && m.status !== 'requested' ? '<button class="prod-linkbtn group-member-remove" data-group-remove="' + m.profile_id + '" data-member-name="' + esc(m.display_name) + '">' + (m.status === 'invited' ? 'Daveti iptal et' : 'Çıkar') + '</button>' : '')) + '</div></div>';
        }).join('') + '</div></section>' +
      '<section class="prod-card" style="margin-top:14px"><h2>Grup sohbeti</h2><p class="prod-sub" style="margin-top:-3px">Grup üyeleriyle yalnızca bu gruba özel sohbet edin.</p><button class="prod-btn sm" data-group-chat="' + g.id + '" style="margin-top:8px">Sohbeti aç</button></section>' +
      (d.canManage ? '<section class="prod-card" style="margin-top:14px"><h2>Kişi davet et</h2>' +
        '<p class="prod-sub" style="margin-top:-3px">Yalnızca MH- numarasıyla davet gönderebilirsin. Davet edilen kişi bildirim alır; kabul ederse gruba katılır.</p>' +
        '<form id="group-invite-no-form" class="prod-row" style="margin-top:10px"><input class="prod-input" id="group-invite-no" maxlength="20" placeholder="MH-212489"><button class="prod-btn sm" type="submit">Davet et</button></form>' +
        '<p class="prod-note">İsimle sakin arama, kişi listesi veya personel kaydı yapılamaz. Gruba katılım yalnızca MH numarasına gönderilen davetin kabulüyle olur.</p></section>' : '') +
      (d.canManage ? '<section class="prod-card group-invite-card" style="margin-top:14px"><h2>Davet linki ve karekod</h2><p class="prod-sub" style="margin-top:-3px">Bağlantıyı veya karekodu paylaş. Daveti alan kişi üye değilse kayıt olduktan sonra katılım isteği gönderir; grup yöneticisinin onayıyla gruba katılır.</p>' +
        (state.groups.inviteLink
          ? '<div class="group-invite-link-row"><input class="prod-input" id="group-invite-link" readonly value="' + esc(state.groups.inviteLink.url) + '"><button class="prod-btn sm" type="button" data-copy-invite="1">Kopyala</button><button class="prod-btn ghost sm" type="button" data-wa-invite="1">WhatsApp</button></div>' +
            '<div class="group-invite-qr" id="group-invite-qr"></div>' +
            '<div class="group-invite-share-row"><button class="prod-btn sm" type="button" data-wa-qr="1">Karekodu WhatsApp’ta paylaş</button><button class="prod-btn ghost sm" type="button" data-download-qr="1">Karekodu indir</button></div>' +
            '<p class="prod-note">Karekod 30 gün geçerlidir. Yeni link oluşturmak için tekrar oluşturabilirsin.</p>'
          : '<button class="prod-btn sm" type="button" data-create-invite-link="' + g.id + '"' + (state.groups.inviteLoading ? ' disabled' : '') + '>' + (state.groups.inviteLoading ? 'Oluşturuluyor…' : 'Davet linki oluştur') + '</button>') +
        '</section>' : '') +
      (d.canManage ? '<section class="prod-card group-danger-zone" style="margin-top:14px"><h2>Grubu sil</h2><p class="prod-sub">Grup arşivlenir; üyeler, mesajlar, kasa, anketler ve diğer veriler 30 gün boyunca korunur. Bu süre içinde geri alabilirsin; süre dolunca kalıcı olarak silinir.</p><button class="prod-btn sm group-delete-btn" type="button" data-group-delete="' + g.id + '">Grubu sil</button></section>' : '') +
      '</div>';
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
    document.querySelectorAll('[data-biz-apply]').forEach(function (b) {
      b.onclick = function () { state.view = 'businessApply'; state.businesses.error = ''; renderApp(); };
    });
    document.querySelectorAll('[data-biz-manage]').forEach(function (b) {
      b.onclick = async function () {
        state.businessContext = b.dataset.bizManage;
        state.view = 'businessPanel';
        state.businesses.panelLoading = true;
        renderApp();
        await loadBusinessPanel(b.dataset.bizManage);
        renderApp();
      };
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
  async function openInstitutionInfo(id) {
    var existing = document.getElementById('inst-info-modal');
    if (existing) existing.remove();
    var wrap = document.createElement('div');
    wrap.className = 'prod-modal-backdrop';
    wrap.id = 'inst-info-modal';
    wrap.innerHTML = '<section class="prod-modal inst-info-modal" role="dialog" aria-modal="true" aria-labelledby="inst-info-title"><div class="prod-empty">Kurum bilgileri yükleniyor…</div></section>';
    document.body.appendChild(wrap);
    function close() {
      wrap.remove();
      document.removeEventListener('keydown', onKey);
    }
    function onKey(e) { if (e.key === 'Escape') close(); }
    document.addEventListener('keydown', onKey);
    wrap.addEventListener('click', function (e) { if (e.target === wrap) close(); });
    try {
      var rows = await api('/rest/v1/rpc/institution_public_profile', { method: 'POST', body: JSON.stringify({ p_institution_id: id }) });
      var x = rows && rows[0];
      if (!x) throw new Error('Kurum bulunamadı veya yayında değil.');
      var canEditInfo = (state.profile.institutions || []).some(function (i) { return i.id === x.id && (i.member_role === 'sahip' || i.member_role === 'yonetici'); });
      var contacts = '';
      if (x.contact_phone) contacts += '<a class="inst-info-row" href="tel:' + esc(String(x.contact_phone).replace(/[^+0-9]/g, '')) + '"><span class="inst-info-ic">' + icon('phone', 16) + '</span><span><small>Telefon</small><b>' + esc(x.contact_phone) + '</b></span></a>';
      if (x.contact_email) contacts += '<a class="inst-info-row" href="mailto:' + esc(x.contact_email) + '"><span class="inst-info-ic">' + icon('mail', 16) + '</span><span><small>E-posta</small><b>' + esc(x.contact_email) + '</b></span></a>';
      if (x.contact_website) contacts += '<a class="inst-info-row" href="' + esc(x.contact_website) + '" target="_blank" rel="noopener"><span class="inst-info-ic">' + icon('globe', 16) + '</span><span><small>Web sitesi</small><b>' + esc(x.contact_website.replace(/^https?:\/\//i, '')) + '</b></span></a>';
      if (x.contact_address) contacts += '<div class="inst-info-row"><span class="inst-info-ic">' + icon('pin', 16) + '</span><span><small>Adres</small><b>' + esc(x.contact_address) + '</b></span></div>';
      if (!contacts) contacts = '<div class="inst-info-empty">Kurum henüz iletişim bilgisi eklemedi.</div>';
      wrap.innerHTML = '<section class="prod-modal inst-info-modal" role="dialog" aria-modal="true" aria-labelledby="inst-info-title">' +
        '<div class="inst-info-head"><span class="inst-info-logo">' + instAvatar(x) + '</span><div class="inst-info-heading"><span class="prod-eyebrow">Kurum hesabı</span><h2 id="inst-info-title">' + esc(x.name) + '</h2><p>' + (x.kind === 'belediye' ? 'Belediye' : 'Muhtarlık') + ' · ' + esc(x.il) + ' / ' + esc(x.ilce) + (x.verified ? ' · ' + verifyBadge('✓ Onaylı kurum', 'Onaylı kurum') : '') + '</p></div><button class="mfa-modal-close" id="inst-info-close" type="button" aria-label="Kapat">' + icon('x', 16) + '</button></div>' +
        '<div class="inst-info-section"><span class="inst-info-label">İletişim bilgileri</span>' + contacts + '</div>' +
        '<p class="inst-info-note">Kurum hesaplarında mahalle değişikliği yapılmaz; kurum bağlı olduğu il/ilçe üzerinden yayın yapar.</p>' +
        '<div class="inst-info-actions"><button class="prod-btn ghost" id="inst-info-done" type="button">Kapat</button>' +
          (canEditInfo ? '<button class="prod-btn" id="inst-info-manage" type="button">Kurum bilgilerini düzenle</button>' : '') + '</div></section>';
      document.getElementById('inst-info-close').onclick = close;
      document.getElementById('inst-info-done').onclick = close;
      var manage = document.getElementById('inst-info-manage');
      if (manage) manage.onclick = function () { close(); openInstitutionProfile(x.id); };
    } catch (e) {
      wrap.innerHTML = '<section class="prod-modal inst-info-modal" role="dialog" aria-modal="true"><h2>Kurum bilgisi açılamadı</h2><p class="prod-error">' + esc(e.message || 'Kurum yüklenemedi.') + '</p><div class="prod-row"><button class="prod-btn ghost" id="inst-info-error-close" type="button">Kapat</button></div></section>';
      document.getElementById('inst-info-error-close').onclick = close;
    }
  }

  async function openInstitutionProfile(id) {
    state.view = 'institutionProfile';
    state.instProfile = { loading: true, row: null, error: '', data: null };
    renderApp();
    try {
      var data = await api('/rest/v1/rpc/institution_management_data', { method: 'POST', body: JSON.stringify({ p_institution_id: id }) });
      if (!data || !data.institution) throw new Error('Kurum bulunamadı.');
      state.instProfile.data = data;
      state.instProfile.row = data.institution;
    } catch (e) {
      state.instProfile.error = e.message || 'Kurum yüklenemedi.';
    } finally {
      state.instProfile.loading = false;
      renderApp();
    }
  }

  function renderInstitutionProfile() {
    var p = state.instProfile;
    if (p.loading) return '<div class="prod-card"><div class="prod-empty">Kurum yönetimi yükleniyor…</div></div>';
    if (!p.row || !p.data) return '<div class="prod-card"><p class="prod-error">' + esc(p.error || 'Kurum bulunamadı.') + '</p><button class="prod-btn ghost" data-inst-back="1">Profile dön</button></div>';
    var x = p.row;
    var members = p.data.members || [];
    var posts = p.data.posts || [];
    var permissions = p.data.permissions || {};
    var canManageMembers = permissions.manage_members !== false;
    var canViewAuthors = permissions.view_authors !== false;
    var roleLabel = function (r) { return r === 'sahip' ? 'Kurum sahibi' : r === 'yonetici' ? 'Yetkili' : 'Personel'; };
    var roleDesc = function (r) {
      return r === 'sahip' ? 'Tüm yetkiler' : r === 'yonetici' ? 'Kurum bilgilerini düzenleyebilir' : 'Kurum bilgilerini düzenleyemez';
    };
    var memberHtml = members.map(function (m) {
      var isOwner = m.role === 'sahip';
      return '<div class="inst-member-row"><span class="inst-member-avatar">' + esc(initials(m.display_name || 'Yetkili')) + '</span>' +
        '<div class="inst-member-main"><b>' + esc(m.display_name || 'Yetkili') + '</b><small>' + esc(m.user_no || '') + ' · ' + esc(roleLabel(m.role)) + '</small><span class="inst-member-role-note">' + esc(roleDesc(m.role)) + '</span></div>' +
        (isOwner ? '<span class="prod-badge">Sahip</span>' :
          '<label class="inst-publish-toggle" title="Kurum adına paylaşım yapabilir"><input type="checkbox" data-inst-member-publish="' + m.profile_id + '" data-inst-member-role="' + esc(m.role) + '" ' + (m.can_publish ? 'checked' : '') + '><span>Paylaşım izni</span></label>' +
          '<button class="prod-linkbtn" type="button" data-inst-member-remove="' + m.profile_id + '">Çıkar</button>') + '</div>';
    }).join('');
    var uniquePosts = [];
    var seenPosts = {};
    posts.forEach(function (post) {
      var key = post.announcement_id || post.id;
      if (seenPosts[key]) return;
      seenPosts[key] = true;
      uniquePosts.push(post);
    });
    var postHtml = uniquePosts.length ? uniquePosts.slice(0, 30).map(function (post) {
      var removed = post.status && post.status !== 'published';
      var created = post.created_at ? new Date(post.created_at).toLocaleString('tr-TR') : '';
      var removedAt = post.removed_at ? new Date(post.removed_at).toLocaleString('tr-TR') : '';
      var statusBadge = removed
        ? '<span class="inst-post-status inst-post-status--removed">Silindi</span>'
        : (post.official_alert ? '<span class="inst-post-status inst-post-status--alert">Resmî uyarı</span>' : '');
      return '<div class="inst-post-row' + (removed ? ' inst-post-row--removed' : '') + '"><div class="inst-post-row-head"><p>' + esc((post.body || 'İçerik kaldırılmış.').slice(0, 240)) + '</p>' + statusBadge + '</div><small>' + esc(created) + ' · Paylaşan: <b>' + esc(post.author_display || 'Bilinmiyor') + '</b>' + (post.author_no ? ' (' + esc(post.author_no) + ')' : '') + '</small>' +
        (removed ? '<small class="inst-post-removed-note">Silinme: ' + esc(removedAt || 'Tarih kaydı yok') + (post.removed_reason ? ' · ' + esc(post.removed_reason) : '') + '</small>' : '') + '</div>';
    }).join('') : '<div class="inst-empty">Kurum adına henüz paylaşım yapılmadı.</div>';
    return '<div class="prod-business-apply inst-manage"><button class="prod-linkbtn" data-inst-back="1">← Profile dön</button>' +
      '<div class="inst-manage-head"><span class="inst-manage-logo">' + instAvatar(x) + '</span><div><p class="prod-eyebrow">Kurum hesabı · ayrı yönetim</p><h1 class="prod-title">' + esc(x.name) + '</h1><p class="prod-sub">' + (x.kind === 'belediye' ? 'Belediye' : 'Muhtarlık') + ' · ' + esc(x.il) + ' / ' + esc(x.ilce) + ' ' + (x.verified ? verifyBadge('✓ Onaylı') : '') + '</p></div></div>' +
      (canManageMembers ? '<div class="inst-manage-note"><b>Kurum hesabı sakin hesabından ayrıdır.</b> Kurum adına paylaşım yapmak için yetkilendirilen sakinler kendi hesaplarıyla giriş yapar; paylaşanın kim olduğunu yalnızca kurum sahipleri görebilir. Kurum hesaplarında mahalle değişikliği yapılmaz.</div>' : '<div class="inst-manage-note"><b>Yetkili olarak kurum bilgilerini düzenleyebilirsin.</b> Yönetici ekleme/çıkarma ve paylaşan kimliğini görüntüleme yalnızca kurum sahibindedir. Personel yalnızca paylaşım yapabilir. Kurum hesaplarında mahalle değişikliği yapılmaz.</div>') +

      '<section class="prod-card inst-section"><div class="inst-section-head"><div><h2>İletişim bilgileri</h2><p>Bu bilgiler kurum kartındaki “Bilgileri gör” penceresinde herkese açık gösterilir.</p></div><span class="prod-badge">Herkese açık</span></div>' +
        '<form id="inst-contact-form"><div class="inst-form-grid"><label class="prod-field"><span>Telefon</span><input class="prod-input" id="inst-contact-phone" maxlength="40" value="' + esc(x.contact_phone || '') + '" placeholder="0226 000 00 00"></label>' +
        '<label class="prod-field"><span>E-posta</span><input class="prod-input" id="inst-contact-email" type="email" maxlength="160" value="' + esc(x.contact_email || '') + '" placeholder="kurum@ornek.com"></label>' +
        '<label class="prod-field"><span>Web sitesi</span><input class="prod-input" id="inst-contact-website" maxlength="240" value="' + esc(x.contact_website || '') + '" placeholder="https://..."></label>' +
        '<label class="prod-field"><span>Adres</span><input class="prod-input" id="inst-contact-address" maxlength="240" value="' + esc(x.contact_address || '') + '" placeholder="İlçe / il"></label></div>' +
        '<button class="prod-btn sm" type="submit">İletişim bilgilerini kaydet</button></form></section>' +

      (canManageMembers ? '<section class="prod-card inst-section"><div class="inst-section-head"><div><h2>Kurum ekibi</h2><p>Kurum hesabına erişebilen kişiler. Sahip tüm yetkilere sahiptir; diğer kişilerin paylaşım iznini buradan açıp kapatabilirsin.</p></div><span class="prod-badge">' + members.length + ' kişi</span></div>' +
        '<p class="inst-members-help">' + icon('info', 12) + ' <span><b>Yetkili</b> kurum bilgilerini düzenleyebilir, <b>Personel</b> düzenleyemez. Paylaşım izni her iki rol için ayrıca verilir.</span></p>' +
        '<div class="inst-member-list">' + (memberHtml || '<div class="inst-empty">Henüz ekip üyesi yok. Aşağıdan ilk kişiyi ekleyebilirsin.</div>') + '</div>' +
        '<form id="inst-member-form" class="inst-member-form"><div class="inst-member-form-title"><b>Ekibe kişi ekle</b><small>Onaylı bir sakinin MH numarasını gir.</small></div>' +
        '<div class="inst-form-grid"><label class="prod-field"><span>Sakin numarası</span><input class="prod-input" id="inst-member-user-no" maxlength="20" placeholder="Örn. MH-123456" autocomplete="off"></label>' +
        '<label class="prod-field"><span>Rol</span><select class="prod-select" id="inst-member-role"><option value="yonetici">Yetkili — kurum bilgilerini düzenler</option><option value="personel">Personel — kurum bilgilerini düzenleyemez</option></select></label></div>' +
        '<label class="inst-check"><input type="checkbox" id="inst-member-can-publish" checked> <span>Kurum adına paylaşım yapabilsin</span></label>' +
        '<p class="inst-form-note">Paylaşım izni kapalıysa kişi kurum hesabına erişebilir ama paylaşım yapamaz. En fazla 20 kişi eklenebilir.</p>' +
        '<button class="prod-btn sm" type="submit">Ekibe ekle</button></form></section>' : '') +

      (canViewAuthors ? '<section class="prod-card inst-section"><div class="inst-section-head"><div><h2>Kurum adına paylaşımlar</h2><p>Paylaşan kişi, resmî uyarı ve silinme kayıtları burada görünür. Aynı duyurunun mahalle kopyaları tek satırda gösterilir.</p></div><span class="prod-badge">' + uniquePosts.length + ' kayıt</span></div><div class="inst-post-list">' + postHtml + '</div></section>' : '') +

      '<section class="prod-card inst-section"><h2>Profil fotoğrafı</h2><div class="prod-row" style="align-items:center;gap:14px;margin-top:6px"><span class="prod-profile-photo big">' + instAvatar(x) + '</span>' +
        '<div><p class="prod-sub" style="margin:0 0 8px">Kurum kartlarında görünen resmî logo veya fotoğraf.</p><input type="file" id="inst-avatar-input" accept="image/jpeg,image/png,image/webp" hidden><button class="prod-btn ghost sm" type="button" data-inst-avatar-pick="1">Fotoğraf seç</button>' +
        (x.avatar_url ? ' <button class="prod-linkbtn" type="button" data-inst-avatar-remove="1" style="margin-left:8px;color:#A33A2A">Kaldır</button>' : '') +
        '</div></div><p class="prod-avatar-size-note">Kare fotoğraf · önerilen <b>512×512 px</b> · en az 200×200 · maks. 2 MB · JPG/PNG/WebP</p><p class="prod-note">Fotoğraf herkese açık görünür; belge veya kişisel bilgi yüklemeyin. Yüklemeden önce kare kırpma ekranı açılır.</p></section></div>';
  }

  async function bindInstitutionProfile() {
    document.querySelectorAll('[data-inst-back]').forEach(function (b) {
      b.onclick = function () { state.view = 'profile'; renderApp(); };
    });
    var row = state.instProfile.row;
    var input = document.getElementById('inst-avatar-input');
    document.querySelectorAll('[data-inst-avatar-pick]').forEach(function (b) {
      b.onclick = function () { if (input) input.click(); };
    });
    if (input) input.onchange = async function () {
      var file = input.files && input.files[0];
      if (!row || !file) return;
      try {
        var cropped = await openImageCrop(file, { title: 'Kurum profil fotoğrafını kırp' });
        if (!cropped) return;
        toast('Fotoğraf yükleniyor…');
        var url = await uploadProfileImage(cropped, 'institution-' + row.id);
        await api('/rest/v1/rpc/set_institution_avatar', { method: 'POST', body: JSON.stringify({ p_institution_id: row.id, p_avatar_url: url }) });
        await openInstitutionProfile(row.id);
        toast('Kurum fotoğrafı güncellendi.');
      } catch (e) {
        toast(e.message || 'Fotoğraf yüklenemedi.');
      } finally { input.value = ''; }
    };
    document.querySelectorAll('[data-inst-avatar-remove]').forEach(function (b) {
      b.onclick = async function () {
        if (!row) return;
        try {
          await api('/rest/v1/rpc/set_institution_avatar', { method: 'POST', body: JSON.stringify({ p_institution_id: row.id, p_avatar_url: null }) });
          await openInstitutionProfile(row.id);
          toast('Kurum fotoğrafı kaldırıldı.');
        } catch (e) { toast(e.message || 'Fotoğraf kaldırılamadı.'); }
      };
    });
    var contactForm = document.getElementById('inst-contact-form');
    if (contactForm) contactForm.onsubmit = async function (e) {
      e.preventDefault();
      try {
        await api('/rest/v1/rpc/institution_update_contact', { method: 'POST', body: JSON.stringify({
          p_institution_id: row.id,
          p_phone: document.getElementById('inst-contact-phone').value.trim(),
          p_email: document.getElementById('inst-contact-email').value.trim(),
          p_website: document.getElementById('inst-contact-website').value.trim(),
          p_address: document.getElementById('inst-contact-address').value.trim()
        }) });
        await openInstitutionProfile(row.id);
        toast('Kurum iletişim bilgileri kaydedildi.');
      } catch (err) { toast(err.message || 'İletişim bilgileri kaydedilemedi.'); }
    };
    var memberForm = document.getElementById('inst-member-form');
    if (memberForm) memberForm.onsubmit = async function (e) {
      e.preventDefault();
      var userNo = document.getElementById('inst-member-user-no').value.trim();
      if (!userNo) { toast('Sakin numarası gir.'); return; }
      try {
        await api('/rest/v1/rpc/institution_member_add', { method: 'POST', body: JSON.stringify({
          p_institution_id: row.id, p_user_no: userNo,
          p_role: document.getElementById('inst-member-role').value,
          p_can_publish: document.getElementById('inst-member-can-publish').checked
        }) });
        await openInstitutionProfile(row.id);
        toast('Kişi kurum ekibine eklendi.');
      } catch (err) { toast(err.message || 'Kişi ekibe eklenemedi.'); }
    };
    document.querySelectorAll('[data-inst-member-publish]').forEach(function (box) {
      box.onchange = async function () {
        try {
          await api('/rest/v1/rpc/institution_member_update', { method: 'POST', body: JSON.stringify({
            p_institution_id: row.id, p_profile_id: box.dataset.instMemberPublish,
            p_can_publish: box.checked, p_role: box.dataset.instMemberRole
          }) });
          toast(box.checked ? 'Paylaşım izni açıldı.' : 'Paylaşım izni kapatıldı.');
        } catch (err) { toast(err.message || 'Yetki güncellenemedi.'); await openInstitutionProfile(row.id); }
      };
    });
    document.querySelectorAll('[data-inst-member-remove]').forEach(function (b) {
      b.onclick = async function () {
        var sure = await siteConfirm({ title: 'Kişiyi ekipten çıkar?', text: 'Bu kişi artık kurum hesabına erişemeyecek ve kurum adına paylaşım yapamayacak.', confirmLabel: 'Çıkar', cancelLabel: 'Vazgeç', danger: true });
        if (!sure) return;
        try {
          await api('/rest/v1/rpc/institution_member_remove', { method: 'POST', body: JSON.stringify({ p_institution_id: row.id, p_profile_id: b.dataset.instMemberRemove }) });
          await openInstitutionProfile(row.id);
          toast('Kişi kurum ekibinden çıkarıldı.');
        } catch (err) { toast(err.message || 'Yetkili çıkarılamadı.'); }
      };
    });
  }

  async function loadProfilePosts() {
    state.profilePosts.loading = true;
    state.profilePosts.error = '';
    try {
      var inst = activeInstitutionAccount();
      var biz = currentBusinessAccount();
      var kind = inst ? 'institution' : biz ? 'business' : state.feed.guestMode ? 'guest' : 'resident';
      var id = inst ? inst.id : biz ? biz.id : null;
      var res = await Promise.all([
        api('/rest/v1/rpc/account_profile_posts', { method: 'POST', body: JSON.stringify({ p_context_kind: kind, p_context_id: id }) }),
        api('/rest/v1/rpc/account_profile_comments', { method: 'POST', body: JSON.stringify({ p_context_kind: kind, p_context_id: id }) })
      ]);
      state.profilePosts.rows = res[0] || [];
      state.profilePosts.comments = res[1] || [];
      try {
        var cids = state.profilePosts.comments.map(function (c) { return c.id; }).filter(Boolean);
        if (cids.length) {
          var cst = await api('/rest/v1/rpc/my_comment_stats', { method: 'POST', body: JSON.stringify({ p_comment_ids: cids }) });
          var byId = {};
          (cst || []).forEach(function (r) { byId[r.comment_id] = r; });
          state.profilePosts.comments.forEach(function (c) {
            var r = byId[c.id];
            if (r) { c.replies = Number(r.replies) || 0; c.post_views = Number(r.post_views) || 0; }
          });
        }
      } catch (statErr) { /* istatistik opsiyonel; yorumlar yine de listelenir */ }
    } catch (e) {
      state.profilePosts.rows = [];
      state.profilePosts.comments = [];
      state.profilePosts.error = e.message || 'Paylaşımlar yüklenemedi.';
    } finally {
      state.profilePosts.loading = false;
      renderApp();
    }
  }

  function engagementRate(views, actions) {
    var v = Number(views) || 0;
    return v > 0 ? Math.min(100, Math.round((Number(actions) || 0) / v * 100)) : 0;
  }

  function renderProfile() {
    var p = state.profile;
    var isAdmin = p.role === 'admin';
    var email = state.user && state.user.email ? state.user.email : '';
    var masked = email ? email.replace(/^(.)(.*)(@.*)$/, function (_, a, b, c) { return a + '***' + c; }) : '—';
    var memberSince = '—';
    try { if (p.created_at) memberSince = new Date(p.created_at).toLocaleDateString('tr-TR', { month: 'long', year: 'numeric' }); } catch (e) {}

    function sectionHead(title, sub, ic) {
      return '<div class="prod-profile-section-head"><span class="prod-profile-section-icon">' + icon(ic, 16) + '</span><div><h2>' + title + '</h2><p>' + sub + '</p></div></div>';
    }

    var hero = '<section class="prod-profile-hero">' +
      '<div class="prod-profile-hero-main"><span class="prod-profile-hero-avatar">' + esc(initials(p.display_name)) + '</span>' +
        '<div class="prod-profile-hero-info"><p class="prod-eyebrow">Hesap</p><h1>' + esc(publicName(p.display_name)) + '</h1>' +
          '<div class="prod-profile-badges"><span class="prod-badge">Doğrulanmış e-posta</span>' + (p.role === 'admin' ? '<span class="prod-badge">Yönetici</span>' : '') + (isVerifiedResident() ? verifyBadge('✓ Onaylı sakin', 'Onaylı sakin') : '') + (Number(p.trust_level || 1) >= 3 ? '<span class="prod-badge">Güvenilir komşu</span>' : Number(p.trust_level || 1) >= 2 ? '<span class="prod-badge">Aktif komşu</span>' : '') + '</div>' +
          '<div class="prod-profile-meta"><span>' + icon('pin', 13) + esc(p.active_hood_name || 'Mahalle seçilmedi') + '</span><span>' + icon('user', 13) + esc(p.user_no || '—') + '</span><span>' + icon('lock', 13) + esc(masked) + '</span></div>' +
        '</div></div>' +
      '<div class="prod-profile-hero-actions">' +
        (p.role === 'admin' ? '<a class="prod-btn ghost sm" href="/admin" target="_blank" rel="noopener">Yönetim</a>' : '') +
        '<button class="prod-btn ghost sm" id="signout-hero" type="button">' + icon('out', 14) + ' Çıkış yap</button>' +
      '</div></section>';

    var security = '<section class="prod-profile-section">' + sectionHead('Güvenlik', 'Parola, iki adımlı doğrulama ve aktif cihazlar', 'shield') +
      '<section class="prod-card prod-security-card">' +
        '<div class="prod-security-main"><span class="prod-security-icon">' + icon('lock', 18) + '</span><div class="prod-security-text">' +
          '<div class="prod-security-title"><h2>Giriş parolası</h2><span class="prod-security-status ' + (p.password_set ? 'on' : 'off') + '">' + (p.password_set ? 'Belirli' : 'Belirsiz') + '</span></div>' +
          '<p>Mahallemiz’e özel parolan. Yeni cihazlarda giriş sırasında istenir.</p>' +
        '</div></div>' +
        '<div class="prod-security-foot"><span class="prod-security-hint">En az 8 karakter</span><button class="prod-btn ' + (p.password_set ? 'ghost' : '') + ' sm" id="password-toggle" type="button">' + (p.password_set ? 'Parolayı değiştir' : 'Parola belirle') + '</button></div>' +
      '</section>' +
      '<section class="prod-card prod-security-card">' +
        '<div class="prod-security-main"><span class="prod-security-icon">' + icon('shield', 18) + '</span><div class="prod-security-text">' +
          '<div class="prod-security-title"><h2>İki adımlı doğrulama</h2><span class="prod-security-status ' + (p.mfa_enabled ? 'on' : 'off') + '">' + (p.mfa_enabled ? 'Aktif' : 'Kapalı') + '</span></div>' +
          '<p>Girişlerde authenticator uygulamasından 6 haneli kod istenir.</p>' +
        '</div></div>' +
        '<div class="prod-security-foot"><span class="prod-security-hint">Google Authenticator · Microsoft Authenticator · Authy</span><button class="prod-btn ' + (p.mfa_enabled ? 'ghost' : '') + ' sm" id="mfa-toggle" type="button">' + (p.mfa_enabled ? '2FA’yı kapat' : '2FA’yı aç') + '</button></div>' +
      '</section>' +
      '<section class="prod-card prod-security-card prod-passkey-status-card">' +
        '<div class="prod-security-main"><span class="prod-security-icon">' + icon('fingerprint', 18) + '</span><div class="prod-security-text">' +
          '<div class="prod-security-title"><h2>Parmak izi / passkey</h2><span class="prod-security-status ' + (!passkeySupported() ? 'off' : Number(p.passkey_count || 0) > 0 ? 'on' : 'off') + '">' + (!passkeySupported() ? 'Desteklenmiyor' : Number(p.passkey_count || 0) > 0 ? 'Ekli' : p.passkey_count === 0 ? 'Kurulmadı' : 'Hazır') + '</span></div>' +
          '<p>' + (Number(p.passkey_count || 0) > 0 ? 'Bu hesaba ' + Number(p.passkey_count) + ' passkey bağlı. Parmak izi, yüz veya ekran kilidiyle giriş yapabilirsin.' : 'Parmak izi, yüz veya ekran kilidiyle parolasız giriş yap.') + '</p>' +
        '</div></div>' +
        '<div class="prod-security-foot"><span class="prod-security-hint">Cihazda saklanır · WebAuthn</span><button class="prod-btn ghost sm" id="passkey-manage" type="button" ' + (passkeySupported() ? '' : 'disabled') + '>' + (Number(p.passkey_count || 0) > 0 ? 'Yönet' : 'Parmak izi ekle') + '</button></div>' +
      '</section>' +
      (passkeySupported() && p.passkey_count === 0 ? '<section class="prod-card prod-passkey-promo"><span class="prod-passkey-promo-ic">' + icon('fingerprint', 24) + '</span><div class="prod-passkey-promo-txt"><span>Önerilen</span><h2>Parmak iziyle 30 saniyede giriş</h2><p>Her girişte kod veya bağlantı bekleme. Cihazının parmak izi, yüz tanıması veya PIN’iyle hızlıca giriş yap.</p></div><button class="prod-btn sm" id="passkey-promo-add" type="button">Parmak izi ekle</button></section>' : '') +
      '<section class="prod-card prod-devices-card"><div class="prod-security-main"><span class="prod-security-icon">' + icon('layers', 18) + '</span><div class="prod-security-text"><div class="prod-security-title"><h2>Giriş yapılan cihazlar</h2><span class="prod-security-status on">' + ((p.devices && p.devices.length) || 0) + ' cihaz</span></div><p>Hesabına giriş yapmış cihazları gör; tanımadığın cihazdan çıkış yap.</p></div></div>' +
        '<div class="prod-device-list">' +
          ((p.devices && p.devices.length) ? p.devices.map(function (d) {
            var current = d.device_id === getDeviceId();
            return '<div class="prod-device-row"><span class="prod-device-ic">' + icon(current ? 'lock' : 'layers', 16) + '</span><div class="prod-device-info"><b>' + esc(deviceLabel(d.user_agent)) + '</b><small>Son aktif: ' + esc(timeAgo(d.last_seen || d.first_seen)) + '</small></div>' +
              (current ? '<span class="prod-security-status on">Bu cihaz</span>' : '<button class="prod-btn ghost sm" type="button" data-device-logout="' + esc(d.device_id) + '">Çıkış yap</button>') + '</div>';
          }).join('') : '<p class="prod-sub" style="margin:0">Henüz kayıtlı cihaz yok.</p>') +
        '</div></section></section>';

    var notifications = '<section class="prod-profile-section">' + sectionHead('Bildirimler', 'Anlık bildirim ve haftalık e-posta tercihleri', 'bell') +
      '<section class="prod-card prod-security-card"><div class="prod-security-main"><span class="prod-security-icon">' + icon('bell', 18) + '</span><div class="prod-security-text"><div class="prod-security-title"><h2>Anlık bildirimler</h2><span class="prod-security-status ' + (p.push_enabled ? 'on' : 'off') + '">' + (p.push_enabled ? 'Açık' : 'Kapalı') + '</span></div><p>Yorum, yanıt ve mesaj geldiğinde telefonuna anlık bildirim al.</p></div></div><div class="prod-security-foot"><span class="prod-security-hint">Tarayıcı bildirimi</span><button class="prod-btn ' + (p.push_enabled ? 'ghost' : '') + ' sm" id="push-toggle" type="button">' + (p.push_enabled ? 'Bildirimleri kapat' : 'Bildirimleri aç') + '</button></div></section>' +
      '<section class="prod-card prod-notif-prefs"><div class="prod-profile-card-head"><div><h2>Bildirim tercihleri</h2><p>Hangi push bildirimlerini almak istediğini seç.</p></div><span class="prod-security-status on">Push</span></div>' +
        '<div class="prod-notif-pref-list">' +
          [['comments','Yorumlar',p.push_comments],['replies','Yanıtlar',p.push_replies],['groups','Gruplar',p.push_groups],['security','Güvenlik',p.push_security],['official','Resmî uyarılar',p.push_official]].map(function (x) {
            return '<label class="prod-notif-pref"><span><b>' + x[1] + '</b><small>' + (x[0] === 'official' ? 'Yalnızca resmî kurum uyarıları' : 'Push bildirimi') + '</small></span><span class="prod-switch"><input type="checkbox" data-push-pref="' + x[0] + '" ' + (x[2] ? 'checked' : '') + '><i></i></span></label>';
          }).join('') + '</div>' +
        '<div class="prod-quiet"><label class="prod-notif-pref"><span><b>Sessiz saatler</b><small>Bu aralıkta push gönderilmez</small></span><span class="prod-switch"><input type="checkbox" data-push-pref="quiet" ' + (p.quiet_hours_enabled ? 'checked' : '') + '><i></i></span></label>' +
          '<div class="prod-quiet-times" id="quiet-times" ' + (p.quiet_hours_enabled ? '' : 'hidden') + '><label>Başlangıç<input class="prod-input" type="time" id="quiet-start" value="' + esc(p.quiet_start || '22:00') + '"></label><span>—</span><label>Bitiş<input class="prod-input" type="time" id="quiet-end" value="' + esc(p.quiet_end || '08:00') + '"></label></div></div>' +
      '</section>' +
      '<section class="prod-card prod-digest-card"><h2>Haftalık özet</h2><p class="prod-sub" style="margin:0 0 10px">Her hafta seçtiğin kapsamlardaki yeni paylaşımlardan kısa bir e-posta al. Seçtiğin kapsamlarda paylaşım yoksa e-posta gönderilmez.</p>' +
        '<div class="prod-row" style="align-items:center;justify-content:space-between"><span class="prod-security-status ' + (p.digest_enabled ? 'on' : 'off') + '">' + (p.digest_enabled ? 'Açık' : 'Kapalı') + '</span><button class="prod-btn ' + (p.digest_enabled ? 'ghost' : '') + ' sm" id="digest-toggle" type="button">' + (p.digest_enabled ? 'Özeti kapat' : 'Haftalık özeti aç') + '</button></div>' +
        '<div class="prod-digest-scopes"><span class="prod-digest-scopes-label">E-posta kapsamı</span><div class="prod-digest-pills">' +
          [['mahalle','Mahallem',p.digest_mahalle],['ilce','İlçem',p.digest_ilce],['il','İlim',p.digest_il]].map(function (x) {
            return '<button type="button" class="prod-digest-pill' + (x[2] ? ' on' : '') + '" data-digest-scope="' + x[0] + '" aria-pressed="' + (x[2] ? 'true' : 'false') + '">' + x[1] + '</button>';
          }).join('') + '</div><p class="prod-note" style="margin:8px 0 0">En az bir kapsam açık kalmalı.</p></div></section></section>';

    var social = '<section class="prod-profile-section">' + sectionHead('Sosyal', 'Davet bağlantın ve engellenen komşular', 'users') +
      '<section class="prod-card prod-profile-invite"><div class="prod-profile-card-head"><div><h2>Komşunu davet et</h2><p>Mahallene komşu getir; birlikte daha güçlü bir komşuluk ağı kuralım.</p></div><span class="prod-security-status on">' + Number(p.referral_count || 0) + ' davet</span></div>' +
        '<div class="prod-row" style="gap:6px"><input class="prod-input" id="invite-link" readonly value="' + esc(location.origin + '/?ref=' + encodeURIComponent(p.user_no || '')) + '"><button class="prod-btn sm" id="copy-invite" type="button">Kopyala</button></div>' +
        '<a class="prod-btn ghost sm" style="margin-top:9px;display:inline-flex" target="_blank" rel="noopener" href="https://wa.me/?text=' + encodeURIComponent('Mahallemiz’e katıl, mahallendeki komşularla buluş: ' + location.origin + '/?ref=' + encodeURIComponent(p.user_no || '')) + '">WhatsApp’tan gönder</a></section>' +
      '<section class="prod-card"><h2>Engellenenler</h2>' +
        ((state.blockedUsers && state.blockedUsers.length) ? state.blockedUsers.map(function (u) {
          return '<div class="prod-row" style="justify-content:space-between;border-top:1px solid #F2EEE5;padding:8px 0"><span><b>' + esc(publicName(u.display_name)) + '</b> <small class="prod-muted">' + esc(u.user_no || '') + '</small></span><button class="prod-linkbtn" type="button" data-unblock-user="' + u.blocked_id + '">Engeli kaldır</button></div>';
        }).join('') : '<p class="prod-sub" style="margin:0">Engellediğin kimse yok. Bir gönderide “Engelle” dediğinde kullanıcı burada listelenir.</p>') + '</section></section>';

    var institutionCards = ((p.institutions && p.institutions.length) ? '<section class="prod-profile-section">' + sectionHead('Kurum hesaplarım', 'Bağlı belediye ve muhtar hesapların', 'bank') +
      '<section class="prod-card">' + p.institutions.map(function (x) {
        var isOwner = x.member_role === 'sahip';
        var canEditInfo = isOwner || x.member_role === 'yonetici';
        var roleBadge = isOwner ? 'Sahip' : x.member_role === 'personel' ? 'Personel' : 'Yetkili';
        return '<div class="prod-biz"><span class="prod-biz-ic">' + instAvatar(x) + '</span><div class="prod-biz-b"><b>' + esc(x.name) + ' <span class="prod-badge">' + roleBadge + '</span></b><small>' + (x.kind === 'belediye' ? 'Belediye' : 'Muhtar') + ' · ' + esc(x.status === 'active' ? 'Onaylı' : 'İnceleniyor') + (x.can_publish ? ' · Paylaşım yetkisi var' : '') + '</small></div>' +
          (x.status === 'active' ? (canEditInfo ? '<button class="prod-btn ghost sm" data-inst-photo="' + x.id + '">' + (isOwner ? 'Yönet' : 'Bilgileri düzenle') + '</button>' : '<button class="prod-btn ghost sm" data-inst-open="' + x.id + '">Bilgileri gör</button>') : '') + '</div>';
      }).join('') + '</section></section>' : '');

    var account = '<section class="prod-profile-section">' + sectionHead('Hesap', 'Başvurular ve hesap işlemleri', 'user') +
      '<section class="prod-card prod-profile-account-card"><div class="prod-profile-card-head"><div><h2>Hesap aç</h2><p>Sakin hesabınla işletme, belediye veya muhtar başvurusu açabilirsin.</p></div></div><div class="prod-row"><button class="prod-btn ghost sm" data-profile-account="business">İşletme hesabı</button><button class="prod-btn ghost sm" data-profile-account="belediye">Belediye hesabı</button><button class="prod-btn ghost sm" data-profile-account="muhtar">Muhtar hesabı</button></div></section>' +
      '<section class="prod-card prod-profile-account-card"><div class="prod-profile-card-head"><div><h2>Hesap işlemleri</h2><p>Oturumunu kapat, hesabını dondur' + (isAdmin ? '.' : ' veya kalıcı olarak sil.') + '</p></div></div>' +
        '<div class="prod-account-actions"><button class="prod-btn ghost" id="signout-account" type="button">' + icon('logout', 15) + ' Oturumu kapat</button>' +
        '<button class="prod-btn ghost" id="freeze-account" type="button">' + icon('pause', 15) + ' Hesabımı dondur</button>' +
        (isAdmin ? '' : '<button class="prod-btn ghost danger" id="delete-account" type="button">' + icon('trash', 15) + ' Hesabımı sil</button>') + '</div>' +
        '<p class="prod-note prod-account-note">Dondurma 30 gün sürer; istediğin zaman yeniden açabilirsin.' + (p.role === 'admin' ? ' Yönetici hesapları güvenlik nedeniyle uygulama içinden silinemez; önce başka bir yöneticiye devredin. 24 ay boyunca kullanılmayan hesaplar, önceden e-posta uyarısı gönderilerek otomatik silinir.' : ' Hesap silme işlemi geri alınamaz. 24 ay boyunca kullanılmayan hesaplar, önceden e-posta uyarısı gönderilerek otomatik silinir.') + '</p>' +
      '</section></section>';

    var aside = '<div class="prod-profile-side-title">Mahalle</div>' +
      '<section class="prod-card prod-profile-mini"><h3>Mahalle değiştir</h3><p>Mahallen yılda en fazla 2 kez değiştirilebilir. Değişiklikte bildirim alırsın.</p><button class="prod-btn ghost sm" id="change-hood" type="button">Mahalle değiştir</button></section>' +
      '<section class="prod-card prod-profile-mini"><h3>Misafir mahalle</h3><p>İkinci bir mahalleyi yalnızca okumak için seçebilirsin. Misafir mahallede paylaşım ve yorum yapılamaz; sınırsız değiştirilebilir.</p>' +
        (p.guest_hood_id ? '<p class="prod-note" style="margin:0 0 8px">Misafir: <b>' + esc(p.guest_hood_name || 'Mahalle') + '</b></p><div class="prod-row"><button class="prod-btn ghost sm" id="select-guest-profile" type="button">Değiştir</button><button class="prod-linkbtn" id="clear-guest" type="button">Misafirliği kaldır</button></div>' : '<button class="prod-btn ghost sm" id="select-guest-profile" type="button">Misafir mahalle seç</button>') + '</section>' +
      '<section class="prod-card prod-profile-mini"><h3>Hesap özeti</h3><div class="prod-kv prod-profile-summary-kv"><span>Kullanıcı no</span><b>' + esc(p.user_no || '—') + '</b><span>E-posta</span><b>' + esc(masked) + '</b><span>Mahalle</span><b>' + esc(p.active_hood_name || '—') + '</b><span>Üyelik</span><b>' + esc(memberSince) + '</b></div></section>' +
      (isVerifiedResident()
        ? '<section class="prod-card prod-profile-verified"><span class="prod-profile-verified-ic">' + icon('check', 16) + '</span><div><b>Onaylı sakin</b><p>Mahalle akışına gönderi ve yorum yazabilirsin.</p></div></section>'
        : '<section class="prod-card prod-profile-verified pending"><span class="prod-profile-verified-ic">' + icon('shield', 16) + '</span><div><b>' + (p.verification && p.verification.status === 'pending' ? 'Onay inceleniyor' : 'Onaylı sakin değilsin') + '</b><p>' + (p.verification && p.verification.status === 'pending' ? 'Başvurun değerlendiriliyor.' : 'Gönderi ve yorum yazmak için onaylı sakin ol.') + '</p>' + (p.verification && p.verification.status === 'pending' ? '' : '<button class="prod-btn sm" data-open-verification="1" style="margin-top:8px">Onaylı sakin ol</button>') + '</div></section>') +
      '<section class="prod-card prod-profile-mini prod-profile-privacy"><h3>Veri ve gizlilik</h3><p>Telefon, adres, konum ve gerçek isim istenmez. Sakin profil fotoğrafı bilinçli olarak yoktur; işletme ve kurum hesapları logo ekleyebilir.</p></section>';

    var pp = state.profilePosts;
    var ppInst = activeInstitutionAccount();
    var ppBiz = currentBusinessAccount();
    var ppLabel = ppInst ? ppInst.name : ppBiz ? ppBiz.name : state.feed.guestMode ? 'Misafir mahalle' : publicName(p.display_name);
    var ppType = ppInst ? 'Kurum hesabı' : ppBiz ? 'İşletme hesabı' : state.feed.guestMode ? 'Misafir görünümü' : 'Sakin hesabı';
    var ppRows = pp.rows || [];
    var totals = ppRows.reduce(function (acc, x) {
      acc.views += Number(x.views) || 0;
      acc.clicks += Number(x.comment_clicks) || 0;
      acc.comments += Number(x.comments) || 0;
      return acc;
    }, { views: 0, clicks: 0, comments: 0 });
    var ppPostHtml = ppRows.map(function (x) {
      return '<article class="prod-profile-post-row"><div class="prod-profile-post-main"><p>' + esc((x.body || '').slice(0, 220)) + '</p><small>' + esc(new Date(x.created_at).toLocaleString('tr-TR')) + (x.edited_at ? ' · düzenlenmiştir' : '') + '</small></div><div class="prod-profile-post-metrics"><span title="Görüntülenme">' + icon('eye', 13) + ' ' + Number(x.views || 0) + ' görüntülenme</span><span title="Yorum">' + icon('message', 13) + ' ' + Number(x.comments || 0) + ' yorum</span><span title="Yorumlar butonuna tıklanma">' + Number(x.comment_clicks || 0) + ' tıklama</span><span title="Etkileşim oranı: (yorum + tıklama) / görüntülenme">%' + engagementRate(x.views, Number(x.comments || 0) + Number(x.comment_clicks || 0)) + ' etkileşim</span></div></article>';
    }).join('');
    var postsSection = '<section class="prod-profile-section prod-profile-posts-section">' + sectionHead('Paylaşımlar', esc(ppLabel) + ' · ' + esc(ppType), 'message') +
      (pp.loading ? '<section class="prod-card"><div class="prod-empty">Paylaşımlar yükleniyor…</div></section>'
        : pp.error ? '<section class="prod-card"><p class="prod-error">' + esc(pp.error) + '</p></section>'
        : '<section class="prod-card prod-profile-stats"><div><b>' + ppRows.length + '</b><span>Paylaşım</span></div><div><b>' + totals.views + '</b><span>Görüntülenme</span></div><div><b>' + totals.comments + '</b><span>Yorum</span></div><div><b>' + totals.clicks + '</b><span>Yorum tıklaması</span></div></section>' +
          '<p class="prod-note" style="margin:8px 2px 0">Etkileşim oranı %' + engagementRate(totals.views, totals.comments + totals.clicks) + ' · Bu sayılar anonimdir; paylaşımına kimlerin baktığı gösterilmez.</p>' +
          (ppRows.length ? '<div class="prod-profile-post-list">' + ppPostHtml + '</div>' : '<section class="prod-card"><div class="prod-empty">Bu hesap adına henüz paylaşım yok.</div></section>')) +
      '</section>';
    var ppComments = pp.comments || [];
    var commentsHtml = ppComments.length ? ppComments.map(function (c) {
      var targetAuthor = c.post_author || 'Komşu';
      var targetPreview = String(c.post_body || '').slice(0, 120);
      return '<article class="prod-profile-comment-row"><span class="prod-profile-comment-ic">' + icon('message', 14) + '</span><div><p>' + esc(c.body || '') + '</p><small><b>' + esc(targetAuthor) + '</b> paylaşımına · ' + esc(targetPreview) + (targetPreview.length >= 120 ? '…' : '') + '</small><time>' + esc(new Date(c.created_at).toLocaleString('tr-TR')) + '</time>' + (c.replies != null ? '<div class="prod-profile-post-metrics" style="margin-top:6px"><span title="Yorumuna gelen yanıt">' + icon('message', 13) + ' ' + c.replies + ' yanıt</span><span title="Yorumunun bulunduğu paylaşımın görüntülenmesi">' + icon('eye', 13) + ' ' + c.post_views + ' görüntülenme</span></div>' : '') + '</div></article>';
    }).join('') : '<section class="prod-card"><div class="prod-empty">Başka paylaşımlara yaptığın bir yorum yok.</div></section>';
    var commentsSection = '<section class="prod-profile-section prod-profile-comments-section">' + sectionHead('Yorumlar', 'Diğer paylaşımlara yaptığın yorumlar', 'message') + '<div class="prod-profile-comment-list">' + commentsHtml + '</div></section>';
    if (state.profileMode === 'settings') {
      var settingsTitle = ppInst ? 'Kurum ayarları' : ppBiz ? 'İşletme ayarları' : state.feed.guestMode ? 'Misafir ayarları' : 'Ayarlar';
      var settingsHead = '<div class="prod-page-h" style="margin-bottom:14px"><div><p class="prod-eyebrow">Hesap</p><h1 class="prod-title">' + esc(settingsTitle) + '</h1><p class="prod-sub">Hesap güvenliği, bildirimler, mahalle ve hesap işlemleri.</p></div><button class="prod-btn ghost sm" type="button" data-profile-back="1">← Profile dön</button></div>';
      return '<div class="prod-profile-page">' + settingsHead + '<div class="prod-profile-layout"><div class="prod-profile-main">' + security + notifications + social + institutionCards + account + '</div><aside class="prod-profile-side">' + aside + '</aside></div></div>';
    }
    return '<div class="prod-profile-page">' + hero + postsSection + commentsSection + '</div>';
  }

  function bindProfile() {}
  function isAccountFrozen() {
    return !!(state.profile && state.profile.account_frozen_until && new Date(state.profile.account_frozen_until).getTime() > Date.now());
  }

  function renderFrozenAccount() {
    stopLandingPopups();
    var until = state.profile && state.profile.account_frozen_until ? new Date(state.profile.account_frozen_until).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' }) : '';
    document.getElementById('app').innerHTML = '<div class="prod-frozen-page"><div class="prod-frozen-card"><div class="prod-frozen-ic">' + icon('pause', 26) + '</div><p class="prod-eyebrow">Hesap durumu</p><h1>Hesabın donduruldu</h1><p>Hesabın <b>' + esc(until) + '</b> tarihine kadar donduruldu. İçeriklerin bu süre boyunca görünür kalır; hesabına erişimin kısıtlanır.</p><div class="prod-frozen-actions"><button class="prod-btn" type="button" id="unfreeze-account">' + icon('refresh', 15) + ' Hesabımı yeniden aç</button><button class="prod-btn ghost" type="button" id="signout">Oturumu kapat</button></div><small>Dondurmayı istediğin zaman kaldırabilirsin.</small></div></div>';
  }

  async function freezeAccount() {
    var ok = await siteConfirm({
      title: 'Hesabını dondur?',
      text: 'Hesabın 30 gün boyunca dondurulur. İçeriklerin görünür kalır; senin hesabına erişimin kısıtlanır. İstediğin zaman yeniden açabilirsin.',
      confirmLabel: 'Hesabımı dondur',
      cancelLabel: 'Vazgeç'
    });
    if (!ok) return;
    try {
      var until = await api('/rest/v1/rpc/freeze_my_account', { method: 'POST', body: JSON.stringify({ p_days: 30 }) });
      state.profile.account_frozen_until = until;
      renderFrozenAccount();
      toast('Hesabın donduruldu.');
    } catch (e) { toast(e.message || 'Hesap dondurulamadı.'); }
  }

  async function unfreezeAccount() {
    var btn = document.getElementById('unfreeze-account');
    if (btn) { btn.disabled = true; btn.textContent = 'Açılıyor…'; }
    try {
      await api('/rest/v1/rpc/unfreeze_my_account', { method: 'POST', body: '{}' });
      state.profile.account_frozen_until = null;
      await loadProfile();
      location.reload();
    } catch (e) {
      toast(e.message || 'Hesap yeniden açılamadı.');
      if (btn) { btn.disabled = false; btn.innerHTML = icon('refresh', 15) + ' Hesabımı yeniden aç'; }
    }
  }

  function openDeleteAccount() {
    if (!state.session || !state.session.access_token) return;
    var wrap = document.createElement('div');
    wrap.className = 'prod-modal-backdrop';
    wrap.id = 'delete-account-modal';
    wrap.innerHTML = '<section class="prod-modal" role="dialog" aria-modal="true" aria-labelledby="delete-modal-title">' +
      '<h2 id="delete-modal-title">Hesabını sil</h2>' +
      '<p class="prod-sub">Bu işlem geri alınamaz. Profilin, gönderilerin, yorumların, mahalle üyeliğin ve varsa grup/işletme/kurum bağlantıların silinir. Yasal olarak saklanması gereken trafik kayıtları 2 yıl saklanır.</p>' + '<p class="prod-note">Bir kurumun sahibiysen hesabını silmeden önce kurum sahipliğini başka bir onaylı sakine devretmelisin.</p>' +
      '<label class="prod-field"><span>Onaylamak için <b>SİL</b> yaz</span><input class="prod-input" id="delete-confirm-input" autocomplete="off" autocapitalize="characters"></label>' +
      '<p class="prod-error" id="delete-account-error" style="display:none"></p>' +
      '<div class="prod-row" style="justify-content:flex-end;margin-top:14px">' +
        '<button class="prod-btn ghost" type="button" id="delete-cancel">Vazgeç</button>' +
        '<button class="prod-btn danger" type="button" id="delete-account-confirm">Hesabımı sil</button>' +
      '</div></section>';
    document.body.appendChild(wrap);
    var input = document.getElementById('delete-confirm-input');
    var err = document.getElementById('delete-account-error');
    var btn = document.getElementById('delete-account-confirm');
    function close() { wrap.remove(); }
    document.getElementById('delete-cancel').onclick = close;
    wrap.addEventListener('click', function (e) { if (e.target === wrap) close(); });
    document.addEventListener('keydown', function esc(e) { if (e.key === 'Escape') { close(); document.removeEventListener('keydown', esc); } });
    btn.onclick = async function () {
      if (input.value.trim().toUpperCase() !== 'SİL') {
        err.textContent = 'Devam etmek için SİL yazmalısın.'; err.style.display = 'block'; return;
      }
      btn.disabled = true; btn.textContent = 'Siliniyor…';
      try {
        var res = await fetch('/api/delete-account', { method: 'POST', headers: { Authorization: 'Bearer ' + state.session.access_token } });
        if (res.status !== 204) {
          var data = {}; try { data = await res.json(); } catch (e) {}
          throw new Error(data.error || 'Hesap silinemedi.');
        }
        close();
        clearSession();
        state.consentChecked = false;
        clearPendingAccount();
        history.replaceState(null, '', location.pathname);
        renderLanding();
        toast('Hesabın silindi. Görüşürüz.');
      } catch (e) {
        err.textContent = e.message || 'Hesap silinemedi.'; err.style.display = 'block';
        btn.disabled = false; btn.textContent = 'Hesabımı sil';
      }
    };
    setTimeout(function () { input.focus(); }, 30);
  }

  function vapidKeyBytes(base64) {
    var padded = (base64 + '='.repeat((4 - base64.length % 4) % 4)).replace(/-/g, '+').replace(/_/g, '/');
    var raw = atob(padded);
    var arr = new Uint8Array(raw.length);
    for (var i = 0; i < raw.length; i++) arr[i] = raw.charCodeAt(i);
    return arr;
  }

  async function enablePush() {
    if (!('Notification' in window) || !('PushManager' in window) || !('serviceWorker' in navigator) || !CFG.vapidPublicKey) {
      toast('Bu tarayıcı anlık bildirimi desteklemiyor.'); return;
    }
    var perm = await Notification.requestPermission();
    if (perm !== 'granted') { toast('Bildirim izni verilmedi.'); return; }
    try {
      var reg = await navigator.serviceWorker.ready;
      var sub = await reg.pushManager.getSubscription();
      if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: vapidKeyBytes(CFG.vapidPublicKey) });
      var j = sub.toJSON();
      await api('/rest/v1/push_subscriptions?on_conflict=endpoint', {
        method: 'POST',
        headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
        body: JSON.stringify({ profile_id: state.session.user_id, endpoint: j.endpoint, p256dh: j.keys.p256dh, auth: j.keys.auth, updated_at: new Date().toISOString() })
      });
      state.profile.push_enabled = true;
      renderApp();
      toast('Anlık bildirimler açıldı.');
    } catch (e) { toast(e.message || 'Bildirim açılamadı.'); }
  }

  async function disablePush() {
    try {
      var reg = await navigator.serviceWorker.ready;
      var sub = await reg.pushManager.getSubscription();
      if (sub) {
        var endpoint = sub.endpoint;
        await sub.unsubscribe().catch(function () {});
        await api('/rest/v1/push_subscriptions?endpoint=eq.' + encodeURIComponent(endpoint), { method: 'DELETE' });
      }
      state.profile.push_enabled = false;
      renderApp();
      toast('Anlık bildirimler kapatıldı.');
    } catch (e) { toast(e.message || 'Bildirim kapatılamadı.'); }
  }

  async function saveNotificationPrefs() {
    if (!state.profile) return;
    var body = {
      profile_id: state.session.user_id,
      push_comments: !!state.profile.push_comments,
      push_replies: !!state.profile.push_replies,
      push_groups: !!state.profile.push_groups,
      push_security: !!state.profile.push_security,
      push_official: !!state.profile.push_official,
      quiet_hours_enabled: !!state.profile.quiet_hours_enabled,
      quiet_start: state.profile.quiet_start || '22:00',
      quiet_end: state.profile.quiet_end || '08:00',
      updated_at: new Date().toISOString()
    };
    try {
      await api('/rest/v1/notification_preferences?on_conflict=profile_id', {
        method: 'POST',
        headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
        body: JSON.stringify(body)
      });
      toast('Bildirim tercihleri kaydedildi.');
    } catch (e) { toast(e.message || 'Bildirim tercihleri kaydedilemedi.'); }
  }

  async function toggleDigestScope(scope) {
    var map = { mahalle: 'digest_mahalle', ilce: 'digest_ilce', il: 'digest_il' };
    var field = map[scope];
    if (!field) return;
    var current = { mahalle: !!state.profile.digest_mahalle, ilce: !!state.profile.digest_ilce, il: !!state.profile.digest_il };
    if (current[scope] && !(Object.keys(current).filter(function (k) { return current[k]; }).length > 1)) {
      toast('En az bir e-posta kapsamı açık kalmalı.'); return;
    }
    var next = { mahalle: current.mahalle, ilce: current.ilce, il: current.il };
    next[scope] = !next[scope];
    try {
      await api('/rest/v1/rpc/set_digest_scopes', {
        method: 'POST',
        body: JSON.stringify({ p_mahalle: next.mahalle, p_ilce: next.ilce, p_il: next.il })
      });
      state.profile.digest_mahalle = next.mahalle;
      state.profile.digest_ilce = next.ilce;
      state.profile.digest_il = next.il;
      renderApp();
      toast('E-posta kapsamı güncellendi.');
    } catch (e) { toast(e.message || 'Kapsam kaydedilemedi.'); }
  }

  async function toggleDigest() {
    var next = !(state.profile && state.profile.digest_enabled);
    try {
      await api('/rest/v1/rpc/set_digest_opt_in', { method: 'POST', body: JSON.stringify({ p_enabled: next }) });
      await loadProfile();
      renderApp();
      toast(next ? 'Haftalık özet açıldı.' : 'Haftalık özet kapatıldı.');
    } catch (e) { toast(e.message || 'Tercih kaydedilemedi.'); }
  }

  function signOut() {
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
    [state.feed.posts || [], state.events.items || []].forEach(function (list) {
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
    if (el.dataset && el.dataset.instOpen) { e.preventDefault(); openInstitutionInfo(el.dataset.instOpen); return; }
    if (el.dataset && el.dataset.profileBack) { e.preventDefault(); state.profileMode = 'activity'; go('profile'); return; }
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
      var sureSignOut = await siteConfirm({ title: 'Oturumu kapat?', text: 'Bu cihazdaki oturumun kapatılacak. Yeniden giriş yapman gerekecek.', confirmLabel: 'Çıkış yap', cancelLabel: 'Vazgeç', danger: true });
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
  renderApp = function () { _renderApp(); updateNavBadges(); updatePwaUi(); if (state.view === 'profile') { var s = document.getElementById('signout'); if (s) s.onclick = signOut; var c = document.getElementById('change-hood'); if (c) c.onclick = function () { openOnboarding('change'); }; } };

  boot();
})();









