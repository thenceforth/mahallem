/* Kapı — mahalle ölçekli, doğrulanmış komşuluk ağı prototipi.
   Bağımlılık yok. Aç: index.html (veya index.html?demo=1) */
(function () {
  'use strict';

  var D = window.KAPI_DATA;
  var KEY = 'kapi.prototype.v2';

  /* ------------------------------------------------------------------ */
  /* ikonlar                                                             */
  /* ------------------------------------------------------------------ */
  var ICONS = {
    home: '<path d="M3.5 10.6 12 3.2l8.5 7.4"/><path d="M5.6 9.6V20h4.9v-5.6h3V20h4.9V9.6"/>',
    box: '<path d="M3.6 7.9 12 3.4l8.4 4.5v8.2L12 20.6l-8.4-4.5z"/><path d="M3.6 7.9 12 12.4l8.4-4.5"/><path d="M12 12.4v8.2"/>',
    store: '<path d="M4.2 9.6 5.8 4h12.4l1.6 5.6"/><path d="M4.2 9.6h15.6V20H4.2z"/><path d="M9.6 20v-5.6h4.8V20"/><path d="M4.2 9.6a2.6 2.6 0 0 0 5.2 0 2.6 2.6 0 0 0 5.2 0 2.6 2.6 0 0 0 5.2 0"/>',
    users: '<circle cx="9.5" cy="8" r="3.4"/><path d="M3.5 20v-1.2a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4V20"/><path d="M16 4.9a3.4 3.4 0 0 1 0 6.2"/><path d="M17.5 14.4a4 4 0 0 1 3 3.9V20"/>',
    map: '<path d="M9 4.6 3.6 6.6v12.8L9 17.4l6 2 5.4-2V4.6l-5.4 2z"/><path d="M9 4.6v12.8M15 6.6v12.8"/>',
    user: '<circle cx="12" cy="8.2" r="3.5"/><path d="M5.2 20.4a7 7 0 0 1 13.6 0"/>',
    shield: '<path d="M12 3.2 19 6v5.6c0 4.4-3 8-7 9.4-4-1.4-7-5-7-9.4V6z"/><path d="m9.2 11.9 2 2 3.6-3.6"/>',
    heart: '<path d="M12 20.2s-7.4-4.6-7.4-9.6a4.1 4.1 0 0 1 7.4-2.5 4.1 4.1 0 0 1 7.4 2.5c0 5-7.4 9.6-7.4 9.6z"/>',
    hand: '<path d="M8 12.6V6.2a1.6 1.6 0 0 1 3.2 0v5.6"/><path d="M11.2 11.4V5.2a1.6 1.6 0 0 1 3.2 0v6.2"/><path d="M14.4 11.6V7a1.6 1.6 0 0 1 3.2 0v7.2a5.4 5.4 0 0 1-5.4 5.4h-1.1a5.4 5.4 0 0 1-4.7-2.8L5 14.2a1.6 1.6 0 0 1 2.7-1.7l1.5 2.1"/>',
    msg: '<path d="M20.2 11.6a7.7 7.7 0 0 1-11.3 6.9L4 19.8l1.3-4.3a7.7 7.7 0 1 1 14.9-3.9z"/>',
    plus: '<path d="M12 5.2v13.6M5.2 12h13.6"/>',
    check: '<path d="m5 12.6 4.6 4.6L19 6.6"/>',
    arrow: '<path d="M4.6 12h14.2"/><path d="m13.6 6.8 5.2 5.2-5.2 5.2"/>',
    x: '<path d="M6 6l12 12M18 6 6 18"/>',
    lock: '<rect x="5.2" y="10.6" width="13.6" height="9.4" rx="2"/><path d="M8.6 10.6V8a3.4 3.4 0 0 1 6.8 0v2.6"/>',
    share: '<path d="M12 15.6V3.9"/><path d="m7.6 8.3 4.4-4.4 4.4 4.4"/><path d="M4.6 13.4v5.4A1.6 1.6 0 0 0 6.2 20.4h11.6a1.6 1.6 0 0 0 1.6-1.6v-5.4"/>',
    doc: '<path d="M13.8 3.4H7a1.8 1.8 0 0 0-1.8 1.8v13.6A1.8 1.8 0 0 0 7 20.6h10a1.8 1.8 0 0 0 1.8-1.8V8.2z"/><path d="M13.6 3.6v4.8h4.8"/><path d="M8.8 13h6.4M8.8 16.2h4"/>',
    phone: '<path d="M6.4 3.6h3l1.6 4-2 1.4a12.4 12.4 0 0 0 6 6l1.4-2 4 1.6v3a2 2 0 0 1-2.2 2C10.4 19.4 4.6 13.6 4.4 5.8a2 2 0 0 1 2-2.2z"/>',
    clock: '<circle cx="12" cy="12" r="8.4"/><path d="M12 7.2V12l3.2 1.9"/>',
    key: '<circle cx="8.2" cy="15.8" r="3.6"/><path d="m10.8 13.2 7-7"/><path d="m15.6 8.4 2 2"/><path d="m17.4 6.6 2 2"/>',
    pin: '<path d="M12 20.6s6.2-5.8 6.2-10.2a6.2 6.2 0 1 0-12.4 0C5.8 14.8 12 20.6 12 20.6z"/><circle cx="12" cy="10.2" r="2.2"/>',
    bell: '<path d="M6.6 16.4h10.8l-1.2-2.2V10a4.2 4.2 0 0 0-8.4 0v4.2z"/><path d="M10 19.2a2.2 2.2 0 0 0 4 0"/>',
    search: '<circle cx="11" cy="11" r="6.4"/><path d="m15.8 15.8 3.6 3.6"/>',
    star: '<path d="M12 3.7l2.55 5.17 5.7.83-4.13 4.02.98 5.68L12 16.72l-5.1 2.68.98-5.68L3.75 9.7l5.7-.83z"/>',
    layers: '<path d="m12 3.6 8.4 4.2L12 12 3.6 7.8z"/><path d="m3.6 12.2 8.4 4.2 8.4-4.2"/><path d="m3.6 16.4 8.4 4.2 8.4-4.2"/>'
  };

  var CATS = {
    duyuru:   { label: 'Duyuru',   c: '#16694C', s: '#E7F1EA' },
    ariza:    { label: 'Arıza',    c: '#A9701A', s: '#FBF1DE' },
    kayip:    { label: 'Kayıp',    c: '#B0553C', s: '#FBEAE4' },
    etkinlik: { label: 'Etkinlik', c: '#3F6BA8', s: '#E9EFF9' },
    soru:     { label: 'Soru',     c: '#6B5B95', s: '#F0ECF8' },
    pazar:    { label: 'Pazar',    c: '#2F7D5D', s: '#E8F2EC' },
    yardim:   { label: 'Yardım',   c: '#C0562B', s: '#FBECE5' },
    esnaf:    { label: 'Esnaf',    c: '#8A5A2B', s: '#F7EEE1' }
  };

  var TYPES = {
    'Ücretsiz': { c: '#16694C', s: '#E7F1EA' },
    'Ödünç':    { c: '#3F6BA8', s: '#E9EFF9' },
    'Satılık':  { c: '#A9701A', s: '#FBF1DE' },
    'Takas':    { c: '#6B5B95', s: '#F0ECF8' }
  };

  var METHOD_ICON = { 'e-Devlet': 'doc', 'Komşu onayı': 'users', 'Muhtar daveti': 'key' };

  var RING_ORDER = ['mahalle', 'sokak', 'bina'];

  var AV = ['#2F7D5D', '#B4632C', '#4A6FA5', '#8A5BB0', '#B0553C', '#3E7E8C', '#7C6A3B'];

  /* ------------------------------------------------------------------ */
  /* yardımcılar                                                         */
  /* ------------------------------------------------------------------ */
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (m) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m];
    });
  }
  function icon(n, sz, cls) {
    sz = sz || 20;
    return '<svg class="ic ' + (cls || '') + '" width="' + sz + '" height="' + sz +
      '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" ' +
      'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (ICONS[n] || '') + '</svg>';
  }
  function num(n) { return Number(n).toLocaleString('tr-TR'); }
  function avColor(name) {
    var h = 0;
    for (var i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) % 9973;
    return AV[h % AV.length];
  }
  function initials(name) {
    var p = String(name).trim().split(/\s+/);
    return ((p[0] || '?')[0] + (p[1] ? p[1][0] : '')).toUpperCase();
  }
  function hexA(hex, a) {
    var n = parseInt(hex.slice(1), 16);
    return 'rgba(' + ((n >> 16) & 255) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')';
  }
  function av(name, cls) {
    var c = avColor(name);
    return '<div class="av ' + (cls || '') + '" style="background:' + hexA(c, 0.13) +
      ';color:' + c + '">' + esc(initials(name)) + '</div>';
  }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function me() { return state.user; }

  var toastTimer;
  function toast(msg) {
    var t = document.getElementById('toast');
    t.textContent = msg;
    t.classList.add('on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove('on'); }, 2900);
  }

  /* ------------------------------------------------------------------ */
  /* durum                                                               */
  /* ------------------------------------------------------------------ */
  function fresh() {
    return {
      view: 'welcome',
      step: 1,
      join: { method: null, verified: false, scanning: false, vouches: [] },
      user: null,
      hood: clone(D.hood),
      posts: clone(D.posts),
      items: clone(D.items),
      approvals: clone(D.approvals),
      members: clone(D.members),
      ring: 'mahalle',
      filter: 'hepsi',
      composer: { open: false, cat: 'duyuru', ring: 'mahalle', text: '' },
      comments: {},
      drafts: {},
      settings: { showStreet: false, showFlat: false, waBridge: true }
    };
  }

  var state = fresh();

  function save() {
    try {
      localStorage.setItem(KEY, JSON.stringify({
        user: state.user, posts: state.posts, items: state.items, members: state.members,
        approvals: state.approvals, hood: state.hood, settings: state.settings,
        filter: state.filter, ring: state.ring, view: state.view
      }));
    } catch (e) { /* file:// kısıtı olabilir */ }
  }

  function load() {
    try {
      var raw = localStorage.getItem(KEY);
      if (!raw) return null;
      var d = JSON.parse(raw);
      if (!d || !d.user) return null;
      var s = fresh();
      s.user = d.user;
      s.posts = d.posts || s.posts;
      s.items = d.items || s.items;
      s.members = d.members || s.members;
      s.approvals = d.approvals || s.approvals;
      s.hood = d.hood || s.hood;
      s.settings = d.settings || s.settings;
      s.filter = d.filter || 'hepsi';
      s.ring = d.ring || 'mahalle';
      s.view = d.view === 'welcome' || d.view === 'join' ? 'feed' : (d.view || 'feed');
      return s;
    } catch (e) { return null; }
  }

  /* ------------------------------------------------------------------ */
  /* ortak parçalar                                                      */
  /* ------------------------------------------------------------------ */
  function brandMark() {
    return '<svg class="mark" viewBox="0 0 24 24" width="23" height="23" aria-hidden="true">' +
      '<path d="M4.6 21V11.2C4.6 6.7 7.9 3.1 12 3.1s7.4 3.6 7.4 8.1V21" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"/>' +
      '<circle cx="12" cy="13.2" r="1.6" fill="currentColor"/></svg>';
  }
  function brand() {
    return '<div class="brand">' + brandMark() + '<span>Kapı</span></div>';
  }
  function pill(text, c, s) {
    return '<span class="pill" style="color:' + c + ';background:' + s + '">' + esc(text) + '</span>';
  }
  function toggleRow(key, label, sub, on) {
    return '<label class="row-sw"><div><b>' + esc(label) + '</b><small>' + esc(sub) + '</small></div>' +
      '<span class="sw"><input type="checkbox" data-toggle="' + key + '" ' + (on ? 'checked' : '') +
      '><span></span></span></label>';
  }
  function emptyState(title, sub) {
    return '<div class="empty card"><div class="empty-ic">' + icon('search', 26) + '</div><b>' +
      esc(title) + '</b><p>' + esc(sub) + '</p></div>';
  }
  function ringName(r) {
    return r === 'sokak' ? 'Sokağım' : r === 'bina' ? 'Binam' : 'Tüm mahalle';
  }

  /* ------------------------------------------------------------------ */
  /* karşılama                                                           */
  /* ------------------------------------------------------------------ */
  function viewWelcome() {
    return '' +
      '<div class="land">' +
        '<header class="top">' +
          brand() +
          '<div class="top-r">' +
            '<span class="top-note">Caferağa Mah. · Kadıköy pilotu</span>' +
            '<button class="btn btn-ghost btn-sm" data-action="demo">Demo hesapla gez</button>' +
          '</div>' +
        '</header>' +

        '<section class="hero">' +
          '<div class="hero-l">' +
            '<p class="eyebrow"><span class="dot"></span>Yalnızca doğrulanmış mahalle sakinleri</p>' +
            '<h1>Mahalle,<br><em>doğrulanmış.</em></h1>' +
            '<p class="lede">Aynı mahallede oturduğu doğrulanmış komşuların kapalı ağı. Duyuru, pazar, ' +
              'esnaf ve yardım tek yerde. Mahallenin dışından kimse göremez — akışı üç halkada sen kısarsın.</p>' +
            '<div class="hero-cta">' +
              '<button class="btn btn-primary btn-lg" data-action="join">Mahallene katıl ' + icon('arrow', 18) + '</button>' +
              '<button class="btn btn-ghost btn-lg" data-action="demo">Demo hesapla gez</button>' +
            '</div>' +
            '<ul class="hero-stats">' +
              '<li><b>' + num(D.hood.verified) + '</b><span>doğrulanmış komşu</span></li>' +
              '<li><b>' + D.hood.streets + '</b><span>sokak, tek mahalle</span></li>' +
              '<li><b>0</b><span>reklam, 0 takipçi sayısı</span></li>' +
            '</ul>' +
          '</div>' +
          '<div class="hero-r">' + previewCard() + verifyCard() + '</div>' +
        '</section>' +

        '<section class="why">' +
          '<h2>Neden farklı?</h2>' +
          '<div class="why-g">' +
            whyItem('shield', 'Adres doğrulaması',
              'e-Devlet belgesi, iki komşu onayı ya da muhtar daveti. Doğrulanmadan mahalle akışını göremezsin.') +
            whyItem('layers', 'Üç halka',
              'Mahalle geniş, mahremiyet dar. Akış üç katmanda: tüm mahalle, sokağın, binan. Gürültüyü sen kısarsın.') +
            whyItem('msg', "WhatsApp'ı yenmiyor",
              'Mahallenin ve binanın WhatsApp gruplarını kaldırmıyor, üstüne biniyor. Özet oraya düşer.') +
          '</div>' +
        '</section>' +

        '<footer class="land-f">' +
          '<span>Prototip · tüm veriler örnektir</span>' +
          '<span>Adres ve daire varsayılan gizli · KVKK odaklı tasarım</span>' +
        '</footer>' +
      '</div>';
  }

  function previewCard() {
    return '' +
      '<div class="pv">' +
        '<div class="pv-top">' +
          '<span class="pv-b">' + icon('map', 14) + '<b>Caferağa</b><i>1.284 komşu</i></span>' +
          '<span class="pv-live"><i></i>canlı</span>' +
        '</div>' +
        '<div class="pv-post">' +
          '<div class="pv-h">' + av('Hüseyin Akgün') +
            '<div><b>Hüseyin A.</b><span>Muhtar · 1 sa önce</span></div>' +
            pill('Duyuru', '#16694C', '#E7F1EA') +
          '</div>' +
          '<p class="pv-text">Yarın 10:00–14:00 arası İSKİ çalışması var, Caferağa genelinde su kesilecek. ' +
            'Muhtarlık önünde iki bidon su bulunduracağız.</p>' +
          '<div class="pv-f"><span>' + icon('heart', 15) + '47</span>' +
            '<span>' + icon('msg', 15) + '4 yorum</span>' +
            '<span class="pv-ring">Tüm mahalle</span></div>' +
        '</div>' +
        '<div class="pv-sep"></div>' +
        '<div class="pv-post mini">' +
          '<div class="pv-h">' + av('Zeynep Arslan') +
            '<div><b>Zeynep A.</b><span>Moda Cad. · 4 sa önce</span></div>' +
            pill('Kayıp', '#B0553C', '#FBEAE4') +
          '</div>' +
          '<p class="pv-text">Fıstık dün akşamdan beri görünmüyor. Gri tekir, boynunda kırmızı tasma var.</p>' +
        '</div>' +
      '</div>';
  }

  function verifyCard() {
    return '' +
      '<div class="pvv">' +
        '<div class="pvv-t">' + icon('shield', 15) + 'Üç doğrulama yolu</div>' +
        '<ul>' +
          '<li>' + icon('check', 14) + 'e-Devlet Yerleşim Yeri Belgesi</li>' +
          '<li>' + icon('check', 14) + 'İki komşunun onayı</li>' +
          '<li>' + icon('check', 14) + 'Muhtar davet kodu</li>' +
        '</ul>' +
        '<div class="pvv-f">' + icon('lock', 13) + 'Doğrulanmadan akış görünmez</div>' +
      '</div>';
  }

  function whyItem(ic, title, text) {
    return '<article class="why-i"><div class="why-ic">' + icon(ic, 20) + '</div>' +
      '<h3>' + esc(title) + '</h3><p>' + esc(text) + '</p></article>';
  }

  /* ------------------------------------------------------------------ */
  /* katılma akışı                                                       */
  /* ------------------------------------------------------------------ */
  function viewJoin() {
    var step = state.step;
    return '' +
      '<div class="join">' +
        '<header class="top">' + brand() +
          '<button class="btn btn-ghost btn-sm" data-action="home">Vazgeç</button>' +
        '</header>' +
        '<div class="join-wrap">' +
          stepper(step) +
          '<div class="join-card">' +
            (step === 1 ? stepHood() : step === 2 ? stepVerify() : stepDone()) +
          '</div>' +
          '<p class="join-foot">' + icon('lock', 14) +
            'Adresin ve daire numaran komşularına varsayılan olarak görünmez.</p>' +
        '</div>' +
      '</div>';
  }

  function stepper(step) {
    var labels = ['Mahalle', 'Doğrulama', 'Tanışma'];
    return '<ol class="stepper">' + labels.map(function (l, i) {
      var n = i + 1;
      var cls = step > n ? 'done' : step === n ? 'now' : '';
      return '<li class="' + cls + '"><span>' + (step > n ? icon('check', 13) : n) + '</span>' + l + '</li>';
    }).join('') + '</ol>';
  }

  function stepHood() {
    return '' +
      '<h2>Hangi mahallede oturuyorsun?</h2>' +
      '<p class="sub">Sadece eşiği geçmiş mahalleler açık. Boş mahalle açmıyoruz — komşuluk yoğunluk ister.</p>' +
      '<div class="bldgs">' +
        D.hoods.map(function (h) {
          if (h.open) {
            return '<button class="bldg ok" data-action="pick-hood" data-id="' + h.id + '">' +
              '<span class="bldg-ic">' + icon('map', 20) + '</span>' +
              '<span class="bldg-b"><b>' + esc(h.name) + '</b><small>' + esc(h.district) + ' · ' +
                num(h.households) + ' hane</small></span>' +
              '<span class="bldg-r"><b>' + num(h.verified) + '</b><small>doğrulanmış</small></span>' +
              icon('arrow', 18) + '</button>';
          }
          return '<button class="bldg locked" data-action="locked" data-name="' + esc(h.name) +
            '" data-v="' + num(h.verified) + '" data-th="' + h.threshold + '">' +
            '<span class="bldg-ic">' + icon('lock', 19) + '</span>' +
            '<span class="bldg-b"><b>' + esc(h.name) + '</b><small>' + esc(h.district) + ' · ' +
              num(h.households) + ' hane</small></span>' +
            '<span class="bldg-r"><b>' + num(h.verified) + '/' + h.threshold + '</b><small>eşik</small></span>' +
            '</button>';
        }).join('') +
      '</div>';
  }

  function stepVerify() {
    var j = state.join;
    return '' +
      '<h2>Kendini doğrula</h2>' +
      '<p class="sub"><b>' + esc(state.hood.name) + '</b> · ' + esc(D.me.street) + ' No:' + esc(D.me.no) +
        '. Bu mahallede oturduğunu üç yoldan biriyle kanıtla.</p>' +
      '<div class="methods">' +
        methodCard('edevlet', 'doc', 'e-Devlet belgesi',
          'Yerleşim Yeri Belgesi PDF’ini yükle. En hızlı ve en güvenilir yol.', true) +
        methodCard('komsu', 'users', 'İki komşu onayı',
          'Mahalleden iki doğrulanmış komşu seni tanıyor ve onay veriyor.', false) +
        methodCard('muhtar', 'key', 'Muhtar daveti',
          'Muhtarlığın WhatsApp’tan gönderdiği davet kodunu gir.', false) +
      '</div>' +
      (j.method ? '<div class="panel">' + methodPanel(j.method) + '</div>' : '') +
      (j.verified
        ? '<div class="join-actions"><span class="okline">' + icon('check', 15) + 'Doğrulandı</span>' +
          '<button class="btn btn-primary" data-action="to-step3">Devam ' + icon('arrow', 17) + '</button></div>'
        : '');
  }

  function methodCard(id, ic, title, text, rec) {
    var on = state.join.method === id;
    return '<button class="method ' + (on ? 'on' : '') + '" data-action="method" data-m="' + id + '">' +
      '<span class="m-ic">' + icon(ic, 19) + '</span>' +
      '<span class="m-b"><b>' + esc(title) + '</b><small>' + esc(text) + '</small></span>' +
      (rec ? '<span class="m-tag">Önerilen</span>' : '') +
      '</button>';
  }

  function methodPanel(m) {
    var j = state.join;
    if (j.verified) {
      return '<div class="verified">' + icon('shield', 20) +
        '<div><b>Mahalle sakini doğrulandı</b><small>' + esc(methodLabel(m)) + ' · ' +
        esc(D.me.street) + ' No:' + esc(D.me.no) + '</small></div></div>';
    }
    if (m === 'edevlet') {
      return '' +
        '<div class="up' + (j.scanning ? ' busy' : '') + '" data-action="verify-edevlet">' +
          '<span class="up-ic">' + icon('doc', 22) + '</span>' +
          '<b>' + (j.scanning ? 'Belge okunuyor…' : 'Yerleşim Yeri Belgesi (PDF)') + '</b>' +
          '<small>' + (j.scanning ? 'Adres ve isim eşleştiriliyor' : 'e-Devlet üzerinden indirdiğin belgeyi seç') + '</small>' +
          '<span class="up-btn">' + (j.scanning ? 'İşleniyor' : 'Belge seç (demo)') + '</span>' +
        '</div>';
    }
    if (m === 'komsu') {
      var list = state.members.filter(function (x) {
        return x.method !== 'Muhtar daveti' && x.name !== D.me.name;
      }).slice(0, 4);
      return '' +
        '<p class="panel-t">Seni tanıyan iki komşuyu seç. Onlara bildirim gider.</p>' +
        '<div class="vouch">' + list.map(function (x) {
          var on = j.vouches.indexOf(x.name) > -1;
          return '<button class="vrow ' + (on ? 'on' : '') + '" data-action="vouch" data-name="' + esc(x.name) + '">' +
            av(x.name, 'sm') + '<span><b>' + esc(x.display) + '</b><small>' + esc(x.street) +
            '</small></span>' +
            '<span class="vcheck">' + (on ? icon('check', 13) : '') + '</span></button>';
        }).join('') + '</div>' +
        '<button class="btn btn-ghost btn-sm" data-action="verify-komsu">Onay isteği gönder (' +
          j.vouches.length + '/2)</button>';
    }
    return '' +
      '<p class="panel-t">Muhtarlık sana <b>CAFERAGA-12</b> kodunu gönderdi.</p>' +
      '<div class="code-row"><input class="inp" data-bind="join-code" value="CAFERAGA-12" spellcheck="false">' +
      '<button class="btn btn-primary" data-action="verify-muhtar">Doğrula</button></div>';
  }

  function methodLabel(m) {
    return m === 'edevlet' ? 'e-Devlet belgesi' : m === 'komsu' ? 'İki komşu onayı' : 'Muhtar daveti';
  }

  function stepDone() {
    var u = state.user || D.me;
    return '' +
      '<div class="done">' +
        '<div class="done-ic">' + icon('check', 26) + '</div>' +
        '<h2>Hoş geldin, ' + esc(String(u.display).split(' ')[0]) + '.</h2>' +
        '<p class="sub">' + esc(state.hood.name) + ' · ' + esc(D.me.street) +
          '. Bundan sonra bu akışı sadece mahalledeki ' + num(state.hood.verified) + ' doğrulanmış komşu görüyor.</p>' +
        '<div class="done-stats">' +
          '<div><b>' + num(state.hood.verified) + '</b><span>doğrulanmış komşu</span></div>' +
          '<div><b>' + D.hood.streets + '</b><span>sokak</span></div>' +
          '<div><b>3</b><span>halka</span></div>' +
        '</div>' +
        '<button class="btn btn-primary btn-lg" data-action="enter">Akışa git ' + icon('arrow', 18) + '</button>' +
        '<p class="done-note">' + icon('msg', 14) +
          ' Bildirimler mahallenin ve binanın WhatsApp gruplarına özet olarak köprülenir.</p>' +
      '</div>';
  }

  /* ------------------------------------------------------------------ */
  /* uygulama kabuğu                                                     */
  /* ------------------------------------------------------------------ */
  var NAV = [
    { v: 'feed', ic: 'home', l: 'Akış' },
    { v: 'items', ic: 'box', l: 'Pazar' },
    { v: 'esnaf', ic: 'store', l: 'Esnaf' },
    { v: 'members', ic: 'users', l: 'Komşular' },
    { v: 'hood', ic: 'map', l: 'Mahalle' }
  ];

  function shell(view) {
    return '' +
      '<div class="mtop">' + brand() +
        '<button class="mav" data-action="goto" data-view="profile">' + av(me().name, 'sm') + '</button></div>' +
      '<div class="shell">' +
        '<aside class="side">' +
          brand() +
          '<div class="bcard">' +
            '<span class="bcard-ic">' + icon('map', 18) + '</span>' +
            '<div><b>' + esc(state.hood.name) + '</b><small>' + esc(state.hood.district) + ' · ' +
              num(state.hood.verified) + ' komşu</small></div>' +
          '</div>' +
          '<nav class="nav">' + NAV.map(function (n) {
            return '<button class="' + (view === n.v ? 'on' : '') + '" data-action="goto" data-view="' + n.v + '">' +
              icon(n.ic, 19) + '<span>' + n.l + '</span></button>';
          }).join('') + '</nav>' +
          '<button class="ucard" data-action="goto" data-view="profile">' +
            av(me().name) +
            '<span><b>' + esc(me().display) + '</b><small>' + esc(me().street) + ' · doğrulanmış</small></span>' +
          '</button>' +
        '</aside>' +
        '<main class="main">' + mainFor(view) + '</main>' +
        '<aside class="rail">' + rail() + '</aside>' +
      '</div>' +
      '<nav class="tabbar">' + NAV.map(function (n) {
        return '<button class="' + (view === n.v ? 'on' : '') + '" data-action="goto" data-view="' + n.v + '">' +
          icon(n.ic, 20) + '<span>' + n.l + '</span></button>';
      }).join('') + '</nav>';
  }

  function mainFor(view) {
    switch (view) {
      case 'items': return viewItems();
      case 'esnaf': return viewEsnaf();
      case 'members': return viewMembers();
      case 'hood': return viewHood();
      case 'profile': return viewProfile();
      default: return viewFeed();
    }
  }

  function rail() {
    var h = state.hood;
    var pct = Math.round((h.reached / h.households) * 100);
    return '' +
      '<div class="card rcard">' +
        '<div class="rcard-h"><span>Mahalle yoğunluğu</span><b>%' + pct + '</b></div>' +
        '<div class="bar"><i style="width:' + pct + '%"></i></div>' +
        '<p>' + num(h.households) + ' hanenin ' + num(h.reached) + '’inde en az bir kişi doğrulandı. ' +
          'Toplam ' + num(h.verified) + ' komşu.</p>' +
        '<button class="btn btn-ghost btn-sm" data-action="invite">' + icon('share', 15) + 'Davet linkini kopyala</button>' +
      '</div>' +
      (state.approvals.length
        ? '<div class="card rcard">' +
            '<div class="rcard-t">' + icon('shield', 16) + 'Onay bekliyor</div>' +
            state.approvals.slice(0, 2).map(function (a) {
              return '<div class="mini-p"><b>' + esc(a.name) + '</b><small>' + esc(a.place) +
                ' · ' + esc(a.when) + '</small></div>';
            }).join('') +
            '<button class="btn btn-ghost btn-sm" data-action="goto" data-view="members">İncele</button>' +
          '</div>'
        : '') +
      '<div class="card rcard">' +
        '<div class="rcard-t">' + icon('msg', 16) + 'WhatsApp köprüsü</div>' +
        '<p>Yeni gönderiler mahallenin ve binanın WhatsApp grubuna özet olarak düşer. Gruplar yaşamaya devam eder.</p>' +
        toggleRow('waBridge', 'Köprü açık', '', state.settings.waBridge) +
      '</div>';
  }

  /* ------------------------------------------------------------------ */
  /* akış                                                                */
  /* ------------------------------------------------------------------ */
  function ringsUI() {
    return '<div class="rings">' + RING_ORDER.map(function (r) {
      var x = D.rings[r];
      return '<button class="ring ' + (state.ring === r ? 'on' : '') + '" data-action="ring" data-r="' + r + '">' +
        '<span>' + esc(x.label) + '</span><small>' + esc(x.sub) + ' · ' + num(x.count) + '</small></button>';
    }).join('') + '</div>';
  }

  function ringMatch(p) {
    if (state.ring === 'mahalle') return true;
    if (state.ring === 'sokak') return p.ring === 'sokak' || p.ring === 'bina';
    return p.ring === 'bina';
  }

  function viewFeed() {
    var list = state.posts.filter(function (p) {
      return ringMatch(p) && (state.filter === 'hepsi' || p.cat === state.filter);
    });
    var filters = ['hepsi'].concat(Object.keys(CATS));
    return '' +
      '<div class="page-h">' +
        '<div><p class="crumb">' + esc(state.hood.name) + ' · ' + esc(state.hood.district) + '</p>' +
        '<h1>Mahalle akışı</h1></div>' +
        '<button class="btn btn-primary btn-sm" data-action="post-open">' + icon('plus', 17) + 'Gönderi</button>' +
      '</div>' +
      ringsUI() +
      '<div class="filters">' + filters.map(function (f) {
        return '<button class="chip ' + (state.filter === f ? 'on' : '') + '" data-action="filter" data-f="' + f + '">' +
          (f === 'hepsi' ? 'Hepsi' : CATS[f].label) + '</button>';
      }).join('') + '</div>' +
      (state.composer.open ? composer() : '') +
      '<div class="feed">' +
        (list.length ? list.map(postCard).join('') : emptyState('Bu halkada henüz gönderi yok', 'İlk gönderiyi sen paylaş.')) +
      '</div>';
  }

  function composer() {
    return '' +
      '<div class="card composer">' +
        '<div class="comp-top">' + av(me().name) +
          '<div><b>' + esc(me().display) + '</b><small>Sadece ' + esc(state.hood.name) +
          ' sakinleri görecek</small></div></div>' +
        '<textarea data-bind="composer" rows="3" placeholder="Mahalleye bir şey söyle…">' +
          esc(state.composer.text) + '</textarea>' +
        '<div class="comp-rows">' +
          '<div class="comp-label">Kime görünsün?</div>' +
          '<div class="comp-cats">' + RING_ORDER.map(function (r) {
            return '<button class="chip sm ' + (state.composer.ring === r ? 'on' : '') +
              '" data-action="comp-ring" data-r="' + r + '">' + ringName(r) + '</button>';
          }).join('') + '</div>' +
        '</div>' +
        '<div class="comp-rows">' +
          '<div class="comp-label">Tür</div>' +
          '<div class="comp-cats">' + Object.keys(CATS).map(function (k) {
            return '<button class="chip sm ' + (state.composer.cat === k ? 'on' : '') +
              '" data-action="comp-cat" data-c="' + k + '">' + CATS[k].label + '</button>';
          }).join('') + '</div>' +
        '</div>' +
        '<div class="comp-f">' +
          '<button class="btn btn-ghost btn-sm" data-action="post-cancel">Vazgeç</button>' +
          '<button class="btn btn-primary btn-sm" data-action="post-send">Paylaş</button>' +
        '</div>' +
      '</div>';
  }

  function postCard(p) {
    var cat = CATS[p.cat] || CATS.duyuru;
    var open = !!state.comments[p.id];
    return '' +
      '<article class="card post" data-id="' + p.id + '">' +
        '<div class="post-h">' + av(p.author) +
          '<div class="post-who">' +
            '<div class="post-name">' + esc(p.author) +
              (p.role ? '<span class="role">' + esc(p.role) + '</span>' : '') + '</div>' +
            '<div class="post-sub">' + (p.place ? esc(p.place) + ' · ' : '') + esc(p.time) + '</div>' +
          '</div>' +
          pill(cat.label, cat.c, cat.s) +
        '</div>' +
        '<p class="post-text">' + esc(p.text) + '</p>' +
        '<div class="post-f">' +
          '<button class="act ' + (p.liked ? 'on' : '') + '" data-action="like" data-id="' + p.id + '">' +
            icon('heart', 17) + '<span>' + p.likes + '</span></button>' +
          '<button class="act help ' + (p.helped ? 'on' : '') + '" data-action="help" data-id="' + p.id + '">' +
            icon('hand', 17) +
            (p.helps > 0
              ? '<em>Yardım edebilirim</em><span>' + p.helps + '</span>'
              : '<span>0</span>') + '</button>' +
          '<button class="act" data-action="comments" data-id="' + p.id + '">' +
            icon('msg', 17) + '<span>' + p.comments.length + '</span></button>' +
          '<span class="post-ring">' + icon('layers', 12) + ringName(p.ring) + '</span>' +
          '<button class="act last" data-action="wa" data-id="' + p.id + '" title="WhatsApp’a aktar">' +
            icon('share', 16) + '</button>' +
        '</div>' +
        (open ? commentBlock(p)
          : (p.comments.length ? '<button class="cm-more" data-action="comments" data-id="' + p.id + '">' +
              p.comments.length + ' yorumu gör</button>' : '')) +
      '</article>';
  }

  function commentBlock(p) {
    return '' +
      '<div class="cm">' +
        p.comments.map(function (c) {
          return '<div class="cm-i">' + av(c.author, 'xs') +
            '<div><b>' + esc(c.author) + '</b> ' + esc(c.text) + '</div></div>';
        }).join('') +
        '<div class="cm-add">' +
          '<input class="inp" data-bind="draft" data-id="' + p.id + '" placeholder="Yorum yaz…" value="' +
            esc(state.drafts[p.id] || '') + '">' +
          '<button class="btn btn-primary btn-sm" data-action="comment-send" data-id="' + p.id + '">Gönder</button>' +
        '</div>' +
      '</div>';
  }

  /* ------------------------------------------------------------------ */
  /* pazar                                                               */
  /* ------------------------------------------------------------------ */
  function viewItems() {
    return '' +
      '<div class="page-h">' +
        '<div><p class="crumb">' + esc(state.hood.name) + '</p><h1>Mahalle pazarı</h1></div>' +
        '<button class="btn btn-primary btn-sm" data-action="item-new">' + icon('plus', 17) + 'İlan ver</button>' +
      '</div>' +
      '<p class="lead-p">Mahalle içinde ücretsiz, ödünç veya satılık. Kargo yok, kavga yok — kapı komşu.</p>' +
      '<div class="items">' + state.items.map(itemCard).join('') + '</div>';
  }

  function itemCard(it) {
    var t = TYPES[it.type] || TYPES['Ücretsiz'];
    return '' +
      '<article class="card item">' +
        '<div class="it-thumb" style="background:' + (it.tint || '#F1EDE4') + '"><span>' + it.emoji + '</span></div>' +
        '<div class="it-b">' +
          '<div class="it-top"><h3>' + esc(it.title) + '</h3>' + pill(it.type, t.c, t.s) + '</div>' +
          '<p>' + esc(it.note) + '</p>' +
          '<div class="it-meta">' + av(it.owner, 'xs') +
            '<span>' + esc(it.owner) + ' · ' + esc(it.place) + ' · ' + esc(it.time) + '</span></div>' +
          (it.claimed
            ? '<div class="it-claim">' + icon('check', 15) + 'Sana ayrıldı · WhatsApp’tan yaz</div>'
            : '<div class="it-f">' +
                (it.price ? '<b class="price">' + esc(it.price) + '</b>' : '') +
                '<button class="btn btn-ghost btn-sm" data-action="claim" data-id="' + it.id + '">' +
                (it.type === 'Ödünç' ? 'Ödünç iste' : it.type === 'Satılık' ? 'İlgileniyorum' : 'İstiyorum') +
                '</button></div>') +
        '</div>' +
      '</article>';
  }

  /* ------------------------------------------------------------------ */
  /* esnaf                                                               */
  /* ------------------------------------------------------------------ */
  function viewEsnaf() {
    return '' +
      '<div class="page-h">' +
        '<div><p class="crumb">' + esc(state.hood.name) + ' · ' + D.esnaf.length + ' esnaf, ' +
          D.usta.length + ' usta</p><h1>Mahalle esnafı</h1></div>' +
        '<button class="btn btn-ghost btn-sm" data-action="pro-new">' + icon('plus', 17) + 'Esnaf öner</button>' +
      '</div>' +
      '<p class="lead-p">Reklam değil, komşu önerisi. Esnaf profilleri mahalleliye ücretsiz; ' +
        'işletmeler isterse aylık üyelikle öne çıkıyor.</p>' +
      '<h2 class="sec-h">Dükkânlar</h2>' +
      '<div class="pros">' + D.esnaf.map(shopCard).join('') + '</div>' +
      '<h2 class="sec-h">Ustalar</h2>' +
      '<div class="pros">' + D.usta.map(proCard).join('') + '</div>';
  }

  function shopCard(s) {
    return '' +
      '<article class="card pro">' +
        '<div class="pro-av">' + s.emoji + '</div>' +
        '<div class="pro-b">' +
          '<div class="pro-h"><b>' + esc(s.name) + '</b>' +
            '<span class="stars">' + icon('star', 12) + s.rating + '</span>' +
            (s.paid ? '<span class="paidtag">Esnaf üyeliği</span>' : '') + '</div>' +
          '<div class="pro-job">' + esc(s.kind) + ' · ' + esc(s.place) + ' · ' + s.since + '’den beri</div>' +
          '<p>' + esc(s.note) + '</p>' +
          '<div class="pro-f">' +
            '<span class="softpill">' + s.recs + ' komşu önerdi</span>' +
            '<button class="btn btn-ghost btn-sm" data-action="pro-act" data-id="' + s.id + '">' +
              icon('pin', 15) + 'Yol tarifi</button>' +
            '<button class="btn btn-primary btn-sm" data-action="pro-act" data-id="' + s.id + '">' +
              icon('msg', 15) + 'WhatsApp</button>' +
          '</div>' +
        '</div>' +
      '</article>';
  }

  function proCard(p) {
    return '' +
      '<article class="card pro">' +
        '<div class="pro-av">' + p.emoji + '</div>' +
        '<div class="pro-b">' +
          '<div class="pro-h"><b>' + esc(p.name) + '</b>' +
            '<span class="stars">' + icon('star', 12) + p.rating + '</span></div>' +
          '<div class="pro-job">' + esc(p.kind) + ' · ' + esc(p.place) + ' · ' + p.recs + ' komşu önerdi</div>' +
          '<p>' + esc(p.note) + '</p>' +
          '<div class="pro-f">' +
            '<span class="softpill">Mahalle önerisi</span>' +
            '<button class="btn btn-ghost btn-sm" data-action="pro-act" data-id="' + p.id + '">' +
              icon('phone', 15) + 'Ara</button>' +
            '<button class="btn btn-primary btn-sm" data-action="pro-act" data-id="' + p.id + '">' +
              icon('msg', 15) + 'WhatsApp</button>' +
          '</div>' +
        '</div>' +
      '</article>';
  }

  /* ------------------------------------------------------------------ */
  /* komşular                                                            */
  /* ------------------------------------------------------------------ */
  function viewMembers() {
    return '' +
      '<div class="page-h">' +
        '<div><p class="crumb">' + esc(state.hood.name) + ' · ' + D.hood.streets + ' sokak</p>' +
        '<h1>Komşular</h1></div>' +
        '<span class="count">' + num(state.hood.verified) + ' doğrulanmış</span>' +
      '</div>' +
      (state.approvals.length
        ? '<section class="pending">' +
            '<div class="pending-h">' + icon('shield', 17) + '<b>Onay bekleyen ' + state.approvals.length + ' kişi</b></div>' +
            '<p class="muted">Bunlar mahallede oturduğunu henüz kanıtlamadı. Onay verirsen mahalle akışını görebilirler.</p>' +
            state.approvals.map(approvalCard).join('') +
          '</section>'
        : '') +
      '<div class="members">' + state.members.map(memberCard).join('') + '</div>' +
      '<div class="more-row">' + num(state.hood.verified) + ' komşudan ' + state.members.length +
        '’i gösteriliyor<button class="btn btn-ghost btn-sm" data-action="more">Tümünü gör</button></div>';
  }

  function approvalCard(a) {
    return '' +
      '<div class="appr">' + av(a.name) +
        '<div class="appr-b"><b>' + esc(a.name) + '</b>' +
          '<small>' + esc(a.place) + ' · ' + esc(a.method) + ' · ' + esc(a.when) + '</small>' +
          '<p>' + esc(a.note) + '</p></div>' +
        '<div class="appr-a">' +
          '<button class="btn btn-primary btn-sm" data-action="approve" data-id="' + a.id + '">Onayla</button>' +
          '<button class="btn btn-ghost btn-sm" data-action="reject" data-id="' + a.id + '">Reddet</button>' +
        '</div>' +
      '</div>';
  }

  function memberCard(m) {
    return '' +
      '<button class="card mcard" data-action="hello" data-id="' + esc(m.name) + '">' +
        av(m.name, 'lg') +
        '<b class="mname">' + esc(m.display) + '</b>' +
        '<span class="mdaire">' + esc(m.street) + '</span>' +
        (m.role ? '<span class="mrole">' + esc(m.role) + '</span>' : '') +
        '<span class="mver">' + icon(METHOD_ICON[m.method] || 'shield', 12) + esc(m.method) + '</span>' +
        '<span class="mhello">Merhaba de</span>' +
      '</button>';
  }

  /* ------------------------------------------------------------------ */
  /* mahalle                                                             */
  /* ------------------------------------------------------------------ */
  function viewHood() {
    var h = state.hood;
    var pct = Math.round((h.reached / h.households) * 100);
    var methods = Object.keys(D.methods);
    var sum = methods.reduce(function (a, k) { return a + D.methods[k]; }, 0) || 1;
    return '' +
      '<div class="page-h"><div><p class="crumb">' + esc(h.district) + ' · ' + esc(h.city) + '</p><h1>Mahalle</h1></div></div>' +

      '<section class="card bldg-hero">' +
        '<div class="bh-l"><span class="bh-ic">' + icon('map', 22) + '</span>' +
          '<div><h2>' + esc(h.name) + '</h2><p>' + h.streets + ' sokak · ' + num(h.households) + ' hane</p></div></div>' +
        '<div class="bh-r"><b>' + num(h.verified) + '</b><small>doğrulanmış komşu</small></div>' +
      '</section>' +

      '<div class="grid2">' +
        '<section class="card pad">' +
          '<h3>Yoğunluk</h3>' +
          '<div class="bar big"><i style="width:' + pct + '%"></i></div>' +
          '<p class="muted">' + num(h.households) + ' hanenin ' + num(h.reached) + '’inde en az bir kişi var (%' + pct +
            '). Mahalle eşiği 250 komşu: altında kalan mahalleyi açmıyoruz.</p>' +
          '<button class="btn btn-ghost btn-sm" data-action="invite">' + icon('share', 15) + 'Davet linkini kopyala</button>' +
        '</section>' +
        '<section class="card pad">' +
          '<h3>Doğrulama yolları</h3>' +
          '<ul class="mbars">' + methods.map(function (k) {
            return '<li><span>' + esc(k) + '</span><div class="mini-bar"><i style="width:' +
              Math.round((D.methods[k] / sum) * 100) + '%"></i></div><b>' + num(D.methods[k]) + '</b></li>';
          }).join('') + '</ul>' +
        '</section>' +
      '</div>' +

      '<section class="card pad">' +
        '<h3>Mahalle nabzı</h3>' +
        '<div class="pulse">' + D.pulse.map(function (p) {
          return '<div><b>' + p.v + '</b><span>' + esc(p.k) + '</span><small>' + esc(p.s) + '</small></div>';
        }).join('') + '</div>' +
      '</section>' +

      '<section class="card pad">' +
        '<h3>Muhtar ve belediye</h3>' +
        '<div class="muhtar">' + av('Hüseyin Akgün', 'lg') +
          '<div><b>Hüseyin Akgün</b><small>Caferağa Muhtarı · Muhtarlık, Moda Cad. No:1</small>' +
          '<p>Doğrulanmış muhtar hesabı: mahalle duyurusu yayınlayabilir, yeni sakinleri davet edebilir, ' +
          'belediye taleplerini doğrudan iletebilir.</p></div>' +
        '</div>' +
        '<div class="chiprow">' +
          '<span class="softpill">' + icon('check', 12) + 'Muhtar doğrulandı</span>' +
          '<span class="softpill">Kadıköy Belediyesi ile hat açık</span>' +
        '</div>' +
      '</section>' +

      '<section class="card pad">' +
        '<h3>Mahalle kuralları</h3>' +
        '<ul class="rules">' + D.rules.map(function (r) {
          return '<li>' + icon('check', 14) + '<span>' + esc(r) + '</span></li>';
        }).join('') + '</ul>' +
      '</section>';
  }

  /* ------------------------------------------------------------------ */
  /* profil                                                              */
  /* ------------------------------------------------------------------ */
  function viewProfile() {
    var u = me();
    return '' +
      '<div class="page-h"><div><p class="crumb">Hesap</p><h1>Profil</h1></div></div>' +

      '<section class="card me">' +
        '<div class="me-l">' + av(u.name, 'lg') +
          '<div><h2>' + esc(u.display) + '</h2>' +
          '<p>' + esc(u.name) + ' · ' + esc(u.street) + (u.flat ? ' No:' + esc(u.flat) : '') + '</p></div></div>' +
        '<span class="pill ok">' + icon('shield', 13) + 'Doğrulanmış</span>' +
      '</section>' +

      '<section class="card pad">' +
        '<h3>Doğrulama katmanları</h3>' +
        '<ul class="layers">' +
          '<li><span class="lk">' + icon('check', 13) + '</span><div><b>Mahalle sakini</b>' +
            '<small>' + esc(methodLabel(u.method === 'e-Devlet' ? 'edevlet' : u.method === 'Komşu onayı' ? 'komsu' : 'muhtar')) +
            ' · ' + esc(u.street) + ' No:' + esc(u.flat) + '</small></div></li>' +
          '<li><span class="lk">' + icon('check', 13) + '</span><div><b>Telefon doğrulandı</b>' +
            '<small>+90 5** *** ** 42</small></div></li>' +
          '<li><span class="lk">' + icon('check', 13) + '</span><div><b>Halkalar</b>' +
            '<small>Tüm mahalle · Moda Cad. · Deniz Apt.</small></div></li>' +
        '</ul>' +
      '</section>' +

      '<section class="card pad">' +
        '<h3>Mahremiyet</h3>' +
        toggleRow('showStreet', 'Sokak adresim görünsün', 'Kapalıyken komşular sadece “Caferağa sakini” görür.', state.settings.showStreet) +
        toggleRow('showFlat', 'Daire numaram görünsün', 'Kapalıyken bina içi akışta da görünmez.', state.settings.showFlat) +
        toggleRow('waBridge', 'WhatsApp köprüsü', 'Yeni gönderi özeti mahallenin grubuna düşer.', state.settings.waBridge) +
      '</section>' +

      '<section class="card pad">' +
        '<h3>Demo</h3>' +
        '<p class="muted">Bu bir prototip. Aşağıdaki düğmeler akışı baştan başlatır.</p>' +
        '<div class="demo-btns">' +
          '<button class="btn btn-ghost btn-sm" data-action="join">Doğrulama akışını gör</button>' +
          '<button class="btn btn-ghost btn-sm" data-action="reset">Demoyu sıfırla</button>' +
        '</div>' +
      '</section>';
  }

  /* ------------------------------------------------------------------ */
  /* render                                                              */
  /* ------------------------------------------------------------------ */
  function render() {
    if ((state.view !== 'welcome' && state.view !== 'join') && !state.user) state.view = 'welcome';
    var app = document.getElementById('app');
    if (state.view === 'welcome') app.innerHTML = viewWelcome();
    else if (state.view === 'join') app.innerHTML = viewJoin();
    else app.innerHTML = shell(state.view);
  }

  function go(view) {
    state.view = view;
    state.composer.open = false;
    render();
    window.scrollTo({ top: 0, behavior: 'auto' });
  }

  /* ------------------------------------------------------------------ */
  /* eylemler                                                            */
  /* ------------------------------------------------------------------ */
  function demoLogin() {
    state.user = {
      name: D.me.name, display: D.me.display, street: D.me.street,
      flat: D.me.flat, method: D.me.method, since: D.me.since
    };
    state.view = 'feed';
    save();
    render();
  }

  var ACTIONS = {
    'home': function () { state.view = 'welcome'; render(); },
    'demo': demoLogin,
    'join': function () {
      state.step = 1;
      state.join = { method: null, verified: false, scanning: false, vouches: [] };
      state.view = 'join';
      render();
    },
    'locked': function (el) {
      toast(el.dataset.name + ': ' + el.dataset.v + '/' + el.dataset.th + ' komşu. Eşiğe ulaşınca açılıyor.');
    },
    'pick-hood': function () { state.step = 2; render(); },
    'method': function (el) {
      state.join.method = el.dataset.m;
      state.join.verified = false;
      state.join.scanning = false;
      render();
    },
    'verify-edevlet': function () {
      if (state.join.scanning || state.join.verified) return;
      state.join.scanning = true;
      render();
      setTimeout(function () {
        state.join.scanning = false;
        state.join.verified = true;
        render();
        toast('Belge doğrulandı · Yerleşim Yeri Belgesi');
      }, 1000);
    },
    'vouch': function (el) {
      var n = el.dataset.name;
      var i = state.join.vouches.indexOf(n);
      if (i > -1) state.join.vouches.splice(i, 1);
      else if (state.join.vouches.length < 2) state.join.vouches.push(n);
      else { toast('En fazla iki komşu seçebilirsin.'); return; }
      render();
    },
    'verify-komsu': function () {
      if (state.join.vouches.length < 2) { toast('İki komşu seçmen gerekiyor.'); return; }
      state.join.verified = true;
      render();
      toast(state.join.vouches.map(function (n) { return n.split(' ')[0]; }).join(' ve ') + ' onayladı.');
    },
    'verify-muhtar': function () {
      var inp = document.querySelector('[data-bind="join-code"]');
      var v = (inp ? inp.value : '').toUpperCase().replace(/\s/g, '');
      if (v === 'CAFERAGA-12' || v === 'CAFERAGA12') {
        state.join.verified = true;
        render();
        toast('Muhtar daveti doğrulandı.');
      } else { toast('Kod hatalı. İpucu: CAFERAGA-12'); }
    },
    'to-step3': function () {
      var names = { edevlet: 'e-Devlet', komsu: 'Komşu onayı', muhtar: 'Muhtar daveti' };
      if (!state.user) {
        state.user = {
          name: D.me.name, display: D.me.display, street: D.me.street, flat: D.me.flat,
          method: names[state.join.method] || 'e-Devlet', since: 'bugün'
        };
        if (!state.members.filter(function (x) { return x.name === D.me.name; }).length) {
          state.members.unshift({
            name: D.me.name, display: D.me.display, street: D.me.street,
            role: '', method: state.user.method, since: 'bugün'
          });
        }
      }
      state.step = 3;
      save();
      render();
    },
    'enter': function () {
      if (!state.user) demoLogin();
      state.view = 'feed';
      save();
      render();
      window.scrollTo(0, 0);
    },

    'goto': function (el) { go(el.dataset.view); },
    'ring': function (el) { state.ring = el.dataset.r; save(); render(); },
    'filter': function (el) { state.filter = el.dataset.f; save(); render(); },

    'post-open': function () { state.composer.open = true; render(); },
    'post-cancel': function () { state.composer.open = false; state.composer.text = ''; render(); },
    'comp-cat': function (el) { state.composer.cat = el.dataset.c; render(); },
    'comp-ring': function (el) { state.composer.ring = el.dataset.r; render(); },
    'post-send': function () {
      var t = (state.composer.text || '').trim();
      if (!t) { toast('Bir şey yazman gerekiyor.'); return; }
      var r = state.composer.ring;
      state.posts.unshift({
        id: 'p' + Date.now(), cat: state.composer.cat, ring: r,
        author: me().display, place: r === 'bina' ? 'Deniz Apt. No:12' : me().street,
        role: '', time: 'şimdi', likes: 0, helps: 0, liked: false, helped: false, text: t, comments: []
      });
      state.composer = { open: false, cat: 'duyuru', ring: 'mahalle', text: '' };
      state.ring = 'mahalle';
      state.filter = 'hepsi';
      save(); render();
      toast('Paylaşıldı · ' + (r === 'bina' ? 'sadece binana' : r === 'sokak' ? 'sadece sokağına' : 'tüm mahalleye') + ' gitti.');
    },
    'like': function (el) {
      var p = find(state.posts, el.dataset.id);
      if (!p) return;
      p.liked = !p.liked;
      p.likes += p.liked ? 1 : -1;
      save(); render();
    },
    'help': function (el) {
      var p = find(state.posts, el.dataset.id);
      if (!p) return;
      p.helped = !p.helped;
      p.helps += p.helped ? 1 : -1;
      save(); render();
      if (p.helped) toast('Komşuna haber verildi.');
    },
    'comments': function (el) {
      var id = el.dataset.id;
      state.comments[id] = !state.comments[id];
      render();
      var inp = document.querySelector('input[data-bind="draft"][data-id="' + id + '"]');
      if (inp) inp.focus();
    },
    'comment-send': function (el) {
      var id = el.dataset.id;
      var t = (state.drafts[id] || '').trim();
      if (!t) { toast('Yorum boş.'); return; }
      var p = find(state.posts, id);
      if (!p) return;
      p.comments.push({ author: me().display, text: t });
      state.drafts[id] = '';
      save(); render();
    },
    'wa': function () { toast('Gönderi WhatsApp’a aktarıldı (demo).'); },

    'claim': function (el) {
      var it = find(state.items, el.dataset.id);
      if (!it) return;
      it.claimed = true;
      save(); render();
      toast(it.owner + '’e haber verildi. WhatsApp’tan yazabilirsin.');
    },
    'item-new': function () { toast('İlan verme formu demoda kapalı.'); },
    'pro-act': function (el) {
      var p = find(D.esnaf, el.dataset.id) || find(D.usta, el.dataset.id);
      toast((p ? p.name : 'Esnaf') + ' ile iletişim… (demo)');
    },
    'pro-new': function () { toast('Esnaf/usta önerisi demoda kapalı.'); },
    'more': function () { toast('1.284 komşunun tamamı demoda yüklenmiyor.'); },

    'approve': function (el) {
      var id = el.dataset.id;
      var a = find(state.approvals, id);
      if (!a) return;
      state.approvals = state.approvals.filter(function (x) { return x.id !== id; });
      state.hood.verified += 1;
      state.hood.reached += 1;
      state.members.unshift({
        name: a.name, display: a.name.split(' ')[0] + ' ' + (a.name.split(' ')[1] || '').charAt(0) + '.',
        street: a.place, role: '', method: a.method, since: 'bugün'
      });
      save(); render();
      toast(a.name.split(' ')[0] + ' mahalleye katıldı. ' + num(state.hood.verified) + ' doğrulanmış komşu.');
    },
    'reject': function (el) {
      var id = el.dataset.id;
      state.approvals = state.approvals.filter(function (x) { return x.id !== id; });
      save(); render();
      toast('Reddedildi. Kişiye gerekçe gösterilmez.');
    },
    'hello': function (el) {
      toast(el.dataset.id.split(' ')[0] + '’e merhaba gönderildi.');
    },
    'invite': function () {
      var link = 'kapi.app/m/' + state.hood.name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
      var done = false;
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(link);
          done = true;
        }
      } catch (e) { done = false; }
      toast(done ? 'Davet linki kopyalandı: ' + link : 'Davet linki: ' + link);
    },
    'reset': function () {
      try { localStorage.removeItem(KEY); } catch (e) {}
      state = fresh();
      render();
      window.scrollTo(0, 0);
      toast('Demo sıfırlandı.');
    }
  };

  function find(arr, id) {
    for (var i = 0; i < arr.length; i++) if (arr[i].id === id) return arr[i];
    return null;
  }

  /* ------------------------------------------------------------------ */
  /* olaylar                                                             */
  /* ------------------------------------------------------------------ */
  document.addEventListener('click', function (e) {
    var el = e.target.closest ? e.target.closest('[data-action]') : null;
    if (!el) return;
    var fn = ACTIONS[el.dataset.action];
    if (!fn) return;
    e.preventDefault();
    fn(el);
  });

  document.addEventListener('input', function (e) {
    var el = e.target;
    var bind = el.getAttribute && el.getAttribute('data-bind');
    if (bind === 'composer') state.composer.text = el.value;
    else if (bind === 'draft') state.drafts[el.dataset.id] = el.value;
  });

  document.addEventListener('change', function (e) {
    var key = e.target && e.target.getAttribute && e.target.getAttribute('data-toggle');
    if (!key) return;
    state.settings[key] = e.target.checked;
    save();
    toast(e.target.checked ? 'Açıldı.' : 'Kapatıldı.');
    render();
  });

  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Enter') return;
    var el = e.target;
    if (el.getAttribute && el.getAttribute('data-bind') === 'draft') {
      var btn = document.querySelector('[data-action="comment-send"][data-id="' + el.dataset.id + '"]');
      if (btn) { e.preventDefault(); ACTIONS['comment-send']({ dataset: { id: el.dataset.id } }); }
    }
    if (el.getAttribute && el.getAttribute('data-bind') === 'join-code') {
      var b = document.querySelector('[data-action="verify-muhtar"]');
      if (b) { e.preventDefault(); ACTIONS['verify-muhtar'](); }
    }
  });

  /* ------------------------------------------------------------------ */
  /* başlat                                                              */
  /* ------------------------------------------------------------------ */
  (function init() {
    var q = new URLSearchParams(location.search);
    if (q.has('reset')) { try { localStorage.removeItem(KEY); } catch (e) {} }
    else {
      var saved = load();
      if (saved) state = saved;
    }
    if (q.has('demo') && !state.user) demoLogin();
    if (q.get('view') && state.user) state.view = q.get('view');
    if (q.get('ring')) state.ring = q.get('ring');
    if (q.get('method')) { state.join.method = q.get('method'); state.step = 2; state.view = 'join'; }
    if (q.get('step')) state.step = Math.max(1, Math.min(3, parseInt(q.get('step'), 10) || 1));
    if ((state.view !== 'welcome' && state.view !== 'join') && !state.user) state.view = 'welcome';
    render();
  })();
})();
