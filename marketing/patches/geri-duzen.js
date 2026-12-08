// Tek tip geri düğmesi + tarayıcı geri tuşunun site içinde çalışması
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..', '..');
function load(f) { return fs.readFileSync(path.join(root, f), 'utf8').replace(/\r\n/g, '\n'); }
function save(f, s) { fs.writeFileSync(path.join(root, f), s, 'utf8'); }
function rep(s, from, to, label, all) {
  const n = s.split(from).length - 1;
  if (all ? n < 1 : n !== 1) throw new Error(label + ': eşleşme sayısı ' + n);
  return all ? s.split(from).join(to) : s.replace(from, () => to);
}
const SVG = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg>';
function B(attr) { return '<button type="button" class="prod-back" data-nav-back="1" ' + attr + '>' + SVG + '<span>Geri</span></button>'; }

/* ---- app.js ---- */
let a = load('prod/app.js');
a = rep(a, '<button class="prod-linkbtn" data-group-back="1">← Gruplarım</button>', B('data-group-back="1"'), 'group back');
a = rep(a, '<button class="prod-linkbtn" data-biz-back="1">← İşletmelere dön</button>', B('data-biz-back="1"'), 'biz apply back');
a = rep(a, '<button class="prod-btn ghost" data-admin-back="1">← Profil</button>', B('data-admin-back="1"'), 'admin back');
a = rep(a, '<button class="prod-linkbtn" type="button" data-view="kurumlar">← Kurumlar</button>', B('data-view="kurumlar"'), 'kurumlar back');
// Tıklama: geçmiş varsa tarayıcı geçmişinde bir adım geri (önce çalışsın diye erken kayıt)
a = rep(a, '  var NAV_TREE = [\n', `  document.addEventListener('click', function (e) {
    var nb = e.target && e.target.closest && e.target.closest('[data-nav-back]');
    if (!nb || !window.MHNav || !window.MHNav.canBack()) return;
    e.preventDefault(); e.stopImmediatePropagation();
    try { history.back(); } catch (x) {}
  }, true);

  var NAV_TREE = [
`, 'early listener');
// Rota: geçmiş ile eşitleme
a = rep(a, `  async function restoreRoute() {
    var r = null;
    try { r = JSON.parse(sessionStorage.getItem(ROUTE_KEY) || 'null'); } catch (e) { r = null; }
    if (!r || !r.v || r.v === 'feed' || r.guest) return false;
    if (Date.now() - (Number(r.at) || 0) > 12 * 3600 * 1000) return false;
    if ((r.ctx || 'resident') !== (state.accountContext || 'resident') || (r.biz || null) !== (state.businessContext || null)) return false;
    try {
      if (ROUTE_SIMPLE[r.v]) {`, `  async function restoreRoute() {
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
      if (r.v === 'feed') { if (fromPop) { go('feed'); return true; } return false; }
      if (r.v === 'groupSite' && state.view === 'groupSite' && state.sitePanel && state.sitePanel.groupId === r.id && r.tab) { state.sitePanel.tab = r.tab; state.sitePanel.navSheet = false; renderApp(); return true; }
      if (r.v === 'account' && state.view === 'account' && state.account && state.account.kind === r.kind && state.account.id === r.id) return true;
      if (ROUTE_SIMPLE[r.v]) {`, 'applyRoute');
a = rep(a, `  window.MHRoute = { restore: restoreRoute };\n`, `  window.MHRoute = { restore: restoreRoute };
  var NEEDS_ID = { groupDetail: 1, groupSite: 1, groupChat: 1, dmThread: 1, account: 1 };
  var navLastKey = null, navDepth = 0, navApplying = false;
  try { if (history.state && history.state.mh) navDepth = Number(history.state.mh.depth) || 0; } catch (e) {}
  function routeKey(r) { return [r.v, r.id || '', r.tab || '', r.kind || '', r.mode || '', r.ctx || '', r.biz || '', r.guest ? 'g' : ''].join('|'); }
  function syncHistory() {
    if (!state.session || !state.profile || !state.view || state.view === 'onboarding') return;
    var r = routeSnapshot();
    if (NEEDS_ID[r.v] && !r.id) return;
    var k = routeKey(r);
    if (k === navLastKey) return;
    try {
      if (navLastKey === null || navApplying) { r.depth = navDepth; history.replaceState({ mh: r }, ''); }
      else { navDepth += 1; r.depth = navDepth; history.pushState({ mh: r }, ''); }
    } catch (e) {}
    navLastKey = k;
  }
  window.addEventListener('popstate', function (e) {
    if (!state.session || !e.state || !e.state.mh) return;
    var r = e.state.mh;
    navDepth = Number(r.depth) || 0;
    navApplying = true;
    state.tabMenu = null; state.mobileNotifOpen = false;
    function done() { setTimeout(function () { navApplying = false; var cur = routeSnapshot(); if (!(NEEDS_ID[cur.v] && !cur.id)) navLastKey = routeKey(cur); }, 0); }
    applyRoute(r, true).then(function (ok) { if (!ok) go('feed'); done(); }, function () { go('feed'); done(); });
  });
  window.MHNav = { canBack: function () { return navDepth > 0; } };
`, 'nav funcs');
a = rep(a, "  renderApp = function () { _renderApp(); saveRoute(); maybeOpenTalep();", "  renderApp = function () { _renderApp(); saveRoute(); syncHistory(); maybeOpenTalep();", 'render hook');
a = rep(a, "    try { history.replaceState(null, '', location.pathname); } catch (e) {}\n    setTimeout(function () { go(_vw); }, 0);",
  "    try { history.replaceState(history.state, '', location.pathname); } catch (e) {}\n    setTimeout(function () { go(_vw); }, 0);", 'talep replace');
