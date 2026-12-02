function escapeHtml(v) {
  return String(v == null ? '' : v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

async function processQueue(env) {
  const base = env.SUPABASE_URL.replace(/\/$/, '');
  const headers = {
    apikey: env.SUPABASE_SERVICE_ROLE_KEY,
    Authorization: 'Bearer ' + env.SUPABASE_SERVICE_ROLE_KEY,
    'Content-Type': 'application/json',
  };
  const listRes = await fetch(base + '/rest/v1/admin_email_queue?select=id,subject,body,attempts&sent_at=is.null&order=created_at.asc&limit=20', { headers });
  if (!listRes.ok) return { ok: false, status: listRes.status, error: await listRes.text() };
  const rows = await listRes.json();
  let sent = 0;
  for (const row of rows) {
    try {
      await env.SEND_EMAIL.send({
        from: { email: 'noreply@mahallemiz.net', name: 'Mahallemiz' },
        to: env.ADMIN_EMAIL,
        subject: row.subject,
        text: row.body,
        html: '<div style="font-family:Arial,sans-serif;line-height:1.6;color:#1f2a24">' +
          '<h2 style="color:#16694C">' + escapeHtml(row.subject) + '</h2>' +
          '<pre style="white-space:pre-wrap;font-family:Arial,sans-serif;font-size:14px">' + escapeHtml(row.body) + '</pre>' +
          '<p style="margin-top:20px"><a href="https://mahallemiz.net/admin.html" style="background:#16694C;color:#fff;padding:10px 16px;border-radius:8px;text-decoration:none">Yönetim panelini aç</a></p></div>',
      });
      await fetch(base + '/rest/v1/admin_email_queue?id=eq.' + encodeURIComponent(row.id), {
        method: 'PATCH',
        headers,
        body: JSON.stringify({ sent_at: new Date().toISOString(), last_error: null }),
      });
      sent++;
    } catch (err) {
      await fetch(base + '/rest/v1/admin_email_queue?id=eq.' + encodeURIComponent(row.id), {
        method: 'PATCH',
        headers,
        body: JSON.stringify({ attempts: Number(row.attempts || 0) + 1, last_error: String(err && err.message ? err.message : err).slice(0, 800) }),
      });
    }
  }
  return { ok: true, checked: rows.length, sent };
}

export default {
  async scheduled(controller, env, ctx) {
    ctx.waitUntil(processQueue(env));
  },
  async fetch(request, env) {
    const url = new URL(request.url);
    if (!url.pathname.endsWith('/run')) return new Response('Not found', { status: 404 });
    if (request.headers.get('x-mailer-secret') !== env.MAILER_SECRET) return new Response('Unauthorized', { status: 401 });
    const result = await processQueue(env);
    return Response.json(result);
  },
};
