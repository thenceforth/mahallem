import { securityGuard, withinRateLimit, clientIp, rateLimitedResponse } from '../../_lib/security.js';

export async function onRequestPost(context) {
  const { request, env } = context;
  try {
    const blocked = securityGuard(request);
    if (blocked) return blocked;
    const ip = clientIp(request);
    if (!(await withinRateLimit(env, 'admin-delete-account:' + ip, 30, 900))) return rateLimitedResponse();

    const auth = request.headers.get('Authorization') || '';
    const token = auth.replace(/^Bearer\s+/i, '').trim();
    if (!token) return json({ error: 'Giriş gerekli.' }, 401);
    if (!env.SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY || !env.SUPABASE_ANON_KEY) {
      return json({ error: 'Sunucu yapılandırması eksik.' }, 500);
    }

    const base = env.SUPABASE_URL.replace(/\/$/, '');
    const userRes = await fetch(base + '/auth/v1/user', {
      headers: { Authorization: 'Bearer ' + token, apikey: env.SUPABASE_ANON_KEY }
    });
    if (!userRes.ok) return json({ error: 'Oturum doğrulanamadı.' }, 401);
    const moderator = await userRes.json();
    const moderatorId = moderator.id;
    if (!moderatorId) return json({ error: 'Kullanıcı bulunamadı.' }, 401);

    const serviceHeaders = {
      apikey: env.SUPABASE_SERVICE_ROLE_KEY,
      Authorization: 'Bearer ' + env.SUPABASE_SERVICE_ROLE_KEY,
      'Content-Type': 'application/json'
    };

    const modProfileRes = await fetch(base + '/rest/v1/profiles?id=eq.' + encodeURIComponent(moderatorId) + '&select=role', { headers: serviceHeaders });
    const modProfiles = modProfileRes.ok ? await modProfileRes.json() : [];
    if (!modProfiles || !modProfiles[0] || modProfiles[0].role !== 'admin') {
      return json({ error: 'Bu işlem için yönetici yetkisi gerekli.' }, 403);
    }

    const body = await request.json().catch(function () { return {}; });
    const targetId = String(body.profile_id || '').trim();
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(targetId)) {
      return json({ error: 'Geçerli bir hesap seçilmedi.' }, 400);
    }
    if (targetId === moderatorId) return json({ error: 'Kendi hesabınızı buradan silemezsiniz.' }, 400);

    const targetRes = await fetch(base + '/rest/v1/profiles?id=eq.' + encodeURIComponent(targetId) + '&select=id,role,display_name,user_no', { headers: serviceHeaders });
    const targets = targetRes.ok ? await targetRes.json() : [];
    const target = targets && targets[0];
    if (!target) return json({ error: 'Hesap bulunamadı veya zaten silinmiş.' }, 404);
    if (target.role === 'admin') return json({ error: 'Yönetici hesapları buradan silinemez.' }, 403);

    const targetUserRes = await fetch(base + '/auth/v1/admin/users/' + encodeURIComponent(targetId), { headers: serviceHeaders });
    if (!targetUserRes.ok) return json({ error: 'Hesap kaydı bulunamadı.' }, 404);
    const targetUser = await targetUserRes.json();

    const ownedInstitutionsRes = await fetch(base + '/rest/v1/institutions?owner_id=eq.' + encodeURIComponent(targetId) + '&select=name&limit=5', { headers: serviceHeaders });
    const ownedInstitutions = ownedInstitutionsRes.ok ? await ownedInstitutionsRes.json() : [];
    if (Array.isArray(ownedInstitutions) && ownedInstitutions.length) {
      return json({
        error: 'Bu hesap bir kurumun sahibi. Hesabı silmeden önce kurum sahipliğini başka bir onaylı sakine devredin.',
        institutions: ownedInstitutions.map(function (i) { return i.name; })
      }, 409);
    }

    if (targetUser.email) {
      await fetch(base + '/rest/v1/newsletter_subscribers?email=eq.' + encodeURIComponent(targetUser.email), {
        method: 'DELETE',
        headers: serviceHeaders
      }).catch(function () {});
    }

    const delRes = await fetch(base + '/auth/v1/admin/users/' + encodeURIComponent(targetId), {
      method: 'DELETE',
      headers: serviceHeaders
    });
    if (!delRes.ok) {
      const detail = await delRes.text().catch(function () { return ''; });
      return json({ error: 'Hesap silinemedi.', detail: detail.slice(0, 300) }, 502);
    }

    await fetch(base + '/rest/v1/moderation_actions', {
      method: 'POST',
      headers: Object.assign({}, serviceHeaders, { Prefer: 'return=minimal' }),
      body: JSON.stringify({
        moderator_id: moderatorId,
        target_type: 'profile',
        target_id: targetId,
        action: 'admin_delete_account',
        reason: 'Hatalı hesap yönetici tarafından silindi.'
      })
    }).catch(function () {});

    return new Response(null, { status: 204 });
  } catch (e) {
    return json({ error: 'Beklenmeyen hata.' }, 500);
  }
}

function json(data, status) {
  return new Response(JSON.stringify(data), { status: status || 200, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });
}
