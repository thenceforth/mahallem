# -*- coding: utf-8 -*-
"""il-ilce-mahalle.json -> mahalleler.js (window.KAPI_MAHALLE)"""
import json, io, sys, os

SRC = sys.argv[1]
OUT = sys.argv[2]

def tr_lower(s):
    out = []
    for ch in s:
        if ch == 'I': out.append('ı')
        elif ch == 'İ': out.append('i')
        else: out.append(ch.lower())
    return ''.join(out)

def tr_upper_char(ch):
    if ch == 'i': return 'İ'
    if ch == 'ı': return 'I'
    return ch.upper()

def title(s):
    parts = [p for p in s.split(' ') if p]
    res = []
    for p in parts:
        lp = tr_lower(p)
        res.append(tr_upper_char(lp[0]) + lp[1:])
    return ' '.join(res)

def clean(name):
    n = name.strip()
    for suf in (' MAH.', ' MAH', ' MAHALLESİ', ' MAHALLESI'):
        if n.upper().endswith(suf):
            n = n[: len(n) - len(suf)].strip()
            break
    return title(n)

def sort_key(s):
    tbl = str.maketrans('çğıöşüÇĞİÖŞÜ', 'cgiosuCGIOSU')
    return s.translate(tbl).lower()

raw = json.load(io.open(SRC, encoding='utf-8'))
out = {}
seen_dupes = 0
for il, ilceler in raw.items():
    il_n = title(il)
    out[il_n] = {}
    for ilce, mahs in ilceler.items():
        ilce_n = title(ilce)
        names, seen = [], set()
        for m in mahs:
            c = clean(m)
            if not c: continue
            if c in seen:
                seen_dupes += 1
                continue
            seen.add(c)
            names.append(c)
        out[il_n][ilce_n] = sorted(names, key=sort_key)
    out[il_n] = {k: out[il_n][k] for k in sorted(out[il_n], key=sort_key)}
out = {k: out[k] for k in sorted(out, key=sort_key)}

n_il = len(out)
n_ilce = sum(len(v) for v in out.values())
n_mah = sum(len(m) for v in out.values() for m in v.values())

body = json.dumps(out, ensure_ascii=False, separators=(',', ':'))
with io.open(OUT, 'w', encoding='utf-8', newline='\n') as f:
    f.write('/* Türkiye mahalle listesi — 81 il, %d ilçe, %d mahalle.\n' % (n_ilce, n_mah))
    f.write('   Kaynak: github.com/bertugfahriozer/il_ilce_mahalle (TÜİK/İçişleri derlemesi).\n')
    f.write('   Kaynak repoda lisans belirtilmemiş; yalnızca resmî idari yer adları listesi.\n')
    f.write('   Ticari kullanımdan önce lisansı doğrula veya resmî kaynaktan yeniden üret.\n')
    f.write('   Bu dosya sadece isim listesidir; koordinat, nüfus veya adres kodu içermez. */\n')
    f.write('window.KAPI_MAHALLE = ' + body + ';\n')

size = os.path.getsize(OUT)
print('il:', n_il, '| ilce:', n_ilce, '| mahalle:', n_mah, '| atilan tekrar:', seen_dupes)
print('dosya: %.0f KB' % (size / 1024))
top = sorted(((k, sum(len(m) for m in v.values())) for k, v in out.items()), key=lambda x: -x[1])[:8]
print('en cok mahalle:', ', '.join('%s %d' % t for t in top))
