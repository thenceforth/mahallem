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
    desktop: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="13" rx="2"/><path d="M8 21h8M12 17v4"/></svg>',
    mobile: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="7" y="2" width="10" height="20" rx="2"/><path d="M11 18h2"/></svg>',
    both: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="5" width="13" height="10" rx="1.5"/><rect x="16" y="9" width="6" height="11" rx="1.5"/></svg>',
    layers: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m12 3 9 5-9 5-9-5z"/><path d="m3 12 9 5 9-5"/><path d="m3 16 9 5 9-5"/></svg>'
  };
  function ic(n) { return I[n] || I.home; }
  var META = [
    { id: "classic", num: "01", name: "Klasik üç sütun", layout: "classic", tag: "Dengeli · tanıdık", desc: "Sol gezinme, orta akış ve sağ sütun. Mevcut yapıya en yakın tema; tüm içerik aynı anda görünür.", traits: ["Sol menü", "Orta akış", "Sağ sütun"] },
    { id: "topbar", num: "02", name: "Üst şerit", layout: "topbar", tag: "Geniş · modern", desc: "Gezinme üst şeride taşınır; akış daha geniş bir alana yayılır. Sağ sütun ince kalır.", traits: ["Üst gezinme", "Geniş akış", "İnce sütun"] },
    { id: "split", num: "03", name: "Bölünmüş panel", layout: "split", tag: "Bağlam odaklı", desc: "Sol tarafta sabit bağlam paneli, sağda geniş akış. Mahalle ve hesap bağlamı her an görünür.", traits: ["Sol panel", "Bağlam sabit", "Tek akış"] },
    { id: "editorial", num: "04", name: "Dergi", layout: "editorial", tag: "Editoryal", desc: "Serif başlıklar, kâğıt hissi ve haber akışı. Gündemi okumaya odaklanan bir mahalle gazetesi.", traits: ["Serif", "Haber akışı", "Gündem sütunu"] },
    { id: "board", num: "05", name: "Pano", layout: "board", tag: "Kart panosu", desc: "Gönderiler tek sütun yerine kart panosu olarak dizilir. İçerik keşfi ve görsel tarama hızlanır.", traits: ["Kart grid", "Görsel tarama", "Filtre şeridi"] },
    { id: "focus", num: "06", name: "Odak akışı", layout: "focus", tag: "Sade · tek sütun", desc: "İnce ikon menüsü ve ortalanmış tek sütun. Dikkat dağıtmayan, okuma odaklı bir akış.", traits: ["İkon rayı", "Tek sütun", "Odak"] },
    { id: "dashboard", num: "07", name: "Kontrol paneli", layout: "dashboard", tag: "Veri odaklı", desc: "Üstte mahalle metrikleri, altta akış. Yönetim ve durum takibi yapan kullanıcılar için.", traits: ["Metrik kartları", "Akış", "Sağ widget"] },
    { id: "map", num: "08", name: "Harita", layout: "map", tag: "Mekân odaklı", desc: "Harita ve akış yan yana. Mahalleyi mekân üzerinden keşfetmek ve konumlu içerikleri görmek için.", traits: ["Harita", "Akış yanı", "Konum"] },
    { id: "timeline", num: "09", name: "Zaman tüneli", layout: "timeline", tag: "Kronolojik", desc: "Gönderiler tarih rayı boyunca kronolojik akar. Gündemi olay sırasıyla takip etmeyi kolaylaştırır.", traits: ["Tarih rayı", "Kronoloji", "Zaman"] },
    { id: "tabs", num: "10", name: "Sekmeli akış", layout: "tabs", tag: "Sekme odaklı", desc: "Akış, mahalle, kurumlar ve işletmeler üst sekmelerde ayrılır. Her bölüm kendi tam genişliğinde çalışır.", traits: ["Üst sekmeler", "Tam genişlik", "Bölümler"] }
  ];
  var state = { active: "classic", device: window.innerWidth < 900 ? "mobile" : "both" };
  var root = document.getElementById("theme-gallery");
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function activeMeta() { return META.filter(function (m) { return m.id === state.active; })[0] || META[0]; }
  function av(txt, cls) { return '<span class="t-av ' + (cls || "") + '">' + esc(txt) + '</span>'; }
  var NAV = [["home", "Akış", "on"], ["pin", "Mahalle"], ["bank", "Kurumlar"], ["store", "İşletmeler"], ["users", "Gruplarım"], ["message", "Mesajlar"], ["bell", "Bildirimler"]];
  function sideHtml() {
    return '<aside class="t-side"><div class="t-brand"><span class="t-mark">M</span><span>Mahallemiz</span></div><div class="t-hood"><span class="t-ic">' + ic("pin") + '</span><div><b>Sahil</b><small>Mahallemiz · komşuluk ağı</small></div></div><nav class="t-nav">' + NAV.map(function (n) { return '<button class="' + (n[2] || "") + '">' + ic(n[0]) + '<span>' + n[1] + '</span></button>'; }).join("") + '</nav><div class="t-context"><span class="t-ic">' + av("AÖ") + '</span><div class="t-context-copy"><b>Sahil</b><small>Sakin · Ana mahalle</small></div>' + ic("refresh") + '</div><div class="t-user">' + av("AÖ") + '<div><b>Alper Ö.</b><small>Sahil · MH-932212</small></div></div></aside>';
  }
  function topbarHtml() {
    return '<header class="t-topbar"><div class="t-brand"><span class="t-mark">M</span><span>Mahallemiz</span></div><nav class="t-topnav">' + NAV.slice(0, 6).map(function (n) { return '<button class="' + (n[2] || "") + '">' + n[1] + '</button>'; }).join("") + '</nav><div class="t-context"><span class="t-ic">' + av("AÖ") + '</span><div class="t-context-copy"><b>Sahil</b><small>Sakin · Ana mahalle</small></div>' + ic("refresh") + '</div></header>';
  }
  function leftPanelHtml() {
    return '<aside class="t-leftpanel"><h3>Bağlam</h3><div class="t-context"><span class="t-ic">' + av("AÖ") + '</span><div class="t-context-copy"><b>Sahil · Sakin</b><small>Ana mahalle · İl geneli</small></div>' + ic("refresh") + '</div><div class="t-left-link"><span>Mahallem</span><b>3 sekmeli görünüm</b></div><div class="t-left-link"><span>İşletmelerim</span><b>Mahallemiz.net</b></div><div class="t-left-link"><span>Kurumlarım</span><b>1 bağlam</b></div><div class="t-left-note">Bağlam değiştirici bu panelde sabit kalır. Akış, seçili bağlama göre yenilenir.</div></aside>';
  }
  function mapHtml() {
    return '<div class="t-map"><div class="t-map-top"><b>Sahil Mahallesi</b><span>Yakınımdaki paylaşımlar</span></div><div class="t-map-canvas"><span class="t-map-park"></span><span class="t-map-block"></span><span class="t-map-pin p1">' + ic("pin") + '</span><span class="t-map-pin p2">' + ic("pin") + '</span><span class="t-map-pin p3">' + ic("pin") + '</span><span class="t-map-label">Sahil · park ve sahil yolu</span><span class="t-map-chip">8 paylaşım</span></div></div>';
  }
  function dateRailHtml() {
    return '<aside class="t-date-rail"><div class="t-date-item"><b>05</b><span>Aralık · Cuma</span></div><div class="t-date-item"><b>04</b><span>Aralık · Perşembe</span></div><div class="t-date-item"><b>03</b><span>Aralık · Çarşamba</span></div></aside>';
  }
  function dashboardHtml() {
    return '<div class="t-dashboard"><div class="t-stat"><b>1.248</b><span>Mahalle sakini</span><i></i></div><div class="t-stat"><b>38</b><span>Bu hafta paylaşım</span><i></i></div><div class="t-stat"><b>12</b><span>Yerel işletme</span><i></i></div><div class="t-stat"><b>3</b><span>Kurum hesabı</span><i></i></div></div>';
  }
  function tabsHtml() { return '<div class="t-tabs"><span class="on">Akış</span><span>Mahalle</span><span>Kurumlar</span><span>İşletmeler</span></div>'; }
  function composerHtml() { return '<div class="t-composer"><span class="t-ic">' + ic("pin") + '</span><span class="t-composer-txt"><b>Sahil mahallesine yaz…</b> · İl geneli</span><span class="t-quick"><span>' + ic("message") + '</span><span>' + ic("bell") + '</span><span>' + ic("calendar") + '</span></span><span class="t-send">' + ic("send") + '</span></div>'; }
  function filtersHtml() { return '<div class="t-filters"><div class="t-filter"><span class="on">Mahallem</span><span>İlçem</span><span>İlim</span></div><div class="t-search">' + ic("search") + ' Ara</div></div>'; }
  function postOfficial() { return '<article class="t-post t-post--official"><div class="t-post-head">' + av("TB") + '<div class="t-post-b"><b>Test Belediyesi <span class="t-badge">Resmî</span></b><small>Duyuru · 3 saat önce</small></div></div><h3 class="t-post-title">Park düzenlemesi hakkında bilgilendirme</h3><p class="t-post-text">Sahil parkında yürüyüş yolları ve aydınlatma yenileniyor. Çalışma boyunca alternatif giriş kullanılacak.</p><div class="t-post-foot"><span>' + ic("message") + ' Yorumlar</span><span>' + ic("shield") + ' Şikâyet</span></div></article>'; }
  function postNeighbor() { return '<article class="t-post"><div class="t-post-head">' + av("MK") + '<div class="t-post-b"><b>Merve K. <span class="t-badge">Komşu</span></b><small>Sahil · 12 dk önce</small></div></div><h3 class="t-post-title">Cumartesi çocuklar için park etkinliği</h3><p class="t-post-text">Küçük bir buluşma düzenliyoruz. Katılmak isteyen komşular yorumda buluşalım.</p><div class="t-post-foot"><span>' + ic("message") + ' Yorumlar</span><span>' + ic("calendar") + ' Etkinlik</span></div></article>'; }
  function postPoll() { return '<article class="t-post"><div class="t-post-head">' + av("AÖ") + '<div class="t-post-b"><b>Mahalle anketi</b><small>2 saat önce · 42 oy</small></div></div><h3 class="t-post-title">Hangi etkinliği görmek istersiniz?</h3><div class="t-poll"><div class="t-poll-row"><i style="width:54%"></i><span>Kahve buluşması</span><span>54%</span></div><div class="t-poll-row"><i style="width:31%"></i><span>Çocuk atölyesi</span><span>31%</span></div><div class="t-poll-row"><i style="width:15%"></i><span>Sokak temizliği</span><span>15%</span></div></div></article>'; }
  function feedHtml() { return '<div class="t-feed">' + postOfficial() + postNeighbor() + postPoll() + '</div>'; }
  function railHtml() {
    return '<aside class="t-rail"><div class="t-widget"><h3>Bölge istatistikleri</h3><div class="t-stats"><div class="t-stat"><b>1.248</b><span>Sakin</span></div><div class="t-stat"><b>3</b><span>Kurum</span></div><div class="t-stat"><b>12</b><span>İşletme</span></div></div></div><div class="t-widget"><h3>Mahallene davet et</h3><p>WhatsApp ile tek dokunuşta komşunu davet et.</p><button class="t-widget-btn">Davet et</button></div><div class="t-widget"><h3>Yaklaşan</h3><div class="t-mini-line"><span class="t-mini-dot"></span><span>Park buluşması · 14 Ara</span></div><div class="t-mini-line"><span class="t-mini-dot"></span><span>Çocuk atölyesi · 21 Ara</span></div><div class="t-mini-line"><span class="t-mini-dot"></span><span>Kahve sohbeti · 28 Ara</span></div></div></aside>';
  }
  function desktopHtml(m) {
    return '<div class="browser"><div class="browser-bar"><span class="browser-dots"><i></i><i></i><i></i></span><span class="browser-url">mahallemiz.net / akış</span></div><div class="theme" data-layout="' + m.layout + '"><div class="t-app">' + sideHtml() + topbarHtml() + '<div class="t-body">' + leftPanelHtml() + mapHtml() + dateRailHtml() + '<main class="t-main"><div class="t-main-head"><div class="t-title"><p class="t-eyebrow">Sahil · kapsam</p><h1>Mahalle akışı</h1><p>Kendi mahallenin paylaşımları. Sağa/sola kaydırarak ilçe ve il akışına geç.</p></div><div class="t-topctx"><span class="t-ic">' + av("AÖ") + '</span><div><b>Sahil</b><small>Sakin · Ana mahalle</small></div>' + ic("refresh") + '</div></div>' + tabsHtml() + dashboardHtml() + composerHtml() + filtersHtml() + feedHtml() + '</main>' + railHtml() + '</div></div></div></div>';
  }
  function mobileHtml(m) {
    return '<div class="phone"><div class="phone-screen"><div class="theme" data-layout="' + m.layout + '"><div class="tm"><div class="tm-top"><div class="tm-brand"><span class="t-mark">M</span><span>Mahallemiz</span></div><div class="tm-top-actions"><span class="tm-icon">' + ic("search") + '</span><span class="t-av">AÖ</span><span class="tm-icon">☰</span></div></div><div class="tm-scroll"><div class="tm-context"><span class="t-ic">' + av("AÖ") + '</span><div><b>Sahil</b><small>Sakin · Ana mahalle · İl geneli</small></div>' + ic("refresh") + '</div><div class="tm-map"><span class="t-map-pin p1" style="position:absolute;left:22%;top:35%">' + ic("pin") + '</span><span class="t-map-pin p2" style="position:absolute;left:63%;top:26%">' + ic("pin") + '</span></div><div class="tm-dash"><div><b>1.248</b><span>Sakin</span></div><div><b>38</b><span>Paylaşım</span></div><div><b>12</b><span>İşletme</span></div><div><b>3</b><span>Kurum</span></div></div><div class="tm-head"><div><p class="tm-eyebrow">Sahil · kapsam</p><h1>Mahalle akışı</h1><p>Kendi mahallenin paylaşımları.</p></div></div><div class="tm-tabs"><span class="on">Akış</span><span>Mahalle</span><span>Kurumlar</span><span>İşletmeler</span></div><div class="tm-composer"><span class="t-av">AÖ</span><span class="tm-composer-txt"><b>Sahil mahallesine yaz…</b></span><span class="tm-send">' + ic("send") + '</span></div><div class="tm-feed">' + postOfficial().replace(/t-post/g, "tm-post").replace(/t-post-head/g, "tm-post-head").replace(/t-post-b/g, "tm-post-b").replace(/t-post-title/g, "tm-post-title").replace(/t-post-text/g, "tm-post-text").replace(/t-post-foot/g, "tm-post-foot") + postNeighbor().replace(/t-post/g, "tm-post").replace(/t-post-head/g, "tm-post-head").replace(/t-post-b/g, "tm-post-b").replace(/t-post-title/g, "tm-post-title").replace(/t-post-text/g, "tm-post-text").replace(/t-post-foot/g, "tm-post-foot") + '</div></div><nav class="tm-bottom"><span class="on">' + ic("home") + 'Akış</span><span>' + ic("pin") + 'Mahalle</span><span>' + ic("store") + 'İşletmeler</span><span>' + ic("message") + 'Mesajlar</span><span>' + ic("user") + 'Profil</span></nav></div></div></div></div>';
  }
  function infoHtml(m) {
    return '<div class="ghead"><div><h2><span>' + m.num + '</span>' + esc(m.name) + '</h2><p>' + esc(m.desc) + '</p><div class="gmeta"><span class="metalabel"><b>Yapı:</b> ' + m.traits.map(function (t) { return '<span class="trait">' + esc(t) + '</span>'; }).join(" ") + '</span><span class="metalabel"><b>Palet:</b> sabit Zeytin</span></div></div><span class="gtag">' + esc(m.tag) + '</span></div>';
  }
  function tabsHtmlGallery() {
    return '<div class="gtabs" aria-label="Yapısal temalar">' + META.map(function (m) {
      return '<button type="button" class="gtab' + (m.id === state.active ? " on" : "") + '" data-theme-tab="' + m.id + '"><b>' + m.num + '</b>' + esc(m.name) + '</button>';
    }).join("") + '</div>';
  }
  function deviceToggle() {
    return '<div class="device-toggle" role="group" aria-label="Önizleme"><button type="button" data-device="desktop" class="' + (state.device === "desktop" ? "on" : "") + '">' + ic("desktop") + ' Masaüstü</button><button type="button" data-device="both" class="' + (state.device === "both" ? "on" : "") + '">' + ic("both") + ' Yan yana</button><button type="button" data-device="mobile" class="' + (state.device === "mobile" ? "on" : "") + '">' + ic("mobile") + ' Mobil</button></div>';
  }
  function render() {
    var m = activeMeta();
    var preview = state.device === "desktop" ? desktopHtml(m) : state.device === "mobile" ? '<div class="phone-wrap">' + mobileHtml(m) + '</div>' : '<div class="gboth"><div class="gboth-col"><span class="gboth-label">Masaüstü</span><div class="gboth-desktop">' + desktopHtml(m) + '</div></div><div class="gboth-col"><span class="gboth-label">Mobil</span><div class="gboth-mobile">' + mobileHtml(m) + '</div></div></div>';
    root.innerHTML = tabsHtmlGallery() + '<section class="gshell">' + infoHtml(m) + deviceToggle() + '<div class="gstage"><div class="gpreview">' + preview + '</div></div><p class="gdesignnote"><b>Tek palet, farklı yapı.</b> Renk değişmiyor; bu temada gezinme, içerik hiyerarşisi, akış düzeni, sağ sütun ve mobil alt menü farklı kuruluyor. Beğendiğin numarayı söyle; tüm siteyi tek seferde bu temaya taşıyalım.</p></section>';
    document.querySelectorAll("[data-theme-tab]").forEach(function (b) { b.onclick = function () { state.active = b.dataset.themeTab; history.replaceState(null, "", "#" + state.active); render(); }; });
    document.querySelectorAll("[data-device]").forEach(function (b) { b.onclick = function () { state.device = b.dataset.device; render(); }; });
  }
  var initial = (location.hash || "").replace("#", "");
  if (META.some(function (m) { return m.id === initial; })) state.active = initial;
  window.addEventListener("hashchange", function () { var h = (location.hash || "").replace("#", ""); if (META.some(function (m) { return m.id === h; })) { state.active = h; render(); } });
  render();
})();
