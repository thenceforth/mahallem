// Kurum/işletme hesabında anket, etkinlik katılımı ve iş ilanları salt okunur
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..', '..');
function load(f) { return fs.readFileSync(path.join(root, f), 'utf8').replace(/\r\n/g, '\n'); }
function save(f, s) { fs.writeFileSync(path.join(root, f), s, 'utf8'); }
function rep(s, from, to, label) {
  const n = s.split(from).length - 1;
  if (n !== 1) throw new Error(label + ': eşleşme sayısı ' + n);
  return s.replace(from, () => to);
}

let f = load('prod/app-feed.js');
// Anket: sonuçlar görünür, oy düğmeleri pasif
f = rep(f,
  "      var myVotes = Array.isArray(p.poll_my_votes) ? p.poll_my_votes.map(Number) : (p.poll_my_vote == null ? [] : [Number(p.poll_my_vote)]);\n      var ended = p.poll_ends_at && new Date(p.poll_ends_at).getTime() <= Date.now();",
  "      var readOnly = !inResidentContext();\n" +
  "      var myVotes = readOnly ? [] : Array.isArray(p.poll_my_votes) ? p.poll_my_votes.map(Number) : (p.poll_my_vote == null ? [] : [Number(p.poll_my_vote)]);\n" +
  "      var ended = p.poll_ends_at && new Date(p.poll_ends_at).getTime() <= Date.now();", 'poll vars');
f = rep(f,
  "      var foot = ended\n        ? 'Oylama kapandı.'",
  "      var foot = readOnly\n        ? (ended ? 'Oylama kapandı.' : 'Sonuçları görüyorsun. Kurum ve işletme hesaplarıyla oy verilmez.')\n        : ended\n        ? 'Oylama kapandı.'", 'poll foot');
f = rep(f,
  "'<button type=\"button\" class=\"prod-poll-option' + (mine ? ' mine' : '') + (ended ? ' ended' : '') + '\" data-poll-vote=\"' + esc(p.id) + '\" data-poll-option=\"' + i + '\" aria-pressed=\"' + (mine ? 'true' : 'false') + '\"' + (ended ? ' disabled' : '') + '>",
  "'<button type=\"button\" class=\"prod-poll-option' + (mine ? ' mine' : '') + (ended || readOnly ? ' ended' : '') + '\"' + (readOnly ? '' : ' data-poll-vote=\"' + esc(p.id) + '\" data-poll-option=\"' + i + '\"') + ' aria-pressed=\"' + (mine ? 'true' : 'false') + '\"' + (ended || readOnly ? ' disabled' : '') + '>", 'poll button');
// Etkinlik: katılım düğmeleri yok, yalnız sayılar
f = rep(f,
  "      var mine = p.rsvp_my_status || '';\n",
  "      var mine = p.rsvp_my_status || '';\n" +
  "      if (!inResidentContext()) return '<div class=\"prod-rsvp prod-rsvp--ro\"><span class=\"prod-rsvp-title\">' + icon('users', 14) + ' ' + going + ' kişi katılıyor · ' + interested + ' kişi ilgileniyor</span></div>';\n", 'rsvp ro');
save('prod/app-feed.js', f);

let j = load('prod/app-jobs.js');
j = rep(j,
  "      var rep = x.mine ? '' :",
  "      var rep = (x.mine || orgMode()) ? '' :", 'jobs report');
j = rep(j,
  "'<p class=\"jb-note\">İlanlara sakin hesabınla başvurabilirsin. Başvurmak için sakin hesabına geç.</p>'",
  "'<p class=\"jb-note\">Kurum ve işletme hesaplarıyla ilanları yalnızca görüntüleyebilirsin.</p>'", 'jobs note');
save('prod/app-jobs.js', j);

let css = load('prod/styles.css');
if (css.indexOf('.prod-rsvp--ro') < 0) {
  css += '.prod-rsvp--ro .prod-rsvp-title { color: var(--prod-muted); }\n';
  save('prod/styles.css', css);
}
console.log('tamam');
