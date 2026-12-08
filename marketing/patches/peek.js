const fs = require('fs');
const f = process.argv[2], pat = process.argv[3], n = Number(process.argv[4] || 400);
const s = fs.readFileSync(require('path').join(__dirname, '..', '..', f), 'utf8');
let i = -1, k = 0;
while ((i = s.indexOf(pat, i + 1)) >= 0 && k < 5) { console.log('@' + i + ': ' + JSON.stringify(s.slice(i, i + n))); k++; }
if (!k) console.log('YOK');
