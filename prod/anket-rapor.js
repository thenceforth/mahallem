(function () {
  'use strict';
  var CFG = window.MH_CONFIG || {};
  var id = new URLSearchParams(location.search).get('id') || '';
  var host = document.getElementById('poll-report');
  function esc(v) { return String(v == null ? '' : v).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
  async function load() {
    if (!/^[0-9a-f-]{36}$/i.test(id)) { host.innerHTML = '<div class="prod-card"><div class="prod-empty">Geçerli bir anket seçilmedi.</div></div>'; return; }
    try {
      var res = await fetch(CFG.supabaseUrl.replace(/\/$/, '') + '/rest/v1/rpc/poll_report', {
        method: 'POST', headers: { apikey: CFG.supabaseKey, 'Content-Type': 'application/json' }, body: JSON.stringify({ p_post_id: id })
      });
      if (!res.ok) throw new Error('Anket bulunamadı.');
      var r = await res.json();
      if (!r || !r.options) throw new Error('Anket bulunamadı.');
      var total = Number(r.total) || 0;
      var rows = r.options.map(function (x) {
        var pct = total ? Math.round(Number(x.count) / total * 100) : 0;
        return '<div class="poll-report-row"><div class="poll-report-label"><b>' + esc(x.option) + '</b><span>' + Number(x.count) + ' oy · %' + pct + '</span></div><div class="poll-report-track"><i style="width:' + pct + '%"></i></div></div>';
      }).join('');
      var date = r.created_at ? new Date(r.created_at).toLocaleString('tr-TR') : '';
      host.innerHTML = '<section class="prod-card poll-report-card"><div class="poll-report-kicker">Mahallemiz · Resmî anket sonucu</div><h1>' + esc(r.question) + '</h1><p class="prod-sub">' + (r.institution_name ? esc(r.institution_name) + ' · ' : '') + date + ' · <b>' + total + ' toplam oy</b></p><div class="poll-report-list">' + rows + '</div><div class="poll-report-actions"><button class="prod-btn" type="button" onclick="window.print()">Yazdır / PDF</button><a class="prod-btn ghost" href="./">Akışa dön</a></div><p class="prod-note">Bu rapor anket sonuçlarının resmî özetidir; oy verenlerin kimliği gösterilmez.</p></section>';
    } catch (e) { host.innerHTML = '<div class="prod-card"><div class="prod-empty">' + esc(e.message || 'Rapor yüklenemedi.') + '</div></div>'; }
  }
  load();
})();