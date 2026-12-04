const ALLOWED_HOSTS = new Set(['mahallemiz.net', 'www.mahallemiz.net']);
const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1']);

export function clientIp(request) {
  const raw = request.headers.get('CF-Connecting-IP') || request.headers.get('X-Forwarded-For') || '';
  const ip = String(raw).split(',')[0].trim().slice(0, 80);
  return ip || null;
}

export function securityGuard(request, options) {
  const opts = options || {};
  const requireJson = opts.requireJson !== false;
  const origin = request.headers.get('Origin') || '';
  if (origin) {
    try {
      const u = new URL(origin);
      const hostOk = ALLOWED_HOSTS.has(u.hostname) || LOCAL_HOSTS.has(u.hostname) || u.hostname.endsWith('.mahallemiz.pages.dev');
      if (u.protocol !== 'https:' && !LOCAL_HOSTS.has(u.hostname)) return blocked('Geçersiz kaynak.');
      if (!hostOk) return blocked('Bu kaynaktan işlem yapılamaz.');
    } catch (e) { return blocked('Geçersiz kaynak.'); }
  }
  const site = request.headers.get('Sec-Fetch-Site') || '';
  if (site === 'cross-site') return blocked('Çapraz site isteği reddedildi.');
  if (requireJson) {
    const type = (request.headers.get('Content-Type') || '').toLowerCase();
    if (!type.startsWith('application/json')) return blocked('Geçersiz içerik türü.', 415);
  }
  const len = Number(request.headers.get('Content-Length') || 0);
  if (len > 65536) return blocked('İstek çok büyük.', 413);
  return null;
}

function blocked(message, status) {
  return new Response(JSON.stringify({ error: message }), {
    status: status || 403,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }
  });
}

export async function withinRateLimit(env, key, limit, windowSeconds) {
  try {
    if (!env || !env.SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY) return true;
    const res = await fetch(env.SUPABASE_URL.replace(/\/$/, '') + '/rest/v1/rpc/security_bump_rate_limit', {
      method: 'POST',
      headers: {
        apikey: env.SUPABASE_SERVICE_ROLE_KEY,
        Authorization: 'Bearer ' + env.SUPABASE_SERVICE_ROLE_KEY,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ p_key: String(key || '').slice(0, 180), p_limit: limit, p_window_seconds: windowSeconds })
    });
    if (!res.ok) return true;
    const value = await res.json().catch(function () { return true; });
    return value !== false;
  } catch (e) { return true; }
}

export function rateLimitedResponse() {
  return new Response(JSON.stringify({ error: 'Çok fazla istek gönderildi. Lütfen biraz sonra tekrar dene.' }), {
    status: 429,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'Retry-After': '60' }
  });
}

export function securityHeaders(response) {
  const headers = new Headers(response.headers || {});
  headers.set('X-Content-Type-Options', 'nosniff');
  headers.set('X-Frame-Options', 'DENY');
  headers.set('Referrer-Policy', 'no-referrer');
  headers.set('Cache-Control', 'no-store');
  headers.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), payment=(), usb=()');
  headers.set('X-Robots-Tag', 'noindex, nofollow');
  headers.set('Content-Security-Policy', "default-src 'none'; frame-ancestors 'none'; base-uri 'none'");
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers: headers });
}

