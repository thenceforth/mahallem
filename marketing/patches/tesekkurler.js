const fs = require('fs');
function rep(s, a, b, label) { const n = s.split(a).length - 1; if (n !== 1) throw new Error(label + ': ' + n + ' eşleşme'); return s.replace(a, b); }
let px = fs.readFileSync('prod/app-postx.js', 'utf8').replace(/\r\n/g, '\n');
px = rep(px, "title=\"Bu bilgiyi doğrula (kim bastığı görünmez)\">' + ic('check') + '<span>Doğru</span>",
  "title=\"Teşekkür et (kim bastığı görünmez)\" aria-label=\"Teşekkürler\"><span class=\"px-emoji\" aria-hidden=\"true\">🙏</span><span>Teşekkürler</span>", 'btn');
px = rep(px, "'<span class=\"prod-post-action px-confirm px-ro\" title=\"Kaç kişinin doğruladığı\">' + ic('check') + '<span>' + cnt + ' kişi doğruladı</span></span>'",
  "'<span class=\"prod-post-action px-confirm px-ro\" title=\"Kaç kişinin teşekkür ettiği\"><span class=\"px-emoji\" aria-hidden=\"true\">🙏</span><span>' + cnt + ' teşekkür</span></span>'", 'ro');
px = rep(px, "if (kind === 'confirm' && r && r.count != null)", "if (kind === 'confirm' && r && r.count != null)", 'noop');
fs.writeFileSync('prod/app-postx.js', px);

let pj = fs.readFileSync('prod/paylasim.js', 'utf8').replace(/\r\n/g, '\n');
pj = rep(pj, "'<span class=\"share-confirm\">✓ ' + confirms + ' komşu doğruladı</span>'", "'<span class=\"share-confirm\">🙏 ' + confirms + ' komşu teşekkür etti</span>'", 'share');
fs.writeFileSync('prod/paylasim.js', pj);

let css = fs.readFileSync('prod/styles.css', 'utf8').replace(/\r\n/g, '\n');
css += "\n/* Teşekkürler düğmesi: emoji */\n.px-emoji { font-size: 15px; line-height: 1; filter: grayscale(.35); transition: transform .15s ease, filter .15s ease; }\n.px-confirm.on .px-emoji { filter: none; transform: scale(1.12); }\n@media (prefers-reduced-motion: reduce) { .px-emoji { transition: none; } }\n";
fs.writeFileSync('prod/styles.css', css);
console.log('ok');
