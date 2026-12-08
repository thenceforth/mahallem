/* Mahallemiz — gönüllü grup modülleri: Mahalle gönüllüleri, Yaşlılara yardım ekibi, Afet ve deprem toplanma ekibi */
(function () {
  'use strict';
  window.MHMods = window.MHMods || {};
  window.MHMods.team = function (ctx) {
    function safeUrl(u) { var s = String(u || '').trim(); if (!s) return ''; if (!/^https?:\/\//i.test(s)) s = 'https://' + s; try { var x = new URL(s); return (x.protocol === 'https:' || x.protocol === 'http:') ? x.toString() : ''; } catch (e) { return ''; } }
    var state = ctx.state, esc = ctx.esc, icon = ctx.icon, toast = ctx.toast;
    state.team = state.team || { gid: null, data: null, loading: false, error: '', open: '' };
    state.teamReq = state.teamReq || { key: '', loading: false, mine: [], inbox: [], insts: [] };

    var KIND = { gonullu: 'Mahalle gönüllüleri', yardim: 'Yaşlılara yardım ekibi', afet: 'Afet ve deprem toplanma ekibi' };
    var KIND_DESC = {
      gonullu: 'Görev panosu, gönüllü saatleri ve beceri listesi.',
      yardim: 'İhtiyaç kayıtları ve düzenli ziyaret planı. Açık adres ve sağlık bilgisi tutulmaz.',
      afet: '“Güvendeyim” yoklaması, toplanma alanı, ekip rolleri, malzeme ve tatbikat kayıtları.'
    };
    var HELP_CAT = { market: 'Market alışverişi', ilac: 'İlaç alma', eslik: 'Eşlik / refakat', arama: 'Telefonla hal hatır', diger: 'Diğer' };
    var HELP_ST = { acik: ['Gönüllü bekliyor', 'open'], ustlenildi: ['Üstlenildi', 'busy'], yapildi: ['Yapıldı · onay bekliyor', 'wait'], onaylandi: ['Tamamlandı', 'done'], iptal: ['İptal', 'off'] };
    var TASK_ST = { open: ['Katılıma açık', 'open'], closed: ['Kontenjan doldu', 'busy'], done: ['Tamamlandı', 'done'], cancelled: ['İptal', 'off'] };
    var ROLES = { sorumlu: 'Ekip sorumlusu', ilk_yardim: 'İlk yardım', arama_kurtarma: 'Arama kurtarma', lojistik: 'Lojistik', iletisim: 'İletişim' };
    var DAYS = ['', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi', 'Pazar'];

    function isTeamKind(k) { return !!KIND[k]; }
    function rpc(name, args) { return ctx.api('/rest/v1/rpc/' + name, { method: 'POST', body: JSON.stringify(args || {}) }); }
    function inst() { return ctx.activeInstitutionAccount && ctx.activeInstitutionAccount(); }
    function biz() { return ctx.currentBusinessAccount && ctx.currentBusinessAccount(); }
    function pill(t) { return '<span class="team-pill team-pill--' + t[1] + '">' + esc(t[0]) + '</span>'; }
    function when(iso) {
      if (!iso) return '';
      var d = new Date(iso);
      return isNaN(d.getTime()) ? '' : d.toLocaleString('tr-TR', { day: 'numeric', month: 'long', weekday: 'short', hour: '2-digit', minute: '2-digit' });
    }
    function day(iso) {
      if (!iso) return '';
      var d = new Date(String(iso).slice(0, 10) + 'T00:00:00');
      return isNaN(d.getTime()) ? '' : d.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' });
    }
    function field(label, inner, hint) { return '<label class="prod-field"><span>' + label + '</span>' + inner + (hint ? '<small>' + hint + '</small>' : '') + '</label>'; }
    function memberOptions(d, empty) {
      return '<option value="">' + esc(empty || 'Seç') + '</option>' + (d.members || []).map(function (m) { return '<option value="' + esc(m.id) + '">' + esc(m.name) + '</option>'; }).join('');
    }

    /* ---------------- grup oluşturma formu ---------------- */
    function kindOptions(forInstitution) {
      return Object.keys(KIND).map(function (k) {
        return '<option value="' + k + '">' + esc(KIND[k]) + (forInstitution ? '' : ' · kurum onayıyla') + '</option>';
      }).join('');
    }
    function instSelectHtml() {
      var r = state.teamReq;
      var opts = (r.insts || []).map(function (x) { return '<option value="' + esc(x.id) + '">' + esc(x.name) + (x.kind === 'muhtar' ? ' · Muhtarlık' : ' · Belediye') + '</option>'; }).join('');
      return '<div id="team-inst-field" class="team-inst-field" hidden>' +
        (opts
          ? field('Onaylayacak kurum', '<select class="prod-select" id="team-inst">' + opts + '</select>', 'Bu grup türü kurum onayıyla açılır. Kurum onaylarsa grup kurumun çatısı altında açılır ve yöneticisi sen olursun.')
          : '<p class="prod-note">Mahallende aktif muhtarlık veya belediye hesabı olmadığı için bu grup türüne şimdilik başvuru yapılamaz.</p>') +
        '</div>';
    }
    function syncKind() {
      var k = document.getElementById('group-kind');
      if (!k) return;
      var team = isTeamKind(k.value);
      var f = document.getElementById('team-inst-field');
      if (f) f.hidden = !team;
      var vis = document.getElementById('group-visibility');
      if (vis && !vis.dataset.locked) {
        if (team) { vis.innerHTML = '<option value="invite">Davetli — davet ve onayla</option>'; vis.value = 'invite'; vis.disabled = true; vis.dataset.team = '1'; }
        else if (vis.dataset.team) { delete vis.dataset.team; vis.disabled = false; vis.innerHTML = '<option value="hood">Mahalle (herkes görebilir)</option><option value="invite">Davetli</option><option value="private">Özel</option>'; vis.value = 'hood'; }
      }
      var hint = document.getElementById('group-visibility-hint');
      if (hint && team) hint.textContent = 'Gönüllü, yardım ve afet grupları her zaman davetlidir.';
      var btn = document.querySelector('#group-form button[type="submit"]');
      if (btn) btn.textContent = team && !inst() ? 'Kuruma başvur' : 'Grubu oluştur';
      var info = document.getElementById('team-kind-info');
      if (info) { info.hidden = !team; info.textContent = team ? KIND_DESC[k.value] : ''; }
    }
    document.addEventListener('change', function (e) { if (e.target && e.target.id === 'group-kind') syncKind(); });
    function afterFormRender() { if (document.getElementById('group-kind')) syncKind(); }

    async function submitRequest(name, desc, kind) {
      var sel = document.getElementById('team-inst');
      if (!sel || !sel.value) { toast('Onaylayacak kurumu seç.'); return false; }
      await rpc('group_request_create', { p_institution_id: sel.value, p_name: name, p_description: desc || null, p_kind: kind });
      toast('Başvurun kuruma iletildi. Onaylanınca grup açılır ve bildirim alırsın.');
      state.teamReq.key = '';
      return true;
    }

    /* ---------------- başvurular ---------------- */
    function reqKey() { var i = inst(); if (i) return 'inst:' + i.id; if (biz()) return 'biz'; return 'res'; }
    async function loadRequests() {
      var r = state.teamReq, key = reqKey();
      r.key = key; r.loading = true;
      try {
        if (key.indexOf('inst:') === 0) {
          var i = inst();
          r.inbox = i && i.can_create_groups ? (await rpc('group_requests_for_institution', { p_institution_id: i.id })) || [] : [];
          r.mine = []; r.insts = [];
        } else if (key === 'res') {
          var res = await Promise.all([rpc('my_group_requests'), rpc('team_request_institutions')]);
          r.mine = res[0] || []; r.insts = res[1] || []; r.inbox = [];
        } else { r.mine = []; r.inbox = []; r.insts = []; }
      } catch (e) { r.mine = []; r.inbox = []; }
      r.loading = false;
      if (state.view === 'groups') ctx.renderApp();
    }
    function requestsSection() {
      var r = state.teamReq;
      if (r.key !== reqKey() && !r.loading) { loadRequests(); return ''; }
      if (r.inbox && r.inbox.length) {
        return '<section class="prod-card team-req"><h2>Grup başvuruları <span class="prod-badge">' + r.inbox.length + '</span></h2>' +
          '<p class="prod-sub" style="margin:0 0 10px">Sakinler bu grupları kurumunun onayıyla açmak istiyor. Onaylarsan grup kurumun çatısı altında, davetli olarak açılır; başvuran sakin grubun yöneticisi olur.</p>' +
          r.inbox.map(function (x) {
            return '<div class="team-req-row"><div><b>' + esc(x.name) + '</b> <span class="prod-badge">' + esc(KIND[x.kind] || x.kind) + '</span>' +
              '<small>' + esc(x.requester || 'Sakin') + (x.requester_no ? ' · ' + esc(x.requester_no) : '') + (x.hood_name ? ' · ' + esc(x.hood_name) : '') + '</small>' +
              (x.description ? '<p>' + esc(x.description) + '</p>' : '') + '</div>' +
              '<div class="team-actions"><button type="button" class="prod-btn sm" data-team-req="approve:' + esc(x.id) + '">Onayla</button>' +
              '<button type="button" class="prod-btn sm ghost" data-team-req="reject:' + esc(x.id) + '">Onaylama</button></div></div>';
          }).join('') + '</section>';
      }
      if (r.mine && r.mine.length) {
        var ST = { pending: ['Kurum onayı bekleniyor', 'wait'], approved: ['Onaylandı', 'done'], rejected: ['Onaylanmadı', 'off'], cancelled: ['Geri çekildi', 'off'] };
        return '<section class="prod-card team-req"><h2>Grup başvurularım</h2>' + r.mine.map(function (x) {
          return '<div class="team-req-row"><div><b>' + esc(x.name) + '</b> ' + pill(ST[x.status] || ['', 'off']) +
            '<small>' + esc(KIND[x.kind] || '') + ' · ' + esc(x.institution_name || '') + '</small>' + (x.note ? '<p>Kurumun notu: ' + esc(x.note) + '</p>' : '') + '</div>' +
            '<div class="team-actions">' + (x.status === 'pending' ? '<button type="button" class="prod-btn sm ghost" data-team-req="cancel:' + esc(x.id) + '">Geri çek</button>' : '') +
            (x.status === 'approved' && x.group_id ? '<button type="button" class="prod-btn sm" data-group-open="' + esc(x.group_id) + '">Gruba gir</button>' : '') + '</div></div>';
        }).join('') + '</section>';
      }
      return '';
    }

    /* ---------------- panel ---------------- */
    async function load(gid, quiet) {
      var t = state.team;
      if (!quiet) { t.gid = gid; t.data = null; t.loading = true; t.error = ''; }
      try { t.data = await rpc('team_overview', { p_group_id: gid }); t.error = ''; }
      catch (e) { t.error = e.message || 'Ekip paneli yüklenemedi.'; }
      t.loading = false;
      if (state.view === 'groupDetail') ctx.renderApp();
    }
    function panel(group) {
      if (!group || !isTeamKind(group.kind)) return '';
      var t = state.team;
      if (t.gid !== group.id) { t.gid = group.id; t.data = null; t.loading = true; t.open = ''; load(group.id); }
      var head = '<p class="prod-eyebrow" style="margin:0 0 4px">Ekip paneli</p><h2 style="margin:0 0 4px">' + esc(KIND[group.kind]) + '</h2><p class="prod-sub" style="margin:0 0 12px">' + esc(KIND_DESC[group.kind]) + '</p>';
      if (t.loading && !t.data) return '<section class="prod-card team-panel">' + head + '<div class="prod-empty">Yükleniyor…</div></section>';
      if (t.error) return '<section class="prod-card team-panel">' + head + '<p class="prod-error">' + esc(t.error) + '</p></section>';
      var d = t.data || {};
      var body = group.kind === 'gonullu' ? volHtml(d) : group.kind === 'yardim' ? helpHtml(d) : afetHtml(d);
      return '<section class="prod-card team-panel" data-team-gid="' + esc(group.id) + '">' + head + body + '</section>';
    }
    function toggle(key, label) {
      var open = state.team.open === key;
      return '<button type="button" class="prod-btn sm' + (open ? ' ghost' : '') + '" data-team-toggle="' + key + '">' + (open ? 'Vazgeç' : label) + '</button>';
    }

    /* Mahalle gönüllüleri */
    function volHtml(d) {
      var mgr = d.can_manage;
      var out = '<div class="team-stat"><b>' + (Number(d.my_hours) || 0) + '</b><span>saat gönüllülük yaptın</span></div>';
      out += '<div class="team-sub-h"><h3>Görevler</h3>' + (mgr ? toggle('task', '+ Görev ekle') : '') + '</div>';
      if (mgr && state.team.open === 'task') {
        out += '<form class="team-form" data-team-form="task">' +
          field('Görev', '<input class="prod-input" name="title" maxlength="140" required placeholder="Örn. Cumartesi sahil temizliği">') +
          '<div class="team-grid">' + field('Tarih ve saat', '<input class="prod-input" type="datetime-local" name="starts">') +
          field('Yer', '<input class="prod-input" name="place" maxlength="140" placeholder="Örn. İskele önü">') +
          field('Kontenjan', '<input class="prod-input" type="number" name="cap" min="1" max="500" placeholder="Sınırsız">') + '</div>' +
          field('Açıklama <small>isteğe bağlı</small>', '<textarea class="prod-textarea" name="desc" rows="2" maxlength="1000"></textarea>') +
          '<button class="prod-btn" type="submit">Görevi yayınla</button></form>';
      }
      var tasks = d.tasks || [];
      out += tasks.length ? tasks.map(function (x) {
        var meta = [when(x.starts_at), x.place].filter(Boolean).map(esc).join(' · ');
        var count = x.signed + (x.capacity ? ' / ' + x.capacity : '') + ' gönüllü';
        var act = '';
        if (x.status === 'open' && !x.mine) act += '<button type="button" class="prod-btn sm" data-team="vol-join:' + esc(x.id) + '">Ben varım</button>';
        if (x.mine && (x.status === 'open' || x.status === 'closed')) act += '<button type="button" class="prod-btn sm ghost" data-team="vol-leave:' + esc(x.id) + '">Vazgeç</button>';
        if (mgr && x.status !== 'done' && x.status !== 'cancelled') {
          act += (x.status === 'open' ? '<button type="button" class="prod-linkbtn" data-team="vol-st:' + esc(x.id) + ':closed">Katılımı kapat</button>' : '<button type="button" class="prod-linkbtn" data-team="vol-st:' + esc(x.id) + ':open">Katılımı aç</button>') +
            '<button type="button" class="prod-linkbtn" data-team="vol-st:' + esc(x.id) + ':done">Tamamlandı</button>' +
            '<button type="button" class="prod-linkbtn site-danger-link" data-team="vol-st:' + esc(x.id) + ':cancelled">İptal</button>';
        }
        var people = mgr && x.people && x.people.length ? '<div class="team-people">' + x.people.map(function (p) {
          return '<div class="team-person"><span>' + esc(p.name) + '</span>' + (x.status === 'done'
            ? '<label class="team-hours"><input class="prod-input" type="number" min="0" max="48" step="0.5" value="' + (p.hours == null ? '' : esc(p.hours)) + '" data-team-hours="' + esc(x.id) + ':' + esc(p.id) + '" aria-label="Saat"><small>saat</small></label>' : '') + '</div>';
        }).join('') + (x.status === 'done' ? '<p class="team-hint">Saati yazıp alandan çıkınca kaydedilir.</p>' : '') + '</div>' : '';
        return '<article class="team-item"><div class="team-item-top"><b>' + esc(x.title) + '</b>' + pill(TASK_ST[x.status] || ['', 'off']) + '</div>' +
          (meta ? '<small class="team-meta">' + meta + '</small>' : '') + '<small class="team-meta">' + esc(count) + (x.mine ? ' · sen de varsın' : '') + '</small>' +
          (x.description ? '<p>' + esc(x.description) + '</p>' : '') + people + (act ? '<div class="team-actions">' + act + '</div>' : '') + '</article>';
      }).join('') : '<div class="prod-empty">' + (mgr ? 'Henüz görev yok. İlk görevi ekleyerek gönüllüleri çağır.' : 'Henüz açık görev yok. Yeni görev açılınca bildirim alırsın.') + '</div>';

      out += '<div class="team-sub-h"><h3>Becerilerin</h3></div>' +
        '<form class="team-form team-inline" data-team-form="skill"><input class="prod-input" name="skills" maxlength="300" value="' + esc(d.my_skills || '') + '" placeholder="Örn. ehliyetim var, ilk yardım biliyorum, hafta sonu uygunum">' +
        '<button class="prod-btn sm" type="submit">Kaydet</button></form><p class="team-hint">Yalnızca grup yöneticileri görür; görev dağıtırken kullanılır.</p>';
      if (mgr) {
        if (d.skills && d.skills.length) out += '<div class="team-sub-h"><h3>Ekibin becerileri</h3></div><div class="team-list">' + d.skills.map(function (s) { return '<div class="team-row"><b>' + esc(s.name) + '</b><span>' + esc(s.skills) + '</span></div>'; }).join('') + '</div>';
        if (d.hours && d.hours.length) out += '<div class="team-sub-h"><h3>Gönüllü saatleri</h3></div><div class="team-list">' + d.hours.map(function (h) { return '<div class="team-row"><b>' + esc(h.name) + '</b><span>' + Number(h.hours) + ' saat · ' + Number(h.tasks) + ' görev</span></div>'; }).join('') + '</div>';
      }
      return out;
    }

    /* Yaşlılara yardım ekibi */
    function helpHtml(d) {
      var mgr = d.can_manage;
      var out = '<p class="team-warn">' + icon('lock', 13) + ' Açık adres, tam ad ve sağlık bilgisi yazma. Kayıtta yalnızca sokak veya bölge tutulur; ayrıntı notunu yalnızca üstlenen gönüllü ve grup yöneticileri görür.</p>';
      out += '<div class="team-sub-h"><h3>İhtiyaçlar</h3>' + (mgr ? toggle('help', '+ İhtiyaç ekle') : '') + '</div>';
      if (mgr && state.team.open === 'help') {
        out += '<form class="team-form" data-team-form="help"><div class="team-grid">' +
          field('Tür', '<select class="prod-select" name="cat">' + Object.keys(HELP_CAT).map(function (k) { return '<option value="' + k + '">' + esc(HELP_CAT[k]) + '</option>'; }).join('') + '</select>') +
          field('Sokak veya bölge', '<input class="prod-input" name="street" maxlength="120" required placeholder="Örn. Gül Sokak civarı">') + '</div>' +
          field('Ayrıntı <small>isteğe bağlı</small>', '<textarea class="prod-textarea" name="detail" rows="2" maxlength="500" placeholder="Örn. Pazartesi sabah ekmek ve süt. Kapı numarasını gönüllüye telefonla ilet."></textarea>') +
          '<button class="prod-btn" type="submit">Kaydı aç</button></form>';
      }
      var reqs = d.requests || [];
      out += reqs.length ? reqs.map(function (x) {
        var act = '';
        if (x.status === 'acik') act += '<button type="button" class="prod-btn sm" data-team="help:' + esc(x.id) + ':take">Üstlen</button>';
        if (x.status === 'ustlenildi' && (x.mine || mgr)) act += '<button type="button" class="prod-btn sm" data-team="help:' + esc(x.id) + ':done">Yapıldı</button><button type="button" class="prod-linkbtn" data-team="help:' + esc(x.id) + ':release">Bırak</button>';
        if (mgr && x.status === 'yapildi') act += '<button type="button" class="prod-btn sm" data-team="help:' + esc(x.id) + ':approve">Onayla</button>';
        if (mgr && (x.status === 'acik' || x.status === 'ustlenildi')) act += '<button type="button" class="prod-linkbtn site-danger-link" data-team="help:' + esc(x.id) + ':cancel">İptal</button>';
        return '<article class="team-item"><div class="team-item-top"><b>' + esc(HELP_CAT[x.category] || x.category) + ' · ' + esc(x.street) + '</b>' + pill(HELP_ST[x.status] || ['', 'off']) + '</div>' +
          '<small class="team-meta">' + [when(x.created_at), x.assigned_name ? 'Gönüllü: ' + x.assigned_name : ''].filter(Boolean).map(esc).join(' · ') + '</small>' +
          (x.detail ? '<p class="team-private">' + esc(x.detail) + '</p>' : '') + (act ? '<div class="team-actions">' + act + '</div>' : '') + '</article>';
      }).join('') : '<div class="prod-empty">Şu an açık ihtiyaç yok.</div>';

      out += '<div class="team-sub-h"><h3>Düzenli ziyaretler</h3>' + (mgr ? toggle('visit', '+ Ziyaret planla') : '') + '</div>';
      if (mgr && state.team.open === 'visit') {
        out += '<form class="team-form" data-team-form="visit">' + field('Başlık', '<input class="prod-input" name="title" maxlength="120" required placeholder="Örn. Haftalık hal hatır ziyareti">') +
          '<div class="team-grid">' + field('Gün', '<select class="prod-select" name="wd">' + DAYS.slice(1).map(function (n, i) { return '<option value="' + (i + 1) + '">' + n + '</option>'; }).join('') + '</select>') +
          field('Saat', '<input class="prod-input" type="time" name="time">') + field('Sokak veya bölge', '<input class="prod-input" name="street" maxlength="120">') + '</div>' +
          field('Gönüllü', '<select class="prod-select" name="who">' + memberOptions(d, 'Sonra atanacak') + '</select>') +
          field('Not <small>yalnızca atanan gönüllü ve yöneticiler görür</small>', '<input class="prod-input" name="note" maxlength="300">') +
          '<button class="prod-btn" type="submit">Planı kaydet</button></form>';
      }
      var v = d.visits || [];
      out += v.length ? '<div class="team-list">' + v.map(function (x) {
        return '<div class="team-row"><b>' + esc(DAYS[x.weekday] || '') + (x.at_time ? ' ' + esc(x.at_time) : '') + '</b><span>' + esc(x.title) + (x.street ? ' · ' + esc(x.street) : '') +
          (x.assigned_name ? ' · ' + esc(x.assigned_name) : ' · gönüllü bekleniyor') + (x.note ? '<br><i>' + esc(x.note) + '</i>' : '') + '</span>' +
          (mgr ? '<button type="button" class="prod-linkbtn site-danger-link" data-team="visit-del:' + esc(x.id) + '">Sil</button>' : '') + '</div>';
      }).join('') + '</div>' : '<div class="prod-empty">Düzenli ziyaret planı yok.</div>';
      return out;
    }

    /* Afet ve deprem toplanma ekibi */
    function afetHtml(d) {
      var mgr = d.can_manage, c = d.check, out = '';
      // Yoklama
      out += '<div class="team-check' + (c && !c.closed ? ' live' : '') + '">';
      if (c && !c.closed) {
        var waiting = Math.max(0, (Number(c.total) || 0) - (Number(c.safe) || 0) - (Number(c.help) || 0));
        out += '<div class="team-item-top"><b>' + esc(c.title) + '</b><small>' + esc(when(c.created_at)) + '</small></div>' +
          '<div class="team-check-counts"><span class="ok"><b>' + Number(c.safe) + '</b> güvende</span><span class="help"><b>' + Number(c.help) + '</b> yardım istiyor</span><span><b>' + waiting + '</b> yanıt bekleniyor</span></div>' +
          '<div class="team-actions"><button type="button" class="prod-btn sm' + (c.mine === 'guvende' ? '' : ' ghost') + '" data-team="afet-ans:' + esc(c.id) + ':guvende">Güvendeyim</button>' +
          '<button type="button" class="prod-btn sm team-help-btn' + (c.mine === 'yardim' ? ' on' : '') + '" data-team="afet-ans:' + esc(c.id) + ':yardim">Yardım lazım</button>' +
          (c.mine ? '<small class="team-meta">Yanıtın kaydedildi; değiştirebilirsin.</small>' : '') + '</div>';
        if (mgr) {
          var ans = c.answers || [];
          out += (ans.length ? '<div class="team-list">' + ans.map(function (a) {
            return '<div class="team-row' + (a.status === 'yardim' ? ' team-row--help' : '') + '"><b>' + esc(a.name) + '</b><span>' + (a.status === 'yardim' ? 'Yardım lazım' : 'Güvende') + (a.note ? ' · ' + esc(a.note) : '') + '</span></div>';
          }).join('') + '</div>' : '') +
            (c.waiting && c.waiting.length ? '<p class="team-hint">Yanıt vermeyenler: ' + c.waiting.map(esc).join(', ') + '</p>' : '') +
            '<button type="button" class="prod-linkbtn" data-team="afet-close:' + esc(c.id) + '">Yoklamayı kapat</button>';
        }
      } else {
        out += '<b>Güvendeyim yoklaması</b><p class="team-hint">' + (c ? 'Son yoklama ' + esc(when(c.created_at)) + ' tarihinde yapıldı: ' + Number(c.safe) + ' güvende, ' + Number(c.help) + ' yardım istedi.' : 'Henüz yoklama yapılmadı.') +
          ' Yoklama başlatılınca tüm üyelere bildirim gider.</p>';
      }
      if (mgr) {
        out += state.team.open === 'check'
          ? '<form class="team-form team-inline" data-team-form="check"><input class="prod-input" name="title" maxlength="120" placeholder="Örn. Deprem sonrası yoklama"><button class="prod-btn sm" type="submit">Yoklamayı başlat</button><button class="prod-btn sm ghost" type="button" data-team-toggle="check">Vazgeç</button></form>'
          : '<button type="button" class="prod-btn sm" data-team-toggle="check">' + icon('bell', 14) + ' Yeni yoklama başlat</button>';
      }
      out += '</div>';

      // Toplanma alanı
      var a = d.area || {};
      out += '<div class="team-sub-h"><h3>Toplanma alanı</h3>' + (mgr ? toggle('area', a.name ? 'Düzenle' : '+ Ekle') : '') + '</div>';
      if (mgr && state.team.open === 'area') {
        out += '<form class="team-form" data-team-form="area">' + field('Alan adı', '<input class="prod-input" name="name" maxlength="140" value="' + esc(a.name || '') + '" placeholder="Örn. Sahil parkı toplanma alanı">') +
          field('Harita bağlantısı', '<input class="prod-input" name="url" maxlength="500" value="' + esc(a.map_url || '') + '" placeholder="https://maps.google.com/…">', 'AFAD veya harita uygulamasından aldığın https:// bağlantısı.') +
          field('Not', '<textarea class="prod-textarea" name="note" rows="2" maxlength="500">' + esc(a.note || '') + '</textarea>') + '<button class="prod-btn" type="submit">Kaydet</button></form>';
      } else {
        out += a.name || a.note ? '<div class="team-item"><b>' + esc(a.name || 'Toplanma alanı') + '</b>' + (a.note ? '<p>' + esc(a.note) + '</p>' : '') +
          (a.map_url && safeUrl(a.map_url) ? '<a class="prod-btn sm ghost" href="' + esc(safeUrl(a.map_url)) + '" target="_blank" rel="noopener nofollow">' + icon('pin', 14) + ' Haritada aç</a>' : '') + '</div>'
          : '<div class="prod-empty">Toplanma alanı henüz eklenmedi.</div>';
      }

      // Roller
      out += '<div class="team-sub-h"><h3>Ekip rolleri</h3></div>';
      var roles = d.roles || [];
      out += roles.length ? '<div class="team-list">' + roles.map(function (r) {
        return '<div class="team-row"><b>' + esc(ROLES[r.role] || r.role) + '</b><span>' + esc(r.name) + '</span>' + (mgr ? '<button type="button" class="prod-linkbtn" data-team="role-del:' + esc(r.id) + '">Kaldır</button>' : '') + '</div>';
      }).join('') + '</div>' : '<div class="prod-empty">Henüz rol atanmadı.</div>';
      if (mgr) {
        out += '<form class="team-form team-inline" data-team-form="role"><select class="prod-select" name="who" required>' + memberOptions(d, 'Üye seç') + '</select>' +
          '<select class="prod-select" name="role">' + Object.keys(ROLES).map(function (k) { return '<option value="' + k + '">' + esc(ROLES[k]) + '</option>'; }).join('') + '</select>' +
          '<button class="prod-btn sm" type="submit">Ata</button></form>';
      }

      // Malzeme
      var s = d.supplies || [];
      out += '<div class="team-sub-h"><h3>Malzeme listesi</h3>' + (mgr ? toggle('supply', '+ Malzeme ekle') : '') + '</div>';
      if (mgr && state.team.open === 'supply') {
        out += '<form class="team-form" data-team-form="supply"><div class="team-grid">' + field('Malzeme', '<input class="prod-input" name="item" maxlength="100" required placeholder="Örn. Çadır">') +
          field('Adet', '<input class="prod-input" type="number" name="qty" min="0" value="1">') + field('Nerede', '<input class="prod-input" name="loc" maxlength="120" placeholder="Örn. Muhtarlık deposu">') + '</div>' +
          '<button class="prod-btn" type="submit">Ekle</button></form>';
      }
      out += s.length ? '<div class="team-list">' + s.map(function (x) {
        return '<div class="team-row"><b>' + esc(x.item) + ' · ' + Number(x.qty) + '</b><span>' + esc(x.location || '') + '</span>' + (mgr ? '<button type="button" class="prod-linkbtn site-danger-link" data-team="afet-del:supply:' + esc(x.id) + '">Sil</button>' : '') + '</div>';
      }).join('') + '</div>' : '<div class="prod-empty">Malzeme kaydı yok.</div>';

      // Tatbikat
      var dr = d.drills || [];
      out += '<div class="team-sub-h"><h3>Tatbikatlar</h3>' + (mgr ? toggle('drill', '+ Tatbikat kaydı') : '') + '</div>';
      if (mgr && state.team.open === 'drill') {
        out += '<form class="team-form" data-team-form="drill"><div class="team-grid">' + field('Tarih', '<input class="prod-input" type="date" name="date" required>') +
          field('Katılımcı', '<input class="prod-input" type="number" name="n" min="0">') + '</div>' + field('Not', '<input class="prod-input" name="note" maxlength="500">') +
          '<button class="prod-btn" type="submit">Kaydet</button></form>';
      }
      out += dr.length ? '<div class="team-list">' + dr.map(function (x) {
        return '<div class="team-row"><b>' + esc(day(x.date)) + '</b><span>' + (x.participants != null ? Number(x.participants) + ' katılımcı' : '') + (x.note ? ' · ' + esc(x.note) : '') + '</span>' +
          (mgr ? '<button type="button" class="prod-linkbtn site-danger-link" data-team="afet-del:drill:' + esc(x.id) + '">Sil</button>' : '') + '</div>';
      }).join('') + '</div>' : '<div class="prod-empty">Tatbikat kaydı yok.</div>';
      return out;
    }

    /* ---------------- olaylar ---------------- */
    async function run(fn, ok) {
      try { await fn(); if (ok) toast(ok); state.team.open = ''; await load(state.team.gid, true); }
      catch (e) { toast(e.message || 'İşlem tamamlanamadı.'); }
    }
    document.addEventListener('click', async function (e) {
      var tg = e.target.closest && e.target.closest('[data-team-toggle]');
      if (tg) { e.preventDefault(); state.team.open = state.team.open === tg.dataset.teamToggle ? '' : tg.dataset.teamToggle; ctx.renderApp(); return; }
      var rq = e.target.closest && e.target.closest('[data-team-req]');
      if (rq) {
        e.preventDefault();
        var p = rq.dataset.teamReq.split(':');
        try {
          if (p[0] === 'cancel') { await rpc('group_request_cancel', { p_id: p[1] }); toast('Başvuru geri çekildi.'); }
          else if (p[0] === 'approve') { await rpc('group_request_decide', { p_id: p[1], p_approve: true, p_note: null }); toast('Grup açıldı; başvuran sakin bilgilendirildi.'); if (ctx.loadGroups) await ctx.loadGroups(); }
          else if (p[0] === 'reject') {
            var note = await ctx.sitePrompt({ title: 'Başvuruyu onaylama', text: 'İstersen sakine kısa bir not yaz.', rows: 2, maxLength: 300, placeholder: 'Örn. Bu bölgede zaten bir gönüllü ekibimiz var.' });
            if (note === null || note === undefined) return;
            await rpc('group_request_decide', { p_id: p[1], p_approve: false, p_note: String(note || '') }); toast('Başvuru onaylanmadı; sakin bilgilendirildi.');
          }
          state.teamReq.key = ''; ctx.renderApp();
        } catch (err) { toast(err.message || 'İşlem tamamlanamadı.'); }
        return;
      }
      var b = e.target.closest && e.target.closest('[data-team]');
      if (!b) return;
      e.preventDefault();
      var a = b.dataset.team.split(':'), gid = state.team.gid;
      if (a[0] === 'vol-join') return run(function () { return rpc('team_vol_signup', { p_task_id: a[1], p_join: true }); }, 'Göreve katıldın.');
      if (a[0] === 'vol-leave') return run(function () { return rpc('team_vol_signup', { p_task_id: a[1], p_join: false }); }, 'Görevden ayrıldın.');
      if (a[0] === 'vol-st') {
        if (a[2] === 'cancelled' && !(await ctx.siteConfirm({ title: 'Görev iptal edilsin mi?', text: 'Katılan gönüllüler görevin iptal edildiğini görür.', confirmLabel: 'İptal et', cancelLabel: 'Vazgeç', danger: true }))) return;
        return run(function () { return rpc('team_vol_task_status', { p_task_id: a[1], p_status: a[2] }); });
      }
      if (a[0] === 'help') {
        if (a[2] === 'cancel' && !(await ctx.siteConfirm({ title: 'Kayıt iptal edilsin mi?', text: 'İhtiyaç kaydı kapatılır.', confirmLabel: 'İptal et', cancelLabel: 'Vazgeç', danger: true }))) return;
        var MSG = { take: 'Üstlendin. Ayrıntı notunu artık görebilirsin.', done: 'Yöneticiye onay için iletildi.', release: 'Kayıt tekrar açıldı.', approve: 'Onaylandı.', cancel: 'Kayıt iptal edildi.' };
        return run(function () { return rpc('team_help_action', { p_id: a[1], p_action: a[2] }); }, MSG[a[2]]);
      }
      if (a[0] === 'visit-del') return run(function () { return rpc('team_visit_remove', { p_id: a[1] }); }, 'Ziyaret planı silindi.');
      if (a[0] === 'afet-ans') {
        var note2 = null;
        if (a[2] === 'yardim') {
          note2 = await ctx.sitePrompt({ title: 'Yardım lazım', text: 'Kısaca durumunu ve nerede olduğunu yaz. Acil durumda 112’yi ara.', rows: 2, maxLength: 300, placeholder: 'Örn. Ayağım yaralı, Gül Sokak başındayım.' });
          if (note2 === null || note2 === undefined) return;
        }
        return run(function () { return rpc('team_afet_answer', { p_check_id: a[1], p_status: a[2], p_note: note2 || null }); }, a[2] === 'yardim' ? 'Yardım isteğin ekip yöneticilerine iletildi. Acil durumda 112’yi ara.' : 'Güvende olduğun bildirildi.');
      }
      if (a[0] === 'afet-close') return run(function () { return rpc('team_afet_check_close', { p_id: a[1] }); }, 'Yoklama kapatıldı.');
      if (a[0] === 'role-del') return run(function () { return rpc('team_afet_role_set', { p_group_id: gid, p_profile_id: a[1], p_role: '' }); });
      if (a[0] === 'afet-del') return run(function () { return rpc('team_afet_remove', { p_kind: a[1], p_id: a[2] }); });
    });
    document.addEventListener('change', function (e) {
      var h = e.target && e.target.dataset && e.target.dataset.teamHours;
      if (!h) return;
      var p = h.split(':');
      var v = e.target.value === '' ? null : Number(e.target.value);
      rpc('team_vol_hours', { p_task_id: p[0], p_profile_id: p[1], p_hours: v }).then(function () { toast('Saat kaydedildi.'); load(state.team.gid, true); })
        .catch(function (err) { toast(err.message || 'Saat kaydedilemedi.'); });
    });
    document.addEventListener('submit', function (e) {
      var f = e.target && e.target.dataset && e.target.dataset.teamForm;
      if (!f) return;
      e.preventDefault();
      var F = e.target.elements, gid = state.team.gid;
      function val(n) { return F[n] ? String(F[n].value || '').trim() : ''; }
      if (f === 'task') return run(function () {
        return rpc('team_vol_task_save', { p_group_id: gid, p_title: val('title'), p_description: val('desc') || null, p_starts_at: val('starts') ? new Date(val('starts')).toISOString() : null, p_place: val('place') || null, p_capacity: val('cap') ? Number(val('cap')) : null });
      }, 'Görev yayınlandı; grup üyelerine bildirim gitti.');
      if (f === 'skill') return run(function () { return rpc('team_vol_skill', { p_group_id: gid, p_skills: val('skills') }); }, 'Becerilerin kaydedildi.');
      if (f === 'help') return run(function () { return rpc('team_help_add', { p_group_id: gid, p_category: val('cat'), p_street: val('street'), p_detail: val('detail') || null }); }, 'İhtiyaç kaydı açıldı; gönüllülere bildirim gitti.');
      if (f === 'visit') return run(function () { return rpc('team_visit_save', { p_group_id: gid, p_title: val('title'), p_weekday: Number(val('wd')), p_time: val('time') || null, p_street: val('street') || null, p_assigned_to: val('who') || null, p_note: val('note') || null }); }, 'Ziyaret planlandı.');
      if (f === 'check') return run(function () { return rpc('team_afet_check_start', { p_group_id: gid, p_title: val('title') || null }); }, 'Yoklama başladı; tüm üyelere bildirim gitti.');
      if (f === 'area') return run(function () { return rpc('team_afet_area_save', { p_group_id: gid, p_name: val('name'), p_map_url: val('url'), p_note: val('note') }); }, 'Toplanma alanı kaydedildi.');
      if (f === 'role') return run(function () { return rpc('team_afet_role_set', { p_group_id: gid, p_profile_id: val('who'), p_role: val('role') }); }, 'Rol atandı.');
      if (f === 'supply') return run(function () { return rpc('team_afet_supply_save', { p_group_id: gid, p_id: null, p_item: val('item'), p_qty: Number(val('qty') || 1), p_location: val('loc') || null, p_note: null }); }, 'Malzeme eklendi.');
      if (f === 'drill') return run(function () { return rpc('team_afet_drill_add', { p_group_id: gid, p_date: val('date'), p_participants: val('n') ? Number(val('n')) : null, p_note: val('note') || null }); }, 'Tatbikat kaydedildi.');
    });

    return {
      isTeamKind: isTeamKind, kindLabel: function (k) { return KIND[k] || ''; }, kindOptions: kindOptions, instSelectHtml: instSelectHtml,
      afterFormRender: afterFormRender, submitRequest: submitRequest, requestsSection: requestsSection, panel: panel,
      reset: function () { state.teamReq.key = ''; state.team.gid = null; }
    };
  };
})();
