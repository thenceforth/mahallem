(function () {
  'use strict';
  var form = document.getElementById('recovery-form');
  var err = document.getElementById('rc-error');
  var btn = document.getElementById('rc-submit');
  function showError(text) { err.hidden = false; err.textContent = text; }
  form.addEventListener('submit', async function (e) {
    e.preventDefault();
    err.hidden = true;
    var email = document.getElementById('rc-email').value.trim();
    var contact = document.getElementById('rc-contact').value.trim();
    var details = document.getElementById('rc-details').value.trim();
    if (!email || email.indexOf('@') < 1) return showError('Kayıtlı e-posta adresini gir.');
    if (!details || details.length < 20) return showError('Durumu en az 20 karakterle açıkla.');
    if (!document.getElementById('rc-consent').checked) return showError('Devam etmek için bilgilendirme onayını işaretle.');
    btn.disabled = true; btn.textContent = 'Gönderiliyor…';
    try {
      var ts = (window.turnstile && window.turnstile.getResponse && window.turnstile.getResponse()) || document.querySelector('[name="cf-turnstile-response"]');
      if (!ts || !ts.value) { showError('Güvenlik doğrulaması tamamlanıyor; birkaç saniye sonra tekrar dene.'); btn.disabled = false; btn.textContent = 'Kurtarma talebi gönder'; return; }
      var res = await fetch('/api/account-recovery', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: email,
          contact_email: contact,
          user_no: document.getElementById('rc-userno').value.trim(),
          display_name: document.getElementById('rc-name').value.trim(),
          hood: document.getElementById('rc-hood').value.trim(),
          issue: document.getElementById('rc-issue').value,
          details: details,
          consent: true,
          turnstile_token: ts.value,
          website: document.getElementById('rc-website').value
        })
      });
      var data = await res.json().catch(function () { return {}; });
      if (!res.ok) throw new Error(data.error || 'Talep gönderilemedi.');
      document.getElementById('rc-reference').textContent = data.reference || 'Alındı';
      document.getElementById('recovery-form-wrap').hidden = true;
      document.getElementById('recovery-success').hidden = false;
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (ex) {
      showError(ex.message || 'Talep gönderilemedi.');
      btn.disabled = false; btn.textContent = 'Kurtarma talebi gönder';
    }
  });
})();
