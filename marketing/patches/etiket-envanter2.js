// Site genelinde form alanı etiketleri (site yönetimi hariç) — form kimliğiyle
const fs = require('fs'), path = require('path');
const dir = path.join(__dirname, '..', '..', 'prod');
const files = ['app.js', 'app-business.js', 'app-bizsite.js', 'app-bizops.js', 'app-jobs.js', 'app-institution.js', 'app-profile.js', 'app-applies.js', 'app-complaints.js', 'app-team.js', 'app-feed.js', 'app-events.js', 'app-account.js', 'app-dm.js', 'app-ops.js'];
const out = new Map();
for (const f of files) {
  const s = fs.readFileSync(path.join(dir, f), 'utf8');
  const re = /<label(?: class="([^"]*)")?[^>]*>(?:<span>)?([A-ZÇĞİÖŞÜa-zçğıöşü][^<'"]{1,60})/g;
  let m;
  while ((m = re.exec(s))) {
    const t = m[2].trim();
    if (/^[a-z]/.test(t) && t.length < 3) continue;
    // en yakın önceki form id
    const before = s.slice(Math.max(0, m.index - 6000), m.index);
    const fm = [...before.matchAll(/<form[^>]*id="([^"]+)"/g)].pop();
    const key = t + ' | ' + (fm ? fm[1] : '-');
    if (!out.has(key)) out.set(key, f);
  }
}
console.log([...out.entries()].map(([k, f]) => k + '  [' + f + ']').join('\n'));
