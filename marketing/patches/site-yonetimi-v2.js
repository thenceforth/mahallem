// Site yönetimi v2: bilgi mimarisi, gezinme, özet, finans birleştirme, okunabilirlik
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..', '..');
function load(f) { return fs.readFileSync(path.join(root, f), 'utf8').replace(/\r\n/g, '\n'); }
function save(f, s) { fs.writeFileSync(path.join(root, f), s, 'utf8'); }
function rep(s, from, to, label) {
  const n = s.split(from).length - 1;
  if (n !== 1) throw new Error(label + ': eşleşme sayısı ' + n);
  return s.replace(from, () => to);
}
function splice(s, startMark, endMark, to, label, keepEnd) {
  const a = s.indexOf(startMark);
  if (a < 0) throw new Error(label + ': başlangıç yok');
  const b = s.indexOf(endMark, a + startMark.length);
  if (b < 0) throw new Error(label + ': bitiş yok');
  return s.slice(0, a) + to + s.slice(keepEnd ? b : b + endMark.length);
}

let s = load('prod/app-sitepanel.js');

/* 1) Gezinme ve bölüm yapısı */
s = splice(s, "      var GRP = ['Genel',", "      var content = '';", `      var mgr = !!sp.canManage;
      if (sp.tab === 'finans') sp.tab = 'finborc';
      if (sp.tab === 'hizmet') sp.tab = 'talep';
      var FIN_TABS = { finsakin: 'daireler', finborc: 'borclar', finkalip: 'kalip', finhesap: 'hesaplar', finodeme: 'odemeler', fingecmis: 'gecmis' };
      var fin = sp.fin || {};
      var openRequests = (sp.requests || []).filter(function (r) { return r.status === 'open' || r.status === 'in_progress'; }).length;
      var pendingPayments = (fin.payments || []).filter(function (p) { return p.status === 'pending'; }).length;
      var G = isVeli ? [
        ['Genel', [['ozet', 'Özet', 'home'], ['duyuru', 'Duyurular', 'bell'], ['sohbet', 'Sohbet', 'message']]],
        ['Sınıf', [['sinif', 'Sınıf listesi', 'users'], ['gorusme', 'Veli görüşmeleri', 'calendar'], ['gorev', 'Ödev ve görevler', 'check'], ['kasa', 'Sınıf kasası', 'bank']]],
        ['Katılım', [['anket', 'Anketler', 'chart'], ['gorus', 'Öneri ve şikâyet', 'message'], ['toplanti', 'Toplantı ve etkinlik', 'calendar']]],
        ['Grup', [['uyeler', 'Üyeler', 'users']].concat(mgr ? [['davet', 'Davet', 'plus'], ['ayar', 'Ayarlar', 'gear']] : [])]
      ] : [
        ['Genel', [['ozet', 'Özet', 'home'], ['duyuru', 'Duyurular', 'bell'], ['sohbet', 'Sohbet', 'message']]],
        ['Daireler', mgr ? [['birim', 'Bina ve daireler', 'home'], ['finsakin', 'Daire sakinleri', 'users'], ['uyeler', 'Grup üyeleri', 'users'], ['davet', 'Davet', 'plus']] : [['birim', 'Dairem', 'home'], ['uyeler', 'Grup üyeleri', 'users']]],
        ['Finans', mgr ? [['finborc', 'Borç ve aidatlar', 'wallet'], ['finodeme', 'Ödemeler ve itirazlar', 'check'], ['kasa', 'Kasa defteri', 'bank'], ['finhesap', 'Ödeme hesapları', 'bank'], ['finkalip', 'Maliyet kalıpları', 'refresh'], ['fingecmis', 'İşlem geçmişi', 'clock']] : [['finborc', 'Borçlarım', 'wallet'], ['finodeme', 'Ödemelerim', 'check'], ['kasa', 'Kasa defteri', 'bank']]],
        ['Talepler', [['talep', 'Arıza ve talepler', 'flag'], ['gorus', 'Öneri ve şikâyet', 'message'], ['anket', 'Anketler', 'chart'], ['toplanti', 'Toplantı ve etkinlik', 'calendar']]]
      ].concat(mgr ? [
        ['Operasyon', [['ogorev', 'Görevler', 'check'], ['vardiya', 'Vardiya', 'clock'], ['plaka', 'Plaka defteri', 'shield'], ['olay', 'Olay defteri', 'bell'], ['personel', 'Personel', 'users']]],
        ['Yönetim', [['ayar', 'Grup ayarları', 'gear']]]
      ] : []);
      if (!finance) G = G.map(function (grp) { return [grp[0], grp[1].filter(function (t) { return !FIN_TABS[t[0]]; })]; });
      var BADGE = { anket: openPolls, gorus: mgr ? pendingFeedback : 0, talep: mgr ? openRequests : 0, finodeme: mgr ? pendingPayments : 0 };
      var currentTabLabel = '', currentSection = '';
      G.forEach(function (grp) { grp[1].forEach(function (t) { if (t[0] === sp.tab) { currentTabLabel = t[1]; currentSection = grp[0]; } }); });
      if (!currentTabLabel) { currentTabLabel = sp.tab === 'gorev' ? 'Görevler' : 'Özet'; currentSection = 'Genel'; }
      var tabHtml = '<button type="button" class="site-nav-switch" data-site-nav-switch aria-expanded="' + (sp.navSheet ? 'true' : 'false') + '" aria-controls="site-nav">' + icon('layers', 16) + '<span>' + esc(currentSection) + '</span><b>' + esc(currentTabLabel) + '</b>' + icon('chevron-right', 14) + '</button>' +
        '<nav class="site-nav site-nav--v2' + (sp.navSheet ? ' site-nav--open' : '') + '" id="site-nav" aria-label="Panel bölümleri">' + G.map(function (grp) {
          return '<div class="site-nav-group open"><p class="site-nav-head">' + esc(grp[0]) + '</p><div class="site-admin-tabs" role="group" aria-label="' + esc(grp[0]) + '">' + grp[1].map(function (t) {
            var n = BADGE[t[0]] || 0;
            return '<button type="button" class="site-admin-tab' + (sp.tab === t[0] ? ' on' : '') + '" data-site-tab="' + t[0] + '"' + (sp.tab === t[0] ? ' aria-current="page"' : '') + '>' + icon(t[2], 16) + '<span>' + esc(t[1]) + '</span>' + (n ? '<b>' + n + '</b>' : '') + '</button>';
          }).join('') + '</div></div>';
        }).join('') + '</nav>';
`, 'nav', true);

