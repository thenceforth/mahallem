/* Mahallemiz Yönetim — İşletmeler, Kurumlar ve Kurumsal talepler */
(function () {
  'use strict';
  var MHA = window.MHA, U = MHA.u, S = MHA.state, UI = MHA.ui, esc = U.esc, d = MHA.d;

  function reload(keys) { return MHA.load(keys, { force: true }).then(function () { MHA.app.refresh(); }); }

  /* "Daha fazla göster" — uzun listelerde ilk N kaydı gösterir */
  var baseReset = UI.resetPages;
  UI.resetPages = function () {
    baseReset();
    Object.keys(S.ui).forEach(function (k) { if (k.indexOf('n:') === 0) delete S.ui[k]; });
  };
  UI.limit = function (id, step) { return S.ui['n:' + id] || step || 40; };
  UI.more = function (id, shown, total, step) {
    if (shown >= total) return '';
    return '<div style="text-align:center;margin-top:12px">' + UI.btn('Daha fazla göster (' + (total - shown) + ')', 'more', { id: id, step: step || 40 }, { tone: 'ghost' }) + '</div>';
  };
  MHA.act('more', function (el) {
    var step = Number(el.dataset.step) || 40;
    S.ui['n:' + el.dataset.id] = UI.limit(el.dataset.id, step) + step;
    MHA.app.body();
  });

  /* ── Belge görüntüleme (10 dk geçerli imzalı bağlantı) ── */
  MHA.act('open-doc', async function (el) {
    var res = await MHA.run(el, async function () {
      var encoded = String(el.dataset.path || '').split('/').map(encodeURIComponent).join('/');
      var data = await MHA.api('/storage/v1/object/sign/' + el.dataset.bucket + '/' + encoded, { method: 'POST', body: JSON.stringify({ expiresIn: 600 }) });
      var signed = data && (data.signedURL || data.signedUrl);
      if (!signed) throw new Error('Belge bağlantısı alınamadı.');
      return signed.indexOf('http') === 0 ? signed : String(MHA.cfg.supabaseUrl || '').replace(/\/$/, '') + '/storage/v1' + signed;
    });
    if (!res.ok) return;
    var a = document.createElement('a');
    a.href = res.value; a.target = '_blank'; a.rel = 'noopener noreferrer';
    document.body.appendChild(a); a.click(); a.remove();
    MHA.audit('document_viewed', String(el.dataset.bucket || ''), { path: el.dataset.path });
  });

  function waitBadge(r, key) {
    return r.status === 'pending' ? UI.badge(U.span(U.ageMs(r[key])) + ' bekliyor', U.ageMs(r[key]) > 3 * 86400000 ? 'bad' : 'warn') : '';
  }

  /* ═══ İŞLETMELER ═══════════════════════════════ */
  MHA.act('biz-approve', async function (el) {
    var r = await UI.confirm({ title: 'İşletme onaylansın mı?', body: 'Vergi levhasını incelediğinden emin ol. Onaylanınca işletme yayına girer ve sahibine bilgilendirme e-postası gönderilir.', ok: 'Onayla' });
    if (!r.ok) return;
    var id = el.dataset.id;
    var res = await MHA.run(el, async function () {
      await MHA.rpc('review_business', { p_business_id: id, p_approved: true, p_note: '' });
      return MHA.approvalMail('business', id);
    });
    if (!res.ok) return;
    UI.toast(res.value.ok ? 'İşletme onaylandı, e-posta gönderildi.' : 'İşletme onaylandı ancak e-posta gönderilemedi: ' + res.value.error, res.value.ok ? 'ok' : 'warn', 7000);
    reload(['businesses', 'sites', 'metrics']);
  });
  MHA.act('biz-reject', async function (el) {
    var r = await UI.confirm({ title: 'Başvuru reddedilsin mi?', body: 'İşletme yayına alınmaz. Gerekçe kayda geçer.', ok: 'Reddet', tone: 'danger', reason: { label: 'Red gerekçesi', placeholder: 'Örn. vergi levhası okunaklı değil' } });
    if (!r.ok) return;
    var res = await MHA.run(el, function () { return MHA.rpc('review_business', { p_business_id: el.dataset.id, p_approved: false, p_note: r.reason || '' }); }, 'Başvuru reddedildi.');
    if (res.ok) reload(['businesses', 'sites', 'metrics']);
  });

  function docButton(bucket, path, label) {
    return path ? UI.btn(label, 'open-doc', { bucket: bucket, path: path }, { tone: 'ghost', icon: 'external' }) : UI.badge('Belge yüklenmemiş', 'warn');
  }
  function bizItem(r) {
    var pending = r.status === 'pending';
    return '<article class="adm-item"><div class="adm-itemtop"><div><h3>' + esc(r.name) + '</h3><div class="adm-meta">' + esc(r.kind || 'İşletme') + (r.address_public ? ' · ' + esc(r.address_public) : '') + '</div></div>' +
      '<div class="adm-badges">' + waitBadge(r, 'applied_at') + UI.statusBadge(r.status) + '</div></div>' +
      '<div class="adm-meta" style="margin-top:8px">Sahip: <b>' + esc(U.publicName(r.owner_display)) + '</b> · ' + esc(r.owner_no || '') + ' · ' + esc(r.hood_name || 'Mahalle yok') + '<br>Başvuru: ' + esc(U.dateTime(r.applied_at)) + (r.reviewed_at ? ' · İnceleme: ' + esc(U.dateTime(r.reviewed_at)) : '') + '</div>' +
      '<div class="adm-actions" style="margin-top:12px">' + docButton('business-documents', r.document_path, 'Vergi levhası') + UI.btn('Sahip profili', 'open-profile', { id: r.owner_id }, { tone: 'ghost' }) +
      (pending ? UI.btn('Onayla', 'biz-approve', { id: r.business_id }, { icon: 'check' }) + UI.btn('Reddet', 'biz-reject', { id: r.business_id }, { tone: 'ghost danger' }) : '') + '</div></article>';
  }
  function siteItem(s) {
    var url = 'https://' + encodeURIComponent(s.slug) + '.mahallemiz.net/';
    var cover = s.cover_url ? '<img src="' + esc(s.cover_url) + '" alt="" loading="lazy" style="width:56px;height:56px;border-radius:10px;object-fit:cover;flex:none">' : '<span class="adm-av lg" style="border-radius:10px">' + esc(U.initials(s.business_name)) + '</span>';
    return '<article class="adm-item"><div class="adm-itemtop"><div class="adm-cell">' + cover + '<div><h3>' + esc(s.business_name) + '</h3><div class="adm-meta">' + esc(s.slug) + '.mahallemiz.net · ' + esc(s.business_kind || '') + '</div></div></div>' +
      '<div class="adm-badges">' + UI.badge(s.published ? 'Yayında' : 'Taslak', s.published ? 'ok' : 'warn') + '</div></div>' +
      (s.headline ? '<p class="adm-body" style="margin-top:8px"><b>' + esc(s.headline) + '</b></p>' : '') + (s.description ? '<div class="adm-quote">' + esc(s.description.length > 280 ? s.description.slice(0, 280) + '…' : s.description) + '</div>' : '') +
      '<div class="adm-meta" style="margin-top:8px">' + esc(U.publicName(s.owner_display)) + ' · ' + esc(s.owner_no || '') + ' · ' + esc(s.hood_name || 'Mahalle yok') + ' · Güncelleme: ' + esc(U.ago(s.updated_at)) + '</div>' +
      '<div class="adm-actions" style="margin-top:12px"><a class="adm-btn sm" href="' + esc(url) + '" target="_blank" rel="noopener noreferrer">' + UI.icon('external', 16) + 'Siteyi aç</a>' + UI.btn('Sahip profili', 'open-profile', { id: s.owner_id }, { tone: 'ghost' }) + '</div></article>';
  }

  MHA.view({
    id: 'business', group: 'kurumlar', title: 'İşletmeler', icon: 'store', eyebrow: 'Kurumlar',
    desc: 'İşletme başvurularını vergi levhasıyla birlikte incele, onayla veya reddet; yayındaki mahalle sitelerini gör.',
    needs: ['businesses'], optional: ['sites'],
    render: function () {
      var all = d('businesses'), sites = d('sites'), q = UI.q();
      var pend = all.filter(function (x) { return x.status === 'pending'; });
      var tab = UI.f('bizTab', pend.length ? 'apps' : 'all');
      var seg = UI.seg('bizTab', [{ v: 'apps', label: 'Başvurular', n: pend.length }, { v: 'all', label: 'Tüm işletmeler' }, { v: 'sites', label: 'Mahalle siteleri', n: sites.length }], pend.length ? 'apps' : 'all');
      var kpis = '<div class="adm-kpis">' + UI.kpi({ label: 'Bekleyen başvuru', value: U.nf(pend.length), tone: pend.length ? 'warn' : 'neutral', sub: pend.length ? 'En eski: ' + U.span(Math.max.apply(null, pend.map(function (x) { return U.ageMs(x.applied_at); }))) : 'Sıra boş' }) +
        UI.kpi({ label: 'Onaylı işletme', value: U.nf(all.filter(function (x) { return x.status === 'active'; }).length), tone: 'ok' }) +
        UI.kpi({ label: 'Reddedilen / askıda', value: U.nf(all.filter(function (x) { return x.status === 'closed' || x.status === 'suspended'; }).length) }) +
        UI.kpi({ label: 'Yayındaki site', value: U.nf(sites.filter(function (x) { return x.published; }).length), sub: sites.length + ' site' }) + '</div>';
      var body;
      if (tab === 'sites') {
        var sf = UI.f('siteF', 'all');
        var sr = sites.filter(function (s) {
          if (sf === 'published' && !s.published) return false;
          if (sf === 'draft' && s.published) return false;
          return U.match(q, [s.business_name, s.slug, s.owner_display, s.owner_no, s.hood_name, s.headline]);
        });
        var sl = UI.limit('sites', 30);
        body = '<div class="adm-toolbar">' + UI.search('İşletme, adres veya sahip ara…') + '<span class="adm-count">' + sr.length + ' site</span></div><div class="adm-toolbar">' +
          UI.chips('siteF', [{ v: 'all', label: 'Tümü', n: sites.length }, { v: 'published', label: 'Yayında', n: sites.filter(function (x) { return x.published; }).length }, { v: 'draft', label: 'Taslak', n: sites.filter(function (x) { return !x.published; }).length }], 'all') + '</div>' +
          (MHA.ready(['sites']) === 'missing' ? UI.empty('Siteler yüklenemedi', 'admin_business_sites fonksiyonu bulunamadı.', 'is-setup') :
            sr.length ? '<div class="adm-list">' + sr.slice(0, sl).map(siteItem).join('') + '</div>' + UI.more('sites', sl, sr.length, 30) : UI.empty('Site bulunamadı', sites.length ? 'Aramayı değiştir.' : 'Henüz yayınlanmış işletme sitesi yok.'));
      } else {
        var st = UI.f('bizSt', 'all');
        var rows = (tab === 'apps' ? pend.slice().sort(function (a, b) { return new Date(a.applied_at) - new Date(b.applied_at); }) : all.filter(function (r) { return st === 'all' || r.status === st; }))
          .filter(function (r) { return U.match(q, [r.name, r.kind, r.owner_display, r.owner_no, r.hood_name, r.address_public]); });
        var lim = UI.limit('biz', 30);
        body = '<div class="adm-toolbar">' + UI.search('İşletme, sahip, mahalle veya adres ara…') + '<span class="adm-count">' + rows.length + ' kayıt</span></div>' +
          (tab === 'all' ? '<div class="adm-toolbar">' + UI.chips('bizSt', [{ v: 'all', label: 'Tümü', n: all.length }, { v: 'pending', label: 'İnceleniyor', n: pend.length }, { v: 'active', label: 'Onaylı', n: all.filter(function (x) { return x.status === 'active'; }).length }, { v: 'closed', label: 'Reddedildi', n: all.filter(function (x) { return x.status === 'closed'; }).length }], 'all') + '</div>' : '') +
          (rows.length ? '<div class="adm-list">' + rows.slice(0, lim).map(bizItem).join('') + '</div>' + UI.more('biz', lim, rows.length, 30) : UI.empty(tab === 'apps' ? 'Bekleyen başvuru yok' : 'İşletme bulunamadı', tab === 'apps' ? 'Tüm işletme başvuruları incelendi.' : 'Arama veya süzgeci değiştir.'));
      }
      return { html: kpis + '<div class="adm-toolbar">' + seg + '</div>' + body };
    }
  });

  /* ═══ KURUMLAR ═════════════════════════════════ */
  var KIND = { belediye: 'Belediye', muhtar: 'Muhtarlık' };
  function kindLabel(k) { return KIND[k] || k || 'Kurum'; }
  function boundaryText(r) { return r.alert_scope === 'il' ? 'İl geneli · ' + (r.il || '') : 'İlçe sınırı · ' + (r.alert_ilce || r.ilce || ''); }
  function boundaryOptions(r) {
    return [['ilce', 'İlçe sınırı · ' + (r.alert_ilce || r.ilce || 'İlçe')], ['il', 'İl geneli · ' + (r.il || 'İl')]];
  }
  function findInst(id) { return d('institutions').filter(function (x) { return x.institution_id === id; })[0]; }

  MHA.act('inst-approve', async function (el) {
    var id = el.dataset.id, r = findInst(id) || {};
    var isBel = r.kind === 'belediye';
    var c = await UI.confirm({
      title: 'Kurum onaylansın mı?', ok: 'Onayla',
      body: 'Yetki belgesini incelediğinden emin ol. Onaylanınca kurum yetkilisi resmî paylaşım yapabilir ve bilgilendirme e-postası alır.',
      select: isBel ? { label: 'Resmî uyarı sınırı', options: boundaryOptions(r), value: r.alert_scope === 'il' ? 'il' : 'ilce' } : null
    });
    if (!c.ok) return;
    var res = await MHA.run(el, async function () {
      if (isBel) await MHA.rpc('admin_set_institution_boundary', { p_institution_id: id, p_alert_scope: c.select, p_alert_ilce: null });
      await MHA.rpc('review_institution', { p_institution_id: id, p_approved: true, p_note: '' });
      return MHA.approvalMail('institution', id);
    });
    if (!res.ok) return;
    UI.toast(res.value.ok ? 'Kurum onaylandı, e-posta gönderildi.' : 'Kurum onaylandı ancak e-posta gönderilemedi: ' + res.value.error, res.value.ok ? 'ok' : 'warn', 7000);
    reload(['institutions', 'metrics']);
  });
  MHA.act('inst-reject', async function (el) {
    var c = await UI.confirm({ title: 'Başvuru reddedilsin mi?', body: 'Kurum resmî paylaşım yetkisi alamaz. Gerekçe kayda geçer.', ok: 'Reddet', tone: 'danger', reason: { label: 'Red gerekçesi', placeholder: 'Örn. yetki belgesi eksik' } });
    if (!c.ok) return;
    var res = await MHA.run(el, function () { return MHA.rpc('review_institution', { p_institution_id: el.dataset.id, p_approved: false, p_note: c.reason || '' }); }, 'Başvuru reddedildi.');
    if (res.ok) reload(['institutions', 'metrics']);
  });
  MHA.act('inst-boundary', async function (el) {
    var id = el.dataset.id, r = findInst(id) || {};
    var c = await UI.confirm({ title: 'Resmî uyarı sınırı', body: '“' + esc(r.name) + '” için resmî uyarıların gösterileceği alanı seç.', ok: 'Kaydet', select: { label: 'Uyarı sınırı', options: boundaryOptions(r), value: r.alert_scope === 'il' ? 'il' : 'ilce' } });
    if (!c.ok) return;
    var res = await MHA.run(el, function () { return MHA.rpc('admin_set_institution_boundary', { p_institution_id: id, p_alert_scope: c.select, p_alert_ilce: null }); }, 'Uyarı sınırı kaydedildi.');
    if (res.ok) { MHA.audit('institution_boundary', 'institution:' + id, { scope: c.select }); reload(['institutions']); }
  });

  MHA.act('inst-belde', async function (el) {
    var id = el.dataset.id, r = findInst(id) || {};
    var c = await UI.confirm({ title: 'Belde belediyesi', body: '“' + esc(r.name) + '” bir belde belediyesiyse belde adını yaz. Duyuruları yalnızca bu beldeye bağlı mahallelerde görünür. Boş bırakırsan ilçe belediyesi olarak kalır.', ok: 'Kaydet', reason: { label: 'Belde adı', placeholder: 'Örn. Gökçe Belde' } });
    if (!c.ok) return;
    var res = await MHA.run(el, function () { return MHA.rpc('admin_set_institution_belde', { p_institution_id: id, p_belde: c.reason || '' }); }, 'Belde bilgisi kaydedildi.');
    if (res.ok) { MHA.audit('institution_belde', 'institution:' + id, { belde: c.reason || null }); reload(['institutions']); }
  });
  MHA.act('inst-belde-hoods', async function (el) {
    var id = el.dataset.id, r = findInst(id) || {};
    if (!r.belde && !r.ilce) { UI.toast('Önce belde adını kaydet.', 'warn'); return; }
    var c = await UI.confirm({ title: 'Beldeye mahalle ata', body: 'Virgülle ayırarak “' + esc(r.ilce || '') + '” ilçesindeki mahalle adlarını yaz. Bu mahalleler “' + esc(r.belde || 'belde') + '” beldesine bağlanır.', ok: 'Ata', reason: { label: 'Mahalle adları', placeholder: 'Örn. Merkez, Yeni, Çiftlik' } });
    if (!c.ok) return;
    var names = String(c.reason || '').split(',').map(function (x) { return x.trim(); }).filter(Boolean);
    if (!names.length) { UI.toast('En az bir mahalle adı yaz.', 'warn'); return; }
    var res = await MHA.run(el, function () { return MHA.rpc('admin_assign_belde_hoods', { p_il: r.il, p_ilce: r.ilce, p_belde: r.belde || '', p_hood_names: names }); });
    if (res.ok) { UI.toast(res.value + ' mahalle beldeye bağlandı.', 'ok'); MHA.audit('belde_hoods', 'institution:' + id, { belde: r.belde || null, adet: res.value }); }
  });

  function instItem(r) {
    var pending = r.status === 'pending', bel = r.kind === 'belediye';
    return '<article class="adm-item"><div class="adm-itemtop"><div><h3>' + esc(r.name) + '</h3><div class="adm-meta">' + esc(kindLabel(r.kind)) + ' · ' + esc(r.il || '') + (r.ilce ? ' / ' + esc(r.ilce) : '') + (r.hood_name ? ' · ' + esc(r.hood_name) + ' Mah.' : '') + '</div></div>' +
      '<div class="adm-badges">' + waitBadge(r, 'applied_at') + UI.statusBadge(r.status) + '</div></div>' +
      '<div class="adm-meta" style="margin-top:8px">Yetkili sakin: <b>' + esc(U.publicName(r.owner_display)) + '</b> · ' + esc(r.owner_no || '') + '<br>Başvuru: ' + esc(U.dateTime(r.applied_at)) + (r.reviewed_at ? ' · İnceleme: ' + esc(U.dateTime(r.reviewed_at)) : '') +
      (bel ? '<br>Resmî uyarı sınırı: <b>' + esc(r.belde ? 'Belde · ' + r.belde : boundaryText(r)) + '</b>' : '') + '</div>' +
      '<div class="adm-actions" style="margin-top:12px">' + docButton('institution-documents', r.document_path, 'Yetki belgesi') + UI.btn('Yetkililer', 'inst-managers', { id: r.institution_id }, { tone: 'ghost', icon: 'users' }) + UI.btn('Yetkili profili', 'open-profile', { id: r.owner_id }, { tone: 'ghost' }) +
      (bel ? UI.btn('Uyarı sınırı', 'inst-boundary', { id: r.institution_id }, { tone: 'ghost' }) + UI.btn('Belde', 'inst-belde', { id: r.institution_id }, { tone: 'ghost' }) + (r.belde ? UI.btn('Mahalle ata', 'inst-belde-hoods', { id: r.institution_id }, { tone: 'ghost' }) : '') : '') +
      (pending ? UI.btn('Onayla', 'inst-approve', { id: r.institution_id }, { icon: 'check' }) + UI.btn('Reddet', 'inst-reject', { id: r.institution_id }, { tone: 'ghost danger' }) : '') + '</div></article>';
  }

  MHA.view({
    id: 'institutions', group: 'kurumlar', title: 'Belediye ve muhtarlıklar', icon: 'landmark', eyebrow: 'Kurumlar',
    desc: 'Resmî kurum başvuruları, yetkili kullanıcılar ve belediyelerin uyarı sınırı.',
    needs: ['institutions'],
    render: function () {
      var all = d('institutions'), q = UI.q();
      var pend = all.filter(function (x) { return x.status === 'pending'; });
      var kinds = {}; all.forEach(function (x) { kinds[x.kind] = (kinds[x.kind] || 0) + 1; });
      var st = UI.f('instSt', pend.length ? 'pending' : 'all'), kf = UI.f('instKind', 'all');
      var rows = all.filter(function (r) {
        if (st !== 'all' && r.status !== st) return false;
        if (kf !== 'all' && r.kind !== kf) return false;
        return U.match(q, [r.name, r.il, r.ilce, r.hood_name, r.owner_display, r.owner_no, kindLabel(r.kind)]);
      }).sort(function (a, b) { return (a.status === 'pending' ? 0 : 1) - (b.status === 'pending' ? 0 : 1) || new Date(b.applied_at) - new Date(a.applied_at); });
      var lim = UI.limit('inst', 30);
      var kpis = '<div class="adm-kpis">' + UI.kpi({ label: 'Bekleyen başvuru', value: U.nf(pend.length), tone: pend.length ? 'warn' : 'neutral' }) +
        UI.kpi({ label: 'Onaylı kurum', value: U.nf(all.filter(function (x) { return x.status === 'active'; }).length), tone: 'ok' }) +
        UI.kpi({ label: 'Belediye', value: U.nf(kinds.belediye || 0) }) + UI.kpi({ label: 'Muhtarlık', value: U.nf(kinds.muhtar || 0) }) + '</div>';
      var stChips = UI.chips('instSt', [{ v: 'all', label: 'Tümü', n: all.length }, { v: 'pending', label: 'İnceleniyor', n: pend.length }, { v: 'active', label: 'Onaylı', n: all.filter(function (x) { return x.status === 'active'; }).length }, { v: 'closed', label: 'Reddedildi', n: all.filter(function (x) { return x.status === 'closed'; }).length }], pend.length ? 'pending' : 'all');
      var kindChips = UI.chips('instKind', [{ v: 'all', label: 'Tüm türler' }, { v: 'belediye', label: 'Belediye', n: kinds.belediye || 0 }, { v: 'muhtar', label: 'Muhtarlık', n: kinds.muhtar || 0 }], 'all');
      return {
        html: kpis + '<div class="adm-toolbar">' + UI.search('Kurum, il, ilçe veya yetkili ara…') + '<span class="adm-count">' + rows.length + ' kurum</span></div><div class="adm-toolbar">' + stChips + kindChips + '</div>' +
          (rows.length ? '<div class="adm-list">' + rows.slice(0, lim).map(instItem).join('') + '</div>' + UI.more('inst', lim, rows.length, 30) : UI.empty('Kurum bulunamadı', 'Arama veya süzgeci değiştir.'))
      };
    }
  });

  /* ── Kurum yetkilileri penceresi ──────────────── */
  var mgr = null;
  var ROLE = { sahip: 'Kurum sahibi', yonetici: 'Yetkili', personel: 'Personel' };
  MHA.act('inst-managers', function (el) { openManagers(el.dataset.id); });
  async function openManagers(id) {
    var h = UI.open(UI.skeleton(4), { wide: true, label: 'Kurum yetkilileri', onClose: function () { mgr = null; } });
    mgr = { h: h, id: id };
    h.box.addEventListener('keydown', function (e) {
      if (e.key !== 'Enter' || !e.target.matches || !e.target.matches('input[data-enter]')) return;
      e.preventDefault();
      var b = e.target.closest('.adm-dsec').querySelector('button[data-act]');
      if (b) b.click();
    });
    await fillManagers();
  }
  async function fillManagers() {
    if (!mgr) return;
    var h = mgr.h;
    try {
      var data = await MHA.rpc('admin_institution_managers', { p_institution_id: mgr.id });
      if (mgr && mgr.h === h) h.set(managersHtml(data || {}));
    } catch (e) {
      if (mgr && mgr.h === h) h.set('<h2>Yetkililer yüklenemedi</h2><p class="adm-meta" style="margin-top:8px">' + esc(e.message) + '</p>');
    }
  }
  function managersHtml(data) {
    var i = data.institution || {}, ms = data.managers || [];
    var rows = ms.map(function (m) {
      var owner = !!m.is_owner || m.role === 'sahip';
      return '<div class="adm-row"><span class="adm-av">' + esc(U.initials(m.display_name)) + '</span><div class="grow"><b>' + esc(U.publicName(m.display_name || 'Yetkili')) + (owner ? ' ' + UI.badge('Sahip', 'ok') : '') + '</b><small>' + esc(m.user_no || '') + ' · ' + esc(ROLE[m.role] || m.role) + (m.email ? ' · ' + esc(m.email) : '') + '</small></div>' +
        (owner ? '' : UI.btn(m.can_publish ? 'Paylaşım açık' : 'Paylaşım kapalı', 'mgr-publish', { id: m.profile_id, role: m.role, on: m.can_publish ? '1' : '0' }, { tone: m.can_publish ? 'ghost' : 'ghost danger' }) +
          UI.btn('Çıkar', 'mgr-remove', { id: m.profile_id, name: U.publicName(m.display_name) }, { tone: 'ghost danger' })) + '</div>';
    }).join('');
    return '<div class="adm-dhead"><span class="adm-av lg">' + UI.icon('landmark', 22) + '</span><div><h2>' + esc(i.name || 'Kurum') + '</h2><p>' + esc(kindLabel(i.kind)) + ' · ' + esc(i.il || '') + (i.ilce ? ' / ' + esc(i.ilce) : '') + '</p><div class="adm-badges">' + UI.statusBadge(i.status) + '</div></div></div>' +
      '<div class="adm-callout">Kurum sahibi: <b>' + esc(U.publicName(i.owner_name || '—')) + '</b> · ' + esc(i.owner_no || '') + (i.owner_email ? ' · ' + esc(i.owner_email) : '') + '</div>' +
      '<div class="adm-dsec"><h3>Yetkililer (' + ms.length + ')</h3>' + (rows || '<div class="adm-meta">Yönetici kaydı yok.</div>') + '</div>' +
      '<div class="adm-dsec"><h3>Yetkili ekle</h3><p class="adm-meta" style="margin-bottom:10px">Sakini MH numarasıyla ekle. Personel yalnızca paylaşım yapabilir.</p><div class="adm-inline"><input class="adm-input" id="mgr-add-no" data-enter="1" maxlength="20" placeholder="MH-000000" autocomplete="off" aria-label="MH numarası">' +
      '<select class="adm-select" id="mgr-add-role" aria-label="Rol"><option value="yonetici">Yetkili</option><option value="personel">Personel</option></select><label class="adm-check-l"><input type="checkbox" id="mgr-add-pub" checked> Paylaşım</label>' + UI.btn('Ekle', 'mgr-add', null, { sm: false }) + '</div></div>' +
      '<div class="adm-dsec"><h3>Sahiplik devri</h3><p class="adm-meta" style="margin-bottom:10px">Eski sahip yetkili olarak kalır. Sahibin hesabı silinecekse önce sahipliği devret.</p><div class="adm-inline"><input class="adm-input" id="mgr-tr-no" data-enter="1" maxlength="20" placeholder="Yeni sahibin MH numarası" autocomplete="off" aria-label="Yeni sahibin MH numarası">' + UI.btn('Sahipliği devret', 'mgr-transfer', null, { tone: 'ghost danger', sm: false }) + '</div></div>';
  }
  function mgrInput(id) { return mgr && mgr.h.box.querySelector('#' + id); }
  function noOk(v) { return /^[A-Za-z]{2,4}-?\d{4,10}$/.test(v); }
  MHA.act('mgr-publish', async function (el) {
    if (!mgr) return;
    var on = el.dataset.on !== '1';
    var res = await MHA.run(el, function () { return MHA.rpc('institution_member_update', { p_institution_id: mgr.id, p_profile_id: el.dataset.id, p_can_publish: on, p_role: el.dataset.role }); }, on ? 'Paylaşım yetkisi verildi.' : 'Paylaşım yetkisi kaldırıldı.');
    if (res.ok) fillManagers();
  });
  MHA.act('mgr-remove', async function (el) {
    if (!mgr) return;
    var c = await UI.confirm({ title: 'Yetkili çıkarılsın mı?', body: '<b>' + esc(el.dataset.name) + '</b> kurum adına paylaşım yapamaz hale gelir.', ok: 'Çıkar', tone: 'danger' });
    if (!c.ok || !mgr) return;
    var res = await MHA.run(el, function () { return MHA.rpc('institution_member_remove', { p_institution_id: mgr.id, p_profile_id: el.dataset.id }); }, 'Yetkili çıkarıldı.');
    if (res.ok) { MHA.audit('institution_member_remove', 'institution:' + mgr.id, { profile: el.dataset.id }); fillManagers(); }
  });
  MHA.act('mgr-add', async function (el) {
    if (!mgr) return;
    var no = (mgrInput('mgr-add-no').value || '').trim().toUpperCase();
    if (!noOk(no)) { UI.toast('Geçerli bir MH numarası yaz (örn. MH-000123).', 'warn'); mgrInput('mgr-add-no').focus(); return; }
    var res = await MHA.run(el, function () { return MHA.rpc('institution_member_add', { p_institution_id: mgr.id, p_user_no: no, p_role: mgrInput('mgr-add-role').value, p_can_publish: mgrInput('mgr-add-pub').checked }); }, 'Yetkili eklendi.');
    if (res.ok) { MHA.audit('institution_member_add', 'institution:' + mgr.id, { user_no: no }); fillManagers(); }
  });
  MHA.act('mgr-transfer', async function (el) {
    if (!mgr) return;
    var no = (mgrInput('mgr-tr-no').value || '').trim().toUpperCase();
    if (!noOk(no)) { UI.toast('Geçerli bir MH numarası yaz.', 'warn'); mgrInput('mgr-tr-no').focus(); return; }
    var c = await UI.confirm({ title: 'Sahiplik devredilsin mi?', body: 'Kurumun sahibi <b>' + esc(no) + '</b> olur. Eski sahip yetkili olarak kalır.', ok: 'Devret', tone: 'danger' });
    if (!c.ok || !mgr) return;
    var res = await MHA.run(el, function () { return MHA.rpc('admin_institution_transfer_owner', { p_institution_id: mgr.id, p_user_no: no }); }, 'Sahiplik devredildi.');
    if (res.ok) { MHA.audit('institution_transfer_owner', 'institution:' + mgr.id, { user_no: no }); fillManagers(); reload(['institutions']); }
  });

  /* ═══ KURUMSAL TALEPLER ════════════════════════ */
  var LEAD = { 'new': ['Yeni', 'warn'], contacted: ['İletişimde', 'info'], converted: ['Dönüştü', 'ok'], rejected: ['Reddedildi', 'bad'] };
  function leadBadge(s) { var l = LEAD[s] || [s || '—', 'info']; return UI.badge(l[0], l[1]); }
  function leadFiltered() {
    var f = UI.f('lead', 'new'), q = UI.q();
    return d('leads').filter(function (l) {
      if (f !== 'all' && l.status !== f) return false;
      return U.match(q, [l.name, l.contact_name, l.email, l.phone, l.il, l.ilce, l.note, kindLabel(l.kind)]);
    });
  }
  MHA.act('leads-csv', function () {
    var rows = [['Tarih', 'Tür', 'Kurum', 'İl', 'İlçe', 'Yetkili kişi', 'E-posta', 'Telefon', 'Durum', 'Not']];
    leadFiltered().forEach(function (l) { rows.push([U.dateTime(l.created_at), kindLabel(l.kind), l.name, l.il, l.ilce, l.contact_name, l.email, l.phone, (LEAD[l.status] || [l.status])[0], l.note]); });
    U.csv('mahallemiz-kurumsal-talepler.csv', rows);
  });

  MHA.view({
    id: 'leads', group: 'kurumlar', title: 'Kurumsal talepler', icon: 'inbox', eyebrow: 'Kurumlar',
    desc: 'Belediye ve muhtarlıkların “bizimle çalışın” formundan gelen ön başvuruları. İletişime geç, durumu işaretle.',
    lazy: ['leads'], needs: ['leads'],
    render: function () {
      var all = d('leads');
      function n(s) { return all.filter(function (l) { return l.status === s; }).length; }
      var rows = leadFiltered();
      var kpis = '<div class="adm-kpis">' + UI.kpi({ label: 'Yeni talep', value: U.nf(n('new')), tone: n('new') ? 'warn' : 'neutral' }) + UI.kpi({ label: 'İletişimde', value: U.nf(n('contacted')) }) +
        UI.kpi({ label: 'Kuruma dönüştü', value: U.nf(n('converted')), tone: 'ok' }) + UI.kpi({ label: 'Toplam', value: U.nf(all.length) }) + '</div>';
      var chips = UI.chips('lead', [{ v: 'new', label: 'Yeni', n: n('new') }, { v: 'contacted', label: 'İletişimde', n: n('contacted') }, { v: 'converted', label: 'Dönüştü', n: n('converted') }, { v: 'rejected', label: 'Reddedildi', n: n('rejected') }, { v: 'all', label: 'Tümü', n: all.length }], 'new');
      var cols = [
        { k: 'name', label: 'Kurum', cls: 'wide', sort: true, html: function (l) { return '<div class="adm-cell"><div><b>' + esc(l.name) + '</b><small>' + esc(kindLabel(l.kind)) + '</small></div></div>'; } },
        { k: 'il', label: 'Konum', sort: true, html: function (l) { return esc(l.il || '—') + (l.ilce ? ' / ' + esc(l.ilce) : ''); } },
        { k: 'contact_name', label: 'İletişim', sort: true, html: function (l) { return '<b>' + esc(l.contact_name || '—') + '</b><br><span class="adm-meta">' + esc(l.email || l.phone || '') + '</span>'; } },
        { k: 'created_at', label: 'Tarih', cls: 'nw', sort: true, html: function (l) { return esc(U.ago(l.created_at)); } },
        { k: 'status', label: 'Durum', sort: true, html: function (l) { return leadBadge(l.status); } }
      ];
      return {
        actions: UI.btn('CSV indir', 'leads-csv', null, { tone: 'ghost', icon: 'download' }),
        html: kpis + '<div class="adm-toolbar">' + UI.search('Kurum, kişi, e-posta veya telefon ara…') + '<span class="adm-count">' + rows.length + ' talep</span></div><div class="adm-toolbar">' + chips + '</div>' +
          UI.table({ id: 'leads', cols: cols, rows: rows, sort: 'created_at', dir: -1, row: function (l) { return 'class="is-click" tabindex="0" data-act="lead-open" data-id="' + esc(l.id) + '"'; }, emptyTitle: 'Talep yok', emptyText: 'Bu süzgece uyan kurumsal talep bulunmuyor.' })
      };
    }
  });

  var leadH = null;
  function leadHtml(l) {
    var tel = String(l.phone || '').replace(/[^\d+]/g, '');
    var subject = encodeURIComponent('Mahallemiz kurumsal talebiniz hakkında');
    var next = [['contacted', 'İletişime geçildi'], ['converted', 'Kuruma dönüştü'], ['rejected', 'Reddet'], ['new', 'Yeniden aç']].filter(function (x) { return x[0] !== l.status; });
    return '<div class="adm-dhead"><span class="adm-av lg">' + esc(U.initials(l.name)) + '</span><div><h2>' + esc(l.name) + '</h2><p>' + esc(kindLabel(l.kind)) + ' · ' + esc(l.il || '') + (l.ilce ? ' / ' + esc(l.ilce) : '') + '</p><div class="adm-badges">' + leadBadge(l.status) + '</div></div></div>' +
      '<div class="adm-infogrid"><div><span>Yetkili kişi</span><b>' + esc(l.contact_name || '—') + '</b></div><div><span>Talep tarihi</span><b>' + esc(U.dateTime(l.created_at)) + '</b></div>' +
      '<div><span>E-posta</span><b>' + (l.email ? '<a href="mailto:' + esc(l.email) + '?subject=' + subject + '">' + esc(l.email) + '</a>' : '—') + '</b></div>' +
      '<div><span>Telefon</span><b>' + (tel ? '<a href="tel:' + esc(tel) + '">' + esc(l.phone) + '</a>' : '—') + '</b></div>' +
      '<div><span>KVKK onayı</span><b>' + esc(U.dateTime(l.consent_at)) + '</b></div></div>' +
      (l.note ? '<div class="adm-dsec"><h3>Not</h3><div class="adm-quote">' + esc(l.note) + '</div></div>' : '') +
      '<div class="adm-dsec"><h3>Durumu güncelle</h3><div class="adm-actions">' + next.map(function (x) { return UI.btn(x[1], 'lead-set', { id: l.id, s: x[0] }, { tone: x[0] === 'rejected' ? 'ghost danger' : x[0] === 'new' ? 'ghost' : '' }); }).join('') + '</div></div>' +
      (l.email ? '<div class="adm-actions" style="margin-top:14px"><a class="adm-btn ghost sm" href="mailto:' + esc(l.email) + '?subject=' + subject + '">' + UI.icon('mail', 16) + 'E-posta yaz</a></div>' : '');
  }
  MHA.act('lead-open', function (el) {
    var l = d('leads').filter(function (x) { return x.id === el.dataset.id; })[0];
    if (!l) return;
    leadH = { id: l.id, h: UI.open(leadHtml(l), { drawer: true, label: 'Talep ayrıntısı', onClose: function () { leadH = null; } }) };
  });
  MHA.act('lead-set', async function (el) {
    var res = await MHA.run(el, function () { return MHA.rpc('admin_update_institution_lead', { p_id: el.dataset.id, p_status: el.dataset.s }); }, 'Talep durumu güncellendi.');
    if (!res.ok) return;
    await MHA.load(['leads'], { force: true });
    var l = d('leads').filter(function (x) { return x.id === el.dataset.id; })[0];
    if (leadH && l) leadH.h.set(leadHtml(l));
    MHA.app.refresh();
  });
})();
