const fs = require('fs');
function rep(s, a, b, label) { const n = s.split(a).length - 1; if (n !== 1) throw new Error(label + ': ' + n + ' eşleşme'); return s.replace(a, b); }

/* e-posta şablonu */
let t = fs.readFileSync('functions/_lib/email-templates.js', 'utf8').replace(/\r\n/g, '\n');
if (t.indexOf('export function activityEmail') < 0) t += `

// Yorum / yanıt / etiket bildirimi. p: { kind, title, body, userName, postUrl, unsubscribeUrl }
export function activityEmail(p) {
  const kindLine = p.kind === 'mention' ? 'Bir paylaşımda adın geçti.' : p.kind === 'comment_reply' ? 'Yorumuna yanıt geldi.' : 'Paylaşımına yeni bir yorum geldi.';
  const quote = String(p.body || '').slice(0, 400);
  const body =
    mailP('Merhaba ' + esc(p.userName ? String(p.userName).split(' ')[0] : 'komşu') + ', ' + esc(kindLine), { html: true }) +
    (quote ? mailCallout(esc(quote), 'info') : '') +
    mailButton('Paylaşımı aç', p.postUrl) +
    mailP('Yanıt vermek için paylaşımı Mahallemiz’de açabilirsin.', { small: true, muted: true });
  const foot = 'Bu e-postayı, paylaşımına ya da yorumuna yanıt geldiği veya etiketlendiğin için aldın. Almak istemiyorsan <a href="' + esc(p.unsubscribeUrl) + '" style="color:#5B6B62;">yorum ve etiket e-postalarını kapat</a>. Profil → Bildirimler bölümünden yeniden açabilirsin.';
  return {
    subject: (p.title || 'Yeni etkinlik') + ' · Mahallemiz',
    html: renderEmail({ badge: p.kind === 'mention' ? 'Etiket' : 'Yorum', badgeTone: 'info', title: p.title || 'Yeni etkinlik', preheader: quote.slice(0, 120), bodyHtml: body, footerNote: foot }),
    text: userText([p.title || 'Yeni etkinlik', '', kindLine, quote ? '“' + quote + '”' : null, '', 'Paylaşımı aç: ' + p.postUrl, '', 'Bu e-postaları kapat: ' + p.unsubscribeUrl])
  };
}
`;
fs.writeFileSync('functions/_lib/email-templates.js', t);

/* kapatma bağlantısı */
fs.mkdirSync('functions/api/notify', { recursive: true });
fs.writeFileSync('functions/api/notify/unsubscribe.js', `// E-postadaki "yorum ve etiket e-postalarını kapat" bağlantısı
export async function onRequestGet(context) {
  const { request, env } = context;
  const token = new URL(request.url).searchParams.get('token') || '';
  let ok = false;
  if (/^[0-9a-f-]{36}$/i.test(token) && env.SUPABASE_URL && env.SUPABASE_SERVICE_ROLE_KEY) {
    const r = await fetch(env.SUPABASE_URL.replace(/\\/$/, '') + '/rest/v1/rpc/email_activity_unsubscribe', {
      method: 'POST',
      headers: { apikey: env.SUPABASE_SERVICE_ROLE_KEY, Authorization: 'Bearer ' + env.SUPABASE_SERVICE_ROLE_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({ p_token: token })
    });
    ok = r.ok && (await r.json()) === true;
  }
  const title = ok ? 'E-posta bildirimleri kapatıldı' : 'Bağlantı geçersiz';
  const text = ok
    ? 'Yorum, yanıt ve etiket e-postaları artık gelmeyecek. Uygulama içi ve telefon bildirimlerin devam eder. İstediğin zaman Profil → Bildirimler bölümünden yeniden açabilirsin.'
    : 'Bu bağlantı geçersiz ya da süresi dolmuş. E-posta tercihlerini Profil → Bildirimler bölümünden değiştirebilirsin.';
  const html = '<!doctype html><html lang="tr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><title>' + title + ' · Mahallemiz</title><link rel="stylesheet" href="/styles.css"></head><body class="prod-body"><main class="prod-main" style="max-width:560px;padding-top:60px"><section class="prod-card"><h1 class="prod-title" style="font-size:24px">' + title + '</h1><p class="prod-sub">' + text + '</p><div class="prod-row"><a class="prod-btn" href="/">Mahallemiz’e git</a></div></section></main></body></html>';
  return new Response(html, { status: ok ? 200 : 400, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' } });
}
`);

/* profil: e-posta tercihi */
let pr = fs.readFileSync('prod/app-profile.js', 'utf8').replace(/\r\n/g, '\n');
pr = rep(pr, "        '<section class=\"prod-card prod-digest-card\"><h2>Haftalık özet</h2>",
  "        '<section class=\"prod-card prod-notif-prefs\"><div class=\"prod-profile-card-head\"><div><h2>E-posta bildirimleri</h2><p>Paylaşımına veya yorumuna yanıt geldiğinde ya da etiketlendiğinde e-posta al. Aynı yorum için tek e-posta gelir; bildirimi uygulamada hemen gördüysen e-posta gönderilmez.</p></div><span class=\"prod-security-status ' + (p.email_activity !== false ? 'on' : 'off') + '\">E-posta</span></div>' +\n" +
  "          '<div class=\"prod-notif-pref-list\"><label class=\"prod-notif-pref\"><span><b>Yorum, yanıt ve etiket</b><small>Saatte en fazla 10 e-posta</small></span><span class=\"prod-switch\"><input type=\"checkbox\" data-email-pref=\"activity\" ' + (p.email_activity !== false ? 'checked' : '') + '><i></i></span></label></div></section>' +\n" +
  "        '<section class=\"prod-card prod-digest-card\"><h2>Haftalık özet</h2>", 'profile card');
fs.writeFileSync('prod/app-profile.js', pr);

let app = fs.readFileSync('prod/app.js', 'utf8').replace(/\r\n/g, '\n');
app = rep(app, "notification_preferences?select=push_comments,push_replies,push_groups,push_security,push_official,quiet_hours_enabled,quiet_start,quiet_end&profile_id=eq.",
  "notification_preferences?select=push_comments,push_replies,push_groups,push_security,push_official,quiet_hours_enabled,quiet_start,quiet_end,email_activity&profile_id=eq.", 'select');
app = rep(app, "      state.profile.quiet_hours_enabled = !!(pref && pref.quiet_hours_enabled);\n",
  "      state.profile.quiet_hours_enabled = !!(pref && pref.quiet_hours_enabled);\n      state.profile.email_activity = !pref || pref.email_activity !== false;\n", 'state');
fs.writeFileSync('prod/app.js', app);

let px = fs.readFileSync('prod/app-postx.js', 'utf8').replace(/\r\n/g, '\n');
px = rep(px, "  window.MHPostX = {",
`  // Profil → Bildirimler: yorum / etiket e-postası aç-kapat
  document.addEventListener('change', async function (e) {
    var el = e.target;
    if (!C || !el || !el.matches || !el.matches('[data-email-pref="activity"]')) return;
    var on = !!el.checked;
    try {
      await rpc('set_email_activity', { p_on: on });
      var s = st(); if (s && s.profile) s.profile.email_activity = on;
      C.toast(on ? 'Yorum ve etiket e-postaları açıldı.' : 'Yorum ve etiket e-postaları kapatıldı.');
    } catch (er) { el.checked = !on; C.toast(er.message || 'Tercih kaydedilemedi.'); }
  });

  window.MHPostX = {`, 'pref handler');
fs.writeFileSync('prod/app-postx.js', px);
console.log('ok');
