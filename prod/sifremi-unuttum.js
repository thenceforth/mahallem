(function () {
  'use strict';
  var form = document.getElementById('sifre-form');
  var btn = document.getElementById('sifre-submit');
  var err = document.getElementById('sifre-error');
  form.addEventListener('submit', async function (e) {
    e.preventDefault();
    err.hidden = true;
    var email = document.getElementById('sifre-email').value.trim();
    if (!email || email.indexOf('@') < 1) { err.hidden = false; err.textContent = 'Geçerli bir e-posta adresi gir.'; return; }
    btn.disabled = true; btn.textContent = 'Gönderiliyor…';
    try {
      var ts = (window.turnstile && window.turnstile.getResponse && window.turnstile.getResponse()) || document.querySelector('[name="cf-turnstile-response"]');
    if (!ts || !ts.value) { err.hidden = false; err.textContent = 'Güvenlik doğrulaması tamamlanıyor; birkaç saniye sonra tekrar dene.'; btn.disabled = false; btn.textContent = 'Sıfırlama bağlantısı gönder'; return; }
    var res = await fetch('/api/auth/recovery', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: email, turnstile_token: ts.value }) });
      var data = await res.json().catch(function () { return {}; });
      if (!res.ok) throw new Error(data.error || 'Bağlantı gönderilemedi.');
      document.getElementById('sifre-form-wrap').hidden = true;
      document.getElementById('sifre-success').hidden = false;
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (ex) {
      err.hidden = false; err.textContent = ex.message || 'Bağlantı gönderilemedi.';
      btn.disabled = false; btn.textContent = 'Sıfırlama bağlantısı gönder';
    }
  });
})();