const fs = require('fs');
const p = require('path').join(__dirname, '..', '..', 'prod', 'app.js');
let s = fs.readFileSync(p, 'utf8').replace(/\r\n/g, '\n');
const from = '  var teamMod = window.MHMods.team({';
if (s.split(from).length !== 2) throw new Error('teamMod');
s = s.replace(from, () => "  var teamModStub = { isTeamKind: function () { return false; }, kindLabel: function () { return ''; }, kindOptions: function () { return ''; }, instSelectHtml: function () { return ''; }, afterFormRender: function () {}, submitRequest: function () { return Promise.resolve(false); }, requestsSection: function () { return ''; }, panel: function () { return ''; }, reset: function () {} };\n  var teamMod = !window.MHMods.team ? teamModStub : window.MHMods.team({");
fs.writeFileSync(p, s, 'utf8');
console.log('ok');
