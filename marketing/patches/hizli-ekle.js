// Seçim kutularında yerinde hızlı ekleme (kategori, ödeme hesabı) ve eksik kayıt için ilgili bölüme geçiş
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

// yardımcılar + belge düzeyi dinleyiciler
f = rep(f, "    function rpc(name, payload) {\n", `    function quickOpt(type) {
      return type === 'category' ? '<option value="__new__">+ Yeni kategori ekle…</option>' : '<option value="__new__">+ Yeni ödeme hesabı ekle…</option>';
    }
    function quickBox(selId, type) {
      var actions = '<div class="fin-quick-actions"><button type="button" class="prod-btn sm" data-quick-save="' + selId + '">Ekle ve seç</button><button type="button" class="prod-btn ghost sm" data-quick-cancel="' + selId + '">Vazgeç</button></div>';
      if (type === 'category') {
        return '<div class="fin-quick" data-quick-box="' + selId + '" hidden><label>Yeni kategori adı<input class="prod-input" data-quick-field="name" maxlength="60" placeholder="Örn. Asansör, Temizlik, Bahçe"></label>' + actions + '</div>';
      }
      return '<div class="fin-quick" data-quick-box="' + selId + '" hidden>' +
        '<label>Hesap etiketi<input class="prod-input" data-quick-field="label" maxlength="40" value="Aidat"></label>' +
        '<label>Hesap sahibi<input class="prod-input" data-quick-field="holder" maxlength="120" placeholder="Örn. Sahil Evleri Site Yönetimi"></label>' +
        '<label>IBAN<input class="prod-input" data-quick-field="iban" maxlength="42" placeholder="TR.."></label>' +
        '<label>Banka <small>isteğe bağlı</small><input class="prod-input" data-quick-field="bank" maxlength="80"></label>' +
        '<small class="fin-quick-hint">Ayrıntıları sonra Ödeme hesapları bölümünden düzenleyebilirsin.</small>' + actions + '</div>';
    }
    function quickClose(selId, value) {
      var sel = document.getElementById(selId);
      var box = document.querySelector('[data-quick-box="' + selId + '"]');
      if (box) { box.hidden = true; box.querySelectorAll('input').forEach(function (i) { if (i.dataset.quickField !== 'label') i.value = ''; }); }
      if (sel) sel.value = value || '';
    }
    async function quickSave(selId) {
      var sel = document.getElementById(selId);
      var box = document.querySelector('[data-quick-box="' + selId + '"]');
      var sp = state.sitePanel;
      if (!sel || !box || !sp) return;
      var fin = D(sp);
      var get = function (k) { var i = box.querySelector('[data-quick-field="' + k + '"]'); return i ? String(i.value || '').trim() : ''; };
      var btn = box.querySelector('[data-quick-save]');
      var type = sel.dataset.quick, id = null, text = '';
      try {
        if (btn) btn.disabled = true;
        if (type === 'category') {
          var name = get('name');
          if (name.length < 2) { toast('Kategori adı en az 2 harf olmalı.'); return; }
          id = await rpc('site_fin_category_add', { p_group_id: sp.groupId, p_name: name });
          fin.categories = (fin.categories || []).concat([{ id: id, name: name }]);
          text = name;
        } else {
          var label = get('label') || 'Aidat', holder = get('holder'), iban = get('iban').replace(/\\s+/g, '').toUpperCase();
          if (holder.length < 2) { toast('Hesap sahibini yaz.'); return; }
          if (iban.length < 16) { toast('Geçerli bir IBAN yaz.'); return; }
          id = await rpc('site_fin_account_save', { p_group_id: sp.groupId, p_id: null, p_label: label, p_account_holder: holder, p_bank_name: get('bank') || null, p_iban: iban, p_description: null, p_is_active: true });
          fin.accounts = (fin.accounts || []).concat([{ id: id, label: label, account_holder: holder, iban: iban, bank_name: get('bank'), is_active: true }]);
          text = label + ' · ' + iban.slice(-4);
        }
        if (!id) throw new Error('Kayıt oluşturulamadı.');
        document.querySelectorAll('select[data-quick="' + type + '"]').forEach(function (s) {
          var o = document.createElement('option'); o.value = id; o.textContent = text;
          var nw = s.querySelector('option[value="__new__"]');
          s.insertBefore(o, nw || null);
        });
        quickClose(selId, id);
        toast(type === 'category' ? 'Kategori eklendi ve seçildi.' : 'Ödeme hesabı eklendi ve seçildi.');
      } catch (err) { toast(err.message || 'Eklenemedi.'); }
      finally { if (btn) btn.disabled = false; }
    }
    if (!window.__mhFinQuick) {
      window.__mhFinQuick = true;
      document.addEventListener('change', function (e) {
        var s = e.target;
        if (!s || s.tagName !== 'SELECT') return;
        var v = String(s.value || '');
        if (v.indexOf('__goto:') === 0) { s.value = ''; if (state.sitePanel) { state.sitePanel.tab = v.slice(7); renderApp(); } return; }
        if (v === '__new__' && s.dataset.quick) {
          var box = document.querySelector('[data-quick-box="' + s.id + '"]');
          if (box) { box.hidden = false; var i = box.querySelector('input:not([value="Aidat"])') || box.querySelector('input'); if (i) i.focus(); }
        } else if (s.dataset.quick) {
          var b2 = document.querySelector('[data-quick-box="' + s.id + '"]');
          if (b2) b2.hidden = true;
        }
      });
      document.addEventListener('click', function (e) {
        var c = e.target.closest && e.target.closest('[data-quick-cancel]');
        if (c) { e.preventDefault(); quickClose(c.dataset.quickCancel, ''); return; }
        var sv = e.target.closest && e.target.closest('[data-quick-save]');
        if (sv) { e.preventDefault(); quickSave(sv.dataset.quickSave); }
      });
      document.addEventListener('keydown', function (e) {
        if (e.key !== 'Enter') return;
        var box = e.target.closest && e.target.closest('.fin-quick');
        if (!box) return;
        e.preventDefault();
        quickSave(box.dataset.quickBox);
      });
    }

    function rpc(name, payload) {
`, 'helpers');

