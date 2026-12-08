// Kullanıcıdan gelen alanların HTML'e kaçışsız eklendiği yerleri bulur
const fs = require('fs');
const files = fs.readdirSync('prod').filter(f => /\.js$/.test(f) && !/^(sw|config|qr|diag|theme-init)\.js$/.test(f));
const fields = 'name|display_name|title|body|description|note|reason|text|question|place|address|label|full_name|author_display|business_name|institution_name|hood_name|customer_name|message|sender_display|comment|content|city|ilce|il|bio|phone|email|slug|url|iban|account_holder|bank_name|option|opt|resolution|manager_note|location|person_name|plate|item|category|kind';
const re = new RegExp("'\\s*\\+\\s*((?:[a-zA-Z_$][\\w$]*\\.)+(?:" + fields + "))\\s*\\+\\s*'", 'g');
let total = 0;
for (const f of files) {
  const lines = fs.readFileSync('prod/' + f, 'utf8').split(/\r?\n/);
  lines.forEach((l, i) => {
    let m; re.lastIndex = 0;
    while ((m = re.exec(l))) {
      const before = l.slice(Math.max(0, m.index - 60), m.index + 1);
      // HTML bağlamında mı? (yakında < veya =" var)
      if (!/[<"=>]/.test(before)) continue;
      if (/(textContent|toast\(|alert|title:|text:|confirm|placeholder=)/.test(l.slice(Math.max(0, m.index - 120), m.index))) continue;
      total++;
      if (total <= 60) console.log(f + ':' + (i + 1) + ': ' + l.slice(Math.max(0, m.index - 70), m.index + m[0].length + 10).trim());
    }
  });
}
console.log('toplam', total);
