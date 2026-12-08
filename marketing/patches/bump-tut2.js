const fs = require('fs');
const path = require('path');
const dir = path.join(__dirname, '..', '..', 'prod');
const bumps = { 'app.js': 332, 'app-account.js': 4, 'app-feed.js': 14, 'app-institution.js': 6, 'app-jobs.js': 8 };
for (const f of fs.readdirSync(dir).filter(x => x.endsWith('.html'))) {
  const p = path.join(dir, f);
  let s = fs.readFileSync(p, 'utf8');
  const o = s;
  s = s.replace(/styles\.css\?v=\d+/g, 'styles.css?v=211');
  if (f === 'index.html') {
    for (const k of Object.keys(bumps)) {
      const re = new RegExp('(["/])' + k.replace(/[.]/g, '\\.') + '\\?v=\\d+', 'g');
      s = s.replace(re, '$1' + k + '?v=' + bumps[k]);
    }
  }
  if (s !== o) { fs.writeFileSync(p, s, 'utf8'); console.log('güncellendi', f); }
}
