/* Mahallemiz Yönetim — Moderasyon, Sakin doğrulamaları, Hesap kurtarma */
(function () {
  'use strict';
  var MHA = window.MHA, U = MHA.u, S = MHA.state, UI = MHA.ui, esc = U.esc, d = MHA.d;

  function reload(keys) { return MHA.load(keys, { force: true }).then(function () { MHA.app.refresh(); }); }

  /* ═══ MODERASYON ═══════════════════════════════ */
  var CAT = { spam: 'Spam', fraud: 'Dolandırıcılık', illegal: 'Yasa dışı', threat: 'Tehdit', adult: 'Uygunsuz', general: 'Genel' };
  var TYPE = { post: 'Gönderi', comment: 'Yorum', job: 'İş ilanı', message: 'Özel yazışma', profile: 'Sakin profili', business: 'İşletme' };
  var REP = { open: ['Açık', 'warn'], reviewing: ['İnceleniyor', 'info'], resolved: ['Çözüldü', 'ok'], rejected: ['Reddedildi', 'mute'] };
  function repBadge(s) { var r = REP[s] || [s || '—', 'info']; return UI.badge(r[0], r[1]); }
  function isOpen(r) { return r.status === 'open' || r.status === 'reviewing'; }

  /* İçerik üzerinde işlem (gizle / kaldır / geri yükle) */
  var MOD = {
    hide: { title: 'İçerik gizlensin mi?', ok: 'Gizle', done: 'İçerik gizlendi.' },
    remove: { title: 'İçerik kaldırılsın mı?', ok: 'Kaldır', tone: 'danger', done: 'İçerik kaldırıldı.' },
    restore: { title: 'İçerik geri yüklensin mi?', ok: 'Geri yükle', done: 'İçerik yeniden yayında.' }
  };
  MHA.act('mod-content', async function (el) {
    var m = MOD[el.dataset.m];
    if (!m) return;
    var c = await UI.confirm({ title: m.title, body: el.dataset.m === 'restore' ? 'İçerik herkese yeniden görünür olur.' : 'Yazara bir bildirim gider.', ok: m.ok, tone: m.tone, reason: el.dataset.m === 'restore' ? null : { label: 'Gerekçe', value: 'Topluluk kuralları' } });
    if (!c.ok) return;
    var res = await MHA.run(el, function () { return MHA.rpc('admin_moderate_content', { p_target_type: el.dataset.type, p_target_id: el.dataset.target, p_action: el.dataset.m, p_reason: c.reason || null }); }, m.done);
    if (res.ok) reload(['reports', 'posts', 'reviews']);
  });
  MHA.act('report-set', async function (el) {
    var resolved = el.dataset.s === 'resolved';
    var c = await UI.confirm({ title: resolved ? 'Şikâyet çözüldü olarak işaretlensin mi?' : 'Şikâyet reddedilsin mi?', body: resolved ? 'Şikâyet kapatılır; gerekli işlemi yaptığından emin ol.' : 'Şikâyet haksız bulunur ve kapatılır.', ok: resolved ? 'Çözüldü' : 'Reddet', tone: resolved ? '' : 'danger', reason: { label: 'Moderatör notu', placeholder: 'İsteğe bağlı' } });
    if (!c.ok) return;
    var res = await MHA.run(el, function () { return MHA.rpc('admin_update_report', { p_id: el.dataset.id, p_status: el.dataset.s, p_note: c.reason || null }); }, 'Şikâyet güncellendi.');
    if (res.ok) reload(['reports', 'metrics']);
  });
  MHA.act('review-set', async function (el) {
    var dec = el.dataset.dec;
    var copy = {
      approve: { title: 'İçerik yayınlansın mı?', body: 'İçerik filtreye takılmış olsa da yayına alınır.', ok: 'Yayınla', done: 'İçerik yayınlandı.' },
      reject: { title: 'İçerik gizli tutulsun mu?', body: 'İçerik yayınlanmaz, yazar bilgilendirilir.', ok: 'Gizli tut', tone: 'danger', done: 'İçerik gizli tutuldu.' },
      ban: { title: 'Hesap 30 gün dondurulsun mu?', body: 'İçerik gizli kalır ve yazar 30 gün boyunca giriş yapamaz.', ok: 'Hesabı dondur', tone: 'danger', done: 'Hesap 30 gün donduruldu.' }
    }[dec];
    if (!copy) return;
    if (dec !== 'approve') {
      var c = await UI.confirm({ title: copy.title, body: copy.body, ok: copy.ok, tone: copy.tone });
      if (!c.ok) return;
    }
    var res = await MHA.run(el, function () { return MHA.rpc('admin_review_moderation', { p_review_id: el.dataset.id, p_decision: dec }); }, copy.done);
    if (res.ok) { if (dec === 'ban') MHA.audit('user_ban', 'review:' + el.dataset.id); reload(['reviews', 'posts', 'reports', 'profiles']); }
  });

  /* Filtre kelimeleri */
  MHA.act('term-add', async function (el) {
    var input = document.getElementById('adm-term-input'), sel = document.getElementById('adm-term-action');
    var word = input ? input.value.trim() : '';
    if (!word) { UI.toast('Eklenecek kelimeyi yaz.', 'warn'); if (input) input.focus(); return; }
    var res = await MHA.run(el, function () { return MHA.rpc('admin_add_moderation_term', { p_term: word, p_action: sel ? sel.value : 'block' }); }, '“' + word + '” filtreye eklendi.');
    if (res.ok) { MHA.audit('moderation_term_add', word); reload(['terms']); }
  });
  MHA.act('term-del', async function (el) {
    var c = await UI.confirm({ title: 'Filtre kelimesi kaldırılsın mı?', body: '“<b>' + esc(el.dataset.term) + '</b>” artık içerikleri engellemeyecek.', ok: 'Kaldır', tone: 'danger' });
    if (!c.ok) return;
    var res = await MHA.run(el, function () { return MHA.rpc('admin_delete_moderation_term', { p_term: el.dataset.term }); }, 'Filtre kelimesi kaldırıldı.');
    if (res.ok) { MHA.audit('moderation_term_delete', el.dataset.term); reload(['terms']); }
  });
  MHA.act('term-seed', async function (el) {
    var c = await UI.confirm({ title: 'Varsayılan filtreler oluşturulsun mu?', body: 'Hazır küfür, spam ve dolandırıcılık terimleri eklenir; mevcut olanlar güncellenir. Elle eklediklerin silinmez.', ok: 'Oluştur' });
    if (!c.ok) return;
    var res = await MHA.run(el, function () { return MHA.rpc('admin_seed_moderation_terms', {}); });
    if (res.ok) { UI.toast((U.num(res.value) || 0) + ' varsayılan filtre eklendi/güncellendi.', 'ok'); MHA.audit('moderation_terms_seed'); reload(['terms']); }
  });

  var DM_ACTIONS = [
    ['warn_org', 'İşletmeyi / kurumu uyar'],
    ['restrict_7', 'İşletmeyi 7 gün mesajdan kısıtla'],
    ['restrict_perm', 'İşletmeyi kalıcı olarak mesajdan kısıtla'],
    ['lift', 'İşletme kısıtlamasını kaldır'],
    ['revoke_staff', 'Kurum personelinin mesaj iznini kaldır'],
    ['warn_resident', 'Sakini uyar'],
    ['dismiss', 'Şikâyeti reddet (yaptırım yok)']
  ];
  async function dmSanction(id, el) {
    var c = await UI.confirm({ title: 'Yazışmaya yaptırım uygula', body: 'Seçtiğin işlem ilgili hesaba bildirim olarak iletilir ve denetim günlüğüne yazılır. Kademe: uyarı → 7 gün kısıtlama → kalıcı kısıtlama → hesabı askıya alma.', ok: 'Uygula', tone: 'danger',
      select: { label: 'İşlem', options: DM_ACTIONS, value: 'warn_org' }, reason: { label: 'Not / gerekçe', placeholder: 'Kısa gerekçe (hesap sahibine iletilir)' } });
    if (!c.ok) return;
    try {
      var msg = await MHA.rpc('admin_dm_sanction', { p_report_id: id, p_action: c.select || c.value || 'warn_org', p_note: c.reason || null });
      UI.toast(msg || 'İşlem uygulandı.', 'ok');
      reload(['reports']);
    } catch (e) { UI.toast(e.message || 'İşlem uygulanamadı.', 'bad'); }
  }
  MHA.act('dm-sanction', function (el) { return dmSanction(el.dataset.id, el); });
  MHA.act('dm-view', async function (el) {
    var v;
    try { v = await MHA.rpc('admin_dm_report_view', { p_report_id: el.dataset.id }); }
    catch (e) { UI.toast(e.message || 'Yazışma açılamadı.', 'bad'); return; }
    var msgs = (v && v.messages) || [];
    var html = '<div class="adm-callout">Bu görüntüleme denetim günlüğüne kaydedildi. Yalnızca şikâyet anına kadarki son 20 mesaj gösterilir.' + (v.restricted_until ? '<br><b>İşletme şu an kısıtlı:</b> ' + esc(U.dateTime(v.restricted_until)) : '') + '</div>' +
      '<p style="margin:10px 0 6px"><b>Sakin:</b> ' + esc(v.resident_name || '—') + ' (' + esc(v.resident_no || '—') + ') · <b>' + (v.org_kind === 'institution' ? 'Kurum' : 'İşletme') + ':</b> ' + esc(v.org_name || '—') + ' · <b>Şikâyet eden taraf:</b> ' + (v.reporter_side === 'resident' ? 'sakin' : 'kurum/işletme') + '</p>' +
      '<div style="max-height:46vh;overflow:auto;border:1px solid var(--line,#e3e3e3);border-radius:10px;padding:8px">' + (msgs.length ? msgs.map(function (m) {
        return '<div style="margin:6px 0"><small>' + esc(U.dateTime(m.created_at)) + ' · ' + (m.side === 'resident' ? 'Sakin' : esc(v.org_name || 'Kurum') + ' (gönderen: ' + esc(m.sender || '—') + ')') + '</small><div style="white-space:pre-wrap">' + (m.deleted ? '<i>Bu mesaj gönderen tarafından silindi.</i>' : esc(m.body || '')) + '</div></div>';
      }).join('') : '<i>Mesaj yok.</i>') + '</div>';
    var c = await UI.confirm({ title: 'Şikâyet edilen yazışma', body: html, ok: 'Yaptırım uygula' });
    if (c.ok) dmSanction(el.dataset.id, el);
  });

  function reportItem(r) {
    var tgt = { type: r.target_type, target: r.target_id };
    return '<article class="adm-item"><div class="adm-itemtop"><div><div class="adm-eyebrow">' + esc(TYPE[r.target_type] || r.target_type) + ' · ' + U.nf(r.report_count) + ' şikâyet</div><h3>' + esc(r.reason) + '</h3>' +
      '<div class="adm-meta">Şikâyet eden: ' + esc(r.reporter_name || '—') + ' (' + esc(r.reporter_no || '—') + ') · ' + esc(U.dateTime(r.created_at)) + '</div></div><div class="adm-badges">' + repBadge(r.status) + '</div></div>' +
      (r.preview ? '<div class="adm-quote">' + esc(r.preview) + '</div>' : '') +
      '<div class="adm-meta" style="margin-top:8px">İçerik sahibi: <b>' + esc(U.publicName(r.author_name)) + '</b> · ' + esc(r.author_no || '—') + (r.note ? '<br>Not: ' + esc(r.note) : '') + '</div>' +
      '<div class="adm-actions" style="margin-top:12px">' + (r.target_type === 'message'
        ? UI.btn('Yazışmayı aç', 'dm-view', { id: r.id }) + UI.btn('Yaptırım', 'dm-sanction', { id: r.id }, { tone: 'ghost danger' })
        : (r.target_type === 'profile' || r.target_type === 'business') ? ''
        : UI.btn('Gizle', 'mod-content', Object.assign({ m: 'hide' }, tgt)) + UI.btn('Kaldır', 'mod-content', Object.assign({ m: 'remove' }, tgt), { tone: 'ghost danger' }) + UI.btn('Geri yükle', 'mod-content', Object.assign({ m: 'restore' }, tgt), { tone: 'ghost' })) +
      (isOpen(r) ? UI.btn('Çözüldü', 'report-set', { id: r.id, s: 'resolved' }, { tone: 'ghost', icon: 'check' }) + UI.btn('Reddet', 'report-set', { id: r.id, s: 'rejected' }, { tone: 'ghost' }) : '') +
      (r.author_id ? UI.btn('Yazar profili', 'open-profile', { id: r.author_id }, { tone: 'ghost' }) : '') + '</div></article>';
  }
  function reviewItem(r) {
    return '<article class="adm-item"><div class="adm-itemtop">' + UI.person(r.author_name || 'Bilinmeyen kullanıcı', r.author_no, U.dateTime(r.created_at)) + '<div class="adm-badges">' + UI.badge(TYPE[r.target_type] || r.target_type, 'warn') + '</div></div>' +
      '<div class="adm-quote">' + esc(r.preview || 'İçerik önizlemesi yok.') + '</div><div class="adm-callout"><b>Sebep:</b> ' + esc(r.reason || '—') + '</div>' +
      '<div class="adm-actions" style="margin-top:12px">' + UI.btn('Yayınla', 'review-set', { id: r.id, dec: 'approve' }, { icon: 'check' }) + UI.btn('Gizli tut', 'review-set', { id: r.id, dec: 'reject' }, { tone: 'ghost' }) + UI.btn('Hesabı dondur', 'review-set', { id: r.id, dec: 'ban' }, { tone: 'ghost danger' }) +
      (r.author_id ? UI.btn('Profil', 'open-profile', { id: r.author_id }, { tone: 'ghost' }) : '') + '</div></article>';
  }

  MHA.view({
    id: 'moderation', group: 'guven', title: 'Moderasyon', icon: 'shield', eyebrow: 'Güven ve destek',
    desc: 'Şikâyetleri, otomatik engellenen içerikleri ve filtre kelimelerini yönet.',
    needs: ['reports', 'reviews', 'terms'],
    render: function () {
      var reports = d('reports'), reviews = d('reviews'), terms = d('terms'), q = UI.q();
      var openRep = reports.filter(isOpen);
      var tab = UI.f('modTab', reviews.length ? 'reviews' : 'reports');
      var seg = UI.seg('modTab', [{ v: 'reports', label: 'Şikâyetler', n: openRep.length }, { v: 'reviews', label: 'Otomatik engeller', n: reviews.length }, { v: 'terms', label: 'Filtre kelimeleri' }], reviews.length ? 'reviews' : 'reports');
      var body;
      if (tab === 'reviews') {
        var rv = reviews.filter(function (r) { return U.match(q, [r.preview, r.reason, r.author_name, r.author_no]); }).sort(function (a, b) { return new Date(a.created_at) - new Date(b.created_at); });
        body = '<div class="adm-toolbar">' + UI.search('İçerik, sebep veya yazar ara…') + '<span class="adm-count">' + rv.length + ' içerik</span></div>' +
          '<p class="adm-note" style="margin-bottom:12px">Anahtar kelime veya IBAN filtresine takılan içerikler. Yayınlayabilir, gizli tutabilir veya yazarın hesabını 30 gün dondurabilirsin.</p>' +
          (rv.length ? '<div class="adm-list">' + rv.map(reviewItem).join('') + '</div>' : UI.empty('Bekleyen otomatik engel yok', 'Filtreye takılan içerikler burada incelenir.'));
      } else if (tab === 'terms') {
        var tf = UI.f('termF', 'all');
        var tr = terms.filter(function (t) {
          if (tf === 'block' && t.action !== 'block') return false;
          if (tf === 'flag' && t.action !== 'flag') return false;
          return U.match(q, [t.term, CAT[t.category], t.category]);
        });
        var cols = [
          { k: 'term', label: 'Kelime / ifade', cls: 'wide', sort: true, html: function (t) { return '<b>' + esc(t.term) + '</b>'; } },
          { k: 'action', label: 'İşlem', sort: true, html: function (t) { return t.action === 'flag' ? UI.badge('İncelemeye al', 'info') : UI.badge('Gizle', 'bad'); } },
          { k: 'category', label: 'Kategori', sort: true, html: function (t) { return esc(CAT[t.category] || t.category || 'Genel'); } },
          { k: 'auto_generated', label: 'Kaynak', sort: function (t) { return t.auto_generated ? 1 : 0; }, html: function (t) { return t.auto_generated ? UI.badge('Varsayılan', 'mute') : UI.badge('Elle', 'ok'); } },
          { k: 'del', label: '', cls: 'r', html: function (t) { return UI.btn('Kaldır', 'term-del', { term: t.term }, { tone: 'ghost danger' }); } }
        ];
        body = '<div class="adm-panel" style="margin-bottom:14px"><div class="adm-panelhead"><div><div class="adm-eyebrow">Yeni filtre</div><h3>Kelime ekle</h3></div></div>' +
          '<p class="adm-note" style="margin-bottom:10px">Eşleşen yeni gönderi ve yorumlar otomatik gizlenir veya incelemeye alınır. IBAN numaraları ayrıca otomatik engellenir.</p>' +
          '<div class="adm-inline"><input class="adm-input" id="adm-term-input" maxlength="60" placeholder="Kelime veya ifade" autocomplete="off" aria-label="Kelime veya ifade"><select class="adm-select" id="adm-term-action" aria-label="İşlem"><option value="block">Gizle</option><option value="flag">İncelemeye al</option></select>' +
          UI.btn('Ekle', 'term-add', null, { sm: false }) + UI.btn('Varsayılan filtreleri oluştur', 'term-seed', null, { tone: 'ghost', sm: false }) + '</div></div>' +
          '<div class="adm-toolbar">' + UI.search('Filtrelerde ara…') + '<span class="adm-count">' + tr.length + ' / ' + terms.length + ' terim</span></div>' +
          '<div class="adm-toolbar">' + UI.chips('termF', [{ v: 'all', label: 'Tümü', n: terms.length }, { v: 'block', label: 'Gizle', n: terms.filter(function (t) { return t.action === 'block'; }).length }, { v: 'flag', label: 'İncelemeye al', n: terms.filter(function (t) { return t.action === 'flag'; }).length }], 'all') + '</div>' +
          UI.table({ id: 'terms', cols: cols, rows: tr, sort: 'term', dir: 1, pageSize: 30, emptyTitle: 'Filtre kelimesi yok', emptyText: 'Yukarıdan ekle ya da varsayılan filtreleri oluştur.' });
      } else {
        var rf = UI.f('repF', openRep.length ? 'open' : 'all');
        var rr = reports.filter(function (r) {
          if (rf === 'open' && !isOpen(r)) return false;
          if (rf === 'resolved' && r.status !== 'resolved') return false;
          if (rf === 'rejected' && r.status !== 'rejected') return false;
          return U.match(q, [r.reason, r.note, r.preview, r.reporter_name, r.reporter_no, r.author_name, r.author_no]);
        });
        var lim = UI.limit('rep', 30);
        body = '<div class="adm-toolbar">' + UI.search('Sebep, içerik veya kullanıcı ara…') + '<span class="adm-count">' + rr.length + ' şikâyet</span></div><div class="adm-toolbar">' +
          UI.chips('repF', [{ v: 'open', label: 'Bekleyen', n: openRep.length }, { v: 'resolved', label: 'Çözüldü', n: reports.filter(function (r) { return r.status === 'resolved'; }).length }, { v: 'rejected', label: 'Reddedildi', n: reports.filter(function (r) { return r.status === 'rejected'; }).length }, { v: 'all', label: 'Tümü', n: reports.length }], openRep.length ? 'open' : 'all') + '</div>' +
          (rr.length ? '<div class="adm-list">' + rr.slice(0, lim).map(reportItem).join('') + '</div>' + UI.more('rep', lim, rr.length, 30) : UI.empty('Şikâyet yok', 'Yeni şikâyetler burada listelenir.'));
      }
      var kpis = '<div class="adm-kpis">' + UI.kpi({ label: 'Açık şikâyet', value: U.nf(openRep.length), tone: openRep.length ? 'warn' : 'neutral' }) + UI.kpi({ label: 'Otomatik engel', value: U.nf(reviews.length), tone: reviews.length ? 'warn' : 'neutral' }) +
        UI.kpi({ label: 'Filtre kelimesi', value: U.nf(terms.length) }) + UI.kpi({ label: 'Çözülen şikâyet', value: U.nf(reports.filter(function (r) { return r.status === 'resolved'; }).length), tone: 'ok' }) + '</div>';
      return { html: kpis + '<div class="adm-toolbar">' + seg + '</div>' + body };
    }
  });

  /* ═══ SAKİN DOĞRULAMALARI ══════════════════════ */
  MHA.act('ver-approve', async function (el) {
    var c = await UI.confirm({ title: 'Sakin onayı verilsin mi?', body: 'Üye “Onaylı sakin” rozeti alır ve bilgilendirme e-postası gönderilir.', ok: 'Onayla' });
    if (!c.ok) return;
    var pid = el.dataset.profile;
    var res = await MHA.run(el, async function () {
      await MHA.rpc('review_resident_verification', { p_verification_id: el.dataset.id, p_approved: true, p_note: '' });
      return pid ? MHA.approvalMail('resident', pid) : { ok: true };
    });
    if (!res.ok) return;
    UI.toast(res.value.ok ? 'Sakin onaylandı, e-posta gönderildi.' : 'Sakin onaylandı ancak e-posta gönderilemedi: ' + res.value.error, res.value.ok ? 'ok' : 'warn', 7000);
    reload(['verifications', 'profiles', 'metrics']);
  });
  MHA.act('ver-reject', async function (el) {
    var c = await UI.confirm({ title: 'Doğrulama reddedilsin mi?', body: 'Başvuru reddedilir; üye yeniden başvurabilir.', ok: 'Reddet', tone: 'danger', reason: { label: 'Red gerekçesi', placeholder: 'İsteğe bağlı' } });
    if (!c.ok) return;
    var res = await MHA.run(el, function () { return MHA.rpc('review_resident_verification', { p_verification_id: el.dataset.id, p_approved: false, p_note: c.reason || '' }); }, 'Doğrulama reddedildi.');
    if (res.ok) reload(['verifications', 'profiles', 'metrics']);
  });

  MHA.view({
    id: 'verification', group: 'guven', title: 'Sakin doğrulamaları', icon: 'verified', eyebrow: 'Güven ve destek',
    desc: 'Mahalle sakini olduğunu belirten üyelerin başvuruları. Onaylı sakin rozeti güvenin temelidir.',
    needs: ['verifications'],
    render: function () {
      var all = d('verifications'), q = UI.q();
      var pend = all.filter(function (x) { return x.status === 'pending'; });
      var f = UI.f('verF', pend.length ? 'pending' : 'all');
      var rows = all.filter(function (r) { return (f === 'all' || r.status === f) && U.match(q, [r.display_name, r.user_no, r.hood_name, r.note, r.review_note]); })
        .sort(function (a, b) { return (a.status === 'pending' ? 0 : 1) - (b.status === 'pending' ? 0 : 1) || (a.status === 'pending' ? new Date(a.applied_at) - new Date(b.applied_at) : new Date(b.applied_at) - new Date(a.applied_at)); });
      var times = all.filter(function (x) { return x.status === 'approved' && x.reviewed_at; }).map(function (x) { return new Date(x.reviewed_at) - new Date(x.applied_at); });
      var med = U.median(times), lim = UI.limit('ver', 30);
      var kpis = '<div class="adm-kpis">' + UI.kpi({ label: 'Bekleyen', value: U.nf(pend.length), tone: pend.length ? 'warn' : 'neutral', sub: pend.length ? 'En eski: ' + U.span(Math.max.apply(null, pend.map(function (x) { return U.ageMs(x.applied_at); }))) : 'Sıra boş' }) +
        UI.kpi({ label: 'Onaylanan', value: U.nf(all.filter(function (x) { return x.status === 'approved'; }).length), tone: 'ok' }) +
        UI.kpi({ label: 'Reddedilen', value: U.nf(all.filter(function (x) { return x.status === 'rejected'; }).length) }) +
        UI.kpi({ label: 'Ortalama onay süresi', value: med == null ? '—' : U.span(med), sub: med == null ? 'Henüz veri yok' : 'Ortanca (medyan)' }) + '</div>';
      var chips = UI.chips('verF', [{ v: 'pending', label: 'Bekleyen', n: pend.length }, { v: 'approved', label: 'Onaylanan', n: all.filter(function (x) { return x.status === 'approved'; }).length }, { v: 'rejected', label: 'Reddedilen', n: all.filter(function (x) { return x.status === 'rejected'; }).length }, { v: 'all', label: 'Tümü', n: all.length }], pend.length ? 'pending' : 'all');
      var items = rows.slice(0, lim).map(function (r) {
        var acts = r.status === 'pending' ? UI.btn('Onayla', 'ver-approve', { id: r.verification_id, profile: r.profile_id }, { icon: 'check' }) + UI.btn('Reddet', 'ver-reject', { id: r.verification_id }, { tone: 'ghost danger' })
          : r.status === 'approved' ? UI.btn('Onayı kaldır', 'p-revoke', { id: r.profile_id }, { tone: 'ghost danger' })
          : r.status === 'rejected' ? UI.btn('Yine de onayla', 'p-grant', { id: r.profile_id }) : '';
        return '<article class="adm-item"><div class="adm-itemtop">' + UI.person(r.display_name, r.user_no, r.hood_name || 'Mahalle yok') + '<div class="adm-badges">' + (r.status === 'pending' ? UI.badge(U.span(U.ageMs(r.applied_at)) + ' bekliyor', U.ageMs(r.applied_at) > 2 * 86400000 ? 'bad' : 'warn') : '') + UI.statusBadge(r.status) + '</div></div>' +
          (r.note ? '<div class="adm-quote">“' + esc(r.note) + '”</div>' : '') + (r.review_note ? '<div class="adm-callout">Not: ' + esc(r.review_note) + '</div>' : '') +
          '<div class="adm-meta" style="margin-top:8px">Başvuru: ' + esc(U.dateTime(r.applied_at)) + (r.reviewed_at ? ' · İnceleme: ' + esc(U.dateTime(r.reviewed_at)) : '') + '</div>' +
          '<div class="adm-actions" style="margin-top:12px">' + acts + UI.btn('Profili gör', 'open-profile', { id: r.profile_id }, { tone: 'ghost' }) + '</div></article>';
      }).join('');
      return {
        html: kpis + '<div class="adm-toolbar">' + UI.search('Ad, MH no veya mahalle ara…') + '<span class="adm-count">' + rows.length + ' başvuru</span></div><div class="adm-toolbar">' + chips + '</div>' +
          (items ? '<div class="adm-list">' + items + '</div>' + UI.more('ver', lim, rows.length, 30) : UI.empty('Başvuru bulunamadı', pend.length === 0 && f === 'pending' ? 'Bekleyen doğrulama yok.' : 'Arama veya süzgeci değiştir.'))
      };
    }
  });

  /* ═══ HESAP KURTARMA ═══════════════════════════ */
  var REC = { 'new': ['Yeni', 'warn'], reviewing: ['İnceleniyor', 'info'], resolved: ['Çözüldü', 'ok'], rejected: ['Reddedildi', 'mute'] };
  var ISSUE = { email_lost: 'E-posta erişimi yok', mfa_lost: '2FA cihazı kayıp', other: 'Diğer erişim sorunu' };
  function recOpen(r) { return r.status === 'new' || r.status === 'reviewing'; }
  function isBanned(r) { return r.banned_until && new Date(r.banned_until) > new Date(); }

  MHA.act('rec-status', async function (el) {
    var s = el.dataset.s, note = null;
    if (s === 'resolved' || s === 'rejected') {
      var c = await UI.confirm({ title: s === 'resolved' ? 'Talep çözüldü olarak işaretlensin mi?' : 'Talep reddedilsin mi?', body: 'Yönetici notu talep kaydında saklanır.', ok: s === 'resolved' ? 'Çözüldü' : 'Reddet', tone: s === 'rejected' ? 'danger' : '', reason: { label: 'Yönetici notu', placeholder: 'İsteğe bağlı' } });
      if (!c.ok) return;
      note = c.reason || null;
    }
    var res = await MHA.run(el, function () { return MHA.rpc('admin_update_recovery_request', { p_id: el.dataset.id, p_status: s, p_note: note }); }, 'Talep güncellendi.');
    if (res.ok) reload(['recovery', 'metrics']);
  });
  MHA.act('rec-sessions', async function (el) {
    var c = await UI.confirm({ title: 'Tüm oturumlar kapatılsın mı?', body: 'Hesap tüm cihazlardan çıkış yapar. Hesap çalındıysa ilk yapılacak işlem budur.', ok: 'Oturumları kapat' });
    if (!c.ok) return;
    var res = await MHA.run(el, function () { return MHA.rpc('admin_revoke_user_sessions', { p_profile_id: el.dataset.profile }); }, 'Tüm oturumlar kapatıldı.');
    if (res.ok) MHA.audit('sessions_revoked', 'profile:' + el.dataset.profile, { via: 'recovery' });
  });
  MHA.act('rec-mfa', async function (el) {
    var c = await UI.confirm({ title: '2 adımlı doğrulama sıfırlansın mı?', body: 'Yalnızca hesap sahibinin kimliğinden emin olduysan sıfırla.', ok: 'Sıfırla', tone: 'danger' });
    if (!c.ok) return;
    var res = await MHA.run(el, function () { return MHA.rpc('admin_reset_user_mfa', { p_profile_id: el.dataset.profile }); }, '2FA ayarları sıfırlandı.');
    if (res.ok) MHA.audit('mfa_reset', 'profile:' + el.dataset.profile, { via: 'recovery' });
  });
  MHA.act('rec-ban', async function (el) {
    var banned = el.dataset.banned === '1';
    var c = await UI.confirm({ title: banned ? 'Dondurma kaldırılsın mı?' : 'Hesap 30 gün dondurulsun mu?', body: banned ? 'Üye yeniden giriş yapabilir.' : 'Üye bu süre boyunca giriş yapamaz.', ok: banned ? 'Kaldır' : 'Dondur', tone: banned ? '' : 'danger' });
    if (!c.ok) return;
    var res = await MHA.run(el, function () { return MHA.rpc('admin_set_user_ban', { p_profile_id: el.dataset.profile, p_banned: !banned }); }, banned ? 'Dondurma kaldırıldı.' : 'Hesap donduruldu.');
    if (res.ok) { MHA.audit(banned ? 'user_unban' : 'user_ban', 'profile:' + el.dataset.profile, { via: 'recovery' }); reload(['recovery']); }
  });

  MHA.view({
    id: 'recovery', group: 'guven', title: 'Hesap kurtarma', icon: 'lifebuoy', eyebrow: 'Güven ve destek',
    desc: 'Giriş yapamayan veya hesabı ele geçirilen üyelerin destek talepleri.',
    needs: ['recovery'],
    render: function () {
      var all = d('recovery'), q = UI.q();
      var open = all.filter(recOpen);
      var f = UI.f('recF', open.length ? 'open' : 'all');
      var rows = all.filter(function (r) {
        if (f === 'open' && !recOpen(r)) return false;
        if (f === 'resolved' && r.status !== 'resolved') return false;
        if (f === 'rejected' && r.status !== 'rejected') return false;
        return U.match(q, [r.reference, r.email, r.contact_email, r.user_no, r.display_name, r.hood, r.details]);
      }).sort(function (a, b) { return (recOpen(a) ? 0 : 1) - (recOpen(b) ? 0 : 1) || new Date(recOpen(a) ? a.created_at : b.created_at) - new Date(recOpen(a) ? b.created_at : a.created_at); });
      var lim = UI.limit('rec', 30);
      var kpis = '<div class="adm-kpis">' + UI.kpi({ label: 'Açık talep', value: U.nf(open.length), tone: open.length ? 'warn' : 'neutral', sub: open.length ? 'En eski: ' + U.span(Math.max.apply(null, open.map(function (x) { return U.ageMs(x.created_at); }))) : 'Sıra boş' }) +
        UI.kpi({ label: 'Çözülen', value: U.nf(all.filter(function (x) { return x.status === 'resolved'; }).length), tone: 'ok' }) + UI.kpi({ label: 'Reddedilen', value: U.nf(all.filter(function (x) { return x.status === 'rejected'; }).length) }) +
        UI.kpi({ label: 'Dondurulmuş hesap', value: U.nf(all.filter(isBanned).length) }) + '</div>';
      var chips = UI.chips('recF', [{ v: 'open', label: 'Açık', n: open.length }, { v: 'resolved', label: 'Çözüldü', n: all.filter(function (x) { return x.status === 'resolved'; }).length }, { v: 'rejected', label: 'Reddedildi', n: all.filter(function (x) { return x.status === 'rejected'; }).length }, { v: 'all', label: 'Tümü', n: all.length }], open.length ? 'open' : 'all');
      var items = rows.slice(0, lim).map(function (r) {
        var st = REC[r.status] || [r.status, 'info'], banned = isBanned(r);
        var contact = r.contact_email && r.contact_email !== r.email ? '<br>Alternatif e-posta: <a href="mailto:' + esc(r.contact_email) + '">' + esc(r.contact_email) + '</a>' : '';
        return '<article class="adm-item"><div class="adm-itemtop"><div><div class="adm-eyebrow">' + esc(r.reference) + '</div><h3>' + esc(ISSUE[r.issue] || 'Hesap çalındı') + ' · ' + esc(r.email) + '</h3>' +
          '<div class="adm-meta">' + (r.display_name ? esc(r.display_name) + ' · ' : '') + (r.user_no ? esc(r.user_no) + ' · ' : '') + (r.hood ? esc(r.hood) + ' · ' : '') + 'Talep: ' + esc(U.dateTime(r.created_at)) + contact + '</div></div>' +
          '<div class="adm-badges">' + UI.badge(st[0], st[1]) + (banned ? UI.badge('Donduruldu', 'bad') : '') + UI.badge(r.profile_id ? 'Profil eşleşti' : 'Profil eşleşmedi', r.profile_id ? 'ok' : 'warn') + '</div></div>' +
          '<div class="adm-quote">' + esc(r.details || '—') + '</div>' + (r.admin_note ? '<div class="adm-callout"><b>Not:</b> ' + esc(r.admin_note) + '</div>' : '') +
          '<div class="adm-actions" style="margin-top:12px">' +
          (r.profile_id ? UI.btn('Oturumları kapat', 'rec-sessions', { profile: r.profile_id }) + UI.btn('2FA sıfırla', 'rec-mfa', { profile: r.profile_id }, { tone: 'ghost' }) + UI.btn(banned ? 'Dondurmayı kaldır' : 'Hesabı dondur', 'rec-ban', { profile: r.profile_id, banned: banned ? '1' : '0' }, { tone: 'ghost' + (banned ? '' : ' danger') }) + UI.btn('Profili gör', 'open-profile', { id: r.profile_id }, { tone: 'ghost' }) : '') +
          (r.status === 'new' ? UI.btn('İncelemeye al', 'rec-status', { id: r.id, s: 'reviewing' }, { tone: 'ghost' }) : '') +
          (recOpen(r) ? UI.btn('Çözüldü', 'rec-status', { id: r.id, s: 'resolved' }, { tone: 'ghost', icon: 'check' }) + UI.btn('Reddet', 'rec-status', { id: r.id, s: 'rejected' }, { tone: 'ghost' }) : '') + '</div></article>';
      }).join('');
      return {
        html: kpis + '<div class="adm-toolbar">' + UI.search('Referans, e-posta, MH no veya açıklama ara…') + '<span class="adm-count">' + rows.length + ' talep</span></div><div class="adm-toolbar">' + chips + '</div>' +
          (items ? '<div class="adm-list">' + items + '</div>' + UI.more('rec', lim, rows.length, 30) : UI.empty('Kurtarma talebi yok', 'Yeni talepler burada listelenir.'))
      };
    }
  });
})();
