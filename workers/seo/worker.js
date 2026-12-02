function xmlEscape(value) {
  return String(value || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;');
}

async function businessUrls(env) {
  const res = await fetch(env.SUPABASE_URL.replace(/\/$/, '') + '/rest/v1/rpc/public_business_site_slugs', {
    method: 'POST',
    headers: { apikey: env.SUPABASE_ANON_KEY, 'Content-Type': 'application/json' },
    body: '{}'
  });
  if (!res.ok) return [];
  const rows = await res.json();
  return (Array.isArray(rows) ? rows : []).filter(function (r) { return r.slug; });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname !== '/sitemap.xml') return new Response('Not found', { status: 404 });
    const rows = await businessUrls(env);
    const urls = [
      { loc: 'https://mahallemiz.net/', changefreq: 'weekly', priority: '1.0' },
      { loc: 'https://mahallemiz.net/legal.html', changefreq: 'yearly', priority: '0.3' },
      { loc: 'https://mahallemiz.net/isletme', changefreq: 'monthly', priority: '0.5' }
    ];
    for (const row of rows) {
      urls.push({
        loc: 'https://' + String(row.slug).toLowerCase() + '.mahallemiz.net/',
        lastmod: row.updated_at ? String(row.updated_at).slice(0, 10) : undefined,
        changefreq: 'monthly',
        priority: '0.8'
      });
    }
    const body = '<?xml version="1.0" encoding="UTF-8"?>\n' +
      '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
      urls.map(function (u) {
        return '<url><loc>' + xmlEscape(u.loc) + '</loc>' +
          (u.lastmod ? '<lastmod>' + xmlEscape(u.lastmod) + '</lastmod>' : '') +
          '<changefreq>' + u.changefreq + '</changefreq><priority>' + u.priority + '</priority></url>';
      }).join('\n') + '\n</urlset>';
    return new Response(body, {
      headers: {
        'content-type': 'application/xml; charset=utf-8',
        'cache-control': 'public, max-age=3600',
        'x-content-type-options': 'nosniff'
      }
    });
  }
};
