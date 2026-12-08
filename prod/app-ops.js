(function () {
  'use strict';
  // Operasyon modülü (site personeli, personel görevleri, olay & arıza defteri).
  // sitepanel modülü içinden window.MHMods.ops(ctx) ile kurulur.
  window.MHMods = window.MHMods || {};
  window.MHMods.ops = function (ctx) {
    var esc = ctx.esc, api = ctx.api, toast = ctx.toast, siteConfirm = ctx.siteConfirm, siteDate = ctx.siteDate, siteDateTime = ctx.siteDateTime, publicName = function (n) { return String(n || '').trim() || 'Komşu'; } /* adlar sunucuda kurala göre gelir */, state = ctx.state;
    var KINDS = { ariza: 'Arıza', guvenlik: 'Güvenlik', temizlik: 'Temizlik', diger: 'Diğer' };
    var TITLES = ['Güvenlik', 'Kapıcı', 'Temizlik', 'Teknik / bakım', 'Bahçe', 'Yönetim ofisi'];

    function rpc(name, body) { return api('/rest/v1/rpc/' + name, { method: 'POST', body: JSON.stringify(body || {}) }); }

    async function load(sp, manager) {
      var gid = sp.groupId;
      try { sp.opsTasks = await rpc('group_ops_tasks_list', { p_group_id: gid }) || []; } catch (e) { sp.opsTasks = []; }
      try { sp.incidents = await rpc('group_incident_list', { p_group_id: gid }) || []; } catch (e) { sp.incidents = []; }
      sp.staff = [];
      if (manager) { try { sp.staff = await rpc('group_staff_list', { p_group_id: gid }) || []; } catch (e) { sp.staff = []; } }
    }

    function staffTab(sp) {
      var rows = (sp.staff || []).length ? sp.staff.map(function (s) {
        return '<div class="site-log-row"><div><b>' + esc(publicName(s.display_name)) + '</b> <span class="site-type-pill">' + esc(s.title) + '</span><small>Üye no: ' + esc(s.user_no || '') + ' · ' + esc(siteDate(s.created_at)) + ' tarihinde eklendi</small></div>' +
          '<button class="prod-linkbtn site-danger-link" type="button" data-staff-remove="' + s.profile_id + '">Çıkar</button></div>';
      }).join('') : '<div class="prod-empty"><b>Henüz personel yok</b>Güvenlik, kapıcı, temizlik gibi çalışanlarını üye numaralarıyla ekle.</div>';
      return '<div class="site-admin-grid"><div class="prod-feed-list"><section class="prod-card">' + rows + '</section>' +
        '<section class="prod-card"><p class="prod-sub">Personel bu sitenin sakini olmak zorunda değil, başka bir ilde de yaşayabilir. Yalnızca Operasyon bölümünü (görev, vardiya, plaka defteri, olay defteri) görür; sakinler hem bu bölümü hem de personel listesini göremez.</p></section></div>' +
        '<section class="prod-card site-form-card"><h2>Personel ekle</h2><form id="ops-staff-form">' +
        '<label class="prod-field"><span>Üye numarası</span><input class="prod-input" id="ops-staff-no" maxlength="20" required placeholder="Çalışanın Mahallemiz üye numarası"></label>' +
        '<label class="prod-field"><span>Görevi</span><input class="prod-input" id="ops-staff-title" maxlength="40" list="ops-titles" value="Güvenlik" required></label>' +
        '<datalist id="ops-titles">' + TITLES.map(function (t) { return '<option value="' + esc(t) + '">'; }).join('') + '</datalist>' +
        '<button class="prod-btn" type="submit">Personel olarak ekle</button></form></section></div>';
    }

    function tasksTab(sp, manager) {
      var today = new Date().toISOString().slice(0, 10);
      var list = sp.opsTasks || [];
      var rows = list.length ? list.map(function (t) {
        var done = !!t.done_at;
        var late = !done && t.due_date && t.due_date < today;
        return '<div class="site-log-row ops-task' + (done ? ' ops-done' : '') + '"><div><b>' + esc(t.title) + '</b>' + (late ? ' <span class="site-type-pill event">Gecikti</span>' : '') +
          (t.description ? '<small>' + esc(t.description) + '</small>' : '') +
          '<small>' + (t.assigned_name ? esc(publicName(t.assigned_name)) : 'Tüm personel') + (t.due_date ? ' · son tarih ' + esc(siteDate(t.due_date)) : '') + (done ? ' · tamamlandı' : '') + '</small></div>' +
          '<div class="site-item-actions"><button class="prod-btn ghost small" type="button" data-ops-done="' + t.id + '" data-done="' + (done ? '0' : '1') + '">' + (done ? 'Geri al' : 'Tamamlandı') + '</button>' +
          (manager ? '<button class="prod-linkbtn site-danger-link" type="button" data-ops-del="' + t.id + '">Sil</button>' : '') + '</div></div>';
      }).join('') : '<div class="prod-empty"><b>Görev yok</b>' + (manager ? 'Personele iş ata: havuz kontrolü, jeneratör testi, çöp toplama…' : 'Yönetim görev eklediğinde burada görünür.') + '</div>';
      var form = manager ? '<section class="prod-card site-form-card"><h2>Görev ekle</h2><form id="ops-task-form">' +
        '<label class="prod-field"><span>Görev</span><input class="prod-input" id="ops-task-title" maxlength="160" required></label>' +
        '<label class="prod-field"><span>Açıklama</span><textarea class="prod-textarea" id="ops-task-desc" rows="2" maxlength="1000"></textarea></label>' +
        '<div class="prod-row" style="gap:8px"><label class="prod-field site-f1"><span>Son tarih</span><input class="prod-input" type="date" id="ops-task-due"></label>' +
        '<label class="prod-field site-f1"><span>Atanan</span><select class="prod-select" id="ops-task-who"><option value="">Tüm personel</option>' +
        (sp.staff || []).map(function (s) { return '<option value="' + s.profile_id + '">' + esc(publicName(s.display_name)) + ' · ' + esc(s.title) + '</option>'; }).join('') + '</select></label></div>' +
        '<button class="prod-btn" type="submit">Görevi ekle</button></form></section>' : '';
      return '<div class="site-admin-grid"><div class="prod-feed-list"><section class="prod-card">' + rows + '</section></div>' + form + '</div>';
    }

    function incidentsTab(sp, manager) {
      var list = sp.incidents || [];
      var rows = list.length ? list.map(function (i) {
        var done = !!i.resolved_at;
        return '<div class="site-log-row' + (done ? ' ops-done' : '') + '"><div><span class="site-type-pill' + (done ? '' : ' event') + '">' + esc(KINDS[i.kind] || i.kind) + '</span> <b>' + esc(i.title) + '</b>' +
          (i.note ? '<small>' + esc(i.note) + '</small>' : '') +
          '<small>' + esc(publicName(i.reporter || 'Personel')) + ' · ' + esc(siteDateTime(i.created_at)) + (done ? ' · çözüldü' : '') + '</small></div>' +
          '<div class="site-item-actions"><button class="prod-btn ghost small" type="button" data-inc-resolve="' + i.id + '" data-resolved="' + (done ? '0' : '1') + '">' + (done ? 'Yeniden aç' : 'Çözüldü') + '</button>' +
          (manager ? '<button class="prod-linkbtn site-danger-link" type="button" data-inc-del="' + i.id + '">Sil</button>' : '') + '</div></div>';
      }).join('') : '<div class="prod-empty"><b>Kayıt yok</b>Asansör arızası, şüpheli durum, su kaçağı gibi olayları buraya yaz; yönetim bildirim alır.</div>';
      return '<div class="site-admin-grid"><div class="prod-feed-list"><section class="prod-card">' + rows + '</section></div>' +
        '<section class="prod-card site-form-card"><h2>Olay / arıza kaydı</h2><form id="ops-inc-form">' +
        '<label class="prod-field"><span>Tür</span><select class="prod-select" id="ops-inc-kind">' + Object.keys(KINDS).map(function (k) { return '<option value="' + k + '">' + KINDS[k] + '</option>'; }).join('') + '</select></label>' +
        '<label class="prod-field"><span>Başlık</span><input class="prod-input" id="ops-inc-title" maxlength="140" required placeholder="Örn. B blok asansörü çalışmıyor"></label>' +
        '<label class="prod-field"><span>Ayrıntı</span><textarea class="prod-textarea" id="ops-inc-note" rows="3" maxlength="1000"></textarea></label>' +
        '<button class="prod-btn" type="submit">Kaydet</button></form></section></div>';
    }

    function render(tab, sp, manager) {
      if (tab === 'personel') return staffTab(sp);
      if (tab === 'ogorev') return tasksTab(sp, manager);
      if (tab === 'olay') return incidentsTab(sp, manager);
      return '';
    }

    function bind(sp) {
      function v(id) { var el = document.getElementById(id); return el ? el.value : ''; }
      async function run(fn, okMsg, failMsg) {
        try { await fn(); if (okMsg) toast(okMsg); await ctx.reload(); } catch (e) { toast((e && e.message) || failMsg); }
      }
      var f = document.getElementById('ops-staff-form');
      if (f) f.onsubmit = function (e) { e.preventDefault(); run(function () { return rpc('group_staff_add', { p_group_id: sp.groupId, p_user_no: v('ops-staff-no'), p_title: v('ops-staff-title') }); }, 'Personel eklendi.', 'Personel eklenemedi.'); };
      document.querySelectorAll('[data-staff-remove]').forEach(function (b) {
        b.onclick = async function () {
          var sure = await siteConfirm({ title: 'Personel çıkarılsın mı?', text: 'Bu kişi artık Operasyon bölümüne erişemez. Atanmış açık görevleri herkese açılır.', confirmLabel: 'Çıkar', cancelLabel: 'Vazgeç', danger: true });
          if (!sure) return;
          run(function () { return rpc('group_staff_remove', { p_group_id: sp.groupId, p_profile_id: b.dataset.staffRemove }); }, 'Personel çıkarıldı.', 'Çıkarılamadı.');
        };
      });
      var tf = document.getElementById('ops-task-form');
      if (tf) tf.onsubmit = function (e) { e.preventDefault(); run(function () { return rpc('group_ops_task_add', { p_group_id: sp.groupId, p_title: v('ops-task-title'), p_description: v('ops-task-desc'), p_due_date: v('ops-task-due') || null, p_assigned_to: v('ops-task-who') || null }); }, 'Görev eklendi.', 'Görev eklenemedi.'); };
      document.querySelectorAll('[data-ops-done]').forEach(function (b) {
        b.onclick = function () { run(function () { return rpc('group_ops_task_done', { p_id: b.dataset.opsDone, p_done: b.dataset.done === '1' }); }, '', 'Güncellenemedi.'); };
      });
      document.querySelectorAll('[data-ops-del]').forEach(function (b) {
        b.onclick = async function () {
          var sure = await siteConfirm({ title: 'Görev silinsin mi?', text: 'Görev kalıcı olarak silinir.', confirmLabel: 'Sil', cancelLabel: 'Vazgeç', danger: true });
          if (!sure) return;
          run(function () { return rpc('group_ops_task_delete', { p_id: b.dataset.opsDel }); }, 'Görev silindi.', 'Silinemedi.');
        };
      });
      var inf = document.getElementById('ops-inc-form');
      if (inf) inf.onsubmit = function (e) { e.preventDefault(); run(function () { return rpc('group_incident_add', { p_group_id: sp.groupId, p_kind: v('ops-inc-kind'), p_title: v('ops-inc-title'), p_note: v('ops-inc-note') }); }, 'Kayıt eklendi.', 'Kayıt eklenemedi.'); };
      document.querySelectorAll('[data-inc-resolve]').forEach(function (b) {
        b.onclick = function () { run(function () { return rpc('group_incident_set_resolved', { p_id: b.dataset.incResolve, p_resolved: b.dataset.resolved === '1' }); }, '', 'Güncellenemedi.'); };
      });
      document.querySelectorAll('[data-inc-del]').forEach(function (b) {
        b.onclick = async function () {
          var sure = await siteConfirm({ title: 'Kayıt silinsin mi?', text: 'Olay kaydı kalıcı olarak silinir.', confirmLabel: 'Sil', cancelLabel: 'Vazgeç', danger: true });
          if (!sure) return;
          run(function () { return rpc('group_incident_delete', { p_id: b.dataset.incDel }); }, 'Kayıt silindi.', 'Silinemedi.');
        };
      });
    }

    return { load: load, render: render, bind: bind };
  };
})();
