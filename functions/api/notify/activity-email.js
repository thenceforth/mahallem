// Yorum / yanıt / etiket e-postaları. Veritabanındaki zamanlanmış görev dakikada bir (bekleyen varsa) çağırır.
// Hangi bildirimin e-postaya dönüşeceğine veritabanı karar verir (claim_activity_emails): okunmuşsa, kişi kapattıysa
// ya da saatlik sınır dolduysa gönderilmez. Bu uç yalnızca gönderir; dışarıdan çağrılması zararsızdır.
import { withinRateLimit, clientIp, rateLimitedResponse } from '../../_lib/security.js';
import { activityEmail } from '../../_lib/email-templates.js';

async function run(context) {
  const { request, env } = context;
  if (!env.SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY || !env.RESEND_API_KEY) {
    return new Response(JSON.stringify({ ok: false, error: 'yapılandırma eksik' }), { status: 503, headers: { 'Content-Type': 'application/json' } });
  }
  if (!(await withinRateLimit(env, 'activity-email:' + clientIp(request), 30, 60))) return rateLimitedResponse();
  const base = env.SUPABASE_URL.replace(/\/$/, '');
  const svc = { apikey: env.SUPABASE_SERVICE_ROLE_KEY, Authorization: 'Bearer ' + env.SUPABASE_SERVICE_ROLE_KEY, 'Content-Type': 'application/json' };
  const r = await fetch(base + '/rest/v1/rpc/claim_activity_emails', { method: 'POST', headers: svc, body: JSON.stringify({ p_limit: 20 }) });
  if (!r.ok) return new Response(JSON.stringify({ ok: false, error: 'kuyruk okunamadı ' + r.status }), { status: 502, headers: { 'Content-Type': 'application/json' } });
  const rows = await r.json();
  let sent = 0, failed = 0; const errors = [];
  for (const row of rows || []) {
    try {
      const origin = 'https://mahallemiz.net';
      const mail = activityEmail({
        kind: row.kind,
        title: row.title,
        body: row.body,
        userName: row.display_name,
        postUrl: row.post_id ? origin + '/?post=' + encodeURIComponent(row.post_id) : origin + '/',
        unsubscribeUrl: origin + '/api/notify/unsubscribe?token=' + encodeURIComponent(row.email_token)
      });
      const res = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: { Authorization: 'Bearer ' + env.RESEND_API_KEY, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          from: 'Mahallemiz <noreply@mahallemiz.net>', to: [row.email], reply_to: 'destek@mahallemiz.net',
          subject: mail.subject, html: mail.html, text: mail.text,
          headers: { 'List-Unsubscribe': '<' + origin + '/api/notify/unsubscribe?token=' + encodeURIComponent(row.email_token) + '>' }
        })
      });
      if (res.ok) sent++; else {
        failed++; errors.push(res.status + ' ' + (await res.text()).slice(0, 200));
        // gitmeyen e-posta saatlik sınıra sayılmasın
        await fetch(base + '/rest/v1/notifications?id=eq.' + encodeURIComponent(row.notification_id), { method: 'PATCH', headers: Object.assign({ Prefer: 'return=minimal' }, svc), body: JSON.stringify({ email_delivered: false }) }).catch(function () {});
      }
    } catch (e) { failed++; errors.push(String(e && e.message || e).slice(0, 200)); }
  }
  return new Response(JSON.stringify({ ok: true, sent, failed, claimed: (rows || []).length, errors }), { headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });
}

export const onRequestPost = run;
export const onRequestGet = run;
