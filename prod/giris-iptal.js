(function () {
  var params = new URLSearchParams(location.search);
  var token = params.get('token') || '';
  var btn = document.getElementById('reject-button');
  var err = document.getElementById('reject-error');
  var result = document.getElementById('reject-result');
  if (!token || !/^[0-9a-f-]{36}$/i.test(token)) {
    if (btn) btn.disabled = true;
    if (err) { err.textContent = 'Bağlantı eksik veya geçersiz. Lütfen e-postadaki bağlantıyı yeniden açın.'; err.style.display = 'block'; }
    return;
  }
  btn.onclick = async function () {
    btn.disabled = true; btn.textContent = 'İşleniyor…';
    try {
      var res = await fetch('/api/auth/reject', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ token: token }) });
      var data = {}; try { data = await res.json(); } catch (e) {}
      if (!res.ok) throw new Error(data.error || 'İşlem tamamlanamadı.');
      btn.style.display = 'none';
      result.textContent = data.message || 'Bildiriminiz alındı.';
      result.style.display = 'block';
    } catch (e) {
      btn.disabled = false; btn.textContent = 'Bu ben değilim';
      err.textContent = e.message || 'İşlem tamamlanamadı.'; err.style.display = 'block';
    }
  };
})();
