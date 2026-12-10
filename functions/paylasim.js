// Paylaşılan bağlantının WhatsApp / X / Facebook önizlemesi: başlık ve açıklama paylaşımın kendisinden gelir.
// Yalnızca herkese açık bilgiler kullanılır (public_post): anonim yazar adı, tür, metnin başı, mahalle.
const CAT = { sohbet: 'Sohbet', duyuru: 'Duyuru', etkinlik: 'Etkinlik', yardim: 'Yardım', kayip: 'Kayıp', anket: 'Anket', soru: 'Soru' };

function clip(s, n) {
  s = String(s || '').replace(/\s+/g, ' ').trim();
  return s.length > n ? s.slice(0, n - 1).trimEnd() + '…' : s;
}

export async function onRequestGet(context) {
  const { request, env } = context;
  const page = new URL('/paylasim-sayfa', request.url);
  let res = await env.ASSETS.fetch(new Request(page.toString(), { headers: request.headers }));
  if (res.status >= 300 && res.status < 400 && res.headers.get('location')) res = await env.ASSETS.fetch(new Request(new URL(res.headers.get('location'), page).toString()));
  try {
    const id = new URL(request.url).searchParams.get('id') || '';
    if (!/^[0-9a-f-]{36}$/i.test(id) || !env.SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY) return res;
    const r = await fetch(env.SUPABASE_URL.replace(/\/$/, '') + '/rest/v1/rpc/public_post', {
      method: 'POST',
      headers: { apikey: env.SUPABASE_SERVICE_ROLE_KEY, Authorization: 'Bearer ' + env.SUPABASE_SERVICE_ROLE_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({ p_post_id: id })
    });
    if (!r.ok) return res;
    const p = await r.json();
    if (!p || !p.id) return res;
    const who = p.institution_name || p.business_name || p.author_display || 'Bir komşu';
    const where = [p.hood_name, p.hood_il].filter(Boolean).join(', ');
    const title = clip(who + ' · ' + (CAT[p.category] || 'Paylaşım') + (where ? ' · ' + where : ''), 90);
    const desc = clip(p.body, 180);
    const set = (attr) => ({ element(el) { el.setAttribute('content', attr); } });
    const origin = new URL(request.url).origin;
    const ver = String(p.edited_at || p.created_at || '').replace(/[^0-9]/g, '').slice(0, 14) + (p.resolved_at ? 'r' : '');
    const image = origin + '/og/paylasim?id=' + encodeURIComponent(p.id) + '&v=' + ver;
    const pageUrl = origin + '/paylasim?id=' + encodeURIComponent(p.id);
    const out = new HTMLRewriter()
      .on('title', { element(el) { el.setInnerContent(title + ' · Mahallemiz'); } })
      .on('meta[property="og:title"]', set(title))
      .on('meta[property="og:description"]', set(desc))
      .on('meta[name="description"]', set(desc))
      .on('meta[property="og:image"]', set(image))
      .on('head', { element(el) { el.append('<meta property="og:url" content="' + pageUrl + '"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:type" content="image/png"><meta name="twitter:image" content="' + image + '">', { html: true }); } })
      .transform(res);
    const headers = new Headers(out.headers);
    headers.set('Cache-Control', 'public, max-age=300');
    return new Response(out.body, { status: out.status, headers });
  } catch (e) {
    return res;
  }
}
