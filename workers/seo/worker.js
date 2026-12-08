import { sendPushNotification, deserializeVapidKeys } from "web-push-browser";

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
    '<footer class="footer"><span>© 2026 Mahallemiz · Türkiye’nin komşuluk ağı</span><span><a href="/">Ana sayfa</a> · <a href="/kurumsal">Kurumsal</a> · <a href="/destek">Destek</a> · <a href="/guvenlik">Güvenlik</a> · <a href="/mahalleler">Mahalle rehberi</a> · <a href="/basin">Basın</a> · <a href="/legal">KVKK ve gizlilik</a></span></footer>' +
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
    { loc: SITE + '/belediyeler', priority: '0.7', changefreq: 'monthly' },
    { loc: SITE + '/isletme', priority: '0.5', changefreq: 'monthly' },
    { loc: SITE + '/kurumsal', priority: '0.4', changefreq: 'yearly' },
    { loc: SITE + '/hakkinda', priority: '0.4', changefreq: 'yearly' },
    { loc: SITE + '/destek', priority: '0.4', changefreq: 'monthly' },
    { loc: SITE + '/iletisim', priority: '0.3', changefreq: 'yearly' },
    { loc: SITE + '/guvenlik', priority: '0.3', changefreq: 'yearly' }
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

function newsletterJson(data, status) {
  return new Response(JSON.stringify(data), { status: status || 200, headers: {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
    'x-content-type-options': 'nosniff',
    'x-frame-options': 'DENY',
    'referrer-policy': 'no-referrer',
    'content-security-policy': "default-src 'none'; frame-ancestors 'none'; base-uri 'none'"
  } });
}

async function newsletterDb(env, path, options) {
  const res = await fetch(env.SUPABASE_URL.replace(/\/$/, '') + '/rest/v1/' + path, {
    method: (options && options.method) || 'GET',
    headers: {
      apikey: env.SUPABASE_SERVICE_ROLE_KEY,
      Authorization: 'Bearer ' + env.SUPABASE_SERVICE_ROLE_KEY,
      'Content-Type': 'application/json',
      Prefer: (options && options.prefer) || 'return=representation'
    },
    body: options && options.body ? JSON.stringify(options.body) : undefined
  });
  const text = await res.text();
  let data = null;
  try { data = text ? JSON.parse(text) : null; } catch (e) { data = text; }
  if (!res.ok) throw new Error('DB ' + res.status + ' ' + (typeof data === 'string' ? data : JSON.stringify(data)));
  return data;
}

async function newsletterSend(env, payload) {
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: 'Bearer ' + env.RESEND_API_KEY,
      'Content-Type': 'application/json; charset=utf-8',
      'User-Agent': 'MahallemizNewsletter/1.0',
      Accept: 'application/json'
    },
    body: JSON.stringify(payload)
  });
  const data = await res.json().catch(function () { return null; });
  if (!res.ok) throw new Error('Resend ' + res.status + ' ' + JSON.stringify(data));
  return data;
}


