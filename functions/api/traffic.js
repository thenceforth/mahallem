import { securityGuard, withinRateLimit, clientIp, rateLimitedResponse } from '../_lib/security.js';
export async function onRequestPost(context) {
  const { request, env } = context;
  try {
    const blocked = securityGuard(request);
    if (blocked) return blocked;
    const ip = clientIp(request);
    if (!(await withinRateLimit(env, 'traffic:' + ip, 120, 60))) return rateLimitedResponse();
    const body = await request.json().catch(function () { return {}; });
    const ua = (request.headers.get('User-Agent') || '').slice(0, 500);
    const allowedEvents = new Set(['page_view','landing_view','auth_view','app_open']);
    const requestedEvent = String(body.event || 'page_view');
    const event = allowedEvents.has(requestedEvent) ? requestedEvent : 'page_view';
    const rawPath = String(body.path || '/');
    const path = (rawPath.startsWith('/') && !rawPath.startsWith('//') ? rawPath : '/').slice(0, 500);
    const userId = typeof body.user_id === 'string' && /^[0-9a-f-]{36}$/i.test(body.user_id) ? body.user_id : null;
    const sessionId = typeof body.session_id === 'string' && /^[a-z0-9-]{8,64}$/i.test(body.session_id) ? body.session_id : null;
    const referrer = typeof body.referrer === 'string' ? body.referrer.slice(0, 500) : '';
    const countryHeader = request.headers.get('CF-IPCountry') || '';
    const country = /^[A-Z]{2}$/.test(countryHeader) ? countryHeader : null;
    if (!env.SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY) {
      return new Response(JSON.stringify({ error: 'env missing' }), { status: 500, headers: { 'Content-Type': 'application/json' } });
    }
    const res = await fetch(env.SUPABASE_URL.replace(/\/$/, '') + '/rest/v1/traffic_logs', {
      method: 'POST',
      headers: {
        apikey: env.SUPABASE_SERVICE_ROLE_KEY,
        Authorization: 'Bearer ' + env.SUPABASE_SERVICE_ROLE_KEY,
        'Content-Type': 'application/json',
        Prefer: 'return=minimal'
      },
      body: JSON.stringify({ ip: ip, user_agent: ua, event: event, path: path, user_id: userId, session_id: sessionId, referrer: referrer, country: country })
    });
    if (!res.ok) {
      const txt = await res.text();
      return new Response(JSON.stringify({ error: 'supabase', status: res.status, body: txt.slice(0, 500) }), { status: 502, headers: { 'Content-Type': 'application/json' } });
    }
    return new Response(null, { status: 204 });
  } catch (e) {
    return new Response(JSON.stringify({ error: 'unexpected', detail: String(e).slice(0, 300) }), { status: 500, headers: { 'Content-Type': 'application/json' } });
  }
}
