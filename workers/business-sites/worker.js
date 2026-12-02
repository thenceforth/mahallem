export default {
  async fetch(request) {
    const url = new URL(request.url);
    const host = url.hostname.toLowerCase();

    // www ana siteye gitsin; işletme alt alanına düşmesin.
    if (host === 'www.mahallemiz.net') {
      const apex = new URL(url.pathname + url.search, 'https://mahallemiz.net');
      return fetch(apex.toString(), { method: request.method, headers: request.headers });
    }

    const parts = host.split('.');
    if (parts.length < 3 || parts.slice(-2).join('.') !== 'mahallemiz.net') {
      return new Response('Sayfa bulunamadı.', { status: 404, headers: { 'content-type': 'text/plain; charset=utf-8' } });
    }

    const slug = parts[0];
    if (!/^[a-z0-9](?:[a-z0-9-]{1,78}[a-z0-9])?$/.test(slug)) {
      return new Response('Geçersiz işletme adresi.', { status: 404, headers: { 'content-type': 'text/plain; charset=utf-8' } });
    }

    const isRoot = url.pathname === '/' || url.pathname === '';
    const targetPath = isRoot ? '/isletme' : url.pathname;
    const targetSearch = isRoot ? '?slug=' + encodeURIComponent(slug) : url.search;
    const target = 'https://mahallemiz.pages.dev' + targetPath + targetSearch;
    const headers = new Headers(request.headers);
    headers.delete('host');
    return fetch(target, { method: request.method, headers });
  }
};
