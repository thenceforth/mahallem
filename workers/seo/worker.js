const SITE = 'https://mahallemiz.net';
const BRAND = '#16694C';
const INK = '#1B2A22';
const MUTED = '#5F665E';
const LINE = '#E7E0D3';

function esc(v) {
  return String(v == null ? '' : v)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

function trSlug(v) {
  return String(v || '')
    .replace(/İ/g, 'I').replace(/I/g, 'i').replace(/ı/g, 'i')
    .replace(/Ş/g, 'S').replace(/ş/g, 's')
    .replace(/Ğ/g, 'G').replace(/ğ/g, 'g')
    .replace(/Ü/g, 'U').replace(/ü/g, 'u')
    .replace(/Ö/g, 'O').replace(/ö/g, 'o')
    .replace(/Ç/g, 'C').replace(/ç/g, 'c')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

async function rpc(env, name, body) {
  const res = await fetch(env.SUPABASE_URL.replace(/\/$/, '') + '/rest/v1/rpc/' + name, {
    method: 'POST',
    headers: {
      apikey: env.SUPABASE_ANON_KEY,
      Authorization: 'Bearer ' + env.SUPABASE_ANON_KEY,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(body || {})
  });
  if (!res.ok) throw new Error('RPC ' + name + ' failed: ' + res.status);
  return res.json();
}

function style() {
  return `*{box-sizing:border-box}html{-webkit-text-size-adjust:100%}body{margin:0;background:#F7F4EA;color:#1B2A22;font-family:'Segoe UI',Arial,sans-serif;line-height:1.55}a{color:${BRAND};text-decoration:none}a:hover{text-decoration:underline}.top{border-bottom:1px solid ${LINE};background:rgba(247,244,234,.94);position:sticky;top:0;z-index:5;backdrop-filter:blur(12px)}.topin{max-width:1100px;margin:0 auto;padding:14px 20px;display:flex;align-items:center;justify-content:space-between;gap:12px}.brand{display:flex;align-items:center;gap:8px;font-weight:800;font-size:20px;letter-spacing:-.04em;color:${INK}}.brand span{color:${BRAND}}.nav{display:flex;align-items:center;gap:14px;font-size:12px;color:${MUTED}}.btn{display:inline-flex;align-items:center;justify-content:center;gap:7px;border:1px solid transparent;background:${BRAND};color:#fff;border-radius:999px;padding:10px 16px;font-size:12px;font-weight:700;line-height:1}.btn.ghost{background:#fff;color:${BRAND};border-color:${LINE}}.wrap{max-width:1100px;margin:0 auto;padding:0 20px}.crumbs{display:flex;flex-wrap:wrap;gap:6px;padding:22px 0 0;font-size:11px;color:${MUTED}}.crumbs a{color:${MUTED}}.hero{padding:26px 0 18px;border-bottom:1px solid ${LINE}}.eyebrow{display:inline-flex;align-items:center;gap:7px;color:${BRAND};font-size:10px;font-weight:800;letter-spacing:.08em;text-transform:uppercase}.eyebrow:before{content:'';width:7px;height:7px;border-radius:50%;background:${BRAND}}.hero h1{font-size:clamp(30px,5vw,52px);line-height:1.04;letter-spacing:-.055em;margin:10px 0 10px;max-width:850px}.hero p{font-size:15px;color:${MUTED};max-width:760px;margin:0 0 18px}.actions{display:flex;flex-wrap:wrap;gap:8px}.stats{display:flex;flex-wrap:wrap;gap:20px;margin:20px 0 4px}.stat b{display:block;font-size:19px;letter-spacing:-.03em;color:${INK}}.stat span{display:block;font-size:10px;color:${MUTED}}.section{padding:26px 0 6px}.section h2{font-size:22px;letter-spacing:-.035em;margin:0 0 4px}.section .sub{font-size:12px;color:${MUTED};margin:0 0 16px}.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:9px;list-style:none;padding:0;margin:0}.card{display:block;background:#fff;border:1px solid ${LINE};border-radius:13px;padding:12px 13px;box-shadow:0 2px 10px rgba(27,42,34,.04);min-height:64px}.card:hover{border-color:${BRAND};text-decoration:none}.card b{display:block;font-size:13px;color:${INK};letter-spacing:-.015em}.card small{display:block;margin-top:3px;font-size:10px;color:${MUTED}}.pills{display:flex;flex-wrap:wrap;gap:7px;list-style:none;padding:0;margin:0}.pills li{background:#fff;border:1px solid ${LINE};border-radius:999px;padding:7px 11px;font-size:11px;color:${INK}}.cta{margin:28px 0 8px;background:${BRAND};color:#fff;border-radius:18px;padding:22px;display:flex;align-items:center;justify-content:space-between;gap:16px;flex-wrap:wrap}.cta h2{margin:0 0 4px;color:#fff;font-size:20px;letter-spacing:-.03em}.cta p{margin:0;color:rgba(255,255,255,.8);font-size:12px}.cta .btn{background:#fff;color:${BRAND};flex-shrink:0}.footer{border-top:1px solid ${LINE};margin-top:30px;padding:18px 0 30px;display:flex;justify-content:space-between;gap:14px;flex-wrap:wrap;font-size:11px;color:${MUTED}}.footer a{color:${MUTED}}.empty{padding:60px 0;text-align:center}.empty h1{font-size:26px}.empty p{color:${MUTED};font-size:13px}@media(max-width:600px){.nav .hide{display:none}.hero{padding-top:18px}.topin{padding:12px 14px}.wrap{padding:0 14px}.cta{padding:18px}.stats{gap:16px}.card{min-height:0}}`;
}

function pageHtml(opts) {
  const title = opts.title + ' · Mahallemiz';
  const desc = opts.description;
  const canonical = SITE + opts.path;
  const graph = [
    {
      '@type': 'CollectionPage',
      '@id': canonical + '#webpage',
      url: canonical,
      name: opts.title,
      description: desc,
      inLanguage: 'tr-TR',
      isPartOf: { '@type': 'WebSite', name: 'Mahallemiz', url: SITE + '/' }
    },
    {
      '@type': 'BreadcrumbList',
      itemListElement: (opts.breadcrumbs || []).map(function (b, i) {
        return { '@type': 'ListItem', position: i + 1, name: b.name, item: SITE + b.path };
      })
    }
  ];
  return '<!doctype html><html lang="tr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' +
    '<title>' + esc(title) + '</title><meta name="description" content="' + esc(desc) + '">' +
    '<meta name="robots" content="index,follow,max-image-preview:large">' +
    '<link rel="canonical" href="' + esc(canonical) + '">' +
    '<link rel="icon" href="/favicon.svg" type="image/svg+xml">' +
    '<meta property="og:type" content="website"><meta property="og:site_name" content="Mahallemiz">' +
    '<meta property="og:title" content="' + esc(opts.title) + '"><meta property="og:description" content="' + esc(desc) + '">' +
    '<meta property="og:url" content="' + esc(canonical) + '"><meta property="og:image" content="' + SITE + '/og-image.png">' +
    '<meta name="twitter:card" content="summary_large_image"><meta name="theme-color" content="' + BRAND + '">' +
    '<style>' + style() + '</style><script type="application/ld+json">' + JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }).replace(/</g, '\\u003c') + '</script></head><body>' +
    '<header class="top"><div class="topin"><a class="brand" href="/"><span>⌂</span> Mahallemiz</a><nav class="nav"><a class="hide" href="/mahalleler">Türkiye’nin mahalleleri</a><a class="hide" href="/legal.html">Gizlilik</a><a class="btn ghost" href="/?giris=1">Giriş yap</a><a class="btn" href="/?giris=1">Ücretsiz katıl</a></nav></div></header>' +
    opts.body +
    '<footer class="footer"><span>© 2026 Mahallemiz · Türkiye’nin komşuluk ağı</span><span><a href="/">Ana sayfa</a> · <a href="/mahalleler">Mahalle rehberi</a> · <a href="/basin">Basın</a> · <a href="/legal">KVKK ve gizlilik</a></span></footer>' +
    '</body></html>';
}

function crumbsHtml(items) {
  return '<nav class="crumbs">' + items.map(function (b, i) {
    return i === items.length - 1 ? '<span>' + esc(b.name) + '</span>' : '<a href="' + esc(b.path) + '">' + esc(b.name) + '</a><span>›</span>';
  }).join('') + '</nav>';
}

function heroHtml(kicker, h1, text, stats) {
  return '<section class="hero">' + (kicker ? '<span class="eyebrow">' + esc(kicker) + '</span>' : '') +
    '<h1>' + esc(h1) + '</h1><p>' + esc(text) + '</p>' +
    (stats ? '<div class="stats">' + stats.map(function (s) { return '<div class="stat"><b>' + esc(s[0]) + '</b><span>' + esc(s[1]) + '</span></div>'; }).join('') + '</div>' : '') +
    '<div class="actions"><a class="btn" href="/?giris=1">Mahallene ücretsiz katıl</a><a class="btn ghost" href="/mahalleler">Tüm mahalleler</a></div></section>';
}

function ctaHtml(title, text) {
  return '<section class="cta"><div><h2>' + esc(title) + '</h2><p>' + esc(text) + '</p></div><a class="btn" href="/?giris=1">Ücretsiz katıl</a></section>';
}

function notFoundHtml() {
  const body = '<div class="wrap"><div class="empty"><h1>Mahalle bulunamadı</h1><p>Aradığın sayfa yayında değil veya kaldırılmış olabilir.</p><a class="btn" href="/mahalleler">Mahalle rehberine dön</a></div></div>';
  return pageHtml({ title: 'Sayfa bulunamadı', description: 'Mahallemiz mahalle rehberinde aradığın sayfa bulunamadı.', path: '/mahalleler', breadcrumbs: [], body: body }).replace('<meta name="robots" content="index,follow,max-image-preview:large">', '<meta name="robots" content="noindex,follow">');
}

async function sitemap(env) {
  const rows = await rpc(env, 'public_hood_districts_all', {});
  const provinces = {};
  const urls = [
    { loc: SITE + '/', priority: '1.0', changefreq: 'weekly' },
    { loc: SITE + '/mahalleler', priority: '0.8', changefreq: 'weekly' },
    { loc: SITE + '/legal', priority: '0.3', changefreq: 'yearly' },
    { loc: SITE + '/basin', priority: '0.4', changefreq: 'yearly' },
    { loc: SITE + '/isletme', priority: '0.5', changefreq: 'monthly' }
  ];
  (rows || []).forEach(function (r) {
    if (!r.il || !r.ilce) return;
    provinces[trSlug(r.il)] = r.il;
    urls.push({ loc: SITE + '/mahalleler/' + trSlug(r.il) + '/' + trSlug(r.ilce), priority: '0.5', changefreq: 'monthly' });
  });
  Object.keys(provinces).sort().forEach(function (slug) {
    urls.push({ loc: SITE + '/mahalleler/' + slug, priority: '0.6', changefreq: 'monthly' });
  });
  try {
    const business = await rpc(env, 'public_business_site_slugs', {});
    (business || []).forEach(function (b) {
      if (b.slug) urls.push({ loc: 'https://' + String(b.slug).toLowerCase() + '.mahallemiz.net/', lastmod: b.updated_at ? String(b.updated_at).slice(0, 10) : undefined, priority: '0.8', changefreq: 'monthly' });
    });
  } catch (e) {}
  const body = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    urls.map(function (u) {
      return '<url><loc>' + esc(u.loc) + '</loc>' + (u.lastmod ? '<lastmod>' + esc(u.lastmod) + '</lastmod>' : '') + '<changefreq>' + u.changefreq + '</changefreq><priority>' + u.priority + '</priority></url>';
    }).join('\n') + '\n</urlset>';
  return new Response(body, { headers: { 'content-type': 'application/xml; charset=utf-8', 'cache-control': 'public, max-age=3600' } });
}

async function directoryPage(env) {
  const provinces = await rpc(env, 'public_hood_provinces', {});
  const totalHoods = provinces.reduce(function (a, p) { return a + Number(p.hood_count || 0); }, 0);
  const totalDistricts = provinces.reduce(function (a, p) { return a + Number(p.district_count || 0); }, 0);
  const cards = provinces.map(function (p) {
    const slug = trSlug(p.il);
    return '<li><a class="card" href="/mahalleler/' + slug + '"><b>' + esc(p.il) + '</b><small>' + p.district_count + ' ilçe · ' + p.hood_count + ' mahalle</small></a></li>';
  }).join('');
  const body = '<div class="wrap">' + crumbsHtml([{ name: 'Ana sayfa', path: '/' }, { name: 'Mahalleler', path: '/mahalleler' }]) +
    heroHtml('Türkiye’nin mahalle rehberi', 'Türkiye’nin mahalleleri', '81 il, ' + totalDistricts + ' ilçe ve ' + totalHoods + ' mahalleyi tek rehberde keşfet. Kendi mahalleni bul, komşularınla tanış ve yerel hayatın parçası ol.', [[String(provinces.length), 'il'], [String(totalDistricts), 'ilçe'], [String(totalHoods), 'mahalle']]) +
    '<section class="section"><h2>İllere göre mahalleler</h2><p class="sub">Mahalleni bulmak için ilini seç; ilçe ve mahalle listesini gör.</p><ul class="grid">' + cards + '</ul></section>' +
    ctaHtml('Mahallen seni bekliyor.', 'Ücretsiz katıl; mahalle gündemini, komşularını ve yerel işletmeleri keşfet.') +
    '</div>';
  return pageHtml({ title: 'Türkiye’nin mahalleleri — 81 il, ' + totalDistricts + ' ilçe', description: 'Türkiye’deki 81 il, ' + totalDistricts + ' ilçe ve ' + totalHoods + ' mahalleyi keşfet. Mahalleni bul, komşularınla tanış, yerel hayatı takip et.', path: '/mahalleler', breadcrumbs: [{ name: 'Ana sayfa', path: '/' }, { name: 'Mahalleler', path: '/mahalleler' }], body: body });
}

async function provincePage(env, ilSlug) {
  const provinces = await rpc(env, 'public_hood_provinces', {});
  const province = provinces.find(function (p) { return trSlug(p.il) === ilSlug; });
  if (!province) return null;
  const districts = await rpc(env, 'public_hood_districts', { p_il: province.il });
  const totalHoods = districts.reduce(function (a, d) { return a + Number(d.hood_count || 0); }, 0);
  const cards = districts.map(function (d) {
    return '<li><a class="card" href="/mahalleler/' + ilSlug + '/' + trSlug(d.ilce) + '"><b>' + esc(d.ilce) + '</b><small>' + d.hood_count + ' mahalle</small></a></li>';
  }).join('');
  const breadcrumbs = [{ name: 'Ana sayfa', path: '/' }, { name: 'Mahalleler', path: '/mahalleler' }, { name: province.il, path: '/mahalleler/' + ilSlug }];
  const body = '<div class="wrap">' + crumbsHtml(breadcrumbs) +
    heroHtml(province.il + ' mahalle rehberi', province.il + ' mahalleleri', province.il + '’da ' + districts.length + ' ilçe ve ' + totalHoods + ' mahalle var. İlçeni seç; mahalle listesini gör ve mahallene katıl.', [[String(districts.length), 'ilçe'], [String(totalHoods), 'mahalle']]) +
    '<section class="section"><h2>' + esc(province.il) + ' ilçeleri</h2><p class="sub">İlçe seçerek mahalleleri gör.</p><ul class="grid">' + cards + '</ul></section>' +
    ctaHtml(province.il + '’daki mahallen seni bekliyor.', 'Mahalle gündemini takip et, komşularınla tanış, yerel işletmeleri keşfet.') +
    '</div>';
  return pageHtml({ title: province.il + ' mahalleleri — ' + districts.length + ' ilçe', description: province.il + '’daki ' + districts.length + ' ilçe ve ' + totalHoods + ' mahalleyi keşfet. Mahalleni seç, komşularınla tanış ve yerel hayatı takip et.', path: '/mahalleler/' + ilSlug, breadcrumbs: breadcrumbs, body: body });
}

async function districtPage(env, ilSlug, ilceSlug) {
  const provinces = await rpc(env, 'public_hood_provinces', {});
  const province = provinces.find(function (p) { return trSlug(p.il) === ilSlug; });
  if (!province) return null;
  const districts = await rpc(env, 'public_hood_districts', { p_il: province.il });
  const district = districts.find(function (d) { return trSlug(d.ilce) === ilceSlug; });
  if (!district) return null;
  const hoods = await rpc(env, 'public_hoods_by_district', { p_il: province.il, p_ilce: district.ilce });
  const breadcrumbs = [
    { name: 'Ana sayfa', path: '/' },
    { name: 'Mahalleler', path: '/mahalleler' },
    { name: province.il, path: '/mahalleler/' + ilSlug },
    { name: district.ilce, path: '/mahalleler/' + ilSlug + '/' + ilceSlug }
  ];
  const body = '<div class="wrap">' + crumbsHtml(breadcrumbs) +
    heroHtml(district.ilce + ' mahalle rehberi', district.ilce + ' mahalleleri', province.il + ' ' + district.ilce + '’da ' + hoods.length + ' mahalle var. Mahallenizi bulun; komşularınızla tanışın ve yerel gündemi takip edin.', [[String(hoods.length), 'mahalle'], [province.il, 'il']]) +
    '<section class="section"><h2>' + esc(district.ilce) + '’daki mahalleler</h2><p class="sub">Mahalleni seçerek Mahallemiz’de yerini al.</p><ul class="pills">' + hoods.map(function (h) { return '<li>' + esc(h.name) + '</li>'; }).join('') + '</ul></section>' +
    ctaHtml(district.ilce + '’daki mahallen seni bekliyor.', 'Ücretsiz katıl; mahalle duvarında komşularınla buluş.') +
    '</div>';
  return pageHtml({ title: district.ilce + ' mahalleleri — ' + province.il, description: province.il + ' ' + district.ilce + '’daki ' + hoods.length + ' mahalleyi keşfet. Mahalleni bul, komşularınla tanış ve mahalle gündemini takip et.', path: '/mahalleler/' + ilSlug + '/' + ilceSlug, breadcrumbs: breadcrumbs, body: body });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/sitemap.xml') return sitemap(env);
    if (url.pathname === '/mahalleler' || url.pathname === '/mahalleler/') {
      return htmlResponse(await directoryPage(env));
    }
    const m = url.pathname.match(/^\/mahalleler\/([^/]+)(?:\/([^/]+))?\/?$/);
    if (m) {
      const ilSlug = decodeURIComponent(m[1]).toLowerCase();
      const ilceSlug = m[2] ? decodeURIComponent(m[2]).toLowerCase() : null;
      try {
        const html = ilceSlug ? await districtPage(env, ilSlug, ilceSlug) : await provincePage(env, ilSlug);
        if (!html) return new Response(notFoundHtml(), { status: 404, headers: { 'content-type': 'text/html; charset=utf-8', 'x-robots-tag': 'noindex' } });
        return htmlResponse(html);
      } catch (e) {
        return new Response(notFoundHtml(), { status: 503, headers: { 'content-type': 'text/html; charset=utf-8', 'x-robots-tag': 'noindex' } });
      }
    }
    return new Response(notFoundHtml(), { status: 404, headers: { 'content-type': 'text/html; charset=utf-8', 'x-robots-tag': 'noindex' } });
  }
};

function htmlResponse(html) {
  return new Response(html, {
    headers: {
      'content-type': 'text/html; charset=utf-8',
      'cache-control': 'public, max-age=1800, s-maxage=86400',
      'x-content-type-options': 'nosniff',
      'referrer-policy': 'strict-origin-when-cross-origin'
    }
  });
}
