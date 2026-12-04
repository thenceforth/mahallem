(function () {
  var hash = location.hash || '';
  if (hash.indexOf('access_token=') >= 0) {
    try { localStorage.setItem('mh.reset.pending.v1', '1'); } catch (e) {}
  }
  location.replace('/' + hash);
})();