// Site yönetimi v2b: finans formları katlanır, sade metin, yerleşim düzeltmeleri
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
let f = load('prod/app-sitefinance.js');
// Borç oluşturma formu
f = rep(f, `'<section class="prod-card fin-card"><div class="fin-card-head"><div><h2>Toplu borç oluştur</h2><p class="prod-sub">Toplam tutar, seçilen kapsamdaki dairelere eşit dağıtılır. Kalan kuruş dönüşümlü dağıtılır.</p></div></div>' +`,
  `'<details class="prod-card fin-card fin-create"' + (f.preview ? ' open' : '') + '><summary><span class="fin-create-plus" aria-hidden="true">+</span><span><b>Yeni borç veya aidat oluştur</b><small>Toplam tutar seçtiğin dairelere eşit bölünür; kuruş farkı daireler arasında adil paylaştırılır.</small></span></summary>' +`, 'charges open');
f = rep(f, `'</form><div id="fin-preview-slot">' + renderPreview(f) + '</div></section>';`,
  `'</form><div id="fin-preview-slot">' + renderPreview(f) + '</div></details>';`, 'charges close');
// Sakin ekleme
f = rep(f, `html += '<section class="prod-card fin-card"><div class="fin-card-head"><div><h2>Daireye sakin ekle</h2><p class="prod-sub">Bir dairede birden fazla malik ve kiracı olabilir. Yalnızca aktif grup üyeleri atanabilir.</p></div></div>' +`,
  `html += '<details class="prod-card fin-card fin-create"><summary><span class="fin-create-plus" aria-hidden="true">+</span><span><b>Daireye sakin ekle</b><small>Bir dairede birden fazla malik ve kiracı olabilir. Yalnızca grup üyeleri eklenebilir.</small></span></summary>' +`, 'people open');
f = rep(f, `'<button class="prod-btn" type="submit">Daireye ekle</button></form></section>';`,
  `'<button class="prod-btn" type="submit">Daireye ekle</button></form></details>';`, 'people close');
// Gruptan çıkarma
f = rep(f, `html += '<section class="prod-card fin-card"><div class="fin-card-head"><div><h2>Gruptan çıkar</h2><p class="prod-sub">Üyelik ve açık daire ilişkileri kapatılır. 30 gün içinde yalnızca üyelik geri alınabilir.</p></div></div>' +`,
  `html += '<details class="prod-card fin-card fin-create fin-danger-zone"' + ((f.removed || []).length ? ' open' : '') + '><summary><span class="fin-create-plus" aria-hidden="true">−</span><span><b>Üyeyi gruptan çıkar</b><small>Üyelik ve daire ilişkileri kapanır. Üyelik 30 gün içinde geri alınabilir.</small></span></summary>' +`, 'remove open');
f = rep(f, "        html += '</section>';\n      }\n      return html;\n    }\n\n    function accountOptions",
  "        html += '</details>';\n      }\n      return html;\n    }\n\n    function accountOptions", 'remove close');
// Maliyet kalıbı
f = rep(f, `var html = '<section class="prod-card fin-card"><div class="fin-card-head"><div><h2>' + (edit ? 'Kalıbı düzenle' : 'Yeni maliyet kalıbı') + '</h2><p class="prod-sub">Aidat, asansör, temizlik gibi tekrarlayan maliyetleri bir kez tanımla; her dönem yalnızca tutarı gir.</p></div></div>' +`,
  `var html = '<details class="prod-card fin-card fin-create"' + (edit || !(f.templates || []).length ? ' open' : '') + '><summary><span class="fin-create-plus" aria-hidden="true">+</span><span><b>' + (edit ? 'Kalıbı düzenle' : 'Yeni maliyet kalıbı') + '</b><small>Aidat, asansör, temizlik gibi tekrarlayan giderleri bir kez tanımla; her dönem yalnızca tutarı gir.</small></span></summary>' +`, 'tpl open');
f = rep(f, "'</form></section>';\n      html += '<section class=\"prod-card fin-card\"><div class=\"fin-card-head\"><div><h2>Kategoriler</h2>",
  "'</form></details>';\n      html += '<section class=\"prod-card fin-card\"><div class=\"fin-card-head\"><div><h2>Kategoriler</h2>", 'tpl close');
f = f.split("' · PASİF'").join("' · Pasif'").split('<small>PASİF</small>').join('<small>Pasif</small>');
save('prod/app-sitefinance.js', f);

let css = load('prod/styles.css');
if (css.indexOf('/* Site yönetimi v2b */') < 0) {
  css += `
/* Site yönetimi v2b */
@media (min-width: 901px) {
  .site-admin--v2 { grid-template-rows: auto auto 1fr; }
  .site-admin--v2 .site-nav--v2 { max-height: calc(100vh - 36px); overflow-y: auto; scrollbar-width: thin; }
}
@media (max-width: 900px) { .site-admin--v2 .site-breadcrumb { display: none; } }
.fin-create > summary { list-style: none; display: flex; align-items: center; gap: 12px; cursor: pointer; }
.fin-create > summary::-webkit-details-marker { display: none; }
.fin-create > summary:focus-visible { outline: 2px solid var(--prod-brand); outline-offset: 4px; border-radius: 10px; }
.fin-create-plus { flex-shrink: 0; width: 34px; height: 34px; border-radius: 10px; display: inline-flex; align-items: center; justify-content: center; background: var(--prod-brand-soft); color: var(--prod-brand); font-size: 20px; font-weight: 700; line-height: 1; }
.fin-create summary b { display: block; font-size: 15px; }
.fin-create summary small { display: block; margin-top: 2px; color: var(--prod-muted); font-size: 12.5px; line-height: 1.45; }
.fin-create[open] > summary { margin-bottom: 14px; }
.fin-create[open] .fin-create-plus { transform: rotate(45deg); }
.fin-danger-zone .fin-create-plus, .fin-danger-zone[open] .fin-create-plus { transform: none; background: rgba(192, 83, 63, .14); color: #C0533F; }
`;
  save('prod/styles.css', css);
}
console.log('tamam');
