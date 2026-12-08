const fs = require('fs');
const p = require('path').join(__dirname, '..', '..', 'prod', 'legal.html');
let s = fs.readFileSync(p, 'utf8');
const from = 've günde en fazla 20 yeni yazışma başlatabilir.</p>';
const to = 've günde en fazla 20 yeni yazışma başlatabilir. Kurumlar kendi ilindeki sakinlere yazabilir; başka ildeki bir sakine ise yalnızca o sakin kurumla daha önce etkileşime geçtiyse (talep, yorum, etkinlik katılımı veya mesaj) yazabilir.</p>';
if (s.split(from).length !== 2) throw new Error('legal eşleşme');
s = s.replace(from, to);
fs.writeFileSync(p, s, 'utf8');
console.log('legal tamam');
