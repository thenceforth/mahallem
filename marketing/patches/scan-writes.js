const fs = require('fs');
const files = fs.readdirSync('prod').filter(f => /^app.*\.js$/.test(f));
for (const f of files) {
  const lines = fs.readFileSync('prod/' + f, 'utf8').split(/\r?\n/);
  lines.forEach((l, i) => {
    if (!/method: '(PATCH|POST|DELETE)'/.test(l) || /rpc\//.test(l) || /rest\/v1\//.test(l)) return;
    const ctx = lines.slice(Math.max(0, i - 3), i + 1).join(' ');
    const m = ctx.match(/rest\/v1\/([a-z_]+)/g);
    if (m && !/rest\/v1\/rpc/.test(m[m.length - 1])) console.log(f + ':' + (i + 1) + ' ' + m[m.length - 1] + ' ' + l.match(/'(PATCH|POST|DELETE)'/)[1]);
  });
}
