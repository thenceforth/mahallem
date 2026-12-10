// Paylaşım önizleme görseli (1200×630 PNG): WhatsApp / X / Facebook'ta bağlantı paylaşılınca paylaşımın kendisi görünür.
// Yalnızca herkese açık bilgiler kullanılır (public_post): anonim yazar adı, tür, metin, mahalle, teşekkür sayısı.
import { ImageResponse, loadGoogleFont } from 'workers-og';

const CAT = { sohbet: 'Sohbet', duyuru: 'Duyuru', etkinlik: 'Etkinlik', yardim: 'Yardım', kayip: 'Kayıp', anket: 'Anket', soru: 'Soru' };
const DONE = { kayip: 'Bulundu', yardim: 'Yardım alındı', soru: 'Cevaplandı', duyuru: 'Çözüldü', sohbet: 'Çözüldü' };

function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
function clip(s, n) { s = String(s || '').replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n - 1).trimEnd() + '…' : s; }
function initials(n) { return String(n || '?').trim().split(/\s+/).slice(0, 2).map((w) => w.charAt(0)).join('').toLocaleUpperCase('tr-TR'); }

async function fallback(request, env) {
  return env.ASSETS.fetch(new Request(new URL('/og-image.png', request.url).toString()));
}

export async function onRequestGet(context) {
  const { request, env } = context;
  const url = new URL(request.url);
  const id = url.searchParams.get('id') || '';
  if (!/^[0-9a-f-]{36}$/i.test(id) || !env.SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY) return fallback(request, env);

  const cache = caches.default;
  const cacheKey = new Request(url.toString(), { method: 'GET' });
  const hit = await cache.match(cacheKey);
  if (hit) return hit;

  try {
    const r = await fetch(env.SUPABASE_URL.replace(/\/$/, '') + '/rest/v1/rpc/public_post', {
      method: 'POST',
      headers: { apikey: env.SUPABASE_SERVICE_ROLE_KEY, Authorization: 'Bearer ' + env.SUPABASE_SERVICE_ROLE_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({ p_post_id: id })
    });
    const p = r.ok ? await r.json() : null;
    if (!p || !p.id) return fallback(request, env);

    const org = p.institution_name || p.business_name;
    const name = org || p.author_display || 'Bir komşu';
    const badge = p.institution_name ? 'Resmî kurum' : p.business_name ? 'Onaylı işletme' : (p.author_verified ? 'Onaylı sakin' : 'Sakin');
    const cat = CAT[p.category] || 'Paylaşım';
    const done = p.resolved_at ? (DONE[p.category] || 'Çözüldü') : '';
    const place = [p.hood_name, p.hood_ilce, p.hood_il].filter(Boolean).join(', ');
    const body = clip(p.body, 230);
    const bodySize = body.length > 160 ? 38 : body.length > 90 ? 44 : 52;
    const thanks = Number(p.confirm_count) || 0;
    const date = p.created_at ? new Date(p.created_at).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Istanbul' }) : '';

    const text = [name, badge, cat, done, place, body, date, 'mahallemiz.net', 'Mahallemiz', 'teşekkür', String(thanks), initials(name), '·…'].join(' ');
    const [f400, f700] = await Promise.all([
      loadGoogleFont({ family: 'Inter', weight: 500, text }),
      loadGoogleFont({ family: 'Inter', weight: 700, text })
    ]);

    const chip = (t, bg, fg) => `<div style="display:flex;padding:8px 18px;border-radius:999px;background:${bg};color:${fg};font-size:24px;font-weight:700;margin-right:12px">${esc(t)}</div>`;
    const html = `
<div style="display:flex;width:1200px;height:630px;background:#16694C;padding:44px;font-family:Inter">
  <div style="display:flex;flex-direction:column;width:100%;height:100%;background:#FBF8EF;border-radius:32px;padding:48px 56px">
    <div style="display:flex;align-items:center">
      <div style="display:flex;width:76px;height:76px;border-radius:22px;background:#E3F1EA;color:#16694C;font-size:32px;font-weight:700;align-items:center;justify-content:center">${esc(initials(name))}</div>
      <div style="display:flex;flex-direction:column;margin-left:22px">
        <div style="display:flex;font-size:34px;font-weight:700;color:#14201A">${esc(clip(name, 40))}</div>
        <div style="display:flex;font-size:23px;color:#5B6B62;margin-top:4px">${esc(badge)}${place ? ' · ' + esc(clip(place, 48)) : ''}</div>
      </div>
    </div>
    <div style="display:flex;margin-top:26px">${chip(cat, '#E3F1EA', '#16694C')}${done ? chip('✓ ' + done, '#16694C', '#FFFFFF') : ''}</div>
    <div style="display:flex;flex:1;margin-top:22px;font-size:${bodySize}px;line-height:1.3;color:#14201A;font-weight:500">${esc(body)}</div>
    <div style="display:flex;align-items:center;justify-content:space-between;border-top:2px solid #E6E0D2;padding-top:20px">
      <div style="display:flex;align-items:center;font-size:26px;font-weight:700;color:#16694C">Mahallemiz<span style="color:#8A968F;font-weight:500;margin-left:10px">· mahallemiz.net</span></div>
      <div style="display:flex;font-size:23px;color:#5B6B62">${thanks ? esc(thanks + ' teşekkür · ') : ''}${esc(date)}</div>
    </div>
  </div>
</div>`;
    const img = new ImageResponse(html, {
      width: 1200, height: 630,
      fonts: [
        { name: 'Inter', data: f400, weight: 500, style: 'normal' },
        { name: 'Inter', data: f700, weight: 700, style: 'normal' }
      ]
    });
    const buf = await img.arrayBuffer();
    const res = new Response(buf, { headers: { 'Content-Type': 'image/png', 'Cache-Control': 'public, max-age=3600' } });
    context.waitUntil(cache.put(cacheKey, res.clone()));
    return res;
  } catch (e) {
    return fallback(request, env);
  }
}
