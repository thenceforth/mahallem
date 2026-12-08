const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..', '..');
function load(f) { return fs.readFileSync(path.join(root, f), 'utf8').replace(/\r\n/g, '\n'); }
function save(f, s) { fs.writeFileSync(path.join(root, f), s, 'utf8'); }
function rep(s, from, to, label) { if (s.split(from).length !== 2) throw new Error(label); return s.replace(from, () => to); }
let t = load('prod/app-team.js');
t = rep(t,
  "'<small class=\"team-meta\">' + esc(when(x.created_at)) + (x.assigned_name ? ' · Gönüllü: ' + esc(x.assigned_name) : '') + '</small>'",
  "'<small class=\"team-meta\">' + [when(x.created_at), x.assigned_name ? 'Gönüllü: ' + x.assigned_name : ''].filter(Boolean).map(esc).join(' · ') + '</small>'", 'meta');
save('prod/app-team.js', t);
let c = load('prod/styles.css');
c = rep(c, '.team-help-btn { background: #A33A2A; border-color: #A33A2A; color: #fff; }',
  '.prod-btn.team-help-btn, .prod-btn.team-help-btn.ghost { background: #A33A2A; border-color: #A33A2A; color: #fff; }\n.team-check > .prod-btn, .team-check > .prod-linkbtn { justify-self: start; }', 'css');
save('prod/styles.css', c);
console.log('ok');
