// Sayfa yenilenince açık olan sayfaya geri dönme (sekme başına, sessionStorage)
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..', '..');
function load(f) { return fs.readFileSync(path.join(root, f), 'utf8').replace(/\r\n/g, '\n'); }
function save(f, s) { fs.writeFileSync(path.join(root, f), s, 'utf8'); }
function rep(s, from, to, label) {
  const n = s.split(from).length - 1;
  if (n !== 1) throw new Error(label + ': eşleşme sayısı ' + n);
  return s.replace(from, () => to);
}

let a = load('prod/app.js');
a = rep(a, "  var _talepOpened = false;\n", `  // Sayfa yenilenince kalınan yere dönme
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
    if ((r.ctx || 'resident') !== (state.accountContext || 'resident') || (r.biz || null) !== (state.businessContext || null)) return false;
    try {
      if (ROUTE_SIMPLE[r.v]) {
        if (r.v === 'notifications' && r.filter) state.notifications.filter = r.filter;
        go(r.v);
        if (r.v === 'profile' && r.mode === 'settings') { state.profileMode = 'settings'; renderApp(); }
        return true;
      }
      if (r.v === 'groupDetail' && r.id) { await openGroupDetail(r.id); return !!state.groups.detail; }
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
  var _talepOpened = false;
`, 'route funcs');
a = rep(a, "  renderApp = function () { _renderApp(); maybeOpenTalep();", "  renderApp = function () { _renderApp(); saveRoute(); maybeOpenTalep();", 'save hook');
save('prod/app.js', a);

let au = load('prod/app-auth.js');
au = rep(au,
  "        state.view = 'feed';\n        await loadFeed();\n        await refreshUnreadNotifications();\n        renderApp();\n        startUnreadPolling();\n      } catch (e) {",
  "        state.view = 'feed';\n        await loadFeed();\n        await refreshUnreadNotifications();\n        var restored = false;\n        try { restored = !!(window.MHRoute && (await window.MHRoute.restore())); } catch (re) { restored = false; }\n        if (!restored) renderApp();\n        startUnreadPolling();\n      } catch (e) {", 'boot');
save('prod/app-auth.js', au);
console.log('tamam');