s = rep(s, "      else if (sp.tab === 'finans' && finance) content = finance.render(sp);",
  "      else if (FIN_TABS[sp.tab] && finance) { sp.finEmbedded = true; if (!sp.fin) sp.fin = { tab: 'ozet' }; sp.fin.tab = FIN_TABS[sp.tab]; content = finance.render(sp); }\n      else if (sp.tab === 'talep') content = renderSiteServices();", 'fin route');

s = splice(s, "      var currentTabLabel = 'Site yönetimi';", "    function renderSiteOverview(isVeli) {", `      var showKpis = sp.tab === 'ozet';
      var todayK = new Date().toISOString().slice(0, 10);
      var fsum = (fin.summary && fin.summary[0]) || {};
      var kpis;
      if (isVeli) {
        kpis = [['kasa', 'Sınıf kasası', siteMoney(balance), 'Gelir − gider', ''], ['sinif', 'Veli', members.length, 'Aktif veli', ''], ['anket', 'Açık anket', openPolls, sp.polls.length + ' anket', openPolls ? 'hot' : ''], ['gorus', 'Bekleyen öneri', pendingFeedback, sp.feedback.length + ' kayıt', pendingFeedback ? 'hot' : '']];
      } else if (mgr) {
        var openTotal = Number(fsum.open_charge_total || 0), overdueTotal = Number(fsum.overdue_charge_total || 0);
        kpis = [['finborc', 'Açık borç', siteMoney(openTotal), Number(fsum.open_charge_count || 0) + ' açık kalem', openTotal > 0 ? 'warn' : ''], ['finborc', 'Gecikmiş borç', siteMoney(overdueTotal), 'Vadesi geçmiş', overdueTotal > 0 ? 'bad' : ''], ['talep', 'Açık arıza ve talep', openRequests, (sp.requests || []).length + ' kayıt', openRequests ? 'hot' : ''], ['kasa', 'Kasa bakiyesi', siteMoney(balance), 'Gelir − gider', '']];
      } else {
        var myOpen = 0, myOver = 0, myN = 0;
        (fin.charges || []).forEach(function (c) { if (c.status === 'open' || c.status === 'partial' || c.status === 'disputed') { var rest = Number(c.amount || 0) - Number(c.paid_amount || 0); myOpen += rest; myN++; if (c.due_date && String(c.due_date).slice(0, 10) < todayK) myOver += rest; } });
        kpis = [['finborc', 'Borcum', siteMoney(myOpen), myN + ' açık kalem', myOpen > 0 ? 'warn' : ''], ['finborc', 'Gecikmiş borcum', siteMoney(myOver), 'Vadesi geçmiş', myOver > 0 ? 'bad' : ''], ['talep', 'Açık talepler', openRequests, 'Arıza ve talepler', ''], ['anket', 'Açık anket', openPolls, sp.polls.length + ' anket', openPolls ? 'hot' : '']];
      }
      if (!finance && !isVeli) kpis = kpis.filter(function (k) { return k[0] !== 'finborc'; });
      var kpiHtml = '<div class="site-kpis">' + kpis.map(function (k) {
        return '<button type="button" class="site-kpi' + (k[4] ? ' ' + k[4] : '') + '" data-site-tab="' + k[0] + '"><span>' + esc(k[1]) + '</span><b>' + esc(String(k[2])) + '</b><small>' + esc(k[3]) + '</small></button>';
      }).join('') + '</div>';
      return '<div class="site-admin site-admin--v2' + (showKpis ? '' : ' site-admin--focus') + '">' +
        '<div class="site-admin-head"><div class="site-admin-logo">' + icon(isVeli ? 'users' : 'bank', 24) + '</div>' +
          '<div class="site-admin-head-b"><p class="prod-eyebrow">' + (isVeli ? 'Veli grubu' : 'Site yönetimi') + '</p><h1>' + esc(g.name) + '</h1>' +
          '<p class="prod-sub">' + members.length + ' üye <span class="site-role-chip">' + (mgr ? 'Yönetici' : 'Üye') + '</span></p></div>' +
          '<div class="site-admin-head-actions"><button type="button" class="prod-btn ghost sm site-fs-btn" data-site-fullscreen aria-pressed="false">' + siteExpandIcon(false) + '<span>Tam ekran</span></button>' +
          '<button class="prod-btn ghost sm site-back-btn" data-site-back="1" aria-label="Gruplarıma dön">' + icon('chevron-left', 14) + '<span>Gruplarım</span></button></div></div>' +
        kpiHtml + tabHtml + '<div class="site-admin-content"><div class="site-breadcrumb"><span>' + esc(currentSection) + '</span><i>/</i><b>' + esc(currentTabLabel) + '</b></div>' + content + '</div></div>';
    }

`, 'tail', true);

