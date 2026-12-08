const fs = require('fs');
function load(p) { return fs.readFileSync(p, 'utf8').replace(/\r\n/g, '\n'); }
function rep(s, a, b, label) { const n = s.split(a).length - 1; if (n !== 1) throw new Error(label + ': ' + n + ' eşleşme'); return s.replace(a, b); }
const helper = "\n    function safeUrl(u) { var s = String(u || '').trim(); if (!s) return ''; if (!/^https?:\\/\\//i.test(s)) s = 'https://' + s; try { var x = new URL(s); return (x.protocol === 'https:' || x.protocol === 'http:') ? x.toString() : ''; } catch (e) { return ''; } }\n";

let inst = load('prod/app-institution.js');
inst = rep(inst, "  window.MHMods.institution = function (ctx) {\n", "  window.MHMods.institution = function (ctx) {" + helper, 'inst helper');
inst = rep(inst, "if (x.contact_website) contacts += '<a class=\"inst-info-row\" href=\"' + esc(x.contact_website) + '\"",
  "if (x.contact_website && safeUrl(x.contact_website)) contacts += '<a class=\"inst-info-row\" href=\"' + esc(safeUrl(x.contact_website)) + '\"", 'inst href');
fs.writeFileSync('prod/app-institution.js', inst);

let team = load('prod/app-team.js');
team = rep(team, "  window.MHMods.team = function (ctx) {\n", "  window.MHMods.team = function (ctx) {" + helper, 'team helper');
team = rep(team, "(a.map_url ? '<a class=\"prod-btn sm ghost\" href=\"' + esc(a.map_url) + '\"",
  "(a.map_url && safeUrl(a.map_url) ? '<a class=\"prod-btn sm ghost\" href=\"' + esc(safeUrl(a.map_url)) + '\"", 'team href');
fs.writeFileSync('prod/app-team.js', team);
console.log('ok');
