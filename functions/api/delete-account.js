import { securityGuard, withinRateLimit, clientIp, rateLimitedResponse } from '../_lib/security.js';
export async function onRequestPost(context) {
  const { request, env } = context;
  try {
    const blocked = securityGuard(request);
    if (blocked) return blocked;
    const ip = clientIp(request);
    if (!(await withinRateLimit(env, 'delete-account:' + ip, 20, 900))) return rateLimitedResponse();
    const auth = request.headers.get('Authorization') || '';
    const token = auth.replace(/^Bearer\s+/i, '').trim();
    if (!token) {
      return new Response(JSON.stringify({ error: 'Giriş gerekli.' }), { status: 401, headers: { 'Content-Type': 'application/json' } });
    }
    if (!env.SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY || !env.SUPABASE_ANON_KEY) {
      return new Response(JSON.stringify({ error: 'Sunucu yapılandırması eksik.' }), { status: 500, headers: { 'Content-Type': 'application/json' } });
    }
    const base = env.SUPABASE_URL.replace(/\/$/, '');
    const userRes = await fetch(base + '/auth/v1/user', {
      headers: { Authorization: 'Bearer ' + token, apikey: env.SUPABASE_ANON_KEY }
    });
    if (!userRes.ok) {
      return new Response(JSON.stringify({ error: 'Oturum doğrulanamadı.' }), { status: 401, headers: { 'Content-Type': 'application/json' } });
    }
    const user = await userRes.json();
    const uid = user.id;
    if (!uid) {
      return new Response(JSON.stringify({ error: 'Kullanıcı bulunamadı.' }), { status: 401, headers: { 'Content-Type': 'application/json' } });
    }
    const serviceHeaders = {
      apikey: env.SUPABASE_SERVICE_ROLE_KEY,
      Authorization: 'Bearer ' + env.SUPABASE_SERVICE_ROLE_KEY,
      'Content-Type': 'application/json'
    };
    const profileRes = await fetch(base + '/rest/v1/profiles?id=eq.' + encodeURIComponent(uid) + '&select=role', { headers: serviceHeaders });
    const profiles = profileRes.ok ? await profileRes.json() : [];
    if (profiles && profiles[0] && profiles[0].role === 'admin') {
      return new Response(JSON.stringify({ error: 'Yönetici hesabı bu ekrandan silinemez.' }), { status: 403, headers: { 'Content-Type': 'application/json' } });
    }
    const ownedInstitutionsRes = await fetch(base + '/rest/v1/institutions?owner_id=eq.' + encodeURIComponent(uid) + '&select=name&limit=5', { headers: serviceHeaders });
    const ownedInstitutions = ownedInstitutionsRes.ok ? await ownedInstitutionsRes.json() : [];
    if (Array.isArray(ownedInstitutions) && ownedInstitutions.length) {
      return new Response(JSON.stringify({
        error: 'Kurum sahibi olduğunuz için hesabınız silinemez. Önce yönetici devri yapılmalı.',
        institutions: ownedInstitutions.map(function (i) { return i.name; })
      }), { status: 409, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });
    }
    if (user.email) {
      await fetch(base + '/rest/v1/newsletter_subscribers?email=eq.' + encodeURIComponent(user.email), { method: 'DELETE', headers: serviceHeaders });
    }
    const delRes = await fetch(base + '/auth/v1/admin/users/' + encodeURIComponent(uid), { method: 'DELETE', headers: serviceHeaders });
    if (!delRes.ok) {
      const txt = await delRes.text();
      return new Response(JSON.stringify({ error: 'Hesap silinemedi.', detail: txt.slice(0, 300) }), { status: 502, headers: { 'Content-Type': 'application/json' } });
    }
    return new Response(null, { status: 204 });
  } catch (e) {
    return new Response(JSON.stringify({ error: 'Beklenmeyen hata.' }), { status: 500, headers: { 'Content-Type': 'application/json' } });
  }
}