/* 2) Özet */
s = splice(s, "    function renderSiteOverview(isVeli) {", "    function siteWizardData(sp, buildings, units) {", `    function renderSiteOverview(isVeli) {
      var sp = state.sitePanel;
      var today = new Date().toISOString().slice(0, 10);
      var members = state.groups.members || [];
      var canManage = !!sp.canManage;
      var canPublish = canManage || !!sp.isTeacher;
      var fin = sp.fin || {};
      var attn = [];
      function add(n, text, tab, tone) { if (n > 0) attn.push({ n: n, text: text, tab: tab, tone: tone || '' }); }
      if (!isVeli && finance) {
        if (canManage) {
          add((fin.payments || []).filter(function (p) { return p.status === 'pending'; }).length, 'ödeme bildirimi onay bekliyor', 'finodeme', 'warn');
          add((fin.disputes || []).filter(function (d) { return d.status === 'pending' || d.status === 'open'; }).length, 'borç itirazı yanıt bekliyor', 'finodeme', 'warn');
          add((fin.charges || []).filter(function (c) { return (c.status === 'open' || c.status === 'partial') && c.due_date && String(c.due_date).slice(0, 10) < today; }).length, 'vadesi geçmiş borç', 'finborc', 'bad');
          add((fin.outbox || []).length, 'toplu bildirim gönderilmeyi bekliyor', 'fingecmis');
          add((fin.removed || []).length, 'üyelik 30 gün içinde geri alınabilir', 'finsakin');
        } else {
          add((fin.charges || []).filter(function (c) { return c.status === 'open' || c.status === 'partial'; }).length, 'ödenmemiş borç kalemin var', 'finborc', 'warn');
        }
      }
      if (!isVeli) add((sp.requests || []).filter(function (r) { return r.status === 'open'; }).length, canManage ? 'yeni arıza / talep' : 'açık talebin var', 'talep', canManage ? 'warn' : '');
      if (canManage) add((sp.feedback || []).filter(function (f) { return f.status === 'new'; }).length, 'yeni öneri / şikâyet', 'gorus', 'warn');
      add((sp.polls || []).filter(function (p) { return !p.closed; }).length, 'açık anket', 'anket');
      if (isVeli) add((sp.tasks || []).filter(function (x) { return !x.closed_at && x.due_date && x.due_date < today; }).length, 'geciken ödev / görev', 'gorev', 'warn');
      if (!isVeli && canManage) add((sp.shifts || []).filter(function (x) { return x.shift_date === today; }).length, 'bugünkü vardiya', 'vardiya');
      add((sp.events || []).filter(function (e) { return e.starts_at && String(e.starts_at).slice(0, 10) >= today; }).length, 'yaklaşan toplantı / etkinlik', 'toplanti');
      var attnHtml = attn.length ? '<div class="site-attn">' + attn.map(function (x) {
        return '<button type="button" class="site-attn-item ' + x.tone + '" data-site-tab="' + x.tab + '"><b>' + x.n + '</b><span>' + esc(x.text) + '</span>' + icon('chevron-right', 14) + '</button>';
      }).join('') + '</div>' : '<div class="site-allclear">' + icon('check', 18) + '<span>Bekleyen iş yok.</span></div>';

      var steps = [];
      if (canManage) {
        if (isVeli) {
          steps = [
            ['Sınıf listesine öğrenci ekle', (sp.students || []).length > 0, 'sinif'],
            ['İlk duyuruyu yayınla', (sp.announcements || []).length > 0, 'duyuru'],
            ['Bir ödev veya görev ekle', (sp.tasks || []).length > 0, 'gorev'],
            ['Veli görüşme saatlerini aç', (sp.meetings || []).length > 0, 'gorusme'],
            ['Velileri gruba davet et', members.length > 1, 'davet']
          ];
        } else {
          var units = sp.units || [];
          steps = [
            ['Bina ve daireleri oluştur', units.length > 0, 'birim'],
            finance ? ['Daire sakinlerini ekle', (fin.people || []).some(function (p) { return p.person_id; }), 'finsakin'] : ['Daireleri sakinlere ata', units.some(function (u) { return u.resident_id; }), 'birim'],
            finance ? ['Ödeme hesabı (IBAN) ekle', (fin.accounts || []).length > 0, 'finhesap'] : null,
            finance ? ['İlk aidatı oluştur', (fin.charges || []).length > 0 || (fin.templates || []).length > 0, 'finborc'] : null,
            ['İlk duyuruyu yayınla', (sp.announcements || []).length > 0, 'duyuru'],
            ['Komşuları gruba davet et', members.length > 1, 'davet']
          ].filter(Boolean);
        }
      }
      var done = steps.filter(function (x) { return x[1]; }).length;
      var checkHtml = steps.length && done < steps.length ? '<section class="prod-card site-ov-card"><div class="site-section-head"><div><p class="prod-eyebrow site-eyebrow-tight">Kurulum</p><h2 class="site-h-tight">Başlangıç adımları</h2></div><span class="prod-badge">' + done + ' / ' + steps.length + '</span></div>' +
        '<div class="site-progress"><i style="width:' + Math.round(done * 100 / steps.length) + '%"></i></div>' +
        steps.map(function (x) {
          return '<button type="button" class="site-check-row' + (x[1] ? ' done' : '') + '" data-site-tab="' + x[2] + '"><span class="site-check-dot" aria-hidden="true">' + (x[1] ? icon('check', 12) : '') + '</span><span>' + esc(x[0]) + '</span>' + (x[1] ? '<small>Tamam</small>' : icon('chevron-right', 14)) + '</button>';
        }).join('') + '</section>' : '';

      var quick = [];
      if (isVeli) {
        if (canPublish) { quick.push(['duyuru', 'Duyuru yayınla', 'bell']); quick.push(['anket', 'Anket aç', 'chart']); quick.push(['gorev', 'Ödev ekle', 'check']); }
        if (canManage) quick.push(['kasa', 'Kasa hareketi', 'bank']);
      } else if (canManage) {
        quick.push(['duyuru', 'Duyuru yayınla', 'bell']);
        if (finance) quick.push(['finborc', 'Aidat veya borç ekle', 'wallet']);
        quick.push(['kasa', 'Kasa hareketi ekle', 'bank']);
        quick.push(['anket', 'Anket aç', 'chart']);
        quick.push(['birim', 'Daireye bilgi gönder', 'home']);
        quick.push(['talep', 'Arıza kaydı aç', 'flag']);
      } else {
        quick.push(['talep', 'Arıza bildir', 'flag']);
        if (finance) quick.push(['finodeme', 'Ödeme bildir', 'check']);
        quick.push(['gorus', 'Öneri gönder', 'message']);
        quick.push(['sohbet', 'Sohbete yaz', 'message']);
      }
      var quickHtml = quick.length ? '<section class="prod-card site-ov-card"><h2 class="site-h-tight">Hızlı işlemler</h2><div class="site-quick">' + quick.map(function (q) {
        return '<button type="button" class="site-quick-btn" data-site-tab="' + q[0] + '">' + icon(q[2], 16) + '<span>' + esc(q[1]) + '</span></button>';
      }).join('') + '</div></section>' : '';

      var recent = (sp.announcements || []).slice(0, 3);
      var recentHtml = '<section class="prod-card site-ov-card"><div class="site-section-head"><h2 class="site-h-tight">Son duyurular</h2><button type="button" class="prod-linkbtn" data-site-tab="duyuru">Tümünü gör</button></div>' +
        (recent.length ? recent.map(function (a) {
          return '<div class="site-log-row"><div><b>' + (a.pinned ? '<span class="site-pin">Sabit</span> ' : '') + esc(a.title || 'Duyuru') + '</b><small>' + (a.created_at ? siteDate(String(a.created_at).slice(0, 10)) : '') + '</small></div></div>';
        }).join('') : '<p class="prod-note">Henüz duyuru yok.</p>') + '</section>';

      var mine = isVeli ? (sp.tasks || []).filter(function (x) { return !x.closed_at && !x.completed_by_me && (!x.assigned_to || x.assigned_to === state.session.user_id); }).slice(0, 3) : [];
      var mineHtml = mine.length ? '<section class="prod-card site-ov-card"><div class="site-section-head"><h2 class="site-h-tight">Benim görevlerim</h2><button type="button" class="prod-linkbtn" data-site-tab="gorev">Tümünü gör</button></div>' + mine.map(function (x) {
        return '<div class="site-log-row"><div><b>' + esc(x.title) + '</b><small>' + (x.due_date ? 'Son tarih: ' + siteDate(x.due_date) : 'Son tarih yok') + '</small></div></div>';
      }).join('') + '</section>' : '';

      return '<div class="site-ov"><div class="site-ov-main"><section class="prod-card site-ov-card"><h2 class="site-h-tight">Bugün dikkat</h2>' + attnHtml + '</section>' + recentHtml + mineHtml + '</div>' +
        '<div class="site-ov-side">' + checkHtml + quickHtml + '</div></div>';
    }

`, 'overview', true);

