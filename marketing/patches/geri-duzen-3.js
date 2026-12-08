// Personel panellerinde geri düğmesi de başa
const fs = require('fs');
const p = require('path').join(__dirname, '..', '..', 'prod', 'app-sitepanel.js');
let s = fs.readFileSync(p, 'utf8').replace(/\r\n/g, '\n');
const BTN = '<button type="button" class="prod-back" data-nav-back="1" data-site-back="1"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg><span>Geri</span></button>';
function cnt(x) { return s.split(x).length - 1; }
const a1 = "olarak çalışıyorsun</p></div>" + BTN;
const a2 = "olarak çalışıyorsun</p></div>' +\n        '" + BTN;
if (cnt(a1) + cnt(a2) !== 2) throw new Error('staff btn ' + cnt(a1) + '/' + cnt(a2));
s = s.split(a1).join("olarak çalışıyorsun</p></div>").split(a2).join("olarak çalışıyorsun</p></div>' +\n        '");
const h = "<div class=\"site-admin-head\"><div class=\"site-admin-logo\">' + icon('shield', 24)";
if (cnt(h) !== 2) throw new Error('head ' + cnt(h));
s = s.split(h).join("<div class=\"site-admin-head\">" + BTN + "<div class=\"site-admin-logo\">' + icon('shield', 24)");
fs.writeFileSync(p, s, 'utf8');
console.log('ok');