async function securityRateLimit(env, key, limit, windowSeconds) {
  try {
    const res = await fetch(env.SUPABASE_URL.replace(/\/$/, '') + '/rest/v1/rpc/security_bump_rate_limit', {
      method: 'POST',
      headers: { apikey: env.SUPABASE_SERVICE_ROLE_KEY, Authorization: 'Bearer ' + env.SUPABASE_SERVICE_ROLE_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({ p_key: String(key).slice(0, 180), p_limit: limit, p_window_seconds: windowSeconds })
    });
    if (!res.ok) return true;
    const v = await res.json().catch(function () { return true; });
    return v !== false;
  } catch (e) { return true; }
}

async function newsletter(request, env, url) {
  const path = url.pathname;
  try {
    if (path === '/api/newsletter/subscribe' && request.method === 'POST') {
      const origin = request.headers.get('Origin') || '';
      if (origin && origin !== 'https://mahallemiz.net' && origin !== 'https://www.mahallemiz.net') return newsletterJson({ ok: false, error: 'Geçersiz kaynak.' }, 403);
      if (!(request.headers.get('Content-Type') || '').toLowerCase().startsWith('application/json')) return newsletterJson({ ok: false, error: 'Geçersiz içerik türü.' }, 415);
      const ip = String(request.headers.get('CF-Connecting-IP') || 'unknown').slice(0, 80);
      if (!(await securityRateLimit(env, 'newsletter:' + ip, 5, 3600))) return newsletterJson({ ok: false, error: 'Çok fazla abonelik isteği. Lütfen daha sonra tekrar dene.' }, 429);
      const body = await request.json().catch(function () { return {}; });
      const email = String(body.email || '').trim().toLowerCase();
      const name = String(body.name || '').trim().slice(0, 120);
      const consent = body.consent === true;
      if (!consent) return newsletterJson({ ok: false, error: 'Onay gerekli.' }, 400);
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) || email.length > 254) return newsletterJson({ ok: false, error: 'Geçerli bir e-posta adresi girin.' }, 400);
      const existing = await newsletterDb(env, 'newsletter_subscribers?email=eq.' + encodeURIComponent(email) + '&select=id,status');
      if (Array.isArray(existing) && existing.some(function (x) { return x.status === 'confirmed'; })) {
        return newsletterJson({ ok: true, status: 'already' });
      }
      const token = crypto.randomUUID();
      await newsletterDb(env, 'newsletter_subscribers?on_conflict=email', {
        method: 'POST',
        prefer: 'resolution=merge-duplicates,return=minimal',
        body: { email: email, name: name || null, status: 'pending', token: token, source: 'site', consent_at: new Date().toISOString(), updated_at: new Date().toISOString(), confirmed_at: null, unsubscribed_at: null }
      });
      const confirm = 'https://mahallemiz.net/api/newsletter/confirm?token=' + encodeURIComponent(token);
      const unsubscribe = 'https://mahallemiz.net/api/newsletter/unsubscribe?token=' + encodeURIComponent(token);
      const html = '<div style="font-family:Segoe UI,Arial,sans-serif;color:#1B2A22;line-height:1.65;max-width:600px">' +
        '<h1 style="color:#16694C;font-size:28px;letter-spacing:-.04em">Mahallemiz bülteni</h1>' +
        '<p>Merhaba' + (name ? ' ' + name : '') + ',</p>' +
        '<p>Mahallemiz bültenine abone olmak üzeresin. Onaylamak için aşağıdaki bağlantıya tıkla.</p>' +
        '<p><a href="' + confirm + '" style="display:inline-block;background:#16694C;color:#fff;text-decoration:none;border-radius:8px;padding:12px 18px;font-weight:700">Aboneliği onayla</a></p>' +
        '<p style="font-size:12px;color:#5F665E">Bu isteği sen yapmadıysan bu e-postayı yok sayabilirsin. <a href="' + unsubscribe + '">Abonelikten çık</a></p>' +
        '</div>';
      const text = 'Mahallemiz bülteni\n\nAboneliğini onayla: ' + confirm + '\n\nAbonelikten çık: ' + unsubscribe;
      try {
        await newsletterSend(env, { from: 'Mahallemiz <merhaba@mahallemiz.net>', to: [email], reply_to: 'alper@mahallemiz.net', subject: 'Mahallemiz bülten aboneliğini onayla', html: html, text: text });
      } catch (e) {
        return newsletterJson({ ok: false, error: 'Onay e-postası gönderilemedi. Lütfen tekrar dene.' }, 502);
      }
      return newsletterJson({ ok: true, status: 'pending' });
    }
    if (path === '/api/newsletter/confirm') {
      const token = String(url.searchParams.get('token') || '');
      if (!/^[0-9a-f-]{36}$/i.test(token)) return Response.redirect('https://mahallemiz.net/bulten?durum=hata', 302);
      await newsletterDb(env, 'newsletter_subscribers?token=eq.' + encodeURIComponent(token), { method: 'PATCH', prefer: 'return=minimal', body: { status: 'confirmed', confirmed_at: new Date().toISOString(), updated_at: new Date().toISOString() } });
      return Response.redirect('https://mahallemiz.net/bulten?durum=onaylandi', 302);
    }
    if (path === '/api/newsletter/unsubscribe') {
      const token = String(url.searchParams.get('token') || '');
      if (!/^[0-9a-f-]{36}$/i.test(token)) return Response.redirect('https://mahallemiz.net/bulten?durum=hata', 302);
      await newsletterDb(env, 'newsletter_subscribers?token=eq.' + encodeURIComponent(token), { method: 'PATCH', prefer: 'return=minimal', body: { status: 'unsubscribed', unsubscribed_at: new Date().toISOString(), updated_at: new Date().toISOString() } });
      return Response.redirect('https://mahallemiz.net/bulten?durum=ayrildi', 302);
    }
    if (path === '/api/newsletter/send' && request.method === 'POST') {
      const auth = request.headers.get('authorization') || '';
      if (!env.NEWSLETTER_ADMIN_TOKEN || auth !== 'Bearer ' + env.NEWSLETTER_ADMIN_TOKEN) return newsletterJson({ ok: false, error: 'Yetkisiz.' }, 401);
      const body = await request.json().catch(function () { return {}; });
      const subject = String(body.subject || '').trim();
      const html = String(body.html || '').trim();
      const text = String(body.text || '').trim();
      if (!subject || (!html && !text)) return newsletterJson({ ok: false, error: 'Konu ve içerik gerekli.' }, 400);
      const rows = await newsletterDb(env, 'newsletter_subscribers?status=eq.confirmed&select=email,token&limit=1000');
      let sent = 0;
      const errors = [];
      for (const row of (rows || [])) {
        const unsub = 'https://mahallemiz.net/api/newsletter/unsubscribe?token=' + encodeURIComponent(row.token);
        const personalHtml = html.replace(/\{\{unsubscribe_url\}\}/g, unsub);
        const personalText = (text || html.replace(/<[^>]+>/g, ' ')).replace(/\{\{unsubscribe_url\}\}/g, unsub);
        try {
          await newsletterSend(env, { from: 'Mahallemiz <merhaba@mahallemiz.net>', to: [row.email], reply_to: 'alper@mahallemiz.net', subject: subject, html: personalHtml, text: personalText });
          sent++;
        } catch (e) { errors.push({ email: row.email, error: String(e.message || e) }); }
      }
      return newsletterJson({ ok: errors.length === 0, sent: sent, errors: errors });
    }
    return newsletterJson({ ok: false, error: 'Bulunamadı.' }, 404);
  } catch (e) {
    return newsletterJson({ ok: false, error: String(e.message || e) }, 500);
  }
}