/* 3) Arıza ve talepler: eski aidat ekranı kaldırıldı (aidat Finans'ta) */
s = splice(s, "return '<div class=\"site-admin-grid\"><div class=\"prod-feed-list\">' + stats + '<section class=\"prod-card\"><div class=\"prod-row\" style=\"justify-content:space-between;align-items:center\"><h2 class=\"site-h-tight\">Aidatlar</h2>",
  "managerForms + requestForm + '</div>';",
  "return '<div class=\"site-admin-grid\"><div class=\"prod-feed-list\">' +\n" +
  "        '<div class=\"site-structure-stats\"><div><b>' + requests.filter(function (r) { return r.status === 'open'; }).length + '</b><span>Yeni</span></div><div><b>' + requests.filter(function (r) { return r.status === 'in_progress'; }).length + '</b><span>İşlemde</span></div><div><b>' + requests.filter(function (r) { return r.status === 'resolved' || r.status === 'closed'; }).length + '</b><span>Çözüldü</span></div></div>' +\n" +
  "        (canManage && finance ? '<p class=\"prod-note site-moved-note\">Aidat ve borçlar <button type=\"button\" class=\"prod-linkbtn\" data-site-tab=\"finborc\">Finans → Borç ve aidatlar</button> bölümünde.</p>' : '') +\n" +
  "        '<section class=\"prod-card\"><h2>Arıza ve talepler</h2>' + requestCards + '</section></div>' + requestForm + '</div>';", 'services');

