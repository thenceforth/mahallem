#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Mahallem — işletme tek sayfa siteleri üretici.

sites.json içindeki işletmeler için bağımsız, kendi kendine yeten statik HTML üretir:
  s/<slug>/index.html

Böylece işletme linki:  https://<site>/s/<slug>/  (domain bağlanınca: <slug>.mahallemiz.com)

Kullanım: python sayfa-uret.py
"""
import io
import json
import os
import re

SITES = 'sites.json'

THEME = {
    'yesil':   {'bg': '#F7F4ED', 'hero': '#16694C', 'heroInk': '#FFFFFF', 'soft': '#E7F1EA', 'ink': '#1E2622'},
    'mavi':    {'bg': '#F4F7FB', 'hero': '#2F5E8C', 'heroInk': '#FFFFFF', 'soft': '#E4ECF8', 'ink': '#1B2430'},
    'kiremit': {'bg': '#FBF4EF', 'hero': '#A34A2A', 'heroInk': '#FFFFFF', 'soft': '#F6E5DA', 'ink': '#2A211C'},
    'gece':    {'bg': '#1E2622', 'hero': '#EDE8DD', 'heroInk': '#1E2622', 'soft': '#2E3A33', 'ink': '#EDE8DD'},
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


def page(site):
    t = THEME.get(site.get('theme'), THEME['yesil'])
    svc = services(site.get('services'))
    wa = re.sub(r'\D', '', site.get('wa') or '')
    list_html = ''.join(
        '<li><span>%s</span><b>%s</b></li>' % (esc(s['n']), esc(s['p'])) for s in svc
    )
    return """<!doctype html>
<html lang="tr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>%(name)s — %(tagline)s</title>
<meta name="description" content="%(desc)s">
<meta name="robots" content="index,follow">
<style>
*{box-sizing:border-box}
body{margin:0;background:%(bg)s;color:%(ink)s;font-family:"Segoe UI",-apple-system,BlinkMacSystemFont,Roboto,Arial,sans-serif;line-height:1.6}
a{color:inherit}
.hero{background:%(hero)s;color:%(heroInk)s;text-align:center;padding:56px 22px 46px}
.hero .e{font-size:46px;display:block;line-height:1}
.hero h1{font-size:36px;margin:10px 0 6px;letter-spacing:-.02em}
.hero p{font-size:15px;opacity:.92;margin:0}
main{width:min(820px,100%%);margin:0 auto;padding:26px 20px 44px;display:grid;gap:14px}
.card{background:rgba(255,255,255,.75);border:1px solid rgba(0,0,0,.08);border-radius:16px;padding:20px 22px}
.card h2{font-size:16px;margin:0 0 8px;letter-spacing:-.01em}
.card p{margin:0 0 6px;font-size:14.2px}
ul{list-style:none;margin:0;padding:0}
.bilgi li,.svc li{display:flex;justify-content:space-between;gap:12px;padding:7px 0;border-bottom:1px dashed rgba(0,0,0,.14);font-size:14px}
.bilgi li:last-child,.svc li:last-child{border-bottom:0}
.wa{display:inline-flex;align-items:center;gap:8px;margin-top:12px;background:#25D366;color:#10331C;text-decoration:none;font-weight:700;font-size:14px;padding:10px 16px;border-radius:10px}
footer{margin-top:auto;padding:22px 20px 30px;text-align:center;font-size:12px;opacity:.85;display:flex;flex-direction:column;gap:6px}
footer a{text-decoration:underline}
@media(max-width:640px){.hero h1{font-size:27px}.hero{padding:40px 18px 34px}}
</style>
</head>
<body>
<header class="hero">
  <span class="e">%(emoji)s</span>
  <h1>%(name)s</h1>
  <p>%(tagline)s</p>
</header>
<main>
  <section class="card"><h2>Hakkında</h2><p>%(about)s</p></section>
  %(services_block)s
  <section class="card"><h2>Bilgiler</h2>
    <ul class="bilgi">
      <li><span>Çalışma saatleri</span><b>%(hours)s</b></li>
      <li><span>Adres</span><b>%(addr)s</b></li>
    </ul>
    %(wa_block)s
  </section>
</main>
<footer>
  <span>Bu sayfa <b>Mahallem</b> üzerinde barındırılıyor · domain ve hosting ücreti yok</span>
  <a href="../../">Mahallem’de mahalleye git</a>
</footer>
</body>
</html>
""" % {
        'name': esc(site.get('name')), 'tagline': esc(site.get('tagline')),
        'desc': esc(site.get('tagline') or site.get('about')),
        'emoji': esc(site.get('emoji') or '🏪'),
        'about': esc(site.get('about')), 'hours': esc(site.get('hours')),
        'addr': esc(site.get('addr')),
        'bg': t['bg'], 'hero': t['hero'], 'heroInk': t['heroInk'], 'soft': t['soft'], 'ink': t['ink'],
        'services_block': ('<section class="card"><h2>Hizmetler</h2><ul class="svc">%s</ul></section>' % list_html) if list_html else '',
        'wa_block': ('<a class="wa" href="https://wa.me/%s" target="_blank" rel="noopener noreferrer">WhatsApp ile yaz</a>' % wa) if wa else '',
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
