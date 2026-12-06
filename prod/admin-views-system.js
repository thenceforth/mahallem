/* Mahallemiz Yönetim — Denetim günlüğü, E-posta ve bülten, Sistem sağlığı */
(function () {
  'use strict';
  var MHA = window.MHA, U = MHA.u, S = MHA.state, UI = MHA.ui, esc = U.esc, d = MHA.d;
  var BASE = String(MHA.cfg.supabaseUrl || '').replace(/\/$/, '');

  /* ═══ DENETİM GÜNLÜĞÜ ══════════════════════════ */
  var ACT = {
    hide: 'İçerik gizlendi', remove: 'İçerik kaldırıldı', restore: 'İçerik geri yüklendi', ban: 'Hesap donduruldu', approve: 'İçerik yayınlandı', reject: 'İçerik gizli tutuldu',
    lead_status: 'Kurumsal talep durumu', sessions_revoked: 'Oturumlar kapatıldı', mfa_reset: '2FA sıfırlandı', user_ban: 'Hesap donduruldu', user_unban: 'Dondurma kaldırıldı',
    institution_boundary: 'Uyarı sınırı değişti', institution_member_add: 'Kurum yetkilisi eklendi', institution_member_remove: 'Kurum yetkilisi çıkarıldı', institution_transfer_owner: 'Kurum sahipliği devredildi',
    document_viewed: 'Belge görüntülendi', moderation_term_add: 'Filtre kelimesi eklendi', moderation_term_delete: 'Filtre kelimesi silindi', moderation_terms_seed: 'Varsayılan filtreler oluşturuldu', admin_action: 'Yönetici işlemi'
  };
  var TGT = { post: 'Gönderi', comment: 'Yorum', profile: 'Üye', institution: 'Kurum', review: 'İnceleme' };
  function actLabel(a) { return ACT[a] || String(a || '—').replace(/_/g, ' '); }
  function targetHtml(t) {
    var m = /^(post|comment|profile|institution|review):(.+)$/.exec(t || '');
    if (!m) return esc(t || '—');
    var label = TGT[m[1]] + ' · ' + m[2].slice(0, 8);
    return m[1] === 'profile' ? UI.btn(label, 'open-profile', { id: m[2] }, { tone: 'ghost' }) : esc(label);
  }
  function detailText(v) {
    if (!v) return '';
    var s = String(v);
    if (s.charAt(0) === '{') {
      try {
        var o = JSON.parse(s), parts = Object.keys(o).map(function (k) { return k + ': ' + (typeof o[k] === 'object' ? JSON.stringify(o[k]) : o[k]); });
        s = parts.join(' · ');
      } catch (e) { /* ham metin kalsın */ }
    }
    return s === '' || s === '{}' ? '' : (s.length > 160 ? s.slice(0, 160) + '…' : s);
  }
  function auditRows() {
    var f = UI.f('auditF', 'all'), q = UI.q();
    return d('audit').filter(function (r) {
      if (f !== 'all' && r.source !== f) return false;
      return U.match(q, [r.actor_name, r.actor_no, actLabel(r.action), r.action, r.target, r.detail]);
    });
  }
  MHA.act('audit-csv', function () {
    var rows = [['Zaman', 'Yönetici', 'MH No', 'Kaynak', 'İşlem', 'Hedef', 'Ayrıntı']];
    auditRows().forEach(function (r) { rows.push([U.dateTime(r.occurred_at), r.actor_name || '', r.actor_no || '', r.source === 'moderation' ? 'Moderasyon' : 'Yönetici', actLabel(r.action), r.target || '', detailText(r.detail)]); });
    U.csv('mahallemiz-denetim-gunlugu.csv', rows);
  });

  MHA.view({
    id: 'audit', group: 'sistem', title: 'Denetim günlüğü', icon: 'scroll', eyebrow: 'Sistem',
    desc: 'Yöneticilerin yaptığı moderasyon ve yönetim işlemleri. Kim, ne zaman, neye dokundu.',
    lazy: ['audit'], needs: ['audit'],
    render: function () {
      var all = d('audit'), rows = auditRows();
      var cols = [
        { k: 'occurred_at', label: 'Zaman', cls: 'nw', sort: true, html: function (r) { return esc(U.dateTime(r.occurred_at)); } },
        { k: 'actor_name', label: 'Yönetici', sort: true, html: function (r) { return r.actor_id ? UI.person(r.actor_name || 'Yönetici', r.actor_no) : '<span class="adm-meta">Sistem</span>'; } },
        { k: 'action', label: 'İşlem', sort: function (r) { return actLabel(r.action); }, html: function (r) { return '<b>' + esc(actLabel(r.action)) + '</b>' + (r.source === 'moderation' ? ' ' + UI.badge('Moderasyon', 'info') : ''); } },
        { k: 'target', label: 'Hedef', html: function (r) { return targetHtml(r.target); } },
        { k: 'detail', label: 'Ayrıntı', cls: 'wide', html: function (r) { return '<span class="adm-meta">' + esc(detailText(r.detail)) + '</span>'; } }
      ];
      return {
        actions: UI.btn('CSV indir', 'audit-csv', null, { tone: 'ghost', icon: 'download' }),
        html: '<div class="adm-toolbar">' + UI.search('Yönetici, işlem veya hedef ara…') + '<span class="adm-count">' + rows.length + ' / ' + all.length + ' kayıt</span></div><div class="adm-toolbar">' +
          UI.chips('auditF', [{ v: 'all', label: 'Tümü', n: all.length }, { v: 'moderation', label: 'Moderasyon', n: all.filter(function (r) { return r.source === 'moderation'; }).length }, { v: 'audit', label: 'Yönetim işlemleri', n: all.filter(function (r) { return r.source === 'audit'; }).length }], 'all') + '</div>' +
          UI.table({ id: 'audit', cols: cols, rows: rows, sort: 'occurred_at', dir: -1, pageSize: 30, emptyTitle: 'Kayıt yok', emptyText: 'Yönetici işlemleri yapıldıkça burada listelenir. Son 300 kayıt gösterilir.' })
      };
    }
  });

  /* ═══ E-POSTA VE BÜLTEN ════════════════════════ */
  var NEWS = { pending: ['Onay bekliyor', 'warn'], confirmed: ['Onaylı', 'ok'], unsubscribed: ['Ayrıldı', 'mute'] };
  var REF = { business: 'İşletme onayı', institution: 'Kurum onayı', resident: 'Sakin onayı' };
  MHA.act('news-csv', function () {
    var m = d('mail'), rows = [['E-posta', 'Ad', 'Durum', 'Kaynak', 'Kayıt', 'Onay', 'Ayrılma']];
    (m.subscribers || []).forEach(function (s) { rows.push([s.email, s.name || '', (NEWS[s.status] || [s.status])[0], s.source || '', U.dateTime(s.created_at), U.dateTime(s.confirmed_at), U.dateTime(s.unsubscribed_at)]); });
    U.csv('mahallemiz-bulten-aboneleri.csv', rows);
  });

  MHA.view({
    id: 'mail', group: 'sistem', title: 'E-posta ve bülten', icon: 'mail', eyebrow: 'Sistem',
    desc: 'Giden onay e-postaları, bülten aboneleri ve hareketsiz hesap uyarıları.',
    lazy: ['mail'], needs: ['mail'],
    render: function () {
      var m = d('mail') || {}, qd = m.queue || {}, nl = m.newsletter || {}, q = UI.q();
      var tab = UI.f('mailTab', 'queue');
      var inact = m.inactivity || [];
      var seg = UI.seg('mailTab', [{ v: 'queue', label: 'E-posta kuyruğu', n: U.num(qd.failed) }, { v: 'news', label: 'Bülten aboneleri' }, { v: 'inactive', label: 'Hareketsiz hesaplar', n: inact.length }], 'queue');
      var kpis = '<div class="adm-kpis">' + UI.kpi({ label: 'Gönderilen e-posta', value: U.nf(qd.sent), sub: U.nf(qd.total) + ' kayıttan', tone: 'ok' }) + UI.kpi({ label: 'Bekleyen', value: U.nf(qd.pending), tone: U.num(qd.pending) ? 'warn' : 'neutral' }) +
        UI.kpi({ label: 'Hatalı', value: U.nf(qd.failed), tone: U.num(qd.failed) ? 'bad' : 'neutral', sub: U.num(qd.failed) ? 'Kontrol et' : 'Sorun yok' }) +
        UI.kpi({ label: 'Bülten abonesi', value: U.nf(nl.confirmed), sub: U.nf(nl.pending) + ' onay bekliyor · ' + U.nf(nl.unsubscribed) + ' ayrıldı' }) +
        UI.kpi({ label: 'Haftalık özet', value: U.nf(m.digest_enabled), sub: 'Özet isteyen üye' }) + '</div>';
      var body;
      if (tab === 'news') {
        var nf = UI.f('newsF', 'all');
        var subs = (m.subscribers || []).filter(function (s) { return (nf === 'all' || s.status === nf) && U.match(q, [s.email, s.name, s.source]); });
        var cols = [
          { k: 'email', label: 'E-posta', cls: 'wide', sort: true, html: function (s) { return '<b>' + esc(s.email) + '</b>' + (s.name ? '<br><span class="adm-meta">' + esc(s.name) + '</span>' : ''); } },
          { k: 'status', label: 'Durum', sort: true, html: function (s) { var x = NEWS[s.status] || [s.status, 'info']; return UI.badge(x[0], x[1]); } },
          { k: 'source', label: 'Kaynak', sort: true, html: function (s) { return esc(s.source || '—'); } },
          { k: 'created_at', label: 'Kayıt', cls: 'nw', sort: true, html: function (s) { return esc(U.date(s.created_at)); } },
          { k: 'confirmed_at', label: 'Onay', cls: 'nw', sort: true, html: function (s) { return esc(U.date(s.confirmed_at)); } }
        ];
        body = '<div class="adm-toolbar">' + UI.search('E-posta veya ad ara…') + '<span class="adm-count">' + subs.length + ' abone</span>' + UI.btn('CSV indir', 'news-csv', null, { tone: 'ghost', icon: 'download' }) + '</div><div class="adm-toolbar">' +
          UI.chips('newsF', [{ v: 'all', label: 'Tümü', n: (m.subscribers || []).length }, { v: 'confirmed', label: 'Onaylı', n: U.num(nl.confirmed) }, { v: 'pending', label: 'Onay bekliyor', n: U.num(nl.pending) }, { v: 'unsubscribed', label: 'Ayrıldı', n: U.num(nl.unsubscribed) }], 'all') + '</div>' +
          UI.table({ id: 'news', cols: cols, rows: subs, sort: 'created_at', dir: -1, emptyTitle: 'Abone yok', emptyText: 'Bülten formundan kayıt oldukça burada listelenir. Son 100 kayıt gösterilir.' });
      } else if (tab === 'inactive') {
        var ST = { warned: ['İlk uyarı', 'warn'], final_warned: ['Son uyarı', 'bad'], pending: ['Bekliyor', 'info'] };
        var ir = inact.filter(function (n) { return U.match(q, [n.display_name, n.email, n.status]); });
        var icols = [
          { k: 'display_name', label: 'Üye', cls: 'wide', sort: true, html: function (n) { return '<b>' + esc(U.publicName(n.display_name)) + '</b><br><span class="adm-meta">' + esc(n.email || '') + '</span>'; } },
          { k: 'status', label: 'Durum', sort: true, html: function (n) { var x = ST[n.status] || [n.status || '—', 'info']; return UI.badge(x[0], x[1]); } },
          { k: 'last_seen_at', label: 'Son görülme', cls: 'nw', sort: true, html: function (n) { return esc(U.date(n.last_seen_at)); } },
          { k: 'first_warned_at', label: 'İlk uyarı', cls: 'nw', sort: true, html: function (n) { return esc(U.date(n.first_warned_at)); } },
          { k: 'final_warned_at', label: 'Son uyarı', cls: 'nw', sort: true, html: function (n) { return esc(U.date(n.final_warned_at)); } },
          { k: 'delete_after', label: 'Silinme tarihi', cls: 'nw', sort: true, html: function (n) { return '<b>' + esc(U.date(n.delete_after)) + '</b>' + (n.last_error ? '<br><span class="adm-meta" style="color:var(--red)">' + esc(n.last_error) + '</span>' : ''); } }
        ];
        body = '<p class="adm-note" style="margin-bottom:12px">Uzun süre giriş yapmayan hesaplara önce uyarı gönderilir, süre dolunca hesap otomatik silinir. Silinme tarihi yaklaşan hesapları buradan izleyebilirsin.</p><div class="adm-toolbar">' + UI.search('Ad veya e-posta ara…') + '<span class="adm-count">' + ir.length + ' hesap</span></div>' +
          UI.table({ id: 'inact', cols: icols, rows: ir, sort: 'delete_after', dir: 1, emptyTitle: 'Hareketsiz hesap bildirimi yok', emptyText: 'Şu anda uyarı gönderilmiş hareketsiz hesap bulunmuyor.' });
      } else {
        var recent = (m.recent || []).filter(function (e) { return U.match(q, [e.subject, REF[e.ref_type] || e.ref_type, e.last_error]); });
        var ecols = [
          { k: 'subject', label: 'Konu', cls: 'wide', sort: true, html: function (e) { return '<b>' + esc(e.subject || '—') + '</b>' + (e.last_error ? '<br><span class="adm-meta" style="color:var(--red)">' + esc(e.last_error) + '</span>' : ''); } },
          { k: 'ref_type', label: 'Tür', sort: true, html: function (e) { return esc(REF[e.ref_type] || e.ref_type || '—'); } },
          { k: 'state', label: 'Durum', sort: function (e) { return e.sent_at ? 2 : e.last_error ? 0 : 1; }, html: function (e) { return e.sent_at ? UI.badge('Gönderildi', 'ok') : e.last_error ? UI.badge('Hatalı', 'bad') : UI.badge('Bekliyor', 'warn'); } },
          { k: 'attempts', label: 'Deneme', cls: 'r', sort: true, html: function (e) { return U.nf(e.attempts); } },
          { k: 'created_at', label: 'Oluşturma', cls: 'nw', sort: true, html: function (e) { return esc(U.dateTime(e.created_at)); } }
        ];
        body = '<div class="adm-toolbar">' + UI.search('Konu veya hata ara…') + '<span class="adm-count">Son ' + recent.length + ' e-posta</span></div>' +
          UI.table({ id: 'mailq', cols: ecols, rows: recent, sort: 'created_at', dir: -1, emptyTitle: 'E-posta kaydı yok', emptyText: 'Onay e-postaları gönderildikçe burada listelenir.' });
      }
      return { html: kpis + '<div class="adm-toolbar">' + seg + '</div>' + body };
    }
  });

  /* ═══ SİSTEM SAĞLIĞI ═══════════════════════════ */
  async function timed(list, name, fn) {
    var t = performance.now();
    try { var detail = await fn(); list.push({ name: name, ok: true, ms: Math.round(performance.now() - t), detail: detail }); }
    catch (e) { list.push({ name: name, ok: false, ms: Math.round(performance.now() - t), detail: (e && e.message) || 'Hata' }); }
  }
  MHA.runChecks = async function () {
    var out = [];
    await timed(out, 'Site API', async function () {
      var r = await fetch('/api/health', { cache: 'no-store' });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      var j = await r.json();
      if (!j || !j.ok) throw new Error('Beklenmeyen yanıt');
      return 'Cloudflare Pages Functions çalışıyor';
    });
    await timed(out, 'Kimlik doğrulama', async function () {
      var r = await fetch(BASE + '/auth/v1/health', { headers: { apikey: MHA.cfg.supabaseKey }, cache: 'no-store' });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      var j = await r.json().catch(function () { return {}; });
      return 'Supabase Auth' + (j && j.version ? ' ' + j.version : '') + ' yanıt veriyor';
    });
    await timed(out, 'Veritabanı', async function () { await MHA.rpc('admin_product_metrics'); return 'Yönetici fonksiyonları yanıt veriyor'; });
    var left = S.session && S.session.expires_at ? Math.round(S.session.expires_at - Date.now() / 1000) : null;
    out.push({ name: 'Yönetici oturumu', ok: left == null || left > 0, ms: null, detail: left == null ? 'Süre bilgisi yok' : left > 0 ? 'Erişim anahtarı ' + U.span(left * 1000) + ' sonra yenilenir (otomatik)' : 'Süresi dolmuş; yenileniyor' });
    S.ui.checks = { at: Date.now(), list: out };
    return out;
  };
  MHA.act('sys-check', async function (el) {
    var res = await MHA.run(el, function () { return Promise.all([MHA.runChecks(), MHA.load(['system'], { force: true })]); });
    if (res.ok) { MHA.app.body(); var bad = S.ui.checks.list.filter(function (c) { return !c.ok; }); UI.toast(bad.length ? bad.length + ' kontrol başarısız.' : 'Tüm kontroller başarılı.', bad.length ? 'bad' : 'ok'); }
  });

  /* Veri kalitesi: yüklü verilerden hesaplanır */
  var TESTY = /(^|[\s_.-])(test|deneme|asdf|asd|qwe|xxx|lorem|örnek|ornek|demo)($|[\s_.-]|\d)/i;
  MHA.quality = function () {
    var D = S.data, out = [], profiles = D.profiles || [], bus = D.businesses || [], inst = D.institutions || [], sites = D.sites || [];
    function check(o) { o.count = o.items.length; o.tone = o.count ? (o.severity || 'warn') : 'ok'; out.push(o); }
    function profItems(list) { return list.slice(0, 8).map(function (p) { return { label: U.publicName(p.display_name), sub: p.user_no + (p.hood_name ? ' · ' + p.hood_name : ''), act: 'open-profile', data: { id: p.profile_id } }; }); }
    var kv = profiles.filter(function (p) { return !p.kvkk_current; });
    check({ title: 'KVKK onayı güncel olmayan üyeler', desc: 'Güncel aydınlatma metnini onaylamamış hesaplar.', items: profItems(kv), total: kv.length, severity: 'info', view: 'profiles' });
    var nohood = profiles.filter(function (p) { return !p.hood_name; });
    check({ title: 'Mahallesi seçilmemiş üyeler', desc: 'Mahalle seçmeyen üyeler akışı tam kullanamaz.', items: profItems(nohood), total: nohood.length, severity: 'info', view: 'profiles' });
    var testy = [];
    profiles.forEach(function (p) { if (TESTY.test(p.display_name || '')) testy.push({ label: p.display_name, sub: 'Üye · ' + p.user_no, act: 'open-profile', data: { id: p.profile_id } }); });
    bus.forEach(function (b) { if (TESTY.test(b.name || '')) testy.push({ label: b.name, sub: 'İşletme · ' + MHA.statusLabel(b.status), act: 'go', data: { view: 'business' } }); });
    inst.forEach(function (i) { if (TESTY.test(i.name || '')) testy.push({ label: i.name, sub: 'Kurum · ' + MHA.statusLabel(i.status), act: 'go', data: { view: 'institutions' } }); });
    check({ title: 'Test / deneme kayıtları', desc: 'Canlıya geçmeden temizlenmesi gereken örnek veriler (ad veya işletme adında “test”, “deneme”, “demo” vb.).', items: testy.slice(0, 10), total: testy.length });
    var nodoc = bus.filter(function (b) { return b.status === 'active' && !b.document_path; }).map(function (b) { return { label: b.name, sub: 'İşletme · belge yok', act: 'go', data: { view: 'business' } }; })
      .concat(inst.filter(function (i) { return i.status === 'active' && !i.document_path; }).map(function (i) { return { label: i.name, sub: 'Kurum · belge yok', act: 'go', data: { view: 'institutions' } }; }));
    check({ title: 'Belgesiz onaylı işletme ve kurumlar', desc: 'Onaylanmış ancak vergi levhası / yetki belgesi kayıtlı olmayan başvurular.', items: nodoc.slice(0, 10), total: nodoc.length });
    var late = MHA.queues().filter(function (q) { return q.late; }).map(function (q) { return { label: q.label, sub: q.count + ' kayıt · en eski ' + U.span(q.oldest), act: 'go', data: { view: q.view } }; });
    check({ title: 'Bekleme süresi aşılan iş kuyrukları', desc: 'Hedef inceleme süresini aşan bekleyen kayıtlar.', items: late, total: late.length, severity: 'bad' });
    var nohead = sites.filter(function (s) { return s.published && !s.headline; }).map(function (s) { return { label: s.business_name, sub: s.slug + '.mahallemiz.net · başlık yok', act: 'go', data: { view: 'business' } }; });
    check({ title: 'Başlıksız yayındaki siteler', desc: 'Yayında olup başlık metni girilmemiş mahalle siteleri.', items: nohead.slice(0, 10), total: nohead.length, severity: 'info' });
    return out;
  };

  function checkHtml(c) {
    var icon = c.tone === 'ok' ? '✓' : c.tone === 'bad' ? '!' : c.tone === 'info' ? 'i' : '!';
    var total = c.total != null ? c.total : c.count;
    var rows = c.items.map(function (it) {
      return '<button type="button" class="adm-row" data-act="' + it.act + '"' + UI.attrs(it.data) + '><span class="adm-av">' + esc(U.initials(it.label)) + '</span><div class="grow"><b>' + esc(it.label) + '</b><small>' + esc(it.sub || '') + '</small></div></button>';
    }).join('') + (total > c.items.length ? '<div class="adm-meta" style="padding-top:6px">… ve ' + (total - c.items.length) + ' kayıt daha</div>' : '');
    return '<details class="adm-check"><summary><span class="adm-state ' + c.tone + '">' + icon + '</span><div class="grow"><b>' + esc(c.title) + '</b><small>' + esc(c.desc) + '</small></div>' +
      (total ? UI.badge(U.nf(total) + ' kayıt', c.tone) : UI.badge('Sorun yok', 'ok')) + '</summary>' + (total ? '<div class="items">' + rows + '</div>' : '') + '</details>';
  }

  var COUNTS = { profiles: 'Üye', posts: 'Gönderi', comments: 'Yorum', groups: 'Grup', hoods_with_members: 'Üyesi olan mahalle', notifications: 'Bildirim', push_subscriptions: 'Push aboneliği', traffic_logs: 'Trafik kaydı' };
  MHA.view({
    id: 'system', group: 'sistem', title: 'Sistem sağlığı', icon: 'pulse', eyebrow: 'Sistem',
    desc: 'Servislerin çalışma durumu, zamanlanmış görevler, veritabanı özeti ve veri kalitesi kontrolleri.',
    lazy: ['system'], needs: ['system'],
    render: function () {
      var sys = d('system') || {}, counts = sys.counts || {}, cron = sys.cron, tr = sys.traffic || {};
      var checks = S.ui.checks;
      var checkRows = checks ? checks.list.map(function (c) {
        return '<div class="adm-row"><span class="adm-state ' + (c.ok ? 'ok' : 'bad') + '">' + (c.ok ? '✓' : '!') + '</span><div class="grow"><b>' + esc(c.name) + '</b><small>' + esc(c.detail || '') + '</small></div>' + (c.ms != null ? '<span class="end">' + c.ms + ' ms</span>' : '') + '</div>';
      }).join('') : UI.empty('Henüz kontrol çalıştırılmadı', 'Yukarıdaki düğmeyle servislerin yanıt verip vermediğini sına.');
      var live = UI.panel({ eyebrow: 'Canlı kontrol', title: 'Servis durumu', right: checks ? '<span class="adm-note">' + esc(U.time(checks.at)) + '</span>' : '', body: checkRows });
      var db = UI.kv('Veritabanı boyutu', sys.db_size_mb != null ? U.nf(sys.db_size_mb) + ' MB' : '—') +
        Object.keys(COUNTS).map(function (k) { return UI.kv(COUNTS[k], U.nf(counts[k])); }).join('') +
        UI.kv('Trafik kaydı aralığı', tr.oldest ? esc(U.date(tr.oldest)) + ' → ' + esc(U.date(tr.newest)) : '—') +
        (tr.oldest && U.ageMs(tr.oldest) > 180 * 86400000 ? '<div class="adm-callout">Trafik kayıtları ' + U.span(U.ageMs(tr.oldest)) + ' öncesine uzanıyor. KVKK açısından daha kısa bir saklama süresi (ör. 90 gün) belirlemeyi düşün.</div>' : '');
      var cronBody;
      if (cron == null) cronBody = UI.empty('Zamanlanmış görev bilgisi alınamadı', 'pg_cron erişimi yok ya da görev tanımlanmamış.', 'is-setup');
      else if (!cron.length) cronBody = UI.empty('Zamanlanmış görev yok', 'Henüz tanımlı görev bulunmuyor.');
      else cronBody = cron.map(function (j) {
        var tone = !j.active ? 'mute' : j.last_status === 'succeeded' ? 'ok' : j.last_status === 'failed' ? 'bad' : 'info';
        var label = !j.active ? 'Kapalı' : j.last_status === 'succeeded' ? 'Başarılı' : j.last_status === 'failed' ? 'Hatalı' : j.last_status ? j.last_status : 'Henüz çalışmadı';
        return '<div class="adm-row"><div class="grow"><b>' + esc(j.name) + '</b><small>' + esc(j.schedule) + (j.last_run ? ' · ' + esc(U.ago(j.last_run)) : '') + (j.last_status === 'failed' && j.last_message ? ' · ' + esc(j.last_message) : '') + '</small></div>' + UI.badge(label, tone) + '</div>';
      }).join('');
      var q = MHA.quality(), issues = q.filter(function (c) { return c.count; }).length;
      var quality = UI.panel({ eyebrow: 'Veri kalitesi', title: 'Temizlik kontrol listesi', right: UI.badge(issues ? issues + ' madde dikkat istiyor' : 'Her şey yolunda', issues ? 'warn' : 'ok'), body: q.map(checkHtml).join('') });
      return {
        actions: UI.btn('Kontrolleri çalıştır', 'sys-check', null, { sm: false, icon: 'refresh' }),
        html: live + '<div class="adm-grid g2e" style="margin-top:14px">' + UI.panel({ eyebrow: 'Veritabanı', title: 'Genel özet', body: db }) + UI.panel({ eyebrow: 'Otomasyon', title: 'Zamanlanmış görevler', body: cronBody }) + '</div>' + quality
      };
    }
  });
})();