/* 4) Emoji yerine simge, yazım */
s = rep(s, "<h3>🏢 ' + esc(b.name)", "<h3>' + icon('home', 16) + ' ' + esc(b.name)", 'emoji bina');
s = rep(s, '<span class="site-unit-ic">🏠</span>', "<span class=\"site-unit-ic\">' + icon('home', 18) + '</span>", 'emoji daire');
s = rep(s, "(a.pinned ? '📌 Sabit duyuru' : 'Duyuru')", "(a.pinned ? 'Sabit duyuru' : 'Duyuru')", 'emoji pin');
s = rep(s, "(x.kind === 'complaint' ? '⚠️ ' : '💡 ') + ", "", 'emoji feedback');
s = s.split('Şikayet').join('Şikâyet').split('şikayet').join('şikâyet');

/* 5) Gezinme davranışı */
s = rep(s, "        b.onclick = function () {\n          state.sitePanel.tab = b.dataset.siteTab;\n",
  "        b.onclick = function () {\n          state.sitePanel.tab = b.dataset.siteTab;\n          state.sitePanel.navSheet = false;\n          try { if (window.matchMedia && window.matchMedia('(max-width: 900px)').matches) window.scrollTo(0, 0); } catch (x) {}\n", 'tab click');
s = rep(s, "      bindSiteNav();\n",
  "      bindSiteNav();\n      document.querySelectorAll('[data-site-nav-switch]').forEach(function (b) { b.onclick = function () { state.sitePanel.navSheet = !state.sitePanel.navSheet; renderApp(); }; });\n", 'switch');