function pushPrefCategory(kind) {
  var k = String(kind || '');
  if (k === 'comment_reply') return 'replies';
  if (k === 'comment') return 'comments';
  if (k.indexOf('group') === 0) return 'groups';
  if (k === 'security') return 'security';
  if (k === 'official_alert') return 'official';
  return 'other';
}

function pushQuietNow() {
  try {
    return new Date().toLocaleTimeString('en-GB', { timeZone: 'Europe/Istanbul', hour: '2-digit', minute: '2-digit', hour12: false }).slice(0, 5);
  } catch (e) { return ''; }
}

function pushInQuietHours(pref) {
  if (!pref || !pref.quiet_hours_enabled) return false;
  var now = pushQuietNow();
  if (!now) return false;
  var start = String(pref.quiet_start || '22:00').slice(0, 5);
  var end = String(pref.quiet_end || '08:00').slice(0, 5);
  return start <= end ? (now >= start && now < end) : (now >= start || now < end);
}

async function pushPrefsFor(env, profileId, cache) {
  if (cache.has(profileId)) return cache.get(profileId);
  var rows = await newsletterDb(env, 'notification_preferences?profile_id=eq.' + encodeURIComponent(profileId) + '&select=push_comments,push_replies,push_groups,push_security,push_official,quiet_hours_enabled,quiet_start,quiet_end');
  var pref = rows && rows[0] ? rows[0] : { push_comments: true, push_replies: true, push_groups: true, push_security: true, push_official: true, quiet_hours_enabled: false };
  cache.set(profileId, pref);
  return pref;
}

async function processSiteNotificationOutbox(env) {
  var now = new Date().toISOString();
  var rows = await newsletterDb(env, 'site_notification_outbox?sent_at=is.null&scheduled_at=lte.' + encodeURIComponent(now) + '&select=id,recipient_id,kind,title,body,link_view&order=scheduled_at.asc&limit=50');
  var sent = 0, failed = 0;
  for (const row of (rows || [])) {
    try {
      await newsletterDb(env, 'notifications', {
        method: 'POST', prefer: 'return=minimal',
        body: { profile_id: row.recipient_id, kind: row.kind || 'group_activity', title: row.title, body: row.body || '', link_view: row.link_view || 'groups' }
      });
      await newsletterDb(env, 'site_notification_outbox?id=eq.' + encodeURIComponent(row.id), { method: 'PATCH', prefer: 'return=minimal', body: { sent_at: new Date().toISOString() } });
      sent++;
    } catch (e) { failed++; }
  }
  return { ok: true, sent: sent, failed: failed, notifications: (rows || []).length };
}

