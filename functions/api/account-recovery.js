import { securityGuard, withinRateLimit, clientIp, rateLimitedResponse, verifyTurnstile } from '../_lib/security.js';
import { recoveryAckEmail, recoverySupportEmail } from '../_lib/email-templates.js';
function esc(v) {
  return String(v == null ? '' : v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function validEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/i.test(String(value || '').trim());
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

    const ack = recoveryAckEmail({ reference: reference, contactName: body.display_name });
    const sup = recoverySupportEmail(row);
    const mails = [];
    const dests = [contactEmail];
    if (email !== contactEmail) dests.push(email);
    for (const to of dests) {
      mails.push(fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: { Authorization: 'Bearer ' + env.RESEND_API_KEY, 'Content-Type': 'application/json' },
        body: JSON.stringify({ from: 'Mahallemiz <noreply@mahallemiz.net>', to: [to], reply_to: 'destek@mahallemiz.net', subject: ack.subject, html: ack.html, text: ack.text })
      }));
    }
    mails.push(fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + env.RESEND_API_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: 'Mahallemiz Güvenlik <noreply@mahallemiz.net>', to: ['destek@mahallemiz.net'], reply_to: contactEmail, subject: sup.subject, html: sup.html, text: sup.text })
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

