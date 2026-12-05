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
    plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 5v14M5 12h14"/></svg>',
    desktop: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="13" rx="2"/><path d="M8 21h8M12 17v4"/></svg>',
    mobile: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="7" y="2" width="10" height="20" rx="2"/><path d="M11 18h2"/></svg>',
    arrow: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
    both: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="5" width="13" height="10" rx="1.5"/><rect x="16" y="9" width="6" height="11" rx="1.5"/></svg>'
  };
  function ic(name) { return I[name] || I.home; }
  var META = [
    { id: "zeytin", num: "01", name: "Zeytin", layout: "sidebar", feed: "list", tag: "Sakin · dengeli", desc: "Mevcut sıcak komşuluk hissini koruyan, tanıdık ve dengeli düzen. Krem zemin, orman yeşili ve yumuşak kartlar.", palette: ["#F3EFE4", "#1B5E4A", "#C59B55"], tags: ["Sidebar", "Sağ sütun", "Yumuşak kart"] },
    { id: "kavak", num: "02", name: "Kavak", layout: "topbar", feed: "list", tag: "Modern · ferah", desc: "Daha temiz ve modern bir uygulama kabuğu. Üst gezinme, ince çizgiler ve sakin yeşil vurgular; içerik öne çıkar.", palette: ["#F3F6F4", "#146B4A", "#7B9B87"], tags: ["Üst menü", "İnce çizgi", "Uygulama hissi"] },
    { id: "gazete", num: "03", name: "Gazete", layout: "sidebar", feed: "editorial", tag: "Editoryal · gündem", desc: "Mahalle gündemini gazete gibi okuyan editoryal düzen. Serif başlıklar, ince kurallar ve kâğıt tonları.", palette: ["#F4F0E6", "#8B3A2B", "#B5893A"], tags: ["Serif başlık", "Gündem", "Kâğıt tonu"] },
    { id: "pano", num: "04", name: "Pano", layout: "topbar", feed: "grid", tag: "Canlı · kart panosu", desc: "İçerikleri kart panosu gibi gösteren daha canlı düzen. Sıcak toprak tonları, yuvarlak kartlar ve iki sütunlu akış.", palette: ["#F5EEE5", "#B45B3E", "#2F7D6B"], tags: ["Kart grid", "Sıcak", "Topluluk"] },
    { id: "bahce", num: "05", name: "Bahçe", layout: "topbar", feed: "list", tag: "Yumuşak · organik", desc: "Daha yumuşak, organik ve ferah bir dil. Büyük yuvarlak köşeler, sage yeşili ve bol boşluk.", palette: ["#EEF4EB", "#407A57", "#C7A86A"], tags: ["Yuvarlak", "Sage", "Ferah"] },
    { id: "esnaf", num: "06", name: "Esnaf", layout: "sidebar", feed: "list", tag: "Yerel · sıcak", desc: "Yerel esnafı öne çıkaran sıcak bir vitrin hissi. Terracotta ve koyu yeşil; işletme ve mahalle iç içe.", palette: ["#F7F0E6", "#A34E2E", "#2E6E60"], tags: ["Esnaf", "Vitrin", "Mahalle"] },
    { id: "kurumsal", num: "07", name: "Kurumsal", layout: "sidebar", feed: "list", tag: "Güvenli · resmî", desc: "Belediye ve kurum duyurularına güven veren yapı. Mavi-gri tonlar, net etiketler ve düzenli kartlar.", palette: ["#F2F5F7", "#1F5E6E", "#C4A46A"], tags: ["Resmî duyuru", "Yapılı", "Mavi-gri"] },
    { id: "sohbet", num: "08", name: "Sohbet", layout: "center", feed: "list", tag: "Koyu · odaklı", desc: "Akşam mahalle sohbeti gibi koyu, sıcak ve odaklı. Tek sütunlu akış, koyu yeşil zemin ve canlı yeşil vurgu.", palette: ["#0F241C", "#5BC18A", "#E4B95B"], tags: ["Koyu tema", "Tek sütun", "Sohbet"] },
    { id: "minimal", num: "09", name: "Minimal", layout: "center", feed: "list", tag: "Sade · net", desc: "Neredeyse tamamen sade. İnce çizgiler, gölgesiz kartlar, bol beyaz alan ve güçlü tipografi.", palette: ["#FAFAF7", "#256B4F", "#8C9A90"], tags: ["Gölgesiz", "İnce çizgi", "Odak"] },
    { id: "mozaik", num: "10", name: "Mozaik", layout: "topbar", feed: "grid", tag: "Enerjik · çok renkli", desc: "Daha enerjik ve çok renkli bir topluluk hissi. Mavi, mercan ve teal vurgular; mozaik kart düzeni.", palette: ["#F6F1E8", "#3B5BB5", "#E07A5F"], tags: ["Renkli", "Grid", "Topluluk"] }
  ];
  var state = { active: "zeytin", device: window.innerWidth < 900 ? "mobile" : "both" };
  var root = document.getElementById("gallery-app");
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function activeMeta() { return META.filter(function (m) { return m.id === state.active; })[0] || META[0]; }
  function tabsHtml() {
    return '<div class="gtabs" aria-label="Tasarım yönleri">' + META.map(function (m) {
      return '<button type="button" class="gtab' + (m.id === state.active ? " on" : "") + '" data-concept="' + m.id + '"><b>' + m.num + '</b>' + esc(m.name) + '</button>';
    }).join("") + '</div>';
  }
  function avatar(txt, cls) { return '<span class="pv-av ' + (cls || "") + '">' + esc(txt) + '</span>'; }
  function desktopHtml(m) {
    var nav = [["home", "Akış", "on"], ["pin", "Mahalle"], ["bank", "Kurumlar"], ["store", "İşletmeler"], ["users", "Gruplarım"], ["message", "Mesajlar"]].map(function (x) {
      return '<button class="' + (x[2] || "") + '">' + ic(x[0]) + '<span>' + x[1] + '</span></button>';
    }).join("");
    var feed = m.feed === "grid"
      ? postOfficial() + postNeighbor() + postPoll()
      : postOfficial() + postNeighbor() + postPoll();
    var rail = '<div class="pv-rail-card"><h3>Bölge istatistikleri</h3><div class="pv-stat-grid"><div class="pv-stat"><b>1.248</b><span>Sakin</span></div><div class="pv-stat"><b>3</b><span>Kurum</span></div><div class="pv-stat"><b>12</b><span>İşletme</span></div></div><div class="pv-rail-line" style="margin-top:5px"><span>Bu hafta</span><b>+38 paylaşım</b></div></div>' +
      '<div class="pv-rail-card"><h3>Mahallene komşu davet et</h3><div class="pv-rail-line"><span>WhatsApp ile</span><b>tek dokunuş</b></div><button class="pv-rail-cta">Davet et</button></div>' +
      '<div class="pv-rail-card"><h3>Etkinlik takvimi</h3><div class="pv-event"><span class="pv-event-date"><b>14</b><small>ARA</small></span><div><b>Park buluşması</b><small>Cumartesi · 14.00</small></div></div><div class="pv-event"><span class="pv-event-date"><b>21</b><small>ARA</small></span><div><b>Çocuk atölyesi</b><small>Pazar · 11.00</small></div></div></div>';
    return '<div class="browser"><div class="browser-bar"><span class="browser-dots"><i></i><i></i><i></i></span><span class="browser-url">mahallemiz.net / akış</span></div><div class="concept" data-theme="' + m.id + '" data-layout="' + m.layout + '" data-feed="' + m.feed + '"><div class="pv-app"><aside class="pv-side"><div class="pv-brand"><span class="pv-mark">M</span><span>Mahallemiz</span></div><div class="pv-hood"><span class="pv-hood-ic">' + ic("pin") + '</span><div><b>Sahil</b><small>Mahallemiz · komşuluk ağı</small></div></div><nav class="pv-nav">' + nav + '</nav><div class="pv-context"><span class="pv-context-av">AÖ</span><span class="pv-context-txt"><b>Sahil</b><small>Sakin · Ana mahalle</small></span>' + ic("refresh") + '</div><div class="pv-user">' + avatar("AÖ") + '<div><b>Alper Ö.</b><small>Sahil · MH-932212</small></div></div></aside><div class="pv-content"><main class="pv-main"><div class="pv-topline"><div class="pv-title"><p class="pv-eyebrow">Sahil · kapsam</p><h1>Mahalle akışı</h1><p>Kendi mahallenin paylaşımları. Sağa/sola kaydırarak ilçe ve il akışına geç.</p></div><div class="pv-topctx"><span class="pv-context-av">AÖ</span><div><b>Sahil</b><small>Sakin · Ana mahalle</small></div>' + ic("refresh") + '</div></div><div class="pv-quick-row"><span>Mahallem · Sahil</span><span>İlçem · Çiftlikköy</span><span>İlim · Yalova</span></div><div class="pv-composer"><span class="pv-hood-ic">' + ic("pin") + '</span><span class="pv-composer-txt"><b>Sahil mahallesine yaz…</b> · İl geneli</span><span class="pv-mini-tools"><span>' + ic("message") + '</span><span>' + ic("bell") + '</span><span>' + ic("calendar") + '</span></span><span class="pv-send">' + ic("send") + '</span></div><div class="pv-filters"><div class="pv-filter"><span class="on">Mahallem</span><span>İlçem</span><span>İlim</span></div><div class="pv-search">' + ic("search") + ' Ara</div></div><div class="pv-feed">' + feed + '</div></main><aside class="pv-rail">' + rail + '</aside></div></div></div></div>';
  }
  function postOfficial() {
    return '<article class="pv-post pv-post--official"><div class="pv-post-head">' + avatar("TB") + '<div class="pv-post-b"><b>Test Belediyesi <span class="pv-badge pv-badge--blue">Resmî</span></b><small>Duyuru · 3 saat önce</small></div></div><h3 class="pv-post-title">Park düzenlemesi hakkında bilgilendirme</h3><p class="pv-post-text">Sahil parkında yürüyüş yolları ve aydınlatma yenileniyor. Çalışma boyunca alternatif giriş kullanılacak.</p><div class="pv-post-foot"><span>' + ic("message") + ' Yorumlar</span><span>' + ic("shield") + ' Şikâyet</span></div></article>';
  }
  function postNeighbor() {
    return '<article class="pv-post"><div class="pv-post-head">' + avatar("MK") + '<div class="pv-post-b"><b>Merve K. <span class="pv-badge pv-badge--warm">Komşu</span></b><small>Sahil · 12 dk önce</small></div></div><h3 class="pv-post-title">Cumartesi çocuklar için park etkinliği</h3><p class="pv-post-text">Küçük bir buluşma düzenliyoruz. Katılmak isteyen komşular yorumda buluşalım.</p><div class="pv-post-foot"><span>' + ic("message") + ' Yorumlar</span><span>' + ic("calendar") + ' Etkinlik</span></div></article>';
  }
  function postPoll() {
    return '<article class="pv-post"><div class="pv-post-head">' + avatar("AÖ") + '<div class="pv-post-b"><b>Mahalle anketi</b><small>2 saat önce · 42 oy</small></div></div><h3 class="pv-post-title">Hangi etkinliği görmek istersiniz?</h3><div class="pv-poll"><div class="pv-poll-row"><i style="width:54%"></i><span>Kahve buluşması</span><span>54%</span></div><div class="pv-poll-row"><i style="width:31%"></i><span>Çocuk atölyesi</span><span>31%</span></div><div class="pv-poll-row"><i style="width:15%"></i><span>Sokak temizliği</span><span>15%</span></div></div></article>';
  }
  function mobileHtml(m) {
    return '<div class="phone"><div class="phone-screen"><div class="concept" data-theme="' + m.id + '" data-layout="' + m.layout + '" data-feed="' + m.feed + '"><div class="pm"><div class="pm-top"><div class="pm-brand"><span class="pv-mark">M</span><span>Mahallemiz</span></div><div class="pm-top-actions"><span class="pm-icon">' + ic("search") + '</span><span class="pm-av">AÖ</span><span class="pm-icon">☰</span></div></div><div class="pm-scroll"><div class="pm-context"><span class="pv-context-av">AÖ</span><div><b>Sahil</b><small>Sakin · Ana mahalle · İl geneli</small></div>' + ic("refresh") + '</div><div class="pm-head"><div><p class="pm-eyebrow">Sahil · kapsam</p><h1>Mahalle akışı</h1><p>Kendi mahallenin paylaşımları.</p></div></div><div class="pm-composer"><span class="pm-av">AÖ</span><span class="pm-composer-txt"><b>Sahil mahallesine yaz…</b></span><span class="pm-send">' + ic("send") + '</span></div><div class="pm-tabs"><span class="on">Mahallem</span><span>İlçem</span><span>İlim</span></div><div class="pm-feed">' + postOfficial().replace(/pv-post/g, "pm-post").replace(/pv-post-head/g, "pm-post-head").replace(/pv-post-b/g, "pm-post-b").replace(/pv-post-title/g, "pm-post-title").replace(/pv-post-text/g, "pm-post-text").replace(/pv-post-foot/g, "pm-post-foot") + postNeighbor().replace(/pv-post/g, "pm-post").replace(/pv-post-head/g, "pm-post-head").replace(/pv-post-b/g, "pm-post-b").replace(/pv-post-title/g, "pm-post-title").replace(/pv-post-text/g, "pm-post-text").replace(/pv-post-foot/g, "pm-post-foot") + '</div></div><nav class="pm-bottom"><span class="on">' + ic("home") + 'Akış</span><span>' + ic("pin") + 'Mahalle</span><span>' + ic("store") + 'İşletmeler</span><span>' + ic("message") + 'Mesajlar</span><span>' + ic("user") + 'Profil</span></nav></div></div></div></div>';
  }
  function infoHtml(m) {
    return '<div class="ghead"><div><h2><span>' + m.num + '</span>' + esc(m.name) + '</h2><p>' + esc(m.desc) + '</p><div class="gmeta"><div class="palette">' + m.palette.map(function (c) { return '<i style="background:' + c + '"></i>'; }).join("") + '</div><span class="metalabel"><b>Yön:</b> ' + m.tags.join(" · ") + '</span><span class="metalabel"><b>Düzen:</b> ' + (m.layout === "sidebar" ? "Sol menü" : m.layout === "topbar" ? "Üst menü" : "İnce ray") + ' · ' + (m.feed === "grid" ? "Kart akışı" : m.feed === "editorial" ? "Editoryal akış" : "Liste akışı") + '</span></div></div><span class="gtag">' + esc(m.tag) + '</span></div>';
  }
  function deviceHtml() {
    return '<div class="device-toggle" role="group" aria-label="Önizleme boyutu"><button type="button" data-device="desktop" class="' + (state.device === "desktop" ? "on" : "") + '">' + ic("desktop") + ' Masaüstü</button><button type="button" data-device="both" class="' + (state.device === "both" ? "on" : "") + '">' + ic("both") + ' Yan yana</button><button type="button" data-device="mobile" class="' + (state.device === "mobile" ? "on" : "") + '">' + ic("mobile") + ' Mobil</button></div>';
  }
  function render() {
    var m = activeMeta();
    var preview = state.device === "desktop" ? desktopHtml(m) : state.device === "mobile" ? '<div class="phone-wrap">' + mobileHtml(m) + '</div>' : '<div class="gboth"><div class="gboth-col"><span class="gboth-label">Masaüstü</span><div class="gboth-desktop">' + desktopHtml(m) + '</div></div><div class="gboth-col"><span class="gboth-label">Mobil</span><div class="gboth-mobile">' + mobileHtml(m) + '</div></div></div>';
    root.innerHTML = tabsHtml() + '<section class="gshell">' + infoHtml(m) + deviceHtml() + '<div class="gstage"><div class="gpreview">' + preview + '</div></div><p class="gdesignnote"><b>Bu yön nerede uygulanır?</b> Navigasyon, akış, paylaşım alanı, bağlam değiştirici, kartlar, formlar, profil ve mobil alt menü aynı görsel sistemle güncellenir. Beğendiğin numarayı söyle; tüm siteyi tek seferde bu yöne taşıyalım.</p></section>';
    document.querySelectorAll("[data-concept]").forEach(function (b) { b.onclick = function () { state.active = b.dataset.concept; history.replaceState(null, "", "#" + state.active); render(); }; });
    document.querySelectorAll("[data-device]").forEach(function (b) { b.onclick = function () { state.device = b.dataset.device; render(); }; });
  }
  var initial = (location.hash || "").replace("#", "");
  if (META.some(function (m) { return m.id === initial; })) state.active = initial;
  window.addEventListener("hashchange", function () { var h = (location.hash || "").replace("#", ""); if (META.some(function (m) { return m.id === h; })) { state.active = h; render(); } });
  render();
})();
