// sp-out.html + v2 CSS'i tarayıcıya enjekte edilecek tek satırlık JS'e çevirir
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', '..');
const css = fs.readFileSync(path.join(root, 'prod/styles.css'), 'utf8');
const i = css.indexOf('/* Site yönetimi v2 */');
const block = i >= 0 ? css.slice(i) : '';
const html = fs.readFileSync(path.join(__dirname, 'sp-out.html'), 'utf8');
const js = "(function(){var st=document.getElementById('sp-v2-css');if(!st){st=document.createElement('style');st.id='sp-v2-css';document.head.appendChild(st);}st.textContent=" + JSON.stringify(block) +
  ";var box=document.getElementById('team-preview');if(!box){box=document.createElement('div');box.id='team-preview';document.body.appendChild(box);}box.style.cssText='position:fixed;inset:0;overflow:auto;background:var(--prod-bg,#f7f5ef);z-index:99999;padding:0 16px';box.innerHTML='<div class=\"prod-main\" style=\"max-width:1360px;margin:0 auto\">'+" + JSON.stringify(html) + "+'</div>';box.scrollTop=0;return box.innerHTML.length;})()";
fs.writeFileSync(path.join(__dirname, 'sp-inject.txt'), js, 'utf8');
console.log('ok ' + js.length);
