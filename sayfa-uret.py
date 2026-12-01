#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Mahallem — işletme tek sayfa siteleri üretici (profesyonel şablon).

sites.json içindeki işletmeler için bağımsız, kendi kendine yeten statik HTML üretir:
  s/<slug>/index.html

Kullanım: python sayfa-uret.py
"""
import io
import json
import os
import re

SITES = 'sites.json'

THEME = {
    'yesil':   {'acc': '#16694C', 'acc2': '#0F4B36', 'soft': '#E7F1EA', 'tint': '#F3F8F4'},
    'mavi':    {'acc': '#2F5E8C', 'acc2': '#1F4468', 'soft': '#E4ECF8', 'tint': '#F1F6FC'},
    'kiremit': {'acc': '#A34A2A', 'acc2': '#7E3620', 'soft': '#F6E5DA', 'tint': '#FBF3EE'},
    'gece':    {'acc': '#243B32', 'acc2': '#16241E', 'soft': '#2E4A3D', 'tint': '#1E2622'},
}


def esc(t):
    return (str(t or '')
            .replace('&', '&amp;').replace('<', '&lt;').replace('>', '&gt;')
            .replace('"', '&quot;').replace("'", '&#39;'))


def services(raw):
    out = []
    for line in str(raw or '').split('\n'):
        parts = line.split('|')
        name = parts[0].strip()
        if not name:
            continue
        out.append({'n': name, 'p': parts[1].strip() if len(parts) > 1 else ''})
    return out[:8]


def initials(name):
    parts = [p for p in re.split(r'\s+', (name or '').strip()) if p]
    return ''.join(p[0] for p in parts[:2]).upper() or 'M'


def stars_unused(rating):
    try:
        r = float(rating)
    except (TypeError, ValueError):
        return ''
    full = int(round(r))
    return '★' * full + '☆' * (5 - full)



BOOK_CSS = """
.book .bk-row{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:14px}
.bk-chip{display:inline-flex;flex-direction:column;gap:2px;padding:9px 13px;border:1px solid var(--line);
  border-radius:11px;background:#fff;cursor:pointer;font-family:inherit;font-size:13px;text-align:left;color:var(--ink)}
.bk-chip small{font-size:11px;color:var(--ink2)}
.bk-chip.on{border-color:var(--acc);background:var(--soft)}
.bk-lbl{font-size:11.5px;font-weight:700;letter-spacing:.04em;text-transform:uppercase;color:var(--ink2);margin:0 0 7px}
.bk-days{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-bottom:16px}
.bk-day{display:flex;flex-direction:column;gap:2px;padding:10px;border:1px solid var(--line);border-radius:11px;
  background:#fff;cursor:pointer;font-family:inherit;font-size:13px;color:var(--ink);text-align:center}
.bk-day small{font-size:11px;color:var(--ink2)}
.bk-day.on{border-color:var(--acc);background:var(--soft)}
.bk-slots{display:grid;grid-template-columns:repeat(6,1fr);gap:6px;margin-bottom:16px}
.bk-slot{padding:9px 3px;border:1px solid var(--line);border-radius:9px;background:#fff;font-family:inherit;
  font-size:12.4px;font-weight:650;color:var(--ink);cursor:pointer}
.bk-slot.on{background:var(--acc);border-color:var(--acc);color:#fff}
.bk-slot[disabled]{color:var(--ink2);background:#F2F0EA;text-decoration:line-through;cursor:not-allowed;opacity:.7}
.bk-foot{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;
  border-top:1px solid var(--line);padding-top:14px}
.bk-foot small{font-size:12.6px;color:var(--ink2)}
.bk-note{font-size:12px;color:var(--ink2);margin-top:10px}
@media(max-width:640px){.bk-slots{grid-template-columns:repeat(4,1fr)}.bk-days{grid-template-columns:1fr}}
"""


def randevu_html(site):
    rv = site.get('randevu') or {}
    if not rv:
        return '', ''
    cfg = {
        'root': '../../',
        'biz': site.get('bizId') or 'e1',
        'services': rv.get('services') or [],
        'staff': rv.get('staff') or [],
        'days': rv.get('days') or [
            {'id': 'bugun', 'name': 'Bugün', 'sub': 'Yakın gün'},
            {'id': 'yarin', 'name': 'Yarın', 'sub': 'Müsait'},
            {'id': 'cmt', 'name': 'Cumartesi', 'sub': 'Yoğun gün'},
        ],
        'hours': rv.get('hours') or [
            '09:00', '09:30', '10:00', '10:30', '11:00', '11:30', '12:00', '12:30',
            '13:00', '13:30', '14:00', '14:30', '15:00', '15:30', '16:00', '16:30',
            '17:00', '17:30', '18:00', '18:30', '19:00',
        ],
        'taken': set(rv.get('taken') or []),
    }
    import json as _json
    html = """
  <section class="sec" id="randevu">
    <div class="wrap">
      <div class="sec-h"><h2>Randevu al</h2><small>Hizmeti, günü ve saati seç</small></div>
      <div class="card book" id="book">
        <p class="bk-lbl">Hizmet</p><div class="bk-row" id="bk-svc"></div>
        <p class="bk-lbl">Kim</p><div class="bk-row" id="bk-stf"></div>
        <p class="bk-lbl">Gün</p><div class="bk-days" id="bk-day"></div>
        <p class="bk-lbl">Saat</p><div class="bk-slots" id="bk-slot"></div>
        <div class="bk-foot"><small id="bk-sum">Saat seç</small>
          <a class="btn btn-primary" id="bk-go" href="#">Mahallem'de devam et</a></div>
        <p class="bk-note">Seçimini Mahallem uygulamasında tamamlarsın; telefon numarası istenmez.</p>
      </div>
    </div>
  </section>
  <script>
  (function () {
    var CFG = %s;
    var st = { service: %s, staff: %s, day: %s, time: null };
    var root = CFG.root, biz = CFG.biz;
    function el(id) { return document.getElementById(id); }
    function taken(day, staff, time) { return CFG.taken.indexOf(day + '|' + staff + '|' + time) > -1; }
    function nextFree() {
      for (var i = 0; i < CFG.hours.length; i++) {
        if (!taken(st.day, st.staff, CFG.hours[i])) return CFG.hours[i];
      }
      return null;
    }
    function sync() {
      var url = root + '?view=randevu&biz=' + encodeURIComponent(biz) +
        '&service=' + encodeURIComponent(st.service) + '&day=' + encodeURIComponent(st.day) +
        '&time=' + encodeURIComponent(st.time || '');
      el('bk-go').href = url;
      el('bk-sum').textContent = st.time
        ? (CFG.services.filter(function (x) { return x.id === st.service; })[0] || {}).name + ' · ' + st.time
        : 'Saat seç';
    }
    function draw() {
      el('bk-svc').innerHTML = CFG.services.map(function (x, i) {
        return '<button type="button" class="bk-chip' + (x.id === st.service ? ' on' : '') + '" data-i="' + i + '">' +
          '<b>' + x.name + '</b><small>' + x.min + ' dk · ' + x.price + '</small></button>';
      }).join('');
      Array.prototype.forEach.call(el('bk-svc').children, function (b) {
        b.onclick = function () { st.service = CFG.services[+b.dataset.i].id; draw(); };
      });
      el('bk-stf').innerHTML = CFG.staff.map(function (x, i) {
        return '<button type="button" class="bk-chip' + (x.id === st.staff ? ' on' : '') + '" data-i="' + i + '"><b>' + x.name + '</b></button>';
      }).join('');
      Array.prototype.forEach.call(el('bk-stf').children, function (b) {
        b.onclick = function () { st.staff = CFG.staff[+b.dataset.i].id; st.time = null; draw(); };
      });
      el('bk-day').innerHTML = CFG.days.map(function (x, i) {
        return '<button type="button" class="bk-day' + (x.id === st.day ? ' on' : '') + '" data-i="' + i + '">' +
          '<b>' + x.name + '</b><small>' + x.sub + '</small></button>';
      }).join('');
      Array.prototype.forEach.call(el('bk-day').children, function (b) {
        b.onclick = function () { st.day = CFG.days[+b.dataset.i].id; st.time = null; draw(); };
      });
      el('bk-slot').innerHTML = CFG.hours.map(function (h) {
        var d = taken(st.day, st.staff, h);
        return '<button type="button" class="bk-slot' + (st.time === h ? ' on' : '') + '"' +
          (d ? ' disabled' : '') + ' data-t="' + h + '">' + h + '</button>';
      }).join('');
      Array.prototype.forEach.call(el('bk-slot').children, function (b) {
        b.onclick = function () { st.time = b.dataset.t; draw(); };
      });
      sync();
    }
    if (!st.time) st.time = nextFree();
    draw();
  })();
  </script>
""" % (_json.dumps({'root': cfg['root'], 'biz': cfg['biz'],
                     'services': cfg['services'], 'staff': cfg['staff'],
                     'days': cfg['days'], 'hours': cfg['hours'],
                     'taken': sorted(cfg['taken'])}, ensure_ascii=False),
       _json.dumps(cfg['services'][0]['id'] if cfg['services'] else ''),
       _json.dumps(cfg['staff'][0]['id'] if cfg['staff'] else ''),
       _json.dumps(cfg['days'][0]['id'] if cfg['days'] else ''))
    return html, BOOK_CSS


def durum_html(site):
    d = site.get('durum') or {}
    if not d:
        return '', ''
    foto = d.get('ornek') or 'TF-1042'
    html = """
  <section class="sec" id="durum">
    <div class="wrap">
      <div class="sec-h"><h2>İş durumu</h2><small>İş emri kodunla takip et</small></div>
      <div class="card">
        <p class="bk-lbl">İş emri kodu</p>
        <form class="bk-row" action="../../" method="get" style="align-items:center">
          <input type="hidden" name="view" value="durum">
          <input type="hidden" name="biz" value="%(biz)s">
          <input class="bk-input" name="kod" placeholder="Örn. %(ornek)s" style="flex:1;min-width:180px;
            padding:10px 12px;border:1px solid var(--line);border-radius:10px;font:inherit;font-size:14px">
          <button class="btn btn-primary" type="submit">Durumu sorgula</button>
        </form>
        <p class="bk-note">Kodu Mahallem uygulamasında da görebilirsin; durum değişince bildirim gelir.</p>
      </div>
    </div>
  </section>
""" % {'biz': esc(site.get('bizId') or 'e5'), 'ornek': esc(foto)}
    return html, ''


def page(site):
    t = THEME.get(site.get('theme'), THEME['yesil'])
    svc = services(site.get('services'))
    wa = re.sub(r'\D', '', site.get('wa') or '')
    name = site.get('name') or 'İşletme'
    slug = site.get('slug') or ''
    maps = 'https://www.google.com/maps/search/?api=1&query=' + \
        re.sub(r'\s+', '+', (site.get('addr') or '') + ' ' + (site.get('district') or ''))
    badges = site.get('badges') or []
    since = site.get('since') or ''
    tags = site.get('tags') or []
    is_menu = bool(site.get('menu'))
    state_label = site.get('state') or 'Randevu ile'
    svc_nav = 'Menü' if is_menu else 'Hizmetler'
    svc_sub = site.get('menuSub') or ('Mevsim menüsü · fiyatlar mahalle sakini için' if is_menu else 'Fiyatlar mahalle sakini için geçerli')
    svc_note = site.get('menuNote') or ('Menü mevsime göre değişir; alerjen için sorabilirsin.' if is_menu
        else 'Fiyatlar bilgilendirme amaçlıdır; kesin tutar işlem öncesi teyit edilir.')
    rv_html, rv_css = randevu_html(site)
    dur_html, _dcss = durum_html(site)
    module_html = rv_html + dur_html
    module_css = rv_css
    mods = site.get('modules') or []
    biz_id = site.get('bizId') or ''
    book_url = '../../?view=randevu&biz=' + biz_id
    durum_url = '../../?view=durum'
    if 'randevu' in mods:
        module_btn = ('<a class="btn btn-primary" href="%s">Randevu al</a>' % esc(book_url))
        module_hero = module_btn
        module_line = 'Online randevu · Mahallem üzerinden'
    elif 'durum' in mods:
        module_btn = ('<a class="btn btn-primary" href="%s">İş durumunu sorgula</a>' % esc(durum_url))
        module_hero = module_btn
        module_line = 'İş emri koduyla durum sorgusu · Mahallem'
    else:
        module_btn = ''
        module_hero = ''
        module_line = ''

    svc_rows = ''.join(
        '<li><span class="svc-name">%s</span><span class="svc-dots"></span><b class="svc-price">%s</b></li>'
        % (esc(s['n']), esc(s['p'])) for s in svc
    )
    tag_html = ''.join('<span class="tag">%s</span>' % esc(x) for x in tags[:4])
    BADGE_LABELS = {
        'guvenilir': '🛡️ Güvenilir',
        'esnaf-dostu': '⭐ Esnaf dostu',
        'iyi-komsu': '🏡 İyi komşu',
        'yardimsever': '🤝 Yardımsever',
    }
    badge_html = ''
    if site.get('dostu'):
        badge_html += '<span class="trust trust-badge">🏅 Mahalle Dostu</span>'
    badge_counts = site.get('badgeCounts') or {}
    for b in badges:
        cnt = badge_counts.get(b) or 1
        badge_html += '<span class="trust trust-badge">%s <i>×%s</i></span>' % (
            esc(BADGE_LABELS.get(b, b)), cnt)
    if since:
        badge_html += '<span class="trust"><b>%s</b>’ten beri mahallede</span>' % esc(since)
    badge_html += '<span class="trust trust-ok">✓ Mahallem doğrulanmış</span>'

    ld = {
        '@context': 'https://schema.org',
        '@type': 'LocalBusiness',
        'name': name,
        'description': site.get('about') or '',
        'address': {
            '@type': 'PostalAddress',
            'streetAddress': site.get('addr') or '',
            'addressLocality': site.get('district') or 'Kadıköy',
            'addressRegion': 'İstanbul',
            'addressCountry': 'TR',
        },
        'url': site.get('url') or '',
        'image': site.get('image') or '',
    }
    if wa:
        ld['telephone'] = '+' + wa

    return """<!doctype html>
<html lang="tr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>%(name)s · %(tagline)s</title>
<meta name="description" content="%(desc)s">
<meta name="theme-color" content="%(acc)s">
<meta property="og:type" content="business.business">
<meta property="og:title" content="%(name)s · %(tagline)s">
<meta property="og:description" content="%(desc)s">
<meta name="robots" content="index,follow">
<style>
:root{--acc:%(acc)s;--acc2:%(acc2)s;--soft:%(soft)s;--tint:%(tint)s;--ink:#14171A;--ink2:#4A524D;--line:rgba(16,25,20,.09);--surface:#fff;--radius:18px}
*{box-sizing:border-box}
html{scroll-behavior:smooth}
body{margin:0;background:#F7F7F4;color:var(--ink);font-family:"Segoe UI Variable Text","Segoe UI",-apple-system,BlinkMacSystemFont,Inter,Roboto,"Helvetica Neue",Arial,sans-serif;font-size:16px;line-height:1.6;-webkit-font-smoothing:antialiased}
a{color:inherit;text-decoration:none}
h1,h2,h3,p,ul{margin:0;padding:0;list-style:none}
.wrap{width:min(1080px,100%%);margin:0 auto;padding:0 22px}
/* üst bar */
.top{position:sticky;top:0;z-index:20;background:rgba(247,247,244,.82);backdrop-filter:saturate(160%%) blur(12px);border-bottom:1px solid var(--line)}
.top-in{display:flex;align-items:center;gap:12px;height:64px}
.logo{display:flex;align-items:center;gap:10px;font-weight:750;letter-spacing:-.02em;font-size:15.5px}
.mono{width:34px;height:34px;border-radius:10px;display:grid;place-items:center;background:var(--acc);color:#fff;font-weight:800;font-size:13px;letter-spacing:.02em;flex:none}
.top-nav{margin-left:auto;display:flex;align-items:center;gap:20px;font-size:13.5px;color:var(--ink2)}
.top-nav a:hover{color:var(--ink)}
.btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;border-radius:11px;padding:11px 18px;font-weight:650;font-size:14px;border:1px solid transparent;transition:.16s;white-space:nowrap}
.btn-primary{background:var(--acc);color:#fff}
.btn-primary:hover{background:var(--acc2)}
.btn-ghost{border-color:var(--line);background:#fff;color:var(--ink)}
.btn-ghost:hover{background:#fff;border-color:rgba(16,25,20,.2)}
.btn-wa{background:#25D366;color:#0C2E1B}
.btn-wa:hover{background:#1FBF5A}
/* hero */
.hero{position:relative;padding:54px 0 40px}\n.hero::before{content:'';position:absolute;inset:-80px 0 auto;height:420px;background:radial-gradient(60%% 70%% at 18%% 0%%,var(--soft),transparent 70%%);pointer-events:none;z-index:-1}
.hero-grid{display:grid;grid-template-columns:1.12fr .88fr;gap:40px;align-items:center}
.eyebrow{display:inline-flex;align-items:center;gap:7px;font-size:12px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:var(--acc)}
.eyebrow i{width:6px;height:6px;border-radius:50%%;background:var(--acc);display:inline-block}
h1{font-size:clamp(34px,4.6vw,52px);line-height:1.05;letter-spacing:-.035em;margin:14px 0 10px;font-weight:800}
.lead{font-size:17.5px;color:var(--ink2);max-width:46ch}
.hero-cta{display:flex;flex-wrap:wrap;gap:10px;margin-top:24px}
.trust-row{display:flex;flex-wrap:wrap;gap:8px;margin-top:22px}
.trust{display:inline-flex;align-items:center;gap:6px;font-size:12.5px;color:var(--ink2);background:#fff;border:1px solid var(--line);border-radius:999px;padding:6px 12px}
.trust b{color:var(--ink)}
.trust-ok{color:var(--acc);background:var(--soft);border-color:transparent;font-weight:650}
.stars{color:#C58A1F;letter-spacing:1px}
/* hero kart */
.hero-card{position:relative;border-radius:22px;padding:22px;background:linear-gradient(160deg,var(--tint),#fff 62%%);border:1px solid var(--line);box-shadow:0 18px 44px rgba(18,30,24,.09)}
.hc-top{display:flex;align-items:center;gap:12px;padding-bottom:14px;border-bottom:1px dashed var(--line)}
.hc-mono{width:52px;height:52px;border-radius:14px;background:var(--acc);color:#fff;display:grid;place-items:center;font-weight:800;font-size:17px;flex:none}
.hc-name{font-weight:750;font-size:15px;letter-spacing:-.01em}
.hc-sub{font-size:12px;color:var(--ink2)}
.hc-state{margin-left:auto;font-size:11px;font-weight:700;color:var(--acc);background:var(--soft);padding:4px 9px;border-radius:999px;white-space:nowrap}
.hc-row{display:flex;justify-content:space-between;gap:12px;padding:11px 0;border-bottom:1px solid var(--line);font-size:13.5px;color:var(--ink2)}
.hc-row b{color:var(--ink)}
.hc-row:last-of-type{border-bottom:0}
.hc-tags{display:flex;flex-wrap:wrap;gap:6px;padding-top:12px}
.tag{font-size:11.5px;font-weight:650;color:var(--acc);background:var(--soft);border-radius:999px;padding:4px 10px}
/* bölümler */
.sec{padding:34px 0}
.sec-h{display:flex;align-items:flex-end;justify-content:space-between;gap:16px;margin-bottom:16px}
.sec-h h2{font-size:clamp(22px,2.6vw,30px);letter-spacing:-.03em;font-weight:780}
.sec-h small{font-size:12.5px;color:var(--ink2)}
.two{display:grid;grid-template-columns:1.15fr .85fr;gap:18px;align-items:start}
.card{background:var(--surface);border:1px solid var(--line);border-radius:var(--radius);padding:24px}
.card h3{font-size:15px;font-weight:750;letter-spacing:-.01em;margin-bottom:12px}
.card p{font-size:14.8px;color:var(--ink2);line-height:1.7}
.about p + p{margin-top:10px}
/* hizmet listesi */
.svc li{display:flex;align-items:baseline;gap:8px;padding:10px 0;font-size:15px}
.svc li + li{border-top:1px solid var(--line)}
.svc-name{font-weight:600;color:var(--ink)}
.svc-dots{flex:1;border-bottom:1px dotted rgba(16,25,20,.22);transform:translateY(-3px)}
.svc-price{font-weight:750;color:var(--ink);white-space:nowrap}
/* bilgi kartı */
.info li{display:flex;gap:10px;padding:11px 0;font-size:14px;color:var(--ink2)}
.info li + li{border-top:1px solid var(--line)}
.info b{color:var(--ink);font-weight:650}
.info .ic{flex:none;color:var(--acc);margin-top:2px}
.info-note{font-size:12.5px;color:var(--ink2);margin-top:12px}
.map-link{display:inline-flex;align-items:center;gap:6px;font-size:13px;font-weight:650;color:var(--acc);margin-top:10px}
/* CTA şeridi */
.cta{margin:10px 0 8px;border-radius:var(--radius);padding:28px;background:var(--acc);color:#fff;display:flex;align-items:center;gap:18px;flex-wrap:wrap}
.cta b{font-size:20px;letter-spacing:-.02em;display:block}
.cta span{font-size:13.5px;opacity:.85}
.cta .btn{margin-left:auto}
.cta .btn-ghost{background:rgba(255,255,255,.1);border-color:rgba(255,255,255,.25);color:#fff}
.cta .btn-ghost:hover{background:rgba(255,255,255,.18)}
/* alt bilgi */
footer{border-top:1px solid var(--line);margin-top:44px;padding:26px 0 34px}
.foot{display:flex;justify-content:space-between;gap:16px;flex-wrap:wrap;font-size:12.5px;color:var(--ink2)}
.foot a{color:var(--acc);font-weight:650}
.foot .m{display:flex;align-items:center;gap:7px}
@media(max-width:900px){
  .hero-grid,.two{grid-template-columns:1fr}
  .hero{padding:34px 0 26px}
  .top-nav{display:none}
  .hero-card{order:2}
  .cta .btn{margin-left:0}
}
@media(max-width:560px){
  .wrap{padding:0 16px}
  .card{padding:19px}
  .hero-cta .btn{flex:1}
}
%(module_css)s
</style>
<script type="application/ld+json">%(ld)s</script>
</head>
<body>

<header class="top">
  <div class="wrap top-in">
    <a class="logo" href="#top"><span class="mono">%(initials)s</span><span>%(name)s</span></a>
    <nav class="top-nav" aria-label="Bölümler">
      <a href="#hakkinda">Hakkında</a>
      <a href="#hizmetler">%(svc_nav)s</a>
      <a href="#bilgiler">İletişim</a>
    </nav>
    %(wa_top)s
  </div>
</header>

<main id="top">
  <section class="hero">
    <div class="wrap hero-grid">
      <div>
        <span class="eyebrow"><i></i>%(district)s · Mahallem doğrulanmış işletme</span>
        <h1>%(name)s</h1>
        <p class="lead">%(tagline)s</p>
        <div class="hero-cta">
          %(module_hero)s
          %(wa_hero)s
          <a class="btn btn-ghost" href="%(maps)s" target="_blank" rel="noopener noreferrer">Yol tarifi al</a>
        </div>
        <div class="trust-row">%(badges)s</div>
      </div>
      <aside class="hero-card" aria-label="İşletme özeti">
        <div class="hc-top">
          <span class="hc-mono">%(initials)s</span>
          <div><div class="hc-name">%(name)s</div><div class="hc-sub">%(kind)s · %(district)s</div></div>
          <span class="hc-state">%(state_label)s</span>
        </div>
        <div class="hc-row"><span>Çalışma saatleri</span><b>%(hours)s</b></div>
        <div class="hc-row"><span>Adres</span><b>%(addr)s</b></div>
        <div class="hc-row"><span>Mahalle</span><b>%(district)s</b></div>
        %(module_row)s
        <div class="hc-tags">%(tag_html)s</div>
      </aside>
    </div>
  </section>

%(module_html)s

  <section class="sec" id="hakkinda">
    <div class="wrap">
      <div class="sec-h"><h2>Hakkında</h2><small>%(kind)s · %(district)s</small></div>
      <div class="two">
        <article class="card about"><h3>%(name)s hakkında</h3><p>%(about)s</p></article>
        <article class="card">
          <h3>Neden bu mahallede?</h3>
          <ul class="info">
            <li><span class="ic">✓</span><span><b>Mahalle içi kayıtlı adres</b> — kapı komşun, aynı mahallenin işletmesi.</span></li>
            <li><span class="ic">✓</span><span><b>Mahallem doğrulanmış</b> — kurum e-postası ve adres kontrolü yapıldı.</span></li>
            <li><span class="ic">✓</span><span><b>Telefon numarası verilmez</b> — iletişim WhatsApp üzerinden, uygulama numaranı istemez.</span></li>
          </ul>
        </article>
      </div>
    </div>
  </section>

  <section class="sec" id="hizmetler">
    <div class="wrap">
      <div class="sec-h"><h2>%(svc_nav)s</h2><small>%(svc_sub)s</small></div>
      <div class="card"><ul class="svc">%(svc_rows)s</ul>
        <p class="info-note">%(svc_note)s</p>
      </div>
    </div>
  </section>

  <section class="sec" id="bilgiler">
    <div class="wrap">
      <div class="sec-h"><h2>Bilgiler</h2><small>Adres ve çalışma saatleri</small></div>
      <div class="two">
        <article class="card">
          <h3>Çalışma saatleri</h3>
          <ul class="info">
            <li><span class="ic">◷</span><span><b>Her gün</b> — %(hours)s</span></li>
            <li><span class="ic">◉</span><span><b>Adres</b> — %(addr)s</span></li>
          </ul>
          <a class="map-link" href="%(maps)s" target="_blank" rel="noopener noreferrer">Haritada göster →</a>
        </article>
        <article class="card">
          <h3>İletişim</h3>
          <p>Randevu, fiyat ve müsaitlik için WhatsApp’tan yazabilirsin. Mahallem üzerinden de mesaj gönderebilirsin.</p>
          %(wa_contact)s
          %(module_btn)s
          <p class="info-note">Bu sayfa Mahallem üzerinde barındırılır; işletme aylık küçük bir modül ücreti öder, yıllık domain/hosting maliyeti yoktur.</p>
        </article>
      </div>
    </div>
  </section>

  <section class="wrap">
    <div class="cta">
      <div><b>%(name)s’e uğra</b><span>%(district)s, %(addr)s</span></div>
      %(wa_cta)s
    </div>
  </section>
</main>

<footer>
  <div class="wrap foot">
    <span class="m"><span class="mono" style="width:24px;height:24px;border-radius:7px;font-size:10px">M</span>
      Bu sayfa <b style="color:var(--ink)">Mahallem</b> üzerinde barındırılıyor</span>
    <span><a href="../../">Mahallem’de mahalleye git</a></span>
  </div>
</footer>
</body>
</html>
""" % {
    'svc_nav': svc_nav, 'svc_sub': svc_sub, 'svc_note': svc_note, 'state_label': state_label,
        'name': esc(name), 'tagline': esc(site.get('tagline')),
        'desc': esc(site.get('tagline') or site.get('about')),
        'kind': esc(site.get('kind') or 'İşletme'),
        'district': esc(site.get('district') or 'Caferağa'),
        'hours': esc(site.get('hours')), 'addr': esc(site.get('addr')),
        'about': esc(site.get('about')),
        'initials': esc(initials(name)),
        'maps': esc(maps),
        'svc_rows': svc_rows,
        'badges': badge_html,
        'tag_html': tag_html,
        'acc': t['acc'], 'acc2': t['acc2'], 'soft': t['soft'], 'tint': t['tint'],
        'wa_top': ('<a class="btn btn-wa" href="https://wa.me/%s" target="_blank" rel="noopener noreferrer" style="margin-left:auto">WhatsApp</a>' % wa) if wa else '',
        'wa_hero': ('<a class="btn btn-primary" href="https://wa.me/%s" target="_blank" rel="noopener noreferrer">WhatsApp ile yaz</a>' % wa) if wa else '',
        'wa_contact': ('<a class="btn btn-wa" style="margin-top:12px" href="https://wa.me/%s" target="_blank" rel="noopener noreferrer">WhatsApp ile yaz</a>' % wa) if wa else '',
        'wa_cta': ('<a class="btn btn-ghost" href="https://wa.me/%s" target="_blank" rel="noopener noreferrer">WhatsApp ile yaz</a>' % wa) if wa else '',
        'module_hero': module_hero,
        'module_btn': ('<div style="margin-top:10px">%s</div>' % module_btn) if module_btn else '',
        'module_row': ('<div class="hc-row"><span>Modül</span><b>%s</b></div>' % esc(module_line)) if module_line else '',
        'ld': json.dumps(ld, ensure_ascii=False),
        'module_css': module_css,
        'module_html': module_html,
    }


def main():
    data = json.load(io.open(SITES, encoding='utf-8'))
    made = []
    for site in data.get('sites', []):
        slug = site.get('slug') or re.sub(r'[^a-z0-9]+', '-', site.get('name', '').lower()).strip('-')
        if not slug:
            continue
        outdir = os.path.join('s', slug)
        os.makedirs(outdir, exist_ok=True)
        path = os.path.join(outdir, 'index.html')
        io.open(path, 'w', encoding='utf-8', newline='\n').write(page(site))
        made.append(slug)
    print('üretildi:', ', '.join(made) if made else '(yok)')
    return 0


if __name__ == '__main__':
    raise SystemExit(main())
