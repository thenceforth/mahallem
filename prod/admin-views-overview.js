/* Mahallemiz Yönetim — Genel bakış, Site trafiği, Mahalleler */
(function () {
  'use strict';
  var MHA = window.MHA, U = MHA.u, S = MHA.state, UI = MHA.ui, esc = U.esc, d = MHA.d;

  function sum(arr, key) { return arr.reduce(function (n, x) { return n + U.num(x[key]); }, 0); }
  function trend(cur, prev) {
    if (!prev) return cur ? 'Yeni hareket' : 'Değişim yok';
    var diff = Math.round((cur - prev) / prev * 100);
    return (diff > 0 ? '+' : '') + diff + '% önceki 7 güne göre';
  }
  function shortDay(day) { return new Date(day + 'T12:00:00').toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' }); }

  MHA.act('go', function (el) { MHA.app.go(el.dataset.view); });

  /* ── Genel bakış ───────────────────────────────── */
  MHA.view({
    id: 'overview', group: 'genel', title: 'Genel bakış', icon: 'home', eyebrow: 'Kontrol merkezi',
    desc: 'Bekleyen işler, topluluğun nabzı ve platform durumu tek ekranda.',
    optional: ['hoods'],
    render: function () {
      var m = d('metrics'), daily = d('daily'), profiles = d('profiles'), posts = d('posts');
      var last7 = daily.slice(-7), prev7 = daily.slice(-14, -7);
      var queues = MHA.queues(), total = queues.reduce(function (n, q) { return n + q.count; }, 0);
      var members = U.num(m.members_total) || profiles.length, verified = U.num(m.verified_members);

      var kpis = [
        { label: 'Toplam üye', value: U.nf(members), sub: '+' + U.nf(m.members_new_7d) + ' son 7 gün', tone: 'brand', act: 'go', data: { view: 'profiles' } },
        { label: 'Onaylı sakin', value: U.nf(verified), sub: members ? '%' + Math.round(verified / members * 100) + ' üyelerin' : '—', tone: 'ok', act: 'go', data: { view: 'verification' } },
        { label: '7 günlük aktif üye', value: U.nf(m.active_members_7d), sub: 'Giriş yapıp gezen üyeler', tone: 'blue' },
        { label: '7 gün gönderi', value: U.nf(m.posts_7d), sub: trend(U.num(m.posts_7d), sum(prev7, 'posts')), tone: 'brand', act: 'go', data: { view: 'posts' } },
        { label: '7 gün yorum', value: U.nf(m.comments_7d), sub: trend(U.num(m.comments_7d), sum(prev7, 'comments')), tone: 'brand' },
        { label: '7 gün sayfa açılışı', value: U.nf(m.page_opens_7d), sub: U.nf(m.referrals_7d) + ' davetle gelen', tone: 'blue', act: 'go', data: { view: 'traffic' } }
      ].map(UI.kpi).join('');

      var queueRows = queues.map(function (q) {
        var cls = q.count ? (q.late ? 'bad' : '') : 'ok';
        return '<button type="button" class="adm-row" data-act="go" data-view="' + q.view + '"><span class="adm-ico ' + cls + '">' + (q.count || '✓') + '</span><span class="grow"><b class="t">' + esc(q.label) + '</b><small>' +
          (q.count ? (q.oldest ? 'En eskisi ' + U.span(q.oldest) + ' bekliyor' + (q.late ? ' · gecikmiş' : '') : 'Yeni kayıt var') : 'Bekleyen yok') + '</small></span><span class="end">→</span></button>';
      }).join('');

      var chart = daily.length ? UI.bars({
        alt: 'Son 14 günün yeni üye, gönderi ve yorum sayıları', series: ['Yeni üye', 'Gönderi', 'Yorum'],
        rows: daily.map(function (r, i) {
          return { label: i === daily.length - 1 ? 'Bugün' : ((i % 2 === 0 && i < daily.length - 2) ? shortDay(r.day) : ''), title: shortDay(r.day) + ': ' + r.signups + ' üye, ' + r.posts + ' gönderi, ' + r.comments + ' yorum', vals: [U.num(r.signups), U.num(r.posts), U.num(r.comments)] };
        })
      }) : '<div class="adm-meta">Grafik verisi yok.</div>';

      var recentMembers = profiles.slice().sort(function (a, b) { return String(b.registered_at).localeCompare(String(a.registered_at)); }).slice(0, 5).map(function (p) {
        return '<button type="button" class="adm-row" data-act="open-profile" data-id="' + esc(p.profile_id) + '"><span class="adm-av">' + esc(U.initials(p.display_name)) + '</span><span class="grow"><b class="t">' + esc(U.publicName(p.display_name)) + '</b><small>' + esc(p.hood_name || 'Mahalle seçilmedi') + '</small></span><time>' + esc(U.ago(p.registered_at)) + '</time></button>';
      }).join('') || '<div class="adm-meta">Henüz üye yok.</div>';
      var recentPosts = posts.slice().sort(function (a, b) { return String(b.created_at).localeCompare(String(a.created_at)); }).slice(0, 5).map(function (p) {
        return '<button type="button" class="adm-row" data-act="go" data-view="posts"><span class="adm-ico ok">' + UI.icon('message', 16) + '</span><span class="grow"><b class="t">' + esc(U.publicName(p.author_display)) + '</b><small>' + esc(String(p.body || '').slice(0, 90)) + '</small></span><time>' + esc(U.ago(p.created_at)) + '</time></button>';
      }).join('') || '<div class="adm-meta">Henüz gönderi yok.</div>';

      var hr = MHA.hoodRows(), hoods = hr.rows;
      var coverage = UI.kv('Üyesi olan mahalle', U.nf(hoods.length)) + UI.kv('3 ve üzeri üyeli mahalle', U.nf(hoods.filter(function (h) { return h.members >= 3; }).length)) +
        UI.kv('En kalabalık mahalle', hoods[0] ? esc(hoods[0].name) + ' · ' + hoods[0].members : '—') +
        '<div style="margin-top:10px">' + UI.btn('Mahalleleri aç', 'go', { view: 'hoods' }, { tone: 'ghost' }) + '</div>';

      var h = S.health;
      var platform = UI.kv('Site API’si', h ? (h.ok ? UI.badge('Çalışıyor · ' + h.ms + ' ms', 'ok') : UI.badge('Yanıt vermiyor', 'bad')) : UI.badge('Kontrol ediliyor…', 'info')) +
        UI.kv('Veritabanı yanıtı', S.rpcMs != null ? S.rpcMs + ' ms' : '—') +
        UI.kv('Haftalık özet abonesi', U.nf(m.digest_optins)) + UI.kv('Aktif kurum', U.nf(m.institutions_active)) +
        UI.kv('Son yenileme', esc(U.time(S.loadedAt))) +
        '<div style="margin-top:10px">' + UI.btn('Sistem sağlığı', 'go', { view: 'system' }, { tone: 'ghost' }) + '</div>';

      return {
        actions: '<span class="adm-note">' + new Date().toLocaleDateString('tr-TR', { weekday: 'long', day: 'numeric', month: 'long' }) + '</span>',
        html: '<div class="adm-kpis">' + kpis + '</div>' +
          '<div class="adm-grid g2">' +
            UI.panel({ eyebrow: 'Son 14 gün', title: 'Topluluk hareketi', body: chart }) +
            UI.panel({ eyebrow: 'İşlem merkezi', title: 'Bekleyen işler', right: UI.badge(total ? total + ' açık' : 'Temiz', total ? 'warn' : 'ok'), body: '<div>' + queueRows + '</div>' }) +
          '</div>' +
          '<div class="adm-grid g2e">' +
            UI.panel({ eyebrow: 'Üyeler', title: 'Son katılanlar', right: UI.btn('Tümü', 'go', { view: 'profiles' }, { tone: 'ghost' }), body: '<div>' + recentMembers + '</div>' }) +
            UI.panel({ eyebrow: 'Akış', title: 'Son gönderiler', right: UI.btn('Tümü', 'go', { view: 'posts' }, { tone: 'ghost' }), body: '<div>' + recentPosts + '</div>' }) +
          '</div>' +
          '<div class="adm-grid g2e">' +
            UI.panel({ eyebrow: 'Kapsam', title: 'Mahalle kapsamı', body: coverage }) +
            UI.panel({ eyebrow: 'Sistem', title: 'Platform durumu', body: platform }) +
          '</div>'
      };
    }
  });

  /* ── Site trafiği ──────────────────────────────── */
  var EVENT = { app_open: 'Uygulama açılışı', landing_view: 'Açılış sayfası', auth_view: 'Giriş ekranı', page_view: 'Sayfa görüntüleme' };
  function pad(n) { return String(n).padStart(2, '0'); }
  function heatmap(t) {
    var cells = t.heatmap || [], map = {}, max = 1;
    cells.forEach(function (c) { map[c.day + '-' + c.hour] = U.num(c.count); if (U.num(c.count) > max) max = U.num(c.count); });
    var days = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'], out = '<div class="adm-heat" role="img" aria-label="Haftalık yoğunluk haritası"><div class="adm-heat-row adm-heat-hours"><b></b>' + [0, 3, 6, 9, 12, 15, 18, 21].map(function (h) { return '<span>' + pad(h) + '</span>'; }).join('') + '</div>';
    for (var di = 1; di <= 7; di++) {
      out += '<div class="adm-heat-row"><b>' + days[di - 1] + '</b>';
      for (var h = 0; h < 24; h++) {
        var v = map[di + '-' + h] || 0, lvl = v ? Math.min(5, Math.max(1, Math.ceil(v / max * 5))) : 0;
        out += '<i class="hm l' + lvl + '" title="' + days[di - 1] + ' ' + pad(h) + ':00 · ' + v + ' açılış"></i>';
      }
      out += '</div>';
    }
    return out + '</div>';
  }
  function funnel(t) {
    var f = t.funnel || {}, landing = U.num(f.landing), auth = U.num(f.auth), app = U.num(f.app);
    var st = [['Açılış sayfası', landing, 100], ['Giriş ekranı', auth, landing ? Math.round(auth / landing * 100) : 0], ['Uygulama açılışı', app, landing ? Math.round(app / landing * 100) : 0]];
    return '<div class="adm-funnel">' + st.map(function (s, i) {
      return '<div><div class="adm-funnel-meta"><span>' + s[0] + '</span><b>' + U.nf(s[1]) + ' <small>oturum</small></b></div><div class="adm-funnel-bar"><i style="width:' + Math.max(s[1] ? 4 : 0, s[2]) + '%"></i></div><div class="adm-funnel-pct">' + (i === 0 ? 'Başlangıç' : '%' + s[2] + ' dönüşüm') + '</div></div>';
    }).join('') + '</div>';
  }

  MHA.act('trange', function (el) {
    S.ui.trafficRange = Number(el.dataset.d);
    MHA.load(['traffic', 'trafficUsers'], { force: true }).then(function () { if (S.view === 'traffic') MHA.app.body(); });
    MHA.app.body();
  });
  MHA.act('traffic-csv', function () {
    var t = d('traffic'), rows = [['Gün', 'Açılış', 'Oturum', 'Tekil', 'Giriş yapmış']];
    (t.daily || []).forEach(function (r) { rows.push([r.day, r.opens, r.sessions, r.unique, r.logged]); });
    U.csv('mahallemiz-trafik-' + (S.ui.trafficRange || 7) + 'g.csv', rows);
  });

  MHA.view({
    id: 'traffic', group: 'genel', title: 'Site trafiği', icon: 'chart', eyebrow: 'Analitik',
    desc: 'Ziyaretçi hareketleri, kaynaklar ve cihaz dağılımı. IP ve tam kullanıcı aracısı gösterilmez.',
    lazy: ['traffic', 'trafficUsers'], needs: ['traffic'],
    render: function () {
      var range = S.ui.trafficRange || 7, label = range + ' gün';
      var t = d('traffic'), tot = t.totals || {}, users = d('trafficUsers');
      var opens = U.num(tot.opens_range), sessions = U.num(tot.sessions_range), logged = U.num(tot.logged_range);
      var pps = sessions ? (U.num(tot.session_opens_range) / sessions).toFixed(1) : '0';
      var kpis = [
        { label: 'Bugün', value: U.nf(tot.today), sub: 'sayfa açılışı', tone: 'brand' },
        { label: 'Canlı', value: U.nf(tot.live_now), sub: 'son 5 dakika', tone: 'ok' },
        { label: label, value: U.nf(opens), sub: 'toplam açılış', tone: 'brand' },
        { label: 'Oturum', value: U.nf(sessions), sub: 'tekil ziyaret', tone: 'blue' },
        { label: 'Sayfa / oturum', value: pps, sub: 'etkileşim derinliği' },
        { label: 'Giriş yapmış', value: (opens ? Math.round(logged / opens * 100) : 0) + '%', sub: 'açılışlarda', tone: 'warn' }
      ].map(UI.kpi).join('');
      var daily = t.daily || [], step = Math.ceil(daily.length / 7) || 1;
      var chart = daily.length ? UI.bars({
        alt: 'Günlük açılış, oturum ve tekil ziyaretçi', series: ['Açılış', 'Oturum', 'Tekil'],
        rows: daily.map(function (r, i) { return { label: i === daily.length - 1 ? 'Bugün' : ((i % step === 0 && i < daily.length - step) ? shortDay(r.day) : ''), title: shortDay(r.day) + ': ' + r.opens + ' açılış, ' + r.sessions + ' oturum, ' + r.unique + ' tekil', vals: [U.num(r.opens), U.num(r.sessions), U.num(r.unique)] }; })
      }) : '<div class="adm-meta">Bu aralıkta veri yok.</div>';
      var paths = (t.paths || []).map(function (p) {
        var name = !p.path || p.path === '/' ? 'Ana sayfa' : String(p.path).replace(/^\//, '').replace(/-/g, ' ');
        return '<div class="adm-row"><span class="grow"><b>' + esc(name) + '</b><small>' + esc(p.path || '/') + '</small></span><span class="end"><b>' + U.nf(p.count) + '</b><small>açılış</small></span><span class="end" style="min-width:56px;text-align:right"><b>' + U.nf(p.unique) + '</b><small>tekil</small></span></div>';
      }).join('') || '<div class="adm-meta">Veri yok.</div>';
      var hours = (t.hours || []).map(function (h) { return { label: h.hour % 3 === 0 ? pad(h.hour) : '', title: pad(h.hour) + ':00 · ' + h.count + ' açılış', vals: [U.num(h.count)] }; });
      var visitors = users.length ? users.map(function (u) {
        return '<button type="button" class="adm-row" data-act="open-profile" data-id="' + esc(u.id) + '"><span class="adm-av">' + esc(U.initials(u.display_name)) + '</span><span class="grow"><b class="t">' + esc(U.publicName(u.display_name)) + '</b><small>' + esc(u.user_no || '—') + ' · ' + (u.role === 'admin' ? 'Yönetici' : 'Sakin') + '</small></span><span class="end"><b>' + U.nf(u.opens) + '</b> açılış</span><time>' + esc(U.ago(u.last_seen)) + '</time></button>';
      }).join('') : '<div class="adm-meta">Bu aralıkta giriş yapmış ziyaretçi kaydı yok.</div>';

      return {
        actions: '<div class="adm-range" role="group" aria-label="Zaman aralığı">' + [1, 7, 30, 90].map(function (n) { return '<button type="button" class="' + (range === n ? 'on' : '') + '" data-act="trange" data-d="' + n + '">' + n + ' gün</button>'; }).join('') + '</div>' + UI.btn('CSV', 'traffic-csv', null, { tone: 'ghost', icon: 'download' }),
        html: '<div class="adm-kpis">' + kpis + '</div>' +
          '<div class="adm-grid g2">' + UI.panel({ eyebrow: label, title: 'Ziyaretçi hareketi', body: chart }) + UI.panel({ eyebrow: 'Dönüşüm', title: 'Ziyaretçi yolculuğu', body: funnel(t) }) + '</div>' +
          '<div class="adm-grid g2e">' + UI.panel({ eyebrow: label, title: 'En çok açılan sayfalar', body: paths }) +
            UI.panel({ eyebrow: label, title: 'Trafik kaynakları', body: UI.breakdown(t.referrers, 'source', null, true) + '<div style="height:16px"></div><div class="adm-eyebrow" style="margin-bottom:8px">Ülkeler</div>' + UI.breakdown(t.countries, 'country', null, false) }) + '</div>' +
          '<div class="adm-grid g2e">' + UI.panel({ eyebrow: label, title: 'Sayfa türleri', body: UI.breakdown(t.events, 'event', function (v) { return EVENT[v] || v || 'Diğer'; }, true) }) +
            UI.panel({ eyebrow: label, title: 'Cihaz ve tarayıcı', body: '<div class="adm-grid g2e" style="margin:0"><div>' + UI.breakdown(t.devices, 'device', null, false) + '</div><div>' + UI.breakdown(t.browsers, 'browser', null, false) + '</div></div>' }) + '</div>' +
          '<div class="adm-grid g2e">' + UI.panel({ eyebrow: 'Son 7 gün', title: 'Saatlik yoğunluk', right: '<span class="adm-note">Europe/Istanbul</span>', body: UI.bars({ alt: 'Saatlik yoğunluk', series: ['Açılış'], rows: hours }) }) +
            UI.panel({ eyebrow: label, title: 'Haftalık yoğunluk haritası', body: heatmap(t) }) + '</div>' +
          UI.panel({ eyebrow: label, title: 'Giriş yapmış ziyaretçiler', right: UI.badge(users.length + ' üye', 'ok'), body: '<div>' + visitors + '</div><p class="adm-note" style="margin-top:10px">Yalnızca giriş yapmış üyeler listelenir; anonim ziyaretçiler kimliklendirilmez. Yöneticinin kendi ziyaretleri hariçtir.</p>' }) +
          '<div style="height:14px"></div>' +
          UI.panel({ eyebrow: 'Gizlilik', title: 'Toplu trafik verisi', right: UI.badge('Anonim', 'ok'), body: '<p class="adm-meta">IP adresi ve tam kullanıcı aracısı bu ekranda gösterilmez. Bot trafiği hariç tutulur. Giriş yapmış / anonim açılış: <b>' + U.nf(logged) + ' / ' + U.nf(tot.anonymous_range) + '</b>.</p>' })
      };
    }
  });

  /* ── Mahalleler ────────────────────────────────── */
  MHA.act('hoods-csv', function () {
    var hr = MHA.hoodRows(), rows = [['Mahalle', 'İl', 'İlçe', 'Üye', 'Onaylı', 'Gönderi (30 gün)']];
    hr.rows.forEach(function (h) { rows.push([h.name, h.il || '', h.ilce || '', h.members, h.verified, h.posts_30d == null ? '' : h.posts_30d]); });
    U.csv('mahallemiz-mahalleler.csv', rows);
  });
  MHA.view({
    id: 'hoods', group: 'genel', title: 'Mahalleler', icon: 'map', eyebrow: 'Kapsam',
    desc: 'Hangi mahallede kaç üye var, nerede içerik üretiliyor? Odaklanılacak mahalleyi buradan seç.',
    lazy: ['hoods'],
    render: function () {
      var hr = MHA.hoodRows(), all = hr.rows, q = UI.q();
      var active = all.filter(function (h) { return U.num(h.posts_30d) > 0; }).length;
      var filter = UI.f('hoods', 'all');
      var rows = all.filter(function (h) {
        if (filter === 'active' && !(U.num(h.posts_30d) > 0)) return false;
        if (filter === 'quiet' && U.num(h.posts_30d) > 0) return false;
        if (filter === 'multi' && h.members < 3) return false;
        return U.match(q, [h.name, h.il, h.ilce]);
      });
      var kpis = [
        { label: 'Üyesi olan mahalle', value: U.nf(all.length), tone: 'brand' },
        { label: '3+ üyeli mahalle', value: U.nf(all.filter(function (h) { return h.members >= 3; }).length), sub: 'komşuluk başlayabilir', tone: 'ok' },
        { label: 'Son 30 gün aktif', value: hr.full ? U.nf(active) : '—', sub: hr.full ? 'en az 1 gönderi' : 'SQL güncellemesi gerekli', tone: 'blue' },
        { label: 'En kalabalık', value: all[0] ? all[0].members + ' üye' : '—', sub: all[0] ? all[0].name : '', tone: 'neutral' }
      ].map(UI.kpi).join('');
      var cols = [
        { k: 'name', label: 'Mahalle', sort: true, html: function (h) { return '<div class="adm-cell"><span class="adm-av">' + UI.icon('map', 17) + '</span><div><b>' + esc(h.name) + '</b><small>' + esc(h.il ? h.il + ' / ' + h.ilce : '—') + '</small></div></div>'; } },
        { k: 'members', label: 'Üye', cls: 'r', sort: true, html: function (h) { return U.nf(h.members); } },
        { k: 'verified', label: 'Onaylı', cls: 'r', sort: true, html: function (h) { return U.nf(h.verified); } }
      ];
      if (hr.full) cols.push(
        { k: 'posts_30d', label: 'Gönderi (30g)', cls: 'r', sort: true, html: function (h) { return U.nf(h.posts_30d); } },
        { k: 'last_post_at', label: 'Son gönderi', cls: 'nw', sort: true, html: function (h) { return h.last_post_at ? esc(U.ago(h.last_post_at)) : '—'; } },
        { k: 'state', label: 'Durum', html: function (h) { return U.num(h.posts_30d) > 0 ? UI.badge('Aktif', 'ok') : UI.badge('Sessiz', 'warn'); } }
      );
      return {
        actions: UI.btn('CSV', 'hoods-csv', null, { tone: 'ghost', icon: 'download' }),
        html: '<div class="adm-kpis">' + kpis + '</div>' +
          (hr.full ? '' : '<div class="adm-callout" style="margin:0 0 14px">Şimdilik yalnızca profillerden hesaplanan özet gösteriliyor (il/ilçe ve gönderi sayıları yok).</div>') +
          '<div class="adm-toolbar">' + UI.search('Mahalle, il veya ilçe ara…') + UI.chips('hoods', [{ v: 'all', label: 'Tümü', n: all.length }, { v: 'multi', label: '3+ üye' }].concat(hr.full ? [{ v: 'active', label: 'Aktif' }, { v: 'quiet', label: 'Sessiz' }] : []), 'all') + '<span class="adm-count">' + rows.length + ' mahalle</span></div>' +
          UI.table({ id: 'hoods', cols: cols, rows: rows, sort: 'members', dir: -1, emptyTitle: 'Mahalle bulunamadı', emptyText: 'Arama veya süzgeci değiştir.' })
      };
    }
  });
})();
