import { securityGuard, withinRateLimit, clientIp, rateLimitedResponse, verifyTurnstile } from '../../_lib/security.js';
import { magicLinkEmail } from '../../_lib/email-templates.js';
export async function onRequestPost(context) {
  const { request, env } = context;
  try {
    const blocked = securityGuard(request);
    if (blocked) return blocked;
    const ip = clientIp(request);
    if (!(await withinRateLimit(env, 'send-link:' + ip, 20, 900))) return rateLimitedResponse();
    if (!env.SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY || !env.RESEND_API_KEY) {
      return json({ error: 'Sunucu yapılandırması eksik.' }, 500);
    }
    const body = await request.json().catch(function () { return {}; });
    if (!(await verifyTurnstile(env, body.turnstile_token, ip))) {
      return json({ error: 'Güvenlik doğrulaması gerekli. Lütfen formu yeniden doldur.' }, 400);
    }

    const email = String(body.email || '').trim().toLowerCase();
    const name = String(body.display_name || '').trim().slice(0, 40);
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || email.length > 160) {
      return json({ error: 'Geçerli bir e-posta adresi gir.' }, 400);
    }
    const base = env.SUPABASE_URL.replace(/\/$/, '');
    const serviceHeaders = {
      apikey: env.SUPABASE_SERVICE_ROLE_KEY,
      Authorization: 'Bearer ' + env.SUPABASE_SERVICE_ROLE_KEY,
      'Content-Type': 'application/json'
    };
    const cutoff = new Date(Date.now() - 3600 * 1000).toISOString();
    let filter = 'email.eq.' + encodeURIComponent(email);
    if (ip) filter = 'or=(ip.eq.' + encodeURIComponent(ip) + ',email.eq.' + encodeURIComponent(email) + ')';
    const countRes = await fetch(base + '/rest/v1/auth_email_requests?select=id&created_at=gte.' + encodeURIComponent(cutoff) + '&' + filter, { headers: serviceHeaders });
    if (countRes.ok) {
      const rows = await countRes.json();
      if (Array.isArray(rows) && rows.length >= 10) {
        return json({ error: 'Çok fazla giriş bağlantısı istendi. Lütfen birkaç dakika sonra tekrar dene.' }, 429);
      }
    }
    await fetch(base + '/rest/v1/auth_email_requests', {
      method: 'POST',
      headers: Object.assign({}, serviceHeaders, { Prefer: 'return=minimal' }),
      body: JSON.stringify({ email: email, ip: ip })
    }).catch(function () {});

    const rejectToken = crypto.randomUUID();
    const rejectRes = await fetch(base + '/rest/v1/auth_email_rejections', {
      method: 'POST',
      headers: Object.assign({}, serviceHeaders, { Prefer: 'return=minimal' }),
      body: JSON.stringify({ token: rejectToken, email: email })
    });
    if (!rejectRes.ok) {
      return json({ error: 'E-posta güvenlik kaydı oluşturulamadı.' }, 500);
    }
    const rejectUrl = 'https://mahallemiz.net/giris-iptal?token=' + encodeURIComponent(rejectToken);

    async function makeLink() {
      const res = await fetch(base + '/auth/v1/admin/generate_link', {
        method: 'POST',
        headers: serviceHeaders,
        body: JSON.stringify({ type: 'magiclink', email: email, options: { redirect_to: 'https://mahallemiz.net/' } })
      });
      return res;
    }
    let linkRes = await makeLink();
    if (!linkRes.ok) {
      await fetch(base + '/auth/v1/admin/users', {
        method: 'POST',
        headers: serviceHeaders,
        body: JSON.stringify({ email: email, email_confirm: false, user_metadata: { display_name: name || email.split('@')[0] } })
      }).catch(function () {});
      linkRes = await makeLink();
    }
    if (!linkRes.ok) {
      return json({ error: 'Giriş bağlantısı oluşturulamadı.' }, 502);
    }
    const linkData = await linkRes.json();
    const tokenHash = linkData.hashed_token || '';
    if (!tokenHash) return json({ error: 'Giriş bağlantısı oluşturulamadı.' }, 502);
    const verifyUrl = 'https://mahallemiz.net/api/auth/verify?token_hash=' + encodeURIComponent(tokenHash) + '&type=magiclink&redirect_to=https%3A%2F%2Fmahallemiz.net%2F';
    const mail = magicLinkEmail({ verifyUrl: verifyUrl, rejectUrl: rejectUrl });
    const resend = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + env.RESEND_API_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: 'Mahallemiz <noreply@mahallemiz.net>', to: [email], reply_to: 'destek@mahallemiz.net', subject: mail.subject, html: mail.html, text: mail.text })
    });
    if (!resend.ok) {
      const txt = await resend.text();
      return json({ error: 'E-posta gönderilemedi.', detail: txt.slice(0, 200) }, 502);
    }
    return json({ ok: true }, 200);
  } catch (e) {
    return json({ error: 'Bağlantı gönderilemedi.' }, 500);
  }
}
function json(obj, status) {
  return new Response(JSON.stringify(obj), { status: status, headers: { 'Content-Type': 'application/json; charset=utf-8' } });
}
