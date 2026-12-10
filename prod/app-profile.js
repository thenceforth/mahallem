(function () {
  'use strict';
  // profile modülü. app.js içinden window.MHMods.profile(ctx) ile kurulur.
  window.MHMods = window.MHMods || {};
  window.MHMods.profile = function (ctx) {
    var isVerifiedResident = ctx.isVerifiedResident, clearPendingAccount = ctx.clearPendingAccount, esc = ctx.esc, icon = ctx.icon, verifyBadge = ctx.verifyBadge, siteConfirm = ctx.siteConfirm, toast = ctx.toast, timeAgo = ctx.timeAgo, initials = ctx.initials, publicName = ctx.publicName, clearSession = ctx.clearSession, api = ctx.api, loadProfile = ctx.loadProfile, stopLandingPopups = ctx.stopLandingPopups, renderLanding = ctx.renderLanding, passkeySupported = ctx.passkeySupported, renderApp = ctx.renderApp, getDeviceId = ctx.getDeviceId, deviceLabel = ctx.deviceLabel, activeInstitutionAccount = ctx.activeInstitutionAccount, currentBusinessAccount = ctx.currentBusinessAccount, instAvatar = ctx.instAvatar, CFG = ctx.CFG, state = ctx.state;
    async function loadProfilePosts() {
      state.profilePosts.loading = true;
      state.profilePosts.error = '';
      try {
        var inst = activeInstitutionAccount();
        var biz = currentBusinessAccount();
        var kind = inst ? 'institution' : biz ? 'business' : state.feed.guestMode ? 'guest' : 'resident';
        var id = inst ? inst.id : biz ? biz.id : null;
        var res = await Promise.all([
          api('/rest/v1/rpc/account_profile_posts', { method: 'POST', body: JSON.stringify({ p_context_kind: kind, p_context_id: id }) }),
          api('/rest/v1/rpc/account_profile_comments', { method: 'POST', body: JSON.stringify({ p_context_kind: kind, p_context_id: id }) })
        ]);
        state.profilePosts.rows = res[0] || [];
        state.profilePosts.comments = res[1] || [];
        try {
          var cids = state.profilePosts.comments.map(function (c) { return c.id; }).filter(Boolean);
          if (cids.length) {
            var cst = await api('/rest/v1/rpc/my_comment_stats', { method: 'POST', body: JSON.stringify({ p_comment_ids: cids }) });
            var byId = {};
            (cst || []).forEach(function (r) { byId[r.comment_id] = r; });
            state.profilePosts.comments.forEach(function (c) {
              var r = byId[c.id];
              if (r) { c.replies = Number(r.replies) || 0; c.post_views = Number(r.post_views) || 0; }
            });
          }
        } catch (statErr) { /* istatistik opsiyonel; yorumlar yine de listelenir */ }
      } catch (e) {
        state.profilePosts.rows = [];
        state.profilePosts.comments = [];
        state.profilePosts.error = e.message || 'Paylaşımlar yüklenemedi.';
      } finally {
        state.profilePosts.loading = false;
        renderApp();
      }
    }

    function engagementRate(views, actions) {
      var v = Number(views) || 0;
      return v > 0 ? Math.min(100, Math.round((Number(actions) || 0) / v * 100)) : 0;
    }

    function renderProfile() {
      var p = state.profile;
      var isAdmin = p.role === 'admin';
      var email = state.user && state.user.email ? state.user.email : '';
      var masked = email ? email.replace(/^(.)(.*)(@.*)$/, function (_, a, b, c) { return a + '***' + c; }) : '—';
      var memberSince = '—';
      try { if (p.created_at) memberSince = new Date(p.created_at).toLocaleDateString('tr-TR', { month: 'long', year: 'numeric' }); } catch (e) {}

      function sectionHead(title, sub, ic) {
        return '<div class="prod-profile-section-head"><span class="prod-profile-section-icon">' + icon(ic, 16) + '</span><div><h2>' + title + '</h2><p>' + sub + '</p></div></div>';
      }

      var hero = '<section class="prod-profile-hero">' +
        '<div class="prod-profile-hero-main"><span class="prod-profile-hero-avatar">' + esc(initials(p.display_name)) + '</span>' +
          '<div class="prod-profile-hero-info"><p class="prod-eyebrow">Hesap</p><h1>' + esc(publicName(p.display_name)) + '</h1>' +
            '<div class="prod-profile-badges"><span class="prod-badge">Doğrulanmış e-posta</span>' + (p.role === 'admin' ? '<span class="prod-badge">Yönetici</span>' : '') + (isVerifiedResident() ? verifyBadge('✓ Onaylı sakin', 'Onaylı sakin') : '') + (Number(p.trust_level || 1) >= 3 ? '<span class="prod-badge">Güvenilir komşu</span>' : Number(p.trust_level || 1) >= 2 ? '<span class="prod-badge">Aktif komşu</span>' : '') + '</div>' +
            '<div class="prod-profile-meta"><span>' + icon('pin', 13) + esc(p.active_hood_name || 'Mahalle seçilmedi') + '</span><span>' + icon('user', 13) + esc(p.user_no || '—') + '</span><span>' + icon('lock', 13) + esc(masked) + '</span></div>' +
          '</div></div>' +
        '<div class="prod-profile-hero-actions">' +
          (p.role === 'admin' ? '<a class="prod-btn ghost sm" href="/admin" target="_blank" rel="noopener">Yönetim</a>' : '') +
          '<button class="prod-btn ghost sm" id="signout-hero" type="button">' + icon('out', 14) + ' Çıkış yap</button>' +
        '</div></section>';

      var security = '<section class="prod-profile-section">' + sectionHead('Güvenlik', 'Parola, iki adımlı doğrulama ve aktif cihazlar', 'shield') +
        '<section class="prod-card prod-security-card">' +
          '<div class="prod-security-main"><span class="prod-security-icon">' + icon('lock', 18) + '</span><div class="prod-security-text">' +
            '<div class="prod-security-title"><h2>Giriş parolası</h2><span class="prod-security-status ' + (p.password_set ? 'on' : 'off') + '">' + (p.password_set ? 'Belirli' : 'Belirsiz') + '</span></div>' +
            '<p>Mahallemiz’e özel parolan. Yeni cihazlarda giriş sırasında istenir.</p>' +
          '</div></div>' +
          '<div class="prod-security-foot"><span class="prod-security-hint">En az 8 karakter</span><button class="prod-btn ' + (p.password_set ? 'ghost' : '') + ' sm" id="password-toggle" type="button">' + (p.password_set ? 'Parolayı değiştir' : 'Parola belirle') + '</button></div>' +
        '</section>' +
        '<section class="prod-card prod-security-card">' +
          '<div class="prod-security-main"><span class="prod-security-icon">' + icon('shield', 18) + '</span><div class="prod-security-text">' +
            '<div class="prod-security-title"><h2>İki adımlı doğrulama</h2><span class="prod-security-status ' + (p.mfa_enabled ? 'on' : 'off') + '">' + (p.mfa_enabled ? 'Aktif' : 'Kapalı') + '</span></div>' +
            '<p>Girişlerde authenticator uygulamasından 6 haneli kod istenir.</p>' +
          '</div></div>' +
          '<div class="prod-security-foot"><span class="prod-security-hint">Google Authenticator · Microsoft Authenticator · Authy</span><button class="prod-btn ' + (p.mfa_enabled ? 'ghost' : '') + ' sm" id="mfa-toggle" type="button">' + (p.mfa_enabled ? '2FA’yı kapat' : '2FA’yı aç') + '</button></div>' +
        '</section>' +
        '<section class="prod-card prod-security-card prod-passkey-status-card">' +
          '<div class="prod-security-main"><span class="prod-security-icon">' + icon('fingerprint', 18) + '</span><div class="prod-security-text">' +
            '<div class="prod-security-title"><h2>Parmak izi / passkey</h2><span class="prod-security-status ' + (!passkeySupported() ? 'off' : Number(p.passkey_count || 0) > 0 ? 'on' : 'off') + '">' + (!passkeySupported() ? 'Desteklenmiyor' : Number(p.passkey_count || 0) > 0 ? 'Ekli' : p.passkey_count === 0 ? 'Kurulmadı' : 'Hazır') + '</span></div>' +
            '<p>' + (Number(p.passkey_count || 0) > 0 ? 'Bu hesaba ' + Number(p.passkey_count) + ' passkey bağlı. Parmak izi, yüz veya ekran kilidiyle giriş yapabilirsin.' : 'Parmak izi, yüz veya ekran kilidiyle parolasız giriş yap.') + '</p>' +
          '</div></div>' +
          '<div class="prod-security-foot"><span class="prod-security-hint">Cihazda saklanır · WebAuthn</span><button class="prod-btn ghost sm" id="passkey-manage" type="button" ' + (passkeySupported() ? '' : 'disabled') + '>' + (Number(p.passkey_count || 0) > 0 ? 'Yönet' : 'Parmak izi ekle') + '</button></div>' +
        '</section>' +
        (passkeySupported() && p.passkey_count === 0 ? '<section class="prod-card prod-passkey-promo"><span class="prod-passkey-promo-ic">' + icon('fingerprint', 24) + '</span><div class="prod-passkey-promo-txt"><span>Önerilen</span><h2>Parmak iziyle 30 saniyede giriş</h2><p>Her girişte kod veya bağlantı bekleme. Cihazının parmak izi, yüz tanıması veya PIN’iyle hızlıca giriş yap.</p></div><button class="prod-btn sm" id="passkey-promo-add" type="button">Parmak izi ekle</button></section>' : '') +
        '<section class="prod-card prod-devices-card"><div class="prod-security-main"><span class="prod-security-icon">' + icon('layers', 18) + '</span><div class="prod-security-text"><div class="prod-security-title"><h2>Giriş yapılan cihazlar</h2><span class="prod-security-status on">' + ((p.devices && p.devices.length) || 0) + ' cihaz</span></div><p>Hesabına giriş yapmış cihazları gör; tanımadığın cihazdan çıkış yap.</p></div></div>' +
          '<div class="prod-device-list">' +
            ((p.devices && p.devices.length) ? p.devices.map(function (d) {
              var current = d.device_id === getDeviceId();
              return '<div class="prod-device-row"><span class="prod-device-ic">' + icon(current ? 'lock' : 'layers', 16) + '</span><div class="prod-device-info"><b>' + esc(deviceLabel(d.user_agent)) + '</b><small>Son aktif: ' + esc(timeAgo(d.last_seen || d.first_seen)) + '</small></div>' +
                (current ? '<span class="prod-security-status on">Bu cihaz</span>' : '<button class="prod-btn ghost sm" type="button" data-device-logout="' + esc(d.device_id) + '">Çıkış yap</button>') + '</div>';
            }).join('') : '<p class="prod-sub" style="margin:0">Henüz kayıtlı cihaz yok.</p>') +
          '</div></section></section>';

      var notifications = '<section class="prod-profile-section">' + sectionHead('Bildirimler', 'Anlık bildirim ve haftalık e-posta tercihleri', 'bell') +
        '<section class="prod-card prod-security-card"><div class="prod-security-main"><span class="prod-security-icon">' + icon('bell', 18) + '</span><div class="prod-security-text"><div class="prod-security-title"><h2>Anlık bildirimler</h2><span class="prod-security-status ' + (p.push_enabled ? 'on' : 'off') + '">' + (p.push_enabled ? 'Açık' : 'Kapalı') + '</span></div><p>Yorum, yanıt ve mesaj geldiğinde telefonuna anlık bildirim al.</p></div></div><div class="prod-security-foot"><span class="prod-security-hint">Tarayıcı bildirimi</span><button class="prod-btn ' + (p.push_enabled ? 'ghost' : '') + ' sm" id="push-toggle" type="button">' + (p.push_enabled ? 'Bildirimleri kapat' : 'Bildirimleri aç') + '</button></div></section>' +
        '<section class="prod-card prod-notif-prefs"><div class="prod-profile-card-head"><div><h2>Bildirim tercihleri</h2><p>Hangi push bildirimlerini almak istediğini seç.</p></div><span class="prod-security-status on">Push</span></div>' +
          '<div class="prod-notif-pref-list">' +
            [['comments','Yorumlar',p.push_comments],['replies','Yanıtlar',p.push_replies],['groups','Gruplar',p.push_groups],['security','Güvenlik',p.push_security],['official','Resmî uyarılar',p.push_official]].map(function (x) {
              return '<label class="prod-notif-pref"><span><b>' + x[1] + '</b><small>' + (x[0] === 'official' ? 'Yalnızca resmî kurum uyarıları' : 'Push bildirimi') + '</small></span><span class="prod-switch"><input type="checkbox" data-push-pref="' + x[0] + '" ' + (x[2] ? 'checked' : '') + '><i></i></span></label>';
            }).join('') + '</div>' +
          '<div class="prod-quiet"><label class="prod-notif-pref"><span><b>Sessiz saatler</b><small>Bu aralıkta push gönderilmez</small></span><span class="prod-switch"><input type="checkbox" data-push-pref="quiet" ' + (p.quiet_hours_enabled ? 'checked' : '') + '><i></i></span></label>' +
            '<div class="prod-quiet-times" id="quiet-times" ' + (p.quiet_hours_enabled ? '' : 'hidden') + '><label>Başlangıç<input class="prod-input" type="time" id="quiet-start" value="' + esc(p.quiet_start || '22:00') + '"></label><span>—</span><label>Bitiş<input class="prod-input" type="time" id="quiet-end" value="' + esc(p.quiet_end || '08:00') + '"></label></div></div>' +
        '</section>' +
        '<section class="prod-card prod-notif-prefs"><div class="prod-profile-card-head"><div><h2>E-posta bildirimleri</h2><p>Paylaşımına veya yorumuna yanıt geldiğinde ya da etiketlendiğinde e-posta al. Aynı yorum için tek e-posta gelir; bildirimi uygulamada hemen gördüysen e-posta gönderilmez.</p></div><span class="prod-security-status ' + (p.email_activity !== false ? 'on' : 'off') + '">E-posta</span></div>' +
          '<div class="prod-notif-pref-list"><label class="prod-notif-pref"><span><b>Yorum, yanıt ve etiket</b><small>Saatte en fazla 10 e-posta</small></span><span class="prod-switch"><input type="checkbox" data-email-pref="activity" ' + (p.email_activity !== false ? 'checked' : '') + '><i></i></span></label></div></section>' +
        '<section class="prod-card prod-digest-card"><h2>Haftalık özet</h2><p class="prod-sub" style="margin:0 0 10px">Her hafta seçtiğin kapsamlardaki yeni paylaşımlardan kısa bir e-posta al. Seçtiğin kapsamlarda paylaşım yoksa e-posta gönderilmez.</p>' +
          '<div class="prod-row" style="align-items:center;justify-content:space-between"><span class="prod-security-status ' + (p.digest_enabled ? 'on' : 'off') + '">' + (p.digest_enabled ? 'Açık' : 'Kapalı') + '</span><button class="prod-btn ' + (p.digest_enabled ? 'ghost' : '') + ' sm" id="digest-toggle" type="button">' + (p.digest_enabled ? 'Özeti kapat' : 'Haftalık özeti aç') + '</button></div>' +
          '<div class="prod-digest-scopes"><span class="prod-digest-scopes-label">E-posta kapsamı</span><div class="prod-digest-pills">' +
            [['mahalle','Mahallem',p.digest_mahalle],['ilce','İlçem',p.digest_ilce],['il','İlim',p.digest_il]].map(function (x) {
              return '<button type="button" class="prod-digest-pill' + (x[2] ? ' on' : '') + '" data-digest-scope="' + x[0] + '" aria-pressed="' + (x[2] ? 'true' : 'false') + '">' + x[1] + '</button>';
            }).join('') + '</div><p class="prod-note" style="margin:8px 0 0">En az bir kapsam açık kalmalı.</p></div></section></section>';

      var social = '<section class="prod-profile-section">' + sectionHead('Sosyal', 'Davet bağlantın ve engellenen komşular', 'users') +
        '<section class="prod-card prod-profile-invite"><div class="prod-profile-card-head"><div><h2>Komşunu davet et</h2><p>Mahallene komşu getir; birlikte daha güçlü bir komşuluk ağı kuralım.</p></div><span class="prod-security-status on">' + Number(p.referral_count || 0) + ' davet</span></div>' +
          '<div class="prod-row" style="gap:6px"><input class="prod-input" id="invite-link" readonly value="' + esc(location.origin + '/?ref=' + encodeURIComponent(p.user_no || '')) + '"><button class="prod-btn sm" id="copy-invite" type="button">Kopyala</button></div>' +
          '<a class="prod-btn ghost sm" style="margin-top:9px;display:inline-flex" target="_blank" rel="noopener" href="https://wa.me/?text=' + encodeURIComponent('Mahallemiz’e katıl, mahallendeki komşularla buluş: ' + location.origin + '/?ref=' + encodeURIComponent(p.user_no || '')) + '">WhatsApp’tan gönder</a></section>' +
        '<section class="prod-card"><h2>Engellenenler</h2>' +
          ((state.blockedUsers && state.blockedUsers.length) ? state.blockedUsers.map(function (u) {
            return '<div class="prod-row" style="justify-content:space-between;border-top:1px solid #F2EEE5;padding:8px 0"><span><b>' + esc(publicName(u.display_name)) + '</b> <small class="prod-muted">' + esc(u.user_no || '') + '</small></span><button class="prod-linkbtn" type="button" data-unblock-user="' + u.blocked_id + '">Engeli kaldır</button></div>';
          }).join('') : '<p class="prod-sub" style="margin:0">Engellediğin kimse yok. Bir gönderide “Engelle” dediğinde kullanıcı burada listelenir.</p>') + '</section></section>';

      var institutionCards = ((p.institutions && p.institutions.length) ? '<section class="prod-profile-section">' + sectionHead('Kurum hesaplarım', 'Bağlı belediye ve muhtar hesapların', 'bank') +
        '<section class="prod-card">' + p.institutions.map(function (x) {
          var isOwner = x.member_role === 'sahip';
          var canEditInfo = isOwner || x.member_role === 'yonetici';
          var roleBadge = isOwner ? 'Sahip' : x.member_role === 'personel' ? 'Personel' : 'Yetkili';
          return '<div class="prod-biz"><span class="prod-biz-ic">' + instAvatar(x) + '</span><div class="prod-biz-b"><b>' + esc(x.name) + ' <span class="prod-badge">' + roleBadge + '</span></b><small>' + (x.kind === 'belediye' ? 'Belediye' : 'Muhtar') + ' · ' + esc(x.status === 'active' ? 'Onaylı' : 'İnceleniyor') + (x.can_publish ? ' · Paylaşım yetkisi var' : '') + '</small></div>' +
            (x.status === 'active' ? '<div class="prod-row" style="gap:6px;flex-wrap:wrap;justify-content:flex-end"><button class="prod-btn ghost sm" type="button" data-acct="institution:' + esc(x.id) + '">Profili gör</button><button class="prod-btn sm" type="button" data-switch-ctx="inst:' + esc(x.id) + '">Hesaba geç</button></div>' : '') + '</div>';
        }).join('') + '</section></section>' : '');

      var bizList = (p.businesses || []).filter(function (x) { return x && x.status === 'active'; });
      var businessCards = bizList.length ? '<section class="prod-profile-section">' + sectionHead('İşletme hesaplarım', 'Bağlı işletme hesapların', 'store') +
        '<section class="prod-card">' + bizList.map(function (x) {
          var role = x.member_role === 'sahip' ? 'Sahip' : x.member_role === 'yonetici' ? 'Yönetici' : 'Çalışan';
          var av = x.avatar_url ? '<img class="prod-avatar-img" src="' + esc(x.avatar_url) + '" alt="">' : '🏪';
          return '<div class="prod-biz"><span class="prod-biz-ic">' + av + '</span><div class="prod-biz-b"><b>' + esc(x.name) + ' <span class="prod-badge">' + role + '</span></b><small>' + esc(x.kind || 'İşletme') + ' · ' + (x.verified ? 'Onaylı işletme' : 'Yayında') + '</small></div>' +
            '<div class="prod-row" style="gap:6px;flex-wrap:wrap;justify-content:flex-end">' +
              '<button class="prod-btn ghost sm" type="button" data-acct="business:' + esc(x.id) + '">Profili gör</button>' +
              (currentBusinessAccount() && currentBusinessAccount().id === x.id ? '<span class="prod-badge">Şu an bu hesaptasın</span>' : '<button class="prod-btn sm" type="button" data-switch-ctx="biz:' + esc(x.id) + '">Hesaba geç</button>') +
            '</div></div>';
        }).join('') + '</section></section>' : '';

      var account = '<section class="prod-profile-section">' + sectionHead('Hesap', 'Başvurular ve hesap işlemleri', 'user') +
        '<section class="prod-card prod-profile-account-card"><div class="prod-profile-card-head"><div><h2>Hesap aç</h2><p>Sakin hesabınla işletme, belediye veya muhtar başvurusu açabilirsin.</p></div></div><div class="prod-row"><button class="prod-btn ghost sm" data-profile-account="business">İşletme hesabı</button><button class="prod-btn ghost sm" data-profile-account="belediye">Belediye hesabı</button><button class="prod-btn ghost sm" data-profile-account="muhtar">Muhtar hesabı</button></div></section>' +
        '<section class="prod-card prod-profile-account-card"><div class="prod-profile-card-head"><div><h2>Hesap işlemleri</h2><p>Oturumunu kapat, hesabını dondur' + (isAdmin ? '.' : ' veya kalıcı olarak sil.') + '</p></div></div>' +
          '<div class="prod-account-actions"><button class="prod-btn ghost" id="signout-account" type="button">' + icon('logout', 15) + ' Çıkış yap</button>' +
          '<button class="prod-btn ghost" id="freeze-account" type="button">' + icon('pause', 15) + ' Hesabımı dondur</button>' +
          (isAdmin ? '' : '<button class="prod-btn ghost danger" id="delete-account" type="button">' + icon('trash', 15) + ' Hesabımı sil</button>') + '</div>' +
          '<p class="prod-note prod-account-note">Dondurma 30 gün sürer; istediğin zaman yeniden açabilirsin.' + (p.role === 'admin' ? ' Yönetici hesapları güvenlik nedeniyle uygulama içinden silinemez; önce başka bir yöneticiye devredin. 24 ay boyunca kullanılmayan hesaplar, önceden e-posta uyarısı gönderilerek otomatik silinir.' : ' Hesap silme işlemi geri alınamaz. 24 ay boyunca kullanılmayan hesaplar, önceden e-posta uyarısı gönderilerek otomatik silinir.') + '</p>' +
        '</section></section>';

      var aside = '<div class="prod-profile-side-title">Mahalle</div>' +
        '<section class="prod-card prod-profile-mini"><h3>Mahalle değiştir</h3><p>Mahallen yılda en fazla 2 kez değiştirilebilir. Değişiklikte bildirim alırsın.</p><button class="prod-btn ghost sm" id="change-hood" type="button">Mahalle değiştir</button></section>' +
        '<section class="prod-card prod-profile-mini"><h3>Misafir mahalle</h3><p>İkinci bir mahalleyi yalnızca okumak için seçebilirsin. Misafir mahallede paylaşım ve yorum yapılamaz; sınırsız değiştirilebilir.</p>' +
          (p.guest_hood_id ? '<p class="prod-note" style="margin:0 0 8px">Misafir: <b>' + esc(p.guest_hood_name || 'Mahalle') + '</b></p><div class="prod-row"><button class="prod-btn ghost sm" id="select-guest-profile" type="button">Değiştir</button><button class="prod-linkbtn" id="clear-guest" type="button">Misafirliği kaldır</button></div>' : '<button class="prod-btn ghost sm" id="select-guest-profile" type="button">Misafir mahalle seç</button>') + '</section>' +
        '<section class="prod-card prod-profile-mini"><h3>Hesap özeti</h3><div class="prod-kv prod-profile-summary-kv"><span>Üye no</span><b>' + esc(p.user_no || '—') + '</b><span>E-posta</span><b>' + esc(masked) + '</b><span>Mahalle</span><b>' + esc(p.active_hood_name || '—') + '</b><span>Üyelik</span><b>' + esc(memberSince) + '</b></div></section>' +
        (isVerifiedResident()
          ? '<section class="prod-card prod-profile-verified"><span class="prod-profile-verified-ic">' + icon('check', 16) + '</span><div><b>Onaylı sakin</b><p>Mahalle akışına gönderi ve yorum yazabilirsin.</p></div></section>'
          : '<section class="prod-card prod-profile-verified pending"><span class="prod-profile-verified-ic">' + icon('shield', 16) + '</span><div><b>' + (p.verification && p.verification.status === 'pending' ? 'Onay inceleniyor' : 'Onaylı sakin değilsin') + '</b><p>' + (p.verification && p.verification.status === 'pending' ? 'Başvurun değerlendiriliyor.' : 'Gönderi ve yorum yazmak için onaylı sakin ol.') + '</p>' + (p.verification && p.verification.status === 'pending' ? '' : '<button class="prod-btn sm" data-open-verification="1" style="margin-top:8px">Onaylı sakin ol</button>') + '</div></section>') +
        '<section class="prod-card prod-profile-mini prod-profile-privacy"><h3>Veri ve gizlilik</h3><p>Telefon, adres, konum ve gerçek isim istenmez. Sakin profil fotoğrafı bilinçli olarak yoktur; işletme ve kurum hesapları logo ekleyebilir.</p><p style="margin-top:8px"><a class="prod-linkbtn" href="/gizlilik-merkezi">Gizlilik merkezi</a> · <a class="prod-linkbtn" href="/seffaflik">Şeffaflık</a> · <a class="prod-linkbtn" href="/sikayet">Taleplerim</a></p></section>' + ((!activeInstitutionAccount() && !currentBusinessAccount() && window.MHAccount) ? window.MHAccount.privacyCardHtml() : '');

      var pp = state.profilePosts;
      var ppInst = activeInstitutionAccount();
      var ppBiz = currentBusinessAccount();
      var ppLabel = ppInst ? ppInst.name : ppBiz ? ppBiz.name : state.feed.guestMode ? 'Misafir mahalle' : publicName(p.display_name);
      var ppType = ppInst ? 'Kurum hesabı' : ppBiz ? 'İşletme hesabı' : state.feed.guestMode ? 'Misafir görünümü' : 'Sakin hesabı';
      var ppRows = pp.rows || [];
      var totals = ppRows.reduce(function (acc, x) {
        acc.views += Number(x.views) || 0;
        acc.clicks += Number(x.comment_clicks) || 0;
        acc.comments += Number(x.comments) || 0;
        return acc;
      }, { views: 0, clicks: 0, comments: 0 });
      var ppPostHtml = ppRows.map(function (x) {
        return '<article class="prod-profile-post-row"><div class="prod-profile-post-main"><p>' + esc((x.body || '').slice(0, 220)) + '</p><small>' + esc(new Date(x.created_at).toLocaleString('tr-TR')) + (x.edited_at ? ' · düzenlenmiştir' : '') + '</small></div><div class="prod-profile-post-metrics"><span title="Görüntülenme">' + icon('eye', 13) + ' ' + Number(x.views || 0) + ' görüntülenme</span><span title="Yorum">' + icon('message', 13) + ' ' + Number(x.comments || 0) + ' yorum</span><span title="Yorumlar butonuna tıklanma">' + Number(x.comment_clicks || 0) + ' tıklama</span><span title="Etkileşim oranı: (yorum + tıklama) / görüntülenme">%' + engagementRate(x.views, Number(x.comments || 0) + Number(x.comment_clicks || 0)) + ' etkileşim</span></div></article>';
      }).join('');
      var postsSection = '<section class="prod-profile-section prod-profile-posts-section">' + sectionHead('Paylaşımlar', esc(ppLabel) + ' · ' + esc(ppType), 'message') +
        (pp.loading ? '<section class="prod-card prod-profile-stats prod-skel-profile"><div><i></i><i></i></div><div><i></i><i></i></div><div><i></i><i></i></div><div><i></i><i></i></div></section><div class="prod-profile-post-list" style="margin-top:8px"><div class="prod-card prod-skel-card"><i class="w90"></i><i class="w65"></i></div><div class="prod-card prod-skel-card"><i class="w85"></i><i class="w55"></i></div></div>'
          : pp.error ? '<section class="prod-card"><p class="prod-error">' + esc(pp.error) + '</p></section>'
          : '<section class="prod-card prod-profile-stats"><div><b>' + ppRows.length + '</b><span>Paylaşım</span></div><div><b>' + totals.views + '</b><span>Görüntülenme</span></div><div><b>' + totals.comments + '</b><span>Yorum</span></div><div><b>' + totals.clicks + '</b><span>Yorum tıklaması</span></div></section>' +
            '<p class="prod-note" style="margin:8px 2px 0">Etkileşim oranı %' + engagementRate(totals.views, totals.comments + totals.clicks) + ' · Bu sayılar anonimdir; paylaşımına kimlerin baktığı gösterilmez.</p>' +
            (ppRows.length ? '<div class="prod-profile-post-list">' + ppPostHtml + '</div>' : '<section class="prod-card"><div class="prod-empty">Bu hesap adına henüz paylaşım yok.</div></section>')) +
        '</section>';
      var ppComments = pp.comments || [];
      var profileTab = state.profileTab === 'comments' ? 'comments' : 'posts';
      var profileTabsHtml = '<div class="prod-profile-tabs" role="tablist"><button type="button" role="tab" aria-selected="' + (profileTab === 'posts') + '" class="' + (profileTab === 'posts' ? 'on' : '') + '" data-profile-tab="posts">Paylaşımlarım <b>' + ppRows.length + '</b></button><button type="button" role="tab" aria-selected="' + (profileTab === 'comments') + '" class="' + (profileTab === 'comments' ? 'on' : '') + '" data-profile-tab="comments">Yorumlarım <b>' + ppComments.length + '</b></button></div>';
      var commentsHtml = ppComments.length ? ppComments.map(function (c) {
        var targetAuthor = c.post_author || 'Komşu';
        var targetPreview = String(c.post_body || '').slice(0, 120);
        return '<article class="prod-profile-comment-row"><span class="prod-profile-comment-ic">' + icon('message', 14) + '</span><div><p>' + esc(c.body || '') + '</p><small><b>' + esc(targetAuthor) + '</b> paylaşımına · ' + esc(targetPreview) + (targetPreview.length >= 120 ? '…' : '') + '</small><time>' + esc(new Date(c.created_at).toLocaleString('tr-TR')) + '</time>' + (c.replies != null ? '<div class="prod-profile-post-metrics" style="margin-top:6px"><span title="Yorumuna gelen yanıt">' + icon('message', 13) + ' ' + c.replies + ' yanıt</span><span title="Yorumunun bulunduğu paylaşımın görüntülenmesi">' + icon('eye', 13) + ' ' + c.post_views + ' görüntülenme</span></div>' : '') + '</div></article>';
      }).join('') : '<section class="prod-card"><div class="prod-empty">Başka paylaşımlara yaptığın bir yorum yok.</div></section>';
      var commentsSection = '<section class="prod-profile-section prod-profile-comments-section">' + sectionHead('Yorumlar', 'Diğer paylaşımlara yaptığın yorumlar', 'message') + '<div class="prod-profile-comment-list">' + commentsHtml + '</div></section>';
      if (state.profileMode === 'settings') {
        var uiTheme = 'light', uiLarge = false;
        try { uiTheme = localStorage.getItem('mh.prod.theme') || (window.MHTheme ? window.MHTheme.current() : 'light'); uiLarge = localStorage.getItem('mh.prod.fontLarge') === '1'; } catch (e) {}
        var appearance = '<section class="prod-profile-section">' + sectionHead('Görünüm', 'Tema ve yazı boyutu', 'gear') +
          '<section class="prod-card prod-appearance-card"><h2>Tema</h2><p class="prod-sub" style="margin-top:-3px">Koyu tema özellikle akşam kullanımında gözü yormaz.</p><div class="prod-appearance-options">' +
            [['light','Açık'],['dark','Koyu']].map(function (x) { return '<button type="button" class="prod-appearance-btn' + (uiTheme === x[0] ? ' on' : '') + '" data-ui-theme="' + x[0] + '">' + x[1] + '</button>'; }).join('') +
          '</div><h2 style="margin-top:16px">Yazı boyutu</h2><p class="prod-sub" style="margin-top:-3px">Büyük yazı, yaşlı komşular ve küçük ekranlar için daha okunaklıdır.</p><div class="prod-appearance-options">' +
            [['normal','Normal'],['large','Büyük']].map(function (x) { return '<button type="button" class="prod-appearance-btn' + ((x[0] === 'large') === uiLarge ? ' on' : '') + '" data-ui-font="' + x[0] + '">' + x[1] + '</button>'; }).join('') +
          '</div></section></section>';
        var settingsTitle = ppInst ? 'Kurum ayarları' : ppBiz ? 'İşletme ayarları' : state.feed.guestMode ? 'Misafir ayarları' : 'Ayarlar';
        var settingsHead = '<div class="prod-page-h" style="margin-bottom:14px"><div><p class="prod-eyebrow">Hesap</p><h1 class="prod-title">' + esc(settingsTitle) + '</h1><p class="prod-sub">' + ((ppInst || ppBiz) ? 'Bu hesabın yönetimi. Kişisel ayarların sakin hesabında.' : 'Hesap güvenliği, bildirimler, mahalle ve hesap işlemleri.') + '</p></div><button type="button" class="prod-back" data-nav-back="1" data-profile-back="1"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg><span>Geri</span></button></div>';
        if (ppInst || ppBiz) {
          var orgName = ppInst ? ppInst.name : ppBiz.name;
          var orgRole = ppInst ? (((p.institutions || []).filter(function (x) { return x.id === ppInst.id; })[0] || {}).member_role || ppInst.member_role) : ppBiz.member_role;
          var orgCanManage = ppInst ? (orgRole === 'sahip' || orgRole === 'yonetici' || ppInst.can_publish) : true;
          var orgButtons = (ppInst
            ? (orgCanManage ? '<button class="prod-btn sm" type="button" data-ctx-open-settings="inst:' + esc(ppInst.id) + '">' + icon('gear', 14) + ' Kurumu yönet</button>' : '') +
              '<button class="prod-btn ghost sm" type="button" data-acct="institution:' + esc(ppInst.id) + '">Kurum profili</button>' +
              '<button class="prod-btn ghost sm" type="button" data-view="talep">Talepler</button>'
            : '<button class="prod-btn sm" type="button" data-ctx-open-settings="biz:' + esc(ppBiz.id) + '">' + icon('gear', 14) + ' İşletme paneli</button>' +
              '<button class="prod-btn ghost sm" type="button" data-acct="business:' + esc(ppBiz.id) + '">İşletme profili</button>') +
            '<button class="prod-btn ghost sm" type="button" data-view="messages">Mesajlar</button>';
          var orgSection = '<section class="prod-profile-section">' + sectionHead(ppInst ? 'Kurum yönetimi' : 'İşletme yönetimi', orgName, ppInst ? 'bank' : 'store') +
            '<section class="prod-card prod-profile-account-card"><div class="prod-profile-card-head"><div><h2>' + esc(orgName) + '</h2><p>' + (ppInst ? 'Kurum bilgileri, personel, yetkiler ve duyurular kurum yönetim sayfasından düzenlenir.' : 'İşletme bilgileri, ekip, randevular ve web sayfası işletme panelinden düzenlenir.') + '</p></div></div><div class="prod-row" style="gap:8px;flex-wrap:wrap">' + orgButtons + '</div></section>' +
            '<section class="prod-card prod-profile-account-card"><div class="prod-profile-card-head"><div><h2>Kişisel ayarlar</h2><p>Güvenlik, bildirimler, profil gizliliği, mahalle ve hesap işlemlerin sakin hesabından yönetilir. ' + (ppInst ? 'Kurum' : 'İşletme') + ' hesabındayken kişisel ayarların değiştirilemez.</p></div></div><button class="prod-btn ghost sm" type="button" data-switch-ctx="home">Sakin hesabına geç</button></section></section>';
          return '<div class="prod-profile-page">' + settingsHead + '<div class="prod-profile-layout"><div class="prod-profile-main">' + orgSection + appearance + '</div></div></div>';
        }
        return '<div class="prod-profile-page">' + settingsHead + '<div class="prod-profile-layout"><div class="prod-profile-main">' + appearance + security + notifications + social + institutionCards + businessCards + account + '</div><aside class="prod-profile-side">' + aside + '</aside></div></div>';
      }
      return '<div class="prod-profile-page">' + hero + profileTabsHtml + (profileTab === 'comments' ? commentsSection : postsSection) + '</div>';
    }

    function bindProfile() {}
    function isAccountFrozen() {
      return !!(state.profile && state.profile.account_frozen_until && new Date(state.profile.account_frozen_until).getTime() > Date.now());
    }

    function renderFrozenAccount() {
      stopLandingPopups();
      var until = state.profile && state.profile.account_frozen_until ? new Date(state.profile.account_frozen_until).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' }) : '';
      document.getElementById('app').innerHTML = '<div class="prod-frozen-page"><div class="prod-frozen-card"><div class="prod-frozen-ic">' + icon('pause', 26) + '</div><p class="prod-eyebrow">Hesap durumu</p><h1>Hesabın donduruldu</h1><p>Hesabın <b>' + esc(until) + '</b> tarihine kadar donduruldu. İçeriklerin bu süre boyunca görünür kalır; hesabına erişimin kısıtlanır.</p><div class="prod-frozen-actions"><button class="prod-btn" type="button" id="unfreeze-account">' + icon('refresh', 15) + ' Hesabımı yeniden aç</button><button class="prod-btn ghost" type="button" id="signout">Çıkış yap</button></div><small>Dondurmayı istediğin zaman kaldırabilirsin.</small></div></div>';
    }

    async function freezeAccount() {
      var ok = await siteConfirm({
        title: 'Hesabını dondur?',
        text: 'Hesabın 30 gün boyunca dondurulur. İçeriklerin görünür kalır; senin hesabına erişimin kısıtlanır. İstediğin zaman yeniden açabilirsin.',
        confirmLabel: 'Hesabımı dondur',
        cancelLabel: 'Vazgeç'
      });
      if (!ok) return;
      try {
        var until = await api('/rest/v1/rpc/freeze_my_account', { method: 'POST', body: JSON.stringify({ p_days: 30 }) });
        state.profile.account_frozen_until = until;
        renderFrozenAccount();
        toast('Hesabın donduruldu.');
      } catch (e) { toast(e.message || 'Hesap dondurulamadı.'); }
    }

    async function unfreezeAccount() {
      var btn = document.getElementById('unfreeze-account');
      if (btn) { btn.disabled = true; btn.textContent = 'Açılıyor…'; }
      try {
        await api('/rest/v1/rpc/unfreeze_my_account', { method: 'POST', body: '{}' });
        state.profile.account_frozen_until = null;
        await loadProfile();
        location.reload();
      } catch (e) {
        toast(e.message || 'Hesap yeniden açılamadı.');
        if (btn) { btn.disabled = false; btn.innerHTML = icon('refresh', 15) + ' Hesabımı yeniden aç'; }
      }
    }

    function openDeleteAccount() {
      if (!state.session || !state.session.access_token) return;
      var wrap = document.createElement('div');
      wrap.className = 'prod-modal-backdrop';
      wrap.id = 'delete-account-modal';
      wrap.innerHTML = '<section class="prod-modal" role="dialog" aria-modal="true" aria-labelledby="delete-modal-title">' +
        '<h2 id="delete-modal-title">Hesabını sil</h2>' +
        '<p class="prod-sub">Bu işlem geri alınamaz. Profilin, gönderilerin, yorumların ve mahalle üyeliğin silinir. Yasal olarak saklanması gereken trafik kayıtları 2 yıl saklanır.</p>' + '<p class="prod-note">Kurduğun gruplar silinmez: yönetimi gruptaki bir yöneticiye, yoksa en eski üyeye geçer; başka üyesi olmayan grup silinir. Grupta girdiğin kasa kaydı, duyuru ve anketler grupta kalır. İşletmen varsa başka bir yöneticiye geçer, yoksa kapatılır. Bir kurumun sahibiysen önce kurum sahipliğini başka bir onaylı sakine devretmelisin.</p>' +
        '<label class="prod-field"><span>Onaylamak için <b>SİL</b> yaz</span><input class="prod-input" id="delete-confirm-input" autocomplete="off" autocapitalize="characters"></label>' +
        '<p class="prod-error" id="delete-account-error" style="display:none"></p>' +
        '<div class="prod-row" style="justify-content:flex-end;margin-top:14px">' +
          '<button class="prod-btn ghost" type="button" id="delete-cancel">Vazgeç</button>' +
          '<button class="prod-btn danger" type="button" id="delete-account-confirm">Hesabımı sil</button>' +
        '</div></section>';
      document.body.appendChild(wrap);
      var input = document.getElementById('delete-confirm-input');
      var err = document.getElementById('delete-account-error');
      var btn = document.getElementById('delete-account-confirm');
      function close() { wrap.remove(); }
      document.getElementById('delete-cancel').onclick = close;
      wrap.addEventListener('click', function (e) { if (e.target === wrap) close(); });
      document.addEventListener('keydown', function esc(e) { if (e.key === 'Escape') { close(); document.removeEventListener('keydown', esc); } });
      btn.onclick = async function () {
        if (input.value.trim().toUpperCase() !== 'SİL') {
          err.textContent = 'Devam etmek için SİL yazmalısın.'; err.style.display = 'block'; return;
        }
        btn.disabled = true; btn.textContent = 'Siliniyor…';
        try {
          var res = await fetch('/api/delete-account', { method: 'POST', headers: { Authorization: 'Bearer ' + state.session.access_token } });
          if (res.status !== 204) {
            var data = {}; try { data = await res.json(); } catch (e) {}
            throw new Error(data.error || 'Hesap silinemedi.');
          }
          close();
          clearSession();
          state.consentChecked = false;
          clearPendingAccount();
          history.replaceState(null, '', location.pathname);
          renderLanding();
          toast('Hesabın silindi. Görüşürüz.');
        } catch (e) {
          err.textContent = e.message || 'Hesap silinemedi.'; err.style.display = 'block';
          btn.disabled = false; btn.textContent = 'Hesabımı sil';
        }
      };
      setTimeout(function () { input.focus(); }, 30);
    }

    function vapidKeyBytes(base64) {
      var padded = (base64 + '='.repeat((4 - base64.length % 4) % 4)).replace(/-/g, '+').replace(/_/g, '/');
      var raw = atob(padded);
      var arr = new Uint8Array(raw.length);
      for (var i = 0; i < raw.length; i++) arr[i] = raw.charCodeAt(i);
      return arr;
    }

    async function enablePush() {
      if (!('Notification' in window) || !('PushManager' in window) || !('serviceWorker' in navigator) || !CFG.vapidPublicKey) {
        toast('Bu tarayıcı anlık bildirimi desteklemiyor.'); return;
      }
      var perm = await Notification.requestPermission();
      if (perm !== 'granted') { toast('Bildirim izni verilmedi.'); return; }
      try {
        var reg = await navigator.serviceWorker.ready;
        var sub = await reg.pushManager.getSubscription();
        if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: vapidKeyBytes(CFG.vapidPublicKey) });
        var j = sub.toJSON();
        await api('/rest/v1/push_subscriptions?on_conflict=endpoint', {
          method: 'POST',
          headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
          body: JSON.stringify({ profile_id: state.session.user_id, endpoint: j.endpoint, p256dh: j.keys.p256dh, auth: j.keys.auth, updated_at: new Date().toISOString() })
        });
        state.profile.push_enabled = true;
        renderApp();
        toast('Anlık bildirimler açıldı.');
      } catch (e) { toast(e.message || 'Bildirim açılamadı.'); }
    }

    async function disablePush() {
      try {
        var reg = await navigator.serviceWorker.ready;
        var sub = await reg.pushManager.getSubscription();
        if (sub) {
          var endpoint = sub.endpoint;
          await sub.unsubscribe().catch(function () {});
          await api('/rest/v1/push_subscriptions?endpoint=eq.' + encodeURIComponent(endpoint), { method: 'DELETE' });
        }
        state.profile.push_enabled = false;
        renderApp();
        toast('Anlık bildirimler kapatıldı.');
      } catch (e) { toast(e.message || 'Bildirim kapatılamadı.'); }
    }

    async function saveNotificationPrefs() {
      if (!state.profile) return;
      var body = {
        profile_id: state.session.user_id,
        push_comments: !!state.profile.push_comments,
        push_replies: !!state.profile.push_replies,
        push_groups: !!state.profile.push_groups,
        push_security: !!state.profile.push_security,
        push_official: !!state.profile.push_official,
        quiet_hours_enabled: !!state.profile.quiet_hours_enabled,
        quiet_start: state.profile.quiet_start || '22:00',
        quiet_end: state.profile.quiet_end || '08:00',
        updated_at: new Date().toISOString()
      };
      try {
        await api('/rest/v1/notification_preferences?on_conflict=profile_id', {
          method: 'POST',
          headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
          body: JSON.stringify(body)
        });
        toast('Bildirim tercihleri kaydedildi.');
      } catch (e) { toast(e.message || 'Bildirim tercihleri kaydedilemedi.'); }
    }

    async function toggleDigestScope(scope) {
      var map = { mahalle: 'digest_mahalle', ilce: 'digest_ilce', il: 'digest_il' };
      var field = map[scope];
      if (!field) return;
      var current = { mahalle: !!state.profile.digest_mahalle, ilce: !!state.profile.digest_ilce, il: !!state.profile.digest_il };
      if (current[scope] && !(Object.keys(current).filter(function (k) { return current[k]; }).length > 1)) {
        toast('En az bir e-posta kapsamı açık kalmalı.'); return;
      }
      var next = { mahalle: current.mahalle, ilce: current.ilce, il: current.il };
      next[scope] = !next[scope];
      try {
        await api('/rest/v1/rpc/set_digest_scopes', {
          method: 'POST',
          body: JSON.stringify({ p_mahalle: next.mahalle, p_ilce: next.ilce, p_il: next.il })
        });
        state.profile.digest_mahalle = next.mahalle;
        state.profile.digest_ilce = next.ilce;
        state.profile.digest_il = next.il;
        renderApp();
        toast('E-posta kapsamı güncellendi.');
      } catch (e) { toast(e.message || 'Kapsam kaydedilemedi.'); }
    }

    async function toggleDigest() {
      var next = !(state.profile && state.profile.digest_enabled);
      try {
        await api('/rest/v1/rpc/set_digest_opt_in', { method: 'POST', body: JSON.stringify({ p_enabled: next }) });
        await loadProfile();
        renderApp();
        toast(next ? 'Haftalık özet açıldı.' : 'Haftalık özet kapatıldı.');
      } catch (e) { toast(e.message || 'Tercih kaydedilemedi.'); }
    }

    return { loadProfilePosts: loadProfilePosts, renderProfile: renderProfile, isAccountFrozen: isAccountFrozen, renderFrozenAccount: renderFrozenAccount, freezeAccount: freezeAccount, unfreezeAccount: unfreezeAccount, openDeleteAccount: openDeleteAccount, enablePush: enablePush, disablePush: disablePush, saveNotificationPrefs: saveNotificationPrefs, toggleDigestScope: toggleDigestScope, toggleDigest: toggleDigest };
  };
})();
