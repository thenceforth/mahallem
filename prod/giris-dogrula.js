(function () {
  "use strict";
  var params = new URLSearchParams(location.search);
  var token = params.get("token_hash") || params.get("token") || "";
  var type = params.get("type") || "magiclink";
  var tokenEl = document.getElementById("verify-token");
  var typeEl = document.getElementById("verify-type");
  var err = document.getElementById("verify-error");
  var btn = document.getElementById("verify-submit");
  if (!token || !/^[A-Za-z0-9_-]{20,}$/.test(token)) {
    if (err) err.style.display = "block";
    if (btn) btn.disabled = true;
    return;
  }
  if (tokenEl) tokenEl.value = token;
  if (typeEl) typeEl.value = type;
})();
