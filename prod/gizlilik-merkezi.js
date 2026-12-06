(function () {
  'use strict';
  var CFG = window.MH_CONFIG || {};
  var KEY = 'mh.prod.session.v1';
  function session() {
    try { var s = JSON.parse(localStorage.getItem(KEY) || '{}'); return s && s.access_token ? s : null; } catch (e) { return null; }
  }
  var btn = document.getElementById('privacy-export');
  var note = document.getElementById('privacy-export-note');
  if (!btn) return;
  btn.onclick = async function () {
    var s = session();
    if (!s) { location.href = '/?giris=1'; return; }
    btn.disabled = true;
    note.hidden = false;
    note.textContent = 'Veriler hazırlanıyor…';
    try {
      var res = await fetch(CFG.supabaseUrl.replace(/\/$/, '') + '/rest/v1/rpc/my_data_export', {
        method: 'POST',
        headers: { apikey: CFG.supabaseKey, Authorization: 'Bearer ' + s.access_token, 'Content-Type': 'application/json' },
        body: '{}'
      });
      if (!res.ok) throw new Error('Veri alınamadı (' + res.status + ')');
      var payload = await res.json();
      payload.exported_at = new Date().toISOString();
      var blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
      var a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'mahallemiz-verilerim-' + new Date().toISOString().slice(0, 10) + '.json';
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
      note.textContent = 'İndirme tamamlandı.';
    } catch (e) {
      note.textContent = e.message || 'Veri indirilemedi.';
    } finally {
      btn.disabled = false;
    }
  };
})();