// Borç formu: ödeme hesabı
f = rep(f, `'<label>Ödeme hesabı<select id="fin-charge-account" class="prod-select"><option value="">Hesap seçilmedi</option>' + accountOptions(f) + '</select></label>' +`,
  `'<label>Ödeme hesabı<select id="fin-charge-account" class="prod-select" data-quick="account"><option value="">Hesap seçilmedi</option>' + accountOptions(f) + quickOpt('account') + '</select></label>' + quickBox('fin-charge-account', 'account') +`, 'charge account');
// Kalıp formu: kategori
f = rep(f, `'<label>Kategori<select id="fin-template-category" class="prod-select"><option value="">Kategori yok</option>' + catOptions + '</select></label>' +`,
  `'<label>Kategori<select id="fin-template-category" class="prod-select" data-quick="category"><option value="">Kategori yok</option>' + catOptions + quickOpt('category') + '</select></label>' + quickBox('fin-template-category', 'category') +`, 'tpl category');
// Kalıp formu: ödeme hesabı
{
  const a = `'<label>Ödeme hesabı<select id="fin-template-account" class="prod-select"><option value="">Hesap seçilmedi</option>'`;
  const i = f.indexOf(a);
  if (i < 0) throw new Error('tpl account');
  const endMark = "}).join('') + '</select></label>' +";
  const j = f.indexOf(endMark, i);
  if (j < 0) throw new Error('tpl account end');
  f = f.slice(0, i) + `'<label>Ödeme hesabı<select id="fin-template-account" class="prod-select" data-quick="account"><option value="">Hesap seçilmedi</option>'` +
    f.slice(i + a.length, j) + "}).join('') + quickOpt('account') + '</select></label>' + quickBox('fin-template-account', 'account') +" + f.slice(j + endMark.length);
}
// Ayrı "Kategoriler" kartı kaldırıldı (kategori artık seçerken eklenir)
f = rep(f, `      html += '<section class="prod-card fin-card"><div class="fin-card-head"><div><h2>Kategoriler</h2><p class="prod-sub">Asansör, temizlik, bahçe gibi başlıklarda grupla.</p></div></div>' +
        '<div class="fin-chip-row">' + (f.categories || []).map(function (c) { return '<span class="fin-chip">' + esc(c.name) + '</span>'; }).join('') + '</div>' +
        '<form id="fin-category-form" class="fin-inline-form"><input id="fin-category-name" class="prod-input" placeholder="Yeni kategori adı" maxlength="60" required><button class="prod-btn ghost sm" type="submit">Ekle</button></form></section>';
`, '', 'category card');
// Sakin ekleme: listede yoksa ilgili bölüme geç
f = rep(f, `'<label>Daire<select id="fin-person-unit" class="prod-select" required><option value="">Seç</option>' + rows.map(function (u) { return '<option value="' + esc(u.unit_id) + '">' + esc(u.building_name) + ' · ' + esc(u.unit_no) + '</option>'; }).join('') + '</select></label>' +`,
  `'<label>Daire<select id="fin-person-unit" class="prod-select" required><option value="">Seç</option>' + rows.map(function (u) { return '<option value="' + esc(u.unit_id) + '">' + esc(u.building_name) + ' · ' + esc(u.unit_no) + '</option>'; }).join('') + '<option value="__goto:birim">+ Daire yok mu? Bina ve dairelere git</option></select></label>' +`, 'person unit');
