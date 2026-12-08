(function () {
  'use strict';
  // İşletme içi işleyiş: ekip, görev, vardiya, izin, günlük defter.
  // Yönetici görünümü işletme panelinde (#bizops-slot), personel görünümü personel panelinde.
  // app.js içinden window.MHMods.bizops(ctx) ile kurulur.
  window.MHMods = window.MHMods || {};
  window.MHMods.bizops = function (ctx) {
    var esc = ctx.esc, api = ctx.api, toast = ctx.toast, siteConfirm = ctx.siteConfirm, siteDate = ctx.siteDate, siteDateTime = ctx.siteDateTime, publicName = function (n) { return String(n || '').trim() || 'Komşu'; } /* adlar sunucuda kurala göre gelir */;
    var LOG_KINDS = { devir: 'Vardiya devri', eksik: 'Eksik malzeme', ariza: 'Arıza', diger: 'Not' };
    var TITLES = ['Kasiyer', 'Garson', 'Usta', 'Satış danışmanı', 'Kurye', 'Temizlik', 'Mutfak', 'Depo'];
    var S = null; // { bizId, mode, tab, loading, loaded, error, staff, tasks, shifts, leaves, log }

    function rpc(name, body) { return api('/rest/v1/rpc/' + name, { method: 'POST', body: JSON.stringify(body || {}) }); }
    function today() { var d = new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
    function initials(name) { var p = String(name || '?').trim().split(/\s+/); return esc(((p[0] || '?')[0] + (p.length > 1 ? p[p.length - 1][0] : '')).toUpperCase()); }
    function hm(t) { return esc(String(t || '').slice(0, 5)); }
    function tabsFor(mode) {
      return mode === 'manager'
        ? [['ekip', 'Ekip'], ['gorev', 'Görevler'], ['vardiya', 'Vardiya'], ['izin', 'İzinler'], ['defter', 'Defter']]
        : [['gorev', 'Görevlerim'], ['vardiya', 'Vardiya'], ['izin', 'İzinlerim'], ['defter', 'Defter']];
    }

    async function load() {
      var id = S.bizId, mgr = S.mode === 'manager';
      S.loading = true; S.error = '';
      paint();
      async function one(name, key) { try { S[key] = await rpc(name, { p_business_id: id }) || []; } catch (e) { S[key] = []; if (!S.error && /yetki|olmalı|erişim/i.test(e.message || '')) S.error = e.message; } }
      await Promise.all([one('business_task_list', 'tasks'), one('business_shift_list', 'shifts'), one('business_leave_list', 'leaves'), one('business_log_list', 'log')].concat(mgr ? [one('business_staff_list', 'staff')] : []));
      S.loading = false; S.loaded = true;
      if (mgr && S.tab === 'ekip' && S.staff.length && !S.tabTouched) S.tab = 'gorev';
      paint();
    }

    function head(sub) {
      return '<div class="bz-sec-head"><div><h2>Ekip &amp; işleyiş</h2><p>' + sub + '</p></div></div>';
    }

    function empty(title, text) { return '<div class="bo-empty"><b>' + esc(title) + '</b><span>' + esc(text) + '</span></div>'; }

    function ekipTab() {
      var rows = S.staff.length ? S.staff.map(function (s) {
        return '<div class="bo-row"><span class="bo-av">' + initials(publicName(s.display_name)) + '</span><div class="bo-main"><b>' + esc(publicName(s.display_name)) + '</b><small>' + esc(s.title) + ' · üye no ' + esc(s.user_no || '') + ' · ' + esc(siteDate(s.created_at)) + '</small></div>' +
          '<button class="bo-link bo-danger" type="button" data-bo-staff-remove="' + s.profile_id + '">Çıkar</button></div>';
      }).join('') : empty('Henüz ekip üyesi yok', 'Çalışanının Mahallemiz üye numarasını yazarak ekle. Başka bir ilde yaşıyor olması sorun değil.');
      return '<form class="bo-form bo-inline" data-bo-form="staff"><label><span>Üye numarası</span><input class="prod-input" name="no" maxlength="20" required placeholder="Örn. MH-100245" autocomplete="off"></label>' +
        '<label><span>Görevi</span><input class="prod-input" name="title" maxlength="40" list="bo-titles" value="Personel" required></label>' +
        '<datalist id="bo-titles">' + TITLES.map(function (t) { return '<option value="' + esc(t) + '">'; }).join('') + '</datalist>' +
        '<button class="prod-btn" type="submit">Ekibe ekle</button></form>' +
        '<div class="bo-list">' + rows + '</div>' +
        '<p class="bo-fine">Ekip üyeleri yalnızca bu bölümü görür; işletme ayarlarına, ürünlere veya ilanlara erişemez. Müşteriler ve sakinler bu bölümü ve ekip listesini göremez.</p>';
    }

    function gorevTab() {
      var mgr = S.mode === 'manager', t0 = today();
      function row(t) {
        var done = !!t.done_at, late = !done && t.due_date && t.due_date < t0;
        return '<div class="bo-row' + (done ? ' done' : '') + '"><button class="bo-check" type="button" data-bo-done="' + t.id + '" data-done="' + (done ? '0' : '1') + '" aria-label="' + (done ? 'Geri al' : 'Tamamlandı olarak işaretle') + '">' + (done ? '✓' : '') + '</button>' +
          '<div class="bo-main"><b>' + esc(t.title) + '</b>' + (t.description ? '<small>' + esc(t.description) + '</small>' : '') +
          '<small>' + (t.assigned_name ? esc(publicName(t.assigned_name)) : 'Tüm ekip') + (t.due_date ? ' · ' + esc(siteDate(t.due_date)) : '') + '</small></div>' +
          (late ? '<span class="bo-pill warn">Gecikti</span>' : '') + (mgr ? '<button class="bo-link bo-danger" type="button" data-bo-task-del="' + t.id + '">Sil</button>' : '') + '</div>';
      }
      var open = S.tasks.filter(function (t) { return !t.done_at; }), closed = S.tasks.filter(function (t) { return t.done_at; });
      var form = mgr ? '<details class="bo-add"' + (S.tasks.length ? '' : ' open') + '><summary>+ Görev ekle</summary><form class="bo-form" data-bo-form="task">' +
        '<label><span>Görev</span><input class="prod-input" name="title" maxlength="160" required placeholder="Örn. Vitrin düzenlemesi"></label>' +
        '<label><span>Açıklama</span><textarea class="prod-textarea" name="desc" rows="2" maxlength="1000"></textarea></label>' +
        '<div class="bo-grid"><label><span>Son tarih</span><input class="prod-input" type="date" name="due"></label>' +
        '<label><span>Atanan</span><select class="prod-select" name="who"><option value="">Tüm ekip</option>' + S.staff.map(function (s) { return '<option value="' + s.profile_id + '">' + esc(publicName(s.display_name)) + ' · ' + esc(s.title) + '</option>'; }).join('') + '</select></label></div>' +
        '<button class="prod-btn" type="submit">Görevi ekle</button></form></details>' : '';
      return form + '<div class="bo-list">' + (open.length ? open.map(row).join('') : empty(mgr ? 'Açık görev yok' : 'Üzerinde görev yok', mgr ? 'Ekibine iş ata; tamamlandıkça buradan takip et.' : 'Yönetim görev eklediğinde burada görünür.')) + '</div>' +
        (closed.length ? '<h3 class="bo-sub">Tamamlananlar</h3><div class="bo-list">' + closed.slice(0, 12).map(row).join('') + '</div>' : '');
    }

    function vardiyaTab() {
      var mgr = S.mode === 'manager', me = ctx.state.session && ctx.state.session.user_id, t0 = today();
      var by = {}; S.shifts.forEach(function (x) { (by[x.shift_date] = by[x.shift_date] || []).push(x); });
      var days = Object.keys(by).sort();
      var list = days.length ? days.map(function (d) {
        var label = new Date(d + 'T12:00:00').toLocaleDateString('tr-TR', { weekday: 'long', day: 'numeric', month: 'long' });
        return '<section class="bo-day"><h3>' + esc(label) + (d === t0 ? ' <span class="bo-pill">Bugün</span>' : '') + '</h3>' + by[d].map(function (x) {
          return '<div class="bo-row"><span class="bo-time">' + hm(x.start_time) + '–' + hm(x.end_time) + '</span><div class="bo-main"><b>' + esc(publicName(x.staff_name || '')) + (x.staff_id === me ? ' <span class="bo-pill">Sen</span>' : '') + '</b>' + (x.note ? '<small>' + esc(x.note) + '</small>' : '') + '</div>' +
            (mgr ? '<button class="bo-link bo-danger" type="button" data-bo-shift-del="' + x.id + '">Sil</button>' : '') + '</div>';
        }).join('') + '</section>';
      }).join('') : empty('Planlı vardiya yok', mgr ? 'Ekip üyeni seçip gün ve saat ver; personel kendi vardiyasını görür.' : 'Yönetim vardiya eklediğinde burada görünür.');
      var form = mgr ? (S.staff.length ? '<details class="bo-add"' + (S.shifts.length ? '' : ' open') + '><summary>+ Vardiya ekle</summary><form class="bo-form" data-bo-form="shift">' +
        '<label><span>Personel</span><select class="prod-select" name="who" required>' + S.staff.map(function (s) { return '<option value="' + s.profile_id + '">' + esc(publicName(s.display_name)) + ' · ' + esc(s.title) + '</option>'; }).join('') + '</select></label>' +
        '<div class="bo-grid three"><label><span>Tarih</span><input class="prod-input" type="date" name="date" value="' + t0 + '" required></label><label><span>Başlangıç</span><input class="prod-input" type="time" name="start" value="09:00" required></label><label><span>Bitiş</span><input class="prod-input" type="time" name="end" value="18:00" required></label></div>' +
        '<label><span>Not</span><input class="prod-input" name="note" maxlength="200" placeholder="İsteğe bağlı"></label><button class="prod-btn" type="submit">Vardiyayı ekle</button></form></details>' : '<p class="bo-fine">Vardiya planlamak için önce Ekip sekmesinden personel ekle.</p>') : '';
      return form + '<div class="bo-days">' + list + '</div>';
    }

    function izinTab() {
      var mgr = S.mode === 'manager';
      var STATUS = { pending: ['Bekliyor', 'warn'], approved: ['Onaylandı', 'ok'], rejected: ['Reddedildi', 'bad'] };
      var rows = S.leaves.length ? S.leaves.map(function (l) {
        var st = STATUS[l.status] || STATUS.pending;
        return '<div class="bo-row"><span class="bo-av">' + initials(publicName(l.staff_name || '')) + '</span><div class="bo-main"><b>' + esc(publicName(l.staff_name || '')) + '</b><small>' + esc(siteDate(l.from_date)) + (l.to_date !== l.from_date ? ' – ' + esc(siteDate(l.to_date)) : '') + (l.reason ? ' · ' + esc(l.reason) : '') + '</small></div>' +
          '<span class="bo-pill ' + st[1] + '">' + st[0] + '</span>' +
          (mgr && l.status === 'pending' ? '<div class="bo-act"><button class="prod-btn sm" type="button" data-bo-leave="' + l.id + '" data-ok="1">Onayla</button><button class="prod-btn ghost sm" type="button" data-bo-leave="' + l.id + '" data-ok="0">Reddet</button></div>' : '') +
          (!mgr && l.status === 'pending' ? '<button class="bo-link bo-danger" type="button" data-bo-leave-cancel="' + l.id + '">Vazgeç</button>' : '') + '</div>';
      }).join('') : empty(mgr ? 'İzin talebi yok' : 'İzin talebin yok', mgr ? 'Personelin izin isteyince burada onayına düşer.' : 'Aşağıdan tarih seçerek izin isteyebilirsin.');
      var form = !mgr ? '<form class="bo-form" data-bo-form="leave"><div class="bo-grid"><label><span>Başlangıç</span><input class="prod-input" type="date" name="from" min="' + today() + '" required></label><label><span>Bitiş</span><input class="prod-input" type="date" name="to" min="' + today() + '" required></label></div>' +
        '<label><span>Neden <small>isteğe bağlı</small></span><input class="prod-input" name="reason" maxlength="300"></label><button class="prod-btn" type="submit">İzin iste</button></form>' : '';
      return form + '<div class="bo-list">' + rows + '</div>';
    }

    function defterTab() {
      var mgr = S.mode === 'manager';
      var rows = S.log.length ? S.log.map(function (g) {
        var done = !!g.resolved_at;
        return '<div class="bo-row' + (done ? ' done' : '') + '"><div class="bo-main"><b><span class="bo-pill' + (g.kind === 'ariza' || g.kind === 'eksik' ? ' warn' : '') + '">' + esc(LOG_KINDS[g.kind] || g.kind) + '</span> ' + esc(g.title) + '</b>' + (g.note ? '<small>' + esc(g.note) + '</small>' : '') +
          '<small>' + esc(publicName(g.author || 'Personel')) + ' · ' + esc(siteDateTime(g.created_at)) + (done ? ' · çözüldü' : '') + '</small></div>' +
          '<button class="bo-link" type="button" data-bo-log-res="' + g.id + '" data-res="' + (done ? '0' : '1') + '">' + (done ? 'Yeniden aç' : 'Çözüldü') + '</button>' +
          (mgr ? '<button class="bo-link bo-danger" type="button" data-bo-log-del="' + g.id + '">Sil</button>' : '') + '</div>';
      }).join('') : empty('Defter boş', 'Vardiya devri, eksik malzeme veya arıza gibi notları buraya yaz; yönetim bildirim alır.');
      return '<details class="bo-add"' + (S.log.length ? '' : ' open') + '><summary>+ Kayıt ekle</summary><form class="bo-form" data-bo-form="log"><div class="bo-grid"><label><span>Tür</span><select class="prod-select" name="kind">' +
        Object.keys(LOG_KINDS).map(function (k) { return '<option value="' + k + '">' + LOG_KINDS[k] + '</option>'; }).join('') + '</select></label><label><span>Başlık</span><input class="prod-input" name="title" maxlength="140" required placeholder="Örn. Kasa kâğıdı bitti"></label></div>' +
        '<label><span>Ayrıntı</span><textarea class="prod-textarea" name="note" rows="2" maxlength="1000"></textarea></label><button class="prod-btn" type="submit">Kaydet</button></form></details>' +
        '<div class="bo-list">' + rows + '</div>';
    }

    function html() {
      var mgr = S.mode === 'manager', tabs = tabsFor(S.mode);
      var pending = S.leaves.filter(function (l) { return l.status === 'pending'; }).length;
      var openTasks = S.tasks.filter(function (t) { return !t.done_at; }).length;
      var nav = '<div class="bo-tabs" role="tablist">' + tabs.map(function (t) {
        var badge = t[0] === 'izin' && mgr && pending ? '<b>' + pending + '</b>' : (t[0] === 'gorev' && openTasks ? '<b>' + openTasks + '</b>' : '');
        return '<button type="button" role="tab" aria-selected="' + (S.tab === t[0]) + '" data-bo-tab="' + t[0] + '">' + t[1] + badge + '</button>';
      }).join('') + '</div>';
      var body;
      if (S.loading && !S.loaded) body = '<div class="bo-empty"><span>Yükleniyor…</span></div>';
      else if (S.error && !S.tasks.length && !S.shifts.length && !S.log.length && !S.leaves.length) body = '<p class="bz-alert">' + esc(S.error) + '</p>';
      else body = S.tab === 'ekip' ? ekipTab() : S.tab === 'vardiya' ? vardiyaTab() : S.tab === 'izin' ? izinTab() : S.tab === 'defter' ? defterTab() : gorevTab();
      return (S.mode === 'manager' ? head('Personelini ekle; görev, vardiya, izin ve günlük defteri tek yerden yönet. Müşteriler görmez.') : '') + nav + '<div class="bo-body">' + body + '</div>';
    }

    function paint() {
      var el = document.getElementById('bizops-slot');
      if (!el || !S) return;
      var scroll = el.querySelector('.bo-tabs') ? el.querySelector('.bo-tabs').scrollLeft : 0;
      el.innerHTML = html();
      var tb = el.querySelector('.bo-tabs'); if (tb) tb.scrollLeft = scroll;
      wire(el);
    }

    async function act(fn, ok, fail) {
      try { await fn(); if (ok) toast(ok); await load(); } catch (e) { toast((e && e.message) || fail); }
    }

    function wire(el) {
      el.onclick = async function (e) {
        var b = e.target.closest('button'); if (!b || !el.contains(b)) return;
        var d = b.dataset;
        if (d.boTab) { S.tab = d.boTab; S.tabTouched = true; paint(); return; }
        if (d.boStaffRemove) {
          var ok = await siteConfirm({ title: 'Ekipten çıkarılsın mı?', text: 'Bu kişi artık personel panelini göremez. Bekleyen izin talepleri ve ileri tarihli vardiyaları silinir.', confirmLabel: 'Çıkar', cancelLabel: 'Vazgeç', danger: true });
          if (ok) act(function () { return rpc('business_staff_remove', { p_business_id: S.bizId, p_profile_id: d.boStaffRemove }); }, 'Ekipten çıkarıldı.', 'Çıkarılamadı.');
        } else if (d.boDone) act(function () { return rpc('business_task_done', { p_id: d.boDone, p_done: d.done === '1' }); }, '', 'Güncellenemedi.');
        else if (d.boTaskDel) {
          var ok2 = await siteConfirm({ title: 'Görev silinsin mi?', text: 'Görev kalıcı olarak silinir.', confirmLabel: 'Sil', cancelLabel: 'Vazgeç', danger: true });
          if (ok2) act(function () { return rpc('business_task_delete', { p_id: d.boTaskDel }); }, 'Görev silindi.', 'Silinemedi.');
        } else if (d.boShiftDel) act(function () { return rpc('business_shift_delete', { p_id: d.boShiftDel }); }, 'Vardiya silindi.', 'Silinemedi.');
        else if (d.boLeave) act(function () { return rpc('business_leave_decide', { p_id: d.boLeave, p_approve: d.ok === '1' }); }, d.ok === '1' ? 'İzin onaylandı.' : 'İzin reddedildi.', 'Güncellenemedi.');
        else if (d.boLeaveCancel) act(function () { return rpc('business_leave_cancel', { p_id: d.boLeaveCancel }); }, 'Talep geri alındı.', 'Geri alınamadı.');
        else if (d.boLogRes) act(function () { return rpc('business_log_resolve', { p_id: d.boLogRes, p_resolved: d.res === '1' }); }, '', 'Güncellenemedi.');
        else if (d.boLogDel) {
          var ok3 = await siteConfirm({ title: 'Kayıt silinsin mi?', text: 'Defter kaydı kalıcı olarak silinir.', confirmLabel: 'Sil', cancelLabel: 'Vazgeç', danger: true });
          if (ok3) act(function () { return rpc('business_log_delete', { p_id: d.boLogDel }); }, 'Kayıt silindi.', 'Silinemedi.');
        }
      };
      el.onsubmit = function (e) {
        var f = e.target.closest('form[data-bo-form]'); if (!f) return;
        e.preventDefault();
        var v = function (n) { var x = f.elements[n]; return x ? x.value : ''; };
        var id = S.bizId, kind = f.dataset.boForm;
        if (kind === 'staff') act(function () { return rpc('business_staff_add', { p_business_id: id, p_user_no: v('no'), p_title: v('title') }); }, 'Ekibe eklendi.', 'Eklenemedi.');
        else if (kind === 'task') act(function () { return rpc('business_task_add', { p_business_id: id, p_title: v('title'), p_description: v('desc'), p_due_date: v('due') || null, p_assigned_to: v('who') || null }); }, 'Görev eklendi.', 'Görev eklenemedi.');
        else if (kind === 'shift') act(function () { return rpc('business_shift_add', { p_business_id: id, p_staff_id: v('who'), p_date: v('date'), p_start: v('start'), p_end: v('end'), p_note: v('note') }); }, 'Vardiya eklendi.', 'Vardiya eklenemedi.');
        else if (kind === 'leave') act(function () { return rpc('business_leave_request', { p_business_id: id, p_from: v('from'), p_to: v('to'), p_reason: v('reason') }); }, 'İzin talebi gönderildi.', 'Talep gönderilemedi.');
        else if (kind === 'log') act(function () { return rpc('business_log_add', { p_business_id: id, p_kind: v('kind'), p_title: v('title'), p_note: v('note') }); }, 'Kayıt eklendi.', 'Kayıt eklenemedi.');
      };
    }

    // Slot hazırsa (her renderApp sonrası) çağrılır.
    function mount(el, bizId, mode) {
      if (!el) return;
      if (!S || S.bizId !== bizId || S.mode !== mode) {
        S = { bizId: bizId, mode: mode, tab: mode === 'manager' ? 'ekip' : 'gorev', loading: false, loaded: false, error: '', staff: [], tasks: [], shifts: [], leaves: [], log: [], tabTouched: false };
      }
      paint();
      if (!S.loaded && !S.loading) load();
    }
    function reset() { S = null; }

    return { mount: mount, reset: reset };
  };
})();
