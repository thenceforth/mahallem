import { securityGuard, withinRateLimit, clientIp, rateLimitedResponse } from '../../_lib/security.js';
import { newDeviceEmail } from '../../_lib/email-templates.js';
function esc(v) {
  return String(v == null ? '' : v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function deviceLabel(ua) {
  var u = String(ua || '');
  if (/iPhone|iPad|iPod/i.test(u)) return 'iPhone / iPad';
  if (/Android/i.test(u)) return 'Android cihaz';
  if (/Windows/i.test(u)) return 'Windows bilgisayar';
  if (/Macintosh|Mac OS/i.test(u)) return 'Mac bilgisayar';
  if (/Linux/i.test(u)) return 'Linux bilgisayar';
  return 'Bilinmeyen cihaz';
}

function jwtPayload(token) {
  try {
    var part = String(token || '').split('.')[1] || '';
    part = part.replace(/-/g, '+').replace(/_/g, '/');
    while (part.length % 4) part += '=';
    return JSON.parse(atob(part));
  } catch (e) { return {}; }
}

export async function onRequestPost(context) {
  const { request, env } = context;
  try {
    const blocked = securityGuard(request);
    if (blocked) return blocked;
    const ip = clientIp(request);
    if (!(await withinRateLimit(env, 'device:' + ip, 60, 60))) return rateLimitedResponse();
    const auth = request.headers.get('Authorization') || '';
    const token = auth.replace(/^Bearer\s+/i, '').trim();
    if (!token) return json({ error: 'Giriş gerekli.' }, 401);
    if (!env.SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY || !env.SUPABASE_ANON_KEY) return json({ error: 'Sunucu yapılandırması eksik.' }, 500);
    const base = env.SUPABASE_URL.replace(/\/$/, '');
    const userRes = await fetch(base + '/auth/v1/user', { headers: { Authorization: 'Bearer ' + token, apikey: env.SUPABASE_ANON_KEY } });
    if (!userRes.ok) return json({ error: 'Oturum doğrulanamadı.' }, 401);
    const user = await userRes.json();
    if (!user || !user.id) return json({ error: 'Kullanıcı bulunamadı.' }, 401);

    let body = {};
    try { body = await request.json(); } catch (e) {}
    const deviceId = String(body.device_id || '').trim();
    if (!/^[a-f0-9-]{16,64}$/i.test(deviceId)) return json({ error: 'Geçersiz cihaz kimliği.' }, 400);

    const serviceHeaders = {
      apikey: env.SUPABASE_SERVICE_ROLE_KEY,
      Authorization: 'Bearer ' + env.SUPABASE_SERVICE_ROLE_KEY,
      'Content-Type': 'application/json'
    };
    const ua = (request.headers.get('User-Agent') || '').slice(0, 400);
    const action = body.action === 'revoke' ? 'revoke' : (body.action === 'trust' ? 'trust' : 'check');
    const sessionId = jwtPayload(token).session_id || null;

    if (action === 'revoke') {
      const targetRes = await fetch(base + '/rest/v1/user_devices?profile_id=eq.' + encodeURIComponent(user.id) + '&device_id=eq.' + encodeURIComponent(deviceId) + '&select=id,session_id', { headers: serviceHeaders });
      const target = targetRes.ok ? await targetRes.json() : [];
      if (!target || !target.length) return json({ error: 'Cihaz bulunamadı.' }, 404);
      await fetch(base + '/rest/v1/user_devices?profile_id=eq.' + encodeURIComponent(user.id) + '&device_id=eq.' + encodeURIComponent(deviceId), {
        method: 'PATCH',
        headers: serviceHeaders,
        body: JSON.stringify({ revoked_at: new Date().toISOString(), trusted: false })
      });
      if (target[0].session_id) {
        await fetch(base + '/rest/v1/rpc/revoke_user_session', {
          method: 'POST',
          headers: serviceHeaders,
          body: JSON.stringify({ p_profile_id: user.id, p_session_id: target[0].session_id })
        });
      }
      return json({ revoked: true });
    }
    const secRes = await fetch(base + '/rest/v1/user_security?profile_id=eq.' + encodeURIComponent(user.id) + '&select=password_set', { headers: serviceHeaders });
    const secRows = secRes.ok ? await secRes.json() : [];
    const passwordSet = !!(secRows && secRows[0] && secRows[0].password_set);

    const existingRes = await fetch(base + '/rest/v1/user_devices?profile_id=eq.' + encodeURIComponent(user.id) + '&device_id=eq.' + encodeURIComponent(deviceId) + '&select=id,trusted,revoked_at', { headers: serviceHeaders });
    const existing = existingRes.ok ? await existingRes.json() : [];
    if (existing && existing.length) {
      if (existing[0].revoked_at) {
        // Uzaktan kapatılan oturum, yeni ve başarılı bir kimlik doğrulamasıyla
        // cihaz kaydını yeniden açar. Böylece kullanıcı aynı cihazda kilitli kalmaz.
        const restorePatch = { revoked_at: null, trusted: false, last_seen: new Date().toISOString(), user_agent: ua, last_ip: ip || null };
        if (sessionId) restorePatch.session_id = sessionId;
        await fetch(base + '/rest/v1/user_devices?profile_id=eq.' + encodeURIComponent(user.id) + '&device_id=eq.' + encodeURIComponent(deviceId), {
          method: 'PATCH',
          headers: serviceHeaders,
          body: JSON.stringify(restorePatch)
        });
        await fetch(base + '/rest/v1/notifications', {
          method: 'POST',
          headers: serviceHeaders,
          body: JSON.stringify({ profile_id: user.id, kind: 'security', title: 'Cihaz oturumu yeniden açıldı', body: 'Daha önce kapatılan cihaz oturumu yeni girişle yeniden doğrulandı.', link_view: 'profile' })
        }).catch(function () {});
        return json({ new_device: true, trusted: false, password_set: passwordSet, restored: true });
      }
      const trusted = !!existing[0].trusted || action === 'trust';
      const patch = { last_seen: new Date().toISOString(), user_agent: ua, last_ip: ip || null, trusted: trusted };
      if (sessionId) patch.session_id = sessionId;
      await fetch(base + '/rest/v1/user_devices?profile_id=eq.' + encodeURIComponent(user.id) + '&device_id=eq.' + encodeURIComponent(deviceId), {
        method: 'PATCH',
        headers: serviceHeaders,
        body: JSON.stringify(patch)
      });
      if (trusted) return json({ new_device: false, trusted: true });
      return json({ new_device: true, trusted: false, password_set: passwordSet });
    }

    if (action === 'trust') {
      const trustRes = await fetch(base + '/rest/v1/user_devices', {
        method: 'POST',
        headers: serviceHeaders,
        body: JSON.stringify({ profile_id: user.id, device_id: deviceId, user_agent: ua, last_ip: ip || null, trusted: true, session_id: sessionId })
      });
      if (!trustRes.ok) return json({ error: 'Cihaz kaydedilemedi.' }, 502);
      return json({ new_device: false, trusted: true });
    }

    const insertRes = await fetch(base + '/rest/v1/user_devices', {
      method: 'POST',
      headers: serviceHeaders,
      body: JSON.stringify({ profile_id: user.id, device_id: deviceId, user_agent: ua, last_ip: ip || null, trusted: false, session_id: sessionId })
    });
    if (!insertRes.ok) return json({ error: 'Cihaz kaydedilemedi.' }, 502);

    const when = new Date().toLocaleString('tr-TR', { timeZone: 'Europe/Istanbul', dateStyle: 'medium', timeStyle: 'short' });
    const device = deviceLabel(ua);
    const profileRes = await fetch(base + '/rest/v1/profiles?id=eq.' + encodeURIComponent(user.id) + '&select=display_name', { headers: serviceHeaders });
    const profiles = profileRes.ok ? await profileRes.json() : [];
    const displayName = profiles && profiles[0] ? profiles[0].display_name : '';

    await fetch(base + '/rest/v1/notifications', {
      method: 'POST',
      headers: serviceHeaders,
      body: JSON.stringify({ profile_id: user.id, kind: 'security', title: 'Yeni cihazdan giriş', body: device + ' · ' + when, link_view: 'profile' })
    });

    let emailSent = false;
    if (user.email && env.RESEND_API_KEY) {
      const mail = newDeviceEmail({ userName: displayName, when: when, device: device, ip: ip });
      const resend = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: { Authorization: 'Bearer ' + env.RESEND_API_KEY, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          from: 'Mahallemiz <noreply@mahallemiz.net>',
          to: [user.email],
          reply_to: 'destek@mahallemiz.net',
          subject: mail.subject,
          html: mail.html,
          text: mail.text
        })
      });
      emailSent = resend.ok;
    }
    return json({ new_device: true, trusted: false, password_set: passwordSet, email_sent: emailSent });
  } catch (e) {
    return json({ error: 'Beklenmeyen hata.' }, 500);
  }
}

function json(data, status) {
  return new Response(JSON.stringify(data), { status: status || 200, headers: { 'Content-Type': 'application/json' } });
}
