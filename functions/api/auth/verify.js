export async function onRequestGet(context) {
  const { request, env } = context;
  try {
    if (!env.SUPABASE_URL) return new Response('Yapılandırma hatası.', { status: 500 });
    const url = new URL(request.url);
    const tokenHash = url.searchParams.get('token_hash') || '';
    const type = url.searchParams.get('type') || 'magiclink';
    const allowed = ['magiclink', 'signup', 'recovery', 'invite', 'email_change'];
    if (!tokenHash || !/^[A-Za-z0-9_-]{20,}$/.test(tokenHash) || allowed.indexOf(type) < 0) {
      return new Response('Geçersiz veya süresi dolmuş bağlantı.', { status: 400, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
    }
    const redirect = type === 'recovery' ? 'https://mahallemiz.net/sifre-sifirla' : 'https://mahallemiz.net/';
    const target = env.SUPABASE_URL.replace(/\/$/, '') + '/auth/v1/verify?token_hash=' + encodeURIComponent(tokenHash) + '&type=' + encodeURIComponent(type) + '&redirect_to=' + encodeURIComponent(redirect);
    return Response.redirect(target, 302);
  } catch (e) {
    return new Response('Bağlantı işlenemedi.', { status: 500, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
  }
}


