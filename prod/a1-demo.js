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
    calendar: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 11h18"/></svg>',
    shield: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 3 5 6v5c0 5 3.5 8 7 10 3.5-2 7-5 7-10V6Z"/><path d="m9 12 2 2 4-4"/></svg>',
    layers: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m12 3 9 5-9 5-9-5z"/><path d="m3 12 9 5 9-5"/><path d="m3 16 9 5 9-5"/></svg>',
    grid: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg>',
    download: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 3v12"/><path d="m7 10 5 5 5-5"/><path d="M4 21h16"/></svg>',
    menu: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 6h16M4 12h16M4 18h16"/></svg>',
    plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 5v14M5 12h14"/></svg>',
    settings: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .34 1.88l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06A1.7 1.7 0 0 0 15 19.4a1.7 1.7 0 0 0-1 .6 1.7 1.7 0 0 0-.4 1.1V21a2 2 0 1 1-4 0v-.09A1.7 1.7 0 0 0 8.6 19.4a1.7 1.7 0 0 0-1.88.34l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.7 1.7 0 0 0 4.6 15a1.7 1.7 0 0 0-.6-1 1.7 1.7 0 0 0-1.1-.4H3a2 2 0 1 1 0-4h.09A1.7 1.7 0 0 0 4.6 8.6a1.7 1.7 0 0 0-.34-1.88l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.7 1.7 0 0 0 9 4.6a1.7 1.7 0 0 0 1-.6 1.7 1.7 0 0 0 .4-1.1V3a2 2 0 1 1 4 0v.09A1.7 1.7 0 0 0 14.4 4.6a1.7 1.7 0 0 0 1.88-.34l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.7 1.7 0 0 0 19.4 9c.1.4.3.7.6 1 .3.3.7.4 1.1.4H21a2 2 0 1 1 0 4h-.09a1.7 1.7 0 0 0-1.1.4 1.7 1.7 0 0 0-.6 1Z"/></svg>',
    help: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 1 1 4.8 1c-.5.8-1.4 1.2-2.1 2.1"/><path d="M12 17h.01"/></svg>',
    logout: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5"/><path d="M21 12H9"/></svg>'
  };
  function ic(n) { return I[n] || I.home; }
  var CTX = {
    ana: { label: "Ana mahalle", eyebrow: "ANA MAHALLE · SAHİL", title: "Mahalle akışı", sub: "Kendi mahallenin paylaşımları. Sağa/sola kaydırarak ilçe ve il akışına geç." },
    misafir: { label: "Misafir", eyebrow: "MİSAFİR · SAHİL", title: "Mahalle akışı", sub: "Üye olmadan herkese açık paylaşımları görüyorsun. Katılınca komşuların tüm paylaşımlarını görürsün." },
    isletme: { label: "İşletme", eyebrow: "İŞLETME · MAHALLEMİZ.NET", title: "İşletme akışı", sub: "İşletme profilin, kampanyaların ve mahalle etkileşimin tek akışta." },
    kurum: { label: "Kurum", eyebrow: "KURUM · TEST BELEDİYESİ", title: "Kurum akışı", sub: "Resmî duyurular ve mahalle bilgilendirmeleri. Kurum adına paylaş." }
  };
  var NOTIFS = [
    { id: 1, icon: "calendar", by: "Merve K.", title: "yeni etkinlik paylaştı", desc: "Cumartesi park buluşması", time: "12 dk", unread: true },
    { id: 2, icon: "bank", by: "Test Belediyesi", title: "duyuru yayınladı", desc: "Park düzenlemesi hakkında bilgilendirme", time: "3 sa", unread: true },
    { id: 3, icon: "message", by: "Alper Ö.", title: "sana mesaj gönderdi", desc: "Yarın kahve içelim mi?", time: "1 sa", unread: true }
  ];
  var CONVS = [
    { name: "Merve K.", av: "MK", preview: "Park etkinliği için harika olur!", time: "12 dk" },
    { name: "Alper Ö.", av: "AÖ", preview: "Yarın kahve içelim mi?", time: "1 sa" },
    { name: "Test Belediyesi", av: "TB", preview: "Duyurunuz yayınlandı.", time: "3 sa" }
  ];
  var GROUPS = [{ name: "Sahil Sakinleri", members: "1.248 üye", preview: "Merve K.: Park buluşması için hazırlık", time: "8 dk" }, { name: "Park Etkinliği", members: "42 üye", preview: "Alper Ö.: Top ve ip getiriyorum", time: "22 dk" }, { name: "Veli Grubu", members: "86 üye", preview: "Öğretmen: Cuma toplantısı", time: "1 sa" }];
  var state = { context: "ana", page: "feed", overlay: null, tray: null, trayTab: "messages", scope: "Mahallem", chat: "Merve K.", group: "Sahil Sakinleri", toast: null, device: "both" };
  var toastTimer = null;
  var app = document.getElementById("demo-app");
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function unreadCount() { return NOTIFS.filter(function (n) { return n.unread; }).length; }
  function notify(msg) {
    state.toast = msg;
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastTimer = null; state.toast = null; render(true); }, 1700);
  }
  function statusHtml() { return '<div class="statusbar"><span>9:41</span><span class="sicons"><i class="sig"></i><i style="width:10px;height:6px;border:1px solid #3E5144;border-radius:2px"></i><i class="bat"></i></span></div>'; }
  function headHtml() {
    var c = unreadCount();
    return '<header class="app-head"><div class="app-brand"><span class="mark">M</span><span class="word">Mahallemiz</span></div><div class="head-actions"><button type="button" class="download-btn" data-action="download" aria-label="Uygulamayı indir">' + ic("download") + 'Uygulamayı indir</button><button type="button" class="head-icon" data-action="notifications" aria-label="Bildirimler" aria-expanded="' + (state.overlay === "notifications") + '">' + ic("bell") + (c ? '<span class="bell-badge">' + c + '</span>' : '') + '</button><button type="button" class="head-icon" data-action="menu" aria-label="Menü">' + ic("menu") + '</button></div></header>';
  }
  function ctxHtml() {
    return '<div class="context-row" role="tablist" aria-label="Bağlam seçimi">' + Object.keys(CTX).map(function (k) { return '<button type="button" role="tab" class="ctx-chip' + (state.context === k ? " on" : "") + '" data-context="' + k + '" aria-selected="' + (state.context === k) + '">' + CTX[k].label + '</button>'; }).join("") + '</div>';
  }
  function searchHtml() { return '<div class="searchbar"><div class="searchbox">' + ic("search") + '<input type="search" placeholder="Paylaşım, kişi veya yer ara" aria-label="Ara"></div></div>'; }
  function av(txt) { return '<span class="avatar">' + esc(txt) + '</span>'; }
  function composerHtml(label) { return '<div class="composer">' + av("AÖ") + '<div class="composer-main"><b>' + esc(label) + '</b><small>Sahil Mahallesi · herkese açık</small></div><div class="composer-actions"><span>' + ic("plus") + '</span><span>' + ic("calendar") + '</span></div><button type="button" class="composer-send" aria-label="Paylaş">' + ic("send") + '</button></div>'; }
  function scopeHtml() { return '<div class="scope" role="group" aria-label="Akış kapsamı"><button type="button" class="' + (state.scope === "Mahallem" ? "on" : "") + '" data-scope="Mahallem">Mahallem</button><button type="button" class="' + (state.scope === "İlçem" ? "on" : "") + '" data-scope="İlçem">İlçem</button><button type="button" class="' + (state.scope === "İlim" ? "on" : "") + '" data-scope="İlim">İlim</button></div>'; }
  function postOfficial() { return '<article class="post"><div class="post-head">' + av("TB") + '<div class="post-meta"><b>Test Belediyesi <span class="post-badge">Resmî</span></b><small>Duyuru · 3 saat önce</small></div></div><h2>Park düzenlemesi hakkında bilgilendirme</h2><p>Sahil parkında yürüyüş yolları ve aydınlatma yenileniyor. Çalışma boyunca alternatif giriş kullanılacak.</p><div class="post-foot"><span>' + ic("message") + ' Yorumlar</span><span>' + ic("shield") + ' Şikâyet</span></div></article>'; }
  function postNeighbor() { return '<article class="post"><div class="post-head">' + av("MK") + '<div class="post-meta"><b>Merve K. <span class="post-badge">Komşu</span></b><small>Sahil · 12 dk önce</small></div></div><h2>Cumartesi çocuklar için park etkinliği</h2><p>Katılmak isteyen komşular yorumda buluşalım. Parkın girişinde saat 14.00’te buluşuyoruz.</p><div class="post-foot"><span>' + ic("message") + ' Yorumlar</span><span>' + ic("calendar") + ' Etkinlik</span></div></article>'; }
  function postPoll() { return '<article class="post"><div class="post-head">' + av("AÖ") + '<div class="post-meta"><b>Mahalle anketi</b><small>2 saat önce · 42 oy</small></div></div><h2>Hangi etkinliği görmek istersiniz?</h2><div class="poll"><div class="poll-row"><i style="width:54%"></i><span>Kahve buluşması</span><span>54%</span></div><div class="poll-row"><i style="width:31%"></i><span>Çocuk atölyesi</span><span>31%</span></div><div class="poll-row"><i style="width:15%"></i><span>Sokak temizliği</span><span>15%</span></div></div></article>'; }
  function postBusiness() { return '<article class="post"><div class="post-head">' + av("MZ") + '<div class="post-meta"><b>Mahallemiz.net <span class="post-badge">İşletme</span></b><small>Sahil · 1 saat önce</small></div></div><h2>Yeni sezon kampanyamız başladı</h2><p>Mahalle sakinlerine özel hafta içi indirimi. Profilimizden hizmetlerimizi ve çalışma saatlerimizi görebilirsiniz.</p><div class="post-foot"><span>' + ic("message") + ' Yorumlar</span><span>' + ic("store") + ' Profili gör</span></div></article>'; }
  function guestFeed() {
    return '<div class="guest-card"><b>Mahallenin tamamına erişmek için katıl.</b><p>Misafir olarak yalnızca herkese açık paylaşımları görüyorsun. Ücretsiz üye olunca komşuların paylaşımlarını, etkinlikleri ve mesajları görebilirsin.</p><div class="guest-actions"><button type="button" class="primary" data-page="join">Ücretsiz katıl</button><button type="button" data-page="login">Giriş yap</button></div></div>' + postOfficial() + '<div class="locked-card"><b>Komşu paylaşımları kilitli</b>Mahallendeki sakinlerin paylaşımlarını görmek için ücretsiz katıl.</div>';
  }
  function businessFeed() {
    return '<div class="business-banner"><span class="bmark">M</span><div><b>Mahallemiz.net</b><small>İşletme profili · Sahil Mahallesi</small></div><span>Profili gör</span></div>' + composerHtml("Kampanya veya duyuru paylaş…") + postBusiness() + postNeighbor();
  }
  function institutionFeed() { return composerHtml("Kurum adına duyuru yaz…") + postOfficial() + '<article class="post"><div class="post-head">' + av("TB") + '<div class="post-meta"><b>Test Belediyesi <span class="post-badge">Resmî</span></b><small>Duyuru · dün</small></div></div><h2>Mahalle toplantısı 12 Aralık’ta</h2><p>Sahil Mahallesi sakinleriyle aylık değerlendirme toplantısı. Katılım herkese açıktır.</p><div class="post-foot"><span>' + ic("calendar") + ' Etkinlik</span><span>' + ic("message") + ' Yorumlar</span></div></article>'; }
  function feedPageHtml() {
    var c = CTX[state.context];
    var body = state.context === "misafir" ? guestFeed() : state.context === "isletme" ? businessFeed() : state.context === "kurum" ? institutionFeed() : composerHtml("Sahil mahallesine yaz…") + scopeHtml() + postOfficial() + postNeighbor() + postPoll();
    return '<div class="feed-page-head"><p class="eyebrow">' + c.eyebrow + '</p><h1>' + c.title + '</h1><p>' + c.sub + '</p></div>' + (state.context !== "misafir" ? '' : '') + body;
  }
  function pageHead(title, back) { return '<div class="page-head"><button type="button" class="back-btn" data-back="' + (back || "feed") + '" aria-label="Geri">←</button><h1>' + esc(title) + '</h1></div>'; }
  function messagesPage() {
    return pageHead("Mesajlar") + '<p class="page-sub">Son konuşmaların</p>' + CONVS.map(function (c) { return '<button type="button" class="conversation" data-page="chat" data-name="' + esc(c.name) + '"><span class="avatar">' + esc(c.av) + '</span><div><b>' + esc(c.name) + '</b><small>' + esc(c.preview) + '</small></div><time>' + esc(c.time) + '</time></button>'; }).join("");
  }
  function chatPage() {
    return pageHead(state.chat, "messages") + '<p class="page-sub">Sahil Mahallesi · komşu</p><div class="chat"><div class="bubble">Cumartesi etkinliğine ben de gelmek isterim.</div><div class="bubble me">Harika, parkın girişinde buluşalım.</div><div class="bubble">Çocuklar için birkaç oyun daha hazırlayalım mı?</div><div class="bubble me">Olur, ben top getirebilirim.</div></div>';
  }
  function notificationsPage() {
    return pageHead("Bildirimler") + '<p class="page-sub">' + (unreadCount() ? unreadCount() + " okunmamış bildirim" : "Tüm bildirimler okundu") + '</p>' + NOTIFS.map(function (n) { return '<div class="notice-row"><span class="avatar">' + esc(n.by.slice(0, 2).toUpperCase()) + '</span><div><b>' + esc(n.by) + ' ' + esc(n.title) + '</b><small>' + esc(n.desc) + '</small></div><time>' + esc(n.time) + '</time></div>'; }).join("") + (unreadCount() ? '<button type="button" class="tray-cta" data-mark-all>Tümünü okundu işaretle</button>' : '');
  }
  function groupPage() {
    return pageHead(state.group, "feed") + '<div class="group-chat-head"><span class="gicon">' + ic("users") + '</span><div><b>' + esc(state.group) + '</b><small>Grup sohbeti · Sahil Mahallesi</small></div></div><div class="chat"><div class="bubble">Cumartesi park buluşması için saat 14.00 uygun mu?</div><div class="bubble me">Bana uygun, girişte buluşalım.</div><div class="bubble">Ben çocuklar için birkaç oyun hazırlayabilirim.</div><div class="bubble me">Harika, teşekkürler.</div></div>';
  }
  function widgetPage() {
    var cards = [["calendar", "Yaklaşan etkinlikler", "Sahildeki buluşmaları ana ekranında gör."], ["layers", "Mahalle anketi", "Komşularının oylarını takip et."], ["bank", "Resmî duyurular", "Belediye ve muhtar duyuruları."], ["message", "Son mesajlar", "Okunmamış konuşmalara hızlı eriş."], ["pin", "Komşu daveti", "Mahallene yeni komşu davet et."], ["shield", "Mahalle nabzı", "Haftalık katılım özeti."]];
    return pageHead("Widget’lar") + '<p class="page-sub">Ana ekranına eklemek istediğin widget’ı seç.</p><div class="widget-grid">' + cards.map(function (c) { return '<div class="widget-card"><span class="wic">' + ic(c[0]) + '</span><b>' + c[1] + '</b><p>' + c[2] + '</p><button type="button" class="widget-add" data-widget-add="' + esc(c[1]) + '">Ekle</button></div>'; }).join("") + '</div>';
  }
  function genericPage() {
    var titles = { profile: "Profilim", groups: "Gruplarım", businesses: "İşletmelerim", institutions: "Kurumlarım", settings: "Hesap ayarları", help: "Yardım", mahalle: "Mahallem", join: "Mahallemiz’e katıl", login: "Giriş yap" };
    var title = titles[state.page] || "Mahallemiz";
    var rows = state.page === "mahalle" ? [["home", "Mahalle akışı", "Sahil Mahallesi"], ["calendar", "Etkinlikler", "3 yaklaşan etkinlik"], ["bank", "Kurumlar", "1 kurum hesabı"], ["store", "İşletmeler", "12 yerel işletme"]] : state.page === "join" || state.page === "login" ? [["user", "E-posta ve görünen ad", "Telefon ve adres istenmez"], ["shield", "Güvenli üyelik", "Mahalle doğrulaması"], ["pin", "Mahalleni seç", "81 il · 32.000 mahalle"]] : [["user", "Profil bilgileri", "Alper Ö. · Sahil"], ["layers", "Hesap ve bağlam", "Ana mahalle"], ["users", "Gruplar", "2 grup"], ["store", "İşletme profili", "Mahallemiz.net"]];
    return pageHead(title) + '<p class="page-sub">Sahil Mahallesi · Yalova / Çiftlikköy</p>' + rows.map(function (r) { return '<div class="simple-row">' + ic(r[0]) + '<div><b>' + esc(r[1]) + '</b><small>' + esc(r[2]) + '</small></div></div>'; }).join("");
  }
  function pageHtml() {
    if (state.page === "messages") return messagesPage();
    if (state.page === "chat") return chatPage();
    if (state.page === "notifications") return notificationsPage();
    if (state.page === "group") return groupPage();
    if (state.page === "widget") return widgetPage();
    if (state.page !== "feed") return genericPage();
    return feedPageHtml();
  }
  function trayFor() {
    if (state.tray === "mahalle") return { title: "Mahalle", html: '<button type="button" class="tray-link" data-page="mahalle">' + ic("calendar") + 'Etkinlikler</button><button type="button" class="tray-link" data-page="institutions">' + ic("bank") + 'Kurumlar</button><button type="button" class="tray-link" data-page="businesses">' + ic("store") + 'İşletmeler</button><button type="button" class="tray-link" data-page="groups">' + ic("users") + 'Komşular ve gruplar</button>' };
    if (state.tray === "messages") {
      var tabs = '<div class="tray-tabs"><button type="button" class="' + (state.trayTab === "messages" ? "on" : "") + '" data-tray-tab="messages">Mesajlar</button><button type="button" class="' + (state.trayTab === "groups" ? "on" : "") + '" data-tray-tab="groups">Gruplar</button></div>';
      var body = state.trayTab === "groups" ? GROUPS.map(function (g) { return '<button type="button" class="group-item" data-page="group" data-name="' + esc(g.name) + '"><span class="gicon">' + ic("users") + '</span><div><b>' + esc(g.name) + '</b><small>' + esc(g.preview) + '</small></div><time>' + esc(g.time) + '</time></button>'; }).join("") : CONVS.map(function (c) { return '<button type="button" class="tray-item" data-page="chat" data-name="' + esc(c.name) + '"><span class="avatar">' + esc(c.av) + '</span><div><b>' + esc(c.name) + '</b><small>' + esc(c.preview) + '</small></div><time>' + esc(c.time) + '</time></button>'; }).join("") + '<button type="button" class="tray-cta" data-page="messages">Tüm mesajları gör</button>';
      return { title: "Mesajlar ve Gruplar", html: tabs + body };
    }
    return { title: "", html: "" };
  }
  function trayHtml() {
    if (!state.tray) return "";
    var t = trayFor();
    return '<div class="tray-backdrop" data-close-tray="1"></div><div class="tray"><div class="tray-handle"></div><div class="tray-head"><b>' + t.title + '</b><button type="button" data-close-tray="1">Kapat</button></div><div class="tray-list">' + t.html + '</div></div>';
  }
  function notificationsPopover() {
    var c = unreadCount();
    return '<div class="overlay-backdrop" data-close-overlay="1"></div><div class="notif-pop" role="dialog" aria-label="Bildirimler"><div class="pop-head"><b>Bildirimler' + (c ? ' · ' + c + ' yeni' : '') + '</b><button type="button" data-mark-all>Tümünü okundu işaretle</button></div>' + NOTIFS.map(function (n) { return '<button type="button" class="notif-row' + (n.unread ? "" : " read") + '" data-notif="' + n.id + '"><span class="avatar">' + esc(n.by.slice(0, 2).toUpperCase()) + '</span><div><b>' + esc(n.by) + ' ' + esc(n.title) + '</b><small>' + esc(n.desc) + '</small></div><span class="unread-dot"></span><time>' + esc(n.time) + '</time></button>'; }).join("") + '<div class="pop-foot"><button type="button" data-page="notifications">Tüm bildirimleri gör</button><button type="button" data-close-overlay="1">Kapat</button></div></div>';
  }
  function menuDrawer() {
    var links = [["profile", "user", "Profilim"], ["groups", "users", "Gruplarım"], ["businesses", "store", "İşletmelerim"], ["institutions", "bank", "Kurumlarım"], ["settings", "settings", "Hesap ayarları"], ["help", "help", "Yardım"]];
    return '<div class="drawer-backdrop" data-close-overlay="1"></div><aside class="drawer" aria-label="Menü"><div class="drawer-head">' + av("AÖ") + '<div><b>Alper Ö.</b><small>' + esc(CTX[state.context].label) + ' · Sahil</small></div><button type="button" data-close-overlay="1" aria-label="Kapat">✕</button></div><div class="drawer-label">Hesap</div>' + links.map(function (l) { return '<button type="button" class="drawer-link" data-page="' + l[0] + '">' + ic(l[1]) + l[2] + '</button>'; }).join("") + '<div class="drawer-foot"><button type="button" class="drawer-link" data-close-overlay="1">' + ic("logout") + 'Çıkış yap</button></div></aside>';
  }
  function downloadSheet() {
    var pattern = "1111111010101110011011111011101101011011111010101111111";
    var cells = pattern.split("").map(function (bit) { return '<i style="opacity:' + bit + '"></i>'; }).join("");
    return '<div class="overlay-backdrop" data-close-overlay="1"></div><section class="download-sheet" aria-label="Uygulamayı indir"><h2>Mahallemiz uygulaması</h2><p>Mahallen cebinde. Bildirimleri, mesajları ve mahalle akışını uygulamadan takip et.</p><div class="download-main"><div class="qr" aria-label="QR kod">' + cells + '</div><div class="download-info"><b>Telefonuna indir</b><button type="button" class="store-btn" data-store="App Store">' + ic("download") + '<span>App Store<small>iPhone için</small></span></button><button type="button" class="store-btn" data-store="Google Play">' + ic("download") + '<span>Google Play<small>Android için</small></span></button></div></div><button type="button" class="sheet-close" data-close-overlay="1">Daha sonra</button></section>';
  }
  function overlayHtml() {
    if (state.overlay === "notifications") return notificationsPopover();
    if (state.overlay === "menu") return menuDrawer();
    if (state.overlay === "download") return downloadSheet();
    return "";
  }
  function navActive(tab) {
    if (tab === "feed") return state.page === "feed" && !state.tray ? " on" : "";
    if (tab === "mahalle") return state.page === "mahalle" || state.tray === "mahalle" ? " on" : "";
    if (tab === "messages") return state.page === "messages" || state.page === "chat" || state.page === "group" || state.tray === "messages" ? " on" : "";
    if (tab === "widget") return state.page === "widget" ? " on" : "";
    return "";
  }
  function navHtml() {
    return '<nav class="bottom-nav"><button type="button" class="nav-btn' + navActive("feed") + '" data-nav="feed">' + ic("home") + '<span class="nav-label">Akış</span></button><button type="button" class="nav-btn' + navActive("mahalle") + '" data-nav="mahalle">' + ic("pin") + '<span class="nav-label">Mahalle</span></button><button type="button" class="nav-btn has-unread' + navActive("messages") + '" data-nav="messages">' + ic("message") + '<span class="nav-label">Mesajlar</span><small class="nav-sub">Gruplar</small></button><button type="button" class="nav-btn' + navActive("widget") + '" data-nav="widget">' + ic("grid") + '<span class="nav-label">Widget</span></button></nav>';
  }
  function dsPostOfficial() { return '<article class="ds-post"><div class="ds-post-head">' + av("TB") + '<div class="ds-post-meta"><b>Test Belediyesi <span class="post-badge">Resmî</span></b><small>Duyuru · 3 saat önce</small></div></div><h2>Park düzenlemesi hakkında bilgilendirme</h2><p>Sahil parkında yürüyüş yolları ve aydınlatma yenileniyor. Çalışma boyunca alternatif giriş kullanılacak.</p></article>'; }
  function dsPostNeighbor() { return '<article class="ds-post"><div class="ds-post-head">' + av("MK") + '<div class="ds-post-meta"><b>Merve K. <span class="post-badge">Komşu</span></b><small>Sahil · 12 dk önce</small></div></div><h2>Cumartesi çocuklar için park etkinliği</h2><p>Katılmak isteyen komşular yorumda buluşalım. Parkın girişinde saat 14.00’te buluşuyoruz.</p></article>'; }
  function dsPostBusiness() { return '<article class="ds-post"><div class="ds-post-head">' + av("MZ") + '<div class="ds-post-meta"><b>Mahallemiz.net <span class="post-badge">İşletme</span></b><small>1 saat önce</small></div></div><h2>Yeni sezon kampanyamız başladı</h2><p>Mahalle sakinlerine özel hafta içi indirimi. Profilimizden hizmetlerimizi görebilirsiniz.</p></article>'; }
  function desktopHtml() {
    var c = CTX[state.context];
    var chips = Object.keys(CTX).map(function (k) { return '<button type="button" class="' + (state.context === k ? "on" : "") + '" data-dcontext="' + k + '">' + CTX[k].label + '</button>'; }).join("");
    var posts = state.context === "isletme" ? dsPostBusiness() + dsPostNeighbor() : state.context === "kurum" ? dsPostOfficial() + dsPostOfficial() : state.context === "misafir" ? dsPostOfficial() : dsPostOfficial() + dsPostNeighbor();
    var composer = state.context === "misafir" ? '' : '<div class="ds-composer">' + av("AÖ") + '<div class="ds-composer-main"><b>' + (state.context === "isletme" ? "Kampanya veya duyuru paylaş…" : state.context === "kurum" ? "Kurum adına duyuru yaz…" : "Sahil mahallesine yaz…") + '</b><small>Sahil Mahallesi · herkese açık</small></div><span class="ds-send">' + ic("send") + '</span></div>';
    return '<div class="dapp"><aside class="ds-side"><div class="ds-brand"><span class="ds-mark">M</span>Mahallemiz</div><nav class="ds-nav"><button class="on">' + ic("home") + 'Akış</button><button>' + ic("pin") + 'Mahalle</button><button>' + ic("message") + 'Mesajlar <small>Gruplar</small></button><button>' + ic("grid") + 'Widget</button></nav><div class="ds-context">' + av("AÖ") + '<div><b>' + esc(c.label) + '</b><small>Sahil · MH-932212</small></div>' + ic("refresh") + '</div><div class="ds-user">' + av("AÖ") + '<div><b>Alper Ö.</b><small>Sakin · Ana mahalle</small></div></div></aside><div class="ds-main"><header class="ds-top"><div class="ds-search">' + ic("search") + '<input placeholder="Paylaşım, kişi veya yer ara" aria-label="Ara"></div><button type="button" class="ds-btn">' + ic("download") + 'Uygulamayı indir</button><span class="ds-icon">' + ic("bell") + (unreadCount() ? '<span class="ds-badge">' + unreadCount() + '</span>' : '') + '</span><span class="ds-icon">' + av("AÖ") + '</span></header><div class="ds-ctxrow">' + chips + '</div><div class="ds-body"><main class="ds-feed"><div class="ds-page-head"><p class="eyebrow">' + c.eyebrow + '</p><h1>' + c.title + '</h1><p>' + c.sub + '</p></div>' + composer + '<div class="ds-scope"><span class="on">Mahallem</span><span>İlçem</span><span>İlim</span></div>' + posts + '</main><aside class="ds-rail"><div class="ds-widget"><h3>Mahallene davet et</h3><p>WhatsApp ile tek dokunuşta komşunu davet et.</p><button type="button" class="ds-btn" style="margin-top:6px">Davet et</button></div><div class="ds-widget"><h3>Yaklaşan etkinlikler</h3><div class="ds-line"><span>Park buluşması</span><b>14 Ara</b></div><div class="ds-line"><span>Çocuk atölyesi</span><b>21 Ara</b></div><div class="ds-line"><span>Kahve sohbeti</span><b>28 Ara</b></div></div><div class="ds-widget"><h3>Mahalle nabzı</h3><div class="ds-line"><span>Bu hafta</span><b>38 paylaşım</b></div><div class="ds-mini"><i style="width:72%"></i></div><p style="margin-top:4px">Geçen haftaya göre %12 daha aktif.</p></div></aside></div></div></div>';
  }
  function renderDesktop() {
    var el = document.getElementById("desktop-preview");
    if (el) el.innerHTML = desktopHtml();
  }
  function setDevice(mode) {
    state.device = mode;
    var stage = document.getElementById("demo-stage");
    if (stage) stage.dataset.device = mode;
    document.querySelectorAll("[data-device-mode]").forEach(function (b) { b.classList.toggle("on", b.dataset.deviceMode === mode); });
  }
  function render(preserveScroll) {
    var old = document.querySelector(".feed-scroll");
    var y = old ? old.scrollTop : 0;
    app.innerHTML = '<div class="app">' + statusHtml() + headHtml() + ctxHtml() + searchHtml() + '<div class="feed-scroll">' + pageHtml() + '</div>' + navHtml() + overlayHtml() + trayHtml() + (state.toast ? '<div class="toast">' + esc(state.toast) + '</div>' : '') + '</div>';
    if (preserveScroll) { var feed = document.querySelector(".feed-scroll"); if (feed) feed.scrollTop = y; }
  }
  app.addEventListener("click", function (e) {
    var ctx = e.target.closest("[data-context]");
    if (ctx) { state.context = ctx.dataset.context; state.page = "feed"; state.tray = null; state.overlay = null; state.scope = "Mahallem"; renderDesktop(); render(); notify(CTX[state.context].label + " görünümü"); return; }
    var action = e.target.closest("[data-action]");
    if (action) {
      var a = action.dataset.action;
      if (a === "notifications") state.overlay = state.overlay === "notifications" ? null : "notifications";
      else if (a === "menu") state.overlay = state.overlay === "menu" ? null : "menu";
      else if (a === "download") state.overlay = "download";
      state.tray = null;
      render(true);
      return;
    }
    var nav = e.target.closest("[data-nav]");
    if (nav) {
      var n = nav.dataset.nav;
      state.overlay = null;
      if (n === "feed") { state.page = "feed"; state.tray = null; }
      else if (n === "widget") { state.page = "widget"; state.tray = null; }
      else if (n === "messages") { state.tray = state.tray === "messages" ? null : "messages"; if (state.tray) state.trayTab = "messages"; }
      else { state.tray = state.tray === n ? null : n; }
      render(true);
      return;
    }
    var trayTab = e.target.closest("[data-tray-tab]");
    if (trayTab) { state.trayTab = trayTab.dataset.trayTab; render(true); return; }
    var page = e.target.closest("[data-page]");
    if (page) {
      state.page = page.dataset.page;
      if (page.dataset.name) state.chat = page.dataset.name;
      state.overlay = null;
      state.tray = null;
      render();
      return;
    }
    var notif = e.target.closest("[data-notif]");
    if (notif) {
      var item = NOTIFS.filter(function (n) { return String(n.id) === notif.dataset.notif; })[0];
      if (item) item.unread = false;
      state.overlay = null;
      state.page = "notifications";
      render();
      return;
    }
    var mark = e.target.closest("[data-mark-all]");
    if (mark) { NOTIFS.forEach(function (n) { n.unread = false; }); notify("Tüm bildirimler okundu"); render(true); return; }
    var scope = e.target.closest("[data-scope]");
    if (scope) { state.scope = scope.dataset.scope; render(true); return; }
    var back = e.target.closest("[data-back]");
    if (back) { state.page = back.dataset.back === "messages" ? "messages" : "feed"; state.overlay = null; state.tray = null; render(); return; }
    if (e.target.closest("[data-close-overlay]")) { state.overlay = null; render(true); return; }
    if (e.target.closest("[data-close-tray]")) { state.tray = null; render(true); return; }
    var store = e.target.closest("[data-store]");
    if (store) { notify(store.dataset.store + " mağaza bağlantısı demo"); return; }
    var widgetAdd = e.target.closest("[data-widget-add]");
    if (widgetAdd) { notify(widgetAdd.dataset.widgetAdd + " widget’ı eklendi (demo)"); return; }
  });
  document.getElementById("desktop-preview").addEventListener("click", function (e) {
    var c = e.target.closest("[data-dcontext]");
    if (c) { state.context = c.dataset.dcontext; state.page = "feed"; state.tray = null; state.overlay = null; renderDesktop(); render(); }
  });
  document.querySelectorAll("[data-device-mode]").forEach(function (b) {
    b.addEventListener("click", function () { setDevice(b.dataset.deviceMode); });
  });
  setDevice(window.innerWidth >= 1000 ? "both" : "mobile");
  renderDesktop();
  render();
})();
