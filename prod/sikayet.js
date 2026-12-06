(function () {
  'use strict';
  var CFG = window.MH_CONFIG || {};
  var KEY = 'mh.prod.session.v1';
  var labels = { yol:'Yol', temizlik:'Temizlik', aydinlatma:'Aydınlatma', su:'Su', park:'Park', guvenlik:'Güvenlik', diger:'Diğer' };
  var statusMap = { open:['Açık','new'], in_progress:['İşlemde','reviewing'], resolved:['Çözüldü','resolved'], closed:['Kapatıldı','closed'] };
  var STATUS_OPTIONS = [['open','Açık'],['in_progress','İşlemde'],['resolved','Çözüldü'],['closed','Kapatıldı']];
  function session() { try { var s = JSON.parse(localStorage.getItem(KEY) || '{}'); return s && s.access_token ? s : null; } catch (e) { return null; } }
  function esc(v) { return String(v == null ? '' : v).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
  async function rpc(name, body, s) {
    var res = await fetch(CFG.supabaseUrl.replace(/\/$/, '') + '/rest/v1/rpc/' + name, {
      method: 'POST', headers: { apikey: CFG.supabaseKey, Authorization: 'Bearer ' + s.access_token, 'Content-Type': 'application/json' }, body: JSON.stringify(body || {})
    });
    var data = await res.json().catch(function () { return null; });
    if (!res.ok) throw new Error((data && (data.message || data.error)) || 'İşlem tamamlanamadı.');
    return data;
  }
  function fmt(iso) { try { return new Date(iso).toLocaleString('tr-TR', { day:'numeric', month:'short', hour:'2-digit', minute:'2-digit' }); } catch (e) { return ''; } }
  function statusBadge(status) { var x = statusMap[status] || [status,'new']; return '<span class="site-status-pill ' + x[1] + '">' + esc(x[0]) + '</span>'; }
  function item(c, manager) {
    var canUpdate = !!manager;
    return '<article class="complaint-item"><div class="complaint-head"><div><span class="site-type-pill">' + esc(labels[c.category] || 'Diğer') + '</span><h3>' + esc(c.title) + '</h3><small>' + esc(c.institution_name || '') + ' · ' + fmt(c.created_at) + (c.author_no ? ' · ' + esc(c.author_no) : '') + '</small></div>' + statusBadge(c.status) + '</div>' +
      (c.body ? '<p class="prod-sub">' + esc(c.body) + '</p>' : '') +
      (c.institution_note ? '<p class="complaint-note"><b>Belediye notu:</b> ' + esc(c.institution_note) + '</p>' : '') +
      (canUpdate ? '<div class="complaint-update"><select class="prod-select" data-c-status="' + c.id + '">' + STATUS_OPTIONS.map(function(x){return '<option value="'+x[0]+'"'+(c.status===x[0]?' selected':'')+'>'+x[1]+'</option>';}).join('') + '</select><input class="prod-input" data-c-note="' + c.id + '" maxlength="300" placeholder="Kısa not" value="' + esc(c.institution_note || '') + '"><button class="prod-btn sm" type="button" data-c-save="' + c.id + '">Güncelle</button></div>' : '') + '</article>';
  }
  function listHtml(rows, manager) {
    return rows && rows.length ? rows.map(function (c) { return item(c, manager); }).join('') : '<div class="prod-empty">Henüz talep yok.</div>';
  }
  var s = session();
  var auth = document.getElementById('complaint-auth');
  var app = document.getElementById('complaint-app');
  if (!s) { auth.hidden = false; return; }
  app.hidden = false;
  var list = document.getElementById('complaint-list');
  var form = document.getElementById('complaint-form');
  var formNote = document.getElementById('complaint-form-note');
  var managerBox = document.getElementById('complaint-manager');
  var managerList = document.getElementById('complaint-manager-list');
  async function loadMine() {
    try { var rows = await rpc('my_complaints', {}, s); list.innerHTML = listHtml(rows, false); }
    catch (e) { list.innerHTML = '<div class="prod-empty">' + esc(e.message) + '</div>'; }
  }
  async function loadManager() {
    try {
      var rows = await rpc('institution_complaints', {}, s);
      if (rows && rows.length) { managerBox.hidden = false; managerList.innerHTML = listHtml(rows, true); document.getElementById('complaint-manager-count').textContent = rows.length; }
    } catch (e) {}
  }
  form.onsubmit = async function (e) {
    e.preventDefault();
    var title = document.getElementById('complaint-title').value.trim();
    var body = document.getElementById('complaint-body').value.trim();
    var category = document.getElementById('complaint-category').value;
    if (!title) return;
    var btn = form.querySelector('button[type="submit"]');
    btn.disabled = true; formNote.hidden = true;
    try {
      await rpc('create_municipal_complaint', { p_title: title, p_body: body, p_category: category }, s);
      form.reset(); formNote.textContent = 'Talebin belediyeye iletildi.'; formNote.hidden = false;
      await loadMine();
    } catch (err) { formNote.textContent = err.message; formNote.hidden = false; }
    finally { btn.disabled = false; }
  };
  document.addEventListener('click', async function (e) {
    var b = e.target.closest && e.target.closest('[data-c-save]');
    if (!b) return;
    var id = b.dataset.cSave;
    var sel = document.querySelector('[data-c-status="' + id + '"]');
    var note = document.querySelector('[data-c-note="' + id + '"]');
    b.disabled = true;
    try { await rpc('update_complaint_status', { p_id: id, p_status: sel.value, p_note: note.value }, s); loadManager(); }
    catch (err) { alert(err.message || 'Güncellenemedi.'); b.disabled = false; }
  });
  loadMine(); loadManager();
})();