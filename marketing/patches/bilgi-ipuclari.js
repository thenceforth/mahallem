const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..', '..');
function load(f) { return fs.readFileSync(path.join(root, f), 'utf8').replace(/\r\n/g, '\n'); }
function save(f, s) { fs.writeFileSync(path.join(root, f), s, 'utf8'); }
function rep(s, from, to, label) { if (s.split(from).length !== 2) throw new Error(label); return s.replace(from, () => to); }
let a = load('prod/app.js');
a = rep(a, "  renderApp = function () { _renderApp(); saveRoute(); syncHistory(); maybeOpenTalep();",
  "  renderApp = function () { _renderApp(); saveRoute(); syncHistory(); if (window.MHTips) { window.MHTips.hide(); if (state.view === 'groupSite') window.MHTips.apply(document.getElementById('app')); } maybeOpenTalep();", 'hook');
save('prod/app.js', a);
let ix = load('prod/index.html');
ix = rep(ix, '<script src="app-team.js?v=2"></script>', '<script src="app-team.js?v=2"></script><script src="app-tips.js?v=1"></script>', 'index');
save('prod/index.html', ix);
let css = load('prod/styles.css');
if (css.indexOf('/* Alan açıklamaları */') < 0) {
  css += `
/* Alan açıklamaları */
.mh-info { display: inline-flex; align-items: center; justify-content: center; flex-shrink: 0; width: 17px; height: 17px; margin: 0 0 0 6px; padding: 0; border: 1.5px solid currentColor; border-radius: 50%; background: transparent; color: var(--prod-muted); font: italic 700 11px/1 Georgia, 'Times New Roman', serif; vertical-align: 1px; cursor: help; -webkit-tap-highlight-color: transparent; }
.mh-info:hover, .mh-info[aria-expanded="true"] { color: var(--prod-brand); }
.mh-info:focus-visible { outline: 2px solid var(--prod-brand); outline-offset: 2px; }
.mh-tip-label { display: inline-flex; align-items: center; }
.mh-tip-pop { position: fixed; z-index: 100000; padding: 10px 12px; border-radius: 10px; background: var(--prod-ink); color: var(--prod-card); font-size: 13px; font-weight: 500; line-height: 1.5; box-shadow: 0 12px 30px -12px rgba(0, 0, 0, .5); pointer-events: none; }
h2 .mh-info, h3 .mh-info { width: 16px; height: 16px; font-size: 10.5px; vertical-align: 2px; }
`;
  save('prod/styles.css', css);
}
console.log('ok');
