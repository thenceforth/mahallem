const fs = require('fs');
const p = require('path').join(__dirname, '..', '..', 'prod', 'app.js');
let s = fs.readFileSync(p, 'utf8').replace(/\r\n/g, '\n');
const a = "  function signOut() {\n    clearSession();\n";
if (s.split(a).length !== 2) throw new Error('signOut yok');
s = s.replace(a, "  function signOut() {\n    try { sessionStorage.removeItem('mh.prod.route.v1'); } catch (e) {}\n    clearSession();\n");
fs.writeFileSync(p, s, 'utf8');
console.log('ok');
