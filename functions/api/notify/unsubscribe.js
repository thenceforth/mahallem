// E-postadaki "yorum ve etiket e-postalarını kapat" bağlantısı
export async function onRequestGet(context) {
  const { request, env } = context;
  const token = new URL(request.url).searchParams.get('token') || '';
  let ok = false;
  if (/^[0-9a-f-]{36}$/i.test(token) && env.SUPABASE_URL && env.SUPABASE_SERVICE_ROLE_KEY) {
    const r = await fetch(env.SUPABASE_URL.replace(/\/$/, '') + '/rest/v1/rpc/email_activity_unsubscribe', {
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
