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
    plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 5v14M5 12h14"/></svg>',
    chevron: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m6 9 6 6 6-6"/></svg>',
    back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>',
    desktop: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="13" rx="2"/><path d="M8 21h8M12 17v4"/></svg>',
    mobile: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="7" y="2" width="10" height="20" rx="2"/><path d="M11 18h2"/></svg>',
    both: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="5" width="13" height="10" rx="1.5"/><rect x="16" y="9" width="6" height="11" rx="1.5"/></svg>'
  };
  function ic(n) { return I[n] || I.home; }
  var META = [
    { id: "a1", num: "A1", name: "Klasik akış", tag: "Dengeli", desc: "Sol menü, üst arama, orta akış ve sağ sütun. Site doğrudan akışa açılır; panel yok.", traits: ["Sol menü", "Üst arama", "Sağ sütun"] },
    { id: "a2", num: "A2", name: "Arama şeridi", tag: "Arama odaklı", desc: "Üstte belirgin ve geniş arama alanı; ince ikon menüsü ve iki sütunlu akış.", traits: ["Geniş arama", "İkon rayı", "Kart akışı"] },
    { id: "a3", num: "A3", name: "Mahalle şeridi", tag: "Bağlam odaklı", desc: "Üstte mahalle bağlamı ve bölüm sekmeleri; arama ve akış hemen altında.", traits: ["Mahalle şeridi", "Sekmeler", "Arama"] },
    { id: "a4", num: "A4", name: "Dergi akışı", tag: "Editoryal", desc: "Serif başlıklar ve haber akışı; arama üstte, gündem sütunu sağda.", traits: ["Serif", "Haber akışı", "Gündem"] },
    { id: "a5", num: "A5", name: "Sohbet akışı", tag: "Sade", desc: "İnce ikon rayı ve ortalanmış tek sütun; arama ve akış odakta.", traits: ["İkon rayı", "Tek sütun", "Odak"] }
  ];
  var state = { active: "a1", device: window.innerWidth < 900 ? "mobile" : "both", mobile: { open: null, page: "feed", chat: "Merve K." } };
  var root = document.getElementById("feed-gallery");
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function activeMeta() { return META.filter(function (m) { return m.id === state.active; })[0] || META[0]; }
  function av(txt) { return '<span class="fd-av">' + esc(txt) + '</span>'; }
  function resetMobile() { state.mobile = { open: null, page: "feed", chat: "Merve K." }; }
  var NAV = [["home", "Akış", "on"], ["pin", "Mahalle"], ["bank", "Kurumlar"], ["store", "İşletmeler"], ["users", "Gruplarım"], ["message", "Mesajlar"]];
  function sideHtml() {
    return '<aside class="fd-side"><div class="fd-brand"><span class="fd-mark">M</span><span>Mahallemiz</span></div><div class="fd-nav">' + NAV.map(function (n) { return '<button class="' + (n[2] || "") + '">' + ic(n[0]) + '<span>' + n[1] + '</span></button>'; }).join("") + '</div><div class="fd-ctx">' + av("AÖ") + '<div><b>Sahil</b><small>Sakin · Ana mahalle</small></div>' + ic("refresh") + '</div><div class="fd-user">' + av("AÖ") + '<div><b>Alper Ö.</b><small>Sahil · MH-932212</small></div></div></aside>';
  }
  function searchHtml() { return '<div class="fd-search">' + ic("search") + '<input placeholder="Paylaşım, kişi veya yer ara" aria-label="Akışta ara"><span class="fd-badge">Ara</span></div>'; }
  function topnavHtml() { return '<nav class="fd-topnav"><button class="on">Akış</button><button>Mahalle</button><button>Kurumlar</button><button>İşletmeler</button></nav>'; }
  function topHtml(m, includeBrand) {
    return '<header class="fd-top">' + (includeBrand ? '<div class="fd-brand"><span class="fd-mark">M</span><span>Mahallemiz</span></div>' : '') + searchHtml() + (m.id === "a3" ? topnavHtml() : '') + '<div class="fd-top-actions"><div class="fd-topctx">' + av("AÖ") + '<div><b>Sahil</b><small>Sakin · Ana mahalle</small></div>' + ic("refresh") + '</div><span class="fd-av">AÖ</span></div></header>';
  }
  function composerHtml() { return '<div class="fd-composer">' + av("AÖ") + '<span class="fd-composer-txt"><b>Sahil mahallesine yaz…</b> · İl geneli</span><span class="fd-send">' + ic("send") + '</span></div>'; }
  function filterHtml() { return '<div class="fd-filters"><div class="fd-filter"><span class="on">Mahallem</span><span>İlçem</span><span>İlim</span></div></div>'; }
  function postOfficial() { return '<article class="fd-post fd-post--official"><div class="fd-post-head">' + av("TB") + '<div class="fd-post-b"><b>Test Belediyesi <span class="fd-badge">Resmî</span></b><small>Duyuru · 3 saat önce</small></div></div><h3 class="fd-post-title">Park düzenlemesi hakkında bilgilendirme</h3><p class="fd-post-text">Sahil parkında yürüyüş yolları ve aydınlatma yenileniyor. Çalışma boyunca alternatif giriş kullanılacak.</p><div class="fd-post-foot"><span>' + ic("message") + ' Yorumlar</span><span>' + ic("shield") + ' Şikâyet</span></div></article>'; }
  function postNeighbor() { return '<article class="fd-post"><div class="fd-post-head">' + av("MK") + '<div class="fd-post-b"><b>Merve K. <span class="fd-badge">Komşu</span></b><small>Sahil · 12 dk önce</small></div></div><h3 class="fd-post-title">Cumartesi çocuklar için park etkinliği</h3><p class="fd-post-text">Katılmak isteyen komşular yorumda buluşalım.</p><div class="fd-post-foot"><span>' + ic("message") + ' Yorumlar</span><span>' + ic("calendar") + ' Etkinlik</span></div></article>'; }
  function postPoll() { return '<article class="fd-post"><div class="fd-post-head">' + av("AÖ") + '<div class="fd-post-b"><b>Mahalle anketi</b><small>2 saat önce · 42 oy</small></div></div><h3 class="fd-post-title">Hangi etkinliği görmek istersiniz?</h3><div class="fd-poll"><div class="fd-poll-row"><i style="width:54%"></i><span>Kahve buluşması</span><span>54%</span></div><div class="fd-poll-row"><i style="width:31%"></i><span>Çocuk atölyesi</span><span>31%</span></div><div class="fd-poll-row"><i style="width:15%"></i><span>Sokak temizliği</span><span>15%</span></div></div></article>'; }
  function feedHtml() { return '<div class="fd-feed">' + postOfficial() + postNeighbor() + postPoll() + '</div>'; }
  function railHtml() { return '<aside class="fd-rail"><div class="fd-widget"><h3>Mahallene davet et</h3><p>WhatsApp ile tek dokunuşta komşunu davet et.</p><button class="fd-widget-btn">Davet et</button></div><div class="fd-widget"><h3>Yaklaşan etkinlikler</h3><div class="fd-line"><span>Park buluşması</span><b>14 Ara</b></div><div class="fd-line"><span>Çocuk atölyesi</span><b>21 Ara</b></div><div class="fd-line"><span>Kahve sohbeti</span><b>28 Ara</b></div></div><div class="fd-widget"><h3>Mahalle nabzı</h3><div class="fd-line"><span>Bu hafta</span><b>38 paylaşım</b></div><div class="fd-mini-bar"><i style="width:72%"></i></div><p style="margin-top:4px">Geçen haftaya göre %12 daha aktif.</p></div></aside>'; }
  function stripHtml() { return '<div class="fd-strip"><b>Sahil Mahallesi</b><small>Mahalle gündemi ve komşular</small><div class="fd-strip-tabs"><span class="on">Akış</span><span>Mahallem</span><span>Etkinlikler</span><span>Kurumlar</span></div></div>'; }
  function desktopHtml(m) {
    return '<div class="browser"><div class="browser-bar"><span class="browser-dots"><i></i><i></i><i></i></span><span class="browser-url">mahallemiz.net / akış</span></div><div class="fd" data-theme="' + m.id + '"><div class="fd-app">' + sideHtml() + '<div class="fd-wrap">' + topHtml(m, m.id === "a3" || m.id === "a4") + (m.id === "a3" ? stripHtml() : '') + '<div class="fd-body"><main class="fd-main"><div class="fd-head"><div class="fd-title"><p class="fd-eyebrow">Sahil · kapsam</p><h1>Mahalle akışı</h1><p>Kendi mahallenin paylaşımları. Sağa/sola kaydırarak ilçe ve il akışına geç.</p></div><div class="fd-headctx">' + av("AÖ") + '<div><b>Sahil</b><small>Sakin · Ana mahalle</small></div>' + ic("refresh") + '</div></div>' + composerHtml() + filterHtml() + feedHtml() + '</main>' + railHtml() + '</div></div></div></div></div>';
  }
  function mobilePageHtml(m) {
    var pg = state.mobile.page;
    if (pg === "messages") {
      return '<div class="fm-page"><div class="fm-page-head"><button class="fm-back" data-mback="1">←</button><h1>Mesajlar</h1></div><p class="fm-page-sub">Son konuşmaların</p>' + [["Merve K.", "Park etkinliği için harika olur!", "12 dk"], ["Alper Ö.", "Yarın kahve içelim mi?", "1 sa"], ["Test Belediyesi", "Duyurunuz yayınlandı.", "3 sa"]].map(function (c) { return '<button type="button" class="fm-conv" data-mpage="chat" data-name="' + esc(c[0]) + '"><span class="fm-av">' + esc(c[0].slice(0, 2).toUpperCase()) + '</span><div><b>' + esc(c[0]) + '</b><small>' + esc(c[1]) + '</small></div><time>' + esc(c[2]) + '</time></button>'; }).join("") + '</div>';
    }
    if (pg === "chat") {
      return '<div class="fm-page"><div class="fm-page-head"><button class="fm-back" data-mback="messages">←</button><h1>' + esc(state.mobile.chat) + '</h1></div><p class="fm-page-sub">Sahil Mahallesi · komşu</p><div class="fm-chat"><div class="fm-bubble">Cumartesi etkinliğine ben de gelmek isterim.</div><div class="fm-bubble me">Harika, parkın girişinde buluşalım.</div><div class="fm-bubble">Çocuklar için birkaç oyun daha hazırlayalım mı?</div><div class="fm-bubble me">Olur, ben top getirebilirim.</div></div></div>';
    }
    if (pg === "notifications") {
      return '<div class="fm-page"><div class="fm-page-head"><button class="fm-back" data-mback="1">←</button><h1>Bildirimler</h1></div><p class="fm-page-sub">Mahallenden son hareketler</p><div class="fm-notice"><span class="fm-av">MK</span><div><b>Merve K. etkinliğini paylaştı</b><small>Cumartesi park buluşması · 12 dk önce</small></div></div><div class="fm-notice"><span class="fm-av">TB</span><div><b>Test Belediyesi resmî duyuru yayınladı</b><small>Park düzenlemesi · 3 sa önce</small></div></div><div class="fm-notice"><span class="fm-av">AÖ</span><div><b>Alper Ö. mesaj gönderdi</b><small>Yarın kahve içelim mi? · 1 sa önce</small></div></div></div>';
    }
    if (pg === "mahalle") {
      return '<div class="fm-page"><div class="fm-page-head"><button class="fm-back" data-mback="1">←</button><h1>Mahallem</h1></div><p class="fm-page-sub">Sahil Mahallesi · Yalova / Çiftlikköy</p><div class="fm-generic"><div class="fm-generic-row">' + ic("home") + 'Mahalle akışı</div><div class="fm-generic-row">' + ic("calendar") + 'Etkinlikler</div><div class="fm-generic-row">' + ic("bank") + 'Kurumlar</div><div class="fm-generic-row">' + ic("users") + 'Komşular</div></div></div>';
    }
    if (pg === "notifications") return '';
    return '<div class="fm-page"><div class="fm-page-head"><button class="fm-back" data-mback="1">←</button><h1>Kurumlar</h1></div><p class="fm-page-sub">Mahallendeki resmî kurumlar</p><div class="fm-generic"><div class="fm-generic-row">' + ic("bank") + 'Test Belediyesi · Resmî</div><div class="fm-generic-row">' + ic("pin") + 'Sahil Muhtarlığı</div><div class="fm-generic-row">' + ic("store") + 'Mahallemiz.net · İşletme</div></div></div>';
  }
  function trayFor(tab) {
    if (tab === "messages") {
      return { title: "Mesajlar", icon: "message", html: [["Merve K.", "Park etkinliği için harika olur!", "12 dk"], ["Alper Ö.", "Yarın kahve içelim mi?", "1 sa"], ["Test Belediyesi", "Duyurunuz yayınlandı.", "3 sa"]].map(function (c) { return '<button type="button" class="fm-tray-item" data-mpage="chat" data-name="' + esc(c[0]) + '"><span class="fm-av">' + esc(c[0].slice(0, 2).toUpperCase()) + '</span><div><b>' + esc(c[0]) + '</b><small>' + esc(c[1]) + '</small></div><time>' + esc(c[2]) + '</time></button>'; }).join("") + '<button type="button" class="fm-tray-cta" data-mpage="messages">Tüm mesajları gör</button>' };
    }
    if (tab === "mahalle") {
      return { title: "Mahalle", icon: "pin", html: '<button type="button" class="fm-tray-link" data-mpage="mahalle"><span>' + ic("home") + '</span>Mahalle akışına git</button><button type="button" class="fm-tray-link" data-mpage="mahalle"><span>' + ic("calendar") + '</span>Etkinlikleri gör</button><button type="button" class="fm-tray-link" data-mpage="mahalle"><span>' + ic("bank") + '</span>Kurumları gör</button>' };
    }
    if (tab === "notifications") {
      return { title: "Bildirimler", icon: "bell", html: '<button type="button" class="fm-tray-item" data-mpage="notifications"><span class="fm-av">MK</span><div><b>Merve K. yeni etkinlik paylaştı</b><small>Cumartesi park buluşması</small></div><time>12 dk</time></button><button type="button" class="fm-tray-item" data-mpage="notifications"><span class="fm-av">TB</span><div><b>Test Belediyesi duyuru yayınladı</b><small>Park düzenlemesi</small></div><time>3 sa</time></button><button type="button" class="fm-tray-cta" data-mpage="notifications">Tüm bildirimler</button>' };
    }
    return { title: "Menü", icon: "layers", html: '<button type="button" class="fm-tray-link" data-mpage="mahalle">' + ic("bank") + 'Kurumlar</button><button type="button" class="fm-tray-link" data-mpage="mahalle">' + ic("store") + 'İşletmeler</button><button type="button" class="fm-tray-link" data-mpage="mahalle">' + ic("users") + 'Gruplarım</button><button type="button" class="fm-tray-link" data-mpage="mahalle">' + ic("user") + 'Profil</button>' };
  }
  function bottomActive(tab) {
    if (state.mobile.open === tab) return " on";
    if (state.mobile.open) return "";
    var pg = state.mobile.page;
    if (tab === "feed" && pg === "feed") return " on";
    if (tab === "messages" && (pg === "messages" || pg === "chat")) return " on";
    if (tab === "notifications" && pg === "notifications") return " on";
    if (tab === "mahalle" && pg === "mahalle") return " on";
    if (tab === "menu" && pg !== "feed" && pg !== "messages" && pg !== "chat" && pg !== "notifications" && pg !== "mahalle") return " on";
    return "";
  }
  function trayHtml() {
    if (!state.mobile.open) return "";
    var t = trayFor(state.mobile.open);
    return '<div class="fm-tray-backdrop" data-mtray-close="1"></div><div class="fm-tray"><div class="fm-tray-handle"></div><div class="fm-tray-head"><div class="fm-tray-title">' + ic(t.icon) + '<b>' + t.title + '</b></div><button type="button" data-mtray-close="1">Kapat</button></div><div class="fm-tray-list">' + t.html + '</div></div>';
  }
  function mobileHtml(m) {
    var page = state.mobile.page === "feed" ? '<div class="fm-context">' + av("AÖ") + '<div><b>Sahil</b><small>Sakin · Ana mahalle · İl geneli</small></div>' + ic("refresh") + '</div><div class="fm-head"><div><p class="fm-eyebrow">Sahil · kapsam</p><h1>Mahalle akışı</h1><p>Kendi mahallenin paylaşımları.</p></div></div><div class="fm-tabs"><span class="on">Mahallem</span><span>İlçem</span><span>İlim</span></div><div class="fm-composer">' + av("AÖ") + '<span class="fm-composer-txt"><b>Sahil mahallesine yaz…</b></span><span class="fm-send">' + ic("send") + '</span></div><div class="fm-feed">' + (postOfficial() + postNeighbor()).replace(/fd-post/g, "fm-post").replace(/fd-post-head/g, "fm-post-head").replace(/fd-post-b/g, "fm-post-b").replace(/fd-post-title/g, "fm-post-title").replace(/fd-post-text/g, "fm-post-text").replace(/fd-post-foot/g, "fm-post-foot") + '</div>' : mobilePageHtml(m);
    return '<div class="phone"><div class="phone-screen"><div class="fm" data-theme="' + m.id + '"><div class="fm-top"><div class="fm-brand"><span class="fd-mark">M</span><span>Mahallemiz</span></div><div class="fm-top-actions"><span class="fm-icon">' + ic("search") + '</span><span class="fm-av">AÖ</span><span class="fm-icon">☰</span></div></div><div class="fm-search">' + ic("search") + '<input placeholder="Paylaşım, kişi veya yer ara" aria-label="Akışta ara"></div><div class="fm-scroll">' + page + '</div>' + trayHtml() + '<nav class="fm-bottom"><button type="button" class="fm-navbtn' + bottomActive("feed") + '" data-mnav="feed">' + ic("home") + 'Akış</button><button type="button" class="fm-navbtn' + bottomActive("mahalle") + '" data-mnav="mahalle">' + ic("pin") + 'Mahalle' + ic("chevron").replace(/class="/, 'class="fm-chev ') + '</button><button type="button" class="fm-navbtn has-unread' + bottomActive("messages") + '" data-mnav="messages">' + ic("message") + 'Mesajlar' + ic("chevron").replace(/class="/, 'class="fm-chev ') + '</button><button type="button" class="fm-navbtn' + bottomActive("notifications") + '" data-mnav="notifications">' + ic("bell") + 'Bildirim' + ic("chevron").replace(/class="/, 'class="fm-chev ') + '</button><button type="button" class="fm-navbtn' + bottomActive("menu") + '" data-mnav="menu">' + ic("layers") + 'Menü' + ic("chevron").replace(/class="/, 'class="fm-chev ') + '</button></nav></div></div></div>';
  }
  function infoHtml(m) {
    return '<div class="ghead"><div><h2><span>' + m.num + '</span>' + esc(m.name) + '</h2><p>' + esc(m.desc) + '</p><div class="gmeta"><span class="metalabel"><b>Yapı:</b> ' + m.traits.map(function (t) { return '<span class="trait">' + esc(t) + '</span>'; }).join(" ") + '</span><span class="metalabel"><b>Palet:</b> sabit Zeytin</span></div></div><span class="gtag">' + esc(m.tag) + '</span></div>';
  }
  function tabsHtmlGallery() {
    return '<div class="gtabs" aria-label="Akış temaları">' + META.map(function (m) {
      return '<button type="button" class="gtab' + (m.id === state.active ? " on" : "") + '" data-feed-tab="' + m.id + '"><b>' + m.num + '</b>' + esc(m.name) + '</button>';
    }).join("") + '</div>';
  }
  function deviceToggle() {
    return '<div class="device-toggle" role="group" aria-label="Önizleme"><button type="button" data-device="desktop" class="' + (state.device === "desktop" ? " on" : "") + '">' + ic("desktop") + ' Masaüstü</button><button type="button" data-device="both" class="' + (state.device === "both" ? " on" : "") + '">' + ic("both") + ' Yan yana</button><button type="button" data-device="mobile" class="' + (state.device === "mobile" ? " on" : "") + '">' + ic("mobile") + ' Mobil</button></div>';
  }
  function render() {
    var m = activeMeta();
    var preview = state.device === "desktop" ? desktopHtml(m) : state.device === "mobile" ? '<div class="phone-wrap">' + mobileHtml(m) + '</div>' : '<div class="gboth"><div class="gboth-col"><span class="gboth-label">Masaüstü</span><div class="gboth-desktop">' + desktopHtml(m) + '</div></div><div class="gboth-col"><span class="gboth-label">Mobil</span><div class="gboth-mobile">' + mobileHtml(m) + '</div></div></div>';
    root.innerHTML = tabsHtmlGallery() + '<section class="gshell">' + infoHtml(m) + deviceToggle() + '<div class="gstage"><div class="gpreview">' + preview + '</div></div><p class="gdesignnote"><b>Akış açılır.</b> Arama alanı her temada görünür. Mobil önizlemede alt menüyü dene: Mesajlar → bir mesaj → sohbet sayfası. Arama her ekranda görünür.</p></section>';
    document.querySelectorAll("[data-feed-tab]").forEach(function (b) { b.onclick = function () { state.active = b.dataset.feedTab; resetMobile(); history.replaceState(null, "", "#" + state.active); render(); }; });
    document.querySelectorAll("[data-device]").forEach(function (b) { b.onclick = function () { state.device = b.dataset.device; resetMobile(); render(); }; });
  }
  function renderPhone() {
    var phone = document.querySelector(".phone");
    if (!phone) return;
    var m = activeMeta();
    phone.outerHTML = mobileHtml(m);
  }
  root.addEventListener("click", function (e) {
    var nav = e.target.closest("[data-mnav]");
    if (nav) {
      var tab = nav.dataset.mnav;
      if (tab === "feed") { state.mobile.page = "feed"; state.mobile.open = null; }
      else { state.mobile.open = state.mobile.open === tab ? null : tab; }
      renderPhone();
      return;
    }
    var item = e.target.closest("[data-mpage]");
    if (item) {
      state.mobile.page = item.dataset.mpage;
      if (item.dataset.name) state.mobile.chat = item.dataset.name;
      state.mobile.open = null;
      renderPhone();
      return;
    }
    var back = e.target.closest("[data-mback]");
    if (back) {
      state.mobile.page = back.dataset.mback === "messages" ? "messages" : "feed";
      state.mobile.open = null;
      renderPhone();
      return;
    }
    if (e.target.closest("[data-mtray-close]")) {
      state.mobile.open = null;
      renderPhone();
    }
  });
  var initial = (location.hash || "").replace("#", "");
  if (META.some(function (m) { return m.id === initial; })) state.active = initial;
  window.addEventListener("hashchange", function () { var h = (location.hash || "").replace("#", ""); if (META.some(function (m) { return m.id === h; })) { state.active = h; resetMobile(); render(); } });
  render();
})();
