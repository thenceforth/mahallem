// Geri dönünce kaydırma konumu ve akışın yeniden yüklenmemesi
const fs = require('fs');
const p = require('path').join(__dirname, '..', '..', 'prod', 'app.js');
let s = fs.readFileSync(p, 'utf8').replace(/\r\n/g, '\n');
function rep(from, to, label) { if (s.split(from).length !== 2) throw new Error(label); s = s.replace(from, () => to); }
rep("  var navLastKey = null, navDepth = 0, navApplying = false;\n",
  "  var navLastKey = null, navDepth = 0, navApplying = false, navScrollY = 0;\n  window.addEventListener('scroll', function () { navScrollY = window.scrollY || 0; }, { passive: true });\n", 'scroll var');
rep("      else { navDepth += 1; r.depth = navDepth; history.pushState({ mh: r }, ''); }",
  "      else {\n        var cs = history.state;\n        if (cs && cs.mh) { cs.mh.sy = navScrollY; history.replaceState(cs, ''); }\n        navDepth += 1; r.depth = navDepth; history.pushState({ mh: r }, '');\n      }", 'push sy');
rep("    applyRoute(r, true).then(function (ok) { if (!ok) go('feed'); done(); }, function () { go('feed'); done(); });",
  "    applyRoute(r, true).then(function (ok) {\n      if (!ok) go('feed');\n      done();\n      var y = Number(r.sy) || 0;\n      if (ok && y) { setTimeout(function () { window.scrollTo(0, y); }, 60); setTimeout(function () { if (Math.abs((window.scrollY || 0) - y) > 40) window.scrollTo(0, y); }, 500); }\n    }, function () { go('feed'); done(); });", 'pop scroll');
rep("      if (r.v === 'feed') { if (fromPop) { go('feed'); return true; } return false; }",
  "      if (r.v === 'feed') {\n        if (!fromPop) return false;\n        if (state.feed.posts && state.feed.posts.length) { state.view = 'feed'; state.navOpen = navGroupOfView('feed'); renderApp(); }\n        else go('feed');\n        return true;\n      }", 'feed cached');
fs.writeFileSync(p, s, 'utf8');
console.log('ok');
