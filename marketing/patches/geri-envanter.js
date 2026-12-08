// Sitedeki geri/dön düğmelerinin envanteri
const fs = require('fs'), path = require('path');
const dir = path.join(__dirname, '..', '..', 'prod');
const files = fs.readdirSync(dir).filter(f => /^app.*\.js$/.test(f) || f === 'app.js');
const re = /<(button|a)\b[^>]*>(?:(?!<\/(?:button|a)>).){0,220}?(←|‹|&larr;|Geri|geri dön|Gruba dön|Gruplarım|Gruplarıma|dön<\/|Dön<\/|Mesajlar<\/button)(?:(?!<\/(?:button|a)>).){0,160}?<\/(button|a)>/g;
const out = [];
for (const f of files) {
  const s = fs.readFileSync(path.join(dir, f), 'utf8');
  let m;
  while ((m = re.exec(s))) {
    const line = s.slice(0, m.index).split('\n').length;
    out.push(f + ':' + line + '  ' + m[0].replace(/\s+/g, ' ').slice(0, 260));
  }
}
console.log(out.length + ' adet');
console.log(out.join('\n'));
