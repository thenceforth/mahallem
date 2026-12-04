(function () {
  'use strict';
  try {
    if (navigator.doNotTrack === '1' || navigator.globalPrivacyControl) return;
    if (location.pathname.indexOf('/admin') === 0) return;
    var key = 'mh.traffic.sid.v1';
    var sid = null;
    try { sid = localStorage.getItem(key); } catch (e) {}
    if (!sid) {
      sid = window.crypto && window.crypto.randomUUID ? window.crypto.randomUUID() : 's-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 12);
      try { localStorage.setItem(key, sid); } catch (e) {}
    }
    fetch('/api/traffic', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      keepalive: true,
      body: JSON.stringify({ event: 'page_view', path: location.pathname, session_id: sid, referrer: document.referrer || '' })
    }).catch(function () {});
  } catch (e) {}
})();
