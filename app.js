/* Mahallemı — mahalle ölçekli, doğrulanmış komşuluk ağı prototipi.
   Bağımlılık yok. Aç: index.html (veya index.html?demo=1) */
(function () {
  'use strict';

  var D = window.KAPI_DATA;
  var KEY = 'mahallemiz.state.v1';
  var BIZ_MODS_DEFAULT = {
    e1: ['randevu', 'sayfa', 'ekip', 'vardiya', 'atama', 'mesai', 'sira', 'sadakat', 'etkinlik'], e2: ['sayfa', 'sadakat'], e3: ['sayfa'], e4: ['sayfa'],
    e5: ['durum', 'sayfa'], e6: ['durum', 'sayfa'], e7: ['durum', 'sayfa'],
    e8: ['randevu', 'sayfa', 'ekip', 'vardiya', 'atama'], e9: ['sayfa', 'sira'], e10: ['sayfa', 'sadakat', 'etkinlik'], e11: ['sayfa'],
    e12: ['sayfa', 'sira'], e13: ['durum', 'sayfa'],
    e14: ['randevu', 'sayfa'], e15: ['randevu', 'sayfa'], e16: ['durum', 'sayfa'],
    e17: ['durum', 'sayfa'], e18: ['durum', 'sayfa'], e19: ['durum', 'sayfa'],
    e20: ['randevu', 'sayfa'],
    e21: ['sayfa', 'ekip', 'vardiya', 'atama', 'mesai', 'etkinlik']
  };
  function bizModsDefault() { return JSON.parse(JSON.stringify(BIZ_MODS_DEFAULT)); }
  var PILOT = 'Caferağa';
var DEMO_SEED = 76;
  window.MAHALLEM_VERSION = 81;
  var SITE = 'https://thenceforth.github.io/mahallem/';
  var DAVET_CODES = ['CAFERAGA-7X2', 'DAVET-2026'];

  function davetCode() {
    var pilot = (state.join && state.join.sel && state.join.sel.m === PILOT) ||
      (!state.join.sel && state.hood.name === PILOT);
    return pilot ? DAVET_CODES[0] : DAVET_CODES[1];
  }

  function davetLink() {
    return SITE + '?davet=' + encodeURIComponent(davetCode()) + '&join=1';
  }

  function waInvite() {
    var txt = 'Merhaba! ' + state.hood.name + ' mahallesinin komşuluk ağına davetlisin. ' +
      'Tek dokunuşla katıl: ' + davetLink();
    return 'https://wa.me/?text=' + encodeURIComponent(txt);
  }

  function davetOk(val) {
    var s = fold(String(val || ''));
    return DAVET_CODES.some(function (c) { return s.indexOf(fold(c)) > -1; });
  }

  /* ------------------------------------------------------------------ */
  /* ikonlar                                                             */
  /* ------------------------------------------------------------------ */
  var ICONS = {
    home: '<path d="M3.5 10.6 12 3.2l8.5 7.4"/><path d="M5.6 9.6V20h4.9v-5.6h3V20h4.9V9.6"/>',
    pill: '<path d="M10.6 3.6a4.3 4.3 0 0 1 6.1 6.1l-7 7a4.3 4.3 0 0 1-6.1-6.1z"/><path d="m7.6 6.6 6.1 6.1"/>',
    bank: '<path d="M3.6 9.4 12 4.2l8.4 5.2"/><path d="M5.2 9.6v9.8M9.2 9.6v9.8M14.8 9.6v9.8M18.8 9.6v9.8"/><path d="M3.2 20.4h17.6"/>',
    car: '<path d="M3.8 16.4v-3.1l1.9-4.5a1.7 1.7 0 0 1 1.6-1h9.4a1.7 1.7 0 0 1 1.6 1l1.9 4.5v3.1z"/><path d="M5.6 16.4v2.3M18.4 16.4v2.3"/><circle cx="7.6" cy="13.4" r="1.05"/><circle cx="16.4" cy="13.4" r="1.05"/>',
    wa: '<path d="M20.3 11.9a8.3 8.3 0 0 1-12.2 7.4L3.8 20.3l1.1-4.2A8.3 8.3 0 1 1 20.3 11.9z"/><path d="M9.1 8.6c0 2.9 2.3 5.2 5.2 5.2.5 0 .9-.4.9-.9v-.7l-1.8-.8-.7.8c-1-.4-1.8-1.2-2.2-2.2l.8-.7-.8-1.8h-.7c-.4 0-.7.4-.7.9z"/>',
    menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
    calendar: '<rect x="3.6" y="5.4" width="16.8" height="15" rx="2.4"/><path d="M3.6 9.6h16.8M8 3.6v3.4M16 3.6v3.4"/>',
    x: '<path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/>',
    alert: '<path d="M12 4.2 21 19.4H3z"/><path d="M12 10.2v3.9"/><path d="M12 17h.01"/>',
    paw: '<circle cx="7.2" cy="9.4" r="1.7"/><circle cx="12" cy="7.4" r="1.7"/><circle cx="16.8" cy="9.4" r="1.7"/><path d="M12 12.2c-2.6 0-4.6 1.7-4.6 3.6 0 1.5 1.3 2.4 2.8 2.2 1.2-.2 2.4-.2 3.6 0 1.5.2 2.8-.7 2.8-2.2 0-1.9-2-3.6-4.6-3.6z"/>',
    child: '<circle cx="12" cy="6.2" r="2.6"/><path d="M12 8.8v5.4"/><path d="m8.4 12 3.6-1.2 3.6 1.2"/><path d="m9.4 20 2.6-5.8 2.6 5.8"/>',
    box: '<path d="M3.6 7.9 12 3.4l8.4 4.5v8.2L12 20.6l-8.4-4.5z"/><path d="M3.6 7.9 12 12.4l8.4-4.5"/><path d="M12 12.4v8.2"/>',
    tool: '<path d="M20 6.4a4.6 4.6 0 0 1-6.1 4.4l-7 7a2 2 0 1 1-2.8-2.8l7-7A4.6 4.6 0 0 1 17.6 3.5l-2.5 2.5 1.4 1.4z"/>',
    store: '<path d="M4.2 9.6 5.8 4h12.4l1.6 5.6"/><path d="M4.2 9.6h15.6V20H4.2z"/><path d="M9.6 20v-5.6h4.8V20"/><path d="M4.2 9.6a2.6 2.6 0 0 0 5.2 0 2.6 2.6 0 0 0 5.2 0 2.6 2.6 0 0 0 5.2 0"/>',
    users: '<circle cx="9.5" cy="8" r="3.4"/><path d="M3.5 20v-1.2a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4V20"/><path d="M16 4.9a3.4 3.4 0 0 1 0 6.2"/><path d="M17.5 14.4a4 4 0 0 1 3 3.9V20"/>',
    map: '<path d="M9 4.6 3.6 6.6v12.8L9 17.4l6 2 5.4-2V4.6l-5.4 2z"/><path d="M9 4.6v12.8M15 6.6v12.8"/>',
    shield: '<path d="M12 3.2 19 6v5.6c0 4.4-3 8-7 9.4-4-1.4-7-5-7-9.4V6z"/><path d="m9.2 11.9 2 2 3.6-3.6"/>',
    heart: '<path d="M12 20.2s-7.4-4.6-7.4-9.6a4.1 4.1 0 0 1 7.4-2.5 4.1 4.1 0 0 1 7.4 2.5c0 5-7.4 9.6-7.4 9.6z"/>',
    hand: '<path d="M8 12.6V6.2a1.6 1.6 0 0 1 3.2 0v5.6"/><path d="M11.2 11.4V5.2a1.6 1.6 0 0 1 3.2 0v6.2"/><path d="M14.4 11.6V7a1.6 1.6 0 0 1 3.2 0v7.2a5.4 5.4 0 0 1-5.4 5.4h-1.1a5.4 5.4 0 0 1-4.7-2.8L5 14.2a1.6 1.6 0 0 1 2.7-1.7l1.5 2.1"/>',
    msg: '<path d="M20.2 11.6a7.7 7.7 0 0 1-11.3 6.9L4 19.8l1.3-4.3a7.7 7.7 0 1 1 14.9-3.9z"/>',
    mail: '<rect x="3.2" y="5.4" width="17.6" height="13.2" rx="2.2"/><path d="m3.8 7.2 8.2 5.8 8.2-5.8"/>',
    plus: '<path d="M12 5.2v13.6M5.2 12h13.6"/>',
    check: '<path d="m5 12.6 4.6 4.6L19 6.6"/>',
    arrow: '<path d="M4.6 12h14.2"/><path d="m13.6 6.8 5.2 5.2-5.2 5.2"/>',
    lock: '<rect x="5.2" y="10.6" width="13.6" height="9.4" rx="2"/><path d="M8.6 10.6V8a3.4 3.4 0 0 1 6.8 0v2.6"/>',
    share: '<path d="M12 15.6V3.9"/><path d="m7.6 8.3 4.4-4.4 4.4 4.4"/><path d="M4.6 13.4v5.4A1.6 1.6 0 0 0 6.2 20.4h11.6a1.6 1.6 0 0 0 1.6-1.6v-5.4"/>',
    doc: '<path d="M13.8 3.4H7a1.8 1.8 0 0 0-1.8 1.8v13.6A1.8 1.8 0 0 0 7 20.6h10a1.8 1.8 0 0 0 1.8-1.8V8.2z"/><path d="M13.6 3.6v4.8h4.8"/><path d="M8.8 13h6.4M8.8 16.2h4"/>',
    phone: '<path d="M6.4 3.6h3l1.6 4-2 1.4a12.4 12.4 0 0 0 6 6l1.4-2 4 1.6v3a2 2 0 0 1-2.2 2C10.4 19.4 4.6 13.6 4.4 5.8a2 2 0 0 1 2-2.2z"/>',
    key: '<circle cx="8.2" cy="15.8" r="3.6"/><path d="m10.8 13.2 7-7"/><path d="m15.6 8.4 2 2"/><path d="m17.4 6.6 2 2"/>',
    pin: '<path d="M12 20.6s6.2-5.8 6.2-10.2a6.2 6.2 0 1 0-12.4 0C5.8 14.8 12 20.6 12 20.6z"/><circle cx="12" cy="10.2" r="2.2"/>',
    bell: '<path d="M6.6 16.4h10.8l-1.2-2.2V10a4.2 4.2 0 0 0-8.4 0v4.2z"/><path d="M10 19.2a2.2 2.2 0 0 0 4 0"/>',
    search: '<circle cx="11" cy="11" r="6.4"/><path d="m15.8 15.8 3.6 3.6"/>',
    star: '<path d="M12 3.7l2.55 5.17 5.7.83-4.13 4.02.98 5.68L12 16.72l-5.1 2.68.98-5.68L3.75 9.7l5.7-.83z"/>',
    layers: '<path d="m12 3.6 8.4 4.2L12 12 3.6 7.8z"/><path d="m3.6 12.2 8.4 4.2 8.4-4.2"/><path d="m3.6 16.4 8.4 4.2 8.4-4.2"/>',
    ban: '<circle cx="12" cy="12" r="8.4"/><path d="m6.2 6.2 11.6 11.6"/>',
    eye: '<path d="M2.6 12S6 5.8 12 5.8 21.4 12 21.4 12 18 18.2 12 18.2 2.6 12 2.6 12z"/><circle cx="12" cy="12" r="2.6"/>',
    clock: '<circle cx="12" cy="12" r="8.4"/><path d="M12 7.2V12l3.2 1.9"/>',
    refresh: '<path d="M20 11a8 8 0 0 0-13.7-5.6L3 8"/><path d="M3 4v4h4"/><path d="M4 13a8 8 0 0 0 13.7 5.6L21 16"/><path d="M21 20v-4h-4"/>'
  };

  var CATS = {
    duyuru:   { label: 'Duyuru',   c: '#16694C', s: '#E7F1EA' },
    kayip:    { label: 'Kayıp',    c: '#B0553C', s: '#FBEAE4' },
    etkinlik: { label: 'Etkinlik', c: '#3F6BA8', s: '#E9EFF9' },
    yardim:   { label: 'Yardım',   c: '#C0562B', s: '#FBECE5' },
    reklam:   { label: 'Reklam',   c: '#8A5A2B', s: '#F7EEE1' }
  };

  var ACCT = {
    'Muhtar':   { c: '#16694C', s: '#E7F1EA' },
    'Belediye': { c: '#3F6BA8', s: '#E9EFF9' },
    'İşletme':  { c: '#8A5A2B', s: '#F7EEE1' }
  };

  /* Resmî kanal: yalnızca kurumlar, yalnızca 4 kategori, etkileşim kapalı */
  var OFF_CATS = {
    kesinti:        { label: 'Su / elektrik / gaz', c: '#B4632C', s: '#FBEAE4' },
    hava:           { label: 'Hava uyarısı',        c: '#4A6FA5', s: '#E9EFF9' },
    cop:            { label: 'Çöp & pazar',         c: '#2F7D5D', s: '#E8F2EC' },
    yol:            { label: 'Yol çalışması',       c: '#3F6BA8', s: '#E9EFF9' },
    trafik:         { label: 'Yol / trafik',        c: '#3F6BA8', s: '#E9EFF9' },
    kayip:          { label: 'Kayıp kişi',          c: '#B0553C', s: '#FBEAE4' },
    dolandiricilik: { label: 'Dolandırıcılık',      c: '#6B5B95', s: '#F0ECF8' },
    hizmet:         { label: 'Hizmet duyurusu',     c: '#2F7D5D', s: '#E8F2EC' }
  };

  var OFF_LEVEL = {
    acil:   { label: 'Acil',   c: '#B03A2E', s: '#FBEAE7', pri: 3 },
    onemli: { label: 'Önemli', c: '#A9701A', s: '#FBF1DE', pri: 2 },
    bilgi:  { label: 'Bilgi',  c: '#3F6BA8', s: '#E9EFF9', pri: 1 }
  };

  var OFF_STATE = {
    aktif:       { label: '',           c: '',        s: '' },
    guncellendi: { label: 'Güncellendi', c: '#A9701A', s: '#FBF1DE' },
    iptal:       { label: 'İptal',       c: '#B03A2E', s: '#FBEAE7' },
    arsiv:       { label: 'Arşiv',       c: '#8A8F87', s: '#F1EFE9' }
  };

  function offState(o) {
    if (o.status === 'iptal') return 'iptal';
    if (o.validUntil && new Date(o.validUntil).getTime() < Date.now()) return 'arsiv';
    if (o.status === 'guncellendi') return 'guncellendi';
    return 'aktif';
  }

  var TR_MONTH = ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'];
  function offValidText(o) {
    var st = offState(o);
    if (st === 'iptal') return 'İptal edildi · arşivde';
    if (st === 'arsiv') return 'Süresi doldu · otomatik arşiv';
    if (!o.validUntil) return 'Süresiz';
    var d = new Date(o.validUntil);
    var now = new Date();
    var hh = ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2);
    var sameDay = d.toDateString() === now.toDateString();
    var dd = d.getDate() + ' ' + TR_MONTH[d.getMonth()];
    return (sameDay ? 'Bugün ' : dd + ' ') + hh + '’e kadar geçerli';
  }

  var OFF_KIND = {
    'Emniyet': { c: '#3F6BA8', s: '#E9EFF9' },
    'İtfaiye': { c: '#B03A2E', s: '#FBEAE7' },
    'AFAD':    { c: '#A9701A', s: '#FBF1DE' },
    'Zabıta':   { c: '#16694C', s: '#E7F1EA' },
    'Belediye': { c: '#3F6BA8', s: '#E9EFF9' },
    'Muhtar':   { c: '#16694C', s: '#E7F1EA' },
    'Valilik':  { c: '#6B5B95', s: '#F0ECF8' }
  };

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
  function tag(text, c, s) {
    return '<span class="tag" style="color:' + c + ';background:' + s + '">' + esc(text) + '</span>';
  }
  function fold(s) {
    return String(s).toLocaleLowerCase('tr')
      .replace(/ı/g, 'i').replace(/ş/g, 's').replace(/ğ/g, 'g')
      .replace(/ü/g, 'u').replace(/ö/g, 'o').replace(/ç/g, 'c')
      .replace(/â/g, 'a').replace(/î/g, 'i').replace(/û/g, 'u');
  }

  var toastTimer;
  function toast(msg) {
    var t = document.getElementById('toast');
    t.textContent = msg;
    t.classList.add('on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove('on'); }, 2900);
  }

  /* ------------------------------------------------------------------ */
  /* Türkiye mahalle verisi (tembel yükleme)                             */
  /* ------------------------------------------------------------------ */
  var IDX = null;

  function buildIdx() {
    if (IDX || !window.KAPI_MAHALLE) return;
    IDX = [];
    var M = window.KAPI_MAHALLE;
    for (var il in M) {
      if (!Object.prototype.hasOwnProperty.call(M, il)) continue;
      for (var ilce in M[il]) {
        if (!Object.prototype.hasOwnProperty.call(M[il], ilce)) continue;
        var arr = M[il][ilce];
        for (var i = 0; i < arr.length; i++) {
          IDX.push({ m: arr[i], i: ilce, il: il, k: fold(arr[i] + ' ' + ilce + ' ' + il) });
        }
      }
    }
    state.mahCount = IDX.length;
  }

  function loadMahalle() {
    if (window.KAPI_MAHALLE) { buildIdx(); return; }
    if (state.mahLoading) return;
    state.mahLoading = true;
    var s = document.createElement('script');
    s.src = 'mahalleler.js';
    s.onload = function () {
      buildIdx();
      state.mahLoading = false;
      state.mahReady = true;
      if (state.view === 'join' || state.view === 'admin') render();
      else if (state.user) render();
    };
    s.onerror = function () { state.mahLoading = false; toast('Mahalle listesi yüklenemedi.'); };
    document.head.appendChild(s);
  }

  function searchMahalle(q, n) {
    if (!IDX) return [];
    var qq = fold(q).trim();
    if (qq.length < 2) return [];
    var groups = {}, groupOrder = [], starts = [], contains = [];
    for (var i = 0; i < IDX.length; i++) {
      var k = IDX[i];
      if (fold(k.i) === qq || fold(k.il) === qq) {
        var key = k.il + '|' + k.i;
        if (!groups[key]) { groups[key] = []; groupOrder.push(key); }
        groups[key].push(k);
      } else if (fold(k.m).indexOf(qq) === 0) {
        starts.push(k);
      } else if (k.k.indexOf(qq) > -1) {
        contains.push(k);
      }
    }
    /* il/ilçe tam eşleşmesinde en kalabalık ilçe önce gelir (Kadıköy > Yüreğir) */
    groupOrder.sort(function (a, b) { return groups[b].length - groups[a].length; });
    var out = [];
    for (var g = 0; g < groupOrder.length && out.length < n; g++) {
      out = out.concat(groups[groupOrder[g]]);
    }
    return out.concat(starts, contains).slice(0, n);
  }

  /* ------------------------------------------------------------------ */
  /* mahalle: her mahalle açık, istatistikler isimden türetilir          */
  /* ------------------------------------------------------------------ */
  function hash(s) {
    var h = 0;
    for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 100003;
    return h;
  }

  function buildHood(mahalle, ilce, il) {
    if (mahalle === PILOT && ilce === 'Kadıköy') {
      var p = clone(D.hood);
      p.pilot = true;
      return p;
    }
    var h = hash(mahalle + '|' + ilce);
    var households = 600 + (h % 3400);
    var verified = 1 + (h % 7);
    return {
      name: mahalle, ilce: ilce, il: il,
      households: households, verified: verified, reached: verified,
      streets: 6 + (h % 40), pilot: false
    };
  }

  function seedPosts(h) {
    if (h.pilot) return clone(D.posts);
    return [
      { id: 'n1', cat: 'duyuru', scope: 'mahalle', author: h.name + ' Muhtarlığı', account: 'Muhtar',
        time: 'bugün', likes: 0, helps: 0, liked: false, helped: false,
        text: h.name + ' Mahallesi sakinleri, mahalle ağımız yeni açıldı. İlk duyuru muhtarlıktan: ' +
          'mahallemizde oturan herkesi bekliyoruz. Davet linkini komşularınla paylaş, mahalleyi birlikte büyütelim.',
        comments: [] },
      { id: 'n2', cat: 'duyuru', scope: 'mahalle', author: h.ilce + ' Belediyesi', account: 'Belediye',
        time: 'bugün', likes: 0, helps: 0, liked: false, helped: false,
        text: h.name + ' için mahalle panosu açıldı. Su kesintisi, yol çalışması ve etkinlik duyurularını ' +
          'buradan paylaşacağız. Resmî kanaldan da takip edebilirsin.',
        comments: [] }
    ];
  }

  function neighborsFor(h) {
    if (h.pilot) return D.neighbors;
    var out = [];
    var M = window.KAPI_MAHALLE;
    if (M && M[h.il] && M[h.il][h.ilce]) {
      var arr = M[h.il][h.ilce];
      for (var i = 0; i < arr.length && out.length < 3; i++) {
        if (arr[i] === h.name) continue;
        out.push({ name: arr[i], ilce: h.ilce, distance: 'aynı ilçe', verified: 40 + (hash(arr[i]) % 400) });
      }
    }
    return out;
  }

  /* ------------------------------------------------------------------ */
  /* durum                                                               */
  /* ------------------------------------------------------------------ */
  function fresh() {
    return {
      view: 'welcome',
      step: 1,
      join: { email: '', codeSent: false, emailVerified: false, verified: false, q: '', done: false,
        sel: null },
      user: null,
      hood: clone(D.hood),
      posts: clone(D.posts),
      lost: clone(D.lost),
      events: clone(D.events),
      eczane: clone(D.eczane),
      nobet: { status: 'idle', data: null, at: 0 },
      taksi: clone(D.taksi),
      official: clone(D.official),
      offFilter: 'hepsi',
      hizFilter: 'hepsi',
      sheet: null,
      admin: { authed: false, tab: 'ozet', q: '', il: '', page: 0, code: '', fails: 0, lockUntil: 0, at: 0 },
      audit: [],
      reports: [],
      evidence: [],
      report: { open: false, postId: null, reason: 'siyasi' },
      confirmDelete: false,
      demoRole: 'sakin',
      wideTab: 'etkinlik',
      kaynakOk: [],
      randevular: clone(D.randevular),
      rv: { day: 'bugun', service: 'sac', staff: 'hasan', time: null },
      rvBiz: 'e1',
      sakinModuller: [{ bizId: 'e1', modId: 'randevu' }, { bizId: 'e5', modId: 'durum' }],
      trust: clone(D.trust || {}),
      personel: clone(D.personel),
      gorevler: clone(D.gorevler),
      mesaiTalepleri: clone(D.mesaiTalepleri),
      perNo: '', perRol: '', gorevTitle: '', gorevKime: 'MH-4821',
      search: { open: false, q: '' },
      shortcuts: { open: false },
      tour: { on: false, step: 0, role: 'sakin', scroll: false },
      rvByBiz: {},
      bildirimler: clone(D.bildirimler),
      threadler: clone(D.threadler),
      msgOpen: null,
      msgDraft: '',
      rvBizDay: 'bugun',
      apptSheet: { open: false, id: null },
      bizModuller: bizModsDefault(),
      bizYonetim: clone(D.bizYonetim || {}),
      yeniSakinler: [],
      demoSeed: DEMO_SEED,
      navClosed: {},

      yonetimBiz: null, bizDavetNo: '', bizDavetRol: 'randevu',
      yeniSakinAd: '', yeniSakinRol: 'personel',
      sites: {},
      sitePage: null,
      siteFrom: 'sayfa',
      modulTalep: {},
      isler: clone(D.isler),
      isForm: { open: false, musteri: '', is: '', fiyat: '' },
      durumKod: '',
      durumSonuc: null,
      rvBizStaff: 'hasan',
      kaynakNo: [],
      promo: { used: 0, cap: 1 },
      promoText: '',
      offForm: { cat: 'kesinti', title: '', text: '', urgent: false, level: 'bilgi', valid: '24' },
      offArsiv: false,
      followTypes: ['kesinti', 'cop'],
      followBiz: ['e1'],
      notifPref: 'aninda',
      feedArsiv: false,
      rsvps: {},
      bizQ: '', bizKind: 'hepsi', bizOpenOnly: false, bizRandevuOnly: false,
      isIlanlari: clone(D.isIlanlari),
      ilanForm: { open: false, title: '', type: 'Tam zamanlı', hours: '', note: '' },
      ilanFilter: 'hepsi', ilanBasvuru: [],
      sira: clone(D.sira || {}),
      talepler: clone(D.talepler || []),
      talepForm: { open: false, title: '', cat: 'Tesisat', note: '' },
      geribildirim: clone(D.geribildirim || []),
      gbForm: { open: false, bizId: null, note: '', tags: [] },
      sadakat: clone(D.sadakat || {}),
      bizHours: {},
      bizEvForm: { open: false, title: '', date: '', time: '', place: '', note: '' },
      noShow: {},
      secondHood: null,
      gruplar: clone(D.gruplar || []),
      grupId: null, grupTab: 'ozet', grupKodPrefill: '',
      grupForm: { open: false, name: '', type: 'Site Yönetimi', desc: '' },
      grupF: { invite: '', kasaTip: 'gider', kasaKat: 'Bakım', kasaBaslik: '', kasaTutar: '',
        anketSoru: '', anketSec: '', anketBitis: '', sikayetBaslik: '', sikayetText: '',
        arizaBaslik: '', arizaYer: '', arizaKat: 'Asansör', toplantiGundem: '', toplantiKarar: '',
        rezAlan: 'Toplantı salonu', rezTarih: '', rezSaat: '', fotoCaption: '', fotoRenk: 'yesil', adayNo: '',
        duyuruBaslik: '', duyuruTarih: '', duyuruSaat: '', duyuruYer: '', duyuruNot: '',
        slotTarih: '', slotSaat: '', rvSlot: '', rvKonu: '',
        vardiyaGun: 'Pzt', vardiyaKisi: '', vardiyaSaat: '09:00–19:00', vardiyaRol: '',
        gorevBaslik: '', gorevKime: '', mesaiTarih: '', mesaiNot: '' },
      trustVerdik: [], trustOpen: null,
      offEv: evDefaults({ title: '', date: '', time: '', place: '', note: '', who: 'Herkes', cap: '' }),
      hoodOff: {},
      acc: { kurum: {}, esnaf: {} },
      queue: clone(D.queue),
      scope: 'mahalle',
      filter: 'hepsi',
      composer: { open: false, cat: 'duyuru', text: '', mode: 'gonderi' },
      offMode: 'duyuru',
      evForm: { open: false, title: '', date: '', time: '', place: '', note: '', who: 'Herkes' },
      comments: {},
      drafts: {},
      settings: { emailDigest: true, allowShare: false },
      mahReady: false, mahLoading: false, mahCount: 0
    };
  }

  var state = fresh();

  function save() {
    try {
      localStorage.setItem(KEY, JSON.stringify({
        user: state.user, posts: state.posts, lost: state.lost, events: state.events,
        official: state.official,
        offFilter: state.offFilter, queue: state.queue, hood: state.hood,
        settings: state.settings, scope: state.scope, filter: state.filter, view: state.view,
    hoodOff: state.hoodOff, acc: state.acc,
    demoRole: state.demoRole, promo: state.promo, kaynakOk: state.kaynakOk, kaynakNo: state.kaynakNo,
    audit: state.audit, reports: state.reports, evidence: state.evidence, randevular: state.randevular,
    bildirimler: state.bildirimler, threadler: state.threadler,
    bizModuller: state.bizModuller, modulTalep: state.modulTalep, isler: state.isler, sites: state.sites,
    bizYonetim: state.bizYonetim, navClosed: state.navClosed, yeniSakinler: state.yeniSakinler, demoSeed: state.demoSeed, yonetimBiz: state.yonetimBiz,
    sakinModuller: state.sakinModuller, personel: state.personel, gorevler: state.gorevler,
    mesaiTalepleri: state.mesaiTalepleri, followTypes: state.followTypes, followBiz: state.followBiz,
    notifPref: state.notifPref, rsvps: state.rsvps, trust: state.trust, trustVerdik: state.trustVerdik,
    isIlanlari: state.isIlanlari, ilanBasvuru: state.ilanBasvuru,
    sira: state.sira, talepler: state.talepler, geribildirim: state.geribildirim,
    sadakat: state.sadakat, bizHours: state.bizHours, noShow: state.noShow, secondHood: state.secondHood,
    gruplar: state.gruplar, grupId: state.grupId, grupTab: state.grupTab, grupKodPrefill: state.grupKodPrefill,
    admin: { authed: state.admin.authed, tab: state.admin.tab, il: state.admin.il,
      fails: state.admin.fails, lockUntil: state.admin.lockUntil, at: state.admin.at }
      }));
    } catch (e) { /* file:// kısıtı */ }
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
      s.lost = d.lost || s.lost;
      s.events = d.events || s.events;
      s.official = d.official || s.official;
      s.offFilter = d.offFilter || 'hepsi';
      s.queue = d.queue || s.queue;
      s.hood = d.hood || s.hood;
      s.settings = d.settings || s.settings;
      s.scope = d.scope || 'mahalle';
      s.filter = d.filter || 'hepsi';
      s.hoodOff = d.hoodOff || {};
      s.acc = d.acc || { kurum: {}, esnaf: {} };
      s.demoRole = d.demoRole || 'sakin';
      s.promo = d.promo || { used: 0, cap: 1 };
      s.kaynakOk = d.kaynakOk || [];
      s.kaynakNo = d.kaynakNo || [];
      s.audit = d.audit || [];
      s.reports = d.reports || [];
      s.evidence = d.evidence || [];
      s.randevular = d.randevular || clone(D.randevular);
      s.bildirimler = d.bildirimler || clone(D.bildirimler);
      s.threadler = d.threadler || clone(D.threadler);
      s.bizModuller = d.bizModuller || bizModsDefault();
      s.bizYonetim = d.bizYonetim || clone(D.bizYonetim || {});
      s.navClosed = d.navClosed || {};
      s.yeniSakinler = d.yeniSakinler || [];
      if (d.demoSeed !== DEMO_SEED) {
        s.personel = clone(D.personel);
        s.bizYonetim = clone(D.bizYonetim || {});
        s.gruplar = clone(D.gruplar);
        s.gorevler = clone(D.gorevler);
        s.mesaiTalepleri = clone(D.mesaiTalepleri);
        s.demoSeed = DEMO_SEED;
      }
      (function () {
        var seed = D.bizYonetim || {};
        Object.keys(seed).forEach(function (b) {
          if (!s.bizYonetim[b]) s.bizYonetim[b] = clone(seed[b]);
        });
      })();
      (function () {
        var defs = bizModsDefault();
        Object.keys(defs).forEach(function (id) {
          if (!s.bizModuller[id]) s.bizModuller[id] = defs[id];
        });
        Object.keys(window.KAPI_SITES || {}).forEach(function (bid) {
          var arr = s.bizModuller[bid] || (s.bizModuller[bid] = []);
          if (arr.indexOf('sayfa') < 0) arr.push('sayfa');
        });
      })();
      s.modulTalep = d.modulTalep || {};
      s.isler = d.isler || clone(D.isler);
      s.sites = d.sites || {};
      s.sakinModuller = d.sakinModuller || [{ bizId: 'e1', modId: 'randevu' }, { bizId: 'e5', modId: 'durum' }];
      s.personel = d.personel || clone(D.personel);
      (D.personel || []).forEach(function (pp) {
        var varMi = (s.personel || []).some(function (x) { return x.id === pp.id; });
        if (!varMi) { s.personel = s.personel || []; s.personel.push(clone(pp)); }
      });
      s.gorevler = d.gorevler || clone(D.gorevler);
      s.mesaiTalepleri = d.mesaiTalepleri || clone(D.mesaiTalepleri);
      s.followTypes = d.followTypes || ['kesinti', 'cop'];
      s.followBiz = d.followBiz || ['e1'];
      s.notifPref = d.notifPref || 'aninda';
      s.rsvps = d.rsvps || {};
      s.trust = Object.assign({}, clone(D.trust || {}), d.trust || {});
      Object.keys(s.trust).forEach(function (k) { s.trust[k] = trustNormalize(s.trust[k]); });
      s.trustVerdik = d.trustVerdik || [];
      s.isIlanlari = d.isIlanlari || clone(D.isIlanlari);
      s.ilanBasvuru = d.ilanBasvuru || [];
      s.sira = d.sira || clone(D.sira || {});
      s.talepler = d.talepler || clone(D.talepler || []);
      s.geribildirim = d.geribildirim || clone(D.geribildirim || []);
      s.sadakat = d.sadakat || clone(D.sadakat || {});
      s.bizHours = d.bizHours || {};
      s.noShow = d.noShow || {};
      s.secondHood = d.secondHood || null;
      s.gruplar = d.gruplar || clone(D.gruplar || []);
      (s.gruplar || []).forEach(function (g) {
        g.fotos = (g.fotos || []).filter(function (f) { return !f.expiresAt || f.expiresAt > Date.now(); });
      });
      s.grupId = d.grupId || null;
      s.grupTab = d.grupTab || 'ozet';
      s.grupKodPrefill = d.grupKodPrefill || '';
      s.yonetimBiz = d.yonetimBiz || null;
      if (s.user && s.user.account === 'sakin' && !s.user.userNo) {
        s.user.userNo = (DEMO_ACCOUNTS && DEMO_ACCOUNTS.sakin && DEMO_ACCOUNTS.sakin.userNo) || 'MH-4821';
        s.user.verified = true;
      }
      (D.gruplar || []).forEach(function (dg) {
        var varMi = (s.gruplar || []).some(function (g) { return g.id === dg.id; });
        if (!varMi) { s.gruplar = s.gruplar || []; s.gruplar.push(clone(dg)); }
      });
      if (d.admin) {
        s.admin = {
          authed: !!d.admin.authed, tab: d.admin.tab || 'ozet',
          q: '', il: d.admin.il || '', page: 0, code: '',
          fails: d.admin.fails || 0, lockUntil: d.admin.lockUntil || 0, at: d.admin.at || 0
        };
      }
      s.view = d.view === 'welcome' || d.view === 'join' ? 'feed' : (d.view || 'feed');
      if (d.demoSeed !== DEMO_SEED) {
        s.personel = clone(D.personel);
        s.bizYonetim = clone(D.bizYonetim || {});
        s.gruplar = clone(D.gruplar || []);
        s.gorevler = clone(D.gorevler);
        s.mesaiTalepleri = clone(D.mesaiTalepleri);
        s.yonetimBiz = null;
        s.demoSeed = DEMO_SEED;
        if (s.user && s.user.account === 'İşletme') s.user = null;
      }
      return s;
    } catch (e) { return null; }
  }

  /* ------------------------------------------------------------------ */
  /* ortak parçalar                                                      */
  /* ------------------------------------------------------------------ */
  function brandMark() {
    return '<svg class="mark" viewBox="0 0 24 24" width="23" height="23" aria-hidden="true">' +
      '<path d="M2.6 20.4V11.4L8.4 6.4l5.8 5v9" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<path d="M13.2 20.4v-6.8l3.4-2.9 3.4 2.9v6.8" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<path d="M2 20.6h20" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/></svg>';
  }
  function brand() { return '<div class="brand">' + brandMark() + '<span>Mahallem</span></div>'; }
  function toggleRow(key, label, sub, on) {
    return '<label class="row-sw"><div><b>' + esc(label) + '</b><small>' + esc(sub) + '</small></div>' +
      '<span class="sw"><input type="checkbox" data-toggle="' + key + '" ' + (on ? 'checked' : '') +
      '><span></span></span></label>';
  }
  function emptyState(title, sub) {
    return '<div class="empty card"><div class="empty-ic">' + icon('search', 26) + '</div><b>' +
      esc(title) + '</b><p>' + esc(sub) + '</p></div>';
  }
  function accountTag(acc) {
    if (!acc || !ACCT[acc]) return '';
    return '<span class="role" style="color:' + ACCT[acc].c + ';background:' + ACCT[acc].s + '">' + esc(acc) + '</span>';
  }
  function vbadge(acc) {
    if (acc !== 'sakin' && acc) return '';
    return '<span class="vbadge" title="E-posta ve mahalle doğrulandı">' + icon('check', 11) +
      'Doğrulanmış sakin</span>';
  }

  /* ------------------------------------------------------------------ */
  /* karşılama                                                           */
  /* ------------------------------------------------------------------ */
  var WEB_DEMO = [
    { slug: 'moda-lokantasi', n: 'Moda Lokantası', k: 'Restoran', e: '🍽️', m: 'Menü + WhatsApp rezervasyon' },
    { slug: 'hasan-usta-berber', n: 'Hasan Usta Berber', k: 'Berber', e: '💈', m: 'Randevu + vitrin' },
    { slug: 'terzi-ayse', n: 'Terzi Ayşe', k: 'Terzi', e: '🧵', m: 'Durum takibi + vitrin' },
    { slug: 'kuafor-seda', n: 'Kuaför Seda', k: 'Kuaför', e: '💇', m: 'Randevu + vitrin' },
    { slug: 'moda-veteriner', n: 'Moda Veteriner', k: 'Veteriner', e: '🐾', m: 'Randevu + vitrin' },
    { slug: 'caferaga-dis-klinigi', n: 'Caferağa Diş Kliniği', k: 'Klinik', e: '🦷', m: 'Randevu + vitrin' },
    { slug: 'guzellik-salonu-elif', n: 'Güzellik Salonu Elif', k: 'Güzellik', e: '💅', m: 'Randevu + vitrin' },
    { slug: 'ayakkabi-tamircisi-kemal', n: 'Ayakkabı Tamircisi Kemal', k: 'Ayakkabı tamircisi', e: '👞', m: 'Durum takibi + vitrin' },
    { slug: 'hali-yikama-moda', n: 'Halı Yıkama Moda', k: 'Halı yıkama', e: '🧼', m: 'Durum takibi + vitrin' },
    { slug: 'moda-kahve', n: 'Moda Kahve', k: 'Kafe', e: '☕', m: 'Vitrin' },
    { slug: 'sariyer-firini', n: 'Sarıyer Fırını', k: 'Fırın', e: '🥖', m: 'Vitrin' }
  ];

  function feat(ic, title, text, c, bg) {
    return '<article class="feat">' +
        '<span class="feat-ic" style="color:' + c + ';background:' + bg + '">' + icon(ic, 19) + '</span>' +
        '<b>' + esc(title) + '</b><p>' + esc(text) + '</p></article>';
  }

  var LEGAL = {
    kvkk: {
      t: 'KVKK aydınlatma metni',
      sub: '6698 sayılı Kişisel Verilerin Korunması Kanunu kapsamında bilgilendirme.',
      blocks: [
        ['Veri sorumlusu', 'Mahallem (prototip). Gerçek yayında şirket/dernek unvanı, adres ve başvuru e-postası buraya eklenir.'],
        ['İşlenen veriler', 'E-posta (yalnızca giriş ve doğrulama), mahalle adı, otomatik atanan kullanıcı numarası, uygulama içi içerik (gönderi, mesaj, randevu, görev) ve personel eşleştirmesi.'],
        ['İşleme amacı', 'Üyelik ve doğrulama, mahalle akışı, resmî duyuru, etkinlik, işletme modülleri, personel görev takibi ve güvenlik.'],
        ['Hukuki sebep', 'Sözleşmenin kurulması/ifası (KVKK m.5/2-c) ve açık rıza (m.5/1). Konum, özel nitelikli veri ve biyometrik veri işlenmez.'],
        ['Saklama süresi', 'Hesap açık olduğu sürece. Hesap silindiğinde kişisel veriler en geç 30 gün içinde silinir; anonim istatistikler kalabilir.'],
        ['Aktarım', 'Yurt içi barındırma; üçüncü taraf reklam, izleme veya veri satışı yoktur. Yetkili kamu kurumlarına yalnızca hukuki zorunluluk halinde.'],
        ['Haklarınız', 'Bilgi alma, erişim, düzeltme, silme, işlemeye itiraz ve veri taşınabilirliği. Profildeki “Verilerimi indir” ve “Hesabımı sil” düğmeleri bu hakları uygular.'],
        ['Çocuklar', '18 yaş altı kullanıcılar yalnızca veli onayıyla kayıt olabilir.'],
        ['Başvuru', 'kvkk@mahallem.example — talepler en geç 30 gün içinde yanıtlanır.']
      ]
    },
    gizlilik: {
      t: 'Gizlilik ve veri politikası',
      sub: 'Neyi topluyoruz, neyi asla toplamıyoruz.',
      blocks: [
        ['Zorunlu iki bilgi', 'E-posta ve mahalle. Kayıt formunda başka zorunlu alan yoktur.'],
        ['Hiç toplanmayanlar', 'Telefon, adres, sokak, bina, daire, konum, profil fotoğrafı, gerçek isim, doğum tarihi, kişi listesi.'],
        ['Görünürlük', 'Herkes baş harfleriyle görünür. Mahalle sakinleri için dizin ve arama yoktur; yalnızca doğrulanmış kurum ve işletmeler listelenir.'],
        ['Komşular arası mesaj', 'Sakinler yalnızca kurum ve işletmelerle yazışır. Komşudan komşuya özel mesaj kapalıdır.'],
        ['Çerez ve izleme', 'Reklam/analitik çerezi yoktur. Tarayıcıda yalnızca uygulama durumu (localStorage) tutulur; sunucuya gönderilmez.'],
        ['Veri kontrolü', 'Profil → Verilerimi indir (JSON) ve Hesabımı sil. Silme geri alınamaz.'],
        ['İhlal bildirimi', 'Olası veri ihlali tespitinde etkilenen kullanıcılar en geç 72 saat içinde bilgilendirilir.'],
        ['Barındırma', 'Statik prototip GitHub Pages üzerinde barındırılır; gerçek üründe sunucu ve veritabanı Türkiye’de konumlandırılır.']
      ]
    },
    kullanim: {
      t: 'Kullanım koşulları',
      sub: 'Mahalle ağının kuralları ve sınırları.',
      blocks: [
        ['Kimler katılabilir', 'O mahallede oturan, çalışan veya okuyan 18 yaş üstü kişiler. Kurumlar doğrulanmış makam hesabıyla, işletmeler ücretli hesapla katılır.'],
        ['Yasak içerik', 'Siyasi içerik (parti, aday, ideoloji), nefret/tehdit, şüpheli kişi tarifi, kişisel veri paylaşımı, spam, yanıltıcı kurum taklidi.'],
        ['Ticaret yasağı', 'Alım-satım, ikinci el, ödünç ve takas yoktur. İşletmeler yalnızca kendi hizmet modülleri ve günde 1 promosyon paylaşabilir.'],
        ['Moderasyon', 'Kurala aykırı içerik kaldırılır, uyarı verilir, tekrarında hesap kapatılır. Kararlar gerekçeli ve itiraza açıktır.'],
        ['İşletme modülleri', 'Aylık ücret demo amaçlıdır; gerçek üründe otomatik yenileme ve iptal hakkı olacaktır. Modül kapatıldığında ilgili sayfa ve widget erişimi sona erer.'],
        ['Sorumluluk', 'Kullanıcı kendi paylaştığı içerikten sorumludur. Mahallem acil çağrı hattı değildir; acil durumda 112 aranır.'],
        ['Değişiklik', 'Koşullar değiştiğinde 30 gün önce uygulama içi bildirim yapılır. Onaylamayan hesabını kapatabilir.']
      ]
    }
  };

  function viewLegal(kind) {
    var d = LEGAL[kind] || LEGAL.kvkk;
    var tabs = [['kvkk', 'KVKK'], ['gizlilik', 'Gizlilik'], ['kullanim', 'Kullanım koşulları']];
    return '' +
      '<div class="page-h"><div><p class="crumb">Yasal · taslak metin</p><h1>' + esc(d.t) + '</h1></div></div>' +
      '<div class="legal-tabs">' + tabs.map(function (t) {
        return '<button class="' + (t[0] === kind ? 'on' : '') + '" data-action="goto" data-view="' + t[0] + '">' + t[1] + '</button>';
      }).join('') + '</div>' +
      '<section class="card pad legal">' +
        '<p class="legal-sub">' + esc(d.sub) + '</p>' +
        d.blocks.map(function (b) {
          return '<div class="legal-b"><h3>' + esc(b[0]) + '</h3><p>' + esc(b[1]) + '</p></div>';
        }).join('') +
        '<p class="legal-warn">' + icon('alert', 14) +
          ' Bu metin prototip içindir; yayına almadan önce KVKK/hukuk uzmanı incelemesi gerekir.</p>' +
      '</section>' +
      '<div class="land-cta-row">' +
        '<button class="btn btn-primary btn-sm" data-action="goto" data-view="' + (state.user ? 'feed' : 'welcome') + '">Geri dön</button>' +
        '<button class="btn btn-ghost btn-sm" data-action="goto" data-view="modullerim">Modüllerim</button>' +
      '</div>';
  }

  function demoCard(role, title, sub, tag, tone) {
    var tones = {
      sakin: '#E7F1EA;color:#16694C',
      isletme: '#F7EEE1;color:#8A5A2B',
      kurum: '#E4ECF8;color:#2F5E8C',
      topluluk: '#F0ECF8;color:#6B5B95',
      personel: '#E9EFF9;color:#3F6BA8'
    };
    var t = (tones[tone] || tones.sakin).split(';');
    return '<button class="demo-card" data-action="demo-role" data-r="' + esc(role) + '">' +
      '<span class="dc-tag" style="background:' + t[0] + ';' + t[1] + '">' + esc(tag) + '</span>' +
      '<b>' + esc(title) + '</b><small>' + esc(sub) + '</small></button>';
  }
  function demoGroup(title, sub, cards) {
    return '<div class="demo-group"><div class="dg-h"><h3>' + esc(title) + '</h3>' +
      '<span>' + cards.length + ' hesap</span></div>' +
      '<p>' + esc(sub) + '</p><div class="demo-grid">' + cards.join('') + '</div></div>';
  }

  function viewWelcome() {
    if (state.nobet.status === 'idle') loadNobet();
    return '' +
      '<div class="land">' +
        '<header class="top">' + brand() +
          '<div class="top-r">' +
            '<span class="top-note">Caferağa · Kadıköy pilotu · sürüm ' + (window.MAHALLEM_VERSION || '') + '</span>' +
            '<button class="btn btn-ghost btn-sm" data-action="demo-role" data-r="sahip">İşletme sahibi misiniz?</button>' +
            '<button class="btn btn-ghost btn-sm" data-action="demo">Demo hesapla gez</button>' +
          '</div>' +
        '</header>' +

        '<section class="hero">' +
          '<div class="hero-l">' +
            '<p class="eyebrow"><span class="dot"></span>Doğrulanmış komşular · resmî duyurular · güven rozetleri</p>' +
            '<h1>Mahalle,<br><em>doğrulanmış.</em></h1>' +
            '<p class="lede">Mahallenin sosyal ağı: komşular birbirini bulur; <b>belediye, muhtarlık ve emniyet</b> ' +
              'yapılandırılmış resmî duyuru paylaşır; <b>mahalle işletmeleri</b> randevu, durum takibi, tek sayfa ' +
              'web sitesi ve <b>personel modülleri</b>yle kendi sayfasını açar. Komşuluk güveni ' +
              '<b>rozetlerle</b> görünür — puan ve yıldız yok. Kendi mahallen ve komşu mahalleler; ötesi yok.</p>' +
            '<p class="hero-orgs">' +
              ['Belediye', 'Muhtarlık', 'Emniyet', 'İtfaiye', 'AFAD', 'İşletme'].map(function (x) {
                return '<span>' + x + '</span>';
              }).join('') +
              '<em>kurumsal hesap · 2 imza</em></p>' +
            '<div class="hero-cta">' +
              '<button class="btn btn-primary btn-lg" data-action="join">Mahallene katıl ' + icon('arrow', 18) + '</button>' +
              '<button class="btn btn-ghost btn-lg btn-demo-live" data-action="demo">' +
                '<span class="live-dot"></span><span class="live-lbl">Demo hesapla gez</span></button>' +
              '<a class="btn btn-ghost btn-lg" href="#demo-siteler">İşletme web sitesi ' + icon('arrow', 18) + '</a>' +
            '</div>' +
            '<p class="demo-alt">Rol bazlı demo hesaplar <a href="#demo-hesaplar">aşağıda</a> · ' +
              '<button data-action="tour-start" data-r="sakin">rehberli tur</button></p>' +
            '<ul class="hero-stats">' +
              '<li><b>' + num(D.hood.verified) + '</b><span>doğrulanmış komşu</span></li>' +
              '<li><b>' + (D.esnaf.length + D.hizmet.length + 3) + '</b><span>kayıtlı işletme</span></li>' +
              '<li><b>' + D.moduller.length + '</b><span>işletme modülü</span></li>' +
              '<li><b>2</b><span>toplanan bilgi: e-posta, mahalle</span></li>' +
            '</ul>' +
          '</div>' +
          '<div class="hero-r">' + previewCard() + '</div>' +
        '</section>' +

        '<section class="demo-sec" id="demo-hesaplar">' +
          '<div class="sec-h2"><p class="eyebrow"><span class="dot"></span>Yatırımcı demosu</p>' +
            '<h2>Rol bazlı demo hesapları</h2>' +
            '<p>Her hesap tek bir rolü temsil eder; aynı kullanıcıya birden fazla işletme yöneticiliği ' +
              'veya topluluk görevi yüklenmez. Tek tıkla o rolün deneyimine geç.</p></div>' +
          '<div class="demo-groups">' +
            demoGroup('Sakinler', 'Mahalle akışı, güven rozetleri ve doğrulama farkları.', [
              demoCard('sakin', 'Merve K.', 'Doğrulanmış sakin · günlük akış', 'Sakin', 'sakin'),
              demoCard('sakin3', 'Derya Y.', 'Etkinlik, kayıp ve komşuluk', 'Sakin', 'sakin'),
              demoCard('sakin4', 'Selin K.', 'Yardım, talep ve komşu dayanışması', 'Sakin', 'sakin'),
              demoCard('sakin5', 'Hüseyin A.', 'Güven rozetleri · 12 katkı', 'Sakin', 'sakin'),
              demoCard('sakin6', 'Ayşe Yılmaz', 'Mahalleye yeni katılan komşu', 'Sakin', 'sakin'),
              demoCard('sakin2', 'Yeni Üye', 'Doğrulanmamış · okur, yazamaz', 'Kısıtlı', 'kurum')
            ]) +
            demoGroup('İşletme yönetimi', 'Kurucu sakin hesabı işletmeyi içinde taşır; yönetici/operasyon/personel ayrı sakin hesaplarıdır.', [
              demoCard('sahip', 'Hasan Usta', 'Hasan Usta Berber · kurucu sakin hesabı', 'Sahip', 'isletme'),
              demoCard('meltem', 'Meltem Akyol', 'Moda Lokantası · kurucu sakin hesabı', 'Sahip', 'isletme'),
              demoCard('randevu', 'Barış Demir', 'Randevu sorumlusu · e1', 'Yönetici', 'isletme'),
              demoCard('yonetici', 'Cem Aydın', 'Personel sorumlusu · e21', 'Yönetici', 'isletme'),
              demoCard('operasyon', 'Deniz Şahin', 'Operasyon sorumlusu · e21', 'Yönetici', 'isletme'),
              demoCard('personel', 'Ece Aydın', 'Personel modülleri · e21', 'Personel', 'personel')
            ]) +
            demoGroup('Kurum ve mahalle', 'Resmî kanal ve iki imza kuralı.', [
              demoCard('kurum', 'Kadıköy Belediyesi', 'Kurum paneli · resmî duyuru', 'Kurum', 'kurum'),
              demoCard('muhtar', 'Caferağa Muhtarlığı', 'Muhtar paneli · mahalle', 'Kurum', 'kurum')
            ]) +
            demoGroup('Topluluklar', 'Site, veli ve okul grupları; her hesap tek topluluk rolünde.', [
              demoCard('site', 'Elif Kaya', 'Site yöneticisi · Moda Sitesi', 'Topluluk', 'topluluk'),
              demoCard('veli', 'Zeynep Arslan', 'Veli · Caferağa Veliler Grubu', 'Veli', 'topluluk'),
              demoCard('ogretmen', 'Elif Öğretmen', 'Öğretmen · 3-A Sınıf Velileri', 'Öğretmen', 'topluluk')
            ]) +
          '</div>' +
          '<p class="scope-note">' + icon('lock', 13) +
            ' Demo hesapları yalnızca rol deneyimini göstermek içindir. İşletme hesabı ayrı bir hesap değildir: ' +
            'kurucu sakin hesabının içinde İşletmelerim → panel olarak açılır. Gerçek üründe her hesap kendi e-postasıyla doğrulanır.</p>' +
          '<div class="land-cta-row">' +
            '<button class="btn btn-primary btn-sm" data-action="tour-start" data-r="sakin">Rehberli tura başla</button>' +
            '<a class="btn btn-ghost btn-sm" href="#demo-siteler">İşletme web siteleri</a>' +
          '</div>' +
        '</section>' +
        '<section class="feats-sec">' +
          '<div class="sec-h2"><p class="eyebrow"><span class="dot"></span>Neler var?</p>' +
            '<h2>Mahalle hayatının tamamı, tek yerde</h2>' +
            '<p>Sosyal medya değil: komşuluk, resmî bilgi, işletme hizmetleri ve personel takibi için ' +
              'sınırları net bir ağ.</p></div>' +
          '<div class="feats nine">' +
            feat('home', 'Mahalle akışı', 'Duyuru, kayıp, etkinlik ve yardım tek akışta. İkinci mahalle sınırlı okuma, kapanan ilanlar arşivde.', '#16694C', '#E7F1EA') +
            feat('calendar', 'Etkinlikler', 'Mahalle/ilçe/il etkinlikleri, kontenjan, bekleme listesi ve takvime ekleme (.ics).', '#3F6BA8', '#E9EFF9') +
            feat('shield', 'Resmî kanal', 'Su/elektrik/gaz kesintisi, yol, hava, çöp & pazar; geçerlilik süresi, önem seviyesi, otomatik arşiv.', '#2F5E8C', '#E4ECF8') +
            feat('store', 'İşletmeler ve modüller', 'Randevu, durum takibi, tek sayfa web sitesi; sakinlere yönetici yetkisi; 20 modül, istediğin an aç/kapat.', '#8A5A2B', '#F7EEE1') +
            feat('users', 'Personel ve ekip grubu', 'Kullanıcı numarasıyla personel ekle; ekip grubunda vardiya planı, görev atama ve izin/mesai takibi.', '#6B5B95', '#F0ECF8') +
            feat('check', 'Güven rozetleri', 'İyi komşu, yardımsever, güvenilir, esnaf dostu; Mahalle Dostu sertifikası. Puan yok.', '#A9701A', '#FBF1DE') +
            feat('bell', 'Takip ve bildirim', 'Duyuru türlerini ve işletmeleri takip et; anında, günlük özet ya da sessiz mod.', '#2F7D5D', '#E8F2EC') +
            feat('msg', 'Mesajlaşma', 'Sakinler yalnızca kurum ve işletmelerle yazışır; komşudan komşuya DM yok.', '#16694C', '#E7F1EA') +
            feat('lock', 'Doğrulanmış sakin', 'Doğrulanmamış hesap okur ama yazamaz. Kayıt yalnızca e-posta + mahalle.', '#1F5C4A', '#E8F2EC') +
          '</div>' +
        '</section>' +

        '<section class="wsites-sec" id="demo-siteler">' +
          '<div class="sec-h2"><p class="eyebrow"><span class="dot"></span>Demo işletme sayfaları</p>' +
            '<h2>İşletmenin tek sayfa web sitesi</h2>' +
            '<p>Her işletme kendi vitrinini açar: hizmet listesi, çalışma saatleri, adres ve telefon numarası ' +
              'istenmeden WhatsApp. Randevu/durum modülü olan işletmede widget sayfanın içinde çalışır; ' +
              'puan yerine güven rozetleri görünür.</p></div>' +
          '<div class="resto-feature">' +
          '<div class="rf-copy"><p class="eyebrow"><span class="dot"></span>Yeni demo işletme · Caferağa</p>' +
            '<h3>Moda Lokantası</h3>' +
            '<p>Mahallenin sofrası, 2015’ten beri. Mevsim menüsü, teras ve rezervasyon; puan yok, ' +
              'güven rozetleri var. Tek sayfa vitrinini ve ekip vardiya grubunu birlikte keşfet.</p>' +
            '<div class="land-cta-row">' +
              '<a class="btn btn-primary btn-sm" href="s/moda-lokantasi/" target="_blank" rel="noopener">Restoran sayfasını aç ↗</a>' +
              '<button class="btn btn-ghost btn-sm" data-action="tour-start" data-r="vardiya">Vardiya rehber turu</button>' +
              '<button class="btn btn-ghost btn-sm" data-action="demo-role" data-r="meltem">Restoran sahibi paneli</button>' +
            '</div></div>' +
          '<div class="rf-art" aria-hidden="true"><span>🍽️</span><b>Moda Lokantası</b><small>Moda Cad. No:42 · Caferağa</small></div>' +
        '</div>' +
        '<div class="wsites">' + WEB_DEMO.map(function (w) {
            return '<a class="card wsite" href="s/' + w.slug + '/" target="_blank" rel="noopener">' +
                '<span class="wsite-e">' + w.e + '</span>' +
                '<span class="wsite-b"><b>' + esc(w.n) + '</b><small>' + esc(w.k) + '</small></span>' +
                '<span class="wsite-m">' + esc(w.m) + ' ↗</span>' +
              '</a>';
          }).join('') + '</div>' +
          '<div class="card pad" style="margin-top:14px">' +
            '<div class="rv-panel-h"><h3>İşletmeyi sakinlerle yönet</h3>' +
              '<span class="softpill">Çoklu yönetici</span></div>' +
            '<p class="lead-p" style="margin:-2px 0 10px">İşletme sahibi kullanıcı numarasıyla sakinleri davet eder; ' +
              'sakin kabul edince panel yetkisi rolüne göre açılır. Sahip, yönetici, operasyon, randevu, personel, ' +
              'içerik, analitik ve görüntüleme rolleri; yetkisiz bölümler menüde görünmez. ' +
              '<b>Yetkiler</b> menüsünde rol matrisi, yönetici listesi ve yeni sakin oluşturma var.</p>' +
            '<div class="followchips">' + ['Sahip', 'Yönetici', 'Operasyon', 'Randevu', 'Personel', 'İçerik', 'Analitik', 'Görüntüleme'].map(function (x) {
              return '<span class="trustchip">' + x + '</span>';
            }).join('') + '</div>' +
            '<div class="land-cta-row">' +
              '<a class="btn btn-primary btn-sm" href="?role=sakin&view=profile">Merve · işletme sahibi profilini aç</a>' +
              '<a class="btn btn-ghost btn-sm" href="?role=veli&view=isletmelerim">Zeynep · yönetim davetini gör</a>' +
            '</div></div>' +
          '<div class="land-cta-row">' +
            '<button class="btn btn-ghost btn-sm" data-action="demo-role" data-r="isletme:e8">Kuaför sahibi panelini dene</button>' +
            '<button class="btn btn-ghost btn-sm" data-action="demo-role" data-r="isletme:e14">Veteriner sahibi panelini dene</button>' +
            '<button class="btn btn-ghost btn-sm" data-action="demo-role" data-r="isletme:e20">Diş kliniği sahibi panelini dene</button>' +
            '<button class="btn btn-ghost btn-sm" data-action="demo-role" data-r="isletme:e6">Oto servis sahibi panelini dene</button>' +
            '<button class="btn btn-primary btn-sm" data-action="demo-role" data-r="meltem">Restoran sahibi panelini dene</button>' +
            '<button class="btn btn-ghost btn-sm" data-action="tour-start" data-r="vardiya">Vardiya rehber turu</button>' +
          '</div>' +
          '<p class="scope-note">' + icon('layers', 13) +
            ' Sayfalar statik olarak üretilir; adres bağlanınca &lt;slug&gt;.mahallemiz.com üzerinden açılır.</p>' +
        '</section>' +

        '<section class="scope-sec">' +
          '<div class="sec-h2"><p class="eyebrow"><span class="dot"></span>Kapsam</p>' +
            '<h2>Mahallen, komşu mahalleler, ilçe, il</h2>' +
            '<p>Her seviyede ne göreceğin sabittir: yaklaştıkça daha çok paylaşım, uzaklaştıkça yalnızca ' +
              'herkese açık bilgi. Adres ve bina kaydı yok; grup adı serbest metindir.</p></div>' +
          '<div class="scope-cards">' +
            '<article class="sc on"><span class="sc-lv">1</span><b>Mahallem</b><small>Caferağa · 1.284 komşu</small>' +
              '<p>Komşu gönderileri, kayıp ilanları, etkinlikler, kurum duyuruları. Tam akış.</p></article>' +
            '<article class="sc"><span class="sc-lv">2</span><b>Komşu mahalle</b><small>3 sınır mahalle</small>' +
              '<p>Yalnızca herkese açık yayınlar: kayıp, etkinlik, duyuru. Sohbet ve komşu listesi yok.</p></article>' +
            '<article class="sc"><span class="sc-lv">3</span><b>İlçe · Kadıköy</b><small>etkinlik + kurum</small>' +
              '<p>İlçe geneli etkinlikler ve kurum paylaşımları iki ayrı sekmede.</p></article>' +
            '<article class="sc"><span class="sc-lv">4</span><b>İl · İstanbul</b><small>etkinlik + kurum</small>' +
              '<p>İl geneli etkinlik ve duyurular; mahalle sohbeti burada açılmaz.</p></article>' +
          '</div>' +
        '</section>' +

        '<section class="pb">' +
          '<div class="pb-h"><h2>' + esc(D.hood.name) + '’da bugün</h2>' +
            '<span class="pb-live"><i></i>canlı mahalle panosu</span></div>' +
          '<div class="pb-g">' +
            '<div class="pb-col">' +
              '<article class="card pb-card">' +
                '<div class="pb-ch">' + icon('shield', 17) + '<b>Resmî duyurular</b>' +
                  '<span class="pb-tag">Yapılandırılmış</span></div>' +
                '<ul class="pb-list">' + D.official.slice(0, 3).map(function (o) {
                  var lv = OFF_LEVEL[o.level] || OFF_LEVEL.bilgi;
                  return '<li><span class="pb-dot' + (o.level === 'acil' ? ' urgent' : '') + '"></span>' +
                    '<div><b>' + esc(o.title) + '</b><small>' + esc(o.inst) + ' · ' +
                    '<span class="off-level" style="color:' + lv.c + ';background:' + lv.s + '">' +
                    lv.label + '</span></small></div></li>';
                }).join('') + '</ul>' +
                '<p class="pb-note">Yorum ve beğeni yok · geçerlilik süresi ve kaynak zaman damgası var</p>' +
              '</article>' +
              '<article class="card pb-card">' +
                '<div class="pb-ch">' + icon('calendar', 17) + '<b>Yaklaşan etkinlikler</b></div>' +
                '<ul class="pb-list">' + D.events.slice(0, 2).map(function (e) {
                  return '<li><span class="pb-dot ev"></span><div><b>' + esc(e.title) + '</b>' +
                    '<small>' + esc(evWhen(e)) + ' · ' + esc(e.place) + '</small></div></li>';
                }).join('') + '</ul>' +
                '<p class="pb-note">Takvime ekle · katılımı iptal et · kontenjan açılınca bekleme listesi</p>' +
              '</article>' +
            '</div>' +
            '<div class="pb-col">' +
              '<article class="card pb-card pb-livecard">' +
                '<div class="pb-ch">' + icon('pill', 17) + '<b>Nöbetçi eczane</b>' +
                  '<span class="pb-tag live">canlı</span></div>' +
                '<p class="pb-big">' + esc(eczaneToday().name) + '</p>' +
                '<p class="pb-sub">' + (function () {
                  var e = eczaneToday();
                  return esc(e.addr || e.dist || '') + (e.hours ? ' · ' + esc(e.hours) : '');
                })() + '</p>' +
              '</article>' +
              '<article class="card pb-card">' +
                '<div class="pb-ch">' + icon('car', 17) + '<b>Taksi durağı</b></div>' +
                '<p class="pb-big">' + esc(D.taksi[0].name) + '</p>' +
                '<p class="pb-sub">' + D.taksi[0].cars + ' araç · ' + esc(D.taksi[0].hours) +
                  ' · ' + esc(D.taksi[0].dist) + '</p>' +
              '</article>' +
              '<article class="card pb-card">' +
                '<div class="pb-ch">' + icon('users', 17) + '<b>Komşular paylaştı</b></div>' +
                '<ul class="pb-list">' + D.posts.filter(function (p) {
                  return p.cat !== 'duyuru' && p.cat !== 'reklam';
                }).slice(0, 2).map(function (p) {
                  return '<li><span class="pb-dot ' + p.cat + '"></span><div><b>' +
                    esc(p.text.length > 74 ? p.text.slice(0, 72) + '…' : p.text) + '</b>' +
                    '<small>' + esc(p.author) + ' · ' + esc(p.time) + ' · ' + p.likes + ' beğeni</small></div></li>';
                }).join('') + '</ul>' +
                '<p class="pb-note">Baş harflerle kimlik · doğrulanmış sakin · kapanınca arşiv</p>' +
              '</article>' +
            '</div>' +
          '</div>' +
          '<p class="pb-note pb-foot">' + icon('lock', 13) +
            ' Pano mahalle sakinlerine açıktır · burada gördüklerin örnek veridir</p>' +
        '</section>' +

        '<section class="types-sec">' +
          '<div class="sec-h2"><p class="eyebrow"><span class="dot"></span>Akışta ne var?</p>' +
            '<h2>Dört içerik türü, tek akış</h2>' +
            '<p>Her gönderi türüyle etiketlenir; filtreleyerek yalnızca ilgilendiğini görürsün. ' +
              'İşletme promosyonu günde 1 ve “Reklam” etiketli.</p></div>' +
          '<div class="types">' +
            '<article class="type"><span class="type-e">📣</span><b>Duyuru</b><p>Mahalle kararı, su/elektrik kesintisi, toplantı çağrısı.</p></article>' +
            '<article class="type"><span class="type-e">🐾</span><b>Kayıp</b><p>Evcil hayvan ilanı; fotoğraf yerine tür, renk ve tasma tarifi. Bulununca arşiv.</p></article>' +
            '<article class="type"><span class="type-e">📅</span><b>Etkinlik</b><p>Komşu, işletme ve belediye etkinliği; kontenjan, takvim ve bekleme listesi.</p></article>' +
            '<article class="type"><span class="type-e">🤝</span><b>Yardım</b><p>Dayanışma çağrısı: taşınma, alışveriş, çocuk bırakma. Çözülünce kapanır.</p></article>' +
          '</div>' +
          '<p class="scope-note">' + icon('ban', 13) +
            ' Siyasi içerik (parti, aday, ideoloji) her türde filtrelenir; kişiye yönelik suçlama ve ' +
            'şüpheli kişi tarifi kaldırılır.</p>' +
        '</section>' +

        '<section class="biz-sec">' +
          '<div class="sec-h2"><p class="eyebrow"><span class="dot"></span>Sakinler için modüller</p>' +
            '<h2>İşletmenin modülünü kendi sayfana ekle</h2>' +
            '<p>Randevu almak veya iş durumunu görmek için her seferinde işletmenin sitesine girmen gerekmez. ' +
              'Modülü bir kez ekle; Modüllerim sayfanda widget olarak çalışsın.</p></div>' +
          '<div class="modcards3">' +
            '<article class="card mc3"><span class="feat-ic" style="color:#16694C;background:#E7F1EA">' + icon('calendar', 19) + '</span>' +
              '<b>Randevu widget’ı</b><small>berber, kuaför, veteriner, klinik</small>' +
              '<p>Hizmet, personel, gün ve saat seçimi doğrudan senin sayfanda; onay işletmeden gelir.</p></article>' +
            '<article class="card mc3"><span class="feat-ic" style="color:#8A5A2B;background:#F7EEE1">' + icon('layers', 19) + '</span>' +
              '<b>İş durumu widget’ı</b><small>terzi, oto servis, teknik servis</small>' +
              '<p>İş emri kodunla alındı → işlemde → hazır → teslim aşamalarını görürsün.</p></article>' +
            '<article class="card mc3"><span class="feat-ic" style="color:#2F5E8C;background:#E4ECF8">' + icon('bell', 19) + '</span>' +
              '<b>Takip & bildirim</b><small>randevu onayı, durum değişimi</small>' +
              '<p>Takip ettiğin tür ve işletmelerden bildirim; anında, günlük özet veya sessiz mod.</p></article>' +
          '</div>' +
          '<div class="land-cta-row"><button class="btn btn-primary btn-sm" data-action="demo-role" data-r="sakin">Sakin demosunda gör</button></div>' +
        '</section>' +

        '<section class="biz-sec">' +
          '<div class="sec-h2"><p class="eyebrow"><span class="dot"></span>Sakinler için özel gruplar</p>' +
            '<h2>Site yönetimi, veli grubu, işletme ekip grubu</h2>' +
            '<p>Gruplar herkese açık değil: yalnızca <b>üye numarasıyla</b> eklenen komşular görür. ' +
              'Kurucu/yönetici; kasa defteri, aidat, anket, öneri/şikayet, arıza, toplantı notu, ortak alan ' +
              'rezervasyonu ve yer tutucu fotoğrafları tek sayfada yönetir. Öğretmen–veli grubunda ' +
              'veli toplantısı duyurusu (katılım bildirimi) ve öğretmenden randevu takibi de var. ' +
              'İşletmeler personeliyle kendi ekip grubunda vardiya, görev, izin/mesai ve duyuruları yönetir. ' +
              'Hazır şablonlar, QR/davet kodu ve grup bazlı bildirim özeti ile büyür.</p></div>' +
          '<div class="modcards3">' +
            '<article class="card mc3"><span class="feat-ic" style="color:#16694C;background:#E7F1EA">' + icon('users', 19) + '</span>' +
              '<b>Üyelik yalnızca numarayla</b><small>davet + kabul</small>' +
              '<p>Grup akışı, üye listesi ve rolleri (kurucu, sayman, üye) dışarıya kapalı.</p></article>' +
            '<article class="card mc3"><span class="feat-ic" style="color:#8A5A2B;background:#F7EEE1">' + icon('check', 19) + '</span>' +
              '<b>Kasa + anket + takip</b><small>aidat, şikayet, arıza</small>' +
              '<p>Gelir/gider defteri, aidat durumu (yalnızca yöneticide), anketler ve durum takipli talepler.</p></article>' +
            '<article class="card mc3"><span class="feat-ic" style="color:#2F5E8C;background:#E4ECF8">' + icon('calendar', 19) + '</span>' +
              '<b>Toplantı, rezervasyon, vardiya</b><small>karar defteri + ekip planı</small>' +
              '<p>Toplantı notları, ortak alan saatleri, ekip vardiyası ve grup içi fotoğraflar. Gerçek fotoğraf yüklemesi backend ister.</p></article>' +
          '</div>' +
          '<div class="land-cta-row"><button class="btn btn-primary btn-sm" data-action="demo-role" data-r="sakin">Grup demosunu aç</button>' +
            '<button class="btn btn-ghost btn-sm" data-action="goto" data-view="gruplar">Grupları gör</button></div>' +
          '<p class="scope-note">' + icon('lock', 13) +
            ' Site/apartman bilgisi profilde tutulmaz; grup adı serbest metindir. Kasa yalnızca defterdir, ödeme almaz.</p>' +
        '</section>' +

        '<section class="biz-sec">' +
          '<div class="sec-h2"><p class="eyebrow"><span class="dot"></span>Güvenilirlik rozetleri</p>' +
            '<h2>Puan yok, rozet var</h2>' +
            '<p>Kötü puanlama küçük esnafa ve komşuluk ilişkisine zarar verir. Bu yüzden yıldız/puan sistemi yok; ' +
              'yalnızca olumlu güven rozetleri var. Doğrulanmış sakin, işletme ve kurumlar rozet verebilir.</p></div>' +
          '<div class="feats">' +
            feat('check', '🏡 İyi komşu', 'Ortak alana ve sessizliğe özen gösterir.', '#16694C', '#E7F1EA') +
            feat('check', '🤝 Yardımsever', 'İhtiyaç anında koşar, dayanışmayı büyütür.', '#3F6BA8', '#E9EFF9') +
            feat('check', '🛡️ Güvenilir', 'Sözünü tutar, bilgiyi doğrular.', '#A9701A', '#FBF1DE') +
            feat('check', '⭐ Esnaf dostu', 'Mahalleliye destek olur, hizmetiyle güven verir.', '#8A5A2B', '#F7EEE1') +
          '</div>' +
          '<div class="land-cta-row">' +
            '<button class="btn btn-primary btn-sm" data-action="demo-role" data-r="sakin">Profilde rozetleri gör</button>' +
            '<button class="btn btn-ghost btn-sm" data-action="demo-role" data-r="isletme">İşletme rozetlerini gör</button>' +
          '</div>' +
          '<p class="scope-note">' + icon('shield', 13) +
            ' Hedef başına bir rozet · “kaç komşu verdi” sayısı görünür · ortalama puan hesaplanmaz.</p>' +
        '</section>' +

        '<section class="biz-sec">' +
          '<div class="sec-h2"><p class="eyebrow"><span class="dot"></span>Personel modülleri</p>' +
            '<h2>İşletme ile personeli arasında iş takibi</h2>' +
            '<p>İşletme personelini <b>kullanıcı numarasıyla</b> ekler: personel şehir veya alan dışında olsa da bulunur. ' +
              'Aynı modülle <b>iş ilanı</b> verilir; mahalle sakinleri ilanları görür ve tek dokunuşla başvurur. ' +
              'Telefon ve adres istenmez.</p></div>' +
          '<div class="modcards3">' +
            '<article class="card mc3"><span class="feat-ic" style="color:#6B5B95;background:#F0ECF8">' + icon('users', 19) + '</span>' +
              '<b>Personel & vardiya</b><small>₺149/ay · kullanıcı numarası ile</small>' +
              '<p>MH-4821 gibi numarayla personel ekle, rol ver, haftalık vardiya planını gör.</p></article>' +
            '<article class="card mc3"><span class="feat-ic" style="color:#B0553C;background:#FBEAE4">' + icon('check', 19) + '</span>' +
              '<b>İş atama & takip</b><small>₺149/ay · görev durumu</small>' +
              '<p>İşletme görev verir; personel Bekliyor → İşlemde → Bitti olarak günceller, not ekler.</p></article>' +
            '<article class="card mc3"><span class="feat-ic" style="color:#2F7D5D;background:#E8F2EC">' + icon('clock', 19) + '</span>' +
              '<b>Mesai & izin</b><small>₺99/ay · onay akışı</small>' +
              '<p>Personel izin talebi açar; işletme onaylar veya reddeder. Tümü yalnızca ikisi arasında.</p></article>' +
          '</div>' +
          '<div class="land-cta-row">' +
            '<button class="btn btn-primary btn-sm" data-action="demo-role" data-r="isletme">Personel panelini dene</button>' +
            '<button class="btn btn-ghost btn-sm" data-action="demo-role" data-r="sakin">Personel görünümünü gör</button>' +
            '<button class="btn btn-ghost btn-sm" data-action="goto" data-view="ilanlar">İş ilanlarını gör</button>' +
            '<button class="btn btn-ghost btn-sm" data-action="tour-start" data-r="vardiya">Vardiya rehber turu</button>' +
            '<button class="btn btn-ghost btn-sm" data-action="tour-start" data-r="isletme">İşletme turu</button>' +
          '</div>' +
          '<p class="scope-note">' + icon('lock', 13) +
            ' Personel kayıtları akışa düşmez; yalnızca işletme ile personel arasında görünür.</p>' +
        '</section>' +

        '<section class="biz-sec">' +
          '<div class="sec-h2"><p class="eyebrow"><span class="dot"></span>Mahalle işletmeleri için</p>' +
            '<h2>Modül al, kendi sayfanı aç</h2>' +
            '<p>Her modül işletme panelinde ayrı bir sayfa olarak çalışır; aylık küçük ücret, yıllık hosting derdi yok. ' +
              '10 modül yayında, 10 modül yolda. Sıra numarası, çalışma saati otomasyonu, sadakat damga kartı, ' +
              'talep panosu, iş ilanları ve QR paylaşım kartı da işletme panelinde.</p></div>' +
          '<div class="modcards3">' +
            '<article class="card mc3"><span class="feat-ic" style="color:#16694C;background:#E7F1EA">' + icon('calendar', 19) + '</span>' +
              '<b>Randevu yönetimi</b><small>₺149/ay · berber, kuaför, klinik</small>' +
              '<p>Hizmet, personel, gün ve saat. Onay-iptal, walk-in kutusu, sakin “Randevularım”.</p></article>' +
            '<article class="card mc3"><span class="feat-ic" style="color:#8A5A2B;background:#F7EEE1">' + icon('layers', 19) + '</span>' +
              '<b>Durum takibi</b><small>₺129/ay · terzi, oto servis, teknik servis</small>' +
              '<p>İş emri koduyla müşteri durumu: alındı → işlemde → hazır → teslim. Otomatik bildirim.</p></article>' +
            '<article class="card mc3"><span class="feat-ic" style="color:#2F5E8C;background:#E4ECF8">' + icon('doc', 19) + '</span>' +
              '<b>Tek sayfa web sitesi</b><small>₺49/ay · tüm işletmeler</small>' +
              '<p>Profesyonel tek sayfa vitrin: hizmetler, saatler, adres, WhatsApp. Tek linkle paylaşılır.</p></article>' +
          '</div>' +
          '<div class="land-cta-row">' +
            '<button class="btn btn-primary btn-sm" data-action="demo-role" data-r="isletme">İşletme panelini dene</button>' +
            '<button class="btn btn-ghost btn-sm" data-action="demo-role" data-r="isletme2">Terzi panelini gör</button>' +
            '<button class="btn btn-ghost btn-sm" data-action="goto" data-view="moduller">Tüm modüller</button>' +
          '</div>' +
        '</section>' +

        '<section class="biz-sec">' +
          '<div class="sec-h2"><p class="eyebrow"><span class="dot"></span>Kurumlar için</p>' +
            '<h2>Doğrulanmış resmî iletişim</h2>' +
            '<p>Belediye, <b>muhtarlık</b>, emniyet, itfaiye ve AFAD; makam hesabı ve iki imzayla yayın yapar. ' +
              'Türkiye’de mahalle ölçeğinin asıl aktörü muhtarlıktır: çöp/pazar günleri, mahalle duyuruları ve ' +
              'resmî bilgilendirme muhtar hesabından yürür.</p></div>' +
          '<ul class="inst-hl">' +
            '<li>' + icon('check', 14) + '<div><b>Yapılandırılmış duyurular</b><span>Kesinti, yol, hava, çöp & pazar; geçerlilik süresi, önem seviyesi ve kaynak zaman damgası.</span></div></li>' +
            '<li>' + icon('check', 14) + '<div><b>Otomatik arşiv</b><span>Süresi dolan duyuru silinmez, arşive alınır; “Güncellendi” ve “İptal” etiketleri önceki sürümün yerine geçer.</span></div></li>' +
            '<li>' + icon('check', 14) + '<div><b>Belediye sitesinden otomatik aktarım</b><span>Kaydedilmemiş belediyelerin duyuruları çekilir, yönetici onayıyla “kaynak:” etiketiyle yayınlanır.</span></div></li>' +
            '<li>' + icon('check', 14) + '<div><b>İki imza + muhtar aktörü</b><span>Hazırlayan ve onaylayan ayrı; iç kayıt tutulur. Muhtarlık çöp/pazar ve mahalle duyurularında resmî aktördür.</span></div></li>' +
          '</ul>' +
          '<div class="land-cta-row">' +
            '<button class="btn btn-primary btn-sm" data-action="demo-role" data-r="kurum">Belediye panelini dene</button>' +
            '<button class="btn btn-ghost btn-sm" data-action="demo-role" data-r="muhtar">Muhtar panelini dene</button>' +
            '<button class="btn btn-ghost btn-sm" data-action="tour-start" data-r="kurum">Kurum turu</button>' +
          '</div>' +
        '</section>' +

        '<section class="secure-sec">' +
          '<div class="sec-h2"><p class="eyebrow"><span class="dot"></span>Moderasyon & güvenlik</p>' +
            '<h2>Kurallar görünür, karar kayıtlı</h2>' +
            '<p>Mahalle ağı kendi kendini denetler: şikayet edilir, kanıtla incelenir, karar istatistiğe dönüşür. ' +
              'Kurumsal hesaplar ayrı ve doğrulanmıştır.</p></div>' +
          '<div class="feats">' +
            feat('ban', 'Siyasi içerik filtresi', 'Parti, aday, ideoloji içeren gönderi, etkinlik, duyuru ve mesaj yayınlanmaz; tekrarında hesap kapanır.', '#B03A2E', '#FBEAE7') +
            feat('shield', 'Şikayet & kanıt', 'Şikayet edilen içerik için ekran görüntüsü/kanıt paketi; moderatör kararı gerekçeli.', '#2F5E8C', '#E4ECF8') +
            feat('eye', 'Moderasyon istatistikleri', 'Mahalle sayfasında kaldırılan içerik, uyarı ve kapanan hesap sayıları açık.', '#16694C', '#E7F1EA') +
            feat('key', 'Kurumsal doğrulama', 'Belediye, muhtarlık, emniyet, itfaiye ve AFAD: kurumsal e-posta + makam hesabı + 2 imza.', '#6B5B95', '#F0ECF8') +
            feat('lock', 'Doğrulanmamış hesap kuralı', 'Doğrulanmamış sakin akışı okur ama gönderi/yorum yazamaz, rozet veremez.', '#1F5C4A', '#E8F2EC') +
            feat('check', 'Puan yok, rozet var', 'Yıldız/puan sistemi yok; yalnızca olumlu güven rozetleri verilir.', '#A9701A', '#FBF1DE') +
            feat('users', 'KVKK & veri kontrolü', 'Verini indir, hesabını sil. İki bilgi dışında kişisel veri tutulmaz.', '#2F7D5D', '#E8F2EC') +
            feat('bell', 'Yönetici denetimi', 'Panel girişi hash + deneme kilidi; her işlem zaman damgalı denetim kaydında.', '#8A5A2B', '#F7EEE1') +
          '</div>' +
          '<p class="scope-note">' + icon('alert', 13) +
            ' Acil durumda 112. Mahallem acil çağrı hattı değildir; resmî duyurular önceliklidir.</p>' +
        '</section>' +

        '<section class="nots-sec">' +
          '<div class="sec-h2"><p class="eyebrow"><span class="dot"></span>Bilinçli olarak yok</p>' +
            '<h2>Yapmadıklarımız da özellik</h2>' +
            '<p>Mahalle ağını sosyal medyadan ayıran şey, dışarıda bıraktıklarıdır.</p></div>' +
          '<div class="nots">' +
            '<div class="not"><span>' + icon('ban', 15) + '</span><div><b>Puan / yıldız yok</b><small>Kötü puanlama esnafa ve komşuluk ilişkisine zarar verir; yerine rozet var.</small></div></div>' +
            '<div class="not"><span>' + icon('ban', 15) + '</span><div><b>Alım-satım ve ikinci el yok</b><small>Fiyat, pazarlık, teslim ve dolandırıcılık yükü getiriyordu.</small></div></div>' +
            '<div class="not"><span>' + icon('ban', 15) + '</span><div><b>Ödünç / takas yok</b><small>Eşya borcu komşuluk ilişkisini bozuyor; platformda hiç yok.</small></div></div>' +
            '<div class="not"><span>' + icon('ban', 15) + '</span><div><b>Komşudan komşuya DM yok</b><small>Sakinler yalnızca kurum ve işletmelerle yazışır.</small></div></div>' +
            '<div class="not"><span>' + icon('ban', 15) + '</span><div><b>Telefon, adres, konum yok</b><small>Kayıt yalnızca e-posta + mahalle; sokak/bina/daire istenmez.</small></div></div>' +
            '<div class="not"><span>' + icon('ban', 15) + '</span><div><b>Profil fotoğrafı yok</b><small>Herkes baş harfleriyle görünür; yüz tanıma riski doğmaz.</small></div></div>' +
            '<div class="not"><span>' + icon('ban', 15) + '</span><div><b>Sakin dizini yok</b><small>Komşu listesi ve arama yok; yalnızca kurumsal hesaplar listelenir.</small></div></div>' +
          '</div>' +
        '</section>' +

        '<section class="steps-sec">' +
          '<div class="sec-h2"><p class="eyebrow"><span class="dot"></span>Nasıl katılırım?</p>' +
            '<h2>Üç adım, iki bilgi</h2></div>' +
          '<ol class="steps3">' +
            '<li><span class="step-n">1</span><span class="feat-ic">' + icon('mail', 18) + '</span>' +
              '<b>E-postanı doğrula</b><p>Sadece e-posta. Telefon ve SMS istenmez.</p></li>' +
            '<li><span class="step-n">2</span><span class="feat-ic">' + icon('map', 18) + '</span>' +
              '<b>Mahalleni seç</b><p>81 il, 1.010 ilçe, 32.000 mahalle. Sokak/bina/daire sorulmaz.</p></li>' +
            '<li><span class="step-n">3</span><span class="feat-ic">' + icon('users', 18) + '</span>' +
              '<b>Komşu onayıyla akışa gir</b><p>Davet linki veya komşu onayı. Doğrulanmamış hesap okur ama yazamaz.</p></li>' +
          '</ol>' +
          '<div class="land-cta-row"><button class="btn btn-primary btn-sm" data-action="join">Mahallene katıl ' + icon('arrow', 16) + '</button>' +
            '<button class="btn btn-ghost btn-sm" data-action="demo-role" data-r="sakin2">Doğrulanmamış görünümü gör</button></div>' +
        '</section>' +

        '<section class="why">' +
          '<h2>Kurallar net</h2>' +
          '<div class="why-g">' +
            whyItem('shield', 'Adres değil mahalle', 'Doğrulama mahalle düzeyinde. Sokak, bina ve daire hiç istenmez.') +
            whyItem('ban', 'Siyasi içerik yasak', 'Parti, aday ve ideoloji paylaşımı kaldırılır; tekrarında hesap kapanır.') +
            whyItem('eye', 'Fotoğraf yok', 'Herkes baş harfleriyle görünür. Yüz, ekran görüntüsü ve takip riski yok.') +
          '</div>' +
        '</section>' +

        '<section class="bignums">' +
          '<div class="bn"><b>81</b><span>il</span></div>' +
          '<div class="bn"><b>1.010</b><span>ilçe</span></div>' +
          '<div class="bn"><b>32.000</b><span>mahalle</span></div>' +
          '<div class="bn"><b>' + D.moduller.length + '</b><span>işletme modülü</span></div>' +
          '<div class="bn"><b>4</b><span>güven rozeti</span></div>' +
          '<div class="bn"><b>4</b><span>kapsam seviyesi</span></div>' +
        '</section>' +

        '<footer class="land-f">' +
          '<span>Prototip · tüm veriler örnektir · v' + (window.MAHALLEM_VERSION || '') + '</span>' +
          '<span class="land-links">' +
            '<button class="linkbtn" data-action="goto" data-view="kvkk">KVKK</button> · ' +
            '<button class="linkbtn" data-action="goto" data-view="gizlilik">Gizlilik</button> · ' +
            '<button class="linkbtn" data-action="goto" data-view="kullanim">Kullanım koşulları</button>' +
          '</span>' +
          '<span>81 il · 1.010 ilçe · 32.000 mahalle listesi uygulamada</span>' +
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
          '<div class="pv-h">' + av('Kadıköy Belediyesi') +
            '<div><b>Kadıköy Belediyesi</b><span>Belediye · 35 dk önce</span></div>' +
            '<span class="off-level" style="color:#A9701A;background:#FBF1DE">Önemli</span>' +
          '</div>' +
          '<p class="pv-text">Su kesintisi · Moda Caddesi ve çevresi. Şebeke bakımı nedeniyle 18:00’e kadar ' +
            'su kesintisi olacak. İçme suyunuzu önceden depolamanız önerilir.</p>' +
          '<div class="pv-f"><span>' + icon('clock', 15) + 'Bugün 18:00’e kadar</span>' +
            '<span>' + icon('shield', 15) + 'Kaynak: Belediye</span></div>' +
        '</div>' +
        '<div class="pv-sep"></div>' +
        '<div class="pv-post mini">' +
          '<div class="pv-h">' + av('Zeynep Arslan') +
            '<div><b>Zeynep A.</b><span>Doğrulanmış sakin · 4 sa önce</span></div>' +
            tag('Kayıp', '#B0553C', '#FBEAE4') +
          '</div>' +
          '<p class="pv-text">Fıstık dün akşamdan beri görünmüyor. Gri tekir, kırmızı tasma, sağ kulağı çentikli.</p>' +
          '<div class="pv-f"><span class="trustchip">🏡 İyi komşu</span><span class="trustchip">🤝 Yardımsever</span></div>' +
        '</div>' +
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
            (state.join.done ? stepDone() : step === 1 ? stepHood() : step === 2 ? stepEmail() : stepOnay()) +
          '</div>' +
          '<p class="join-foot">' + icon('lock', 14) +
            ' Kayıtta yalnızca e-posta ve mahalle alınır. Telefon, adres, daire istenmez.</p>' +
        '</div>' +
      '</div>';
  }

  function stepper(step) {
    var labels = ['Mahalle', 'E-posta', 'Davet linki'];
    return '<ol class="stepper">' + labels.map(function (l, i) {
      var n = i + 1;
      var cls = step > n ? 'done' : step === n ? 'now' : '';
      return '<li class="' + cls + '"><span>' + (step > n ? icon('check', 13) : n) + '</span>' + l + '</li>';
    }).join('') + '</ol>';
  }

  function mahalleResults() {
    var q = (state.join.q || '').trim();
    if (q.length >= 2) {
      if (!IDX) return '<div class="mhint">Türkiye listesi yükleniyor…</div>';
      var res = searchMahalle(q, 8);
      if (!res.length) return '<div class="mhint">“' + esc(q) + '” bulunamadı. İlçe adıyla da deneyebilirsin.</div>';
      return res.map(mresRow).join('');
    }
    var def = [
      { m: PILOT, i: 'Kadıköy', il: 'İstanbul' },
      { m: 'Osmanağa', i: 'Kadıköy', il: 'İstanbul' },
      { m: 'Rasimpaşa', i: 'Kadıköy', il: 'İstanbul' }
    ];
    return def.map(mresRow).join('');
  }

  function mresRow(r) {
    var pilot = r.m === PILOT && r.i === 'Kadıköy';
    return '<button class="mres ok" data-action="pick-mahalle" data-m="' + esc(r.m) +
      '" data-i="' + esc(r.i) + '" data-il="' + esc(r.il) + '">' +
      '<span class="mres-ic">' + icon('pin', 15) + '</span>' +
      '<span class="mres-b"><b>' + esc(r.m) + '</b><small>' + esc(r.i) + ', ' + esc(r.il) + '</small></span>' +
      (pilot ? '<span class="ok-tag">Dolu örnek</span>' : '') + icon('arrow', 15) +
      '</button>';
  }

  function stepHood() {
    return '' +
      '<h2>Hangi mahallede oturuyorsun?</h2>' +
      '<p class="sub">Türkiye’nin 81 ilinden 32.000 mahalle açık. Kendi mahalleni ara ve katıl — ' +
        'mahallenin büyüklüğüne bakmıyoruz.</p>' +
      '<div class="searchbox">' + icon('search', 18) +
        '<input class="inp" data-bind="mahalle" placeholder="Mahalle, ilçe veya il ara: Caferaga, Moda, Kadıköy…" value="' +
        esc(state.join.q) + '" autocomplete="off"></div>' +
      '<div class="mres-list" id="mres">' + mahalleResults() + '</div>' +
      '<div class="searchmeta">' +
        (state.mahCount
          ? '81 il · 1.010 ilçe · ' + num(state.mahCount) + ' mahalle'
          : '81 il · 1.010 ilçe · 32.000 mahalle') +
        ' · <button class="linkbtn" data-action="gps">' + icon('pin', 13) + 'Bulunduğum mahalle</button>' +
      '</div>';
  }

  function stepEmail() {
    var j = state.join;
    var s = j.sel || { m: PILOT, i: 'Kadıköy', il: 'İstanbul' };
    return '' +
      '<h2>E-posta ile kayıt</h2>' +
      '<p class="sub"><b>' + esc(s.m) + '</b>, ' + esc(s.i) + '. Senden istediğimiz tek bilgi e-posta adresin. ' +
        'Telefon, adres, daire, konum sormuyoruz.</p>' +
      '<label class="flabel" for="email">E-posta</label>' +
      '<div class="code-row">' +
        '<input class="inp" id="email" type="email" data-bind="email" placeholder="ornek@eposta.com" value="' +
          esc(j.email || '') + '" ' + (j.codeSent ? 'disabled' : '') + ' autocomplete="email">' +
        (j.codeSent
          ? '<button class="btn btn-ghost" data-action="email-reset">Değiştir</button>'
          : '<button class="btn btn-primary" data-action="email-send">Kod gönder</button>') +
      '</div>' +
      (j.codeSent
        ? '<div class="panel">' +
            '<p class="panel-t">' + esc(j.email) + ' adresine 6 haneli kod gönderdik. ' +
              'Demo kodu: <b>482915</b></p>' +
            '<div class="code-row"><input class="inp" data-bind="join-code" inputmode="numeric" ' +
              'maxlength="6" placeholder="6 haneli kod" value="482915">' +
              '<button class="btn btn-primary" data-action="email-verify">Doğrula</button></div>' +
          '</div>'
        : '') +
      '<p class="privacy-note">' + icon('lock', 13) +
        ' E-posta yalnızca giriş ve bildirim için kullanılır; komşularına gösterilmez.</p>' +
      '<p class="legal-note">Devam ederek <button class="linkbtn" data-action="goto" data-view="kullanim">Kullanım Koşulları</button>’nı ve ' +
        '<button class="linkbtn" data-action="goto" data-view="kvkk">KVKK Aydınlatma Metni</button>’ni okuduğunu kabul edersin. ' +
        'Kayıt yalnızca e-posta doğrulamasıyla tamamlanır.</p>';
  }

  function stepOnay() {
    var j = state.join;
    var link = davetLink();
    return '' +
      '<h2>Davet linki</h2>' +
      '<p class="sub">E-postan doğrulandı. Mahalleye girmek için doğrulanmış bir komşunun ya da muhtarın ' +
        'WhatsApp’tan gönderdiği davet linkini aç. Link olmadan kimse mahalle akışını göremez.</p>' +
      (j.verified
        ? '<div class="invite-ok">' + icon('check', 16) + 'Davet linki doğrulandı · ' + esc(state.hood.name) + '</div>' +
          '<div class="join-actions"><button class="btn btn-primary" data-action="finish">Mahalleye katıl ' +
            icon('arrow', 17) + '</button></div>'
        : '<label class="flabel" for="davet">Davet linkini yapıştır</label>' +
          '<div class="code-row">' +
            '<input class="inp" id="davet" data-bind="davet" placeholder="https://thenceforth.github.io/mahallem/?davet=…" ' +
              'spellcheck="false" value="' + esc(j.davet || '') + '" autocomplete="off">' +
            '<button class="btn btn-primary" data-action="verify-davet">Aç</button>' +
          '</div>' +
          '<p class="privacy-note">' + icon('lock', 13) +
            ' Linki veren komşunun adı sende görünmez; senin adın da hiçbir listede yayınlanmaz. ' +
            'Mahalle sakinleri listelenmez.</p>' +
          '<div class="join-demo"><span>Demo davet linki</span><b>' + esc(link) + '</b></div>');
  }

  function displayFromEmail(email) {
    var local = String(email || '').split('@')[0] || '';
    var parts = local.split(/[._\-+]/).filter(Boolean);
    if (!parts.length) return 'Komşu';
    var first = parts[0].charAt(0).toUpperCase() + parts[0].slice(1).toLowerCase();
    if (parts[1]) return first + ' ' + parts[1].charAt(0).toUpperCase() + '.';
    return first;
  }

  function stepDone() {
    var u = state.user || D.me;
    return '' +
      '<div class="done">' +
        '<div class="done-ic">' + icon('check', 26) + '</div>' +
        '<h2>Hoş geldin, ' + esc(String(u.display).split(' ')[0]) + '.</h2>' +
        '<p class="sub">' + esc(state.hood.name) + ', ' + esc(state.hood.ilce) +
          '. Kaydında iki bilgi var: e-posta ve mahalle. ' +
          (state.hood.pilot ? 'Bundan sonra bu akışı sadece mahalledeki ' + num(state.hood.verified) + ' komşu görüyor.'
            : 'Mahalle yeni açıldı; ilk komşulardan birisin. Davet linkini paylaşarak büyüt.') + '</p>' +
        '<div class="done-stats">' +
          '<div><b>2</b><span>toplanan bilgi</span></div>' +
          '<div><b>0</b><span>telefon / adres</span></div>' +
          '<div><b>' + num(state.hood.verified) + '</b><span>komşu</span></div>' +
        '</div>' +
        '<button class="btn btn-primary btn-lg" data-action="enter">Akışa git ' + icon('arrow', 18) + '</button>' +
        '<p class="done-note">' + icon('mail', 14) +
          ' Bildirimler yalnızca e-posta ile gelir. Telefon numarası, SMS veya anlık mesajlaşma yok.</p>' +
      '</div>';
  }

  /* ------------------------------------------------------------------ */
  /* kabuk                                                               */
  /* ------------------------------------------------------------------ */
  var NAV = [
    { v: 'feed', ic: 'home', l: 'Akış' },
    { v: 'modullerim', ic: 'layers', l: 'Modüllerim' },
    { v: 'mesajlar', ic: 'msg', l: 'Mesajlar' },
  { v: 'bildirim', ic: 'bell', l: 'Bildirimler' }
  ];
  var NAV2 = [
    { v: 'esnaf', ic: 'bank', l: 'Kurumlar' },
    { v: 'hood', ic: 'map', l: 'Mahalle' },
    { v: 'gruplar', ic: 'users', l: 'Gruplar' },
    { v: 'isletmeler', ic: 'store', l: 'İşletmeler', sub: [
      { v: 'acil', l: '7/24 Acil hizmetler' },
      { v: 'eczane', l: 'Nöbetçi eczane' },
      { v: 'taksi', l: 'Taksi durağı' },
      { v: 'randevu', l: 'Berber randevusu' },
      { v: 'durum', l: 'Durum sorgula' },
      { v: 'ilanlar', l: 'İş ilanları' },
      { v: 'talepler', l: 'Talep panosu' }
    ] }
  ];

  var ANA_SEED = {
    e1: [42, 38, 51, 47, 63, 74, 58],
    e5: [18, 22, 17, 25, 29, 24, 20],
    e8: [36, 30, 44, 41, 38, 52, 47],
    e14: [12, 16, 14, 19, 22, 18, 21],
    e2: [55, 60, 48, 52, 66, 71, 64]
  };

  function analitikFor(bizId2) {
    var seed = ANA_SEED[bizId2] || [20, 24, 18, 22, 27, 25, 21];
    var mods = state.bizModuller[bizId2] || [];
    var days = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'];
    var bak = seed.slice();
    var arama = bak.map(function (v, i) { return Math.max(3, Math.round(v * 0.32) + (i % 3)); });
    var randevu = mods.indexOf('randevu') > -1 ? bak.map(function (v) { return Math.max(1, Math.round(v * 0.09)); }) : null;
    var isler = mods.indexOf('durum') > -1 ? bak.map(function (v) { return Math.max(1, Math.round(v * 0.07)); }) : null;
    var mesaj = bak.map(function (v) { return Math.max(1, Math.round(v * 0.05)); });
    var top = bak.reduce(function (a, b) { return a + b; }, 0);
    return {
      days: days, bak: bak, arama: arama, randevu: randevu, is: isler, mesaj: mesaj,
      haftaBak: top, haftaArama: arama.reduce(function (a, b) { return a + b; }, 0),
      haftaRv: randevu ? randevu.reduce(function (a, b) { return a + b; }, 0) : 0,
      haftaIs: isler ? isler.reduce(function (a, b) { return a + b; }, 0) : 0,
      haftaMesaj: mesaj.reduce(function (a, b) { return a + b; }, 0)
    };
  }

  function viewAnalitik() {
    if (bizMode() && !bizPerm('analitik')) return yetkiYok('analitik');
    if (!bizMode()) {
      return '<div class="page-h"><div><p class="crumb">Analitik</p><h1>Haftalık özet</h1></div></div>' +
        '<section class="card pad"><h3>Bu sayfa işletme hesabı için</h3>' +
        '<p class="lead-p">İşletme panelinde haftalık görüntülenme, arama ve randevu özeti görünür.</p>' +
        '<div class="demo-btns"><button class="btn btn-primary btn-sm" data-action="demo-role" data-r="isletme">İşletme paneli (berber)</button></div></section>';
    }
    var biz = bizRow();
    var a = analitikFor(biz.id);
    var max = Math.max.apply(null, a.bak);
    var rvRow = a.randevu
      ? '<div class="astat"><b>' + a.haftaRv + '</b><span>randevu talebi</span><small>bu hafta</small></div>'
      : '<div class="astat"><b>' + a.haftaIs + '</b><span>iş emri</span><small>bu hafta</small></div>';
    return '' +
      '<div class="page-h"><div><p class="crumb">' + esc(biz.name) + ' · analitik</p>' +
        '<h1>Haftalık özet</h1></div><span class="count">son 7 gün</span></div>' +
      '<div class="anastats">' +
        '<div class="astat"><b>' + a.haftaBak + '</b><span>sayfa görüntülenme</span><small>+%12 geçen haftaya göre</small></div>' +
        '<div class="astat"><b>' + a.haftaArama + '</b><span>aramada görünme</span><small>“' + esc(biz.kind.toLowerCase()) + '” aramaları</small></div>' +
        rvRow +
        '<div class="astat"><b>' + a.haftaMesaj + '</b><span>gelen mesaj</span><small>ort. yanıt 2 sa</small></div>' +
      '</div>' +

      '<section class="card pad">' +
        '<div class="rv-panel-h"><h3>Günlük görüntülenme</h3>' +
          '<span class="muted">portakal: görüntülenme · yeşil: arama</span></div>' +
        '<div class="anachart">' + a.days.map(function (d, i) {
          var h1 = Math.round((a.bak[i] / max) * 100);
          var h2 = Math.round((a.arama[i] / max) * 100);
          return '<div class="abar"><div class="abar-col">' +
              '<i class="abar-a" style="height:' + h2 + '%"></i>' +
              '<i class="abar-b" style="height:' + h1 + '%"></i>' +
            '</div><span>' + d + '</span></div>';
        }).join('') + '</div>' +
      '</section>' +

      '<div class="grid2">' +
        '<section class="card pad"><h3>Bu hafta ne oldu?</h3><ul class="layers">' +
          '<li><span class="lk">' + icon('check', 13) + '</span><div><b>' + a.haftaBak + ' görüntülenme</b><small>en yoğun gün: Cmt (74)</small></div></li>' +
          '<li><span class="lk">' + icon('search', 13) + '</span><div><b>' + a.haftaArama + ' aramada görünme</b><small>“berber”, “kuaför”, “randevu”</small></div></li>' +
          '<li><span class="lk">' + icon('calendar', 13) + '</span><div><b>' + a.haftaRv + ' randevu</b><small>onaylama oranı %87</small></div></li>' +
          '<li><span class="lk">' + icon('msg', 13) + '</span><div><b>' + a.haftaMesaj + ' mesaj</b><small>ortalama yanıt 2 saat</small></div></li>' +
        '</ul></section>' +
        '<section class="card pad"><h3>Dönüşüm</h3>' +
          '<div class="conversion"><b>%' + Math.round((a.haftaRv || a.haftaIs || 4) / Math.max(1, a.haftaBak) * 100) + '</b>' +
            '<span>görüntüleyenlerin randevu/iş talebine dönüşümü</span></div>' +
          '<p class="muted">Mahalle ortalaması %9. Modül açıkken görünürlük artıyor; sayfa + randevu birlikte ' +
            'kullanıldığında dönüşüm iki katına çıkıyor.</p>' +
        '</section>' +
      '</div>' +
      '<p class="scope-note">' + icon('check', 13) +
        ' Bu sayılar demo verisidir. Gerçek üründe sunucu tarafı olay kaydından gelir; kişisel veri içermez, ' +
        'yalnızca toplu sayımlar gösterilir.</p>';
  }

  function bizNavItems() {
    var subs = [];
    if (modulAktif('randevu') && bizPerm('randevu')) subs.push({ v: 'randevular', l: 'Randevular' });
    if (modulAktif('durum') && bizPerm('durum')) subs.push({ v: 'isler', l: 'İş emirleri' });
    if (modulAktif('sayfa') && bizPerm('sayfa')) subs.push({ v: 'sayfa', l: 'Web sayfası' });
    if (modulAktif('ekip') && bizPerm('personel')) subs.push({ v: 'personel', l: 'Personel' });
    if (modulAktif('ekip') && bizPerm('ilanlar')) subs.push({ v: 'ilanlar', l: 'İş ilanları' });
    if (modulAktif('sira') && bizPerm('sira')) subs.push({ v: 'sira', l: 'Sıra' });
    if (bizPerm('talepler')) subs.push({ v: 'talepler', l: 'Talep panosu' });
    if (bizPerm('paylasim')) subs.push({ v: 'paylasim', l: 'Paylaşım' });
    if (bizPerm('analitik')) subs.push({ v: 'analitik', l: 'Analitik' });
    subs.unshift({ v: 'isletmelerim', l: 'İşletmelerim' });
    subs.push({ v: 'yetkiler', l: 'Yetkiler' });
    return [
      { v: 'isletme', ic: 'store', l: 'İşletme paneli', sub: subs },
      bizPerm('moduller') ? { v: 'moduller', ic: 'layers', l: 'Modüller' } : null
    ].filter(Boolean);
  }

  function shell(view) {
    return '' +
      '<div class="mtop">' + brand() +
        '<div class="mav-r">' +
          '<button class="mav" data-action="search-open" aria-label="Ara">' + icon('search', 19) + '</button>' +
          '<button class="mav" data-action="sheet-open" data-k="menu" aria-label="Menü">' +
            icon('menu', 19) + '</button>' +
          '<button class="mav" data-action="goto" data-view="profile">' + av(me().display, 'sm') + '</button>' +
        '</div></div>' +
      '<div class="shell">' +
        '<aside class="side">' +
          brand() +
          '<div class="bcard">' +
            '<span class="bcard-ic">' + icon('map', 18) + '</span>' +
            '<div><b>' + esc(state.hood.name) + '</b><small>' + esc(state.hood.ilce) + ' · ' +
              num(state.hood.verified) + ' komşu</small></div>' +
          '</div>' +
          '<nav class="nav">' + NAV.map(function (n) {
            if (isKurum() && n.v === 'modullerim') return '';
            return '<button class="' + (view === n.v ? 'on' : '') + '" data-action="goto" data-view="' + n.v + '">' +
              icon(n.ic, 19) + '<span>' + n.l + navBadge(n.v) + '</span></button>';
          }).join('') + '</nav>' +
          '<div class="nav-sep"></div>' +
          '<nav class="nav">' + (isKurum() ? [{ v: 'kurum', ic: 'bank', l: 'Kurum paneli' }] : bizMode() ? bizNavItems() : []).concat(NAV2).map(function (n) {
            var subs = (n.sub || []).filter(function (x) {
              if (state.user && state.user.account === 'İşletme' && (x.v === 'randevu' || x.v === 'durum')) return false;
              return true;
            });
            var isParent = !!(subs.length && subs.filter(function (s) { return s.v === view; }).length);
            var cls = (view === n.v || (n.v === 'gruplar' && view === 'grup')) ? 'on' : isParent ? 'parent-on' : '';
            var closed = !!state.navClosed[n.v];
            var out = '<button class="' + cls + (subs.length ? ' nav-parent' : '') + '" ' +
              (subs.length
                ? 'data-action="nav-toggle" data-k="' + n.v + '" aria-expanded="' + (!closed) + '"'
                : 'data-action="goto" data-view="' + n.v + '"') + '>' +
              icon(n.ic, 19) + '<span>' + n.l + navBadge(n.v) + '</span>' +
              (subs.length ? '<span class="nav-arrow">' + icon('arrow', 14) + '</span>' : '') +
              '</button>';
            if (subs.length && !closed) {
              out += '<div class="nav-sub">' + subs.map(function (s) {
                return '<button class="' + (view === s.v ? 'on' : '') + '" data-action="goto" data-view="' + s.v + '">' +
                  '<span class="dot"></span>' + s.l + '</button>';
              }).join('') + '</div>';
            }
            return out;
          }).join('') + '</nav>' +
          '<button class="ucard" data-action="goto" data-view="profile">' +
            av(me().display) +
            '<span><b>' + esc(me().display) + '</b><small>' + esc(state.hood.name) + ' · doğrulanmış</small></span>' +
          '</button>' +
        '</aside>' +
        '<main class="main">' + roleBar() + bizDavetBanner() + mainFor(view) + '</main>' +
        '<aside class="rail">' + rail() + '</aside>' +
      '</div>' +
      '<nav class="tabbar">' +
        '<button class="' + (view === 'feed' ? 'on' : '') + '" data-action="goto" data-view="feed">' +
          icon('home', 19) + '<span>Akış</span></button>' +
        '<button class="' + (view === 'isletmeler' ? 'on' : '') + '" data-action="goto" data-view="isletmeler">' +
          icon('store', 19) + '<span>İşletmeler</span></button>' +
        '<button class="' + (view === 'esnaf' ? 'on' : '') + '" data-action="goto" data-view="esnaf">' +
          icon('bank', 19) + '<span>Kurumlar</span></button>' +
        (bizMode() || isKurum()
          ? '<button class="' + (view === (isKurum() ? 'kurum' : 'isletme') ? 'on' : '') +
              '" data-action="goto" data-view="' + (isKurum() ? 'kurum' : 'isletme') + '">' +
              icon('layers', 19) + '<span>Panel</span></button>'
          : '<button class="' + (view === 'modullerim' ? 'on' : '') + '" data-action="goto" data-view="modullerim">' +
              icon('layers', 19) + '<span>Modüllerim</span></button>') +
        '<button class="' + (view === 'mesajlar' ? 'on' : '') + '" data-action="goto" data-view="mesajlar">' +
          icon('msg', 19) + '<span>Mesajlar</span>' + navBadge('mesajlar') + '</button>' +
        '<button class="' + (view === 'bildirim' ? 'on' : '') + '" data-action="goto" data-view="bildirim">' +
          icon('bell', 19) + '<span>Bildirimler</span>' + navBadge('bildirim') + '</button>' +
      '</nav>' +
      (state.sheet ? sheet(view, state.sheet) : '') +
      (state.search.open ? searchOverlay() : '') +
      (state.shortcuts.open ? shortcutsOverlay() : '') +
      (state.tour.on ? tourCard() : '') +
      (state.trustOpen ? trustModal() : '') +
      (state.gbForm && state.gbForm.open ? gbSheet() : '');
  }

  function searchResults() {
    var q = (state.search.q || '').trim().toLowerCase();
    if (q.length < 2) {
      return '<p class="search-hint">En az 2 harf yaz: gönderi, etkinlik, işletme, kurum, modül.</p>';
    }
    var out = [];
    function hit(kind, ic, title, sub, view2, emoji) {
      out.push({ kind: kind, ic: ic, title: title, sub: sub, view: view2, emoji: emoji });
    }
    state.posts.forEach(function (p2) {
      if (((p2.text || '') + ' ' + (p2.author || '')).toLowerCase().indexOf(q) > -1) {
        hit('Gönderi', 'home', p2.text.length > 76 ? p2.text.slice(0, 74) + '…' : p2.text,
          p2.author + ' · ' + p2.time, 'feed');
      }
    });
    state.events.forEach(function (e) {
      if (((e.title || '') + ' ' + (e.place || '') + ' ' + (e.host || '')).toLowerCase().indexOf(q) > -1) {
        hit('Etkinlik', 'calendar', e.title, evWhen(e) + ' · ' + e.place, 'etkinlik');
      }
    });
    D.esnaf.concat(D.hizmet).forEach(function (b) {
      if (((b.name || '') + ' ' + (b.kind || '') + ' ' + (b.note || '')).toLowerCase().indexOf(q) > -1) {
        hit('İşletme', 'store', b.name, b.kind + ' · ' + b.addr, 'isletmeler', b.emoji);
      }
    });
    D.kurumlar.forEach(function (k) {
      if (((k.name || '') + ' ' + (k.kind || '')).toLowerCase().indexOf(q) > -1) {
        hit('Kurum', 'bank', k.name, k.kind + ' · ' + k.addr, 'esnaf');
      }
    });
    state.official.forEach(function (o) {
      if (((o.title || '') + ' ' + (o.text || '')).toLowerCase().indexOf(q) > -1) {
        hit('Resmî duyuru', 'shield', o.title, o.inst + ' · ' + o.when, 'resmi');
      }
    });
    D.moduller.forEach(function (m) {
      if (((m.name || '') + ' ' + (m.desc || '')).toLowerCase().indexOf(q) > -1) {
        hit('Modül', 'layers', m.name, '₺' + m.price + '/ay · ' + m.dur, 'moduller', m.emoji);
      }
    });
    state.isIlanlari.filter(function (j) { return j.status === 'açık'; }).forEach(function (j) {
      if (((j.title || '') + ' ' + (j.bizName || '') + ' ' + (j.type || '') + ' ' + (j.note || '')).toLowerCase().indexOf(q) > -1) {
        hit('İş ilanı', 'doc', j.title, j.bizName + ' · ' + j.type, 'ilanlar', j.emoji);
      }
    });
    if (!out.length) return '<p class="search-hint">Sonuç bulunamadı: “' + esc(state.search.q) + '”.</p>';
    return out.slice(0, 14).map(function (r) {
      return '<button class="sr-item" data-action="search-go" data-v="' + r.view + '">' +
          '<span class="sr-ic">' + (r.emoji || icon(r.ic, 15)) + '</span>' +
          '<span class="sr-b"><b>' + esc(r.title) + '</b><small>' + esc(r.sub) + '</small></span>' +
          '<span class="sr-k">' + r.kind + '</span>' +
        '</button>';
    }).join('');
  }

  function searchOverlay() {
    return '<div class="searchwrap" role="dialog" aria-modal="true" aria-label="Arama">' +
      '<div class="search-bd" data-action="search-close"></div>' +
      '<div class="searchpanel">' +
        '<div class="search-in">' + icon('search', 17) +
          '<input id="searchbox" class="inp" data-bind="search-q" placeholder="Gönderi, etkinlik, işletme, kurum, modül ara…" value="' + esc(state.search.q) + '" autocomplete="off" aria-label="Arama">' +
          '<kbd>Esc</kbd></div>' +
        '<div class="search-res" id="searchres">' + searchResults() + '</div>' +
        '<p class="search-foot">' + icon('check', 12) + ' Siyasi içerik ve kişisel veri aramada çıkmaz · <kbd>↵</kbd> ilk sonucu açar</p>' +
      '</div></div>';
  }

  var TOURS = {
    sakin: [
      ['Akış', 'Mahalle akışında komşu gönderileri, kurum duyuruları ve etkinlikler tek yerde. Filtreleyerek yalnızca ilgilendiğini gör.', '.nav [data-view="feed"], .tabbar [data-view="feed"]'],
      ['Kapsam', 'Mahallem, komşu mahalle, ilçe ve il arasında geçiş yap. Uzaklaştıkça yalnızca herkese açık yayınlar görünür.', '.scope'],
      ['Modüllerim', 'İşletmelerin modüllerini kendi sayfana ekle: randevu widget’ı ve iş durumu widget’ı burada çalışır.', '.nav [data-view="modullerim"], .tabbar [data-view="modullerim"]'],
      ['Personel modülleri', 'Bir işletmenin personeliysen vardiya, görev ve izin modülleri Modüllerim’de görünür.', '.perstaff, .mymods'],
      ['Kullanıcı numaran', 'Profilindeki kullanıcı numarası personel eşleştirmesinde kullanılır; şehir dışında olsan da işletme seni bulur.', '.nav [data-view="profile"], .mav[data-view="profile"]']
    ],
    isletme: [
      ['İşletme paneli', 'Modüller, promosyon ve işletme bilgileri tek sayfada. Randevu, iş emri ve personel modüllerini buradan aç.', '.nav [data-view="isletme"], .tabbar [data-view="isletme"]'],
      ['Randevular', 'Gelen randevuları onayla, iptal et; kapıdaki müşteriyi walk-in olarak ekle.', '.nav [data-view="randevular"]'],
      ['Personel', 'Kullanıcı numarasıyla personel ekle, modül ata, görev ver. Personel şehir dışında olabilir.', '.nav [data-view="personel"]'],
      ['Web sayfası', 'Tek sayfa vitrinini düzenle; randevu/durum modülü sayfanın içinde çalışır.', '.nav [data-view="sayfa"]']
    ],
    vardiya: [
      ['Ekip grubu', 'Restoran ekibiyle iletişim ekip grubunda: vardiya, görev, izin/mesai ve duyurular. Müşteriye kapalıdır.', '[data-action="grup-open"]', 'isletme'],
      ['Vardiya sekmesi', 'Ekip grubundaki Vardiya sekmesi haftalık planı açar. Yönetici personel, gün, saat ve görev girer.', '.gtabs [data-t="vardiya"]', 'biz-vardiya'],
      ['Haftalık plan', 'Pzt–Paz günlerine göre vardiya listesi. Personel seç, saat ve görevi yaz; yönetici satırı silebilir.', '.shifts', 'biz-vardiya'],
      ['Modül yönetimi', 'Gruba modül ekle/çıkar: vardiya, görev, izin/mesai, duyuru, anket, kasa, fotoğraf… Sekme anında değişir.', '[data-action="grup-mod"]', 'biz-ozet'],
      ['Personel görünümü', 'Aynı grubu personel olarak aç. Kendi vardiyası “Benim” etiketiyle vurgulanır; yönetici formu görünmez.', '.shift-row.mine', 'staff-vardiya'],
      ['Görev ve izin', 'Personel görevleri tamamlar; izin/mesai talebi açar, yönetici onaylar. Hepsi grup içinde kalır.', '.gtabs [data-t="gorev"]', 'staff-gorev']
    ],
    kurum: [
      ['Resmî kanal', 'Yalnızca doğrulanmış kurumlar duyuru yayınlar; yorum ve beğeni yoktur.', '.nav [data-view="resmi"]'],
      ['Duyuru yayınla', 'Kategoriler sabit: yol/trafik, kayıp kişi, dolandırıcılık. Acil duyuru en üste sabitlenir.', '.nav [data-view="kurum"], .nav [data-view="resmi"]'],
      ['Etkinlik', 'Kurum etkinliği aç; mahalle ve ilçe akışında görünür.', '.nav [data-view="etkinlik"]']
    ]
  };

  function tourSteps(role) { return TOURS[role] || TOURS.sakin; }
  function tourSetUserBiz(id) {
    var b = find(D.esnaf, id) || find(D.hizmet, id);
    if (!b) return;
    state.user = { email: 'info@' + b.id + '.example', display: b.name, account: 'İşletme', since: b.since, bizId: b.id };
    state.demoRole = 'isletme';
  }
  function tourNavTo(nav) {
    if (!nav) return;
    var biz = find(D.esnaf, 'e21');
    var g = (state.gruplar || []).filter(function (x) { return x.bizId === 'e21'; })[0];
    if (nav === 'isletme') {
      tourSetUserBiz('e21');
      state.view = 'isletme';
    } else if (nav.indexOf('biz-') === 0) {
      tourSetUserBiz('e21');
      state.view = 'grup';
      if (g) state.grupId = g.id;
      state.grupTab = nav.slice(4);
    } else if (nav.indexOf('staff-') === 0) {
      state.user = clone(DEMO_ACCOUNTS.personel);
      state.demoRole = 'personel';
      state.view = 'grup';
      if (g) state.grupId = g.id;
      state.grupTab = nav.slice(6);
    }
  }

  function tourCard() {
    var steps = tourSteps(state.tour.role);
    var i = Math.min(state.tour.step, steps.length - 1);
    var st = steps[i];
    return '<div class="tourwrap" id="tour" role="dialog" aria-label="Rehberli tur">' +
        '<div class="tourcard">' +
          '<div class="tour-top"><span class="tour-n">' + (i + 1) + ' / ' + steps.length + '</span>' +
            '<button class="tour-x" data-action="tour-close" aria-label="Turu kapat">' + icon('x', 15) + '</button></div>' +
          '<b class="tour-t">' + esc(st[0]) + '</b>' +
          '<p class="tour-d">' + esc(st[1]) + '</p>' +
          '<div class="tour-nav">' +
            '<button class="btn btn-ghost btn-sm" data-action="tour-prev"' + (i === 0 ? ' disabled' : '') + '>Geri</button>' +
            '<button class="btn btn-primary btn-sm" data-action="tour-next">' + (i === steps.length - 1 ? 'Bitir' : 'İleri') + '</button>' +
          '</div>' +
        '</div></div>';
  }

  function applyTour() {
    Array.prototype.forEach.call(document.querySelectorAll('.tour-hit'), function (x) {
      x.classList.remove('tour-hit');
    });
    if (!state.tour.on) return;
    var steps = tourSteps(state.tour.role);
    var st = steps[Math.min(state.tour.step, steps.length - 1)];
    if (!st) return;
    var el = null;
    st[2].split(',').forEach(function (sel) {
      if (el) return;
      try { el = document.querySelector(sel.trim()); } catch (e) {}
    });
    if (el) el.classList.add('tour-hit');
    if (state.tour.scroll) {
      state.tour.scroll = false;
      if (el) { try { el.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (e) { el.scrollIntoView(); } }
    }
  }

  function shortcutsOverlay() {
    var rows = [
      ['⌘K / Ctrl+K', 'Aramayı aç'],
      ['/', 'Aramayı aç'],
      ['A', 'Akış sayfası'],
      ['O', 'Modüllerim / panel'],
      ['P', 'Profil · kullanıcı numarası'],
      ['N', 'Yeni gönderi (akışta)'],
      ['?', 'Bu kutuyu aç / kapat'],
      ['Esc', 'Katmanı kapat']
    ];
    return '<div class="searchwrap" role="dialog" aria-modal="true" aria-label="Klavye kısayolları">' +
      '<div class="search-bd" data-action="shortcuts-close"></div>' +
      '<div class="searchpanel short">' +
        '<div class="search-in"><b class="sc-title">Klavye kısayolları</b>' +
          '<button class="tour-x" data-action="shortcuts-close" aria-label="Kapat">' + icon('x', 15) + '</button></div>' +
        rows.map(function (r) {
          return '<div class="sc-row"><kbd>' + r[0] + '</kbd><span>' + r[1] + '</span></div>';
        }).join('') +
        '<p class="search-foot">' + icon('check', 12) + ' Kısayollar yazı alanlarında çalışmaz.</p>' +
      '</div></div>';
  }

  function openSearch() {
    state.search.open = true;
    state.search.q = '';
    render();
    setTimeout(function () {
      var box = document.getElementById('searchbox');
      if (box) box.focus();
    }, 30);
  }

  var SHEET_MENU_EXTRA = [{ v: 'gruplar', ic: 'users', l: 'Gruplar' }];

  var SHEET_BIZ = [
    { v: 'isletmeler', ic: 'store', l: 'Tüm işletmeler' },
    { v: 'acil', ic: 'alert', l: '7/24 Acil hizmetler' },
    { v: 'eczane', ic: 'pill', l: 'Nöbetçi eczane' },
    { v: 'taksi', ic: 'car', l: 'Taksi durağı' },
    { v: 'ilanlar', ic: 'doc', l: 'İş ilanları' },
    { v: 'talepler', ic: 'hand', l: 'Talep panosu' }
  ];

  function sheet(view, kind) {
    function sec(title, items) {
      return '<p class="sheet-t">' + title + '</p>' + items.map(function (it) {
        return '<button class="sheet-item' + (view === it.v ? ' on' : '') + '" data-action="goto" data-view="' + it.v + '">' +
          icon(it.ic, 17) + '<span>' + it.l + '</span></button>';
      }).join('');
    }
    var biz = kind === 'isletmeler';
    return '<div class="sheetwrap">' +
      '<div class="sheet-bd" data-action="sheet-close"></div>' +
      '<div class="sheet" role="dialog" aria-modal="true" aria-label="' + (biz ? 'İşletmeler' : 'Menü') + '">' +
        '<div class="sheet-h"><b>' + (biz ? 'İşletmeler' : 'Menü') + '</b>' +
          '<button class="sheet-x" data-action="sheet-close" aria-label="Kapat">' + icon('x', 18) + '</button></div>' +
        (biz
          ? sec('İşletmeler', SHEET_BIZ)
          : sec('Sekmeler', [
              { v: 'etkinlik', ic: 'calendar', l: 'Etkinlikler' },
              { v: 'modullerim', ic: 'layers', l: 'Modüllerim' },
    { v: 'mesajlar', ic: 'msg', l: 'Mesajlar' },
              { v: 'bildirim', ic: 'bell', l: 'Bildirimler' }
            ]) +
            sec('Kurumlar & mahalle', [
              { v: 'esnaf', ic: 'bank', l: 'Kurumlar' },
              { v: 'hood', ic: 'map', l: 'Mahalle' },
              { v: 'gruplar', ic: 'users', l: 'Gruplar' }
            ]) +
            sec('İşletmeler', SHEET_BIZ) +
            (bizMode()
              ? sec('İşletme yönetimi', [{ v: 'isletme', ic: 'store', l: 'Panel' }, { v: 'isletmelerim', ic: 'store', l: 'İşletmelerim' }, { v: 'yetkiler', ic: 'lock', l: 'Yetkiler' }, { v: 'moduller', ic: 'layers', l: 'Modüller' }]
                .concat(modulAktif('randevu') && bizPerm('randevu') ? [{ v: 'randevular', ic: 'calendar', l: 'Randevular' }] : [])
                .concat(modulAktif('durum') && bizPerm('durum') ? [{ v: 'isler', ic: 'tool', l: 'İş emirleri' }] : [])
                .concat(modulAktif('sayfa') && bizPerm('sayfa') ? [{ v: 'sayfa', ic: 'doc', l: 'Web sayfası' }] : []))
              : '') +
            sec('Hesap', [
              { v: 'profile', ic: 'users', l: 'Profil' }
            ])) +
      '</div></div>';
  }

  function mainFor(view) {
    switch (view) {
      case 'resmi': return viewResmi();
      case 'randevu': return viewRandevu();
      case 'randevular': return viewRandevular();
      case 'personel': return viewPersonel();
      case 'ilanlar': return viewIlanlar();
      case 'sira': return viewSira();
      case 'talepler': return viewTalepler();
      case 'paylasim': return viewPaylasim();
      case 'gruplar': return viewGruplar();
      case 'grup': return viewGrup();
      case 'analitik': return viewAnalitik();
      case 'kvkk': return viewLegal('kvkk');
      case 'gizlilik': return viewLegal('gizlilik');
      case 'kullanim': return viewLegal('kullanim');
      case 'modullerim': return viewSakinModuller();
      case 'isler': return viewIsler();
      case 'moduller': return viewModuller();
      case 'sayfa': return viewSayfa();
      case 'durum': return viewDurum();
      case 'bildirim': return viewBildirim();
      case 'mesajlar': return viewMesajlar();
      case 'eczane': return viewEczane();
      case 'taksi': return viewTaksi();
      case 'acil': return viewAcil();
      case 'kayip': return viewKayip();
      case 'etkinlik': return viewEtkinlik();
      case 'aile': return viewEtkinlik();
      case 'esnaf': return viewEsnaf();
      case 'hood': return viewHood();
      case 'isletmeler': return viewIsletmeler();
      case 'admin': return viewAdmin();
      case 'kurum': return isKurum() ? viewKurum() : viewFeed();
      case 'isletme': return bizMode() ? viewIsletme() : viewFeed();
    case 'isletmelerim': return viewIsletmelerim();
    case 'yetkiler': return bizMode() ? viewYetkiler() : viewFeed();
      case 'profile': return viewProfile();
      case 'feed': return viewFeed();
      default: return viewFeed();
    }
  }

  function rail() {
    var h = state.hood;
    var pct = Math.round((h.reached / h.households) * 100);
    return '' +
      '<button class="findbtn" data-action="search-open" aria-label="Ara (Ctrl+K)">' +
        icon('search', 16) + '<span>Ara</span><kbd>⌘K</kbd></button>' +
      '<div class="card rcard">' +
        '<div class="rcard-h"><span>Mahalle yoğunluğu</span><b>%' + pct + '</b></div>' +
        '<div class="bar"><i style="width:' + pct + '%"></i></div>' +
        '<p>' + num(h.households) + ' hanenin ' + num(h.reached) + '’inde en az bir kişi doğrulandı. ' +
          'Toplam ' + num(h.verified) + ' komşu.</p>' +
      '</div>' +
      '<div class="card rcard">' +
        '<div class="rcard-t">' + icon('wa', 16) + 'Davet linki</div>' +
        '<p>WhatsApp’tan gönderdiğin komşu linke dokununca mahalleye katılır. Kod yazmaya gerek yok.</p>' +
        '<a class="btn btn-wa btn-sm" href="' + waInvite() + '" target="_blank" rel="noopener noreferrer">' +
          icon('wa', 15) + 'WhatsApp’tan davet et</a>' +
        '<button class="btn btn-ghost btn-sm" data-action="invite">' + icon('share', 15) + 'Linki kopyala</button>' +
        '<div class="invlink">' + esc(davetLink()) + '</div>' +
      '</div>' +
      '<div class="card rcard">' +
        '<div class="rcard-t">' + icon('lock', 16) + 'Kayıtta ne var?</div>' +
        '<p>İki bilgi: <b>e-posta</b> ve <b>mahalle</b>. Telefon, adres, daire, konum, fotoğraf istenmez. ' +
          'Komşu listesi tutulmaz.</p>' +
        '<button class="btn btn-ghost btn-sm" data-action="goto" data-view="hood">Gizlilik detayları</button>' +
      '</div>';
  }

  /* ------------------------------------------------------------------ */
  /* akış                                                                */
  /* ------------------------------------------------------------------ */
  function viewFeed() {
    var wide = state.scope === 'ilce' || state.scope === 'il';
    var all = (state.scope === 'ikinci'
      ? secondHoodPosts()
      : state.posts.filter(function (p) {
          return !p.hidden && p.scope === state.scope && (state.filter === 'hepsi' || p.cat === state.filter);
        }));
    all = all.slice().sort(function (a, b) { return feedRank(b) - feedRank(a); });
    var arsivCount = all.filter(function (p) { return !!p.closed; }).length;
    var list = all.filter(function (p) { return state.feedArsiv ? !!p.closed : !p.closed; });
    var filters = ['hepsi'].concat(Object.keys(CATS).filter(function (k) { return k !== 'reklam'; }));
    function scopeBtn(s, title, sub) {
      return '<button class="scope-b ' + (state.scope === s ? 'on' : '') +
        '" data-action="scope" data-s="' + s + '"><b>' + title + '</b><small>' + sub + '</small></button>';
    }
    return '' +
      '<div class="page-h">' +
        '<div><p class="crumb">' + esc(state.hood.name) + ' · ' + esc(state.hood.ilce) + '</p>' +
        '<h1>' + (wide ? esc(state.scope === 'ilce' ? state.hood.ilce : state.hood.il) + ' akışı' : 'Mahalle akışı') + '</h1></div>' +
        (wide ? '' : '<button class="btn btn-primary btn-sm" data-action="post-open">' + icon('plus', 17) + 'Gönderi</button>') +
      '</div>' +
      '<div class="feedrow">' +
        '<button class="evbanner" data-action="goto" data-view="etkinlik">' +
          '<span class="ob-ic ev">' + icon('calendar', 16) + '</span>' +
          '<span class="ob-b"><b>Etkinlikler</b><small>' + (state.events.length
            ? state.events.length + ' etkinlik · mahalle, ilçe, il'
            : 'Henüz etkinlik yok') + '</small></span>' +
          icon('arrow', 16) + '</button>' +
        '<button class="offbanner" data-action="goto" data-view="resmi">' +
          '<span class="ob-ic">' + icon('shield', 16) + '</span>' +
          '<span class="ob-b"><b>Resmî kanal</b><small>' + (state.official.length
            ? state.official.length + ' duyuru · belediye, emniyet, itfaiye, AFAD'
            : 'Henüz duyuru yok') + '</small></span>' +
          icon('arrow', 16) + '</button>' +
      '</div>' +
      '<div class="scope">' +
        scopeBtn('mahalle', 'Mahallem', esc(state.hood.name) + ' · ' + num(state.hood.verified)) +
        scopeBtn('komsu', 'Komşu mahalle', neighborsFor(state.hood).length + ' mahalle') +
        scopeBtn('ilce', esc(state.hood.ilce), 'etkinlik + duyuru') +
        scopeBtn('il', esc(state.hood.il), 'etkinlik + duyuru') +
        (state.secondHood
          ? scopeBtn('ikinci', esc(state.secondHood.name), 'sınırlı yetki')
          : '') +
      '</div>' +
      (wide
        ? wideArea(state.scope)
        : '<div class="filters">' + filters.map(function (f) {
            return '<button class="chip ' + (state.filter === f ? 'on' : '') + '" data-action="filter" data-f="' + f + '">' +
              (f === 'hepsi' ? 'Hepsi' : CATS[f].label) + '</button>';
          }).join('') + '</div>' +
          (state.scope === 'ikinci' ? secondHoodBanner() : (!canWrite() ? verifyBlock() : (state.composer.open ? composer() : ''))) +
      (state.report.open ? reportSheet() : '') +
          (arsivCount
            ? '<button class="off-arch-toggle" data-action="feed-arsiv">' + icon('clock', 14) +
                ' Arşiv · ' + arsivCount + ' kapanmış gönderi ' + (state.feedArsiv ? '▲' : '▼') + '</button>'
            : '') +
          '<div class="feed">' +
            (list.length ? list.map(postCard).join('') : emptyState('Bu filtrede gönderi yok', 'Başka bir tür seç ya da ilk gönderiyi sen paylaş.')) +
          '</div>' +
          (state.scope === 'ikinci'
            ? '<p class="scope-note">' + icon('lock', 13) +
              ' İkinci mahalle sınırlı yetki: yalnızca herkese açık yayınlar (kayıp, etkinlik, duyuru) okunur. ' +
              'Gönderi, yorum ve etkinlik katılımı kapalı.</p>'
            : '') +
          (state.scope === 'komsu'
            ? '<p class="scope-note">' + icon('lock', 13) +
              ' Komşu mahallelerde yalnızca herkese açık yayınlar görünür: kayıp, etkinlik ve duyuru. ' +
              'Sohbet ve komşu listeleri mahalle dışına açılmaz.</p>'
            : ''));
  }

  function wideArea(scope) {
    var label = scope === 'ilce' ? state.hood.ilce : state.hood.il;
    var tab = state.wideTab || 'etkinlik';
    var evs = state.events.filter(function (e) { return e.area === scope; });
    var offs = state.official.filter(function (o) { return o.area === scope; })
      .slice().sort(function (a, b) { return (b.urgent ? 1 : 0) - (a.urgent ? 1 : 0); });
    var bizCount = evs.filter(function (e) { return e.hostType === 'isletme'; }).length;
    return '<div class="widenote">' + icon('lock', 16) +
        '<div><b>' + esc(label) + ' görünümü</b><span>Yalnızca etkinlikler ve doğrulanmış kurum duyuruları görünür. ' +
        'İlçe ve il genelindeki komşu paylaşımları açılmaz.</span></div></div>' +
      '<div class="comp-tabs wtabs">' +
        '<button class="comp-tab' + (tab === 'etkinlik' ? ' on' : '') +
          '" data-action="wide-tab" data-t="etkinlik">' + icon('calendar', 14) +
          'Etkinlikler <i>' + evs.length + '</i></button>' +
        '<button class="comp-tab' + (tab === 'kurum' ? ' on' : '') +
          '" data-action="wide-tab" data-t="kurum">' + icon('shield', 14) +
          'Kurum paylaşımları <i>' + offs.length + '</i></button>' +
      '</div>' +
      (tab === 'kurum'
        ? '<div class="offs">' + (offs.length ? offs.map(officialCard).join('')
            : emptyState('Bu alanda duyuru yok', 'Kurum duyuruları burada listelenir.')) + '</div>'
        : '<p class="scope-note" style="margin-top:0">' + icon('store', 13) +
            ' Komşu etkinliklerinin yanında <b>işletme etkinlikleri</b>' +
            (bizCount ? ' (' + bizCount + ' işletme)' : '') + ' de listelenir. Kurum duyuruları ayrı sekmede.</p>' +
          '<div class="events">' + (evs.length ? evs.map(eventCard).join('')
            : emptyState('Bu alanda etkinlik yok', 'İlçe ve il geneli etkinlikler burada listelenir.')) + '</div>');
  }

  function evFields(p, f, withCap) {
    return '<div class="ev-grid">' +
        '<label class="ev-f ev-f-wide"><span>Başlık</span>' +
          '<input class="inp" data-bind="' + p + 'title" maxlength="70" placeholder="Örn. Moda Parkı çocuk buluşması" value="' +
            esc(f.title) + '"></label>' +
        '<label class="ev-f"><span>Tarih</span>' +
          '<input class="inp" type="date" data-bind="' + p + 'date" value="' + esc(f.date) + '"></label>' +
        '<label class="ev-f"><span>Saat</span>' +
          '<input class="inp" type="time" data-bind="' + p + 'time" value="' + esc(f.time) + '"></label>' +
        '<label class="ev-f ev-f-wide"><span>Konum <small>mahalle içi buluşma noktası</small></span>' +
          '<input class="inp" data-bind="' + p + 'place" maxlength="60" placeholder="Örn. Moda Parkı, havuz yanı" value="' +
            esc(f.place) + '"></label>' +
        '<label class="ev-f ev-f-wide"><span>Açıklama</span>' +
          '<textarea class="inp" rows="3" data-bind="' + p + 'note" maxlength="280" ' +
            'placeholder="Ne yapılacak, ne getirilsin, kimler katılabilir…">' + esc(f.note) + '</textarea></label>' +
        (withCap ? '<label class="ev-f"><span>Kontenjan <small>boş bırakılabilir</small></span>' +
          '<input class="inp" type="number" min="0" data-bind="' + p + 'cap" placeholder="Örn. 200" value="' +
            esc(f.cap) + '"></label>' : '') +
      '</div>' +
      '<div class="comp-rows"><div class="comp-label">Kimler için</div>' +
        '<div class="comp-cats">' + ['Herkes', 'Çocuklu aileler', 'Gençler', 'Emekliler'].map(function (w) {
          return '<button class="chip sm ' + (f.who === w ? 'on' : '') +
            '" data-action="ev-who" data-f="' + (p === 'oev-' ? 'oev' : 'ev') + '" data-w="' + w + '">' + w + '</button>';
        }).join('') + '</div></div>';
  }

  function canWrite() {
    var u = me();
    if (!u) return false;
    if (u.account !== 'sakin') return true;
    return u.verified !== false;
  }
  function verifyBlock() {
    return '<section class="card verifylock">' +
        '<span class="vl-ic">' + icon('lock', 19) + '</span>' +
        '<div><b>Doğrulanmamış hesap</b>' +
          '<p>Akışa gönderi yazmak ve yorum yapmak için mahalle doğrulaması gerekir. Doğrulama ' +
            'e-posta + mahalle ile yapılır; telefon, adres veya kimlik istenmez.</p></div>' +
        '<button class="btn btn-primary btn-sm" data-action="verify-complete">Doğrulamayı tamamla (demo)</button>' +
      '</section>';
  }

  function composer() {
    var m = state.composer.mode || 'gonderi';
    return '' +
      '<div class="card composer">' +
        '<div class="comp-top">' + av(me().display) +
          '<div><b>' + (m === 'etkinlik' ? 'Yeni etkinlik' : 'Yeni gönderi') + '</b>' +
          '<small>Sadece ' + esc(state.hood.name) + ' sakinleri görecek</small></div></div>' +
        '<div class="comp-tabs">' +
          '<button class="comp-tab' + (m === 'gonderi' ? ' on' : '') +
            '" data-action="comp-mode" data-m="gonderi">' + icon('msg', 14) + 'Gönderi</button>' +
          '<button class="comp-tab' + (m === 'etkinlik' ? ' on' : '') +
            '" data-action="comp-mode" data-m="etkinlik">' + icon('calendar', 14) + 'Etkinlik</button>' +
        '</div>' +
        (m === 'etkinlik'
          ? evFields('ev-', state.evForm, false)
          : '<textarea data-bind="composer" rows="3" placeholder="Mahalleye bir şey söyle…">' +
              esc(state.composer.text) + '</textarea>' +
            '<div class="comp-rows"><div class="comp-label">Tür</div>' +
              '<div class="comp-cats">' + Object.keys(CATS).filter(function (k) { return k !== 'reklam'; }).map(function (k) {
                return '<button class="chip sm ' + (state.composer.cat === k ? 'on' : '') +
                  '" data-action="comp-cat" data-c="' + k + '">' + CATS[k].label + '</button>';
              }).join('') + '</div></div>') +
        '<p class="comp-note">' + icon('ban', 13) +
          (m === 'etkinlik'
            ? ' Adres ve telefon istenmez; fotoğraf yüklenemez. Siyasi içerik yasaktır.'
            : ' Siyasi parti, aday ve ideoloji içerikli paylaşım yasaktır. Fotoğraf yüklenemez.') + '</p>' +
        '<div class="comp-f">' +
          '<button class="btn btn-ghost btn-sm" data-action="post-cancel">Vazgeç</button>' +
          '<button class="btn btn-primary btn-sm" data-action="post-send">' +
            (m === 'etkinlik' ? 'Etkinliği yayınla' : 'Paylaş') + '</button>' +
        '</div>' +
      '</div>';
  }

  function postCard(p) {
    var cat = CATS[p.cat] || CATS.duyuru;
    var open = !!state.comments[p.id];
    var closed = !!p.closed;
    var closeLbl = p.cat === 'kayip' ? 'Bulundu' : 'Çözüldü';
    return '' +
      '<article class="card post' + (closed ? ' closed' : '') + '" data-id="' + p.id + '">' +
        '<div class="post-h">' + av(p.author) +
          '<div class="post-who">' +
            '<div class="post-name">' + esc(p.author) + accountTag(p.account) + vbadge(p.account) +
              (p.account === 'İşletme' && bizByName(p.author) && bizCert(bizByName(p.author)).ok
                ? '<span class="dostu">🏅 Mahalle Dostu</span>' : '') +
              (p.sponsored ? '<span class="sp">Reklam</span>' : '') + '</div>' +
            '<div class="post-sub">' + (p.scope === 'komsu' ? '<span class="komsu">' + esc(p.hood) + '</span> · ' : '') +
              esc(p.time) +
              (trustKeyForPost(p) ? ' · ' + trustChips(trustKeyForPost(p), 2) +
                trustGiveBtn(trustKeyForPost(p), p.author) : '') + '</div>' +
          '</div>' +
          (closed ? tag(closeLbl + ' · arşiv', '#2F7D5D', '#E8F2EC') : tag(cat.label, cat.c, cat.s)) +
        '</div>' +
        '<p class="post-text">' + esc(p.text) + '</p>' +
        (p.event ? '<div class="post-ev">' +
          '<span>' + icon('calendar', 14) + esc(p.event.when) + '</span>' +
          '<span>' + icon('pin', 14) + esc(p.event.place) + '</span>' +
        '</div>' : '') +
        '<div class="post-f">' +
          '<button class="act ' + (p.liked ? 'on' : '') + '" data-action="like" data-id="' + p.id + '">' +
            icon('heart', 17) + '<span>' + p.likes + '</span></button>' +
          '<button class="act help ' + (p.helped ? 'on' : '') + '" data-action="help" data-id="' + p.id + '">' +
            icon('hand', 17) + (p.helps > 0
              ? '<em>Ben de varım</em><span>' + p.helps + '</span>'
              : '<span>0</span>') + '</button>' +
          '<button class="act" data-action="comments" data-id="' + p.id + '">' +
            icon('msg', 17) + '<span>' + p.comments.length + '</span></button>' +
          ((!closed && (p.author === me().display || p.mine) && (p.cat === 'yardim' || p.cat === 'kayip'))
            ? '<button class="act close" data-action="post-close" data-id="' + p.id + '" title="' +
              closeLbl + ' olarak kapat">' + icon('check', 15) + '</button>' : '') +
          '<button class="act rep" data-action="report-open" data-id="' + p.id + '" title="Şikayet et">' +
            icon('ban', 16) + '</button>' +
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
            '<div><b>' + esc(c.author) + '</b> <span class="vmini" title="Doğrulanmış sakin">' +
            icon('check', 10) + '</span> ' + esc(c.text) + '</div></div>';
        }).join('') +
        '<div class="cm-add">' +
          '<input class="inp" data-bind="draft" data-id="' + p.id + '" placeholder="Yorum yaz…" value="' +
            esc(state.drafts[p.id] || '') + '">' +
          '<button class="btn btn-primary btn-sm" data-action="comment-send" data-id="' + p.id + '">Gönder</button>' +
        '</div>' +
      '</div>';
  }

  /* ------------------------------------------------------------------ */
  /* kayıp                                                               */
  /* ------------------------------------------------------------------ */
  function viewKayip() {
    var active = state.lost.filter(function (l) { return l.status === 'kayip'; });
    var found = state.lost.filter(function (l) { return l.status === 'bulundu'; });
    return '' +
      '<div class="page-h"><div><p class="crumb">' + esc(state.hood.name) + ' + ' +
        neighborsFor(state.hood).length + ' komşu mahalle</p><h1>Kayıp ilanları</h1></div>' +
        '<button class="btn btn-primary btn-sm" data-action="lost-new">' + icon('plus', 17) + 'İlan ver</button></div>' +
      '<p class="lead-p">İlanlar komşu mahallelere otomatik yayılır; kayıp evcil hayvan sınır tanımaz. ' +
        'Gören komşu tek dokunuşla haber verir.</p>' +
      '<div class="losts">' + (active.length ? active.map(lostCard).join('')
        : emptyState('Henüz kayıp ilanı yok', 'Mahallende kaybolan bir evcil hayvan varsa ilk ilanı sen ver.')) + '</div>' +
      (found.length ? '<h2 class="sec-h">Bulundu · arşiv</h2><p class="muted">Bulunan ilanlar arşivde tutulur; ' +
        'otomatik olarak akıştan kaldırılır.</p><div class="losts">' + found.map(lostCard).join('') + '</div>' : '');
  }

  function lostCard(l) {
    var isFound = l.status === 'bulundu';
    return '' +
      '<article class="card lost ' + (isFound ? 'found' : '') + '">' +
        '<div class="lost-av">' + l.emoji + '</div>' +
        '<div class="lost-b">' +
          '<div class="lost-h"><b>' + esc(l.name) + '</b><span class="kind">' + esc(l.kind) + '</span>' +
            (l.hood !== state.hood.name ? '<span class="komsu">' + esc(l.hood) + '</span>' : '') +
            (isFound ? '<span class="foundtag">Bulundu</span>' : '') + '</div>' +
          '<p>' + esc(l.desc) + '</p>' +
          '<small class="lost-meta">' + icon('pin', 12) + esc(l.place) + ' · ' + esc(l.when) + '</small>' +
          '<div class="lost-f">' +
            '<span class="sight">' + icon('eye', 14) + l.sightings + ' komşu gördü</span>' +
            (isFound ? '<span class="muted">Kayıt arşivde · ilan sahibi kapattı</span>' :
              '<button class="btn btn-ghost btn-sm" data-action="sighting" data-id="' + l.id + '">Gördüm</button>' +
              '<button class="btn btn-ghost btn-sm" data-action="lost-found" data-id="' + l.id + '">' +
                icon('check', 14) + 'Bulundu</button>' +
              '<button class="btn btn-primary btn-sm" data-action="msg-lost" data-id="' + l.id + '">' +
                icon('msg', 15) + 'Mesaj</button>') +
          '</div>' +
        '</div>' +
      '</article>';
  }

  /* ------------------------------------------------------------------ */
  /* etkinlikler                                                         */
  /* ------------------------------------------------------------------ */
  var AYLAR = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
  var GUNLER = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'];

  function evDefaults(f) {
    if (!f.date) {
      var t = new Date(Date.now() + 86400000);
      f.date = t.getFullYear() + '-' + String(t.getMonth() + 1).padStart(2, '0') + '-' +
        String(t.getDate()).padStart(2, '0');
    }
    if (!f.time) f.time = '11:00';
    return f;
  }

  function evWhen(e) {
    if (!e.date) return e.when || '';
    var d = new Date(e.date + 'T12:00:00');
    if (isNaN(d.getTime())) return e.when || '';
    return d.getDate() + ' ' + AYLAR[d.getMonth()] + ' · ' + GUNLER[d.getDay()] +
      (e.time ? ' · ' + e.time : '');
  }

  function viewEtkinlik() {
    return '' +
      '<div class="page-h"><div><p class="crumb">' + esc(state.hood.name) + ' · ' +
        state.events.length + ' etkinlik</p><h1>Etkinlikler</h1></div>' +
        '<button class="btn btn-primary btn-sm" data-action="ev-open">' + icon('plus', 17) +
          'Etkinlik ekle</button></div>' +
      '<p class="lead-p">Mahalle içinde buluşma: tarih, saat ve yer açık yazılır. ' +
        'Adres değil, herkesin bulabileceği bir nokta (park, meydan, dükkân önü).</p>' +
      (state.evForm.open ? evComposer() : '') +
      '<div class="events">' + (state.events.length ? state.events.map(eventCard).join('')
        : emptyState('Henüz etkinlik yok', 'Mahallede bir buluşma düzenleyen ilk komşu sen ol.')) + '</div>' +
      '<p class="scope-note">' + icon('store', 13) +
        ' Belediye ve işletme hesapları da etkinlik oluşturabilir; her etkinlikte düzenleyen açıkça yazar. ' +
        'Etkinlikte fotoğraf çekilmez, katılım listesi yayınlanmaz.</p>';
  }

  function eventCard(e) {
    var full = e.cap && e.joined >= e.cap;
    var pct = e.cap ? Math.round((e.joined / e.cap) * 100) : 0;
    var hostTag = e.hostType === 'belediye' ? tag('Belediye', '#3F6BA8', '#E9EFF9')
      : e.hostType === 'isletme' ? tag('İşletme', '#8A5A2B', '#F7EEE1')
        : e.hostType === 'afad' ? tag('AFAD', '#B03A2E', '#FBEAE7')
          : e.hostType === 'kurum' ? tag('Kurum', '#2F5E8C', '#E4ECF8')
            : e.mine ? tag('Senin etkinliğin', '#16694C', '#E7F1EA') : '';
    var areaTag = e.area === 'il' ? tag(esc(state.hood.il), '#6B5B95', '#F0ECF8')
      : e.area === 'ilce' ? tag(esc(state.hood.ilce), '#3F6BA8', '#E9EFF9') : '';
    return '' +
      '<article class="card ev">' +
        '<div class="ev-h"><b>' + esc(e.title) + '</b>' + areaTag +
          (e.age ? tag(e.age, '#6B5B95', '#F0ECF8') : '') + '</div>' +
        '<div class="ev-meta"><span>' + icon('calendar', 13) + esc(evWhen(e)) + '</span>' +
          '<span>' + icon('pin', 13) + esc(e.place) + '</span></div>' +
        (e.note ? '<p>' + esc(e.note) + '</p>' : '') +
        '<div class="ev-host">' + av(e.host, 'xs') + '<span>' + esc(e.host) + '</span>' + hostTag + '</div>' +
        (e.cap ? '<div class="ev-cap">' +
          '<div class="bar"><i style="width:' + pct + '%;background:' + (full ? '#B03A2E' : '') + '"></i></div>' +
          '<span>' + e.joined + '/' + e.cap + (full ? ' · dolu' : ' kontenjan') +
            (e.wait ? ' · ' + e.wait + ' kişi bekliyor' : '') + '</span>' +
        '</div>' : '') +
        (function () {
          if (e.mine) return '<div class="ev-ok">' + icon('check', 15) + 'Sen düzenliyorsun · akışta duyuruldu</div>' +
            '<div class="ev-actions"><button class="btn btn-ghost btn-sm" data-action="ev-ics" data-id="' + e.id + '">' +
              icon('calendar', 14) + 'Takvime ekle</button></div>';
          var r = (state.rsvps || {})[e.id];
          if (r === 'gidiyorum') {
            return '<div class="ev-ok">' + icon('check', 15) + 'Katılıyorsun</div>' +
              '<div class="ev-actions"><button class="btn btn-ghost btn-sm" data-action="ev-ics" data-id="' + e.id + '">' +
                icon('calendar', 14) + 'Takvime ekle</button>' +
              '<button class="btn btn-ghost btn-sm" data-action="ev-cancel" data-id="' + e.id + '">Katılımı iptal et</button></div>';
          }
          if (r === 'bekleme') {
            return '<div class="ev-ok wait">' + icon('clock', 15) + 'Bekleme listesindesin</div>' +
              '<div class="ev-actions"><button class="btn btn-ghost btn-sm" data-action="ev-cancel" data-id="' + e.id + '">Listeden çık</button></div>';
          }
          if (full) {
            return '<div class="ev-actions"><button class="btn btn-ghost btn-sm" disabled>Kontenjan dolu</button>' +
              '<button class="btn btn-primary btn-sm" data-action="join-event" data-id="' + e.id + '">Bekleme listesine ekle</button></div>';
          }
          return '<div class="ev-actions"><button class="btn btn-primary btn-sm" data-action="join-event" data-id="' + e.id + '">Katıl</button>' +
            '<button class="btn btn-ghost btn-sm" data-action="ev-ics" data-id="' + e.id + '">' +
              icon('calendar', 14) + 'Takvime ekle</button></div>';
        })() +
      '</article>';
  }

  function evComposer() {
    var f = state.evForm;
    return '' +
      '<div class="card composer evform">' +
        '<div class="comp-top">' + av(me().display) +
          '<div><b>Yeni etkinlik</b><small>Sadece ' + esc(state.hood.name) + ' sakinleri görecek</small></div></div>' +
        '<div class="ev-grid">' +
          '<label class="ev-f ev-f-wide"><span>Başlık</span>' +
            '<input class="inp" data-bind="ev-title" maxlength="60" placeholder="Örn. Moda Parkı çocuk buluşması" value="' + esc(f.title) + '"></label>' +
          '<label class="ev-f"><span>Tarih</span>' +
            '<input class="inp" type="date" data-bind="ev-date" value="' + esc(f.date) + '"></label>' +
          '<label class="ev-f"><span>Saat</span>' +
            '<input class="inp" type="time" data-bind="ev-time" value="' + esc(f.time) + '"></label>' +
          '<label class="ev-f ev-f-wide"><span>Konum <small>mahalle içi buluşma noktası</small></span>' +
            '<input class="inp" data-bind="ev-place" maxlength="60" placeholder="Örn. Moda Parkı, havuz yanı" value="' + esc(f.place) + '"></label>' +
          '<label class="ev-f ev-f-wide"><span>Açıklama</span>' +
            '<textarea class="inp" rows="3" data-bind="ev-note" maxlength="280" ' +
              'placeholder="Ne yapılacak, ne getirilsin, kimler katılabilir…">' + esc(f.note) + '</textarea></label>' +
        '</div>' +
        '<div class="comp-rows"><div class="comp-label">Kimler için</div>' +
          '<div class="comp-cats">' + ['Herkes', 'Çocuklu aileler', 'Gençler', 'Emekliler'].map(function (w) {
            return '<button class="chip sm ' + (f.who === w ? 'on' : '') +
              '" data-action="ev-who" data-w="' + w + '">' + w + '</button>';
          }).join('') + '</div></div>' +
        '<p class="comp-note">' + icon('ban', 13) +
          ' Adres, daire no ve telefon istenmez; fotoğraf yüklenemez. Siyasi içerik yasaktır.</p>' +
        '<div class="comp-f">' +
          '<button class="btn btn-ghost btn-sm" data-action="ev-form-cancel">Vazgeç</button>' +
          '<button class="btn btn-primary btn-sm" data-action="ev-send">Etkinliği yayınla</button>' +
        '</div>' +
      '</div>';
  }

  /* ------------------------------------------------------------------ */
  /* resmî kanal                                                         */
  /* ------------------------------------------------------------------ */
  function viewResmi() {
    var cats = ['hepsi'].concat(Object.keys(OFF_CATS));
    var all = state.official.filter(function (o) {
      return state.offFilter === 'hepsi' || o.cat === state.offFilter;
    });
    var active = all.filter(function (o) {
      var st = offState(o);
      return st === 'aktif' || st === 'guncellendi';
    }).sort(function (a, b) {
      var pa = (OFF_LEVEL[a.level] || OFF_LEVEL.bilgi).pri;
      var pb = (OFF_LEVEL[b.level] || OFF_LEVEL.bilgi).pri;
      return pb - pa;
    });
    var archived = all.filter(function (o) {
      var st = offState(o);
      return st === 'iptal' || st === 'arsiv';
    });
    var kurumlar = kurumlarFor(state.hood);
    return '' +
      '<div class="page-h">' +
        '<div><p class="crumb">' + esc(state.hood.name) + ' · yalnızca doğrulanmış kurumlar</p><h1>Resmî kanal</h1></div>' +
        '<span class="count">' + active.length + ' aktif · ' + archived.length + ' arşiv</span>' +
      '</div>' +
      '<section class="card chan">' +
        '<div class="chan-h">' + icon('shield', 18) + '<b>Yapılandırılmış resmî duyurular</b></div>' +
        '<p>Türler sabit: <b>su/elektrik/gaz kesintisi, yol çalışması, hava uyarısı, çöp ve pazar günleri</b> ' +
          '(ayrıca kayıp kişi ve dolandırıcılık). Her duyuruda <b>geçerlilik süresi, önem seviyesi ve kaynak ' +
          'zaman damgası</b> bulunur; süresi dolan duyurular otomatik arşive alınır. ' +
          '<b>“Güncellendi” ve “İptal”</b> etiketli duyurular önceki sürümün yerine geçer.</p>' +
        '<div class="chiprow">' +
          '<span class="softpill">' + icon('check', 12) + 'Kurumsal e-posta doğrulandı</span>' +
          '<span class="softpill">' + icon('key', 12) + 'Makam hesabı · 2 imza</span>' +
          '<span class="softpill">' + icon('home', 12) + 'Muhtarlık resmî aktör</span>' +
          '<span class="softpill">' + icon('layers', 12) + 'Bu mahalleye ' + (kurumlar.length + 1) + ' kurum bakıyor</span>' +
          '<span class="softpill">112’nin yerine geçmez</span>' +
        '</div>' +
        '<p class="cov">Kapsam: ' + kurumlar.map(function (k) { return esc(k.name); }).join(' · ') +
          ' · Caferağa Muhtarlığı</p>' +
      '</section>' +
      '<div class="filters">' + cats.map(function (c) {
        var lbl = c === 'hepsi' ? 'Hepsi' : OFF_CATS[c].label;
        return '<button class="chip ' + (state.offFilter === c ? 'on' : '') +
          '" data-action="off-filter" data-c="' + c + '">' + lbl + '</button>';
      }).join('') + '</div>' +
      '<div class="followrow"><span>Takip:</span>' + ['kesinti', 'yol', 'hava', 'cop'].map(function (t) {
        var on = followsType(t);
        return '<button class="followbtn sm' + (on ? ' on' : '') + '" data-action="follow-type" data-t="' + t + '">' +
          (on ? '✓ ' : '+ ') + OFF_CATS[t].label + '</button>';
      }).join('') + '<small>Takip ettiğin türde yeni duyuru bildirilir.</small></div>' +
      '<div class="offs">' +
        (active.length ? active.map(officialCard).join('')
          : emptyState('Aktif duyuru yok', 'Bu türde şu an geçerli bir duyuru bulunmuyor.')) +
      '</div>' +
      (archived.length
        ? '<button class="off-arch-toggle" data-action="off-arsiv">' + icon('clock', 14) +
            ' Arşiv · ' + archived.length + ' duyuru ' + (state.offArsiv ? '▲' : '▼') + '</button>' +
          (state.offArsiv ? '<div class="offs arsiv">' + archived.map(officialCard).join('') + '</div>' : '')
        : '') +
      '<p class="scope-note">' + icon('lock', 13) +
        ' Duyurular bildirim olarak gönderilmez; yalnızca bu sayfada görünür. Komşular yanıt yazamaz. ' +
        'Süresi dolan duyurular silinmez, arşivde kaynak ve zaman damgasıyla kalır.</p>';
  }

  function officialCard(o) {
    var k = OFF_KIND[o.kind] || OFF_KIND['Zabıta'];
    var c = OFF_CATS[o.cat] || OFF_CATS.kayip;
    var lvl = OFF_LEVEL[o.level] || OFF_LEVEL.bilgi;
    var stt = offState(o);
    var sTag = OFF_STATE[stt];
    return '' +
      '<article class="card off ' + (lvl.pri === 3 ? 'urgent' : '') + (stt === 'arsiv' || stt === 'iptal' ? ' arsiv' : '') + '">' +
        '<div class="off-h">' +
          '<span class="off-kind" style="color:' + k.c + ';background:' + k.s + '">' +
            esc(String(o.kind).toLocaleUpperCase('tr')) + '</span>' +
          '<div class="off-b"><b>' + esc(o.inst) + '</b><small>' + esc(o.when) + '</small></div>' +
          '<span class="off-level" style="color:' + lvl.c + ';background:' + lvl.s + '">' + lvl.label + '</span>' +
          (sTag.label ? '<span class="off-status" style="color:' + sTag.c + ';background:' + sTag.s + '">' +
            esc(sTag.label) + '</span>' : '') +
          tag(c.label, c.c, c.s) +
        '</div>' +
        '<h3>' + esc(o.title) + '</h3>' +
        '<p>' + esc(o.text) + '</p>' +
        '<div class="off-meta">' +
          '<span>' + icon('clock', 12) + esc(offValidText(o)) + '</span>' +
          '<span>' + icon('shield', 12) + 'Kaynak: ' + esc(o.sourceTxt || o.inst) + '</span>' +
          '<span>' + icon('refresh', 12) + esc(o.updatedAt || o.when) + '</span>' +
        '</div>' +
        (o.source
          ? '<div class="off-src">' + icon('shield', 12) +
              ' Kaynak: <a href="' + esc(o.source.url) + '" target="_blank" rel="noopener noreferrer">' +
              esc(o.source.domain) + '</a> · otomatik aktarıldı · yönetici onaylı</div>'
          : '') +
        '<div class="off-f">' +
          (o.source
            ? '<span class="off-ver">' + icon('refresh', 12) + 'Kaynağından alındı</span>' +
              '<span class="off-sig">' + icon('check', 12) + 'Yönetici onaylı</span>'
            : '<span class="off-ver">' + icon('check', 12) + 'Kurumsal e-posta doğrulandı</span>' +
              '<span class="off-sig">' + icon('key', 12) + 'Makam hesabı · 2 imza</span>') +
          (stt === 'arsiv' || stt === 'iptal'
            ? '<span class="off-ver">' + icon('clock', 12) + 'Arşivlendi</span>' : '') +
          '<span class="off-112">' + icon('alert', 12) + 'Acil durumda 112</span>' +
        '</div>' +
      '</article>';
  }

  /* ------------------------------------------------------------------ */
  /* işletme tek sayfa web sitesi                                        */
  /* ------------------------------------------------------------------ */
  var SAYFA_TR = {
    yesil: { ad: 'Yeşil', bg: '#F7F7F4', hero: '#16694C', acc2: '#0F4B36', heroInk: '#FFFFFF', soft: '#E7F1EA', tint: '#F3F8F4', ink: '#14171A' },
    mavi: { ad: 'Mavi', bg: '#F4F7FB', hero: '#2F5E8C', acc2: '#1F4468', heroInk: '#FFFFFF', soft: '#E4ECF8', tint: '#F1F6FC', ink: '#14171A' },
    kiremit: { ad: 'Kiremit', bg: '#FBF6F2', hero: '#A34A2A', acc2: '#7E3620', heroInk: '#FFFFFF', soft: '#F6E5DA', tint: '#FBF3EE', ink: '#14171A' },
    gece: { ad: 'Gece', bg: '#1E2622', hero: '#243B32', acc2: '#16241E', heroInk: '#FFFFFF', soft: '#2E4A3D', tint: '#22302A', ink: '#EDE8DD' },
    lacivert: { ad: 'Lacivert', bg: '#F4F6FA', hero: '#1F3358', acc2: '#142441', heroInk: '#FFFFFF', soft: '#E4EAF5', tint: '#F1F4FA', ink: '#141821' },
    kum: { ad: 'Kum', bg: '#FAF7F0', hero: '#7A5A38', acc2: '#5A3D22', heroInk: '#FFFFFF', soft: '#EFE4D3', tint: '#F8F1E6', ink: '#201B16' }
  };

  function siteNormalize(site) {
    if (!site) return site;
    site.sections = siteSections(site);
    site.layout = site.layout || 'split';
    site.cta = site.cta || ((site.modules || []).indexOf('randevu') > -1 ? 'Randevu al' : 'WhatsApp’tan yaz');
    site.meta = site.meta || ((site.tagline || site.name || '') + ' · ' + (site.district || 'Caferağa') + ' mahallesinde.');
    site.stats = site.stats || ('Kuruluş | ' + (site.since || '—') + '\nMahalle | ' + (site.district || 'Caferağa') + '\nHizmet | ' + (site.kind || 'İşletme'));
    site.gallery = site.gallery || ('Vitrin | ' + (site.emoji || '🏪') + '\nHizmet | ✨\nMahalle | 📍');
    site.faq = site.faq || ('Randevu gerekli mi? | WhatsApp’tan veya Mahallem üzerinden yazabilirsin.\nÖdeme nasıl? | Nakit ve kart kabul edilir.\nNerede? | ' + (site.addr || 'Mahalle içinde') + '.');
    return site;
  }
  function siteOf(id) {
    if (state.sites[id]) return siteNormalize(state.sites[id]);
    if (window.KAPI_SITES && window.KAPI_SITES[id]) return siteNormalize(JSON.parse(JSON.stringify(window.KAPI_SITES[id])));
    return null;
  }
  function siteDefaults() {
    var b = bizRow();
    return {
      name: b.name, emoji: b.emoji, tagline: b.note.split('.')[0] + '.',
      about: b.note + ' Mahalle içinde, kapı komşunun işletmesi; fiyat ve müsaitlik için ' +
        'WhatsApp’tan yazabilir ya da Mahallem üzerinden mesaj gönderebilirsin.',
      services: 'Saç kesimi | 250 ₺\nSakal tıraşı | 120 ₺\nSaç + sakal | 330 ₺',
      hours: 'Pazartesi–Cumartesi · 09:00–19:30', addr: b.addr,
      wa: b.wa, theme: 'yesil',
      kind: b.kind, district: state.hood.name,
      since: b.since,
      cta: (b.allowed || []).indexOf('Randevu') > -1 ? 'Randevu al' : 'WhatsApp’tan yaz',
      meta: b.note.slice(0, 150),
      stats: 'Deneyim | ' + (new Date().getFullYear() - parseInt(b.since, 10)) + ' yıl\nMahalle | ' + state.hood.name + '\nHizmet | ' + (b.kind || 'İşletme'),
      gallery: 'Vitrin | ' + (b.emoji || '🏪') + '\nHizmet noktası | ✨\nMahalle | 📍',
      faq: 'Randevu gerekli mi? | WhatsApp’tan veya Mahallem üzerinden yazabilirsin.\nÖdeme nasıl? | Nakit ve kart kabul edilir.\nOtopark var mı? | Mahalle içi sokaklarda ücretsiz.',
      sections: { about: true, services: true, stats: true, gallery: true, faq: true, hours: true, contact: true },
      layout: 'split',
      tags: [(b.allowed || []).indexOf('Randevu') > -1 ? 'Randevu ile' : 'Kapı komşu', 'Mahalle içi', 'WhatsApp']
    };
  }
  function encSite(obj) {
    try {
      return btoa(unescape(encodeURIComponent(JSON.stringify(obj))))
        .replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    } catch (e) { return ''; }
  }
  function decSite(str) {
    try {
      var b = String(str).replace(/-/g, '+').replace(/_/g, '/');
      while (b.length % 4) b += '=';
      return JSON.parse(decodeURIComponent(escape(atob(b))));
    } catch (e) { return null; }
  }
  function siteLink(site) {
    return location.origin + location.pathname + '?v=' + window.MAHALLEM_VERSION + '&site=' + encSite(site);
  }
  var SITE_DOMAIN = 'mahallemiz.com';
  var TR_FOLD = { 'ç': 'c', 'ğ': 'g', 'ı': 'i', 'ö': 'o', 'ş': 's', 'ü': 'u',
    'Ç': 'c', 'Ğ': 'g', 'İ': 'i', 'Ö': 'o', 'Ş': 's', 'Ü': 'u' };
  function slugify(t) {
    return String(t || '').toLowerCase().replace(/[çğıöşüÇĞİÖŞÜ]/g, function (c) { return TR_FOLD[c] || c; })
      .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40);
  }
  function siteSlug(site) {
    return (site && site.slug) || slugify(site && site.name) || 'isletme';
  }
  function sitePath(site) {
    return location.origin + location.pathname + 's/' + siteSlug(site) + '/';
  }
  function siteSub(site) {
    return siteSlug(site) + '.' + SITE_DOMAIN;
  }
  function sitePairs(text, limit) {
    return String(text || '').split(/\n+/).map(function (line) {
      var p = line.split('|').map(function (x) { return x.trim(); });
      return p[0] ? { a: p[0], b: p[1] || '', c: p[2] || '' } : null;
    }).filter(Boolean).slice(0, limit || 8);
  }
  var SITE_SECTIONS = { about: 'Hakkında', services: 'Hizmetler', stats: 'Öne çıkanlar', gallery: 'Galeri', faq: 'SSS', hours: 'Saatler', contact: 'İletişim' };
  function siteSections(site) {
    var d = { about: true, services: true, stats: true, gallery: true, faq: true, hours: true, contact: true };
    var src = (site && site.sections) || {};
    Object.keys(d).forEach(function (k) { if (src[k] === false) d[k] = false; });
    return d;
  }
  function siteQuality(site) {
    var checks = [
      [!!(site.name && site.name.trim()), 'İşletme adı'],
      [!!(site.tagline && site.tagline.trim()), 'Slogan'],
      [!!(site.about && site.about.trim()), 'Hakkında'],
      [sitePairs(site.services).length > 0, 'Hizmet listesi'],
      [!!(site.hours && site.hours.trim()), 'Çalışma saatleri'],
      [!!(site.addr && site.addr.trim()), 'Adres'],
      [!!(site.wa && site.wa.trim()), 'WhatsApp'],
      [sitePairs(site.stats).length > 0, 'Öne çıkanlar'],
      [sitePairs(site.gallery).length > 0, 'Galeri'],
      [sitePairs(site.faq).length > 0, 'SSS'],
      [!!(site.meta && site.meta.trim()), 'SEO açıklaması']
    ];
    var done = checks.filter(function (x) { return x[0]; }).length;
    return { pct: Math.round(done / checks.length * 100), missing: checks.filter(function (x) { return !x[0]; }).map(function (x) { return x[1]; }) };
  }
  var SITE_PRESETS = {
    berber: { ad: 'Berber / kuaför', theme: 'yesil', layout: 'split', cta: 'Randevu al',
      stats: 'Deneyim | 30 yıl\nMahalle | Caferağa\nMemnuniyet | 4.9/5',
      gallery: 'Salon | ✂️\nBekleme | ☕\nVitrin | 🪞',
      faq: 'Randevu gerekli mi? | Evet, WhatsApp veya Mahallem üzerinden alabilirsin.\nÖdeme nasıl? | Nakit ve kart.\nÇocuk kesimi var mı? | Evet, her yaş için.' },
    restoran: { ad: 'Restoran / kafe', theme: 'kiremit', layout: 'menu', cta: 'Rezervasyon',
      stats: 'Kuruluş | 2015\nMutfak | Günlük\nKapasite | 48 kişi',
      gallery: 'Teras | 🌿\nMutfak | 👨‍🍳\nTatlı | 🍰',
      faq: 'Rezervasyon gerekli mi? | Kalabalık gruplar için önerilir.\nVegan seçenek var mı? | Günlük menüde en az 2 seçenek.\nÇocuk dostu mu? | Evet, mama sandalyesi var.' },
    klinik: { ad: 'Klinik / sağlık', theme: 'mavi', layout: 'clean', cta: 'Randevu al',
      stats: 'Uzman | 8 yıl\nHasta | 6.000+\nRandevu | Aynı gün',
      gallery: 'Muayene | 🩺\nBekleme | 🛋️\nEkip | 👩‍⚕️',
      faq: 'Randevu gerekli mi? | Evet, online veya telefonla.\nSigorta geçerli mi? | Anlaşmalı kurumlar listelenir.\nAcil kabul var mı? | Mesai içinde öncelik verilir.' },
    butik: { ad: 'Butik / mağaza', theme: 'gece', layout: 'split', cta: 'WhatsApp’tan yaz',
      stats: 'Kuruluş | 2012\nKoleksiyon | Sezonluk\nMahalle | Caferağa',
      gallery: 'Vitrin | 👗\nYeni sezon | ✨\nAtölye | 🧵',
      faq: 'Değişim var mı? | Etiketi açılmamış ürünlerde 14 gün.\nOtopark var mı? | Mahalle içi sokaklarda.\nRandevu? | Özel seçim için yazabilirsin.' },
    hizmet: { ad: 'Hizmet / tamir', theme: 'lacivert', layout: 'clean', cta: 'Fiyat sor',
      stats: 'Deneyim | 15 yıl\nYanıt | Aynı gün\nGaranti | 6 ay',
      gallery: 'Atölye | 🛠️\nEkipman | ⚙️\nSaha | 🚐',
      faq: 'Keşif ücretli mi? | İlk değerlendirme ücretsiz.\nGaranti var mı? | İşçilik 6 ay garantili.\nAcil servis? | Mesai içinde aynı gün.' }
  };
  var SITE_LAYOUTS = { split: 'Bölünmüş', clean: 'Sade', menu: 'Menü vitrin' };

  function siteServices(site) {
    return String(site.services || '').split('\n').map(function (l) {
      var p = l.split('|');
      return { n: (p[0] || '').trim(), p: (p[1] || '').trim() };
    }).filter(function (x) { return x.n; }).slice(0, 8);
  }

  function viewSayfa() {
    if (!bizMode()) return viewFeed();
    if (!bizPerm('sayfa')) return yetkiYok('sayfa');
    var s = bizRow();
    var site = siteOf(bizId()) || siteDefaults();
    var t = SAYFA_TR[site.theme] || SAYFA_TR.yesil;
    var sec = siteSections(site);
    var q = siteQuality(site);
    var stats = sitePairs(site.stats, 4);
    var gallery = sitePairs(site.gallery, 3);
    var faq = sitePairs(site.faq, 5);
    var preview = '<div class="mini-site layout-' + esc(site.layout || 'split') + '" style="background:' + t.bg + ';color:' + t.ink + '">' +
      '<div class="ms-top" style="background:' + t.soft + '"><span class="ms-logo">' + esc(site.emoji || '🏪') + ' ' + esc(site.name) + '</span><span class="ms-mini">' + esc(site.district || '') + '</span></div>' +
      '<div class="ms-hero" style="background:' + t.hero + ';color:' + t.heroInk + '"><span class="ms-emoji">' + esc(site.emoji || '🏪') + '</span><b>' + esc(site.name) + '</b><small>' + esc(site.tagline) + '</small><span class="ms-cta">' + esc(site.cta || 'İletişim') + '</span></div>' +
      (sec.stats && stats.length ? '<div class="ms-stats">' + stats.map(function (x) { return '<span><b>' + esc(x.b) + '</b><small>' + esc(x.a) + '</small></span>'; }).join('') + '</div>' : '') +
      (sec.about && site.about ? '<p class="ms-about">' + esc(site.about) + '</p>' : '') +
      (sec.services ? '<div class="ms-sec-h">Hizmetler</div><ul class="ms-list">' + siteServices(site).map(function (x) { return '<li><span>' + esc(x.n) + '</span><b>' + esc(x.p) + '</b></li>'; }).join('') + '</ul>' : '') +
      (sec.gallery && gallery.length ? '<div class="ms-sec-h">Galeri</div><div class="ms-gallery">' + gallery.map(function (x) { return '<span><i>' + esc(x.b) + '</i>' + esc(x.a) + '</span>'; }).join('') + '</div>' : '') +
      (sec.faq && faq.length ? '<div class="ms-sec-h">Sık sorulanlar</div><div class="ms-faq">' + faq.map(function (x) { return '<details><summary>' + esc(x.a) + '</summary><p>' + esc(x.b) + '</p></details>'; }).join('') + '</div>' : '') +
      (sec.hours ? '<div class="ms-foot" style="background:' + t.soft + '">' + esc(site.hours) + ' · ' + esc(site.addr) + '</div>' : '') +
      '</div>';
    return '' +
      '<div class="page-h"><div><p class="crumb">' + esc(s.name) + ' · web sitesi</p>' +
        '<h1>Web sitesi stüdyosu</h1></div>' +
        '<div class="pg-actions"><button class="btn btn-ghost btn-sm" data-action="goto" data-view="isletme">' + icon('arrow', 15) + ' İşletme paneli</button><span class="count">' + q.pct + '% kalite · ₺49/ay</span></div></div>' +
      '<p class="lead-p">Profesyonel tek sayfa vitrinini burada kur: hero, hizmetler, öne çıkanlar, galeri, SSS, SEO ve canlı önizleme. Domain/hosting ücreti yok; bağlantı anında paylaşılır.</p>' +
      '<div class="site-edit">' +
        '<section class="card pad">' +
          '<div class="rv-panel-h"><h3>Sayfa kurulumu</h3><span class="softpill">' + q.pct + '% tamam</span></div>' +
          '<div class="sq-bar"><i style="width:' + q.pct + '%"></i></div>' +
          (q.missing.length ? '<p class="comp-note">' + icon('alert', 13) + ' Eksikler: ' + esc(q.missing.join(' · ')) + '</p>' : '<p class="comp-note">' + icon('check', 13) + ' Site profili tamam; yayına hazır.</p>') +
          '<h4 class="sec-h">Hazır profesyonel şablon</h4>' +
          '<div class="followchips">' + Object.keys(SITE_PRESETS).map(function (k) { return '<button class="chip sm" data-action="site-preset" data-k="' + k + '">' + SITE_PRESETS[k].ad + '</button>'; }).join('') + '</div>' +
          '<h4 class="sec-h">Temel bilgiler</h4>' +
          '<label class="sf"><span>İşletme adı</span><input class="inp" data-bind="site-name" maxlength="60" value="' + esc(site.name) + '"></label>' +
          '<label class="sf"><span>Slogan</span><input class="inp" data-bind="site-tagline" maxlength="90" value="' + esc(site.tagline) + '"></label>' +
          '<label class="sf"><span>Hakkında</span><textarea class="inp" rows="3" data-bind="site-about" maxlength="400">' + esc(site.about) + '</textarea></label>' +
          '<label class="sf"><span>Hizmetler <small>her satır: Ad | Fiyat</small></span><textarea class="inp" rows="6" data-bind="site-services">' + esc(site.services) + '</textarea></label>' +
          '<div class="sf2"><label class="sf"><span>Çalışma saatleri</span><input class="inp" data-bind="site-hours" maxlength="80" value="' + esc(site.hours) + '"></label><label class="sf"><span>Adres</span><input class="inp" data-bind="site-addr" maxlength="80" value="' + esc(site.addr) + '"></label></div>' +
          '<div class="sf2"><label class="sf"><span>WhatsApp <small>işletme numarası</small></span><input class="inp" data-bind="site-wa" maxlength="15" value="' + esc(site.wa) + '"></label><label class="sf"><span>Buton metni</span><input class="inp" data-bind="site-cta" maxlength="28" value="' + esc(site.cta || '') + '"></label></div>' +
          '<label class="sf"><span>Bağlantı adı <small>slug · yalnızca a-z, 0-9 ve -</small></span><input class="inp" data-bind="site-slug" maxlength="40" value="' + esc(siteSlug(site)) + '"></label>' +
          '<h4 class="sec-h">Profesyonel bölümler</h4><div class="followchips">' + Object.keys(SITE_SECTIONS).map(function (k) { return '<button class="chip sm ' + (sec[k] ? 'on' : '') + '" data-action="site-section" data-k="' + k + '">' + SITE_SECTIONS[k] + '</button>'; }).join('') + '</div>' +
          '<label class="sf" style="margin-top:12px"><span>Öne çıkanlar <small>her satır: Başlık | Değer</small></span><textarea class="inp" rows="4" data-bind="site-stats">' + esc(site.stats || '') + '</textarea></label>' +
          '<label class="sf"><span>Galeri <small>her satır: Başlık | Emoji</small></span><textarea class="inp" rows="4" data-bind="site-gallery">' + esc(site.gallery || '') + '</textarea></label>' +
          '<label class="sf"><span>SSS <small>her satır: Soru | Cevap</small></span><textarea class="inp" rows="4" data-bind="site-faq">' + esc(site.faq || '') + '</textarea></label>' +
          '<label class="sf"><span>SEO açıklaması <small>arama ve paylaşım</small></span><textarea class="inp" rows="2" data-bind="site-meta" maxlength="160">' + esc(site.meta || '') + '</textarea></label>' +
          '<h4 class="sec-h">Görünüm</h4>' +
          '<div class="sf"><span>Düzen</span><div class="rv-chips">' + Object.keys(SITE_LAYOUTS).map(function (k) { return '<button class="chip ' + ((site.layout || 'split') === k ? 'on' : '') + '" data-action="site-layout" data-k="' + k + '">' + SITE_LAYOUTS[k] + '</button>'; }).join('') + '</div></div>' +
          '<div class="sf"><span>Renk paleti</span><div class="rv-chips">' + Object.keys(SAYFA_TR).map(function (k) { return '<button class="chip ' + (site.theme === k ? 'on' : '') + '" data-action="site-theme" data-k="' + k + '">' + SAYFA_TR[k].ad + '</button>'; }).join('') + '</div></div>' +
          '<div class="demo-btns" style="margin-top:10px"><button class="btn btn-primary btn-sm" data-action="site-save">Kaydet ve yayınla</button><button class="btn btn-ghost btn-sm" data-action="site-open">Canlı önizleme</button></div>' +
        '</section>' +
        '<section class="card pad site-prev">' +
          '<div class="rv-panel-h"><h3>Canlı önizleme</h3><span class="softpill">' + esc(SITE_LAYOUTS[site.layout || 'split'] || 'Bölünmüş') + '</span></div>' +
          preview +
          '<p class="comp-note">' + icon('lock', 13) + ' Sayfa herkese açıktır; yalnızca burada girdiğin işletme bilgileri görünür. Sakin verisi yayınlanmaz.</p>' +
          '<div class="sit-links"><div class="sit-l"><small>Hedef adres — domain bağlanınca</small><b>' + esc(siteSub(site)) + '</b><div class="rv-chips"><button class="btn btn-ghost btn-xs" data-action="site-sub-copy">Kopyala</button><span class="kchip">wildcard hosting gerekir</span></div></div>' +
          '<div class="sit-l"><small>Bugün çalışan adres</small><b class="sit-path">…/s/' + esc(siteSlug(site)) + '/</b><div class="rv-chips"><button class="btn btn-primary btn-xs" data-action="site-link">Bağlantıyı kopyala</button><a class="btn btn-ghost btn-xs" href="s/' + esc(siteSlug(site)) + '/" target="_blank" rel="noopener noreferrer">Yeni sekmede aç</a></div></div></div>' +
        '</section>' +
      '</div>' +
      '<p class="scope-note">' + icon('lock', 13) + ' Tek sayfa; blog/ürün kataloğu/ödeme yok. Yıllık hosting veya domain ücreti ödemezsin.</p>';
  }
  function viewSitePage() {
    var site = state.sitePage;
    if (!site) return '<div class="site-public"><p>Sayfa bulunamadı.</p></div>';
    var t = SAYFA_TR[site.theme] || SAYFA_TR.yesil;
    var wa = String(site.wa || '').replace(/[^\d]/g, '');
    var svc = siteServices(site);
    var siteSec = siteSections(site);
    var siteStats = sitePairs(site.stats, 4);
    var siteGallery = sitePairs(site.gallery, 3);
    var siteFaq = sitePairs(site.faq, 5);
    var ini = String(site.name || '').trim().split(/\s+/).slice(0, 2).map(function (w) { return w[0]; }).join('').toUpperCase() || 'M';
    var maps = 'https://www.google.com/maps/search/?api=1&query=' +
      encodeURIComponent((site.addr || '') + ' ' + (site.district || ''));
    var badges = '';
    (trustOf('b:' + (site.bizId || 'e1')).badges || []).slice(0, 3).forEach(function (b) {
      var c = TRUST_BADGES[b];
      if (c) badges += '<span class="trust trust-badge">' + c.e + ' ' + esc(c.l) +
        ' <i>×' + trustCountOf('b:' + (site.bizId || 'e1'), b) + '</i></span>';
    });
    if (site.since) badges += '<span class="trust"><b>' + esc(site.since) + '</b>’ten beri</span>';
    var siteDostu = bizByName(site.name || '');
    if (siteDostu && bizCert(siteDostu).ok) badges += '<span class="trust trust-badge">🏅 Mahalle Dostu</span>';
    badges += '<span class="trust trust-ok">✓ Mahallem doğrulanmış</span>';
    var waBtn = wa ? '<a class="btn btn-wa" href="https://wa.me/' + wa + '" target="_blank" rel="noopener noreferrer">WhatsApp ile yaz</a>' : '';
    var siteMods = site.modules || [];
    var siteBizId = site.bizId || 'e1';
    var modBtn = siteMods.indexOf('randevu') > -1
      ? '<a class="sp-btn sp-btn-primary" href="#sp-randevu">Randevu al</a>'
      : siteMods.indexOf('durum') > -1
        ? '<a class="sp-btn sp-btn-primary" href="#sp-durum">İş durumunu sorgula</a>'
        : '';
    var ekleMod = siteMods.indexOf('randevu') > -1 ? 'randevu' : siteMods.indexOf('durum') > -1 ? 'durum' : '';
    var ekleBtn = ekleMod && me().account === 'sakin'
      ? '<button class="sp-btn sp-btn-ghost" data-action="sm-add" data-b="' + esc(siteBizId) + '" data-m="' + ekleMod + '">' +
        (smHas(siteBizId, ekleMod) ? '✓ Modüllerimde' : 'Modüllerime ekle') + '</button>'
      : '';
    return '<div class="site-public" style="--acc:' + t.hero + ';--acc2:' + t.acc2 +
        ';--soft:' + t.soft + ';--tint:' + t.tint + ';background:' + t.bg + ';color:' + t.ink + '">' +

      '<header class="sp-top"><div class="sp-wrap sp-top-in">' +
        '<span class="sp-logo"><span class="sp-mono">' + esc(ini) + '</span><span>' + esc(site.name) + '</span></span>' +
        '<nav class="sp-nav">' +
          ((site.modules || []).indexOf('randevu') > -1 ? '<a href="#sp-randevu">Randevu</a>' : '') +
          ((site.modules || []).indexOf('durum') > -1 ? '<a href="#sp-durum">İş durumu</a>' : '') +
          '<a href="#sp-hakkinda">Hakkında</a><a href="#sp-hizmetler">Hizmetler</a><a href="#sp-bilgiler">İletişim</a></nav>' +
        (wa ? '<a class="sp-top-wa" href="https://wa.me/' + wa + '" target="_blank" rel="noopener noreferrer">WhatsApp</a>' : '') +
      '</div></header>' +

      '<section class="sp-hero"><div class="sp-wrap sp-hero-grid">' +
        '<div>' +
          '<span class="sp-eyebrow"><i></i>' + esc(site.district || 'Mahalle') + ' · Mahallem doğrulanmış işletme</span>' +
          '<h1>' + esc(site.name) + '</h1>' +
          '<p class="sp-lead">' + esc(site.tagline) + '</p>' +
          '<div class="sp-cta-row">' + modBtn + ekleBtn + waBtn +
            '<a class="sp-btn sp-btn-ghost" href="' + esc(maps) + '" target="_blank" rel="noopener noreferrer">Yol tarifi al</a>' +
          '</div>' +
          '<div class="sp-trust">' + badges + '</div>' +
        '</div>' +
        '<aside class="sp-hcard">' +
          '<div class="sp-hc-top"><span class="sp-mono lg">' + esc(ini) + '</span>' +
            '<div><b>' + esc(site.name) + '</b><small>' + esc(site.kind || 'İşletme') + ' · ' + esc(site.district || '') + '</small></div>' +
            '<span class="sp-hc-state">Randevu ile</span></div>' +
          '<div class="sp-hc-row"><span>Çalışma saatleri</span><b>' + esc(site.hours) + '</b></div>' +
          '<div class="sp-hc-row"><span>Adres</span><b>' + esc(site.addr) + '</b></div>' +
          '<div class="sp-hc-row"><span>Mahalle</span><b>' + esc(site.district || '—') + '</b></div>' +
          (siteMods.indexOf('randevu') > -1
            ? '<div class="sp-hc-row"><span>Modül</span><b>Online randevu</b></div>'
            : siteMods.indexOf('durum') > -1
              ? '<div class="sp-hc-row"><span>Modül</span><b>İş emri takibi</b></div>' : '') +
          '<div class="sp-tags">' + (site.tags || []).slice(0, 4).map(function (x) {
            return '<span class="sp-tag">' + esc(x) + '</span>';
          }).join('') + '</div>' +
        '</aside>' +
      '</div></section>' +

      ((site.modules || []).indexOf('randevu') > -1
        ? '<section class="sp-sec" id="sp-randevu"><div class="sp-wrap">' +
            '<div class="sp-sec-h"><h2>Randevu al</h2><small>Hizmeti ve saati seç, onaya gönder</small></div>' +
            '<div class="sp-card sp-mod">' +
              smRandevuInline(find(D.esnaf, site.bizId) || find(D.esnaf, 'e1') || bizRow()) +
            '</div></div></section>'
        : '') +
      ((site.modules || []).indexOf('durum') > -1
        ? '<section class="sp-sec" id="sp-durum"><div class="sp-wrap">' +
            '<div class="sp-sec-h"><h2>İş durumu</h2><small>İş emri kodunla takip et</small></div>' +
            '<div class="sp-card sp-mod">' +
              smDurumInline(find(D.esnaf, site.bizId) || find(D.esnaf, 'e5') || bizRow()) +
            '</div></div></section>'
        : '') +
      '<section class="sp-sec" id="sp-hakkinda"><div class="sp-wrap">' +
        '<div class="sp-sec-h"><h2>Hakkında</h2><small>' + esc(site.kind || '') + ' · ' + esc(site.district || '') + '</small></div>' +
        '<div class="sp-two">' +
          '<article class="sp-card"><h3>' + esc(site.name) + ' hakkında</h3><p>' + esc(site.about) + '</p></article>' +
          '<article class="sp-card"><h3>Neden bu mahallede?</h3><ul class="sp-info">' +
            '<li>✓ <span><b>Mahalle içi kayıtlı adres</b> — kapı komşun, aynı mahallenin işletmesi.</span></li>' +
            '<li>✓ <span><b>Mahallem doğrulanmış</b> — adres ve kurum e-postası kontrol edildi.</span></li>' +
            '<li>✓ <span><b>Telefon numarası verilmez</b> — iletişim WhatsApp üzerinden.</span></li>' +
          '</ul></article>' +
        '</div>' +
      '</div></section>' +

      (svc.length
        ? '<section class="sp-sec" id="sp-hizmetler"><div class="sp-wrap">' +
            '<div class="sp-sec-h"><h2>Hizmetler</h2><small>Fiyatlar mahalle sakini için geçerli</small></div>' +
            '<div class="sp-card"><ul class="sp-svc">' + svc.map(function (x) {
              return '<li><span class="sp-svc-n">' + esc(x.n) + '</span><span class="sp-svc-d"></span><b>' + esc(x.p) + '</b></li>';
            }).join('') + '</ul>' +
            '<p class="sp-note">Fiyatlar bilgilendirme amaçlıdır; kesin tutar işlem öncesi teyit edilir.</p></div>' +
          '</div></section>'
        : '') +

    (siteSec.stats && siteStats.length
      ? '<section class="sp-sec" id="sp-one-cikanlar"><div class="sp-wrap"><div class="sp-sec-h"><h2>Öne çıkanlar</h2><small>Mahalle işletmesi</small></div>' +
        '<div class="sp-stats">' + siteStats.map(function (x) {
          return '<div><b>' + esc(x.b) + '</b><span>' + esc(x.a) + '</span></div>';
        }).join('') + '</div></div></section>'
      : '') +
    (siteSec.gallery && siteGallery.length
      ? '<section class="sp-sec" id="sp-galeri"><div class="sp-wrap"><div class="sp-sec-h"><h2>Galeri</h2><small>Mekândan kareler</small></div>' +
        '<div class="sp-gallery">' + siteGallery.map(function (x) {
          return '<span><i>' + esc(x.b) + '</i>' + esc(x.a) + '</span>';
        }).join('') + '</div></div></section>'
      : '') +
    (siteSec.faq && siteFaq.length
      ? '<section class="sp-sec" id="sp-sss"><div class="sp-wrap"><div class="sp-sec-h"><h2>Sık sorulan sorular</h2><small>Komşuların merak ettikleri</small></div>' +
        '<div class="sp-card sp-faq">' + siteFaq.map(function (x) {
          return '<details><summary>' + esc(x.a) + '</summary><p>' + esc(x.b) + '</p></details>';
        }).join('') + '</div></div></section>'
      : '') +
      '<section class="sp-sec" id="sp-bilgiler"><div class="sp-wrap">' +
        '<div class="sp-sec-h"><h2>Bilgiler</h2><small>Adres ve çalışma saatleri</small></div>' +
        '<div class="sp-two">' +
          '<article class="sp-card"><h3>Çalışma saatleri</h3><ul class="sp-info">' +
            '<li>◷ <span><b>Her gün</b> — ' + esc(site.hours) + '</span></li>' +
            '<li>◉ <span><b>Adres</b> — ' + esc(site.addr) + '</span></li></ul>' +
            '<a class="sp-map" href="' + esc(maps) + '" target="_blank" rel="noopener noreferrer">Haritada göster →</a></article>' +
          '<article class="sp-card"><h3>İletişim</h3>' +
            '<p>Randevu, fiyat ve müsaitlik için WhatsApp’tan yazabilirsin. Mahallem üzerinden de mesaj gönderebilirsin.</p>' +
            '<div class="sp-cta-row">' + waBtn + '</div>' +
            (siteMods.indexOf('randevu') > -1 ? '<div class="sp-cta-row" style="margin-top:10px"><a class="sp-btn sp-btn-primary" href="#sp-randevu">Randevu al</a></div>' : '') +
            (ekleBtn ? '<div class="sp-cta-row" style="margin-top:8px">' + ekleBtn + '</div>' : '') +
            (me().account === 'sakin'
              ? '<div class="sp-cta-row" style="margin-top:8px">' +
                  '<button class="sp-btn sp-btn-ghost" data-action="gb-open" data-b="' + esc(site.bizId || 'e1') + '">' +
                    'İşletmeye özel not bırak</button>' +
                  (function () {
                    var sa = sadakatOf(site.bizId || 'e1');
                    var kart = (sa.kartlar || {})[me().display];
                    return kart !== undefined
                      ? '<span class="sp-badge">🎁 Damga kartın: ' + kart + '/' + sa.hedef + '</span>' : '';
                  })() +
                '</div>' : '') +
            '<p class="sp-note">Bu sayfa Mahallem üzerinde barındırılır; işletme aylık küçük bir modül ücreti öder, ' +
            'yıllık domain/hosting maliyeti yoktur.</p></article>' +
        '</div>' +
      '</div></section>' +

      '<div class="sp-wrap"><div class="sp-cta-strip">' +
        '<div><b>' + esc(site.name) + '’e uğra</b><span>' + esc(site.district || '') + ', ' + esc(site.addr) + '</span></div>' +
        waBtn +
      '</div></div>' +

      '<footer class="sp-footer"><div class="sp-wrap sp-foot-in">' +
        '<span class="sp-m"><span class="sp-mono sm">M</span> Bu sayfa <b>Mahallem</b> üzerinde barındırılıyor</span>' +
        '<button class="sp-link" data-action="site-close">Mahallem’e dön</button>' +
      '</div></footer>' +
    '</div>';
  }

  /* işletme modülleri  /* sakin tarafı işletme balonu                                        */
  /* ------------------------------------------------------------------ */
  function bizPop(b) {
    return '<div class="biz-pop" aria-hidden="true">' +
        '<span class="bp-h">' + esc(b.name) + '</span>' +
        '<button class="bp-i" data-action="msg-start" data-n="' + esc(b.name) +
          '" data-t="isletme" data-e="' + esc(b.emoji || '🏪') + '">' +
          icon('msg', 15) + 'Mesaj gönder</button>' +
        '<button class="bp-i" data-action="biz-site" data-id="' + b.id + '">' +
          icon('doc', 15) + 'Web sitesi</button>' +
      '</div>';
  }

  function bizQuick(b, withMsg) {
    return '<span class="biz-quick">' +
        (withMsg === false
          ? ''
          : '<button class="bq" data-action="msg-start" data-n="' + esc(b.name) +
              '" data-t="isletme" data-e="' + esc(b.emoji || '🏪') + '">' + icon('msg', 13) + 'Mesaj</button>') +
        '<button class="bq" data-action="biz-site" data-id="' + b.id + '">' + icon('doc', 13) + 'Site</button>' +
      '</span>';
  }

  var SITE_THEMES = ['yesil', 'mavi', 'kiremit'];
  function siteFromBiz(b) {
    var tags = ['Mahalle içi', 'Kapı komşu'];
    if ((b.allowed || []).indexOf('Randevu') > -1) tags.unshift('Randevu ile');
    return {
      name: b.name, emoji: b.emoji || '🏪',
      tagline: (b.note || '').split('.')[0] + '.',
      about: b.note || '',
      services: '',
      hours: b.hours || 'Pazartesi–Cumartesi · 09:00–19:00',
      addr: b.addr || '',
      wa: b.wa || '',
      theme: SITE_THEMES[(parseInt(String(b.id).replace(/\D/g, ''), 10) || 0) % SITE_THEMES.length],
      kind: b.kind || 'İşletme',
      bizId: b.id,
      modules: (state.bizModuller[b.id] || []).slice(),
      district: state.hood.name,
      since: b.since || '',
      tags: tags.slice(0, 3)
    };
  }

  /* işletme modülleri                                                    */
  /* ------------------------------------------------------------------ */
  function bizId() {
    if (isIsletme()) {
      if (state.yonetimBiz) return state.yonetimBiz;
      return (me() && me().bizId) || 'e1';
    }
    if (state.yonetimBiz && bizYonetimAktif(state.yonetimBiz)) return state.yonetimBiz;
    return (me() && me().bizId) || 'e1';
  }
  function bizRow() { return find(D.esnaf, bizId()) || D.esnaf[0]; }
  function bizMods() {
    var m = state.bizModuller[bizId()];
    if (!m) { m = []; state.bizModuller[bizId()] = m; }
    if (window.KAPI_SITES && window.KAPI_SITES[bizId()] && m.indexOf('sayfa') < 0) m.push('sayfa');
    return m;
  }
  function modulById(id) {
    return D.moduller.filter(function (m) { return m.id === id; })[0];
  }
  function modulAktif(id) { return bizMods().indexOf(id) > -1; }
  function modulShort(id) {
    var m = modulById(id);
    return m ? (m.emoji + ' ' + m.name.split(' ')[0]) : id;
  }
  function bizModChips(id) {
    var arr = state.bizModuller[id] || [];
    return arr.map(function (mid) {
      var m = modulById(mid);
      return m ? '<span class="kchip modchip">' + m.emoji + ' ' + esc(m.name) + '</span>' : '';
    }).join('');
  }
  function modulKullanan(id) {
    return Object.keys(state.bizModuller).filter(function (k) {
      return (state.bizModuller[k] || []).indexOf(id) > -1;
    }).length;
  }
  function bizAylik() {
    return bizMods().reduce(function (t, id) {
      var m = modulById(id);
      return t + (m ? m.price : 0);
    }, 0);
  }
  var DURUM_ADIM = ['Alındı', 'İşlemde', 'Hazır', 'Teslim edildi'];

  function durumTimeline(d) {
    return '<div class="steps">' + DURUM_ADIM.map(function (x, i) {
      return '<div class="step' + (i <= d ? ' on' : '') + '">' +
        (i <= d ? icon('check', 11) : '<i class="sdot"></i>') + '<span>' + x + '</span></div>';
    }).join('') + '</div>';
  }

  function modulCard(m) {
    var on = modulAktif(m.id);
    var talep = state.modulTalep[m.id] || 0;
    var uygun = (m.for || []).indexOf('Tüm işletmeler') > -1 ||
      (m.for || []).indexOf(bizRow().kind) > -1;
    var kullanan = modulKullanan(m.id);
    return '<article class="card mod' + (uygun ? ' uygun' : '') + '">' +
        '<div class="mod-h"><span class="mod-e">' + m.emoji + '</span>' +
          '<div><b>' + esc(m.name) + '</b><small>' + esc(m.dur) + ' · ₺' + m.price + '/ay' +
            (kullanan ? ' · ' + kullanan + ' işletme kullanıyor' : '') + '</small></div>' +
          (on ? '<span class="adm-badge open">Aktif</span>' : uygun ? '<span class="adm-badge uygun-b">Sana uygun</span>' : '') +
        '</div>' +
        '<p class="mod-d">' + esc(m.desc) + '</p>' +
        '<div class="mod-f">' + m.features.map(function (f) {
          return '<span class="kchip">' + esc(f) + '</span>';
        }).join('') + '</div>' +
        '<p class="mod-for">Kimler için: ' + m.for.map(esc).join(' · ') + '</p>' +
        '<div class="mod-a">' +
          (on
            ? '<button class="btn btn-ghost btn-sm" data-action="modul-kapat" data-id="' + m.id + '">Modülü kapat</button>'
            : m.dur === 'Yayında'
              ? '<button class="btn btn-primary btn-sm" data-action="modul-al" data-id="' + m.id + '">' +
                  'Satın al · ₺' + m.price + '/ay</button>'
              : '<button class="btn btn-ghost btn-sm" data-action="modul-talep" data-id="' + m.id + '">Talep et</button>' +
                (talep ? '<span class="mod-talep">' + talep + ' işletme istedi</span>' : '')) +
        '</div>' +
      '</article>';
  }

  function viewModuller() {
    if (bizMode() && !bizPerm('moduller')) return yetkiYok('moduller');
    var aktif = bizMods();
    return '' +
      '<div class="page-h"><div><p class="crumb">' + esc(bizRow().name) + ' · modüller</p>' +
        '<h1>Modül mağazası</h1></div>' +
        '<span class="count">' + aktif.length + ' aktif</span></div>' +
      '<p class="lead-p">Modüller aylık abonelik. İstediğin an açıp kapatabilirsin; ' +
        'sadece açık modüllerin ekranı işletme panelinde görünür.</p>' +
      '<section class="card pad mod-sum">' +
        '<div class="rv-panel-h"><h3>Aktif modüller</h3>' +
          '<span class="count">₺' + bizAylik() + '/ay</span></div>' +
        '<div class="rv-chips">' + (aktif.length ? aktif.map(function (id) {
          var m = modulById(id);
          return m ? '<span class="rv-chip sm on"><b>' + m.emoji + ' ' + esc(m.name) + '</b>' +
            '<small>₺' + m.price + '/ay</small></span>' : '';
        }).join('') : '<span class="muted">Henüz modül açmadın. Randevu veya durum takibi ile başla.</span>') + '</div>' +
      '</section>' +
      '<div class="mods-grid">' + D.moduller.map(modulCard).join('') + '</div>' +
      '<p class="scope-note">' + icon('lock', 13) +
        ' Demo: satın alma anında aktifleşir, ödeme alınmaz. Gerçek üründe abonelik + fatura gerekir.</p>';
  }

  function durumPanel(s) {
    var isler = state.isler.filter(function (x) { return x.biz === s.id; });
    var acik = isler.filter(function (x) { return x.durum < 3; });
    return '<section class="card pad">' +
        '<div class="rv-panel-h"><h3>İş emirleri</h3>' +
          '<span class="count">' + isler.length + ' kayıt · ' + acik.length + ' açık</span></div>' +
        '<p class="lead-p" style="margin:-2px 0 12px">Müşteri <b>iş emri koduyla</b> durum sorgular: ' +
          '<b>' + DURUM_ADIM.join(' → ') + '</b>. Durumu ilerletince sakine bildirim gider.</p>' +
        (isler.length
          ? '<div class="adm-rows">' + isler.map(function (x) {
              return '<div class="adm-row"><div class="adm-r-b"><b>' + esc(x.kod) + ' · ' + esc(x.musteri) + '</b>' +
                  '<small>' + esc(x.is_) + ' · ' + esc(x.fiyat) + ' · ' + esc(x.tarih) + '</small></div>' +
                '<span class="badge-st' + (x.durum >= 3 ? ' ok' : '') + '">' + DURUM_ADIM[x.durum] + '</span>' +
                (x.durum < 3 ? '<button class="btn btn-primary btn-xs" data-action="is-ilerlet" data-id="' + x.id + '">İlerlet</button>' : '') +
                '<button class="btn btn-ghost btn-xs" data-action="is-msg" data-n="' + esc(x.musteri) + '" title="Müşteriye mesaj">' +
                  icon('msg', 13) + '</button>' +
              '</div>';
            }).join('') + '</div>'
          : '<p class="muted">Henüz iş emri yok.</p>') +
        (state.isForm.open
          ? '<div class="is-form">' +
              '<input class="inp" data-bind="is-musteri" maxlength="40" placeholder="Müşteri adı" value="' + esc(state.isForm.musteri) + '">' +
              '<input class="inp" data-bind="is-is" maxlength="60" placeholder="İş (örn. pantolon paça)" value="' + esc(state.isForm.is) + '">' +
              '<input class="inp" data-bind="is-fiyat" maxlength="12" placeholder="Ücret (örn. 120 ₺)" value="' + esc(state.isForm.fiyat) + '">' +
              '<button class="btn btn-primary btn-sm" data-action="is-add">Ekle</button>' +
              '<button class="btn btn-ghost btn-sm" data-action="is-close">Vazgeç</button>' +
            '</div>'
          : '<button class="btn btn-ghost btn-sm" data-action="is-open">+ Yeni iş emri</button>') +
      '</section>';
  }

  function viewDurum() {
    var mine = state.isler.filter(function (x) { return x.musteri === me().display; });
    var sonuc = state.durumSonuc
      ? state.isler.filter(function (x) { return x.kod === state.durumSonuc; })[0] : null;
    return '' +
      '<div class="page-h"><div><p class="crumb">' + esc(state.hood.name) + ' · durum takibi</p>' +
        '<h1>İş durumu</h1></div>' +
        '<span class="count">' + mine.length + ' işim</span></div>' +
      '<section class="card pad">' +
        '<h3>İş emri kodu ile sorgula</h3>' +
        '<p class="lead-p" style="margin:-2px 0 10px">Terzi, oto servis, teknik servis gibi işletmeler ' +
          'eşyanı teslim alırken bir kod verir. Kodu gir, hangi aşamada olduğunu gör.</p>' +
        '<div class="kod-row">' +
          '<input class="inp" data-bind="durum-kod" maxlength="12" placeholder="Örn. TF-1042" value="' + esc(state.durumKod) + '">' +
          '<button class="btn btn-primary btn-sm" data-action="durum-sorgu">Sorgula</button>' +
        '</div>' +
        (sonuc
          ? '<div class="kod-sonuc"><div class="rv-panel-h"><b>' + esc(sonuc.kod) + ' · ' + esc(sonuc.is_) + '</b>' +
              '<span class="count">' + esc(sonuc.musteri) + '</span></div>' + durumTimeline(sonuc.durum) +
              '<p class="comp-note">' + icon('store', 13) + ' ' + esc(bizName(sonuc.biz)) + ' · ' + esc(sonuc.fiyat) + '</p></div>'
          : (state.durumSonuc ? '<p class="muted">Bu kodla iş emri bulunamadı.</p>' : '')) +
      '</section>' +
      (mine.length
        ? '<section class="card pad"><h3>İşlerim</h3><div class="adm-rows">' + mine.map(function (x) {
            return '<div class="adm-row"><div class="adm-r-b"><b>' + esc(x.kod) + ' · ' + esc(x.is_) + '</b>' +
                '<small>' + esc(bizName(x.biz)) + ' · ' + esc(x.fiyat) + '</small></div>' +
                '<span class="badge-st' + (x.durum >= 3 ? ' ok' : '') + '">' + DURUM_ADIM[x.durum] + '</span></div>';
          }).join('') + '</div>' +
          '<p class="scope-note">' + icon('lock', 13) +
            ' Durum sorgusu yalnızca kendi işlerini ve girdiğin kodu gösterir; işletmenin diğer müşterileri görünmez.</p>' +
        '</section>'
        : '');
  }

  function bizName(id) {
    var b = find(D.esnaf, id);
    return b ? b.name : 'İşletme';
  }

  /* sakin: işletme modüllerini kendi sayfasına ekle                     */
  /* ------------------------------------------------------------------ */
  var SM_MODS = ['randevu', 'durum'];
  function smHas(bizId, modId) {
    return state.sakinModuller.some(function (x) { return x.bizId === bizId && x.modId === modId; });
  }
  function smAdd(bizId, modId) {
    if (SM_MODS.indexOf(modId) < 0) return false;
    if (smHas(bizId, modId)) return false;
    state.sakinModuller.push({ bizId: bizId, modId: modId });
    var b = find(D.esnaf, bizId) || find(D.hizmet, bizId);
    var m = modulById(modId);
    audit('sakin-modul-ekle', bizId + ':' + modId);
    save();
    toast((b ? b.name : 'İşletme') + ' · ' + (m ? m.name : modId) + ' modülünü sayfana ekledin.');
    return true;
  }
  function smRemove(bizId, modId) {
    state.sakinModuller = state.sakinModuller.filter(function (x) {
      return !(x.bizId === bizId && x.modId === modId);
    });
    save();
    toast('Modül sayfandan kaldırıldı.');
  }
  function smItems() {
    return state.sakinModuller.map(function (x) {
      var b = find(D.esnaf, x.bizId) || find(D.hizmet, x.bizId);
      var m = modulById(x.modId);
      return (b && m) ? { biz: b, mod: m } : null;
    }).filter(Boolean);
  }
  function smRandevu(bizId) {
    return state.randevular.filter(function (a) {
      return a.mine && (a.biz || 'e1') === bizId && a.durum !== 'iptal';
    }).sort(function (a, b) {
      if (a.day !== b.day) return a.day < b.day ? -1 : 1;
      return a.time < b.time ? -1 : 1;
    })[0] || null;
  }
  function smIsler(bizId) {
    return state.isler.filter(function (x) {
      return x.biz === bizId && x.musteri === me().display;
    });
  }

  function rvFor(bizId2) {
    if (!state.rvByBiz) state.rvByBiz = {};
    if (!state.rvByBiz[bizId2]) {
      var cfg = rvCfgFor(bizId2);
      state.rvByBiz[bizId2] = {
        day: 'bugun',
        service: (cfg.services[0] || {}).id || 'sac',
        staff: (cfg.staff[0] || {}).id || 'hasan',
        time: null
      };
    }
    return state.rvByBiz[bizId2];
  }

  function smRandevuInline(biz) {
    var c = rvCfg(biz.id);
    var st = rvFor(biz.id);
    var svc = rvService(st.service, biz.id), staff = rvStaff(st.staff, biz.id);
    var day = c.days.filter(function (x) { return x.id === st.day; })[0] || c.days[0];
    var mine = state.randevular.filter(function (a) {
      return a.mine && (a.biz || 'e1') === biz.id && a.durum !== 'iptal';
    });
    return '<div class="rv-inline">' +
        (mine.length
          ? '<p class="rv-now">' + icon('calendar', 13) + ' Randevun: <b>' +
              esc(mine[0].day === 'bugun' ? 'Bugün' : mine[0].day === 'yarin' ? 'Yarın' : 'Cumartesi') + ' ' +
              mine[0].time + '</b> · ' +
              (mine[0].durum === 'onayli' ? 'onaylandı' : 'onay bekliyor') + '</p>'
          : '') +
        '<div class="rv-lbl">Hizmet</div>' +
        '<div class="rv-chips">' + c.services.map(function (x) {
          return '<button class="rv-chip' + (st.service === x.id ? ' on' : '') + '" data-action="rv-i-service" data-b="' + biz.id +
            '" data-s="' + x.id + '"><b>' + esc(x.name) + '</b><small>' + x.min + ' dk · ' + esc(x.price) + '</small></button>';
        }).join('') + '</div>' +
        '<div class="rv-lbl">Kim ilgilenecek</div>' +
        '<div class="rv-chips">' + c.staff.map(function (x) {
          return '<button class="rv-chip sm' + (st.staff === x.id ? ' on' : '') + '" data-action="rv-i-staff" data-b="' + biz.id +
            '" data-s="' + x.id + '"><b>' + esc(x.name) + '</b></button>';
        }).join('') + '</div>' +
        '<div class="rv-lbl">Gün</div>' +
        '<div class="rv-days">' + c.days.map(function (x) {
          return '<button class="rv-day' + (st.day === x.id ? ' on' : '') + '" data-action="rv-i-day" data-b="' + biz.id +
            '" data-d="' + x.id + '"><b>' + esc(x.name) + '</b><small>' + esc(x.sub) + '</small></button>';
        }).join('') + '</div>' +
        '<div class="rv-lbl">Saat · ' + esc(day.name) + ' · ' + esc(staff.name) + '</div>' +
        '<div class="slots inline">' + c.hours.map(function (h) {
          var taken = rvTakenFor(biz.id, st.day, st.staff, h);
          return '<button class="slot' + (taken ? ' dolu' : (st.time === h ? ' on' : '')) + '"' +
            (taken ? ' disabled' : ' data-action="rv-i-slot" data-b="' + biz.id + '" data-t="' + h + '"') + '>' +
            h + (taken ? '<small>dolu</small>' : '') + '</button>';
        }).join('') + '</div>' +
        '<div class="rv-sum"><div><b>' + (st.time ? esc(day.name) + ' ' + st.time : 'Saat seç') + '</b>' +
          '<small>' + esc(svc.name) + ' · ' + svc.min + ' dk · ' + esc(svc.price) + ' · ' + esc(staff.name) + '</small></div>' +
          '<button class="btn btn-primary btn-sm" data-action="rv-i-send" data-b="' + biz.id + '"' +
            (st.time ? '' : ' disabled') + '>Randevu al</button></div>' +
      '</div>';
  }

  function smDurumInline(biz) {
    var mine = smIsler(biz.id);
    return '<div class="rv-inline">' +
        '<div class="rv-lbl">İş emri kodu ile sorgula</div>' +
        '<div class="kod-row"><input class="inp" data-bind="durum-kod" maxlength="12" placeholder="Örn. TF-1042" value="' +
          esc(state.durumKod) + '"><button class="btn btn-primary btn-sm" data-action="durum-sorgu">Sorgula</button></div>' +
        (state.durumSonuc
          ? (function () {
              var f = state.isler.filter(function (x) { return x.kod === state.durumSonuc; })[0];
              if (!f) return '<p class="muted">Bu kodla iş emri bulunamadı.</p>';
              return '<div class="kod-sonuc"><div class="rv-panel-h"><b>' + esc(f.kod) + ' · ' + esc(f.is_) + '</b>' +
                '<span class="badge-st' + (f.durum >= 3 ? ' ok' : '') + '">' + DURUM_ADIM[f.durum] + '</span></div>' +
                durumTimeline(f.durum) + '</div>';
            })()
          : '') +
        (mine.length
          ? mine.map(function (x) {
              return '<div class="sm-order"><div class="rv-panel-h"><b>' + esc(x.kod) + ' · ' + esc(x.is_) + '</b>' +
                '<span class="badge-st' + (x.durum >= 3 ? ' ok' : '') + '">' + DURUM_ADIM[x.durum] + '</span></div>' +
                durumTimeline(x.durum) + '</div>';
            }).join('')
          : '<p class="comp-note">' + icon('store', 13) + ' Bu işletmede kayıtlı iş emrin yok.</p>') +
      '</div>';
  }

  var GOREV_LBL = ['Bekliyor', 'İşlemde', 'Bitti'];
  function userByNo(no) {
    if (!no) return null;
    var nn = String(no).trim().toUpperCase();
    if (me().userNo && me().userNo === nn) return { no: nn, name: me().display, sehir: state.hood.il, not: 'Bu hesap' };
    var u = (state.yeniSakinler || []).filter(function (x) { return x.no === nn; })[0];
    if (u) return u;
    u = D.kullanicilar.filter(function (x) { return x.no === nn; })[0];
    if (u) return u;
    var dk = Object.keys(DEMO_ACCOUNTS || {}).filter(function (k) {
      var a = DEMO_ACCOUNTS[k];
      return a && String(a.userNo || '').toUpperCase() === nn;
    })[0];
    if (dk) return { no: nn, name: DEMO_ACCOUNTS[dk].display, sehir: state.hood.il, not: 'Demo hesap' };
    var pp = state.personel.filter(function (x) { return x.userNo === nn; })[0];
    return pp ? { no: pp.userNo, name: pp.name, sehir: pp.sehir || '' } : null;
  }
  function perList(bizId2) {
    return state.personel.filter(function (x) { return x.bizId === bizId2; });
  }
  function perOf(userNo, bizId2) {
    if (!userNo) return [];
    return state.personel.filter(function (x) {
      return x.userNo === userNo && (!bizId2 || x.bizId === bizId2);
    });
  }
  function perBiz(id) { return find(D.esnaf, id) || find(D.hizmet, id) || bizRow(); }
  function gorevFor(bizId2, userNo) {
    return state.gorevler.filter(function (g) {
      return g.bizId === bizId2 && (!userNo || g.userNo === userNo);
    });
  }
  function mesaiFor(bizId2, userNo) {
    return state.mesaiTalepleri.filter(function (m) {
      return m.bizId === bizId2 && (!userNo || m.userNo === userNo);
    });
  }
  function gorevRow(g, bizSide) {
    var pp = state.personel.filter(function (x) { return x.bizId === g.bizId && x.userNo === g.userNo; })[0];
    var upd = (g.updates || []).map(function (u) {
      return '<li><b>' + esc(u.by || '') + '</b> ' + esc(u.t || '') + ' — ' + esc(u.note || '') + '</li>';
    }).join('');
    var next = g.durum < 2
      ? '<button class="btn btn-primary btn-xs" data-action="gorev-durum" data-id="' + g.id +
        '" data-d="' + (g.durum + 1) + '">' + (g.durum === 0 ? 'İşleme al' : 'Bitti olarak işaretle') + '</button>'
      : '<span class="task-done">' + icon('check', 12) + 'Tamamlandı</span>';
    return '<div class="task">' +
        '<div class="task-h"><span class="task-st' + g.durum + '">' + GOREV_LBL[g.durum] + '</span>' +
          '<b>' + esc(g.title) + '</b><small>' + esc(g.due || '') +
          (bizSide && pp ? ' · ' + esc(pp.name) + ' (' + esc(g.userNo) + ')' : '') + '</small></div>' +
        (g.desc ? '<p>' + esc(g.desc) + '</p>' : '') +
        (upd ? '<ul class="task-up">' + upd + '</ul>' : '') +
        '<div class="task-a">' + next + '</div>' +
      '</div>';
  }

  /* bildirimler & mesajlar                                              */
  /* ------------------------------------------------------------------ */
  function audOf(u) {
    u = u || me();
    if (!u) return 'sakin';
    if (u.account === 'İşletme') return 'isletme';
    if (u.account === 'sakin') return 'sakin';
    return 'kurum';
  }
  function notifList() {
    var a = audOf();
    return state.bildirimler.filter(function (x) {
    return (x.aud || 'sakin') === a && (!x.to || x.to === (me() && me().userNo));
  });
  }
  function notifUnread() {
    return notifList().filter(function (x) { return !x.read; }).length;
  }
  function followsType(t) { return (state.followTypes || []).indexOf(t) > -1; }
  function followsBiz(id) { return (state.followBiz || []).indexOf(id) > -1; }
  function followBizBtn(id) {
    var on = followsBiz(id);
    return '<button class="followbtn' + (on ? ' on' : '') + '" data-action="follow-biz" data-b="' + id + '">' +
      icon('bell', 12) + (on ? 'Takipte' : 'Takip et') + '</button>';
  }
  function icsFor(e) {
    function pad(x) { return ('0' + x).slice(-2); }
    var date = e.date || '2026-12-05';
    var time = (e.time || '10:00').replace(':', '');
    var stamp = date.replace(/-/g, '') + 'T' + time + '00';
    function clean(x) { return String(x || '').replace(/[\r\n,;]/g, ' '); }
    return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Mahallem//TR', 'CALSCALE:GREGORIAN',
      'BEGIN:VEVENT', 'UID:' + e.id + '@mahallem', 'DTSTAMP:' + stamp, 'DTSTART:' + stamp,
      'DTEND:' + stamp, 'SUMMARY:' + clean(e.title), 'LOCATION:' + clean(e.place),
      'DESCRIPTION:' + clean(e.note || 'Mahallem mahalle etkinliği'),
      'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
  }
  function downloadIcs(e) {
    try {
      var blob = new Blob([icsFor(e)], { type: 'text/calendar;charset=utf-8' });
      var a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'mahallem-' + e.id + '.ics';
      document.body.appendChild(a);
      a.click();
      setTimeout(function () { URL.revokeObjectURL(a.href); if (a.parentNode) a.parentNode.removeChild(a); }, 1200);
      toast('Takvim dosyası indirildi (.ics) · takvim uygulamanda açabilirsin.');
    } catch (err) { toast('Takvim dosyası oluşturulamadı.'); }
  }

  function notifAdd(aud, kind, text, view, to) {
    if (state.notifPref === 'sessiz') return;
    state.bildirimler.unshift({
      id: 'n' + Date.now() + Math.random().toString(16).slice(2, 6),
      aud: aud, kind: kind, text: text, to: to || null,
      at: (state.notifPref === 'gunluk' ? 'günlük özet · ' : '') + 'az önce',
      read: false, view: view || 'bildirim'
    });
    if (state.bildirimler.length > 60) state.bildirimler.length = 60;
  }
  function threadlerUnread() {
    return state.threadler.reduce(function (t, th) { return t + (th.unread || 0); }, 0);
  }
  function threadById(id) {
    return state.threadler.filter(function (t) { return t.id === id; })[0] || null;
  }
  function navBadge(v) {
    var c = 0;
    if (v === 'bildirim') c = notifUnread();
    if (v === 'mesajlar') c = threadlerUnread();
    if (v === 'gruplar' && state.user) c = grupInvitesForMe().length;
    return c ? '<i class="nbadge">' + (c > 9 ? '9+' : c) + '</i>' : '';
  }
  function startThread(withName, withType, emoji) {
    var t = state.threadler.filter(function (x) { return x.with === withName && x.type === withType; })[0];
    if (!t) {
      t = { id: 't' + Date.now(), with: withName, type: withType, emoji: emoji || '💬', unread: 0, messages: [] };
      state.threadler.unshift(t);
    }
    t.unread = 0;
    state.msgOpen = t.id;
    state.msgDraft = '';
    state.view = 'mesajlar';
    save(); render();
  }
  var N_ICON = { randevu: 'calendar', mesaj: 'msg', duyuru: 'shield', etkinlik: 'calendar', rapor: 'alert' };

  function viewSakinModuller() {
    var items = smItems();
    var eklenebilir = D.esnaf.filter(function (b) {
      var mods = state.bizModuller[b.id] || [];
      return mods.some(function (mid) { return SM_MODS.indexOf(mid) > -1 && !smHas(b.id, mid); });
    });
    return '' +
      '<div class="page-h"><div><p class="crumb">' + esc(state.hood.name) + ' · modüllerim</p>' +
        '<h1>Modüllerim</h1></div>' +
        '<span class="count">' + items.length + ' modül</span></div>' +
      '<p class="lead-p">İşletmelerin modüllerini kendi sayfana ekle: randevu almak veya iş durumunu ' +
        'görmek için her seferinde işletmenin sayfasına girmen gerekmez.</p>' +

      (items.length
        ? '<div class="mymods">' + items.map(function (it) {
            var isRv = it.mod.id === 'randevu';
            return '<article class="card bm mymod">' +
                '<div class="bm-h"><span class="bm-e">' + it.biz.emoji + '</span>' +
                  '<div><b>' + esc(it.biz.name) + '</b><small>' + it.mod.emoji + ' ' + esc(it.mod.name) +
                  ' · ' + esc(it.biz.kind) + '</small></div>' +
                  '<button class="btn btn-ghost btn-xs mymod-x" data-action="sm-remove" data-b="' + it.biz.id +
                    '" data-m="' + it.mod.id + '">Kaldır</button></div>' +
                (isRv ? smRandevuInline(it.biz) : smDurumInline(it.biz)) +
              '</article>';
          }).join('') + '</div>'
        : '<section class="card pad"><h3>Henüz modül eklemedin</h3>' +
          '<p class="lead-p">Aşağıdan bir işletmenin modülünü ekleyebilirsin; sayfanda kısayol olarak görünür.</p>' +
          '<button class="btn btn-primary btn-sm" data-action="goto" data-view="isletmeler">İşletmelere git</button></section>') +

      (perOf(me().userNo).length
        ? '<h2 class="sec-h">Personel olduğun işletmeler</h2>' +
          '<p class="lead-p">İşletmenin sana atadığı personel modülleri. Vardiyanı görür, görev durumunu ' +
            'güncellersin, izin talebi açabilirsin. Bu alan yalnızca işletme ile senin aranda.</p>' +
          perOf(me().userNo).map(function (pp) {
            var b = perBiz(pp.bizId), mods = pp.mods || [];
            return '<article class="card perstaff">' +
                '<div class="per-h"><span class="per-e">' + b.emoji + '</span>' +
                  '<div><b>' + esc(b.name) + '</b><small>' + esc(pp.role) + ' · ' + esc(pp.userNo) + '</small></div>' +
                  '<span class="pill ok">Personel</span></div>' +
                (mods.indexOf('vardiya') > -1
                  ? '<div class="per-block"><b>Vardiyam</b><div class="shifts">' +
                    ((pp.vardiya || []).length ? pp.vardiya.map(function (v) {
                      return '<span class="shift">' + esc(v) + '</span>';
                    }).join('') : '<span class="muted">Vardiya girilmedi.</span>') + '</div></div>' : '') +
                (mods.indexOf('atama') > -1
                  ? '<div class="per-block"><b>Görevlerim</b>' + (function () {
                      var gs = gorevFor(pp.bizId, pp.userNo);
                      return gs.length ? gs.map(function (g) { return gorevRow(g); }).join('')
                        : '<p class="muted">Açık görev yok.</p>';
                    })() + '</div>' : '') +
                (mods.indexOf('mesai') > -1
                  ? '<div class="per-block"><b>İzin</b>' + (function () {
                      var ms = mesaiFor(pp.bizId, pp.userNo);
                      return ms.map(function (m) {
                        return '<div class="leave"><div><b>' + esc(m.gun) + ' · ' + esc(m.tip) + '</b>' +
                          '<small>' + esc(m.not || '') + '</small></div>' +
                          '<span class="task-st' + (m.durum === 'onaylandi' ? '2' : m.durum === 'reddedildi' ? 'red' : '0') + '">' +
                          (m.durum === 'bekliyor' ? 'Onay bekliyor' : m.durum === 'onaylandi' ? 'Onaylandı' : 'Reddedildi') +
                          '</span></div>';
                      }).join('') +
                        '<button class="btn btn-ghost btn-xs" data-action="mesai-talebi" data-biz="' + pp.bizId + '">İzin talebi aç</button>';
                    })() + '</div>' : '') +
              '</article>';
          }).join('')
        : '') +
      '<h2 class="sec-h">Modül ekle</h2>' +
      '<p class="lead-p">Mahalle işletmelerinin açık modülleri. Eklediğinde modül yalnızca bu sayfada, widget olarak görünür.</p>' +
      '<div class="sm-list">' + (eklenebilir.length ? eklenebilir.map(function (b) {
        return (state.bizModuller[b.id] || []).filter(function (mid) {
          return SM_MODS.indexOf(mid) > -1 && !smHas(b.id, mid);
        }).map(function (mid) {
          var m = modulById(mid);
          if (!m) return '';
          return '<div class="card sm-row">' +
              '<span class="rv-emoji sm">' + b.emoji + '</span>' +
              '<div class="sm-b"><b>' + esc(b.name) + '</b><small>' + m.emoji + ' ' + esc(m.name) +
                ' · ' + esc(b.kind) + ' · ' + esc(b.addr) + '</small></div>' +
              '<button class="btn btn-ghost btn-sm" data-action="sm-add" data-b="' + b.id +
                '" data-m="' + mid + '">+ Ekle</button>' +
            '</div>';
        }).join('');
      }).join('') : '<p class="muted">Eklenecek yeni modül kalmadı.</p>') + '</div>' +
      '<p class="scope-note">' + icon('lock', 13) +
        ' Modüller yalnızca senin sayfanda görünür; işletmeye ek bilgi gönderilmez. İstediğin an kaldır.</p>';
  }

  function viewBildirim() {
    var list = notifList();
    var unread = notifUnread();
    return '' +
      '<div class="page-h"><div><p class="crumb">' + esc(state.hood.name) + ' · bildirimler</p>' +
        '<h1>Bildirimler</h1></div>' +
        '<span class="count">' + unread + ' okunmamış</span></div>' +
      '<p class="lead-p">Randevu, mesaj ve kurum duyurularının bildirimi burada toplanır. ' +
        'Komşular birbirine bildirim gönderemez.</p>' +
      '<div class="notifband ' + (state.notifPref === 'sessiz' ? 'off' : state.notifPref === 'gunluk' ? 'ozet' : '') + '">' +
        icon(state.notifPref === 'sessiz' ? 'ban' : 'bell', 15) +
        '<div><b>' + (state.notifPref === 'sessiz' ? 'Bildirimler sessize alındı'
          : state.notifPref === 'gunluk' ? 'Günlük özet modundasın'
          : 'Anında bildirim') + '</b><span>' +
          (state.notifPref === 'sessiz' ? 'Yeni bildirim eklenmiyor; mevcut bildirimleri okuyabilirsin.'
            : state.notifPref === 'gunluk' ? 'Bildirimler günde bir kez toplanır; demo listede birikiyor.'
            : 'Randevu ve duyurular anında listelenir.') + '</span></div>' +
        '<button class="linkbtn" data-action="notif-pref" data-m="' + (state.notifPref === 'aninda' ? 'gunluk' : state.notifPref === 'gunluk' ? 'sessiz' : 'aninda') + '">Değiştir</button>' +
      '</div>' +
      '<div class="notif-actions"><button class="btn btn-ghost btn-sm" data-action="notif-demo">Takip ettiğim türden örnek bildirim</button></div>' +
      (unread ? '<div class="notif-actions"><button class="btn btn-ghost btn-sm" data-action="notif-read-all">' +
        'Tümünü okundu işaretle</button></div>' : '') +
      '<div class="notifs">' + (list.length ? list.map(function (x) {
        return '<button class="notif' + (x.read ? '' : ' unread') + '" data-action="notif-read" data-id="' + x.id + '">' +
            '<span class="nf-ic">' + icon(N_ICON[x.kind] || 'bell', 15) + '</span>' +
            '<span class="nf-b"><b>' + esc(x.text) + '</b><small>' + esc(x.at) + '</small></span>' +
            (x.read ? '' : '<span class="nf-dot"></span>') +
          '</button>';
      }).join('')
        : emptyState('Bildirim yok', 'Randevu, mesaj ve duyuru bildirimleri burada görünecek.')) + '</div>' +
      '<p class="scope-note">' + icon('lock', 13) +
        ' Bildirimler yalnızca e-posta ve bu ekranla gelir; SMS veya anlık bildirim yok.</p>';
  }

  function viewMesajlar() {
    var t = state.msgOpen ? threadById(state.msgOpen) : null;
    if (t) {
      return '' +
        '<div class="page-h"><div><p class="crumb">mesajlar</p><h1>' + esc(t.with) + '</h1></div>' +
          '<button class="btn btn-ghost btn-sm" data-action="msg-back">' + icon('arrow', 15) + 'Geri</button></div>' +
        '<section class="card msg-head">' +
          '<span class="rv-emoji">' + t.emoji + '</span>' +
          '<div><b>' + esc(t.with) + '</b><small>' +
            (t.type === 'kurum' ? 'Doğrulanmış kurum' : t.type === 'isletme' ? 'Kayıtlı işletme' : 'Sakin') +
            ' · yalnızca ikiniz görebilirsiniz</small></div>' +
        '</section>' +
        '<div class="msgs">' + t.messages.map(function (m) {
          return '<div class="bubble ' + (m.from === 'me' ? 'me' : 'them') + '">' +
              '<p>' + esc(m.text) + '</p><small>' + esc(m.at) + '</small></div>';
        }).join('') + '</div>' +
        '<section class="card msg-compose">' +
          '<textarea class="inp" rows="2" data-bind="msgdraft" maxlength="500" placeholder="Mesaj yaz…">' +
            esc(state.msgDraft || '') + '</textarea>' +
          '<button class="btn btn-primary btn-sm" data-action="msg-send">Gönder</button>' +
        '</section>' +
        '<p class="scope-note">' + icon('lock', 13) +
          ' Mesajlar yalnızca kurum ve işletmelerle açılır; sakinler birbirine mesaj gönderemez.</p>';
    }
    return '' +
      '<div class="page-h"><div><p class="crumb">' + esc(state.hood.name) + ' · mesajlar</p>' +
        '<h1>Mesajlar</h1></div>' +
        '<span class="count">' + state.threadler.length + ' sohbet</span></div>' +
      '<section class="card pad msg-rule">' +
        '<h3>Kim kime mesaj gönderebilir?</h3>' +
        '<ul class="priv">' +
          '<li>' + icon('check', 13) + 'Kurumlar ve işletmeler sakinlere mesaj gönderebilir</li>' +
          '<li>' + icon('check', 13) + 'Sakinler yalnızca kurumlara ve işletmelere mesaj gönderebilir</li>' +
          '<li>' + icon('x', 13) + 'Sakin ↔ sakin mesajlaşma yok — tanımadığın komşuya ulaşılamaz</li>' +
        '</ul>' +
      '</section>' +
      '<div class="threads">' + (state.threadler.length ? state.threadler.map(function (th) {
        var last = th.messages.length ? th.messages[th.messages.length - 1] : null;
        return '<button class="thread" data-action="msg-open" data-id="' + th.id + '">' +
            '<span class="rv-emoji sm">' + th.emoji + '</span>' +
            '<span class="th-b"><b>' + esc(th.with) + '</b><small>' +
              (last ? esc((last.from === 'me' ? 'Sen: ' : '') + last.text).slice(0, 74) : 'Henüz mesaj yok') +
              '</small></span>' +
            (th.unread ? '<i class="nbadge">' + th.unread + '</i>' : '') +
          '</button>';
      }).join('')
        : emptyState('Sohbet yok', 'Kurum veya işletme kartlarından mesaj başlatabilirsin.')) + '</div>' +
      '<p class="scope-note">' + icon('lock', 13) +
        ' Telefon numarası paylaşılmaz; mesajlar uygulama içinde kalır.</p>';
  }

  /* berber randevu                                                      */
  /* ------------------------------------------------------------------ */
  function rvCfgFor(biz) {
    var base = D.randevu;
    var id = biz || state.rvBiz || 'e1';
    var ov = (D.randevuBiz || {})[id];
    if (!ov) return base;
    return {
      isletmeId: id,
      services: ov.services || base.services,
      staff: ov.staff || base.staff,
      days: base.days,
      hours: ov.hours || base.hours,
      note: ov.note || base.note
    };
  }
  function rvCfg(biz) { return rvCfgFor(biz || state.rvBiz || 'e1'); }
  function rvService(id, biz) {
    var c = rvCfg(biz);
    var l = c.services.filter(function (x) { return x.id === id; });
    return l[0] || c.services[0];
  }
  function rvStaff(id, biz) {
    var c = rvCfg(biz);
    var l = c.staff.filter(function (x) { return x.id === id; });
    return l[0] || c.staff[0];
  }
  function rvTakenFor(biz, day, staff, time) {
    return state.randevular.some(function (a) {
      return (a.biz || 'e1') === biz && a.day === day && a.staff === staff &&
        a.time === time && a.durum !== 'iptal';
    });
  }
  function rvTaken(day, staff, time) { return rvTakenFor(bizId(), day, staff, time); }
  function rvMine() {
    return state.randevular.filter(function (a) { return a.mine; })
      .slice().sort(function (a, b) {
        if (a.day !== b.day) return a.day < b.day ? -1 : 1;
        return a.time < b.time ? -1 : 1;
      });
  }

  function viewRandevu() {
    if (me().account === 'İşletme') {
      return '' +
        '<div class="page-h"><div><p class="crumb">randevu</p><h1>Randevu yönetimi</h1></div></div>' +
        '<section class="card pad">' +
          '<h3>Bu ekran sakinler için</h3>' +
          '<p class="lead-p">Akış şöyle: <b>randevuyu sakin alır</b>, <b>işletme onaylar</b>. ' +
            'Sen işletme hesabındasın; gelen talepleri panelden yönetir, kapıdaki müşteriyi walk-in olarak eklersin.</p>' +
          '<div class="demo-btns">' +
            '<button class="btn btn-primary btn-sm" data-action="goto" data-view="isletme">Gelen randevulara git</button>' +
            '<button class="btn btn-ghost btn-sm" data-action="rv-link">Randevu bağlantısını kopyala</button>' +
          '</div>' +
        '</section>' +
        '<p class="scope-note">' + icon('lock', 13) +
          ' Sakinler bu bağlantıyı kendi ekranından açar; senin hesabından randevu alınmaz.</p>';
    }
    var bizIdCurrent = state.rvBiz || 'e1';
    var rv = rvFor(bizIdCurrent), c = rvCfg(bizIdCurrent);
    var svc = rvService(rv.service, bizIdCurrent), st = rvStaff(rv.staff, bizIdCurrent);
    var day = c.days.filter(function (x) { return x.id === rv.day; })[0] || c.days[0];
    var mine = rvMine();
    var biz = find(D.esnaf, bizIdCurrent) || find(D.esnaf, 'e1');
    return '' +
      '<div class="page-h"><div><p class="crumb">' + esc(state.hood.name) + ' · randevu</p>' +
        '<h1>' + esc(biz.name) + ' randevusu</h1></div>' +
        '<span class="count">' + mine.length + ' randevun</span></div>' +

      '<section class="card rv-head">' +
        '<div class="rv-biz"><span class="rv-emoji">' + esc(biz.emoji || '💈') + '</span>' +
          '<div><b>' + esc(biz.name) + '</b><small>' + esc(biz.kind) + ' · ' + esc(biz.addr) +
          ' · ' + esc(biz.since) + '’ten beri</small></div>' +
          '<span class="rv-trust">' + trustChips('b:' + biz.id, 2) + '</span></div>' +
        '<p class="lead-p" style="margin:10px 0 0">' + esc(c.note) + '</p>' +
      '</section>' +

      '<section class="card pad">' +
        '<h3>Hizmet</h3>' +
        '<div class="rv-chips">' + c.services.map(function (x) {
          return '<button class="rv-chip' + (rv.service === x.id ? ' on' : '') +
            '" data-action="rv-service" data-s="' + x.id + '"><b>' + esc(x.name) + '</b>' +
            '<small>' + x.min + ' dk · ' + esc(x.price) + '</small></button>';
        }).join('') + '</div>' +
        '<h3 style="margin-top:18px">Kim ilgilenecek</h3>' +
        '<div class="rv-chips">' + c.staff.map(function (x) {
          return '<button class="rv-chip sm' + (rv.staff === x.id ? ' on' : '') +
            '" data-action="rv-staff" data-s="' + x.id + '"><b>' + esc(x.name) + '</b></button>';
        }).join('') + '</div>' +
      '</section>' +

      '<section class="card pad">' +
        '<h3>Gün</h3>' +
        '<div class="rv-days">' + c.days.map(function (x) {
          return '<button class="rv-day' + (rv.day === x.id ? ' on' : '') +
            '" data-action="rv-day" data-d="' + x.id + '"><b>' + esc(x.name) + '</b>' +
            '<small>' + esc(x.sub) + '</small></button>';
        }).join('') + '</div>' +
        '<h3 style="margin-top:18px">Saat <span class="muted">· ' + esc(day.name) + ' · ' + esc(st.name) + '</span></h3>' +
        '<div class="slots">' + c.hours.map(function (h) {
          var taken = rvTakenFor(state.rvBiz || 'e1', rv.day, rv.staff, h);
          return '<button class="slot' + (taken ? ' dolu' : (rv.time === h ? ' on' : '')) + '"' +
            (taken ? ' disabled' : ' data-action="rv-slot" data-t="' + h + '"') + '>' +
            h + (taken ? '<small>dolu</small>' : '') + '</button>';
        }).join('') + '</div>' +
      '</section>' +

      '<div class="rv-sum">' +
        '<div><b>' + (rv.time ? esc(day.name) + ' ' + rv.time : 'Saat seç') + '</b>' +
          '<small>' + esc(svc.name) + ' · ' + svc.min + ' dk · ' + esc(st.name) + ' · ' + esc(svc.price) + '</small></div>' +
        '<button class="btn btn-primary btn-sm" data-action="rv-send"' + (rv.time ? '' : ' disabled') +
          '>Randevu al</button>' +
      '</div>' +

      (mine.length
        ? '<section class="card pad"><h3>Randevularım</h3><div class="adm-rows">' + mine.map(function (a) {
            var d2 = c.days.filter(function (x) { return x.id === a.day; })[0] || c.days[0];
            return '<div class="adm-row' + (a.durum === 'iptal' ? ' off' : '') + '">' +
                '<div class="adm-r-b"><b>' + esc(d2.name) + ' ' + a.time + ' · ' +
                esc(rvService(a.service, a.biz || 'e1').name) + '</b><small>' + esc(rvStaff(a.staff, a.biz || 'e1').name) + ' · ' +
                (a.durum === 'onayli' ? '<span class="rv-ok-text">✓ onaylandı</span>'
                  : a.durum === 'iptal' ? 'işletme iptal etti' : 'onay bekliyor') + '</small></div>' +
              (a.durum === 'iptal' ? '<span class="adm-badge">İptal</span>'
                : '<button class="btn btn-ghost btn-xs" data-action="rv-cancel" data-id="' + a.id + '">İptal et</button>') +
              '</div>';
          }).join('') + '</div></section>'
        : '') +

      '<p class="scope-note">' + icon('lock', 13) +
        ' Randevu yalnızca görünen adın ve e-postan ile alınır; telefon numarası istenmez. ' +
        'İşletme iptal ederse e-posta ile haber verilir.</p>';
  }

  function rvPanel(s) {
    var bId = bizId();
    var c = rvCfg(bId);
    var day = state.rvBizDay || 'bugun';
    var staff = state.rvBizStaff;
    if (!staff || !c.staff.some(function (x) { return x.id === staff; })) staff = c.staff[0].id;
    var dayObj = c.days.filter(function (d) { return d.id === day; })[0] || c.days[0];
    var list = state.randevular.filter(function (a) {
      return (a.biz || 'e1') === bizId() && a.day === day && a.staff === staff && a.durum !== 'iptal';
    }).slice().sort(function (a, b) { return a.time < b.time ? -1 : 1; });
    var bekleyen = list.filter(function (a) { return a.durum === 'bekliyor'; });
    return '<section class="card pad">' +
        '<div class="rv-panel-h"><h3>Gelen randevular</h3>' +
          '<span class="count">' + list.length + ' kayıt · ' + bekleyen.length + ' onay bekliyor</span></div>' +
        '<p class="lead-p" style="margin:-2px 0 12px">Randevuyu sakin alır; burada <b>onaylarsın</b> ya da iptal edersin. ' +
          'Kapıya gelen müşteriyi <b>boş kutuya dokunarak</b> hemen ekleyebilirsin.</p>' +
        '<div class="land-cta-row" style="margin:-4px 0 12px">' +
          '<button class="btn btn-ghost btn-sm" data-action="rv-remind">' + icon('bell', 14) + 'Yarın için hatırlatma gönder</button>' +
          '<span class="softpill">Gelmedi (no-show): ' + ((state.noShow || {})[bizId()] || 0) + '</span></div>' +

        '<div class="rv-days rv-days-biz">' + c.days.map(function (d) {
          return '<button class="rv-day' + (day === d.id ? ' on' : '') +
            '" data-action="rv-bday" data-d="' + d.id + '"><b>' + esc(d.name) + '</b>' +
            '<small>' + esc(d.sub) + '</small></button>';
        }).join('') + '</div>' +

        '<div class="rv-chips rv-staff-chips">' + c.staff.map(function (x) {
          return '<button class="rv-chip sm' + (staff === x.id ? ' on' : '') +
            '" data-action="rv-bstaff" data-s="' + x.id + '"><b>' + esc(x.name) + '</b></button>';
        }).join('') + '</div>' +

        (list.length
          ? '<div class="adm-rows">' + list.map(function (a) {
              var svc = rvService(a.service, bId);
              return '<div class="adm-row"><div class="adm-r-b">' +
                  '<button class="apt-n" data-action="appt-open" data-id="' + a.id + '" title="Müşteri detayı">' +
                    a.time + ' · ' + esc(a.who) + (a.walkin ? ' · walk-in' : '') +
                  '</button>' +
                  '<small>' + esc(svc.name) + ' · ' + esc(rvStaff(a.staff, bId).name) + ' · isme tıkla → mesaj</small></div>' +
                (a.durum === 'bekliyor'
                  ? '<button class="btn btn-ghost btn-xs" data-action="rv-no" data-id="' + a.id + '">İptal</button>' +
                    '<button class="btn btn-primary btn-xs" data-action="rv-ok" data-id="' + a.id + '">Onayla</button>'
                  : '<span class="adm-badge open">Onaylı</span>') +
              '</div>';
            }).join('') + '</div>'
          : '<p class="muted">' + esc(dayObj.name) + ' · ' + esc(rvStaff(staff, bId).name) + ' için randevu yok.</p>') +

        '<h4 class="rv-quick-h">Hızlı ekle · boş kutuya dokun (walk-in)</h4>' +
        '<div class="qslots">' + c.hours.map(function (h) {
          var appt = state.randevular.filter(function (a) {
            return (a.biz || 'e1') === bizId() && a.day === day && a.staff === staff &&
              a.time === h && a.durum !== 'iptal';
          })[0];
          return '<button class="qslot' + (appt ? ' dolu' : '') + '"' +
            (appt ? ' disabled' : ' data-action="rv-quick-add" data-t="' + h + '"') + '>' +
            h + '<small>' + (appt ? esc(String(appt.who).slice(0, 12)) : '+ ekle') + '</small></button>';
        }).join('') + '</div>' +

        '<p class="comp-note">' + icon('mail', 13) +
          ' Sakinler yalnızca e-posta ile bilgilendirilir; uygulama telefon numarası istemez veya saklamaz.</p>' +
        '<button class="btn btn-ghost btn-sm" data-action="rv-link">Randevu bağlantısını kopyala</button>' +
      '</section>' +
      (state.apptSheet.open ? apptSheet() : '');
  }

  function apptSheet() {
    var a = state.randevular.filter(function (x) { return x.id === state.apptSheet.id; })[0];
    if (!a) return '';
    var aBiz = a.biz || 'e1';
    var svc = rvService(a.service, aBiz);
    var st = rvStaff(a.staff, aBiz);
    var d2 = rvCfg(aBiz).days.filter(function (d) { return d.id === a.day; })[0] || rvCfg(aBiz).days[0];
    return '<div class="modalwrap">' +
        '<div class="modal-bd" data-action="appt-close"></div>' +
        '<div class="appt-modal card" role="dialog" aria-modal="true" aria-label="Randevu detayı">' +
          '<div class="appt-top">' +
            '<span class="rv-emoji sm">👤</span>' +
            '<div><b>' + esc(a.who) + '</b><small>sakin · ' + esc(d2.name) + ' ' + a.time + '</small></div>' +
            '<button class="sheet-x" data-action="appt-close" aria-label="Kapat">' + icon('x', 18) + '</button>' +
          '</div>' +
          '<ul class="priv appt-info">' +
            '<li>' + icon('calendar', 13) + esc(svc.name) + ' · ' + svc.min + ' dk · ' + esc(svc.price) + '</li>' +
            '<li>' + icon('users', 13) + esc(st.name) + (a.walkin ? ' · walk-in' : ' · sakin randevusu') + '</li>' +
            '<li>' + icon('check', 13) + 'Durum: ' +
              (a.durum === 'onayli' ? 'onaylandı' : a.durum === 'iptal' ? 'iptal' : 'onay bekliyor') + '</li>' +
          '</ul>' +
          '<p class="comp-note">' + icon('lock', 13) +
            ' Telefon numarası istenmez; mesaj uygulama içinde kalır ve kayda yazılır.</p>' +
          '<div class="appt-actions">' +
            '<button class="btn btn-primary btn-sm" data-action="appt-msg" data-id="' + a.id + '">' +
              icon('msg', 15) + 'Mesaj gönder</button>' +
            (a.durum === 'bekliyor'
              ? '<button class="btn btn-primary btn-sm" data-action="rv-ok" data-id="' + a.id + '">Onayla</button>' +
                '<button class="btn btn-ghost btn-sm" data-action="rv-no" data-id="' + a.id + '">İptal et</button>'
              : '') +
            (a.durum === 'onayli'
              ? '<button class="btn btn-ghost btn-sm" data-action="rv-noShow" data-id="' + a.id + '">Gelmedi olarak işaretle</button>'
              : '') +
            '<button class="btn btn-ghost btn-sm" data-action="appt-close">Kapat</button>' +
          '</div>' +
        '</div>' +
      '</div>';
  }

  /* nöbetçi eczane — canlı veri (Eczane Adresi API, kaynak TİTCK)        */
  /* ------------------------------------------------------------------ */
  var NOBET_API = 'https://eczaneadresi.com/api/public/v1/duty-pharmacies';

  function trTime(iso) {
    if (!iso) return '';
    try {
      return new Intl.DateTimeFormat('tr-TR', {
        timeZone: 'Europe/Istanbul', hour: '2-digit', minute: '2-digit'
      }).format(new Date(iso));
    } catch (e) { return ''; }
  }

  function dutyHours(p) {
    var a = trTime(p.dutyStart), b = trTime(p.dutyEnd);
    return (a && b) ? a + '–' + b : '';
  }

  function mahalleOf(p) {
    var m = String(p.address || '').match(/^(.+?)\s+(?:MAH|Mah)\.?/);
    return m ? m[1].trim() : String(p.address || '').split(',')[0].slice(0, 30);
  }

  function inHood(p) {
    return fold(p.address || '').indexOf(fold(state.hood.name)) > -1;
  }

  function eczaneToday() {
    var n = state.nobet;
    if (n.status === 'ok' && n.data && n.data.pharmacies && n.data.pharmacies.length) {
      var list = n.data.pharmacies;
      var near = list.filter(inHood)[0] || list[0];
      return { name: near.name, addr: near.address, hours: dutyHours(near) || 'gece boyunca', live: true };
    }
    return state.eczane.list.filter(function (x) { return x.duty; })[0] || state.eczane.list[0];
  }

  function loadNobet() {
    var city = fold(state.hood.il || 'İstanbul');
    var dist = fold(state.hood.ilce || '');
    var key = 'kapi.nobet.' + city + '.' + dist;
    var cache = null;
    try { cache = JSON.parse(localStorage.getItem(key) || 'null'); } catch (e) { cache = null; }
    if (cache && cache.at && (Date.now() - cache.at) < 15 * 60 * 1000 && cache.data) {
      state.nobet = { status: 'ok', data: cache.data, at: cache.at };
      return;
    }
    state.nobet = { status: 'loading', data: null, at: 0 };
    var url = NOBET_API + '?city=' + encodeURIComponent(city) +
      (dist ? '&district=' + encodeURIComponent(dist) : '') + '&limit=50';
    fetch(url, { headers: { Accept: 'application/json' } })
      .then(function (r) { if (!r.ok) throw new Error('http ' + r.status); return r.json(); })
      .then(function (d) {
        state.nobet = { status: 'ok', data: d, at: Date.now() };
        try { localStorage.setItem(key, JSON.stringify({ at: Date.now(), data: d })); } catch (e) {}
        render();
      })
      .catch(function () {
        state.nobet = { status: 'error', data: null, at: 0 };
        render();
      });
  }

  function nobetCard(p) {
    return '' +
      '<article class="card pro">' +
        '<div class="pro-av">💊</div>' +
        '<div class="pro-b">' +
          '<div class="pro-h"><b>' + esc(p.name) + ' Eczanesi</b>' +
            (inHood(p) ? tag('Mahallende', '#16694C', '#E7F1EA') : '<span class="openpill on">Nöbetçi</span>') +
          '</div>' +
          '<div class="pro-job">' + esc(p.address) + '</div>' +
          '<div class="krow">' +
            '<span class="kchip ok">' + icon('clock', 11) + (dutyHours(p) || 'gece boyunca') + '</span>' +
            '<span class="kchip">' + esc(mahalleOf(p)) + '</span>' +
            (p.phone ? '<span class="kchip">' + esc(p.phone) + '</span>' : '') +
          '</div>' +
          '<div class="pro-f">' +
            (p.phoneE164 ? '<a class="btn btn-primary btn-sm" href="tel:' + p.phoneE164 + '">' +
              icon('phone', 15) + 'Ara</a>' : '') +
            (p.mapsUrl ? '<a class="btn btn-ghost btn-sm" href="' + p.mapsUrl + '" target="_blank" rel="noopener noreferrer">' +
              icon('pin', 15) + 'Yol tarifi</a>' : '') +
          '</div>' +
        '</div>' +
      '</article>';
  }

  function viewEczane() {
    if (state.nobet.status === 'idle') loadNobet();
    var n = state.nobet;
    var live = n.status === 'ok' && n.data && n.data.pharmacies;
    var list = live ? n.data.pharmacies : [];
    var near = list.filter(inHood);
    var hero = near[0] || list[0];
    var synced = live ? new Date(n.data.syncedAt || n.at) : null;
    var syncedTxt = synced ? synced.toLocaleString('tr-TR', {
      day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit'
    }) : '';

    return '' +
      '<div class="page-h"><div><p class="crumb">' + esc(state.hood.name) + ' · ' +
        esc(state.hood.ilce) + '</p><h1>Nöbetçi eczane</h1></div>' +
        (live ? '<span class="count">' + list.length + ' eczane</span>' : '') + '</div>' +

      (n.status === 'loading'
        ? '<section class="card pad"><p class="muted">Nöbet listesi alınıyor…</p></section>' : '') +

      (live && hero
        ? '<section class="card ecznow">' +
            '<div class="ecznow-ic">' + icon('pill', 24) + '</div>' +
            '<div class="ecznow-b">' +
              '<span class="dutytag">' + icon('clock', 11) +
                (near.length ? 'Mahallende nöbetçi' : 'İlçede nöbetçi') + '</span>' +
              '<h2>' + esc(hero.name) + ' Eczanesi</h2>' +
              '<p>' + esc(hero.address) +
                (dutyHours(hero) ? ' · <b style="white-space:nowrap">' + esc(dutyHours(hero)) + '</b>' : '') + '</p>' +
            '</div>' +
            '<div class="ecznow-f">' +
              (hero.phoneE164
                ? '<a class="btn btn-primary btn-sm" href="tel:' + hero.phoneE164 + '">' +
                  icon('phone', 15) + 'Ara</a>' : '') +
              (hero.mapsUrl
                ? '<a class="btn btn-ghost btn-sm" href="' + hero.mapsUrl + '" target="_blank" rel="noopener noreferrer">' +
                  icon('pin', 15) + 'Yol tarifi</a>' : '') +
            '</div>' +
          '</section>' : '') +

      (live && list.length
        ? '<h2 class="sec-h">' + esc(state.hood.ilce) + ' nöbetçi eczaneleri · ' + list.length + '</h2>' +
          '<div class="pros">' + list.map(nobetCard).join('') + '</div>'
        : '') +

      (live && !list.length
        ? '<section class="card pad"><p class="muted">' +
          (n.data.status === 'pending'
            ? 'Bugünün resmî nöbet listesi henüz yayınlanmadı. Biraz sonra tekrar dene.'
            : 'Bu ilçe için bugün nöbetçi eczane kaydı yok.') + '</p></section>' : '') +

      (n.status === 'error'
        ? '<section class="card pad">' +
            '<p class="muted"><b>Canlı liste alınamadı</b> (ağ veya API). Aşağıdaki kayıtlar demo verisidir; ' +
            'gerçek nöbet bilgisi için eczaneyi ara.</p></section>' +
          '<section class="card pad"><h3>Mahalledeki eczaneler (demo)</h3>' +
            '<ul class="pharm">' + state.eczane.list.map(function (p) {
              return '<li><span class="ph-ic' + (p.duty ? ' on' : '') + '">' + icon('pill', 14) + '</span>' +
                '<div><b>' + esc(p.name) + '</b><small>' + esc(p.addr) + ' · ' + esc(p.dist) + '</small></div></li>';
            }).join('') + '</ul></section>'
        : '') +

      '<section class="card pad note-card">' + icon('alert', 16) +
        '<p><b>Gitmeden önce eczaneyi arayıp teyit edin.</b> Liste resmî kaynaktan alınır ama nöbet ' +
          'değişebilir. Acil sağlık durumunda 112.</p></section>' +

      '<p class="scope-note">' + icon('shield', 13) +
        ' Veri: <a href="https://eczaneadresi.com" target="_blank" rel="noopener noreferrer">Eczane Adresi</a> ' +
        '· kaynak e-Devlet/TİTCK' + (syncedTxt ? ' · son senkron ' + esc(syncedTxt) : '') +
        ' · CC BY 4.0</p>';
  }

  /* ------------------------------------------------------------------ */
  /* taksi durakları                                                     */
  /* ------------------------------------------------------------------ */
  function viewTaksi() {
    var t = state.taksi;
    var near = t[0];
    return '' +
      '<div class="page-h"><div><p class="crumb">' + esc(state.hood.name) + ' · taksi durakları</p>' +
        '<h1>Taksi durakları</h1></div></div>' +

      '<section class="card ecznow taksi-now">' +
        '<div class="ecznow-ic tak">' + icon('car', 24) + '</div>' +
        '<div class="ecznow-b">' +
          '<span class="dutytag sm">' + icon('pin', 11) + 'En yakın durak</span>' +
          '<h2>' + esc(near.name) + '</h2>' +
          '<p>' + esc(near.addr) + ' · ' + esc(near.dist) + ' · <b>' + near.cars + ' araç</b> · ' +
            esc(near.hours) + '</p>' +
        '</div>' +
        '<div class="ecznow-f">' +
          '<button class="btn btn-ghost btn-sm" data-action="pro-act" data-id="t1">' + icon('pin', 15) + 'Yol tarifi</button>' +
          waBtn(state.taksi[0], 'btn-wa btn-sm') +
        '</div>' +
      '</section>' +

      '<div class="pros">' + t.map(taksiCard).join('') + '</div>' +

      '<p class="scope-note">' + icon('store', 13) +
        ' Duraklar işletme hesabıdır: mahalle içi kayıtlı adres şartı onlarda da geçerli. ' +
        'Araç çağırma uygulaması değil; bilgi ve mesaj içindir.</p>';
  }

  function taksiCard(x) {
    return '<article class="card pro">' +
      '<div class="pro-av">🚕</div>' +
      '<div class="pro-b">' +
        '<div class="pro-h"><b>' + esc(x.name) + '</b>' + tag('İşletme · Taksi durağı', '#8A5A2B', '#F7EEE1') + '</div>' +
        '<div class="pro-job">' + esc(x.addr) + ' · ' + esc(x.dist) + ' · ' + esc(x.hours) + '</div>' +
        '<p>' + esc(x.note) + '</p>' +
        '<div class="krow">' +
          '<span class="kchip ok">' + icon('check', 11) + 'Mahalle içi kayıtlı adres</span>' +
          '<span class="kchip">' + x.cars + ' araç bekliyor</span>' +
        '</div>' +
        '<div class="pro-f"><span class="softpill">Durak · ' + esc(x.hours) + '</span>' +
        bizQuick(x) +
          waBtn(x, 'btn-wa btn-sm') +
        '</div>' +
      '</div></article>';
  }

  /* ------------------------------------------------------------------ */
  /* whatsapp: işletmeye mesaj                                           */
  /* ------------------------------------------------------------------ */
  var WA_TEXT = {
    'Eczane': 'Nöbetçi misiniz? Mahalle: ',
    'Çilingir': 'Kapıda kaldım, çilingir lazım. Mahalle: ',
    'Elektrikçi': 'Elektrik arızası için yardım lazım. Mahalle: ',
    'Tesisatçı': 'Su kaçağı / tıkanıklık için yardım lazım. Mahalle: ',
    'Eve servis': 'Sipariş vermek istiyorum. Mahalle: ',
    'Veteriner': 'Evcil hayvanım için randevu istiyorum. Mahalle: '
  };

  function waText(x) {
    var base = x.cars ? 'Araç var mı? Mahalle: '
      : (WA_TEXT[x.kind] || 'Merhaba, Mahallem üzerinden yazıyorum. Mahalle: ');
    return base + state.hood.name + ' — ' + x.name;
  }

  function waLink(x) {
    return 'https://wa.me/' + (x.wa || '') + '?text=' + encodeURIComponent(waText(x));
  }

  function waBtn(x, cls, label) {
    return '<a class="btn ' + (cls || 'btn-wa btn-sm') + '" href="' + waLink(x) +
      '" target="_blank" rel="noopener noreferrer">' + icon('wa', 15) + (label || 'WhatsApp') + '</a>';
  }

  /* ------------------------------------------------------------------ */
  /* 7/24 acil hizmetler                                                 */
  /* ------------------------------------------------------------------ */
  function viewAcil() {
    var list = D.hizmet.filter(function (x) { return x.group === 'acil'; });
    return '' +
      '<div class="page-h"><div><p class="crumb">' + esc(state.hood.name) + ' · 7/24 açık</p>' +
        '<h1>7/24 Acil hizmetler</h1></div>' +
        '<span class="count">' + list.length + ' işletme</span></div>' +
      '<p class="lead-p">Gece yarısı kapıda kaldın, su bastı, sigorta attı: mahalle içinde 7/24 ' +
        'ulaşılabilen, kayıtlı adresi olan işletmeler. Mesajlar WhatsApp’a hazır taslakla gider.</p>' +

      '<section class="card pad note-card">' + icon('alert', 16) +
        '<p><b>Hayati acil durumda 112’yi ara.</b> Bu sayfa anahtar, su, elektrik gibi gündelik ' +
        'acil işler içindir. Yangın, yaralanma, boğulma, elektrik çarpması: önce 112.</p>' +
      '</section>' +

      '<h2 class="sec-h">Acil çağrı alan işletmeler</h2>' +
      '<div class="pros">' + list.map(hizmetCard).join('') + '</div>' +

      '<h2 class="sec-h">Diğer acil ihtiyaçlar</h2>' +
      '<div class="modlinks">' +
        '<button class="modlink" data-action="goto" data-view="eczane">' +
          '<span class="ml-ic" style="color:#B03A2E;background:#FBE7E3">' + icon('pill', 17) + '</span>' +
          '<span class="ml-b"><b>Nöbetçi eczane</b><small>' + esc(eczaneToday().name) + ' · ' +
            esc(eczaneToday().hours || D.eczane.hours) + '</small></span>' + icon('arrow', 16) + '</button>' +
        '<button class="modlink" data-action="goto" data-view="taksi">' +
          '<span class="ml-ic" style="color:#8A5A2B;background:#F7EEE1">' + icon('car', 17) + '</span>' +
          '<span class="ml-b"><b>Taksi durağı</b><small>' + esc(state.taksi[0].name) + ' · ' +
            state.taksi[0].cars + ' araç</small></span>' + icon('arrow', 16) + '</button>' +
      '</div>' +

      '<p class="scope-note">' + icon('store', 13) +
        ' Liste yalnızca 7/24 çalışan işletmeleri gösterir. Gündüz hizmetleri için ' +
        '<button class="linkbtn" data-action="goto" data-view="isletmeler">İşletmeler sayfası</button>.</p>';
  }

  /* ------------------------------------------------------------------ */
  /* komşular                                                            */
  /* ------------------------------------------------------------------ */

  /* ------------------------------------------------------------------ */
  /* esnaf / kurumlar                                                    */
  /* ------------------------------------------------------------------ */
  function viewEsnaf() {
    var h = state.hood;
    var list = kurumlarFor(h);
    return '' +
      '<div class="page-h"><div><p class="crumb">' + esc(h.name) + ' · sadece kurumsal hesaplar</p><h1>Kurumlar</h1></div></div>' +
      '<p class="lead-p">Yalnızca kurumsal hesaplar listelenir. Bir mahalleye birden fazla kurum bakabilir: ' +
        'karakol ve itfaiye bölgeleri mahalle sınırıyla birebir örtüşmez.</p>' +

      '<div class="plans">' +
        planCard('Sakin', 'Ücretsiz', 'Doğrulanmış mahalle sakini. Gönderi, yorum, etkinliğe katılım.', false) +
        planCard('İşletme', 'Aylık 349 ₺', 'Mahalle içi kayıtlı adres şartı. Günde 1 promosyon, etkinlik, profil.', true) +
        planCard('Kurum', 'Ücretsiz', 'Belediye, emniyet, itfaiye, AFAD: makam hesabı, iki imza kuralı.', false) +
      '</div>' +

      '<h2 class="sec-h">Bu mahalleyi kapsayan ' + list.length + ' kurum</h2>' +
      '<div class="pros">' + list.map(kurumCard).join('') + '</div>' +

      '<h2 class="sec-h">Muhtarlık ve dernek</h2>' +
      '<div class="pros">' +
        '<article class="card pro">' +
          '<div class="pro-av">🗝️</div>' +
          '<div class="pro-b"><div class="pro-h"><b>' + esc(h.name) + ' Muhtarlığı</b>' + tag('Doğrulanmış kurum', '#16694C', '#E7F1EA') + '</div>' +
          '<div class="pro-job">Muhtar hesabı' + (h.pilot ? ' · Hüseyin Akgün' : ' · henüz doğrulanmadı') + '</div>' +
          '<p>Mahalle duyurusu yayınlar, davet linki üretir, belediye taleplerini iletir.</p>' +
          '<div class="pro-f"><span class="softpill">Kurumsal hesap</span>' +
          '<button class="btn btn-ghost btn-sm" data-action="pro-act" data-id="muhtar">' + icon('msg', 15) + 'İletişim</button>' +
          '</div></div></article>' +
        '<article class="card pro">' +
          '<div class="pro-av">🤝</div>' +
          '<div class="pro-b"><div class="pro-h"><b>' + esc(h.name) + ' Mahalle Derneği</b>' + tag('Doğrulanmış kurum', '#6B5B95', '#F0ECF8') + '</div>' +
          '<div class="pro-job">Dernek hesabı · 124 üye</div>' +
          '<p>Mahalle temizliği, dayanışma sandığı ve etkinlikleri düzenler. Bağış ve gönüllülük duyuruları buradan.</p>' +
          '<div class="pro-f"><span class="softpill">Kurumsal hesap</span>' +
          '<button class="btn btn-ghost btn-sm" data-action="pro-act" data-id="dernek">' + icon('msg', 15) + 'İletişim</button>' +
          '</div></div></article>' +
      '</div>' +

      '<h2 class="sec-h">İşletmeler ve ustalar</h2>' +
      '<p class="lead-p">Dükkânlar, taksi durakları ve ustaların kendi sayfası var: kayıtlı adres şartı, ' +
        'izinli paylaşım türleri ve promosyon limiti orada.</p>' +
      '<button class="btn btn-ghost btn-sm" data-action="goto" data-view="isletmeler">' +
        icon('store', 15) + 'İşletmelere git</button>' +

      matrixCard();
  }

  /* ------------------------------------------------------------------ */
  /* işletmeler                                                          */
  /* ------------------------------------------------------------------ */
  function bizOpenNow(b) {
    if (b.hoursOpen) return bizIsOpenNow(b);
    return b.open !== false;
  }
  function bizHoursOf(b) {
    var ov = (state.bizHours || {})[b.id] || {};
    return {
      open: ov.open || b.hoursOpen || '09:00',
      close: ov.close || b.hoursClose || '19:00',
      days: ov.days || b.closedDays || []
    };
  }
  function bizIsOpenNow(b) {
    var h = bizHoursOf(b);
    var d = new Date();
    if ((h.days || []).indexOf(d.getDay()) > -1) return false;
    var cur = d.getHours() * 60 + d.getMinutes();
    var t = function (x) { var p2 = String(x || '0:0').split(':'); return (parseInt(p2[0], 10) || 0) * 60 + (parseInt(p2[1], 10) || 0); };
    return cur >= t(h.open) && cur <= t(h.close);
  }
  function bizOpenText(b) {
    var h = bizHoursOf(b);
    if (bizIsOpenNow(b)) return 'Şimdi açık · ' + h.close + '’da kapanıyor';
    var d = new Date();
    if ((h.days || []).indexOf(d.getDay()) > -1) return 'Bugün kapalı · ' + h.open + '’da açılıyor';
    return 'Şu an kapalı · ' + h.open + '’da açılıyor';
  }
  function bizPublicUrl(b) {
    var st = (state.sites || {})[b.id];
    var slug = (st && st.slug) || slugify(b.name);
    return SITE + 's/' + slug + '/';
  }
  function siraOf(id) {
    if (!state.sira) state.sira = {};
    if (!state.sira[id]) state.sira[id] = { next: 1, list: [] };
    return state.sira[id];
  }
  function siraMine(id) {
    return (siraOf(id).list || []).filter(function (q) { return q.user === me().display && q.durum !== 'bitti'; })[0] || null;
  }
  function sadakatOf(id) {
    if (!state.sadakat) state.sadakat = {};
    if (!state.sadakat[id]) state.sadakat[id] = { hedef: 5, kartlar: {} };
    return state.sadakat[id];
  }
  function gbFor(id) {
    return (state.geribildirim || []).filter(function (g) { return g.bizId === id; });
  }
  function talepOpen() {
    return (state.talepler || []).filter(function (t) { return t.durum === 'acik'; });
  }
  function bizByName(name) {
    var all = (D.esnaf || []).concat(D.hizmet || []);
    return all.filter(function (b) { return b.name === name; })[0] || null;
  }
  function bizCert(b) {
    var mods = (state.bizModuller[b.id] || []);
    var acikRapor = (state.reports || []).some(function (r) {
      return (r.bizId === b.id || r.target === b.name) && r.durum !== 'kapandi' && r.status !== 'kapandi';
    });
    var checks = [
      ['Mahalle içi doğrulanmış adres', b.addressOk !== false && !!b.addr],
      ['En az 2 aktif modül', mods.length >= 2],
      ['En az 2 güven rozeti', (trustOf('b:' + b.id).n || 0) >= 2],
      ['Açık şikayet yok', !acikRapor]
    ];
    var ok = checks.every(function (c) { return c[1]; });
    return { ok: ok, checks: checks };
  }
  function mahalleDostuChip(b) {
    return bizCert(b).ok ? '<span class="dostu">🏅 Mahalle Dostu</span>' : '';
  }
  function neighborhoodScore() {
    var h = state.hood || {};
    var verified = Math.min(1, (h.verified || 0) / Math.max(1, h.reached || 1));
    var badges = Object.keys(state.trust || {}).reduce(function (a, k) {
      return a + (trustOf(k).n || 0);
    }, 0);
    var closed = (state.posts || []).filter(function (p) { return p.closed; }).length;
    var events = (state.events || []).filter(function (e) { return e.area === 'mahalle'; }).length;
    var cert = (D.esnaf || []).filter(function (b) { return bizCert(b).ok; }).length;
    var score = Math.round(
      verified * 40 +
      Math.min(1, badges / 60) * 18 +
      Math.min(1, closed / 6) * 12 +
      Math.min(1, events / 8) * 12 +
      Math.min(1, cert / 8) * 18
    );
    var level = score >= 70 ? 'yuksek' : score >= 45 ? 'orta' : 'gelisiyor';
    var label = level === 'yuksek' ? 'Güven seviyesi yüksek'
      : level === 'orta' ? 'Güven seviyesi orta' : 'Güven seviyesi gelişiyor';
    var quals = [];
    if (verified >= 0.35) quals.push('Doğrulanmış komşu oranı güçlü');
    if (badges >= 40) quals.push('Güven rozetleri yaygın kullanılıyor');
    else if (badges >= 15) quals.push('Rozet kullanımı artıyor');
    if (closed >= 3) quals.push('Kapanan ilanlar takip ediliyor');
    if (cert >= 3) quals.push('Mahalle Dostu işletme sayısı yüksek');
    if (events >= 5) quals.push('Etkinlik katılımı canlı');
    if (!quals.length) quals.push('Yeni mahalle · davetlerle büyüyor');
    return { score: score, level: level, label: label, quals: quals.slice(0, 3) };
  }
  function feedRank(p) {
    var s2 = 0;
    var b = p.account === 'İşletme' ? bizByName(p.author) : null;
    if (b && bizCert(b).ok) s2 += 4;
    var tk = trustKeyForPost(p);
    if (tk) s2 += Math.min(3, (trustOf(tk).n || 0) / 4);
    if (p.closed) s2 -= 3;
    if (p.account === 'Muhtar' || p.account === 'Belediye') s2 += 1;
    return s2;
  }
  function secondHoodBanner() {
    var sh = state.secondHood;
    if (!sh) return '';
    return '<section class="card verifylock"><span class="vl-ic">' + icon('eye', 19) + '</span>' +
      '<div><b>İkinci mahalle · sınırlı yetki</b>' +
      '<p>' + esc(sh.name) + ' (' + esc(sh.ilce) + ') mahallesinde yalnızca herkese açık yayınları okuyabilirsin. ' +
      'Gönderi, yorum ve etkinlik katılımı kapalıdır; kendi mahallene dönerek yazabilirsin.</p></div>' +
      '<button class="btn btn-ghost btn-sm" data-action="scope" data-s="mahalle">Kendi mahallem</button></section>';
  }
  function secondHoodPosts() {
    if (!state.secondHood) return [];
    return (state.posts || []).filter(function (p) {
      return !p.hidden && p.hood === state.secondHood.name &&
        ['kayip', 'etkinlik', 'duyuru'].indexOf(p.cat) > -1;
    });
  }

  function qrSvgFor(url) {
    try {
      var qr = qrcode(0, 'M');
      qr.addData(url, 'Byte');
      qr.make();
      return qr.createSvgTag({ cellSize: 4, margin: 3, scalable: true });
    } catch (e) {
      return '<p class="muted">QR üretilemedi.</p>';
    }
  }
  function bizHasRandevu(id) {
    if ((state.bizModuller[id] || []).indexOf('randevu') > -1) return true;
    var b = find(D.esnaf, id);
    return !!(b && (b.allowed || []).some(function (x) { return x === 'Randevu'; }));
  }
  function bizKinds() {
    var seen = {}, out = ['hepsi'];
    D.esnaf.concat(D.hizmet).forEach(function (b) {
      if (!seen[b.kind]) { seen[b.kind] = 1; out.push(b.kind); }
    });
    return out;
  }
  function bizMatch(b) {
    var q = (state.bizQ || '').toLowerCase().trim();
    if (q && ((b.name + ' ' + b.kind + ' ' + (b.note || '') + ' ' + (b.addr || '')).toLowerCase().indexOf(q) < 0)) return false;
    if (state.bizKind !== 'hepsi' && b.kind !== state.bizKind) return false;
    if (state.bizOpenOnly && !bizOpenNow(b)) return false;
    if (state.bizRandevuOnly && !bizHasRandevu(b.id)) return false;
    return true;
  }
  function bizSort(a, b) {
    var ca = bizCert(a).ok ? 1 : 0, cb = bizCert(b).ok ? 1 : 0;
    if (ca !== cb) return cb - ca;
    return (trustOf('b:' + b.id).n || 0) - (trustOf('b:' + a.id).n || 0);
  }
  function bizHizList() {
    var list = D.hizmet.filter(function (x) {
      return (state.hizFilter === 'hepsi' || x.group === state.hizFilter) && bizMatch(x);
    }).sort(bizSort);
    return list.length ? list.map(hizmetCard).join('')
      : emptyState('Bu filtrede hizmet işletmesi yok', 'Aramayı temizle veya başka bir tür seç.');
  }
  function bizShopList() {
    var list = D.esnaf.filter(bizMatch).sort(bizSort);
    return list.length ? list.map(shopCard).join('')
      : emptyState('Bu filtrede dükkân yok', 'Aramayı temizle veya filtreleri kaldır.');
  }
  function bizFindCount() {
    return D.esnaf.concat(D.hizmet).filter(bizMatch).length;
  }

  var TRUST_BADGES = {
    'iyi-komsu': { e: '🏡', l: 'İyi komşu', d: 'Ortak alana ve sessizliğe özen gösterir' },
    'yardimsever': { e: '🤝', l: 'Yardımsever', d: 'İhtiyaç anında koşar' },
    'guvenilir': { e: '🛡️', l: 'Güvenilir', d: 'Sözünü tutar, bilgiyi doğrular' },
    'esnaf-dostu': { e: '⭐', l: 'Esnaf dostu', d: 'Mahalleliye destek olur' }
  };
  function trustOf(key) { return (state.trust || {})[key] || { n: 0, badges: [], counts: {} }; }
  function trustCountOf(key, badge) {
    var t = trustOf(key);
    if (t.counts && t.counts[badge]) return t.counts[badge];
    return (t.badges || []).indexOf(badge) > -1 ? 1 : 0;
  }
  function trustNormalize(t) {
    t.badges = t.badges || [];
    t.counts = t.counts || {};
    t.badges.forEach(function (b) { if (!t.counts[b]) t.counts[b] = 1; });
    var total = 0;
    t.badges.forEach(function (b) { total += t.counts[b] || 0; });
    t.n = Math.max(t.n || 0, total);
    return t;
  }
  function trustChips(key, max) {
    var t = trustOf(key);
    if (!t.n) return '';
    return '<span class="trustpills">' + (t.badges || []).slice(0, max || 2).map(function (b) {
      var c = TRUST_BADGES[b] || { e: '✓', l: b };
      return '<span class="trustchip">' + c.e + ' ' + esc(c.l) +
        ' <i>×' + trustCountOf(key, b) + '</i></span>';
    }).join('') + '</span>';
  }
  function trustKeyForPost(p) {
    if (p.account === 'İşletme') {
      var b = D.esnaf.filter(function (x) { return x.name === p.author; })[0];
      return b ? 'b:' + b.id : null;
    }
    if (p.account === 'sakin' || p.account === '') return 'u:' + p.author;
    return null;
  }
  function trustGiveBtn(key, name) {
    if (!key) return '';
    if ((state.trustVerdik || []).indexOf(key) > -1) {
      return '<span class="trustgiven">' + icon('check', 11) + 'Rozet verdin</span>';
    }
    if (me().account !== 'sakin' && me().account !== 'İşletme' && !isKurum()) return '';
    if (me().account === 'sakin' && !canWrite()) return '';
    return '<button class="trustbtn" data-action="trust-open" data-k="' + esc(key) + '" data-n="' + esc(name || '') + '">' +
      icon('shield', 11) + 'Rozet ver</button>';
  }
  function gbSheet() {
    var f = state.gbForm;
    var b = find(D.esnaf, f.bizId) || find(D.hizmet, f.bizId) || bizRow();
    var tags = ['İlgili', 'Hızlı', 'Temiz', 'Güler yüzlü'];
    return '<div class="modalwrap"><div class="modal-bd" data-action="gb-close"></div>' +
      '<div class="appt-modal card" role="dialog" aria-modal="true" aria-label="İşletmeye özel not">' +
        '<div class="appt-top"><span class="rv-emoji sm">' + b.emoji + '</span>' +
          '<div><b>' + esc(b.name) + '</b><small>işletmeye özel not · puan değil</small></div>' +
          '<button class="sheet-x" data-action="gb-close" aria-label="Kapat">' + icon('x', 18) + '</button></div>' +
        '<p class="muted">Bu notu yalnızca işletme görür. Telefon, adres veya kişisel bilgi yazmayın.</p>' +
        '<div class="followchips">' + tags.map(function (t) {
          var on = (f.tags || []).indexOf(t) > -1;
          return '<button class="followbtn' + (on ? ' on' : '') + '" data-action="gb-tag" data-t="' + t + '">' +
            (on ? '✓ ' : '+ ') + t + '</button>';
        }).join('') + '</div>' +
        '<textarea class="inp" data-bind="gb-note" rows="3" maxlength="240" ' +
          'placeholder="Kısa bir teşekkür veya öneri…">' + esc(f.note) + '</textarea>' +
        '<div class="demo-btns"><button class="btn btn-ghost btn-sm" data-action="gb-close">Vazgeç</button>' +
          '<button class="btn btn-primary btn-sm" data-action="gb-send">Gönder</button></div>' +
      '</div></div>';
  }
  function siraBtn(b) {
    var mine = siraMine(b.id);
    if (mine) {
      return '<span class="qchip">Sıran: #' + mine.no + ' · ' + (mine.durum === 'cagrildi' ? 'çağrıldın' : 'bekliyor') + '</span>' +
        '<button class="btn btn-ghost btn-xs" data-action="sira-iptal" data-b="' + b.id + '">Bırak</button>';
    }
    return '<button class="btn btn-ghost btn-sm" data-action="sira-al" data-b="' + b.id + '">' + icon('clock', 13) + 'Sıra al</button>';
  }

  function trustModal() {
    var t = state.trustOpen;
    if (!t) return '';
    var cur = trustOf(t.key);
    return '<div class="modalwrap">' +
      '<div class="search-bd" data-action="trust-close"></div>' +
      '<div class="appt-modal card trustmodal">' +
        '<div class="appt-head"><div><p class="crumb">Güvenilirlik</p><h3>Rozet ver · ' + esc(t.name) + '</h3></div>' +
          '<button class="sheet-x" data-action="trust-close" aria-label="Kapat">' + icon('x', 16) + '</button></div>' +
        '<p class="muted">Bu bir <b>doğrulama rozeti değil</b>; komşuluk güveni rozetidir. Yalnızca doğrulanmış ' +
          'sakin, işletme ve kurumlar rozet verebilir. Şu anki rozetler: ' +
          (cur.badges && cur.badges.length
            ? cur.badges.map(function (b) {
                return ((TRUST_BADGES[b] || {}).l || b) + ' ×' + trustCountOf(t.key, b);
              }).join(' · ')
            : 'henüz rozet yok') + '.</p>' +
        '<div class="trustopts">' + Object.keys(TRUST_BADGES).map(function (b) {
          var c = TRUST_BADGES[b];
          return '<button class="badge-opt' + (t.badge === b ? ' on' : '') + '" data-action="trust-badge" data-b="' + b + '">' +
            '<b>' + c.e + ' ' + esc(c.l) + '</b><small>' + esc(c.d) + '</small></button>';
        }).join('') + '</div>' +
        '<p class="muted">Puan yok; yalnızca rozet verilir. Rozetler doğrulama değil, komşuluk güvenidir.</p>' +
        '<p class="scope-note">' + icon('shield', 12) + ' Rozetler kişisel veri içermez; yalnızca rozet adı ve ortalama puan görünür.</p>' +
        '<div class="demo-btns"><button class="btn btn-ghost btn-sm" data-action="trust-close">Vazgeç</button>' +
          '<button class="btn btn-primary btn-sm" data-action="trust-give">Rozeti ver</button></div>' +
      '</div></div>';
  }

  function viewIsletmeler() {
    var h = state.hood;
    var groups = [['hepsi', 'Tümü'], ['acil', 'Acil 7/24'], ['tamir', 'Tamir'], ['ev', 'Ev & servis'], ['saglik', 'Sağlık']];
    var list = D.hizmet.filter(function (x) {
      return state.hizFilter === 'hepsi' || x.group === state.hizFilter;
    });
    return '' +
      '<div class="page-h"><div><p class="crumb">' + esc(h.name) + ' · kayıtlı işletmeler</p>' +
        '<h1>İşletmeler</h1></div>' +
        '<span class="count">' + (D.esnaf.length + D.hizmet.length + state.taksi.length) + ' hesap</span></div>' +
      '<p class="lead-p">Hesap açmak için mahalle sınırı içinde kayıtlı adres şartı var. ' +
        'Dükkânlar, hizmet işletmeleri ve taksi durakları aynı kurallara tabi.</p>' +

      '<section class="card bizfind">' +
        '<div class="findrow">' + icon('search', 17) +
          '<input class="inp" data-bind="biz-q" placeholder="İşletme, hizmet türü, semt ara…" value="' + esc(state.bizQ) + '">' +
          '<select class="inp bizsel" data-bind="biz-kind" aria-label="Hizmet türü">' +
            bizKinds().map(function (k) {
              return '<option value="' + esc(k) + '"' + (state.bizKind === k ? ' selected' : '') + '>' +
                (k === 'hepsi' ? 'Tüm türler' : esc(k)) + '</option>';
            }).join('') + '</select>' +
        '</div>' +
        '<div class="findchips">' +
          '<button class="chip sm ' + (state.bizOpenOnly ? 'on' : '') + '" data-action="biz-open-only">' +
            icon('clock', 12) + 'Açık olanlar</button>' +
          '<button class="chip sm ' + (state.bizRandevuOnly ? 'on' : '') + '" data-action="biz-randevu-only">' +
            icon('calendar', 12) + 'Randevu alınabilir</button>' +
          '<span class="findcount" id="bizcount">' + bizFindCount() + ' işletme</span>' +
          '<button class="linkbtn" data-action="biz-clear">Filtreleri temizle</button>' +
        '</div>' +
      '</section>' +

      '<div class="modlinks">' +
        '<button class="modlink" data-action="goto" data-view="eczane">' +
          '<span class="ml-ic" style="color:#B03A2E;background:#FBE7E3">' + icon('pill', 17) + '</span>' +
          '<span class="ml-b"><b>Nöbetçi eczane</b><small>' + esc(eczaneToday().name) + ' · ' +
            esc(eczaneToday().hours || D.eczane.hours) + '</small></span>' + icon('arrow', 16) + '</button>' +
        '<button class="modlink" data-action="goto" data-view="taksi">' +
          '<span class="ml-ic" style="color:#8A5A2B;background:#F7EEE1">' + icon('car', 17) + '</span>' +
          '<span class="ml-b"><b>Taksi durağı</b><small>' + esc(state.taksi[0].name) + ' · ' +
            state.taksi[0].cars + ' araç</small></span>' + icon('arrow', 16) + '</button>' +
      '</div>' +

      '<section class="card pad">' +
        '<h3>İşletme hesabı kuralları</h3>' +
        '<ul class="priv">' +
          '<li>' + icon('check', 13) + 'Kayıtlı adres mahalle sınırı içinde olmalı</li>' +
          '<li>' + icon('check', 13) + 'İzinli paylaşım: çalışma saati, kapanış, nöbetçi eczane</li>' +
          '<li>' + icon('check', 13) + 'Promosyon günde 1, akışta “Reklam” etiketiyle</li>' +
          '<li>' + icon('check', 13) + 'Sakin gönderisini kaldıramaz, yorum silemez</li>' +
        '</ul>' +
        '<div class="krow">' +
          '<span class="kchip">Aylık 349 ₺ · ücretli hesap</span>' +
          '<span class="kchip ok">' + icon('check', 11) + 'Mahalle içi kayıtlı adres</span>' +
        '</div>' +
        '<p class="wa-note">' + icon('wa', 14) +
          'Mesajlar WhatsApp’a hazır taslakla gider: “Kapıda kaldım, çilingir lazım. Mahalle: Caferağa”. ' +
          'Numaranız yalnızca o işletmeyle paylaşılır; uygulama telefon numaranızı istemez veya saklamaz. ' +
          'Demo numaraları kurgusaldır.</p>' +
      '</section>' +

      '<h2 class="sec-h">Hizmet işletmeleri · ' + D.hizmet.length + '</h2>' +
      '<p class="lead-p">Kapıda kalma, su kaçağı, tüp gaz, temizlik, tamir, veteriner… ' +
        'Mahalle içinde, kayıtlı adresi olan hizmet işletmeleri.</p>' +
      '<div class="filters">' + groups.map(function (g) {
        return '<button class="chip ' + (state.hizFilter === g[0] ? 'on' : '') +
          '" data-action="hiz-filter" data-g="' + g[0] + '">' + g[1] + '</button>';
      }).join('') + '</div>' +
      '<div class="pros" id="hizlist">' + bizHizList() + '</div>' +

      '<h2 class="sec-h">Dükkânlar</h2>' +
      '<div class="pros" id="shoplist">' + bizShopList() + '</div>' +

      '<h2 class="sec-h">Taksi durakları</h2>' +
      '<p class="lead-p">Duraklar da işletme hesabı açar; araç sayısı ve çalışma saatini durak kendisi günceller.</p>' +
      '<div class="pros">' + state.taksi.map(taksiCard).join('') + '</div>' +

      '<p class="scope-note">' + icon('bank', 13) +
        ' Kurumsal hesaplar (belediye, emniyet, itfaiye, AFAD) ve yetki matrisi: ' +
        '<button class="linkbtn" data-action="goto" data-view="esnaf">Kurumlar sayfası</button></p>';
  }

  function hizmetCard(x) {
    return '' +
      '<article class="card pro">' +
        bizPop(x) +
  '<div class="pro-av">' + x.emoji + '</div>' +
        '<div class="pro-b">' +
          '<div class="pro-h"><b>' + esc(x.name) + '</b>' +
            '<span class="openpill ' + (bizOpenNow(x) ? 'on' : 'off') + '">' + (bizOpenNow(x) ? 'Açık' : 'Kapalı') + '</span>' +
          '</div>' +
          '<div class="pro-job">' + esc(x.kind) + ' · ' + esc(x.addr) + ' · ' + esc(x.hours) +
            (trustOf('b:' + x.id).n ? ' · ' + trustChips('b:' + x.id, 2) + trustGiveBtn('b:' + x.id, x.name) : '') + '</div>' +
          '<p>' + esc(x.note) + '</p>' +
          '<div class="krow">' +
            '<span class="kchip ok">' + icon('check', 11) + 'Mahalle içi kayıtlı adres</span>' +
            '<span class="kchip">Yanıt: ' + esc(x.resp) + '</span>' +
            (x.group === 'acil' ? '<span class="kchip acil">' + icon('alert', 10) + 'Acil çağrı</span>' : '') +
          '</div>' +
          '<div class="pro-f">' +
            '<span class="softpill">' + esc(x.hours) + '</span>' +
            followBizBtn(x.id) +
            bizQuick(x) +
            waBtn(x, 'btn-wa btn-sm') +
          '</div>' +
        '</div>' +
      '</article>';
  }

  var KTYPE = {
    'Belediye': ['#3F6BA8', '#E9EFF9'],
    'Emniyet': ['#2F5E8C', '#E4ECF8'],
    'İtfaiye': ['#B03A2E', '#FBEAE7'],
    'AFAD': ['#A9701A', '#FBF1DE'],
    'Zabıta': ['#16694C', '#E7F1EA']
  };

  function coversHood(k, h) {
    if (k.covers === 'il' || k.covers === 'ilce') return true;
    return k.covers.indexOf(h.name) > -1;
  }

  function kurumlarFor(h) {
    return D.kurumlar.filter(function (k) { return coversHood(k, h); });
  }

  function coverLabel(k, h) {
    if (k.covers === 'il') return esc(h.il) + ' geneli';
    if (k.covers === 'ilce') return esc(h.ilce) + ' geneli · tüm mahalleler';
    var extra = k.covers.length > 3 ? '…' : '';
    return esc(k.covers.slice(0, 3).join(', ')) + extra + ' · ' + k.covers.length + ' mahalle';
  }

  function kurumCard(k) {
    var c = KTYPE[k.type] || KTYPE['Zabıta'];
    return '<article class="card pro">' +
      '<div class="pro-av">' + k.emoji + '</div>' +
      '<div class="pro-b">' +
        '<div class="pro-h"><b>' + esc(k.name) + '</b>' + tag(k.type, c[0], c[1]) + '</div>' +
        '<div class="pro-job">' + coverLabel(k, state.hood) + ' · makam hesabı · ' + k.officers +
          ' yetkili · 2 imza kuralı</div>' +
        '<div class="krow">' +
          '<span class="kchip ok">' + icon('check', 11) + '@' + esc(k.domain) + ' doğrulandı</span>' +
          '<span class="kchip">Yayın: ' + esc(k.can) + '</span>' +
          '<span class="kchip ' + (k.remove === 'Yok' || k.remove === 'Yok — yalnızca yayınlar' ? 'off' : '') + '">' +
            'Kaldırma: ' + esc(k.remove) + '</span>' +
        '</div>' +
        '<p class="klog">Son yayın ' + esc(k.last) + ' · hazırlayan ' + esc(k.prepared) +
          ' · onaylayan ' + esc(k.approved) + ' <span class="klog-n">(iç kayıt, isim yayınlanmaz)</span></p>' +
        (me().account === 'sakin'
          ? '<div class="pro-f"><button class="btn btn-ghost btn-sm" data-action="msg-start" data-n="' + esc(k.name) +
              '" data-t="kurum" data-e="' + k.emoji + '">' + icon('msg', 15) + 'Mesaj gönder</button></div>'
          : '') +
      '</div></article>';
  }

  function matrixCard() {
    var rows = [
      ['Belediye', 'Duyuru, etkinlik, reklam', 'Hizmet &amp; altyapı kategorisindeki sakin gönderisi'],
      ['Emniyet', 'Yalnızca Resmî kanal', 'Güvenlik, tehdit, kişisel veri ifşası'],
      ['İtfaiye', 'Duyuru + acil (en üste sabitlenir)', 'Yok — yalnızca yayınlar'],
      ['İşletme', 'Profil, etkinlik, günde 1 promosyon', 'Yok']
    ];
    return '<section class="card pad mt">' +
      '<h3>Kim neyi kaldırabilir?</h3>' +
      '<table class="matrix"><thead><tr><th>Hesap</th><th>Yayın</th><th>Kaldırma yetkisi</th></tr></thead><tbody>' +
      rows.map(function (r) {
        return '<tr><td><b>' + r[0] + '</b></td><td>' + r[1] + '</td><td>' + r[2] + '</td></tr>';
      }).join('') +
      '</tbody></table>' +
      '<div class="conflict">' + icon('ban', 16) +
        '<p><b>Çıkar çatışması kuralı:</b> Hiçbir kurum kendisini eleştiren gönderiyi kaldıramaz. ' +
        'Böyle bir talep bağımsız moderatöre (platform veya mahalle gönüllüsü) gider. ' +
        'Bu kural olmadan uygulama sansür aracı olarak görülür.</p></div>' +
      '</section>';
  }

  function planCard(name, price, text, hot) {
    return '<article class="plan ' + (hot ? 'hot' : '') + '">' +
      '<b>' + esc(name) + '</b><strong>' + esc(price) + '</strong><p>' + esc(text) + '</p></article>';
  }

  function unitCard(emoji, name, kind, text) {
    return '<article class="card pro">' +
      '<div class="pro-av">' + emoji + '</div>' +
      '<div class="pro-b"><div class="pro-h"><b>' + esc(name) + '</b>' + tag('Alt hesap', '#16694C', '#E7F1EA') + '</div>' +
      '<div class="pro-job">' + esc(kind) + ' · ' + esc(state.hood.ilce) + ' Belediyesi alt birimi</div>' +
      '<p>' + esc(text) + '</p>' +
      '<div class="pro-f"><span class="softpill">Duyuru yetkisi · yorum yok</span></div></div></article>';
  }

  function shopCard(s) {
    var paid = s.plan === 'Ücretli hesap';
    var left = (s.promo ? s.promo.cap - s.promo.used : 0);
    return '' +
      '<article class="card pro">' +
        bizPop(s) +
        '<div class="pro-av">' + s.emoji + '</div>' +
        '<div class="pro-b">' +
          '<div class="pro-h"><b>' + esc(s.name) + '</b>' +
            '<span class="openpill ' + (bizOpenNow(s) ? 'on' : 'off') + '">' +
              (bizOpenNow(s) ? 'Açık' : 'Kapalı') + '</span>' +
            mahalleDostuChip(s) +
            (s.duty ? '<span class="dutytag sm">' + icon('clock', 10) + 'Bu gece nöbetçi</span>' : '') +
            (paid ? '<span class="paidtag">Ücretli hesap</span>' : '<span class="softtag">Ücretsiz hesap</span>') + '</div>' +
          '<div class="pro-job">' + esc(s.kind) + ' · ' + esc(s.addr) + ' · ' + s.since + '’den beri' +
            (trustOf('b:' + s.id).n ? ' · ' + trustChips('b:' + s.id, 2) + trustGiveBtn('b:' + s.id, s.name) : '') + '</div>' +
        (bizModChips(s.id)
          ? '<div class="krow modrow">' + bizModChips(s.id) + '</div>'
          : '') +
          '<div class="krow">' +
            '<span class="kchip ok">' + icon('check', 11) + 'Mahalle içi kayıtlı adres</span>' +
            '<span class="kchip">İzinli: ' + s.allowed.map(esc).join(' · ') + '</span>' +
            (s.promo && s.promo.cap
              ? '<span class="kchip ' + (left ? '' : 'off') + '">Promosyon ' + s.promo.used + '/' + s.promo.cap + '</span>'
              : '') +
          '</div>' +
          '<p>' + esc(s.note) + '</p>' +
          '<div class="pro-f">' +
            '<span class="softpill">' + esc(bizOpenText(s)) + '</span>' +
            ((state.bizModuller[s.id] || []).indexOf('sira') > -1 ? siraBtn(s) : '') +
            ((state.bizModuller[s.id] || []).indexOf('sadakat') > -1
              ? '<span class="softpill">🎁 ' + sadakatOf(s.id).hedef + ' damga = 1 ikram</span>' : '') +
            followBizBtn(s.id) +
            bizQuick(s, false) +
            ((s.allowed || []).indexOf('Randevu') > -1
              ? '<button class="btn btn-primary btn-sm" data-action="goto" data-view="randevu">Randevu al</button>'
              : '') +
            (me().account === 'sakin'
              ? '<button class="btn btn-ghost btn-sm" data-action="msg-start" data-n="' + esc(s.name) +
                  '" data-t="isletme" data-e="' + s.emoji + '">' + icon('msg', 15) + 'Mesaj</button>'
              : '') +
            waBtn(s, 'btn-wa btn-sm') +
            '<button class="btn btn-ghost btn-sm" data-action="demo-biz" data-id="' + s.id + '" title="Demo: bu işletmenin panelini gör">Paneli gör</button>' +
          '</div>' +
        '</div>' +
      '</article>';
  }

  /* ------------------------------------------------------------------ */
  /* mahalle                                                             */
  /* ------------------------------------------------------------------ */
  function methodStats(h) {
    if (h.pilot) return D.methods;
    var a = Math.round(h.verified * 0.65);
    return { 'Davet linki': a, 'Muhtar daveti': Math.max(0, h.verified - a) };
  }

  function viewHood() {
    var h = state.hood;
    var pct = Math.round((h.reached / h.households) * 100);
    var ms = methodStats(h);
    var methods = Object.keys(ms);
    var sum = methods.reduce(function (a, k) { return a + ms[k]; }, 0) || 1;
    var m = D.moderation;
    return '' +
      '<div class="page-h"><div><p class="crumb">' + esc(h.ilce) + ' · ' + esc(h.il) + '</p><h1>Mahalle</h1></div></div>' +

      '<section class="card bldg-hero">' +
        '<div class="bh-l"><span class="bh-ic">' + icon('map', 22) + '</span>' +
          '<div><h2>' + esc(h.name) + '</h2><p>' + h.streets + ' sokak · ' + num(h.households) + ' hane</p></div></div>' +
        '<div class="bh-r"><b>' + num(h.verified) + '</b><small>doğrulanmış komşu</small></div>' +
      '</section>' +

      (function () {
        var q = neighborhoodScore();
        return '<section class="card pad trustqual">' +
          '<div class="tq-h"><div><h3>Mahalle güven seviyesi</h3>' +
            '<p class="tq-level">' + esc(q.label) + '</p></div>' +
            '<span class="tq-chip ' + q.level + '">' + (q.level === 'yuksek' ? 'Yüksek' : q.level === 'orta' ? 'Orta' : 'Gelişiyor') + '</span></div>' +
          '<ul class="tq-list">' + q.quals.map(function (x) {
            return '<li>' + icon('check', 13) + esc(x) + '</li>';
          }).join('') + '</ul>' +
          '<p class="muted">Sayısal komşuluk skoru yalnızca algoritmada kullanılır; kullanıcıya gösterilmez. ' +
            'Akışta güvenilir içerik ve Mahalle Dostu işletmeler öne çıkar.</p>' +
        '</section>';
      })() +

      '<div class="grid2">' +
        '<section class="card pad">' +
          '<h3>Yoğunluk</h3>' +
          '<div class="bar big"><i style="width:' + pct + '%"></i></div>' +
          '<p class="muted">' + num(h.households) + ' hanenin ' + num(h.reached) + '’inde en az bir kişi var (%' + pct +
            '). ' + (h.pilot ? 'Mahalle açık; yoğunluk arttıkça daha çok iş görür.'
              : 'Mahalle yeni açıldı. Davet linkini paylaşarak komşularını ekle.') + '</p>' +
          '<button class="btn btn-ghost btn-sm" data-action="invite">' + icon('share', 15) + 'Davet linkini kopyala</button>' +
        '</section>' +
        '<section class="card pad">' +
          '<h3>Onay yolları</h3>' +
          '<ul class="mbars">' + methods.map(function (k) {
            return '<li><span>' + esc(k) + '</span><div class="mini-bar"><i style="width:' +
              Math.round((ms[k] / sum) * 100) + '%"></i></div><b>' + num(ms[k]) + '</b></li>';
          }).join('') + '</ul>' +
          '<p class="muted">' + (state.queue.pending
            ? 'Şu an <b>' + state.queue.pending + '</b> kişi davet linki bekliyor. Link olmadan kimse akışı göremez; ' +
              'bekleyenlerin listesi tutulmaz.'
            : 'Davet linki bekleyen yok. Link olmadan kimse akışı göremez; bekleyenlerin listesi tutulmaz.') + '</p>' +
        '</section>' +
      '</div>' +

      '<section class="card pad">' +
        '<h3>Komşu mahalleler</h3>' +
        '<ul class="nb">' + neighborsFor(h).map(function (n) {
          return '<li><b>' + esc(n.name) + '</b><small>' + esc(n.ilce) + ' · ' + esc(n.distance) + '</small>' +
            '<span>' + num(n.verified) + ' komşu</span></li>';
        }).join('') + '</ul>' +
        '<p class="muted">Mahalleler arasında yalnızca herkese açık yayınlar (kayıp, etkinlik, duyuru) geçer. ' +
          'Komşu listesi, sohbet ve adres bilgisi mahalle dışına çıkmaz.</p>' +
      '</section>' +

      '<div class="grid2">' +
        '<section class="card pad">' +
          '<h3>Moderasyon</h3>' +
          '<div class="mod-stat">' +
            '<div><b>' + m.removed + '</b><span>son 30 günde kaldırılan</span></div>' +
          '</div>' +
          '<ul class="mod-list">' +
            '<li><span>Siyasi içerik</span><b>' + m.political + '</b></li>' +
            '<li><span>Hakaret</span><b>' + m.insult + '</b></li>' +
            '<li><span>Spam / reklam</span><b>' + m.spam + '</b></li>' +
          '</ul>' +
          '<p class="muted">Siyasi paylaşım kuralı ilk ihlalde kaldırma, tekrarında 30 gün askı.</p>' +
        '</section>' +
        '<section class="card pad">' +
          '<h3>Gizlilik</h3>' +
          '<ul class="priv">' +
            '<li>' + icon('check', 13) + 'Kayıtta yalnızca e-posta ve mahalle</li>' +
            '<li>' + icon('check', 13) + 'Telefon, adres, sokak, bina, daire yok</li>' +
            '<li>' + icon('check', 13) + 'Konum toplanmaz, profil fotoğrafı yok</li>' +
            '<li>' + icon('check', 13) + 'E-posta komşulara gösterilmez</li>' +
            '<li>' + icon('check', 13) + 'Reklamlar kişiselleştirilmez</li>' +
          '</ul>' +
        '</section>' +
      '</div>' +

      '<section class="card pad">' +
        '<h3>Muhtar</h3>' +
        '<div class="muhtar">' + av(state.hood.pilot ? 'Hüseyin Akgün' : state.hood.name + ' Muhtarlığı', 'lg') +
          '<div><b>' + (h.pilot ? 'Hüseyin Akgün' : esc(h.name) + ' Muhtarlığı') + '</b>' +
          '<small>' + (h.pilot ? esc(h.name) + ' Muhtarı' : 'Muhtar hesabı henüz doğrulanmadı') + '</small>' +
          '<p>Doğrulanmış muhtar hesabı: mahalle duyurusu yayınlar, ' +
          'davet linki üretir, belediye taleplerini iletir.</p></div>' +
        '</div>' +
        '<div class="chiprow">' + (h.pilot
          ? '<span class="softpill">' + icon('check', 12) + 'Muhtar doğrulandı</span>' +
            '<span class="softpill">' + esc(h.ilce) + ' Belediyesi ile hat açık</span>'
          : '<span class="softpill">' + icon('clock', 12) + 'Muhtarlık daveti bekleniyor</span>') + '</div>' +
      '</section>' +

      '<section class="card pad">' +
        '<h3>Türkiye mahalle verisi</h3>' +
        '<div class="pulse">' +
          '<div><b>81</b><span>il</span><small>tamamı</small></div>' +
          '<div><b>1.010</b><span>ilçe</span><small>tamamı</small></div>' +
          '<div><b>32.000</b><span>mahalle</span><small>arama hazır</small></div>' +
          '<div><b>' + neighborsFor(h).length + '</b><span>komşu mahalle</span><small>' + esc(h.ilce) + '</small></div>' +
        '</div>' +
        '<p class="muted">Liste uygulamanın içinde; katılırken mahalleni arayarak bulursun. Her mahalle açık.</p>' +
      '</section>' +

      '<section class="card pad">' +
        '<h3>Mahalle kuralları</h3>' +
        '<ul class="rules">' + D.rules.map(function (r) {
          return '<li>' + icon('check', 14) + '<span>' + esc(r) + '</span></li>';
        }).join('') + '</ul>' +
      '</section>';
  }
  /* ------------------------------------------------------------------ */
  /* yönetici paneli                                                     */
  /* ------------------------------------------------------------------ */
  var ADMIN_CODE_HASH = 'fc8c7b3df41155a624dc917f6cb4d0a8fe86c752f419131da8cc4b9dcc71cc53';
  var ADMIN_SALT = 'mahallemiz|';
  var ADMIN_SESSION_MS = 20 * 60 * 1000;
  var ADMIN_LOCK_MS = 60 * 1000;
  var ADMIN_MAX_FAILS = 5;

  function admKey(il, ilce, mah) { return il + '|' + ilce + '|' + mah; }
  function admOff(k) { return !!state.hoodOff[k]; }

  var ADM_INDEX = null;
  function admIndex() {
    if (ADM_INDEX) return ADM_INDEX;
    var M = window.KAPI_MAHALLE || {};
    var out = [];
    Object.keys(M).forEach(function (il) {
      Object.keys(M[il]).forEach(function (ilce) {
        M[il][ilce].forEach(function (mah) {
          out.push({ il: il, ilce: ilce, mah: mah, hay: fold(il + ' ' + ilce + ' ' + mah) });
        });
      });
    });
    out.sort(function (a, b) {
      if (a.il !== b.il) return a.il.localeCompare(b.il, 'tr');
      if (a.ilce !== b.ilce) return a.ilce.localeCompare(b.ilce, 'tr');
      return a.mah.localeCompare(b.mah, 'tr');
    });
    ADM_INDEX = out;
    return out;
  }

  function admFiltered() {
    var q = fold(state.admin.q || '').trim();
    var il = state.admin.il;
    return admIndex().filter(function (r) {
      if (il && r.il !== il) return false;
      return !q || r.hay.indexOf(q) > -1;
    });
  }

  async function sha256Hex(str) {
    var buf = new TextEncoder().encode(str);
    var d = await crypto.subtle.digest('SHA-256', buf);
    return Array.prototype.map.call(new Uint8Array(d), function (b) {
      return ('0' + b.toString(16)).slice(-2);
    }).join('');
  }

  function audit(action, target) {
    state.audit.unshift({ at: new Date().toISOString(), actor: 'admin', action: action, target: target || '' });
    if (state.audit.length > 60) state.audit.length = 60;
  }

  function viewAdmin() {
    if (!window.KAPI_MAHALLE) loadMahalle();
    if (state.admin.authed && state.admin.at && (Date.now() - state.admin.at) > ADMIN_SESSION_MS) {
      state.admin.authed = false;
      audit('oturum-zaman-asimi', 'panel');
      save();
    }
    if (state.admin.authed) state.admin.at = Date.now();
    if (!state.admin.authed) return admLogin();
    if (!window.KAPI_MAHALLE) {
      return '<div class="page-h"><div><p class="crumb">Yönetici</p><h1>Panel</h1></div></div>' +
        '<div class="card pad"><p class="muted">Mahalle verisi yükleniyor…</p></div>';
    }
    var tabs = [['ozet', 'Özet'], ['mahalleler', 'Mahalleler'], ['moderasyon', 'Moderasyon'], ['kaynaklar', 'Kaynaklar'], ['hesaplar', 'Hesaplar']];
    return '' +
      '<div class="page-h"><div><p class="crumb">Yönetici · tüm Türkiye</p><h1>Panel</h1></div>' +
        '<button class="btn btn-ghost btn-sm" data-action="adm-logout">' + icon('lock', 15) + 'Çıkış</button></div>' +
      '<div class="adm-tabs">' + tabs.map(function (t) {
        return '<button class="adm-tab' + (state.admin.tab === t[0] ? ' on' : '') +
          '" data-action="adm-tab" data-t="' + t[0] + '">' + t[1] + '</button>';
      }).join('') + '</div>' +
      (state.admin.tab === 'ozet' ? admOzet()
        : state.admin.tab === 'mahalleler' ? admMahalleler()
          : state.admin.tab === 'moderasyon' ? admMod()
            : state.admin.tab === 'kaynaklar' ? admKaynaklar()
              : admHesaplar());
  }

  function admLogin() {
    return '<div class="join-wrap"><div class="join-card">' +
      '<div class="jbrand">' + brandMark() + '<span>Mahallem</span></div>' +
      '<h2>Yönetici paneli</h2>' +
      '<p class="sub">Tüm Türkiye’deki mahalleleri aç/kapat, pilot seç, kurum ve işletme hesaplarını ' +
        'yönet, moderasyon kuyruğunu gör.</p>' +
      '<label class="flabel" for="admcode">Yönetici kodu</label>' +
      '<div class="code-row">' +
        '<input class="inp" id="admcode" data-bind="adm-code" inputmode="numeric" maxlength="6" ' +
          'placeholder="6 haneli kod" value="' + esc(state.admin.code || '') + '">' +
        '<button class="btn btn-primary" data-action="adm-login">Giriş</button>' +
      '</div>' +
      '<p class="privacy-note">' + icon('lock', 13) +
        ' Kod herkese açık değildir; demo kodu README dosyasında. ' +
        'Bu kapı yalnızca arayüz kilidi — gerçek güvenlik sunucu tarafı oturum + 2FA ister.</p>' +
      '</div></div>';
  }

  function admOzet() {
    var idx = admIndex();
    var closed = 0, byIl = {};
    idx.forEach(function (r) {
      byIl[r.il] = (byIl[r.il] || 0) + 1;
      if (admOff(admKey(r.il, r.ilce, r.mah))) closed++;
    });
    var top = Object.keys(byIl).sort(function (a, b) { return byIl[b] - byIl[a]; }).slice(0, 10);
    var max = byIl[top[0]] || 1;
    return '<div class="adm-stats">' +
        '<div class="adm-stat"><b>' + num(idx.length) + '</b><span>mahalle</span></div>' +
        '<div class="adm-stat"><b>' + num(idx.length - closed) + '</b><span>yayında</span></div>' +
        '<div class="adm-stat"><b>' + num(closed) + '</b><span>kapalı</span></div>' +
        '<div class="adm-stat"><b>81</b><span>il · 1.010 ilçe</span></div>' +
      '</div>' +
      '<section class="card pad">' +
        '<h3>İl dağılımı · ilk 10</h3>' +
        '<ul class="adm-il-list">' + top.map(function (il) {
          return '<li><span>' + esc(il) + '</span><i style="width:' + Math.round((byIl[il] / max) * 100) + '%"></i>' +
            '<b>' + num(byIl[il]) + '</b></li>';
        }).join('') + '</ul>' +
        (closed ? '<button class="btn btn-primary btn-sm" data-action="adm-open-all">' +
          'Kapalı ' + num(closed) + ' mahalleyi yeniden aç</button>' : '') +
      '</section>' +
      '<section class="card pad">' +
        '<h3>İşlem günlüğü · son ' + Math.min(8, state.audit.length) + '</h3>' +
        (state.audit.length
          ? '<div class="adm-rows">' + state.audit.slice(0, 8).map(function (a) {
            return '<div class="adm-row"><div class="adm-r-b"><b>' + esc(a.action) + '</b>' +
              '<small>' + esc(a.target) + ' · ' + esc(String(a.at).replace('T', ' ').slice(0, 19)) + '</small></div>' +
              '<span class="adm-badge">' + esc(a.actor) + '</span></div>';
          }).join('') + '</div>'
          : '<p class="muted">Henüz kayıt yok. Giriş, kaldırma ve bildirim kararları buraya yazılır.</p>') +
        '<p class="privacy-note">' + icon('lock', 13) +
          ' Gerçek üründe bu kayıt değiştirilemez (append-only) olur ve sunucuda tutulur.</p>' +
      '</section>';
  }

  function admMahalleler() {
    var ils = Object.keys(window.KAPI_MAHALLE || {}).sort(function (a, b) { return a.localeCompare(b, 'tr'); });
    return '<div class="adm-bar">' +
        '<input class="inp" id="adm-q" data-bind="adm-q" placeholder="Mahalle, ilçe veya il ara…" value="' +
          esc(state.admin.q) + '" autocomplete="off">' +
        '<select class="inp adm-sel" data-bind="adm-il">' +
          '<option value="">Tüm iller</option>' + ils.map(function (i) {
            return '<option value="' + esc(i) + '"' + (state.admin.il === i ? ' selected' : '') + '>' +
              esc(i) + '</option>';
          }).join('') + '</select>' +
      '</div>' +
      '<div id="adm-list">' + admList() + '</div>';
  }

  function admList() {
    var rows = admFiltered();
    var per = 40;
    var maxPage = Math.max(1, Math.ceil(rows.length / per));
    var page = Math.min(Math.max(0, state.admin.page), maxPage - 1);
    var slice = rows.slice(page * per, page * per + per);
    return '<div class="adm-count">' + num(rows.length) + ' mahalle' +
        (rows.length ? ' · ' + (page * per + 1) + '–' + Math.min(rows.length, (page + 1) * per) : '') + '</div>' +
      '<div class="adm-rows">' + slice.map(function (r) {
        var k = admKey(r.il, r.ilce, r.mah);
        var off = admOff(k);
        var pilot = r.il === 'İstanbul' && r.ilce === 'Kadıköy' && r.mah === PILOT;
        return '<div class="adm-row' + (off ? ' off' : '') + '">' +
            '<div class="adm-r-b"><b>' + esc(r.mah) + '</b><small>' + esc(r.ilce) + ', ' + esc(r.il) + '</small></div>' +
            (pilot ? '<span class="adm-badge pilot">Pilot</span>' : '') +
            '<span class="adm-badge ' + (off ? 'closed' : 'open') + '">' + (off ? 'Kapalı' : 'Yayında') + '</span>' +
            '<button class="btn btn-ghost btn-xs" data-action="adm-toggle" data-k="' + esc(k) + '">' +
              (off ? 'Aç' : 'Kapat') + '</button>' +
          '</div>';
      }).join('') + '</div>' +
      '<div class="adm-pager">' +
        '<button class="btn btn-ghost btn-sm" data-action="adm-page" data-p="' + (page - 1) + '"' +
          (page <= 0 ? ' disabled' : '') + '>← Önceki</button>' +
        '<span>' + (page + 1) + ' / ' + maxPage + '</span>' +
        '<button class="btn btn-ghost btn-sm" data-action="adm-page" data-p="' + (page + 1) + '"' +
          (page >= maxPage - 1 ? ' disabled' : '') + '>Sonraki →</button>' +
      '</div>';
  }

  var REASONS = {
    siyasi: 'Siyasi içerik',
    hakaret: 'Hakaret / tehdit',
    spam: 'Spam / reklam',
    kisisel: 'Kişisel veri ifşası',
    yanlis: 'Yanıltıcı bilgi'
  };

  function reportSheet() {
    var r = state.report;
    return '<section class="card composer reportbox">' +
        '<div class="comp-top">' + icon('ban', 18) +
          '<div><b>Gönderiyi şikayet et</b><small>Bildirim moderasyon kuyruğuna düşer; kararı yönetici verir</small></div></div>' +
        '<div class="comp-rows"><div class="comp-label">Gerekçe</div>' +
          '<div class="comp-cats">' + Object.keys(REASONS).map(function (k) {
            return '<button class="chip sm ' + (r.reason === k ? 'on' : '') +
              '" data-action="report-reason" data-r="' + k + '">' + REASONS[k] + '</button>';
          }).join('') + '</div></div>' +
        '<p class="comp-note">' + icon('lock', 13) +
          ' Bildirimin gönderi sahibine gösterilmez. Aynı gönderiyi bir kez bildirebilirsin.</p>' +
        '<div class="comp-f">' +
          '<button class="btn btn-ghost btn-sm" data-action="report-cancel">Vazgeç</button>' +
          '<button class="btn btn-primary btn-sm" data-action="report-send">Bildir</button>' +
        '</div>' +
      '</section>';
  }

  function simpleHash(str) {
    var h = 2166136261;
    var t = String(str || '');
    for (var i = 0; i < t.length; i++) {
      h ^= t.charCodeAt(i);
      h = (h * 16777619) >>> 0;
    }
    return 'h' + h.toString(16);
  }

  function admMod() {
    var m = D.moderation;
    var reps = state.reports.map(function (r) {
      var p2 = state.posts.filter(function (x) { return x.id === r.postId; })[0];
      return { r: r, p: p2 };
    }).filter(function (x) { return x.p; });
    return '<div class="adm-stats">' +
        '<div class="adm-stat"><b>' + num(m.removed) + '</b><span>bu ay kaldırılan</span></div>' +
        '<div class="adm-stat"><b>' + num(m.political) + '</b><span>siyasi</span></div>' +
        '<div class="adm-stat"><b>' + reps.length + '</b><span>bekleyen bildirim</span></div>' +
        '<div class="adm-stat"><b>' + state.evidence.length + '</b><span>delil paketi</span></div>' +
      '</div>' +

      '<section class="card pad">' +
        '<h3>Bekleyen bildirimler · ' + reps.length + '</h3>' +
        (reps.length
          ? '<div class="adm-rows">' + reps.map(function (x) {
            return '<div class="adm-row">' +
                '<div class="adm-r-b"><b>' + esc(x.p.text.slice(0, 90)) + (x.p.text.length > 90 ? '…' : '') + '</b>' +
                  '<small>' + esc(x.p.author) + ' · ' + esc(REASONS[x.r.reason] || x.r.reason) + '</small></div>' +
                '<button class="btn btn-ghost btn-xs" data-action="adm-rep-keep" data-id="' + x.r.id + '">Bırak</button>' +
                '<button class="btn btn-primary btn-xs" data-action="adm-rep-remove" data-id="' + x.r.id + '">Kaldır + delil</button>' +
              '</div>';
          }).join('') + '</div>'
          : '<p class="muted">Bekleyen bildirim yok. Sakinler gönderi altındaki şikayet düğmesini kullanır.</p>') +
        '<p class="privacy-note">' + icon('lock', 13) +
          ' Kaldırma kararı gerekçesiyle kaydedilir; kullanıcı itiraz edebilir. ' +
          'Delil paketi silinmez, yalnızca yetkili talep üzerine paylaşılır.</p>' +
      '</section>' +

      (state.evidence.length
        ? '<section class="card pad"><h3>Delil paketleri · ' + state.evidence.length + '</h3>' +
          '<div class="adm-rows">' + state.evidence.slice(0, 6).map(function (ev) {
            return '<div class="adm-row"><div class="adm-r-b"><b>' + esc(ev.no) + ' · ' + esc(ev.reason) + '</b>' +
              '<small>İçerik ' + esc(ev.contentHash) + ' · IP ' + esc(ev.ip) + ' · ' + esc(ev.at) + '</small></div>' +
              '<span class="adm-badge closed">Saklanıyor</span></div>';
          }).join('') + '</div></section>'
        : '');
  }

  function admKaynaklar() {
    var d = kaynakData();
    var pend = kaynakPending();
    var ap = kaynakApproved();
    var srcs = d.sources || [];
    var okCount = srcs.filter(function (s) { return s.ok; }).length;
    return '<div class="adm-stats">' +
        '<div class="adm-stat"><b>' + srcs.length + '</b><span>kaynak site</span></div>' +
        '<div class="adm-stat"><b>' + okCount + '</b><span>sağlıklı</span></div>' +
        '<div class="adm-stat"><b>' + pend.length + '</b><span>onay bekleyen</span></div>' +
        '<div class="adm-stat"><b>' + ap.length + '</b><span>aktarılan</span></div>' +
      '</div>' +

      '<section class="card pad">' +
        '<h3>Kaynaklar</h3>' +
        '<div class="adm-rows">' + (srcs.length ? srcs.map(function (s) {
          var when = s.checkedAt ? new Date(s.checkedAt).toLocaleString('tr-TR', {
            day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit'
          }) : '—';
          return '<div class="adm-row' + (s.ok ? '' : ' off') + '">' +
              '<div class="adm-r-b"><b>' + esc(s.name) + '</b><small>' + esc(s.domain) +
                ' · ' + esc(when) + (s.ok ? ' · ' + s.count + ' duyuru' : ' · ' + esc(s.error || 'hata')) +
              '</small></div>' +
              '<span class="adm-badge ' + (s.ok ? 'open' : 'closed') + '">' + (s.ok ? 'Çekildi' : 'Hata') + '</span>' +
              '<a class="btn btn-ghost btn-xs" href="' + esc(s.list) + '" target="_blank" rel="noopener noreferrer">Kaynağı aç</a>' +
            '</div>';
        }).join('') : '<p class="muted">Kaynak tanımlı değil.</p>') + '</div>' +
        '<p class="privacy-note">' + icon('lock', 13) +
          ' Yalnızca allowlist’teki domainlerden, yalnızca başlık + bağlantı alınır. Tam metin kopyalanmaz; ' +
          'her aktarım kaynağıyla etiketlenir ve yönetici onayı ister.</p>' +
      '</section>' +

      '<section class="card pad">' +
        '<h3>Bekleyen aktarımlar · ' + pend.length + '</h3>' +
        (pend.length
          ? '<div class="adm-rows">' + pend.map(function (it) {
            return '<div class="adm-row">' +
                '<div class="adm-r-b"><b>' + esc(it.title) + '</b><small>' + esc(it.source) + ' · ' +
                  esc(it.domain) + '</small></div>' +
                '<button class="btn btn-ghost btn-xs" data-action="adm-src-no" data-id="' + esc(it.id) + '">Reddet</button>' +
                '<button class="btn btn-primary btn-xs" data-action="adm-src-ok" data-id="' + esc(it.id) + '">Resmî kanala al</button>' +
              '</div>';
          }).join('') + '</div>'
          : '<p class="muted">Bekleyen aktarım yok. Yeni duyurular çekim sonrası burada listelenir.</p>') +
      '</section>' +

      (ap.length
        ? '<section class="card pad"><h3>Aktarılanlar · ' + ap.length + '</h3>' +
          '<div class="adm-rows">' + ap.map(function (it) {
            return '<div class="adm-row"><div class="adm-r-b"><b>' + esc(it.title) + '</b><small>' +
              esc(it.domain) + '</small></div>' +
              '<span class="adm-badge open">Resmî kanalda</span></div>';
          }).join('') + '</div></section>'
        : '') +

      ((state.kaynakOk.length || state.kaynakNo.length)
        ? '<p class="scope-note">' + icon('refresh', 13) +
          ' <button class="linkbtn" data-action="adm-src-reset">Onay/red kararlarını sıfırla</button></p>'
        : '');
  }

  function admHesaplar() {
    return '<section class="card pad">' +
        '<h3>Kurum hesapları</h3>' +
        '<div class="adm-rows">' + D.kurumlar.map(function (k) {
          var on = state.acc.kurum[k.id] !== false;
          return '<div class="adm-row' + (on ? '' : ' off') + '">' +
              '<div class="adm-r-b"><b>' + esc(k.name) + '</b><small>' + esc(k.type) + ' · @' +
                esc(k.domain) + '</small></div>' +
              '<span class="adm-badge ' + (on ? 'open' : 'closed') + '">' + (on ? 'Doğrulanmış' : 'Askıda') + '</span>' +
              '<button class="btn btn-ghost btn-xs" data-action="adm-acc" data-k="' + k.id + '">' +
                (on ? 'Askıya al' : 'Geri aç') + '</button>' +
            '</div>';
        }).join('') + '</div>' +
      '</section>' +
      '<section class="card pad">' +
        '<h3>İşletme hesapları</h3>' +
        '<div class="adm-rows">' + D.esnaf.map(function (s) {
          var paid = state.acc.esnaf[s.id] !== false;
          return '<div class="adm-row' + (paid ? '' : ' off') + '">' +
              '<div class="adm-r-b"><b>' + esc(s.name) + '</b><small>' + esc(s.kind) + ' · ' +
                esc(s.addr) + '</small></div>' +
              '<span class="adm-badge ' + (paid ? 'open' : 'closed') + '">' + (paid ? 'Ücretli' : 'Ücretsiz') + '</span>' +
              '<button class="btn btn-ghost btn-xs" data-action="adm-paid" data-k="' + s.id + '">' +
                (paid ? 'Ücretsize al' : 'Ücretli yap') + '</button>' +
            '</div>';
        }).join('') + '</div>' +
      '</section>';
  }

  /* ------------------------------------------------------------------ */
  /* kurum / işletme demo görünümü                                       */
  /* ------------------------------------------------------------------ */
  var DEMO_ACCOUNTS = {
    sakin: { email: 'merve.kaya@ornek.com', display: 'Merve K.', account: 'sakin', since: '2024', userNo: 'MH-4821', verified: true },
    sakin2: { email: 'yeni.uye@ornek.com', display: 'Yeni Üye', account: 'sakin', since: '2026', userNo: 'MH-9901', verified: false },
    sakin3: { email: 'derya.yilmaz@ornek.com', display: 'Derya Y.', account: 'sakin', since: '2023', userNo: 'MH-6605', verified: true },
    sakin4: { email: 'selin.k@ornek.com', display: 'Selin K.', account: 'sakin', since: '2025', userNo: 'MH-1187', verified: true },
    sakin5: { email: 'huseyin.a@ornek.com', display: 'Hüseyin A.', account: 'sakin', since: '2022', userNo: 'MH-6602', verified: true },
    sakin6: { email: 'ayse.yilmaz@ornek.com', display: 'Ayşe Yılmaz', account: 'sakin', since: '2026', userNo: 'MH-6606', verified: true },
    sahip: { email: 'hasan.usta@ornek.com', display: 'Hasan Usta', account: 'sakin', since: '2021', userNo: 'MH-5201', verified: true, ownerBiz: 'e1' },
    meltem: { email: 'meltem.akyol@ornek.com', display: 'Meltem Akyol', account: 'sakin', since: '2021', userNo: 'MH-6808', verified: true, ownerBiz: 'e21' },
    randevu: { email: 'baris.demir@ornek.com', display: 'Barış Demir', account: 'sakin', since: '2024', userNo: 'MH-9034', verified: true },
    operasyon: { email: 'deniz.sahin@ornek.com', display: 'Deniz Şahin', account: 'sakin', since: '2023', userNo: 'MH-7788', verified: true },
    yonetici: { email: 'cem.aydin@ornek.com', display: 'Cem Aydın', account: 'sakin', since: '2022', userNo: 'MH-6801', verified: true },
    personel: { email: 'ece.aydin@ornek.com', display: 'Ece Aydın', account: 'sakin', since: '2024', userNo: 'MH-6802', verified: true },
    ogretmen: { email: 'elif.ogretmen@ornek.com', display: 'Elif Öğretmen', account: 'sakin', since: '2023', userNo: 'MH-7711', verified: true },
    site: { email: 'elif.kaya@ornek.com', display: 'Elif Kaya', account: 'sakin', since: '2022', userNo: 'MH-7312', verified: true },
    veli: { email: 'zeynep.arslan@ornek.com', display: 'Zeynep Arslan', account: 'sakin', since: '2024', userNo: 'MH-3345', verified: true },
    kurum: { email: 'basin@kadikoy.bel.tr', display: 'Kadıköy Belediyesi', account: 'Belediye', since: '2023' },
    muhtar: { email: 'muhtar@caferaga.example', display: 'Caferağa Muhtarlığı', account: 'Muhtar', since: '2019' }
  };
  var DEMO_MANAGER = {
    randevu: { biz: 'e1', label: 'Randevu sorumlusu: Barış Demir · Hasan Usta Berber' },
    operasyon: { biz: 'e21', label: 'Operasyon sorumlusu: Deniz Şahin · Moda Lokantası' },
    yonetici: { biz: 'e21', label: 'Personel sorumlusu: Cem Aydın · Moda Lokantası' }
  };
  var DEMO_FOUNDERS = {
    e1: DEMO_ACCOUNTS.sahip,
    e21: DEMO_ACCOUNTS.meltem,
    e2: { display: 'Mehmet Sarı', since: '2004', userNo: 'MH-7002', email: 'mehmet.sari@ornek.com' },
    e5: { display: 'Ayşe Korkmaz', since: '2008', userNo: 'MH-7005', email: 'ayse.korkmaz@ornek.com' },
    e10: { display: 'Ceren Aydın', since: '2018', userNo: 'MH-7010', email: 'ceren.aydin@ornek.com' },
    e6: { display: 'Turgut Özkan', since: '1999', userNo: 'MH-7006', email: 'turgut.ozkan@ornek.com' },
    e8: { display: 'Seda Yılmaz', since: '2017', userNo: 'MH-7008', email: 'seda.yilmaz@ornek.com' },
    e14: { display: 'Dr. Ayşe Yavuz', since: '2012', userNo: 'MH-7014', email: 'ayse.yavuz@ornek.com' },
    e15: { display: 'Gülşen Yıldız', since: '2020', userNo: 'MH-7015', email: 'gulsen.yildiz@ornek.com' },
    e16: { display: 'Kemal Öztürk', since: '2015', userNo: 'MH-7016', email: 'kemal.ozturk@ornek.com' },
    e17: { display: 'Murat Yıldırım', since: '2016', userNo: 'MH-7017', email: 'murat.yildirim@ornek.com' },
    e20: { display: 'Dr. Cemil Kaya', since: '2010', userNo: 'MH-7020', email: 'cemil.kaya@ornek.com' }
  };
  function demoFounderFor(bid) {
    var b = find(D.esnaf, bid) || find(D.hizmet, bid);
    if (!b) return null;
    var seeded = bizYonetimList(bid).filter(function (r) { return r.role === 'sahip' && r.durum === 'aktif'; })[0];
    if (seeded) {
      return {
        email: 'kurucu@' + bid + '.ornek', display: seeded.name, account: 'sakin',
        since: b.since || '2020', userNo: seeded.no, verified: true, ownerBiz: bid
      };
    }
    var seed = DEMO_FOUNDERS[bid];
    if (!seed) {
      var n = bid.replace(/\D/g, '');
      var prefix = bid.charAt(0) === 'h' ? '71' : '70';
      seed = { display: b.name + ' · kurucu', since: b.since, userNo: 'MH-' + prefix + ('00' + n).slice(-2), email: 'kurucu@' + bid + '.ornek' };
    }
    var founder = {
      email: seed.email || ('kurucu@' + bid + '.ornek'), display: seed.display,
      account: 'sakin', since: seed.since || '2020', userNo: seed.userNo, verified: true, ownerBiz: bid
    };
    var list = bizYonetimList(bid);
    if (!list.some(function (r) { return r.no === founder.userNo; })) {
      list.push({ bizId: bid, no: founder.userNo, name: founder.display, role: 'sahip', durum: 'aktif', at: 'demo', by: 'Demo kurucu' });
      state.bizYonetim[bid] = list;
    }
    if (!(D.kullanicilar || []).some(function (u) { return u.no === founder.userNo; }) &&
        !(state.yeniSakinler || []).some(function (u) { return u.no === founder.userNo; })) {
      state.yeniSakinler = state.yeniSakinler || [];
      state.yeniSakinler.push({ no: founder.userNo, name: founder.display, mahalle: state.hood.name, il: state.hood.il, kaynak: 'demo-kurucu' });
    }
    return founder;
  }
  function setBizOwnerDemo(bid) {
    var f = demoFounderFor(bid);
    if (!f) return false;
    state.user = clone(f);
    state.demoRole = 'sahip';
    state.yonetimBiz = bid;
    state.view = 'isletme';
    state.rvBiz = bid;
    state.rvBizStaff = null;
    return true;
  }

  function demoAs(role) {
    if (role === 'isletme') role = 'isletme:e1';
    if (role === 'isletme2') role = 'isletme:e5';
    if (role && role.indexOf('isletme:') === 0) {
      var bid = role.split(':')[1];
      if (setBizOwnerDemo(bid)) {
        var fb = find(D.esnaf, bid) || find(D.hizmet, bid);
        save(); render();
        window.scrollTo(0, 0);
        toast('Kurucu sakin hesabı: ' + state.user.display + ' · ' + ((fb && fb.name) || bid));
        return;
      }
    }
    var a = DEMO_ACCOUNTS[role] || DEMO_ACCOUNTS.sakin;
    state.user = clone(a);
    state.demoRole = role;
    state.yonetimBiz = null;
    if (a.ownerBiz) { state.yonetimBiz = a.ownerBiz; state.rvBiz = a.ownerBiz; state.rvBizStaff = null; }
    var dm = DEMO_MANAGER[role];
    if (dm) state.yonetimBiz = dm.biz;
    state.view = (a.ownerBiz || dm) ? 'isletme'
      : role === 'personel' ? 'modullerim'
        : (role === 'kurum' || role === 'muhtar') ? 'kurum'
          : (role === 'site' || role === 'veli' || role === 'ogretmen') ? 'gruplar' : 'feed';
    save(); render();
    window.scrollTo(0, 0);
    if (a.ownerBiz) {
      var ownB = find(D.esnaf, a.ownerBiz) || find(D.hizmet, a.ownerBiz);
      toast('Kurucu sakin hesabı: ' + a.display + ' · ' + ((ownB && ownB.name) || a.ownerBiz));
      return;
    }
    toast(dm ? dm.label
      : role === 'personel' ? 'Personel görünümü: Ece Aydın · Moda Lokantası'
        : role === 'kurum' ? 'Kurum görünümü: Kadıköy Belediyesi'
          : role === 'muhtar' ? 'Muhtar görünümü: Caferağa Muhtarlığı'
            : role === 'site' ? 'Site yöneticisi görünümü: Elif Kaya · Moda Sitesi Yönetimi'
              : role === 'veli' ? 'Veli görünümü: Zeynep Arslan · 3-A Sınıf Velileri'
                : role === 'ogretmen' ? 'Öğretmen görünümü: Elif Öğretmen · 3-A Sınıf Velileri'
                  : 'Sakin görünümü: ' + a.display);
  }

  function isKurum() {
    var a = state.user && state.user.account;
    return a === 'Belediye' || a === 'Emniyet' || a === 'İtfaiye' || a === 'AFAD' || a === 'Muhtar';
  }
  function isIsletme() {
    if (state.user && state.user.account === 'İşletme') return true;
    if (!state.user || !state.yonetimBiz || !bizYonetimAktif(state.yonetimBiz)) return false;
    var r = bizYonetimBenim(state.yonetimBiz);
    return !!(r && r.role === 'sahip');
  }
  var BIZ_ROLES = {
    sahip: { label: 'Sahip', caps: ['panel', 'randevu', 'durum', 'personel', 'ekip', 'sayfa', 'paylasim', 'ilanlar', 'analitik', 'moduller', 'sira', 'talepler', 'yoneticiler', 'ayarlar'] },
    yonetici: { label: 'Yönetici', caps: ['panel', 'randevu', 'durum', 'personel', 'ekip', 'sayfa', 'paylasim', 'ilanlar', 'analitik', 'moduller', 'sira', 'talepler', 'ayarlar'] },
    operasyon: { label: 'Operasyon', caps: ['panel', 'randevu', 'durum', 'personel', 'ekip', 'sira', 'talepler', 'ayarlar'] },
    randevu: { label: 'Randevu sorumlusu', caps: ['panel', 'randevu', 'sira'] },
    personel: { label: 'Personel sorumlusu', caps: ['panel', 'personel', 'ekip', 'ilanlar', 'durum'] },
    icerik: { label: 'İçerik sorumlusu', caps: ['panel', 'sayfa', 'paylasim', 'ilanlar'] },
    analitik: { label: 'Analitik', caps: ['panel', 'analitik'] },
    goruntule: { label: 'Görüntüleme', caps: ['panel'] }
  };
  var BIZ_YONETIM_ROLES = ['sahip', 'yonetici', 'operasyon', 'randevu', 'personel', 'icerik', 'analitik', 'goruntule'];
  var BIZ_CAP_LABEL = { randevu: 'Randevu', durum: 'İş emri', personel: 'Personel', ekip: 'Ekip',
    sayfa: 'Web sayfası', paylasim: 'Paylaşım', ilanlar: 'İlanlar', analitik: 'Analitik',
    moduller: 'Modüller', sira: 'Sıra', talepler: 'Talepler', yoneticiler: 'Yöneticiler',
    ayarlar: 'Ayarlar', panel: 'Panel' };
  function bizCapsOf(role) {
    var r = BIZ_ROLES[role] || BIZ_ROLES.goruntule;
    return r.caps.map(function (c) { return BIZ_CAP_LABEL[c] || c; });
  }
  function bizYonetimList(bizId2) { return (state.bizYonetim || {})[bizId2] || []; }
  function bizYonetimBenim(bizId2) {
    return bizYonetimList(bizId2).filter(function (r) {
      return r.no === (me() && me().userNo) && r.durum === 'aktif';
    })[0] || null;
  }
  function bizYonetimAktif(bizId2) { return !!bizYonetimBenim(bizId2); }
  function bizMode() { return isIsletme() || !!(state.yonetimBiz && bizYonetimAktif(state.yonetimBiz)); }
  function bizPerm(cap) {
    if (isIsletme()) return true;
    if (!state.yonetimBiz) return false;
    var r = bizYonetimBenim(state.yonetimBiz);
    if (!r) return false;
    var role = BIZ_ROLES[r.role] || BIZ_ROLES.goruntule;
    return role.caps.indexOf(cap) > -1;
  }
  function bizRolAdi(role) { return (BIZ_ROLES[role] || BIZ_ROLES.goruntule).label; }
  function bizAction(cap) {
    if (!bizMode()) return true;
    if (bizPerm(cap)) return true;
    toast('Bu işlem için yetkiniz yok.');
    return false;
  }
  function yeniSakinNo() {
    var used = {};
    (D.kullanicilar || []).forEach(function (u) { used[u.no] = 1; });
    (state.personel || []).forEach(function (p) { used[p.userNo] = 1; });
    (state.yeniSakinler || []).forEach(function (u) { used[u.no] = 1; });
    Object.keys(state.bizYonetim || {}).forEach(function (b) {
      bizYonetimList(b).forEach(function (r) { used[r.no] = 1; });
    });
    for (var i = 6601; i < 6900; i++) {
      var no = 'MH-' + i;
      if (!used[no]) return no;
    }
    return 'MH-' + String(Date.now()).slice(-4);
  }
  function autoBizContext() {
    if (!state.user) return;
    if (state.yonetimBiz && bizYonetimAktif(state.yonetimBiz)) return;
    var list = bizYonetimlerim();
    if (!list.length) return;
    var pick = list.filter(function (x) { return x.rec.role === 'sahip'; })[0] || list[0];
    state.yonetimBiz = pick.bizId;
  }
  function bizYonetimlerim() {
    var out = [];
    Object.keys(state.bizYonetim || {}).forEach(function (b) {
      var r = bizYonetimBenim(b);
      if (r) out.push({ bizId: b, rec: r, biz: find(D.esnaf, b) });
    });
    return out;
  }
  function bizDavetlerim() {
    var out = [];
    Object.keys(state.bizYonetim || {}).forEach(function (b) {
      bizYonetimList(b).forEach(function (r) {
        if (r.durum === 'davet' && r.no === (me() && me().userNo)) out.push({ bizId: b, rec: r, biz: find(D.esnaf, b) });
      });
    });
    return out;
  }

  function bizDavetBanner() {
    var davet = bizDavetlerim();
    if (!davet.length) return '';
    return '<section class="card invite-banner">' +
      '<div class="ib-h">' + icon('store', 18) +
        '<div><b>İşletme yönetim daveti</b><span>' + davet.length + ' işletme seni yönetici olarak davet etti.</span></div></div>' +
      davet.map(function (x) {
        var biz = x.biz || {};
        return '<div class="ib-row"><span class="ib-e">' + esc(biz.emoji || '🏪') + '</span>' +
          '<div class="ib-b"><b>' + esc(biz.name || 'İşletme') + '</b>' +
          '<small>' + esc(bizRolAdi(x.rec.role)) + ' · ' + esc(x.rec.by || 'İşletme') + ' tarafından davet edildin</small></div>' +
          '<div class="ib-a"><button class="btn btn-primary btn-xs" data-action="biz-yetki-kabul" data-b="' + x.bizId + '" data-no="' + x.rec.no + '">Kabul et</button>' +
          '<button class="btn btn-ghost btn-xs" data-action="biz-yetki-red" data-b="' + x.bizId + '" data-no="' + x.rec.no + '">Reddet</button></div></div>';
      }).join('') +
      '<p class="scope-note">Kabul ettiğinde işletme paneli ve rolünün yetkileri açılır; reddedersen davet listeden düşer.</p>' +
      '</section>';
  }

  function roleBar() {
    if (!state.user) return '';
    if (!isKurum() && bizMode()) {
      var ben = bizYonetimBenim(bizId());
      return '<div class="rolebar isletme">' + icon('store', 16) +
        '<div><b>İşletme yönetimi</b><span>' + esc(bizRow().name) + ' · ' + esc(bizRolAdi(ben ? ben.role : 'goruntule')) +
        '</span></div>' +
        '<button class="btn btn-ghost btn-sm" data-action="goto" data-view="isletme">İşletme paneli</button>' +
        '<button class="btn btn-ghost btn-sm" data-action="biz-yonetim-kapat">Sakin görünümü</button></div>';
    }
    if (isKurum()) {
      var muhtarMi = me().account === 'Muhtar';
      return '<div class="rolebar kurum">' + icon(muhtarMi ? 'home' : 'bank', 16) +
        '<div><b>' + (muhtarMi ? 'Muhtar görünümü' : 'Kurum görünümü') + '</b><span>' + esc(me().display) +
          (muhtarMi ? ' · mahalle muhtarlığı · resmî aktör' : ' · makam hesabı · 2 imza kuralı') +
          '</span></div>' +
        '<button class="btn btn-ghost btn-sm" data-action="demo-role" data-r="sakin">Sakin görünümüne dön</button></div>';
    }
    return '';
  }

  function viewKurum() {
    var kat = state.offForm.cat;
    var mine = state.official.filter(function (o) { return o.inst === me().display; });
    return '' +
      '<div class="page-h"><div><p class="crumb">' + esc(me().display) + ' · ' +
          (me().account === 'Muhtar' ? 'muhtar hesabı' : 'makam hesabı') + '</p>' +
        '<h1>' + (me().account === 'Muhtar' ? 'Muhtarlık paneli' : 'Kurum paneli') + '</h1></div>' +
        '<span class="count">' + mine.length + ' duyuru</span></div>' +
      '<div class="rolecards">' +
        '<div class="rc-mini"><b>Yetki</b><span>Resmî kanalda duyuru yayınla</span></div>' +
        '<div class="rc-mini"><b>2 imza</b><span>Hazırlayan + onaylayan (demo tek adım)</span></div>' +
        '<div class="rc-mini"><b>Kaldırma</b><span>Hizmet & altyapı gönderileri</span></div>' +
      '</div>' +

      '<section class="card pad">' +
        '<h3>Sakinlere mesaj gönder</h3>' +
        '<p class="lead-p" style="margin:-2px 0 10px">Kurumlar sakinlere doğrudan mesaj gönderebilir; ' +
          'sakinler de sana yanıt verebilir. Sakin ↔ sakin mesajlaşma yok.</p>' +
        '<div class="rv-chips">' + ['Merve K.', 'Derya Y.', 'Hüseyin A.'].map(function (nm) {
          return '<button class="rv-chip sm" data-action="msg-start" data-n="' + nm +
            '" data-t="sakin" data-e="👤"><b>' + nm + '</b><small>sakin · davetli</small></button>';
        }).join('') + '</div>' +
        '<p class="comp-note">' + icon('lock', 13) +
          ' Telefon numarası paylaşılmaz; mesajlar uygulama içinde kalır ve yönetici kaydına yazılır.</p>' +
      '</section>' +

      '<section class="card composer">' +
        '<div class="comp-top">' + av(me().display) +
          '<div><b>' + (state.offMode === 'etkinlik' ? 'Yeni etkinlik' : 'Yeni duyuru') + '</b><small>' +
            (state.offMode === 'etkinlik'
              ? 'Belediye etkinliği · ' + esc(state.hood.name)
              : 'Resmî kanal · ' + esc(state.hood.name) + ' ve kapsamdaki mahalleler') +
          '</small></div></div>' +
        '<div class="comp-tabs">' +
          '<button class="comp-tab' + (state.offMode !== 'etkinlik' ? ' on' : '') +
            '" data-action="off-mode" data-m="duyuru">' + icon('shield', 14) + 'Duyuru</button>' +
          '<button class="comp-tab' + (state.offMode === 'etkinlik' ? ' on' : '') +
            '" data-action="off-mode" data-m="etkinlik">' + icon('calendar', 14) + 'Etkinlik</button>' +
        '</div>' +
        (state.offMode === 'etkinlik'
          ? evFields('oev-', state.offEv, true) +
            '<p class="comp-note">' + icon('check', 13) +
              ' Etkinlik Etkinlikler sayfasında ve mahalle akışında görünür. Katılımcı listesi yayınlanmaz.</p>'
          : '<div class="comp-rows"><div class="comp-label">Kategori</div>' +
              '<div class="comp-cats">' + Object.keys(OFF_CATS).map(function (k) {
                return '<button class="chip sm ' + (kat === k ? 'on' : '') +
                  '" data-action="off-cat" data-c="' + k + '">' + OFF_CATS[k].label + '</button>';
              }).join('') + '</div></div>' +
            '<input class="inp" data-bind="off-title" maxlength="90" placeholder="Başlık" value="' +
              esc(state.offForm.title) + '">' +
            '<textarea data-bind="off-text" rows="3" placeholder="Duyuru metni…">' +
              esc(state.offForm.text) + '</textarea>' +
            '<div class="comp-rows"><div class="comp-label">Önem seviyesi</div>' +
              '<div class="comp-cats">' + ['bilgi', 'onemli', 'acil'].map(function (lv) {
                return '<button class="chip sm ' + (state.offForm.level === lv ? 'on' : '') +
                  '" data-action="off-level" data-l="' + lv + '">' + OFF_LEVEL[lv].label + '</button>';
              }).join('') + '</div></div>' +
            '<div class="comp-rows"><div class="comp-label">Geçerlilik süresi</div>' +
              '<div class="comp-cats">' + [['4', '4 saat'], ['24', '24 saat'], ['72', '3 gün'], ['168', '1 hafta']].map(function (v) {
                return '<button class="chip sm ' + (state.offForm.valid === v[0] ? 'on' : '') +
                  '" data-action="off-valid" data-v="' + v[0] + '">' + v[1] + '</button>';
              }).join('') + '</div></div>' +
            '<p class="comp-note">' + icon('home', 13) +
              ' Muhtarlık; çöp/pazar günleri ve mahalle duyurularında resmî aktördür. ' +
              'Şüpheli kişi tarifi yasak. Acil durumda 112’yi ara; bu kanal onun yerine geçmez.</p>') +
        '<div class="comp-f">' +
          '<button class="btn btn-ghost btn-sm" data-action="off-reset">Temizle</button>' +
          '<button class="btn btn-primary btn-sm" data-action="off-send">' +
            (state.offMode === 'etkinlik' ? 'Etkinliği yayınla' : 'Duyuruyu yayınla') + '</button>' +
        '</div>' +
      '</section>' +

      '<h2 class="sec-h">Yayınlanan duyurular</h2>' +
      '<div class="pros">' + state.official.slice(0, 4).map(function (o) {
        return '<article class="card pad">' +
          '<div class="bcard-h">' + icon('shield', 15) + '<b>' + esc(o.title) + '</b>' +
            (function () {
              var lv = OFF_LEVEL[o.level] || OFF_LEVEL.bilgi;
              return '<span class="off-level" style="color:' + lv.c + ';background:' + lv.s + '">' + lv.label + '</span>';
            })() + '</div>' +
          '<p class="pb-sub">' + esc(o.inst) + ' · ' + esc(OFF_CATS[o.cat] ? OFF_CATS[o.cat].label : o.cat) +
            ' · ' + esc(offValidText(o)) + '</p>' +
        '</article>';
      }).join('') + '</div>' +

      kurumEtkinlikList() +

      '<p class="scope-note">' + icon('lock', 13) +
        ' Bu ekran yalnızca doğrulanmış kurum hesaplarına açıktır.</p>';
  }

  function kurumEtkinlikList() {
    var mine = state.events.filter(function (e) { return e.host === me().display; });
    return '<h2 class="sec-h">Bu hesabın etkinlikleri</h2>' +
      '<div class="pros">' + (mine.length ? mine.slice(0, 3).map(function (e) {
        return '<article class="card pad">' +
          '<div class="bcard-h">' + icon('calendar', 15) + '<b>' + esc(e.title) + '</b>' +
            tag('Belediye', '#3F6BA8', '#E9EFF9') + '</div>' +
          '<p class="pb-sub">' + esc(evWhen(e)) + ' · ' + esc(e.place) +
            (e.cap ? ' · ' + e.joined + '/' + e.cap + ' kontenjan' : '') + '</p>' +
        '</article>';
      }).join('') : '<p class="muted">Henüz etkinlik yayınlanmadı. Yukarıdaki “Etkinlik” sekmesinden ekleyebilirsin.</p>') + '</div>';
  }

  function modulKapali(name, modId) {
    return '' +
      '<div class="page-h"><div><p class="crumb">modül</p><h1>' + esc(name) + '</h1></div>' +
        '<button class="btn btn-ghost btn-sm" data-action="goto" data-view="isletme">' +
          icon('arrow', 15) + ' İşletme paneli</button></div>' +
      '<section class="card pad">' +
        '<h3>Bu modül kapalı</h3>' +
        '<p class="lead-p">' + esc(name) + ' modülünü açmak için mağazadan satın al. ' +
          'Modül açıldığında bu sayfa işletme panelinde görünür.</p>' +
        '<button class="btn btn-primary btn-sm" data-action="goto" data-view="moduller">Modül mağazası</button>' +
      '</section>';
  }

  function ilanTypeTag(t) {
    var c = { 'Tam zamanlı': ['#16694C', '#E7F1EA'], 'Yarı zamanlı': ['#3F6BA8', '#E9EFF9'],
      'Çırak': ['#8A5A2B', '#F7EEE1'], 'Stajyer': ['#6B5B95', '#F0ECF8'] }[t] || ['#3F6BA8', '#E9EFF9'];
    return tag(t, c[0], c[1]);
  }
  function ilanCard(j, yonetim) {
    var open = j.status === 'açık';
    var basvurdu = (state.ilanBasvuru || []).indexOf(j.id) > -1;
    return '<article class="card job' + (open ? '' : ' job-closed') + '">' +
        '<div class="job-h"><span class="job-e">' + j.emoji + '</span>' +
          '<div><b>' + esc(j.bizName) + '</b><small>' + esc(j.kind) + ' · ' + esc(state.hood.name) + '</small></div>' +
          ilanTypeTag(j.type) + (open ? '' : tag('Kapalı', '#8A8F87', '#F1EFE9')) + '</div>' +
        '<h3>' + esc(j.title) + '</h3>' +
        '<div class="job-meta">' +
          '<span>' + icon('clock', 13) + esc(j.hours) + '</span>' +
          '<span>' + icon('calendar', 13) + 'Son başvuru: ' + esc(j.validUntil) + '</span>' +
          '<span>' + icon('users', 13) + j.basvuru + ' başvuru</span>' +
          '<span>' + icon('refresh', 13) + esc(j.since) + '</span>' +
        '</div>' +
        '<p>' + esc(j.note) + '</p>' +
        (yonetim
          ? '<div class="job-a"><button class="btn btn-ghost btn-sm" data-action="ilan-status" data-id="' + j.id + '">' +
              (open ? 'İlanı kapat' : 'Yeniden aç') + '</button>' +
            '<span class="softpill">' + j.basvuru + ' başvuru</span></div>'
          : open
            ? '<div class="job-a">' +
                (basvurdu
                  ? '<span class="trustgiven">' + icon('check', 12) + 'Başvurdun · mesajlaşma açıldı</span>'
                  : '<button class="btn btn-primary btn-sm" data-action="ilan-basvur" data-id="' + j.id + '">İlgileniyorum · başvur</button>') +
                '<button class="btn btn-ghost btn-sm" data-action="msg-start" data-n="' + esc(j.bizName) +
                  '" data-t="isletme" data-e="' + j.emoji + '">' + icon('msg', 14) + 'Mesaj</button>' +
              '</div>'
            : '<p class="muted">İlan kapatıldı; başvuru alınmıyor.</p>') +
      '</article>';
  }
  function viewIlanlar() {
    var isBiz = bizMode() && bizPerm('ilanlar');
    var tip = state.ilanFilter || 'hepsi';
    var types = ['hepsi', 'Tam zamanlı', 'Yarı zamanlı', 'Çırak', 'Stajyer'];
    var acik = state.isIlanlari.filter(function (j) { return j.status === 'açık'; });
    var list = acik.filter(function (j) { return tip === 'hepsi' || j.type === tip; });
    var mine = state.isIlanlari.filter(function (j) { return j.bizId === bizId(); });
    var ekip = modulAktif('ekip');
    return '' +
      '<div class="page-h"><div><p class="crumb">' + esc(state.hood.name) + ' · iş ilanları</p>' +
        '<h1>İş ilanları</h1></div>' +
        '<span class="count">' + acik.length + ' açık ilan</span></div>' +
      '<p class="lead-p">Mahalle işletmeleri personel arıyor. Başvurduğunda işletmeyle uygulama içi ' +
        'mesajlaşma açılır; telefon ve adres paylaşılmaz, başvuru mahalle içinde kalır.</p>' +

      (isBiz
        ? (!ekip
          ? '<section class="card verifylock"><span class="vl-ic">' + icon('lock', 19) + '</span>' +
              '<div><b>İş ilanı vermek için Personel yönetimi modülü gerekli</b>' +
              '<p>Modülü açtığında personel ekleyebilir, iş ilanı yayınlayabilir ve başvuruları görebilirsin. ' +
                'Kullanıcı numarasıyla personel eşleştirme de bu modülle çalışır.</p></div>' +
              '<button class="btn btn-primary btn-sm" data-action="goto" data-view="moduller">Modül mağazası</button></section>'
          : '<section class="card pad">' +
              '<div class="rv-panel-h"><h3>İlanlarım · ' + mine.length + '</h3>' +
                '<button class="btn btn-primary btn-sm" data-action="ilan-form">' +
                  (state.ilanForm.open ? 'Formu kapat' : '+ Yeni ilan') + '</button></div>' +
              (state.ilanForm.open
                ? '<div class="jobform">' +
                    '<input class="inp" data-bind="ilan-title" maxlength="60" placeholder="Pozisyon (ör. yarı zamanlı barista)" value="' + esc(state.ilanForm.title) + '">' +
                    '<div class="comp-cats">' + ['Tam zamanlı', 'Yarı zamanlı', 'Çırak', 'Stajyer'].map(function (t) {
                      return '<button class="chip sm ' + (state.ilanForm.type === t ? 'on' : '') +
                        '" data-action="ilan-type" data-t="' + t + '">' + t + '</button>';
                    }).join('') + '</div>' +
                    '<input class="inp" data-bind="ilan-hours" maxlength="50" placeholder="Çalışma saatleri (ör. Hafta içi 14:00–19:00)" value="' + esc(state.ilanForm.hours) + '">' +
                    '<textarea data-bind="ilan-note" rows="2" maxlength="240" placeholder="Kısa açıklama — deneyim, mahalleli olma şartı, ne öğretiyorsun?">' + esc(state.ilanForm.note) + '</textarea>' +
                    '<div class="jobform-a"><button class="btn btn-ghost btn-sm" data-action="ilan-form">Vazgeç</button>' +
                      '<button class="btn btn-primary btn-sm" data-action="ilan-send">İlanı yayınla</button></div>' +
                  '</div>' : '') +
              (mine.length
                ? '<div class="jobs">' + mine.map(function (j) { return ilanCard(j, true); }).join('') + '</div>'
                : '<p class="muted">Henüz ilan vermedin. “+ Yeni ilan” ile personel aramaya başla.</p>') +
            '</section>')
        : '') +

      '<div class="rv-panel-h" style="margin:14px 0 8px"><h3>' +
        (isBiz ? 'Mahalledeki diğer ilanlar' : 'Başvurabileceğin ilanlar') + '</h3></div>' +
      '<div class="filters">' + types.map(function (t) {
        return '<button class="chip ' + (tip === t ? 'on' : '') + '" data-action="ilan-filter" data-t="' + t + '">' +
          (t === 'hepsi' ? 'Hepsi' : t) + '</button>';
      }).join('') + '</div>' +
      '<div class="jobs">' + (list.length
        ? list.filter(function (j) { return !isBiz || j.bizId !== bizId(); }).map(function (j) { return ilanCard(j); }).join('')
        : emptyState('Bu türde açık ilan yok', 'Başka bir tür seç ya da daha sonra tekrar bak.')) + '</div>' +
      '<p class="scope-note">' + icon('lock', 13) +
        ' Başvurular yalnızca işletme ile senin aranda; akışa düşmez. İlanı kapatılan işletme yeni başvuru almaz.</p>';
  }

  function viewPersonel() {
    if (bizMode() && !bizPerm('personel')) return yetkiYok('personel');
    if (!bizMode()) {
      return '' +
        '<div class="page-h"><div><p class="crumb">Personel</p><h1>Personel</h1></div></div>' +
        '<section class="card pad"><h3>Bu sayfa işletme hesabı için</h3>' +
          '<p class="lead-p">Personel modülleri işletme ile kendi personeli arasında çalışır. ' +
            'İşletme hesabına geçerek personel eklemeyi ve görev atamayı deneyebilirsin.</p>' +
          '<div class="demo-btns">' +
            '<button class="btn btn-primary btn-sm" data-action="demo-role" data-r="isletme">İşletme paneli (berber)</button>' +
            '<button class="btn btn-ghost btn-sm" data-action="goto" data-view="modullerim">Modüllerim</button>' +
          '</div></section>' +
        '<p class="scope-note">' + icon('lock', 13) +
          ' Personel kayıtları yalnızca işletme ile personel arasında görünür; akışa düşmez.</p>';
    }
    var s = bizRow();
    var pl = perList(s.id);
    var gv = gorevFor(s.id);
    var mt = mesaiFor(s.id);
    return '' +
      '<div class="page-h"><div><p class="crumb">' + esc(s.name) + ' · personel</p>' +
        '<h1>Personel</h1></div>' +
        '<span class="count">' + pl.length + ' personel</span></div>' +
      '<p class="lead-p">Personelini <b>kullanıcı numarasıyla</b> ekle; personel şehir veya alan dışında olsa da bulunur. ' +
        'Eklediğin sakine modül ata: vardiya, iş atama, mesai. Tümü yalnızca sizin aranızda çalışır.</p>' +

      '<section class="card pad per-add">' +
        '<h3>Personel ekle · kullanıcı numarası</h3>' +
        '<div class="per-form">' +
          '<input class="inp" data-bind="per-no" maxlength="7" placeholder="Örn. MH-7312" value="' + esc(state.perNo) + '">' +
          '<input class="inp" data-bind="per-rol" maxlength="40" placeholder="Rol (ör. yarı zamanlı berber)" value="' + esc(state.perRol) + '">' +
          '<button class="btn btn-primary btn-sm" data-action="per-ekle">Personel ekle</button>' +
        '</div>' +
        '<p class="comp-note">' + icon('lock', 12) +
          ' Telefon/adres istenmez; yalnızca numara eşleşir. Demo numaraları: MH-7312 (Bursa), MH-1187 (Ankara), MH-6620 (İstanbul).</p>' +
      '</section>' +

      (pl.length
        ? '<div class="perlist">' + pl.map(function (pp) {
            var u = userByNo(pp.userNo) || {};
            var city = pp.sehir && pp.sehir !== state.hood.il
              ? '<span class="per-city">' + esc(pp.sehir) + ' · şehir dışı</span>'
              : '<span class="per-city ok">' + esc(pp.sehir || state.hood.il) + '</span>';
            var perLbl = { vardiya: 'Vardiya', atama: 'İş atama', mesai: 'İzin' };
            var chips = ['vardiya', 'atama', 'mesai'].map(function (mid) {
              var on = (pp.mods || []).indexOf(mid) > -1;
              return '<button class="modchip' + (on ? ' on' : '') + '" data-action="per-modul" data-id="' + pp.id +
                '" data-m="' + mid + '">' + (on ? '✓ ' : '+ ') + perLbl[mid] + '</button>';
            }).join('');
            return '<article class="card perc">' +
                '<div class="per-h">' + av(pp.name, 'sm') +
                  '<div><b>' + esc(pp.name) + '</b><small>' + esc(pp.role) + ' · ' + esc(pp.since) + '’ten beri</small></div>' +
                  '<span class="per-no">' + esc(pp.userNo) + '</span></div>' +
                '<div class="per-meta">' + city + ' · ' + (pp.mods || []).length + ' modül atalı</div>' +
                '<div class="per-chips">' + chips +
                  '<button class="btn btn-ghost btn-xs per-rm" data-action="per-cikar" data-id="' + pp.id + '">Çıkar</button></div>' +
              '</article>';
          }).join('') + '</div>'
        : '<section class="card pad"><h3>Henüz personel yok</h3>' +
          '<p class="lead-p">Kullanıcı numarası ile ilk personelini ekle.</p></section>') +

      '<section class="card pad" style="margin-top:14px">' +
        '<h3>İş atama</h3>' +
        '<div class="per-form">' +
          '<select class="inp" data-bind="gorev-kime">' + pl.map(function (pp) {
            return '<option value="' + esc(pp.userNo) + '"' + (state.gorevKime === pp.userNo ? ' selected' : '') + '>' +
              esc(pp.name) + ' · ' + esc(pp.userNo) + '</option>';
          }).join('') + '</select>' +
          '<input class="inp" data-bind="gorev-title" maxlength="60" placeholder="Görev başlığı (ör. vitrin düzeni)" value="' + esc(state.gorevTitle) + '">' +
          '<button class="btn btn-primary btn-sm" data-action="gorev-ekle"' + (pl.length ? '' : ' disabled') + '>Görev ver</button>' +
        '</div>' +
        (gv.length ? gv.map(function (g) { return gorevRow(g, true); }).join('')
          : '<p class="muted">Henüz görev vermedin. Personel ekleyip görev atayabilirsin.</p>') +
      '</section>' +

      '<section class="card pad" style="margin-top:14px">' +
        '<h3>İzin / mesai talepleri</h3>' +
        (mt.length ? mt.map(function (m) {
          return '<div class="leave big"><div><b>' + esc(m.name) + '</b> · ' + esc(m.gun) + ' · ' + esc(m.tip) +
              '<small>' + esc(m.not || '') + '</small></div>' +
            (m.durum === 'bekliyor'
              ? '<div class="leave-a"><button class="btn btn-primary btn-xs" data-action="mesai-onay" data-id="' + m.id + '">Onayla</button>' +
                '<button class="btn btn-ghost btn-xs" data-action="mesai-red" data-id="' + m.id + '">Reddet</button></div>'
              : '<span class="task-st' + (m.durum === 'onaylandi' ? '2' : 'red') + '">' +
                (m.durum === 'onaylandi' ? 'Onaylandı' : 'Reddedildi') + '</span>') +
          '</div>';
        }).join('') : '<p class="muted">Bekleyen izin talebi yok.</p>') +
      '</section>' +
      '<p class="scope-note">' + icon('lock', 13) +
        ' Personel modülleri akışta görünmez; personelin kendi Modüllerim sayfasında çalışır.</p>';
  }

  var GRUP_MOD_LABEL = { kasa: 'Kasa', anket: 'Anket', sikayet: 'Öneri/şikayet', ariza: 'Arıza',
    toplanti: 'Toplantı', rezervasyon: 'Rezervasyon', foto: 'Fotoğraf', duyuru: 'Duyuru', randevu: 'Randevu',
    vardiya: 'Vardiya', gorev: 'Görevler', mesai: 'İzin / mesai' };
  var GRUP_MOD_KATALOG = ['duyuru', 'vardiya', 'gorev', 'mesai', 'anket', 'kasa', 'sikayet', 'ariza',
    'toplanti', 'rezervasyon', 'foto', 'randevu'];
  var GRUP_SABLONLARI = {
    'Site Yönetimi': { desc: 'Kasa, aidat, şikayet, arıza, toplantı, rezervasyon, fotoğraf',
      mods: ['kasa', 'sikayet', 'ariza', 'toplanti', 'rezervasyon', 'foto'] },
    'Apartman Yönetimi': { desc: 'Kasa, arıza, toplantı, fotoğraf',
      mods: ['kasa', 'sikayet', 'ariza', 'toplanti', 'foto'] },
    'İşletme / personel grubu': { desc: 'Vardiya, görev, izin/mesai, duyuru, fotoğraf',
      mods: ['vardiya', 'gorev', 'mesai', 'duyuru', 'foto'] },
    'Veli grubu': { desc: 'Duyuru, anket, kasa, fotoğraf',
      mods: ['duyuru', 'anket', 'kasa', 'foto'] },
    'Sınıf / veli grubu': { desc: 'Duyuru, veli toplantısı, randevu, fotoğraf',
      mods: ['duyuru', 'randevu', 'foto'] },
    'Spor / mahalle': { desc: 'Duyuru, anket, toplantı, rezervasyon, fotoğraf',
      mods: ['duyuru', 'anket', 'toplanti', 'rezervasyon', 'foto'] },
    'Kitap kulübü': { desc: 'Duyuru, anket, toplantı, fotoğraf',
      mods: ['duyuru', 'anket', 'toplanti', 'foto'] },
    'Dayanışma / gönüllü': { desc: 'Duyuru, kasa, anket, toplantı, fotoğraf',
      mods: ['duyuru', 'kasa', 'anket', 'toplanti', 'foto'] },
    'Diğer': { desc: 'Tüm modüller',
      mods: ['kasa', 'anket', 'sikayet', 'ariza', 'toplanti', 'rezervasyon', 'foto', 'duyuru', 'randevu'] }
  };
  function grupSablon(type) { return GRUP_SABLONLARI[type] || GRUP_SABLONLARI['Diğer']; }
  function grupMods(g) { return (g && g.mods && g.mods.length) ? g.mods : GRUP_SABLONLARI['Diğer'].mods; }
  function grupKodGen(name) {
    var base = (name || 'GRUP').toUpperCase().replace(/[^A-ZÇĞİÖŞÜ0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 10);
    return (base || 'GRUP') + '-' + Math.random().toString(36).slice(2, 6).toUpperCase();
  }
  function grupJoinUrl(kod) { return SITE + '?grupkod=' + encodeURIComponent(kod); }
  function grupNotifOf(g) {
    var m = grupMembership(g);
    return (m && m.notif) || 'aninda';
  }
  function grupNotifAdd(g, text) {
    var p = grupNotifOf(g);
    if (p === 'sessiz') return;
    notifAdd('sakin', 'rapor', (p === 'gunluk' ? 'günlük özet · ' : '') + text, 'grup');
  }
  function grupSummary(g) {
    var lines = [];
    if ((g.duyurular || []).length) lines.push((g.duyurular || []).length + ' duyuru');
    if (grupFotolar(g).length) lines.push(grupFotolar(g).length + ' fotoğraf');
    if ((g.anketler || []).length) lines.push((g.anketler || []).length + ' anket');
    var sk = (g.sikayetler || []).filter(function (x) { return x.durum !== 'cozuldu'; }).length;
    if (sk) lines.push(sk + ' açık şikayet');
    var ar = (g.arizalar || []).filter(function (x) { return x.durum !== 'cozuldu'; }).length;
    if (ar) lines.push(ar + ' açık arıza');
    var rv = (g.randevular || []).filter(function (x) { return x.durum === 'bekliyor'; }).length;
    if (rv) lines.push(rv + ' bekleyen randevu');
    var ai = (g.aidat || []).filter(function (a) { return a.durum === 'bekliyor'; }).length;
    if (ai) lines.push(ai + ' bekleyen aidat');
    if (!lines.length) lines.push('yeni hareket yok');
    return lines;
  }
  function uyeKimlik() {
    if (!me()) return '';
    if (me().userNo) return me().userNo;
    if (state.user && state.user.account === 'İşletme' && me().bizId) return 'BIZ:' + me().bizId;
    return '';
  }
  function grupById(id) { return (state.gruplar || []).filter(function (g) { return g.id === id; })[0] || null; }
  function myGroups() {
    return (state.gruplar || []).filter(function (g) {
      return (g.members || []).some(function (m) { return m.no === uyeKimlik(); });
    });
  }
  function grupMembership(g) {
    return (g.members || []).filter(function (m) { return m.no === uyeKimlik(); })[0] || null;
  }
  function isGrupAdmin(g) {
    var m = g && grupMembership(g);
    return !!(m && (m.role === 'kurucu' || m.role === 'yönetici' || m.role === 'sayman'));
  }
  function isGrupKurucu(g) {
    var m = g && grupMembership(g);
    return !!(m && m.role === 'kurucu');
  }
  function grupInvitesForMe() {
    var out = [];
    (state.gruplar || []).forEach(function (g) {
      (g.invites || []).forEach(function (iv) {
        if (iv.no === uyeKimlik()) out.push({ g: g, iv: iv });
      });
    });
    return out;
  }
  function kasaTotals(g) {
    var gelir = 0, gider = 0;
    (g.kasa || []).forEach(function (k) {
      if (k.tip === 'gelir') gelir += Number(k.tutar) || 0; else gider += Number(k.tutar) || 0;
    });
    return { gelir: gelir, gider: gider, bakiye: gelir - gider,
      aidatOdenen: (g.aidat || []).filter(function (a) { return a.durum === 'odendi'; }).length,
      aidatToplam: (g.aidat || []).length };
  }
  var FOTO_RENK = { yesil: ['#16694C', '#E7F1EA'], mavi: ['#2F5E8C', '#E4ECF8'],
    kiremit: ['#A34A2A', '#F6E5DA'], mor: ['#6B5B95', '#F0ECF8'], altin: ['#A9701A', '#FBF1DE'] };
  function grupFotoTile(f) {
    var c = FOTO_RENK[f.renk] || FOTO_RENK.yesil;
    var g = grupById(state.grupId);
    var yetkili = g && (isGrupAdmin(g) || f.from === me().display);
    var kalan = '';
    if (f.expiresAt) {
      var gun = Math.max(0, Math.ceil((f.expiresAt - Date.now()) / 86400000));
      kalan = gun > 0 ? ' · ' + gun + ' gün sonra silinir' : ' · süresi doldu';
    } else {
      kalan = f.expires ? ' · ' + f.expires : '';
    }
    return '<div class="gphoto" style="background:linear-gradient(140deg,' + c[0] + ',' + c[1] + ')">' +
        '<span class="gp-ic">' + icon('eye', 18) + '</span>' +
        '<b>' + esc(f.caption || 'Fotoğraf') + '</b>' +
        '<small>' + esc(f.from) + ' · ' + esc(f.when) + kalan + '</small>' +
        (yetkili ? '<button class="gp-del" data-action="foto-del" data-id="' + f.id + '" title="Kaldır">' + icon('x', 13) + '</button>' : '') +
      '</div>';
  }
  function grupFotolar(g) {
    return (g.fotos || []).filter(function (f) {
      return !f.expiresAt || f.expiresAt > Date.now();
    });
  }
  function viewGruplar() {
    var gruplar = myGroups();
    var invites = grupInvitesForMe();
    var f = state.grupForm;
    var types = Object.keys(GRUP_SABLONLARI);
    return '' +
      '<div class="page-h"><div><p class="crumb">' + esc(state.hood.name) + ' · özel gruplar</p>' +
        '<h1>Gruplar</h1></div><span class="count">' + gruplar.length + ' grup</span></div>' +
      '<p class="lead-p">Gruplar herkese açık değildir; yalnızca <b>üye numarasıyla</b> eklenen ve kabul eden ' +
        'komşular görür. Site/apartman yönetimi, veli grubu veya mahalle girişimi kurabilirsin.</p>' +
      (invites.length
        ? '<section class="card pad"><h3>Davetler · ' + invites.length + '</h3>' +
            '<p class="muted">Kurucu seni davet etti. <b>Kabul edene kadar gruba üye olmazsın</b>; herhangi bir grup içeriğini görmezsin.</p>' +
            invites.map(function (x) {
            return '<div class="sadrow"><b>' + esc(x.g.name) + '</b>' +
              '<small>' + esc(x.g.type) + ' · ' + esc(x.iv.name || '') + ' davet etti</small>' +
              '<button class="btn btn-primary btn-xs" data-action="grup-invite-kabul" data-id="' + x.g.id + '">Kabul et</button>' +
              '<button class="btn btn-ghost btn-xs" data-action="grup-invite-red" data-id="' + x.g.id + '">Reddet</button></div>';
          }).join('') + '</section>'
        : '') +
      '<section class="card pad">' +
        '<div class="rv-panel-h"><h3>Davet koduyla katıl</h3></div>' +
        '<p class="muted">Öğretmen, site yöneticisi veya grup kurucusu davet kodunu paylaşır; kodu giren komşu gruba katılır. ' +
          'Kodu yalnızca güvendiğin kişilerle paylaş.</p>' +
        '<div class="code-row"><input class="inp" data-bind="grup-kod" maxlength="24" placeholder="Örn. 3A-VELI" value="' +
          esc(state.grupKodPrefill || '') + '">' +
          '<button class="btn btn-primary btn-sm" data-action="grup-kod-katil">Katıl</button></div>' +
      '</section>' +
      '<section class="card pad">' +
        '<div class="rv-panel-h"><h3>Yeni grup</h3>' +
          '<button class="btn btn-primary btn-sm" data-action="grup-create-open">' +
            (f.open ? 'Formu kapat' : '+ Grup kur') + '</button></div>' +
        (!f.open ? '<p class="muted">Kurucu olarak başlarsın; üyeleri kullanıcı numarasıyla eklersin.</p>'
          : '<div class="jobform">' +
              '<input class="inp" data-bind="g-name" maxlength="60" placeholder="Grup adı (ör. Moda Sitesi Yönetimi)" value="' + esc(f.name) + '">' +
              '<div class="comp-cats">' + types.map(function (t) {
                return '<button class="chip sm ' + (f.type === t ? 'on' : '') + '" data-action="grup-type" data-t="' + t + '">' + t + '</button>';
              }).join('') + '</div>' +
              '<textarea data-bind="g-desc" rows="2" maxlength="200" placeholder="Ne için kuruluyor? (yalnızca üyeler görür)">' + esc(f.desc) + '</textarea>' +
              '<div class="tmpl-prev"><span>Şablon:</span> ' + esc(grupSablon(f.type).desc) +
                '<div class="followchips">' + grupSablon(f.type).mods.map(function (m) {
                  return '<span class="trustchip">' + esc(GRUP_MOD_LABEL[m] || m) + '</span>';
                }).join('') + '</div></div>' +
              '<div class="jobform-a"><button class="btn btn-ghost btn-sm" data-action="grup-create-open">Vazgeç</button>' +
                '<button class="btn btn-primary btn-sm" data-action="grup-create">Grubu kur</button></div>' +
            '</div>') +
      '</section>' +
      '<h2 class="sec-h">Gruplarım</h2>' +
      '<div class="groups">' + (gruplar.length ? gruplar.map(function (g) {
        var mem = grupMembership(g);
        var kt = kasaTotals(g);
        return '<button class="card groupcard" data-action="grup-open" data-id="' + g.id + '">' +
            '<div class="gc-h"><span class="gc-ic">' + icon('users', 18) + '</span>' +
              '<div><b>' + esc(g.name) + '</b><small>' + esc(g.type) + '</small></div>' +
              (mem ? '<span class="gc-role">' + esc(mem.role) + '</span>' : '') + '</div>' +
            '<p>' + esc(g.desc) + '</p>' +
            '<div class="gc-meta"><span>' + icon('users', 12) + (g.members || []).length + ' üye</span>' +
              '<span>' + icon('layers', 12) + grupMods(g).length + ' modül</span>' +
              '<span>' + icon('bell', 12) + (grupNotifOf(g) === 'aninda' ? 'Anında' : grupNotifOf(g) === 'gunluk' ? 'Günlük özet' : 'Sessiz') + '</span>' +
              '<span>' + icon('clock', 12) + esc(g.createdAt) + '</span></div>' +
          '</button>';
      }).join('')
        : emptyState('Henüz grubun yok', 'Üye numaranla davet edildiğinde veya yeni bir grup kurduğunda burada görünür.')) + '</div>' +
      '<p class="scope-note">' + icon('lock', 13) +
        ' Gruplar akışta ve aramada listelenmez. Üye listesi yalnızca grup içinde görünür; ' +
        'bina/daire bilgisi istenmez. Fotoğraflar demo amaçlı yer tutucudur.</p>';
  }

  function viewGrup() {
    var g = grupById(state.grupId);
    if (!g || !grupMembership(g)) {
      return '<div class="page-h"><div><p class="crumb">gruplar</p><h1>Grup</h1></div></div>' +
        '<section class="card pad"><h3>Bu gruba erişemezsin</h3>' +
        '<p class="lead-p">Ya grup bulunamadı ya da üye değilsin. Gruplar yalnızca üye numarasıyla eklenen ' +
        'komşulara açıktır.</p><button class="btn btn-primary btn-sm" data-action="goto" data-view="gruplar">Gruplarım</button></section>';
    }
    var kt = kasaTotals(g);
    var admin = isGrupAdmin(g);
    var tab = state.grupTab || 'ozet';
    var tabsAll = [['ozet', 'Özet'], ['duyuru', 'Duyurular'], ['randevu', 'Randevu'], ['kasa', 'Kasa'], ['anket', 'Anket'], ['sikayet', 'Öneri / şikayet'],
      ['ariza', 'Arıza'], ['toplanti', 'Toplantı'], ['rezervasyon', 'Rezervasyon'],
      ['vardiya', 'Vardiya'], ['gorev', 'Görevler'], ['mesai', 'İzin / mesai'],
      ['foto', 'Fotoğraf'], ['uyeler', 'Üyeler']];
    var aktifMods = grupMods(g);
    var tabs = tabsAll.filter(function (t) {
      return t[0] === 'ozet' || t[0] === 'uyeler' || aktifMods.indexOf(t[0]) > -1;
    });
    if (!tabs.some(function (t) { return t[0] === tab; })) { tab = 'ozet'; state.grupTab = 'ozet'; }
    var f = state.grupF;
    var ekipUyeler = (g.members || []).filter(function (m) { return String(m.no).indexOf('BIZ:') !== 0; });
    var body = '';

    if (tab === 'ozet') {
      body = '<div class="gsum">' +
        '<div class="gsum-c"><b>' + (kt.bakiye > 0 ? '₺' + kt.bakiye : '₺0') + '</b><span>kasa bakiyesi</span></div>' +
        '<div class="gsum-c"><b>' + (g.aidat || []).filter(function (a) { return a.durum === 'bekliyor'; }).length + '</b><span>bekleyen aidat</span></div>' +
        '<div class="gsum-c"><b>' + (g.sikayetler || []).filter(function (x) { return x.durum !== 'cozuldu'; }).length + '</b><span>açık şikayet</span></div>' +
        '<div class="gsum-c"><b>' + (g.arizalar || []).filter(function (x) { return x.durum !== 'cozuldu'; }).length + '</b><span>açık arıza</span></div>' +
        '<div class="gsum-c"><b>' + (g.rezervasyonlar || []).length + '</b><span>rezervasyon</span></div>' +
      '</div>' +
        '<div class="rv-panel-h"><h3>Son hareketler</h3></div>' +
        '<div class="gfeed">' +
          (g.kasa || []).slice(-2).reverse().map(function (k) {
            return '<div class="gfi"><span class="gf-ic">' + icon(k.tip === 'gelir' ? 'check' : 'layers', 13) + '</span>' +
              '<div><b>' + esc(k.baslik) + '</b><small>' + esc(k.kat) + ' · ' + esc(k.tarih) + ' · ' +
              (k.tip === 'gelir' ? '+' : '−') + '₺' + k.tutar + '</small></div></div>';
          }).join('') +
          grupFotolar(g).slice(-2).reverse().map(function (p) {
            return '<div class="gfi"><span class="gf-ic">' + icon('eye', 13) + '</span>' +
              '<div><b>' + esc(p.caption) + '</b><small>fotoğraf · ' + esc(p.from) + ' · ' + esc(p.when) + '</small></div></div>';
          }).join('') +
          '<div class="gfi"><span class="gf-ic">' + icon('calendar', 13) + '</span>' +
            '<div><b>' + esc((g.toplantilar || [])[0] ? g.toplantilar[0].tarih : 'Toplantı yok') + '</b>' +
            '<small>' + esc((g.toplantilar || [])[0] ? g.toplantilar[0].gundem : '') + '</small></div></div>' +
        '</div>' +
      '<div class="gsummary"><b>Bu haftanın özeti</b><p>' + grupSummary(g).join(' · ') + '</p></div>' +
      '<div class="rv-panel-h"><h3>Bildirim tercihim</h3></div>' +
      '<div class="followchips">' + [['aninda', '🔔 Anında'], ['gunluk', '🌙 Günlük özet'], ['sessiz', '🔕 Sessiz']].map(function (x) {
        return '<button class="followbtn' + (grupNotifOf(g) === x[0] ? ' on' : '') + '" data-action="grup-notif" data-v="' + x[0] + '">' +
          x[1] + '</button>';
      }).join('') + '</div>' +
      '<p class="muted">Bu tercih yalnızca bu grup için geçerli. Sessizde grup bildirimi gönderilmez; ' +
        'günlük özette bildirim “günlük özet” etiketiyle gelir.</p>' +
      (isGrupAdmin(g)
        ? '<div class="rv-panel-h" style="margin-top:10px"><h3>Grup modülleri</h3>' +
            '<span class="softpill">' + grupMods(g).length + ' modül</span></div>' +
          '<div class="followchips">' + GRUP_MOD_KATALOG.map(function (m) {
            var on = grupMods(g).indexOf(m) > -1;
            return '<button class="followbtn' + (on ? ' on' : '') + '" data-action="grup-mod" data-m="' + m + '">' +
              (on ? '✓ ' : '+ ') + esc(GRUP_MOD_LABEL[m] || m) + '</button>';
          }).join('') + '</div>' +
          '<p class="muted">Modül ekle/çıkar; ilgili sekme anında açılır veya kapanır.</p>'
        : '');
    } else if (tab === 'vardiya') {
      var vgunler = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'];
      body = '<p class="comp-note">' + icon('calendar', 13) + ' Haftalık vardiya planı. Yönetici ekler; ' +
          'personel kendi vardiyasını görür.</p>' +
        (admin
          ? '<div class="jobform">' +
              '<div class="comp-cats">' + vgunler.map(function (d) {
                return '<button class="chip sm ' + (f.vardiyaGun === d ? 'on' : '') +
                  '" data-action="vardiya-gun" data-g="' + d + '">' + d + '</button>';
              }).join('') + '</div>' +
              '<div class="followchips">' + ekipUyeler.map(function (m) {
                return '<button class="followbtn' + (f.vardiyaKisi === m.name ? ' on' : '') +
                  '" data-action="vardiya-kisi" data-u="' + esc(m.name) + '">' + esc(m.name) + '</button>';
              }).join('') + '</div>' +
              '<div class="hourrow"><input class="inp" data-bind="g-vardiyaSaat" maxlength="20" ' +
                'placeholder="Saat (ör. 09:00–19:00)" value="' + esc(f.vardiyaSaat) + '">' +
                '<input class="inp" data-bind="g-vardiyaRol" maxlength="30" placeholder="Görev (ör. Kasa)" value="' + esc(f.vardiyaRol) + '"></div>' +
              '<div class="jobform-a"><button class="btn btn-primary btn-sm" data-action="vardiya-add">Vardiya ekle</button></div></div>'
          : '') +
        '<div class="shifts">' + vgunler.map(function (d) {
          var list = (g.vardiyalar || []).filter(function (v) { return v.gun === d; });
          if (!list.length) return '';
          return '<div class="shift-day"><b>' + d + '</b>' + list.map(function (v) {
            return '<div class="shift-row' + (v.kisi === me().display ? ' mine' : '') + '">' +
                '<b>' + esc(v.kisi) + '</b><span>' + esc(v.saat) + ' · ' + esc(v.rol) + '</span>' +
                (v.kisi === me().display ? '<span class="task-st2">Benim</span>' : '') +
                (admin ? '<button class="btn btn-ghost btn-xs" data-action="vardiya-del" data-id="' + v.id + '">Sil</button>' : '') +
              '</div>';
          }).join('') + '</div>';
        }).join('') + ((g.vardiyalar || []).length ? '' : '<p class="muted">Henüz vardiya planı yok.</p>') + '</div>';
    } else if (tab === 'gorev') {
      body = '<p class="comp-note">' + icon('check', 13) + ' Ekip görevleri: yönetici atar, personel tamamlar.</p>' +
        (g.gorevler || []).map(function (t) {
          var bana = t.kime === me().display;
          return '<div class="card pad tick"><div class="tick-h"><b>' + esc(t.baslik) + '</b>' +
              tag(t.durum === 'tamam' ? 'Tamamlandı' : 'Açık', t.durum === 'tamam' ? '#16694C' : '#8A5A2B',
                t.durum === 'tamam' ? '#E7F1EA' : '#F7EEE1') + '</div>' +
            '<p>' + esc(t.kime) + ' · ' + esc(t.due || '—') + (t.by ? ' · ' + esc(t.by) : '') + '</p>' +
            '<div class="job-a">' +
              ((bana || admin) ? '<button class="btn btn-ghost btn-xs" data-action="grup-gorev-durum" data-id="' + t.id + '">' +
                (t.durum === 'tamam' ? 'Yeniden aç' : 'Tamamla') + '</button>' : '') +
              (admin ? '<button class="btn btn-ghost btn-xs" data-action="grup-gorev-del" data-id="' + t.id + '">Sil</button>' : '') +
            '</div></div>';
        }).join('') +
        (admin
          ? '<div class="jobform"><input class="inp" data-bind="g-gorevBaslik" maxlength="60" placeholder="Görev başlığı" value="' + esc(f.gorevBaslik) + '">' +
              '<div class="followchips">' + ekipUyeler.map(function (m) {
                return '<button class="followbtn' + (f.gorevKime === m.name ? ' on' : '') +
                  '" data-action="grup-gorev-kime" data-u="' + esc(m.name) + '">' + esc(m.name) + '</button>';
              }).join('') + '</div>' +
              '<div class="jobform-a"><button class="btn btn-primary btn-sm" data-action="grup-gorev-add">Görev ata</button></div></div>'
          : '');
    } else if (tab === 'mesai') {
      var benimMesai = (g.mesailer || []).filter(function (x) { return x.no === uyeKimlik(); })[0];
      body = '<p class="comp-note">' + icon('clock', 13) + ' İzin/mesai talepleri. Yönetici onaylar; ' +
          'onaylanan talepler izin kaydına döner.</p>' +
        (g.mesailer || []).map(function (x) {
          return '<div class="sadrow"><b>' + esc(x.from) + '</b>' +
            '<small>' + esc(x.tarih) + ' · ' + esc(x.not) + '</small>' +
            '<span class="task-st' + (x.durum === 'onaylandi' ? '2' : x.durum === 'reddedildi' ? 'red' : '0') + '">' +
            (x.durum === 'onaylandi' ? 'Onaylandı' : x.durum === 'reddedildi' ? 'Reddedildi' : 'Bekliyor') + '</span>' +
            (admin && x.durum === 'bekliyor'
              ? '<button class="btn btn-primary btn-xs" data-action="mesai-durum" data-id="' + x.id + '" data-v="onayla">Onayla</button>' +
                '<button class="btn btn-ghost btn-xs" data-action="mesai-durum" data-id="' + x.id + '" data-v="reddet">Reddet</button>'
              : '') + '</div>';
        }).join('') +
        (benimMesai && benimMesai.durum === 'bekliyor'
          ? '<p class="muted">Mevcut talebin onay bekliyor.</p>'
          : '<div class="jobform"><div class="hourrow"><label class="flabel">Tarih</label>' +
              '<input class="inp" type="date" data-bind="g-mesaiTarih" value="' + esc(f.mesaiTarih) + '"></div>' +
              '<textarea data-bind="g-mesaiNot" rows="2" maxlength="180" placeholder="İzin/mesai notu">' + esc(f.mesaiNot) + '</textarea>' +
              '<div class="jobform-a"><button class="btn btn-primary btn-sm" data-action="mesai-ekle">Talep gönder</button></div></div>');
    } else if (tab === 'duyuru') {
      body = '<p class="comp-note">' + icon('bell', 13) + ' Veli toplantıları ve sınıf duyuruları burada. ' +
          'Katılım bildirimi ver, takvime ekle.</p>' +
        (g.duyurular || []).map(function (d) {
          var rs = d.rsvp || {};
          var ben = rs[me().userNo];
          var evet = Object.keys(rs).filter(function (k) { return rs[k] === 'evet'; }).length;
          var hayir = Object.keys(rs).filter(function (k) { return rs[k] === 'hayir'; }).length;
          return '<div class="card pad tick"><div class="tick-h"><b>' + esc(d.baslik) + '</b>' +
              tag('Duyuru', '#3F6BA8', '#E9EFF9') + '</div>' +
            '<p>' + esc(d.not) + '</p>' +
            '<div class="job-meta">' +
              '<span>' + icon('calendar', 13) + esc(d.tarih) + ' · ' + esc(d.saat) + '</span>' +
              '<span>' + icon('pin', 13) + esc(d.yer) + '</span>' +
              '<span>' + icon('users', 13) + evet + ' katılıyor · ' + hayir + ' katılamıyor</span>' +
            '</div>' +
            '<div class="job-a">' +
              '<button class="btn btn-ghost btn-sm' + (ben === 'evet' ? ' on' : '') + '" data-action="duyuru-rsvp" data-id="' + d.id + '" data-v="evet">' +
                (ben === 'evet' ? '✓ ' : '') + 'Katılıyorum</button>' +
              '<button class="btn btn-ghost btn-sm' + (ben === 'hayir' ? ' on' : '') + '" data-action="duyuru-rsvp" data-id="' + d.id + '" data-v="hayir">' +
                (ben === 'hayir' ? '✓ ' : '') + 'Katılamıyorum</button>' +
              '<button class="btn btn-ghost btn-sm" data-action="duyuru-ics" data-id="' + d.id + '">' +
                icon('calendar', 14) + 'Takvime ekle</button>' +
            '</div>' +
            '<small class="muted">' + esc(d.by) + ' · ' + esc(d.when) + '</small></div>';
        }).join('') +
        (admin
          ? '<div class="jobform"><input class="inp" data-bind="g-duyuruBaslik" maxlength="70" placeholder="Duyuru başlığı (ör. Veli toplantısı)" value="' + esc(f.duyuruBaslik) + '">' +
              '<div class="hourrow"><input class="inp" type="date" data-bind="g-duyuruTarih" value="' + esc(f.duyuruTarih) + '">' +
                '<input class="inp" type="time" data-bind="g-duyuruSaat" value="' + esc(f.duyuruSaat) + '"></div>' +
              '<input class="inp" data-bind="g-duyuruYer" maxlength="50" placeholder="Yer" value="' + esc(f.duyuruYer) + '">' +
              '<textarea data-bind="g-duyuruNot" rows="2" maxlength="240" placeholder="Kısa açıklama">' + esc(f.duyuruNot) + '</textarea>' +
              '<div class="jobform-a"><button class="btn btn-primary btn-sm" data-action="duyuru-add">Duyuruyu yayınla</button></div></div>'
          : '<p class="muted">Duyuruyu yalnızca öğretmen/yönetici yayınlar; veliler katılım bildirir.</p>');
    } else if (tab === 'randevu') {
      var slots = g.gorusmeSaatleri || [];
      var reqs = g.randevular || [];
      var dolu = {};
      reqs.forEach(function (r) {
        if (r.durum === 'onaylandi' || r.durum === 'bekliyor') dolu[r.slotId] = true;
      });
      var benimReq = reqs.filter(function (r) { return r.no === me().userNo; })[0];
      var slotAd = function (id) {
        var sl = slots.filter(function (x) { return x.id === id; })[0];
        return sl ? sl.tarih + ' ' + sl.saat : '—';
      };
      body = '<p class="comp-note">' + icon('calendar', 13) + ' Öğretmen görüşme saatleri açar; veliler bu saatlerden ' +
          'randevu ister. Onaylanınca veliye bildirim gider ve takvime eklenebilir.</p>' +
        (benimReq
          ? '<div class="rsvpstat"><b>Randevu talebin:</b> ' + esc(slotAd(benimReq.slotId)) +
              ' · <span class="task-st' + (benimReq.durum === 'onaylandi' ? '2' : benimReq.durum === 'reddedildi' ? 'red' : '0') + '">' +
              (benimReq.durum === 'onaylandi' ? 'Onaylandı' : benimReq.durum === 'reddedildi' ? 'Reddedildi' : 'Onay bekliyor') + '</span>' +
              (benimReq.durum === 'onaylandi'
                ? ' <button class="btn btn-ghost btn-xs" data-action="grv-ics" data-id="' + benimReq.id + '">Takvime ekle</button>' : '') +
            '</div>'
          : '') +
        (admin
          ? '<div class="jobform"><div class="hourrow"><label class="flabel">Görüşme saati</label>' +
              '<input class="inp" type="date" data-bind="g-slotTarih" value="' + esc(f.slotTarih) + '">' +
              '<input class="inp" type="time" data-bind="g-slotSaat" value="' + esc(f.slotSaat) + '"></div>' +
              '<div class="jobform-a"><button class="btn btn-primary btn-sm" data-action="slot-add">Saat aç</button></div></div>' +
            '<h3 class="sec-h">Görüşme saatleri</h3>' +
            '<div class="aidat">' + slots.map(function (sl) {
              return '<div class="sadrow"><b>' + esc(sl.tarih) + ' · ' + esc(sl.saat) + '</b>' +
                '<small>' + (dolu[sl.id] ? 'dolu / talep var' : 'müsait') + '</small>' +
                '<button class="btn btn-ghost btn-xs" data-action="slot-del" data-id="' + sl.id + '">Kaldır</button></div>';
            }).join('') + '</div>' +
            '<h3 class="sec-h">Gelen talepler</h3>' +
            (reqs.length ? reqs.map(function (r) {
              return '<div class="sadrow"><b>' + esc(r.from) + '</b><small>' + esc(slotAd(r.slotId)) + ' · ' + esc(r.konu) + '</small>' +
                '<span class="task-st' + (r.durum === 'onaylandi' ? '2' : r.durum === 'reddedildi' ? 'red' : '0') + '">' +
                (r.durum === 'onaylandi' ? 'Onaylandı' : r.durum === 'reddedildi' ? 'Reddedildi' : 'Bekliyor') + '</span>' +
                (r.durum === 'bekliyor'
                  ? '<button class="btn btn-primary btn-xs" data-action="grv-onay" data-id="' + r.id + '">Onayla</button>' +
                    '<button class="btn btn-ghost btn-xs" data-action="grv-red" data-id="' + r.id + '">Reddet</button>'
                  : '') + '</div>';
            }).join('') : '<p class="muted">Henüz talep yok.</p>')
          : '<h3 class="sec-h">Görüşme saatleri</h3>' +
            '<div class="followchips">' + slots.map(function (sl) {
              var secili = f.rvSlot === sl.id;
              return '<button class="followbtn' + (secili ? ' on' : '') + '" data-action="grv-slot" data-id="' + sl.id + '"' +
                (dolu[sl.id] ? ' disabled' : '') + '>' + esc(sl.tarih) + ' ' + esc(sl.saat) +
                (dolu[sl.id] ? ' · dolu' : '') + '</button>';
            }).join('') + '</div>' +
            '<div class="jobform"><textarea data-bind="g-rvKonu" rows="2" maxlength="200" ' +
              'placeholder="Görüşmek istediğin konu (ör. okuma gelişimi)">' + esc(f.rvKonu) + '</textarea>' +
              '<div class="jobform-a"><button class="btn btn-primary btn-sm" data-action="grv-iste">Randevu iste</button></div></div>');
    } else if (tab === 'kasa') {
      body = '<div class="gsum">' +
          '<div class="gsum-c"><b>₺' + kt.gelir + '</b><span>toplam gelir</span></div>' +
          '<div class="gsum-c"><b>₺' + kt.gider + '</b><span>toplam gider</span></div>' +
          '<div class="gsum-c"><b>₺' + kt.bakiye + '</b><span>bakiye</span></div></div>' +
        '<div class="rv-panel-h"><h3>Kasa defteri</h3>' +
          '<span class="softpill">Kişi bazlı aidat yalnızca yöneticide</span></div>' +
        '<div class="kasa">' + (g.kasa || []).slice().reverse().map(function (k) {
          return '<div class="krow2 ' + k.tip + '"><span class="k2-ic">' +
              icon(k.tip === 'gelir' ? 'check' : 'layers', 13) + '</span>' +
            '<div><b>' + esc(k.baslik) + '</b><small>' + esc(k.kat) + ' · ' + esc(k.tarih) + ' · ' + esc(k.by) + '</small></div>' +
            '<span class="k2-amt">' + (k.tip === 'gelir' ? '+' : '−') + '₺' + k.tutar + '</span></div>';
        }).join('') + '</div>' +
        (admin
          ? '<div class="jobform"><div class="comp-cats">' +
              ['gelir', 'gider'].map(function (t) {
                return '<button class="chip sm ' + (f.kasaTip === t ? 'on' : '') + '" data-action="g-kasaTip" data-v="' + t + '">' +
                  (t === 'gelir' ? 'Gelir' : 'Gider') + '</button>';
              }).join('') + '</div>' +
            '<input class="inp" data-bind="g-kasaBaslik" maxlength="60" placeholder="Açıklama (ör. Aralık aidatı)" value="' + esc(f.kasaBaslik) + '">' +
            '<div class="hourrow"><input class="inp" data-bind="g-kasaKat" maxlength="20" placeholder="Kategori" value="' + esc(f.kasaKat) + '">' +
              '<input class="inp" type="number" min="0" data-bind="g-kasaTutar" placeholder="Tutar ₺" value="' + esc(f.kasaTutar) + '"></div>' +
            '<div class="jobform-a"><button class="btn btn-primary btn-sm" data-action="kasa-add">Kasaya ekle</button></div></div>'
          : '') +
        '<div class="rv-panel-h"><h3>Aidat durumu</h3></div>' +
        (admin
          ? '<div class="aidat">' + (g.aidat || []).map(function (a) {
              return '<div class="sadrow"><b>' + esc(a.name) + '</b><small>' + esc(a.ay) + ' · ' + esc(a.no) + '</small>' +
                '<span class="task-st' + (a.durum === 'odendi' ? '2' : '0') + '">' + (a.durum === 'odendi' ? 'Ödendi' : 'Bekliyor') + '</span>' +
                '<button class="btn btn-ghost btn-xs" data-action="aidat-toggle" data-no="' + a.no + '">Değiştir</button></div>';
            }).join('') + '</div>'
          : '<p class="muted">' + kt.aidatOdenen + '/' + kt.aidatToplam + ' hane ödedi. Kişi bazlı durum yalnızca yöneticide görünür.</p>');
    } else if (tab === 'anket') {
      body = (g.anketler || []).map(function (a) {
        var total = (a.oylar || []).reduce(function (x, y) { return x + y; }, 0) || 1;
        var oy = (a.oyVeren || {})[me().userNo];
        return '<div class="card pad ank"><b>' + esc(a.soru) + '</b>' +
          '<small class="muted">Bitiş: ' + esc(a.bitis) + ' · ' + (a.oylar || []).reduce(function (x, y) { return x + y; }, 0) + ' oy</small>' +
          (a.secenekler || []).map(function (o, i) {
            var c = (a.oylar || [])[i] || 0;
            var pct = Math.round(c / total * 100);
            return '<div class="opt' + (oy === i ? ' mine' : '') + '">' +
                '<button class="prevote" data-action="anket-oy" data-id="' + a.id + '" data-i="' + i + '"' +
                  (oy !== undefined ? ' disabled' : '') + '>' + (oy === i ? '✓ ' : '') + esc(o) + '</button>' +
                '<span class="optbar"><i style="width:' + pct + '%"></i></span><b>' + c + '</b></div>';
          }).join('') +
          (oy !== undefined ? '<p class="muted">Oyun kaydedildi.</p>' : '') +
          '</div>';
      }).join('') + (admin
        ? '<div class="jobform"><input class="inp" data-bind="g-anketSoru" maxlength="90" placeholder="Anket sorusu" value="' + esc(f.anketSoru) + '">' +
            '<input class="inp" data-bind="g-anketSec" maxlength="140" placeholder="Seçenekler (virgülle ayır: Evet, Hayır, Kararsız)" value="' + esc(f.anketSec) + '">' +
            '<input class="inp" type="date" data-bind="g-anketBitis" value="' + esc(f.anketBitis) + '">' +
            '<div class="jobform-a"><button class="btn btn-primary btn-sm" data-action="anket-add">Anket oluştur</button></div></div>'
        : '');
    } else if (tab === 'sikayet') {
      body = (g.sikayetler || []).map(function (x) {
        return '<div class="card pad tick"><div class="tick-h"><b>' + esc(x.baslik) + '</b>' +
            '<span class="task-st' + (x.durum === 'cozuldu' ? '2' : x.durum === 'islemde' ? '1' : '0') + '">' +
            (x.durum === 'cozuldu' ? 'Çözüldü' : x.durum === 'islemde' ? 'İşlemde' : 'Açık') + '</span></div>' +
          '<p>' + esc(x.aciklama) + '</p><small class="muted">' + esc(x.from) + ' · ' + esc(x.when) + '</small>' +
          (x.cevap ? '<div class="reply">' + icon('msg', 12) + ' ' + esc(x.cevap) + '</div>' : '') +
          (admin ? '<div class="job-a"><button class="btn btn-ghost btn-xs" data-action="sikayet-durum" data-id="' + x.id + '">Durumu ilerlet</button>' +
            '</div>' : '') + '</div>';
      }).join('') +
        '<div class="jobform"><input class="inp" data-bind="g-sikayetBaslik" maxlength="70" placeholder="Başlık" value="' + esc(f.sikayetBaslik) + '">' +
          '<textarea data-bind="g-sikayetText" rows="2" maxlength="240" placeholder="Öneri veya şikayet detayı">' + esc(f.sikayetText) + '</textarea>' +
          '<div class="jobform-a"><button class="btn btn-primary btn-sm" data-action="sikayet-add">Gönder</button></div></div>';
    } else if (tab === 'ariza') {
      body = (g.arizalar || []).map(function (x) {
        return '<div class="card pad tick"><div class="tick-h"><b>' + esc(x.baslik) + '</b>' +
            '<span class="task-st' + (x.durum === 'cozuldu' ? '2' : x.durum === 'islemde' ? '1' : '0') + '">' +
            (x.durum === 'cozuldu' ? 'Çözüldü' : x.durum === 'islemde' ? 'İşlemde' : 'Açık') + '</span></div>' +
          '<p>' + esc(x.kategori) + ' · ' + esc(x.yer) + ' · Sorumlu: ' + esc(x.sorumlu) + '</p>' +
          '<small class="muted">' + esc(x.when) + '</small>' +
          (admin ? '<div class="job-a"><button class="btn btn-ghost btn-xs" data-action="ariza-durum" data-id="' + x.id + '">Durumu ilerlet</button></div>' : '') + '</div>';
      }).join('') +
        '<div class="jobform"><input class="inp" data-bind="g-arizaBaslik" maxlength="70" placeholder="Arıza başlığı" value="' + esc(f.arizaBaslik) + '">' +
          '<div class="hourrow"><input class="inp" data-bind="g-arizaKat" maxlength="20" placeholder="Kategori" value="' + esc(f.arizaKat) + '">' +
            '<input class="inp" data-bind="g-arizaYer" maxlength="30" placeholder="Yer (ör. A blok)" value="' + esc(f.arizaYer) + '"></div>' +
          '<div class="jobform-a"><button class="btn btn-primary btn-sm" data-action="ariza-add">Arıza bildir</button></div></div>';
    } else if (tab === 'toplanti') {
      body = (g.toplantilar || []).map(function (x) {
        return '<div class="card pad tick"><div class="tick-h"><b>' + esc(x.tarih) + '</b><small class="muted">' + esc(x.by) + '</small></div>' +
          '<p><b>Gündem:</b> ' + esc(x.gundem) + '</p>' +
          (x.kararlar ? '<p><b>Kararlar:</b> ' + esc(x.kararlar) + '</p>' : '') + '</div>';
      }).join('') +
        (admin ? '<div class="jobform"><input class="inp" data-bind="g-toplantiGundem" maxlength="120" placeholder="Gündem" value="' + esc(f.toplantiGundem) + '">' +
          '<textarea data-bind="g-toplantiKarar" rows="2" maxlength="260" placeholder="Alınan kararlar">' + esc(f.toplantiKarar) + '</textarea>' +
          '<div class="jobform-a"><button class="btn btn-primary btn-sm" data-action="toplanti-add">Notu ekle</button></div></div>' : '');
    } else if (tab === 'rezervasyon') {
      var alanlar = ['Toplantı salonu', 'Çamaşırhane', 'Ortak mutfak', 'Bahçe'];
      body = (g.rezervasyonlar || []).map(function (r) {
        return '<div class="sadrow"><b>' + esc(r.alan) + '</b><small>' + esc(r.tarih) + ' · ' + esc(r.saat) + ' · ' + esc(r.by) + '</small>' +
          (r.by === me().display || admin
            ? '<button class="btn btn-ghost btn-xs" data-action="rez-iptal" data-id="' + r.id + '">İptal</button>' : '') + '</div>';
      }).join('') +
        '<div class="jobform"><div class="comp-cats">' + alanlar.map(function (a) {
          return '<button class="chip sm ' + (f.rezAlan === a ? 'on' : '') + '" data-action="g-rezAlan" data-v="' + a + '">' + a + '</button>';
        }).join('') + '</div>' +
          '<div class="hourrow"><input class="inp" type="date" data-bind="g-rezTarih" value="' + esc(f.rezTarih) + '">' +
            '<input class="inp" type="time" data-bind="g-rezSaat" value="' + esc(f.rezSaat) + '"></div>' +
          '<div class="jobform-a"><button class="btn btn-primary btn-sm" data-action="rez-add">Rezervasyon yap</button></div></div>';
    } else if (tab === 'foto') {
      body = '<p class="scope-note">' + icon('lock', 12) + ' Demo: gerçek yükleme yok; yer tutucu fotoğraf kartları ' +
          'kullanılıyor. Eklenen kartlar 3 gün sonra otomatik gizlenir.</p>' +
        '<div class="gphotos">' + grupFotolar(g).map(grupFotoTile).join('') + '</div>' +
        '<div class="jobform"><input class="inp" data-bind="g-fotoCaption" maxlength="50" placeholder="Fotoğraf açıklaması" value="' + esc(f.fotoCaption) + '">' +
          '<div class="comp-cats">' + Object.keys(FOTO_RENK).map(function (r) {
            return '<button class="chip sm ' + (f.fotoRenk === r ? 'on' : '') + '" data-action="g-fotoRenk" data-v="' + r + '">' +
              r + '</button>';
          }).join('') + '</div>' +
          '<div class="jobform-a"><button class="btn btn-primary btn-sm" data-action="foto-add">Yer tutucu fotoğraf ekle</button></div></div>';
    } else if (tab === 'uyeler') {
      body = (admin
          ? (function () {
              var link = g.kod ? grupJoinUrl(g.kod) : '';
              var metin = 'Merhaba, “' + g.name + '” grubuna davetlisin. Katılmak için: ' + link + ' — kod: ' + (g.kod || '');
              var konu = g.name + ' grubuna davet';
              return '<div class="codebox"><div><b>Davet kodu / bağlantısı</b><p class="gcode">' + esc(g.kod || '—') + '</p>' +
                '<small>Kodu veya bağlantıyı paylaş; bağlantıdan katılan komşu kendi onayıyla üye olur. ' +
                '<b>Kullanıcı numarasıyla davet edilen sakin ise kabul edene kadar üye olmaz.</b></small>' +
                '<div class="job-a invitebtns" style="margin-top:8px">' +
                  '<a class="btn btn-wa btn-xs" href="https://wa.me/?text=' + encodeURIComponent(metin) + '" target="_blank" rel="noopener noreferrer">' +
                    icon('wa', 13) + 'WhatsApp ile davet</a>' +
                  '<a class="btn btn-ghost btn-xs" href="mailto:?subject=' + encodeURIComponent(konu) + '&body=' + encodeURIComponent(metin) + '">' +
                    icon('msg', 13) + 'E-posta ile davet</a>' +
                  '<button class="btn btn-ghost btn-xs" data-action="grup-kod-kopyala">Kodu ve linki kopyala</button>' +
                '</div></div>' +
                '<div class="codeqr">' + (g.kod ? qrSvgFor(link) : '') + '</div></div>';
            })()
          : '') +
        '<div class="aidat">' + (g.members || []).map(function (m) {
        return '<div class="sadrow"><b>' + esc(m.name) + '</b><small>' + esc(m.no) + ' · ' + esc(m.joined) +
            (m.ogrenci ? ' · ' + m.ogrenci + ' öğrenci velisi' : '') + '</small>' +
          '<span class="task-st' + (m.role === 'kurucu' ? '2' : m.role === 'sayman' || m.role === 'yönetici' ? '1' : '0') + '">' + esc(m.role) + '</span>' +
          (admin && m.role !== 'kurucu'
            ? '<button class="btn btn-ghost btn-xs" data-action="grup-ogrenci" data-no="' + m.no + '" title="Öğrenci sayısı">' +
              'Öğrenci: ' + (m.ogrenci || 0) + '</button>' +
              '<button class="btn btn-ghost btn-xs" data-action="grup-uye-rol" data-no="' + m.no + '">' +
              (m.role === 'sayman' ? 'Üye yap' : 'Sayman yap') + '</button>' +
              (isGrupKurucu(g)
                ? '<button class="btn btn-ghost btn-xs" data-action="grup-kurucu" data-no="' + m.no + '">Kurucu yap</button>'
                : '') +
              '<button class="btn btn-ghost btn-xs" data-action="grup-uye-cikar" data-no="' + m.no + '">Çıkar</button>'
            : '') + '</div>';
      }).join('') + '</div>' +
        (admin
          ? '<div class="jobform"><input class="inp" data-bind="g-invite" maxlength="7" placeholder="Üye numarası (ör. MH-6620)" value="' + esc(f.invite) + '">' +
              '<div class="jobform-a"><button class="btn btn-primary btn-sm" data-action="grup-invite">Davet et</button></div></div>'
          : '') +
        ((g.invites || []).length
          ? '<h3 class="sec-h">Bekleyen davetler</h3>' + g.invites.map(function (iv) {
              return '<div class="sadrow"><b>' + esc(iv.name || iv.no) + '</b><small>' + esc(iv.no) + ' · ' + esc(iv.at) + '</small>' +
                (admin ? '<button class="btn btn-ghost btn-xs" data-action="grup-davet-iptal" data-no="' + iv.no + '">İptal</button>' : '') + '</div>';
            }).join('')
          : '') +
        (isGrupKurucu(g)
          ? '<p class="muted" style="margin-top:10px">Kurucu gruptan ayrılamaz; önce başka bir üyeyi kurucu yap.</p>'
          : '<div class="job-a" style="margin-top:10px"><button class="btn btn-ghost btn-sm" data-action="grup-leave">Gruptan ayrıl</button></div>');
    }

    return '' +
      '<div class="page-h"><div><p class="crumb">Gruplar · ' + esc(g.type) + '</p><h1>' + esc(g.name) + '</h1></div>' +
        '<button class="btn btn-ghost btn-sm" data-action="grups-back">' + icon('arrow', 15) + 'Gruplarım</button></div>' +
      '<p class="lead-p">' + esc(g.desc) + ' · <b>' + (g.members || []).length + ' üye</b></p>' +
      '<div class="gtabs">' + tabs.map(function (t) {
        return '<button class="' + (tab === t[0] ? 'on' : '') + '" data-action="grup-tab" data-t="' + t[0] + '">' + t[1] + '</button>';
      }).join('') + '</div>' +
      '<section class="card pad">' + body + '</section>' +
      '<p class="scope-note">' + icon('lock', 13) + ' Grup içeriği yalnızca üyelere görünür; akışa düşmez. ' +
        'Kişi bazlı aidat ve ödeme durumu yalnızca yöneticide görünür.</p>';
  }

  function viewSira() {
    if (bizMode() && !bizPerm('sira')) return yetkiYok('sira');
    if (!bizMode()) {
      return '<div class="page-h"><div><p class="crumb">Sıra</p><h1>Sıra numarası</h1></div></div>' +
        '<section class="card pad"><h3>Bu sayfa işletme hesabı için</h3>' +
        '<p class="lead-p">Kuyruk / sıra modülü açık işletmenin kapısında beklemeden sıra almak için ' +
        'işletme kartındaki <b>Sıra al</b> düğmesini kullan.</p>' +
        '<button class="btn btn-primary btn-sm" data-action="goto" data-view="isletmeler">İşletmelere git</button></section>';
    }
    if (!modulAktif('sira')) {
      return '<div class="page-h"><div><p class="crumb">Sıra</p><h1>Sıra numarası</h1></div></div>' +
        '<section class="card verifylock"><span class="vl-ic">' + icon('lock', 19) + '</span>' +
        '<div><b>Kuyruk / sıra modülü kapalı</b><p>Modülü açınca müşteriye sıra numarası verebilir, ' +
        'sıradakini çağırabilirsin.</p></div>' +
        '<button class="btn btn-primary btn-sm" data-action="goto" data-view="moduller">Modül mağazası</button></section>';
    }
    var q = siraOf(bizId());
    var aktif = (q.list || []).filter(function (x) { return x.durum !== 'bitti'; });
    var siradaki = aktif.filter(function (x) { return x.durum === 'bekliyor'; })[0];
    return '' +
      '<div class="page-h"><div><p class="crumb">' + esc(bizRow().name) + ' · sıra</p><h1>Sıra numarası</h1></div>' +
        '<span class="count">' + aktif.length + ' kişi bekliyor</span></div>' +
      '<section class="card pad">' +
        '<div class="sira-big"><div><b>' + (siradaki ? siradaki.no : '—') + '</b>' +
          '<span>' + (siradaki ? esc(siradaki.user) + ' · sıradaki' : 'Şu an sırada bekleyen yok') + '</span></div>' +
          '<div class="sira-actions">' +
            (siradaki ? '<button class="btn btn-primary btn-sm" data-action="sira-cagir">Sıradakini çağır</button>' : '') +
          '</div></div>' +
        '<p class="comp-note">' + icon('bell', 13) + ' Sıradaki çağrılınca sakine bildirim gider; ' +
          'kişi gelince “Bitir” ile sıradan düşür.</p>' +
      '</section>' +
      '<section class="card pad">' +
        '<h3>Kuyruk</h3>' +
        (aktif.length ? '<div class="qlist">' + aktif.map(function (x) {
          return '<div class="qitem' + (x.durum === 'cagrildi' ? ' called' : '') + '">' +
              '<b>#' + x.no + '</b><span>' + esc(x.user) + ' · ' + esc(x.at) + '</span>' +
              '<span class="qstate">' + (x.durum === 'cagrildi' ? 'çağrıldı' : 'bekliyor') + '</span>' +
              '<button class="btn btn-ghost btn-xs" data-action="sira-bitir" data-no="' + x.no + '">Bitir</button>' +
            '</div>';
        }).join('') + '</div>' : '<p class="muted">Kuyruk boş.</p>') +
      '</section>' +
      '<p class="scope-note">' + icon('clock', 13) + ' Tahmini bekleme: kişi başı ~' +
        Math.max(5, ((rvCfg().services[0] || {}).min || 20)) + ' dk. Sıra numarası mahalle içinde geçerlidir.</p>';
  }

  function viewTalepler() {
    var isBiz = bizMode() && bizPerm('talepler');
    var aktif = talepOpen();
    var f = state.talepForm;
    var cats = ['Tesisat', 'Elektrik', 'Temizlik', 'Taşıma', 'Montaj', 'Tamir', 'Diğer'];
    var mine = state.talepler.filter(function (t) { return t.user === me().display; });
    return '' +
      '<div class="page-h"><div><p class="crumb">' + esc(state.hood.name) + ' · talep panosu</p>' +
        '<h1>Talep panosu</h1></div><span class="count">' + aktif.length + ' açık talep</span></div>' +
      '<p class="lead-p">Komşular ihtiyacını yazar, mahalle işletmeleri mesajla teklif verir. ' +
        'Ödeme ve komisyon yok; anlaşma işletme ile komşu arasında.</p>' +
      (!isBiz
        ? '<section class="card pad">' +
            '<div class="rv-panel-h"><h3>İhtiyacım var</h3>' +
              '<button class="btn btn-primary btn-sm" data-action="talep-form">' +
                (f.open ? 'Formu kapat' : '+ Talep aç') + '</button></div>' +
            (f.open
              ? '<div class="jobform">' +
                  '<input class="inp" data-bind="talep-title" maxlength="70" placeholder="Ne arıyorsun? (ör. lavabo tıkandı, usta arıyorum)" value="' + esc(f.title) + '">' +
                  '<div class="comp-cats">' + cats.map(function (c) {
                    return '<button class="chip sm ' + (f.cat === c ? 'on' : '') + '" data-action="talep-cat" data-c="' + c + '">' + c + '</button>';
                  }).join('') + '</div>' +
                  '<textarea data-bind="talep-note" rows="2" maxlength="240" placeholder="Kısa açıklama: ne zaman, hangi mahalle, bütçe/koşul">' + esc(f.note) + '</textarea>' +
                  '<div class="jobform-a"><button class="btn btn-ghost btn-sm" data-action="talep-form">Vazgeç</button>' +
                    '<button class="btn btn-primary btn-sm" data-action="talep-send">Talebi yayınla</button></div>' +
                '</div>' : '') +
            (mine.length ? '<div class="jobs">' + mine.map(talepCard).join('') + '</div>'
              : '<p class="muted">Henüz talebin yok.</p>') +
          '</section>'
        : '') +
      '<div class="rv-panel-h" style="margin:14px 0 8px"><h3>' +
        (isBiz ? 'Teklif verebileceğin talepler' : 'Mahalledeki diğer talepler') + '</h3></div>' +
      '<div class="jobs">' + (aktif.filter(function (t) { return t.user !== me().display; }).length
        ? aktif.filter(function (t) { return t.user !== me().display; }).map(talepCard).join('')
        : emptyState('Açık talep yok', 'Komşular talep açtığında burada görünür.')) + '</div>' +
      '<p class="scope-note">' + icon('lock', 13) +
        ' Talepler akışa düşmez; teklifler mesaj olarak gider. Telefon/adres istenmez.</p>';
  }

  function talepCard(t) {
    var mine = t.user === me().display;
    var teklifVerdi = (t.teklifler || []).some(function (x) { return x.bizId === bizId(); }) && bizMode() && bizPerm('talepler');
    return '<article class="card job talep">' +
        '<div class="job-h"><span class="job-e">🛠️</span>' +
          '<div><b>' + esc(t.user) + '</b><small>' + esc(t.cat) + ' · ' + esc(t.when) + '</small></div>' +
          tag(t.durum === 'acik' ? 'Açık' : 'Kapalı', t.durum === 'acik' ? '#16694C' : '#8A8F87',
            t.durum === 'acik' ? '#E7F1EA' : '#F1EFE9') + '</div>' +
        '<h3>' + esc(t.title) + '</h3>' +
        '<p>' + esc(t.note) + '</p>' +
        '<div class="job-meta"><span>' + icon('users', 13) + (t.teklifler || []).length + ' teklif</span>' +
          ((t.teklifler || []).length ? '<span>' + icon('store', 13) +
            esc((t.teklifler || []).map(function (x) { return x.bizName; }).join(', ')) + '</span>' : '') + '</div>' +
        '<div class="job-a">' +
          (mine
            ? (t.durum === 'acik'
              ? '<button class="btn btn-ghost btn-sm" data-action="talep-kapat" data-id="' + t.id + '">Talebi kapat</button>'
              : '<span class="muted">Talep kapandı</span>')
            : bizMode() && bizPerm('talepler') && t.durum === 'acik'
              ? (teklifVerdi
                ? '<span class="trustgiven">' + icon('check', 12) + 'Teklif verdin · mesajlaşma açıldı</span>'
                : '<button class="btn btn-primary btn-sm" data-action="teklif-ver" data-id="' + t.id + '">Teklif ver</button>')
              : '') +
        '</div>' +
      '</article>';
  }

  function viewPaylasim() {
    if (bizMode() && !bizPerm('paylasim')) return yetkiYok('paylasim');
    if (!bizMode()) {
      return '<div class="page-h"><div><p class="crumb">Paylaşım</p><h1>Paylaşım</h1></div></div>' +
        '<section class="card pad"><h3>Bu sayfa işletme hesabı için</h3></section>';
    }
    var b = bizRow();
    var url = bizPublicUrl(b);
    var waText = encodeURIComponent(b.name + ' · Mahallem işletme sayfası: ' + url);
    return '' +
      '<div class="page-h"><div><p class="crumb">' + esc(b.name) + ' · paylaşım</p><h1>Paylaşım kartı</h1></div></div>' +
      '<p class="lead-p">İşletme sayfanın linkini ve QR kodunu yazdır, kapına as; komşular telefonla okutup ' +
        'randevuya, iş durumuna ve iletişime ulaşır.</p>' +
      '<div class="share-wrap">' +
        '<section class="card sharecard">' +
          '<div class="share-top"><span class="share-mark">' + icon('home', 18) + '</span>' +
            '<div><b>' + esc(b.name) + '</b><small>' + esc(b.kind) + ' · ' + esc(b.addr) + '</small></div></div>' +
          '<div class="share-qr">' + qrSvgFor(url) + '</div>' +
          '<p class="share-url">' + esc(url) + '</p>' +
          '<p class="share-note">Mahallem’de doğrulanmış işletme · ' + (trustOf('b:' + b.id).badges || []).length + ' rozet</p>' +
          '<button class="btn btn-ghost btn-sm share-print" data-action="share-print">' + icon('doc', 14) + 'Yazdır</button>' +
        '</section>' +
        '<section class="card pad">' +
          '<h3>Paylaş</h3>' +
          '<div class="code-row"><input class="inp" value="' + esc(url) + '" readonly>' +
            '<button class="btn btn-ghost btn-sm" data-action="share-copy">Kopyala</button></div>' +
          '<div class="land-cta-row">' +
            '<a class="btn btn-wa btn-sm" href="https://wa.me/?text=' + waText + '" target="_blank" rel="noopener noreferrer">' +
              icon('wa', 15) + 'WhatsApp’ta paylaş</a>' +
            '<button class="btn btn-ghost btn-sm" data-action="goto" data-view="sayfa">Web sayfasını düzenle</button>' +
          '</div>' +
          '<p class="comp-note">' + icon('check', 13) + ' QR kod tarayıcıda üretilir; dış servise veri gönderilmez.</p>' +
        '</section>' +
      '</div>' +
      '<p class="scope-note">' + icon('doc', 13) + ' “Yazdır” ile yalnızca paylaşım kartı yazdırılır.</p>';
  }

  function viewRandevular() {
    if (!bizMode()) return viewFeed();
    if (!bizPerm('randevu')) return yetkiYok('randevu');
    if (!modulAktif('randevu')) return modulKapali('Randevu yönetimi', 'randevu');
    return '' +
      '<div class="page-h"><div><p class="crumb">' + esc(bizRow().name) + ' · modül</p>' +
        '<h1>Randevular</h1></div>' +
        '<button class="btn btn-ghost btn-sm" data-action="goto" data-view="isletme">' +
          icon('arrow', 15) + ' İşletme paneli</button></div>' +
      rvPanel(bizRow()) +
      '<p class="scope-note">' + icon('layers', 13) +
        ' Randevu modülü: sakin kağıt üzerinde randevu alır, sen onaylarsın. Modülü kapatırsan bu sayfa gizlenir.</p>';
  }

  function viewIsler() {
    if (!bizMode()) return viewFeed();
    if (!bizPerm('durum')) return yetkiYok('durum');
    if (!modulAktif('durum')) return modulKapali('Durum takibi', 'durum');
    return '' +
      '<div class="page-h"><div><p class="crumb">' + esc(bizRow().name) + ' · modül</p>' +
        '<h1>İş emirleri</h1></div>' +
        '<button class="btn btn-ghost btn-sm" data-action="goto" data-view="isletme">' +
          icon('arrow', 15) + ' İşletme paneli</button></div>' +
      durumPanel(bizRow()) +
      '<p class="scope-note">' + icon('layers', 13) +
        ' Durum takibi modülü: müşteri iş emri koduyla durumu sorgular. Modülü kapatırsan bu sayfa gizlenir.</p>';
  }

  function bmCard(id, rvBugun, rvBekleyen, acikIs) {
    var m = modulById(id);
    if (!m) return '';
    var stat = 'Aktif';
    var target = 'moduller';
    if (id === 'randevu') {
      target = 'randevular';
      stat = rvBugun.length + ' randevu bugün' + (rvBekleyen.length ? ' · ' + rvBekleyen.length + ' onay bekliyor' : '');
    } else if (id === 'durum') {
      target = 'isler';
      stat = acikIs.length + ' açık iş emri';
    } else if (id === 'sayfa') {
      target = 'sayfa';
      stat = siteOf(bizId()) ? 'Yayında · tek sayfa' : 'Taslak — henüz yayınlamadın';
    } else if (id === 'ekip') {
      target = 'personel';
      stat = perList(bizId()).length + ' personel · kullanıcı no ile ekle';
    } else if (id === 'vardiya') {
      target = 'personel';
      stat = 'Haftalık vardiya planı';
    } else if (id === 'atama') {
      target = 'personel';
      var acikG = gorevFor(bizId()).filter(function (x) { return x.durum < 2; });
      stat = acikG.length + ' açık görev';
    } else if (id === 'mesai') {
      target = 'personel';
      var bekM = mesaiFor(bizId()).filter(function (x) { return x.durum === 'bekliyor'; });
      stat = bekM.length + ' izin talebi';
    }
    return '<button class="card bm" data-action="goto" data-view="' + target + '">' +
        '<div class="bm-h"><span class="bm-e">' + m.emoji + '</span>' +
          '<div><b>' + esc(m.name) + '</b><small>₺' + m.price + '/ay</small></div></div>' +
        '<span class="bm-stat">' + esc(stat) + '</span>' +
        '<span class="bm-a">Modülü aç ' + icon('arrow', 15) + '</span>' +
      '</button>';
  }

  function yetkiYok(cap) {
    var ad = { randevu: 'Randevu', durum: 'İş emri', personel: 'Personel', ekip: 'Ekip grubu',
      sayfa: 'Web sayfası', paylasim: 'Paylaşım', ilanlar: 'İş ilanları', analitik: 'Analitik',
      moduller: 'Modüller', sira: 'Sıra', talepler: 'Talep panosu', yoneticiler: 'Yöneticiler',
      ayarlar: 'Ayarlar' }[cap] || cap;
    return '<div class="page-h"><div><p class="crumb">İşletme yönetimi</p><h1>Yetki yok</h1></div></div>' +
      '<section class="card verifylock"><span class="vl-ic">' + icon('lock', 19) + '</span>' +
      '<div><b>Bu işletmede ' + esc(ad) + ' yetkiniz yok</b><p>İşletme sahibi rolünüzü değiştirebilir; ' +
      'yetki verilince bu bölüm açılır.</p></div>' +
      '<button class="btn btn-ghost btn-sm" data-action="goto" data-view="isletme">İşletme paneli</button></section>';
  }

  function viewIsletmelerim() {
    var aktif = bizYonetimlerim();
    var davet = bizDavetlerim();
    if (isIsletme()) {
      var mevcut = aktif.filter(function (x) { return x.bizId === bizId(); })[0];
      if (!mevcut) aktif.unshift({ bizId: bizId(), rec: { role: 'sahip' }, biz: bizRow() });
    }
    function capsOf(role) {
      var r = BIZ_ROLES[role] || BIZ_ROLES.goruntule;
      return r.caps.map(function (c) {
        return { randevu: 'Randevu', durum: 'İş emri', personel: 'Personel', ekip: 'Ekip',
          sayfa: 'Web sayfası', paylasim: 'Paylaşım', ilanlar: 'İlan', analitik: 'Analitik',
          moduller: 'Modüller', sira: 'Sıra', talepler: 'Talepler', yoneticiler: 'Yöneticiler',
          ayarlar: 'Ayarlar', panel: 'Panel' }[c] || c;
      });
    }
    return '<div class="page-h"><div><p class="crumb">Profil · işletme</p><h1>İşletmelerim</h1></div>' +
      '<span class="count">' + aktif.length + ' işletme</span></div>' +
      '<p class="lead-p">Yönettiğin işletmeler, rolün ve yetkilerin. İşletme sahibiysen yönetici davet edebilir; ' +
        'yetkin olduğun panel bölümleri açılır.</p>' +
      (aktif.length
        ? '<div class="jobs">' + aktif.map(function (x) {
            var role = x.rec.role || 'goruntule';
            return '<article class="card job"><div class="job-h"><span class="job-e">' + (x.biz.emoji || '🏪') + '</span>' +
              '<div><b>' + esc(x.biz.name) + '</b><small>' + esc(x.biz.kind) + ' · ' + esc(x.biz.addr || '') + '</small></div>' +
              tag(role === 'sahip' ? 'Sahip' : bizRolAdi(role), role === 'sahip' ? '#8A5A2B' : '#16694C', role === 'sahip' ? '#F7EEE1' : '#E7F1EA') + '</div>' +
              '<p>' + (role === 'sahip' ? 'İşletmenin sahibi olarak tüm panel bölümlerine ve yönetici yönetimine erişebilirsin.'
                : bizRolAdi(role) + ' rolüyle bu işletmeyi yönetiyorsun.') + '</p>' +
              '<div class="followchips">' + capsOf(role).map(function (c) {
                return '<span class="trustchip">' + esc(c) + '</span>';
              }).join('') + '</div>' +
              '<div class="job-a"><button class="btn btn-primary btn-sm" data-action="biz-yonetim-ac" data-b="' + x.bizId + '">Paneli aç</button>' +
                '<button class="btn btn-ghost btn-sm" data-action="goto" data-view="isletmeler">İşletmeler sayfası</button></div></article>';
          }).join('') + '</div>'
        : emptyState('Henüz işletme yönetimin yok', 'Bir işletme sahibi kullanıcı numaranla davet ettiğinde burada görünür.')) +
      (davet.length
        ? '<h2 class="sec-h">Yönetim davetleri · ' + davet.length + '</h2><div class="jobs">' + davet.map(function (x) {
            return '<article class="card job"><div class="job-h"><span class="job-e">' + (x.biz.emoji || '🏪') + '</span>' +
              '<div><b>' + esc(x.biz.name) + '</b><small>' + esc(bizRolAdi(x.rec.role)) + ' · ' + esc(x.rec.by || '') + '</small></div>' +
              tag('Davet', '#3F6BA8', '#E9EFF9') + '</div>' +
              '<p>Kabul edince panel yetkilerin açılır; reddedersen liste düşer.</p>' +
              '<div class="job-a"><button class="btn btn-primary btn-sm" data-action="biz-yetki-kabul" data-b="' + x.bizId + '" data-no="' + x.rec.no + '">Kabul et</button>' +
                '<button class="btn btn-ghost btn-sm" data-action="biz-yetki-red" data-b="' + x.bizId + '" data-no="' + x.rec.no + '">Reddet</button></div></article>';
          }).join('') + '</div>'
        : '') +
      '<p class="scope-note">' + icon('lock', 13) + ' İşletme yönetimi yalnızca kullanıcı numarasıyla davet + kabul ile açılır. ' +
        'Sakinlerin adres/telefon bilgisi paylaşılmaz.</p>';
  }

  function viewYetkiler() {
    var s = bizRow();
    var rec = isIsletme() ? { role: 'sahip' } : bizYonetimBenim(bizId());
    var role = rec ? rec.role : 'goruntule';
    var ownCaps = bizCapsOf(role);
    return '<div class="page-h"><div><p class="crumb">' + esc(s.name) + ' · işletme yönetimi</p>' +
      '<h1>Yetkiler</h1></div><span class="count">' + BIZ_YONETIM_ROLES.length + ' rol</span></div>' +
      '<p class="lead-p">Bu işletmede kimin neyi görebileceği ve yönetebileceği rol tabanlıdır. ' +
        'Yetkisiz bölümler menüde görünmez; doğrudan bağlantıda “Yetki yok” ekranı açılır.</p>' +
      '<section class="card pad"><div class="rv-panel-h"><h3>Benim yetkim</h3>' +
        '<span class="softpill">' + (isIsletme() ? 'Sahip · sakin hesabı' : esc(bizRolAdi(role))) + '</span></div>' +
        '<p class="lead-p" style="margin:-2px 0 10px">' + esc(s.emoji || '🏪') + ' <b>' + esc(s.name) + '</b>' +
          ' işletmesinde rolün: <b>' + (isIsletme() ? 'Sahip (kurucu sakin)' : esc(bizRolAdi(role))) + '</b>. ' +
          'Yöneticiysen yetki değişikliğini işletme sahibi yapar.</p>' +
        '<div class="followchips">' + ownCaps.map(function (c) {
          return '<span class="trustchip">' + esc(c) + '</span>';
        }).join('') + '</div></section>' +
      '<section class="card pad"><h3>Rol yetki matrisi</h3>' +
        '<p class="lead-p" style="margin:-2px 0 10px">İşletme sahibi bir sakinin rolünü değiştirince ' +
          'menü ve panel bölümleri anında o role göre daralır.</p>' +
        '<div class="adm-rows">' + BIZ_YONETIM_ROLES.map(function (r) {
          return '<div class="adm-row' + (r === role ? ' on' : '') + '"><div class="adm-r-b">' +
            '<b>' + esc(BIZ_ROLES[r].label) + (r === role ? ' · senin rolün' : '') + '</b>' +
            '<small>' + bizCapsOf(r).map(function (c) { return esc(c); }).join(' · ') + '</small></div>' +
            '<span class="adm-badge">' + BIZ_ROLES[r].caps.length + ' yetki</span></div>';
        }).join('') + '</div></section>' +
      bizYoneticilerBolumu(s);
  }

  function bizYoneticilerBolumu(s) {
    if (!(isIsletme() || bizPerm('yoneticiler'))) return '';
    var list = bizYonetimList(s.id);
    var aktif = list.filter(function (r) { return r.durum === 'aktif'; });
    var davet = list.filter(function (r) { return r.durum === 'davet'; });
    var rolAd = function (r) { return bizRolAdi(r); };
    return '<section class="card pad">' +
      '<div class="rv-panel-h"><h3>Yöneticiler</h3>' +
        '<span class="softpill">' + aktif.length + ' aktif · ' + davet.length + ' davet</span></div>' +
      '<p class="lead-p" style="margin:-2px 0 10px">İşletmeyi sakinlerle birlikte yönet. ' +
        'Kullanıcı numarasıyla davet et, rol ver; sakin kabul edince panel yetkisi açılır.</p>' +
      aktif.map(function (r) {
        return '<div class="sadrow"><b>' + esc(r.name) + '</b>' +
          '<small>' + esc(r.no) + ' · ' + esc(bizRolAdi(r.role)) + ' · ' + esc(r.at || '') + '</small>' +
          '<button class="btn btn-ghost btn-xs" data-action="biz-yetki-rol" data-no="' + r.no + '">Rolü değiştir</button>' +
          '<button class="btn btn-ghost btn-xs" data-action="biz-yetki-cikar" data-no="' + r.no + '">Çıkar</button></div>';
      }).join('') +
      (davet.length
        ? '<h4 class="sec-h" style="margin-top:12px">Bekleyen davetler</h4>' + davet.map(function (r) {
            return '<div class="sadrow"><b>' + esc(r.name) + '</b>' +
              '<small>' + esc(r.no) + ' · ' + esc(bizRolAdi(r.role)) + ' · kabul bekliyor</small>' +
              '<button class="btn btn-ghost btn-xs" data-action="biz-yetki-iptal" data-no="' + r.no + '">İptal</button></div>';
          }).join('')
        : '') +
      (isIsletme() || bizPerm('yoneticiler')
        ? '<div class="jobform"><input class="inp" data-bind="biz-davet-no" maxlength="7" placeholder="Kullanıcı numarası (ör. MH-6620)" value="' + esc(state.bizDavetNo) + '">' +
          '<div class="comp-cats">' + BIZ_YONETIM_ROLES.map(function (r) {
            return '<button class="chip sm ' + (state.bizDavetRol === r ? 'on' : '') +
              '" data-action="biz-davet-rol" data-r="' + r + '">' + esc(BIZ_ROLES[r].label) + '</button>';
          }).join('') + '</div>' +
          '<div class="jobform-a"><button class="btn btn-primary btn-sm" data-action="biz-yetki-davet">Yönetici davet et</button></div></div>' +
          '<div class="jobform" style="margin-top:14px"><h4 class="sec-h" style="margin-top:0">Yeni sakin oluştur</h4>' +
            '<p class="muted" style="margin:0 0 8px">Henüz kayıtlı olmayan bir sakin için demo hesap oluştur ve ' +
              'seçtiğin rolle yönetici olarak ata. Yalnızca ad istenir; e-posta/telefon/adres yok.</p>' +
            '<input class="inp" data-bind="yeni-sakin-ad" maxlength="40" placeholder="Sakin adı (ör. Ayşe Yılmaz)" value="' + esc(state.yeniSakinAd) + '">' +
            '<div class="comp-cats">' + BIZ_YONETIM_ROLES.map(function (r) {
              return '<button class="chip sm ' + (state.yeniSakinRol === r ? 'on' : '') +
                '" data-action="yeni-sakin-rol" data-r="' + r + '">' + esc(BIZ_ROLES[r].label) + '</button>';
            }).join('') + '</div>' +
            '<div class="jobform-a"><button class="btn btn-primary btn-sm" data-action="yeni-sakin-olustur">Yeni sakin oluştur ve ata</button></div>' +
            '<p class="comp-note">' + icon('lock', 13) + ' Demo: oluşturulan sakinin e-posta doğrulaması yoktur; ' +
              'doğrudan aktif yönetici olarak atanır. Gerçek üründe sakin kendi hesabını açar ve daveti kabul eder.</p>' +
          '</div>'
        : '') +
      '<p class="comp-note">' + icon('lock', 13) + ' Roller: Sahip tümü + yönetici yönetimi · Yönetici tüm modüller · Operasyon randevu/personel/ekip · ' +
        'Randevu sorumlusu randevu · Personel sorumlusu personel/ilan · İçerik web sayfası/paylaşım · ' +
        'Analitik rapor · Görüntüleme salt okuma.</p>' +
      '</section>';
  }

  function viewIsletme() {
    var s = bizRow();
    var promo = state.promo;
    var rvBugun = state.randevular.filter(function (a) {
      return (a.biz || 'e1') === bizId() && a.day === 'bugun' && a.durum !== 'iptal';
    });
    var rvBekleyen = rvBugun.filter(function (a) { return a.durum === 'bekliyor'; });
    var acikIs = state.isler.filter(function (x) { return x.biz === bizId() && x.durum < 3; });
    return '' +
      '<div class="page-h"><div><p class="crumb">' + esc(s.name) + ' · işletme yönetimi</p>' +
        '<h1>İşletme paneli</h1></div>' +
        '<span class="count">' + (promo.cap - promo.used) + '/' + promo.cap + ' promosyon</span></div>' +
      '<div class="rolecards">' +
        '<div class="rc-mini"><b>' + ((trustOf('b:' + s.id).badges || []).length) + ' rozet</b>' +
          '<span>' + ((trustOf('b:' + s.id).badges || []).map(function (b) {
            return (TRUST_BADGES[b] || {}).l || b;
          }).join(' · ') || 'henüz rozet yok') + '</span></div>' +
        '<div class="rc-mini"><b>Mahalle içi</b><span>' + esc(s.addr) + '</span></div>' +
        '<div class="rc-mini"><b>Modüller</b><span>' + bizMods().length + ' aktif · ₺' + bizAylik() + '/ay</span></div>' +
      '</div>' +

      (function () {
        var a = analitikFor(s.id);
        return '<section class="card anaband">' +
            '<div class="ana-band-h"><b>Bu hafta</b><span class="muted">son 7 gün · demo</span></div>' +
            '<div class="ana-band-g">' +
              '<div><b>' + a.haftaBak + '</b><span>görüntülenme</span></div>' +
              '<div><b>' + a.haftaArama + '</b><span>aramada görünme</span></div>' +
              '<div><b>' + (a.haftaRv || a.haftaIs) + '</b><span>' + (a.randevu ? 'randevu talebi' : 'iş emri') + '</span></div>' +
              '<div><b>' + a.haftaMesaj + '</b><span>mesaj</span></div>' +
            '</div>' +
            '<button class="btn btn-ghost btn-sm" data-action="goto" data-view="analitik">Analitiği aç ' + icon('arrow', 15) + '</button>' +
          '</section>';
      })() +

      '<div class="rv-panel-h" style="margin:4px 0 10px"><h3>Modüllerim</h3>' +
        '<button class="btn btn-ghost btn-sm" data-action="goto" data-view="moduller">Modül mağazası</button></div>' +
      '<div class="bizmods">' +
        bizMods().map(function (id) { return bmCard(id, rvBugun, rvBekleyen, acikIs); }).join('') +
        '<button class="card bm bm-add" data-action="goto" data-view="moduller">' +
          '<div class="bm-h"><span class="bm-e">+</span><div><b>Modül ekle</b>' +
            '<small>Her modül kendi sayfasında açılır</small></div></div>' +
          '<span class="bm-a">Mağazayı aç ' + icon('arrow', 15) + '</span>' +
        '</button>' +
      '</div>' +
      '<p class="scope-note">' + icon('layers', 13) +
        ' Modüller aylık ₺' + bizAylik() + ' · kapatınca ilgili sayfa panelden kalkar. Demo: ödeme alınmaz.</p>' +

      (bizPerm('paylasim') ? '<section class="card composer" style="margin-top:14px">' +
        '<div class="comp-top">' + av(me().display) +
          '<div><b>Promosyon yayınla</b><small>Akışta “Reklam” etiketiyle görünür · ' +
            'bugün ' + promo.used + '/' + promo.cap + '</small></div></div>' +
        '<textarea data-bind="promo-text" rows="3" placeholder="Örn. Hafta sonu mahalleliye %15 indirim…">' +
          esc(state.promoText || '') + '</textarea>' +
        '<p class="comp-note">' + icon('check', 13) +
          ' İzinli paylaşım: çalışma saati, kapanış, nöbetçi eczane ve günde 1 promosyon. ' +
          'Sakin gönderilerini kaldıramazsın.</p>' +
        '<div class="comp-f">' +
          '<span class="pb-sub">' + (promo.used >= promo.cap ? 'Bugünkü hakkın doldu' : 'Bugün 1 hakkın var') + '</span>' +
          '<button class="btn btn-primary btn-sm" data-action="promo-send"' +
            (promo.used >= promo.cap ? ' disabled' : '') + '>Promosyonu yayınla</button>' +
        '</div>' +
      '</section>' : '') +

      (bizPerm('ayarlar') ? (function () {
        var h = bizHoursOf(s);
        return '<section class="card pad">' +
          '<div class="rv-panel-h"><h3>Çalışma saatleri</h3>' +
            '<span class="softpill ' + (bizIsOpenNow(s) ? 'ok' : '') + '">' +
              (bizIsOpenNow(s) ? 'Şimdi açık' : 'Şu an kapalı') + '</span></div>' +
          '<p class="lead-p" style="margin:-2px 0 10px">Saatler işletme sayfasında, aramada ve ' +
            '“Açık olanlar” filtresinde otomatik kullanılır.</p>' +
          '<div class="hourrow">' +
            '<label class="flabel">Açılış</label><input class="inp" type="time" data-bind="bh-open" value="' + esc(h.open) + '">' +
            '<label class="flabel">Kapanış</label><input class="inp" type="time" data-bind="bh-close" value="' + esc(h.close) + '">' +
          '</div>' +
          '<div class="comp-cats">' + ['Paz', 'Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt'].map(function (d, i) {
            var kapali = (h.days || []).indexOf(i) > -1;
            return '<button class="chip sm ' + (kapali ? 'on' : '') +
              '" data-action="bh-day" data-d="' + i + '">' + d + ' kapalı</button>';
          }).join('') + '</div>' +
          '<p class="muted">Kapalı gün olarak işaretlediğin günler “kapalı” görünür. ' +
            bizOpenText(s) + '.</p>' +
        '</section>';
      })() : '') +

      (modulAktif('etkinlik') && bizPerm('icerik')
        ? '<section class="card pad">' +
            '<div class="rv-panel-h"><h3>İşletme etkinliği</h3>' +
              '<button class="btn btn-primary btn-sm" data-action="bizev-open">' +
                (state.bizEvForm.open ? 'Formu kapat' : '+ Etkinlik aç') + '</button></div>' +
            (state.bizEvForm.open
              ? '<div class="jobform">' +
                  '<input class="inp" data-bind="bizev-title" maxlength="60" placeholder="Etkinlik adı (ör. kahve tadımı)" value="' + esc(state.bizEvForm.title) + '">' +
                  '<div class="hourrow">' +
                    '<input class="inp" type="date" data-bind="bizev-date" value="' + esc(state.bizEvForm.date) + '">' +
                    '<input class="inp" type="time" data-bind="bizev-time" value="' + esc(state.bizEvForm.time) + '">' +
                  '</div>' +
                  '<input class="inp" data-bind="bizev-place" maxlength="50" placeholder="Yer" value="' + esc(state.bizEvForm.place) + '">' +
                  '<textarea data-bind="bizev-note" rows="2" maxlength="200" placeholder="Kısa açıklama">' + esc(state.bizEvForm.note) + '</textarea>' +
                  '<div class="jobform-a"><button class="btn btn-ghost btn-sm" data-action="bizev-open">Vazgeç</button>' +
                    '<button class="btn btn-primary btn-sm" data-action="bizev-send">Etkinliği yayınla</button></div>' +
                '</div>' : '') +
            '<p class="comp-note">' + icon('calendar', 13) + ' Etkinlik Etkinlikler sayfasında ve mahalle akışında görünür.</p>' +
          '</section>'
        : '') +

      (modulAktif('sadakat') && bizPerm('personel')
        ? (function () {
            var sa = sadakatOf(s.id);
            var gel = Object.keys(sa.kartlar || {});
            return '<section class="card pad">' +
              '<div class="rv-panel-h"><h3>Sadakat kartı</h3>' +
                '<span class="count">' + sa.hedef + ' damga = 1 ikram</span></div>' +
              '<p class="lead-p" style="margin:-2px 0 10px">Komşuya özel damga kartı; puan değil. ' +
                'Damga hedefe ulaşınca kart sıfırlanır ve komşu ikram kazanır.</p>' +
              (gel.length ? gel.map(function (u) {
                var c = sa.kartlar[u];
                return '<div class="sadrow"><b>' + esc(u) + '</b>' +
                    '<span class="dots">' + Array.apply(null, Array(sa.hedef)).map(function (_, i) {
                      return '<i class="' + (i < c ? 'on' : '') + '"></i>';
                    }).join('') + '</span>' +
                    '<small>' + c + '/' + sa.hedef + '</small>' +
                    '<button class="btn btn-ghost btn-xs" data-action="sadakat-damga" data-u="' + esc(u) + '">Damga ekle</button>' +
                  '</div>';
              }).join('') : '<p class="muted">Henüz kart yok.</p>') +
            '</section>';
          })()
        : '') +

      '<section class="card pad">' +
        '<div class="rv-panel-h"><h3>Gelen notlar</h3>' +
          '<span class="count">' + gbFor(s.id).filter(function (g) { return !g.read; }).length + ' yeni</span></div>' +
        '<p class="lead-p" style="margin:-2px 0 10px">Sakinlerin işletmeye özel bıraktığı notlar. ' +
          'Puan değil; yalnızca işletme görür.</p>' +
        (gbFor(s.id).length
          ? gbFor(s.id).map(function (g) {
              return '<div class="gbrow' + (g.read ? '' : ' unread') + '">' +
                  '<div><b>' + esc(g.from) + '</b> <small>' + esc(g.when) + '</small>' +
                    '<p>' + esc(g.note) + '</p>' +
                    ((g.tags || []).length ? '<div class="followchips">' + g.tags.map(function (t) {
                      return '<span class="trustchip">' + esc(t) + '</span>';
                    }).join('') + '</div>' : '') + '</div></div>';
            }).join('') + '<div class="land-cta-row"><button class="btn btn-ghost btn-sm" data-action="gb-read">Tümünü okundu işaretle</button></div>'
          : '<p class="muted">Henüz not yok. İşletme sayfandan komşular not bırakabilir.</p>') +
      '</section>' +

      (modulAktif('ekip') && bizPerm('ekip') ? (function () {
        var ekip = (state.gruplar || []).filter(function (g) { return g.bizId === s.id; })[0];
        if (ekip) {
          var vd = (ekip.vardiyalar || []).length;
          var gv = (ekip.gorevler || []).filter(function (x) { return x.durum !== 'tamam'; }).length;
          return '<section class="card pad">' +
            '<div class="rv-panel-h"><h3>Ekip grubu</h3><span class="softpill">' + (ekip.members || []).length + ' üye</span></div>' +
            '<p class="lead-p" style="margin:-2px 0 10px">Personelle iletişim <b>' + esc(ekip.name) + '</b> grubunda: ' +
              'vardiya, görev, izin/mesai ve duyurular. Müşteriye kapalı.</p>' +
            '<div class="gc-meta" style="margin-bottom:10px">' +
              '<span>' + icon('calendar', 12) + vd + ' vardiya</span>' +
              '<span>' + icon('check', 12) + gv + ' açık görev</span>' +
              '<span>' + icon('clock', 12) + ((ekip.vardiyalar || []).length ? 'Haftalık plan' : 'Plan yok') + '</span></div>' +
            '<div class="job-a"><button class="btn btn-primary btn-sm" data-action="grup-open" data-id="' + ekip.id + '">' +
              icon('users', 14) + 'Ekip grubunu aç</button>' +
              '<button class="btn btn-ghost btn-sm" data-action="tour-start" data-r="vardiya">' +
                icon('eye', 14) + 'Vardiya rehber turu</button></div>' +
          '</section>';
        }
        return '<section class="card pad"><div class="rv-panel-h"><h3>Ekip grubu</h3>' +
            '<span class="softpill">Kurulmadı</span></div>' +
          '<p class="lead-p" style="margin:-2px 0 10px">Personelle iletişim için işletme grubu kur: vardiya, görev, ' +
            'izin/mesai ve duyuru modülleri hazır gelir. Personel, daveti kabul edince gruba katılır.</p>' +
          '<button class="btn btn-primary btn-sm" data-action="biz-grup-kur">Ekip grubu kur</button></section>';
      })() : '') +

      bizYoneticilerBolumu(s) +

      (function () {
        var cert = bizCert(s);
        return '<section class="card pad">' +
          '<div class="rv-panel-h"><h3>Mahalle Dostu sertifikası</h3>' +
            (cert.ok ? '<span class="dostu">🏅 Mahalle Dostu</span>'
              : '<span class="softpill">Henüz sertifikalı değil</span>') + '</div>' +
          '<p class="lead-p" style="margin:-2px 0 10px">Kriterleri sağlayan işletmeler sertifika alır: ' +
            'kartlarda ve işletme sayfasında rozet görünür, akışta öncelik kazanır.</p>' +
          '<ul class="layers">' + cert.checks.map(function (c) {
            return '<li><span class="lk">' + icon(c[1] ? 'check' : 'x', 13) + '</span>' +
              '<div><b>' + esc(c[0]) + '</b><small>' + (c[1] ? 'sağlandı' : 'eksik') + '</small></div></li>';
          }).join('') + '</ul>' +
          (cert.ok ? '<p class="comp-note">' + icon('check', 13) +
            ' Sertifika aktif · feed’de işletme gönderilerin öncelikli gösterilir.</p>'
            : '<p class="comp-note">' + icon('lock', 13) +
              ' Eksikleri tamamlayınca sertifika otomatik verilir.</p>') +
        '</section>';
      })() +

      '<section class="card pad">' +
        '<h3>İşletme bilgileri</h3>' +
        '<ul class="priv">' +
          '<li>' + icon('check', 13) + esc(s.name) + ' · ' + esc(s.kind) + ' · ' + esc(s.addr) + '</li>' +
          '<li>' + icon('check', 13) + 'İzinli: ' + esc((s.allowed || []).join(' · ')) + '</li>' +
          '<li>' + icon('check', 13) + 'İletişim WhatsApp ve uygulama içi mesajla' +
            (isKurum() ? '' : ' (sakinler işletmeye yazabilir)') + '</li>' +
        '</ul>' +
      '</section>' +
      '<p class="scope-note">' + icon('lock', 13) +
        ' Promosyonlar günde 1 ile sınırlı; sakinlerin gönderileri bu hesaptan kaldırılamaz.</p>';
  }

  /* ------------------------------------------------------------------ */
  /* profil                                                              */
  /* ------------------------------------------------------------------ */
  function maskEmail(e) {
    var s = String(e || '');
    var at = s.indexOf('@');
    if (at < 1) return s;
    var local = s.slice(0, at), domain = s.slice(at);
    return local.slice(0, 2) + '***' + domain;
  }

  function viewProfile() {
    autoBizContext();
    var u = me();
    return '' +
      '<div class="page-h"><div><p class="crumb">Hesap</p><h1>Profil</h1></div>' +
        (bizYonetimlerim().length ? '<button class="btn btn-primary btn-sm" data-action="goto" data-view="isletmelerim">' + icon('store', 15) + 'İşletmelerim</button>' : '') +
        '</div>' +
      (function () {
        var aktif = bizYonetimlerim(), davet = bizDavetlerim();
        if (!aktif.length && !davet.length) return '';
        return '<section class="card pad"><div class="rv-panel-h"><h3>İşletmelerim</h3>' +
          '<button class="btn btn-ghost btn-xs" data-action="goto" data-view="isletmelerim">Tümünü gör</button></div>' +
          '<p class="lead-p" style="margin:-2px 0 10px">Yönettiğin işletmeler ve bekleyen yönetim davetleri. ' +
            'Yetki rolüne göre panel bölümleri açılır.</p>' +
          aktif.map(function (x) {
            return '<div class="sadrow"><b>' + x.biz.emoji + ' ' + esc(x.biz.name) + '</b>' +
              '<small>' + esc(bizRolAdi(x.rec.role)) + ' · ' + (x.rec.role === 'sahip' ? 'işletme sahibi' : 'aktif yönetici') + '</small>' +
              '<button class="btn btn-primary btn-xs" data-action="biz-yonetim-ac" data-b="' + x.bizId + '">Paneli aç</button></div>';
          }).join('') +
          davet.map(function (x) {
            return '<div class="sadrow"><b>' + x.biz.emoji + ' ' + esc(x.biz.name) + '</b>' +
              '<small>' + esc(bizRolAdi(x.rec.role)) + ' · davet · ' + esc(x.rec.by || '') + '</small>' +
              '<button class="btn btn-primary btn-xs" data-action="biz-yetki-kabul" data-b="' + x.bizId + '" data-no="' + x.rec.no + '">Kabul et</button>' +
              '<button class="btn btn-ghost btn-xs" data-action="biz-yetki-red" data-b="' + x.bizId + '" data-no="' + x.rec.no + '">Reddet</button></div>';
          }).join('') +
          '</section>';
      })() +

      '<section class="card me">' +
        '<div class="me-l">' + av(u.display, 'lg') +
          '<div><h2>' + esc(u.display) + ' ' + vbadge('sakin') + '</h2>' +
          '<p>' + esc(maskEmail(u.email)) + ' · ' + esc(state.hood.name) + ', ' + esc(state.hood.ilce) + ' · sakin hesabı</p></div></div>' +
        (u.account !== 'sakin'
          ? '<span class="pill ok">' + icon('shield', 13) + 'Onaylı</span>'
          : u.verified === false
            ? '<span class="pill warn">' + icon('ban', 13) + 'Doğrulanmamış</span>'
            : '<span class="pill ok">' + icon('shield', 13) + 'Onaylı</span>') +
      '</section>' +
      (u.account === 'sakin' && u.verified === false
        ? '<section class="card verifylock">' +
            '<span class="vl-ic">' + icon('lock', 19) + '</span>' +
            '<div><b>Hesabın henüz doğrulanmadı</b><p>Doğrulanmamış hesaplar akışa gönderi gönderemez, ' +
              'yorum yazamaz. Okuma ve işletme modülleri açık kalır.</p></div>' +
            '<button class="btn btn-primary btn-sm" data-action="verify-complete">Doğrula (demo)</button>' +
          '</section>'
        : '') +

      '<section class="card pad">' +
        '<h3>Toplanan veriler</h3>' +
        '<ul class="datums">' +
          '<li><span>E-posta</span><b>' + esc(maskEmail(u.email)) + '</b></li>' +
          '<li><span>Mahalle</span><b>' + esc(state.hood.name) + ', ' + esc(state.hood.ilce) + '</b></li>' +
        '</ul>' +
        '<div class="nope">' +
          '<div class="nope-t">' + icon('ban', 14) + 'İstemediğimiz bilgiler</div>' +
          '<p>Telefon · adres · sokak · bina · daire · konum · profil fotoğrafı · doğum tarihi</p>' +
        '</div>' +
      '</section>' +

      '<section class="card pad note-card">' + icon('eye', 16) +
        '<p><b>Profil fotoğrafı yok.</b> Herkes baş harfleriyle görünür. Bu, yüz tanıma ve ekran görüntüsüyle ' +
        'hedef gösterme riskini azaltır; mahremiyet için bilinçli tercih.</p></section>' +

      '<section class="card pad">' +
        '<h3>İkinci mahalle</h3>' +
        (state.secondHood
          ? '<div class="sadrow"><b>' + icon('map', 14) + ' ' + esc(state.secondHood.name) + '</b>' +
              '<small>' + esc(state.secondHood.ilce) + ' · sınırlı yetki (yalnızca okuma)</small>' +
              '<button class="btn btn-ghost btn-xs" data-action="second-hood-remove">Kaldır</button></div>' +
            '<p class="muted">Bu mahallede herkese açık yayınları okuyabilirsin; gönderi, yorum ve etkinlik ' +
              'katılımı kapalıdır.</p>'
          : '<p class="muted">İş, okul veya gönüllülük için başka bir mahalleye gidiyorsan ekleyebilirsin. ' +
              'İkinci mahalle yalnızca okuma yetkisi verir; yazma kapalıdır.</p>' +
            '<div class="followchips">' + neighborsFor(state.hood).map(function (n) {
              return '<button class="followbtn" data-action="second-hood" data-n="' + esc(n.name) +
                '" data-ilce="' + esc(n.ilce) + '">+ ' + esc(n.name) + '</button>';
            }).join('') + '</div>') +
      '</section>' +


      '<section class="card pad">' +
        '<h3>Kullanıcı numaran</h3>' +
        '<div class="userno"><b>' + esc(u.userNo || '—') + '</b>' +
          '<button class="btn btn-ghost btn-xs" data-action="copy-userno">Kopyala</button></div>' +
        '<p class="muted">İşletmeler personel eklerken bu numarayı kullanır; şehir dışında olsan da seni bulurlar. ' +
          'Telefon ve adres istenmez.</p>' +
      '</section>' +

      '<section class="card pad">' +
        '<h3>Kullanıcı kartım</h3>' +
        '<div class="usercard"><div class="uc-qr">' + qrSvgFor((me().userNo || '')) + '</div>' +
          '<div><p class="uc-no">' + esc(me().userNo || '—') + '</p>' +
            '<p class="muted">Grup daveti veya personel ekleme için bu numarayı ver; QR’ı okutan kişi numarayı görür. ' +
              'Uygulamada otomatik eklemez; numara davet alanına yazılır. Telefon, adres, fotoğraf paylaşılmaz.</p>' +
            '<button class="btn btn-ghost btn-sm" data-action="user-card-copy">Numarayı kopyala</button></div></div>' +
      '</section>' +

      '<section class="card pad">' +
        '<h3>Güvenilirlik rozetlerin</h3>' +
        '<div class="trustme">' + trustChips('u:' + me().display, 4) +
          (trustOf('u:' + me().display).n
            ? '<span class="muted">' + trustOf('u:' + me().display).n + ' komşu rozet verdi</span>'
            : '<span class="muted">Henüz rozet yok. Komşuların sana rozet verebilir.</span>') + '</div>' +
        '<p class="muted">Rozetler <b>doğrulama değil</b>, komşuluk güvenidir: iyi komşu, yardımsever, güvenilir, ' +
          'esnaf dostu. Doğrulanmış sakin, işletme ve kurumlar rozet verebilir. Verdiğin rozet sayısı: ' +
          (state.trustVerdik || []).length + '.</p>' +
      '</section>' +

      (function () {
        var kartlar = [];
        D.esnaf.forEach(function (b) {
          if ((state.bizModuller[b.id] || []).indexOf('sadakat') < 0) return;
          var sa = sadakatOf(b.id);
          if ((sa.kartlar || {})[me().display] !== undefined) kartlar.push({ b: b, sa: sa, c: sa.kartlar[me().display] });
        });
        var siram = [];
        D.esnaf.forEach(function (b) {
          if ((state.bizModuller[b.id] || []).indexOf('sira') < 0) return;
          var q = siraMine(b.id);
          if (q) siram.push({ b: b, q: q });
        });
        if (!kartlar.length && !siram.length) return '';
        return '<section class="card pad"><h3>Kartlarım</h3>' +
          siram.map(function (x) {
            return '<div class="sadrow"><b>' + x.b.emoji + ' ' + esc(x.b.name) + '</b>' +
              '<span class="softpill">Sıran: #' + x.q.no + ' · ' + (x.q.durum === 'cagrildi' ? 'çağrıldın' : 'bekliyor') + '</span>' +
              '<button class="btn btn-ghost btn-xs" data-action="sira-iptal" data-b="' + x.b.id + '">Bırak</button></div>';
          }).join('') +
          kartlar.map(function (x) {
            return '<div class="sadrow"><b>' + x.b.emoji + ' ' + esc(x.b.name) + '</b>' +
              '<span class="dots">' + Array.apply(null, Array(x.sa.hedef)).map(function (_, i) {
                return '<i class="' + (i < x.c ? 'on' : '') + '"></i>';
              }).join('') + '</span><small>' + x.c + '/' + x.sa.hedef + ' damga · 1 ikram</small></div>';
          }).join('') + '</section>';
      })() +

      '<section class="card pad">' +
        '<h3>Takip ettiklerim</h3>' +
        '<p class="muted">Duyuru türlerini ve işletmeleri takip et; yeni içerik geldiğinde bildirim al.</p>' +
        '<div class="followchips">' + ['kesinti', 'yol', 'hava', 'cop'].map(function (t) {
          var on = followsType(t);
          return '<button class="followbtn' + (on ? ' on' : '') + '" data-action="follow-type" data-t="' + t + '">' +
            (on ? '✓ ' : '+ ') + OFF_CATS[t].label + '</button>';
        }).join('') + '</div>' +
        '<div class="followchips">' + state.followBiz.map(function (id) {
          var b = find(D.esnaf, id) || find(D.hizmet, id);
          if (!b) return '';
          return '<button class="followbtn on" data-action="follow-biz" data-b="' + id + '">' +
            b.emoji + ' ' + esc(b.name) + ' ✕</button>';
        }).join('') + (state.followBiz.length ? '' :
          '<span class="muted">Henüz işletme takip etmiyorsun · İşletmeler sayfasındaki “Takip et” düğmesi.</span>') +
        '</div>' +
      '</section>' +

      '<section class="card pad">' +
        '<h3>Bildirim tercihleri</h3>' +
        '<div class="comp-cats">' + [
          ['aninda', 'Anında'], ['gunluk', 'Günlük özet'], ['sessiz', 'Sessize al']
        ].map(function (m) {
          return '<button class="chip sm ' + (state.notifPref === m[0] ? 'on' : '') +
            '" data-action="notif-pref" data-m="' + m[0] + '">' + m[1] + '</button>';
        }).join('') + '</div>' +
        '<p class="muted">' + (state.notifPref === 'sessiz'
          ? 'Bildirimler kapalı: yeni bildirim eklenmez, mevcutlar listede kalır.'
          : state.notifPref === 'gunluk'
            ? 'Günlük özet: bildirimler günde bir kez toplanır (demo: bu listede birikir).'
            : 'Anında: randevu, mesaj ve kurum duyuruları anında listelenir.') +
          ' SMS ve anlık push yok; e-posta tercihi gerçek üründe eklenir.</p>' +
      '</section>' +

      '<section class="card pad">' +
        '<h3>Doğrulama</h3>' +
        '<ul class="layers">' +
          '<li><span class="lk">' + icon('check', 13) + '</span><div><b>E-posta doğrulandı</b>' +
            '<small>' + esc(maskEmail(u.email)) + ' · 6 haneli kod</small></div></li>' +
          '<li><span class="lk">' + icon('check', 13) + '</span><div><b>Mahalle</b>' +
            '<small>' + esc(state.hood.name) + ', ' + esc(state.hood.ilce) + ' · beyan + davet linki</small></div></li>' +
          '<li><span class="lk">' + icon('check', 13) + '</span><div><b>Adres düzeyi</b>' +
            '<small>Yalnızca mahalle · sokak, bina, daire yok</small></div></li>' +
        '</ul>' +
      '</section>' +

      '<section class="card pad">' +
        '<h3>Yasal</h3>' +
        '<div class="legal-links">' +
          '<button class="linkbtn" data-action="goto" data-view="kvkk">KVKK aydınlatma</button>' +
          '<button class="linkbtn" data-action="goto" data-view="gizlilik">Gizlilik politikası</button>' +
          '<button class="linkbtn" data-action="goto" data-view="kullanim">Kullanım koşulları</button>' +
        '</div>' +
        '<p class="muted">Metinler taslaktır; yayına almadan önce hukuk incelemesi gerekir.</p>' +
      '</section>' +

      '<section class="card pad">' +
        '<h3>Mahremiyet</h3>' +
        toggleRow('emailDigest', 'Haftalık e-posta özeti', 'Yeni gönderiler tek e-postada toplanır. Uygulama içi bildirim yok.', state.settings.emailDigest) +
        toggleRow('allowShare', 'Gönderilerim paylaşılabilsin', 'Kapalıyken ekran görüntüsü paylaşımı bildirilir.', state.settings.allowShare) +
      '</section>' +

      '<section class="card pad">' +
        '<h3>Demo görünümü</h3>' +
      '<p class="muted">Aynı mahalleyi rol bazlı sakin hesaplarıyla gör. İşletme paneli ayrı hesap değil; ' +
        'kurucu/yönetici sakin hesabının içinde açılır.</p>' +
        '<div class="demo-btns">' +
      [['sakin', 'Sakin · Merve'], ['sakin3', 'Sakin · Derya'], ['sahip', 'Sahip · Hasan Usta'],
      ['randevu', 'Randevu · Barış'], ['personel', 'Personel · Ece'], ['site', 'Site yöneticisi'],
      ['veli', 'Veli · Zeynep'], ['ogretmen', 'Öğretmen · Elif'], ['kurum', 'Kurum · Belediye']].map(function (r) {
        return '<button class="btn btn-ghost btn-sm' + (state.demoRole === r[0] ? ' sel' : '') +
          '" data-action="demo-role" data-r="' + r[0] + '">' + r[1] + '</button>';
        }).join('') +
        '</div>' +
      '</section>' +

      '<section class="card pad">' +
        '<h3>Verilerin</h3>' +
        '<p class="muted">Verilerini indirebilir veya tamamen silebilirsin. Şu an tüm veri bu cihazda ' +
          'tutuluyor; sunucu yok, başka cihazda kopyası yok.</p>' +
        '<div class="demo-btns">' +
          '<button class="btn btn-ghost btn-sm" data-action="data-export">Verilerimi indir (JSON)</button>' +
          (state.confirmDelete
            ? '<button class="btn btn-primary btn-sm" data-action="data-delete-yes">Eminim, hepsini sil</button>' +
              '<button class="btn btn-ghost btn-sm" data-action="confirm-cancel">Vazgeç</button>'
            : '<button class="btn btn-ghost btn-sm" data-action="data-delete">Verilerimi sil</button>') +
        '</div>' +
      '</section>' +

      '<section class="card pad">' +
        '<h3>Diğer sayfalar</h3>' +
        '<div class="demo-btns">' +
          '<button class="btn btn-ghost btn-sm" data-action="goto" data-view="esnaf">Kurumlar</button>' +
          '<button class="btn btn-ghost btn-sm" data-action="goto" data-view="hood">Mahalle</button>' +
          '<button class="btn btn-ghost btn-sm" data-action="goto" data-view="isletmeler">İşletmeler</button>' +
          '<button class="btn btn-ghost btn-sm" data-action="goto" data-view="taksi">Taksi durakları</button>' +
          '<button class="btn btn-ghost btn-sm" data-action="goto" data-view="admin">' + icon('lock', 14) + 'Yönetici paneli</button>' +
        '</div>' +
      '</section>' +

      '<section class="card pad">' +
        '<h3>Demo</h3>' +
        '<div class="demo-btns">' +
          '<button class="btn btn-ghost btn-sm" data-action="join">Kayıt akışını gör</button>' +
          '<button class="btn btn-ghost btn-sm" data-action="reset">Demoyu sıfırla</button>' +
        '</div>' +
      '</section>';
  }

  /* ------------------------------------------------------------------ */
  /* render                                                              */
  /* ------------------------------------------------------------------ */
  function markAria() {
    var nodes = document.querySelectorAll('.nav button, .tabbar button');
    Array.prototype.forEach.call(nodes, function (b) {
      if (b.classList.contains('on')) b.setAttribute('aria-current', 'page');
      else b.removeAttribute('aria-current');
    });
  }

  function render() {
    if ((state.view !== 'welcome' && state.view !== 'join' && state.view !== 'admin') && !state.user) state.view = 'welcome';
    var app = document.getElementById('app');
    if (state.view === 'site') app.innerHTML = viewSitePage();
    else if (state.view === 'welcome') app.innerHTML = viewWelcome();
    else if (state.view === 'join') app.innerHTML = viewJoin();
    else if (state.view === 'admin' && !state.user) app.innerHTML = '<div class="land">' + adminStandalone() + '</div>';
    else app.innerHTML = shell(state.view);
    markAria();
    applyTour();
  }

  function adminStandalone() {
    return '<header class="top">' + brand() +
        '<div class="top-r"><button class="btn btn-ghost btn-sm" data-action="goto" data-view="feed">' +
          icon('arrow', 15) + 'Siteye dön</button></div></header>' +
      '<div class="admin-standalone">' + viewAdmin() + '</div>';
  }

  function go(view) {
    state.view = view;
    state.composer.open = false;
    state.sheet = null;
    render();
    window.scrollTo({ top: 0, behavior: 'auto' });
  }

  /* ------------------------------------------------------------------ */
  /* eylemler                                                            */
  /* ------------------------------------------------------------------ */
  function demoLogin() {
    state.user = clone(DEMO_ACCOUNTS.sakin);
  state.yonetimBiz = null;
    state.demoRole = 'sakin';
    state.view = 'feed';
    save();
    render();
  }

  var ACTIONS = {
    'home': function () { state.view = 'welcome'; render(); },
    'demo': demoLogin,
    'demo-biz': function (el) { demoAs('isletme:' + el.dataset.id); },
    'nav-toggle': function (el) {
      var k = el.dataset.k;
      state.navClosed[k] = !state.navClosed[k];
      save(); render();
    },
    'demo-role': function (el) { demoAs(el.dataset.r); },
    'off-cat': function (el) { state.offForm.cat = el.dataset.c; render(); },
    'off-level': function (el) { state.offForm.level = el.dataset.l; render(); },
    'off-valid': function (el) { state.offForm.valid = el.dataset.v; render(); },
    'off-arsiv': function () { state.offArsiv = !state.offArsiv; render(); },
    'follow-type': function (el) {
      var t = el.dataset.t;
      var i = state.followTypes.indexOf(t);
      if (i > -1) state.followTypes.splice(i, 1); else state.followTypes.push(t);
      save(); render();
      toast(i > -1 ? 'Takibi bıraktın: ' + OFF_CATS[t].label : 'Takip ediyorsun: ' + OFF_CATS[t].label);
    },
    'follow-biz': function (el) {
      var id = el.dataset.b;
      var i = state.followBiz.indexOf(id);
      if (i > -1) state.followBiz.splice(i, 1); else state.followBiz.push(id);
      save(); render();
      var b = find(D.esnaf, id) || find(D.hizmet, id);
      toast(i > -1 ? (b ? b.name : 'İşletme') + ' takibi bırakıldı' : (b ? b.name : 'İşletme') + ' takip ediliyor');
    },
    'notif-pref': function (el) {
      state.notifPref = el.dataset.m;
      save(); render();
      toast(state.notifPref === 'aninda' ? 'Bildirimler anında gelecek.'
        : state.notifPref === 'gunluk' ? 'Bildirimler günlük özete alındı.'
          : 'Bildirimler sessize alındı.');
    },
    'notif-demo': function () {
      var t = (state.followTypes[0] || 'kesinti');
      notifAdd('sakin', 'duyuru', 'Takip ettiğin türde yeni duyuru: ' + OFF_CATS[t].label + ' · Moda Caddesi', 'resmi');
      save(); render();
      toast('Örnek bildirim eklendi.');
    },
    'feed-arsiv': function () { state.feedArsiv = !state.feedArsiv; render(); },
    'trust-open': function (el) {
      state.trustOpen = { key: el.dataset.k, name: el.dataset.n || '', badge: 'iyi-komsu' };
      render();
    },
    'trust-close': function () { state.trustOpen = null; render(); },
    'trust-badge': function (el) {
      if (!state.trustOpen) return;
      state.trustOpen.badge = el.dataset.b; render();
    },
    'ilan-form': function () {
      state.ilanForm.open = !state.ilanForm.open;
      render();
    },
    'ilan-type': function (el) {
      state.ilanForm.type = el.dataset.t; render();
    },
    'ilan-send': function () {
      if (!bizAction('ilanlar')) return;
      if (!bizMode()) return;
      if (!modulAktif('ekip')) { toast('Personel yönetimi modülü gerekli.'); return; }
      var f = state.ilanForm;
      if (!f.title.trim()) { toast('Pozisyon adı yaz.'); return; }
      if (!f.hours.trim()) { toast('Çalışma saatlerini yaz.'); return; }
      if (/seçim|parti|aday|oy ver|iktidar|muhalefet/i.test(f.title + ' ' + f.note)) {
        toast('Siyasi içerik paylaşılamaz.'); return;
      }
      var b = bizRow();
      var d = new Date(Date.now() + 30 * 86400000);
      state.isIlanlari.unshift({
        id: 'j' + Date.now(), bizId: b.id, bizName: b.name, kind: b.kind, emoji: b.emoji,
        title: f.title.trim().slice(0, 60), type: f.type, hours: f.hours.trim().slice(0, 50),
        since: 'şimdi', validUntil: d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2),
        status: 'açık', basvuru: 0, note: f.note.trim().slice(0, 240)
      });
      state.ilanForm = { open: false, title: '', type: 'Tam zamanlı', hours: '', note: '' };
      audit('ilan-ver', b.id);
      save(); render();
      toast('İş ilanı yayınlandı · mahalle sakinleri görebilir.');
    },
    'ilan-status': function (el) {
      if (!bizAction('ilanlar')) return;
      var j = state.isIlanlari.filter(function (x) { return x.id === el.dataset.id; })[0];
      if (!j || j.bizId !== bizId()) return;
      j.status = j.status === 'açık' ? 'kapalı' : 'açık';
      save(); render();
      toast(j.status === 'açık' ? 'İlan yeniden açıldı.' : 'İlan kapatıldı; yeni başvuru alınmaz.');
    },
    'ilan-basvur': function (el) {
      if (!canWrite()) { toast('Yazmak için mahalle doğrulaması gerekir. Önce doğrulamayı tamamla.'); return; }
      var j = state.isIlanlari.filter(function (x) { return x.id === el.dataset.id; })[0];
      if (!j || j.status !== 'açık') { toast('Bu ilan kapalı.'); return; }
      if (state.ilanBasvuru.indexOf(j.id) > -1) { toast('Bu ilana zaten başvurdun.'); return; }
      var t = state.threadler.filter(function (x) { return x.with === j.bizName && x.type === 'isletme'; })[0];
      if (!t) {
        t = { id: 't' + Date.now(), with: j.bizName, type: 'isletme', emoji: j.emoji, unread: 0, messages: [] };
        state.threadler.unshift(t);
      }
      t.messages.push({ from: 'me', at: 'şimdi',
        text: 'Merhaba, “' + j.title + '” ilanınız için başvurmak istiyorum. Mahalle: ' + state.hood.name + '.' });
      state.ilanBasvuru.push(j.id);
      j.basvuru += 1;
      notifAdd('isletme', 'mesaj', me().display + ' iş ilanına başvurdu: ' + j.title, 'isletme');
      audit('ilan-basvuru', j.id);
      save(); render();
      toast('Başvurun işletmeye iletildi · Mesajlar’dan görüşmeyi sürdürebilirsin.');
    },
    'ilan-filter': function (el) { state.ilanFilter = el.dataset.t; render(); },
    'sira-al': function (el) {
      var id = el.dataset.b;
      var q = siraOf(id);
      if (siraMine(id)) { toast('Bu işletmede zaten sıradasın.'); return; }
      var b = find(D.esnaf, id) || find(D.hizmet, id);
      var d = new Date();
      var at = ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2);
      var no = q.next || 1;
      q.next = no + 1;
      q.list.push({ no: no, user: me().display, at: at, durum: 'bekliyor' });
      notifAdd('isletme', 'rapor', me().display + ' sıra aldı: #' + no, 'sira');
      save(); render();
      toast((b ? b.name + ' · ' : '') + 'Sıra numaran: #' + no + ' · önünde ' + (q.list.length - 1) + ' kişi.');
    },
    'sira-iptal': function (el) {
      var q = siraOf(el.dataset.b);
      q.list = q.list.filter(function (x) { return x.user !== me().display; });
      save(); render(); toast('Sıradan ayrıldın.');
    },
    'sira-cagir': function () {
      if (!bizAction('sira')) return;
      var q = siraOf(bizId());
      var nx = q.list.filter(function (x) { return x.durum === 'bekliyor'; })[0];
      if (!nx) { toast('Sırada bekleyen yok.'); return; }
      nx.durum = 'cagrildi';
      notifAdd('sakin', 'rapor', 'Sıran geldi: #' + nx.no + ' · ' + bizRow().name, 'isletmeler');
      save(); render(); toast('#' + nx.no + ' çağrıldı · ' + nx.user + ' bildirimi aldı.');
    },
    'sira-bitir': function (el) {
      if (!bizAction('sira')) return;
      var q = siraOf(bizId());
      q.list = q.list.filter(function (x) { return String(x.no) !== String(el.dataset.no); });
      save(); render(); toast('Sıra kapatıldı.');
    },
    'bh-day': function (el) {
      var day = parseInt(el.dataset.d, 10);
      var cur = bizHoursOf(bizRow());
      if (!state.bizHours[bizId()]) state.bizHours[bizId()] = {};
      var days = (cur.days || []).slice();
      var i = days.indexOf(day);
      if (i > -1) days.splice(i, 1); else days.push(day);
      state.bizHours[bizId()].days = days;
      save(); render();
    },
    'bizev-open': function () {
      if (!bizAction('icerik')) return;
      state.bizEvForm.open = !state.bizEvForm.open; render();
    },
    'bizev-send': function () {
      if (!bizAction('icerik')) return;
      var f = state.bizEvForm;
      if (!f.title.trim()) { toast('Etkinliğe başlık yaz.'); return; }
      if (!f.date || !f.time) { toast('Tarih ve saat seç.'); return; }
      if (!f.place.trim()) { toast('Yer yaz.'); return; }
      if (/seçim|parti|aday|oy ver|iktidar|muhalefet/i.test(f.title + ' ' + f.note)) {
        toast('Siyasi içerik paylaşılamaz.'); return;
      }
      var b = bizRow();
      state.events.unshift({
        id: 'e' + Date.now(), area: 'mahalle', title: f.title.trim().slice(0, 70),
        date: f.date, time: f.time, place: f.place.trim().slice(0, 60), note: f.note.trim().slice(0, 280),
        age: 'Herkes', host: b.name, hostType: 'isletme', joined: 0, cap: null, mine: false,
        ilce: state.hood.ilce, il: state.hood.il
      });
      state.posts.unshift({
        id: 'p' + Date.now(), cat: 'etkinlik', scope: 'mahalle',
        author: b.name, account: 'İşletme', time: 'şimdi',
        likes: 0, helps: 0, liked: false, helped: false,
        text: f.title + (f.note ? ' — ' + f.note : ''),
        event: { when: evWhen({ date: f.date, time: f.time }), place: f.place }, comments: []
      });
      state.bizEvForm = { open: false, title: '', date: '', time: '', place: '', note: '' };
      save(); render(); toast('Etkinlik yayınlandı · mahalle akışında ve Etkinlikler’de görünüyor.');
    },
    'talep-form': function () { state.talepForm.open = !state.talepForm.open; render(); },
    'talep-cat': function (el) { state.talepForm.cat = el.dataset.c; render(); },
    'talep-send': function () {
      if (!canWrite()) { toast('Yazmak için mahalle doğrulaması gerekir. Önce doğrulamayı tamamla.'); return; }
      var f = state.talepForm;
      if (!f.title.trim()) { toast('Talebe başlık yaz.'); return; }
      state.talepler.unshift({
        id: 'tl' + Date.now(), user: me().display, title: f.title.trim().slice(0, 70),
        cat: f.cat, note: f.note.trim().slice(0, 240), when: 'şimdi',
        durum: 'acik', teklifler: []
      });
      state.talepForm = { open: false, title: '', cat: 'Tesisat', note: '' };
      save(); render(); toast('Talebin yayınlandı · mahalle işletmeleri teklif verebilir.');
    },
    'talep-kapat': function (el) {
      var t = (state.talepler || []).filter(function (x) { return x.id === el.dataset.id; })[0];
      if (!t || t.user !== me().display) return;
      t.durum = 'kapali';
      save(); render(); toast('Talep kapatıldı.');
    },
    'teklif-ver': function (el) {
      var t = (state.talepler || []).filter(function (x) { return x.id === el.dataset.id; })[0];
      if (!t || !bizMode()) return;
      t.teklifler = t.teklifler || [];
      if (t.teklifler.some(function (x) { return x.bizId === bizId(); })) { toast('Bu talebe zaten teklif verdin.'); return; }
      var b = bizRow();
      t.teklifler.push({ bizId: b.id, bizName: b.name, at: 'şimdi' });
      var th = state.threadler.filter(function (x) { return x.with === t.user && x.type === 'sakin'; })[0];
      if (!th) {
        th = { id: 't' + Date.now(), with: t.user, type: 'sakin', emoji: '👤', unread: 0, messages: [] };
        state.threadler.unshift(th);
      }
      th.messages.push({ from: 'me', at: 'şimdi',
        text: 'Merhaba, “' + t.title + '” talebinize teklif vermek istiyorum. ' + b.name + ' olarak ' +
          'detayları konuşabiliriz.' });
      notifAdd('sakin', 'mesaj', b.name + ' talebine teklif verdi: ' + t.title, 'talepler');
      save(); render(); toast('Teklif verildi · komşuyla mesajlaşma açıldı.');
    },
    'gb-open': function (el) {
      state.gbForm = { open: true, bizId: el.dataset.b, note: '', tags: [] };
      render();
    },
    'gb-close': function () { state.gbForm = { open: false, bizId: null, note: '', tags: [] }; render(); },
    'gb-tag': function (el) {
      var tags = state.gbForm.tags || [];
      var i = tags.indexOf(el.dataset.t);
      if (i > -1) tags.splice(i, 1); else tags.push(el.dataset.t);
      state.gbForm.tags = tags; render();
    },
    'gb-send': function () {
      if (!canWrite()) { toast('Yazmak için mahalle doğrulaması gerekir. Önce doğrulamayı tamamla.'); return; }
      var f = state.gbForm;
      if (!f.bizId) return;
      if (!f.note.trim() && !(f.tags || []).length) { toast('Bir not veya etiket seç.'); return; }
      state.geribildirim.unshift({
        id: 'gb' + Date.now(), bizId: f.bizId, from: me().display,
        tags: (f.tags || []).slice(), note: f.note.trim().slice(0, 240), when: 'şimdi', read: false
      });
      notifAdd('isletme', 'rapor', me().display + ' işletmeye özel not bıraktı', 'isletme');
      state.gbForm = { open: false, bizId: null, note: '', tags: [] };
      save(); render(); toast('Notun işletmeye iletildi · yalnızca işletme görür.');
    },
    'gb-read': function () {
      gbFor(bizId()).forEach(function (g) { g.read = true; });
      save(); render(); toast('Notlar okundu olarak işaretlendi.');
    },
    'sadakat-damga': function (el) {
      if (!bizAction('personel')) return;
      var sa = sadakatOf(bizId());
      var u = el.dataset.u;
      sa.kartlar[u] = (sa.kartlar[u] || 0) + 1;
      if (sa.kartlar[u] >= sa.hedef) {
        sa.kartlar[u] = 0;
        notifAdd('sakin', 'rapor', bizRow().name + ' · ' + sa.hedef + ' damga doldu, ikram kazandın!', 'profile');
        toast(u + ' ikram kazandı · kart sıfırlandı. Bildirim gönderildi.');
      } else {
        toast(u + ' · ' + sa.kartlar[u] + '/' + sa.hedef + ' damga.');
      }
      save(); render();
    },
    'share-copy': function () {
      var url = bizPublicUrl(bizRow());
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(url); toast('Link kopyalandı: ' + url);
      } else toast(url);
    },
    'share-print': function () { window.print(); },
    'rv-remind': function () {
      if (!bizAction('randevu')) return;
      var list = state.randevular.filter(function (a) {
        return (a.biz || 'e1') === bizId() && a.day === 'yarin' && a.durum === 'onayli' && !a.hatirlatildi;
      });
      if (!list.length) { toast('Yarın için onaylı, hatırlatılmamış randevu yok.'); return; }
      list.forEach(function (a) {
        a.hatirlatildi = true;
        notifAdd('sakin', 'randevu', 'Yarın ' + a.time + ' randevun var · ' + bizRow().name, 'randevular');
      });
      save(); render();
      toast(list.length + ' randevu için hatırlatma gönderildi.');
    },
    'rv-noShow': function (el) {
      var a = state.randevular.filter(function (x) { return x.id === el.dataset.id; })[0];
      if (!a) return;
      a.durum = 'gelmedi';
      state.noShow[bizId()] = (state.noShow[bizId()] || 0) + 1;
      notifAdd('sakin', 'randevu', 'Randevuna gelinmedi olarak işaretlendi · ' + bizRow().name, 'randevular');
      save(); render();
      toast('Gelmedi olarak işaretlendi · slot açıldı. (Özel sayaç: ' + state.noShow[bizId()] + ')');
    },
    'second-hood': function (el) {
      state.secondHood = { name: el.dataset.n, ilce: el.dataset.ilce || '' };
      state.scope = 'ikinci';
      save(); render(); window.scrollTo(0, 0);
      toast(el.dataset.n + ' ikinci mahalle olarak eklendi · yalnızca okuma yetkisi.');
    },
    'second-hood-remove': function () {
      state.secondHood = null;
      if (state.scope === 'ikinci') state.scope = 'mahalle';
      save(); render(); toast('İkinci mahalle kaldırıldı.');
    },
    'grup-create-open': function () {
      state.grupForm.open = !state.grupForm.open; render();
    },
    'grup-type': function (el) { state.grupForm.type = el.dataset.t; render(); },
    'grup-create': function () {
      if (!canWrite()) { toast('Yazmak için mahalle doğrulaması gerekir. Önce doğrulamayı tamamla.'); return; }
      var f = state.grupForm;
      if (!f.name.trim()) { toast('Grup adı yaz.'); return; }
      var g = {
        id: 'gr' + Date.now(), name: f.name.trim().slice(0, 60), type: f.type,
        desc: (f.desc || '').trim().slice(0, 200) || 'Özel grup', kurucu: me().display, createdAt: 'şimdi',
        kod: grupKodGen(f.name), mods: grupSablon(f.type).mods.slice(),
        bizId: bizMode() ? bizId() : undefined,
        members: [{ no: uyeKimlik() || 'MH-0000', name: me().display, role: 'kurucu', joined: 'şimdi',
          bizId: bizMode() ? bizId() : undefined }],
        invites: [], kasa: [], aidat: [], anketler: [], sikayetler: [], arizalar: [],
        toplantilar: [], rezervasyonlar: [], fotos: []
      };
      state.gruplar.unshift(g);
      state.grupForm = { open: false, name: '', type: 'Site Yönetimi', desc: '' };
      state.grupId = g.id; state.view = 'grup'; state.grupTab = 'ozet';
      audit('grup-kur', g.id);
      save(); render();
      toast('Grup kuruldu · davet kodu: ' + g.kod + ' · üyeleri kod veya kullanıcı numarasıyla ekleyebilirsin.');
    },
    'grup-open': function (el) {
      state.grupId = el.dataset.id; state.view = 'grup'; state.grupTab = 'ozet';
      save(); render(); window.scrollTo(0, 0);
    },
    'grups-back': function () { state.view = 'gruplar'; save(); render(); },
    'grup-tab': function (el) { state.grupTab = el.dataset.t; save(); render(); },
    'grup-invite': function () {
      var g = grupById(state.grupId);
      if (!g || !isGrupAdmin(g)) return;
      var no = String(state.grupF.invite || '').trim().toUpperCase();
      if (!/^MH-[0-9]{4}$/.test(no)) { toast('Üye numarası MH-1234 biçiminde.'); return; }
      if ((g.members || []).some(function (m) { return m.no === no; })) { toast('Bu kişi zaten üye.'); return; }
      if ((g.invites || []).some(function (i2) { return i2.no === no; })) { toast('Bu kişi zaten davetli.'); return; }
      var u = userByNo(no);
      if (!u) { toast('Bu numarayla kullanıcı bulunamadı.'); return; }
      g.invites = g.invites || [];
      g.invites.push({ no: no, name: u.name, at: 'şimdi' });
      state.grupF.invite = '';
      notifAdd('sakin', 'grup', me().display + ' seni “' + g.name + '” grubuna davet etti. Kabul edene kadar üye olmazsın.', 'gruplar');
      save(); render();
      toast((u.name || no) + ' davet edildi · kabul edince üye olur.');
    },
    'grup-davet-iptal': function (el) {
      var g = grupById(state.grupId);
      if (!g || !isGrupAdmin(g)) return;
      g.invites = (g.invites || []).filter(function (i2) { return i2.no !== el.dataset.no; });
      save(); render(); toast('Davet iptal edildi.');
    },
    'grup-invite-kabul': function (el) {
      var g = grupById(el.dataset.id);
      var iv = ((g && g.invites) || []).filter(function (i2) { return i2.no === me().userNo; })[0];
      if (!g || !iv) return;
      g.invites = g.invites.filter(function (i2) { return i2.no !== me().userNo; });
      g.members.push({ no: me().userNo, name: me().display, role: 'üye', joined: 'şimdi' });
      state.grupId = g.id; state.view = 'grup'; state.grupTab = 'ozet';
      save(); render(); toast(g.name + ' grubuna katıldın.');
    },
    'grup-invite-red': function (el) {
      var g = grupById(el.dataset.id);
      if (!g) return;
      g.invites = (g.invites || []).filter(function (i2) { return i2.no !== me().userNo; });
      save(); render(); toast('Davet reddedildi.');
    },
    'grup-uye-rol': function (el) {
      var g = grupById(state.grupId);
      if (!g || !isGrupAdmin(g)) return;
      var m = (g.members || []).filter(function (x) { return x.no === el.dataset.no; })[0];
      if (!m || m.role === 'kurucu') return;
      m.role = m.role === 'sayman' ? 'üye' : 'sayman';
      save(); render(); toast(m.name + ' · rol: ' + m.role);
    },
    'grup-kurucu': function (el) {
      var g = grupById(state.grupId);
      if (!g || !isGrupKurucu(g)) return;
      var m = (g.members || []).filter(function (x) { return x.no === el.dataset.no; })[0];
      if (!m || m.role === 'kurucu') return;
      var ben = grupMembership(g);
      if (!ben) return;
      ben.role = 'üye';
      m.role = 'kurucu';
      save(); render();
      toast('Kurucu devredildi: ' + m.name + ' · artık gruptan ayrılabilirsin.');
    },
    'grup-ogrenci': function (el) {
      var g = grupById(state.grupId);
      if (!g || !isGrupAdmin(g)) return;
      var m = (g.members || []).filter(function (x) { return x.no === el.dataset.no; })[0];
      if (!m) return;
      m.ogrenci = ((m.ogrenci || 0) + 1) % 4;
      save(); render();
      toast(m.name + ' · öğrenci sayısı: ' + (m.ogrenci || 0));
    },
    'grup-uye-cikar': function (el) {
      var g = grupById(state.grupId);
      if (!g || !isGrupAdmin(g)) return;
      var m = (g.members || []).filter(function (x) { return x.no === el.dataset.no; })[0];
      if (!m) return;
      if (m.role === 'kurucu') { toast('Kurucu çıkarılamaz.'); return; }
      if (m.no === me().userNo) { toast('Kendini çıkaramazsın; “Gruptan ayrıl” kullan.'); return; }
      g.members = (g.members || []).filter(function (x) { return x.no !== el.dataset.no; });
      save(); render(); toast('Üye çıkarıldı.');
    },
    'grup-leave': function () {
      var g = grupById(state.grupId);
      if (!g || isGrupKurucu(g)) { toast('Kurucu gruptan ayrılamaz.'); return; }
      g.members = (g.members || []).filter(function (m) { return m.no !== me().userNo; });
      state.view = 'gruplar'; state.grupId = null;
      save(); render(); toast('Gruptan ayrıldın.');
    },
    'kasa-add': function () {
      var g = grupById(state.grupId); var f = state.grupF;
      if (!g || !isGrupAdmin(g)) return;
      if (!(f.kasaBaslik || '').trim() || !(Number(f.kasaTutar) > 0)) { toast('Açıklama ve tutar gerekli.'); return; }
      g.kasa = g.kasa || [];
      g.kasa.push({ id: 'k' + Date.now(), tip: f.kasaTip, kat: f.kasaKat || 'Diğer',
        baslik: f.kasaBaslik.trim().slice(0, 60), tutar: Number(f.kasaTutar), tarih: 'bugün', by: me().display });
      state.grupF.kasaBaslik = ''; state.grupF.kasaTutar = '';
      save(); render(); toast('Kasa kaydı eklendi.');
    },
    'aidat-toggle': function (el) {
      var g = grupById(state.grupId);
      if (!g || !isGrupAdmin(g)) return;
      var a = (g.aidat || []).filter(function (x) { return x.no === el.dataset.no; })[0];
      if (!a) return;
      a.durum = a.durum === 'odendi' ? 'bekliyor' : 'odendi';
      save(); render(); toast(a.name + ' · ' + (a.durum === 'odendi' ? 'ödendi' : 'bekliyor'));
    },
    'anket-add': function () {
      var g = grupById(state.grupId); var f = state.grupF;
      if (!g || !isGrupAdmin(g)) return;
      if (!(f.anketSoru || '').trim()) { toast('Anket sorusu yaz.'); return; }
      var sec = (f.anketSec || '').split(',').map(function (x) { return x.trim(); }).filter(Boolean);
      if (sec.length < 2) { toast('En az 2 seçenek gerekli (virgülle ayır).'); return; }
      g.anketler = g.anketler || [];
      g.anketler.unshift({ id: 'an' + Date.now(), soru: f.anketSoru.trim().slice(0, 90), secenekler: sec.slice(0, 6),
        oylar: sec.map(function () { return 0; }), oyVeren: {}, bitis: f.anketBitis || '2026-12-31', adminOnly: false });
      state.grupF.anketSoru = ''; state.grupF.anketSec = ''; state.grupF.anketBitis = '';
      save(); render(); toast('Anket oluşturuldu.');
    },
    'anket-oy': function (el) {
      var g = grupById(state.grupId);
      var a = g && (g.anketler || []).filter(function (x) { return x.id === el.dataset.id; })[0];
      if (!a) return;
      if ((a.oyVeren || {})[me().userNo] !== undefined) { toast('Zaten oy verdin.'); return; }
      var i = parseInt(el.dataset.i, 10);
      a.oyVeren = a.oyVeren || {};
      a.oyVeren[me().userNo] = i;
      a.oylar[i] = (a.oylar[i] || 0) + 1;
      save(); render(); toast('Oyun kaydedildi.');
    },
    'sikayet-add': function () {
      if (!canWrite()) { toast('Yazmak için mahalle doğrulaması gerekir. Önce doğrulamayı tamamla.'); return; }
      var g = grupById(state.grupId); var f = state.grupF;
      if (!g) return;
      if (!(f.sikayetBaslik || '').trim()) { toast('Başlık yaz.'); return; }
      g.sikayetler = g.sikayetler || [];
      g.sikayetler.unshift({ id: 'sk' + Date.now(), from: me().display, whoNo: me().userNo,
        baslik: f.sikayetBaslik.trim().slice(0, 70), aciklama: (f.sikayetText || '').trim().slice(0, 240),
        durum: 'acik', when: 'şimdi', cevap: '' });
      state.grupF.sikayetBaslik = ''; state.grupF.sikayetText = '';
      save(); render(); toast('Öneri/şikayet gruba iletildi.');
    },
    'sikayet-durum': function (el) {
      var g = grupById(state.grupId);
      if (!g || !isGrupAdmin(g)) return;
      var x = (g.sikayetler || []).filter(function (i2) { return i2.id === el.dataset.id; })[0];
      if (!x) return;
      x.durum = x.durum === 'acik' ? 'islemde' : x.durum === 'islemde' ? 'cozuldu' : 'acik';
      save(); render(); toast('Durum: ' + (x.durum === 'cozuldu' ? 'çözüldü' : x.durum === 'islemde' ? 'işlemde' : 'açık'));
    },
    'ariza-add': function () {
      if (!canWrite()) { toast('Yazmak için mahalle doğrulaması gerekir. Önce doğrulamayı tamamla.'); return; }
      var g = grupById(state.grupId); var f = state.grupF;
      if (!g) return;
      if (!(f.arizaBaslik || '').trim()) { toast('Arıza başlığı yaz.'); return; }
      g.arizalar = g.arizalar || [];
      g.arizalar.unshift({ id: 'ar' + Date.now(), baslik: f.arizaBaslik.trim().slice(0, 70),
        kategori: f.arizaKat || 'Diğer', yer: f.arizaYer || 'Ortak alan', durum: 'acik',
        sorumlu: isGrupAdmin(g) ? me().display : ((g.members || [])[0] || {}).name || '—', when: 'şimdi' });
      state.grupF.arizaBaslik = ''; state.grupF.arizaYer = '';
      save(); render(); toast('Arıza kaydı açıldı.');
    },
    'ariza-durum': function (el) {
      var g = grupById(state.grupId);
      if (!g || !isGrupAdmin(g)) return;
      var x = (g.arizalar || []).filter(function (i2) { return i2.id === el.dataset.id; })[0];
      if (!x) return;
      x.durum = x.durum === 'acik' ? 'islemde' : x.durum === 'islemde' ? 'cozuldu' : 'acik';
      save(); render(); toast('Arıza durumu: ' + (x.durum === 'cozuldu' ? 'çözüldü' : x.durum === 'islemde' ? 'işlemde' : 'açık'));
    },
    'toplanti-add': function () {
      var g = grupById(state.grupId); var f = state.grupF;
      if (!g || !isGrupAdmin(g)) return;
      if (!(f.toplantiGundem || '').trim()) { toast('Gündem yaz.'); return; }
      g.toplantilar = g.toplantilar || [];
      g.toplantilar.unshift({ id: 'tp' + Date.now(), tarih: 'şimdi', gundem: f.toplantiGundem.trim().slice(0, 120),
        kararlar: (f.toplantiKarar || '').trim().slice(0, 260), by: me().display, when: 'şimdi' });
      state.grupF.toplantiGundem = ''; state.grupF.toplantiKarar = '';
      save(); render(); toast('Toplantı notu eklendi.');
    },
    'rez-add': function () {
      if (!canWrite()) { toast('Yazmak için mahalle doğrulaması gerekir. Önce doğrulamayı tamamla.'); return; }
      var g = grupById(state.grupId); var f = state.grupF;
      if (!g) return;
      if (!f.rezTarih || !f.rezSaat) { toast('Tarih ve saat seç.'); return; }
      var cakisma = (g.rezervasyonlar || []).some(function (r) {
        return r.alan === f.rezAlan && r.tarih === f.rezTarih && r.saat === f.rezSaat;
      });
      if (cakisma) { toast('Bu alan seçilen saatte dolu.'); return; }
      g.rezervasyonlar = g.rezervasyonlar || [];
      g.rezervasyonlar.push({ id: 'rz' + Date.now(), alan: f.rezAlan, tarih: f.rezTarih,
        saat: f.rezSaat, by: me().display, when: 'şimdi' });
      state.grupF.rezTarih = ''; state.grupF.rezSaat = '';
      save(); render(); toast(f.rezAlan + ' · ' + f.rezTarih + ' ' + f.rezSaat + ' rezerve edildi.');
    },
    'rez-iptal': function (el) {
      var g = grupById(state.grupId);
      if (!g) return;
      g.rezervasyonlar = (g.rezervasyonlar || []).filter(function (r) { return r.id !== el.dataset.id; });
      save(); render(); toast('Rezervasyon iptal edildi.');
    },
    'foto-add': function () {
      if (!canWrite()) { toast('Yazmak için mahalle doğrulaması gerekir. Önce doğrulamayı tamamla.'); return; }
      var g = grupById(state.grupId); var f = state.grupF;
      if (!g) return;
      if (!(f.fotoCaption || '').trim()) { toast('Fotoğraf açıklaması yaz.'); return; }
      g.fotos = g.fotos || [];
      g.fotos.unshift({ id: 'f' + Date.now(), from: me().display, caption: f.fotoCaption.trim().slice(0, 50),
        renk: f.fotoRenk || 'yesil', when: 'şimdi', expiresAt: Date.now() + 3 * 86400000 });
      state.grupF.fotoCaption = '';
      save(); render(); toast('Yer tutucu fotoğraf eklendi · 3 gün sonra silinecek.');
    },
    'foto-del': function (el) {
      var g = grupById(state.grupId);
      if (!g) return;
      var f = (g.fotos || []).filter(function (x) { return x.id === el.dataset.id; })[0];
      if (!f) return;
      if (!isGrupAdmin(g) && f.from !== me().display) {
        toast('Yalnızca kendi fotoğrafını veya yönetici kaldırabilir.'); return;
      }
      g.fotos = (g.fotos || []).filter(function (x) { return x.id !== el.dataset.id; });
      save(); render(); toast('Fotoğraf kaldırıldı.');
    },
    'duyuru-add': function () {
      var g = grupById(state.grupId); var f = state.grupF;
      if (!g || !isGrupAdmin(g)) return;
      if (!(f.duyuruBaslik || '').trim() || !f.duyuruTarih || !f.duyuruSaat) { toast('Başlık, tarih ve saat gerekli.'); return; }
      g.duyurular = g.duyurular || [];
      g.duyurular.unshift({ id: 'vd' + Date.now(), baslik: f.duyuruBaslik.trim().slice(0, 70),
        tarih: f.duyuruTarih, saat: f.duyuruSaat, yer: f.duyuruYer || 'Okul', not: (f.duyuruNot || '').trim().slice(0, 240),
        by: me().display, when: 'şimdi', rsvp: {} });
      state.grupF.duyuruBaslik = ''; state.grupF.duyuruNot = '';
      grupNotifAdd(g, 'Yeni duyuru: ' + g.duyurular[0].baslik);
      save(); render(); toast('Duyuru yayınlandı · veliler katılım bildirebilir.');
    },
    'duyuru-rsvp': function (el) {
      var g = grupById(state.grupId);
      var d = g && (g.duyurular || []).filter(function (x) { return x.id === el.dataset.id; })[0];
      if (!d) return;
      d.rsvp = d.rsvp || {};
      d.rsvp[me().userNo] = el.dataset.v;
      save(); render();
      toast(el.dataset.v === 'evet' ? 'Katılım bildirildi.' : 'Katılamıyorum olarak bildirildi.');
    },
    'duyuru-ics': function (el) {
      var g = grupById(state.grupId);
      var d = g && (g.duyurular || []).filter(function (x) { return x.id === el.dataset.id; })[0];
      if (!d) return;
      downloadIcs({ id: 'd' + d.id, title: d.baslik, date: d.tarih, time: d.saat, place: d.yer, note: d.not });
    },
    'slot-add': function () {
      var g = grupById(state.grupId); var f = state.grupF;
      if (!g || !isGrupAdmin(g)) return;
      if (!f.slotTarih || !f.slotSaat) { toast('Tarih ve saat seç.'); return; }
      g.gorusmeSaatleri = g.gorusmeSaatleri || [];
      g.gorusmeSaatleri.push({ id: 'gs' + Date.now(), tarih: f.slotTarih, saat: f.slotSaat });
      state.grupF.slotTarih = ''; state.grupF.slotSaat = '';
      save(); render(); toast('Görüşme saati açıldı.');
    },
    'slot-del': function (el) {
      var g = grupById(state.grupId);
      if (!g || !isGrupAdmin(g)) return;
      var dolu = (g.randevular || []).some(function (r) {
        return r.slotId === el.dataset.id && (r.durum === 'bekliyor' || r.durum === 'onaylandi');
      });
      if (dolu) { toast('Bu saatte bekleyen/onaylı randevu var; önce talebi sonuçlandır.'); return; }
      g.gorusmeSaatleri = (g.gorusmeSaatleri || []).filter(function (x) { return x.id !== el.dataset.id; });
      save(); render(); toast('Saat kaldırıldı.');
    },
    'grv-slot': function (el) {
      if (el.hasAttribute('disabled')) return;
      state.grupF.rvSlot = el.dataset.id; render();
    },
    'grv-iste': function () {
      if (!canWrite()) { toast('Yazmak için mahalle doğrulaması gerekir. Önce doğrulamayı tamamla.'); return; }
      var g = grupById(state.grupId); var f = state.grupF;
      if (!g) return;
      if (!f.rvSlot) { toast('Bir görüşme saati seç.'); return; }
      g.randevular = g.randevular || [];
      if (g.randevular.some(function (r) { return r.no === me().userNo && (r.durum === 'bekliyor' || r.durum === 'onaylandi'); })) {
        toast('Zaten açık bir randevu talebin var.'); return;
      }
      if (g.randevular.some(function (r) { return r.slotId === f.rvSlot && r.durum !== 'reddedildi'; })) {
        toast('Bu saat az önce doldu; başka saat seç.'); return;
      }
      g.randevular.push({ id: 'gv' + Date.now(), from: me().display, no: me().userNo,
        slotId: f.rvSlot, konu: (f.rvKonu || 'Görüşme talebi').trim().slice(0, 200),
        durum: 'bekliyor', when: 'şimdi' });
      state.grupF.rvKonu = ''; state.grupF.rvSlot = '';
      grupNotifAdd(g, me().display + ' randevu talebi gönderdi');
      save(); render(); toast('Randevu talebi gönderildi · öğretmen onaylayınca bildirim gelecek.');
    },
    'grv-onay': function (el) {
      var g = grupById(state.grupId);
      if (!g || !isGrupAdmin(g)) return;
      var r = (g.randevular || []).filter(function (x) { return x.id === el.dataset.id; })[0];
      if (!r) return;
      r.durum = 'onaylandi';
      grupNotifAdd(g, 'Görüşme randevun onaylandı: ' + (function () {
        var sl = (g.gorusmeSaatleri || []).filter(function (s2) { return s2.id === r.slotId; })[0];
        return sl ? sl.tarih + ' ' + sl.saat : '';
      })());
      save(); render(); toast(r.from + ' · randevu onaylandı.');
    },
    'grv-red': function (el) {
      var g = grupById(state.grupId);
      if (!g || !isGrupAdmin(g)) return;
      var r = (g.randevular || []).filter(function (x) { return x.id === el.dataset.id; })[0];
      if (!r) return;
      r.durum = 'reddedildi';
      save(); render(); toast(r.from + ' · randevu reddedildi.');
    },
    'grv-ics': function (el) {
      var g = grupById(state.grupId);
      var r = g && (g.randevular || []).filter(function (x) { return x.id === el.dataset.id; })[0];
      if (!r) return;
      var sl = (g.gorusmeSaatleri || []).filter(function (s2) { return s2.id === r.slotId; })[0];
      if (!sl) return;
      downloadIcs({ id: 'gv' + r.id, title: 'Veli görüşmesi · ' + g.name, date: sl.tarih, time: sl.saat,
        place: 'Okul', note: r.konu });
    },
    'grup-kod-katil': function () {
      var code = String(state.grupKodPrefill || '').trim().toUpperCase();
      if (!code) { toast('Davet kodunu yaz.'); return; }
      var g = (state.gruplar || []).filter(function (x) { return (x.kod || '').toUpperCase() === code; })[0];
      if (!g) { toast('Bu kodla grup bulunamadı.'); return; }
      if (grupMembership(g)) {
        state.grupId = g.id; state.view = 'grup'; state.grupTab = 'ozet'; state.grupKodPrefill = '';
        save(); render(); toast('Zaten bu grubun üyesisin.'); return;
      }
      g.members = g.members || [];
      g.members.push({ no: uyeKimlik() || 'MH-0000', name: me().display, role: 'üye', joined: 'şimdi', notif: 'aninda' });
      g.invites = (g.invites || []).filter(function (iv) { return iv.no !== me().userNo; });
      state.grupId = g.id; state.view = 'grup'; state.grupTab = 'ozet'; state.grupKodPrefill = '';
      audit('grup-katil', g.id);
      save(); render();
      toast(g.name + ' grubuna katıldın · davet koduyla.');
    },
    'grup-kod-kopyala': function () {
      var g = grupById(state.grupId);
      if (!g || !isGrupAdmin(g) || !g.kod) return;
      var txt = g.kod + ' · ' + grupJoinUrl(g.kod);
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(txt); toast('Kopyalandı: ' + txt);
      } else toast(txt);
    },
    'grup-notif': function (el) {
      var g = grupById(state.grupId);
      var m = g && grupMembership(g);
      if (!m) return;
      m.notif = el.dataset.v;
      save(); render();
      toast('Bildirim tercihi: ' + (m.notif === 'aninda' ? 'anında' : m.notif === 'gunluk' ? 'günlük özet' : 'sessiz'));
    },
    'user-card-copy': function () {
      var no = me().userNo || '';
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(no); toast('Kullanıcı numarası kopyalandı: ' + no);
      } else toast(no);
    },
    'grup-mod': function (el) {
      var g = grupById(state.grupId);
      if (!g || !isGrupAdmin(g)) return;
      var m = el.dataset.m;
      var mods = grupMods(g).slice();
      var i = mods.indexOf(m);
      if (i > -1) mods.splice(i, 1); else mods.push(m);
      if (!mods.length) { toast('En az bir modül açık kalmalı.'); return; }
      g.mods = mods;
      if (mods.indexOf(state.grupTab) < 0 && ['ozet', 'uyeler'].indexOf(state.grupTab) < 0) state.grupTab = 'ozet';
      save(); render();
      toast((i > -1 ? 'Modül kapatıldı: ' : 'Modül eklendi: ') + (GRUP_MOD_LABEL[m] || m));
    },
    'biz-grup-kur': function () {
      if (!bizAction('ekip')) return;
      if (!bizMode()) return;
      if (!modulAktif('ekip')) { toast('Ekip grubu için Personel yönetimi modülü gerekli.'); return; }
      var b = bizRow();
      var mevcut = (state.gruplar || []).filter(function (g) { return g.bizId === b.id; })[0];
      if (mevcut) {
        state.grupId = mevcut.id; state.view = 'grup'; state.grupTab = 'vardiya';
        save(); render(); return;
      }
      var sab = grupSablon('İşletme / personel grubu');
      var g = {
        id: 'gr' + Date.now(), name: b.name + ' · Ekip', type: 'İşletme / personel grubu',
        desc: 'İşletme içi iletişim: vardiya, görev, izin/mesai ve duyurular. Müşteriye kapalı.',
        kurucu: b.name, createdAt: 'şimdi', kod: grupKodGen(b.name), bizId: b.id,
        mods: sab.mods.slice(),
        members: [{ no: 'BIZ:' + b.id, name: b.name, role: 'kurucu', bizId: b.id, joined: 'şimdi' }],
        invites: [], kasa: [], aidat: [], anketler: [], sikayetler: [], arizalar: [],
        toplantilar: [], rezervasyonlar: [], fotos: [], duyurular: [], vardiyalar: [], gorevler: [], mesailer: []
      };
      perList(b.id).forEach(function (p) {
        if (!p.userNo) return;
        var u = userByNo(p.userNo);
        g.invites.push({ no: p.userNo, name: (u && u.name) || p.name, at: 'şimdi' });
      });
      state.gruplar.unshift(g);
      state.grupId = g.id; state.view = 'grup'; state.grupTab = 'vardiya';
      audit('ekip-grubu-kur', g.id);
      save(); render();
      toast('Ekip grubu kuruldu · ' + g.invites.length + ' personel davet edildi (kabul edince üye olur).');
    },
    'vardiya-gun': function (el) { state.grupF.vardiyaGun = el.dataset.g; render(); },
    'vardiya-kisi': function (el) { state.grupF.vardiyaKisi = el.dataset.u; render(); },
    'vardiya-add': function () {
      var g = grupById(state.grupId); var f = state.grupF;
      if (!g || !isGrupAdmin(g)) return;
      if (!f.vardiyaKisi) { toast('Personel seç.'); return; }
      if (!(f.vardiyaSaat || '').trim()) { toast('Saat yaz.'); return; }
      g.vardiyalar = g.vardiyalar || [];
      g.vardiyalar.push({ id: 'v' + Date.now(), gun: f.vardiyaGun || 'Pzt', kisi: f.vardiyaKisi,
        saat: f.vardiyaSaat.trim().slice(0, 20), rol: (f.vardiyaRol || '').trim().slice(0, 30) || 'Ekip' });
      save(); render(); toast(f.vardiyaGun + ' · ' + f.vardiyaKisi + ' vardiyaya eklendi.');
    },
    'vardiya-del': function (el) {
      var g = grupById(state.grupId);
      if (!g || !isGrupAdmin(g)) return;
      g.vardiyalar = (g.vardiyalar || []).filter(function (v) { return v.id !== el.dataset.id; });
      save(); render(); toast('Vardiya kaldırıldı.');
    },
    'grup-gorev-kime': function (el) { state.grupF.gorevKime = el.dataset.u; render(); },
    'grup-gorev-add': function () {
      if (!bizAction('personel')) return;
      var g = grupById(state.grupId); var f = state.grupF;
      if (!g || !isGrupAdmin(g)) return;
      if (!(f.gorevBaslik || '').trim()) { toast('Görev başlığı yaz.'); return; }
      if (!f.gorevKime) { toast('Kime atanacağını seç.'); return; }
      g.gorevler = g.gorevler || [];
      g.gorevler.unshift({ id: 'gg' + Date.now(), baslik: f.gorevBaslik.trim().slice(0, 60),
        kime: f.gorevKime, due: '—', durum: 'acik', by: me().display });
      state.grupF.gorevBaslik = '';
      save(); render(); toast('Görev atandı: ' + f.gorevKime);
    },
    'grup-gorev-durum': function (el) {
      if (!bizAction('personel')) return;
      var g = grupById(state.grupId);
      var t = g && (g.gorevler || []).filter(function (x) { return x.id === el.dataset.id; })[0];
      if (!t) return;
      if (!isGrupAdmin(g) && t.kime !== me().display) { toast('Bu görevi yalnızca atanan kişi tamamlar.'); return; }
      t.durum = t.durum === 'tamam' ? 'acik' : 'tamam';
      save(); render(); toast(t.durum === 'tamam' ? 'Görev tamamlandı.' : 'Görev yeniden açıldı.');
    },
    'grup-gorev-del': function (el) {
      if (!bizAction('personel')) return;
      var g = grupById(state.grupId);
      if (!g || !isGrupAdmin(g)) return;
      g.gorevler = (g.gorevler || []).filter(function (x) { return x.id !== el.dataset.id; });
      save(); render(); toast('Görev silindi.');
    },
    'mesai-ekle': function () {
      if (!canWrite()) { toast('Yazmak için mahalle doğrulaması gerekir.'); return; }
      var g = grupById(state.grupId); var f = state.grupF;
      if (!g) return;
      if (!f.mesaiTarih) { toast('Tarih seç.'); return; }
      g.mesailer = g.mesailer || [];
      if (g.mesailer.some(function (x) { return x.no === uyeKimlik() && x.durum === 'bekliyor'; })) {
        toast('Zaten onay bekleyen bir talebin var.'); return;
      }
      g.mesailer.unshift({ id: 'gm' + Date.now(), from: me().display, no: uyeKimlik(),
        tarih: f.mesaiTarih, not: (f.mesaiNot || '').trim().slice(0, 180), durum: 'bekliyor', when: 'şimdi' });
      state.grupF.mesaiTarih = ''; state.grupF.mesaiNot = '';
      save(); render(); toast('İzin/mesai talebi gönderildi · yönetici onaylayacak.');
    },
    'mesai-durum': function (el) {
      if (!bizAction('personel')) return;
      var g = grupById(state.grupId);
      if (!g || !isGrupAdmin(g)) return;
      var x = (g.mesailer || []).filter(function (i2) { return i2.id === el.dataset.id; })[0];
      if (!x) return;
      x.durum = el.dataset.v === 'onayla' ? 'onaylandi' : 'reddedildi';
      save(); render();
      toast(x.from + ' · talep ' + (x.durum === 'onaylandi' ? 'onaylandı' : 'reddedildi') + '.');
    },
    'biz-yonetim-ac': function (el) {
      var b = el.dataset.b;
      if (!bizYonetimAktif(b)) { toast('Bu işletmede aktif yönetici değilsin.'); return; }
      state.yonetimBiz = b;
      state.view = 'isletme';
      save(); render(); window.scrollTo(0, 0);
      toast('İşletme yönetimi: ' + (find(D.esnaf, b) || {}).name);
    },
    'biz-yonetim-kapat': function () {
      state.view = 'feed';
      save(); render(); window.scrollTo(0, 0);
      toast('Sakin akışına döndün · işletme menüsü açık kaldı.');
    },
    'biz-davet-rol': function (el) { state.bizDavetRol = el.dataset.r; render(); },
    'biz-yetki-davet': function () {
      if (!bizMode()) return;
      if (!(isIsletme() || bizPerm('yoneticiler'))) { toast('Yönetici davet etme yetkin yok.'); return; }
      var b = bizRow();
      var no = String(state.bizDavetNo || '').trim().toUpperCase();
      if (!/^MH-[0-9]{4}$/.test(no)) { toast('Kullanıcı numarası MH-1234 biçiminde.'); return; }
      var u = userByNo(no);
      if (!u) { toast('Bu numarayla kullanıcı bulunamadı.'); return; }
      var list = bizYonetimList(b.id);
      if (list.some(function (r) { return r.no === no; })) { toast('Bu kişi zaten yönetici veya davetli.'); return; }
      var role = BIZ_ROLES[state.bizDavetRol] ? state.bizDavetRol : 'randevu';
      list.push({ bizId: b.id, no: no, name: u.name, role: role, durum: 'davet', at: 'şimdi', by: me().display });
      state.bizYonetim[b.id] = list;
      state.bizDavetNo = '';
      notifAdd('sakin', 'rapor', b.name + ' seni “' + bizRolAdi(role) + '” rolüyle yönetici olarak davet etti.', 'isletmelerim', no);
      save(); render();
      toast(u.name + ' · ' + bizRolAdi(role) + ' rolüyle davet edildi; kabul edince panel açılır.');
    },
    'biz-yetki-kabul': function (el) {
      var b = el.dataset.b, no = el.dataset.no || (me() && me().userNo);
      var list = bizYonetimList(b);
      var rec = list.filter(function (r) { return r.no === no && r.durum === 'davet'; })[0];
      if (!rec) { toast('Davet bulunamadı.'); return; }
      rec.durum = 'aktif';
      rec.at = 'şimdi';
      state.yonetimBiz = b;
      state.view = 'isletme';
      var biz = find(D.esnaf, b) || {};
      notifAdd('isletme', 'rapor', (me() ? me().display : '') + ' yönetici davetini kabul etti', 'isletme');
      save(); render();
      toast((biz.name || 'İşletme') + ' yönetimine katıldın · rol: ' + bizRolAdi(rec.role));
    },
    'biz-yetki-red': function (el) {
      var b = el.dataset.b, no = el.dataset.no || (me() && me().userNo);
      var list = bizYonetimList(b).filter(function (r) { return !(r.no === no && r.durum === 'davet'); });
      state.bizYonetim[b] = list;
      save(); render(); toast('Yöneticilik daveti reddedildi.');
    },
    'biz-yetki-rol': function (el) {
      if (!bizMode()) return;
      if (!(isIsletme() || bizPerm('yoneticiler'))) { toast('Rol değiştirme yetkin yok.'); return; }
      var b = bizRow();
      var list = bizYonetimList(b.id);
      var rec = list.filter(function (r) { return r.no === el.dataset.no; })[0];
      if (!rec) return;
      var i = BIZ_YONETIM_ROLES.indexOf(rec.role);
      rec.role = BIZ_YONETIM_ROLES[(i + 1) % BIZ_YONETIM_ROLES.length];
      save(); render();
      toast(rec.name + ' · yeni rol: ' + bizRolAdi(rec.role));
    },
    'biz-yetki-cikar': function (el) {
      if (!bizMode()) return;
      if (!(isIsletme() || bizPerm('yoneticiler'))) { toast('Yönetici çıkarma yetkin yok.'); return; }
      var b = bizRow();
      var list = bizYonetimList(b.id);
      var rec = list.filter(function (r) { return r.no === el.dataset.no; })[0];
      if (!rec) return;
      state.bizYonetim[b.id] = list.filter(function (r) { return r.no !== el.dataset.no; });
      if (rec.no === (me() && me().userNo)) state.yonetimBiz = null;
      save(); render(); toast(rec.name + ' yöneticilikten çıkarıldı.');
    },
    'biz-yetki-iptal': function (el) {
      if (!bizMode()) return;
      if (!(isIsletme() || bizPerm('yoneticiler'))) { toast('Davet iptal etme yetkin yok.'); return; }
      var b = bizRow();
      state.bizYonetim[b.id] = bizYonetimList(b.id).filter(function (r) { return r.no !== el.dataset.no; });
      save(); render(); toast('Yönetici daveti iptal edildi.');
    },
    'yeni-sakin-rol': function (el) { state.yeniSakinRol = el.dataset.r; render(); },
    'yeni-sakin-olustur': function () {
      if (!bizMode()) return;
      if (!(isIsletme() || bizPerm('yoneticiler'))) { toast('Yeni sakin oluşturma yetkin yok.'); return; }
      var ad = String(state.yeniSakinAd || '').trim().slice(0, 40);
      if (ad.length < 2) { toast('Sakin adını yaz.'); return; }
      var role = BIZ_ROLES[state.yeniSakinRol] ? state.yeniSakinRol : 'personel';
      var b = bizRow();
      var no = yeniSakinNo();
      var u = { no: no, name: ad, mahalle: state.hood.name, il: state.hood.il,
        kaynak: 'isletme-demo', bizId: b.id, at: 'şimdi' };
      state.yeniSakinler = state.yeniSakinler || [];
      state.yeniSakinler.push(u);
      var list = bizYonetimList(b.id);
      list.push({ bizId: b.id, no: no, name: ad, role: role, durum: 'aktif', at: 'şimdi', by: me().display });
      state.bizYonetim[b.id] = list;
      state.yeniSakinAd = '';
      audit('sakin-olustur', no + ' · ' + ad + ' · ' + b.id);
      save(); render();
      toast('Yeni sakin: ' + ad + ' · ' + no + ' · ' + bizRolAdi(role) + ' olarak atandı.');
    },
    'trust-give': function () {
      var t = state.trustOpen;
      if (!t) return;
      if (me().account === 'sakin' && !canWrite()) {
        toast('Rozet vermek için önce hesabını doğrula.');
        state.trustOpen = null; render(); return;
      }
      if ((state.trustVerdik || []).indexOf(t.key) > -1) {
        state.trustOpen = null; render(); toast('Bu kişiye zaten rozet verdin.'); return;
      }
      var cur = trustNormalize(trustOf(t.key));
      var tt = { n: cur.n, badges: cur.badges.slice(), counts: Object.assign({}, cur.counts) };
      if (tt.badges.indexOf(t.badge) < 0) tt.badges.push(t.badge);
      tt.counts[t.badge] = (tt.counts[t.badge] || 0) + 1;
      tt.n += 1;
      state.trust[t.key] = tt;
      state.trustVerdik.push(t.key);
      notifAdd('sakin', 'rapor', me().display + ' sana “' + (TRUST_BADGES[t.badge] || {}).l + '” rozeti verdi', 'profile');
      state.trustOpen = null;
      audit('rozet-ver', t.key + ':' + t.badge);
      save(); render();
      toast('Rozet verildi · ' + (TRUST_BADGES[t.badge] || {}).l);
    },
    'biz-open-only': function () { state.bizOpenOnly = !state.bizOpenOnly; render(); },
    'biz-randevu-only': function () { state.bizRandevuOnly = !state.bizRandevuOnly; render(); },
    'biz-clear': function () {
      state.bizQ = ''; state.bizKind = 'hepsi'; state.bizOpenOnly = false; state.bizRandevuOnly = false;
      render();
    },
    'post-close': function (el) {
      var pp = find(state.posts, el.dataset.id);
      if (!pp) return;
      pp.closed = true;
      pp.closedAt = 'şimdi';
      audit('gonderi-kapat', pp.id);
      save(); render();
      toast(pp.cat === 'kayip' ? 'İlan “Bulundu” olarak kapatıldı ve arşive taşındı.'
        : 'Yardım çağrısı “Çözüldü” olarak kapatıldı ve arşive taşındı.');
    },
    'lost-found': function (el) {
      var l = find(state.lost, el.dataset.id);
      if (!l) return;
      l.status = 'bulundu';
      audit('kayip-bulundu', l.id);
      save(); render();
      toast(l.name + ' için ilan “Bulundu” olarak kapatıldı · arşive taşındı.');
    },
    'ev-ics': function (el) {
      var ev = find(state.events, el.dataset.id);
      if (ev) downloadIcs(ev);
    },
    'ev-cancel': function (el) {
      var ev = find(state.events, el.dataset.id);
      if (!ev) return;
      var r = state.rsvps[ev.id];
      if (r === 'bekleme') {
        if (ev.wait) ev.wait -= 1;
        delete state.rsvps[ev.id];
        save(); render(); toast('Bekleme listesinden çıktın.');
        return;
      }
      if (r === 'gidiyorum') {
        ev.joined = Math.max(0, ev.joined - 1);
        ev.attended = false;
        delete state.rsvps[ev.id];
        if (ev.wait) {
          ev.wait -= 1;
          ev.joined += 1;
          toast('Katılım iptal edildi · kontenjan açıldı, bekleme listesindeki komşu çağrıldı (demo).');
        } else toast('Katılım iptal edildi.');
        save(); render();
      }
    },
    'off-reset': function () {
      state.offForm = { cat: 'kesinti', title: '', text: '', urgent: false, level: 'bilgi', valid: '24' };
      state.offEv = evDefaults({ title: '', date: '', time: '', place: '', note: '', who: 'Herkes', cap: '' });
      render();
    },
    'off-send': function () {
      if (state.offMode === 'etkinlik') {
        var ef = state.offEv;
        if (!ef.title.trim()) { toast('Etkinliğe başlık yaz.'); return; }
        if (!ef.date) { toast('Tarih seç.'); return; }
        if (!ef.time) { toast('Saat seç.'); return; }
        if (!ef.place.trim()) { toast('Buluşma noktası yaz.'); return; }
        if (/seçim|parti|aday|oy ver|iktidar|muhalefet/i.test(ef.title + ' ' + ef.note)) {
          toast('Siyasi içerik paylaşılamaz.');
          return;
        }
        var capn = parseInt(ef.cap, 10);
        var ev = {
          id: 'e' + Date.now(), title: ef.title.trim().slice(0, 70),
          date: ef.date, time: ef.time, place: ef.place.trim().slice(0, 60),
          note: ef.note.trim().slice(0, 280),
          age: ef.who === 'Herkes' ? '' : ef.who,
          host: me().display,
          hostType: me().account === 'Belediye' ? 'belediye' : 'kurum',
          area: me().account === 'AFAD' ? 'il' : 'ilce',
          joined: 0, cap: (capn > 0 ? capn : null), mine: false
        };
        state.events.unshift(ev);
        state.posts.unshift({
          id: 'p' + Date.now(), cat: 'etkinlik', scope: 'mahalle',
          author: me().display, account: me().account, time: 'şimdi',
          likes: 0, helps: 0, liked: false, helped: false,
          text: ev.title + (ev.note ? ' — ' + ev.note : ''),
          event: { when: evWhen(ev), place: ev.place },
          comments: []
        });
        state.offEv = evDefaults({ title: '', date: '', time: '', place: '', note: '', who: 'Herkes', cap: '' });
        save(); render();
        toast('Etkinlik yayınlandı · Etkinlikler sayfasında ve akışta görünüyor.');
        return;
      }
      var f = state.offForm;
      if (!f.title.trim() || !f.text.trim()) { toast('Başlık ve duyuru metni gerekli.'); return; }
      if (/seçim|parti|aday|oy ver|iktidar|muhalefet/i.test(f.title + ' ' + f.text)) {
        toast('Siyasi içerik paylaşılamaz.');
        return;
      }
      var hours = parseInt(f.valid, 10) || 24;
      var validUntil = new Date(Date.now() + hours * 3600 * 1000).toISOString();
      state.official.unshift({
        id: 'o' + Date.now(), inst: me().display, kind: me().account, cat: f.cat,
        area: me().account === 'Muhtar' ? 'mahalle' : me().account === 'AFAD' ? 'il' : 'ilce',
        level: f.level || 'bilgi', status: 'aktif',
        urgent: (f.level === 'acil'), when: 'şimdi',
        updatedAt: 'az önce · ' + hours + ' saat geçerli',
        sourceTxt: me().account === 'Muhtar' ? 'Muhtar hesabı · 2 imza' : 'Makam hesabı · 2 imza',
        validUntil: validUntil,
        title: f.title.trim().slice(0, 90), text: f.text.trim().slice(0, 400)
      });
      state.offForm = { cat: 'kesinti', title: '', text: '', urgent: false, level: 'bilgi', valid: '24' };
      save(); render();
      toast('Duyuru Resmî kanala yayınlandı · akışta sabitlendi.');
    },
    'promo-send': function () {
      if (!bizAction('paylasim')) return;
      var t = (state.promoText || '').trim();
      if (!t) { toast('Promosyon metni yaz.'); return; }
      if (state.promo.used >= state.promo.cap) { toast('Bugünkü promosyon hakkın doldu.'); return; }
      if (/seçim|parti|aday|oy ver|iktidar|muhalefet/i.test(t)) {
        toast('Siyasi içerik paylaşılamaz.');
        return;
      }
      state.posts.unshift({
        id: 'p' + Date.now(), cat: 'reklam', scope: 'mahalle',
        author: me().display, account: 'İşletme', since: me().since, time: 'şimdi',
        likes: 0, helps: 0, liked: false, helped: false, sponsored: true, text: t, comments: []
      });
      state.promo.used += 1;
      state.promoText = '';
      state.view = 'feed'; state.filter = 'hepsi'; state.scope = 'mahalle';
      save(); render();
      toast('Promosyon akışa düştü · “Reklam” etiketiyle görünüyor.');
    },
    'join': function () {
      state.step = 1;
      state.join = { email: '', codeSent: false, emailVerified: false, verified: false, q: '', done: false, sel: null };
      state.view = 'join';
      loadMahalle();
      render();
    },
    'pick-mahalle': function (el) {
      state.join.sel = { m: el.dataset.m, i: el.dataset.i, il: el.dataset.il };
      state.step = 2;
      render();
    },
    'gps': function () {
      state.join.sel = { m: PILOT, i: 'Kadıköy', il: 'İstanbul' };
      toast('Konum: Caferağa, Kadıköy.');
      setTimeout(function () { state.step = 2; render(); }, 600);
    },
    'email-send': function () {
      var inp = document.querySelector('[data-bind="email"]');
      var v = (inp ? inp.value : '').trim();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) { toast('Geçerli bir e-posta yaz.'); return; }
      state.join.email = v;
      state.join.codeSent = true;
      render();
      toast('Kod gönderildi (demo): 482915');
    },
    'email-reset': function () {
      state.join.codeSent = false;
      state.join.emailVerified = false;
      render();
      var inp = document.querySelector('[data-bind="email"]');
      if (inp) inp.focus();
    },
    'email-verify': function () {
      var inp = document.querySelector('[data-bind="join-code"]');
      var v = (inp ? inp.value : '').replace(/\s/g, '');
      if (v === '482915') {
        state.join.emailVerified = true;
        render();
        toast('E-posta doğrulandı.');
      } else { toast('Kod hatalı. Demo kodu: 482915'); }
    },
    'to-step3': function () {
      if (!state.join.emailVerified) { toast('Önce e-postanı doğrula.'); return; }
      state.step = 3;
      render();
    },
    'verify-davet': function () {
      var inp = document.querySelector('[data-bind="davet"]');
      var v = (inp ? inp.value : '').trim();
      if (davetOk(v)) {
        state.join.davet = v;
        state.join.verified = true;
        render();
        toast('Davet linki doğrulandı.');
      } else {
        toast('Davet linki geçersiz. Demo linkini kullanabilirsin.');
      }
    },
    'finish': function () {
      if (!state.join.emailVerified) { toast('Önce e-postanı doğrula.'); return; }
      if (!state.join.verified) { toast('Davet linki gerekiyor.'); return; }
      var s = state.join.sel || { m: PILOT, i: 'Kadıköy', il: 'İstanbul' };
      if (state.hoodOff[admKey(s.il, s.i, s.m)]) {
        toast('Bu mahalle şu an yayında değil. Başka bir mahalle seç ya da daha sonra tekrar dene.');
        return;
      }
      var h = buildHood(s.m, s.i, s.il);
      state.user = {
        email: state.join.email,
        display: displayFromEmail(state.join.email),
        account: 'sakin',
        since: 'bugün'
      };
      state.hood = h;
      state.posts = seedPosts(h);
      var fresh = h.pilot;
      state.lost = fresh ? clone(D.lost) : [];
      state.events = fresh ? clone(D.events) : [];
      state.official = fresh ? clone(D.official) : [];
      state.queue = { pending: fresh ? 23 : 0, quota: 2, used: 0, code: null };
      state.comments = {}; state.drafts = {};
      state.join.done = true;
      save(); render();
    },
    'enter': function () {
      if (!state.user) demoLogin();
      state.view = 'feed';
      save(); render();
      window.scrollTo(0, 0);
    },

    'goto': function (el) { go(el.dataset.view); },
    'adm-login': async function () {
      var now = Date.now();
      if (state.admin.lockUntil && now < state.admin.lockUntil) {
        toast('Çok fazla hatalı deneme. ' + Math.ceil((state.admin.lockUntil - now) / 1000) + ' sn sonra dene.');
        return;
      }
      var code = String(state.admin.code || '').trim();
      if (!code) { toast('Yönetici kodunu gir.'); return; }
      var hex = null;
      try { hex = await sha256Hex(ADMIN_SALT + code); } catch (e) { hex = null; }
      if (!hex) { toast('Bu ortamda güvenli doğrulama yok (HTTPS gerekir).'); return; }
      if (hex !== ADMIN_CODE_HASH) {
        state.admin.fails = (state.admin.fails || 0) + 1;
        state.admin.code = '';
        if (state.admin.fails >= ADMIN_MAX_FAILS) {
          state.admin.fails = 0;
          state.admin.lockUntil = now + ADMIN_LOCK_MS;
          state.admin.authed = false;
          save(); render();
          toast('Çok fazla hatalı deneme. 60 saniye kilitlendi.');
        } else {
          save(); render();
          toast('Kod geçersiz.');
        }
        return;
      }
      state.admin.fails = 0;
      state.admin.lockUntil = 0;
      state.admin.authed = true;
      state.admin.at = now;
      state.admin.code = '';
      audit('admin-giris', 'panel');
      save(); render(); window.scrollTo(0, 0);
      toast('Yönetici paneli açıldı.');
    },
    'adm-logout': function () {
      state.admin.authed = false; state.admin.code = '';
      save(); render();
      toast('Yönetici oturumu kapandı.');
    },
    'adm-tab': function (el) { state.admin.tab = el.dataset.t; state.admin.page = 0; save(); render(); },
    'adm-page': function (el) {
      state.admin.page = Math.max(0, parseInt(el.dataset.p, 10) || 0);
      render();
      var box = document.getElementById('adm-list');
      if (box) box.scrollIntoView({ block: 'start', behavior: 'smooth' });
    },
    'adm-toggle': function (el) {
      var k = el.dataset.k;
      var off = !!state.hoodOff[k];
      if (off) delete state.hoodOff[k]; else state.hoodOff[k] = true;
      save();
      var box = document.getElementById('adm-list');
      if (box) box.innerHTML = admList(); else render();
      toast(off ? 'Mahalle yeniden yayında.' : 'Mahalle yayından kapatıldı.');
    },
    'adm-open-all': function () {
      state.hoodOff = {};
      save(); render();
      toast('Tüm mahalleler yeniden yayında.');
    },
    'data-export': function () {
      var payload = {
        exportedAt: new Date().toISOString(),
        user: state.user, hood: state.hood, posts: state.posts, events: state.events,
        lost: state.lost, official: state.official,
        reports: state.reports, evidence: state.evidence, audit: state.audit
      };
      try {
        var blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
        var a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = 'mahallemiz-verilerim.json';
        document.body.appendChild(a);
        a.click();
        a.remove();
        toast('Verilerin indirildi (JSON).');
      } catch (e) {
        toast('İndirme başarısız: ' + e.message);
      }
    },
    'data-delete': function () { state.confirmDelete = true; render(); },
    'confirm-cancel': function () { state.confirmDelete = false; render(); },
    'data-delete-yes': function () {
      try { localStorage.removeItem(KEY); } catch (e) { /* file:// kısıtı */ }
      state = fresh();
      state.view = 'welcome';
      state.confirmDelete = false;
      render();
      window.scrollTo(0, 0);
      toast('Hesap ve tüm veriler bu cihazdan silindi.');
    },
    'notif-read': function (el) {
      var x = state.bildirimler.filter(function (k) { return k.id === el.dataset.id; })[0];
      if (!x) return;
      x.read = true;
      save();
      go(x.view || 'bildirim');
    },
    'notif-read-all': function () {
      notifList().forEach(function (x) { x.read = true; });
      save(); render();
      toast('Tüm bildirimler okundu işaretlendi.');
    },
    'msg-open': function (el) {
      var t = threadById(el.dataset.id);
      if (!t) return;
      t.unread = 0;
      state.msgOpen = t.id;
      save(); render();
    },
    'msg-back': function () { state.msgOpen = null; render(); },
    'msg-start': function (el) {
      if (me().account === 'sakin' && el.dataset.t === 'sakin') {
        toast('Sakinler birbirine mesaj gönderemez.');
        return;
      }
      startThread(el.dataset.n, el.dataset.t || 'isletme', el.dataset.e || '💬');
    },
    'msg-send': function () {
      var t = state.msgOpen ? threadById(state.msgOpen) : null;
      if (!t) { toast('Önce bir sohbet aç.'); return; }
      var text = String(state.msgDraft || '').trim();
      if (!text) { toast('Mesaj boş.'); return; }
      if (me().account === 'sakin' && t.type === 'sakin') {
        toast('Sakinler birbirine mesaj gönderemez.');
        return;
      }
      if (/seçim|parti|aday|oy ver|iktidar|muhalefet/i.test(text)) {
        toast('Siyasi içerik mesajlarda da yasak.');
        return;
      }
      t.messages.push({ id: 'm' + Date.now(), from: 'me', text: text.slice(0, 500), at: 'şimdi' });
      state.msgDraft = '';
      notifAdd(me().account === 'sakin' ? t.type : 'sakin', 'mesaj', me().display + ' yeni bir mesaj gönderdi', 'mesajlar');
      save(); render();
      toast('Mesaj gönderildi.');
    },
    'site-theme': function (el) {
      if (!bizAction('sayfa')) return;
      var site = siteOf(bizId()) || siteDefaults();
      site.theme = el.dataset.k;
      state.sites[bizId()] = site;
      save(); render();
    },
    'site-layout': function (el) {
      if (!bizAction('sayfa')) return;
      var site = siteOf(bizId()) || siteDefaults();
      site.layout = el.dataset.k;
      state.sites[bizId()] = site;
      save(); render();
    },
    'site-section': function (el) {
      if (!bizAction('sayfa')) return;
      var site = siteOf(bizId()) || siteDefaults();
      var sec = siteSections(site);
      sec[el.dataset.k] = !sec[el.dataset.k];
      site.sections = sec;
      state.sites[bizId()] = site;
      save(); render();
      toast(SITE_SECTIONS[el.dataset.k] + (sec[el.dataset.k] ? ' açıldı.' : ' kapatıldı.'));
    },
    'site-preset': function (el) {
      if (!bizAction('sayfa')) return;
      var p = SITE_PRESETS[el.dataset.k];
      if (!p) return;
      var site = siteOf(bizId()) || siteDefaults();
      site.theme = p.theme;
      site.layout = p.layout;
      site.cta = p.cta;
      site.sections = siteSections(site);
      if (!site.stats) site.stats = p.stats;
      if (!site.gallery) site.gallery = p.gallery;
      if (!site.faq) site.faq = p.faq;
      state.sites[bizId()] = site;
      save(); render();
      toast(p.ad + ' şablonu uygulandı.');
    },
    'site-save': function () {
      if (!bizAction('sayfa')) return;
      var site = siteOf(bizId()) || siteDefaults();
      state.sites[bizId()] = site;
      audit('site-yayinla', bizId());
      save(); render();
      try {
        navigator.clipboard && navigator.clipboard.writeText(siteLink(site));
        toast('Sayfa yayında · bağlantı kopyalandı.');
      } catch (e) { toast('Sayfa yayında.'); }
    },
    'site-link': function () {
      var site = siteOf(bizId()) || siteDefaults();
      var url = sitePath(site);
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(url);
        toast('Bağlantı kopyalandı · ' + siteSlug(site));
      } catch (e) { toast('Bağlantı: ' + url); }
    },
    'site-sub-copy': function () {
      var site = siteOf(bizId()) || siteDefaults();
      var url = 'https://' + siteSub(site) + '/';
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(url);
        toast('Alt alan adı kopyalandı — domain + wildcard hosting bağlanınca çalışır.');
      } catch (e) { toast('Adres: ' + url); }
    },
    'rv-i-day': function (el) { var x = rvFor(el.dataset.b); x.day = el.dataset.d; x.time = null; render(); },
    'rv-i-service': function (el) { rvFor(el.dataset.b).service = el.dataset.s; render(); },
    'rv-i-staff': function (el) { var x = rvFor(el.dataset.b); x.staff = el.dataset.s; x.time = null; render(); },
    'rv-i-slot': function (el) { rvFor(el.dataset.b).time = el.dataset.t; render(); },
    'rv-i-send': function (el) {
      var bId = el.dataset.b || 'e1';
      var st = rvFor(bId);
      if (!st.time) { toast('Önce bir saat seç.'); return; }
      if (rvTakenFor(bId, st.day, st.staff, st.time)) { toast('Bu saat doldu, başka saat seç.'); render(); return; }
      state.randevular.push({
        id: 'ap' + Date.now(), day: st.day, time: st.time, staff: st.staff,
        service: st.service, biz: bId, who: me().display, durum: 'bekliyor', mine: true
      });
      audit('randevu-al', bId + ' ' + st.day + ' ' + st.time);
      notifAdd('isletme', 'randevu', me().display + ' · ' + st.time + ' için randevu istedi', 'isletme');
      st.time = null;
      save(); render();
      toast('Randevu alındı · onay bekliyor.');
    },
    'search-open': function () { openSearch(); },
    'search-close': function () { state.search.open = false; render(); },
    'search-go': function (el) {
      state.search.open = false;
      state.view = el.dataset.v || 'feed';
      if (state.view === 'etkinlik') state.wtab = 'etkinlik';
      render();
      window.scrollTo(0, 0);
    },
    'tour-start': function (el) {
      var r = el.dataset.r || 'sakin';
      state.tour = { on: true, step: 0, role: r, scroll: true };
      if (r === 'vardiya') {
        tourSetUserBiz('e21');
        state.view = 'isletme';
        save(); render();
      }
      else if (r === 'isletme') { demoAs('isletme'); state.tour = { on: true, step: 0, role: r, scroll: true }; }
      else if (r === 'kurum') { demoAs('kurum'); state.tour = { on: true, step: 0, role: r, scroll: true }; }
      else if (!state.user) { demoAs('sakin'); state.tour = { on: true, step: 0, role: r, scroll: true }; }
      else { render(); }
      setTimeout(function () { applyTour(); }, 120);
    },
    'tour-next': function () {
      var steps = tourSteps(state.tour.role);
      if (state.tour.step >= steps.length - 1) {
        state.tour.on = false;
        toast('Tur bitti. İstediğin zaman baştan başlatabilirsin.');
      } else {
        state.tour.step += 1;
        state.tour.scroll = true;
        var st = steps[state.tour.step];
        if (state.tour.role === 'vardiya' && st && st[3]) tourNavTo(st[3]);
      }
      save(); render();
      setTimeout(function () { applyTour(); }, 60);
    },
    'tour-prev': function () {
      if (state.tour.step > 0) {
        state.tour.step -= 1; state.tour.scroll = true;
        var steps = tourSteps(state.tour.role);
        var st = steps[state.tour.step];
        if (state.tour.role === 'vardiya' && st && st[3]) tourNavTo(st[3]);
      }
      save(); render();
      setTimeout(function () { applyTour(); }, 60);
    },
    'tour-close': function () { state.tour.on = false; render(); },
    'shortcuts-close': function () { state.shortcuts.open = false; render(); },
    'per-ekle': function () {
      if (!bizAction('personel')) return;
      var no = String(state.perNo || '').trim().toUpperCase();
      if (!/^MH-[0-9]{4}$/.test(no)) { toast('Kullanıcı numarası MH-1234 biçiminde olmalı.'); return; }
      var u = userByNo(no);
      if (!u) { toast('Bu numarayla kullanıcı bulunamadı.'); return; }
      if (perList(bizId()).some(function (x) { return x.userNo === no; })) { toast('Bu personel zaten ekli.'); return; }
      state.personel.push({
        id: 'per' + Date.now(), bizId: bizId(), userNo: no, name: u.name || no,
        role: (state.perRol || 'Personel').trim(), mods: ['vardiya'],
        sehir: u.sehir || '', since: '2026',
        vardiya: ['Pzt 09:00–18:00', 'Çar 09:00–18:00']
      });
      state.perNo = ''; state.perRol = '';
      audit('personel-ekle', bizId() + ' ' + no);
      save(); render();
      toast((u.name || no) + ' personel olarak eklendi · ' + no);
    },
    'per-modul': function (el) {
      if (!bizAction('personel')) return;
      var pp = state.personel.filter(function (x) { return x.id === el.dataset.id; })[0];
      if (!pp) return;
      pp.mods = pp.mods || [];
      var i = pp.mods.indexOf(el.dataset.m);
      if (i > -1) pp.mods.splice(i, 1); else pp.mods.push(el.dataset.m);
      save(); render();
    },
    'per-cikar': function (el) {
      if (!bizAction('personel')) return;
      state.personel = state.personel.filter(function (x) { return x.id !== el.dataset.id; });
      save(); render(); toast('Personel çıkarıldı.');
    },
    'gorev-ekle': function () {
      if (!bizAction('personel')) return;
      var title = String(state.gorevTitle || '').trim();
      if (!title) { toast('Görev başlığı yaz.'); return; }
      if (!state.gorevKime) { toast('Personel seç.'); return; }
      state.gorevler.push({
        id: 'g' + Date.now(), bizId: bizId(), userNo: state.gorevKime, title: title,
        desc: 'İşletme tarafından atandı', due: 'Bugün', durum: 0, updates: []
      });
      state.gorevTitle = '';
      save(); render(); toast('Görev verildi.');
    },
    'gorev-durum': function (el) {
      if (!bizAction('personel')) return;
      var g = state.gorevler.filter(function (x) { return x.id === el.dataset.id; })[0];
      if (!g) return;
      g.durum = parseInt(el.dataset.d, 10) || 0;
      g.updates = g.updates || [];
      g.updates.push({ by: me().display, t: 'şimdi', note: GOREV_LBL[g.durum] + ' olarak güncellendi' });
      save(); render();
      toast('Görev durumu: ' + GOREV_LBL[g.durum]);
    },
    'mesai-talebi': function (el) {
      if (!bizAction('personel')) return;
      var bid = el.dataset.biz || bizId();
      if (mesaiFor(bid, me().userNo).some(function (m) { return m.durum === 'bekliyor'; })) {
        toast('Zaten onay bekleyen bir talebin var.'); return;
      }
      state.mesaiTalepleri.push({
        id: 'm' + Date.now(), bizId: bid, userNo: me().userNo, name: me().display,
        gun: 'Cumartesi', tip: 'İzin', not: 'Mahalle dışındayım', durum: 'bekliyor'
      });
      audit('mesai-talebi', bid);
      save(); render(); toast('İzin talebi işletmeye gönderildi.');
    },
    'mesai-onay': function (el) {
      if (!bizAction('personel')) return;
      var m = state.mesaiTalepleri.filter(function (x) { return x.id === el.dataset.id; })[0];
      if (!m) return;
      m.durum = 'onaylandi'; save(); render(); toast(m.name + ' · izin onaylandı.');
    },
    'mesai-red': function (el) {
      if (!bizAction('personel')) return;
      var m = state.mesaiTalepleri.filter(function (x) { return x.id === el.dataset.id; })[0];
      if (!m) return;
      m.durum = 'reddedildi'; save(); render(); toast(m.name + ' · izin reddedildi.');
    },
    'copy-userno': function () {
      var no = me().userNo || '';
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(no);
        toast('Kullanıcı numarası kopyalandı: ' + no);
      } else toast('Kullanıcı numaran: ' + no);
    },
    'sm-add': function (el) {
      if (smAdd(el.dataset.b, el.dataset.m)) render();
      else toast('Bu modül zaten ekli.');
    },
    'sm-remove': function (el) {
      smRemove(el.dataset.b, el.dataset.m);
      render();
    },
    'biz-site': function (el) {
      var id = el.dataset.id;
      var b = find(D.esnaf, id) || find(D.hizmet, id) || find(state.taksi, id);
      if (!b) { toast('İşletme bulunamadı.'); return; }
      state.siteFrom = state.view;
      state.sitePage = state.sites[id] || siteFromBiz(b);
      state.view = 'site';
      render();
      window.scrollTo(0, 0);
    },
    'site-close': function () {
      if (!bizAction('sayfa')) return;
      state.sitePage = null;
      state.view = state.siteFrom || 'isletmeler';
      render();
      window.scrollTo(0, 0);
    },
    'site-preview': function () {
      if (!bizAction('sayfa')) return;
      var site = siteOf(bizId()) || siteDefaults();
      state.sites[bizId()] = site;
      save();
      state.siteFrom = 'sayfa';
      state.sitePage = site;
      state.view = 'site';
      render();
      window.scrollTo(0, 0);
    },
    'site-open': function () {
      if (!bizAction('sayfa')) return;
      var site = siteOf(bizId()) || siteDefaults();
      state.sites[bizId()] = site;
      save();
      state.siteFrom = 'sayfa';
      state.sitePage = site;
      state.view = 'site';
      render();
      window.scrollTo(0, 0);
    },
    'modul-al': function (el) {
      var m = modulById(el.dataset.id);
      if (!m) return;
      if (bizMods().indexOf(m.id) < 0) bizMods().push(m.id);
      audit('modul-al', m.id + ' · ₺' + m.price + '/ay');
      save(); render();
      toast(m.name + ' açıldı · ₺' + m.price + '/ay');
    },
    'modul-kapat': function (el) {
      var id = el.dataset.id;
      var m = modulById(id);
      state.bizModuller[bizId()] = bizMods().filter(function (x) { return x !== id; });
      audit('modul-kapat', id);
      save(); render();
      toast((m ? m.name : 'Modül') + ' kapatıldı.');
    },
    'modul-talep': function (el) {
      var id = el.dataset.id;
      state.modulTalep[id] = (state.modulTalep[id] || 0) + 1;
      var m = modulById(id);
      audit('modul-talep', id);
      save(); render();
      toast((m ? m.name : 'Modül') + ' için talep kaydedildi.');
    },
    'is-open': function () { state.isForm = { open: true, musteri: me().display, is: '', fiyat: '' }; render(); },
    'is-close': function () { state.isForm.open = false; render(); },
    'is-add': function () {
      var f = state.isForm;
      if (!f.is.trim()) { toast('İş açıklaması gir.'); return; }
      var kod = 'TF-' + Math.floor(1000 + Math.random() * 8999);
      state.isler.unshift({
        id: 'i' + Date.now(), kod: kod, musteri: (f.musteri || 'Müşteri').trim(),
        is_: f.is.trim(), fiyat: (f.fiyat || '—').trim(), durum: 0, tarih: 'az önce', biz: bizId()
      });
      audit('is-emri-ekle', kod + ' · ' + f.is.trim());
      state.isForm = { open: false, musteri: '', is: '', fiyat: '' };
      save(); render();
      toast('İş emri eklendi · kod ' + kod);
    },
    'is-ilerlet': function (el) {
      var id = el.dataset.id;
      var x = state.isler.filter(function (y) { return y.id === id; })[0];
      if (!x) return;
      x.durum = Math.min(3, x.durum + 1);
      notifAdd('sakin', 'durum', bizName(x.biz) + ': ' + x.is_ + ' → ' + DURUM_ADIM[x.durum], 'durum');
      audit('is-durum', x.kod + ' → ' + DURUM_ADIM[x.durum]);
      save(); render();
      toast('Durum güncellendi: ' + DURUM_ADIM[x.durum]);
    },
    'is-msg': function (el) {
      startThread(el.dataset.n, 'sakin', '👤');
    },
    'durum-sorgu': function () {
      var kod = String(state.durumKod || '').trim().toUpperCase();
      if (!kod) { toast('İş emri kodunu gir.'); return; }
      state.durumSonuc = kod;
      var found = state.isler.filter(function (x) { return x.kod === kod; })[0];
      render();
      toast(found ? 'Durum: ' + DURUM_ADIM[found.durum] : 'Bu kodla iş emri bulunamadı.');
    },
    'appt-open': function (el) {
      if (!bizAction('randevu')) return;
      state.apptSheet = { open: true, id: el.dataset.id };
      render();
    },
    'appt-close': function () {
      state.apptSheet = { open: false, id: null };
      render();
    },
    'appt-msg': function (el) {
      if (!bizAction('randevu')) return;
      var a = state.randevular.filter(function (x) { return x.id === el.dataset.id; })[0];
      if (!a) { toast('Randevu bulunamadı.'); return; }
      state.apptSheet = { open: false, id: null };
      audit('mesaj-baslat', a.who);
      startThread(a.who, 'sakin', '👤');
    },
    'rv-bday': function (el) { state.rvBizDay = el.dataset.d; render(); },
    'rv-bstaff': function (el) { state.rvBizStaff = el.dataset.s; render(); },
    'rv-quick-add': function (el) {
      if (!bizAction('randevu')) return;
      var tm = el.dataset.t;
      var bId = bizId();
      var c = rvCfg(bId);
      var day = state.rvBizDay || 'bugun';
      var staff = state.rvBizStaff;
      if (!staff || !c.staff.some(function (x) { return x.id === staff; })) staff = c.staff[0].id;
      if (rvTakenFor(bId, day, staff, tm)) { toast('Bu kutu dolu.'); render(); return; }
      state.randevular.push({
        id: 'ap' + Date.now(), day: day, time: tm, staff: staff, biz: bId,
        service: c.services[0].id, who: 'Walk-in', durum: 'onayli', walkin: true, mine: false
      });
      audit('walkin-ekle', day + ' ' + tm + ' · ' + staff);
      save(); render();
      toast('Walk-in eklendi · ' + tm + ' · ' + rvStaff(staff, bId).name);
    },
    'rv-day': function (el) { var x = rvFor(state.rvBiz || 'e1'); x.day = el.dataset.d; x.time = null; render(); },
    'rv-service': function (el) { rvFor(state.rvBiz || 'e1').service = el.dataset.s; render(); },
    'rv-staff': function (el) { var x = rvFor(state.rvBiz || 'e1'); x.staff = el.dataset.s; x.time = null; render(); },
    'rv-slot': function (el) { rvFor(state.rvBiz || 'e1').time = el.dataset.t; render(); },
    'rv-send': function () {
      if (!bizAction('randevu')) return;
      if (me().account === 'İşletme') { toast('Randevuyu sakin alır; işletme onaylar.'); return; }
      var bId = state.rvBiz || 'e1';
      var rv = rvFor(bId);
      if (!rv.time) { toast('Önce bir saat seç.'); return; }
      if (rvTakenFor(bId, rv.day, rv.staff, rv.time)) { toast('Bu saat az önce doldu. Başka saat seç.'); render(); return; }
      state.randevular.push({
        id: 'ap' + Date.now(),
        day: rv.day, time: rv.time, staff: rv.staff, service: rv.service, biz: bId,
        who: me().display, durum: 'bekliyor', mine: true
      });
      audit('randevu-al', rv.day + ' ' + rv.time + ' · ' + rvService(rv.service, bId).name);
      notifAdd('isletme', 'randevu', me().display + ' · ' + rv.time + ' için randevu istedi', 'isletme');
      rv.time = null;
      save(); render();
      toast('Randevu alındı · onay bekliyor.');
    },
    'rv-cancel': function (el) {
      var id = el.dataset.id;
      state.randevular = state.randevular.filter(function (a) { return a.id !== id; });
      audit('randevu-iptal', id);
      save(); render();
      toast('Randevu iptal edildi.');
    },
    'rv-ok': function (el) {
      if (!bizAction('randevu')) return;
      var id = el.dataset.id;
      var it = state.randevular.filter(function (a) { return a.id === id; })[0];
      state.randevular.forEach(function (a) { if (a.id === id) a.durum = 'onayli'; });
      if (it) notifAdd('sakin', 'randevu', 'Randevun onaylandı · ' + it.time + ' · ' + (function(){var b=find(D.esnaf,it.biz||'e1')||find(D.hizmet,it.biz||'e1');return b?b.name:'İşletme';})(), 'randevu');
      state.apptSheet = { open: false, id: null };
      audit('randevu-onay', id);
      save(); render();
      toast('Randevu onaylandı.');
    },
    'rv-no': function (el) {
      if (!bizAction('randevu')) return;
      var id = el.dataset.id;
      var it = state.randevular.filter(function (a) { return a.id === id; })[0];
      state.randevular.forEach(function (a) { if (a.id === id) a.durum = 'iptal'; });
      if (it) notifAdd('sakin', 'randevu', 'Randevun iptal edildi · ' + it.time + ' · ' + (function(){var b=find(D.esnaf,it.biz||'e1')||find(D.hizmet,it.biz||'e1');return b?b.name:'İşletme';})(), 'randevu');
      state.apptSheet = { open: false, id: null };
      audit('randevu-red', id);
      save(); render();
      toast('Randevu iptal edildi.');
    },
    'rv-link': function () {
      var url = location.origin + location.pathname + '?view=randevu&biz=' + encodeURIComponent(state.rvBiz || 'e1');
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(url);
        } else {
          var ta = document.createElement('textarea');
          ta.value = url; document.body.appendChild(ta); ta.select();
          document.execCommand('copy'); ta.remove();
        }
        toast('Randevu bağlantısı kopyalandı.');
      } catch (e) {
        toast('Bağlantı: ' + url);
      }
    },
    'report-open': function (el) {
      state.report = { open: true, postId: el.dataset.id, reason: 'siyasi' };
      render();
    },
    'report-reason': function (el) {
      state.report.reason = el.dataset.r;
      render();
    },
    'report-cancel': function () {
      state.report = { open: false, postId: null, reason: 'siyasi' };
      render();
    },
    'report-send': function () {
      var r = state.report;
      if (!r.postId) { toast('Gönderi bulunamadı.'); return; }
      var varMi = state.reports.some(function (x) { return x.postId === r.postId; });
      if (varMi) { toast('Bu gönderiyi zaten bildirdin.'); state.report = { open: false, postId: null, reason: 'siyasi' }; render(); return; }
      state.reports.unshift({ id: 'r' + Date.now(), postId: r.postId, reason: r.reason, at: new Date().toISOString() });
      audit('sikayet', r.postId + ' · ' + r.reason);
      state.report = { open: false, postId: null, reason: 'siyasi' };
      save(); render();
      toast('Bildirimin moderasyon kuyruğuna düştü.');
    },
    'adm-rep-keep': function (el) {
      var id = el.dataset.id;
      state.reports = state.reports.filter(function (x) { return x.id !== id; });
      audit('bildirim-reddi', id);
      save(); render();
      toast('Bildirim reddedildi, içerik yayında kaldı.');
    },
    'adm-rep-remove': function (el) {
      var id = el.dataset.id;
      var r = state.reports.filter(function (x) { return x.id === id; })[0];
      if (!r) { toast('Bildirim bulunamadı.'); return; }
      var post = state.posts.filter(function (x) { return x.id === r.postId; })[0];
      if (!post) { toast('Gönderi bulunamadı.'); return; }
      post.hidden = true;
      var no = 'DL-' + Date.now().toString(36).toUpperCase();
      state.evidence.unshift({
        no: no,
        postId: post.id,
        author: post.author,
        reason: REASONS[r.reason] || r.reason,
        contentHash: simpleHash(post.text),
        at: new Date().toISOString(),
        ip: 'kayıt: sunucu tarafı (demo)',
        ua: String(navigator.userAgent || '').slice(0, 90),
        retainedUntil: new Date(Date.now() + 365 * 86400000).toISOString().slice(0, 10)
      });
      state.reports = state.reports.filter(function (x) { return x.id !== id; });
      state.moderation = state.moderation || {};
      audit('icerik-kaldirma', no + ' · ' + post.id);
      save(); render();
      toast('İçerik kaldırıldı, delil paketi ' + no + ' olarak saklandı.');
    },
    'adm-src-ok': function (el) {
      var id = el.dataset.id;
      var it = kaynakItems().filter(function (x) { return x.id === id; })[0];
      if (!it) { toast('Kayıt bulunamadı.'); return; }
      if (state.kaynakOk.indexOf(id) < 0) state.kaynakOk.push(id);
      state.official.unshift({
        id: 'o' + Date.now(),
        inst: it.source,
        kind: 'Belediye',
        cat: 'hizmet',
        area: 'ilce',
        urgent: false,
        when: 'az önce',
        title: it.title,
        text: 'Kaynağından aktarıldı. Ayrıntı ve güncel bilgi için kaynak bağlantısını açın.',
        source: { domain: it.domain, url: it.url }
      });
      save(); render();
      toast('Duyuru Resmî kanala alındı · kaynak etiketiyle yayınlandı.');
    },
    'adm-src-no': function (el) {
      var id = el.dataset.id;
      if (state.kaynakNo.indexOf(id) < 0) state.kaynakNo.push(id);
      save(); render();
      toast('Aktarım reddedildi.');
    },
    'adm-src-reset': function () {
      state.kaynakOk = [];
      state.kaynakNo = [];
      save(); render();
      toast('Onay/red kararları sıfırlandı.');
    },
    'adm-acc': function (el) {
      var k = el.dataset.k;
      state.acc.kurum[k] = (state.acc.kurum[k] === false) ? true : false;
      save(); render();
      toast('Kurum hesabı güncellendi.');
    },
    'adm-paid': function (el) {
      var k = el.dataset.k;
      state.acc.esnaf[k] = (state.acc.esnaf[k] === false) ? true : false;
      save(); render();
      toast('İşletme hesabı güncellendi.');
    },
    'sheet-open': function (el) { state.sheet = el.dataset.k || 'menu'; render(); },
    'sheet-close': function () { state.sheet = null; render(); },
    'scope': function (el) { state.scope = el.dataset.s; save(); render(); },
    'wide-tab': function (el) { state.wideTab = el.dataset.t; render(); },
    'filter': function (el) { state.filter = el.dataset.f; save(); render(); },

    'post-open': function () {
      if (!canWrite()) { toast('Doğrulanmamış hesaplar paylaşım yapamaz. Önce doğrulamayı tamamla.'); render(); return; }
      state.composer.open = true; render();
    },
    'verify-complete': function () {
      if (!state.user) return;
      state.user.verified = true;
      audit('dogrulama-tamam', state.user.email || '');
      save(); render();
      toast('Doğrulama tamamlandı · artık gönderi ve yorum yazabilirsin.');
    },
    'ev-open': function () {
      state.evForm.open = true;
      evDefaults(state.evForm);
      render();
    },
    'ev-form-cancel': function () {
      state.evForm = { open: false, title: '', date: '', time: '', place: '', note: '', who: 'Herkes' };
      render();
    },
    'ev-send': function () {
      var f = state.evForm;
      if (!f.title.trim()) { toast('Etkinliğe bir başlık yaz.'); return; }
      if (!f.date) { toast('Tarih seç.'); return; }
      if (!f.time) { toast('Saat seç.'); return; }
      if (!f.place.trim()) { toast('Buluşma noktası yaz (mahalle içi).'); return; }
      var all = (f.title + ' ' + f.note).trim();
      if (/seçim|parti|aday|oy ver|iktidar|muhalefet/i.test(all)) {
        toast('Siyasi içerik paylaşılamaz. Kural: parti, aday ve ideoloji yasak.');
        return;
      }
      var ev = {
        id: 'e' + Date.now(),
        title: f.title.trim().slice(0, 60),
        date: f.date, time: f.time,
        place: f.place.trim().slice(0, 60),
        note: f.note.trim().slice(0, 280),
        age: f.who === 'Herkes' ? '' : f.who,
        host: me().display, hostType: 'sakin', joined: 0, cap: null, mine: true,
        area: 'mahalle', ilce: state.hood.ilce, il: state.hood.il
      };
      state.events.unshift(ev);
      state.posts.unshift({
        id: 'p' + Date.now(), cat: 'etkinlik', scope: 'mahalle',
        author: me().display, account: '', time: 'şimdi',
        likes: 0, helps: 0, liked: false, helped: false,
        text: ev.title + (ev.note ? ' — ' + ev.note : ''),
        event: { when: evWhen(ev), place: ev.place },
        comments: []
      });
      state.evForm = { open: false, title: '', date: '', time: '', place: '', note: '', who: 'Herkes' };
      state.filter = 'hepsi';
      save(); render();
      toast('Etkinlik yayınlandı · akışta da görünüyor.');
    },
    'post-cancel': function () { state.composer.open = false; state.composer.text = ''; render(); },
    'comp-cat': function (el) { state.composer.cat = el.dataset.c; render(); },
    'post-send': function () {
      if (!canWrite()) {
        toast('Doğrulanmamış hesaplar akışa gönderi gönderemez. Önce doğrulamayı tamamla.');
        render();
        return;
      }
      if ((state.composer.mode || 'gonderi') === 'etkinlik') {
        var f = state.evForm;
        if (!f.title.trim()) { toast('Etkinliğe başlık yaz.'); return; }
        if (!f.date) { toast('Tarih seç.'); return; }
        if (!f.time) { toast('Saat seç.'); return; }
        if (!f.place.trim()) { toast('Buluşma noktası yaz.'); return; }
        if (/seçim|parti|aday|oy ver|iktidar|muhalefet/i.test(f.title + ' ' + f.note)) {
          toast('Siyasi içerik paylaşılamaz.');
          return;
        }
        var ev = {
          id: 'e' + Date.now(), title: f.title.trim().slice(0, 70),
          date: f.date, time: f.time, place: f.place.trim().slice(0, 60),
          note: f.note.trim().slice(0, 280),
          age: f.who === 'Herkes' ? '' : f.who,
          host: me().display, hostType: 'sakin', joined: 0, cap: null, mine: true,
          area: 'mahalle', ilce: state.hood.ilce, il: state.hood.il
        };
        state.events.unshift(ev);
        state.posts.unshift({
          id: 'p' + Date.now(), cat: 'etkinlik', scope: 'mahalle',
          author: me().display, account: '', time: 'şimdi',
          likes: 0, helps: 0, liked: false, helped: false,
          text: ev.title + (ev.note ? ' — ' + ev.note : ''),
          event: { when: evWhen(ev), place: ev.place },
          comments: []
        });
        state.evForm = evDefaults({ open: false, title: '', date: '', time: '', place: '', note: '', who: 'Herkes' });
        state.composer = { open: false, cat: 'duyuru', text: '', mode: 'gonderi' };
        state.scope = 'mahalle'; state.filter = 'hepsi';
        save(); render();
        toast('Etkinlik yayınlandı · akışta ve Etkinlikler sayfasında görünüyor.');
        return;
      }
      var t = (state.composer.text || '').trim();
      if (!t) { toast('Bir şey yazman gerekiyor.'); return; }
      if (/seçim|parti|aday|oy ver|iktidar|muhalefet/i.test(t)) {
        toast('Siyasi içerik paylaşılamaz. Kural: parti, aday ve ideoloji yasak.');
        return;
      }
      state.posts.unshift({
        id: 'p' + Date.now(), cat: state.composer.cat, scope: 'mahalle',
        author: me().display, account: '', time: 'şimdi', likes: 0, helps: 0,
        liked: false, helped: false, text: t, comments: []
      });
      state.composer = { open: false, cat: 'duyuru', text: '', mode: 'gonderi' };
      state.scope = 'mahalle';
      state.filter = 'hepsi';
      save(); render();
      toast('Paylaşıldı · ' + esc(state.hood.name) + '’deki ' + num(state.hood.verified) + ' komşuya gitti.');
    },
    'comp-mode': function (el) {
      state.composer.mode = el.dataset.m;
      if (el.dataset.m === 'etkinlik') evDefaults(state.evForm);
      render();
    },
    'off-mode': function (el) {
      state.offMode = el.dataset.m;
      if (el.dataset.m === 'etkinlik') evDefaults(state.offEv);
      render();
    },
    'ev-who': function (el) {
      var f = el.dataset.f === 'oev' ? state.offEv : state.evForm;
      f.who = el.dataset.w;
      render();
    },
    'like': function (el) {
      var p = find(state.posts, el.dataset.id);
      if (!p) return;
      p.liked = !p.liked; p.likes += p.liked ? 1 : -1;
      save(); render();
    },
    'help': function (el) {
      var p = find(state.posts, el.dataset.id);
      if (!p) return;
      p.helped = !p.helped; p.helps += p.helped ? 1 : -1;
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
      if (state.scope === 'ikinci') {
        toast('İkinci mahallede sınırlı yetki var; yorum yazamazsın.');
        render();
        return;
      }
      if (!canWrite()) {
        toast('Yorum yazmak için mahalle doğrulaması gerekir. Önce doğrulamayı tamamla.');
        render();
        return;
      }
      var id = el.dataset.id;
      var t = (state.drafts[id] || '').trim();
      if (!t) { toast('Yorum boş.'); return; }
      var p = find(state.posts, id);
      if (!p) return;
      p.comments.push({ author: me().display, text: t });
      state.drafts[id] = '';
      save(); render();
    },

    'sighting': function (el) {
      var l = find(state.lost, el.dataset.id);
      if (!l) return;
      l.sightings += 1;
      save(); render();
      toast('Gördüğün bildirildi. İlan sahibine haber gitti.');
    },
    'msg-lost': function (el) {
      var l = find(state.lost, el.dataset.id);
      toast((l ? l.name : 'İlan') + ' sahibine uygulama içi mesaj gönderildi (demo).');
    },
    'lost-new': function () { toast('İlan verme formu demoda kapalı.'); },
    'join-event': function (el) {
      var e = find(state.events, el.dataset.id);
      if (!e) return;
      if (e.cap && e.joined >= e.cap) {
        e.wait = (e.wait || 0) + 1;
        state.rsvps[e.id] = 'bekleme';
        save(); render();
        toast('Kontenjan dolu · bekleme listesine eklendin. Yer açılınca çağrılacaksın.');
        return;
      }
      state.rsvps[e.id] = 'gidiyorum';
      e.attended = true; e.joined += 1;
      save(); render();
      toast('Katıldın. Yer ve saat bilgisi e-posta ile gönderildi.');
    },
    'off-filter': function (el) { state.offFilter = el.dataset.c; save(); render(); },
    'hiz-filter': function (el) { state.hizFilter = el.dataset.g; save(); render(); },

    'pro-act': function (el) {
      var id = el.dataset.id;
      if (id === 'muhtar' || id === 'dernek') {
        toast('Kurumsal hesaba iletişim talebi gönderildi (demo).');
        return;
      }
      toast('Yol tarifi açıldı (demo).');
    },
    'invite': function () {
      var link = davetLink();
      var done = false;
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(link); done = true; }
      } catch (e) { done = false; }
      toast(done ? 'Davet linki kopyalandı.' : 'Davet linki: ' + link);
    },
    'reset': function () {
      try { localStorage.removeItem(KEY); } catch (e) {}
      state = fresh();
      render(); window.scrollTo(0, 0);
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

  function renderMres() {
    var box = document.getElementById('mres');
    if (box) box.innerHTML = mahalleResults();
  }

  document.addEventListener('input', function (e) {
    var el = e.target;
    var bind = el.getAttribute && el.getAttribute('data-bind');
    if (bind === 'composer') state.composer.text = el.value;
    else if (bind === 'draft') state.drafts[el.dataset.id] = el.value;
    else if (bind === 'mahalle') { state.join.q = el.value; renderMres(); }
    else if (bind === 'davet') state.join.davet = el.value;
    else if (bind === 'ev-title') state.evForm.title = el.value;
    else if (bind === 'ev-date') state.evForm.date = el.value;
    else if (bind === 'ev-time') state.evForm.time = el.value;
    else if (bind === 'ev-place') state.evForm.place = el.value;
    else if (bind === 'ev-note') state.evForm.note = el.value;
    else if (bind === 'adm-code') state.admin.code = el.value;
    else if (bind === 'msgdraft') state.msgDraft = el.value;
    else if (bind === 'durum-kod') state.durumKod = el.value;
    else if (bind.indexOf('site-') === 0 && bind.length > 5) {
      var key = bind.slice(5);
      var site = siteOf(bizId()) || siteDefaults();
      site[key] = key === 'slug' ? slugify(el.value) : el.value;
      state.sites[bizId()] = site;
    }
    else if (bind === 'search-q') {
      state.search.q = el.value;
      var sr = document.getElementById('searchres');
      if (sr) sr.innerHTML = searchResults();
    }
    else if (bind === 'biz-q') {
      state.bizQ = el.value;
      var hl = document.getElementById('hizlist'); if (hl) hl.innerHTML = bizHizList();
      var sl = document.getElementById('shoplist'); if (sl) sl.innerHTML = bizShopList();
      var bc = document.getElementById('bizcount'); if (bc) bc.textContent = bizFindCount() + ' işletme';
    }
    else if (bind === 'g-name') state.grupForm.name = el.value;
    else if (bind === 'g-desc') state.grupForm.desc = el.value;
    else if (bind === 'grup-kod') state.grupKodPrefill = el.value;
    else if (bind === 'biz-davet-no') state.bizDavetNo = el.value;
    else if (bind === 'yeni-sakin-ad') state.yeniSakinAd = el.value;
    else if (bind.indexOf('g-') === 0 && bind.length > 2) state.grupF[bind.slice(2)] = el.value;
    else if (bind === 'bh-open' || bind === 'bh-close') {
      if (!bizAction('ayarlar')) return;
      if (!state.bizHours[bizId()]) state.bizHours[bizId()] = {};
      state.bizHours[bizId()][bind === 'bh-open' ? 'open' : 'close'] = el.value;
      save();
    }
    else if (bind === 'bizev-title') state.bizEvForm.title = el.value;
    else if (bind === 'bizev-date') state.bizEvForm.date = el.value;
    else if (bind === 'bizev-time') state.bizEvForm.time = el.value;
    else if (bind === 'bizev-place') state.bizEvForm.place = el.value;
    else if (bind === 'bizev-note') state.bizEvForm.note = el.value;
    else if (bind === 'talep-title') state.talepForm.title = el.value;
    else if (bind === 'talep-note') state.talepForm.note = el.value;
    else if (bind === 'gb-note') state.gbForm.note = el.value;
    else if (bind === 'ilan-title') state.ilanForm.title = el.value;
    else if (bind === 'ilan-hours') state.ilanForm.hours = el.value;
    else if (bind === 'ilan-note') state.ilanForm.note = el.value;
    else if (bind === 'per-no') state.perNo = el.value;
    else if (bind === 'per-rol') state.perRol = el.value;
    else if (bind === 'gorev-title') state.gorevTitle = el.value;
    else if (bind === 'is-musteri') state.isForm.musteri = el.value;
    else if (bind === 'is-is') state.isForm.is = el.value;
    else if (bind === 'is-fiyat') state.isForm.fiyat = el.value;
    else if (bind === 'off-title') state.offForm.title = el.value;
    else if (bind === 'off-text') state.offForm.text = el.value;
    else if (bind === 'promo-text') state.promoText = el.value;
    else if (bind === 'oev-title') state.offEv.title = el.value;
    else if (bind === 'oev-date') state.offEv.date = el.value;
    else if (bind === 'oev-time') state.offEv.time = el.value;
    else if (bind === 'oev-place') state.offEv.place = el.value;
    else if (bind === 'oev-note') state.offEv.note = el.value;
    else if (bind === 'oev-cap') state.offEv.cap = el.value;
    else if (bind === 'adm-q') {
      state.admin.q = el.value;
      state.admin.page = 0;
      var admBox = document.getElementById('adm-list');
      if (admBox) admBox.innerHTML = admList();
    }
  });

  document.addEventListener('change', function (e) {
    var el = e.target;
    var bind = el && el.getAttribute && el.getAttribute('data-bind');
    if (bind === 'gorev-kime') { state.gorevKime = el.value; return; }
    if (bind === 'biz-kind') { state.bizKind = el.value; render(); return; }
    if (bind === 'adm-il') {
      state.admin.il = el.value;
      state.admin.page = 0;
      render();
      return;
    }
    var key = el && el.getAttribute && el.getAttribute('data-toggle');
    if (!key) return;
    state.settings[key] = e.target.checked;
    save();
    toast(e.target.checked ? 'Açıldı.' : 'Kapatıldı.');
    render();
  });

  document.addEventListener('keydown', function (e) {
    var t = e.target || {};
    var tag = (t.tagName || '').toLowerCase();
    var typing = tag === 'input' || tag === 'textarea' || tag === 'select' || t.isContentEditable;
    if ((e.metaKey || e.ctrlKey) && (e.key === 'k' || e.key === 'K')) {
      e.preventDefault();
      openSearch();
      return;
    }
    if (e.key === 'Escape') {
      if (state.search.open) { state.search.open = false; render(); return; }
      if (state.shortcuts.open) { state.shortcuts.open = false; render(); return; }
      if (state.tour.on) { state.tour.on = false; render(); return; }
      if (state.sheet) { state.sheet = null; render(); return; }
    }
    if (typing) return;
    if (e.key === '/') { e.preventDefault(); openSearch(); }
    else if (e.key === '?') { state.shortcuts.open = !state.shortcuts.open; render(); }
    else if (e.key === 'a' || e.key === 'A') { state.view = 'feed'; render(); window.scrollTo(0, 0); }
    else if (e.key === 'o' || e.key === 'O') {
      state.view = bizMode() ? 'isletme' : isKurum() ? 'kurum' : 'modullerim';
      render(); window.scrollTo(0, 0);
    }
    else if (e.key === 'p' || e.key === 'P') { state.view = 'profile'; render(); window.scrollTo(0, 0); }
    else if ((e.key === 'n' || e.key === 'N') && state.view === 'feed') {
      var nb = document.querySelector('[data-bind="composer"]');
      if (nb) { nb.focus(); try { nb.scrollIntoView({ block: 'center' }); } catch (err) {} }
    }
  });

  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Enter') return;
    var el = e.target;
    if (el.getAttribute && el.getAttribute('data-bind') === 'search-q') {
      var first = document.querySelector('#searchres [data-action="search-go"]');
      if (first) { e.preventDefault(); first.click(); }
    }
    if (el.getAttribute && el.getAttribute('data-bind') === 'draft') {
      var btn = document.querySelector('[data-action="comment-send"][data-id="' + el.dataset.id + '"]');
      if (btn) { e.preventDefault(); ACTIONS['comment-send']({ dataset: { id: el.dataset.id } }); }
    }
    if (el.getAttribute && el.getAttribute('data-bind') === 'join-code') {
      var b = document.querySelector('[data-action="email-verify"]');
      if (b) { e.preventDefault(); ACTIONS['email-verify'](); }
    }
    if (el.getAttribute && el.getAttribute('data-bind') === 'email') {
      var eb = document.querySelector('[data-action="email-send"]');
      if (eb) { e.preventDefault(); ACTIONS['email-send'](); }
    }
    if (el.getAttribute && el.getAttribute('data-bind') === 'davet') {
      var db = document.querySelector('[data-action="verify-davet"]');
      if (db) { e.preventDefault(); ACTIONS['verify-davet'](); }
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
      if (saved) { state = saved; save(); }
    }
    if (q.get('site')) {
      var sp = decSite(q.get('site'));
      if (sp) { state.sitePage = sp; state.view = 'site'; }
    }
    if (q.has('demo') && !state.user) demoLogin();
      if (q.get('role')) {
        var rl = q.get('role');
        if (rl === 'isletme') rl = 'isletme:e1';
        if (rl === 'isletme2') rl = 'isletme:e5';
        if (rl.indexOf('isletme:') === 0) {
          var bid = rl.split(':')[1];
          if (!setBizOwnerDemo(bid)) state.user = clone(DEMO_ACCOUNTS.sakin);
          if (q.get('view')) state.view = q.get('view');
        } else {
          var demoAcc = DEMO_ACCOUNTS[rl] || DEMO_ACCOUNTS.sakin;
          state.user = clone(demoAcc);
          state.demoRole = rl;
          state.yonetimBiz = null;
          if (demoAcc.ownerBiz) { state.yonetimBiz = demoAcc.ownerBiz; state.rvBiz = demoAcc.ownerBiz; state.rvBizStaff = null; }
          var demoMgr = DEMO_MANAGER[rl];
          if (demoMgr) state.yonetimBiz = demoMgr.biz;
          state.view = q.get('view') || ((demoAcc.ownerBiz || demoMgr) ? 'isletme'
            : rl === 'personel' ? 'modullerim'
              : (rl === 'kurum' || rl === 'muhtar') ? 'kurum'
                : (rl === 'site' || rl === 'veli' || rl === 'ogretmen') ? 'gruplar' : 'feed');
        }
      }
      if (state.user) autoBizContext();

    if (q.get('mah')) {
      var hh = buildHood(q.get('mah'), q.get('ilce') || 'Kadıköy', q.get('il') || 'İstanbul');
      state.hood = hh;
      state.posts = seedPosts(hh);
      if (!hh.pilot) {
        state.lost = []; state.events = []; state.official = [];
        state.queue = { pending: 0, quota: 2, used: 0, code: null };
      }
      if (!state.user) state.user = { email: 'demo@ornek.com', display: 'Demo K.', account: 'sakin', since: 'bugün' };
      state.view = q.get('view') || 'feed';
    }
    if (q.get('view') && state.user) state.view = q.get('view');
    if (q.get('grupkod') && state.user) { state.grupKodPrefill = q.get('grupkod'); state.view = 'gruplar'; }
    if (q.get('scope')) state.scope = q.get('scope');
    if (q.get('biz')) state.rvBiz = q.get('biz');
    else if (state.user && state.user.bizId) state.rvBiz = state.user.bizId;
    if (q.get('service')) rvFor(q.get('biz') || 'e1').service = q.get('service');
    if (q.get('day')) rvFor(q.get('biz') || 'e1').day = q.get('day');
    if (q.get('time')) rvFor(q.get('biz') || 'e1').time = q.get('time');
    if (q.get('kod')) { state.durumKod = q.get('kod'); state.durumSonuc = q.get('kod'); }
    if (q.get('wtab')) state.wideTab = q.get('wtab');
    if (q.get('menu')) state.sheet = 'menu';
    if (q.get('sheet')) state.sheet = q.get('sheet');
    if (q.get('ev')) { state.view = 'etkinlik'; state.evForm.open = true; evDefaults(state.evForm); }
    if (q.get('omode')) state.offMode = q.get('omode');
    if (q.get('comp')) {
      state.composer.open = true;
      state.composer.mode = q.get('comp');
      if (q.get('comp') === 'etkinlik') evDefaults(state.evForm);
    }
    if (q.get('admin')) {
      state.view = 'admin';
      if (q.get('atab')) state.admin.tab = q.get('atab');
      loadMahalle();
    }
    if (q.has('join')) { state.step = 1; state.view = 'join'; loadMahalle(); }
    if (q.get('mq')) { state.join.q = q.get('mq'); state.step = 1; state.view = 'join'; loadMahalle(); }
    if (q.get('davet')) {
      state.join.davet = q.get('davet');
      state.view = 'join';
      state.step = 3;
      if (davetOk(state.join.davet)) state.join.verified = true;
      loadMahalle();
    }
    if (q.get('step')) state.step = Math.max(1, Math.min(3, parseInt(q.get('step'), 10) || 1));
    if ((state.view !== 'welcome' && state.view !== 'join' && state.view !== 'admin') && !state.user) state.view = 'welcome';
    render();
    if (state.user) loadMahalle();

    if ('serviceWorker' in navigator && location.protocol === 'https:') {
      navigator.serviceWorker.register('sw.js').catch(function () {});
    }
    try {
      if (!sessionStorage.getItem('mh.reload') && typeof fetch === 'function') {
        fetch('version.json', { cache: 'no-store' })
          .then(function (r) { return r.json(); })
          .then(function (v) {
            if (v && v.v && window.MAHALLEM_VERSION && v.v !== window.MAHALLEM_VERSION) {
              sessionStorage.setItem('mh.reload', '1');
              location.reload();
            }
          })
          .catch(function () {});
      }
    } catch (e) { /* file:// kısıtı */ }
  })();
})();
