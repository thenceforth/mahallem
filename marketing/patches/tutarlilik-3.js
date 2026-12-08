const fs = require('fs');
function load(p) { return fs.readFileSync(p, 'utf8').replace(/\r\n/g, '\n'); }
function rep(s, a, b, label, all) { const n = s.split(a).length - 1; if (all ? n < 1 : n !== 1) throw new Error(label + ': ' + n + ' eşleşme'); return all ? s.split(a).join(b) : s.replace(a, b); }

// 1) Dışa aktarma: boş sayfalar da dönsün (özet sayfasında "0 kayıt" görünsün)
let sql = load('marketing/site-disa-aktar-2026-12-08.sql');
sql = rep(sql, "    if jsonb_array_length(v_rows) > 0 then\n      v_sheets := v_sheets || jsonb_build_array(jsonb_build_object('sheet', defs[i][1], 'rows', v_rows));\n    end if;",
  "    v_sheets := v_sheets || jsonb_build_array(jsonb_build_object('sheet', defs[i][1], 'rows', v_rows));", 'sql empty');
fs.writeFileSync('marketing/site-disa-aktar-2026-12-08.sql', sql);

let ex = load('prod/app-siteexport.js');
ex = rep(ex, "      var sheets = (j.sheets || []).filter(function (s) { return s.rows && s.rows.length; });",
  "      var isVeli = j.group && j.group.kind === 'veli';\n" +
  "      var core = isVeli ? ['Üyeler', 'Öğrenciler', 'Duyurular', 'Anketler', 'Kasa', 'Toplantı ve etkinlik', 'İzin formları', 'Görüşme saatleri']\n" +
  "        : ['Üyeler', 'Binalar', 'Daireler', 'Daire sakinleri', 'Borçlar', 'Ödemeler', 'Kasa', 'Duyurular', 'Anketler', 'Öneri ve şikâyet', 'Arıza ve talepler', 'Toplantı ve etkinlik'];\n" +
  "      var all = j.sheets || [];\n" +
  "      var sheets = all.filter(function (s) { return s.rows && s.rows.length; });", 'ex filter');
ex = rep(ex, "      sheets.forEach(function (s) { summary.push([s.sheet, s.rows.length]); });",
  "      all.forEach(function (s) { var n = (s.rows || []).length; if (n || core.indexOf(s.sheet) >= 0) summary.push([s.sheet, n ? n : '0 kayıt (sayfa eklenmedi)']); });", 'ex summary');
fs.writeFileSync('prod/app-siteexport.js', ex);

// 2) Tek terim: "Çıkış yap" (Oturumu kapat yerine), "Üye no" (Kullanıcı no yerine)
let prof = load('prod/app-profile.js');
prof = rep(prof, " Oturumu kapat</button>", " Çıkış yap</button>", 'profile signout 1');
prof = rep(prof, ">Oturumu kapat</button>", ">Çıkış yap</button>", 'profile signout 2');
prof = rep(prof, "<span>Kullanıcı no</span>", "<span>Üye no</span>", 'profile user no');
fs.writeFileSync('prod/app-profile.js', prof);

let app = load('prod/app.js');
app = rep(app, "title: 'Oturumu kapat?', text: 'Bu cihazdaki oturumun kapatılacak.", "title: 'Çıkış yapılsın mı?', text: 'Bu cihazdaki oturumun kapatılacak.", 'app signout confirm', true);
fs.writeFileSync('prod/app.js', app);

// 3) Çevrimdışı kabuk listesinde eksik modüller
let sw = load('prod/sw.js');
const m = sw.match(/const CACHE = 'mahallemiz-shell-v(\d+)';/);
if (!m) throw new Error('sw cache');
sw = sw.replace(m[0], "const CACHE = 'mahallemiz-shell-v" + (Number(m[1]) + 1) + "';");
sw = rep(sw, "'/app-bizlist.js',", "'/app-bizlist.js', '/app-account.js', '/app-dm.js', '/app-team.js', '/app-tips.js', '/app-siteexport.js',", 'sw list');
fs.writeFileSync('prod/sw.js', sw);
console.log('ok sw v' + (Number(m[1]) + 1));
