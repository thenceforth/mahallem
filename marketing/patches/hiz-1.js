const fs = require('fs');
function load(p) { return fs.readFileSync(p, 'utf8').replace(/\r\n/g, '\n'); }
function rep(s, a, b, label) { const n = s.split(a).length - 1; if (n !== 1) throw new Error(label + ': ' + n + ' eşleşme'); return s.replace(a, b); }

// 1) Açılış: kaldığın sayfaya dönerken akışın ve bildirimlerin bitmesini bekleme; paralel yükle.
let auth = load('prod/app-auth.js');
auth = rep(auth,
  "        state.view = 'feed';\n        await loadFeed();\n        await refreshUnreadNotifications();\n        var restored = false;\n        try { restored = !!(window.MHRoute && (await window.MHRoute.restore())); } catch (re) { restored = false; }\n        if (!restored) renderApp();\n",
  "        state.view = 'feed';\n        var feedErr = null;\n        var feedP = loadFeed().catch(function (fe) { feedErr = fe; });\n        refreshUnreadNotifications();\n        var restored = false;\n        try { restored = !!(window.MHRoute && (await window.MHRoute.restore())); } catch (re) { restored = false; }\n        if (!restored) { await feedP; if (feedErr) throw feedErr; renderApp(); }\n",
  'boot');
fs.writeFileSync('prod/app-auth.js', auth);

// 2) Site paneli: 7 ardışık yükleme dalgası tek paralel dalgaya
let sp = load('prod/app-sitepanel.js');
const anchors = [
  "        var res = await Promise.all([\n          api(base + 'group_ledger",
  "        if (sp.group && sp.group.kind === 'veli') {\n          try { sp.meetings",
  "        try {\n          var extra = await Promise.all([",
  "        sp.buildings = []; sp.units = []; sp.unitNotices = [];\n        if (sp.group && sp.group.kind === 'site') {",
  "        if (sp.group && sp.group.kind === 'site') {\n          sp.shifts = [];",
  "        if (sp.group && sp.group.kind === 'veli') {\n          try {\n            var cls",
  "        if (sp.group && sp.group.kind === 'site' && finance) {",
  "      } catch (e) {\n        sp.error = e.message || 'Site yönetimi verileri yüklenemedi.';"
];
const idx = anchors.map((a, i) => { const n = sp.split(a).length - 1; if (n !== 1) throw new Error('anchor ' + i + ': ' + n); return sp.indexOf(a); });
for (let i = 1; i < idx.length; i++) if (idx[i] <= idx[i - 1]) throw new Error('sıra ' + i);
let mid = '        // Birbirinden bağımsız yüklemeler aynı anda yapılır (önceden 7 ayrı tur bekleniyordu)\n        await Promise.all([\n';
for (let i = 0; i < idx.length - 1; i++) {
  mid += '          (async function () {\n' + sp.slice(idx[i], idx[i + 1]).replace(/\n$/, '').split('\n').map(l => '    ' + l).join('\n') + '\n          })()' + (i < idx.length - 2 ? ',' : '') + '\n';
}
mid += '        ]);\n';
sp = sp.slice(0, idx[0]) + mid + sp.slice(idx[idx.length - 1]);
fs.writeFileSync('prod/app-sitepanel.js', sp);

// 3) Finans: 4 ardışık yönetici çağrısı tek turda
let fin = load('prod/app-sitefinance.js');
fin = rep(fin,
  "        f.removed = manager ? (await optional(function () { return rpc('site_fin_removed_members', { p_group_id: gid }); }, [])) : [];\n        f.outbox = manager ? (await optional(function () { return rpc('site_fin_outbox_list', { p_group_id: gid }); }, [])) : [];\n        f.audit = manager ? (await optional(function () { return rpc('site_fin_audit_list', { p_group_id: gid }); }, [])) : [];\n        f.views = manager ? (await optional(function () { return rpc('site_fin_views', { p_group_id: gid }); }, [])) : [];\n",
  "        var mx = manager ? await Promise.all([\n          optional(function () { return rpc('site_fin_removed_members', { p_group_id: gid }); }, []),\n          optional(function () { return rpc('site_fin_outbox_list', { p_group_id: gid }); }, []),\n          optional(function () { return rpc('site_fin_audit_list', { p_group_id: gid }); }, []),\n          optional(function () { return rpc('site_fin_views', { p_group_id: gid }); }, [])\n        ]) : [[], [], [], []];\n        f.removed = mx[0]; f.outbox = mx[1]; f.audit = mx[2]; f.views = mx[3];\n",
  'fin');
// yönetici çağrıları ana çağrılarla aynı anda başlasın
fin = rep(fin, "      try {\n        var r = await Promise.all(calls);",
  "      try {\n        var r = await Promise.all(calls);", 'fin noop');
fs.writeFileSync('prod/app-sitefinance.js', fin);
console.log('ok');