save('prod/app.js', a);

/* ---- app-auth.js: açılışta geçmiş kaydını silme ---- */
let au = load('prod/app-auth.js');
au = rep(au, "        history.replaceState(null, '', location.pathname);\n        await loadUser();", "        history.replaceState(history.state, '', location.pathname);\n        await loadUser();", 'boot replace');
save('prod/app-auth.js', au);

/* ---- modüller ---- */
let ac = load('prod/app-account.js');
ac = rep(ac, '<div class="acct-topbar"><button type="button" class="prod-linkbtn" data-acct-back="1">‹ Geri</button></div>', '<div class="acct-topbar">' + B('data-acct-back="1"') + '</div>', 'acct');
save('prod/app-account.js', ac);

let dm = load('prod/app-dm.js');
dm = rep(dm, '<div class="acct-topbar"><button type="button" class="prod-linkbtn" data-dm-back="1">‹ Mesajlar</button></div>', '<div class="acct-topbar">' + B('data-dm-back="1"') + '</div>', 'dm');
save('prod/app-dm.js', dm);

let bz = load('prod/app-business.js');
bz = rep(bz, '<button class="prod-linkbtn" data-biz-back="1">← İşletmeler</button>', B('data-biz-back="1"'), 'business');
bz = rep(bz, '<button class="prod-btn ghost" data-biz-back="1">Geri</button>', '<button class="prod-btn ghost" data-biz-back="1">İşletmelere dön</button>', 'business err');
save('prod/app-business.js', bz);

let bs = load('prod/app-bizsite.js');
bs = rep(bs, '<button class="prod-linkbtn" data-site-back="1">← İşletme paneline dön</button>', B('data-site-back="1"'), 'bizsite');
bs = rep(bs, '<button class="prod-btn ghost" data-site-back="1">Geri</button>', '<button class="prod-btn ghost" data-site-back="1">İşletme paneline dön</button>', 'bizsite err');
save('prod/app-bizsite.js', bs);

let ap = load('prod/app-applies.js');
ap = rep(ap, '<button class="prod-linkbtn" data-inst-back="1">← Vazgeç</button>', B('data-inst-back="1"'), 'applies inst');
ap = rep(ap, '<button class="prod-linkbtn" data-verify-back="1">← Profile dön</button>', B('data-verify-back="1"'), 'applies verify');
save('prod/app-applies.js', ap);

let ins = load('prod/app-institution.js');
ins = rep(ins, '<button class="prod-linkbtn" data-inst-back="1">← Profile dön</button>', B('data-inst-back="1"'), 'institution');
save('prod/app-institution.js', ins);

let pr = load('prod/app-profile.js');
pr = rep(pr, '<button class="prod-btn ghost sm" type="button" data-profile-back="1">← Profile dön</button>', B('data-profile-back="1"'), 'profile');
save('prod/app-profile.js', pr);

let sp = load('prod/app-sitepanel.js');
sp = rep(sp, '<button class="prod-btn ghost sm" data-site-back="1">← Gruplarım</button>', B('data-site-back="1"'), 'site staff', true);
sp = rep(sp, `'<button class="prod-btn ghost sm site-back-btn" data-site-back="1" aria-label="Gruplarıma dön">' + icon('chevron-left', 14) + '<span>Gruplarım</span></button>`, `'`, 'site v2 back');
sp = rep(sp, `'<div class="site-admin-head"><div class="site-admin-logo">' + icon(isVeli`, `'<div class="site-admin-head">' + '${B('data-site-back="1"')}' + '<div class="site-admin-logo">' + icon(isVeli`, 'site head');
save('prod/app-sitepanel.js', sp);

let ms = load('prod/app-messages.js');
ms = rep(ms, `'<button class="chat-back" data-chat-back="1" aria-label="' + backLabel + '">' + icon('arrow', 18) + '</button>'`,
  `'<button type="button" class="chat-back" data-nav-back="1" data-chat-back="1" aria-label="Geri">' + icon('chevron-left', 20) + '</button>'`, 'chat back');
save('prod/app-messages.js', ms);

/* ---- görünüm ---- */
let css = load('prod/styles.css');
if (css.indexOf('/* Geri düğmesi */') < 0) {
  css += `
/* Geri düğmesi */
.prod-back { display: inline-flex; align-items: center; gap: 4px; height: 36px; margin: 0 0 12px; padding: 0 14px 0 9px; border: 1px solid var(--prod-line); border-radius: 999px; background: var(--prod-card); color: var(--prod-ink); font: inherit; font-size: 14px; font-weight: 650; line-height: 1; cursor: pointer; transition: border-color .15s ease, color .15s ease; -webkit-tap-highlight-color: transparent; }
.prod-back:hover { border-color: var(--prod-brand); color: var(--prod-brand); }
.prod-back:focus-visible { outline: 2px solid var(--prod-brand); outline-offset: 2px; }
.prod-back svg { flex-shrink: 0; }
.acct-topbar .prod-back { margin-bottom: 10px; }
.prod-page-h > .prod-back { margin-bottom: 0; }
.site-admin-head { flex-wrap: wrap; }
.site-admin-head > .prod-back { flex-basis: auto; margin: 0 100% 2px 0; }
.chat-back svg { display: block; }
`;
  save('prod/styles.css', css);
}
console.log('tamam');
