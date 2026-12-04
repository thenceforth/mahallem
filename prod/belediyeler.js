(function () {
  var form = document.getElementById('mun-lead-form');
  if (!form) return;
  var status = document.getElementById('lead-status');
  var btn = document.getElementById('lead-submit');
  form.addEventListener('submit', async function (e) {
    e.preventDefault();
    var ts = (window.turnstile && window.turnstile.getResponse && window.turnstile.getResponse()) || document.querySelector('[name="cf-turnstile-response"]');
    if (!ts || !ts.value) { status.textContent = 'Güvenlik doğrulaması tamamlanıyor; birkaç saniye sonra tekrar dene.'; status.style.display = 'block'; return; }
    var data = {
      kind: document.getElementById('lead-kind').value,
      name: document.getElementById('lead-name').value.trim(),
      il: document.getElementById('lead-il').value.trim(),
      ilce: document.getElementById('lead-ilce').value.trim(),
      contact_name: document.getElementById('lead-contact').value.trim(),
      email: document.getElementById('lead-email').value.trim(),
      phone: document.getElementById('lead-phone').value.trim(),
      note: document.getElementById('lead-note').value.trim(),
      consent: document.getElementById('lead-consent').checked,
      turnstile_token: ts.value,
      website: document.getElementById('lead-website').value
    };
    btn.disabled = true; btn.textContent = 'Gönderiliyor…';
    status.style.display = 'none';
    try {
      var res = await fetch('/api/institution-lead', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
      var out = {}; try { out = await res.json(); } catch (err) {}
      if (!res.ok) throw new Error(out.error || 'Başvuru gönderilemedi.');
      form.reset();
      status.textContent = 'Başvurunuz alındı. Ekibimiz resmî e-posta üzerinden iletişime geçecek.';
      status.style.display = 'block';
      status.style.background = '#E7F1EA'; status.style.borderColor = '#CFE3D6'; status.style.color = '#16694C';
    } catch (err) {
      status.textContent = err.message || 'Başvuru gönderilemedi.';
      status.style.display = 'block';
      status.style.background = '#FBF1F1'; status.style.borderColor = '#F0CECE'; status.style.color = '#A33131';
    } finally {
      btn.disabled = false; btn.textContent = 'Başvuruyu gönder';
    }
  });
})();
