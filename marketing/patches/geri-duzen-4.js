const fs = require('fs');
const p = require('path').join(__dirname, '..', '..', 'prod', 'app-auth.js');
let s = fs.readFileSync(p, 'utf8').replace(/\r\n/g, '\n');
const a = '<button class="prod-linkbtn" id="auth-back" type="button">← Ana sayfa</button>';
if (s.split(a).length !== 2) throw new Error('auth back');
s = s.replace(a, '<button class="prod-back" id="auth-back" type="button"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg><span>Ana sayfa</span></button>');
fs.writeFileSync(p, s, 'utf8');
console.log('ok');
