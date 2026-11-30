#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Mahallem — kurum kaynak çekici.

Allowlist'teki belediye sitelerinden duyuruları çeker, `kaynaklar.js` üretir.
Kurallar:
  - Yalnızca allowlist'teki domainler, yalnızca HTTPS.
  - Başlık + link aktarılır (tam metin kopyalanmaz).
  - Parse sonucu boşsa mevcut dosya KORUNUR ve çıkış kodu 1 olur (sessiz bozulma yok).
  - Nazik çekim: tek istek, 20 sn timeout, tanımlı User-Agent.

Kullanım: python kaynak-cek.py
"""
import json
import re
import sys
import time
import urllib.request
import html as htmlmod
from datetime import datetime, timezone

OUT = 'kaynaklar.js'
UA = 'MahallemBot/1.0 (+https://thenceforth.github.io/mahallem/; kurumsal duyuru aktarimi)'
MAX_ITEMS_PER_SOURCE = 8

SOURCES = [
    {
        'id': 'kadikoy',
        'name': 'Kadıköy Belediyesi',
        'domain': 'kadikoy.bel.tr',
        'list': 'https://www.kadikoy.bel.tr/duyurular',
        # Next.js kart yapısı: <a ... href="duyuru-detay/SLUG">BAŞLIK</a>
        'pattern': r'href="duyuru-detay/([^"]+)"[^>]*>([^<]{5,200})</a>',
        'url_base': 'https://www.kadikoy.bel.tr/duyuru-detay/',
    },
]


def fetch(url):
    req = urllib.request.Request(url, headers={
        'User-Agent': UA,
        'Accept': 'text/html,application/xhtml+xml',
        'Accept-Language': 'tr,en;q=0.8',
    })
    with urllib.request.urlopen(req, timeout=20) as r:
        raw = r.read()
        ctype = r.headers.get('Content-Type', '')
    enc = 'utf-8'
    m = re.search(r'charset=([\w-]+)', ctype)
    if m:
        enc = m.group(1)
    return raw.decode(enc, errors='replace')


def clean(s):
    s = re.sub(r'<[^>]+>', ' ', s)
    s = htmlmod.unescape(s)
    return re.sub(r'\s+', ' ', s).strip()


def scrape(src):
    page = fetch(src['list'])
    seen, items = set(), []
    for m in re.finditer(src['pattern'], page):
        slug, title = m.group(1), clean(m.group(2))
        if not title or slug in seen:
            continue
        if len(title) < 5:
            continue
        seen.add(slug)
        items.append({
            'id': src['id'] + '-' + slug,
            'title': title[:180],
            'url': src['url_base'] + slug,
            'source': src['name'],
            'domain': src['domain'],
        })
        if len(items) >= MAX_ITEMS_PER_SOURCE:
            break
    return items


def main():
    now = datetime.now(timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ')
    sources_meta, all_items = [], []
    for src in SOURCES:
        entry = {'id': src['id'], 'name': src['name'], 'domain': src['domain'],
                 'list': src['list'], 'checkedAt': now, 'ok': False, 'count': 0, 'error': None}
        try:
            items = scrape(src)
            entry['ok'] = True
            entry['count'] = len(items)
            all_items.extend(items)
            print('[ok] %-22s %d duyuru' % (src['name'], len(items)))
        except Exception as e:  # noqa: BLE001
            entry['error'] = '%s: %s' % (type(e).__name__, e)
            print('[hata] %-20s %s' % (src['name'], entry['error']), file=sys.stderr)
        sources_meta.append(entry)
        time.sleep(1)

    ok_sources = [s for s in sources_meta if s['ok']]
    if not ok_sources:
        print('Hicbir kaynaktan veri alinamadi; mevcut dosya korunuyor.', file=sys.stderr)
        return 1

    payload = {
        'fetchedAt': now,
        'sources': sources_meta,
        'items': all_items,
    }
    js = ('/* Otomatik uretildi: kaynak-cek.py — elle duzenlemeyin. */\n'
          'window.KAPI_KAYNAKLAR = ' +
          json.dumps(payload, ensure_ascii=False, indent=1) + ';\n')
    with open(OUT, 'w', encoding='utf-8', newline='\n') as f:
        f.write(js)
    print('%s yazildi: %d kaynak, %d duyuru' % (OUT, len(ok_sources), len(all_items)))
    return 0


if __name__ == '__main__':
    sys.exit(main())
