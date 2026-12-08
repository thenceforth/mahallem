const fs = require('fs'), path = require('path');
const dir = path.join(__dirname, '..', '..', 'prod');
const list = process.argv.slice(2);
for (const it of list) {
  const [f, ln] = it.split(':');
  const lines = fs.readFileSync(path.join(dir, f), 'utf8').split('\n');
  const s = lines[Number(ln) - 1] || '';
  const i = Math.max(0, s.search(/data-[a-z-]*back|chat-back/));
  console.log(it + '  …' + s.slice(Math.max(0, i - 160), i + 200).trim());
}
