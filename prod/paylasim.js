/* Mahallemiz — herkese açık paylaşım sayfası. Yalnızca paylaşımın kendisi görünür; yorumlar ve kişi bilgileri görünmez. */
(function () {
  'use strict';
  var CFG = window.MH_CONFIG || {};
  var id = new URLSearchParams(location.search).get('id') || '';
  var host = document.getElementById('share-post');
  var CAT = { sohbet: 'Sohbet', duyuru: 'Duyuru', etkinlik: 'Etkinlik', yardim: 'Yardım', kayip: 'Kayıp', anket: 'Anket', soru: 'Soru' };
  var DONE = { kayip: 'Bulundu', yardim: 'Yardım alındı', soru: 'Cevaplandı', duyuru: 'Çözüldü', sohbet: 'Çözüldü' };
  function esc(v) { return String(v == null ? '' : v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function loggedIn() { try { return !!localStorage.getItem('mh.prod.session.v1'); } catch (e) { return false; } }
  function when(iso) { if (!iso) return ''; var d = new Date(iso); return isNaN(d) ? '' : d.toLocaleString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' }); }
  function initials(n) { return String(n || '?').trim().split(/\s+/).slice(0, 2).map(function (w) { return w.charAt(0); }).join('').toLocaleUpperCase('tr-TR'); }
  function fail(t) { host.innerHTML = '<section class="prod-card share-card"><div class="prod-empty"><b>Paylaşım bulunamadı</b>' + esc(t) + '<div class="share-cta"><a class="prod-btn" href="./">Mahallemiz’e git</a></div></div></section>'; }

  async function load() {
    if (!/^[0-9a-f-]{36}$/i.test(id)) { fail('Bağlantı eksik ya da hatalı.'); return; }
    try {
      var res = await fetch(CFG.supabaseUrl.replace(/\/$/, '') + '/rest/v1/rpc/public_post', {
        method: 'POST', headers: { apikey: CFG.supabaseKey, 'Content-Type': 'application/json' }, body: JSON.stringify({ p_post_id: id })
      });
      if (!res.ok) throw new Error('Paylaşım açılamadı.');
      var p = await res.json();
      if (!p || !p.id) throw new Error('Bu paylaşım kaldırılmış ya da artık yayında değil.');
      render(p);
    } catch (e) { fail(e.message || 'Paylaşım açılamadı.'); }
  }

  function render(p) {
    var org = p.institution_name || p.business_name;
    var name = org || p.author_display || 'Komşu';
    var badge = p.institution_name ? '<span class="prod-verify-badge">✓ Resmî</span>' : p.business_name ? '<span class="prod-verify-badge">✓ Onaylı işletme</span>' : (p.author_verified ? '<span class="prod-verify-badge">✓ Onaylı sakin</span>' : '');
    var avatarUrl = p.institution_avatar_url || p.business_avatar_url;
    var avatar = avatarUrl ? '<img src="' + esc(avatarUrl) + '" alt="">' : esc(initials(name));
    var place = [p.hood_name, p.hood_ilce, p.hood_il].filter(Boolean).join(', ');
    var cat = p.category || 'sohbet';
    var poll = '';
    if (Array.isArray(p.poll_options) && p.poll_options.length) {
      var counts = Array.isArray(p.poll_counts) ? p.poll_counts.map(Number) : [];
      var total = counts.reduce(function (a, b) { return a + (b || 0); }, 0);
      poll = '<div class="share-poll"><small>' + total + ' oy</small>' + p.poll_options.map(function (o, i) {
        var pct = total ? Math.round((counts[i] || 0) / total * 100) : 0;
        return '<div class="share-poll-row"><span class="share-poll-bar" style="width:' + pct + '%"></span><span>' + esc(o) + '</span><b>%' + pct + '</b></div>';
      }).join('') + '</div>';
    }
    var event = cat === 'etkinlik' && (p.event_at || p.event_place)
      ? '<p class="share-event">📅 ' + esc(when(p.event_at)) + (p.event_place ? ' · 📍 ' + esc(p.event_place) : '') + '</p>' : '';
    var confirms = Number(p.confirm_count) || 0;
    var open = loggedIn()
      ? '<a class="prod-btn" href="/?post=' + encodeURIComponent(p.id) + '">Mahallemiz’de aç ve yorumları gör</a>'
      : '<a class="prod-btn" href="./">Mahallemiz’e ücretsiz katıl</a>';
    document.title = name + ': ' + String(p.body || '').slice(0, 60) + ' · Mahallemiz';
    host.innerHTML = '<article class="prod-card share-card">' +
      '<div class="share-head"><span class="share-avatar">' + avatar + '</span><div><b>' + esc(name) + '</b> ' + badge +
      '<small>' + esc(place) + ' · ' + esc(when(p.created_at)) + '</small></div></div>' +
      '<div class="share-tags"><span class="prod-post-cat prod-post-cat--' + esc(cat) + '">' + esc(CAT[cat] || cat) + '</span>' +
      (p.resolved_at ? '<span class="prod-post-resolved">✓ ' + esc(DONE[cat] || 'Çözüldü') + '</span>' : '') +
      (confirms ? '<span class="share-confirm">🙏 ' + confirms + ' komşu teşekkür etti</span>' : '') + '</div>' +
      '<div class="share-body">' + esc(p.body || '') + '</div>' + event + poll +
      '<div class="share-foot"><p>Yorumlar yalnızca Mahallemiz’deki komşulara açıktır.</p>' + open + '</div>' +
      '</article>' +
      '<p class="share-about"><b>Mahallemiz</b> — mahallendeki duyuruları, etkinlikleri ve komşu paylaşımlarını tek yerde gör. Ücretsiz, reklamsız.</p>';
    var join = document.getElementById('share-join');
    if (join && loggedIn()) { join.textContent = 'Mahallemiz’e dön'; }
  }
  load();
})();