async function sendPendingPushes(env) {
  if (!env.VAPID_PRIVATE_KEY || !env.VAPID_PUBLIC_KEY) return { ok: false, error: 'VAPID eksik.' };
  var rows = await newsletterDb(env, 'notifications?push_sent_at=is.null&select=id,profile_id,kind,title,body,link_view&order=created_at.asc&limit=50');
  if (!rows || !rows.length) return { ok: true, sent: 0, notifications: 0 };
  var vkeys = await deserializeVapidKeys({ publicKey: env.VAPID_PUBLIC_KEY, privateKey: env.VAPID_PRIVATE_KEY });
  var sent = 0, failed = 0, skipped = 0;
  var prefCache = new Map();
  for (const row of rows) {
    var pref = await pushPrefsFor(env, row.profile_id, prefCache);
    var category = pushPrefCategory(row.kind);
    var allowed = category === 'comments' ? pref.push_comments !== false
      : category === 'replies' ? pref.push_replies !== false
        : category === 'groups' ? pref.push_groups !== false
          : category === 'security' ? pref.push_security !== false
            : category === 'official' ? pref.push_official !== false
              : true;
    if (!allowed || pushInQuietHours(pref)) {
      skipped++;
      await newsletterDb(env, 'notifications?id=eq.' + encodeURIComponent(row.id), { method: 'PATCH', prefer: 'return=minimal', body: { push_sent_at: new Date().toISOString() } });
      continue;
    }
    var subs = await newsletterDb(env, 'push_subscriptions?profile_id=eq.' + encodeURIComponent(row.profile_id) + '&select=endpoint,p256dh,auth');
    for (const sub of (subs || [])) {
      try {
        await sendPushNotification(vkeys, { endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } }, env.VAPID_SUBJECT || 'mailto:destek@mahallemiz.net', JSON.stringify({ title: row.title, body: row.body || '', url: 'https://mahallemiz.net/' }));
        sent++;
      } catch (e) {
        failed++;
        try {
          await newsletterDb(env, 'push_subscriptions?endpoint=eq.' + encodeURIComponent(sub.endpoint), { method: 'DELETE', prefer: 'return=minimal' });
        } catch (x) {}
      }
    }
    await newsletterDb(env, 'notifications?id=eq.' + encodeURIComponent(row.id), { method: 'PATCH', prefer: 'return=minimal', body: { push_sent_at: new Date().toISOString() } });
  }
  return { ok: true, sent: sent, failed: failed, skipped: skipped, notifications: rows.length };
}

async function digestCandidates(env, profileId) {
  const res = await fetch(env.SUPABASE_URL.replace(/\/$/, '') + '/rest/v1/rpc/weekly_digest_candidates', {
    method: 'POST',
    headers: {
      apikey: env.SUPABASE_SERVICE_ROLE_KEY,
      Authorization: 'Bearer ' + env.SUPABASE_SERVICE_ROLE_KEY,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ p_profile_id: profileId, p_days: 7, p_limit: 5 })
  });
  if (!res.ok) throw new Error('Digest DB ' + res.status);
  return await res.json();
}

function digestExcerpt(value) {
  const text = String(value || '').replace(/\s+/g, ' ').trim();
  return text.length > 180 ? text.slice(0, 177).trimEnd() + '…' : text;
}

function digestSections(candidates, pref) {
  const order = ['mahalle', 'ilce', 'il'];
  const labels = { mahalle: 'Mahallen', ilce: 'İlçen', il: 'İlin' };
  const include = {
    mahalle: !pref || pref.include_mahalle !== false,
    ilce: !pref || pref.include_ilce !== false,
    il: !pref || pref.include_il !== false
  };
  const seen = {};
  const sections = { mahalle: [], ilce: [], il: [] };
  (candidates || []).forEach(function (row) {
    if (!row || !row.id || seen[row.id]) return;
    if (!include[row.scope]) return;
    if (!sections[row.scope] || sections[row.scope].length >= 3) return;
    seen[row.id] = true;
    sections[row.scope].push(row);
  });
  return order.filter(function (scope) { return include[scope] && sections[scope].length; }).map(function (scope) {
    return { scope: scope, label: labels[scope], place: sections[scope][0].label, posts: sections[scope] };
  });
}

