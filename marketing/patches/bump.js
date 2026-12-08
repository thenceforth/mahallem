// Kullanım: node bump.js app.js app-messages.js styles.css  → her birinin ?v= numarasını 1 artırır (tüm HTML'lerde)
const fs = require('fs');
const path = require('path');
const dir = path.join(__dirname, '..', '..', 'prod');
const names = process.argv.slice(2);
const htmls = fs.readdirSync(dir).filter(x => x.endsWith('.html'));
for (const name of names) {
  const re = new RegExp('(["/])' + name.replace(/[.]/g, '\\.') + '\\?v=(\\d+)', 'g');
  let max = 0;
  for (const f of htmls) { const s = fs.readFileSync(path.join(dir, f), 'utf8'); let mm; while ((mm = re.exec(s))) max = Math.max(max, Number(mm[2])); }
  const next = max + 1;
  for (const f of htmls) {
    const p = path.join(dir, f); const s = fs.readFileSync(p, 'utf8');
    const t = s.replace(re, '$1' + name + '?v=' + next);
    if (t !== s) fs.writeFileSync(p, t, 'utf8');
  }
  console.log(name, '->', next);
}
