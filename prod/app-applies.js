(function () {
  'use strict';
  // applies modülü. app.js içinden window.MHMods.applies(ctx) ile kurulur.
  window.MHMods = window.MHMods || {};
  window.MHMods.applies = function (ctx) {
    var isVerifiedResident = ctx.isVerifiedResident, setPendingAccount = ctx.setPendingAccount, clearPendingAccount = ctx.clearPendingAccount, esc = ctx.esc, icon = ctx.icon, toast = ctx.toast, api = ctx.api, loadProfile = ctx.loadProfile, renderApp = ctx.renderApp, go = ctx.go, uploadInstitutionDocument = ctx.uploadInstitutionDocument, state = ctx.state;
    function municipalEmailDomain() {
      var email = state.user && state.user.email ? String(state.user.email).toLowerCase() : '';
      var at = email.lastIndexOf('@');
      return at > 0 ? email.slice(at + 1) : '';
    }
    function isMunicipalDomainEmail() {
      var d = municipalEmailDomain();
      var u = state.user || {};
      if (!u.email_confirmed_at && !u.confirmed_at) return false;
      return /\.bel\.tr$/.test(d) || /\.bld\.tr$/.test(d) || /\.bel\.gov\.tr$/.test(d);
    }

    async function openInstitutionApply(kind) {
      state.pendingAccount = kind;
      setPendingAccount(kind);
      state.inst.kind = kind;
      state.inst.done = false;
      state.inst.auto = kind === 'belediye' && isMunicipalDomainEmail();
      state.inst.autoApproved = false;
      state.inst.error = '';
      state.inst.loading = true;
      state.view = 'institutionApply';
      renderApp();
      try {
        var h = await api('/rest/v1/hoods?select=id,il,ilce,name&id=eq.' + encodeURIComponent(state.profile.active_hood_id));
        state.inst.hood = h && h[0] ? h[0] : null;
        state.inst.form.name = kind === 'belediye'
          ? ((state.inst.hood && state.inst.hood.ilce) ? state.inst.hood.ilce + ' Belediyesi' : '')
          : ((state.inst.hood && state.inst.hood.name) ? state.inst.hood.name + ' Mahallesi Muhtarlığı' : '');
      } catch (e) {
        state.inst.error = e.message || 'Mahalle bilgisi alınamadı.';
      } finally {
        state.inst.loading = false;
        renderApp();
      }
    }

    function renderInstitutionApply() {
      var i = state.inst;
      var label = i.kind === 'belediye' ? 'Belediye' : 'Muhtar';
      if (i.loading) return '<div class="prod-card"><div class="prod-empty">Başvuru hazırlanıyor…</div></div>';
      if (i.done) {
        return '<div class="prod-account-band" style="padding-top:20px"><div class="prod-account-card" style="max-width:620px;margin:0 auto;text-align:center">' +
          '<span class="prod-account-ic" style="margin:0 auto 12px">' + icon('check', 22) + '</span>' +
          '<h2>' + (i.autoApproved ? esc(label) + ' hesabın açıldı' : esc(label) + ' başvurun alındı') + '</h2>' +
          '<p>' + (i.autoApproved ? 'Resmî belediye e-posta alan adın doğrulandı. Hesabın otomatik onaylandı; artık resmî kanal olarak kullanabilirsin.' : 'Yetki belgen platform incelemesine düştü. Onaylandığında ' + esc(label.toLowerCase()) + ' hesabın açılır ve resmî kanal olarak kullanılabilir.') + '</p>' +
          '<div class="prod-row" style="justify-content:center;margin-top:14px"><button class="prod-btn" data-inst-profile="1">Profile git</button>' +
          '<button class="prod-btn ghost" data-inst-home="1">Akışa dön</button></div></div></div>';
      }
      var hood = i.hood || {};
      return '<div class="prod-business-apply">' +
        '<button type="button" class="prod-back" data-nav-back="1" data-inst-back="1"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg><span>Geri</span></button>' +
        '<p class="prod-eyebrow" style="margin-top:16px">Sakin hesabı doğrulandı</p>' +
        '<h1 class="prod-title">' + esc(label) + ' hesabı açılışı</h1>' +
        '<p class="prod-sub">Bu hesap yalnızca resmî kanal için kullanılır. ' + (i.auto ? 'Resmî belediye e-posta alan adın algılandı; yetki belgesi istemiyoruz. Başvurun otomatik onaylanacak.' : 'Önce sakin olarak kayıtlı olduğun kontrol edildi; şimdi kurum bilgilerini ve yetki belgeni yükle.') + '</p>' +
        (i.error ? '<p class="prod-error" style="margin-top:12px">' + esc(i.error) + '</p>' : '') +
        '<section class="prod-card" style="margin-top:16px"><form id="inst-form">' +
          '<label class="prod-field"><span>' + esc(label) + ' adı</span><input class="prod-input" id="inst-name" maxlength="120" required value="' + esc(i.form.name) + '" placeholder="' + (i.kind === 'belediye' ? 'Örn. Kadıköy Belediyesi' : 'Örn. Caferağa Mahallesi Muhtarlığı') + '"></label>' +
          '<div class="prod-kv" style="margin:12px 0"><span>İl</span><b>' + esc(hood.il || '—') + '</b><span>İlçe</span><b>' + esc(hood.ilce || '—') + '</b>' +
            (i.kind === 'muhtar' ? '<span>Mahalle</span><b>' + esc(hood.name || '—') + '</b>' : '') + '</div>' +
          (i.auto
            ? '<div class="prod-note" style="color:var(--prod-brand);font-weight:600;margin:10px 0">✓ ' + esc(municipalEmailDomain()) + ' alan adı resmî belediye e-postası olarak doğrulandı. Belge gerekmiyor.</div>' +
              '<label class="prod-field"><span>Yetki belgesi <small>isteğe bağlı · PDF, JPG veya PNG · en fazla 5 MB</small></span>' +
              '<input class="prod-input" type="file" id="inst-doc" accept="application/pdf,image/jpeg,image/png"></label>' +
              '<p class="prod-note">İstersen belgeyi yine de ekleyebilirsin; otomatik onay için gerekli değil.</p>'
            : '<label class="prod-field"><span>Yetki belgesi <small>PDF, JPG veya PNG · en fazla 5 MB</small></span>' +
              '<input class="prod-input" type="file" id="inst-doc" accept="application/pdf,image/jpeg,image/png" required></label>' +
              '<p class="prod-note">Belge özel kasada tutulur; herkese açık değildir. Yalnızca platform yetkilisi inceleyebilir.</p>') +
          '<div class="prod-row"><button class="prod-btn" type="submit">' + (i.auto ? 'Belediyemi otomatik onayla' : 'Belgeyi gönder ve başvur') + '</button>' +
            '<button class="prod-btn ghost" type="button" data-inst-back="1">Vazgeç</button></div>' +
        '</form></section></div>';
    }

    async function submitInstitutionApplication() {
      var name = document.getElementById('inst-name').value.trim();
      var fileEl = document.getElementById('inst-doc');
      var file = fileEl && fileEl.files ? fileEl.files[0] : null;
      var auto = state.inst.kind === 'belediye' && isMunicipalDomainEmail();
      if (!name || name.length < 2) { toast('Kurum adı en az 2 karakter olmalı.'); return; }
      if (!file && !auto) { toast('Yetki belgesini yükle.'); return; }
      var btn = document.querySelector('#inst-form button[type="submit"]');
      btn.disabled = true;
      state.inst.error = '';
      try {
        var path = '';
        if (file) {
          btn.textContent = 'Belge yükleniyor…';
          path = await uploadInstitutionDocument(file);
        }
        btn.textContent = auto ? 'Otomatik onaylanıyor…' : 'Başvuru gönderiliyor…';
        await api('/rest/v1/rpc/apply_institution', {
          method: 'POST',
          body: JSON.stringify({ p_kind: state.inst.kind, p_name: name, p_document_path: path })
        });
        state.inst.done = true;
        state.inst.autoApproved = auto;
        clearPendingAccount();
        if (auto) {
          try { await loadProfile(); } catch (e) {}
        }
        renderApp();
        toast(auto ? 'Belediye hesabın otomatik onaylandı.' : 'Başvurun alındı; yetki belgesi incelenecek.');
      } catch (err) {
        state.inst.error = err.message || 'Başvuru gönderilemedi.';
        renderApp();
      }
    }

    function bindInstitutionApply() {
      document.querySelectorAll('[data-inst-back]').forEach(function (b) {
        b.onclick = function () { clearPendingAccount(); go('profile'); };
      });
      document.querySelectorAll('[data-inst-profile]').forEach(function (b) {
        b.onclick = function () { go('profile'); };
      });
      document.querySelectorAll('[data-inst-home]').forEach(function (b) {
        b.onclick = function () { go('feed'); };
      });
      var form = document.getElementById('inst-form');
      if (form) form.onsubmit = function (e) { e.preventDefault(); submitInstitutionApplication(); };
    }

    function openVerificationApply() {
      if (isVerifiedResident()) { state.view = 'profile'; renderApp(); return; }
      if (state.profile && state.profile.verification && state.profile.verification.status === 'pending') {
        state.view = 'profile'; renderApp(); return;
      }
      state.verify.error = '';
      state.view = 'verificationApply';
      renderApp();
    }

    function renderVerificationApply() {
      return '<div class="prod-business-apply"><button type="button" class="prod-back" data-nav-back="1" data-verify-back="1"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg><span>Geri</span></button>' +
        '<p class="prod-eyebrow" style="margin-top:16px">Onaylı sakin</p><h1 class="prod-title">Onaylı sakin başvurusu</h1>' +
        '<p class="prod-sub">Onaylı sakinler mahalle akışına gönderi ve yorum yazabilir. Başvurunda adres, telefon veya belge istemiyoruz; mahallede yaşadığını kısaca beyan etmen yeterli.</p>' +
        (state.verify.error ? '<p class="prod-error" style="margin-top:12px">' + esc(state.verify.error) + '</p>' : '') +
        '<section class="prod-card" style="margin-top:16px"><form id="verify-form">' +
          '<label class="prod-field"><span>Kısa beyan <small>en az 10 karakter</small></span>' +
            '<textarea class="prod-textarea" id="verify-note" maxlength="600" minlength="10" rows="4" required placeholder="Mahallende ne zamandır yaşadığını kısaca yazabilirsin."></textarea></label>' +
          '<p class="prod-note">Başvurun platform yöneticisi tarafından incelenir. Onaylanınca hesabın onaylı sakin olur ve akışa yazabilirsin.</p>' +
          '<div class="prod-row"><button class="prod-btn" type="submit">Başvuruyu gönder</button><button class="prod-btn ghost" type="button" data-verify-back="1">Vazgeç</button></div>' +
        '</form></section></div>';
    }

    async function submitResidentVerification() {
      var note = document.getElementById('verify-note').value.trim();
      if (note.length < 10) { toast('En az 10 karakterlik kısa bir beyan yaz.'); return; }
      var btn = document.querySelector('#verify-form button[type="submit"]');
      btn.disabled = true; btn.textContent = 'Gönderiliyor…';
      state.verify.error = '';
      try {
        await api('/rest/v1/rpc/apply_resident_verification', {
          method: 'POST',
          body: JSON.stringify({ p_note: note })
        });
        await loadProfile();
        state.view = 'profile';
        renderApp();
        toast('Başvurun alındı; incelenecek.');
      } catch (err) {
        state.verify.error = err.message || 'Başvuru gönderilemedi.';
        renderApp();
      }
    }

    function bindVerificationApply() {
      document.querySelectorAll('[data-verify-back]').forEach(function (b) {
        b.onclick = function () { go('profile'); };
      });
      var form = document.getElementById('verify-form');
      if (form) form.onsubmit = function (e) { e.preventDefault(); submitResidentVerification(); };
    }

    return { openInstitutionApply: openInstitutionApply, renderInstitutionApply: renderInstitutionApply, bindInstitutionApply: bindInstitutionApply, openVerificationApply: openVerificationApply, renderVerificationApply: renderVerificationApply, bindVerificationApply: bindVerificationApply };
  };
})();
