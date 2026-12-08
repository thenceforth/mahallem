const fs = require('fs'), path = require('path');
const dir = path.join(__dirname, '..', '..', 'prod');
for (const it of process.argv.slice(2)) {
  const [f, ln, n] = it.split(':');
  const lines = fs.readFileSync(path.join(dir, f), 'utf8').split('\n');
  const a = Number(ln) - 1;
  console.log('== ' + it);
  for (let i = a; i < a + Number(n || 3); i++) console.log((i + 1) + ': ' + (lines[i] || '').trim().slice(0, 260));
}
