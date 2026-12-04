import { securityGuard, withinRateLimit, clientIp, rateLimitedResponse, verifyTurnstile } from '../_lib/security.js';
export async function onRequestPost(context) {
  const { request, env } = context;
  try {
    const blocked = securityGuard(request);
    if (blocked) return blocked;
    const ip = clientIp(request);
    if (!(await withinRateLimit(env, 'institution-lead:' + ip, 20, 900))) return rateLimitedResponse();
    if (!env.SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY) return json({ error: 'Sunucu yapılandırması eksik.' }, 500);
    const body = await request.json().catch(function () { return {}; });
    if (!(await verifyTurnstile(env, body.turnstile_token, ip))) {
      return json({ error: 'Güvenlik doğrulaması gerekli. Lütfen formu yeniden doldur.' }, 400);
    }

    if (String(body.website || '').trim()) return json({ ok: true }, 200);
    const kind = body.kind === 'muhtar' ? 'muhtar' : 'belediye';
    const name = String(body.name || '').trim().slice(0, 160);
    const il = String(body.il || '').trim().slice(0, 80);
    const ilce = String(body.ilce || '').trim().slice(0, 80);
    const contactName = String(body.contact_name || '').trim().slice(0, 100);
    const email = String(body.email || '').trim().toLowerCase().slice(0, 160);
    const phone = String(body.phone || '').trim().slice(0, 40);
    const note = String(body.note || '').trim().slice(0, 1000);
    if (!name || !il || !ilce || !contactName || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || body.consent !== true) {
      return json({ error: 'Lütfen zorunlu alanları ve onay kutusunu doldur.' }, 400);
    }
    const base = env.SUPABASE_URL.replace(/\/$/, '');
    const headers = {
      apikey: env.SUPABASE_SERVICE_ROLE_KEY,
      Authorization: 'Bearer ' + env.SUPABASE_SERVICE_ROLE_KEY,
      'Content-Type': 'application/json'
    };
    if (ip) {
      const cutoff = new Date(Date.now() - 3600 * 1000).toISOString();
      const c = await fetch(base + '/rest/v1/institution_leads?select=id&ip=eq.' + encodeURIComponent(ip) + '&created_at=gte.' + encodeURIComponent(cutoff), { headers: headers });
      if (c.ok) {
        const rows = await c.json();
        if (Array.isArray(rows) && rows.length >= 5) return json({ error: 'Çok fazla başvuru gönderildi. Lütfen daha sonra tekrar deneyin.' }, 429);
      }
    }
    const ins = await fetch(base + '/rest/v1/institution_leads', {
      method: 'POST',
      headers: Object.assign({}, headers, { Prefer: 'return=minimal' }),
      body: JSON.stringify({ kind: kind, name: name, il: il, ilce: ilce, contact_name: contactName, email: email, phone: phone || null, note: note || null, ip: ip, consent_at: new Date().toISOString() })
    });
    if (!ins.ok) return json({ error: 'Başvuru kaydedilemedi.' }, 502);
    if (env.RESEND_API_KEY) {
      const text = 'Yeni kurum başvurusu\n\nTür: ' + kind + '\nKurum: ' + name + '\nİl / İlçe: ' + il + ' / ' + ilce + '\nYetkili: ' + contactName + '\nE-posta: ' + email + '\nTelefon: ' + (phone || '-') + '\n\nNot:\n' + (note || '-');
      const html = '<div style="font-family:Arial,sans-serif;font-size:14px;line-height:1.6;color:#222"><h2>Yeni kurum başvurusu</h2><p><b>Tür:</b> ' + esc(kind) + '<br><b>Kurum:</b> ' + esc(name) + '<br><b>İl / İlçe:</b> ' + esc(il) + ' / ' + esc(ilce) + '<br><b>Yetkili:</b> ' + esc(contactName) + '<br><b>E-posta:</b> ' + esc(email) + '<br><b>Telefon:</b> ' + esc(phone || '-') + '</p><p><b>Not:</b><br>' + esc(note || '-') + '</p></div>';
      await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: { Authorization: 'Bearer ' + env.RESEND_API_KEY, 'Content-Type': 'application/json' },
        body: JSON.stringify({ from: 'Mahallemiz <noreply@mahallemiz.net>', to: ['basin@mahallemiz.net'], reply_to: email, subject: 'Yeni kurum başvurusu: ' + name, html: html, text: text })
      }).catch(function () {});
    }
    return json({ ok: true }, 200);
  } catch (e) {
    return json({ error: 'Başvuru gönderilemedi.' }, 500);
  }
}
function esc(v) {
  return String(v == null ? '' : v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function json(obj, status) {
  return new Response(JSON.stringify(obj), { status: status, headers: { 'Content-Type': 'application/json; charset=utf-8' } });
}
