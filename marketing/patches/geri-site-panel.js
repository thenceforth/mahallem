// Site paneli: bölüm değişimleri geçmişe ayrı adım yazılmaz; Geri panelden çıkar; tam ekran kapanır
const fs = require('fs');
const p = require('path').join(__dirname, '..', '..', 'prod', 'app.js');
let s = fs.readFileSync(p, 'utf8').replace(/\r\n/g, '\n');
function rep(from, to, label) { if (s.split(from).length !== 2) throw new Error(label); s = s.replace(from, () => to); }

// Tam ekranı kapatan ortak yardımcı + erken tıklama dinleyicisi
rep(`  document.addEventListener('click', function (e) {
    var nb = e.target && e.target.closest && e.target.closest('[data-nav-back]');
    if (!nb || !window.MHNav || !window.MHNav.canBack()) return;
    e.preventDefault(); e.stopImmediatePropagation();
    try { history.back(); } catch (x) {}
  }, true);
`, `  function exitSiteFullscreen() {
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
`, 'listener');

rep("  var navLastKey = null, navDepth = 0, navApplying = false, navScrollY = 0;\n",
  "  var navLastKey = null, navLastRoute = null, navDepth = 0, navApplying = false, navScrollY = 0;\n", 'vars');

rep(`    var r = routeSnapshot();
    if (NEEDS_ID[r.v] && !r.id) return;
    var k = routeKey(r);
    if (k === navLastKey) return;
    try {
      if (navLastKey === null || navApplying) { r.depth = navDepth; history.replaceState({ mh: r }, ''); }`,
`    var r = routeSnapshot();
    if (NEEDS_ID[r.v] && !r.id) return;
    // Site/veli grubunun ara grup sayfası geçmişe yazılmaz (panel kendiliğinden açılır)
    if (r.v === 'groupDetail' && state.groups.detail && state.groups.detail.group && (state.groups.detail.group.kind === 'site' || state.groups.detail.group.kind === 'veli')) return;
    var k = routeKey(r);
    if (k === navLastKey) return;
    // Aynı site panelinde bölüm değişimi: yeni adım değil, mevcut adım güncellenir
    var samePanel = r.v === 'groupSite' && navLastRoute && navLastRoute.v === 'groupSite' && navLastRoute.id === r.id;
    try {
      if (navLastKey === null || navApplying || samePanel) { r.depth = navDepth; history.replaceState({ mh: r }, ''); }`, 'sync');
rep("    navLastKey = k;\n  }\n", "    navLastKey = k;\n    navLastRoute = r;\n  }\n", 'last route');

rep("    navDepth = Number(r.depth) || 0;\n    navApplying = true;\n",
  "    navDepth = Number(r.depth) || 0;\n    navApplying = true;\n    exitSiteFullscreen();\n", 'pop fs');
rep("navApplying = false; var cur = routeSnapshot(); if (!(NEEDS_ID[cur.v] && !cur.id)) navLastKey = routeKey(cur); }",
  "navApplying = false; var cur = routeSnapshot(); if (!(NEEDS_ID[cur.v] && !cur.id)) { navLastKey = routeKey(cur); navLastRoute = cur; } }", 'done route');

// Geçmişten grup sayfasına dönülürse site paneli kendiliğinden açılmasın diye sade açılış; site/veli ise paneli aç
rep("      if (r.v === 'groupDetail' && r.id) { await openGroupDetail(r.id); return !!state.groups.detail; }",
  "      if (r.v === 'groupDetail' && r.id) {\n        await openGroupDetail(r.id, true);\n        var gk = state.groups.detail && state.groups.detail.group ? state.groups.detail.group.kind : '';\n        if (gk === 'site' || gk === 'veli') { await openGroupSitePanel(r.id); return true; }\n        return !!state.groups.detail;\n      }", 'apply detail');
fs.writeFileSync(p, s, 'utf8');
console.log('ok');