save('prod/app-sitepanel.js', s);

/* 6) Mali işler: ana menüye gömülü çalışma */
let f = load('prod/app-sitefinance.js');
f = rep(f, "    function tabs(sp) {\n", "    function tabs(sp) {\n      if (sp.finEmbedded) return '';\n", 'fin tabs');
f = rep(f, "      if (!sp || sp.tab !== 'finans') return;", "      if (!sp || String(sp.tab || '').indexOf('fin') !== 0) return;", 'fin bind guard');
f = rep(f, "b.onclick = function () { f.tab = b.dataset.finTab; renderApp(); };",
  "b.onclick = function () { f.tab = b.dataset.finTab; if (sp.finEmbedded) { var R = { ozet: 'finborc', daireler: 'finsakin', borclar: 'finborc', kalip: 'finkalip', hesaplar: 'finhesap', odemeler: 'finodeme', gecmis: 'fingecmis' }; sp.tab = R[f.tab] || sp.tab; } renderApp(); };", 'fin bind tab');
f = f.split('Maliyet Kalıpları').join('Maliyet kalıpları').split('Ödeme Hesapları').join('Ödeme hesapları').split('İşlem Geçmişi').join('İşlem geçmişi').split('Ödemeler & İtirazlar').join('Ödemeler ve itirazlar').split('Daireler & Sakinler').join('Daire sakinleri');
save('prod/app-sitefinance.js', f);

