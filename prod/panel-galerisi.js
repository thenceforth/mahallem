(function () {
  "use strict";
  var I = {
    home: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m3 10 9-7 9 7v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M9 21v-7h6v7"/></svg>',
    pin: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>',
    bank: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m3 9 9-5 9 5"/><path d="M5 10v8M9.5 10v8M14.5 10v8M19 10v8M3 21h18"/></svg>',
    store: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 9 5 4h14l2 5"/><path d="M3 9h18v11H3z"/><path d="M8 20v-6h8v6"/></svg>',
    users: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>',
    message: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15a4 4 0 0 1-4 4H8l-5 3V7a4 4 0 0 1 4-4h10a4 4 0 0 1 4 4z"/></svg>',
    bell: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9"/><path d="M10 21h4"/></svg>',
    user: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/></svg>',
    search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></svg>',
    send: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m22 2-7 20-4-9-9-4Z"/><path d="M22 2 11 13"/></svg>',
    refresh: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 11a8 8 0 1 0-2.3 5.7"/><path d="M20 4v7h-7"/></svg>',
    calendar: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 11h18"/></svg>',
    shield: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 3 5 6v5c0 5 3.5 8 7 10 3.5-2 7-5 7-10V6Z"/><path d="m9 12 2 2 4-4"/></svg>',
    layers: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m12 3 9 5-9 5-9-5z"/><path d="m3 12 9 5 9-5"/><path d="m3 16 9 5 9-5"/></svg>',
    trend: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m3 17 6-6 4 4 8-8"/><path d="M15 7h6v6"/></svg>',
    plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 5v14M5 12h14"/></svg>',
    desktop: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="13" rx="2"/><path d="M8 21h8M12 17v4"/></svg>',
    mobile: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="7" y="2" width="10" height="20" rx="2"/><path d="M11 18h2"/></svg>',
    both: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="5" width="13" height="10" rx="1.5"/><rect x="16" y="9" width="6" height="11" rx="1.5"/></svg>',
    check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="m5 12 4 4L19 6"/></svg>'
  };
  function ic(n) { return I[n] || I.home; }
  var META = [
    { id: "p1", num: "P1", name: "Komuta şeridi", label: "Dengeli kontrol paneli", tag: "Dengeli", desc: "KPI şeridi, akış ve sağ eylem sütunu dengede. Panel hissini korur, akışı görünür tutar.", traits: ["KPI şeridi", "Akış + eylem sütunu", "Sol menü"] },
    { id: "p2", num: "P2", name: "Görev masası", label: "Operasyon paneli", tag: "Operasyon", desc: "Akış ve görev listesi yan yana. Panel, bugünün işlerini ve bekleyen aksiyonları öne çıkarır.", traits: ["Görev listesi", "Akış", "Sekmeler"] },
    { id: "p3", num: "P3", name: "Mahalle sağlığı", label: "İçgörü paneli", tag: "İçgörü", desc: "Mahalle sağlık skoru ve trendler üstte; akış altta. Durum takibi ve bilinçli karar için daha sakin bir panel.", traits: ["Sağlık skoru", "Trendler", "İçgörü"] },
    { id: "p4", num: "P4", name: "Kurum kokpiti", label: "İşletme / kurum paneli", tag: "Kurum", desc: "İşletme veya kurum bağlamına odaklanır: erişim, etkileşim, duyuru ve profil tamamlama.", traits: ["Kurum bağlamı", "Duyuru", "Profil kontrolü"] },
    { id: "p5", num: "P5", name: "Widget panosu", label: "Modüler panel", tag: "Modüler", desc: "Metrikler ve araçlar widget ızgarasında. Akış altta tam genişlikte; paneller kullanıcıya göre düzenlenebilir.", traits: ["Widget grid", "Tam genişlik akış", "Modüler"] },
    { id: "p6", num: "P6", name: "Mobil kokpit", label: "Mobil öncelikli panel", tag: "Mobil", desc: "Telefonda kolay kullanılan KPI kartları, hızlı eylemler ve sade akış. Masaüstünde ortalanmış kompakt panel.", traits: ["Hızlı eylemler", "Mobil öncelik", "Tek sütun"] }
  ];
  var state = { active: "p1", device: window.innerWidth < 900 ? "mobile" : "both" };
  var root = document.getElementById("panel-gallery");
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function activeMeta() { return META.filter(function (m) { return m.id === state.active; })[0] || META[0]; }
  function av(txt) { return '<span class="pd-av">' + esc(txt) + '</span>'; }
  function bizCtx(m) { return m.id === "p4"; }
  function pageTitle(m) {
    if (m.id === "p2") return "Görev masası";
    if (m.id === "p3") return "Mahalle sağlığı";
    if (m.id === "p4") return "Mahallemiz.net paneli";
    if (m.id === "p5") return "Widget panosu";
    if (m.id === "p6") return "Mahalle kokpiti";
    return "Mahalle kontrol paneli";
  }
  function contextText(m) { return bizCtx(m) ? "Mahallemiz.net" : "Sahil"; }
  function contextSub(m) { return bizCtx(m) ? "İşletme sahibi · Kurum modu" : "Sakin · Ana mahalle"; }
  function kpiData(m) {
    if (m.id === "p4") return [
      ["trend", "Erişim", "8.420", "+18%"], ["message", "Etkileşim", "642", "+9%"], ["bell", "Duyuru", "4", "2 yeni"], ["users", "Takipçi", "1.248", "+6%"]
    ];
    return [
      ["users", "Mahalle sakini", "1.248", "+12"], ["layers", "Bu hafta paylaşım", "38", "+8"], ["store", "Yerel işletme", "12", "+2"], ["bank", "Kurum hesabı", "3", "sabit"]
    ];
  }
  function kpisHtml(m) {
    return '<div class="pd-kpis">' + kpiData(m).map(function (k) {
      return '<div class="pd-kpi"><div class="pd-kpi-top"><span class="pd-kpi-ic">' + ic(k[0]) + '</span><em class="' + (k[3] === "sabit" ? "neg" : "") + '">' + k[3] + '</em></div><small>' + esc(k[1]) + '</small><b>' + k[2] + '</b></div>';
    }).join("") + '</div>';
  }
  function healthHtml() {
    return '<div class="pd-healthcard"><div class="pd-ring"><div style="position:relative;z-index:1"><b>86</b><small>/100</small></div></div><div class="pd-healthcopy"><h3>Mahalle sağlığı iyi</h3><p>Katılım ve dayanışma geçen haftaya göre yükseldi. Etkinlik duyuruları akışı canlandırıyor.</p></div><div class="pd-healthstats"><div><b>+12%</b><small>Katılım</small></div><div><b>38</b><small>Paylaşım</small></div><div><b>92%</b><small>Yanıt</small></div></div></div>';
  }
  function widgetsHtml() {
    var ws = [
      ["Bölge özeti", "1.248 sakin · 12 işletme", "trend"],
      ["Son 7 gün", "38 paylaşım · 164 yorum", "layers"],
      ["Etkinlikler", "3 yaklaşan buluşma", "calendar"],
      ["Bekleyen işler", "5 görev · 2 onay", "check"],
      ["Kurum duyuruları", "2 yeni resmî duyuru", "bank"],
      ["Hızlı erişim", "Davet · duyuru · anket", "plus"]
    ];
    return '<div class="pd-widgetgrid">' + ws.map(function (w) {
      return '<div class="pd-widget"><div class="pd-widget-top"><b>' + w[0] + '</b>' + ic(w[2]) + '</div><p>' + w[1] + '</p><div class="pd-mini-bar"><i style="width:' + (38 + Math.floor(Math.random() * 45)) + '%"></i></div></div>';
    }).join("") + '</div>';
  }
  function quickHtml() {
    return '<div class="pd-quick"><button><b>' + ic("message") + '</b>Duyuru</button><button><b>' + ic("layers") + '</b>Anket</button><button><b>' + ic("calendar") + '</b>Etkinlik</button><button><b>' + ic("users") + '</b>Davet</button></div>';
  }
  function composerHtml(m) {
    return '<div class="pd-composer">' + av("AÖ") + '<span class="pd-composer-txt"><b>' + esc(contextText(m)) + ' mahallesine yaz…</b> · İl geneli</span><span class="pd-send">' + ic("send") + '</span></div>';
  }
  function bizComposerHtml() {
    return '<div class="pd-biz-composer"><h3>Mahallemiz.net adına duyuru</h3><p>İşletme profilin ve kampanyan mahalle akışında görünür.</p><div class="pd-biz-input">Duyuru veya kampanya metni yaz…</div></div>';
  }
  function sectionTabsHtml() { return '<div class="pd-sectiontabs"><span class="on">Akış</span><span>Görevler</span><span>Raporlar</span></div>'; }
  function postOfficial() { return '<article class="pd-post pd-post--official"><div class="pd-post-head">' + av("TB") + '<div class="pd-post-b"><b>Test Belediyesi <span class="pd-badge">Resmî</span></b><small>Duyuru · 3 saat önce</small></div></div><h3 class="pd-post-title">Park düzenlemesi hakkında bilgilendirme</h3><p class="pd-post-text">Sahil parkında yürüyüş yolları ve aydınlatma yenileniyor. Çalışma boyunca alternatif giriş kullanılacak.</p><div class="pd-post-foot"><span>' + ic("message") + ' Yorumlar</span><span>' + ic("shield") + ' Şikâyet</span></div></article>'; }
  function postNeighbor() { return '<article class="pd-post"><div class="pd-post-head">' + av("MK") + '<div class="pd-post-b"><b>Merve K. <span class="pd-badge">Komşu</span></b><small>Sahil · 12 dk önce</small></div></div><h3 class="pd-post-title">Cumartesi çocuklar için park etkinliği</h3><p class="pd-post-text">Katılmak isteyen komşular yorumda buluşalım.</p><div class="pd-post-foot"><span>' + ic("message") + ' Yorumlar</span><span>' + ic("calendar") + ' Etkinlik</span></div></article>'; }
  function postPoll() { return '<article class="pd-post"><div class="pd-post-head">' + av("AÖ") + '<div class="pd-post-b"><b>Mahalle anketi</b><small>2 saat önce · 42 oy</small></div></div><h3 class="pd-post-title">Hangi etkinliği görmek istersiniz?</h3><div class="pd-poll"><div class="pd-poll-row"><i style="width:54%"></i><span>Kahve buluşması</span><span>54%</span></div><div class="pd-poll-row"><i style="width:31%"></i><span>Çocuk atölyesi</span><span>31%</span></div><div class="pd-poll-row"><i style="width:15%"></i><span>Sokak temizliği</span><span>15%</span></div></div></article>'; }
  function feedHtml() { return '<div class="pd-feed">' + postOfficial() + postNeighbor() + postPoll() + '</div>'; }
  function tasksHtml() { return '<div class="pd-card pd-tasks"><div class="pd-card-head"><h3>Bugünün işleri</h3><span>5 açık</span></div><div class="pd-task"><span class="pd-check done"></span><div><b>Park etkinliği duyurusunu onayla</b><small>Merve K. · 10 dk</small></div></div><div class="pd-task"><span class="pd-check"></span><div><b>Haftalık mahalle özetini hazırla</b><small>Cuma 18.00</small></div></div><div class="pd-task"><span class="pd-check"></span><div><b>Yeni işletme başvurusunu incele</b><small>3 belge bekliyor</small></div></div></div>'; }
  function railWidgetsHtml() { return '<div class="pd-railwidgets"><div class="pd-card"><div class="pd-card-head"><h3>Bölge istatistikleri</h3><span>Bu hafta</span></div><div class="pd-line"><span>Sakin</span><b>1.248</b></div><div class="pd-line"><span>Onaylı</span><b>932</b></div><div class="pd-line"><span>Yeni üye</span><b>+14</b></div></div><div class="pd-card"><div class="pd-card-head"><h3>Yaklaşan</h3><span>3 etkinlik</span></div><div class="pd-line"><span>Park buluşması</span><b>14 Ara</b></div><div class="pd-line"><span>Çocuk atölyesi</span><b>21 Ara</b></div><div class="pd-line"><span>Kahve sohbeti</span><b>28 Ara</b></div></div><div class="pd-card pd-insight"><div class="pd-card-head"><h3>İçgörü</h3><span>7 gün</span></div><div class="pd-line"><span>Katılım</span><b>+12%</b></div><div class="pd-line"><span>Yanıt süresi</span><b>2.4 sa</b></div><div class="pd-line"><span>Etkinlik ilgisi</span><b>Yüksek</b></div></div></div>'; }
  function checklistHtml() { return '<div class="pd-card pd-checklist"><div class="pd-card-head"><h3>Profil tamamlama</h3><span>4/5</span></div><div class="pd-check-row"><span class="pd-check done"></span><b>İşletme adı</b><span class="pd-badge-ok">Tamam</span></div><div class="pd-check-row"><span class="pd-check done"></span><b>Adres</b><span class="pd-badge-ok">Tamam</span></div><div class="pd-check-row"><span class="pd-check done"></span><b>Web sitesi</b><span class="pd-badge-ok">Tamam</span></div><div class="pd-check-row"><span class="pd-check done"></span><b>Fotoğraf</b><span class="pd-badge-ok">Tamam</span></div><div class="pd-check-row"><span class="pd-check"></span><b>Çalışma saatleri</b><span>Ekle</span></div></div>'; }
  function sideHtml() {
    var nav = [["layers", "Panel", "on"], ["home", "Akış"], ["calendar", "Görevler"], ["trend", "Raporlar"], ["message", "Mesajlar"]];
    return '<aside class="pd-side"><div class="pd-brand"><span class="pd-mark">M</span><span>Mahallemiz</span></div><nav class="pd-nav">' + nav.map(function (n) { return '<button class="' + (n[2] || "") + '">' + ic(n[0]) + '<span>' + n[1] + '</span></button>'; }).join("") + '</nav><div class="pd-ctx">' + av("AÖ") + '<div><b>Sahil</b><small>Sakin · Ana mahalle</small></div>' + ic("refresh") + '</div><div class="pd-user">' + av("AÖ") + '<div><b>Alper Ö.</b><small>Sahil · MH-932212</small></div></div></aside>';
  }
  function topHtml(m) {
    return '<header class="pd-top"><div class="pd-title"><p class="pd-eyebrow">' + (bizCtx(m) ? "İşletme bağlamı · Mahallemiz.net" : "Sahil · kapsam") + '</p><h1>' + esc(pageTitle(m)) + '</h1><p>' + (bizCtx(m) ? "Erişim, etkileşim ve duyuruları tek kokpitten yönet." : "Mahalle nabzı, görevler ve akış tek panelde.") + '</p></div><nav class="pd-topnav">' + [["Panel", "on"], ["Akış"], ["Görevler"], ["Raporlar"], ["Mesajlar"]].map(function (n) { return '<button class="' + (n[1] || "") + '">' + n[0] + '</button>'; }).join("") + '</nav><div class="pd-top-actions">' + '<span class="pd-context-label">' + (bizCtx(m) ? "İşletme modu" : "Sakin") + '</span><div class="pd-topctx">' + av("AÖ") + '<div><b>' + esc(contextText(m)) + '</b><small>' + esc(contextSub(m)) + '</small></div>' + ic("refresh") + '</div><span class="pd-icon-btn">' + ic(bizCtx(m) ? "bell" : "search") + '</span></div></header>';
  }
  function desktopHtml(m) {
    return '<div class="browser"><div class="browser-bar"><span class="browser-dots"><i></i><i></i><i></i></span><span class="browser-url">mahallemiz.net / panel</span></div><div class="pd" data-variant="' + m.id + '"><div class="pd-app">' + sideHtml() + '<div class="pd-wrap">' + topHtml(m) + '<div class="pd-scroll">' + kpisHtml(m) + healthHtml() + widgetsHtml() + quickHtml() + bizComposerHtml() + '<div class="pd-content"><main class="pd-primary">' + sectionTabsHtml() + composerHtml(m) + feedHtml() + '</main><aside class="pd-secondary">' + tasksHtml() + railWidgetsHtml() + checklistHtml() + '</aside></div></div></div></div></div></div>';
  }
  function mobileHtml(m) {
    var posts = (postOfficial() + postNeighbor()).replace(/pd-post/g, "pmd-post").replace(/pd-post-head/g, "pmd-post-head").replace(/pd-post-b/g, "pmd-post-b").replace(/pd-post-title/g, "pmd-post-title").replace(/pd-post-text/g, "pmd-post-text").replace(/pd-post-foot/g, "pmd-post-foot");
    return '<div class="phone"><div class="phone-screen"><div class="pd" data-variant="' + m.id + '" style="height:100%"><div class="pmd"><div class="pmd-top"><div class="pmd-brand"><span class="pd-mark">M</span><span>Mahallemiz</span></div><div class="pmd-top-actions"><span class="pmd-icon">' + ic("search") + '</span>' + av("AÖ") + '<span class="pmd-icon">☰</span></div></div><div class="pmd-scroll"><div class="pmd-context">' + av("AÖ") + '<div><b>' + esc(contextText(m)) + '</b><small>' + esc(contextSub(m)) + ' · İl geneli</small></div>' + ic("refresh") + '</div><div class="pmd-kpis">' + kpiData(m).slice(0,3).map(function (k) { return '<div class="pmd-kpi"><small>' + esc(k[1]) + '</small><b>' + k[2] + '</b><em>' + k[3] + '</em></div>'; }).join("") + '</div><div class="pmd-health"><div class="pd-ring"><div style="position:relative;z-index:1"><b>86</b></div></div><div><b>Mahalle sağlığı iyi</b><small>Katılım yükseliyor · +12%</small></div></div><div class="pmd-widgets"><div class="pmd-widget"><b>Bu hafta</b><span>38 paylaşım</span></div><div class="pmd-widget"><b>Yaklaşan</b><span>3 etkinlik</span></div><div class="pmd-widget"><b>Görevler</b><span>5 açık</span></div><div class="pmd-widget"><b>Kurumlar</b><span>3 hesap</span></div></div><div class="pmd-quick"><button><b>' + ic("message") + '</b>Duyuru</button><button><b>' + ic("layers") + '</b>Anket</button><button><b>' + ic("calendar") + '</b>Etkinlik</button><button><b>' + ic("users") + '</b>Davet</button></div><div class="pmd-biz"><h3>Mahallemiz.net adına duyuru</h3><p>İşletme profilini ve kampanyanı mahalle akışında paylaş.</p></div><div class="pmd-head"><div><p class="pmd-eyebrow">' + (bizCtx(m) ? "İşletme bağlamı" : "Sahil · kapsam") + '</p><h1>' + esc(pageTitle(m)) + '</h1><p>' + (bizCtx(m) ? "Erişim ve etkileşimi yönet." : "Mahalle akışı ve görevler.") + '</p></div></div><div class="pmd-tasks"><h3>Bugünün işleri</h3><div class="pd-task"><span class="pd-check done"></span><div><b>Park etkinliği duyurusu</b><small>Onay bekliyor</small></div></div><div class="pd-task"><span class="pd-check"></span><div><b>Haftalık özet</b><small>Cuma 18.00</small></div></div></div><div class="pmd-composer">' + av("AÖ") + '<span><b>' + esc(contextText(m)) + ' mahallesine yaz…</b></span><span class="pmd-send">' + ic("send") + '</span></div><div class="pmd-feed">' + posts + '</div></div><nav class="pmd-bottom"><span class="on">' + ic("layers") + 'Panel</span><span>' + ic("home") + 'Akış</span><span>' + ic("store") + 'İşletmeler</span><span>' + ic("message") + 'Mesajlar</span><span>' + ic("user") + 'Profil</span></nav></div></div></div></div></div>';
  }
  function infoHtml(m) {
    return '<div class="ghead"><div><h2><span>' + m.num + '</span>' + esc(m.name) + '</h2><p>' + esc(m.desc) + '</p><div class="gmeta"><span class="metalabel"><b>Yapı:</b> ' + m.traits.map(function (t) { return '<span class="trait">' + esc(t) + '</span>'; }).join(" ") + '</span><span class="metalabel"><b>Palet:</b> sabit Zeytin</span></div></div><span class="gtag">' + esc(m.tag) + '</span></div>';
  }
  function tabsHtmlGallery() {
    return '<div class="gtabs" aria-label="Panel varyasyonları">' + META.map(function (m) {
      return '<button type="button" class="gtab' + (m.id === state.active ? " on" : "") + '" data-panel-tab="' + m.id + '"><b>' + m.num + '</b>' + esc(m.name) + '</button>';
    }).join("") + '</div>';
  }
  function deviceToggle() {
    return '<div class="device-toggle" role="group" aria-label="Önizleme"><button type="button" data-device="desktop" class="' + (state.device === "desktop" ? "on" : "") + '">' + ic("desktop") + ' Masaüstü</button><button type="button" data-device="both" class="' + (state.device === "both" ? "on" : "") + '">' + ic("both") + ' Yan yana</button><button type="button" data-device="mobile" class="' + (state.device === "mobile" ? "on" : "") + '">' + ic("mobile") + ' Mobil</button></div>';
  }
  function render() {
    var m = activeMeta();
    var preview = state.device === "desktop" ? desktopHtml(m) : state.device === "mobile" ? '<div class="phone-wrap">' + mobileHtml(m) + '</div>' : '<div class="gboth"><div class="gboth-col"><span class="gboth-label">Masaüstü</span><div class="gboth-desktop">' + desktopHtml(m) + '</div></div><div class="gboth-col"><span class="gboth-label">Mobil</span><div class="gboth-mobile">' + mobileHtml(m) + '</div></div></div>';
    root.innerHTML = tabsHtmlGallery() + '<section class="gshell">' + infoHtml(m) + deviceToggle() + '<div class="gstage"><div class="gpreview">' + preview + '</div></div><p class="gdesignnote"><b>Kontrol paneli yönünden türedi.</b> Renk paleti sabit; metrik hiyerarşisi, görev/akış dengesi, widget düzeni ve mobil yerleşim değişiyor. Beğendiğin paneli söyle; tüm siteyi bu yapıya taşıyalım.</p></section>';
    document.querySelectorAll("[data-panel-tab]").forEach(function (b) { b.onclick = function () { state.active = b.dataset.panelTab; history.replaceState(null, "", "#" + state.active); render(); }; });
    document.querySelectorAll("[data-device]").forEach(function (b) { b.onclick = function () { state.device = b.dataset.device; render(); }; });
  }
  var initial = (location.hash || "").replace("#", "");
  if (META.some(function (m) { return m.id === initial; })) state.active = initial;
  window.addEventListener("hashchange", function () { var h = (location.hash || "").replace("#", ""); if (META.some(function (m) { return m.id === h; })) { state.active = h; render(); } });
  render();
})();
