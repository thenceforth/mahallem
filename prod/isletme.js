(function () {
  'use strict';
  var CFG = window.MH_CONFIG || {};
  var ROOT = document.getElementById('site-root');

  function esc(v) {
    return String(v == null ? '' : v)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function digits(v) {
    return String(v || '').replace(/[^\d]/g, '');
  }
  function waNumber(v) {
    var d = digits(v);
    if (d.length === 11 && d.charAt(0) === '0') d = '90' + d.slice(1);
    return d;
  }
  function empty(title, text) {
    var robots = document.querySelector('meta[name="robots"]');
    if (robots) robots.setAttribute('content', 'noindex, follow');
    ROOT.innerHTML = '<section class="site-empty"><h1>' + esc(title) + '</h1><p>' + esc(text) + '</p>' +
      '<a class="prod-btn" href="./">Mahallemiz’e git</a></section>';
  }

  async function appendCatalog(slug) {
    try {
      var res = await fetch(CFG.supabaseUrl.replace(/\/$/, '') + '/rest/v1/rpc/public_business_catalog', {
        method: 'POST',
        headers: { apikey: CFG.supabaseKey, 'Content-Type': 'application/json' },
        body: JSON.stringify({ p_slug: slug })
      });
      var cat = await res.json().catch(function () { return null; });
      if (!res.ok || !cat) return;
      var host = ROOT.querySelector('.site-panel');
      var parent = host && host.parentNode;
      if (!parent) return;
      var html = '';
      if (cat.promos && cat.promos.length) {
        html += '<section class="site-panel" style="grid-column:1/-1"><h2>Kampanyalar</h2><div class="site-services">' + cat.promos.map(function (x) {
          return '<div class="site-service"><b>' + esc(x.title) + '</b>' + (x.valid_until ? ' · son gün ' + esc(new Date(x.valid_until + 'T12:00:00').toLocaleDateString('tr-TR')) : '') + (x.description ? '<br>' + esc(x.description) : '') + '</div>';
        }).join('') + '</div></section>';
      }
      if (cat.products && cat.products.length) {
        html += '<section class="site-panel" style="grid-column:1/-1"><h2>Ürün ve fiyatlar</h2><div class="site-services">' + cat.products.map(function (x) {
          var price = x.price_cents == null ? 'Fiyat için sorun' : (Number(x.price_cents) / 100).toLocaleString('tr-TR', { style: 'currency', currency: 'TRY' });
          return '<div class="site-service"><b>' + esc(x.name) + '</b> · ' + esc(price) + (x.available === false ? ' · Tükendi' : '') + (x.description ? '<br>' + esc(x.description) : '') + '</div>';
        }).join('') + '</div></section>';
      }
      if (cat.jobs && cat.jobs.length) {
        var EMP = { tam: 'Tam zamanlı', yari: 'Yarı zamanlı', sezonluk: 'Sezonluk', gunluk: 'Günlük', staj: 'Staj' };
        html += '<section class="site-panel" style="grid-column:1/-1"><h2>Açık pozisyonlar</h2><div class="site-services">' + cat.jobs.map(function (x) {
          return '<div class="site-service"><b>' + esc(x.title) + '</b> · ' + esc(EMP[x.employment] || '') + (x.salary_text ? ' · ' + esc(x.salary_text) : '') + ' · son başvuru ' + esc(new Date(x.expires_at + 'T12:00:00').toLocaleDateString('tr-TR')) + (x.description ? '<br>' + esc(x.description) : '') + '</div>';
        }).join('') + '</div><p style="margin:10px 0 0;color:var(--prod-muted);font-size:13px">Başvurmak için <a href="https://mahallemiz.net/?v=ilanlar">Mahallemiz’e giriş yap</a>; başvurun adın paylaşılmadan iletilir.</p></section>';
      }
      if (html) parent.insertAdjacentHTML('beforeend', html);
    } catch (e) { /* katalog isteğe bağlı */ }
  }

  async function load() {
    var params = new URLSearchParams(location.search);
    var host = location.hostname.toLowerCase();
    var slug = (params.get('slug') || '').trim();
    if (host.endsWith('.mahallemiz.net') && host !== 'www.mahallemiz.net') {
      slug = host.slice(0, -('.mahallemiz.net'.length));
    }
    if (!slug) { empty('İşletme sayfası bulunamadı', 'Bu sayfa için bir işletme adresi belirtilmemiş.'); return; }
    try {
      var res = await fetch(CFG.supabaseUrl.replace(/\/$/, '') + '/rest/v1/rpc/public_business_site', {
        method: 'POST',
        headers: { apikey: CFG.supabaseKey, 'Content-Type': 'application/json' },
        body: JSON.stringify({ p_slug: slug })
      });
      var data = await res.json().catch(function () { return null; });
      if (!res.ok) throw new Error((data && (data.message || data.error)) || 'Sayfa yüklenemedi.');
      if (!data || !data.length) {
        empty('Bu işletme sayfası yayında değil', 'Sayfa henüz yayınlanmamış veya işletme aktif değil.');
        return;
      }
      render(data[0], slug);
      appendCatalog(slug);
    } catch (e) {
      empty('Sayfa yüklenemedi', e.message || 'Lütfen daha sonra tekrar dene.');
    }
  }

  function render(d, slug) {
    var description = String(d.headline || d.description || d.business_name + ' mahalle işletmesi.').replace(/\s+/g, ' ').trim();
    if (description.length > 158) description = description.slice(0, 155).trim() + '…';
    var pageUrl = 'https://' + slug + '.mahallemiz.net/';
    var image = d.cover_url || d.business_avatar || 'https://mahallemiz.net/og-image.png';
    document.title = d.business_name + ' — Mahallemiz';
    function setMeta(selector, value) { var el = document.querySelector(selector); if (el) el.setAttribute('content', value); }
    setMeta('meta[name="description"]', description);
    setMeta('meta[property="og:title"]', d.business_name + ' — Mahallemiz');
    setMeta('meta[property="og:description"]', description);
    setMeta('meta[property="og:url"]', pageUrl);
    setMeta('meta[property="og:image"]', image);
    setMeta('meta[name="twitter:title"]', d.business_name + ' — Mahallemiz');
    setMeta('meta[name="twitter:description"]', description);
    setMeta('meta[name="twitter:image"]', image);
    var canonical = document.getElementById('seo-canonical');
    if (canonical) canonical.setAttribute('href', pageUrl);
    var services = String(d.services || '').split(/\n|,/).map(function (x) { return x.trim(); }).filter(Boolean);
    var gallery = Array.isArray(d.gallery) ? d.gallery : [];
    if (!gallery.length && typeof d.gallery === 'string') {
      try { var parsed = JSON.parse(d.gallery); if (Array.isArray(parsed)) gallery = parsed; } catch (e) { gallery = []; }
    }
    var phone = String(d.phone || '').trim();
    var wa = waNumber(d.whatsapp || d.phone);
    ROOT.innerHTML =
      '<section class="site-card">' +
        (d.cover_url ? '<div class="site-cover"><img src="' + esc(d.cover_url) + '" alt="' + esc(d.business_name) + '"></div>' : '') +
        '<div class="site-brandline">' +
          (d.business_avatar ? '<img class="site-avatar" src="' + esc(d.business_avatar) + '" alt="' + esc(d.business_name) + '">' : '') +
          '<span class="site-kind">' + esc(d.kind || 'Mahalle işletmesi') + '</span>' +
        '</div>' +
        '<h1>' + esc(d.business_name) + '</h1>' +
        '<p class="site-headline">' + esc(d.headline || '') + '</p>' +
        '<div class="site-meta">' +
          (d.address ? '<span>📍 ' + esc(d.address) + '</span>' : '') +
          (d.hours ? '<span>🕘 ' + esc(d.hours) + '</span>' : '') +
          (phone ? '<span>☎ ' + esc(phone) + '</span>' : '') +
        '</div>' +
        '<div class="site-actions">' +
          (phone ? '<a class="prod-btn" href="tel:' + esc(digits(phone)) + '">Telefon et</a>' : '') +
          (wa ? '<a class="prod-btn ghost" href="https://wa.me/' + esc(wa) + '" target="_blank" rel="noopener">WhatsApp’tan yaz</a>' : '') +
        '</div>' +
      '</section>' +
      '<div class="site-sections">' +
        (d.description ? '<section class="site-panel"><h2>Hakkında</h2><p>' + esc(d.description) + '</p></section>' : '') +
        (services.length ? '<section class="site-panel"><h2>Hizmetler</h2><div class="site-services">' +
          services.map(function (s) { return '<div class="site-service">✓ ' + esc(s) + '</div>'; }).join('') + '</div></section>' : '') +
        (gallery.length ? '<section class="site-panel" style="grid-column:1/-1"><h2>Fotoğraflar</h2><div class="site-gallery">' +
          gallery.slice(0, 12).map(function (url) { return '<img src="' + esc(url) + '" alt="' + esc(d.business_name) + '">'; }).join('') + '</div></section>' : '') +
      '</div>' +
      (d.address ? '<div class="site-card" style="padding:16px 20px"><b style="font-size:13px">Adres</b><p style="margin:5px 0 0;color:var(--prod-muted);font-size:13.5px">' + esc(d.address) + '</p></div>' : '');
  }

  load();
})();
