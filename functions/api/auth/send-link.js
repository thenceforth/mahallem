import { securityGuard, withinRateLimit, clientIp, rateLimitedResponse, verifyTurnstile } from '../../_lib/security.js';
import { socialFollowHtml, socialFollowText } from '../../_lib/email-social.js';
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
    const button = function (label) {
      return '<p style="margin:20px 0;"><a href="' + verifyUrl + '" style="display:inline-block;background:#1B5E4A;color:#ffffff;text-decoration:none;padding:12px 20px;border-radius:8px;font-weight:700;font-size:15px;">' + label + '</a></p>';
    };
    const html = '<div style="background:#F6F1E7;padding:24px 12px;font-family:Arial,Helvetica,sans-serif;color:#24352D;">' +
      '<div style="max-width:560px;margin:0 auto;background:#ffffff;border:1px solid #E4DDCF;border-radius:14px;overflow:hidden;">' +
      '<div style="background:#1B5E4A;padding:20px 28px;color:#ffffff;font-size:20px;font-weight:800;letter-spacing:-0.3px;">Mahallemiz</div>' +
      '<div style="padding:28px 28px 20px;font-size:15px;line-height:1.65;">' +
      '<h1 style="margin:0 0 14px;font-size:22px;line-height:1.3;color:#173F32;">Giriş bağlantın hazır</h1>' +
      '<p style="margin:0 0 12px;">Merhaba,</p><p style="margin:0 0 12px;">Mahallemiz hesabına güvenli giriş yapmak için aşağıdaki butonu kullan.</p>' + button('Güvenli giriş yap') +
      '<p style="margin:0 0 10px;">Bu bağlantı tek kullanımlıktır ve kısa süre geçerlidir. İstemediysen yok sayabilirsin.</p>' +
      '<div style="border-top:1px solid #E4DDCF;margin:24px 0 20px;"></div><div lang="en" style="color:#3C4A43;">' +
      '<h2 style="margin:0 0 12px;font-size:19px;line-height:1.3;color:#173F32;">Your sign-in link is ready</h2>' +
      '<p style="margin:0 0 12px;">Use the button below to securely sign in to your Mahallemiz account.</p>' + button('Sign in securely') +
      '<p style="margin:0;font-size:13px;color:#68746D;">This link is single-use and expires shortly. If you did not request it, you can ignore this email.</p></div></div>' +
      '<div style="padding:16px 28px;background:#F7FBF9;border-top:1px solid #E4DDCF;color:#68746D;font-size:12px;line-height:1.6;">' +
      '<p style="margin:0 0 6px;">Mahallemiz — mahallenin komşuluk ağı<br><a href="https://mahallemiz.net" style="color:#1B5E4A;text-decoration:none;">mahallemiz.net</a> · <a href="mailto:destek@mahallemiz.net" style="color:#1B5E4A;text-decoration:none;">destek@mahallemiz.net</a></p>' +
      socialFollowHtml() +
      '<p style="margin:12px 0 10px;">Bu girişi siz istemediyseniz <a href="' + rejectUrl + '" style="color:#A33131;text-decoration:underline;">bu ben değilim</a> diyebilirsiniz. · If this wasn’t you, <a href="' + rejectUrl + '" style="color:#A33131;text-decoration:underline;">let us know</a>.</p>' +
      '<p style="margin:0;color:#8A948E;">Bu e-posta noreply@mahallemiz.net adresinden gönderilmiştir. · This email was sent from noreply@mahallemiz.net.</p></div></div></div>';
    const resend = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + env.RESEND_API_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: 'Mahallemiz <noreply@mahallemiz.net>',
        to: [email],
        reply_to: 'destek@mahallemiz.net',
        subject: 'Mahallemiz giriş bağlantın hazır · Your Mahallemiz sign-in link',
        html: html,
        text: 'Mahallemiz giriş bağlantın hazır: ' + verifyUrl + '\n\nYour Mahallemiz sign-in link: ' + verifyUrl + '\n\nBu girişi siz istemediyseniz: ' + rejectUrl + '\nIf this wasn’t you: ' + rejectUrl + '\n\nBu bağlantı tek kullanımlıktır. / This link is single-use.\n\n' + socialFollowText()
      })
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
