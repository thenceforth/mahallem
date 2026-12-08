const fs = require('fs');
function load(p) { return fs.readFileSync(p, 'utf8').replace(/\r\n/g, '\n'); }
function rep(s, a, b, label) { const n = s.split(a).length - 1; if (n !== 1) throw new Error(label + ': ' + n + ' eşleşme'); return s.replace(a, b); }

let prof = load('prod/app-profile.js');
prof = rep(prof,
  "Profilin, gönderilerin, yorumların, mahalle üyeliğin ve varsa grup/işletme/kurum bağlantıların silinir. Yasal olarak saklanması gereken trafik kayıtları 2 yıl saklanır.</p>' + '<p class=\"prod-note\">Bir kurumun sahibiysen hesabını silmeden önce kurum sahipliğini başka bir onaylı sakine devretmelisin.</p>",
  "Profilin, gönderilerin, yorumların ve mahalle üyeliğin silinir. Yasal olarak saklanması gereken trafik kayıtları 2 yıl saklanır.</p>' + '<p class=\"prod-note\">Kurduğun gruplar silinmez: yönetimi gruptaki bir yöneticiye, yoksa en eski üyeye geçer; başka üyesi olmayan grup silinir. Grupta girdiğin kasa kaydı, duyuru ve anketler grupta kalır. İşletmen varsa başka bir yöneticiye geçer, yoksa kapatılır. Bir kurumun sahibiysen önce kurum sahipliğini başka bir onaylı sakine devretmelisin.</p>",
  'delete modal');
fs.writeFileSync('prod/app-profile.js', prof);
console.log('ok');
