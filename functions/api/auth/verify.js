function esc(v) {
  return String(v == null ? '' : v)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

function confirmationPage(tokenHash, type) {
  const isRecovery = type === 'recovery';
  const title = isRecovery ? 'Şifreni sıfırla' : 'Girişini tamamla';
  const desc = isRecovery
    ? 'Mahallemiz hesabın için şifre sıfırlama bağlantısı hazır. Devam etmek için aşağıdaki butona tıkla.'
    : 'Mahallemiz hesabına giriş bağlantın hazır. Devam etmek için aşağıdaki butona tıkla.';
  const button = isRecovery ? 'Şifremi sıfırla' : 'Giriş yap';
  const html = '<!doctype html><html lang="tr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>' + title + ' · Mahallemiz</title></head>' +
    '<body style="margin:0;min-height:100vh;background:#F3EEE3;font-family:Arial,Helvetica,sans-serif;color:#24352D;display:flex;align-items:center;justify-content:center;padding:22px;">' +
    '<main style="width:100%;max-width:430px;background:#fff;border:1px solid #E3DBCB;border-radius:16px;padding:28px 24px;box-shadow:0 20px 55px rgba(30,45,35,.12);text-align:center;">' +
    '<div style="width:48px;height:48px;border-radius:14px;background:#1B5E4A;color:#fff;display:flex;align-items:center;justify-content:center;font-size:22px;font-weight:800;margin:0 auto 16px;">M</div>' +
    '<p style="margin:0 0 7px;color:#8A5A2B;font-size:9px;font-weight:800;letter-spacing:.13em;text-transform:uppercase;">Mahallemiz</p>' +
    '<h1 style="margin:0 0 10px;font-size:24px;line-height:1.25;letter-spacing:-.5px;color:#173F32;">' + title + '</h1>' +
    '<p style="margin:0 0 18px;color:#66746A;font-size:13px;line-height:1.65;">' + desc + '</p>' +
    '<form method="POST" action="/api/auth/verify" style="margin:0;">' +
    '<input type="hidden" name="token" value="' + esc(tokenHash) + '">' +
    '<input type="hidden" name="type" value="' + esc(type) + '">' +
    '<button type="submit" style="display:block;width:100%;border:0;border-radius:9px;background:#1B5E4A;color:#fff;padding:13px 18px;font-size:14px;font-weight:800;cursor:pointer;">' + button + '</button>' +
    '</form>' +
    '<p style="margin:15px 0 0;color:#89958C;font-size:10.5px;line-height:1.6;">Bağlantıyı sen istemediysen bu sayfayı kapatabilirsin. Bağlantı tek kullanımlıktır.</p>' +
    '<p style="margin:14px 0 0;color:#9AA59D;font-size:9px;line-height:1.55;">Neden ekstra bir buton var? E-posta güvenlik tarayıcılarının tek kullanımlık bağlantıyı senden önce tüketmesini engelliyoruz.</p>' +
    '</main></body></html>';
  return new Response(html, { status: 200, headers: {
    'Content-Type': 'text/html; charset=utf-8',
    'Cache-Control': 'no-store, max-age=0',
    'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'",
    'X-Robots-Tag': 'noindex, nofollow',
    'Referrer-Policy': 'no-referrer'
  } });
}

function validToken(tokenHash, type) {
  const allowed = ['magiclink', 'signup', 'recovery', 'invite', 'email_change'];
  return !!tokenHash && /^[A-Za-z0-9_-]{20,}$/.test(tokenHash) && allowed.indexOf(type) >= 0;
}

// Tarayıcı formu Supabase'e doğrudan yönlendirilirse sitenin CSP'si (form-action 'self')
// Chrome'da bunu sessizce engelliyordu. Bu yüzden doğrulamayı sunucuda yapıp,
// tarayıcıyı yalnızca kendi alan adımıza (oturum bilgisi URL parçasında) yönlendiriyoruz.
async function completeVerification(env, tokenHash, type) {
  const site = 'https://mahallemiz.net';
  const redirect = type === 'recovery' ? site + '/sifre-sifirla' : site + '/';
  const target = env.SUPABASE_URL.replace(/\/$/, '') + '/auth/v1/verify?token=' + encodeURIComponent(tokenHash) + '&type=' + encodeURIComponent(type) + '&redirect_to=' + encodeURIComponent(redirect);
  const noStore = { 'Cache-Control': 'no-store, max-age=0', 'Referrer-Policy': 'no-referrer' };
  let res;
  try {
    res = await fetch(target, { redirect: 'manual' });
  } catch (e) {
    return new Response(null, { status: 303, headers: Object.assign({ Location: site + '/?giris=hata' }, noStore) });
  }
  const loc = res.headers.get('Location') || '';
  if (res.status >= 300 && res.status < 400 && loc) {
    let u = null;
    try { u = new URL(loc, site + '/'); } catch (e) { u = null; }
    if (u && u.origin === site) {
      return new Response(null, { status: 303, headers: Object.assign({ Location: u.toString() }, noStore) });
    }
  }
  return new Response(null, { status: 303, headers: Object.assign({ Location: site + '/?giris=hata' }, noStore) });
}

export async function onRequestGet(context) {
  const { request, env } = context;
  try {
    if (!env.SUPABASE_URL) return new Response('Yapılandırma hatası.', { status: 500, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
    const url = new URL(request.url);
    const tokenHash = url.searchParams.get('token') || url.searchParams.get('token_hash') || '';
    const type = url.searchParams.get('type') || 'magiclink';
    if (!validToken(tokenHash, type)) {
      return new Response('Geçersiz veya süresi dolmuş bağlantı.', { status: 400, headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' } });
    }
    // E-posta tarayıcıları GET isteğini otomatik yapabilir.
    // Token'ı tüketmeden önce statik onay sayfasına yönlendir.
    return new Response(null, { status: 302, headers: {
      'Location': '/giris-dogrula?token_hash=' + encodeURIComponent(tokenHash) + '&type=' + encodeURIComponent(type),
      'Cache-Control': 'no-store, max-age=0'
    } });
  } catch (e) {
    return new Response('Bağlantı işlenemedi.', { status: 500, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
  }
}

export async function onRequestPost(context) {
  const { request, env } = context;
  try {
    if (!env.SUPABASE_URL) return new Response('Yapılandırma hatası.', { status: 500, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
    const form = await request.formData();
    const tokenHash = String(form.get('token') || form.get('token_hash') || '');
    const type = String(form.get('type') || 'magiclink');
    if (!validToken(tokenHash, type)) {
      return new Response('Geçersiz veya süresi dolmuş bağlantı.', { status: 400, headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' } });
    }
    return await completeVerification(env, tokenHash, type);
  } catch (e) {
    return new Response('Bağlantı işlenemedi.', { status: 500, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
  }
}
