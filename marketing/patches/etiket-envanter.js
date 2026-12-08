// Site yönetimi modüllerindeki form alanı etiketleri ve başlıklar
const fs = require('fs'), path = require('path');
const dir = path.join(__dirname, '..', '..', 'prod');
const files = ['app-sitepanel.js', 'app-sitefinance.js', 'app-ops.js', 'app-bizops.js'];
const set = new Map();
for (const f of files) {
  if (!fs.existsSync(path.join(dir, f))) continue;
  const s = fs.readFileSync(path.join(dir, f), 'utf8');
  const res = [
    /<label class="prod-field[^"]*"><span>([^<]{2,60})/g,
    /<label(?: class="[^"]*")?(?: style="[^"]*")?>([A-ZÇĞİÖŞÜa-zçğıöşü][^<'"]{1,50})</g,
    /<h2[^>]*>([^<']{3,60})<\/h2>/g,
    /<h3[^>]*>([^<']{3,60})<\/h3>/g
  ];
  res.forEach((re, k) => { let m; while ((m = re.exec(s))) { const t = m[1].trim(); if (!set.has(t)) set.set(t, (k < 2 ? 'alan' : 'başlık') + ' · ' + f); } });
}
console.log([...set.entries()].map(([t, w]) => t + '  [' + w + ']').join('\n'));
