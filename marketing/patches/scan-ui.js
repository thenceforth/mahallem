const fs = require('fs'), path = require('path');
const dir = 'prod';
const files = fs.readdirSync(dir).filter(f => /\.(js|html)$/.test(f) && !/^(sw|config|qr|diag)\.js$/.test(f));
const checks = {
  todo: /\b(TODO|FIXME|XXX)\b/,
  consolelog: /console\.log\(/,
  english: /['">](Loading|Error|Submit|Cancel|Save|Delete|Close|Back|Edit|Send|Search|Settings|Next|Previous|Yes|No)(\.{3}|…)?['"<]/,
  asciiTr: /['">][^'"<>]*\b(Sifre|sifre|Giris|giris yap|Cikis|cikis|degil|Degil|icin|Lutfen|lutfen|Basarili|basarili|Kaydedildi!|guncellendi|Guncelle|Iptal|Ogrenci|ogrenci|Uye |uye ol|Odeme|odeme|Borc |borc)\b[^'"<>]*['"<]/,
  nativeDialog: /\b(window\.)?(alert|confirm|prompt)\(/,
  undefinedText: /\+ *undefined|'undefined'|"undefined"/,
  emailVariant: /['">][^'"<>]*\b(e-mail|E-mail|eposta|Eposta|e-Posta|mail adresi|Mail adresi)\b[^'"<>]*['"<]/,
  whatsapp: /Whatsapp|whatsApp/,
  doubleSpace: /['">][^'"<>]*[a-zçğıöşü]  [a-zçğıöşü][^'"<>]*['"<]/,
  oturumAc: /['">][^'"<>]*\b(Oturum aç|Oturumu kapat|Log ?in|Logout|Sign in)\b[^'"<>]*['"<]/
};
const out = {};
for (const f of files) {
  const lines = fs.readFileSync(path.join(dir, f), 'utf8').split(/\r?\n/);
  lines.forEach((l, i) => {
    for (const [k, re] of Object.entries(checks)) {
      const m = l.match(re);
      if (m) { (out[k] = out[k] || []).push(f + ':' + (i + 1) + ': ' + l.trim().slice(Math.max(0, l.trim().indexOf(m[0]) - 50), l.trim().indexOf(m[0]) + 90)); }
    }
  });
}
for (const [k, v] of Object.entries(out)) { console.log('### ' + k + ' (' + v.length + ')'); v.slice(0, 14).forEach(x => console.log('  ' + x)); }

// Terim varyantları sayımı
const all = files.map(f => fs.readFileSync(path.join(dir, f), 'utf8')).join('\n');
const variants = [['Vazgeç', 'İptal'], ['Giriş yap', 'Oturum aç'], ['Çıkış yap', 'Oturumu kapat'], ['e-posta', 'E-posta', 'eposta'], ['Kaydet', 'Kaydet ve'], ['Gruplarım', 'Gruplar'], ['Üye numarası', 'Üye no', 'kullanıcı no', 'Kullanıcı no', 'Kullanıcı numarası'], ['Bildirimler', 'Bildirimlerim'], ['Mesajlar', 'Mesajlarım'], ['Mahalle duvarı', 'Akış'], ['Daha fazla', 'Daha fazla göster', 'Devamını gör', 'Tümünü gör'], ['Yükleniyor…', 'Yükleniyor...']];
console.log('### terim sayıları');
variants.forEach(v => console.log('  ' + v.map(t => t + '=' + (all.split(t).length - 1)).join('  ')));
