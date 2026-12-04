import { securityGuard, withinRateLimit, clientIp, rateLimitedResponse } from '../../_lib/security.js';
export async function onRequestPost(context) {
  const { request, env } = context;
  try {
    const blocked = securityGuard(request);
    if (blocked) return blocked;
    const ip = clientIp(request);
    if (!(await withinRateLimit(env, 'auth-reject:' + ip, 20, 900))) return rateLimitedResponse();
    if (!env.SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY) return json({ error: 'Sunucu yapılandırması eksik.' }, 500);
    const body = await request.json().catch(function () { return {}; });
    const token = String(body.token || '').trim();
    if (!/^[0-9a-f-]{36}$/i.test(token)) return json({ error: 'Geçersiz bağlantı.' }, 400);
    const base = env.SUPABASE_URL.replace(/\/$/, '');
    const headers = {
      apikey: env.SUPABASE_SERVICE_ROLE_KEY,
      Authorization: 'Bearer ' + env.SUPABASE_SERVICE_ROLE_KEY,
      'Content-Type': 'application/json'
    };
    const rowRes = await fetch(base + '/rest/v1/auth_email_rejections?token=eq.' + encodeURIComponent(token) + '&used_at=is.null&expires_at=gt.' + encodeURIComponent(new Date().toISOString()) + '&select=id,email', { headers: headers });
    const rows = rowRes.ok ? await rowRes.json() : [];
    if (!rows || !rows[0]) return json({ error: 'Bu bağlantı daha önce kullanılmış veya eski bir e-postaya ait. Lütfen en son gelen giriş e-postasındaki bağlantıyı kullanın. Yeni bağlantı için giriş ekranından tekrar e-posta isteyebilirsiniz.' }, 400);
    const email = rows[0].email;
    const lookup = await fetch(base + '/rest/v1/rpc/lookup_auth_user_id', {
      method: 'POST', headers: headers, body: JSON.stringify({ p_email: email })
    });
    let uid = null;
    if (lookup.ok) {
      const v = await lookup.json();
      uid = typeof v === 'string' ? v : (v && v.id) || null;
    }
    let deleted = false;
    if (uid) {
      const userRes = await fetch(base + '/auth/v1/admin/users/' + encodeURIComponent(uid), { headers: headers });
      if (userRes.ok) {
        const user = await userRes.json();
        if (!user.email_confirmed_at) {
          const del = await fetch(base + '/auth/v1/admin/users/' + encodeURIComponent(uid), { method: 'DELETE', headers: headers });
          deleted = del.ok;
        }
      }
    }
    await fetch(base + '/rest/v1/auth_email_rejections?id=eq.' + encodeURIComponent(rows[0].id), {
      method: 'PATCH', headers: Object.assign({}, headers, { Prefer: 'return=minimal' }), body: JSON.stringify({ used_at: new Date().toISOString() })
    });
    return json({ ok: true, deleted: deleted, message: deleted ? 'Doğrulanmamış hesap kaldırıldı.' : 'Bu e-posta doğrulanmış bir hesaba ait; hesabınız korunuyor.' }, 200);
  } catch (e) {
    return json({ error: 'İşlem tamamlanamadı.' }, 500);
  }
}
function json(obj, status) {
  return new Response(JSON.stringify(obj), { status: status, headers: { 'Content-Type': 'application/json; charset=utf-8' } });
}