f = rep(f, `'<label>Sakin<select id="fin-person-profile" class="prod-select" required><option value="">Seç</option>' + memberOptions() + '</select></label>' +`,
  `'<label>Sakin<select id="fin-person-profile" class="prod-select" required><option value="">Seç</option>' + memberOptions() + '<option value="__goto:davet">+ Listede yok mu? Gruba davet et</option></select></label>' +`, 'person profile');
save('prod/app-sitefinance.js', f);

// Site paneli: vardiyada personel yoksa personel ekleme bölümüne geçiş
let s = load('prod/app-sitepanel.js');
s = rep(s, `'<label class="prod-field"><span>Personel</span><select class="prod-select" id="shift-staff"><option value="">Listeden seçmeden yaz</option>' + (sp.staff || []).map(function (s) { return '<option value="' + s.profile_id + '">' + esc(publicName(s.display_name)) + ' · ' + esc(s.title) + '</option>'; }).join('') + '</select></label>' +`,
  `'<label class="prod-field"><span>Personel</span><select class="prod-select" id="shift-staff"><option value="">Listeden seçmeden yaz</option>' + (sp.staff || []).map(function (s) { return '<option value="' + s.profile_id + '">' + esc(publicName(s.display_name)) + ' · ' + esc(s.title) + '</option>'; }).join('') + '<option value="__goto:personel">+ Personel ekle</option></select></label>' +`, 'shift staff');
save('prod/app-sitepanel.js', s);

let css = load('prod/styles.css');
if (css.indexOf('/* Hızlı ekleme */') < 0) {
  css += `
/* Hızlı ekleme */
.fin-quick { grid-column: 1 / -1; display: grid; grid-template-columns: repeat(auto-fit, minmax(170px, 1fr)); gap: 10px; padding: 12px; border: 1px dashed var(--prod-brand); border-radius: 12px; background: var(--prod-brand-soft); }
.fin-quick[hidden] { display: none; }
.fin-quick label { display: grid; gap: 4px; font-size: 12.5px; font-weight: 650; color: var(--prod-ink); }
.fin-quick-actions { grid-column: 1 / -1; display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
.fin-quick-hint { grid-column: 1 / -1; color: var(--prod-muted); font-size: 12px; }
`;
  save('prod/styles.css', css);
}
console.log('tamam');
