import { securityGuard, withinRateLimit, clientIp, rateLimitedResponse } from '../_lib/security.js';

function decodeJwt(token) {
  try {
    const part = String(token || '').split('.')[1];
    if (!part) return {};
    const s = part.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((part.length + 3) % 4);
    return JSON.parse(atob(s));
  } catch (e) { return {}; }
}

function json(data, status) {
  return new Response(JSON.stringify(data), { status: status || 200, headers: {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store'
  } });
}

export async function onRequestPost(context) {
  const { request, env } = context;
  try {
    const blocked = securityGuard(request);
    if (blocked) return blocked;
    const ip = clientIp(request);
    if (!(await withinRateLimit(env, 'write-grant:' + ip, 20, 900))) return rateLimitedResponse();
    if (!env.SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY || !env.SUPABASE_ANON_KEY) {
      return json({ error: 'Sunucu yapılandırması eksik.' }, 500);
    }

    const auth = request.headers.get('Authorization') || '';
    const currentToken = auth.replace(/^Bearer\s+/i, '').trim();
    let body = {};
    try { const raw = await request.text(); body = raw ? JSON.parse(raw) : {}; } catch (e) { body = {}; }
    const stepupToken = String((body && body.stepup_access_token) || request.headers.get('X-Stepup-Token') || '').trim();
    if (!currentToken || currentToken === 'undefined' || currentToken === 'null') return json({ error: 'Mevcut oturum anahtarı eksik. Lütfen yeniden giriş yap.', missing: 'current' }, 400);
    if (!stepupToken || stepupToken === 'undefined' || stepupToken === 'null') return json({ error: 'Doğrulama anahtarı sunucuya ulaşmadı. Lütfen tekrar dene.', missing: 'stepup' }, 400);

    const base = env.SUPABASE_URL.replace(/\/$/, '');
    const anonHeaders = { apikey: env.SUPABASE_ANON_KEY, 'Content-Type': 'application/json' };
    const serviceHeaders = {
      apikey: env.SUPABASE_SERVICE_ROLE_KEY,
      Authorization: 'Bearer ' + env.SUPABASE_SERVICE_ROLE_KEY,
      'Content-Type': 'application/json'
    };

    const currentUserRes = await fetch(base + '/auth/v1/user', { headers: Object.assign({}, anonHeaders, { Authorization: 'Bearer ' + currentToken }) });
    if (!currentUserRes.ok) return json({ error: 'Mevcut oturum doğrulanamadı.' }, 401);
    const currentUser = await currentUserRes.json();

    const stepupUserRes = await fetch(base + '/auth/v1/user', { headers: Object.assign({}, anonHeaders, { Authorization: 'Bearer ' + stepupToken }) });
    if (!stepupUserRes.ok) return json({ error: 'Yeniden giriş doğrulanamadı. Lütfen tekrar dene.' }, 401);
    const stepupUser = await stepupUserRes.json();

    if (!currentUser.id || !stepupUser.id || currentUser.id !== stepupUser.id) {
      return json({ error: 'Doğrulama aynı hesaba ait değil.' }, 403);
    }

    const currentClaims = decodeJwt(currentToken);
    const stepupClaims = decodeJwt(stepupToken);
    const currentSessionId = String(currentClaims.session_id || '');
    const stepupSessionId = String(stepupClaims.session_id || '');
    const stepupIssuedAt = Number(stepupClaims.iat || 0);
    if (!currentSessionId) return json({ error: 'Oturum kimliği bulunamadı.' }, 400);
    if (!stepupSessionId || stepupSessionId === currentSessionId) {
      return json({ error: 'Yeniden giriş aynı oturumdan yapılamaz. Lütfen yeniden doğrula.' }, 403);
    }
    if (!stepupIssuedAt || (Date.now() / 1000 - stepupIssuedAt) > 300) {
      return json({ error: 'Yeniden giriş süresi doldu. Lütfen tekrar doğrula.' }, 401);
    }

    const amr = Array.isArray(stepupClaims.amr) ? stepupClaims.amr : [];
    const methods = amr.map(function (x) { return String((x && x.method) || x || '').toLowerCase(); }).filter(Boolean);
    const allowedMethods = ['passkey', 'password', 'otp', 'oauth', 'mfa', 'totp'];
    const method = methods.find(function (m) { return allowedMethods.indexOf(m) >= 0; });
    if (!method) return json({ error: 'Yeterli kimlik doğrulama yöntemi bulunamadı.' }, 403);

    const profileRes = await fetch(base + '/rest/v1/profiles?id=eq.' + encodeURIComponent(currentUser.id) + '&select=role&limit=1', { headers: serviceHeaders });
    const profiles = profileRes.ok ? await profileRes.json() : [];
    const role = profiles && profiles[0] ? profiles[0].role : null;
    if (!role) return json({ error: 'Profil bulunamadı.' }, 404);

    const grantSeconds = role === 'admin' ? 600 : 1800;
    const thresholdSeconds = role === 'admin' ? 86400 : 604800;
    const writeUntil = new Date(Date.now() + grantSeconds * 1000).toISOString();
    const upsert = await fetch(base + '/rest/v1/content_write_grants?on_conflict=session_id', {
      method: 'POST',
      headers: Object.assign({}, serviceHeaders, { Prefer: 'resolution=merge-duplicates,return=representation' }),
      body: JSON.stringify({
        session_id: currentSessionId,
        profile_id: currentUser.id,
        write_until: writeUntil,
        verified_at: new Date().toISOString(),
        method: method,
        updated_at: new Date().toISOString()
      })
    });
    if (!upsert.ok) {
      const detail = await upsert.text().catch(function () { return ''; });
      return json({ error: 'Yazma izni oluşturulamadı.', detail: detail.slice(0, 250) }, 502);
    }
    const rows = await upsert.json().catch(function () { return null; });
    const saved = Array.isArray(rows) && rows[0] ? rows[0] : null;
    return json({
      ok: true,
      write_until: saved ? saved.write_until : writeUntil,
      grant_seconds: grantSeconds,
      threshold_seconds: thresholdSeconds,
      method: method
    }, 200);
  } catch (e) {
    return json({ error: 'Beklenmeyen hata.' }, 500);
  }
}
