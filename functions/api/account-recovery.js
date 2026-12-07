import { securityGuard, withinRateLimit, clientIp, rateLimitedResponse, verifyTurnstile } from '../_lib/security.js';
import { socialFollowHtml } from '../_lib/email-social.js';
function esc(v) {
  return String(v == null ? '' : v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function validEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/i.test(String(value || '').trim());
}

function ackHtml(reference, contactName) {
  return '<!doctype html><html lang="tr"><body style="margin:0;padding:0;background:#F6F4EE;font-family:Arial,Helvetica,sans-serif;color:#152019">' +
    '<div style="padding:28px 12px"><div style="max-width:580px;margin:0 auto;background:#fff;border:1px solid #E6E1D6;border-radius:18px;overflow:hidden">' +
    '<div style="padding:22px 26px;border-bottom:1px solid #EFEBE1"><div style="font-size:20px;font-weight:800;color:#16694C;letter-spacing:-.03em">Mahallemiz</div><div style="font-size:11px;color:#7A857E;margin-top:3px">Hesap güvenliği</div></div>' +
    '<div style="padding:25px 26px"><div style="display:inline-block;background:#FBF1DE;color:#8A5A2B;border-radius:999px;padding:5px 11px;font-size:11px;font-weight:700">Talep alındı</div>' +
    '<h1 style="margin:14px 0 8px;font-size:22px;line-height:1.3">Hesap kurtarma talebin</h1>' +
    '<p style="margin:0 0 12px;color:#526057;font-size:13.5px;line-height:1.65">Merhaba ' + esc(contactName || 'komşu') + ', hesabına erişim sorunu için talebini aldık. Referans numaran:</p>' +
    '<div style="margin:16px 0;padding:13px 15px;border-radius:11px;background:#F8FAF8;border:1px solid #E2ECE5;font-size:19px;font-weight:800;letter-spacing:.06em;color:#16694C;text-align:center">' + esc(reference) + '</div>' +
    '<p style="margin:0 0 10px;color:#526057;font-size:13px;line-height:1.65">Talebin güvenlik ekibimiz tarafından incelenecek. Kimlik doğrulaması için kayıtlı e-posta hesabına erişim, hesap bilgileri ve son cihaz hareketleri kontrol edilecek.</p>' +
    '<p style="margin:0;color:#526057;font-size:13px;line-height:1.65">Bu talebi sen başlatmadıysan bu e-postayı yok sayabilirsin. Destek ekibimiz senden asla parola, doğrulama kodu veya kimlik belgesi fotoğrafı istemez.</p>' +
    '<p style="margin:20px 0 0"><a href="https://mahallemiz.net/hesap-kurtarma" style="display:inline-block;background:#16694C;color:#fff;text-decoration:none;border-radius:9px;padding:11px 17px;font-size:13px;font-weight:700">Kurtarma sayfası</a></p>' +
    socialFollowHtml() + '</div>' +
    '<div style="padding:15px 26px;background:#FBF9F3;color:#8A948E;font-size:10.5px;line-height:1.5">Mahallemiz · mahallemiz.net · destek@mahallemiz.net</div>' +
    '</div></div></body></html>';
}

function supportHtml(row) {
  return '<div style="font-family:Arial,sans-serif;color:#1B2A22;line-height:1.6">' +
    '<h2 style="color:#16694C">Hesap kurtarma talebi · ' + esc(row.reference) + '</h2>' +
    '<table cellpadding="6" style="border-collapse:collapse;font-size:13px">' +
    '<tr><td><b>Kayıtlı e-posta</b></td><td>' + esc(row.email) + '</td></tr>' +
    '<tr><td><b>İletişim e-postası</b></td><td>' + esc(row.contact_email || '—') + '</td></tr>' +
    '<tr><td><b>Profil eşleşmesi</b></td><td>' + esc(row.profile_id || 'Bulunamadı') + '</td></tr>' +
    '<tr><td><b>MH no</b></td><td>' + esc(row.user_no || '—') + '</td></tr>' +
    '<tr><td><b>Görünen ad</b></td><td>' + esc(row.display_name || '—') + '</td></tr>' +
    '<tr><td><b>Mahalle</b></td><td>' + esc(row.hood || '—') + '</td></tr>' +
    '<tr><td><b>Talep türü</b></td><td>' + esc(row.issue) + '</td></tr>' +
    '<tr><td><b>IP</b></td><td>' + esc(row.ip || '—') + '</td></tr></table>' +
    '<h3>Açıklama</h3><p style="white-space:pre-wrap;background:#F8FAF8;border:1px solid #E2ECE5;border-radius:9px;padding:12px">' + esc(row.details || '—') + '</p>' +
    '<p style="color:#8A5A2B"><b>Not:</b> Talep otomatik olarak hesabı kilitlemez. Kimlik doğrulaması yapılmadan oturum veya 2FA sıfırlanmamalıdır.</p></div>';
}

export async function onRequestPost(context) {
  const { request, env } = context;
  try {
    const blocked = securityGuard(request);
    if (blocked) return blocked;
    const ip = clientIp(request);
    if (!(await withinRateLimit(env, 'account-recovery:' + ip, 20, 900))) return rateLimitedResponse();
    if (!env.SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY || !env.RESEND_API_KEY) return json({ error: 'Sunucu yapılandırması eksik.' }, 500);
    let body = {};
    try { body = await request.json(); } catch (e) {}
    if (!(await verifyTurnstile(env, body.turnstile_token, ip))) return json({ error: 'Güvenlik doğrulaması gerekli. Lütfen formu yeniden doldur.' }, 400);
    if (String(body.website || '').trim()) return json({ ok: true });
    const email = String(body.email || '').trim().toLowerCase();
    const contactEmail = String(body.contact_email || '').trim().toLowerCase() || email;
    const issue = String(body.issue || 'account_stolen').trim().slice(0, 60);
    const details = String(body.details || '').trim().slice(0, 2000);
    if (!validEmail(email)) return json({ error: 'Geçerli bir e-posta adresi gir.' }, 400);
    if (!validEmail(contactEmail)) return json({ error: 'Geçerli bir iletişim e-postası gir.' }, 400);
    if (!details || details.length < 20) return json({ error: 'Durumu en az 20 karakterle açıkla.' }, 400);
    if (body.consent !== true) return json({ error: 'Gizlilik ve güvenlik metnini onaylaman gerekir.' }, 400);

    const base = env.SUPABASE_URL.replace(/\/$/, '');
    const serviceHeaders = { apikey: env.SUPABASE_SERVICE_ROLE_KEY, Authorization: 'Bearer ' + env.SUPABASE_SERVICE_ROLE_KEY, 'Content-Type': 'application/json' };
    const cutoff = new Date(Date.now() - 60 * 60 * 1000).toISOString();
    if (ip) {
      const rl = await fetch(base + '/rest/v1/account_recovery_requests?select=id&ip=eq.' + encodeURIComponent(ip) + '&created_at=gte.' + encodeURIComponent(cutoff) + '&limit=1', { headers: serviceHeaders });
      const recent = rl.ok ? await rl.json() : [];
      if (recent && recent.length >= 3) return json({ error: 'Çok fazla talep gönderildi. Lütfen daha sonra tekrar dene.' }, 429);
    }

    let profileId = null;
    try {
      const lookup = await fetch(base + '/rest/v1/rpc/find_profile_by_email', { method: 'POST', headers: serviceHeaders, body: JSON.stringify({ p_email: email }) });
      if (lookup.ok) { const val = await lookup.json(); profileId = typeof val === 'string' ? val : (val && val[0]) || null; }
    } catch (e) {}

    const insert = await fetch(base + '/rest/v1/account_recovery_requests?select=reference,created_at', {
      method: 'POST',
      headers: Object.assign({}, serviceHeaders, { Prefer: 'return=representation' }),
      body: JSON.stringify({
        profile_id: profileId, email, contact_email: contactEmail,
        user_no: String(body.user_no || '').trim().slice(0, 30) || null,
        display_name: String(body.display_name || '').trim().slice(0, 80) || null,
        hood: String(body.hood || '').trim().slice(0, 100) || null,
        issue: ['account_stolen','email_lost','mfa_lost','other'].indexOf(issue) >= 0 ? issue : 'account_stolen',
        details, ip: ip || null
      })
    });
    if (!insert.ok) return json({ error: 'Talep kaydedilemedi.' }, 502);
    const rows = await insert.json();
    const reference = rows && rows[0] ? rows[0].reference : '';
    const row = { reference, email, contact_email: contactEmail, profile_id: profileId, user_no: body.user_no, display_name: body.display_name, hood: body.hood, issue, details, ip };

    const mails = [];
    const dests = [contactEmail];
    if (email !== contactEmail) dests.push(email);
    for (const to of dests) {
      mails.push(fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: { Authorization: 'Bearer ' + env.RESEND_API_KEY, 'Content-Type': 'application/json' },
        body: JSON.stringify({ from: 'Mahallemiz <noreply@mahallemiz.net>', to: [to], reply_to: 'destek@mahallemiz.net', subject: 'Hesap kurtarma talebin alındı · ' + reference, html: ackHtml(reference, body.display_name) })
      }));
    }
    mails.push(fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + env.RESEND_API_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: 'Mahallemiz Güvenlik <noreply@mahallemiz.net>', to: ['destek@mahallemiz.net'], reply_to: contactEmail, subject: '[KURTARMA] ' + reference + ' · ' + email, html: supportHtml(row) })
    }));
    await Promise.allSettled(mails);
    return json({ ok: true, reference });
  } catch (e) {
    return json({ error: 'Beklenmeyen hata.' }, 500);
  }
}

function json(data, status) {
  return new Response(JSON.stringify(data), { status: status || 200, headers: { 'Content-Type': 'application/json' } });
}

