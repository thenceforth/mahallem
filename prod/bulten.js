(function () {
  var params = new URLSearchParams(location.search);
  var status = params.get('durum');
  var title = document.getElementById('bulten-title');
  var text = document.getElementById('bulten-text');
  var messages = {
    onaylandi: ['Aboneliğin onaylandı.', 'Mahallemiz bültenine hoş geldin. Bir sonraki tanıtım e-postasını kaçırma.'],
    ayrildi: ['Abonelikten çıktın.', 'Artık bülten e-postası almayacaksın. Fikrini değiştirirsen ana sayfadan yeniden abone olabilirsin.'],
    hata: ['Bağlantı geçersiz.', 'Onay bağlantısının süresi dolmuş veya daha önce kullanılmış olabilir.']
  };
  var m = messages[status];
  if (m) { title.textContent = m[0]; text.textContent = m[1]; if (status === 'hata') text.classList.add('bulten-error'); }
  else { title.textContent = 'Mahallemiz bülteni'; text.textContent = 'Ana sayfadaki bülten formundan abone olabilirsin.'; }
})();
