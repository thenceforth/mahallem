const fs = require('fs');
const p = require('path').join(__dirname, '..', '..', 'prod', 'app-sitepanel.js');
let s = fs.readFileSync(p, 'utf8').replace(/\r\n/g, '\n');
const a = "if (finance) quick.push(['finodeme', 'Ödeme bildir', 'check']);";
if (s.split(a).length !== 2) throw new Error('yok');
s = s.replace(a, "if (finance) quick.push(['finborc', 'Borcumu öde', 'wallet']);");
fs.writeFileSync(p, s, 'utf8');
console.log('ok');
