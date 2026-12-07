import { securityGuard, withinRateLimit, clientIp, rateLimitedResponse } from '../../_lib/security.js';
import { socialFollowHtml, socialFollowText } from '../../_lib/email-social.js';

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

function emailShell(title, eyebrow, intro, bodyHtml, buttonLabel, buttonUrl) {
  return '<div style="background:#F6F1E7;padding:24px 12px;font-family:Arial,Helvetica,sans-serif;color:#24352D;">' +
    '<div style="max-width:560px;margin:0 auto;background:#ffffff;border:1px solid #E4DDCF;border-radius:14px;overflow:hidden;">' +
    '<div style="background:#1B5E4A;padding:20px 28px;color:#ffffff;font-size:20px;font-weight:800;letter-spacing:-0.3px;">Mahallemiz</div>' +
    '<div style="padding:28px 28px 20px;font-size:15px;line-height:1.65;">' +
    '<div style="display:inline-block;background:#E8F4EC;color:#1B5E4A;border-radius:999px;padding:5px 11px;font-size:11px;font-weight:700;">' + escapeHtml(eyebrow) + '</div>' +
    '<h1 style="margin:15px 0 12px;font-size:22px;line-height:1.3;color:#173F32;">' + escapeHtml(title) + '</h1>' +
    '<p style="margin:0 0 12px;">' + escapeHtml(intro) + '</p>' +
    '<div style="margin:16px 0 4px;">' + bodyHtml + '</div>' +
    '<p style="margin:20px 0;"><a href="' + escapeHtml(buttonUrl) + '" style="display:inline-block;background:#1B5E4A;color:#ffffff;text-decoration:none;padding:12px 20px;border-radius:8px;font-weight:700;font-size:15px;">' + escapeHtml(buttonLabel) + '</a></p>' +
    '<p style="margin:0;font-size:13px;color:#68746D;">Mahallemiz’e giriş yaparak devam edebilirsin.</p>' +
    '</div>' +
    '<div style="padding:16px 28px;background:#F7FBF9;border-top:1px solid #E4DDCF;color:#68746D;font-size:12px;line-height:1.6;">' +
    '<p style="margin:0;">Mahallemiz — mahallenin komşuluk ağı<br><a href="https://mahallemiz.net" style="color:#1B5E4A;text-decoration:none;">mahallemiz.net</a> · <a href="mailto:destek@mahallemiz.net" style="color:#1B5E4A;text-decoration:none;">destek@mahallemiz.net</a></p>' +
    socialFollowHtml() +
    '<p style="margin:12px 0 0;color:#8A948E;">Bu e-posta noreply@mahallemiz.net adresinden gönderilmiştir.</p></div>' +
    '</div></div>';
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
    let detailHtml = '';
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
      detailHtml = '<div style="background:#F8F4EA;border:1px solid #E9E1D2;border-radius:10px;padding:12px 14px;"><b>' + escapeHtml(targetProfile.display_name || 'Komşu') + '</b><br><span style="font-size:13px;color:#68746D;">Mahallemiz üyeliğin onaylandı.</span></div>';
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
      detailHtml = '<div style="background:#F8F4EA;border:1px solid #E9E1D2;border-radius:10px;padding:12px 14px;"><b>' + escapeHtml(biz.name || 'İşletme') + '</b><br><span style="font-size:13px;color:#68746D;">Onaylı işletme hesabı.</span></div>';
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
      detailHtml = '<div style="background:#F8F4EA;border:1px solid #E9E1D2;border-radius:10px;padding:12px 14px;"><b>' + escapeHtml(inst.name || 'Kurum') + '</b><br><span style="font-size:13px;color:#68746D;">Onaylı kurum hesabı.</span></div>';
    }

    if (!targetProfile) return json({ error: 'Hesap bulunamadı.' }, 404);
    const email = await fetchAuthEmail(targetProfile.id);
    if (!email) return json({ error: 'Kullanıcının e-posta adresi bulunamadı.' }, 422);

    const html = emailShell(title, eyebrow, intro, detailHtml, label, url);
    const text = title + '\n\n' + intro + '\n\n' + label + ': ' + url + '\n\nMahallemiz — mahallemiz.net\n\n' + socialFollowText();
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
