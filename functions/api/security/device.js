import { securityGuard, withinRateLimit, clientIp, rateLimitedResponse } from '../../_lib/security.js';
import { socialFollowHtml } from '../../_lib/email-social.js';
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

function securityEmailHtml(userName, when, device, ip) {
  return '<!doctype html><html lang="tr"><body style="margin:0;padding:0;background:#F6F4EE;font-family:-apple-system,BlinkMacSystemFont,Segoe UI,Roboto,Arial,sans-serif;color:#152019">' +
    '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#F6F4EE;padding:28px 12px"><tr><td align="center">' +
    '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#FFFFFF;border:1px solid #E6E1D6;border-radius:18px;overflow:hidden">' +
    '<tr><td style="padding:25px 28px 18px;border-bottom:1px solid #EFEBE1">' +
    '<div style="font-size:20px;font-weight:800;letter-spacing:-.03em;color:#16694C">Mahallemiz</div>' +
    '<div style="font-size:11px;color:#7A857E;margin-top:3px">Komşuluk ağı</div></td></tr>' +
    '<tr><td style="padding:26px 28px 8px">' +
    '<div style="display:inline-block;background:#FBF1DE;color:#8A5A2B;border-radius:999px;padding:5px 11px;font-size:11px;font-weight:700">Güvenlik bildirimi</div>' +
    '<h1 style="margin:15px 0 8px;font-size:22px;line-height:1.25;letter-spacing:-.03em">Yeni cihazdan giriş yapıldı</h1>' +
    '<p style="margin:0;color:#526057;font-size:13.5px;line-height:1.65">Merhaba ' + esc(userName || 'komşu') + ', Mahallemiz hesabına yeni bir cihazdan giriş yapıldı.</p>' +
    '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:18px 0;background:#F8FAF8;border:1px solid #E2ECE5;border-radius:12px"><tr><td style="padding:13px 15px;font-size:12.5px;line-height:1.9;color:#526057">' +
    '<b style="color:#152019">Cihaz:</b> ' + esc(device) + '<br>' +
    '<b style="color:#152019">IP:</b> ' + esc(ip || '—') + '<br>' +
    '<b style="color:#152019">Zaman:</b> ' + esc(when) + '</td></tr></table>' +
    '<p style="margin:0 0 18px;color:#526057;font-size:13px;line-height:1.65">Bu girişi sen yaptıysan işlem yapmana gerek yok. Tanımadığın bir girişse hesabına girip oturumu kapatabilir ve destek ekibimize yazabilirsin.</p>' +
    '<a href="https://mahallemiz.net/" style="display:inline-block;background:#16694C;color:#FFFFFF;text-decoration:none;border-radius:10px;padding:11px 18px;font-size:13px;font-weight:700">Mahallemiz’e git</a>' +
    '<p style="margin:20px 0 0;color:#8A948E;font-size:11px;line-height:1.6">Bu e-posta hesabının güvenliği için gönderildi. Soruların için destek@mahallemiz.net adresine yazabilirsin.</p>' +
    socialFollowHtml() +
    '</td></tr><tr><td style="padding:16px 28px;background:#FBF9F3;color:#8A948E;font-size:10.5px;line-height:1.5">Mahallemiz · mahallemiz.net</td></tr>' +
    '</table></td></tr></table></body></html>';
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
      const resend = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: { Authorization: 'Bearer ' + env.RESEND_API_KEY, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          from: 'Mahallemiz <noreply@mahallemiz.net>',
          to: [user.email],
          reply_to: 'destek@mahallemiz.net',
          subject: 'Yeni cihazdan giriş yapıldı · Mahallemiz',
          html: securityEmailHtml(displayName, when, device, ip)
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
