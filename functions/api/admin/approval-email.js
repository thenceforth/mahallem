import { securityGuard, withinRateLimit, clientIp, rateLimitedResponse } from '../../_lib/security.js';
import { approvalEmail } from '../../_lib/email-templates.js';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function json(obj, status) {
  return new Response(JSON.stringify(obj), {
    status: status || 200,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }
  });
}

function escapeHtml(v) {
  return String(v == null ? '' : v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

export async function onRequestPost(context) {
  const { request, env } = context;
  try {
    const blocked = securityGuard(request);
    if (blocked) return blocked;
    const ip = clientIp(request);
    if (!(await withinRateLimit(env, 'admin-approval-email:' + ip, 60, 900))) return rateLimitedResponse();
    if (!env.SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY || !env.RESEND_API_KEY) {
      return json({ error: 'Sunucu yapılandırması eksik.' }, 500);
    }

    const auth = request.headers.get('Authorization') || '';
    const token = auth.replace(/^Bearer\s+/i, '').trim();
    if (!token) return json({ error: 'Giriş gerekli.' }, 401);

    const base = env.SUPABASE_URL.replace(/\/$/, '');
    const serviceHeaders = {
      apikey: env.SUPABASE_SERVICE_ROLE_KEY,
      Authorization: 'Bearer ' + env.SUPABASE_SERVICE_ROLE_KEY,
      'Content-Type': 'application/json'
    };
    const userKey = env.SUPABASE_ANON_KEY || env.SUPABASE_SERVICE_ROLE_KEY;
    const userRes = await fetch(base + '/auth/v1/user', {
      headers: { Authorization: 'Bearer ' + token, apikey: userKey }
    });
    if (!userRes.ok) return json({ error: 'Oturum doğrulanamadı.' }, 401);
    const adminUser = await userRes.json();
    const adminId = adminUser.id;
    if (!adminId) return json({ error: 'Kullanıcı bulunamadı.' }, 401);

    const adminProfileRes = await fetch(base + '/rest/v1/profiles?id=eq.' + encodeURIComponent(adminId) + '&select=id,role', { headers: serviceHeaders });
    const adminProfiles = adminProfileRes.ok ? await adminProfileRes.json() : [];
    if (!adminProfiles || !adminProfiles[0] || adminProfiles[0].role !== 'admin') {
      return json({ error: 'Bu işlem için yönetici yetkisi gerekli.' }, 403);
    }

    const body = await request.json().catch(function () { return {}; });
    const kind = String(body.kind || '').trim();
    const id = String(body.id || '').trim();
    if (!['resident', 'business', 'institution'].includes(kind) || !UUID_RE.test(id)) {
      return json({ error: 'Geçerli bir onay türü ve kayıt seçilmedi.' }, 400);
    }

    async function fetchProfile(profileId) {
      if (!profileId) return null;
      const r = await fetch(base + '/rest/v1/profiles?id=eq.' + encodeURIComponent(profileId) + '&select=id,display_name,user_no', { headers: serviceHeaders });
      const rows = r.ok ? await r.json() : [];
      return rows && rows[0] ? rows[0] : null;
    }

    async function fetchAuthEmail(profileId) {
      if (!profileId) return '';
      const r = await fetch(base + '/auth/v1/admin/users/' + encodeURIComponent(profileId), { headers: serviceHeaders });
      if (!r.ok) return '';
      const u = await r.json().catch(function () { return {}; });
      return String(u.email || '').trim().toLowerCase();
    }

    let targetProfile = null;
    let subject = '';
    let eyebrow = '';
    let title = '';
    let intro = '';
    let factName = '';
    let factLabel = '';
    let label = '';
    let url = 'https://mahallemiz.net/';

    if (kind === 'resident') {
      targetProfile = await fetchProfile(id);
      if (!targetProfile) return json({ error: 'Kullanıcı bulunamadı.' }, 404);
      subject = 'Mahallemiz hesabın onaylandı';
      eyebrow = 'Onaylı sakin';
      title = 'Mahallemize hoş geldin' + (targetProfile.user_no ? ' · ' + targetProfile.user_no : '');
      intro = 'Onaylı sakin başvurun onaylandı. Artık mahalle akışında paylaşım ve yorum yapabilirsin.';
      label = 'Mahalle akışına git';
      factName = targetProfile.display_name || 'Komşu';
      factLabel = 'Sakin';
    } else if (kind === 'business') {
      const r = await fetch(base + '/rest/v1/businesses?id=eq.' + encodeURIComponent(id) + '&select=id,name,owner_id,status', { headers: serviceHeaders });
      const rows = r.ok ? await r.json() : [];
      const biz = rows && rows[0];
      if (!biz) return json({ error: 'İşletme bulunamadı.' }, 404);
      targetProfile = await fetchProfile(biz.owner_id);
      subject = 'İşletme hesabın onaylandı';
      eyebrow = 'İşletme hesabı';
      title = biz.name || 'İşletmen onaylandı';
      intro = 'İşletme başvurun incelendi ve onaylandı. Artık işletme hesabınla paylaşım yapabilir, işletme panelini kullanabilirsin.';
      label = 'İşletme panelini aç';
      url = 'https://mahallemiz.net/?view=businesses';
      factName = biz.name || 'İşletme';
      factLabel = 'İşletme';
    } else {
      const r = await fetch(base + '/rest/v1/institutions?id=eq.' + encodeURIComponent(id) + '&select=id,name,owner_id,status', { headers: serviceHeaders });
      const rows = r.ok ? await r.json() : [];
      const inst = rows && rows[0];
      if (!inst) return json({ error: 'Kurum bulunamadı.' }, 404);
      targetProfile = await fetchProfile(inst.owner_id);
      subject = 'Kurum hesabın onaylandı';
      eyebrow = 'Kurum hesabı';
      title = inst.name || 'Kurum hesabın onaylandı';
      intro = 'Kurum başvurun incelendi ve onaylandı. Artık kurum hesabınla resmî paylaşım yapabilir, kurum panelini kullanabilirsin.';
      label = 'Kurum hesabını aç';
      url = 'https://mahallemiz.net/?view=kurumlar';
      factName = inst.name || 'Kurum';
      factLabel = 'Kurum';
    }

    if (!targetProfile) return json({ error: 'Hesap bulunamadı.' }, 404);
    const email = await fetchAuthEmail(targetProfile.id);
    if (!email) return json({ error: 'Kullanıcının e-posta adresi bulunamadı.' }, 422);

    const mail = approvalEmail({ subject: subject, eyebrow: eyebrow, title: title, intro: intro, name: factName, factLabel: factLabel, label: label, url: url });
    const html = mail.html;
    const text = mail.text;
    const resend = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + env.RESEND_API_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: 'Mahallemiz <noreply@mahallemiz.net>',
        to: [email],
        reply_to: 'destek@mahallemiz.net',
        subject: subject,
        html: html,
        text: text
      })
    });
    if (!resend.ok) {
      const detail = await resend.text().catch(function () { return ''; });
      return json({ error: 'E-posta gönderilemedi.', detail: detail.slice(0, 300) }, 502);
    }
    return json({ ok: true });
  } catch (e) {
    return json({ error: 'E-posta gönderilemedi.' }, 500);
  }
}
