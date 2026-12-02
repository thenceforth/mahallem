/* Mahallemiz — gerçek Supabase istemcisi (vanilla JS, bağımlılıksız) */
(function () {
  'use strict';

  var CFG = window.MH_CONFIG || {};
  var APP = document.getElementById('app');
  var TOAST = document.getElementById('toast');
  var SESSION_KEY = 'mh.prod.session.v1';

  var state = {
    session: null,
    user: null,
    profile: null,
    view: 'feed',
    authBusy: false,
    consentChecked: false,
    authMessage: '',
    authError: '',
    onboard: { il: '', ilce: '', q: '', results: [], ils: [], ilceler: [] },
    feed: { posts: [], loading: false, error: '', comments: {} },
    businesses: { rows: [], loading: false, error: '' },
  };

  // ------------------------------------------------------------------
  // yardımcılar
  // ------------------------------------------------------------------
  function esc(v) {
    return String(v == null ? '' : v)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function icon(name, size) {
    var s = size || 16;
    var paths = {
      home: '<path d="M3 10.5 12 3l9 7.5V21a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z"/>',
      store: '<path d="M4 10h16v10a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1z"/><path d="M3 10 5 4h14l2 6M9 21v-6h6v6"/>',
      user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/>',
      send: '<path d="m22 2-7 20-4-9-9-4Z"/><path d="M22 2 11 13"/>',
      pin: '<path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="3"/>',
      check: '<path d="m5 12 4 4L19 6"/>',
      x: '<path d="M18 6 6 18M6 6l12 12"/>',
      message: '<path d="M21 15a4 4 0 0 1-4 4H8l-5 3V7a4 4 0 0 1 4-4h10a4 4 0 0 1 4 4z"/>',
      flag: '<path d="M4 22V4h11l-2 4 2 4H4"/>',
      out: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>',
      arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>'
    };
    return '<svg width="' + s + '" height="' + s + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (paths[name] || '') + '</svg>';
  }
  function toast(text) {
    TOAST.textContent = text;
    TOAST.classList.add('show');
    clearTimeout(toast.t);
    toast.t = setTimeout(function () { TOAST.classList.remove('show'); }, 2600);
  }
  function timeAgo(iso) {
    var t = Date.parse(iso);
    if (!t) return '';
    var diff = Math.max(0, Date.now() - t);
    var min = Math.floor(diff / 60000);
    if (min < 1) return 'az önce';
    if (min < 60) return min + ' dk önce';
    var h = Math.floor(min / 60);
    if (h < 24) return h + ' sa önce';
    var d = Math.floor(h / 24);
    return d + ' gün önce';
  }
  function initials(name) {
    return String(name || '?').trim().split(/\s+/).slice(0, 2).map(function (x) { return x[0] || ''; }).join('').toLocaleUpperCase('tr');
  }
  function decodeJwt(token) {
    try {
      var b = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
      while (b.length % 4) b += '=';
      return JSON.parse(decodeURIComponent(escape(atob(b))));
    } catch (e) { return {}; }
  }

  // ------------------------------------------------------------------
  // oturum + API
  // ------------------------------------------------------------------
  function saveSession(s) {
    state.session = s;
    try { localStorage.setItem(SESSION_KEY, JSON.stringify(s)); } catch (e) {}
  }
  function clearSession() {
    state.session = null; state.user = null; state.profile = null;
    try { localStorage.removeItem(SESSION_KEY); } catch (e) {}
  }
  function loadStoredSession() {
    try {
      var raw = localStorage.getItem(SESSION_KEY);
      if (!raw) return null;
      var s = JSON.parse(raw);
      if (!s || !s.access_token) return null;
      return s;
    } catch (e) { return null; }
  }
  function sessionExpired(s) {
    return !s || !s.expires_at || (Date.now() / 1000) > (s.expires_at - 45);
  }

  async function authFetch(path, options) {
    var opts = options || {};
    var headers = Object.assign({ apikey: CFG.supabaseKey, 'Content-Type': 'application/json' }, opts.headers || {});
    var res = await fetch(CFG.supabaseUrl.replace(/\/$/, '') + path, Object.assign({}, opts, { headers: headers }));
    var text = await res.text();
    var data = null;
    try { data = text ? JSON.parse(text) : null; } catch (e) { data = text; }
    if (!res.ok) {
      var msg = (data && (data.msg || data.error_description || data.error || data.message)) || ('HTTP ' + res.status);
      throw new Error(msg);
    }
    return data;
  }

  async function refreshSession() {
    if (!state.session || !state.session.refresh_token) return false;
    try {
      var data = await authFetch('/auth/v1/token?grant_type=refresh_token', {
        method: 'POST',
        body: JSON.stringify({ refresh_token: state.session.refresh_token })
      });
      saveSession(normalizeSession(data));
      return true;
    } catch (e) { clearSession(); return false; }
  }

  async function api(path, options) {
    var opts = options || {};
    var headers = Object.assign({
      apikey: CFG.supabaseKey,
      'Content-Type': 'application/json',
    }, opts.headers || {});
    if (state.session && state.session.access_token) headers.Authorization = 'Bearer ' + state.session.access_token;
    var res = await fetch(CFG.supabaseUrl.replace(/\/$/, '') + path, Object.assign({}, opts, { headers: headers }));
    if (res.status === 401 && state.session) {
      var ok = await refreshSession();
      if (ok) {
        headers.Authorization = 'Bearer ' + state.session.access_token;
        res = await fetch(CFG.supabaseUrl.replace(/\/$/, '') + path, Object.assign({}, opts, { headers: headers }));
      }
    }
    var text = await res.text();
    var data = null;
    try { data = text ? JSON.parse(text) : null; } catch (e) { data = text; }
    if (!res.ok) {
      var msg = (data && (data.msg || data.message || data.error_description || data.details)) || ('HTTP ' + res.status);
      throw new Error(msg);
    }
    return data;
  }

  function normalizeSession(data) {
    var jwt = decodeJwt(data.access_token || '');
    return {
      access_token: data.access_token,
      refresh_token: data.refresh_token,
      expires_at: Math.floor(Date.now() / 1000) + parseInt(data.expires_in || 3600, 10),
      user_id: jwt.sub || (data.user && data.user.id) || null,
    };
  }

  async function loadUser() {
    if (!state.session) return null;
    if (!state.session.user_id) {
      var u = await authFetch('/auth/v1/user', { headers: { Authorization: 'Bearer ' + state.session.access_token } });
      state.session.user_id = u.id;
      state.user = u;
    } else {
      state.user = await authFetch('/auth/v1/user', { headers: { Authorization: 'Bearer ' + state.session.access_token } }).catch(function () { return { id: state.session.user_id }; });
    }
    return state.user;
  }

  async function loadProfile() {
    var rows = await api('/rest/v1/profiles?select=id,display_name,user_no,role,active_hood_id,verified,created_at,display_name_set,terms_accepted_at,terms_version&id=eq.' + encodeURIComponent(state.session.user_id));
    if (!rows || !rows.length) throw new Error('Profil kaydı bulunamadı. Lütfen tekrar giriş yap.');
    state.profile = rows[0];
    return state.profile;
  }

  // ------------------------------------------------------------------
  // auth / sihirli bağlantı
  // ------------------------------------------------------------------
  async function sendMagicLink(email, displayName) {
    var redirect = location.origin + location.pathname;
    var q = '/auth/v1/otp?redirect_to=' + encodeURIComponent(redirect);
    return authFetch(q, {
      method: 'POST',
      body: JSON.stringify({
        email: email,
        create_user: true,
        data: { display_name: displayName || '', consent_version: CFG.consentVersion || '' },
      })
    });
  }

  function consumeHashSession() {
    if (!location.hash || location.hash.indexOf('access_token=') < 0) return null;
    var params = new URLSearchParams(location.hash.slice(1));
    var access = params.get('access_token');
    var refresh = params.get('refresh_token');
    if (!access) return null;
    var s = normalizeSession({
      access_token: access,
      refresh_token: refresh,
      expires_in: params.get('expires_in') || 3600,
    });
    history.replaceState(null, '', location.pathname + location.search);
    saveSession(s);
    return s;
  }

  // ------------------------------------------------------------------
  // yükleme
  // ------------------------------------------------------------------
  async function boot() {
    try {
      state.session = consumeHashSession() || loadStoredSession();
      if (state.session && sessionExpired(state.session)) {
        var ok = await refreshSession();
        if (!ok) state.session = null;
      }
      if (!state.session) {
        if (authRequested()) renderAuth(); else renderLanding();
        return;
      }
      history.replaceState(null, '', location.pathname);
      await loadUser();
      await loadProfile();
      if (!state.profile.terms_accepted_at) { renderConsent(); return; }
      if (!state.profile.display_name_set) { renderDisplayName(); return; }
      if (!state.profile.active_hood_id) { await openOnboarding(); return; }
      state.view = 'feed';
      await loadFeed();
      renderApp();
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

  function renderLanding() {
    APP.innerHTML =
      '<div class="prod-landing">' +
        '<header class="prod-landing-top"><a class="prod-brand" href="./">' + icon('home', 22) + ' Mahallemiz</a>' +
          '<div class="prod-row"><button class="prod-btn ghost sm" id="landing-login">Giriş yap</button>' +
          '<button class="prod-btn sm" id="landing-cta-top">Ücretsiz katıl</button></div></header>' +

        '<section class="prod-hero">' +
          '<span class="prod-kicker">Mahallenin ücretsiz komşuluk ağı</span>' +
          '<h1>Mahallen,<br><em>artık cebinde.</em></h1>' +
          '<p class="prod-hero-lead">Komşularını bul, mahalle gündemini takip et, yerel işletmeleri keşfet. ' +
            'Telefon, adres, konum veya fotoğraf istemiyoruz.</p>' +
          '<div class="prod-hero-actions"><button class="prod-btn lg" id="landing-cta">Ücretsiz katıl ' + icon('arrow', 15) + '</button>' +
            '<a class="prod-btn ghost lg" href="#nasil">Nasıl çalışır?</a></div>' +
          '<div class="prod-stats"><div><b>81</b><span>il</span></div><div><b>1.010</b><span>ilçe</span></div>' +
            '<div><b>32.000</b><span>mahalle</span></div><div><b>%100</b><span>ücretsiz</span></div></div>' +
          '<div class="prod-hero-note">' + icon('check', 13) + ' Sadece e-posta + mahalle · reklamsız · takip yok</div>' +
        '</section>' +

        '<section class="prod-landing-sec" id="nasil">' +
          '<div class="prod-sec-head"><span class="prod-kicker">Neden Mahallemiz?</span><h2>Mahalle, yeniden komşuluk.</h2>' +
            '<p>Büyük şehirde kaybolmadan; aynı mahallenin insanlarıyla gerçek bir dijital komşuluk.</p></div>' +
          '<div class="prod-feature-grid">' +
            '<article class="prod-feature"><span class="prod-feature-ic">' + icon('home', 20) + '</span><h3>Gerçek mahalle akışı</h3>' +
              '<p>Yalnızca kendi mahallenin gönderilerini ve yorumlarını gör. Mahalle gündemi dağınık gruplarda değil, tek yerde.</p></article>' +
            '<article class="prod-feature"><span class="prod-feature-ic">' + icon('user', 20) + '</span><h3>Kolay ve güvenli üyelik</h3>' +
              '<p>E-posta ile giriş; şifre yok. Telefon, adres, konum ve fotoğraf istemiyoruz. Profil fotoğrafı bilinçli olarak yok.</p></article>' +
            '<article class="prod-feature"><span class="prod-feature-ic">' + icon('pin', 20) + '</span><h3>Türkiye’nin 32.000 mahallesi</h3>' +
              '<p>81 il, 1.010 ilçe, 32.000 mahalle. Hangi mahallede yaşıyorsan oradan başla; üyelik ve tüm modüller ücretsiz.</p></article>' +
          '</div>' +
        '</section>' +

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

        '<section class="prod-final-cta"><h2>Mahallenin komşuluk ağına katıl.</h2>' +
          '<p>Ücretsiz. Reklamsız. Mahallene ait.</p><button class="prod-btn lg" id="landing-cta-bottom">Ücretsiz katıl ' + icon('arrow', 15) + '</button></section>' +

        '<footer class="prod-landing-footer"><a class="prod-brand" href="./">' + icon('home', 18) + ' Mahallemiz</a>' +
          '<div class="prod-row"><a href="legal.html#kvkk">KVKK</a><a href="legal.html#gizlilik">Gizlilik</a><a href="legal.html#kullanim">Kullanım koşulları</a></div>' +
          '<span>© 2026 Mahallemiz · Tüm hesaplar ve modüller ücretsiz</span></footer>' +
      '</div>';

    ['landing-login'].forEach(function (id) {
      var el = document.getElementById(id);
      if (el) el.onclick = function () { showAuth(); };
    });
    ['landing-cta', 'landing-cta-top', 'landing-cta-bottom'].forEach(function (id) {
      var el = document.getElementById(id);
      if (el) el.onclick = function () { showAuth(); };
    });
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

  async function completeGoogleSession(data) {
    saveSession(normalizeSession(data));
    history.replaceState(null, '', location.pathname);
    await loadUser();
    await loadProfile();
    if (state.consentChecked && !state.profile.terms_accepted_at) { await acceptTerms(); }
    if (!state.profile.terms_accepted_at) { renderConsent(); return; }
    if (!state.profile.display_name_set) { renderDisplayName(); return; }
    await routeAfterProfile();
  }
  async function routeAfterProfile() {
    if (!state.profile.active_hood_id) { await openOnboarding(); return; }
    state.view = 'feed';
    await loadFeed();
    renderApp();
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
  function initGoogleButton() {
    if (!CFG.googleClientId) return;
    var slot = document.getElementById('google-btn');
    if (!slot) return;
    if (!state.consentChecked) {
      slot.innerHTML = '<div class="prod-consent-hint">Google ile devam etmek için önce aşağıdaki onayı işaretle.</div>';
      return;
    }
    slot.innerHTML = '';
    loadGoogleScript().then(function () {
      window.google.accounts.id.initialize({
        client_id: CFG.googleClientId,
        callback: window.mhGoogleCredential,
        ux_mode: 'popup',
        auto_select: false,
        cancel_on_tap_outside: true
      });
      window.google.accounts.id.renderButton(slot, {
        type: 'standard', theme: 'outline', size: 'large',
        text: 'continue_with', shape: 'rectangular', locale: 'tr',
        logo_alignment: 'left', width: 320
      });
    }).catch(function () {
      var wrap = document.getElementById('google-wrap');
      if (wrap) wrap.remove();
    });
  }

  // ------------------------------------------------------------------
  // auth ekranı
  // ------------------------------------------------------------------
  function renderAuth(error) {
    state.authError = error || '';
    APP.innerHTML =
      '<div class="prod-auth-wrap">' +
        '<div class="prod-auth-brand"><button class="prod-linkbtn" id="auth-back" type="button">← Ana sayfa</button><br><a class="prod-brand" href="./">' + icon('home', 22) + ' Mahallemiz</a>' +
          '<p class="prod-sub">Mahallenin gerçek komşuluk ağı. E-posta ile giriş yap, mahalleni seç, komşularınla buluş.</p></div>' +
        '<section class="prod-card">' +
          '<h2>Hızlı giriş</h2>' +
          '<p class="prod-sub" style="margin-top:-3px">Google ile devam et veya e-posta bağlantısıyla giriş yap. Şifre yok.</p>' +
          (state.authError ? '<p class="prod-error" style="margin-top:12px">' + esc(state.authError) + '</p>' : '') +
          (state.authMessage ? '<p class="prod-error" style="margin-top:12px;background:#E7F1EA;border-color:#CFE3D6;color:#16694C">' + esc(state.authMessage) + '</p>' : '') +
          '<label class="prod-consent"><input type="checkbox" id="auth-consent"><span>' +
            '<a href="legal.html#kvkk" target="_blank" rel="noopener">KVKK aydınlatma metnini</a> ve ' +
            '<a href="legal.html#kullanim" target="_blank" rel="noopener">kullanım koşullarını</a> okudum; kabul ediyorum.</span></label>' +
          '<div class="prod-oauth" id="google-wrap"><div id="google-btn"></div></div>' +
          '<div class="prod-divider"><span>veya e-posta ile</span></div>' +
          '<form id="auth-form" style="margin-top:10px">' +
            '<label class="prod-field"><span>Görünen ad</span><input class="prod-input" id="auth-name" maxlength="40" autocomplete="name" placeholder="Örn. Merve K."></label>' +
            '<label class="prod-field"><span>E-posta</span><input class="prod-input" id="auth-email" type="email" maxlength="120" autocomplete="email" placeholder="ornek@eposta.com" required></label>' +
            '<button class="prod-btn" id="auth-send" type="submit" style="width:100%">Giriş bağlantısı gönder</button>' +
          '</form>' +
          '<p class="prod-auth-help">Telefon, adres, konum veya fotoğraf istemiyoruz. Yalnızca e-posta ve mahalle.</p>' +
        '</section>' +
      '</div>';
    var back = document.getElementById('auth-back');
    if (back) back.onclick = function () { showLanding(); };
    document.getElementById('auth-form').addEventListener('submit', async function (e) {
      e.preventDefault();
      if (state.authBusy) return;
      var email = document.getElementById('auth-email').value.trim();
      var name = document.getElementById('auth-name').value.trim();
      var consent = document.getElementById('auth-consent');
      if (!consent || !consent.checked) { renderAuth('Devam etmek için KVKK ve kullanım koşulları onayını işaretle.'); return; }
      if (!email || email.indexOf('@') < 1) { renderAuth('Geçerli bir e-posta yaz.'); return; }
      state.authBusy = true;
      var btn = document.getElementById('auth-send');
      btn.disabled = true; btn.textContent = 'Gönderiliyor…';
      try {
        await sendMagicLink(email, name);
        renderAuth();
        document.querySelector('.prod-card')?.classList.add('sent');
        state.authMessage = 'Giriş bağlantısı gönderildi. E-postanı kontrol et.';
        renderAuth();
      } catch (err) {
        state.authBusy = false;
        renderAuth(err.message || 'Bağlantı gönderilemedi.');
      }
    });
    var consentBox = document.getElementById('auth-consent');
    if (consentBox) {
      consentBox.checked = !!state.consentChecked;
      consentBox.onchange = function () {
        state.consentChecked = consentBox.checked;
        initGoogleButton();
      };
    }
    initGoogleButton();
  }

  // ------------------------------------------------------------------
  // KVKK / kullanım koşulları onay ekranı
  // ------------------------------------------------------------------
  function renderConsent() {
    APP.innerHTML =
      '<div class="prod-auth-wrap">' +
        '<div class="prod-auth-brand"><a class="prod-brand" href="./">' + icon('home', 22) + ' Mahallemiz</a>' +
          '<p class="prod-sub">Devam etmeden önce iki metni kabul etmen gerekiyor. Onayın hesabına kaydedilir.</p></div>' +
        '<section class="prod-card">' +
          '<h2>Kullanım koşulları</h2>' +
          '<p class="prod-sub" style="margin-top:-3px">Mahallemiz’i kullanmak için KVKK aydınlatma metnini ve kullanım koşullarını okumalısın.</p>' +
          '<label class="prod-consent prod-consent-page"><input type="checkbox" id="consent-page-check"><span>' +
            '<a href="legal.html#kvkk" target="_blank" rel="noopener">KVKK aydınlatma metnini</a> ve ' +
            '<a href="legal.html#kullanim" target="_blank" rel="noopener">kullanım koşullarını</a> okudum; kabul ediyorum.</span></label>' +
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
        '<div class="prod-auth-brand"><a class="prod-brand" href="./">' + icon('home', 22) + ' Mahallemiz</a>' +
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
  async function openOnboarding() {
    state.view = 'onboarding';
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
    try {
      await api('/rest/v1/rpc/join_hood', { method: 'POST', body: JSON.stringify({ p_hood_id: id }) });
      await loadProfile();
      state.view = 'feed';
      await loadFeed();
      renderApp();
      toast('Mahallene katıldın. Hoş geldin!');
    } catch (e) { toast(e.message || 'Mahalleye katılınamadı.'); }
  }

  function renderOnboarding() {
    var o = state.onboard;
    APP.innerHTML =
      '<div class="prod-top"><div class="prod-top-in"><a class="prod-brand" href="./">' + icon('home', 22) + ' Mahallemiz</a>' +
        '<div class="prod-top-actions"><button class="prod-btn ghost sm" id="signout">Çıkış</button></div></div></div>' +
      '<main class="prod-main"><div class="prod-onboard">' +
        '<p class="prod-eyebrow">İlk adım</p><h1 class="prod-title">Mahallenizi seçin</h1>' +
        '<p class="prod-sub">Mahallemiz Türkiye’nin 81 ilindeki mahalleleri kapsar. Kaydınız mahallenizle eşleşir; adres veya konum istemiyoruz.</p>' +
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
                '<button class="prod-btn sm" data-join="' + h.id + '">Katıl</button></div>';
            }).join('') : '<div class="prod-empty">' + (o.il && o.ilce ? 'Mahalle seçmek için ara.' : 'Önce il ve ilçe seç.') + '</div>') +
          '</div>' +
        '</section>' +
      '</div></main>';
    document.getElementById('signout').onclick = signOut;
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
  function renderApp() {
    var p = state.profile;
    var hood = p && p.active_hood_id ? (state.feed.hoodName || '') : '';
    APP.innerHTML =
      '<header class="prod-top"><div class="prod-top-in">' +
        '<a class="prod-brand" href="./">' + icon('home', 22) + ' Mahallemiz</a>' +
        '<span class="prod-hood">' + icon('pin', 11) + ' ' + esc(hood || 'Mahalle') + '</span>' +
        '<div class="prod-top-actions"><button class="prod-avatar" id="go-profile" title="Profil">' + esc(initials(p.display_name)) + '</button></div>' +
      '</div><nav class="prod-nav">' +
        '<button data-view="feed" class="' + (state.view === 'feed' ? 'on' : '') + '">Akış</button>' +
        '<button data-view="businesses" class="' + (state.view === 'businesses' ? 'on' : '') + '">İşletmeler</button>' +
        '<button data-view="profile" class="' + (state.view === 'profile' ? 'on' : '') + '">Profil</button>' +
      '</nav></header>' +
      '<main class="prod-main">' + renderView() + '</main>';
    document.getElementById('go-profile').onclick = function () { go('profile'); };
    document.querySelectorAll('[data-view]').forEach(function (b) {
      b.onclick = function () { go(b.dataset.view); };
    });
    bindView();
  }

  function renderView() {
    if (state.view === 'onboarding') return '';
    if (state.view === 'businesses') return renderBusinesses();
    if (state.view === 'profile') return renderProfile();
    return renderFeed();
  }

  function go(view) {
    state.view = view;
    if (view === 'feed') { loadFeed().then(renderApp); return; }
    if (view === 'businesses') { loadBusinesses().then(renderApp); return; }
    renderApp();
  }

  // ------------------------------------------------------------------
  // akış
  // ------------------------------------------------------------------
  async function loadFeed() {
    state.feed.loading = true;
    state.feed.error = '';
    try {
      var p = state.profile;
      if (!state.feed.hoodName) {
        var h = await api('/rest/v1/hoods?select=id,il,ilce,name&id=eq.' + encodeURIComponent(p.active_hood_id));
        state.feed.hoodName = h && h[0] ? h[0].name : '';
      }
      var rows = await api('/rest/v1/posts?select=id,body,category,author_display,author_no,created_at&hood_id=eq.' + encodeURIComponent(p.active_hood_id) + '&status=eq.published&order=created_at.desc&limit=30');
      state.feed.posts = rows || [];
    } catch (e) {
      state.feed.error = e.message || 'Akış yüklenemedi.';
    } finally {
      state.feed.loading = false;
    }
  }

  function renderFeed() {
    var f = state.feed;
    return '<div class="prod-grid"><div class="prod-stack">' +
      '<div><p class="prod-eyebrow">' + esc(f.hoodName || 'Mahallen') + '</p><h1 class="prod-title">Mahalle akışı</h1>' +
        '<p class="prod-sub">Komşuluk, dayanışma ve mahalle yaşamı. Yalnızca kendi mahallenin akışını görürsün.</p></div>' +
      '<section class="prod-card"><form id="post-form" class="prod-composer">' +
        '<div class="prod-composer-top"><select class="prod-select mini" id="post-cat">' +
          '<option value="sohbet">Sohbet</option><option value="duyuru">Duyuru</option><option value="yardim">Yardım</option><option value="kayip">Kayıp</option><option value="etkinlik">Etkinlik</option>' +
        '</select><span class="prod-muted" style="font-size:11.5px">Mahallene paylaş</span></div>' +
        '<textarea class="prod-textarea" id="post-body" maxlength="5000" rows="3" placeholder="Mahallenle ne paylaşmak istersin?"></textarea>' +
        '<div class="prod-row"><button class="prod-btn" id="post-send" type="submit">' + icon('send', 14) + ' Paylaş</button></div>' +
      '</form></section>' +
      (f.error ? '<p class="prod-error">' + esc(f.error) + '</p>' : '') +
      '<section class="prod-card"><h2>Son paylaşımlar</h2>' +
        (f.loading ? '<div class="prod-empty">Yükleniyor…</div>' :
          f.posts.length ? f.posts.map(renderPost).join('') :
          '<div class="prod-empty"><b>Henüz paylaşım yok</b>İlk komşu sen ol; mahallene bir merhaba yaz.</div>') +
      '</section></div>' +
      '<aside class="prod-side">' +
        '<section class="prod-card"><h2>Mahallemiz</h2><p class="prod-sub" style="margin:0">Türkiye’nin 32.000 mahallesi için ücretsiz komşuluk ağı. Telefon, adres, konum ve fotoğraf yok.</p>' +
          '<p class="prod-note">' + icon('check', 12) + ' Sadece e-posta + mahalle</p></section>' +
        '<section class="prod-card"><h2>Kurallar</h2><p class="prod-sub" style="margin:0">Komşuna saygı, gerçek bilgi, reklam ve siyaset yok. Şikâyet edebilirsin; moderasyon inceler.</p></section>' +
      '</aside></div>';
  }

  function renderPost(p) {
    var comments = state.feed.comments[p.id];
    return '<article class="prod-post"><div class="prod-post-h"><span class="prod-avatar">' + esc(initials(p.author_display)) + '</span>' +
      '<div class="prod-post-b"><b>' + esc(p.author_display || 'Komşu') + '</b><small>' + esc(timeAgo(p.created_at)) + ' · ' + esc(p.category || 'sohbet') + '</small></div></div>' +
      '<div class="prod-post-body">' + esc(p.body) + '</div>' +
      '<div class="prod-post-actions"><button class="prod-linkbtn" data-comments="' + p.id + '">' + icon('message', 13) + ' Yorumlar</button>' +
        '<button class="prod-linkbtn" data-report="' + p.id + '">' + icon('flag', 13) + ' Şikâyet</button></div>' +
      (comments !== undefined ? '<div class="prod-comments">' +
        (comments.length ? comments.map(function (c) {
          return '<div class="prod-comment"><b>' + esc(c.author_display || 'Komşu') + ':</b><span>' + esc(c.body) + '</span></div>';
        }).join('') : '<div class="prod-muted" style="font-size:12px;margin:6px 0">Henüz yorum yok.</div>') +
        '<form class="prod-row" data-cform="' + p.id + '" style="margin-top:8px"><input class="prod-input" data-cinput="' + p.id + '" maxlength="2000" placeholder="Yorum yaz…"><button class="prod-btn sm" type="submit">Gönder</button></form>' +
        '</div>' : '') + '</article>';
  }

  async function loadComments(postId) {
    try {
      var rows = await api('/rest/v1/comments?select=id,body,author_display,created_at&post_id=eq.' + encodeURIComponent(postId) + '&status=eq.published&order=created_at.asc&limit=50');
      state.feed.comments[postId] = rows || [];
    } catch (e) { state.feed.comments[postId] = []; }
    renderApp();
  }

  function bindView() {
    if (state.view !== 'feed') return;
    var form = document.getElementById('post-form');
    if (form) form.onsubmit = async function (e) {
      e.preventDefault();
      var body = document.getElementById('post-body').value.trim();
      if (!body) return;
      var btn = document.getElementById('post-send');
      btn.disabled = true;
      try {
        await api('/rest/v1/posts', {
          method: 'POST',
          headers: { Prefer: 'return=minimal' },
          body: JSON.stringify({ hood_id: state.profile.active_hood_id, author_id: state.session.user_id, body: body, category: document.getElementById('post-cat').value })
        });
        document.getElementById('post-body').value = '';
        await loadFeed();
        renderApp();
        toast('Paylaşımın mahallene eklendi.');
      } catch (err) { toast(err.message || 'Paylaşım gönderilemedi.'); btn.disabled = false; }
    };
    document.querySelectorAll('[data-comments]').forEach(function (b) {
      b.onclick = function () { loadComments(b.dataset.comments); };
    });
    document.querySelectorAll('[data-report]').forEach(function (b) {
      b.onclick = async function () {
        var reason = prompt('Şikâyet nedeni (kısa yaz):');
        if (!reason) return;
        try {
          await api('/rest/v1/reports', { method: 'POST', body: JSON.stringify({ reporter_id: state.session.user_id, target_type: 'post', target_id: b.dataset.report, reason: reason }) });
          toast('Şikâyetin moderasyona iletildi.');
        } catch (err) { toast(err.message || 'Şikâyet gönderilemedi.'); }
      };
    });
    document.querySelectorAll('[data-cform]').forEach(function (f) {
      f.onsubmit = async function (e) {
        e.preventDefault();
        var id = f.dataset.cform;
        var input = f.querySelector('[data-cinput]');
        var body = input.value.trim();
        if (!body) return;
        try {
          await api('/rest/v1/comments', { method: 'POST', body: JSON.stringify({ post_id: id, author_id: state.session.user_id, body: body }) });
          input.value = '';
          await loadComments(id);
        } catch (err) { toast(err.message || 'Yorum gönderilemedi.'); }
      };
    });
  }

  // ------------------------------------------------------------------
  // işletmeler
  // ------------------------------------------------------------------
  async function loadBusinesses() {
    state.businesses.loading = true;
    try {
      state.businesses.rows = await api('/rest/v1/businesses?select=id,name,kind,address_public,verified&hood_id=eq.' + encodeURIComponent(state.profile.active_hood_id) + '&status=eq.active&order=name');
    } catch (e) { state.businesses.error = e.message; }
    state.businesses.loading = false;
  }
  function renderBusinesses() {
    var b = state.businesses;
    return '<div class="prod-grid"><div class="prod-stack"><div><p class="prod-eyebrow">' + esc(state.feed.hoodName || 'Mahallen') + '</p><h1 class="prod-title">İşletmeler</h1>' +
      '<p class="prod-sub">Mahallendeki doğrulanmış işletmeler. Tüm işletme hesapları ve modüller ücretsizdir.</p></div>' +
      '<section class="prod-card"><h2>Mahalle işletmeleri</h2>' +
      (b.error ? '<p class="prod-error">' + esc(b.error) + '</p>' : '') +
      (b.loading ? '<div class="prod-empty">Yükleniyor…</div>' :
        b.rows.length ? b.rows.map(function (x) {
          return '<div class="prod-biz"><span class="prod-biz-ic">' + (x.kind === 'Kafe' ? '☕' : x.kind === 'Berber' ? '💈' : '🏪') + '</span>' +
            '<div class="prod-biz-b"><b>' + esc(x.name) + (x.verified ? ' <span class="prod-badge">Doğrulanmış</span>' : '') + '</b><small>' + esc(x.kind) + '</small></div></div>';
        }).join('') : '<div class="prod-empty"><b>Henüz işletme yok</b>İşletme sahipleri ücretsiz hesapla başvurabilir.</div>') +
      '</section></div><aside class="prod-side"><section class="prod-card"><h2>Ücretsiz</h2><p class="prod-sub" style="margin:0">İşletme hesabı, web sitesi ve tüm modüller ücretsizdir. Reklam veya komisyon alınmaz.</p></section></aside></div>';
  }

  // ------------------------------------------------------------------
  // profil
  // ------------------------------------------------------------------
  function renderProfile() {
    var p = state.profile;
    var email = state.user && state.user.email ? state.user.email : '';
    var masked = email ? email.replace(/^(.)(.*)(@.*)$/, function (_, a, b, c) { return a + '***' + c; }) : '—';
    return '<div class="prod-grid"><div class="prod-stack"><div><p class="prod-eyebrow">Hesap</p><h1 class="prod-title">Profil</h1></div>' +
      '<section class="prod-card"><div class="prod-profile-h"><span class="prod-avatar">' + esc(initials(p.display_name)) + '</span>' +
        '<div><b>' + esc(p.display_name) + '</b><div style="margin-top:4px"><span class="prod-badge">Doğrulanmış e-posta</span></div></div></div>' +
        '<div class="prod-kv" style="margin-top:16px"><span>Kullanıcı no</span><b>' + esc(p.user_no) + '</b>' +
          '<span>E-posta</span><b>' + esc(masked) + '</b>' +
          '<span>Mahalle</span><b>' + esc(state.feed.hoodName || '—') + '</b>' +
          '<span>Toplanan veri</span><b>E-posta · mahalle · kullanıcı no</b></div>' +
        '<p class="prod-note">Telefon, adres, konum, fotoğraf ve gerçek isim istenmez. Profil fotoğrafı bilinçli olarak yoktur.</p></section>' +
      '<section class="prod-card"><h2>Hesap</h2><div class="prod-row"><button class="prod-btn ghost" id="signout">' + icon('out', 14) + ' Çıkış yap</button></div></section>' +
      '</div><aside class="prod-side"><section class="prod-card"><h2>Mahalle değiştir</h2><p class="prod-sub" style="margin:0 0 10px">Başka bir mahalleye geçmek için yeni mahalle seç.</p><button class="prod-btn ghost sm" id="change-hood">Mahalle seç</button></section></aside></div>';
  }

  function bindProfile() {}
  function signOut() {
    clearSession();
    state.consentChecked = false;
    history.replaceState(null, '', location.pathname);
    renderLanding();
    toast('Çıkış yapıldı.');
  }

  // ------------------------------------------------------------------
  // global event delegation (view değişimlerinden sonra)
  // ------------------------------------------------------------------
  document.addEventListener('click', function (e) {
    var el = e.target.closest('button, [data-join]');
    if (!el) return;
    if (el.id === 'signout') { signOut(); return; }
    if (el.id === 'change-hood') { state.profile.active_hood_id = null; openOnboarding(); return; }
  });

  // render sonrası profil bağlarını yeniden kur
  window.addEventListener('popstate', function () {
    if (!state.session) {
      if (authRequested()) renderAuth(); else renderLanding();
    }
  });

  var _renderApp = renderApp;
  renderApp = function () { _renderApp(); if (state.view === 'profile') { var s = document.getElementById('signout'); if (s) s.onclick = signOut; var c = document.getElementById('change-hood'); if (c) c.onclick = function () { openOnboarding(); }; } };

  boot();
})();
