(function () {
  'use strict';
  // İş ilanları: sakin görünümü (view = 'ilanlar') + işletme paneli bölümü (#biz-jobs-slot).
  // app.js içinden window.MHMods.jobs(ctx) ile kurulur.
  // Gizlilik: işletme başvuranı yalnızca anonim numarayla görür; iletişim notu isteğe bağlıdır ve yalnızca o işletmeye gider.
  window.MHMods = window.MHMods || {};
  window.MHMods.jobs = function (ctx) {
    var state = ctx.state, api = ctx.api, esc = ctx.esc, icon = ctx.icon, toast = ctx.toast;
    var EMP = { tam: 'Tam zamanlı', yari: 'Yarı zamanlı', sezonluk: 'Sezonluk', gunluk: 'Günlük', staj: 'Staj' };
    var APP_ST = { new: ['Gönderildi', 'new'], seen: ['Görüldü', 'reviewing'], shortlisted: ['Değerlendirmede', 'resolved'], rejected: ['Olumsuz', 'closed'] };
    var REASONS = [['ayrimci', 'İlan ayrımcı'], ['sahte', 'Sahte veya yanıltıcı'], ['dolandiricilik', 'Dolandırıcılık şüphesi (ön ödeme/para isteme)'], ['uygunsuz', 'Uygunsuz içerik'], ['diger', 'Diğer']];
    var SCOPES = [['mahalle', 'Mahallem'], ['ilce', 'İlçem'], ['il', 'İlim']];

    function S() {
      if (!state.jobs) state.jobs = { loading: false, error: '', scope: 'ilce', list: [], mine: [], applyId: null, reportId: null, moreId: null, busy: false };
      return state.jobs;
    }
    function rpc(name, body) { return api('/rest/v1/rpc/' + name, { method: 'POST', body: JSON.stringify(body || {}) }); }
    function fmtDate(d) { try { return new Date(d).toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' }); } catch (e) { return ''; } }
    function stPill(st) { var x = APP_ST[st] || [st, 'new']; return '<span class="site-status-pill ' + x[1] + '">' + esc(x[0]) + '</span>'; }

    async function load() {
      var j = S(); j.loading = true; j.error = '';
      try {
        var r = await Promise.all([rpc('jobs_list', { p_scope: j.scope }), rpc('my_job_applications', {})]);
        j.list = r[0] || []; j.mine = r[1] || [];
      } catch (e) { j.error = e.message || 'İlanlar yüklenemedi.'; }
      j.loading = false;
    }

    function daysLeft(d) {
      var s = String(d).slice(0, 10).split('-'), now = new Date();
      return Math.round((Date.UTC(+s[0], +s[1] - 1, +s[2]) - Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())) / 864e5);
    }
    function deadline(d) {
      var n = daysLeft(d);
      if (n <= 0) return ['Bugün son gün', 'soon'];
      if (n === 1) return ['Yarın son gün', 'soon'];
      if (n <= 7) return [n + ' gün kaldı', 'soon'];
      return ['Son başvuru ' + fmtDate(d), ''];
    }
    function monogram(x) {
      if (x.business_avatar) return '<img class="jb-mono" src="' + esc(x.business_avatar) + '" alt="">';
      return '<span class="jb-mono" aria-hidden="true">' + esc(String(x.business_name || '?').trim().charAt(0).toLocaleUpperCase('tr-TR')) + '</span>';
    }

    function jobCard(x) {
      var j = S(), applying = j.applyId === x.id, reporting = j.reportId === x.id, more = j.moreId === x.id;
      var dl = deadline(x.expires_at);
      var isLong = x.description && (x.description.length > 150 || x.description.indexOf('\n') > -1);
      var where = [x.hood_name, x.ilce].filter(Boolean).map(esc).join(', ');
      var facts = '<span class="jb-fact">' + esc(EMP[x.employment] || 'İlan') + '</span>' + (x.salary_text ? '<span class="jb-fact pay">' + esc(x.salary_text) + '</span>' : '');
      var desc = x.description ? '<p class="jb-desc' + (more ? ' open' : '') + '">' + esc(x.description) + '</p>' +
        (isLong ? '<button type="button" class="jb-more" data-job-more="' + x.id + '">' + (more ? 'Daha az göster' : 'Devamını oku') + '</button>' : '') : '';
      var apply = x.mine ? '<span class="jb-own">Senin işletmenin ilanı</span>'
        : x.applied ? '<span class="jb-done">Başvurdun</span>'
        : '<button type="button" class="prod-btn sm" data-job-apply="' + x.id + '">' + (applying ? 'Vazgeç' : 'Başvur') + '</button>';
      var rep = x.mine ? '' : '<button type="button" class="jb-flag" data-job-report="' + x.id + '">' + icon('flag', 13) + '<span>' + (reporting ? 'Vazgeç' : 'Şikâyet et') + '</span></button>';
      var form = applying ? '<form class="job-form jb-panel" data-job-send="' + x.id + '"><label class="prod-field"><span>Kendini kısaca tanıt <small>isteğe bağlı</small></span><textarea class="prod-textarea" rows="3" maxlength="1000" placeholder="Deneyimin, uygun olduğun saatler…"></textarea></label>' +
        '<label class="prod-field"><span>İletişim notu <small>isteğe bağlı</small></span><input class="prod-input" maxlength="120" placeholder="Telefon veya e-posta — yalnızca bu işletme görür"></label>' +
        '<p class="tlp-hint">İletişim bilgisi yazmazsan işletmenin yanıtını bu sayfada görürsün.</p>' +
        '<button class="prod-btn" type="submit"' + (j.busy ? ' disabled' : '') + '>Başvuruyu gönder</button></form>' : '';
      var rform = reporting ? '<form class="job-form jb-panel" data-job-report-send="' + x.id + '"><label class="prod-field"><span>Neden şikâyet ediyorsun?</span><select class="prod-select">' + REASONS.map(function (r) { return '<option value="' + r[0] + '">' + r[1] + '</option>'; }).join('') + '</select></label>' +
        '<label class="prod-field"><span>Not <small>isteğe bağlı</small></span><input class="prod-input" maxlength="500" placeholder="Kısaca açıkla"></label>' +
        '<p class="tlp-hint">Şikâyetin moderasyona iletilir. Aynı ilanı 3 farklı kişi bildirirse ilan incelenene kadar gizlenir.</p>' +
        '<button class="prod-btn" type="submit"' + (j.busy ? ' disabled' : '') + '>Şikâyeti gönder</button></form>' : '';
      return '<article class="jb">' + monogram(x) +
        '<div class="jb-main"><div class="jb-biz"><b>' + esc(x.business_name) + '</b>' + (where ? ' · ' + where : '') + '</div>' +
        '<h3 class="jb-title">' + esc(x.title) + '</h3><div class="jb-facts">' + facts + '</div>' + desc +
        '<div class="jb-foot"><span class="jb-when ' + dl[1] + '">' + esc(dl[0]) + '</span>' + rep + apply + '</div></div>' + form + rform + '</article>';
    }

    function render() {
      var j = S();
      var NOUN = { mahalle: 'Mahallende', ilce: 'İlçende', il: 'İlinde' };
      var n = j.list.length;
      var sub = j.loading ? 'Yükleniyor…' : n ? NOUN[j.scope] + ' ' + n + ' açık pozisyon var.' : NOUN[j.scope] + ' açık pozisyon yok.';
      var head = '<header class="jb-head"><div><h2>Mahallendeki işler</h2><p>' + sub + '</p></div><div class="jb-seg" role="group" aria-label="İlan kapsamı">' +
        SCOPES.map(function (s) { return '<button type="button" data-job-scope="' + s[0] + '" aria-pressed="' + (j.scope === s[0]) + '">' + s[1] + '</button>'; }).join('') + '</div></header>' +
        '<p class="jb-note">Başvurduğunda adın ve profilin paylaşılmaz; işletme seni yalnızca anonim numaranla görür.</p>';
      if (j.loading && !j.list.length && !j.mine.length) return '<div class="jb-wrap">' + head + '</div>';
      if (j.error) return '<div class="jb-wrap">' + head + '<div class="jb-empty"><b>İlanlar yüklenemedi</b><p>' + esc(j.error) + '</p></div></div>';
      var NEXT = { mahalle: ['ilce', 'İlçemdeki ilanlara bak'], ilce: ['il', 'İlimdeki ilanlara bak'] };
      var nx = NEXT[j.scope];
      var list = n ? '<div class="jb-list">' + j.list.map(jobCard).join('') + '</div>'
        : '<div class="jb-empty"><span class="jb-empty-ic">' + icon('briefcase', 22) + '</span><b>' + NOUN[j.scope] + ' açık ilan yok</b><p>Mahalle esnafı yeni ilan açtığında burada görünür.</p>' +
          (nx ? '<button type="button" class="prod-btn ghost sm" data-job-scope="' + nx[0] + '">' + nx[1] + '</button>' : '') + '</div>';
      var mine = j.mine.length ? '<section class="jb-mine"><h3>Başvurularım <span>' + j.mine.length + '</span></h3><div class="jb-applist">' +
        j.mine.map(function (a) {
          var st = (APP_ST[a.status] || ['', 'new'])[1];
          return '<article class="jb-app st-' + st + '"><div class="jb-app-top"><div><b>' + esc(a.title) + '</b><span>' + esc(a.business_name) + ' · ' + fmtDate(a.created_at) + (a.job_active ? '' : ' · ilan kapandı') + '</span></div>' + stPill(a.status) + '</div>' +
            (a.reply ? '<blockquote class="jb-reply"><small>İşletmenin yanıtı</small>' + esc(a.reply) + '</blockquote>' : '') +
            '<button type="button" class="jb-flag" data-job-withdraw="' + a.id + '">Başvuruyu geri çek</button></article>';
        }).join('') + '</div></section>' : '';
      return '<div class="jb-wrap">' + head + list + mine + '</div>';
    }

    function bind() {
      var j = S();
      document.querySelectorAll('[data-job-scope]').forEach(function (b) { b.onclick = function () { j.scope = b.dataset.jobScope; j.applyId = null; load().then(ctx.renderApp); }; });
      document.querySelectorAll('[data-job-apply]').forEach(function (b) { b.onclick = function () { j.applyId = j.applyId === b.dataset.jobApply ? null : b.dataset.jobApply; ctx.renderApp(); }; });
      document.querySelectorAll('[data-job-more]').forEach(function (b) { b.onclick = function () { j.moreId = j.moreId === b.dataset.jobMore ? null : b.dataset.jobMore; ctx.renderApp(); }; });
      document.querySelectorAll('[data-job-report]').forEach(function (b) { b.onclick = function () { j.reportId = j.reportId === b.dataset.jobReport ? null : b.dataset.jobReport; j.applyId = null; ctx.renderApp(); }; });
      document.querySelectorAll('[data-job-report-send]').forEach(function (f) {
        f.onsubmit = async function (e) {
          e.preventDefault(); j.busy = true;
          try { await rpc('job_report', { p_job_id: f.dataset.jobReportSend, p_reason: f.querySelector('select').value, p_note: f.querySelector('input').value }); toast('Şikâyetin moderasyona iletildi.'); j.reportId = null; await load(); }
          catch (err) { toast(err.message || 'Şikâyet gönderilemedi.'); }
          j.busy = false; ctx.renderApp();
        };
      });
      document.querySelectorAll('[data-job-withdraw]').forEach(function (b) {
        b.onclick = async function () {
          try { await rpc('job_application_withdraw', { p_id: b.dataset.jobWithdraw }); toast('Başvuru geri çekildi.'); await load(); } catch (e) { toast(e.message || 'İşlem tamamlanamadı.'); }
          ctx.renderApp();
        };
      });
      document.querySelectorAll('[data-job-send]').forEach(function (f) {
        f.onsubmit = async function (e) {
          e.preventDefault();
          var note = f.querySelector('textarea').value, contact = f.querySelector('input').value;
          j.busy = true;
          try { await rpc('job_apply', { p_job_id: f.dataset.jobSend, p_note: note, p_contact: contact }); toast('Başvurun işletmeye iletildi.'); j.applyId = null; await load(); }
          catch (err) { toast(err.message || 'Başvuru gönderilemedi.'); }
          j.busy = false; ctx.renderApp();
        };
      });
    }

    // ---------------- işletme paneli ----------------
    var P = { biz: null, jobs: [], loading: false, open: null, apps: {}, form: false };
    function pSlot() { return document.getElementById('biz-jobs-slot'); }

    async function pLoad() {
      P.loading = true;
      try { P.jobs = (await rpc('business_jobs_list', { p_business_id: P.biz })) || []; } catch (e) { toast(e.message || 'İlanlar yüklenemedi.'); }
      P.loading = false; P.t = Date.now();
    }

    function pHtml() {
      var rows = P.jobs.length ? P.jobs.map(function (x) {
        var open = P.open === x.id, closed = x.status !== 'active' || x.expired;
        var apps = '';
        if (open) {
          var list = P.apps[x.id];
          apps = '<div class="job-apps">' + (!list ? '<div class="prod-empty">Yükleniyor…</div>' : !list.length ? '<div class="prod-empty">Henüz başvuru yok.</div>' : list.map(function (a) {
            return '<div class="job-app"><div class="tlp-item-top"><div><b>' + esc(a.applicant_no || 'Sakin') + '</b><small>' + fmtDate(a.created_at) + '</small></div>' + stPill(a.status) + '</div>' +
              (a.note ? '<p class="prod-sub">' + esc(a.note) + '</p>' : '') + (a.contact ? '<p class="tlp-reply"><b>İletişim:</b> ' + esc(a.contact) + '</p>' : '<p class="tlp-hint">İletişim bilgisi bırakmadı; yanıtını uygulamada görür.</p>') +
              '<div class="tlp-note-row"><input class="prod-input" maxlength="500" data-japp-reply="' + a.id + '" placeholder="Başvurana görünecek yanıt" value="' + esc(a.reply || '') + '"></div>' +
              '<div class="tlp-pub-row"><button type="button" class="prod-btn ghost sm" data-japp="' + a.id + '|seen">Görüldü</button><button type="button" class="prod-btn sm" data-japp="' + a.id + '|shortlisted">Değerlendir</button><button type="button" class="prod-btn ghost sm tlp-danger" data-japp="' + a.id + '|rejected">Olumsuz</button></div></div>';
          }).join('')) + '</div>';
        }
        return '<article class="tlp-item"><div class="tlp-item-top"><div><h4>' + esc(x.title) + '</h4><small>' + esc(EMP[x.employment] || '') + (x.salary_text ? ' · ' + esc(x.salary_text) : '') + ' · son başvuru ' + fmtDate(x.expires_at) + '</small></div>' +
          '<span class="site-status-pill ' + (closed ? 'closed' : 'resolved') + '">' + (x.status === 'hidden' ? 'İncelemede' : x.status !== 'active' ? 'Kapalı' : x.expired ? 'Süresi doldu' : 'Yayında') + '</span></div>' +
          '<div class="tlp-bar"><span class="tlp-vis' + (x.new_applications ? ' pub' : '') + '">' + x.applications + ' başvuru' + (x.new_applications ? ' · ' + x.new_applications + ' yeni' : '') + '</span><span class="tlp-bar-gap"></span>' +
          '<button type="button" class="prod-btn ghost sm" data-jobp-apps="' + x.id + '">' + (open ? 'Gizle' : 'Başvurular') + '</button>' +
          (x.status === 'hidden' ? '' : '<button type="button" class="prod-btn ghost sm" data-jobp-toggle="' + x.id + '">' + (x.status === 'active' ? 'Kapat' : 'Yeniden aç') + '</button>') +
          '<button type="button" class="prod-btn ghost sm tlp-danger" data-jobp-del="' + x.id + '">Sil</button></div>' + (x.status === 'hidden' ? '<p class="tlp-hint">Bu ilan şikâyetler nedeniyle incelemeye alındı ve yayından kaldırıldı. Moderasyon kararı bekleniyor.</p>' : '') + apps + '</article>';
      }).join('') : '<p class="prod-sub">Henüz ilan yok.</p>';
      var form = P.form ? '<form id="jobp-form" class="job-form"><label class="prod-field"><span>İlan başlığı</span><input class="prod-input" id="jobp-title" maxlength="120" required placeholder="Örn. Tezgâh görevlisi"></label>' +
        '<div class="prod-row" style="gap:8px"><label class="prod-field" style="flex:1"><span>Çalışma şekli</span><select class="prod-select" id="jobp-emp">' + Object.keys(EMP).map(function (k) { return '<option value="' + k + '">' + EMP[k] + '</option>'; }).join('') + '</select></label>' +
        '<label class="prod-field" style="flex:1"><span>Ücret <small>isteğe bağlı</small></span><input class="prod-input" id="jobp-sal" maxlength="60" placeholder="Örn. 25.000 ₺ + yemek"></label>' +
        '<label class="prod-field" style="flex:1"><span>Son başvuru</span><input class="prod-input" type="date" id="jobp-exp"></label></div>' +
        '<label class="prod-field"><span>Açıklama</span><textarea class="prod-textarea" id="jobp-desc" rows="4" maxlength="2000" placeholder="Görev, çalışma saatleri, aranan özellikler…"></textarea></label>' +
        '<p class="tlp-hint">Yaş, cinsiyet veya benzeri ayrımcı şartlar koyma; ücret ve çalışma koşullarını doğru yaz. İlan sorumluluğu işletmeye aittir.</p>' +
        '<div class="tlp-pub-row"><button class="prod-btn sm" type="submit">Yayınla</button><button class="prod-btn ghost sm" type="button" id="jobp-cancel">Vazgeç</button></div></form>'
        : '<button class="prod-btn sm" type="button" id="jobp-new">Yeni ilan aç</button>';
      return '<section class="prod-card" style="margin-top:14px"><h2>İş ilanları</h2><p class="prod-sub" style="margin-top:-3px">İlanın mahalle, ilçe ve il kapsamındaki sakinlere gösterilir. En fazla 10 aktif ilan.</p><div class="tlp-list">' + rows + '</div><div style="margin-top:12px">' + form + '</div></section>';
    }

    function pDraw() {
      var slot = pSlot(); if (!slot) return;
      slot.innerHTML = pHtml();
      var d = new Date(); d.setDate(d.getDate() + 30);
      var exp = document.getElementById('jobp-exp'); if (exp) { exp.value = d.toISOString().slice(0, 10); exp.min = new Date().toISOString().slice(0, 10); }
      function on(sel, fn) { slot.querySelectorAll(sel).forEach(function (b) { b.onclick = function () { fn(b); }; }); }
      function run(fn, ok) { fn().then(function () { if (ok) toast(ok); return pLoad(); }).catch(function (e) { toast(e.message || 'İşlem tamamlanamadı.'); }).then(pDraw); }
      on('#jobp-new', function () { P.form = true; pDraw(); });
      on('#jobp-cancel', function () { P.form = false; pDraw(); });
      on('[data-jobp-apps]', async function (b) {
        var id = b.dataset.jobpApps;
        if (P.open === id) { P.open = null; pDraw(); return; }
        P.open = id; pDraw();
        try { P.apps[id] = (await rpc('job_applications_list', { p_job_id: id })) || []; } catch (e) { toast(e.message || 'Başvurular yüklenemedi.'); P.apps[id] = []; }
        pDraw();
      });
      on('[data-jobp-toggle]', function (b) {
        var x = P.jobs.filter(function (r) { return r.id === b.dataset.jobpToggle; })[0]; if (!x) return;
        var reopen = x.status !== 'active';
        var exp2 = reopen && x.expired ? new Date(Date.now() + 14 * 864e5).toISOString().slice(0, 10) : String(x.expires_at).slice(0, 10);
        run(function () { return rpc('job_save', { p_business_id: P.biz, p_id: x.id, p_title: x.title, p_description: x.description, p_employment: x.employment, p_salary: x.salary_text, p_expires: exp2, p_status: reopen ? 'active' : 'closed' }); }, reopen ? 'İlan yeniden yayında.' : 'İlan kapatıldı.');
      });
      on('[data-jobp-del]', function (b) { if (!window.confirm('Bu ilan ve başvuruları silinsin mi?')) return; run(function () { return rpc('job_delete', { p_id: b.dataset.jobpDel }); }, 'İlan silindi.'); });
      on('[data-japp]', function (b) {
        var p = b.dataset.japp.split('|'), r = slot.querySelector('[data-japp-reply="' + p[0] + '"]');
        rpc('job_application_update', { p_id: p[0], p_status: p[1], p_reply: r ? r.value : '' }).then(async function () {
          toast('Başvuru güncellendi.'); P.apps[P.open] = (await rpc('job_applications_list', { p_job_id: P.open })) || []; await pLoad(); pDraw();
        }).catch(function (e) { toast(e.message || 'Güncellenemedi.'); });
      });
      var f = document.getElementById('jobp-form');
      if (f) f.onsubmit = function (e) {
        e.preventDefault();
        run(function () {
          return rpc('job_save', { p_business_id: P.biz, p_id: null, p_title: document.getElementById('jobp-title').value, p_description: document.getElementById('jobp-desc').value,
            p_employment: document.getElementById('jobp-emp').value, p_salary: document.getElementById('jobp-sal').value, p_expires: document.getElementById('jobp-exp').value || null, p_status: 'active' });
        }, 'İlan yayınlandı.');
        P.form = false;
      };
    }

    async function mountPanel(slot) {
      var biz = slot.dataset.biz;
      if (P.biz !== biz) { P = { biz: biz, jobs: [], loading: false, open: null, apps: {}, form: false }; }
      if (P.t && Date.now() - P.t < 30000) { pDraw(); return; }
      await pLoad(); P.t = Date.now(); pDraw();
    }

    return { load: load, render: render, bind: bind, mountPanel: mountPanel };
  };
})();