function digestHtml(displayName, sections, unsubscribeUrl) {
  var count = sections.reduce(function (sum, section) { return sum + section.posts.length; }, 0);
  var body = sections.map(function (section) {
    var posts = section.posts.map(function (row) {
      return '<div style="border:1px solid #E7E0D3;border-radius:10px;padding:12px 14px;margin:8px 0;background:#FBFAF6;">' +
        '<div style="font-size:11px;color:#5F665E;">' + esc(row.author_display || 'Komşu') + ' · ' + Number(row.comment_count || 0) + ' yorum</div>' +
        '<div style="margin-top:5px;color:#1B2A22;font-size:14px;line-height:1.55;">' + esc(digestExcerpt(row.body)) + '</div></div>';
    }).join('');
    return '<h2 style="font-size:14px;color:#16694C;margin:22px 0 4px;">' + esc(section.label) + ': ' + esc(section.place) + '</h2>' + posts;
  }).join('');
  return '<div style="background:#F6F1E7;padding:20px 10px;font-family:Arial,Helvetica,sans-serif;color:#1B2A22;">' +
    '<div style="max-width:580px;margin:0 auto;background:#fff;border:1px solid #E7E0D3;border-radius:14px;padding:26px;box-sizing:border-box;">' +
    '<div style="color:#16694C;font-size:20px;font-weight:800;letter-spacing:-.03em;margin-bottom:18px;">Mahallemiz</div>' +
    '<h1 style="margin:0 0 10px;font-size:22px;line-height:1.3;">Haftalık mahalle özetin</h1>' +
    '<p style="margin:0 0 8px;font-size:14px;line-height:1.6;">Merhaba ' + esc(displayName || 'komşu') + ',</p>' +
    '<p style="margin:0;font-size:14px;line-height:1.6;color:#3C4A43;">Bu hafta çevrendeki ' + count + ' paylaşım öne çıktı. Yorum sayısına göre seçtik.</p>' +
    body +
    '<p style="margin:24px 0 0;"><a href="' + SITE + '" style="display:inline-block;background:#16694C;color:#fff;text-decoration:none;border-radius:8px;padding:11px 16px;font-size:13px;font-weight:700;">Mahallemize git</a></p>' +
    '<div style="border-top:1px solid #E7E0D3;margin-top:24px;padding-top:14px;font-size:11px;line-height:1.6;color:#5F665E;">' +
    'Mahallemiz · mahallemiz.net<br>Bu özet yalnızca sen açtığın için gönderildi. <a href="' + unsubscribeUrl + '" style="color:#A33131;">Haftalık özetten çık</a></div>' +
    '</div></div>';
}

function digestText(displayName, sections, unsubscribeUrl) {
  var lines = ['Mahallemiz — Haftalık mahalle özetin', '', 'Merhaba ' + (displayName || 'komşu') + ',', ''];
  sections.forEach(function (section) {
    lines.push(section.label + ': ' + section.place);
    section.posts.forEach(function (row) {
      lines.push('- ' + (row.author_display || 'Komşu') + ' · ' + Number(row.comment_count || 0) + ' yorum');
      lines.push('  ' + digestExcerpt(row.body));
    });
    lines.push('');
  });
  lines.push('Mahallemize git: ' + SITE);
  lines.push('Haftalık özetten çık: ' + unsubscribeUrl);
  return lines.join('\n');
}