/* 7) Görünüm */
let css = load('prod/styles.css');
if (css.indexOf('/* Site yönetimi v2 */') < 0) {
  css += `
/* Site yönetimi v2 */
.site-admin--v2 .site-admin-head-b .prod-sub { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; font-size: 13px; }
.site-role-chip { display: inline-flex; align-items: center; padding: 2px 9px; border-radius: 999px; background: var(--prod-brand-soft); color: var(--prod-brand); font-size: 12px; font-weight: 700; }
.site-admin--v2 .site-back-btn { display: inline-flex; align-items: center; gap: 4px; }
.site-admin--v2 .site-kpi { text-align: left; font: inherit; color: inherit; cursor: pointer; transition: border-color .15s ease; }
.site-admin--v2 .site-kpi:hover { border-color: var(--prod-brand); }
.site-admin--v2 .site-kpi span { font-size: 12.5px; }
.site-admin--v2 .site-kpi b { font-size: 24px; margin-top: 6px; }
.site-admin--v2 .site-kpi small { font-size: 12px; margin-top: 3px; }
.site-admin--v2 .site-kpi.warn b { color: var(--prod-warn); }
.site-admin--v2 .site-kpi.bad b { color: #C0533F; }
.site-admin--v2 .site-kpi.hot b { color: var(--prod-brand); }
.site-admin--v2 .site-nav-switch { display: none; }
.site-admin--v2 .site-nav--v2 { gap: 16px; padding: 14px 8px 10px; border: 1px solid var(--prod-line); border-radius: 14px; background: var(--prod-card); }
.site-admin--v2 .site-nav--v2 .site-nav-group { border: 0; border-radius: 0; background: transparent; overflow: visible; }
.site-admin--v2 .site-nav-head { margin: 0 0 4px; padding: 0 10px; font-size: 12.5px; font-weight: 750; color: var(--prod-muted); }
.site-admin--v2 .site-nav .site-admin-tabs { padding: 0; gap: 1px; }
.site-admin--v2 .site-nav .site-admin-tab { min-height: 36px; padding: 7px 10px; border-radius: 9px; font-size: 13.5px; font-weight: 600; }
.site-admin--v2 .site-nav .site-admin-tab span { flex: 1; }
.site-admin--v2 .site-nav .site-admin-tab.on { font-weight: 750; }
.site-admin--v2 .site-nav .site-admin-tab b { min-width: 20px; height: 20px; font-size: 11px; }
.site-admin--v2 .site-breadcrumb { font-size: 12.5px; margin-bottom: 10px; }
.site-admin--v2 .site-ov-card h2 { font-size: 16px; }
.site-admin--v2 .site-attn-item { font-size: 14px; padding: 11px 12px; }
.site-admin--v2 .site-attn-item > svg { color: var(--prod-muted); flex-shrink: 0; }
.site-admin--v2 .site-attn-item.bad b { background: rgba(192, 83, 63, .14); color: #C0533F; }
.site-allclear { display: flex; align-items: center; gap: 8px; margin-top: 10px; padding: 12px 14px; border-radius: 12px; background: var(--prod-brand-soft); color: var(--prod-brand); font-size: 14px; font-weight: 650; }
.site-admin--v2 .site-check-row { font-size: 13.5px; }
.site-admin--v2 .site-check-row.done span:nth-child(2) { text-decoration: none; }
.site-admin--v2 .site-check-row small { color: var(--prod-brand); font-size: 12px; font-weight: 700; }
.site-admin--v2 .site-check-row > svg { color: var(--prod-muted); }
.site-admin--v2 .site-check-dot { display: inline-flex; align-items: center; justify-content: center; color: #fff; }
.site-admin--v2 .site-quick-btn { font-size: 13px; padding: 11px 12px; }
.site-admin--v2 .site-log-row small, .site-admin--v2 .site-admin-content .prod-note { font-size: 12.5px; }
.site-pin { display: inline-block; padding: 1px 7px; border-radius: 999px; background: var(--prod-brand-soft); color: var(--prod-brand); font-size: 11px; font-weight: 700; vertical-align: 1px; }
.site-moved-note { margin: 0; }
.site-unit-ic { display: inline-flex; align-items: center; justify-content: center; color: var(--prod-brand); }
@media (max-width: 900px) {
  .site-admin--v2 .site-nav-switch { display: flex; align-items: center; gap: 8px; width: 100%; margin: 0 0 12px; padding: 12px 14px; border: 1px solid var(--prod-line); border-radius: 12px; background: var(--prod-card); color: var(--prod-ink); font: inherit; font-size: 14px; text-align: left; cursor: pointer; }
  .site-admin--v2 .site-nav-switch span { color: var(--prod-muted); font-size: 12.5px; }
  .site-admin--v2 .site-nav-switch b { flex: 1; font-weight: 750; }
  .site-admin--v2 .site-nav-switch > svg:last-child { transform: rotate(90deg); transition: transform .15s ease; color: var(--prod-muted); }
  .site-admin--v2 .site-nav-switch[aria-expanded="true"] > svg:last-child { transform: rotate(-90deg); }
  .site-admin--v2 .site-nav--v2 { display: none; }
  .site-admin--v2 .site-nav--v2.site-nav--open { display: flex; flex-direction: column; margin: -4px 0 14px; }
  .site-admin--v2 .site-nav .site-admin-tabs { display: grid; grid-template-columns: 1fr 1fr; }
  .site-admin--v2 .site-fs-btn { display: none; }
  .site-admin--v2 .site-admin-head { flex-wrap: nowrap; align-items: center; }
  .site-admin--v2 .site-admin-head-actions { margin-left: auto; width: auto; }
  .site-admin--v2 .site-admin-logo { width: 44px; height: 44px; border-radius: 13px; }
  .site-admin--v2 .site-kpis { grid-template-columns: 1fr 1fr; gap: 8px; }
  .site-admin--v2 .site-kpi b { font-size: 20px; }
}
@media (max-width: 420px) {
  .site-admin--v2 .site-nav .site-admin-tabs { grid-template-columns: 1fr; }
  .site-admin--v2 .site-back-btn span { display: none; }
}
`;
  save('prod/styles.css', css);
}
console.log('tamam');
