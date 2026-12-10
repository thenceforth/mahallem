(function () {
  'use strict';
  // feed modülü. app.js içinden window.MHMods.feed(ctx) ile kurulur.
  window.MHMods = window.MHMods || {};
  window.MHMods.feed = function (ctx) {
    var canWriteFeed = ctx.canWriteFeed, canWriteHere = ctx.canWriteHere, esc = ctx.esc, icon = ctx.icon, verifyBadge = ctx.verifyBadge, siteConfirm = ctx.siteConfirm, toast = ctx.toast, timeAgo = ctx.timeAgo, postTimeLabel = ctx.postTimeLabel, initials = ctx.initials, publicName = ctx.publicName, api = ctx.api, renderApp = ctx.renderApp, loadFeed = ctx.loadFeed, activeInstitutionAccount = ctx.activeInstitutionAccount, currentBusinessAccount = ctx.currentBusinessAccount, accountCommentIdentity = ctx.accountCommentIdentity, myAnnouncementInstitution = ctx.myAnnouncementInstitution, institutionAlertIlce = ctx.institutionAlertIlce, institutionAlertMaxScope = ctx.institutionAlertMaxScope, bizAvatar = ctx.bizAvatar, instAvatar = ctx.instAvatar, updatePostState = ctx.updatePostState, state = ctx.state, shouldShowPasskeyNudge = ctx.shouldShowPasskeyNudge, renderPasskeyNudge = ctx.renderPasskeyNudge;
  // Aktif hesap bağlamı: sakin / kurum / işletme. Aynı kullanıcı üç bağlamda da yazabilir; aksiyonlar bağlama göre ayrılır.
  function inResidentContext() { return !activeInstitutionAccount() && !currentBusinessAccount(); }
  if (window.MHPostX) window.MHPostX.setup({ state: state, api: api, esc: esc, icon: icon, toast: toast, siteConfirm: siteConfirm, renderApp: renderApp, loadFeed: loadFeed, loadComments: function (id) { return loadComments(id); }, timeAgo: timeAgo, publicName: publicName, verifyBadge: verifyBadge, canWriteFeed: canWriteFeed, activeInstitutionAccount: activeInstitutionAccount, currentBusinessAccount: currentBusinessAccount });
  function ownsCommentInContext(c) {
    var ai = activeInstitutionAccount(), cb = currentBusinessAccount();
    if (c.institution_id) return !!(ai && ai.id === c.institution_id);
    if (c.business_id) return !!(cb && cb.id === c.business_id);
    return !ai && !cb;
  }
    function renderBusinessComposer(biz) {
      if (!biz) return '';
      return '<section class="prod-card prod-compose-card prod-h4-composer" id="biz-composer" data-biz-id="' + esc(biz.id) + '">' +
        '<div class="prod-h4-bar" id="biz-composer-bar" role="button" tabindex="0" aria-expanded="false" aria-label="İşletme adına paylaşım alanını aç">' +
          '<span class="prod-h4-scope-pin">' + icon('store', 14) + '</span>' +
          '<span class="prod-h4-scope-copy"><b>' + esc(biz.name) + ' adına yaz…</b><span class="prod-h4-scope-badge">İşletme</span></span>' +
          '<button type="button" class="prod-h4-send" id="biz-composer-open" aria-label="İşletme adına paylaşım alanını aç">' + icon('send', 13) + '</button>' +
        '</div>' +
        '<div class="prod-h4-expand"><form id="biz-post-form" class="prod-composer">' +
          '<div class="prod-composer-top"><div><span class="prod-badge">İşletme paylaşımı</span> <b>' + esc(biz.name) + '</b></div><span class="prod-muted" style="font-size:11.5px">İşletme adına</span></div>' +
          '<label class="prod-field"><span>Tür</span><select class="prod-select" id="biz-post-cat"><option value="duyuru">Duyuru</option><option value="sohbet">Sohbet</option><option value="etkinlik">Etkinlik</option></select></label>' +
          '<textarea class="prod-textarea" id="biz-post-body" maxlength="5000" rows="3" placeholder="İşletmen adına bir paylaşım yaz…"></textarea>' +
          '<div class="prod-event-fields" id="biz-event-fields" style="display:none">' +
            '<label class="prod-field"><span>Tarih</span><input class="prod-input" type="date" id="biz-event-date"></label>' +
            '<label class="prod-field"><span>Saat</span><input class="prod-input" type="time" id="biz-event-time"></label>' +
            '<label class="prod-field" style="grid-column:1/-1"><span>Yer</span><input class="prod-input" id="biz-event-place" maxlength="120" placeholder="Örn. İşletme önü, mahalle meydanı"></label>' +
          '</div>' +
          '<p class="prod-note">Bu paylaşım ' + esc(biz.name) + ' işletmesi adına yayınlanır.</p>' +
          '<div class="prod-row"><button class="prod-btn" id="biz-post-send" type="submit">' + icon('send', 14) + ' Paylaş</button></div>' +
        '</form></div></section>';
    }
    function renderInstitutionComposer(inst) {
      if (!inst) return '';
      var isMuni = inst.kind === 'belediye';
      var maxScope = institutionAlertMaxScope(inst);
      var scopeSelect;
      if (!isMuni) {
        scopeSelect = '<div class="prod-inst-scope-note">' + icon('pin', 14) + ' Resmî uyarı bandı yalnızca kendi mahallesinde görünür.</div>';
      } else if (maxScope === 'il') {
        scopeSelect = '<div class="prod-inst-scope"><label class="prod-field"><span>Uyarı bandı kapsamı</span><select class="prod-select" id="inst-announce-scope"><option value="il" selected>Tüm il geneli</option><option value="ilce">Birden fazla ilçe seç</option><option value="ilce_tum">Kendi ilçemdeki tüm mahalleler</option><option value="mahalle">Birden fazla mahalle seç</option></select></label></div>' +
          '<div class="prod-inst-targets" id="inst-target-panel" hidden><div class="prod-target-head"><span id="inst-target-title">Mahalleler</span><button class="prod-linkbtn" type="button" id="inst-target-all">Tümünü seç</button></div><div class="prod-target-list" id="inst-hood-list"><span class="prod-muted">Mahalleler yükleniyor…</span></div><div class="prod-target-list" id="inst-district-list" hidden><span class="prod-muted">İlçeler yükleniyor…</span></div></div>';
      } else {
        scopeSelect = '<div class="prod-inst-scope"><label class="prod-field"><span>Uyarı bandı kapsamı</span><select class="prod-select" id="inst-announce-scope"><option value="ilce_tum" selected>' + esc(institutionAlertIlce(inst)) + ' ilçesindeki tüm mahalleler</option><option value="mahalle">' + esc(institutionAlertIlce(inst)) + ' içinde mahalle seç</option></select></label></div>' +
          '<div class="prod-inst-targets" id="inst-target-panel" hidden><div class="prod-target-head"><span id="inst-target-title">Mahalleler</span><button class="prod-linkbtn" type="button" id="inst-target-all">Tümünü seç</button></div><div class="prod-target-list" id="inst-hood-list"><span class="prod-muted">Mahalleler yükleniyor…</span></div><div class="prod-target-list" id="inst-district-list" hidden></div></div>';
      }
      var alertOption = isMuni
        ? '<label class="prod-alert-check"><input type="checkbox" id="inst-official-alert"> <span>Resmî uyarı bandında göster</span></label>' +
          '<div class="prod-alert-fields" id="inst-alert-fields" hidden><label class="prod-field"><span>Uyarı seviyesi</span><select class="prod-select" id="inst-alert-level"><option value="info">Bilgilendirme</option><option value="warning">Dikkat</option><option value="critical">Acil</option></select></label><label class="prod-field"><span>Geçerlilik bitişi <small>(isteğe bağlı)</small></span><input class="prod-input" type="datetime-local" id="inst-alert-until"></label>' + scopeSelect + '<p class="prod-note" id="inst-announce-target-note">Uyarı bandı seçilen kapsamda görünür.</p></div>'
        : '';
      return '<section class="prod-card prod-compose-card prod-h4-composer" id="inst-composer">' +
        '<div class="prod-h4-bar" id="inst-composer-bar" role="button" tabindex="0" aria-expanded="false" aria-label="Kurum adına paylaşım alanını aç">' +
          '<span class="prod-h4-scope-pin">' + icon(isMuni ? 'bank' : 'pin', 14) + '</span>' +
          '<span class="prod-h4-scope-copy"><b>' + esc(inst.name) + ' adına yaz…</b><span class="prod-h4-scope-badge">İl geneli</span></span>' +
          '<button type="button" class="prod-h4-send" id="inst-composer-open" aria-label="Kurum adına paylaşım alanını aç">' + icon('send', 13) + '</button>' +
        '</div>' +
        '<div class="prod-h4-expand"><form id="inst-announce-form" class="prod-composer">' +
          '<div class="prod-composer-top"><div><span class="prod-badge">Resmî duyuru</span> <b>' + esc(inst.name) + '</b></div><span class="prod-muted" style="font-size:11.5px">İl geneli yayın</span></div>' +
          '<textarea class="prod-textarea" id="inst-announce-body" maxlength="5000" rows="3" placeholder="Mahalle sakinlerine resmî duyurunu yaz…"></textarea>' +
          '<p class="prod-note">Duyuru ' + esc(inst.il) + ' il genelindeki tüm mahalle duvarlarında yayınlanır.</p>' +
          alertOption +
          '<div class="prod-row"><button class="prod-btn" id="inst-announce-send" type="submit">' + icon('send', 14) + ' Paylaş</button></div>' +
        '</form></div></section>';
    }

    async function loadInstTargetOptions(inst) {
      if (!inst || inst.kind !== 'belediye') return;
      var hoodList = document.getElementById('inst-hood-list');
      var distList = document.getElementById('inst-district-list');
      if (!hoodList || !distList) return;
      var maxScope = institutionAlertMaxScope(inst);
      try {
        var url = '/rest/v1/hoods?select=id,name,ilce&status=eq.active&il=eq.' + encodeURIComponent(inst.il) + '&order=name.asc&limit=500';
        if (maxScope === 'ilce') url += '&ilce=eq.' + encodeURIComponent(institutionAlertIlce(inst));
        var rows = await api(url);
        if (!rows || !rows.length) { hoodList.innerHTML = '<span class="prod-muted">Uygun mahalle bulunamadı.</span>'; distList.innerHTML = hoodList.innerHTML; return; }
        hoodList.innerHTML = rows.map(function (h) {
          return '<label class="prod-target-chip"><input type="checkbox" data-inst-hood value="' + h.id + '"><span><b>' + esc(h.name) + '</b><small>' + esc(h.ilce || institutionAlertIlce(inst) || '') + '</small></span></label>';
        }).join('');
        var districts = [];
        rows.forEach(function (h) { if (h.ilce && districts.indexOf(h.ilce) < 0) districts.push(h.ilce); });
        districts.sort(function (a, b) { return a.localeCompare(b, 'tr'); });
        distList.innerHTML = districts.map(function (d) {
          return '<label class="prod-target-chip"><input type="checkbox" data-inst-district value="' + esc(d) + '"><span><b>' + esc(d) + '</b><small>İlçedeki tüm mahalleler</small></span></label>';
        }).join('');
      } catch (e) { hoodList.innerHTML = '<span class="prod-muted">Mahalleler yüklenemedi.</span>'; }
    }

    function syncInstAnnounceScope() {
      var scopeEl = document.getElementById('inst-announce-scope');
      var inst = myAnnouncementInstitution();
      var panel = document.getElementById('inst-target-panel');
      var hoodList = document.getElementById('inst-hood-list');
      var distList = document.getElementById('inst-district-list');
      var title = document.getElementById('inst-target-title');
      var note = document.getElementById('inst-announce-target-note');
      if (!inst) return;
      if (!scopeEl) {
        if (panel) panel.hidden = true;
        if (note) note.textContent = 'Uyarı bandı yalnızca ' + esc(institutionAlertIlce(inst) || inst.il) + ' mahallesinde görünür.';
        return;
      }
      var scope = scopeEl.value;
      var needsList = scope === 'mahalle' || scope === 'ilce';
      if (panel) panel.hidden = !needsList;
      if (hoodList) hoodList.hidden = scope !== 'mahalle';
      if (distList) distList.hidden = scope !== 'ilce';
      if (title) title.textContent = scope === 'ilce' ? 'İlçeler' : 'Mahalleler';
      if (note) {
        var area = scope === 'il' ? inst.il : scope === 'ilce_tum' ? (inst.il + ' / ' + (institutionAlertIlce(inst) || 'ilçe')) : '';
        note.textContent = scope === 'mahalle' ? 'Seçtiğin mahallelerde resmî uyarı bandı görünür; duyuru yine il geneline gider.'
          : scope === 'ilce' ? 'Seçtiğin ilçelerdeki tüm mahallelerde resmî uyarı bandı görünür; duyuru yine il geneline gider.'
          : 'Resmî uyarı bandı ' + area + ' kapsamında görünür; duyuru yine il geneline gider.';
      }
    }

    function whatsappInviteUrl() {
      var code = state.profile && state.profile.user_no ? state.profile.user_no : '';
      var url = location.origin + '/?ref=' + encodeURIComponent(code);
      var text = 'Mahallemiz’e katıl, mahallendeki komşularla buluş: ' + url;
      return 'https://wa.me/?text=' + encodeURIComponent(text);
    }
    function whatsappMemberNumberUrl() {
      var no = state.profile && state.profile.user_no ? state.profile.user_no : '';
      var text = 'Mahallemiz üye numaram: ' + no + ' · mahallemiz.net';
      return 'https://wa.me/?text=' + encodeURIComponent(text);
    }

    function whatsappInviteCard() {
      return '<section class="prod-invite-banner">' +
        '<span class="prod-invite-banner-ic">' + icon('users', 20) + '</span>' +
        '<div class="prod-invite-banner-txt"><b>Mahallene komşu davet et</b><span>WhatsApp’tan tek dokunuşla paylaş; mahallen büyüsün.</span></div>' +
        '<a class="prod-btn" href="' + whatsappInviteUrl() + '" target="_blank" rel="noopener">WhatsApp’tan davet et</a>' +
        '</section>';
    }

    function pollOptionRowHtml(value) {
      return '<div class="prod-poll-option-row"><span class="prod-poll-option-no">1</span><input class="prod-input" data-poll-opt maxlength="80" value="' + esc(value || '') + '" placeholder="Seçenek">' +
        '<span class="prod-poll-option-tools"><button type="button" class="prod-poll-tool" data-poll-up="1" title="Yukarı taşı" aria-label="Seçeneği yukarı taşı">↑</button><button type="button" class="prod-poll-tool" data-poll-down="1" title="Aşağı taşı" aria-label="Seçeneği aşağı taşı">↓</button><button type="button" class="prod-poll-tool prod-poll-tool--remove" data-poll-remove="1" title="Seçeneği kaldır" aria-label="Seçeneği kaldır">×</button></span></div>';
    }

    function feedSkeletonHtml() {
      var one = '<section class="prod-card prod-skel-card"><div class="prod-skel-head"><span></span><div><i class="w40"></i><i class="w25"></i></div></div><i class="w90"></i><i class="w76"></i><i class="w55"></i><div class="prod-skel-actions"><i class="w18"></i><i class="w18"></i></div></section>';
      return one + one + one;
    }

    function renderFeed() {
      var f = state.feed;
      if (f.alt && window.MHPostX) return window.MHPostX.renderAlt(renderPost);
      var scope = f.scope || 'mahalle';
      var guestMode = !!f.guestMode;
      var activeInst = activeInstitutionAccount();
      var activeBiz = currentBusinessAccount();
      var instCanPublish = !!(activeInst && (activeInst.member_role === 'sahip' || activeInst.can_publish));
      var scopeTitles = { mahalle: 'Mahalle akışı', ilce: 'İlçe akışı', il: 'İl akışı' };
      var scopeSub = guestMode
        ? 'Misafir mahalledesin. Yalnızca okuyabilirsin; paylaşım ve yorum yapılamaz.'
        : '';
      if (guestMode && scope === 'mahalle') scopeTitles.mahalle = 'Misafir mahalle akışı';
      var filterHood = f.hoodName || 'Mahalle';
      var filterIlce = f.hoodIlce || 'İlçe';
      var filterIl = f.hoodIl || 'İl';
      var belScopes = activeInst && activeInst.kind === 'belediye' ? (activeInst.belde ? ['belde', 'ilce', 'il'] : ['ilce', 'il']) : null;
      var belIlce = activeInst && activeInst.ilce ? activeInst.ilce : filterIlce;
      var belName = activeInst && activeInst.belde ? activeInst.belde : '';
      function crumb(sc, txt) { return '<span class="prod-filter-crumb' + (scope === sc ? ' on' : '') + '">' + esc(txt) + '</span>'; }
      function ftab(sc, title, sub) { return '<button type="button" class="prod-feed-filter-tab' + (scope === sc ? ' on' : '') + '" data-feed-scope="' + sc + '"><b>' + esc(title) + '</b><small>' + esc(sub) + '</small></button>'; }
      var crumbsHtml, tabsHtml;
      if (belScopes) {
        scopeTitles = { belde: 'Belde akışı', ilce: belName ? 'İlçe akışı' : 'Belediye sınırları akışı', il: 'İl akışı' };
        crumbsHtml = crumb('il', filterIl) + icon('chevron-right', 11) + crumb('ilce', belIlce) + (belName ? icon('chevron-right', 11) + crumb('belde', belName) : '');
        tabsHtml = '<div class="prod-feed-filter-tabs">' + (belName ? ftab('belde', 'Beldem', belName) : '') + ftab('ilce', belName ? 'İlçem' : 'Belediye sınırları', belIlce) + ftab('il', 'İlim', filterIl) + '</div>';
      } else {
        crumbsHtml = crumb('il', filterIl) + icon('chevron-right', 11) + crumb('ilce', filterIlce) + icon('chevron-right', 11) + crumb('mahalle', filterHood);
        tabsHtml = '<div class="prod-feed-filter-tabs">' + ftab('mahalle', 'Mahallem', filterHood) + ftab('ilce', 'İlçem', filterIlce) + ftab('il', 'İlim', filterIl) + '</div>';
      }
      var feedFilter = '<section class="prod-feed-filter" aria-label="Akış konumu filtresi">' +
        '<div class="prod-feed-filter-head"><b>Akış konumu</b><span class="prod-feed-filter-badge">Filtre</span></div>' +
        '<div class="prod-feed-filter-crumbs">' + crumbsHtml + '</div>' +
        tabsHtml +
        '<p class="prod-feed-filter-hint">' + icon('info', 12) + '<span>Buradaki seçim <b>yalnızca görünen akışı</b> filtreler; paylaşım kapsamını değiştirmez.</span></p>' +
      '</section>';
      var header = '<div class="prod-page-h"><div>' +
        '<p class="prod-eyebrow">' + esc(scope === 'mahalle' ? (f.hoodName || 'Mahallen') : (scope === 'il' ? (f.hoodIl || 'İl') : scope === 'belde' ? (belName || 'Belde') : (belScopes ? belIlce : (f.hoodIlce || 'İlçe')))) + ' · kapsam</p>' +
        '<h1 class="prod-title">' + scopeTitles[scope] + '</h1>' +
        (scopeSub ? '<p class="prod-sub">' + scopeSub + '</p>' : '') + '</div></div>';
      var activeAlerts = scope === 'mahalle' ? (f.posts || []).filter(function (p) {
        return p.official_alert && (!p.alert_until || new Date(p.alert_until).getTime() > Date.now());
      }).slice(0, 2) : [];
      var alertBanner = activeAlerts.length ? '<div class="prod-alert-stack">' + activeAlerts.map(function (a) {
        var inst = a.institution ? (Array.isArray(a.institution) ? a.institution[0] : a.institution) : null;
        var level = a.alert_level === 'critical' ? 'critical' : a.alert_level === 'warning' ? 'warning' : 'info';
        var canManageAlert = !!(inst && activeInst && instCanPublish && inst.id === activeInst.id);
        var alertActions = canManageAlert
          ? '<span class="prod-alert-actions"><button type="button" class="prod-alert-action" data-alert-edit="' + esc(a.id) + '">Düzenle</button><button type="button" class="prod-alert-action prod-alert-action--danger" data-alert-remove="' + esc(a.id) + '">Sil</button></span>'
          : '';
        return '<article class="prod-alert prod-alert--' + level + '"><span class="prod-alert-ic">' + icon('shield', 18) + '</span><div class="prod-alert-body"><div class="prod-alert-top"><b>Resmî uyarı</b><span>' + esc(inst ? inst.name : 'Yetkili kurum') + '</span><time>' + esc(timeAgo(a.created_at)) + '</time>' + alertActions + '</div><button type="button" class="prod-alert-text" data-alert-expand="' + esc(a.id) + '" aria-expanded="false"><span class="prod-alert-line">' + esc(String(a.body || '')) + '</span><span class="prod-alert-chevron" aria-hidden="true">⌄</span></button></div></article>';
      }).join('') + '</div>' : '';
      var instComposer = !guestMode && activeInst && instCanPublish ? renderInstitutionComposer(activeInst) : '';
      var bizComposer = !guestMode && activeBiz ? renderBusinessComposer(activeBiz) : '';
      var accountBanner = '';
      var noInstPublish = activeInst && !instCanPublish
        ? '<section class="prod-card prod-inst-no-publish"><b>Bu kurumda paylaşım yetkin yok.</b><p>Kurum adına paylaşım yapmak için kurum sahibinden paylaşım yetkisi isteyebilirsin.</p><div class="prod-row"><button class="prod-btn ghost sm" type="button" data-inst-open="' + activeInst.id + '">Kurum bilgileri</button><button class="prod-btn ghost sm" type="button" data-account-switcher="1">Bağlam değiştir</button></div></section>'
        : '';
      var q = String(f.search || '').toLocaleLowerCase('tr-TR').trim();
      var visiblePosts = (f.posts || []).filter(function (p) {
        if (!q) return true;
        var inst = p.institution ? (Array.isArray(p.institution) ? p.institution[0] : p.institution) : null;
        var hay = [p.body, p.author_display, inst && inst.name, p.event_place].filter(Boolean).join(' ').toLocaleLowerCase('tr-TR');
        return hay.indexOf(q) >= 0;
      });
      visiblePosts = visiblePosts.filter(function (p) { return (!state.blockedIds || !state.blockedIds[p.author_id]) && !(state.hiddenBizIds && p.business_id && state.hiddenBizIds[p.business_id]); });
      if (f.sort === 'trending') visiblePosts = visiblePosts.slice().sort(function (a, b) { return (Number(b.comment_count) || 0) - (Number(a.comment_count) || 0); });
      var feedTools = (f.posts && f.posts.length) ? '<div class="prod-feed-tools" role="search">' +
        '<form class="prod-feed-search" id="feed-search-form">' +
          '<span class="prod-feed-search-icon" aria-hidden="true">' + icon('search', 16) + '</span>' +
          '<input id="feed-search" maxlength="80" placeholder="Paylaşım, kişi veya yer ara" aria-label="Akışta ara" value="' + esc(f.search || '') + '">' +
          (f.search ? '<button class="prod-feed-search-clear" id="feed-clear" type="button" aria-label="Aramayı temizle">' + icon('x', 14) + '</button>' : '') +
        '</form>' +
        (inResidentContext() ? '<button type="button" class="prod-btn ghost sm px-saved-btn" data-px="saved">' + icon('bookmark', 14) + '<span>Kaydettiklerim</span></button>' : '') +
        '</div>' : '';
      var passkeyNudge = state.view === 'feed' && shouldShowPasskeyNudge() ? renderPasskeyNudge() : '';
      var todayCard = '';
      if (!q) {
        var now = new Date();
        var todayKey = now.toISOString().slice(0, 10);
        var todayEvents = (f.posts || []).filter(function (p) { return p.category === 'etkinlik' && p.event_at && String(p.event_at).slice(0, 10) === todayKey; });
        var dayStart = new Date(); dayStart.setHours(0, 0, 0, 0);
        var todayAnnouncements = (f.posts || []).filter(function (p) { return p.category === 'duyuru' && p.created_at && new Date(p.created_at) >= dayStart; });
        var todayAlerts = activeAlerts.length;
        var todayLabel = now.toLocaleDateString('tr-TR', { weekday: 'long', day: 'numeric', month: 'long' });
        var todayBits = [];
        if (todayEvents.length) todayBits.push(todayEvents.length + ' etkinlik');
        if (todayAnnouncements.length) todayBits.push(todayAnnouncements.length + ' duyuru');
        if (todayAlerts) todayBits.push(todayAlerts + ' resmî uyarı');
        todayCard = '<section class="prod-today-card"><div class="prod-today-head"><div><p class="prod-eyebrow">Bugün mahallende</p><h2>' + esc(todayLabel) + '</h2></div><span class="prod-badge">' + (todayBits.length ? todayBits.join(' · ') : 'Sakin bir gün') + '</span></div>' +
          '<div class="prod-today-actions">' +
            '<button type="button" class="prod-today-action" data-view="events"><span class="prod-today-ic">' + icon('calendar', 17) + '</span><span><b>' + (todayEvents.length ? todayEvents.length + ' etkinlik' : 'Etkinlikler') + '</b><small>Bugünkü program</small></span></button>' +
            '<button type="button" class="prod-today-action" data-view="mahalle"><span class="prod-today-ic">' + icon('pin', 17) + '</span><span><b>Mahallem</b><small>Komşular ve işletmeler</small></span></button>' +
            '<a class="prod-today-action" href="' + whatsappInviteUrl() + '" target="_blank" rel="noopener"><span class="prod-today-ic">' + icon('whatsapp', 17) + '</span><span><b>Davet et</b><small>Komşunu mahallene çağır</small></span></a>' +
          '</div><button type="button" class="prod-today-link" data-view="talep">Belediyeye talep veya şikâyet bildir →</button></section>';
      }
      return header + accountBanner + alertBanner + todayCard + passkeyNudge + '<div class="prod-feed-swipe-clip" id="feed-swipe-clip"><div id="feed-anim-panel">' + instComposer + bizComposer +
        (guestMode
          ? '<section class="prod-card"><div class="prod-empty"><b>Misafir mahalledesin</b>Bu mahallede yalnızca okuyabilirsin; paylaşım ve yorum yapılamaz. Ana mahallene dönerek paylaşım yapabilirsin.</div></section>'
          : activeInst
          ? noInstPublish
          : activeBiz
          ? ''
          : canWriteFeed()
          ? '<section class="prod-card prod-compose-card prod-h4-composer" id="post-composer">' +
              '<div class="prod-h4-bar" id="post-composer-bar" role="button" tabindex="0" aria-expanded="false" aria-label="Paylaşım alanını aç">' +
                '<span class="prod-h4-scope-pin">' + icon('pin', 14) + '</span>' +
                '<span class="prod-h4-scope-copy"><b>' + esc(filterHood) + ' mahallesine yaz…</b><span class="prod-h4-scope-badge">İl geneli</span></span>' +
                '<span class="prod-h4-quick">' +
                  [['sohbet','Sohbet','message'],['duyuru','Duyuru','bell'],['etkinlik','Etkinlik','calendar']].map(function (q) {
                    return '<button type="button" class="prod-h4-quick-btn' + (q[0] === 'sohbet' ? ' on' : '') + '" data-post-quick-cat="' + q[0] + '" title="' + q[1] + '" aria-label="' + q[1] + '">' + icon(q[2], 13) + '</button>';
                  }).join('') +
                '</span>' +
                '<button type="button" class="prod-h4-send" id="post-composer-open" aria-label="Paylaşım alanını aç">' + icon('send', 13) + '</button>' +
              '</div>' +
              '<div class="prod-h4-expand"><form id="post-form" class="prod-composer">' +
              '<div class="prod-composer-top"><div class="prod-cat-pills" id="post-cat-pills">' +
                [['sohbet','Sohbet'],['duyuru','Duyuru'],['etkinlik','Etkinlik'],['yardim','Yardım'],['kayip','Kayıp'],['anket','Anket']].map(function (c, i) {
                  return '<button type="button" class="prod-cat-pill' + (i === 0 ? ' on' : '') + '" data-post-cat="' + c[0] + '">' + c[1] + '</button>';
                }).join('') +
              '</div></div>' +
              '<input type="hidden" id="post-cat" value="sohbet">' +
              '<textarea class="prod-textarea" id="post-body" maxlength="5000" rows="3" placeholder="Ne paylaşmak istersin? @ ile işletme veya kurum etiketleyebilirsin"></textarea>' +
              '<p class="prod-note" style="margin:7px 0 0">Paylaşımın il genelinde görünür. Mahalle ve ilçe sekmeleri yalnızca görünümü daraltır.</p>' +
              '<div class="prod-event-fields" id="event-fields" style="display:none">' +
                '<label class="prod-field"><span>Tarih</span><input class="prod-input" type="date" id="post-event-date"></label>' +
                '<label class="prod-field"><span>Saat</span><input class="prod-input" type="time" id="post-event-time"></label>' +
                '<label class="prod-field" style="grid-column:1/-1"><span>Yer</span><input class="prod-input" id="post-event-place" maxlength="120" placeholder="Örn. Mahalle parkı, kahve önü"></label>' +
              '</div>' +
              '<div class="prod-poll-fields" id="poll-fields" style="display:none">' +
                '<div class="prod-poll-builder-head"><span>Anket seçenekleri</span><small id="poll-option-count">2 / 12</small></div>' +
                '<div class="prod-poll-option-list" id="poll-option-list">' + pollOptionRowHtml('') + pollOptionRowHtml('') + '</div>' +
                '<button class="prod-poll-add" type="button" id="poll-add-option">+ Seçenek ekle</button>' +
                '<p class="prod-poll-builder-hint">2–12 seçenek · sıralamayı yukarı/aşağı düğmeleriyle değiştir</p>' +
                '<div class="prod-poll-mode"><span>Cevap biçimi</span><div class="prod-poll-mode-btns"><button class="on" type="button" data-poll-mode="single">Tek seçim</button><button type="button" data-poll-mode="multiple">Çok seçim</button></div></div>' +
                '<input type="hidden" id="poll-multiple" value="0">' +
                '<label class="prod-field" style="grid-column:1/-1"><span>Anket bitişi <small>(isteğe bağlı)</small></span><input class="prod-input" type="datetime-local" id="poll-ends-at"></label>' +
              '</div>' +
              '<div class="prod-row"><button class="prod-btn" id="post-send" type="submit">' + icon('send', 14) + ' Paylaş</button></div>' +
            '</form></div></section>'
          : (instComposer ? '' : '<section class="prod-card"><div class="prod-empty"><b>Onaylı sakin olmadan akışa yazamazsın</b>Mahalle gündemini okuyabilirsin; gönderi ve yorum için onaylı sakin olmalısın.<br><button class="prod-btn sm" style="margin-top:10px" data-open-verification="1">Onaylı sakin ol</button></div></section>')) +
        (f.error ? '<p class="prod-error">' + esc(f.error) + '</p>' : '') +
        feedFilter +
        feedTools +
        '<div class="prod-feed-list" id="feed-swipe-area">' +
          (f.loading ? feedSkeletonHtml() :
            visiblePosts.length ? visiblePosts.map(function (p) {
              return '<section class="prod-card prod-feed-card">' + renderPost(p) + '</section>';
            }).join('') :
            '<section class="prod-card"><div class="prod-empty prod-empty-feed"><b>' + (q ? 'Eşleşen paylaşım yok' : 'Henüz paylaşım yok') + '</b><p>' + (q ? 'Arama kelimeni değiştirip tekrar dene.' : 'Mahallenin ilk paylaşımını sen yap; bir merhaba yeter.') + '</p>' + (q ? '' : '<div class="prod-empty-actions"><button type="button" class="prod-btn sm" data-empty-compose="1">İlk paylaşımı sen yap</button><a class="prod-btn ghost sm" href="' + whatsappInviteUrl() + '" target="_blank" rel="noopener">WhatsApp ile davet et</a></div>') + '</div></section>') +
        '</div>' +
        (!f.loading && f.posts && f.posts.length
          ? '<div class="prod-feed-more">' +
            (f.loadMoreError ? '<p class="prod-feed-more-error">' + esc(f.loadMoreError) + '</p>' : '') +
            (f.hasMore
              ? '<button class="prod-btn ghost sm" id="feed-load-more" type="button">' + (f.loadingMore ? 'Yükleniyor…' : 'Daha fazla yükle') + '</button><p class="prod-feed-more-note">Aşağı kaydırdıkça daha eski gönderiler yüklenir.</p>'
              : '<p class="prod-feed-end">Akışın sonuna geldin.</p>') +
            '</div>'
          : '') +
        '</div></div>';
    }

    function two(n) { return String(n).padStart(2, '0'); }
    function dateInputValue(iso) {
      if (!iso) return '';
      var d = new Date(iso);
      if (isNaN(d.getTime())) return '';
      return d.getFullYear() + '-' + two(d.getMonth() + 1) + '-' + two(d.getDate());
    }
    function timeInputValue(iso) {
      if (!iso) return '';
      var d = new Date(iso);
      if (isNaN(d.getTime())) return '';
      return two(d.getHours()) + ':' + two(d.getMinutes());
    }
    function renderEditPost(p) {
      var cats = [['sohbet','Sohbet'],['duyuru','Duyuru'],['etkinlik','Etkinlik'],['yardim','Yardım'],['kayip','Kayıp'],['anket','Anket']];
      var category = p.category || 'sohbet';
      return '<article class="prod-post"><div class="prod-post-h"><span class="prod-avatar">' + esc(initials(p.author_display)) + '</span>' +
        '<div class="prod-post-b"><b>' + esc(publicName(p.author_display || 'Komşu')) + ' <span class="prod-badge">Düzenleniyor</span></b>' +
        '<small>' + esc(postTimeLabel(p.created_at)) + '</small></div></div>' +
        '<form class="prod-edit-post" data-edit-form="' + p.id + '">' +
          '<div class="prod-cat-pills">' + cats.map(function (c) {
            return '<button type="button" class="prod-cat-pill' + (c[0] === category ? ' on' : '') + '" data-edit-cat="' + c[0] + '">' + c[1] + '</button>';
          }).join('') + '</div>' +
          '<input type="hidden" id="edit-cat" value="' + esc(category) + '">' +
          '<textarea class="prod-textarea" id="edit-body" maxlength="5000" rows="3">' + esc(p.body) + '</textarea>' +
          '<div class="prod-event-fields" id="edit-event-fields" style="display:' + (category === 'etkinlik' ? 'grid' : 'none') + '">' +
            '<label class="prod-field"><span>Tarih</span><input class="prod-input" type="date" id="edit-event-date" value="' + dateInputValue(p.event_at) + '"></label>' +
            '<label class="prod-field"><span>Saat</span><input class="prod-input" type="time" id="edit-event-time" value="' + timeInputValue(p.event_at) + '"></label>' +
            '<label class="prod-field" style="grid-column:1/-1"><span>Yer</span><input class="prod-input" id="edit-event-place" maxlength="120" value="' + esc(p.event_place || '') + '"></label>' +
          '</div>' +
          '<div class="prod-row"><button class="prod-btn sm" type="submit">Kaydet</button><button class="prod-btn ghost sm" type="button" data-edit-cancel="1">Vazgeç</button></div>' +
        '</form></article>';
    }

    function renderCommentRow(c, postId, replies, isReply) {
      var own = c.author_id === state.session.user_id && ownsCommentInContext(c);
      var accountComment = !!(c.institution_id || c.business_id);
      var name = accountComment ? (c.author_display || 'Kurum') : publicName(c.author_display || 'Komşu');
      var accountBadge = c.institution_id ? verifyBadge('✓ Kurum', 'Kurum hesabı') : c.business_id ? verifyBadge('✓ İşletme', 'İşletme hesabı') : '';
      var commentTime = timeAgo(c.created_at);
      var fullTime = c.created_at ? new Date(c.created_at).toLocaleString('tr-TR') : '';
      var actions = window.MHPostX ? window.MHPostX.commentThanks(c) : '';
      if (own) {
        actions += '<button class="prod-comment-action" type="button" data-edit-comment="' + c.id + '">Düzenle</button>';
        actions += '<button class="prod-comment-action prod-comment-action--danger" type="button" data-delete-comment="' + c.id + '">Sil</button>';
      }
      if (!isReply && canWriteHere()) actions += '<button class="prod-comment-action" type="button" data-reply-comment="' + c.id + '">Yanıtla</button>';
      if (!isReply && c.author_id !== state.session.user_id) actions += '<button class="prod-comment-action" type="button" data-report-comment="' + c.id + '">Şikâyet</button>';
      var html = '<div class="prod-comment' + (isReply ? ' prod-comment--reply' : '') + '" data-comment-row="' + c.id + '">' +
        '<span class="prod-comment-avatar" aria-hidden="true">' + esc(initials(name)) + '</span>' +
        '<div class="prod-comment-main">' +
          '<div class="prod-comment-top"><span class="prod-comment-author">' + (function () { var k = c.institution_id ? 'institution:' + c.institution_id : c.business_id ? 'business:' + c.business_id : (c.author_id ? 'resident:' + c.author_id : ''); return k ? '<button type="button" class="acct-link" data-acct="' + esc(k) + '">' + esc(name) + '</button>' : esc(name); })() + '</span>' + (accountComment ? accountBadge : (c.author_verified ? verifyBadge('✓', 'Onaylı sakin') : '')) +
            '<time class="prod-comment-time" title="' + esc(fullTime) + '" datetime="' + esc(c.created_at || '') + '">' + esc(commentTime) + '</time></div>' +
          '<div class="prod-comment-body">' + (window.MHPostX ? window.MHPostX.commentBody(c) : esc(c.body)) + '</div>' +
          (actions ? '<div class="prod-comment-actions">' + actions + '</div>' : '') +
        '</div></div>';
      if (replies && replies.length) {
        html += '<div class="prod-comment-replies">' + replies.map(function (r) { return renderCommentRow(r, postId, [], true); }).join('') + '</div>';
      }
      if (!isReply && canWriteHere()) {
        html += '<form class="prod-comment-reply-form" data-rform="' + c.id + '" style="display:none"><span class="prod-comment-avatar prod-comment-avatar--sm" aria-hidden="true">' + esc(initials((accountCommentIdentity() ? accountCommentIdentity().name : state.profile.display_name) || 'Ben')) + '</span><input class="prod-input" data-rinput="' + c.id + '" maxlength="2000" placeholder="Yanıt yaz…"><button class="prod-btn sm" type="submit">Gönder</button></form>';
      }
      return html;
    }

    function renderPollBlock(p) {
      if (!p.poll_options) return '';
      var options = Array.isArray(p.poll_options) ? p.poll_options : [];
      if (!options.length) return '';
      var counts = Array.isArray(p.poll_counts) ? p.poll_counts.map(function (x) { return Number(x) || 0; }) : options.map(function () { return 0; });
      var total = counts.reduce(function (a, b) { return a + b; }, 0);
      var multiple = !!p.poll_multiple;
      var readOnly = !inResidentContext();
      var myVotes = readOnly ? [] : Array.isArray(p.poll_my_votes) ? p.poll_my_votes.map(Number) : (p.poll_my_vote == null ? [] : [Number(p.poll_my_vote)]);
      var ended = p.poll_ends_at && new Date(p.poll_ends_at).getTime() <= Date.now();
      var endLabel = ended ? 'Anket sona erdi' : p.poll_ends_at ? 'Bitiş: ' + new Date(p.poll_ends_at).toLocaleString('tr-TR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : 'Anket açık';
      var foot = readOnly
        ? (ended ? 'Oylama kapandı.' : 'Sonuçları görüyorsun. Kurum ve işletme hesaplarıyla oy verilmez.')
        : ended
        ? 'Oylama kapandı.'
        : multiple
          ? (myVotes.length ? myVotes.length + ' seçenek işaretledin. Değiştirmek için seçeneklere dokun.' : 'Birden fazla seçenek işaretleyebilirsin.')
          : (myVotes.length ? 'Oyun kaydedildi. Değiştirmek için başka seçeneğe dokun.' : 'Bir seçenek seçerek oy ver.');
      return '<div class="prod-poll' + (multiple ? ' prod-poll--multiple' : '') + '" data-poll-post="' + esc(p.id) + '"><div class="prod-poll-head"><span>' + icon('layers', 14) + ' Mahalle anketi' + (multiple ? ' · Çok seçim' : '') + '</span><small>' + total + ' oy · ' + esc(endLabel) + '</small></div><div class="prod-poll-options">' +
        options.map(function (label, i) {
          var pct = total ? Math.round((counts[i] || 0) / total * 100) : 0;
          var mine = myVotes.indexOf(i) > -1;
          return '<button type="button" class="prod-poll-option' + (mine ? ' mine' : '') + (ended || readOnly ? ' ended' : '') + '"' + (readOnly ? '' : ' data-poll-vote="' + esc(p.id) + '" data-poll-option="' + i + '"') + ' aria-pressed="' + (mine ? 'true' : 'false') + '"' + (ended || readOnly ? ' disabled' : '') + '><span class="prod-poll-bar" style="width:' + pct + '%"></span><span class="prod-poll-label">' + esc(label) + '</span><span class="prod-poll-pct">' + (mine ? icon('check', 12) + ' ' : '') + pct + '%</span></button>';
        }).join('') + '</div><div class="prod-poll-foot">' + esc(foot) + '<a class="prod-poll-report-link" href="/anket-rapor?id=' + encodeURIComponent(p.id) + '" target="_blank" rel="noopener">Raporu aç ↗</a></div></div>';
    }

    function renderRsvpBlock(p) {
      if (p.category !== 'etkinlik' || !p.event_at) return '';
      var going = Number(p.rsvp_going) || 0;
      var interested = Number(p.rsvp_interested) || 0;
      var mine = p.rsvp_my_status || '';
      if (!inResidentContext()) return '<div class="prod-rsvp prod-rsvp--ro"><span class="prod-rsvp-title">' + icon('users', 14) + ' ' + going + ' kişi katılıyor · ' + interested + ' kişi ilgileniyor</span></div>';
      return '<div class="prod-rsvp" data-rsvp-post="' + esc(p.id) + '"><span class="prod-rsvp-title">' + icon('users', 14) + ' Etkinliğe katılım</span><div class="prod-rsvp-actions">' +
        '<button type="button" class="prod-rsvp-btn' + (mine === 'going' ? ' on' : '') + '" data-rsvp-status="going">Katılıyorum <b>' + going + '</b></button>' +
        '<button type="button" class="prod-rsvp-btn' + (mine === 'interested' ? ' on' : '') + '" data-rsvp-status="interested">İlgileniyorum <b>' + interested + '</b></button>' +
        '</div></div>';
    }

    function renderPost(p) {
      if (state.feed.editId === p.id) return renderEditPost(p);
      if (p.repost_of && window.MHPostX) return window.MHPostX.renderRepost(p);
      var comments = state.feed.comments[p.id];
      if (comments && state.blockedIds) comments = comments.filter(function (c) { return !state.blockedIds[c.author_id]; });
      var commentCount = Number(p.comment_count) || (comments ? comments.length : 0);
      var inst = p.institution ? (Array.isArray(p.institution) ? p.institution[0] : p.institution) : null;
      var biz = p.business ? (Array.isArray(p.business) ? p.business[0] : p.business) : null;
      var myInst = myAnnouncementInstitution();
      var canManageInstPost = !!(inst && myInst && myInst.id === inst.id && !p.official_alert);
      var myBiz = currentBusinessAccount();
      var canManageBizPost = !!(biz && myBiz && myBiz.id === biz.id);
      var authorName = inst ? inst.name : biz ? biz.name : publicName(p.author_display || 'Komşu');
      var acctKey = inst ? 'institution:' + inst.id : biz ? 'business:' + biz.id : (p.author_id ? 'resident:' + p.author_id : '');
      var authorNameHtml = acctKey ? '<button class="acct-link' + (inst ? ' prod-post-inst-link' : '') + '" type="button" data-acct="' + esc(acctKey) + '">' + esc(authorName) + '</button>' : esc(authorName);
      var authorBadge = inst ? ' ' + verifyBadge('✓ Resmî', 'Onaylı kurum') : biz ? ' ' + verifyBadge('✓ Onaylı işletme', 'Onaylı işletme') : (p.author_verified ? ' ' + verifyBadge('✓ Onaylı', 'Onaylı sakin') : '');
      var authorAvatar = inst ? instAvatar(inst) : biz ? bizAvatar(biz) : esc(initials(p.author_display));
      var metaPrefix = inst ? ((inst.kind === 'belediye' ? 'Belediye' : 'Muhtarlık') + ' · ') : biz ? 'İşletme · ' : '';
      var category = p.category || 'sohbet';
      var categoryLabels = { sohbet: 'Sohbet', duyuru: 'Duyuru', etkinlik: 'Etkinlik', yardim: 'Yardım', kayip: 'Kayıp', anket: 'Anket', soru: 'Soru' };
      var categoryLabel = categoryLabels[category] || category;
      var postFullTime = p.created_at ? new Date(p.created_at).toLocaleString('tr-TR') : '';
      var postRole = inst ? (inst.kind === 'belediye' ? 'belediye' : 'muhtar') : biz ? 'isletme' : 'sakin';
      var resolved = !!p.resolved_at;
      return '<article class="prod-post prod-post--' + postRole + (resolved ? ' prod-post--resolved' : '') + '" data-post-id="' + p.id + '"><div class="prod-post-head"><span class="prod-post-avatar">' + authorAvatar + '</span>' +
        '<div class="prod-post-ident"><div class="prod-post-author-line"><span class="prod-post-author">' + authorNameHtml + '</span>' + authorBadge + '</div>' +
        '<div class="prod-post-meta"><span class="prod-post-cat prod-post-cat--' + esc(category) + '">' + esc(categoryLabel) + '</span>' +
        '<time class="prod-post-time" title="' + esc(postFullTime) + '" datetime="' + esc(p.created_at || '') + '">' + esc(postTimeLabel(p.created_at)) + '</time>' +
        (p.edited_at ? '<span class="prod-post-edited" title="' + esc(new Date(p.edited_at).toLocaleString('tr-TR')) + '">· düzenlenmiştir</span>' : '') +
        (resolved ? '<span class="prod-post-resolved">✓ ' + esc(window.MHPostX ? window.MHPostX.resolvedLabel(p) : 'Bulundu') + '</span>' : '') + '</div></div></div>' +
        '<div class="prod-post-body">' + (window.MHPostX ? window.MHPostX.postBody(p) : esc(p.body)) + '</div>' +
      (p.category === 'etkinlik' && (p.event_at || p.event_place) ? '<div class="prod-event-meta">' +
        (p.event_at ? icon('calendar', 14) + ' ' + esc(new Date(p.event_at).toLocaleDateString('tr-TR', { weekday: 'short', day: 'numeric', month: 'short' })) + ' · ' + esc(new Date(p.event_at).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })) : '') +
        (p.event_place ? (p.event_at ? ' · ' : '') + icon('pin', 14) + ' ' + esc(p.event_place) : '') +
      '</div>' : '') +
        (p.poll_options ? renderPollBlock(p) : '') +
        (p.category === 'etkinlik' && p.event_at ? renderRsvpBlock(p) : '') +
        ((p.institution_id || p.official_alert) ? '<div class="prod-ack"><span>' + (Number(p.ack_count) ? Number(p.ack_count) + ' komşu okudu' : 'Henüz okunmadı') + '</span>' + (p.ack_mine ? '<span class="prod-ack-done">✓ Okundu</span>' : (!state.feed.guestMode ? '<button type="button" class="prod-btn ghost sm" data-ack-post="' + p.id + '">Okudum / anladım</button>' : '')) + '</div>' : '') +
        (!resolved && category === 'yardim' ? (function () {
          var helpCount = Number(p.help_offers_count) || 0;
          var mine = !!p.help_my_offer;
          var mineAuthor = p.author_id === state.session.user_id;
          var canOffer = !mineAuthor && !state.feed.guestMode && !inst && !biz && state.profile && state.profile.verified;
          return '<div class="prod-help-box"><div><b>' + (helpCount ? helpCount + ' komşu yardım edebilir' : 'Henüz yardım teklifi yok') + '</b><small>Gönüllüler yalnızca sayı olarak görünür; kimlik paylaşılmaz.</small></div>' +
            (canOffer ? '<button type="button" class="prod-btn ' + (mine ? 'ghost' : '') + ' sm" data-help-offer="' + p.id + '" data-help-mine="' + (mine ? '1' : '0') + '">' + (mine ? 'Gönüllülüğümü geri al' : 'Yardım edebilirim') + '</button>' : '') + '</div>';
        })() : '') +
        (function () {
          var menu = '';
          if (!inst && !biz && !p.poll_options && !state.feed.guestMode && p.author_id === state.session.user_id && inResidentContext()) menu += '<button type="button" class="px-item" data-edit-post="' + p.id + '">' + icon('edit', 13) + '<span><b>Düzenle</b></span></button>';
          if (!inst && !biz && !state.feed.guestMode && p.author_id === state.session.user_id && inResidentContext()) menu += '<button type="button" class="px-item px-danger" data-delete-post="' + p.id + '">' + icon('trash', 13) + '<span><b>Sil</b></span></button>';
          if (canManageInstPost) menu += '<button type="button" class="px-item" data-inst-post-edit="' + p.id + '">' + icon('edit', 13) + '<span><b>Düzenle</b></span></button><button type="button" class="px-item px-danger" data-inst-post-delete="' + p.id + '">' + icon('trash', 13) + '<span><b>Sil</b></span></button>';
          if (canManageBizPost) menu += '<button type="button" class="px-item" data-biz-post-edit="' + p.id + '">' + icon('edit', 13) + '<span><b>Düzenle</b></span></button><button type="button" class="px-item px-danger" data-biz-post-delete="' + p.id + '">' + icon('trash', 13) + '<span><b>Sil</b></span></button>';
          if (p.author_id !== state.session.user_id || inst || biz) menu += '<button type="button" class="px-item" data-report="' + p.id + '">' + icon('flag', 13) + '<span><b>Şikâyet et</b><small>Kurallara aykırıysa yönetime bildir</small></span></button>';
          if (!inst && !biz && p.author_id !== state.session.user_id) menu += '<button type="button" class="px-item" data-block-user="' + p.author_id + '">' + icon('x', 13) + '<span><b>Yazarı engelle</b><small>Paylaşımlarını görmezsin</small></span></button>';
          return '<div class="prod-post-actions"><button class="prod-post-action prod-post-action--comments" data-comments="' + p.id + '">' + icon('message', 14) + '<span>Yorumlar</span>' + (commentCount > 0 ? '<b class="prod-post-action-count">' + commentCount + '</b>' : '') + '</button>' +
            (window.MHPostX ? window.MHPostX.bar(p, menu) : '<button class="prod-post-action" data-report="' + p.id + '">' + icon('flag', 13) + '<span>Şikâyet</span></button>') + '</div>';
        })() +
        (comments !== undefined ? '<div class="prod-comments">' +
          '<div class="prod-comments-head"><span class="prod-comments-title">Yorumlar</span><span class="prod-comments-count">' + commentCount + '</span></div>' +
          (comments.length ? (function () {
            var roots = comments.filter(function (c) { return !c.parent_comment_id; });
            var byParent = {};
            comments.forEach(function (c) {
              if (c.parent_comment_id) {
                if (!byParent[c.parent_comment_id]) byParent[c.parent_comment_id] = [];
                byParent[c.parent_comment_id].push(c);
              }
            });
            return roots.map(function (c) { return renderCommentRow(c, p.id, byParent[c.id] || []); }).join('');
          })() : '<div class="prod-comments-empty">Henüz yorum yok. İlk yorumu sen yaz.</div>') +
          (window.MHPostX && window.MHPostX.commentLocked(p) ? window.MHPostX.commentLocked(p) : canWriteHere()
            ? '<form class="prod-comment-composer" data-cform="' + p.id + '"><span class="prod-comment-avatar prod-comment-avatar--sm" aria-hidden="true">' + esc(initials((accountCommentIdentity() ? accountCommentIdentity().name : state.profile.display_name) || 'Ben')) + '</span><input class="prod-input" data-cinput="' + p.id + '" maxlength="2000" placeholder="' + esc(accountCommentIdentity() ? accountCommentIdentity().name + ' adına yorum yaz…' : 'Bir yorum yaz… (@ ile bu paylaşıma yazanları, kurum veya işletmeleri etiketle)') + '"><button class="prod-btn sm" type="submit">Gönder</button></form>'
            : '<div class="prod-comment-locked">Yorum yapmak için onaylı sakin olmalısın. <button class="prod-linkbtn" data-open-verification="1">Başvur</button></div>') +
          '</div>' : '') + '</article>';
    }

    async function loadComments(postId) {
      try {
        var rows = await api('/rest/v1/comments?select=id,body,author_id,author_display,author_verified,created_at,parent_comment_id,institution_id,business_id&post_id=eq.' + encodeURIComponent(postId) + '&status=eq.published&order=created_at.asc&limit=50');
        state.feed.comments[postId] = rows || [];
        var sourcePost = (state.feed.posts || []).filter(function (x) { return x.id === postId; })[0];
        if (sourcePost) sourcePost.comment_count = (rows || []).length;
      } catch (e) { state.feed.comments[postId] = []; }
      renderApp();
    }

    async function saveEditedPost(id) {
      var body = document.getElementById('edit-body').value.trim();
      if (!body) { toast('Gönderi boş olamaz.'); return; }
      var category = document.getElementById('edit-cat').value;
      var eventAt = null;
      var eventPlace = null;
      if (category === 'etkinlik') {
        var d = document.getElementById('edit-event-date').value;
        var t = document.getElementById('edit-event-time').value;
        var place = document.getElementById('edit-event-place').value.trim();
        if (!d || !t) { toast('Etkinlik için tarih ve saat seç.'); return; }
        if (!place) { toast('Etkinlik için bir yer yaz.'); return; }
        var parsed = new Date(d + 'T' + t);
        if (isNaN(parsed.getTime())) { toast('Geçerli bir tarih ve saat seç.'); return; }
        eventAt = parsed.toISOString();
        eventPlace = place;
      }
      try {
        await api('/rest/v1/posts?id=eq.' + encodeURIComponent(id), {
          method: 'PATCH',
          headers: { Prefer: 'return=minimal' },
          body: JSON.stringify({ body: body, category: category, event_at: eventAt, event_place: eventPlace })
        });
        state.feed.editId = null;
        await loadFeed();
        renderApp();
        toast('Gönderin güncellendi.');
      } catch (e) {
        toast(e.message || 'Gönderi güncellenemedi.');
      }
    }

    var pollVoteQueues = {};
    var pollVoteBusy = {};
    async function processPollVoteQueue(postId) {
      if (pollVoteBusy[postId]) return;
      var queue = pollVoteQueues[postId] || [];
      if (!queue.length) return;
      pollVoteBusy[postId] = true;
      try {
        while (queue.length) {
          var optionIndex = queue.shift();
          try {
            var res = await api('/rest/v1/rpc/vote_post_poll', { method: 'POST', body: JSON.stringify({ p_post_id: postId, p_option_index: optionIndex }) });
            updatePostState(postId, { poll_counts: res.counts, poll_my_vote: res.my_vote, poll_my_votes: Array.isArray(res.my_votes) ? res.my_votes : (res.my_vote == null ? [] : [Number(res.my_vote)]) });
            renderApp();
          } catch (ex) {
            toast(ex.message || 'Oy kaydedilemedi.');
          }
        }
      } finally {
        pollVoteBusy[postId] = false;
        if ((pollVoteQueues[postId] || []).length) processPollVoteQueue(postId);
      }
    }

    function alertLocalInputValue(iso) {
      if (!iso) return '';
      var d = new Date(iso);
      if (isNaN(d.getTime())) return '';
      var local = new Date(d.getTime() - d.getTimezoneOffset() * 60000);
      return local.toISOString().slice(0, 16);
    }
    function findFeedPost(postId) {
      return (state.feed.posts || []).filter(function (p) { return String(p.id) === String(postId); })[0] || null;
    }
    function openAlertEditor(postId) {
      var post = findFeedPost(postId);
      var inst = activeInstitutionAccount();
      if (!post || !inst || !post.official_alert) return;
      var wrap = document.createElement('div');
      wrap.className = 'prod-modal-backdrop alert-edit-backdrop';
      wrap.innerHTML = '<section class="prod-modal alert-edit-modal" role="dialog" aria-modal="true" aria-labelledby="alert-edit-title"><p class="prod-eyebrow">Resmî uyarı</p><h2 id="alert-edit-title">Uyarı bandını düzenle</h2><p class="prod-sub">Bu değişiklik tüm mahallelerdeki uyarı bandına yansır; duyuru yayınlanmaya devam eder.</p><label class="prod-field"><span>Uyarı metni</span><textarea class="prod-textarea" id="alert-edit-body" maxlength="5000" rows="4">' + esc(post.body || '') + '</textarea></label><div class="prod-row alert-edit-row"><label class="prod-field"><span>Seviye</span><select class="prod-select" id="alert-edit-level"><option value="info">Bilgilendirme</option><option value="warning">Dikkat</option><option value="critical">Acil</option></select></label><label class="prod-field"><span>Geçerlilik bitişi <small>(isteğe bağlı)</small></span><input class="prod-input" type="datetime-local" id="alert-edit-until" value="' + esc(alertLocalInputValue(post.alert_until)) + '"></label></div><div class="prod-row alert-edit-actions"><button class="prod-btn" type="button" id="alert-edit-save">Kaydet</button><button class="prod-btn ghost" type="button" id="alert-edit-cancel">Vazgeç</button></div></section>';
      document.body.appendChild(wrap);
      var levelEl = document.getElementById('alert-edit-level');
      if (levelEl) levelEl.value = post.alert_level || 'info';
      var close = function () { wrap.remove(); document.removeEventListener('keydown', onKey); };
      var onKey = function (e) { if (e.key === 'Escape') close(); };
      document.addEventListener('keydown', onKey);
      wrap.addEventListener('click', function (e) { if (e.target === wrap) close(); });
      document.getElementById('alert-edit-cancel').onclick = close;
      document.getElementById('alert-edit-save').onclick = async function () {
        var bodyEl = document.getElementById('alert-edit-body');
        var body = bodyEl ? bodyEl.value.trim() : '';
        if (body.length < 2) { toast('Uyarı metni çok kısa.'); return; }
        var untilEl = document.getElementById('alert-edit-until');
        var until = null;
        if (untilEl && untilEl.value) { var d = new Date(untilEl.value); if (!isNaN(d.getTime())) until = d.toISOString(); }
        var save = this;
        save.disabled = true;
        try {
          await api('/rest/v1/rpc/update_institution_alert', { method: 'POST', body: JSON.stringify({ p_post_id: post.id, p_body: body, p_alert_level: levelEl ? levelEl.value : 'info', p_alert_until: until }) });
          close();
          await loadFeed();
          renderApp();
          toast('Resmî uyarı güncellendi.');
        } catch (e) {
          toast(e.message || 'Uyarı güncellenemedi.');
          save.disabled = false;
        }
      };
    }
    async function removeAlertBand(postId) {
      var post = findFeedPost(postId);
      if (!post) return;
      var sure = await siteConfirm({ title: 'Resmî uyarıyı sil?', text: 'Uyarı bandı tüm mahallelerden kaldırılacak. Duyuru paylaşımı akışta kalmaya devam eder.', confirmLabel: 'Uyarıyı sil', cancelLabel: 'Vazgeç', danger: true });
      if (!sure) return;
      try {
        await api('/rest/v1/rpc/delete_institution_alert', { method: 'POST', body: JSON.stringify({ p_post_id: post.id }) });
        await loadFeed();
        renderApp();
        toast('Resmî uyarı bandı kaldırıldı.');
      } catch (e) {
        toast(e.message || 'Uyarı silinemedi.');
      }
    }
    function openInstitutionPostEditor(postId) {
      var post = findFeedPost(postId);
      var inst = myAnnouncementInstitution();
      if (!post || !inst || !post.institution_id || post.institution_id !== inst.id) return;
      var wrap = document.createElement('div');
      wrap.className = 'prod-modal-backdrop alert-edit-backdrop';
      wrap.innerHTML = '<section class="prod-modal alert-edit-modal" role="dialog" aria-modal="true" aria-labelledby="inst-post-edit-title"><p class="prod-eyebrow">Kurum paylaşımı</p><h2 id="inst-post-edit-title">Paylaşımı düzenle</h2><p class="prod-sub">Bu değişiklik duyurunun tüm mahalle kopyalarına yansır.</p><label class="prod-field"><span>Paylaşım metni</span><textarea class="prod-textarea" id="inst-post-edit-body" maxlength="5000" rows="4">' + esc(post.body || '') + '</textarea></label><div class="prod-row alert-edit-actions"><button class="prod-btn" type="button" id="inst-post-edit-save">Kaydet</button><button class="prod-btn ghost" type="button" id="inst-post-edit-cancel">Vazgeç</button></div></section>';
      document.body.appendChild(wrap);
      var close = function () { wrap.remove(); document.removeEventListener('keydown', onKey); };
      var onKey = function (e) { if (e.key === 'Escape') close(); };
      document.addEventListener('keydown', onKey);
      wrap.addEventListener('click', function (e) { if (e.target === wrap) close(); });
      document.getElementById('inst-post-edit-cancel').onclick = close;
      document.getElementById('inst-post-edit-save').onclick = async function () {
        var bodyEl = document.getElementById('inst-post-edit-body');
        var body = bodyEl ? bodyEl.value.trim() : '';
        if (body.length < 2) { toast('Paylaşım metni çok kısa.'); return; }
        var save = this;
        save.disabled = true;
        try {
          await api('/rest/v1/rpc/update_institution_post', { method: 'POST', body: JSON.stringify({ p_post_id: post.id, p_body: body }) });
          close();
          await loadFeed();
          renderApp();
          toast('Kurum paylaşımı güncellendi.');
        } catch (e) {
          toast(e.message || 'Kurum paylaşımı güncellenemedi.');
          save.disabled = false;
        }
      };
    }
    async function deleteInstitutionPost(postId) {
      var post = findFeedPost(postId);
      if (!post) return;
      var sure = await siteConfirm({ title: 'Kurum paylaşımını sil?', text: 'Paylaşım tüm mahallelerden kaldırılacak. Silinme kaydı kurum yönetim listesinde görünecek.', confirmLabel: 'Paylaşımı sil', cancelLabel: 'Vazgeç', danger: true });
      if (!sure) return;
      try {
        await api('/rest/v1/rpc/delete_institution_post', { method: 'POST', body: JSON.stringify({ p_post_id: post.id }) });
        await loadFeed();
        renderApp();
        toast('Kurum paylaşımı silindi.');
      } catch (e) {
        toast(e.message || 'Kurum paylaşımı silinemedi.');
      }
    }
    function openBusinessPostEditor(postId) {
      var post = findFeedPost(postId);
      var biz = currentBusinessAccount();
      if (!post || !biz || !post.business_id || post.business_id !== biz.id) return;
      var wrap = document.createElement('div');
      wrap.className = 'prod-modal-backdrop alert-edit-backdrop';
      wrap.innerHTML = '<section class="prod-modal alert-edit-modal" role="dialog" aria-modal="true" aria-labelledby="biz-post-edit-title"><p class="prod-eyebrow">İşletme paylaşımı</p><h2 id="biz-post-edit-title">Paylaşımı düzenle</h2><p class="prod-sub">Bu paylaşım işletme adına görünür.</p><label class="prod-field"><span>Paylaşım metni</span><textarea class="prod-textarea" id="biz-post-edit-body" maxlength="5000" rows="4">' + esc(post.body || '') + '</textarea></label><div class="prod-row alert-edit-actions"><button class="prod-btn" type="button" id="biz-post-edit-save">Kaydet</button><button class="prod-btn ghost" type="button" id="biz-post-edit-cancel">Vazgeç</button></div></section>';
      document.body.appendChild(wrap);
      var close = function () { wrap.remove(); document.removeEventListener('keydown', onKey); };
      var onKey = function (e) { if (e.key === 'Escape') close(); };
      document.addEventListener('keydown', onKey);
      wrap.addEventListener('click', function (e) { if (e.target === wrap) close(); });
      document.getElementById('biz-post-edit-cancel').onclick = close;
      document.getElementById('biz-post-edit-save').onclick = async function () {
        var bodyEl = document.getElementById('biz-post-edit-body');
        var body = bodyEl ? bodyEl.value.trim() : '';
        if (body.length < 2) { toast('Paylaşım metni çok kısa.'); return; }
        var save = this;
        save.disabled = true;
        try {
          await api('/rest/v1/rpc/update_business_post', { method: 'POST', body: JSON.stringify({ p_post_id: post.id, p_body: body }) });
          close();
          await loadFeed();
          renderApp();
          toast('İşletme paylaşımı güncellendi.');
        } catch (e) {
          toast(e.message || 'İşletme paylaşımı güncellenemedi.');
          save.disabled = false;
        }
      };
    }
    async function deleteBusinessPost(postId) {
      var post = findFeedPost(postId);
      if (!post) return;
      var sure = await siteConfirm({ title: 'İşletme paylaşımını sil?', text: 'Paylaşım işletme akışından kaldırılacak.', confirmLabel: 'Paylaşımı sil', cancelLabel: 'Vazgeç', danger: true });
      if (!sure) return;
      try {
        await api('/rest/v1/rpc/delete_business_post', { method: 'POST', body: JSON.stringify({ p_post_id: post.id }) });
        await loadFeed();
        renderApp();
        toast('İşletme paylaşımı silindi.');
      } catch (e) {
        toast(e.message || 'İşletme paylaşımı silinemedi.');
      }
    }
    function bindFeedInteractions() {
      document.querySelectorAll('[data-biz-post-edit]').forEach(function (b) {
        b.onclick = function (e) { e.preventDefault(); openBusinessPostEditor(b.dataset.bizPostEdit); };
      });
      document.querySelectorAll('[data-biz-post-delete]').forEach(function (b) {
        b.onclick = function (e) { e.preventDefault(); deleteBusinessPost(b.dataset.bizPostDelete); };
      });
      document.querySelectorAll('[data-inst-post-edit]').forEach(function (b) {
        b.onclick = function (e) { e.preventDefault(); openInstitutionPostEditor(b.dataset.instPostEdit); };
      });
      document.querySelectorAll('[data-inst-post-delete]').forEach(function (b) {
        b.onclick = function (e) { e.preventDefault(); deleteInstitutionPost(b.dataset.instPostDelete); };
      });
      document.querySelectorAll('[data-alert-expand]').forEach(function (b) {
        b.onclick = function (e) {
          e.preventDefault();
          e.stopPropagation();
          var alert = b.closest('.prod-alert');
          if (!alert) return;
          var open = alert.classList.toggle('is-expanded');
          b.setAttribute('aria-expanded', open ? 'true' : 'false');
        };
      });
      document.querySelectorAll('[data-alert-edit]').forEach(function (b) {
        b.onclick = function (e) { e.preventDefault(); openAlertEditor(b.dataset.alertEdit); };
      });
      document.querySelectorAll('[data-alert-remove]').forEach(function (b) {
        b.onclick = function (e) { e.preventDefault(); removeAlertBand(b.dataset.alertRemove); };
      });
      document.querySelectorAll('[data-poll-vote]').forEach(function (b) {
        if (b.__mhBound) return;
        b.__mhBound = true;
        b.addEventListener('click', async function (e) {
          e.preventDefault(); e.stopPropagation();
          if (state.feed.guestMode) { toast('Misafir mahallede oy veremezsin.'); return; }
          if (!inResidentContext()) { toast('Ankete sakin hesabınla oy verebilirsin. Önce sakin hesabına geç.'); return; }
          var pollPostId = b.dataset.pollVote;
          var pollOption = Number(b.dataset.pollOption);
          if (!pollVoteQueues[pollPostId]) pollVoteQueues[pollPostId] = [];
          pollVoteQueues[pollPostId].push(pollOption);
          processPollVoteQueue(pollPostId);
        });
      });
      document.querySelectorAll('[data-rsvp-status]').forEach(function (b) {
        if (b.__mhBound) return;
        b.__mhBound = true;
        b.addEventListener('click', async function (e) {
          e.preventDefault(); e.stopPropagation();
          if (state.feed.guestMode) { toast('Misafir mahallede katılım bildiremezsin.'); return; }
          if (!inResidentContext()) { toast('Etkinliğe katılımı sakin hesabınla bildirebilirsin. Önce sakin hesabına geç.'); return; }
          var box = b.closest('[data-rsvp-post]');
          var rsvpId = box ? box.dataset.rsvpPost : '';
          if (!rsvpId) return;
          var status = b.dataset.rsvpStatus;
          var current = [state.feed.posts || [], state.events.items || []].reduce(function (found, list) { return found || list.filter(function (p) { return p.id === rsvpId; })[0]; }, null);
          if (current && current.rsvp_my_status === status) status = 'none';
          try {
            var r = await api('/rest/v1/rpc/set_post_rsvp', { method: 'POST', body: JSON.stringify({ p_post_id: rsvpId, p_status: status }) });
            updatePostState(rsvpId, { rsvp_going: r.going, rsvp_interested: r.interested, rsvp_my_status: r.my_status });
            renderApp();
          } catch (ex) { toast(ex.message || 'Katılım kaydedilemedi.'); }
        });
      });
    }

    return { loadInstTargetOptions: loadInstTargetOptions, syncInstAnnounceScope: syncInstAnnounceScope, whatsappInviteUrl: whatsappInviteUrl, whatsappMemberNumberUrl: whatsappMemberNumberUrl, pollOptionRowHtml: pollOptionRowHtml, renderFeed: renderFeed, renderRsvpBlock: renderRsvpBlock, loadComments: loadComments, saveEditedPost: saveEditedPost, bindFeedInteractions: bindFeedInteractions };
  };
})();