async function digestOne(env, pref) {
  const profiles = await newsletterDb(env, 'profiles?id=eq.' + encodeURIComponent(pref.profile_id) + '&select=id,display_name,active_hood_id,deleted_at');
  const profile = profiles && profiles[0];
  if (!profile || !profile.active_hood_id || profile.deleted_at) return { sent: false, reason: 'inactive' };
  const ages = await newsletterDb(env, 'age_confirmations?profile_id=eq.' + encodeURIComponent(pref.profile_id) + '&select=profile_id');
  if (!ages || !ages.length) return { sent: false, reason: 'age' };
  const candidates = await digestCandidates(env, pref.profile_id);
  const sections = digestSections(candidates, pref);
  if (!sections.length) return { sent: false, reason: 'no-posts' };
  const unsub = SITE + '/api/digest/unsubscribe?token=' + encodeURIComponent(pref.token);
  const count = sections.reduce(function (sum, section) { return sum + section.posts.length; }, 0);
  await newsletterSend(env, {
    from: 'Mahallemiz <merhaba@mahallemiz.net>',
    to: [pref.email],
    reply_to: 'destek@mahallemiz.net',
    subject: 'Mahallemiz haftalık özetin · ' + count + ' paylaşım',
    html: digestHtml(profile.display_name, sections, unsub),
    text: digestText(profile.display_name, sections, unsub),
    headers: { 'List-Unsubscribe': '<' + unsub + '>', 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' }
  });
  return { sent: true };
}

async function runWeeklyDigest(env, emailFilter) {
  var query = 'digest_preferences?enabled=eq.true&select=profile_id,email,token,include_mahalle,include_ilce,include_il&limit=1000';
  if (emailFilter) query += '&email=eq.' + encodeURIComponent(emailFilter);
  const prefs = await newsletterDb(env, query);
  var sent = 0, skipped = 0, errors = [];
  for (const pref of (prefs || [])) {
    try {
      const result = await digestOne(env, pref);
      if (result.sent) sent++; else skipped++;
    } catch (e) {
      errors.push({ email: pref.email, error: String(e.message || e) });
    }
  }
  return { ok: errors.length === 0, sent: sent, skipped: skipped, errors: errors };
}

async function digest(request, env, url) {
  const path = url.pathname;
  if (path === '/api/digest/unsubscribe') {
    const token = String(url.searchParams.get('token') || '');
    if (/^[0-9a-f-]{36}$/i.test(token)) {
      try {
        await newsletterDb(env, 'digest_preferences?token=eq.' + encodeURIComponent(token), {
          method: 'PATCH', prefer: 'return=minimal',
          body: { enabled: false, unsubscribed_at: new Date().toISOString(), updated_at: new Date().toISOString() }
        });
      } catch (e) {}
    }
    return new Response('<!doctype html><html lang="tr"><meta charset="utf-8"><meta name="robots" content="noindex"><title>Haftalık özet kapatıldı · Mahallemiz</title><body style="font-family:Arial,sans-serif;background:#F6F1E7;color:#1B2A22;padding:40px 20px;"><main style="max-width:520px;margin:0 auto;background:#fff;border:1px solid #E7E0D3;border-radius:14px;padding:26px;"><h1 style="color:#16694C;">Haftalık özet kapatıldı</h1><p>Artık haftalık özet e-postası almayacaksın. İstediğin zaman profilden yeniden açabilirsin.</p><p><a href="https://mahallemiz.net" style="color:#16694C;">Mahallemiz’e dön</a></p></main></body></html>', { status: 200, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' } });
  }
  if (path === '/api/digest/run' && request.method === 'POST') {
    const auth = request.headers.get('authorization') || '';
    if (!env.NEWSLETTER_ADMIN_TOKEN || auth !== 'Bearer ' + env.NEWSLETTER_ADMIN_TOKEN) return newsletterJson({ ok: false, error: 'Yetkisiz.' }, 401);
    const body = await request.json().catch(function () { return {}; });
    const result = await runWeeklyDigest(env, String(body.email || '').trim().toLowerCase() || null);
    return newsletterJson(result, 200);
  }
  return newsletterJson({ ok: false, error: 'Bulunamadı.' }, 404);
}


async function cleanupSecurityRateLimits(env) {
  try {
    await fetch(env.SUPABASE_URL.replace(/\/$/, '') + '/rest/v1/rpc/cleanup_security_rate_limits', {
      method: 'POST',
      headers: { apikey: env.SUPABASE_SERVICE_ROLE_KEY, Authorization: 'Bearer ' + env.SUPABASE_SERVICE_ROLE_KEY, 'Content-Type': 'application/json' },
      body: '{}'
    });
  } catch (e) {}
}


async function inactivityDb(env, path, options) {
  const res = await fetch(env.SUPABASE_URL.replace(/\/$/, '') + '/rest/v1/rpc/' + path, {
    method: (options && options.method) || 'POST',
    headers: {
      apikey: env.SUPABASE_SERVICE_ROLE_KEY,
      Authorization: 'Bearer ' + env.SUPABASE_SERVICE_ROLE_KEY,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify((options && options.body) || {})
  });
  const text = await res.text();
  let data = null;
  try { data = text ? JSON.parse(text) : null; } catch (e) { data = text; }
  if (!res.ok) throw new Error('Retention DB ' + res.status + ' ' + (typeof data === 'string' ? data : JSON.stringify(data)));
  return data;
}

async function inactivityLoginUrl(env, email) {
  const base = env.SUPABASE_URL.replace(/\/$/, '');
  const serviceHeaders = {
    apikey: env.SUPABASE_SERVICE_ROLE_KEY,
    Authorization: 'Bearer ' + env.SUPABASE_SERVICE_ROLE_KEY,
    'Content-Type': 'application/json'
  };
  try {
    const res = await fetch(base + '/auth/v1/admin/generate_link', {
      method: 'POST',
      headers: serviceHeaders,
      body: JSON.stringify({ type: 'magiclink', email: email, options: { redirect_to: 'https://mahallemiz.net/' } })
    });
    if (res.ok) {
      const data = await res.json();
      if (data && data.hashed_token) {
        return 'https://mahallemiz.net/api/auth/verify?token_hash=' + encodeURIComponent(data.hashed_token) + '&type=magiclink&redirect_to=' + encodeURIComponent('https://mahallemiz.net/');
      }
    }
  } catch (e) {}
  return 'https://mahallemiz.net/?giris=1';
}

function inactivityEmail(row, stage, loginUrl) {
  var final = stage === 'final_warning';
  var name = String(row.display_name || 'Merhaba').replace(/[<>&"]/g, '');
  var when = '';
  try { when = new Date(row.delete_after).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Istanbul' }); } catch (e) {}
  var subject = final
    ? 'Son uyarı: Mahallemiz hesabın silinecek'
    : 'Mahallemiz hesabın 30 gün içinde silinecek';
  var title = final ? 'Hesabın silinmek üzere' : 'Hesabın hareketsiz görünüyor';
  var intro = final
    ? 'Hesabın uzun süredir kullanılmıyor. Son uyarı süresi dolduğunda hesabın ve ilişkili verilerin silinecek.'
    : 'Hesabın 24 aydır kullanılmıyor. Önümüzdeki 30 gün içinde giriş yapmazsan hesabın ve ilişkili verilerin silinecek.';
  var deadline = when ? 'Planlanan silme tarihi: ' + when + '.' : '';
  var button = '<p style="margin:20px 0;"><a href="' + loginUrl + '" style="display:inline-block;background:#1B5E4A;color:#ffffff;text-decoration:none;padding:12px 20px;border-radius:8px;font-weight:700;font-size:15px;">Hesabıma giriş yap</a></p>';
  var html = '<div style="background:#F6F1E7;padding:24px 12px;font-family:Arial,Helvetica,sans-serif;color:#24352D;">' +
    '<div style="max-width:560px;margin:0 auto;background:#ffffff;border:1px solid #E4DDCF;border-radius:14px;overflow:hidden;">' +
    '<div style="background:#1B5E4A;padding:20px 28px;color:#ffffff;font-size:20px;font-weight:800;">Mahallemiz</div>' +
    '<div style="padding:28px 28px 20px;font-size:15px;line-height:1.65;">' +
    '<h1 style="margin:0 0 14px;font-size:22px;line-height:1.3;color:#173F32;">' + title + '</h1>' +
    '<p style="margin:0 0 12px;">Merhaba ' + name + ',</p>' +
    '<p style="margin:0 0 12px;">' + intro + '</p>' +
    button +
    '<p style="margin:0 0 12px;">' + deadline + ' Giriş yaptığın anda silme işlemi otomatik olarak iptal edilir.</p>' +
    '<p style="margin:0 0 10px;">Hesabında işletme, kurum veya grup yöneticiliği varsa bu bağlantıların da etkilenebileceğini hatırlatırız.</p>' +
    '<p style="margin:0 0 10px;">Hesabını silmek istemiyorsan yukarıdaki butonla giriş yapman yeterli.</p>' +
    '<div style="border-top:1px solid #E4DDCF;margin:24px 0 20px;"></div>' +
    '<p style="margin:0;color:#5F6B63;font-size:12px;line-height:1.6;">Bu e-posta Mahallemiz hesap saklama politikası kapsamında gönderildi. Soruların için <a href="mailto:kvkk@mahallemiz.net" style="color:#1B5E4A;">kvkk@mahallemiz.net</a> adresine yazabilirsin.</p>' +
    '</div></div></div>';
  var text = 'Merhaba ' + name + ',\n\n' + intro + '\n\n' + (when ? 'Planlanan silme tarihi: ' + when + '.\n' : '') +
    'Giriş yapmak için: ' + loginUrl + '\n\n' +
    'Giriş yaptığın anda silme işlemi iptal edilir. Soruların için kvkk@mahallemiz.net adresine yazabilirsin.';
  return { subject: subject, html: html, text: text };
}

async function runInactivityRetention(env) {
  if (!env.SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY || !env.RESEND_API_KEY) {
    return { ok: false, error: 'Hareketsizlik işi için yapılandırma eksik.' };
  }
  var inactivityDays = Math.max(30, Number(env.ACCOUNT_INACTIVITY_DAYS || 730) || 730);
  var warningDays = Math.max(1, Number(env.ACCOUNT_INACTIVITY_WARNING_DAYS || 30) || 30);
  var finalDays = Math.max(1, Number(env.ACCOUNT_INACTIVITY_FINAL_DAYS || 7) || 7);
  var rows = await inactivityDb(env, 'internal_inactivity_scan', { body: {
    p_inactivity_days: inactivityDays,
    p_warning_days: warningDays,
    p_final_days: finalDays,
    p_limit: 100
  } });
  var result = { ok: true, warned: 0, finalWarned: 0, deleted: 0, skipped: 0, errors: [] };
  var base = env.SUPABASE_URL.replace(/\/$/, '');
  var serviceHeaders = {
    apikey: env.SUPABASE_SERVICE_ROLE_KEY,
    Authorization: 'Bearer ' + env.SUPABASE_SERVICE_ROLE_KEY,
    'Content-Type': 'application/json'
  };
  for (const row of (rows || [])) {
    try {
      if (row.action === 'delete') {
        if (String(env.ACCOUNT_INACTIVITY_DELETE_ENABLED || 'true') === 'false') { result.skipped++; continue; }
        const userRes = await fetch(base + '/auth/v1/admin/users/' + encodeURIComponent(row.user_id), { headers: serviceHeaders });
        if (!userRes.ok) {
          await inactivityDb(env, 'internal_inactivity_finish', { body: { p_user_id: row.user_id, p_status: 'cancelled' } }).catch(function () {});
          result.skipped++;
          continue;
        }
        const user = await userRes.json();
        let activityValue = await inactivityDb(env, 'internal_profile_last_activity', { body: { p_profile_id: row.user_id } });
        if (activityValue && typeof activityValue === 'object') activityValue = activityValue.last_activity || activityValue.value || null;
        if (!activityValue) throw new Error('Son aktivite alınamadı.');
        if (new Date(activityValue).getTime() > new Date(row.last_seen_at).getTime()) {
          await inactivityDb(env, 'internal_inactivity_finish', { body: { p_user_id: row.user_id, p_status: 'cancelled' } }).catch(function () {});
          result.skipped++;
          continue;
        }
        const ownedRes = await fetch(base + '/rest/v1/institutions?owner_id=eq.' + encodeURIComponent(row.user_id) + '&select=id&limit=1', { headers: serviceHeaders });
        const owned = ownedRes.ok ? await ownedRes.json() : [];
        if (Array.isArray(owned) && owned.length) {
          await inactivityDb(env, 'internal_inactivity_finish', { body: { p_user_id: row.user_id, p_status: 'cancelled' } }).catch(function () {});
          result.skipped++;
          continue;
        }
        if (row.email) {
          await fetch(base + '/rest/v1/newsletter_subscribers?email=eq.' + encodeURIComponent(row.email), { method: 'DELETE', headers: serviceHeaders }).catch(function () {});
        }
        const delRes = await fetch(base + '/auth/v1/admin/users/' + encodeURIComponent(row.user_id), { method: 'DELETE', headers: serviceHeaders });
        if (!delRes.ok) throw new Error('Hesap silinemedi: ' + delRes.status);
        await inactivityDb(env, 'internal_inactivity_finish', { body: { p_user_id: row.user_id, p_status: 'deleted' } });
        result.deleted++;
        continue;
      }

      const stage = row.action === 'final_warning' ? 'final_warning' : 'first_warning';
      const loginUrl = await inactivityLoginUrl(env, row.email);
      const mail = inactivityEmail(row, stage, loginUrl);
      await newsletterSend(env, {
        from: 'Mahallemiz <merhaba@mahallemiz.net>',
        to: [row.email],
        reply_to: 'kvkk@mahallemiz.net',
        subject: mail.subject,
        html: mail.html,
        text: mail.text
      });
      if (stage === 'final_warning') result.finalWarned++;
      else result.warned++;
    } catch (e) {
      result.errors.push({ user_id: row.user_id, error: String(e.message || e) });
      const stage = row.action === 'final_warning' ? 'final' : 'first';
      await inactivityDb(env, 'internal_inactivity_email_failed', { body: { p_user_id: row.user_id, p_stage: stage } }).catch(function () {});
    }
  }
  return result;
}

export default {
  async scheduled(event, env, ctx) {
    ctx.waitUntil(cleanupSecurityRateLimits(env));
    if (event.cron === '0 7 * * SUN') ctx.waitUntil(runWeeklyDigest(env));
    else if (event.cron === '0 6 * * *') ctx.waitUntil(runInactivityRetention(env));
    else ctx.waitUntil((async () => { await processSiteNotificationOutbox(env); await sendPendingPushes(env); })());
  },
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname.startsWith('/api/newsletter/')) return newsletter(request, env, url);
    if (url.pathname === '/api/retention/run' && request.method === 'POST') {
      const auth = request.headers.get('authorization') || '';
      if (!env.NEWSLETTER_ADMIN_TOKEN || auth !== 'Bearer ' + env.NEWSLETTER_ADMIN_TOKEN) return newsletterJson({ ok: false, error: 'Yetkisiz.' }, 401);
      return newsletterJson(await runInactivityRetention(env), 200);
    }
    if (url.pathname === '/api/push/run' && request.method === 'POST') {
      const auth = request.headers.get('authorization') || '';
      if (!env.NEWSLETTER_ADMIN_TOKEN || auth !== 'Bearer ' + env.NEWSLETTER_ADMIN_TOKEN) return new Response(JSON.stringify({ ok: false, error: 'Yetkisiz.' }), { status: 401, headers: { 'content-type': 'application/json' } });
      const outbox = await processSiteNotificationOutbox(env);
      const push = await sendPendingPushes(env);
      return new Response(JSON.stringify({ outbox, push }), { status: 200, headers: { 'content-type': 'application/json' } });
    }
    if (url.pathname.startsWith('/api/digest/')) return digest(request, env, url);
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
      'x-frame-options': 'DENY',
      'referrer-policy': 'strict-origin-when-cross-origin',
      'content-security-policy': "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; script-src 'self'; base-uri 'self'; form-action 'self'; frame-ancestors 'none';"
    }
  });
}
