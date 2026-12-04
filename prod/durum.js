(function () {
  "use strict";
  var box = document.getElementById("health-status");
  if (!box) return;
  fetch("/api/health", { cache: "no-store", credentials: "same-origin" })
    .then(function (r) { return r.json().then(function (j) { return { ok: r.ok, data: j }; }); })
    .then(function (res) {
      var dot = box.querySelector(".corp-status-dot");
      var title = box.querySelector("b");
      var note = box.querySelector("small");
      if (res.ok && res.data && res.data.ok) {
        if (dot) dot.classList.add("on");
        if (title) title.textContent = "Çalışıyor";
        if (note) note.textContent = "Uygulama API’si yanıt veriyor. Son kontrol: " + new Date().toLocaleTimeString("tr-TR");
      } else {
        if (title) title.textContent = "Durum doğrulanamadı";
        if (note) note.textContent = "Şu anda sağlık kontrolüne ulaşılamıyor. Lütfen daha sonra tekrar dene.";
      }
    })
    .catch(function () {
      var title = box.querySelector("b");
      var note = box.querySelector("small");
      if (title) title.textContent = "Durum doğrulanamadı";
      if (note) note.textContent = "Şu anda sağlık kontrolüne ulaşılamıyor. Lütfen daha sonra tekrar dene.";
    });
})();
