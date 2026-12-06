/* Tema: açık/koyu. Sayfa boyanmadan önce çalışır (başta yükleme titremesini önler).
   Tercih localStorage 'mh.prod.theme' ('light' | 'dark'); kayıtlı tercih yoksa sistem ayarı izlenir. */
(function () {
  var KEY = 'mh.prod.theme';
  var de = document.documentElement;
  function stored() { try { var v = localStorage.getItem(KEY); return v === 'dark' || v === 'light' ? v : null; } catch (e) { return null; } }
  function system() { try { return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'; } catch (e) { return 'light'; } }
  function current() { return stored() || system(); }
  function syncMeta(t) {
    try {
      var m = document.querySelector('meta[name="theme-color"]');
      if (m) m.setAttribute('content', t === 'dark' ? '#0F1713' : '#1B5E4A');
    } catch (e) {}
  }
  function apply(t) {
    de.setAttribute('data-theme', t);
    syncMeta(t);
    var btns = document.querySelectorAll('[data-theme-toggle]');
    for (var i = 0; i < btns.length; i++) {
      btns[i].setAttribute('aria-pressed', t === 'dark' ? 'true' : 'false');
      btns[i].setAttribute('title', t === 'dark' ? 'Açık moda geç' : 'Koyu moda geç');
      btns[i].setAttribute('aria-label', t === 'dark' ? 'Açık moda geç' : 'Koyu moda geç');
    }
  }
  var SUN = '<svg class="theme-ic-sun" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>';
  var MOON = '<svg class="theme-ic-moon" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>';
  function html(extraClass) {
    var t = current();
    var label = t === 'dark' ? 'Açık moda geç' : 'Koyu moda geç';
    return '<button type="button" class="theme-toggle' + (extraClass ? ' ' + extraClass : '') + '" data-theme-toggle="1" aria-pressed="' + (t === 'dark') + '" aria-label="' + label + '" title="' + label + '">' + SUN + MOON + '</button>';
  }
  try { var q = /[?&]theme=(dark|light)\b/.exec(location.search); if (q) localStorage.setItem(KEY, q[1]); } catch (e) {}
  apply(current());
  document.addEventListener('click', function (e) {
    var b = e.target && e.target.closest ? e.target.closest('[data-theme-toggle]') : null;
    if (!b) return;
    e.preventDefault();
    var next = current() === 'dark' ? 'light' : 'dark';
    try { localStorage.setItem(KEY, next); } catch (x) {}
    apply(next);
  });
  try {
    var mq = window.matchMedia('(prefers-color-scheme: dark)');
    var onChange = function () { if (!stored()) apply(system()); };
    if (mq.addEventListener) mq.addEventListener('change', onChange); else if (mq.addListener) mq.addListener(onChange);
  } catch (e) {}
  window.addEventListener('storage', function (e) { if (e.key === KEY) apply(current()); });
  window.MHTheme = { html: html, apply: apply, current: current };
})();
