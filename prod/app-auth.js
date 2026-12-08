(function () {
  'use strict';
  // auth modülü. app.js içinden window.MHMods.auth(ctx) ile kurulur.
  window.MHMods = window.MHMods || {};
  window.MHMods.auth = function (ctx) {
    var needsConsent = ctx.needsConsent, accountTypeLabel = ctx.accountTypeLabel, getPendingAccount = ctx.getPendingAccount, clearPendingAccount = ctx.clearPendingAccount, startAccount = ctx.startAccount, esc = ctx.esc, icon = ctx.icon, siteConfirm = ctx.siteConfirm, toast = ctx.toast, timeAgo = ctx.timeAgo, publicName = ctx.publicName, decodeJwt = ctx.decodeJwt, saveSession = ctx.saveSession, clearSession = ctx.clearSession, loadStoredSession = ctx.loadStoredSession, sessionExpired = ctx.sessionExpired, authFetch = ctx.authFetch, refreshSession = ctx.refreshSession, api = ctx.api, loadWriteAccess = ctx.loadWriteAccess, normalizeSession = ctx.normalizeSession, loadUser = ctx.loadUser, loadProfile = ctx.loadProfile, refreshUnreadNotifications = ctx.refreshUnreadNotifications, startUnreadPolling = ctx.startUnreadPolling, defaultFeedScope = ctx.defaultFeedScope, renderApp = ctx.renderApp, ensureDeviceGate = ctx.ensureDeviceGate, loadBlockedUsers = ctx.loadBlockedUsers, loadFeed = ctx.loadFeed, openInstitutionApply = ctx.openInstitutionApply, loadGroups = ctx.loadGroups, signOut = ctx.signOut, CFG = ctx.CFG, APP = ctx.APP, state = ctx.state, isAccountFrozen = ctx.isAccountFrozen, renderFrozenAccount = ctx.renderFrozenAccount;
    var turnstileScriptPromise = null;
    var authTurnstileWidgetId = null;
    function loadTurnstileScript() {
      if (window.turnstile) return Promise.resolve();
      if (turnstileScriptPromise) return turnstileScriptPromise;
      turnstileScriptPromise = new Promise(function (resolve, reject) {
        var s = document.createElement('script');
        s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
        s.async = true;
        s.onload = resolve;
        s.onerror = reject;
        document.head.appendChild(s);
      });
      return turnstileScriptPromise;
    }
    function renderAuthTurnstile() {
      var el = document.getElementById('auth-turnstile');
      if (!el || el.getAttribute('data-rendered')) return;
      el.setAttribute('data-rendered', '1');
      authTurnstileWidgetId = null;
      loadTurnstileScript().then(function () {
        if (window.turnstile) authTurnstileWidgetId = window.turnstile.render(el, { sitekey: CFG.turnstileSiteKey, theme: 'light' });
      }).catch(function () {});
    }
    function authTurnstileToken() {
      if (window.turnstile && authTurnstileWidgetId !== null) {
        var token = window.turnstile.getResponse(authTurnstileWidgetId);
        if (token) return token;
      }
      var el = document.querySelector('#auth-turnstile [name="cf-turnstile-response"]');
      return el ? el.value : '';
    }
    async function sendMagicLink(email, displayName, turnstileToken) {
      var res = await fetch('/api/auth/send-link', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email, display_name: displayName || '', turnstile_token: turnstileToken || '' })
      });
      var data = {};
      try { data = await res.json(); } catch (e) {}
      if (!res.ok) throw new Error(data.error || 'Giriş bağlantısı gönderilemedi.');
      return data;
    }

    function cleanOAuthUrl() {
      try {
        var u = new URL(location.href);
        u.hash = '';
        ['access_token', 'refresh_token', 'expires_in', 'expires_at', 'token_type', 'type', 'error', 'error_code', 'error_description', 'code', 'state'].forEach(function (key) {
          u.searchParams.delete(key);
        });
        return u.pathname + (u.search ? u.search : '');
      } catch (e) { return location.pathname + location.search; }
    }

    function consumeHashSession() {
      var hash = location.hash && location.hash.length > 1 ? new URLSearchParams(location.hash.slice(1)) : new URLSearchParams();
      var query = new URLSearchParams(location.search);
      var oauthError = hash.get('error_description') || query.get('error_description') || hash.get('error') || query.get('error');
      if (oauthError) {
        var clean = cleanOAuthUrl();
        try { sessionStorage.setItem('mh.oauth.error', oauthError); } catch (e) {}
        try { history.replaceState(null, '', clean); } catch (e2) {}
        window.location.replace(clean);
        return null;
      }
      var access = hash.get('access_token') || query.get('access_token');
      var refresh = hash.get('refresh_token') || query.get('refresh_token');
      if (!access) return null;
      var s = normalizeSession({
        access_token: access,
        refresh_token: refresh,
        expires_in: hash.get('expires_in') || query.get('expires_in') || 3600,
      });
      saveSession(s);
      var cleanUrl = cleanOAuthUrl();
      try { history.replaceState(null, '', cleanUrl); } catch (e3) {}
      // OAuth dönüşünde uygulamayı temiz URL ile baştan ayağa kaldır.
      // Böylece hash/geçici oturum durumu yüzünden boş ekranda kalma olmaz.
      window.location.replace(cleanUrl);
      return s;
    }

    // ------------------------------------------------------------------
    // yükleme
    // ------------------------------------------------------------------
    function captureInviteToken() {
      try {
        var key = 'mh.prod.groupInvite.v1';
        var token = new URLSearchParams(location.search).get('grup');
        if (token) {
          localStorage.setItem(key, token);
          state.pendingInviteToken = token;
          var u = new URL(location.href);
          u.searchParams.delete('grup');
          history.replaceState(null, '', u.pathname + (u.search || ''));
        } else {
          state.pendingInviteToken = localStorage.getItem(key) || null;
        }
      } catch (e) {
        state.pendingInviteToken = null;
      }
    }

    function captureReferral() {
      try {
        var key = 'mh.prod.referral.v1';
        var ref = new URLSearchParams(location.search).get('ref');
        if (ref) {
          localStorage.setItem(key, ref);
          state.pendingRef = ref;
          var u = new URL(location.href);
          u.searchParams.delete('ref');
          history.replaceState(null, '', u.pathname + (u.search || ''));
        } else {
          state.pendingRef = localStorage.getItem(key) || null;
        }
      } catch (e) {
        state.pendingRef = null;
      }
    }

    async function claimPendingReferral() {
      if (!state.pendingRef || !state.session) return;
      var ref = state.pendingRef;
      try {
        var name = await api('/rest/v1/rpc/claim_referral', { method: 'POST', body: JSON.stringify({ p_inviter_no: ref }) });
        try { localStorage.removeItem('mh.prod.referral.v1'); } catch (e) {}
        state.pendingRef = null;
        if (name) toast(name + ' seni Mahallemiz’e davet etti.');
      } catch (e) {}
    }

    async function prepareInviteInfo() {
      if (!state.pendingInviteToken) return;
      try {
        var rows = await api('/rest/v1/rpc/group_invite_info', { method: 'POST', body: JSON.stringify({ p_token: state.pendingInviteToken }) });
        state.inviteInfo = rows && rows[0] ? rows[0] : null;
      } catch (e) {
        state.inviteInfo = null;
      }
    }

    function clearPendingInvite() {
      try { localStorage.removeItem('mh.prod.groupInvite.v1'); } catch (e) {}
      state.pendingInviteToken = null;
      state.inviteInfo = null;
    }

    async function processPendingGroupInvite() {
      if (!state.pendingInviteToken || state.inviteJoining) return null;
      var token = state.pendingInviteToken;
      state.inviteJoining = true;
      try {
        var rows = await api('/rest/v1/rpc/accept_group_invite', { method: 'POST', body: JSON.stringify({ p_token: token }) });
        var g = rows && rows[0] ? rows[0] : null;
        clearPendingInvite();
        return g;
      } catch (e) {
        state.inviteError = e.message || 'Grup daveti kabul edilemedi.';
        clearPendingInvite();
        return null;
      } finally {
        state.inviteJoining = false;
      }
    }

    function inviteBanner() {
      if (!state.inviteInfo) return '';
      var i = state.inviteInfo;
      return '<div class="prod-invite-banner"><span class="prod-invite-ic">' + icon('users', 20) + '</span>' +
        '<div><b>' + esc(i.group_name) + ' grubuna davet edildin</b><small>' + esc(publicName(i.inviter_name || 'Bir komşu')) + ' seni davet etti. Üye olduktan sonra katılım isteğin grup yöneticisinin onayına gönderilecek.</small></div>' +
        '<span class="prod-badge">Davet</span></div>';
    }

    function trafficSessionId() {
      try {
        var key = 'mh.traffic.sid.v1';
        var sid = localStorage.getItem(key);
        if (!sid) {
          sid = window.crypto && window.crypto.randomUUID ? window.crypto.randomUUID() : 's-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 12);
          localStorage.setItem(key, sid);
        }
        return sid;
      } catch (e) { return null; }
    }

    function logTrafficEvent(event) {
      try {
        if (navigator.doNotTrack === '1' || navigator.globalPrivacyControl) return;
        if (location.pathname.indexOf('/admin') === 0) return;
        var uid = state.profile && state.profile.id ? state.profile.id : null;
        fetch('/api/traffic', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          keepalive: true,
          body: JSON.stringify({ event: event, path: location.pathname, user_id: uid, session_id: trafficSessionId(), referrer: document.referrer || '' })
        }).catch(function () {});
      } catch (e) {}
    }

    async function getMfaFactor() {
      try {
        var rows = await api('/rest/v1/user_mfa?select=factor_id,enabled&profile_id=eq.' + encodeURIComponent(state.session.user_id));
        if (rows && rows[0] && rows[0].enabled) return rows[0];
      } catch (e) {}
      return null;
    }

    function renderMfaGate(errorText) {
      APP.innerHTML =
        '<div class="prod-top"><div class="prod-top-in"><a class="prod-brand" href="./">' + (window.MHBrand ? window.MHBrand.logoImg(22) : '<img class="prod-brand-logo" src="/brand/logo-mark.svg" width="22" height="22" alt="">') + ' Mahallemiz</a>' +
          '<div class="prod-top-actions">' + (window.MHTheme ? window.MHTheme.html() : '') + '<button class="prod-btn ghost sm" id="mfa-signout" type="button">Çıkış</button></div></div></div>' +
        '<main class="prod-main"><div class="prod-auth-wrap mfa-gate-wrap">' +
          '<span class="mfa-gate-icon">' + icon('shield', 28) + '</span>' +
          '<p class="prod-eyebrow">Güvenlik doğrulaması</p><h1 class="prod-title">İki adımlı doğrulama</h1>' +
          '<p class="prod-sub">Hesabın korunuyor. Devam etmek için authenticator uygulamandaki 6 haneli kodu gir.</p>' +
          '<section class="prod-card mfa-gate-card"><form id="mfa-gate-form">' +
            '<div class="mfa-gate-app-row"><span class="mfa-gate-app-ic">' + icon('lock', 17) + '</span><div><b>Authenticator kodu</b><small>Google Authenticator · Microsoft Authenticator · Authy</small></div><span class="prod-badge">2/2</span></div>' +
            '<label class="mfa-gate-label" for="mfa-gate-code">Doğrulama kodu</label>' +
            '<input class="prod-input mfa-code-input" id="mfa-gate-code" inputmode="numeric" autocomplete="one-time-code" maxlength="6" placeholder="000000" required>' +
            (errorText ? '<p class="prod-error" id="mfa-gate-error">' + esc(errorText) + '</p>' : '<p class="prod-error" id="mfa-gate-error" hidden></p>') +
            '<button class="prod-btn mfa-gate-submit" id="mfa-gate-submit" type="submit">Doğrula ve devam et</button>' +
          '</form></section>' +
          '<p class="prod-note">Koduna ulaşamıyorsan destek@mahallemiz.net adresine yaz.</p>' +
        '</div></main>';
      document.getElementById('mfa-signout').onclick = function () { clearSession(); renderLanding(); };
      var form = document.getElementById('mfa-gate-form');
      var btn = document.getElementById('mfa-gate-submit');
      var err = document.getElementById('mfa-gate-error');
      form.onsubmit = async function (e) {
        e.preventDefault();
        var code = String(document.getElementById('mfa-gate-code').value || '').replace(/\D/g, '');
        if (code.length !== 6) { err.hidden = false; err.textContent = '6 haneli kodu gir.'; return; }
        btn.disabled = true;
        err.hidden = true;
        try {
          var ch = await api('/auth/v1/factors/' + encodeURIComponent(state.mfaFactorId) + '/challenge', { method: 'POST', body: '{}' });
          var data = await api('/auth/v1/factors/' + encodeURIComponent(state.mfaFactorId) + '/verify', { method: 'POST', body: JSON.stringify({ challenge_id: ch.id, code: code }) });
          saveSession(normalizeSession(data));
          resolveMfaGate(true);
        } catch (ex) {
          btn.disabled = false;
          err.hidden = false;
          err.textContent = 'Kod doğrulanamadı. Yeni kodu dene.';
        }
      };
      setTimeout(function () { var i = document.getElementById('mfa-gate-code'); if (i) i.focus(); }, 40);
    }

    function resolveMfaGate(value) {
      if (state._mfaResolve) { var r = state._mfaResolve; state._mfaResolve = null; r(value); }
    }

    async function ensureMfaGate() {
      var claims = decodeJwt(state.session.access_token || '');
      if (claims.aal === 'aal2') return true;
      var factor = await getMfaFactor();
      if (!factor) return true;
      state.mfaFactorId = factor.factor_id;
      return await new Promise(function (resolve) {
        state._mfaResolve = resolve;
        renderMfaGate('');
      });
    }

    async function startMfaEnrollment() {
      try {
        var factor = await api('/auth/v1/factors', { method: 'POST', body: JSON.stringify({ factor_type: 'totp', friendly_name: 'Mahallemiz' }) });
        openMfaEnrollModal(factor);
      } catch (e) { toast(e.message || '2FA başlatılamadı.'); }
    }

    function openMfaEnrollModal(factor) {
      var wrap = document.createElement('div');
      wrap.className = 'prod-confirm-overlay';
      wrap.setAttribute('role', 'presentation');
      var qr = String(factor.totp && factor.totp.qr_code || '').replace(/<\?xml[^>]*\?>/, '');
      var secret = factor.totp && factor.totp.secret || '';
      wrap.innerHTML = '<div class="prod-confirm mfa-modal" role="dialog" aria-modal="true" aria-labelledby="mfa-modal-title">' +
        '<div class="mfa-modal-head"><span class="mfa-modal-icon">' + icon('shield', 24) + '</span><div class="mfa-modal-heading"><p class="mfa-modal-eyebrow">Hesap güvenliği</p><h3 id="mfa-modal-title">İki adımlı doğrulamayı aç</h3><p>Her girişte authenticator uygulamasından tek kullanımlık kod istenir.</p></div><button class="mfa-modal-close" id="mfa-enroll-close" type="button" aria-label="Kapat">' + icon('x', 16) + '</button></div>' +
        '<div class="mfa-steps"><span class="on"><i>1</i> QR kodu okut</span><span><i>2</i> Kodu doğrula</span></div>' +
        '<div class="mfa-setup-grid">' +
          '<div class="mfa-qr-panel"><div class="mfa-qr">' + qr + '</div><b>QR kodu okut</b><small>Uygulamanın “tara” özelliğini kullan.</small></div>' +
          '<div class="mfa-setup-side">' +
            '<div class="mfa-secret-box"><span>QR okutamıyor musun?</span><div class="mfa-secret-line"><code>' + esc(secret) + '</code><button type="button" id="mfa-copy-secret">Kopyala</button></div></div>' +
            '<label class="mfa-gate-label" for="mfa-enroll-code">Uygulamadaki 6 haneli kod</label>' +
            '<input class="prod-input mfa-code-input" id="mfa-enroll-code" inputmode="numeric" autocomplete="one-time-code" maxlength="6" placeholder="000000">' +
            '<p class="prod-error" id="mfa-enroll-error" hidden></p>' +
          '</div>' +
        '</div>' +
        '<div class="mfa-modal-note">' + icon('lock', 14) + '<span>Doğrulama kodu 30 saniyede bir yenilenir. Bu yöntemi kaldırmadığın sürece hesabın iki katmanlı korunur.</span></div>' +
        '<div class="prod-confirm-actions"><button class="prod-btn ghost sm" id="mfa-enroll-cancel" type="button">Vazgeç</button><button class="prod-btn sm" id="mfa-enroll-submit" type="button">Doğrula ve aç</button></div>' +
        '</div>';
      document.body.appendChild(wrap);
      var btn = document.getElementById('mfa-enroll-submit');
      var err = document.getElementById('mfa-enroll-error');
      function close() { wrap.remove(); }
      function cancelEnrollment() { close(); api('/auth/v1/factors/' + encodeURIComponent(factor.id), { method: 'DELETE' }).catch(function () {}); }
      document.getElementById('mfa-enroll-close').onclick = cancelEnrollment;
      document.getElementById('mfa-enroll-cancel').onclick = cancelEnrollment;
      var copyBtn = document.getElementById('mfa-copy-secret');
      copyBtn.onclick = function () {
        var done = function () { copyBtn.textContent = 'Kopyalandı'; setTimeout(function () { copyBtn.textContent = 'Kopyala'; }, 1800); };
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(secret).then(done).catch(done);
        else done();
      };
      wrap.addEventListener('click', function (e) { if (e.target === wrap) { close(); api('/auth/v1/factors/' + encodeURIComponent(factor.id), { method: 'DELETE' }).catch(function () {}); } });
      btn.onclick = async function () {
        var code = String(document.getElementById('mfa-enroll-code').value || '').replace(/\D/g, '');
        if (code.length !== 6) { err.hidden = false; err.textContent = '6 haneli kodu gir.'; return; }
        btn.disabled = true;
        err.hidden = true;
        try {
          var ch = await api('/auth/v1/factors/' + encodeURIComponent(factor.id) + '/challenge', { method: 'POST', body: '{}' });
          var data = await api('/auth/v1/factors/' + encodeURIComponent(factor.id) + '/verify', { method: 'POST', body: JSON.stringify({ challenge_id: ch.id, code: code }) });
          saveSession(normalizeSession(data));
          await api('/rest/v1/user_mfa?on_conflict=profile_id', {
            method: 'POST',
            headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
            body: JSON.stringify({ profile_id: state.session.user_id, factor_id: factor.id, friendly_name: 'Mahallemiz', enabled: true, updated_at: new Date().toISOString() })
          });
          close();
          await loadProfile();
          renderApp();
          toast('İki adımlı doğrulama açıldı.');
        } catch (e) { btn.disabled = false; err.hidden = false; err.textContent = e.message || 'Kod doğrulanamadı.'; }
      };
      setTimeout(function () { var i = document.getElementById('mfa-enroll-code'); if (i) i.focus(); }, 40);
    }

    function passkeyNudgeDismissed() {
      try {
        var t = Number(localStorage.getItem('mh.passkey.nudge.v1') || 0);
        return t && Date.now() - t < 7 * 24 * 60 * 60 * 1000;
      } catch (e) { return false; }
    }

    function dismissPasskeyNudge() {
      try { localStorage.setItem('mh.passkey.nudge.v1', String(Date.now())); } catch (e) {}
      renderApp();
    }

    function shouldShowPasskeyNudge() {
      return !state.feed.guestMode && passkeySupported() && state.profile && state.profile.passkey_count === 0 && !passkeyNudgeDismissed();
    }

    function renderPasskeyNudge() {
      return '<section class="prod-passkey-nudge"><span class="prod-passkey-nudge-ic">' + icon('fingerprint', 21) + '</span><div class="prod-passkey-nudge-txt"><span>Önerilen güvenlik adımı</span><b>Parmak iziyle 30 saniyede giriş</b><p>Her girişte e-posta bağlantısı beklemeden, cihazının parmak izi veya yüz tanımasıyla giriş yap. Anahtar cihazında kalır.</p></div><div class="prod-passkey-nudge-actions"><button class="prod-btn sm" type="button" id="passkey-nudge-add">' + icon('fingerprint', 14) + ' Parmak izi ekle</button><button class="prod-linkbtn" type="button" id="passkey-nudge-dismiss">Daha sonra</button></div></section>';
    }

    async function openPasskeyManager() {
      if (!passkeySupported()) { toast('Bu tarayıcı passkey özelliğini desteklemiyor.'); return; }
      var wrap = document.createElement('div');
      wrap.className = 'prod-confirm-overlay';
      wrap.setAttribute('role', 'presentation');
      wrap.innerHTML = '<div class="prod-confirm mfa-modal passkey-modal" role="dialog" aria-modal="true" aria-labelledby="passkey-title">' +
        '<div class="mfa-modal-head"><span class="mfa-modal-icon">' + icon('fingerprint', 23) + '</span><div class="mfa-modal-heading"><p class="mfa-modal-eyebrow">Hesap güvenliği</p><h3 id="passkey-title">Parmak iziyle giriş</h3><p>Bu hesaba bağlı passkey’leri yönet. Özel anahtar cihazından ayrılmaz.</p></div><button class="mfa-modal-close" id="passkey-close" type="button" aria-label="Kapat">' + icon('x', 16) + '</button></div>' +
        '<div class="passkey-body"><div class="passkey-intro"><span class="passkey-intro-ic">' + icon('fingerprint', 22) + '</span><div><b>Parolasız ve hızlı giriş</b><p>Parmak izi, yüz tanıma veya cihaz PIN’iyle doğrulanırsın. Passkey bu cihazda veya güvenli parola yöneticinde saklanır.</p></div></div>' +
          '<div id="passkey-list" class="passkey-list"><div class="passkey-loading">Kayıtlı passkey’ler yükleniyor…</div></div>' +
          '<button class="prod-btn passkey-register" id="passkey-register" type="button">' + icon('fingerprint', 16) + ' Bu cihazda parmak izi ekle</button>' +
          '<p class="passkey-note">Desteklenen cihazlar: Windows Hello, Touch ID, Face ID, Android ekran kilidi ve güvenlik anahtarları.</p>' +
        '</div>' +
        '<div class="prod-confirm-actions"><button class="prod-btn ghost sm" id="passkey-done" type="button">Kapat</button></div>' +
        '</div>';
      document.body.appendChild(wrap);
      function close() { wrap.remove(); }
      document.getElementById('passkey-close').onclick = close;
      document.getElementById('passkey-done').onclick = close;
      wrap.addEventListener('click', function (e) { if (e.target === wrap) close(); });
      var client = null;
      var listEl = document.getElementById('passkey-list');
      try { client = await createPasskeyClient(true); } catch (e) {
        listEl.innerHTML = '<div class="passkey-empty"><b>Passkey yüklenemedi</b><p>' + esc(passkeyErrorMessage(e)) + '</p></div>';
        return;
      }
      preparePasskeyRegistrationOptions(client);
      async function refresh() {
        listEl.innerHTML = '<div class="passkey-loading">Kayıtlı passkey’ler yükleniyor…</div>';
        try {
          var res = await client.auth.passkey.list();
          if (res.error) throw res.error;
          var items = Array.isArray(res.data) ? res.data : (res.data && res.data.passkeys) || [];
          state.profile.passkeys = items;
          state.profile.passkey_count = items.length;
          if (!items.length) {
            listEl.innerHTML = '<div class="passkey-empty"><span>' + icon('fingerprint', 22) + '</span><b>Henüz passkey yok</b><p>Bu cihazda parmak izi ekleyerek başla.</p></div>';
            return;
          }
          listEl.innerHTML = items.map(function (pk) {
            var name = pk.friendly_name || 'Passkey';
            var created = pk.created_at ? new Date(pk.created_at).toLocaleDateString('tr-TR') : '';
            var used = pk.last_used_at ? ' · Son kullanım ' + timeAgo(pk.last_used_at) : '';
            return '<div class="passkey-row"><span class="passkey-row-ic">' + icon('fingerprint', 18) + '</span><div><b>' + esc(name) + '</b><small>Eklendi: ' + esc(created) + used + '</small></div><button class="prod-linkbtn passkey-delete" type="button" data-passkey-delete="' + esc(pk.id || '') + '" data-passkey-name="' + esc(name) + '">Kaldır</button></div>';
          }).join('');
          listEl.querySelectorAll('[data-passkey-delete]').forEach(function (b) {
            b.onclick = async function () {
              var sure = await siteConfirm({ title: 'Passkey’i kaldır?', text: 'Bu cihazdaki parmak izi girişi kaldırılacak. Diğer giriş yöntemlerin etkilenmez.', confirmLabel: 'Kaldır', cancelLabel: 'Vazgeç', danger: true });
              if (!sure) return;
              b.disabled = true;
              try {
                var del = await client.auth.passkey.delete({ passkeyId: b.dataset.passkeyDelete });
                if (del && del.error) throw del.error;
                toast('Passkey kaldırıldı.');
                await refresh();
              } catch (e) { toast(passkeyErrorMessage(e)); b.disabled = false; }
            };
          });
        } catch (e) {
          listEl.innerHTML = '<div class="passkey-empty"><b>Passkey listesi alınamadı</b><p>' + esc(passkeyErrorMessage(e)) + '</p></div>';
        }
      }
      document.getElementById('passkey-register').onclick = async function () {
        var btn = this;
        btn.disabled = true;
        btn.textContent = 'Cihaz doğrulanıyor…';
        try {
          if (!passkeyRegOptions) await preparePasskeyRegistrationOptions(client);
          if (!passkeyRegOptions) throw new Error('Passkey kayıt seçenekleri alınamadı.');
          var reg = passkeyRegOptions;
          var credential = await navigator.credentials.create({ publicKey: passkeyCreationOptions(reg.options) });
          if (!credential) throw new Error('Parmak izi kaydı tamamlanmadı.');
          var res = await client.auth.passkey.verifyRegistration({ challengeId: reg.challenge_id, credential: passkeyCredentialJson(credential) });
          if (res.error) throw res.error;
          passkeyRegOptions = null;
          toast('Parmak izi girişi eklendi.');
          await refresh();
        } catch (e) {
          passkeyRegOptions = null;
          preparePasskeyRegistrationOptions(client);
          toast(passkeyErrorMessage(e));
        }
        btn.disabled = false;
        btn.innerHTML = icon('fingerprint', 16) + ' Bu cihazda parmak izi ekle';
      };
      await refresh();
    }

    function openPasswordModal() {
      var wrap = document.createElement('div');
      wrap.className = 'prod-confirm-overlay';
      wrap.setAttribute('role', 'presentation');
      wrap.innerHTML = '<div class="prod-confirm mfa-modal password-modal" role="dialog" aria-modal="true" aria-labelledby="password-modal-title">' +
        '<div class="mfa-modal-head"><span class="mfa-modal-icon">' + icon('lock', 23) + '</span><div class="mfa-modal-heading"><p class="mfa-modal-eyebrow">Hesap güvenliği</p><h3 id="password-modal-title">' + (state.profile.password_set ? 'Parolayı değiştir' : 'Giriş parolası belirle') + '</h3><p>Yeni cihazlarda giriş sırasında istenecek Mahallemiz parolanı belirle.</p></div><button class="mfa-modal-close" id="password-modal-close" type="button" aria-label="Kapat">' + icon('x', 16) + '</button></div>' +
        '<div class="password-modal-body">' +
          '<label class="prod-field"><span>Yeni parola</span><input class="prod-input" id="new-password" type="password" autocomplete="new-password" minlength="8"></label>' +
          '<label class="prod-field"><span>Yeni parola (tekrar)</span><input class="prod-input" id="new-password-2" type="password" autocomplete="new-password" minlength="8"></label>' +
          '<p class="prod-error" id="password-modal-error" hidden></p>' +
        '</div>' +
        '<div class="mfa-modal-note">' + icon('shield', 14) + '<span>En az 8 karakter kullan. Parolanı kimseyle paylaşma; destek ekibi hiçbir zaman parolanı istemez.</span></div>' +
        '<div class="prod-confirm-actions"><button class="prod-btn ghost sm" id="password-modal-cancel" type="button">Vazgeç</button><button class="prod-btn sm" id="password-modal-save" type="button">Kaydet</button></div>' +
        '</div>';
      document.body.appendChild(wrap);
      function close() { wrap.remove(); }
      document.getElementById('password-modal-cancel').onclick = close;
      document.getElementById('password-modal-close').onclick = close;
      wrap.addEventListener('click', function (e) { if (e.target === wrap) close(); });
      var save = document.getElementById('password-modal-save');
      var err = document.getElementById('password-modal-error');
      save.onclick = async function () {
        var pwd = document.getElementById('new-password').value || '';
        var pwd2 = document.getElementById('new-password-2').value || '';
        err.hidden = true;
        if (pwd.length < 8) { err.hidden = false; err.textContent = 'Parola en az 8 karakter olmalı.'; return; }
        if (pwd !== pwd2) { err.hidden = false; err.textContent = 'Parolalar aynı değil.'; return; }
        save.disabled = true;
        try {
          await authFetch('/auth/v1/user', { method: 'PUT', headers: { Authorization: 'Bearer ' + state.session.access_token }, body: JSON.stringify({ password: pwd }) });
          await api('/rest/v1/user_security?on_conflict=profile_id', {
            method: 'POST',
            headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
            body: JSON.stringify({ profile_id: state.session.user_id, password_set: true, updated_at: new Date().toISOString() })
          });
          state.profile.password_set = true;
          close();
          renderApp();
          toast('Giriş parolan kaydedildi.');
        } catch (e) { save.disabled = false; err.hidden = false; err.textContent = e.message || 'Parola kaydedilemedi.'; }
      };
      setTimeout(function () { var i = document.getElementById('new-password'); if (i) i.focus(); }, 40);
    }

    async function disableMfa() {
      var sure = await siteConfirm({ title: '2FA’yı kapat?', text: 'İki adımlı doğrulama kapatılacak. Bir sonraki girişte yalnızca e-posta/Google doğrulaması kullanılacak.', confirmLabel: '2FA’yı kapat', cancelLabel: 'Vazgeç', danger: true });
      if (!sure) return;
      try {
        await api('/auth/v1/factors/' + encodeURIComponent(state.profile.mfa_factor_id), { method: 'DELETE' });
        await api('/rest/v1/user_mfa?profile_id=eq.' + encodeURIComponent(state.session.user_id), { method: 'DELETE' });
        state.profile.mfa_enabled = false;
        state.profile.mfa_factor_id = null;
        renderApp();
        toast('İki adımlı doğrulama kapatıldı.');
      } catch (e) { toast(e.message || '2FA kapatılamadı.'); }
    }

    function clearRecoveryQuery() {
      try { localStorage.removeItem('mh.reset.pending.v1'); } catch (e) {}
      try { history.replaceState(null, '', location.pathname); } catch (e) {}
    }

    function renderPasswordReset(errorText) {
      APP.innerHTML =
        '<div class="prod-top"><div class="prod-top-in"><a class="prod-brand" href="./">' + (window.MHBrand ? window.MHBrand.logoImg(22) : '<img class="prod-brand-logo" src="/brand/logo-mark.svg" width="22" height="22" alt="">') + ' Mahallemiz</a>' +
          '<div class="prod-top-actions">' + (window.MHTheme ? window.MHTheme.html() : '') + '<button class="prod-btn ghost sm" id="reset-cancel" type="button">Giriş ekranı</button></div></div></div>' +
        '<main class="prod-main"><div class="prod-auth-wrap mfa-gate-wrap reset-password-wrap">' +
          '<span class="mfa-gate-icon">' + icon('lock', 28) + '</span>' +
          '<p class="prod-eyebrow">Hesap güvenliği</p><h1 class="prod-title">Yeni parola belirle</h1>' +
          '<p class="prod-sub">Mahallemiz parolanı güncelle. En az 8 karakter kullan; bu parola yeni cihazlarda istenecek.</p>' +
          '<section class="prod-card mfa-gate-card"><form id="reset-password-form">' +
            '<label class="mfa-gate-label" for="reset-new">Yeni parola</label>' +
            '<input class="prod-input" id="reset-new" type="password" autocomplete="new-password" minlength="8" required>' +
            '<label class="mfa-gate-label" for="reset-new2" style="margin-top:11px">Yeni parola (tekrar)</label>' +
            '<input class="prod-input" id="reset-new2" type="password" autocomplete="new-password" minlength="8" required>' +
            '<p class="prod-error" id="reset-error" ' + (errorText ? '' : 'hidden') + '>' + esc(errorText || '') + '</p>' +
            '<button class="prod-btn mfa-gate-submit" id="reset-submit" type="submit">Parolamı güncelle</button>' +
          '</form></section>' +
          '<p class="prod-note">Parolanı güncelledikten sonra güvenlik için tüm oturumlar kapatılır ve yeniden giriş yapman istenir.</p>' +
        '</div></main>';
      document.getElementById('reset-cancel').onclick = async function () {
        try { await authFetch('/auth/v1/logout?scope=local', { method: 'POST', headers: { Authorization: 'Bearer ' + state.session.access_token } }); } catch (e) {}
        clearSession(); clearRecoveryQuery(); renderAuth();
      };
      var form = document.getElementById('reset-password-form');
      var btn = document.getElementById('reset-submit');
      var err = document.getElementById('reset-error');
      form.onsubmit = async function (e) {
        e.preventDefault();
        var pwd = document.getElementById('reset-new').value || '';
        var pwd2 = document.getElementById('reset-new2').value || '';
        err.hidden = true;
        if (pwd.length < 8) { err.hidden = false; err.textContent = 'Parola en az 8 karakter olmalı.'; return; }
        if (pwd !== pwd2) { err.hidden = false; err.textContent = 'Parolalar aynı değil.'; return; }
        btn.disabled = true;
        btn.textContent = 'Güncelleniyor…';
        try {
          var token = state.session.access_token;
          await authFetch('/auth/v1/user', { method: 'PUT', headers: { Authorization: 'Bearer ' + token }, body: JSON.stringify({ password: pwd }) });
          await api('/rest/v1/user_security?on_conflict=profile_id', {
            method: 'POST',
            headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
            body: JSON.stringify({ profile_id: state.session.user_id, password_set: true, updated_at: new Date().toISOString() })
          });
          try { await authFetch('/auth/v1/logout?scope=others', { method: 'POST', headers: { Authorization: 'Bearer ' + token } }); } catch (e2) {}
          try { await authFetch('/auth/v1/logout?scope=local', { method: 'POST', headers: { Authorization: 'Bearer ' + token } }); } catch (e3) {}
          clearSession(); clearRecoveryQuery();
          state.authMessage = 'Parolan güncellendi. Yeni parolanla giriş yapabilirsin.';
          renderAuth();
        } catch (ex) {
          btn.disabled = false;
          btn.textContent = 'Parolamı güncelle';
          err.hidden = false;
          err.textContent = ex.message || 'Parola güncellenemedi.';
        }
      };
      setTimeout(function () { var i = document.getElementById('reset-new'); if (i) i.focus(); }, 40);
    }

    async function boot() {
      try {
        captureInviteToken();
        captureReferral();
        state.session = consumeHashSession() || loadStoredSession();
        var oauthStoredError = '';
        try { oauthStoredError = sessionStorage.getItem('mh.oauth.error') || ''; sessionStorage.removeItem('mh.oauth.error'); } catch (e) {}
        if (oauthStoredError) {
          if (!state.session) renderAuth('Google ile giriş tamamlanamadı: ' + oauthStoredError);
          else renderAuth(oauthStoredError);
          return;
        }
        if (state.session && sessionExpired(state.session)) {
          var ok = await refreshSession();
          if (!ok) state.session = null;
        }
        if (!state.session) {
          try { localStorage.removeItem('mh.reset.pending.v1'); } catch (e) {}
          if (state.pendingInviteToken) await prepareInviteInfo();
          if (authRequested()) renderAuth(); else renderLanding();
          logTrafficEvent(authRequested() ? 'auth_view' : 'landing_view');
          return;
        }
        var resetRequested = false;
        try { resetRequested = localStorage.getItem('mh.reset.pending.v1') === '1'; localStorage.removeItem('mh.reset.pending.v1'); } catch (e) {}
        if (!resetRequested && new URLSearchParams(location.search).get('sifre') === 'sifirla') resetRequested = true;
        history.replaceState(history.state, '', location.pathname);
        await loadUser();
        if (resetRequested) { renderPasswordReset(); return; }
        if (!(await ensureDeviceGate())) return;
        if (!(await ensureMfaGate())) return;
        await loadProfile();
        var initialWriteAccess = await loadWriteAccess();
        if (initialWriteAccess && (initialWriteAccess.reason === 'session_expired' || initialWriteAccess.reason === 'no_session')) {
          clearSession();
          renderAuth(initialWriteAccess.reason === 'session_expired' ? '30 günlük güvenli oturum süren doldu. Lütfen yeniden giriş yap.' : 'Oturumun sona erdi. Lütfen yeniden giriş yap.');
          return;
        }
        if (isAccountFrozen()) { renderFrozenAccount(); return; }
        await loadBlockedUsers();
        logTrafficEvent('app_open');
        if (!state.profile.age_confirmed_at) { renderAgeGate(); return; }
        if (needsConsent()) { renderConsent(); return; }
        if (!state.profile.display_name_set) { renderDisplayName(); return; }
        if (!state.profile.active_hood_id) { await openOnboarding(); return; }
        await claimPendingReferral();
        var joinedInvite = await processPendingGroupInvite();
        if (joinedInvite) {
          await loadGroups();
          state.view = 'groups';
          await refreshUnreadNotifications();
          renderApp();
          startUnreadPolling();
          toast(joinedInvite.approval_required ? 'Katılım isteğin gönderildi. Grup yöneticisinin onayı bekleniyor.' : (joinedInvite.group_name || 'Gruba') + ' katıldın.');
          return;
        }
        state.view = 'feed';
        var feedErr = null;
        var feedP = loadFeed().catch(function (fe) { feedErr = fe; });
        refreshUnreadNotifications();
        var restored = false;
        try { restored = !!(window.MHRoute && (await window.MHRoute.restore())); } catch (re) { restored = false; }
        if (!restored) { await feedP; if (feedErr) throw feedErr; renderApp(); }
        startUnreadPolling();
      } catch (e) {
        clearSession();
        renderAuth(String(e.message || e));
      } finally {
        document.getElementById('loading')?.remove();
      }
    }

    // ------------------------------------------------------------------
    // tanıtım / landing
    // ------------------------------------------------------------------
    function authRequested() {
      return new URLSearchParams(location.search).get('giris') === '1';
    }
    function showAuth(error) {
      history.pushState(null, '', location.pathname + '?giris=1');
      renderAuth(error);
    }
    function showLanding() {
      history.pushState(null, '', location.pathname);
      renderLanding();
    }

    var landingPopupTimer = null;
    var landingPopupIndex = 0;
    var LANDING_POPUPS = [
      { emoji: '🔑', tag: 'Mahalle duvarı', q: 'Anahtarlarınızı mı kaybettiniz?', a: 'Belki de mahallenizdeki sakinlerden biri bulmuş ve mahalle duvarında paylaşmıştır.', accent: '#B58B5A' },
      { emoji: '🗞️', tag: 'Yerel gündem', q: 'Türkiye ve Dünya gündeminden sıkıldınız mı?', a: 'Yereldeki gündemi takip edin. Çevrenizden bir haber, mahallenizde oturmayın.', accent: '#16694C' },
      { emoji: '🐈', tag: 'Kayıp dost', q: 'Kediniz evden mi kaçtı?', a: 'Belki de bir komşunuzu ziyarete gitmiştir.', accent: '#8A5A2B' },
      { emoji: '🌙', tag: 'Mahalle gündemi', q: 'Dün gece evinizin sokağında bir olay mı oldu?', a: 'Ama ne olduğunu bilemiyorsunuz değil mi? Mahalle duvarında sakinler konuşuyorlar ama.', accent: '#5D4E86' },
      { emoji: '✂️', tag: 'Yerel esnaf', q: 'Mahallenizde terzi varmış ama senin haberin mi yoktu?', a: 'Artık haberin var.', accent: '#A33A2A' },
      { emoji: '🎪', tag: 'Etkinlikler', q: 'Ya da çevrenizdeki etkinliklerden haberiniz mi yok?', a: 'Belki de çok yakınınızda insanlar etkinliklerde buluşuyor ve iletişimlerini kaybetmiyor. Siz de katılın.', accent: '#B58B5A' },
      { emoji: '💃', tag: 'Dans gösterisi', q: 'Belki de bir dans gösterisini mahallenin meydanında sergilemek istiyorsunuz?', a: 'Kime haber vereceksiniz? Tabii ki mahallenin duvarında etkinlik paylaşacaksınız.', accent: '#8A5A2B' },
      { emoji: '🤝', tag: 'Dayanışma', q: 'Mahallenizde ne var?', a: 'Burada siyaset yok! Kırgınlık yok! Dayanışma ve yardımlaşma var!', accent: '#16694C' }
    ];

    function stopLandingPopups() {
      if (landingPopupTimer) { clearInterval(landingPopupTimer); landingPopupTimer = null; }
      var host = document.getElementById('landing-live-popups');
      if (host) host.innerHTML = '';
    }

    var landingPopupOrder = [];
    var landingBubbleBands = [0, 1];

    function nextLandingPopup() {
      if (!landingPopupOrder.length) {
        landingPopupOrder = LANDING_POPUPS.map(function (_, i) { return i; });
        for (var i = landingPopupOrder.length - 1; i > 0; i--) {
          var j = Math.floor(Math.random() * (i + 1));
          var tmp = landingPopupOrder[i];
          landingPopupOrder[i] = landingPopupOrder[j];
          landingPopupOrder[j] = tmp;
        }
      }
      return LANDING_POPUPS[landingPopupOrder.pop()];
    }

    function spawnLandingBubble() {
      var host = document.getElementById('landing-live-popups');
      if (!host) { stopLandingPopups(); return; }
      var p = nextLandingPopup();
      var existing = [].slice.call(host.querySelectorAll('.landing-bubble'));
      if (window.innerWidth < 700) {
        existing.forEach(function (b) { b.remove(); });
        existing = [];
      }
      var usedBands = existing.map(function (b) { return Number(b.dataset.band); });
      var availableBands = landingBubbleBands.filter(function (b) { return usedBands.indexOf(b) < 0; });
      var band = availableBands.length ? availableBands[Math.floor(Math.random() * availableBands.length)] : landingBubbleBands[Math.floor(Math.random() * landingBubbleBands.length)];
      existing.forEach(function (b) { if (Number(b.dataset.band) === band) b.remove(); });

      var side = Math.random() < 0.5 ? 'left' : 'right';
      var top = band === 0 ? (9 + Math.random() * 12) : (58 + Math.random() * 12);
      var offset = 0.8 + Math.random() * 4;
      var bubble = document.createElement('div');
      bubble.className = 'landing-bubble ' + side;
      bubble.dataset.band = String(band);
      bubble.style.setProperty('--bubble-accent', p.accent);
      bubble.style.top = top + 'vh';
      bubble.style[side] = offset + 'vw';
      bubble.style.setProperty('--bubble-rot', ((Math.random() * 3) - 1.5) + 'deg');
      bubble.innerHTML = '<span class="landing-bubble-label"><i></i>Mahallemiz · ' + esc(p.tag) + '</span><span class="landing-bubble-body"><span class="landing-bubble-emoji">' + p.emoji + '</span><span class="landing-bubble-copy">' +
        '<span class="landing-bubble-q"><span class="qa-mark">?</span><span class="qa-copy"><span class="qa-label">Soru</span>' + esc(p.q) + '</span></span>' +
        '<span class="landing-bubble-a"><span class="qa-mark">↳</span><span class="qa-copy"><span class="qa-label">Cevap</span>' + esc(p.a) + '</span></span></span></span>';
      host.appendChild(bubble);
      bubble.classList.add('show');
      setTimeout(function () {
        bubble.classList.remove('show');
        setTimeout(function () { bubble.remove(); }, 650);
      }, 5200);
    }

    function renderLandingSlogans() {
      return '<section class="prod-landing-sec prod-landing-slogans" id="mahalle-duvari">' +
        '<div class="prod-sec-head"><span class="prod-kicker">Mahalle duvarı</span><h2>Mahallemizde neler var?</h2><p>Gündelik mahalle hayatının soruları ve Mahallemiz’deki karşılıkları.</p></div>' +
        '<div class="prod-slogan-grid">' + LANDING_POPUPS.map(function (p) {
          return '<article class="prod-slogan-card" style="--slogan-accent:' + esc(p.accent) + '">' +
            '<div class="prod-slogan-top"><span class="prod-slogan-emoji">' + p.emoji + '</span><span class="prod-slogan-tag">' + esc(p.tag) + '</span></div>' +
            '<h3 class="prod-slogan-q">' + esc(p.q) + '</h3><p class="prod-slogan-a">' + esc(p.a) + '</p></article>';
        }).join('') + '</div></section>';
    }

    function startLandingPopups() {
      stopLandingPopups();
      var host = document.getElementById('landing-live-popups');
      if (!host) return;
      landingPopupOrder = [];
      setTimeout(spawnLandingBubble, 400);
      landingPopupTimer = setInterval(spawnLandingBubble, 3000);
    }

    async function submitNewsletter(e) {
      if (e) e.preventDefault();
      var email = document.getElementById('newsletter-email');
      var consent = document.getElementById('newsletter-consent');
      var status = document.getElementById('newsletter-status');
      var button = e && e.target ? e.target.querySelector('button[type="submit"]') : null;
      if (!email || !consent) return;
      function setNewsletterStatus(message, type) {
        if (!status) return;
        status.textContent = message;
        status.className = 'prod-newsletter-status' + (type ? ' is-' + type : '');
        if (type === 'error' && message) toast(message);
      }
      if (!email.value.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.value.trim())) {
        setNewsletterStatus('Geçerli bir e-posta adresi gir.', 'error');
        email.focus();
        return;
      }
      if (!consent.checked) {
        setNewsletterStatus('Devam etmek için KVKK onayını işaretle.', 'error');
        consent.focus();
        return;
      }
      setNewsletterStatus('Gönderiliyor…', 'pending');
      if (button) button.disabled = true;
      try {
        var res = await fetch('/api/newsletter/subscribe', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: email.value.trim(), consent: true }) });
        var data = await res.json().catch(function () { return {}; });
        if (!res.ok || !data.ok) throw new Error(data.error || 'Abonelik başlatılamadı.');
        setNewsletterStatus(data.status === 'already' ? 'Bu e-posta zaten onaylı bülten abonesi.' : 'Onay bağlantısı e-posta adresine gönderildi. Gelen kutunu kontrol et.', 'ok');
        toast(data.status === 'already' ? 'Bu e-posta zaten bülten abonesi.' : 'Onay bağlantısı gönderildi.');
        if (data.status !== 'already' && e && e.target) e.target.reset();
      } catch (err) {
        setNewsletterStatus(err.message || 'Bir hata oluştu; lütfen tekrar dene.', 'error');
      } finally {
        if (button) button.disabled = false;
      }
    }

    function shareLanding(platform) {
      var url = 'https://mahallemiz.net/';
      var text = 'Mahallemiz — mahallenin komşuluk ağı. Mahallene katıl, komşularınla tanış:';
      var target = '';
      if (platform === 'whatsapp') target = 'https://wa.me/?text=' + encodeURIComponent(text + ' ' + url);
      else if (platform === 'x') target = 'https://twitter.com/intent/tweet?text=' + encodeURIComponent(text) + '&url=' + encodeURIComponent(url);
      else if (platform === 'facebook') target = 'https://www.facebook.com/sharer/sharer.php?u=' + encodeURIComponent(url);
      else if (platform === 'linkedin') target = 'https://www.linkedin.com/sharing/share-offsite/?url=' + encodeURIComponent(url);
      if (target) { window.open(target, '_blank', 'noopener,noreferrer'); return; }
      var status = document.getElementById('share-status');
      var copyTimer = null;
      if (status) status.textContent = 'Bağlantı kopyalanıyor…';
      function done() { if (copyTimer) clearTimeout(copyTimer); if (status) { status.textContent = 'Bağlantı kopyalandı. Komşunla paylaşabilirsin.'; setTimeout(function () { status.textContent = ''; }, 4000); } }
      function fallbackCopy() { if (copyTimer) clearTimeout(copyTimer);
        var input = document.createElement('textarea');
        input.value = url;
        input.setAttribute('readonly', '');
        input.style.position = 'fixed'; input.style.opacity = '0';
        document.body.appendChild(input);
        input.select();
        var ok = false;
        try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
        input.remove();
        if (ok) done();
        else if (status) { status.textContent = 'Bağlantı: ' + url; }
      }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        copyTimer = setTimeout(fallbackCopy, 1200);
        navigator.clipboard.writeText(url).then(done).catch(fallbackCopy);
      } else { fallbackCopy(); }
    }

    function landingSocialHtml() {
      return '<div class="prod-landing-social"><span class="prod-landing-social-label">Bizi takip et</span>' +
        '<a href="https://x.com/mahallemiznet" target="_blank" rel="me noopener" aria-label="Mahallemiz X hesabı"><span class="prod-landing-social-ic x">' + icon('x', 14) + '</span>X</a>' +
        '<a href="https://www.instagram.com/mahallemiz_net/" target="_blank" rel="me noopener" aria-label="Mahallemiz Instagram hesabı"><span class="prod-landing-social-ic instagram">' + icon('instagram', 14) + '</span>Instagram</a>' +
        '<a href="https://www.facebook.com/mahallemiznet/" target="_blank" rel="me noopener" aria-label="Mahallemiz Facebook sayfası"><span class="prod-landing-social-ic facebook">' + icon('facebook', 14) + '</span>Facebook</a>' +
        '<a href="https://www.tiktok.com/@mahallemiz.net" target="_blank" rel="me noopener" aria-label="Mahallemiz TikTok hesabı"><span class="prod-landing-social-ic tiktok">' + icon('tiktok', 14) + '</span>TikTok</a>' +
        '<a href="https://www.youtube.com/@mahallemiznet" target="_blank" rel="me noopener" aria-label="Mahallemiz YouTube kanalı"><span class="prod-landing-social-ic youtube">' + icon('youtube', 14) + '</span>YouTube</a></div>';
    }

    function renderLanding() {
    APP.innerHTML =
      '<div class="prod-landing">' +
      '<header class="prod-landing-top"><a class="prod-brand" href="./">' + (window.MHBrand ? window.MHBrand.logoImg(22) : '<img class="prod-brand-logo" src="/brand/logo-mark.svg" width="22" height="22" alt="">') + ' Mahallemiz</a>' +
        '<div class="prod-row">' + (window.MHTheme ? window.MHTheme.html() : '') + '<button class="prod-btn ghost sm" id="landing-login">Giriş yap</button>' +
        '<button class="prod-btn sm" id="landing-cta-top">Ücretsiz katıl</button></div></header>' +
      inviteBanner() +

      '<section class="prod-hero">' +
        '<div class="prod-hero-l">' +
          '<span class="prod-kicker">Mahallenin ücretsiz komşuluk ağı</span>' +
          '<h1>Mahalle,<br><em>yeniden komşuluk.</em></h1>' +
          '<p class="prod-hero-motto">Mahallen, artık cebinde.</p>' +
          '<p class="prod-hero-lead">Komşularını bul, mahalle gündemini takip et, gerçek yerel işletmeleri keşfet. ' +
          'Telefon, adres, konum veya fotoğraf istemiyoruz; sadece e-posta ve mahalle.</p>' +
          '<div class="prod-hero-actions"><button class="prod-btn lg" id="landing-cta">Ücretsiz katıl ' + icon('arrow', 15) + '</button>' +
          '<a class="prod-btn ghost lg" href="#nasil">Nasıl çalışır?</a><button class="prod-btn ghost lg" type="button" data-pwa-install="1">' + icon('download', 15) + ' Uygulamayı yükle</button></div>' +
          '<div class="prod-account-quick"><span>Hesap aç:</span>' +
            '<button class="prod-btn ghost sm" data-account="business">İşletme</button>' +
            '<button class="prod-btn ghost sm" data-account="belediye">Belediye</button>' +
            '<button class="prod-btn ghost sm" data-account="muhtar">Muhtar</button></div>' +
          '<div class="prod-stats"><div><b>81</b><span>il</span></div><div><b>1.010</b><span>ilçe</span></div>' +
          '<div><b>32.000</b><span>mahalle</span></div><div><b>%100</b><span>ücretsiz</span></div></div>' +
          '<div class="prod-real-counter" id="landing-real-counter"><span class="prod-real-dot"></span> Gerçek mahalle verisi yükleniyor…</div>' +
          '<div class="prod-hero-note">' + icon('check', 13) + ' Sadece e-posta + mahalle · reklamsız · takip yok</div>' +
          landingSocialHtml() +
          '<a class="prod-directory-link" href="./mahalleler">Türkiye’nin mahalle rehberini keşfet ' + icon('arrow', 12) + '</a>' +
        '</div>' +
        '<div class="prod-hero-r">' +
          '<div class="prod-preview">' +
            '<div class="prod-preview-top"><b>Mahalle akışı</b><span>gerçek mahalle</span></div>' +
            '<div class="prod-preview-post"><article class="prod-post">' +
              '<div class="prod-post-h"><span class="prod-avatar">MH</span><div class="prod-post-b"><b>Mahallemiz</b><small>az önce · duyuru</small></div></div>' +
              '<div class="prod-post-body">Mahalle gündemi, komşuluk ve yerel işletmeler tek yerde. Mahallene katıl, komşularınla buluş.</div>' +
              '<div class="prod-post-actions"><span>' + icon('message', 13) + ' Yorumlar</span><span>' + icon('flag', 13) + ' Şikâyet</span></div>' +
            '</article></div>' +
            '<div class="prod-preview-rail">' +
              '<div class="prod-preview-tile"><b>Mahalle akışı</b><small>yalnızca kendi mahallen</small></div>' +
              '<div class="prod-preview-tile"><b>Gerçek işletmeler</b><small>vergi levhasıyla doğrulanır</small></div>' +
              '<div class="prod-preview-tile"><b>KVKK önce</b><small>telefon, adres, konum yok</small></div>' +
              '<div class="prod-preview-tile"><b>Ücretsiz</b><small>reklam ve komisyon yok</small></div>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</section>' +

      '<span id="hesap" aria-hidden="true"></span><section class="prod-account-band" id="hesap-ac">' +
        '<div class="prod-sec-head"><span class="prod-kicker">Hesap türü</span><h2>Hangi hesabı açacaksın?</h2>' +
        '<p>Hepsi tek bir sakin hesabıyla başlar. Önce sakin girişi yaparsın; ardından seçtiğin hesabın başvuru formu açılır.</p></div>' +
        '<div class="prod-account-grid">' +
          '<article class="prod-account-card"><span class="prod-account-ic">' + icon('store', 20) + '</span><h3>İşletme hesabı</h3>' +
          '<p>Mahallendeki gerçek esnaf için. Sakin hesabı + vergi levhası + platform incelemesi.</p>' +
          '<button class="prod-btn" data-account="business">İşletme hesabı aç</button></article>' +
          '<article class="prod-account-card"><span class="prod-account-ic">' + icon('bank', 20) + '</span><h3>Belediye hesabı</h3>' +
          '<p>İlçe belediyesi için resmî kanal. Resmî belediye e-posta alan adıyla otomatik onay.</p>' +
          '<button class="prod-btn" data-account="belediye">Belediye hesabı aç</button></article>' +
          '<article class="prod-account-card"><span class="prod-account-ic">' + icon('flag', 20) + '</span><h3>Muhtar hesabı</h3>' +
          '<p>Mahalle muhtarlığı için resmî kanal. Sakin hesabı + yetki belgesi + platform incelemesi.</p>' +
          '<button class="prod-btn" data-account="muhtar">Muhtar hesabı aç</button></article>' +
        '</div>' +
      '</section>' +

      '<section class="prod-landing-sec" id="nasil">' +
        '<div class="prod-sec-head"><span class="prod-kicker">Neden Mahallemiz?</span><h2>Mahalle, yeniden komşuluk.</h2>' +
        '<p>Büyük şehirde kaybolmadan; aynı mahallenin insanlarıyla gerçek bir dijital komşuluk.</p></div>' +
        '<div class="prod-feature-grid">' +
          '<article class="prod-feature"><span class="prod-feature-ic">' + icon('home', 20) + '</span><h3>Yalnızca kendi mahallen</h3>' +
          '<p>Kendi mahallenin gönderilerini ve yorumlarını gör. Mahalle gündemi dağınık gruplarda değil, tek yerde.</p></article>' +
          '<article class="prod-feature"><span class="prod-feature-ic">' + icon('store', 20) + '</span><h3>Gerçek işletmeler</h3>' +
          '<p>İşletme açmak için önce sakin hesabı; ardından vergi levhası ve platform incelemesi. Doğrulanmış işletmeler yayında.</p></article>' +
          '<article class="prod-feature"><span class="prod-feature-ic">' + icon('lock', 20) + '</span><h3>Gizlilik önce gelir</h3>' +
          '<p>Telefon, adres, konum ve fotoğraf istemiyoruz. Profil fotoğrafı bilinçli olarak yok; yalnızca e-posta, görünen ad ve mahalle.</p></article>' +
          '<article class="prod-feature"><span class="prod-feature-ic">' + icon('pin', 20) + '</span><h3>32.000 mahalle</h3>' +
          '<p>81 il, 1.010 ilçe, 32.000 mahalle. Hangi mahallede yaşıyorsan oradan başla; üyelik ve tüm modüller ücretsiz.</p></article>' +
          '<article class="prod-feature"><span class="prod-feature-ic">' + icon('check', 20) + '</span><h3>KVKK ve rıza</h3>' +
          '<p>Girişte KVKK aydınlatma metni ve kullanım koşulları onayı zorunlu. Onayın hesabına tarih ve sürümüyle kaydedilir.</p></article>' +
          '<article class="prod-feature"><span class="prod-feature-ic">' + icon('shield', 20) + '</span><h3>Ücretsiz, reklamsız</h3>' +
          '<p>Kullanıcı, işletme ve kurum hesapları ücretsiz. Reklam, komisyon, puan ve yıldız yok; komşuluk güveni önce gelir.</p></article>' +
        '</div>' +
      '</section>' +

      renderLandingSlogans() +
      '<section class="prod-landing-sec prod-how">' +
        '<div class="prod-sec-head"><span class="prod-kicker">Üç adım</span><h2>Nasıl katılırım?</h2></div>' +
        '<div class="prod-step-grid">' +
          '<div class="prod-step"><b>01</b><h3>E-postanla doğrula</h3><p>E-posta adresini yaz; tek kullanımlık giriş bağlantısı gönderelim. Şifre yok.</p></div>' +
          '<div class="prod-step"><b>02</b><h3>Mahalleni seç</h3><p>Türkiye’deki il, ilçe ve mahalle listesinden kendi mahalleni seç.</p></div>' +
          '<div class="prod-step"><b>03</b><h3>Komşularınla buluş</h3><p>Mahalle akışına katıl; gönderi paylaş, yorum yap, mahalle gündemini takip et.</p></div>' +
        '</div>' +
      '</section>' +

      '<section class="prod-privacy-band"><div><span class="prod-kicker">Gizlilik önce gelir</span><h2>Seni tanımlayan veri değil, komşuluğun.</h2>' +
        '<p>Telefon numarası, açık adres, konum, doğum tarihi ve profil fotoğrafı istemiyoruz. Yalnızca e-posta, görünen ad ve mahalle bilgisiyle çalışıyoruz.</p></div>' +
        '<div class="prod-privacy-list"><span>✓ Telefon yok</span><span>✓ Adres yok</span><span>✓ Konum yok</span><span>✓ Fotoğraf yok</span></div></section>' +

      '<section class="prod-faq" id="sss"><div class="prod-faq-head"><span class="prod-kicker">Merak edilenler</span><h2>Mahallemiz hakkında sık sorulan sorular</h2><p>Komşuluk, gizlilik, gruplar ve yerel işletmeler hakkında kısa cevaplar.</p></div><div class="prod-faq-list">' +
      '<details><summary>Mahallemiz nedir?</summary><p>Mahallemiz, aynı mahallede yaşayan komşuların birbirini bulduğu, yerel gündemi takip ettiği ve dayanıştığı ücretsiz komşuluk ağıdır.</p></details>' +
      '<details><summary>Mahallemiz ücretsiz mi?</summary><p>Evet. Sakinler, işletmeler ve kurumlar için temel özellikler ücretsizdir; reklam, komisyon ve üyelik ücreti yoktur.</p></details>' +
      '<details><summary>Hangi bilgiler isteniyor?</summary><p>Yalnızca e-posta, görünen ad ve mahalle bilgisi istenir. Telefon numarası, açık adres, konum veya profil fotoğrafı zorunlu değildir.</p></details>' +
      '<details><summary>Site yönetimi ve veli grupları neler yapabilir?</summary><p>Site yönetimi aidat, bina/daire, arıza talebi, duyuru ve toplantıları yönetebilir; veli grupları öğretmen-veli görüşmesi, yoklama, izin formları, duyuru ve ödev takibi yapabilir.</p></details>' +
      '<details><summary>Yerel işletmeler nasıl katılır?</summary><p>İşletme sahipleri sakin hesabıyla başvurup vergi levhasını yükleyebilir; onay sonrası işletme profili ve mahallemiz.net alt alanında web sitesi oluşturabilir.</p></details>' +
      '</div></section>' +
      '<section class="prod-final-cta"><h2>Mahallenin komşuluk ağına katıl.</h2>' +
        '<p>Ücretsiz. Reklamsız. Mahallene ait.</p><button class="prod-btn lg" id="landing-cta-bottom">Ücretsiz katıl ' + icon('arrow', 15) + '</button></section>' +
      '<section class="prod-share"><div class="prod-share-copy"><span class="prod-kicker">Mahallemizi büyüt</span><h2>Bir komşunu davet et.</h2><p>Mahalleni WhatsApp’ta, X’te veya kopyaladığın bağlantıyla paylaş; komşuluk ağı mahallede büyüsün.</p><span id="share-status" class="prod-share-status" role="status"></span></div><div class="prod-share-actions">' +
      '<button type="button" class="prod-share-btn wa" data-share="whatsapp">WhatsApp’ta paylaş</button>' +
      '<button type="button" class="prod-share-btn" data-share="x">X’te paylaş</button>' +
      '<button type="button" class="prod-share-btn" data-share="facebook">Facebook’ta paylaş</button>' +
      '<button type="button" class="prod-share-btn" data-share="linkedin">LinkedIn’de paylaş</button>' +
      '<button type="button" class="prod-share-btn ghost" data-share="copy">Bağlantıyı kopyala</button></div></section>' +

      '<section class="prod-newsletter" id="bulten"><div class="prod-newsletter-copy"><span class="prod-kicker">Mahallemiz bülteni</span><h2>Mahalledeki yenilikler e-postanda.</h2><p>Yeni özellikler, yerel rehber ve tanıtım haberleri için abone ol. Yalnızca onay verdiğin adrese göndeririz.</p></div>' +
      '<form id="newsletter-form" class="prod-newsletter-form" novalidate><label>E-posta adresin<input id="newsletter-email" type="email" autocomplete="email" placeholder="ornek@eposta.com" required></label><label class="prod-newsletter-consent"><input id="newsletter-consent" type="checkbox" required> <span><a href="legal#kvkk" target="_blank" rel="noopener">KVKK aydınlatma metnini</a> okudum; tanıtım e-postası almak istiyorum.</span></label><span id="newsletter-status" class="prod-newsletter-status" role="status" aria-live="polite"></span><button class="prod-btn" type="submit">Bültene abone ol</button></form></section>' +
      '<footer class="prod-landing-footer"><a class="prod-brand" href="./">' + (window.MHBrand ? window.MHBrand.logoImg(18) : '<img class="prod-brand-logo" src="/brand/logo-mark.svg" width="18" height="18" alt="">') + ' Mahallemiz</a>' +
        '<div class="prod-row"><a href="https://x.com/mahallemiznet" target="_blank" rel="me noopener">X</a><a href="https://www.instagram.com/mahallemiz_net/" target="_blank" rel="me noopener">Instagram</a><a href="https://www.facebook.com/mahallemiznet/" target="_blank" rel="me noopener">Facebook</a><a href="https://www.tiktok.com/@mahallemiz.net" target="_blank" rel="me noopener">TikTok</a><a href="https://www.youtube.com/@mahallemiznet" target="_blank" rel="me noopener">YouTube</a><a href="kurumsal">Kurumsal</a><a href="hakkinda">Hakkımızda</a><a href="destek">Destek</a><a href="iletisim">İletişim</a><a href="guvenlik">Güvenlik</a><a href="durum">Durum</a><a href="belediyeler">Belediyeler</a><a href="mahalleler">Mahalle rehberi</a><a href="#bulten">Bülten</a><a href="basin">Basın</a><a href="#sss">SSS</a><a href="legal#kvkk">KVKK</a><a href="legal#gizlilik">Gizlilik</a><a href="legal#kullanim">Kullanım koşulları</a></div>' +
        '<span>© 2026 Mahallemiz · Tüm hesaplar ve modüller ücretsiz</span></footer>' +
      '<div id="landing-live-popups" class="landing-bubble-layer" aria-hidden="true"></div>' +
      '</div>';

    ['landing-login'].forEach(function (id) {
      var el = document.getElementById(id);
      if (el) el.onclick = function () { showAuth(); };
    });
    ['landing-cta', 'landing-cta-top', 'landing-cta-bottom'].forEach(function (id) {
      var el = document.getElementById(id);
      if (el) el.onclick = function () { showAuth(); };
    });
    document.querySelectorAll('[data-account]').forEach(function (b) {
      b.onclick = function () { startAccount(b.dataset.account); };
    });
    document.querySelectorAll('[data-share]').forEach(function (b) {
      b.onclick = function () { shareLanding(b.dataset.share); };
    });
    var newsletterForm = document.getElementById('newsletter-form');
    if (newsletterForm) newsletterForm.onsubmit = submitNewsletter;
    document.querySelectorAll('a[href="#bulten"]').forEach(function (link) {
      link.onclick = function (e) {
        e.preventDefault();
        var section = document.getElementById('bulten');
        if (!section) return;
        section.scrollIntoView({ behavior: 'smooth', block: 'center' });
        history.replaceState(null, '', '#bulten');
        setTimeout(function () { var input = document.getElementById('newsletter-email'); if (input) input.focus({ preventScroll: true }); }, 420);
      };
    });
    startLandingPopups();
    if (location.hash && location.hash.length > 1) {
      setTimeout(function () {
        var id = decodeURIComponent(location.hash.slice(1));
        var target = document.getElementById(id);
        if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 80);
    }
  }

    // ------------------------------------------------------------------
    // Google Identity Services
    // ------------------------------------------------------------------
    var googleScriptPromise = null;
    function loadGoogleScript() {
      if (window.google && window.google.accounts && window.google.accounts.id) return Promise.resolve();
      if (googleScriptPromise) return googleScriptPromise;
      googleScriptPromise = new Promise(function (resolve, reject) {
        var s = document.createElement('script');
        s.src = 'https://accounts.google.com/gsi/client';
        s.async = true;
        s.defer = true;
        s.onload = resolve;
        s.onerror = reject;
        document.head.appendChild(s);
      });
      return googleScriptPromise;
    }
    async function acceptTerms() {
      await api('/rest/v1/rpc/accept_terms', {
        method: 'POST',
        body: JSON.stringify({ p_version: CFG.consentVersion || '2026-12-02' })
      });
      await loadProfile();
    }

    var passkeyLibPromise = null;
    var passkeyLoginClient = null;
    var passkeyLoginReady = false;
    var passkeyAuthOptions = null;
    var passkeyAuthLoading = false;
    var passkeyRegOptions = null;
    var passkeyRegLoading = false;
    var passkeyRegPromise = null;
    var passkeyAuthPromise = null;
    function passkeySupported() {
      return !!(window.PublicKeyCredential && navigator.credentials);
    }
    function loadPasskeyLibrary() {
      if (window.supabase && window.supabase.createClient) return Promise.resolve();
      if (passkeyLibPromise) return passkeyLibPromise;
      passkeyLibPromise = new Promise(function (resolve, reject) {
        var script = document.createElement('script');
        script.src = '/vendor/supabase-passkeys.js?v=1';
        script.async = true;
        script.onload = function () { resolve(); };
        script.onerror = function () { passkeyLibPromise = null; reject(new Error('Passkey modülü yüklenemedi.')); };
        document.head.appendChild(script);
      });
      return passkeyLibPromise;
    }

    function passkeyB64urlToBytes(value) {
      var str = String(value || '').replace(/-/g, '+').replace(/_/g, '/');
      while (str.length % 4) str += '=';
      var bin = atob(str);
      var bytes = new Uint8Array(bin.length);
      for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      return bytes;
    }
    function passkeyBytesToB64url(buffer) {
      var bytes = new Uint8Array(buffer || new ArrayBuffer(0));
      var bin = '';
      for (var i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
      return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    }
    function passkeyCreationOptions(options) {
      if (window.PublicKeyCredential && typeof PublicKeyCredential.parseCreationOptionsFromJSON === 'function') {
        return PublicKeyCredential.parseCreationOptionsFromJSON(options);
      }
      var out = Object.assign({}, options);
      out.challenge = passkeyB64urlToBytes(options.challenge);
      out.user = Object.assign({}, options.user, { id: passkeyB64urlToBytes(options.user.id) });
      out.excludeCredentials = (options.excludeCredentials || []).map(function (c) {
        return Object.assign({}, c, { id: passkeyB64urlToBytes(c.id), type: c.type || 'public-key' });
      });
      return out;
    }
    function passkeyRequestOptions(options) {
      if (window.PublicKeyCredential && typeof PublicKeyCredential.parseRequestOptionsFromJSON === 'function') {
        return PublicKeyCredential.parseRequestOptionsFromJSON(options);
      }
      var out = Object.assign({}, options);
      out.challenge = passkeyB64urlToBytes(options.challenge);
      if (options.allowCredentials && options.allowCredentials.length) {
        out.allowCredentials = options.allowCredentials.map(function (c) {
          return Object.assign({}, c, { id: passkeyB64urlToBytes(c.id), type: c.type || 'public-key' });
        });
      }
      return out;
    }
    function passkeyCredentialJson(credential) {
      if (credential && typeof credential.toJSON === 'function') return credential.toJSON();
      if (!credential) return null;
      var r = credential.response || {};
      var json = { id: credential.id, rawId: passkeyBytesToB64url(credential.rawId), type: credential.type || 'public-key', clientExtensionResults: credential.getClientExtensionResults ? credential.getClientExtensionResults() : {}, response: {} };
      ['clientDataJSON','attestationObject','authenticatorData','signature','userHandle'].forEach(function (k) {
        if (r[k]) json.response[k] = passkeyBytesToB64url(r[k]);
      });
      if (credential.authenticatorAttachment) json.authenticatorAttachment = credential.authenticatorAttachment;
      return json;
    }
    async function preparePasskeyAuthOptions() {
      if (!passkeyLoginClient || passkeyAuthOptions) return;
      if (passkeyAuthPromise) return passkeyAuthPromise;
      passkeyAuthPromise = (async function () {
        passkeyAuthLoading = true;
        try {
          var res = await passkeyLoginClient.auth.passkey.startAuthentication();
          if (res && !res.error && res.data) passkeyAuthOptions = res.data;
        } catch (e) {} finally { passkeyAuthLoading = false; }
      })();
      try { await passkeyAuthPromise; } finally { passkeyAuthPromise = null; }
    }
    async function preparePasskeyRegistrationOptions(client) {
      if (!client || passkeyRegOptions) return;
      if (passkeyRegPromise) return passkeyRegPromise;
      passkeyRegPromise = (async function () {
        passkeyRegLoading = true;
        try {
          var res = await client.auth.passkey.startRegistration();
          if (res && !res.error && res.data) passkeyRegOptions = res.data;
        } catch (e) {} finally { passkeyRegLoading = false; }
      })();
      try { await passkeyRegPromise; } finally { passkeyRegPromise = null; }
    }
    function newPasskeyClient() {
      return window.supabase.createClient(CFG.supabaseUrl, CFG.supabaseKey, {
        auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false, experimental: { passkey: true } }
      });
    }

    async function createPasskeyClient(withSession) {
      await loadPasskeyLibrary();
      var client = newPasskeyClient();
      if (withSession) {
        if (!state.session || !state.session.refresh_token) throw new Error('Giriş oturumu bulunamadı.');
        var set = await client.auth.setSession({ access_token: state.session.access_token, refresh_token: state.session.refresh_token });
        if (set.error) throw set.error;
      }
      return client;
    }

    function passkeyErrorMessage(error) {
      var msg = String((error && (error.message || error.error_description || error.code)) || error || '');
      if (/not allowed|NotAllowed|abort/i.test(msg)) return 'Passkey bulunamadı veya işlem iptal edildi. Bu cihazda kayıtlı passkey yoksa önce giriş yapıp Profil → Güvenlik → Parmak izi bölümünden eklemelisin.';
      if (/passkey_disabled/i.test(msg)) return 'Passkey girişi henüz etkin değil.';
      if (/webauthn_credential_not_found/i.test(msg)) return 'Bu cihazda kayıtlı bir passkey bulunamadı.';
      if (/challenge.*expired/i.test(msg)) return 'Doğrulama süresi doldu; tekrar dene.';
      if (/aal2|assurance/i.test(msg)) return 'Passkey yönetmek için önce iki adımlı doğrulamayı tamamlamalısın.';
      return msg || 'Passkey işlemi tamamlanamadı.';
    }

    async function completePasskeySession(data) {
      saveSession(normalizeSession(data));
      history.replaceState(null, '', location.pathname);
      await loadUser();
      if (!(await ensureDeviceGate())) return;
      if (!(await ensureMfaGate())) return;
      await loadProfile();
      if (isAccountFrozen()) { renderFrozenAccount(); return; }
      if (!state.profile.age_confirmed_at) { renderAgeGate(); return; }
      if (needsConsent()) { renderConsent(); return; }
      if (!state.profile.display_name_set) { renderDisplayName(); return; }
      await routeAfterProfile();
    }

    async function loginWithPasskey() {
      if (!passkeySupported()) { state.authError = 'Bu tarayıcı passkey girişini desteklemiyor.'; renderAuth(); return; }
      if (!passkeyLoginReady || !passkeyLoginClient) { state.authError = 'Parmak izi hazırlanıyor. Bir saniye sonra tekrar dene.'; renderAuth(); return; }
      var btn = document.getElementById('passkey-login');
      if (btn) { btn.disabled = true; btn.textContent = 'Parmak izi bekleniyor…'; }
      try {
        var session = null;
        if (passkeyAuthOptions) {
          var credential = await navigator.credentials.get({ publicKey: passkeyRequestOptions(passkeyAuthOptions.options) });
          if (!credential) throw new Error('Passkey seçilmedi.');
          var verified = await passkeyLoginClient.auth.passkey.verifyAuthentication({ challengeId: passkeyAuthOptions.challenge_id, credential: passkeyCredentialJson(credential) });
          if (verified.error) throw verified.error;
          session = verified.data && verified.data.session;
          passkeyAuthOptions = null;
        } else {
          var result = await passkeyLoginClient.auth.signInWithPasskey();
          if (result.error) throw result.error;
          session = result.data && result.data.session;
        }
        if (!session) throw new Error('Passkey oturumu alınamadı.');
        await completePasskeySession(session);
      } catch (e) {
        passkeyAuthOptions = null;
        preparePasskeyAuthOptions();
        state.authError = passkeyErrorMessage(e);
        renderAuth();
      }
    }

    function initPasskeyLogin() {
      var wrap = document.getElementById('passkey-login-wrap');
      if (!wrap || !passkeySupported()) return;
      wrap.hidden = false;
      var btn = document.getElementById('passkey-login');
      if (!btn) return;
      if (passkeyLoginReady && passkeyLoginClient) {
        btn.disabled = true; btn.textContent = 'Parmak izi hazırlanıyor…';
        preparePasskeyAuthOptions().then(function () {
          var again = document.getElementById('passkey-login');
          if (again) { again.disabled = false; again.innerHTML = icon('fingerprint', 18) + ' Parmak izi / passkey ile giriş yap'; again.onclick = loginWithPasskey; }
        });
        return;
      }
      btn.disabled = true;
      btn.textContent = 'Parmak izi hazırlanıyor…';
      loadPasskeyLibrary().then(function () {
        passkeyLoginClient = newPasskeyClient();
        passkeyLoginReady = true;
        preparePasskeyAuthOptions().then(function () {
          var again = document.getElementById('passkey-login');
          if (again) {
            again.disabled = false;
            again.innerHTML = icon('fingerprint', 18) + ' Parmak izi / passkey ile giriş yap';
            again.onclick = loginWithPasskey;
          }
        });
      }).catch(function () {
        var again = document.getElementById('passkey-login');
        if (again) { again.disabled = true; again.textContent = 'Parmak izi kullanılamıyor'; }
      });
    }

    async function completeGoogleSession(data) {
      saveSession(normalizeSession(data));
      try { history.replaceState(null, '', location.pathname); } catch (e) {}
      // Google popup yanıtından sonra sayfayı temiz URL ile yenile; boş ekranda kalma.
      window.location.replace(location.pathname + (location.search || ''));
    }
    async function routeAfterProfile() {
      logTrafficEvent('app_open');
      if (needsConsent()) { renderConsent(); return; }
      if (!state.profile.active_hood_id) { await openOnboarding(); return; }
      var pending = getPendingAccount();
      if (pending === 'business') {
        state.view = 'businessApply';
        state.businesses.error = '';
        renderApp();
        return;
      }
      if (pending === 'belediye' || pending === 'muhtar') {
        await openInstitutionApply(pending);
        return;
      }
      var joinedInvite = await processPendingGroupInvite();
      if (joinedInvite) {
        await loadGroups();
        state.view = 'groups';
        renderApp();
        startUnreadPolling();
        toast(joinedInvite.approval_required ? 'Katılım isteğin gönderildi. Grup yöneticisinin onayı bekleniyor.' : (joinedInvite.group_name || 'Gruba') + ' katıldın.');
        return;
      }
      state.view = 'feed';
      state.feed.scope = defaultFeedScope();
      await loadFeed();
      await refreshUnreadNotifications();
      renderApp();
      startUnreadPolling();
    }
    window.mhGoogleCredential = async function (response) {
      try {
        if (!response || !response.credential) throw new Error('Google kimlik bilgisi alınamadı.');
        toast('Google hesabı doğrulanıyor…');
        var data = await authFetch('/auth/v1/token?grant_type=id_token', {
          method: 'POST',
          body: JSON.stringify({ provider: 'google', id_token: response.credential })
        });
        await completeGoogleSession(data);
      } catch (err) {
        state.authError = err.message || 'Google ile giriş yapılamadı.';
        renderAuth(state.authError);
      }
    };
    function startGoogleRedirectAuth() {
      var token = state.pendingInviteToken;
      var redirect = 'https://mahallemiz.net/' + (token ? '?grup=' + encodeURIComponent(token) : '');
      var base = CFG.supabaseUrl.replace(/\/$/, '');
      window.location.href = base + '/auth/v1/authorize?provider=google&flow_type=implicit&redirect_to=' + encodeURIComponent(redirect);
    }

    function showGoogleFallback() {
      var slot = document.getElementById('google-btn');
      if (!slot) return;
      var native = document.getElementById('google-native');
      if (native) native.hidden = true;
      var fallback = document.getElementById('google-fallback-btn');
      if (!fallback) {
        slot.insertAdjacentHTML('beforeend', '<button type="button" class="prod-btn prod-google-fallback" id="google-fallback-btn" style="width:100%"><span style="font-weight:800;color:#fff">G</span> Google ile devam et</button>');
        fallback = document.getElementById('google-fallback-btn');
      }
      fallback.hidden = false;
      fallback.onclick = startGoogleRedirectAuth;
    }

    async function initGoogleButton() {
      var slot = document.getElementById('google-btn');
      if (!slot) return;
      slot.innerHTML = '<div class="prod-google-native" id="google-native"><div class="prod-google-loading">Google hazırlanıyor…</div></div>';
      try {
        await loadGoogleScript();
        if (!(window.google && google.accounts && google.accounts.id)) throw new Error('Google istemcisi yüklenemedi.');
        google.accounts.id.initialize({
          client_id: CFG.googleClientId,
          callback: window.mhGoogleCredential,
          auto_select: false,
          cancel_on_tap_outside: true,
          ux_mode: 'popup'
        });
        var native = document.getElementById('google-native');
        if (!native) return;
        native.innerHTML = '';
        google.accounts.id.renderButton(native, {
          type: 'standard',
          theme: 'outline',
          size: 'large',
          text: 'continue_with',
          shape: 'pill',
          width: Math.min(340, Math.max(260, native.clientWidth || 320)),
          locale: 'tr'
        });
        setTimeout(function () {
          if (!native.querySelector('iframe') && !native.querySelector('[role="button"]')) showGoogleFallback();
        }, 1200);
      } catch (e) {
        showGoogleFallback();
      }
    }

    // ------------------------------------------------------------------
    // auth ekranı
    // ------------------------------------------------------------------
    function renderAgeGate() {
      stopLandingPopups();
      APP.innerHTML = '<div class="prod-auth-wrap">' +
        '<div class="prod-auth-brand"><a class="prod-brand" href="./">' + (window.MHBrand ? window.MHBrand.logoImg(22) : '<img class="prod-brand-logo" src="/brand/logo-mark.svg" width="22" height="22" alt="">') + ' Mahallemiz</a>' +
        '<p class="prod-sub">Mahallenin gerçek komşuluk ağı.</p></div>' +
        '<section class="prod-card">' +
          '<span class="prod-kicker">Yaş doğrulaması</span>' +
          '<h2>18 yaş ve üzeri</h2>' +
          '<p class="prod-sub" style="margin-top:-3px">Mahallemiz yalnızca 18 yaşını doldurmuş kullanıcılar içindir. Devam etmek için aşağıdaki onayı vermen gerekiyor.</p>' +
          '<label class="prod-field" style="flex-direction:row;align-items:flex-start;gap:8px;margin-top:14px"><input type="checkbox" id="age-confirm-check" style="margin-top:3px;accent-color:var(--prod-brand)"><span style="font-size:12px;line-height:1.5">18 yaşını doldurduğumu onaylıyorum. <a href="legal" target="_blank" rel="noopener">Kullanım koşulları</a></span></label>' +
          '<p class="prod-error" id="age-confirm-error" style="display:none;margin-top:10px"></p>' +
          '<button class="prod-btn" id="age-confirm-btn" type="button" style="width:100%;margin-top:12px">Devam et</button>' +
          '<p class="prod-auth-help" style="margin-top:12px">18 yaşından küçük olduğu tespit edilen hesaplar kapatılır. Yanlış yaş beyanı hesabın kapatılmasına yol açabilir.</p>' +
        '</section></div>';
      var btn = document.getElementById('age-confirm-btn');
      var check = document.getElementById('age-confirm-check');
      var err = document.getElementById('age-confirm-error');
      if (btn) btn.onclick = async function () {
        if (!check || !check.checked) {
          if (err) { err.textContent = 'Devam etmek için 18 yaş onayını işaretle.'; err.style.display = 'block'; }
          return;
        }
        btn.disabled = true; btn.textContent = 'Kaydediliyor…';
        try {
          await api('/rest/v1/rpc/confirm_age', { method: 'POST', body: JSON.stringify({ p_policy_version: '2026-12-03' }) });
          await boot();
        } catch (e) {
          btn.disabled = false; btn.textContent = 'Devam et';
          if (err) { err.textContent = e.message || 'Yaş onayı kaydedilemedi.'; err.style.display = 'block'; }
        }
      };
    }

    function authErrorMessage(message) {
      var m = String(message || '');
      if (/email rate limit|rate limit exceeded/i.test(m)) return 'Çok fazla giriş bağlantısı istendi. Lütfen birkaç dakika sonra tekrar dene.';
      if (/email address not authorized|not authorized/i.test(m)) return 'Bu e-posta adresine giriş bağlantısı gönderilemiyor. Lütfen destek ile iletişime geç.';
      if (/invalid email/i.test(m)) return 'Geçerli bir e-posta adresi gir.';
      return m;
    }

    function renderAuth(error) {
      stopLandingPopups();
      state.authError = authErrorMessage(error);
      var pending = getPendingAccount();
      var pendingLabel = accountTypeLabel(pending);
      APP.innerHTML =
        '<div class="prod-auth-wrap">' +
          '<div class="prod-auth-brand"><button class="prod-back" id="auth-back" type="button"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg><span>Ana sayfa</span></button><br><a class="prod-brand" href="./">' + (window.MHBrand ? window.MHBrand.logoImg(22) : '<img class="prod-brand-logo" src="/brand/logo-mark.svg" width="22" height="22" alt="">') + ' Mahallemiz</a>' +
            '<p class="prod-sub">Mahallenin gerçek komşuluk ağı. E-posta ile giriş yap, mahalleni seç, komşularınla buluş.</p></div>' +
          '<section class="prod-card">' +
            '<h2>' + (pending ? 'Önce sakin girişi' : 'Hızlı giriş') + '</h2>' +
            '<p class="prod-sub" style="margin-top:-3px">' + (pending ? pendingLabel + ' hesabı açmak için önce sakin hesabınla giriş yapmalısın. Girişten sonra başvuru formu otomatik açılacak.' : 'Google ile devam et veya e-posta bağlantısıyla giriş yap. Giriş için parola gerekmez. Mahallemiz 18 yaş ve üzeri kullanıcılar içindir.') + '</p>' +
    (pending ? '<p class="prod-account-pending">' + icon('check', 13) + ' Seçilen hesap türü: <b>' + esc(pendingLabel) + '</b></p>' : '') +
            (state.authError ? '<p class="prod-error" style="margin-top:12px">' + esc(state.authError) + '</p>' : '') +
            (state.authMessage ? '<p class="prod-error" style="margin-top:12px;background:#E7F1EA;border-color:#CFE3D6;color:#16694C">' + esc(state.authMessage) + '</p>' : '') +
            '<div class="prod-auth-note"><b>Güvenli giriş bilgisi</b><br>Google ile devam ettiğinizde hesabınızı Google’ın güvenli ekranında seçersiniz. Mahallemiz yalnızca e-posta adresinizi ve doğrulanmış kimliğinizi kullanır; şifrenizi görmez. Kurumsal e-postalarımız yalnızca <b>@mahallemiz.net</b> uzantılı adreslerden gönderilir. Sorularınız için: <a href="mailto:destek@mahallemiz.net">destek@mahallemiz.net</a>.</div>' +
            '<div class="prod-oauth" id="google-wrap"><div id="google-btn"></div></div>' +
            '<div class="prod-passkey-login" id="passkey-login-wrap" hidden><button class="prod-btn ghost passkey-login-btn" id="passkey-login" type="button">' + icon('fingerprint', 18) + ' Parmak izi / passkey ile giriş yap</button><p class="prod-auth-help" style="margin:6px 0 0">Passkey yalnızca daha önce bu hesap için eklediysen çalışır. Eklemediysen normal giriş yapıp <b>Profil → Güvenlik → Parmak izi</b> bölümünden ekleyebilirsin. WhatsApp/Instagram gibi uygulama içi tarayıcılarda çalışmaz; <b>Safari</b> veya <b>Chrome</b> ile aç.</p></div>' +
            '<p class="prod-auth-help" style="margin-top:-4px">Google düğmesi açılmıyorsa aşağıdaki e-posta bağlantısıyla da giriş yapabilirsin.</p>' +
            '<div class="prod-divider"><span>veya e-posta ile</span></div>' +
            '<form id="auth-form" style="margin-top:10px">' +
              '<label class="prod-field"><span>Görünen ad</span><input class="prod-input" id="auth-name" maxlength="40" autocomplete="name" placeholder="Örn. Merve K."></label>' +
              '<label class="prod-field"><span>E-posta</span><input class="prod-input" id="auth-email" type="email" maxlength="120" autocomplete="email" placeholder="ornek@eposta.com" required></label>' +
              '<div class="turnstile-group"><span class="turnstile-label">Güvenlik doğrulaması</span><div id="auth-turnstile" class="auth-turnstile"></div></div>' +
              '<button class="prod-btn" id="auth-send" type="submit" style="width:100%">Giriş bağlantısı gönder</button>' +
            '</form>' +
            '<p class="prod-auth-help">Telefon, adres, konum veya fotoğraf istemiyoruz. Yalnızca e-posta ve mahalle.</p>' +
            '<p class="prod-auth-help" style="margin-top:-2px">Parolanı mı unuttun? <a href="/sifremi-unuttum" style="font-weight:800;color:var(--prod-brand)">Parola sıfırla</a></p>' +
          '<p class="prod-auth-help">Girişten sonra yalnızca gerekliyse <a href="legal#kvkk" target="_blank" rel="noopener">KVKK</a> ve <a href="legal#kullanim" target="_blank" rel="noopener">kullanım koşulları</a> onayı istenir.</p>' +
          '<p class="prod-auth-help" style="margin-top:9px">Hesabına erişemiyor musun? <a href="/hesap-kurtarma" style="font-weight:800;color:var(--prod-brand)">Hesap kurtarma talebi oluştur</a></p>' +
          '</section>' +
        '</div>';
      var back = document.getElementById('auth-back');
      if (back) back.onclick = function () { clearPendingAccount(); showLanding(); };
      document.getElementById('auth-form').addEventListener('submit', async function (e) {
        e.preventDefault();
        if (state.authBusy) return;
        var email = document.getElementById('auth-email').value.trim();
        var name = document.getElementById('auth-name').value.trim();
        if (!email || email.indexOf('@') < 1) { renderAuth('Geçerli bir e-posta yaz.'); return; }
        var turnstileToken = authTurnstileToken();
        if (!turnstileToken) { renderAuth('Güvenlik doğrulaması tamamlanıyor; birkaç saniye sonra tekrar dene.'); return; }
        state.authBusy = true;
        var btn = document.getElementById('auth-send');
        btn.disabled = true; btn.textContent = 'Gönderiliyor…';
        try {
          await sendMagicLink(email, name, turnstileToken);
          renderAuth();
          document.querySelector('.prod-card')?.classList.add('sent');
          state.authMessage = 'Giriş bağlantısı gönderildi. E-postanı kontrol et.';
          renderAuth();
        } catch (err) {
          state.authBusy = false;
          renderAuth(err.message || 'Bağlantı gönderilemedi.');
        }
      });
      initGoogleButton();
      initPasskeyLogin();
      renderAuthTurnstile();
    }

    // ------------------------------------------------------------------
    // KVKK / kullanım koşulları onay ekranı
    // ------------------------------------------------------------------
    function renderConsent() {
      APP.innerHTML =
        '<div class="prod-auth-wrap">' +
          '<div class="prod-auth-brand"><a class="prod-brand" href="./">' + (window.MHBrand ? window.MHBrand.logoImg(22) : '<img class="prod-brand-logo" src="/brand/logo-mark.svg" width="22" height="22" alt="">') + ' Mahallemiz</a>' +
            '<p class="prod-sub">Devam etmeden önce iki metni kabul etmen gerekiyor. Onayın hesabına kaydedilir.</p></div>' +
          '<section class="prod-card">' +
            '<h2>Kullanım koşulları</h2>' +
            '<p class="prod-sub" style="margin-top:-3px">Mahallemiz’i kullanmak için KVKK aydınlatma metnini ve kullanım koşullarını okumalısın.</p>' +
            '<label class="prod-consent prod-consent-page"><input type="checkbox" id="consent-page-check"><span>' +
              '<a href="legal#kvkk" target="_blank" rel="noopener">KVKK aydınlatma metnini</a> ve ' +
              '<a href="legal#kullanim" target="_blank" rel="noopener">kullanım koşullarını</a> okudum; kabul ediyorum.</span></label>' +
            '<button class="prod-btn" id="consent-continue" style="width:100%">Kabul et ve devam et</button>' +
            '<div class="prod-row" style="margin-top:12px"><button class="prod-btn ghost sm" id="consent-signout">Çıkış yap</button></div>' +
            '<p class="prod-note">Metin sürümü: ' + esc(CFG.consentVersion || '2026-12-02') + '</p>' +
          '</section>' +
        '</div>';
      document.getElementById('consent-signout').onclick = signOut;
      document.getElementById('consent-continue').onclick = async function () {
        var cb = document.getElementById('consent-page-check');
        if (!cb || !cb.checked) { toast('Devam etmek için onay kutusunu işaretle.'); return; }
        var btn = document.getElementById('consent-continue');
        btn.disabled = true; btn.textContent = 'Kaydediliyor…';
        try {
          await acceptTerms();
          if (!state.profile.display_name_set) { renderDisplayName(); return; }
          await routeAfterProfile();
        } catch (err) {
          toast(err.message || 'Onay kaydedilemedi.');
          btn.disabled = false; btn.textContent = 'Kabul et ve devam et';
        }
      };
    }

    // ------------------------------------------------------------------
    // görünen ad seçimi (Google dahil)
    // ------------------------------------------------------------------
    function renderDisplayName() {
      APP.innerHTML =
        '<div class="prod-auth-wrap">' +
          '<div class="prod-auth-brand"><a class="prod-brand" href="./">' + (window.MHBrand ? window.MHBrand.logoImg(22) : '<img class="prod-brand-logo" src="/brand/logo-mark.svg" width="22" height="22" alt="">') + ' Mahallemiz</a>' +
            '<p class="prod-sub">Mahallemiz’e hoş geldin. Google hesabındaki adın otomatik kullanılmaz; mahallede görünecek adı sen seçersin.</p></div>' +
          '<section class="prod-card">' +
            '<h2>Mahallede görünecek adın</h2>' +
            '<p class="prod-sub" style="margin-top:-3px">Bu ad komşularına görünür. Gerçek adını kullanmak zorunda değilsin; en az 2 karakter yeterli.</p>' +
            '<form id="name-form" style="margin-top:14px">' +
              '<label class="prod-field"><span>Görünen ad</span><input class="prod-input" id="display-name" maxlength="40" minlength="2" autocomplete="nickname" placeholder="Örn. Merve K." required></label>' +
              '<button class="prod-btn" type="submit" style="width:100%">Adımı kaydet ve devam et</button>' +
            '</form>' +
            '<div class="prod-row" style="margin-top:12px"><button class="prod-btn ghost sm" id="name-signout">Çıkış yap</button></div>' +
          '</section>' +
        '</div>';
      document.getElementById('name-signout').onclick = signOut;
      document.getElementById('name-form').addEventListener('submit', async function (e) {
        e.preventDefault();
        var name = document.getElementById('display-name').value.trim();
        if (name.length < 2) { toast('En az 2 karakterlik bir ad yaz.'); return; }
        var btn = e.target.querySelector('button[type="submit"]');
        btn.disabled = true; btn.textContent = 'Kaydediliyor…';
        try {
          await api('/rest/v1/profiles?id=eq.' + encodeURIComponent(state.session.user_id), {
            method: 'PATCH',
            headers: { Prefer: 'return=representation' },
            body: JSON.stringify({ display_name: name, display_name_set: true })
          });
          state.profile.display_name = name;
          state.profile.display_name_set = true;
          await routeAfterProfile();
        } catch (err) {
          toast(err.message || 'Ad kaydedilemedi.');
          btn.disabled = false; btn.textContent = 'Adımı kaydet ve devam et';
        }
      });
    }

    // ------------------------------------------------------------------
    // onboarding
    // ------------------------------------------------------------------
    async function openOnboarding(mode) {
      state.view = 'onboarding';
      state.onboard.mode = mode || 'home';
      try {
        if (!state.onboard.ils.length) {
          state.onboard.ils = await api('/rest/v1/rpc/hood_ils', { method: 'POST', body: '{}' });
        }
      } catch (e) {
        state.onboard.ils = [];
      }
      renderOnboarding();
      if (state.onboard.il) await loadIlceler(state.onboard.il);
    }

    async function loadIlceler(il) {
      state.onboard.il = il;
      state.onboard.ilce = '';
      state.onboard.results = [];
      try {
        state.onboard.ilceler = await api('/rest/v1/rpc/hood_ilceler', { method: 'POST', body: JSON.stringify({ p_il: il }) });
      } catch (e) { state.onboard.ilceler = []; }
      renderOnboarding();
    }

    async function searchHoods(il, ilce, q) {
      try {
        state.onboard.results = await api('/rest/v1/rpc/hood_search', {
          method: 'POST',
          body: JSON.stringify({ p_il: il, p_ilce: ilce, p_q: q || '' }),
        });
      } catch (e) { state.onboard.results = []; }
      renderOnboarding();
    }

    async function joinHood(id) {
      var mode = state.onboard.mode || 'home';
      try {
        if (mode === 'guest') {
          await api('/rest/v1/rpc/set_guest_hood', { method: 'POST', body: JSON.stringify({ p_hood_id: id }) });
          await loadProfile();
          state.feed.guestMode = true;
          state.view = 'feed';
          await loadFeed();
          renderApp();
          toast('Misafir mahalle seçildi. Burada yalnızca okuyabilirsin.');
          return;
        }
        await api('/rest/v1/rpc/join_hood', { method: 'POST', body: JSON.stringify({ p_hood_id: id }) });
        await loadProfile();
        await claimPendingReferral();
        if (mode === 'change') {
          state.feed.guestMode = false;
          state.view = 'feed';
          await loadFeed();
          renderApp();
          await refreshUnreadNotifications();
          toast('Mahallen değişti. Yeni akışın hazır.');
        } else {
          await routeAfterProfile();
          toast('Mahallene katıldın. Hoş geldin!');
        }
      } catch (e) { toast(e.message || 'Mahalleye katılınamadı.'); }
    }

    function renderOnboarding() {
      var o = state.onboard;
      var mode = o.mode || 'home';
      var obTitle = mode === 'guest' ? 'Misafir mahalle seç' : mode === 'change' ? 'Mahalle değiştir' : 'Mahallenizi seçin';
      var obEyebrow = mode === 'guest' ? 'Misafir görünüm' : mode === 'change' ? 'Mahalle değişikliği' : 'İlk adım';
      var obSub = mode === 'guest'
        ? 'Misafir mahallede yalnızca okuyabilirsin; paylaşım ve yorum yapılamaz. İstediğin zaman sınırsız değiştirebilirsin.'
        : mode === 'change'
          ? 'Mahallen yılda en fazla 2 kez değiştirilebilir. Değişiklikte bildirim alırsın.'
          : 'Mahallemiz Türkiye’nin 81 ilindeki mahalleleri kapsar. Kaydınız mahallenizle eşleşir; adres veya konum istemiyoruz.';
      var obAction = mode === 'guest' ? 'Misafir mahalle yap' : mode === 'change' ? 'Bu mahalleye geç' : 'Katıl';
      APP.innerHTML =
        '<div class="prod-top"><div class="prod-top-in"><a class="prod-brand" href="./">' + (window.MHBrand ? window.MHBrand.logoImg(22) : '<img class="prod-brand-logo" src="/brand/logo-mark.svg" width="22" height="22" alt="">') + ' Mahallemiz</a>' +
          '<div class="prod-top-actions">' + (window.MHTheme ? window.MHTheme.html() : '') + '' + (mode !== 'home' ? '<button class="prod-btn ghost sm" id="ob-cancel" type="button">Vazgeç</button>' : '') + '<button class="prod-btn ghost sm" id="signout">Çıkış</button></div></div></div>' +
        '<main class="prod-main"><div class="prod-onboard">' +
          '<p class="prod-eyebrow">' + esc(obEyebrow) + '</p><h1 class="prod-title">' + esc(obTitle) + '</h1>' +
          '<p class="prod-sub">' + esc(obSub) + '</p>' +
          '<section class="prod-card" style="margin-top:16px">' +
            '<label class="prod-field"><span>İl</span><select class="prod-select" id="ob-il"><option value="">İl seç</option>' +
              o.ils.map(function (x) { return '<option value="' + esc(x) + '"' + (o.il === x ? ' selected' : '') + '>' + esc(x) + '</option>'; }).join('') +
            '</select></label>' +
            '<label class="prod-field"><span>İlçe</span><select class="prod-select" id="ob-ilce"><option value="">İlçe seç</option>' +
              o.ilceler.map(function (x) { return '<option value="' + esc(x) + '"' + (o.ilce === x ? ' selected' : '') + '>' + esc(x) + '</option>'; }).join('') +
            '</select></label>' +
            '<label class="prod-field"><span>Mahalle ara</span><input class="prod-input" id="ob-q" placeholder="Mahalle adı" value="' + esc(o.q) + '"></label>' +
            '<div class="prod-search-results" id="ob-results">' +
              (o.results.length ? o.results.map(function (h) {
                return '<div class="prod-hood-option"><span><b>' + esc(h.name) + '</b><br><small>' + esc(h.ilce) + ' / ' + esc(h.il) + '</small></span>' +
                  '<button class="prod-btn sm" data-join="' + h.id + '">' + obAction + '</button></div>';
              }).join('') : '<div class="prod-empty">' + (o.il && o.ilce ? 'Mahalle seçmek için ara.' : 'Önce il ve ilçe seç.') + '</div>') +
            '</div>' +
          '</section>' +
        '</div></main>';
      document.getElementById('signout').onclick = signOut;
      var obCancel = document.getElementById('ob-cancel');
      if (obCancel) obCancel.onclick = function () { state.onboard.mode = 'home'; state.view = 'feed'; renderApp(); };
      document.getElementById('ob-il').onchange = function (e) { if (e.target.value) loadIlceler(e.target.value); };
      document.getElementById('ob-ilce').onchange = function (e) {
        state.onboard.ilce = e.target.value;
        if (state.onboard.il && e.target.value) searchHoods(state.onboard.il, e.target.value, document.getElementById('ob-q').value.trim());
      };
      var qTimer;
      document.getElementById('ob-q').oninput = function (e) {
        clearTimeout(qTimer);
        var val = e.target.value;
        qTimer = setTimeout(function () {
          if (state.onboard.il && state.onboard.ilce) searchHoods(state.onboard.il, state.onboard.ilce, val.trim());
        }, 280);
      };
      document.querySelectorAll('[data-join]').forEach(function (b) {
        b.onclick = function () { b.disabled = true; joinHood(Number(b.dataset.join)); };
      });
    }

    // ------------------------------------------------------------------
    // uygulama kabuğu
    // ------------------------------------------------------------------

    return { startMfaEnrollment: startMfaEnrollment, dismissPasskeyNudge: dismissPasskeyNudge, shouldShowPasskeyNudge: shouldShowPasskeyNudge, renderPasskeyNudge: renderPasskeyNudge, openPasskeyManager: openPasskeyManager, openPasswordModal: openPasswordModal, disableMfa: disableMfa, boot: boot, authRequested: authRequested, showAuth: showAuth, stopLandingPopups: stopLandingPopups, renderLanding: renderLanding, passkeySupported: passkeySupported, loadPasskeyLibrary: loadPasskeyLibrary, passkeyRequestOptions: passkeyRequestOptions, passkeyCredentialJson: passkeyCredentialJson, newPasskeyClient: newPasskeyClient, renderAuth: renderAuth, openOnboarding: openOnboarding };
  };
})();
