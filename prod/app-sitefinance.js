(function () {
  'use strict';
  // Site mali işler modülü: çoklu malik/kiracı, kapsamlı borç, maliyet kalıpları,
  // IBAN hesapları, ödemeler, itirazlar, 30 gün geri alma ve denetim kaydı.
  window.MHMods = window.MHMods || {};
  window.MHMods.sitefinance = function (ctx) {
    var esc = ctx.esc, api = ctx.api, toast = ctx.toast, state = ctx.state, renderApp = ctx.renderApp;
    var siteMoney = ctx.siteMoney || function (n) { return (Number(n) || 0).toFixed(2) + ' ₺'; };
    var siteDate = ctx.siteDate || function (s) { return String(s || '').slice(0, 10); };
    var siteConfirm = ctx.siteConfirm;

    function D(sp) {
      if (!sp.fin) sp.fin = { tab: 'ozet', loading: false, loaded: false, error: '', data: {} };
      return sp.fin;
    }

    function quickOpt(type) {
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
          var label = get('label') || 'Aidat', holder = get('holder'), iban = get('iban').replace(/\s+/g, '').toUpperCase();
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
      return api('/rest/v1/rpc/' + name, { method: 'POST', body: JSON.stringify(payload || {}) });
    }

    function activeMembers() {
      return (state.groups && state.groups.members ? state.groups.members : []).filter(function (m) { return m.status === 'active'; });
    }

    function memberOptions(selected) {
      return activeMembers().map(function (m) {
        return '<option value="' + esc(m.profile_id) + '"' + (selected === m.profile_id ? ' selected' : '') + '>' +
          esc(m.display_name || 'Üye') + (m.user_no ? ' · ' + esc(m.user_no) : '') + '</option>';
      }).join('');
    }

    function unitRows(f) {
      var map = {};
      (f.people || []).forEach(function (r) {
        if (!map[r.unit_id]) map[r.unit_id] = { unit_id: r.unit_id, building_id: r.building_id, building_name: r.building_name, unit_no: r.unit_no, floor: r.floor, people: [] };
        if (r.person_id) map[r.unit_id].people.push(r);
      });
      return Object.keys(map).map(function (k) { return map[k]; });
    }

    function buildings(f) {
      var m = {};
      unitRows(f).forEach(function (u) { m[u.building_id] = u.building_name; });
      return Object.keys(m).map(function (id) { return { id: id, name: m[id] }; });
    }

    function monthValue(period) { return String(period || '').slice(0, 7); }
    function monthPeriod(v) { return v ? v + '-01' : ''; }
    function roleLabel(r) { return r === 'malik' ? 'Malik' : r === 'kiraci' ? 'Kiracı' : 'Oturan'; }
    function statusLabel(s) {
      return ({ open: 'Açık', partial: 'Kısmi ödendi', paid: 'Ödendi', waived: 'Muaf', cancelled: 'İptal', disputed: 'İtirazlı', pending: 'Bekliyor', confirmed: 'Onaylandı', rejected: 'Reddedildi' })[s] || s || '';
    }
    function statusTone(s) { return s === 'paid' ? 'ok' : s === 'disputed' || s === 'pending' ? 'warn' : s === 'cancelled' || s === 'rejected' ? 'bad' : ''; }
    function money(n) { return siteMoney(n); }
    function date(v) { return v ? siteDate(String(v).slice(0, 10)) : ''; }

    async function load(sp) {
      if (!sp || !sp.groupId) return;
      var f = D(sp);
      f.loading = true; f.error = '';
      var gid = sp.groupId;
      var manager = !!sp.canManage;
      async function optional(fn, fallback) { try { return await fn(); } catch (e) { return fallback; } }
      var calls = [
        rpc('site_fin_summary', { p_group_id: gid }),
        rpc('site_fin_people', { p_group_id: gid }),
        rpc('site_fin_charges', { p_group_id: gid }),
        rpc('site_fin_accounts', { p_group_id: gid }),
        rpc('site_fin_categories', { p_group_id: gid }),
        rpc('site_fin_templates', { p_group_id: gid }),
        rpc('site_fin_payments', { p_group_id: gid }),
        rpc('site_fin_disputes', { p_group_id: gid })
      ];
      try {
        var r = await Promise.all(calls);
        f.summary = r[0] || [];
        f.people = r[1] || [];
        f.charges = r[2] || [];
        f.accounts = r[3] || [];
        f.categories = r[4] || [];
        f.templates = r[5] || [];
        f.payments = r[6] || [];
        f.disputes = r[7] || [];
        var mx = manager ? await Promise.all([
          optional(function () { return rpc('site_fin_removed_members', { p_group_id: gid }); }, []),
          optional(function () { return rpc('site_fin_outbox_list', { p_group_id: gid }); }, []),
          optional(function () { return rpc('site_fin_audit_list', { p_group_id: gid }); }, []),
          optional(function () { return rpc('site_fin_views', { p_group_id: gid }); }, [])
        ]) : [[], [], [], []];
        f.removed = mx[0]; f.outbox = mx[1]; f.audit = mx[2]; f.views = mx[3];
        f.loaded = true;
      } catch (e) {
        f.error = e.message || 'Mali işler verileri yüklenemedi.';
      } finally {
        f.loading = false;
      }
    }

    async function refresh(sp) {
      await load(sp);
      renderApp();
    }

    function tabs(sp) {
      if (sp.finEmbedded) return '';
      var manager = !!sp.canManage;
      var f = D(sp);
      var list = [
        ['ozet', 'Özet', 'chart'],
        ['daireler', 'Daire sakinleri', 'home'],
        ['borclar', 'Borçlar', 'wallet'],
        ['kalip', 'Maliyet kalıpları', 'repeat'],
        ['hesaplar', 'Ödeme hesapları', 'card'],
        ['odemeler', 'Ödemeler ve itirazlar', 'check'],
        ['gecmis', 'İşlem geçmişi', 'clock']
      ];
      if (!manager) list = list.filter(function (x) { return x[0] !== 'kalip' && x[0] !== 'gecmis'; });
      return '<div class="fin-subnav" role="tablist">' + list.map(function (t) {
        return '<button type="button" class="fin-subtab' + (f.tab === t[0] ? ' on' : '') + '" data-fin-tab="' + t[0] + '">' + esc(t[1]) + '</button>';
      }).join('') + '</div>';
    }

    function statCard(label, value, sub, tone) {
      return '<div class="fin-stat ' + (tone || '') + '"><span>' + esc(label) + '</span><b>' + esc(String(value)) + '</b><small>' + esc(sub || '') + '</small></div>';
    }

    function renderSummary(sp) {
      var f = D(sp), s = (f.summary && f.summary[0]) || {}, m = !!sp.canManage;
      var outbox = (f.outbox || []).length;
      var removed = (f.removed || []).length;
      var html = '<div class="fin-stats">' +
        statCard('Daire', Number(s.total_units || 0), 'Kayıtlı daire') +
        statCard('Sakin', Number(s.total_people || 0), 'Aktif daire ilişkisi') +
        statCard('Açık borç', money(s.open_charge_total || 0), (Number(s.open_charge_count || 0)) + ' kayıt', Number(s.open_charge_total || 0) > 0 ? 'warn' : 'ok') +
        statCard('Gecikmiş', money(s.overdue_charge_total || 0), 'Vadesi geçen açık borç', Number(s.overdue_charge_total || 0) > 0 ? 'bad' : 'ok') +
        (m ? statCard('Bekleyen ödeme', Number(s.pending_payment_count || 0), 'Onay bekleyen bildirim', Number(s.pending_payment_count || 0) > 0 ? 'warn' : '') : '') +
        '</div>';
      html += '<section class="prod-card fin-card"><div class="fin-card-head"><div><h2>Nasıl çalışır?</h2><p class="prod-sub">Tüm malikler finansal yetkilidir. Borçlar daireye bağlanır; kiracıya ait borçta malike push gönderilmez.</p></div></div>' +
        '<div class="fin-note-list">' +
        '<div><b>1 saat gecikmeli bildirim</b><span>Borç eklendiğinde uygulamada anında görünür; push 1 saat sonra gider.</span></div>' +
        '<div><b>Daire kapsamı</b><span>Bir borç tüm siteye, tek binaya veya seçili dairelere dağıtılabilir.</span></div>' +
        '<div><b>Kuruş farkı</b><span>Dağıtımda kalan kuruşlar en büyük kalan yöntemiyle dönüşümlü dağıtılır; son daireye yüklenmez.</span></div>' +
        '<div><b>30 gün geri alma</b><span>Gruptan çıkarılan kişinin üyeliği 30 gün içinde geri alınabilir; daire ilişkisi ayrıca kurulur.</span></div>' +
        '</div></section>';
      if (m && (outbox || removed)) {
        html += '<div class="fin-two-col">';
        if (outbox) {
          html += '<section class="prod-card fin-card"><div class="fin-card-head"><div><h2>Bekleyen bildirimler</h2><p class="prod-sub">1 saat sonra gönderilecek ' + outbox + ' toplu bildirim var.</p></div><button class="prod-btn sm" type="button" data-fin-outbox-send>Hemen gönder</button></div>' +
            '<div class="fin-mini-list">' + f.outbox.slice(0, 4).map(function (o) { return '<div><b>' + esc(o.recipient_name || 'Üye') + '</b><span>' + esc(o.body || '') + '</span><small>' + esc(siteDate(o.scheduled_at || '')) + '</small></div>'; }).join('') + '</div></section>';
        }
        if (removed) {
          html += '<section class="prod-card fin-card"><div class="fin-card-head"><div><h2>Geri alınabilir üyelikler</h2><p class="prod-sub">30 gün içinde üyeliği geri alabilirsin.</p></div><button class="prod-btn ghost sm" type="button" data-fin-tab="daireler">Dairelere git</button></div><div class="fin-mini-list">' + f.removed.slice(0, 4).map(function (r) { return '<div><b>' + esc(r.display_name || 'Üye') + '</b><span>' + (r.days_left || 0) + ' gün kaldı</span><small>' + esc(date(r.removed_at)) + '</small></div>'; }).join('') + '</div></section>';
        }
        html += '</div>';
      }
      return html;
    }

    function renderPeople(sp) {
      var f = D(sp), m = !!sp.canManage;
      var rows = unitRows(f);
      var html = '';
      if (m) {
        html += '<details class="prod-card fin-card fin-create"><summary><span class="fin-create-plus" aria-hidden="true">+</span><span><b>Daireye sakin ekle</b><small>Bir dairede birden fazla malik ve kiracı olabilir. Yalnızca grup üyeleri eklenebilir.</small></span></summary>' +
          '<form id="fin-person-form" class="fin-form-grid">' +
          '<label>Daire<select id="fin-person-unit" class="prod-select" required><option value="">Seç</option>' + rows.map(function (u) { return '<option value="' + esc(u.unit_id) + '">' + esc(u.building_name) + ' · ' + esc(u.unit_no) + '</option>'; }).join('') + '<option value="__goto:birim">+ Daire yok mu? Bina ve dairelere git</option></select></label>' +
          '<label>Sakin<select id="fin-person-profile" class="prod-select" required><option value="">Seç</option>' + memberOptions() + '<option value="__goto:davet">+ Listede yok mu? Gruba davet et</option></select></label>' +
          '<label>Rol<select id="fin-person-role" class="prod-select"><option value="malik">Malik</option><option value="kiraci">Kiracı</option><option value="oturan">Oturan</option></select></label>' +
          '<button class="prod-btn" type="submit">Daireye ekle</button></form></details>';
      }
      html += '<div class="fin-unit-list">';
      if (!rows.length) html += '<section class="prod-card"><div class="prod-empty">Henüz daire kaydı yok.</div></section>';
      rows.forEach(function (u) {
        html += '<section class="prod-card fin-unit"><div class="fin-unit-head"><div><p class="prod-eyebrow">' + esc(u.building_name) + '</p><h2>Daire ' + esc(u.unit_no) + (u.floor ? ' · Kat ' + esc(u.floor) : '') + '</h2></div></div>';
        if (!u.people.length) html += '<p class="fin-muted">Bu daireye henüz sakin atanmadı.</p>';
        else {
          html += '<div class="fin-person-list">' + u.people.map(function (p) {
            return '<div class="fin-person"><span class="fin-role fin-role-' + esc(p.role) + '">' + esc(roleLabel(p.role)) + '</span><b>' + esc(p.display_name || 'Üye') + '</b>' + (p.user_no ? '<small>' + esc(p.user_no) + '</small>' : '') +
              (m ? '<button class="prod-linkbtn" type="button" data-fin-person-end="' + esc(p.person_id) + '">İlişkiyi kaldır</button>' : '') + '</div>';
          }).join('') + '</div>';
        }
        html += '</section>';
      });
      html += '</div>';
      if (m) {
        html += '<details class="prod-card fin-card fin-create fin-danger-zone"' + ((f.removed || []).length ? ' open' : '') + '><summary><span class="fin-create-plus" aria-hidden="true">−</span><span><b>Üyeyi gruptan çıkar</b><small>Üyelik ve daire ilişkileri kapanır. Üyelik 30 gün içinde geri alınabilir.</small></span></summary>' +
          '<form id="fin-remove-member-form" class="fin-form-grid"><label>Üye<select id="fin-remove-profile" class="prod-select" required><option value="">Seç</option>' + memberOptions() + '</select></label><button class="prod-btn danger" type="submit">Gruptan çıkar</button></form>';
        if ((f.removed || []).length) {
          html += '<div class="fin-removed-list"><h3>30 gün içinde geri alınabilir</h3>' + f.removed.map(function (r) {
            return '<div class="fin-removed"><b>' + esc(r.display_name || 'Üye') + '</b><small>' + esc(date(r.removed_at)) + ' · ' + (r.days_left || 0) + ' gün</small><button class="prod-btn ghost sm" type="button" data-fin-member-restore="' + esc(r.profile_id) + '">Üyeliği geri al</button></div>';
          }).join('') + '</div>';
        }
        html += '</details>';
      }
      return html;
    }

    function accountOptions(f, selected) {
      return (f.accounts || []).map(function (a) {
        return '<option value="' + esc(a.id) + '"' + (selected === a.id ? ' selected' : '') + '>' + esc(a.label || 'Hesap') + ' · ' + esc(String(a.iban || '').slice(-4)) + '</option>';
      }).join('');
    }

    function buildingOptions(f, selected) {
      var bs = buildings(f);
      return bs.map(function (b) { return '<option value="' + esc(b.id) + '"' + (selected === b.id ? ' selected' : '') + '>' + esc(b.name) + '</option>'; }).join('');
    }

    function unitOptions(f, selected) {
      return unitRows(f).map(function (u) { return '<option value="' + esc(u.unit_id) + '"' + (selected === u.unit_id ? ' selected' : '') + '>' + esc(u.building_name) + ' · ' + esc(u.unit_no) + '</option>'; }).join('');
    }

    function renderPreview(f) {
      if (!f.preview || !f.preview.rows) return '';
      var rows = f.preview.rows;
      var total = rows.reduce(function (a, r) { return a + Number(r.amount || 0); }, 0);
      return '<div class="fin-preview"><div class="fin-preview-head"><b>Önizleme</b><span>' + rows.length + ' daire · toplam ' + money(total) + '</span></div>' +
        '<div class="fin-preview-table">' + rows.map(function (r) { return '<div><span>' + esc(r.building_name) + ' · ' + esc(r.unit_no) + '</span><b>' + money(r.amount) + '</b></div>'; }).join('') + '</div></div>';
    }

    function renderCharges(sp) {
      var f = D(sp), m = !!sp.canManage;
      var html = '';
      if (m) {
        html += '<details class="prod-card fin-card fin-create"' + (f.preview ? ' open' : '') + '><summary><span class="fin-create-plus" aria-hidden="true">+</span><span><b>Yeni borç veya aidat oluştur</b><small>Toplam tutar seçtiğin dairelere eşit bölünür; kuruş farkı daireler arasında adil paylaştırılır.</small></span></summary>' +
          '<form id="fin-manual-form" class="fin-form-grid">' +
          '<label>Başlık<input id="fin-charge-title" class="prod-input" required maxlength="120" placeholder="Örn. Asansör bakımı"></label>' +
          '<label>Açıklama<input id="fin-charge-desc" class="prod-input" maxlength="400" placeholder="İsteğe bağlı"></label>' +
          '<label>Dönem<input id="fin-charge-period" class="prod-input" type="month" required></label>' +
          '<label>Toplam tutar (₺)<input id="fin-charge-total" class="prod-input" type="number" min="0.01" step="0.01" required></label>' +
          '<label>Vade<input id="fin-charge-due" class="prod-input" type="date"></label>' +
          '<label>Kapsam<select id="fin-charge-scope" class="prod-select"><option value="site">Tüm site</option><option value="buildings">Bina / apartman</option><option value="units">Seçili daireler</option></select></label>' +
          '<label>Sorumlu<select id="fin-charge-role" class="prod-select"><option value="malik">Malikler</option><option value="kiraci">Kiracılar</option></select></label>' +
          '<label>Ödeme hesabı<select id="fin-charge-account" class="prod-select" data-quick="account"><option value="">Hesap seçilmedi</option>' + accountOptions(f) + quickOpt('account') + '</select></label>' + quickBox('fin-charge-account', 'account') +
          '<label class="fin-scope-buildings" style="display:none">Bina<select id="fin-charge-buildings" class="prod-select" multiple>' + buildingOptions(f) + '</select><small>Birden fazla seçebilirsin.</small></label>' +
          '<label class="fin-scope-units" style="display:none">Daire<select id="fin-charge-units" class="prod-select" multiple>' + unitOptions(f) + '</select><small>Birden fazla seçebilirsin.</small></label>' +
          '<label class="fin-check"><input id="fin-charge-now" type="checkbox"> Bildirimi hemen gönder</label>' +
          '<div class="fin-form-actions"><button class="prod-btn ghost" type="button" id="fin-preview-btn">Önizle</button><button class="prod-btn" type="submit">Borçları oluştur</button></div>' +
          '</form><div id="fin-preview-slot">' + renderPreview(f) + '</div></details>';
      }
      html += '<section class="prod-card fin-card"><div class="fin-card-head"><div><h2>Borçlar</h2><p class="prod-sub">' + (m ? 'Tüm dairelerin cari hesabı.' : 'Yalnızca size ait sorumluluklar gösterilir.') + '</p></div><span class="fin-count">' + (f.charges || []).length + ' kayıt</span></div>';
      if (!(f.charges || []).length) html += '<div class="prod-empty">Henüz borç kaydı yok.</div>';
      else {
        html += '<div class="fin-charge-list">';
        f.charges.forEach(function (c) {
          var remaining = Math.max(0, Number(c.amount || 0) - Number(c.paid_amount || 0));
          html += '<article class="fin-charge"><div class="fin-charge-main"><div class="fin-charge-top"><b>' + esc(c.title) + '</b><span class="fin-status ' + statusTone(c.status) + '">' + esc(statusLabel(c.status)) + '</span></div>' +
            '<p>' + esc(c.building_name) + ' · Daire ' + esc(c.unit_no) + ' · ' + esc(monthValue(c.period)) + (c.due_date ? ' · Vade ' + esc(date(c.due_date)) : '') + '</p>' +
            (c.details ? '<p class="fin-charge-desc">' + esc(c.details) + '</p>' : '') +
            (c.legacy_note ? '<p class="fin-legacy">' + esc(c.legacy_note) + '</p>' : '') +
            '<div class="fin-charge-meta"><span>Sorumlu: <b>' + esc(roleLabel(c.responsible_role)) + '</b>' + (c.responsible_display ? ' · ' + esc(c.responsible_display) : '') + '</span>' +
            (c.payment_code ? '<span>Kod: <b>' + esc(c.payment_code) + '</b></span>' : '') + '</div></div>' +
            '<div class="fin-charge-side"><strong>' + money(c.amount) + '</strong><small>Kalan ' + money(remaining) + '</small>' +
            '<div class="fin-charge-actions">' +
            (c.status !== 'paid' && c.status !== 'waived' && c.status !== 'cancelled' ? '<button class="prod-btn sm" type="button" data-fin-pay="' + esc(c.charge_id) + '">Ödeme bildir</button>' : '') +
            (c.status !== 'paid' && c.status !== 'waived' && c.status !== 'cancelled' && c.status !== 'disputed' ? '<button class="prod-btn ghost sm" type="button" data-fin-dispute="' + esc(c.charge_id) + '">İtiraz</button>' : '') +
            (m && c.status !== 'paid' && c.status !== 'waived' && c.status !== 'cancelled' ? '<button class="prod-btn ghost sm" type="button" data-fin-markpaid="' + esc(c.charge_id) + '">Ödendi işaretle</button>' : '') +
            '<button class="prod-linkbtn" type="button" data-fin-logview="' + esc(c.charge_id) + '">Görüntüle</button>' +
            '</div>' +
            (m && c.status !== 'paid' && c.status !== 'cancelled' ? '<details class="fin-actions-more"><summary>Devret / kapat</summary><div class="fin-inline-form"><select class="prod-select" id="fin-transfer-target-' + esc(c.charge_id) + '"><option value="">Yeni sorumlu</option>' + memberOptions() + '</select><select class="prod-select" id="fin-transfer-role-' + esc(c.charge_id) + '"><option value="malik">Malik</option><option value="kiraci">Kiracı</option></select><button class="prod-btn ghost sm" type="button" data-fin-transfer="' + esc(c.charge_id) + '">Devret</button><button class="prod-linkbtn" type="button" data-fin-setstatus="' + esc(c.charge_id) + '" data-fin-status="waived">Muaf</button><button class="prod-linkbtn" type="button" data-fin-setstatus="' + esc(c.charge_id) + '" data-fin-status="cancelled">İptal</button></div></details>' : '') +
            '</div></article>';
        });
        html += '</div>';
      }
      html += '</section>';
      return html;
    }

    function scopeLabel(s) { return s === 'site' ? 'Tüm site' : s === 'buildings' ? 'Bina' : s === 'units' ? 'Seçili daireler' : s; }

    function renderTemplates(sp) {
      var f = D(sp), m = !!sp.canManage;
      if (!m) return '<section class="prod-card"><div class="prod-empty">Maliyet kalıplarını yalnızca yönetici yönetebilir.</div></section>';
      var edit = f.editTemplateId ? (f.templates || []).filter(function (x) { return x.id === f.editTemplateId; })[0] : null;
      var catOptions = (f.categories || []).map(function (c) { return '<option value="' + esc(c.id) + '"' + (edit && edit.category_id === c.id ? ' selected' : '') + '>' + esc(c.name) + '</option>'; }).join('');
      var html = '<details class="prod-card fin-card fin-create"' + (edit || !(f.templates || []).length ? ' open' : '') + '><summary><span class="fin-create-plus" aria-hidden="true">+</span><span><b>' + (edit ? 'Kalıbı düzenle' : 'Yeni maliyet kalıbı') + '</b><small>Aidat, asansör, temizlik gibi tekrarlayan giderleri bir kez tanımla; her dönem yalnızca tutarı gir.</small></span></summary>' +
        '<form id="fin-template-form" class="fin-form-grid">' +
        '<input type="hidden" id="fin-template-id" value="' + esc(edit ? edit.id : '') + '">' +
        '<label>Kalıp adı<input id="fin-template-name" class="prod-input" required maxlength="120" value="' + esc(edit ? edit.name : '') + '" placeholder="Örn. Asansör bakımı — A Blok"></label>' +
        '<label>Kategori<select id="fin-template-category" class="prod-select" data-quick="category"><option value="">Kategori yok</option>' + catOptions + quickOpt('category') + '</select></label>' + quickBox('fin-template-category', 'category') +
        '<label>Tür<select id="fin-template-kind" class="prod-select"><option value="unit"' + (edit && edit.template_kind === 'unit' ? ' selected' : '') + '>Daire borcu</option><option value="expense"' + (edit && edit.template_kind === 'expense' ? ' selected' : '') + '>Grup gideri</option></select><small>Grup gideri dairelere bölünmez; kasa gideri olur.</small></label>' +
        '<label>Kapsam<select id="fin-template-scope" class="prod-select"><option value="site"' + (edit && edit.scope_type === 'site' ? ' selected' : '') + '>Tüm site</option><option value="buildings"' + (edit && edit.scope_type === 'buildings' ? ' selected' : '') + '>Bina / apartman</option><option value="units"' + (edit && edit.scope_type === 'units' ? ' selected' : '') + '>Seçili daireler</option></select></label>' +
        '<label>Sorumlu<select id="fin-template-role" class="prod-select"><option value="malik"' + (edit && edit.responsible_role === 'malik' ? ' selected' : '') + '>Malikler</option><option value="kiraci"' + (edit && edit.responsible_role === 'kiraci' ? ' selected' : '') + '>Kiracılar</option></select></label>' +
        '<label>Ödeme hesabı<select id="fin-template-account" class="prod-select" data-quick="account"><option value="">Hesap seçilmedi</option>' + (f.accounts || []).map(function (a) { return '<option value="' + esc(a.id) + '"' + (edit && edit.payment_account_id === a.id ? ' selected' : '') + '>' + esc(a.label) + '</option>'; }).join('') + quickOpt('account') + '</select></label>' + quickBox('fin-template-account', 'account') +
        '<label>Varsayılan tutar (₺)<input id="fin-template-amount" class="prod-input" type="number" min="0" step="0.01" value="' + esc(edit && edit.default_amount ? edit.default_amount : '') + '"></label>' +
        '<label>Vade günü<input id="fin-template-due" class="prod-input" type="number" min="1" max="28" value="' + esc(edit ? edit.due_day : 10) + '"></label>' +
        '<label>Bildirim gecikmesi (dk)<input id="fin-template-delay" class="prod-input" type="number" min="0" max="1440" value="' + esc(edit ? edit.notify_delay_minutes : 60) + '"></label>' +
        '<label class="fin-check"><input id="fin-template-active" type="checkbox"' + (!edit || edit.active ? ' checked' : '') + '> Aktif</label>' +
        '<label class="fin-template-buildings" style="display:' + (edit && edit.scope_type === 'buildings' ? '' : 'none') + '">Binalar<select id="fin-template-building-ids" class="prod-select" multiple>' + buildingOptions(f) + '</select></label>' +
        '<label class="fin-template-units" style="display:' + (edit && edit.scope_type === 'units' ? '' : 'none') + '">Daireler<select id="fin-template-unit-ids" class="prod-select" multiple>' + unitOptions(f) + '</select></label>' +
        '<div class="fin-form-actions"><button class="prod-btn" type="submit">' + (edit ? 'Kalıbı güncelle' : 'Kalıbı oluştur') + '</button>' + (edit ? '<button class="prod-btn ghost" type="button" data-fin-template-cancel>Vazgeç</button>' : '') + '</div>' +
        '</form></details>';
      html += '<div class="fin-template-list">';
      if (!(f.templates || []).length) html += '<section class="prod-card"><div class="prod-empty">Henüz maliyet kalıbı yok.</div></section>';
      (f.templates || []).forEach(function (t) {
        var selected = f.runTemplateId === t.id;
        html += '<section class="prod-card fin-template"><div class="fin-template-head"><div><p class="prod-eyebrow">' + esc(t.category_name || 'Kategori yok') + '</p><h3>' + esc(t.name) + '</h3><p class="fin-muted">' + esc(scopeLabel(t.scope_type)) + ' · ' + (t.template_kind === 'expense' ? 'Grup gideri' : (roleLabel(t.responsible_role) + ' sorumluluğunda')) + ' · vade günü ' + esc(t.due_day) + ' · bildirim +' + esc(t.notify_delay_minutes) + ' dk' + (t.active ? '' : ' · Pasif') + '</p></div><div class="fin-template-actions"><button class="prod-linkbtn" type="button" data-fin-template-edit="' + esc(t.id) + '">Düzenle</button><button class="prod-btn sm" type="button" data-fin-template-run="' + esc(t.id) + '">Dönem oluştur</button></div></div>';
        if (selected) {
          html += '<form class="fin-run-form" data-fin-run-form="' + esc(t.id) + '"><label>Dönem<input id="fin-run-period" class="prod-input" type="month" required value="' + esc(new Date().toISOString().slice(0, 7)) + '"></label><label>Tutar (₺)<input id="fin-run-total" class="prod-input" type="number" min="0.01" step="0.01" required value="' + esc(t.default_amount || '') + '"></label><label>Vade<input id="fin-run-due" class="prod-input" type="date"></label><label class="fin-check"><input id="fin-run-now" type="checkbox"> Bildirimi hemen gönder</label><div class="fin-form-actions">' + (t.template_kind === 'unit' ? '<button class="prod-btn ghost" type="button" data-fin-run-preview="' + esc(t.id) + '">Önizle</button>' : '') + '<button class="prod-btn" type="submit">' + (t.template_kind === 'expense' ? 'Gideri işle' : 'Borçları oluştur') + '</button><button class="prod-linkbtn" type="button" data-fin-run-cancel>Kapat</button></div></form>';
          if (f.templatePreview && f.templatePreview.templateId === t.id) html += renderPreview({ preview: { rows: f.templatePreview.rows } });
        }
        html += '</section>';
      });
      html += '</div>';
      return html;
    }

    function renderAccounts(sp) {
      var f = D(sp), m = !!sp.canManage;
      var edit = f.editAccountId ? (f.accounts || []).filter(function (a) { return a.id === f.editAccountId; })[0] : null;
      var html = '<section class="prod-card fin-card"><div class="fin-card-head"><div><h2>Yönetim ödeme hesapları</h2><p class="prod-sub">Malik ve kiracılar borç ödeme ekranında bu hesapları görür. IBAN değişiklikleri işlem geçmişine yazılır.</p></div></div>';
      if (m) {
        html += '<form id="fin-account-form" class="fin-form-grid"><input type="hidden" id="fin-account-id" value="' + esc(edit ? edit.id : '') + '">' +
          '<label>Hesap etiketi<input id="fin-account-label" class="prod-input" required maxlength="40" value="' + esc(edit ? edit.label : 'Aidat') + '"></label>' +
          '<label>Hesap sahibi<input id="fin-account-holder" class="prod-input" required maxlength="120" value="' + esc(edit ? edit.account_holder : '') + '"></label>' +
          '<label>Banka<input id="fin-account-bank" class="prod-input" maxlength="80" value="' + esc(edit ? edit.bank_name || '' : '') + '"></label>' +
          '<label>IBAN<input id="fin-account-iban" class="prod-input" required maxlength="42" value="' + esc(edit ? edit.iban || '' : '') + '" placeholder="TR..."></label>' +
          '<label>Açıklama<input id="fin-account-desc" class="prod-input" maxlength="160" value="' + esc(edit ? edit.description || '' : '') + '"></label>' +
          '<label class="fin-check"><input id="fin-account-active" type="checkbox"' + (!edit || edit.is_active ? ' checked' : '') + '> Aktif</label>' +
          '<div class="fin-form-actions"><button class="prod-btn" type="submit">' + (edit ? 'Hesabı güncelle' : 'Hesap ekle') + '</button>' + (edit ? '<button class="prod-btn ghost" type="button" data-fin-account-cancel>Vazgeç</button>' : '') + '</div></form>';
      }
      html += '<div class="fin-account-list">' + (f.accounts || []).map(function (a) {
        return '<div class="fin-account"><div><span class="fin-role">' + esc(a.label) + '</span><b>' + esc(a.account_holder) + '</b><small>' + esc(a.bank_name || '') + '</small></div><div class="fin-iban"><code>' + esc(String(a.iban || '').replace(/(.{4})/g, '$1 ').trim()) + '</code>' + (a.description ? '<small>' + esc(a.description) + '</small>' : '') + (a.is_active ? '' : '<small>Pasif</small>') + '</div>' + (m ? '<button class="prod-linkbtn" type="button" data-fin-account-edit="' + esc(a.id) + '">Düzenle</button>' : '') + '</div>';
      }).join('') + '</div></section>';
      return html;
    }

    function renderPayments(sp) {
      var f = D(sp), m = !!sp.canManage;
      var html = '<section class="prod-card fin-card"><div class="fin-card-head"><div><h2>Ödemeler</h2><p class="prod-sub">' + (m ? 'Bildirilen ödemeleri kontrol et; onaylanınca kasa geliri oluşur.' : 'Ödeme bildirimlerin ve sonuçları.') + '</p></div></div>';
      if (!(f.payments || []).length) html += '<div class="prod-empty">Henüz ödeme kaydı yok.</div>';
      else html += '<div class="fin-payment-list">' + f.payments.map(function (p) {
        return '<div class="fin-payment"><div><b>' + esc(p.title || '') + '</b><small>Daire ' + esc(p.unit_no || '') + ' · ' + esc(p.payer_name || 'Üye') + ' · ' + esc(p.method || '') + '</small>' + (p.note ? '<small>' + esc(p.note) + '</small>' : '') + '</div><div class="fin-payment-side"><strong>' + money(p.amount) + '</strong><span class="fin-status ' + statusTone(p.status) + '">' + esc(statusLabel(p.status)) + '</span>' + (m && p.status === 'pending' ? '<div class="fin-inline-form"><button class="prod-btn sm" type="button" data-fin-payment-confirm="' + esc(p.payment_id) + '">Onayla</button><button class="prod-linkbtn" type="button" data-fin-payment-reject="' + esc(p.payment_id) + '">Reddet</button></div>' : '') + '</div></div>';
      }).join('') + '</div>';
      html += '</section>';
      html += '<section class="prod-card fin-card"><div class="fin-card-head"><div><h2>Borç itirazları</h2><p class="prod-sub">İtiraz edilen borçlarda hatırlatma durur; yönetici sonuçlandırır.</p></div></div>';
      if (!(f.disputes || []).length) html += '<div class="prod-empty">Açık itiraz yok.</div>';
      else html += '<div class="fin-dispute-list">' + f.disputes.map(function (d) {
        return '<div class="fin-dispute"><div><b>' + esc(d.title) + '</b><small>Daire ' + esc(d.unit_no) + ' · ' + esc(d.raised_by_name || 'Üye') + ' · ' + esc(d.reason) + '</small></div><div class="fin-payment-side"><span class="fin-status ' + statusTone(d.status) + '">' + esc(statusLabel(d.status)) + '</span>' + (m && d.status === 'open' ? '<div class="fin-inline-form"><button class="prod-btn sm" type="button" data-fin-dispute-resolve="' + esc(d.dispute_id) + '" data-fin-dispute-result="accepted">Kabul</button><button class="prod-linkbtn" type="button" data-fin-dispute-resolve="' + esc(d.dispute_id) + '" data-fin-dispute-result="rejected">Reddet</button></div>' : '') + (d.resolution ? '<small>' + esc(d.resolution) + '</small>' : '') + '</div></div>';
      }).join('') + '</div>';
      html += '</section>';
      return html;
    }

    function renderHistory(sp) {
      var f = D(sp), m = !!sp.canManage;
      if (!m) return '<section class="prod-card"><div class="prod-empty">İşlem geçmişini yalnızca yönetici görebilir.</div></section>';
      var html = '<section class="prod-card fin-card"><div class="fin-card-head"><div><h2>İşlem geçmişi</h2><p class="prod-sub">Borç, ödeme, IBAN, üyelik ve daire işlemlerinin denetim kaydı.</p></div></div><div class="fin-log-list">';
      if (!(f.audit || []).length) html += '<div class="prod-empty">Kayıt yok.</div>';
      (f.audit || []).forEach(function (a) {
        var det = '';
        try { det = Object.keys(a.details || {}).map(function (k) { return k + ': ' + a.details[k]; }).join(' · '); } catch (e) {}
        html += '<div class="fin-log"><b>' + esc(a.action) + '</b><small>' + esc(a.actor_name || 'Sistem') + ' · ' + esc(siteDate(a.created_at || '')) + ' · ' + esc(String(det).slice(0, 160)) + '</small></div>';
      });
      html += '</div></section>';
      html += '<section class="prod-card fin-card"><div class="fin-card-head"><div><h2>Borç görüntüleme kaydı</h2><p class="prod-sub">Maliklerin kiracı borçlarını ne zaman görüntülediği.</p></div></div><div class="fin-log-list">';
      if (!(f.views || []).length) html += '<div class="prod-empty">Görüntüleme kaydı yok.</div>';
      (f.views || []).forEach(function (v) { html += '<div class="fin-log"><b>Daire ' + esc(v.unit_no) + ' · ' + esc(v.title) + '</b><small>' + esc(v.viewer_name || 'Üye') + ' · ' + esc(siteDate(v.created_at || '')) + '</small></div>'; });
      html += '</div></section>';
      if ((f.outbox || []).length) {
        html += '<section class="prod-card fin-card"><div class="fin-card-head"><div><h2>Bekleyen bildirimler</h2><p class="prod-sub">1 saat sonra gönderilecek toplu bildirimler.</p></div><button class="prod-btn sm" type="button" data-fin-outbox-send>Hemen gönder</button></div><div class="fin-log-list">' + f.outbox.map(function (o) { return '<div class="fin-log"><b>' + esc(o.recipient_name || 'Üye') + '</b><small>' + esc(o.body || '') + ' · ' + esc(siteDate(o.scheduled_at || '')) + '</small></div>'; }).join('') + '</div></section>';
      }
      return html;
    }

    function render(sp) {
      var f = D(sp);
      if (f.loading && !f.loaded) return '<section class="prod-card"><div class="prod-empty">Mali işler verileri yükleniyor…</div></section>';
      if (f.error) return '<section class="prod-card"><p class="prod-error">' + esc(f.error) + '</p></section>';
      var content = '';
      if (f.tab === 'daireler') content = renderPeople(sp);
      else if (f.tab === 'borclar') content = renderCharges(sp);
      else if (f.tab === 'kalip') content = renderTemplates(sp);
      else if (f.tab === 'hesaplar') content = renderAccounts(sp);
      else if (f.tab === 'odemeler') content = renderPayments(sp);
      else if (f.tab === 'gecmis') content = renderHistory(sp);
      else content = renderSummary(sp);
      return '<div class="fin-admin">' + tabs(sp) + content + '</div>';
    }

    function selectedValues(id) {
      var el = document.getElementById(id);
      return el ? Array.prototype.slice.call(el.selectedOptions || []).map(function (o) { return o.value; }).filter(Boolean) : [];
    }

    async function previewSp(sp) {
      var f = D(sp);
      var scope = (document.getElementById('fin-charge-scope') || {}).value || 'site';
      var total = Number((document.getElementById('fin-charge-total') || {}).value);
      var period = monthPeriod((document.getElementById('fin-charge-period') || {}).value);
      var role = (document.getElementById('fin-charge-role') || {}).value || 'malik';
      if (!total || total <= 0) { toast('Tutar gir.'); return; }
      if (!period) { toast('Dönem seç.'); return; }
      try {
        var rows = await rpc('site_fin_preview', { p_group_id: sp.groupId, p_total: total, p_period: period, p_scope_type: scope, p_building_ids: scope === 'buildings' ? selectedValues('fin-charge-buildings') : [], p_unit_ids: scope === 'units' ? selectedValues('fin-charge-units') : [], p_responsible_role: role });
        f.preview = { rows: rows || [], scope: scope, period: period, total: total, role: role };
        var slot = document.getElementById('fin-preview-slot');
        if (slot) slot.innerHTML = renderPreview(f); else renderApp();
      } catch (e) { toast(e.message || 'Önizleme alınamadı.'); }
    }

    async function commitSp(sp) {
      var scope = (document.getElementById('fin-charge-scope') || {}).value || 'site';
      var total = Number((document.getElementById('fin-charge-total') || {}).value);
      var period = monthPeriod((document.getElementById('fin-charge-period') || {}).value);
      var title = (document.getElementById('fin-charge-title') || {}).value || '';
      var details = (document.getElementById('fin-charge-desc') || {}).value || '';
      var due = (document.getElementById('fin-charge-due') || {}).value || null;
      var role = (document.getElementById('fin-charge-role') || {}).value || 'malik';
      var account = (document.getElementById('fin-charge-account') || {}).value || null;
      if (!title.trim()) { toast('Başlık gir.'); return; }
      if (!total || total <= 0 || !period) { toast('Tutar ve dönem gerekli.'); return; }
      try {
        await rpc('site_fin_bulk_commit', {
          p_group_id: sp.groupId, p_title: title.trim(), p_details: details.trim() || null, p_period: period,
          p_total: total, p_due_date: due, p_scope_type: scope, p_responsible_role: role,
          p_building_ids: scope === 'buildings' ? selectedValues('fin-charge-buildings') : [],
          p_unit_ids: scope === 'units' ? selectedValues('fin-charge-units') : [],
          p_payment_account_id: account, p_send_now: !!(document.getElementById('fin-charge-now') || {}).checked
        });
        D(sp).preview = null;
        toast('Borçlar oluşturuldu.');
        await refresh(sp);
      } catch (e) { toast(e.message || 'Borçlar oluşturulamadı.'); }
    }

    function startTemplateRun(sp, id) { var f = D(sp); f.runTemplateId = id; f.templatePreview = null; renderApp(); }

    async function previewTemplate(sp, id) {
      var t = (D(sp).templates || []).filter(function (x) { return x.id === id; })[0];
      if (!t) return;
      var total = Number((document.getElementById('fin-run-total') || {}).value);
      var period = monthPeriod((document.getElementById('fin-run-period') || {}).value);
      if (!total || !period) { toast('Tutar ve dönem gerekli.'); return; }
      try {
        var rows = await rpc('site_fin_preview', { p_group_id: sp.groupId, p_total: total, p_period: period, p_scope_type: t.scope_type, p_building_ids: t.building_ids || [], p_unit_ids: t.unit_ids || [], p_responsible_role: t.responsible_role });
        D(sp).templatePreview = { templateId: id, rows: rows || [] };
        var tform = document.querySelector('[data-fin-run-form="' + id + '"]');
        if (tform) {
          var old = tform.nextElementSibling;
          if (old && old.classList && old.classList.contains('fin-preview')) old.remove();
          tform.insertAdjacentHTML('afterend', renderPreview({ preview: { rows: rows || [] } }));
        } else renderApp();
      } catch (e) { toast(e.message || 'Önizleme alınamadı.'); }
    }

    async function runTemplate(sp, id) {
      var t = (D(sp).templates || []).filter(function (x) { return x.id === id; })[0];
      if (!t) return;
      var total = Number((document.getElementById('fin-run-total') || {}).value);
      var period = monthPeriod((document.getElementById('fin-run-period') || {}).value);
      var due = (document.getElementById('fin-run-due') || {}).value || null;
      var now = !!(document.getElementById('fin-run-now') || {}).checked;
      if (!total || !period) { toast('Tutar ve dönem gerekli.'); return; }
      try {
        await rpc('site_fin_template_run', { p_template_id: id, p_period: period, p_total: total, p_send_now: now, p_due_date: due });
        toast(t.template_kind === 'expense' ? 'Gider işlendi.' : 'Borçlar oluşturuldu.');
        D(sp).runTemplateId = null; D(sp).templatePreview = null;
        await refresh(sp);
      } catch (e) { toast(e.message || 'İşlem yapılamadı.'); }
    }

    function bind(sp) {
      if (!sp || String(sp.tab || '').indexOf('fin') !== 0) return;
      var f = D(sp);
      document.querySelectorAll('[data-fin-tab]').forEach(function (b) { b.onclick = function () { f.tab = b.dataset.finTab; if (sp.finEmbedded) { var R = { ozet: 'finborc', daireler: 'finsakin', borclar: 'finborc', kalip: 'finkalip', hesaplar: 'finhesap', odemeler: 'finodeme', gecmis: 'fingecmis' }; sp.tab = R[f.tab] || sp.tab; } renderApp(); }; });
      document.querySelectorAll('[data-fin-outbox-send]').forEach(function (b) { b.onclick = async function () { try { await rpc('site_fin_outbox_send_now', { p_group_id: sp.groupId }); toast('Bildirimler hemen gönderime alındı.'); await refresh(sp); } catch (e) { toast(e.message || 'Gönderilemedi.'); } }; });
      var personForm = document.getElementById('fin-person-form');
      if (personForm) personForm.onsubmit = async function (e) {
        e.preventDefault();
        try {
          await rpc('site_fin_person_add', { p_unit_id: document.getElementById('fin-person-unit').value, p_profile_id: document.getElementById('fin-person-profile').value, p_role: document.getElementById('fin-person-role').value });
          toast('Daire sakini eklendi.'); await refresh(sp);
        } catch (err) { toast(err.message || 'Eklenemedi.'); }
      };
      document.querySelectorAll('[data-fin-person-end]').forEach(function (b) { b.onclick = async function () {
        var sure = await siteConfirm({ title: 'Daire ilişkisini kaldır?', text: 'Kişi daireyle ilişkilendirilmez; açık borçlar daire üzerinde kalır.', confirmLabel: 'Kaldır', cancelLabel: 'Vazgeç', danger: true });
        if (!sure) return;
        try { await rpc('site_fin_person_end', { p_person_id: b.dataset.finPersonEnd, p_reason: '' }); toast('İlişki kaldırıldı.'); await refresh(sp); } catch (err) { toast(err.message || 'Kaldırılamadı.'); }
      }; });
      var removeForm = document.getElementById('fin-remove-member-form');
      if (removeForm) removeForm.onsubmit = async function (e) {
        e.preventDefault();
        var sure = await siteConfirm({ title: 'Gruptan çıkar?', text: 'Üyelik ve tüm aktif daire ilişkileri kapatılır. 30 gün içinde yalnızca üyelik geri alınabilir.', confirmLabel: 'Çıkar', cancelLabel: 'Vazgeç', danger: true });
        if (!sure) return;
        try { await rpc('site_fin_member_remove', { p_group_id: sp.groupId, p_profile_id: document.getElementById('fin-remove-profile').value }); toast('Üyelik kapatıldı.'); await refresh(sp); } catch (err) { toast(err.message || 'Çıkarılamadı.'); }
      };
      document.querySelectorAll('[data-fin-member-restore]').forEach(function (b) { b.onclick = async function () {
        try { await rpc('site_fin_member_restore', { p_group_id: sp.groupId, p_profile_id: b.dataset.finMemberRestore }); toast('Üyelik geri alındı.'); await refresh(sp); } catch (err) { toast(err.message || 'Geri alınamadı.'); }
      }; });
      var scope = document.getElementById('fin-charge-scope');
      if (scope) scope.onchange = function () {
        var bWrap = document.querySelector('.fin-scope-buildings'); var uWrap = document.querySelector('.fin-scope-units');
        if (bWrap) bWrap.style.display = scope.value === 'buildings' ? '' : 'none';
        if (uWrap) uWrap.style.display = scope.value === 'units' ? '' : 'none';
      };
      var previewBtn = document.getElementById('fin-preview-btn');
      if (previewBtn) previewBtn.onclick = function () { previewSp(sp); };
      var manualForm = document.getElementById('fin-manual-form');
      if (manualForm) manualForm.onsubmit = function (e) { e.preventDefault(); commitSp(sp); };
      document.querySelectorAll('[data-fin-pay]').forEach(function (b) { b.onclick = async function () {
        var c = (f.charges || []).filter(function (x) { return x.charge_id === b.dataset.finPay; })[0]; if (!c) return;
        var remain = Math.max(0, Number(c.amount) - Number(c.paid_amount || 0));
        var amount = window.prompt('Ödeme tutarı (kalan ' + money(remain) + ')', String(remain.toFixed(2)));
        if (amount === null) return;
        var note = window.prompt('Ödeme notu (opsiyonel)', '') || '';
        try { await rpc('site_fin_payment_declare', { p_charge_id: c.charge_id, p_amount: Number(amount), p_note: note, p_method: 'iban' }); toast('Ödeme bildirimi gönderildi.'); await refresh(sp); } catch (err) { toast(err.message || 'Bildirilemedi.'); }
      }; });
      document.querySelectorAll('[data-fin-dispute]').forEach(function (b) { b.onclick = async function () {
        var reason = window.prompt('İtiraz gerekçesi'); if (!reason) return;
        try { await rpc('site_fin_charge_dispute_add', { p_charge_id: b.dataset.finDispute, p_reason: reason }); toast('İtiraz kaydedildi.'); await refresh(sp); } catch (err) { toast(err.message || 'İtiraz edilemedi.'); }
      }; });
      document.querySelectorAll('[data-fin-markpaid]').forEach(function (b) { b.onclick = async function () {
        var sure = await siteConfirm({ title: 'Ödendi olarak işaretle?', text: 'Kalan tutar tahsil edildi olarak kasa gelirine yazılacak.', confirmLabel: 'İşaretle', cancelLabel: 'Vazgeç' });
        if (!sure) return;
        try { await rpc('site_fin_charge_mark_paid', { p_charge_id: b.dataset.finMarkpaid, p_note: '' }); toast('Ödendi işaretlendi.'); await refresh(sp); } catch (err) { toast(err.message || 'İşaretlenemedi.'); }
      }; });
      document.querySelectorAll('[data-fin-logview]').forEach(function (b) { b.onclick = async function () { try { await rpc('site_fin_charge_view', { p_charge_id: b.dataset.finLogview }); toast('Görüntüleme kaydedildi.'); } catch (e) {} }; });
      document.querySelectorAll('[data-fin-transfer]').forEach(function (b) { b.onclick = async function () {
        var id = b.dataset.finTransfer; var target = (document.getElementById('fin-transfer-target-' + id) || {}).value; var role = (document.getElementById('fin-transfer-role-' + id) || {}).value;
        if (!target) { toast('Yeni sorumlu seç.'); return; }
        var reason = window.prompt('Devir nedeni (opsiyonel)', '') || '';
        try { await rpc('site_fin_charge_transfer', { p_charge_id: id, p_to_profile_id: target, p_role: role, p_reason: reason }); toast('Borç devredildi.'); await refresh(sp); } catch (err) { toast(err.message || 'Devredilemedi.'); }
      }; });
      document.querySelectorAll('[data-fin-setstatus]').forEach(function (b) { b.onclick = async function () {
        var status = b.dataset.finStatus; var sure = await siteConfirm({ title: status === 'waived' ? 'Muaf tut?' : 'İptal et?', text: 'Bu borç kapatılacak; işlem geçmişine yazılacak.', confirmLabel: 'Onayla', cancelLabel: 'Vazgeç', danger: true }); if (!sure) return;
        try { await rpc('site_fin_charge_set_status', { p_charge_id: b.dataset.finSetstatus, p_status: status, p_reason: '' }); toast('Borç güncellendi.'); await refresh(sp); } catch (err) { toast(err.message || 'Güncellenemedi.'); }
      }; });
      var catForm = document.getElementById('fin-category-form');
      if (catForm) catForm.onsubmit = async function (e) { e.preventDefault(); try { await rpc('site_fin_category_add', { p_group_id: sp.groupId, p_name: document.getElementById('fin-category-name').value }); toast('Kategori eklendi.'); await refresh(sp); } catch (err) { toast(err.message || 'Eklenemedi.'); } };
      document.querySelectorAll('[data-fin-template-edit]').forEach(function (b) { b.onclick = function () { f.editTemplateId = b.dataset.finTemplateEdit; renderApp(); }; });
      document.querySelectorAll('[data-fin-template-cancel]').forEach(function (b) { b.onclick = function () { f.editTemplateId = null; renderApp(); }; });
      document.querySelectorAll('[data-fin-template-run]').forEach(function (b) { b.onclick = function () { startTemplateRun(sp, b.dataset.finTemplateRun); }; });
      document.querySelectorAll('[data-fin-run-cancel]').forEach(function (b) { b.onclick = function () { f.runTemplateId = null; f.templatePreview = null; renderApp(); }; });
      document.querySelectorAll('[data-fin-run-preview]').forEach(function (b) { b.onclick = function () { previewTemplate(sp, b.dataset.finRunPreview); }; });
      var tplScope = document.getElementById('fin-template-scope');
      if (tplScope) {
        var tplScopeSync = function () {
          var b = document.querySelector('.fin-template-buildings'); var u = document.querySelector('.fin-template-units');
          if (b) b.style.display = tplScope.value === 'buildings' ? '' : 'none';
          if (u) u.style.display = tplScope.value === 'units' ? '' : 'none';
        };
        tplScope.onchange = tplScopeSync; tplScopeSync();
      }
      var templateForm = document.getElementById('fin-template-form');
      if (templateForm) templateForm.onsubmit = async function (e) {
        e.preventDefault();
        var kind = document.getElementById('fin-template-kind').value;
        var scopeType = document.getElementById('fin-template-scope').value;
        try {
          await rpc('site_fin_template_save', {
            p_group_id: sp.groupId, p_id: document.getElementById('fin-template-id').value || null,
            p_category_id: document.getElementById('fin-template-category').value || null,
            p_name: document.getElementById('fin-template-name').value, p_description: null,
            p_template_kind: kind, p_scope_type: scopeType, p_responsible_role: document.getElementById('fin-template-role').value,
            p_payment_account_id: document.getElementById('fin-template-account').value || null,
            p_default_amount: Number(document.getElementById('fin-template-amount').value) || null,
            p_due_day: Number(document.getElementById('fin-template-due').value) || 10,
            p_notify_delay_minutes: Number(document.getElementById('fin-template-delay').value) || 60,
            p_auto_draft: false,
            p_active: !!document.getElementById('fin-template-active').checked,
            p_building_ids: kind === 'unit' && scopeType === 'buildings' ? selectedValues('fin-template-building-ids') : [],
            p_unit_ids: kind === 'unit' && scopeType === 'units' ? selectedValues('fin-template-unit-ids') : []
          });
          f.editTemplateId = null; toast('Kalıp kaydedildi.'); await refresh(sp);
        } catch (err) { toast(err.message || 'Kalıp kaydedilemedi.'); }
      };
      document.querySelectorAll('[data-fin-run-form]').forEach(function (form) { form.onsubmit = function (e) { e.preventDefault(); runTemplate(sp, form.dataset.finRunForm); }; });
      document.querySelectorAll('[data-fin-account-edit]').forEach(function (b) { b.onclick = function () { f.editAccountId = b.dataset.finAccountEdit; renderApp(); }; });
      document.querySelectorAll('[data-fin-account-cancel]').forEach(function (b) { b.onclick = function () { f.editAccountId = null; renderApp(); }; });
      var accountForm = document.getElementById('fin-account-form');
      if (accountForm) accountForm.onsubmit = async function (e) {
        e.preventDefault();
        try {
          await rpc('site_fin_account_save', {
            p_group_id: sp.groupId, p_id: document.getElementById('fin-account-id').value || null,
            p_label: document.getElementById('fin-account-label').value, p_account_holder: document.getElementById('fin-account-holder').value,
            p_bank_name: document.getElementById('fin-account-bank').value, p_iban: document.getElementById('fin-account-iban').value,
            p_description: document.getElementById('fin-account-desc').value, p_is_active: !!document.getElementById('fin-account-active').checked
          });
          f.editAccountId = null; toast('Hesap kaydedildi.'); await refresh(sp);
        } catch (err) { toast(err.message || 'Hesap kaydedilemedi.'); }
      };
      document.querySelectorAll('[data-fin-payment-confirm]').forEach(function (b) { b.onclick = async function () { try { await rpc('site_fin_payment_confirm', { p_payment_id: b.dataset.finPaymentConfirm }); toast('Ödeme onaylandı.'); await refresh(sp); } catch (err) { toast(err.message || 'Onaylanamadı.'); } }; });
      document.querySelectorAll('[data-fin-payment-reject]').forEach(function (b) { b.onclick = async function () { var reason = window.prompt('Red gerekçesi (opsiyonel)', '') || ''; try { await rpc('site_fin_payment_reject', { p_payment_id: b.dataset.finPaymentReject, p_reason: reason }); toast('Ödeme reddedildi.'); await refresh(sp); } catch (err) { toast(err.message || 'Reddedilemedi.'); } }; });
      document.querySelectorAll('[data-fin-dispute-resolve]').forEach(function (b) { b.onclick = async function () {
        var result = b.dataset.finDisputeResult; var sure = await siteConfirm({ title: result === 'accepted' ? 'İtiraz kabul edilsin mi?' : 'İtiraz reddedilsin mi?', text: 'İşlem geçmişine yazılacak.', confirmLabel: 'Devam', cancelLabel: 'Vazgeç', danger: result === 'rejected' }); if (!sure) return;
        var resolution = window.prompt('Açıklama (opsiyonel)', '') || '';
        try { await rpc('site_fin_dispute_resolve', { p_dispute_id: b.dataset.finDisputeResolve, p_result: result, p_resolution: resolution, p_waive: false }); toast('İtiraz sonuçlandı.'); await refresh(sp); } catch (err) { toast(err.message || 'Sonuçlandırılamadı.'); }
      }; });
    }

    return { load: load, render: render, bind: bind };
  };
})();
