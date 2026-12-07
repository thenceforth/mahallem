import { securityGuard, withinRateLimit, clientIp, rateLimitedResponse, verifyTurnstile } from '../../_lib/security.js';
import { passwordRecoveryEmail } from '../../_lib/email-templates.js';
export async function onRequestPost(context) {
  const { request, env } = context;
  try {
    const blocked = securityGuard(request);
    if (blocked) return blocked;
    const ip = clientIp(request);
    if (!(await withinRateLimit(env, 'password-recovery:' + ip, 20, 900))) return rateLimitedResponse();
    if (!env.SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY || !env.RESEND_API_KEY) return json({ error: 'Sunucu yapılandırması eksik.' }, 500);
    const body = await request.json().catch(function () { return {}; });
    if (!(await verifyTurnstile(env, body.turnstile_token, ip))) {
      return json({ error: 'Güvenlik doğrulaması gerekli. Lütfen formu yeniden doldur.' }, 400);
    }

    const email = String(body.email || '').trim().toLowerCase();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || email.length > 160) return json({ error: 'Geçerli bir e-posta adresi gir.' }, 400);
    const base = env.SUPABASE_URL.replace(/\/$/, '');
    const serviceHeaders = { apikey: env.SUPABASE_SERVICE_ROLE_KEY, Authorization: 'Bearer ' + env.SUPABASE_SERVICE_ROLE_KEY, 'Content-Type': 'application/json' };
    const cutoff = new Date(Date.now() - 3600 * 1000).toISOString();
    let filter = 'email.eq.' + encodeURIComponent(email);
    if (ip) filter = 'or=(ip.eq.' + encodeURIComponent(ip) + ',email.eq.' + encodeURIComponent(email) + ')';
    const countRes = await fetch(base + '/rest/v1/auth_email_requests?select=id&created_at=gte.' + encodeURIComponent(cutoff) + '&' + filter, { headers: serviceHeaders });
    if (countRes.ok) {
      const rows = await countRes.json();
      if (Array.isArray(rows) && rows.length >= 8) return json({ error: 'Çok fazla parola sıfırlama isteği. Lütfen biraz sonra tekrar dene.' }, 429);
    }
    await fetch(base + '/rest/v1/auth_email_requests', {
      method: 'POST',
      headers: Object.assign({}, serviceHeaders, { Prefer: 'return=minimal' }),
      body: JSON.stringify({ email: email, ip: ip })
    }).catch(function () {});

    const linkRes = await fetch(base + '/auth/v1/admin/generate_link', {
      method: 'POST',
      headers: serviceHeaders,
      body: JSON.stringify({ type: 'recovery', email: email, options: { redirect_to: 'https://mahallemiz.net/?sifre=sifirla' } })
    });
    // Kullanıcı yoksa da aynı yanıt verilir; hesap varlığı açığa çıkarılmaz.
    if (!linkRes.ok) return json({ ok: true });
    const linkData = await linkRes.json().catch(function () { return {}; });
    const tokenHash = linkData.hashed_token || '';
    if (!tokenHash) return json({ ok: true });
    const verifyUrl = 'https://mahallemiz.net/api/auth/verify?token_hash=' + encodeURIComponent(tokenHash) + '&type=recovery&redirect_to=https%3A%2F%2Fmahallemiz.net%2F%3Fsifre%3Dsifirla';
    const mail = passwordRecoveryEmail({ verifyUrl: verifyUrl });
    const resend = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + env.RESEND_API_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: 'Mahallemiz <noreply@mahallemiz.net>', to: [email], reply_to: 'destek@mahallemiz.net', subject: mail.subject, html: mail.html, text: mail.text })
    });
    if (!resend.ok) return json({ error: 'E-posta gönderilemedi.' }, 502);
    return json({ ok: true });
  } catch (e) {
    return json({ error: 'İşlem tamamlanamadı.' }, 500);
  }
}
function json(obj, status) {
  return new Response(JSON.stringify(obj), { status: status, headers: { 'Content-Type': 'application/json; charset=utf-8' } });
}
