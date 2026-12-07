# -*- coding: utf-8 -*-
"""Mahallemiz — 6 sahnelik sinematik mahalle animasyonu.

Çıktı: marketing/video/mahallemiz-animasyon.mp4
Ses: edge-tts Türkçe anlatım + sentetik sinematik müzik/SFX.
"""
import os, sys, json, math, random, subprocess, wave, struct
from PIL import Image, ImageDraw, ImageFont, ImageFilter
import numpy as np
import imageio_ffmpeg

ROOT = os.path.dirname(os.path.abspath(__file__))
VIDEO_ROOT = os.path.dirname(ROOT)  # marketing/video
PROJECT = os.path.dirname(os.path.dirname(VIDEO_ROOT))  # kapi
AUDIO = os.path.join(ROOT, 'audio')
CLIPS = os.path.join(ROOT, 'clips')
STILLS = os.path.join(ROOT, 'stills')
for d in (CLIPS, STILLS):
    os.makedirs(d, exist_ok=True)

W, H = 1920, 1080
BW, BH = 2200, 1238
FPS = 24
BAR = 68
FONT_DIR = 'C:/Windows/Fonts/'
FFMPEG = imageio_ffmpeg.get_ffmpeg_exe()

# ---------------------------------------------------------------- palet / font
GREEN = (22, 105, 76)
DEEP = (10, 39, 29)
DARK = (9, 24, 20)
CREAM = (247, 243, 236)
PAPER = (246, 241, 231)
GOLD = (211, 166, 92)
MINT = (132, 215, 177)
INK = (23, 35, 29)
MUTED = (103, 119, 109)
RED = (192, 55, 48)
BLUE = (52, 112, 180)
POLICE_BLUE = (55, 130, 255)
POLICE_RED = (240, 58, 54)
SKIN = (214, 163, 122)
SKIN2 = (176, 120, 88)
HAIR = (49, 34, 27)

_font_cache = {}
def F(name, size):
    key = (name, int(size))
    if key not in _font_cache:
        try:
            _font_cache[key] = ImageFont.truetype(FONT_DIR + name, int(size))
        except Exception:
            _font_cache[key] = ImageFont.truetype(FONT_DIR + 'arial.ttf', int(size))
    return _font_cache[key]

def lerp(a, b, u): return a + (b - a) * u
def clamp(v, a=0.0, b=1.0): return max(a, min(b, v))
def ease(u): u = clamp(u); return u * u * (3 - 2 * u)
def pulse(t, speed=1.0): return 0.5 + 0.5 * math.sin(t * speed * math.tau)

# ---------------------------------------------------------------- görsel yardımcıları
def gradient(w, h, stops, horizontal=False):
    """stops: [(0.0,(r,g,b)), ...]"""
    arr = np.zeros((h, w, 3), dtype=np.uint8)
    u = np.linspace(0, 1, w if horizontal else h)
    cols = np.array([c for _, c in stops], dtype=float)
    pos = np.array([p for p, _ in stops], dtype=float)
    for i in range(3):
        arr[:, :, i] = np.interp(u, pos, cols[:, i]).astype(np.uint8)[None, :] if horizontal else np.interp(u, pos, cols[:, i]).astype(np.uint8)[:, None]
    return Image.fromarray(arr, 'RGB').convert('RGBA')

def glow_layer(size, box, color, blur=42):
    layer = Image.new('RGBA', size, (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    d.ellipse(box, fill=color)
    return layer.filter(ImageFilter.GaussianBlur(blur))

def add_glow(img, box, color, blur=42):
    return Image.alpha_composite(img.convert('RGBA'), glow_layer(img.size, box, color, blur))

def rounded(d, box, r, fill=None, outline=None, width=1):
    d.rounded_rectangle(box, radius=r, fill=fill, outline=outline, width=width)

def text(d, xy, s, font, fill, anchor=None, stroke=0, stroke_fill=None):
    d.text(xy, s, font=font, fill=fill, anchor=anchor, stroke_width=stroke, stroke_fill=stroke_fill)

def wrap(d, s, font, maxw):
    words = str(s).split()
    lines, cur = [], ''
    for w in words:
        test = (cur + ' ' + w).strip()
        if d.textlength(test, font=font) <= maxw:
            cur = test
        else:
            if cur: lines.append(cur)
            cur = w
    if cur: lines.append(cur)
    return lines

def draw_paragraph(d, xy, s, font, fill, maxw, gap=5):
    x, y = xy
    for line in wrap(d, s, font, maxw):
        d.text((x, y), line, font=font, fill=fill)
        y += font.size + gap
    return y

# ---------------------------------------------------------------- kamera
def camera(t, dur, cx, cy, z0=1.0, z1=1.06, pan=(0, 0), ease_start=0.0):
    u = ease(clamp((t - ease_start) / max(0.01, dur - ease_start)))
    z = lerp(z0, z1, u)
    cw, ch = BW / z, BH / z
    x0 = cx - cw / 2 + pan[0] * u
    y0 = cy - ch / 2 + pan[1] * u
    x0 = clamp(x0, 0, BW - cw)
    y0 = clamp(y0, 0, BH - ch)
    return (x0, y0, cw, ch, z)

def bg_for_camera(bg, cam):
    x0, y0, cw, ch, z = cam
    crop = bg.crop((int(x0), int(y0), int(x0 + cw), int(y0 + ch)))
    return crop.resize((W, H), Image.Resampling.BICUBIC)

def map_pt(cam, x, y):
    x0, y0, cw, ch, z = cam
    return ((x - x0) * W / cw, (y - y0) * H / ch)

def map_scale(cam):
    return H / cam[3]

# ---------------------------------------------------------------- arka planlar
def _wall(y0, y1, c0, c1):
    return gradient(BW, BH, [(0, (12, 27, 25)), (1, (8, 19, 17))])

def bg_scene1():
    img = gradient(BW, BH, [(0, (11, 31, 30)), (0.45, (32, 59, 53)), (0.72, (95, 75, 54)), (1, (37, 31, 26))])
    d = ImageDraw.Draw(img)
    # uzak siluetler
    d.polygon([(0, 610), (180, 520), (310, 600), (450, 500), (630, 600), (800, 530), (980, 605), (1150, 520), (1340, 610), (1540, 530), (1750, 600), (1940, 530), (2200, 600), (2200, 980), (0, 980)], fill=(19, 34, 31, 255))
    # ana bina
    rounded(d, [150, 205, 2050, 1080], 8, fill=(91, 73, 57, 255))
    d.rectangle([150, 205, 2050, 300], fill=(74, 59, 48, 255))
    for y in range(300, 1080, 32):
        d.line([(150, y), (2050, y)], fill=(101, 81, 63, 255), width=1)
    for x in range(150, 2050, 110):
        d.line([(x, 205), (x, 1080)], fill=(86, 69, 54, 255), width=1)
    # yan pencereler
    for wx in (380, 1560):
        rounded(d, [wx, 350, wx + 250, 720], 8, fill=(38, 40, 33, 255))
        rounded(d, [wx + 12, 362, wx + 238, 708], 4, fill=(238, 171, 94, 255))
        d.rectangle([wx + 120, 362, wx + 130, 708], fill=(73, 55, 41, 255))
        d.rectangle([wx + 12, 530, wx + 238, 539], fill=(73, 55, 41, 255))
        # sıcak perde
        d.polygon([(wx + 12, 362), (wx + 62, 362), (wx + 40, 708), (wx + 12, 708)], fill=(102, 63, 41, 190))
    # kapı çerçevesi
    rounded(d, [944, 348, 1246, 1040], 9, fill=(56, 39, 28, 255))
    rounded(d, [966, 372, 1224, 1040], 7, fill=(28, 76, 61, 255))
    # kapı panelleri
    for yy in (420, 590, 760):
        rounded(d, [990, yy, 1200, yy + 130], 5, outline=(55, 112, 90, 255), width=3)
    d.ellipse([1180, 700, 1198, 718], fill=(221, 180, 100, 255))
    # künye
    rounded(d, [1000, 300, 1190, 344], 7, fill=(226, 210, 178, 255))
    d.text((1095, 310), '12', font=F('georgiab.ttf', 23), fill=(56, 48, 37, 255), anchor='ma')
    # lamba
    d.line([(760, 210), (760, 365)], fill=(30, 34, 31, 255), width=5)
    d.polygon([(710, 365), (810, 365), (795, 410), (725, 410)], fill=(43, 46, 39, 255))
    d.ellipse([744, 404, 776, 436], fill=(255, 213, 135, 255))
    img = add_glow(img, [560, 260, 960, 680], (243, 157, 71, 65), 100)
    # saksılar
    for px in (860, 1280):
        d.polygon([(px, 930), (px + 80, 930), (px + 66, 1010), (px + 14, 1010)], fill=(94, 57, 40, 255))
        for ang, rr in ((-1.05, 120), (-0.5, 140), (0.6, 100)):
            ex = px + 40 + math.cos(ang) * rr * .6
            ey = 930 + math.sin(ang) * rr * .6
            d.ellipse([ex - 38, ey - 62, ex + 38, ey + 42], fill=(40, 83, 63, 255))
    # paspas ve anahtar
    rounded(d, [840, 980, 1350, 1060], 10, fill=(92, 75, 53, 255))
    # zemin
    d.rectangle([0, 1020, BW, BH], fill=(43, 38, 32, 255))
    for x in range(0, BW, 130):
        d.line([(x, 1020), (x - 100, BH)], fill=(54, 47, 38, 255), width=2)
    return img

def bg_scene2():
    img = gradient(BW, BH, [(0, (33, 21, 17)), (0.55, (75, 44, 29)), (1, (39, 24, 18))])
    d = ImageDraw.Draw(img)
    for y in range(0, 1080, 46):
        d.line([(0, y), (BW, y)], fill=(93, 56, 36, 90), width=2)
    # fırın kemeri
    rounded(d, [150, 280, 800, 1040], 150, fill=(28, 20, 17, 255))
    rounded(d, [205, 335, 745, 1040], 120, fill=(12, 9, 8, 255))
    # ateş
    img = add_glow(img, [270, 560, 690, 940], (245, 122, 47, 135), 80)
    d = ImageDraw.Draw(img)
    for i, (cx, cy, ww, hh, col) in enumerate([(365, 790, 34, 92, (255, 159, 58)), (430, 760, 42, 120, (255, 198, 94)), (500, 785, 36, 105, (235, 105, 38))]):
        d.polygon([(cx - ww, cy + hh), (cx - ww * .7, cy + hh * .1), (cx, cy - hh), (cx + ww * .65, cy + hh * .2), (cx + ww, cy + hh)], fill=col)
        d.ellipse([cx - ww * .6, cy + hh * .45, cx + ww * .6, cy + hh], fill=col)
    # raflar + ekmekler
    for sx, sy in ((1420, 390), (1420, 620)):
        d.rectangle([sx, sy, 2070, sy + 18], fill=(50, 31, 21, 255))
        for bx in range(sx + 30, 2050, 100):
            d.ellipse([bx, sy - 66, bx + 72, sy + 10], fill=(188, 122, 57, 255))
            d.arc([bx + 12, sy - 58, bx + 60, sy - 6], 190, 350, fill=(226, 169, 86, 255), width=3)
    # tezgah
    rounded(d, [-40, 850, 2240, 1120], 18, fill=(86, 53, 34, 255))
    d.rectangle([-40, 850, 2240, 892], fill=(154, 101, 57, 255))
    # pencere
    rounded(d, [1690, 300, 2110, 750], 15, fill=(21, 28, 28, 255))
    d.rectangle([1712, 322, 2088, 728], fill=(50, 78, 84, 255))
    d.polygon([(1712, 728), (2088, 672), (2088, 728)], fill=(31, 48, 49, 255))
    # asılı lambalar
    for lx in (950, 1150, 1350):
        d.line([(lx, 0), (lx, 260)], fill=(55, 37, 24, 255), width=3)
        d.ellipse([lx - 34, 248, lx + 34, 316], fill=(255, 202, 118, 255))
        img = add_glow(img, [lx - 130, 190, lx + 130, 470], (248, 177, 80, 58), 55)
    # tezgah üstü detay
    d.rectangle([0, 1120, BW, BH], fill=(30, 19, 14, 255))
    return img

def bg_scene3_park():
    img = gradient(BW, BH, [(0, (16, 37, 42)), (0.5, (51, 77, 77)), (0.72, (151, 98, 67)), (1, (49, 41, 32))])
    d = ImageDraw.Draw(img)
    # uzak binalar
    for x, w, h in ((0, 260, 250), (230, 170, 170), (420, 310, 290), (760, 210, 180), (1020, 280, 230), (1360, 200, 300), (1620, 250, 190), (1900, 300, 250)):
        d.rectangle([x, 710 - h, x + w, 720], fill=(24, 41, 40, 255))
        for wy in range(710 - h + 30, 700, 42):
            for wx in range(x + 25, x + w - 20, 39):
                d.rectangle([wx, wy, wx + 12, wy + 17], fill=(192, 145, 86, 70))
    # ağaçlar
    for tx, ty, r in ((260, 740, 210), (720, 780, 260), (1540, 760, 240), (2020, 720, 190)):
        d.line([(tx, ty), (tx, ty + 260)], fill=(32, 35, 27, 255), width=24)
        for dx, dy, rr in ((-90, -40, 150), (70, -60, 170), (0, 10, 190)):
            d.ellipse([tx + dx - rr, ty + dy - rr, tx + dx + rr, ty + dy + rr], fill=(18, 46, 37, 255))
    # çim / yol
    d.rectangle([0, 890, BW, BH], fill=(29, 52, 42, 255))
    d.polygon([(0, 1000), (500, 930), (1100, 990), (1700, 920), (2200, 990), (2200, BH), (0, BH)], fill=(75, 63, 49, 255))
    # sahne / platform
    rounded(d, [260, 735, 850, 960], 18, fill=(58, 39, 29, 255))
    d.rectangle([300, 710, 810, 748], fill=(91, 53, 36, 255))
    # ışık telleri
    for y, sag in ((270, 70), (350, 95)):
        d.line([(0, y), (600, y + sag), (1200, y), (1800, y + sag), (2200, y)], fill=(221, 197, 145, 160), width=3)
        for i in range(0, 2200, 95):
            u = i / 2200
            yy = y + math.sin(u * math.pi * 2) * sag
            col = (255, 214, 130)
            d.ellipse([i - 7, yy - 8, i + 7, yy + 8], fill=col)
    img = add_glow(img, [900, 210, 1400, 500], (255, 190, 104, 50), 110)
    # sokak lambaları
    for lx in (1030, 1500):
        d.line([(lx, 560), (lx, 1000)], fill=(31, 40, 32, 255), width=8)
        d.ellipse([lx - 28, 535, lx + 28, 591], fill=(255, 215, 137, 255))
        img = add_glow(img, [lx - 130, 480, lx + 130, 760], (255, 200, 109, 70), 60)
    return img

def bg_scene3_room():
    img = gradient(BW, BH, [(0, (12, 30, 28)), (1, (7, 19, 18))])
    d = ImageDraw.Draw(img)
    # duvar ayrımı
    d.rectangle([0, 0, BW, 870], fill=(32, 47, 44, 255))
    for x in range(0, BW, 220):
        d.line([(x, 0), (x, 870)], fill=(38, 56, 51, 255), width=2)
    # pencere
    rounded(d, [1470, 230, 2070, 760], 10, fill=(22, 34, 33, 255))
    d.rectangle([1496, 256, 2044, 736], fill=(36, 61, 70, 255))
    d.rectangle([1760, 256, 1780, 736], fill=(74, 68, 53, 255))
    d.rectangle([1496, 486, 2044, 506], fill=(74, 68, 53, 255))
    # dış ışık
    img = add_glow(img, [1650, 300, 2050, 650], (90, 135, 155, 55), 90)
    d = ImageDraw.Draw(img)
    # TV
    rounded(d, [200, 430, 720, 760], 12, fill=(8, 16, 16, 255))
    rounded(d, [228, 458, 692, 730], 7, fill=(36, 76, 80, 255))
    img = add_glow(img, [260, 480, 670, 710], (87, 176, 171, 45), 70)
    d = ImageDraw.Draw(img)
    d.rectangle([180, 770, 740, 790], fill=(17, 24, 23, 255))
    # kanepe
    rounded(d, [870, 690, 1850, 1050], 44, fill=(43, 73, 66, 255))
    rounded(d, [930, 640, 1800, 820], 46, fill=(54, 86, 77, 255))
    rounded(d, [1020, 710, 1260, 870], 26, fill=(59, 87, 77, 255))
    rounded(d, [1460, 710, 1700, 870], 26, fill=(59, 87, 77, 255))
    # halı
    d.ellipse([430, 960, 1920, 1280], fill=(50, 45, 37, 255))
    # lamba
    d.line([(1030, 0), (1030, 250)], fill=(30, 28, 23, 255), width=5)
    d.polygon([(965, 250), (1095, 250), (1070, 330), (990, 330)], fill=(64, 52, 37, 255))
    img = add_glow(img, [900, 250, 1160, 560], (236, 164, 80, 55), 60)
    return img

def bg_scene4():
    img = gradient(BW, BH, [(0, (16, 36, 42)), (0.5, (42, 67, 72)), (0.72, (161, 108, 74)), (1, (44, 38, 31))])
    d = ImageDraw.Draw(img)
    # uzak siluet
    for x, w, h in ((0, 320, 180), (280, 180, 130), (500, 260, 220), (1730, 250, 200), (1980, 220, 150)):
        d.rectangle([x, 700 - h, x + w, 760], fill=(21, 40, 41, 255))
    # belediye binası
    rounded(d, [470, 250, 1740, 990], 4, fill=(111, 103, 85, 255))
    d.rectangle([470, 250, 1740, 330], fill=(132, 122, 100, 255))
    d.rectangle([620, 330, 1590, 990], fill=(148, 137, 113, 255))
    # sütunlar
    for x in (640, 790, 940, 1090, 1240, 1390, 1540):
        d.rectangle([x, 390, x + 38, 900], fill=(178, 165, 136, 255))
        d.rectangle([x - 12, 380, x + 50, 410], fill=(192, 179, 150, 255))
        d.rectangle([x - 12, 880, x + 50, 925], fill=(159, 147, 121, 255))
    # kapı + pencereler
    rounded(d, [960, 650, 1250, 990], 8, fill=(42, 67, 59, 255))
    for wx in (710, 1330):
        rounded(d, [wx, 520, wx + 150, 690], 6, fill=(34, 55, 49, 255))
        rounded(d, [wx + 10, 530, wx + 140, 680], 3, fill=(235, 188, 115, 255))
    # tabela
    rounded(d, [720, 440, 1490, 500], 8, fill=(34, 67, 58, 255))
    d.text((1105, 452), 'MAHALLE BELEDİYESİ', font=F('segoeuib.ttf', 28), fill=(247, 241, 227, 255), anchor='ma')
    # bayrak direği (sade, siyasi değil)
    d.line([(1105, 0), (1105, 250)], fill=(208, 199, 175, 255), width=5)
    d.rectangle([1112, 45, 1200, 115], fill=(198, 61, 55, 255))
    d.ellipse([1142, 67, 1180, 105], outline=(248, 243, 229, 255), width=3)
    # merdiven
    for i in range(5):
        d.rectangle([440 - i * 18, 990 + i * 28, 1770 + i * 18, 1020 + i * 28], fill=(122, 113, 94, 255))
    # zemin
    d.rectangle([0, 1100, BW, BH], fill=(43, 40, 34, 255))
    # ağaçlar + sokak lambası
    for tx in (300, 1930):
        d.line([(tx, 760), (tx, 1080)], fill=(30, 37, 29, 255), width=24)
        d.ellipse([tx - 200, 520, tx + 200, 910], fill=(24, 53, 42, 255))
    for lx in (350, 1860):
        d.line([(lx, 620), (lx, 1040)], fill=(28, 30, 27, 255), width=8)
        d.ellipse([lx - 26, 596, lx + 26, 648], fill=(255, 219, 150, 255))
        img = add_glow(img, [lx - 140, 500, lx + 140, 820], (255, 201, 111, 55), 70)
    return img

def bg_scene5():
    img = gradient(BW, BH, [(0, (57, 42, 31)), (0.65, (105, 78, 54)), (1, (52, 39, 29))])
    d = ImageDraw.Draw(img)
    # duvar
    d.rectangle([0, 0, 1480, 1238], fill=(102, 79, 58, 255))
    for x in range(0, 1480, 160):
        d.line([(x, 0), (x, 1238)], fill=(111, 87, 63, 255), width=2)
    # pencere
    rounded(d, [1510, 170, 2110, 850], 10, fill=(38, 31, 24, 255))
    d.rectangle([1536, 196, 2084, 826], fill=(197, 205, 186, 255))
    d.rectangle([1800, 196, 1820, 826], fill=(80, 65, 44, 255))
    d.rectangle([1536, 500, 2084, 520], fill=(80, 65, 44, 255))
    img = add_glow(img, [1600, 230, 2080, 780], (255, 238, 190, 55), 80)
    d = ImageDraw.Draw(img)
    # kitaplık
    d.rectangle([90, 140, 520, 850], fill=(52, 37, 27, 255))
    for sy in (260, 430, 600, 770):
        d.rectangle([90, sy, 520, sy + 14], fill=(78, 55, 38, 255))
        for bx in range(112, 480, 34):
            d.rectangle([bx, sy - 80, bx + 22, sy], fill=((110 + bx) % 80 + 45, 58, 39, 255))
    # masa
    rounded(d, [250, 820, 1450, 928], 12, fill=(94, 63, 41, 255))
    d.rectangle([300, 928, 340, 1170], fill=(78, 51, 34, 255))
    d.rectangle([1330, 928, 1370, 1170], fill=(78, 51, 34, 255))
    # duvar haritası/çerçeve
    rounded(d, [760, 120, 1180, 480], 6, fill=(204, 186, 145, 255))
    rounded(d, [780, 140, 1160, 460], 3, fill=(164, 185, 160, 255))
    for i in range(6):
        x0 = 800 + i * 40; x1 = 1080 - i * 20
        y0 = 200 + i * 20; y1 = 420 - i * 10
        if x1 > x0 and y1 > y0:
            d.arc([x0, y0, x1, y1], 20, 160, fill=(94, 125, 97, 255), width=3)
    # saat
    d.ellipse([1240, 130, 1420, 310], fill=(224, 210, 178, 255), outline=(80, 60, 41, 255), width=6)
    d.line([(1330, 220), (1330, 170)], fill=(55, 44, 32, 255), width=5)
    d.line([(1330, 220), (1370, 230)], fill=(55, 44, 32, 255), width=4)
    # sandalye
    rounded(d, [1130, 890, 1450, 1180], 18, fill=(64, 46, 32, 255))
    # zemin
    d.rectangle([0, 1130, BW, BH], fill=(68, 48, 34, 255))
    return img

def bg_scene6():
    img = gradient(BW, BH, [(0, (4, 14, 20)), (0.5, (9, 28, 34)), (1, (7, 18, 18))])
    d = ImageDraw.Draw(img)
    # binalar
    for x, w, h, base in ((0, 340, 620, 1030), (300, 280, 500, 1030), (1680, 300, 580, 1030), (1960, 240, 460, 1030)):
        d.rectangle([x, base - h, x + w, base], fill=(13, 28, 30, 255))
        for wy in range(base - h + 60, base - 60, 100):
            for wx in range(x + 40, x + w - 30, 85):
                col = (224, 179, 103, 90) if (wx // 10 + wy // 10) % 3 else (26, 43, 44, 255)
                d.rectangle([wx, wy, wx + 28, wy + 42], fill=col)
    # yol
    d.rectangle([0, 1000, BW, BH], fill=(17, 25, 27, 255))
    d.polygon([(0, 1238), (900, 1000), (1300, 1000), (2200, 1238)], fill=(24, 31, 32, 255))
    for x in range(0, BW, 240):
        d.line([(x, 1040), (x + 120, 1040)], fill=(117, 107, 74, 100), width=5)
    # sokak lambası
    for lx in (390, 1440):
        d.line([(lx, 430), (lx, 1030)], fill=(22, 31, 30, 255), width=9)
        d.arc([lx - 80, 370, lx, 450], 180, 330, fill=(32, 39, 37, 255), width=8)
        d.ellipse([lx - 95, 420, lx - 65, 450], fill=(255, 222, 153, 255))
        img = add_glow(img, [lx - 180, 380, lx + 80, 760], (255, 200, 110, 50), 80)
    # pencere (sağ üst) — gece manzarası
    rounded(d, [1540, 230, 2080, 700], 8, fill=(25, 27, 24, 255))
    d.rectangle([1564, 254, 2056, 676], fill=(19, 42, 48, 255))
    d.rectangle([1564, 460, 2056, 474], fill=(66, 60, 47, 255))
    d.rectangle([1800, 254, 1820, 676], fill=(66, 60, 47, 255))
    d.rectangle([1540, 700, 2080, 728], fill=(36, 31, 26, 255))
    # pencere saksısı
    d.polygon([(1620, 676), (1750, 676), (1735, 730), (1635, 730)], fill=(91, 60, 40, 255))
    return img

def bg_outro():
    img = gradient(BW, BH, [(0, (7, 29, 22)), (0.55, (13, 52, 38)), (1, (6, 24, 18))])
    d = ImageDraw.Draw(img)
    img = add_glow(img, [600, 100, 1600, 900], (33, 132, 94, 70), 180)
    d = ImageDraw.Draw(img)
    # ince altın çizgiler
    d.line([(250, 1040), (1950, 1040)], fill=(173, 143, 86, 120), width=2)
    for x in (250, 1950):
        d.line([(x, 1028), (x, 1052)], fill=(205, 170, 101, 160), width=2)
    return img

# ---------------------------------------------------------------- gölge/overlay
def make_vignette():
    layer = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    for i in range(90):
        a = int(120 * (i / 90) ** 1.6)
        d.rectangle([-i * 10, -i * 6, W + i * 10, H + i * 6], outline=(0, 0, 0, a), width=2)
    return layer.filter(ImageFilter.GaussianBlur(22))

VIGNETTE = make_vignette()
_rng = np.random.default_rng(20261207)
GRAINS = []
for _ in range(4):
    n = _rng.normal(0, 14, (H // 2, W // 2, 1)).repeat(3, axis=2)
    g = Image.fromarray(np.clip(128 + n, 0, 255).astype(np.uint8)).resize((W, H), Image.Resampling.BILINEAR)
    GRAINS.append(g)

def post_frame(frame, grain_idx=0):
    frame = Image.alpha_composite(frame.convert('RGBA'), VIGNETTE)
    g = GRAINS[grain_idx % len(GRAINS)]
    frame = Image.blend(frame.convert('RGB'), g, 0.055).convert('RGBA')
    # letterbox
    d = ImageDraw.Draw(frame)
    d.rectangle([0, 0, W, BAR], fill=(0, 0, 0, 255))
    d.rectangle([0, H - BAR, W, H], fill=(0, 0, 0, 255))
    return frame.convert('RGB')
# ---------------------------------------------------------------- karakterler
LOGO_PATH = os.path.join(PROJECT, 'prod', 'brand', 'logo-mark-256.png')
LOGO = Image.open(LOGO_PATH).convert('RGBA')

def limb(d, pts, width, fill):
    d.line(pts, fill=fill, width=max(1, int(width)), joint='curve')
    for p in (pts[0], pts[-1]):
        d.ellipse([p[0] - width / 2, p[1] - width / 2, p[0] + width / 2, p[1] + width / 2], fill=fill)

def draw_person(img, cam, x, y, h, pal, pose='stand', phase=0.0, facing=1, extras=None, silhouette=False):
    d = ImageDraw.Draw(img)
    sx, sy = map_pt(cam, x, y)
    sc = map_scale(cam)
    hh = h * sc
    if hh < 8: return
    w = hh * 0.29
    head_r = hh * 0.092
    skin = pal.get('skin', SKIN) if not silhouette else (26, 39, 33)
    hair = pal.get('hair', HAIR) if not silhouette else (20, 30, 25)
    coat = pal.get('coat', (185, 128, 73)) if not silhouette else (25, 36, 31)
    pants = pal.get('pants', (38, 50, 48)) if not silhouette else (17, 25, 23)
    shoes = pal.get('shoes', (27, 25, 22)) if not silhouette else (12, 18, 16)
    accent = pal.get('accent', (218, 185, 128))
    hat = pal.get('hat')

    # zemine oturan gölge
    d.ellipse([sx - hh * .26, sy - hh * .035, sx + hh * .26, sy + hh * .025], fill=(0, 0, 0, 72))

    # yürüme / duruş oranları
    crouch = pose in ('bend', 'crouch')
    drop = hh * (0.14 if crouch else 0.0)
    hip_y = sy - hh * 0.39 + drop
    shoulder_y = sy - hh * 0.73 + drop
    head_cy = sy - hh * 0.86 + drop
    head_cx = sx

    # bacaklar
    if not crouch:
        for side in (-1, 1):
            hx = sx + side * w * 0.16
            kx = sx + side * w * 0.24 + math.sin(phase * 2 + side) * w * 0.03
            fx = sx + side * w * 0.30 + math.sin(phase * 2 + side) * w * 0.02
            limb(d, [(hx, hip_y), (kx, sy - hh * 0.20), (fx, sy - hh * 0.025)], hh * 0.07, pants)
            d.ellipse([fx - hh * 0.065, sy - hh * 0.07, fx + hh * 0.075, sy - hh * 0.012], fill=shoes)
    else:
        for side in (-1, 1):
            hx = sx + side * w * 0.15
            kx = sx + side * w * 0.36
            fx = sx + side * w * 0.28
            limb(d, [(hx, hip_y), (kx, sy - hh * 0.11), (fx, sy - hh * 0.02)], hh * 0.075, pants)
            d.ellipse([fx - hh * 0.075, sy - hh * 0.07, fx + hh * 0.075, sy - hh * 0.01], fill=shoes)

    # gövde / palto
    body = [(sx - w * 0.52, shoulder_y + hh * 0.02), (sx + w * 0.52, shoulder_y + hh * 0.02),
            (sx + w * 0.40, hip_y + hh * 0.02), (sx - w * 0.40, hip_y + hh * 0.02)]
    d.polygon(body, fill=coat)
    d.rounded_rectangle([sx - w * 0.39, hip_y - hh * 0.02, sx + w * 0.39, hip_y + hh * 0.08], radius=max(2, int(hh * .03)), fill=coat)
    if not silhouette:
        d.line([(sx, shoulder_y + hh * 0.05), (sx, hip_y - hh * 0.01)], fill=pal.get('coat_line', (120, 80, 50)), width=max(1, int(hh * .012)))
        if pal.get('apron'):
            d.polygon([(sx - w * .30, shoulder_y + hh * .12), (sx + w * .30, shoulder_y + hh * .12), (sx + w * .23, hip_y + hh * .02), (sx - w * .23, hip_y + hh * .02)], fill=pal['apron'])

    # boyun + baş
    d.rectangle([sx - head_r * .25, head_cy + head_r * .65, sx + head_r * .25, shoulder_y + hh * .05], fill=skin)
    d.ellipse([head_cx - head_r, head_cy - head_r, head_cx + head_r, head_cy + head_r], fill=skin)
    # saç / başörtüsü
    if pal.get('scarf'):
        d.ellipse([head_cx - head_r * 1.10, head_cy - head_r * 1.08, head_cx + head_r * 1.10, head_cy + head_r * .50], fill=accent)
        d.polygon([(head_cx - head_r * 1.05, head_cy - head_r * .45), (head_cx + head_r * 1.05, head_cy - head_r * .45), (head_cx + head_r * .65, head_cy + head_r * 1.35), (head_cx - head_r * .65, head_cy + head_r * 1.35)], fill=accent)
    else:
        d.chord([head_cx - head_r * 1.03, head_cy - head_r * 1.12, head_cx + head_r * 1.03, head_cy + head_r * .34], 180, 360, fill=hair)
        if pal.get('long_hair'):
            d.rectangle([head_cx - head_r * 1.06, head_cy - head_r * .30, head_cx - head_r * .66, head_cy + head_r * 1.45], fill=hair)
            d.rectangle([head_cx + head_r * .66, head_cy - head_r * .30, head_cx + head_r * 1.06, head_cy + head_r * 1.45], fill=hair)
    if hat:
        d.ellipse([head_cx - head_r * 1.15, head_cy - head_r * .72, head_cx + head_r * 1.15, head_cy - head_r * .10], fill=hat)
        d.rectangle([head_cx - head_r * 1.10, head_cy - head_r * .46, head_cx + head_r * 1.10, head_cy - head_r * .28], fill=hat)
    # yüz
    if not silhouette:
        eye_y = head_cy - head_r * .05
        for side in (-1, 1):
            ex = head_cx + side * head_r * .34
            d.ellipse([ex - head_r * .07, eye_y - head_r * .08, ex + head_r * .07, eye_y + head_r * .04], fill=(32, 31, 27))
        d.line([(head_cx - head_r * .17, eye_y + head_r * .35), (head_cx + head_r * .17, eye_y + head_r * .35)], fill=(98, 55, 43), width=max(1, int(head_r * .10)))
        if pose in ('smile', 'phone'):
            d.arc([head_cx - head_r * .25, eye_y + head_r * .12, head_cx + head_r * .25, eye_y + head_r * .55], 10, 170, fill=(98, 55, 43), width=max(1, int(head_r * .09)))
        if pal.get('glasses'):
            d.rectangle([head_cx - head_r * .72, eye_y - head_r * .20, head_cx - head_r * .10, eye_y + head_r * .18], outline=(48, 45, 37), width=max(1, int(head_r * .05)))
            d.rectangle([head_cx + head_r * .10, eye_y - head_r * .20, head_cx + head_r * .72, eye_y + head_r * .18], outline=(48, 45, 37), width=max(1, int(head_r * .05)))
            d.line([(head_cx - head_r * .10, eye_y), (head_cx + head_r * .10, eye_y)], fill=(48, 45, 37), width=max(1, int(head_r * .05)))
        if pal.get('moustache'):
            d.line([(head_cx - head_r * .33, eye_y + head_r * .48), (head_cx, eye_y + head_r * .34), (head_cx + head_r * .33, eye_y + head_r * .48)], fill=(65, 48, 38), width=max(2, int(head_r * .14)))
        if pal.get('beard'):
            d.arc([head_cx - head_r * .74, head_cy + head_r * .12, head_cx + head_r * .74, head_cy + head_r * 1.18], 10, 170, fill=(235, 232, 218), width=max(1, int(head_r * .14)))

    # kollar / pozlar
    sh_l = (sx - w * .47, shoulder_y + hh * .04)
    sh_r = (sx + w * .47, shoulder_y + hh * .04)
    def arm(sh, elbow, hand, col):
        limb(d, [sh, elbow, hand], hh * .062, col)
    arm_col = coat
    if pose == 'search':
        ph = math.sin(phase * 5) * hh * .025
        arm(sh_l, (sx - w * .70, shoulder_y + hh * .12), (sx - w * .30, hip_y - hh * .03 + ph), arm_col)
        arm(sh_r, (sx + w * .70, shoulder_y + hh * .10), (sx + w * .30, hip_y - hh * .03 - ph), arm_col)
    elif pose == 'phone':
        arm(sh_l, (sx - w * .65, hip_y - hh * .06), (sx - w * .38, hip_y - hh * .02), arm_col)
        arm(sh_r, (sx + w * .64, shoulder_y + hh * .22), (sx + w * .20, head_cy + head_r * .45), arm_col)
        # telefon
        d.rounded_rectangle([sx + w * .10, head_cy + head_r * .18, sx + w * .30, head_cy + head_r * 1.10], radius=max(2, int(hh * .015)), fill=(13, 24, 21))
    elif pose == 'smile':
        arm(sh_l, (sx - w * .72, shoulder_y + hh * .22), (sx - w * .56, hip_y - hh * .10), arm_col)
        arm(sh_r, (sx + w * .72, shoulder_y + hh * .22), (sx + w * .56, hip_y - hh * .10), arm_col)
    elif pose == 'bend':
        arm(sh_l, (sx - w * .62, hip_y + hh * .12), (sx - w * .44, sy - hh * .04), arm_col)
        arm(sh_r, (sx + w * .62, hip_y + hh * .12), (sx + w * .40, sy - hh * .04), arm_col)
    elif pose == 'carry':
        arm(sh_l, (sx - w * .65, shoulder_y + hh * .18), (sx - w * .70, hip_y + hh * .02), arm_col)
        arm(sh_r, (sx + w * .65, shoulder_y + hh * .18), (sx + w * .70, hip_y + hh * .02), arm_col)
    elif pose == 'mic':
        arm(sh_l, (sx - w * .66, hip_y - hh * .04), (sx - w * .38, hip_y - hh * .02), arm_col)
        arm(sh_r, (sx + w * .68, shoulder_y + hh * .08), (sx + w * .86, head_cy + head_r * .55), arm_col)
        d.line([(sx + w * .38, head_cy + head_r * .50), (sx + w * .28, head_cy + head_r * .92)], fill=(30, 29, 25), width=max(2, int(hh * .022)))
        d.ellipse([sx + w * .19, head_cy + head_r * .75, sx + w * .37, head_cy + head_r * 1.05], fill=(44, 43, 38))
    elif pose == 'holdcup':
        arm(sh_l, (sx - w * .64, shoulder_y + hh * .22), (sx - w * .34, hip_y - hh * .02), arm_col)
        arm(sh_r, (sx + w * .64, shoulder_y + hh * .22), (sx + w * .28, hip_y - hh * .05), arm_col)
    else:
        arm(sh_l, (sx - w * .63, shoulder_y + hh * .26), (sx - w * .56, hip_y + hh * .02), arm_col)
        arm(sh_r, (sx + w * .63, shoulder_y + hh * .26), (sx + w * .56, hip_y + hh * .02), arm_col)

    # aksesuar çanta
    if pal.get('bag') and not silhouette:
        bgx = sx + w * .72
        d.rounded_rectangle([bgx - w * .18, hip_y - hh * .04, bgx + w * .18, hip_y + hh * .30], radius=max(2, int(hh * .03)), fill=pal['bag'])
        d.arc([bgx - w * .13, hip_y - hh * .15, bgx + w * .13, hip_y + hh * .05], 180, 360, fill=(77, 52, 33), width=max(1, int(hh * .015)))

def draw_key(img, cam, x, y, size, t=0, alpha=1):
    d = ImageDraw.Draw(img)
    sx, sy = map_pt(cam, x, y)
    s = size * map_scale(cam)
    col = (236, 190, 91, int(255 * alpha))
    d.ellipse([sx - s * .40, sy - s * .40, sx + s * .40, sy + s * .40], outline=col, width=max(1, int(s * .12)))
    d.ellipse([sx - s * .18, sy - s * .18, sx + s * .18, sy + s * .18], outline=col, width=max(1, int(s * .07)))
    d.line([(sx + s * .30, sy + s * .06), (sx + s * .92, sy + s * .06)], fill=col, width=max(1, int(s * .12)))
    d.line([(sx + s * .68, sy + s * .06), (sx + s * .68, sy + s * .30)], fill=col, width=max(1, int(s * .10)))
    d.line([(sx + s * .82, sy + s * .06), (sx + s * .82, sy + s * .25)], fill=col, width=max(1, int(s * .10)))
    if alpha > .15:
        gl = math.sin(t * 3.0) * .5 + .5
        img.alpha_composite(glow_layer((W, H), [sx - s, sy - s, sx + s, sy + s], (255, 217, 129, int(50 * gl * alpha)), 20))

def draw_simit(img, x, y, w, h, t=0):
    # sıcak simit: dış ve iç elips + susam
    d = ImageDraw.Draw(img)
    d.ellipse([x, y, x + w, y + h], fill=(194, 126, 57), outline=(236, 174, 88), width=max(2, int(w * .045)))
    d.ellipse([x + w * .23, y + h * .23, x + w * .77, y + h * .77], fill=(120, 68, 34))
    rng = random.Random(int(x + y))
    for _ in range(max(8, int(w / 5))):
        a = rng.uniform(0, math.tau); rr = rng.uniform(.32, .47)
        px = x + w * (.5 + math.cos(a) * rr); py = y + h * (.5 + math.sin(a) * rr)
        d.ellipse([px - 1.4, py - 1, px + 1.4, py + 1], fill=(247, 223, 164))

def draw_steam(img, x, y, t, alpha=1):
    d = ImageDraw.Draw(img)
    for i in range(5):
        ph = (t * .20 + i * .16) % 1.0
        px = x + math.sin(t * .6 + i) * 18
        py = y - ph * 180
        a = int(55 * alpha * (1 - ph) * (0.4 + 0.6 * math.sin(i + t)))
        d.ellipse([px - 14 - ph * 12, py - 20, px + 14 + ph * 12, py + 20], fill=(255, 239, 207, max(0, a)))

def draw_simit_tray(img, cam, x, y, scale=1, t=0):
    d = ImageDraw.Draw(img)
    sx, sy = map_pt(cam, x, y)
    s = scale * map_scale(cam)
    d.rounded_rectangle([sx - 210 * s, sy - 20 * s, sx + 210 * s, sy + 38 * s], radius=int(18 * s), fill=(110, 76, 48))
    d.rounded_rectangle([sx - 196 * s, sy - 28 * s, sx + 196 * s, sy + 10 * s], radius=int(14 * s), fill=(181, 145, 102))
    for i in range(4):
        draw_simit(img, sx - 190 * s + i * 98 * s, sy - 54 * s, 74 * s, 50 * s, t + i)
    for i in range(4):
        draw_steam(img, sx - 155 * s + i * 98 * s, sy - 38 * s, t + i * .3, .8)

def draw_police_car(img, cam, x, y, t):
    d = ImageDraw.Draw(img)
    sx, sy = map_pt(cam, x, y)
    s = map_scale(cam)
    # araç gövdesi
    d.rounded_rectangle([sx - 200 * s, sy - 92 * s, sx + 170 * s, sy + 40 * s], radius=int(26 * s), fill=(20, 32, 38))
    d.polygon([(sx - 130 * s, sy - 92 * s), (sx - 62 * s, sy - 160 * s), (sx + 92 * s, sy - 160 * s), (sx + 154 * s, sy - 92 * s)], fill=(23, 38, 45))
    d.polygon([(sx - 114 * s, sy - 96 * s), (sx - 60 * s, sy - 146 * s), (sx + 20 * s, sy - 146 * s), (sx + 42 * s, sy - 96 * s)], fill=(69, 105, 116))
    d.polygon([(sx + 30 * s, sy - 96 * s), (sx + 48 * s, sy - 146 * s), (sx + 82 * s, sy - 146 * s), (sx + 116 * s, sy - 96 * s)], fill=(53, 84, 94))
    for wx in (sx - 110 * s, sx + 85 * s):
        d.ellipse([wx - 35 * s, sy + 12 * s, wx + 35 * s, sy + 82 * s], fill=(7, 11, 13))
        d.ellipse([wx - 16 * s, sy + 31 * s, wx + 16 * s, sy + 63 * s], fill=(68, 72, 70))
    # ışık barı
    d.rounded_rectangle([sx - 44 * s, sy - 180 * s, sx + 78 * s, sy - 158 * s], radius=int(7 * s), fill=(15, 20, 22))
    colors = (POLICE_RED, POLICE_BLUE) if int(t * 6) % 2 else (POLICE_BLUE, POLICE_RED)
    d.rectangle([sx - 40 * s, sy - 177 * s, sx + 14 * s, sy - 161 * s], fill=colors[0])
    d.rectangle([sx + 20 * s, sy - 177 * s, sx + 74 * s, sy - 161 * s], fill=colors[1])
    img.alpha_composite(glow_layer((W, H), [sx - 300 * s, sy - 260 * s, sx + 330 * s, sy + 150 * s], (*colors[0], 75), 80))
    img.alpha_composite(glow_layer((W, H), [sx - 180 * s, sy - 220 * s, sx + 420 * s, sy + 130 * s], (*colors[1], 60), 110))
    d.text((sx - 18 * s, sy - 55 * s), 'POLİS', font=F('segoeuib.ttf', max(8, int(22 * s))), fill=(224, 231, 227, 220))

# ---------------------------------------------------------------- telefon / UI
def _phone_screen(w, h, kind, data):
    S = 2
    pw, ph = int(w * S), int(h * S)
    layer = Image.new('RGBA', (pw, ph), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    d.rounded_rectangle([0, 0, pw - 1, ph - 1], radius=int(pw * .10), fill=(11, 20, 18, 255))
    d.rounded_rectangle([S * 3, S * 3, pw - S * 3, ph - S * 3], radius=int(pw * .093), fill=(247, 243, 236, 255))
    # çentik / hoparlör
    d.rounded_rectangle([pw * .37, S * 5, pw * .63, S * 20], radius=S * 8, fill=(22, 29, 26, 255))
    d.rounded_rectangle([pw * .43, S * 8, pw * .57, S * 13], radius=S * 3, fill=(52, 61, 55, 255))
    # durum çubuğu
    d.text((S * 18, S * 28), '21:42', font=F('segoeuib.ttf', S * 9), fill=(86, 99, 91, 255))
    d.text((pw - S * 48, S * 28), '▮▮▮', font=F('seguisb.ttf', S * 8), fill=(86, 99, 91, 255))
    # uygulama başlığı
    y = S * 54
    logo = LOGO.resize((S * 24, S * 24), Image.Resampling.LANCZOS)
    layer.alpha_composite(logo, (S * 18, y))
    d.text((S * 49, y + S * 2), 'Mahallemiz', font=F('segoeuib.ttf', S * 14), fill=(20, 50, 38, 255))
    d.text((pw - S * 32, y + S * 4), '•••', font=F('segoeuib.ttf', S * 11), fill=(101, 111, 104, 255))
    # ayırıcı
    d.line([(S * 16, y + S * 35), (pw - S * 16, y + S * 35)], fill=(226, 218, 205, 255), width=1)
    y += S * 46
    if kind in ('post', 'feed'):
        d.text((S * 18, y), 'Mahalle duvarı', font=F('segoeuib.ttf', S * 19), fill=(23, 53, 41, 255))
        y += S * 31
        rounded(d, [S * 15, y, pw - S * 15, y + S * 230], int(S * 14), fill=(255, 253, 247, 255), outline=(232, 223, 207, 255), width=1)
        # gönderi sahibi
        d.ellipse([S * 28, y + S * 14, S * 62, y + S * 48], fill=(30, 105, 76, 255))
        d.text((S * 38, y + S * 22), 'A', font=F('segoeuib.ttf', S * 15), fill=(255, 255, 255, 255))
        d.text((S * 72, y + S * 16), data.get('name', 'Ayşe K.'), font=F('segoeuib.ttf', S * 12), fill=(28, 46, 37, 255))
        d.text((S * 72, y + S * 34), 'az önce · mahalle', font=F('segoeui.ttf', S * 9), fill=(128, 137, 128, 255))
        body = data.get('body', 'Kapı önünde bir anahtar buldum. Sahibi mahalle duvarına yazsın.')
        yy = y + S * 66
        for line in wrap(d, body, F('segoeui.ttf', S * 11), pw - S * 64):
            d.text((S * 28, yy), line, font=F('segoeui.ttf', S * 11), fill=(48, 61, 52, 255)); yy += S * 15
        # anahtar görseli
        rounded(d, [S * 28, y + S * 164, pw - S * 28, y + S * 212], int(S * 9), fill=(241, 235, 223, 255))
        d.ellipse([S * 42, y + S * 176, S * 60, y + S * 194], outline=(184, 140, 65, 255), width=S * 3)
        d.line([(S * 60, y + S * 185), (S * 105, y + S * 185)], fill=(184, 140, 65, 255), width=S * 3)
        d.text((S * 114, y + S * 176), 'Anahtar bulundu 🔑', font=F('segoeuib.ttf', S * 10), fill=(139, 97, 47, 255))
        d.text((S * 28, y + S * 232), '♥  12     💬  3', font=F('segoeui.ttf', S * 9), fill=(123, 128, 119, 255))
    elif kind in ('notif', 'alert', 'muhtar', 'police'):
        rounded(d, [S * 15, y, pw - S * 15, y + S * 246], int(S * 15), fill=(255, 253, 247, 255), outline=(227, 218, 202, 255), width=1)
        d.ellipse([S * 28, y + S * 16, S * 66, y + S * 54], fill=(30, 105, 76, 255))
        layer.alpha_composite(LOGO.resize((S * 26, S * 26), Image.Resampling.LANCZOS), (S * 34, y + S * 22))
        d.text((S * 78, y + S * 18), 'MAHALLEMİZ', font=F('segoeuib.ttf', S * 9), fill=(118, 123, 116, 255))
        d.text((pw - S * 60, y + S * 19), 'şimdi', font=F('segoeui.ttf', S * 8), fill=(151, 151, 139, 255))
        title = data.get('title', 'Yeni bir bildirim')
        d.text((S * 28, y + S * 60), title, font=F('segoeuib.ttf', S * 13), fill=(25, 52, 41, 255))
        yy = y + S * 83
        for line in wrap(d, data.get('body', ''), F('segoeui.ttf', S * 10.5), pw - S * 56):
            d.text((S * 28, yy), line, font=F('segoeui.ttf', S * 10.5), fill=(66, 77, 68, 255)); yy += S * 15
        rounded(d, [S * 28, y + S * 158, pw - S * 28, y + S * 192], int(S * 9), fill=(232, 243, 235, 255))
        d.text((S * 42, y + S * 166), data.get('cta', 'Mahalleye git'), font=F('segoeuib.ttf', S * 10), fill=(24, 89, 65, 255))
        d.text((S * 28, y + S * 207), data.get('meta', 'Mahallemiz · güvenli bildirim'), font=F('segoeui.ttf', S * 8.5), fill=(139, 143, 132, 255))
    # alt bar
    d.rounded_rectangle([pw * .35, ph - S * 17, pw * .65, ph - S * 9], radius=S * 5, fill=(21, 30, 26, 255))
    return layer.resize((int(w), int(h)), Image.Resampling.LANCZOS)

def draw_phone(img, x, y, w, h, kind='notif', data=None, angle=0, alpha=1, glow_color=(102, 208, 160)):
    data = data or {}
    layer = _phone_screen(w, h, kind, data)
    if angle:
        layer = layer.rotate(angle, expand=True, resample=Image.Resampling.BICUBIC)
    if alpha < 1:
        a = layer.getchannel('A').point(lambda v: int(v * alpha))
        layer.putalpha(a)
    # ekran ışığı
    if alpha > .05:
        gx = x - w * .6; gy = y - h * .4
        img.alpha_composite(glow_layer((W, H), [gx, gy, gx + w * 2.2, gy + h * 1.4], (*glow_color, int(40 * alpha)), 70))
    img.alpha_composite(layer, (int(x - (layer.width - w) / 2), int(y - (layer.height - h) / 2)))

def draw_band(img, t, text, sub, accent=(28, 82, 63), icon='!'):
    # ekranın altına yakın resmî uyarı bandı
    y = H - BAR - 190
    slide = ease(clamp(t / .7))
    yy = y + (1 - slide) * 52
    d = ImageDraw.Draw(img)
    overlay = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    od = ImageDraw.Draw(overlay)
    od.rounded_rectangle([120, yy, W - 120, yy + 76], radius=18, fill=(*accent, 245))
    od.rounded_rectangle([120, yy, 166, yy + 76], radius=18, fill=(247, 243, 236, 255))
    img.alpha_composite(overlay)
    d = ImageDraw.Draw(img)
    d.text((143, yy + 22), icon, font=F('segoeuib.ttf', 18), fill=(*accent, 255), anchor='ma')
    d.text((190, yy + 13), text.upper(), font=F('segoeuib.ttf', 11), fill=(181, 221, 194, 255))
    d.text((190, yy + 31), sub, font=F('segoeuib.ttf', 17), fill=(255, 255, 255, 255))
    d.text((W - 156, yy + 27), 'MAHALLEMİZ', font=F('segoeuib.ttf', 9), fill=(180, 217, 190, 190), anchor='ra')

def creamish(c): return (247, 243, 236)

def draw_caption(img, t, dur, text):
    if not text: return
    a = ease(clamp((t - dur * .34) / .8)) * ease(clamp((dur - .9 - t) / .8))
    if a <= .01: return
    d = ImageDraw.Draw(img)
    layer = Image.new('RGBA', (W, H), (0, 0, 0, 0)); ld = ImageDraw.Draw(layer)
    f = F('segoeuib.ttf', 19)
    tw = d.textlength(text, font=f)
    bx = W / 2 - tw / 2 - 22; by = H - BAR - 58
    ld.rounded_rectangle([bx, by, bx + tw + 44, by + 38], radius=19, fill=(7, 18, 14, int(170 * a)))
    ld.text((W / 2, by + 9), text, font=f, fill=(247, 243, 236, int(240 * a)), anchor='ma')
    img.alpha_composite(layer)

def draw_watermark(img, chapter, t):
    d = ImageDraw.Draw(img)
    # marka işareti
    logo = LOGO.resize((27, 27), Image.Resampling.LANCZOS)
    img.alpha_composite(logo, (88, 82))
    d.text((123, 85), 'Mahallemiz', font=F('segoeuib.ttf', 13), fill=(243, 238, 225, 230))
    # bölüm
    d.text((W - 96, 88), chapter, font=F('segoeui.ttf', 10), fill=(224, 226, 214, 155), anchor='ra')
    d.line([(W - 96, 110), (W - 96 - 56, 110)], fill=(206, 174, 109, 150), width=1)
    d.text((88, H - BAR - 31), 'MAHALLEMİZ  ·  MAHALLE, YENİDEN KOMŞULUK', font=F('segoeui.ttf', 8.5), fill=(224, 226, 214, 130))
# ---------------------------------------------------------------- ek karakterler / props
def draw_seated(img, cam, x, y, h, pal, pose='bored', phase=0.0):
    d = ImageDraw.Draw(img)
    sx, sy = map_pt(cam, x, y)
    sc = map_scale(cam); hh = h * sc
    w = hh * .38
    head_r = hh * .10
    skin = pal.get('skin', SKIN); coat = pal.get('coat', (57, 67, 74)); pants = pal.get('pants', (30, 38, 39))
    # kanepe gölgesi
    d.ellipse([sx - w * 1.15, sy - hh * .045, sx + w * 1.15, sy + hh * .035], fill=(0, 0, 0, 58))
    # bacaklar kanepede
    hip = (sx + w * .04, sy - hh * .14)
    limb(d, [hip, (sx + w * .32, sy - hh * .04), (sx + w * .58, sy - hh * .12)], hh * .085, pants)
    limb(d, [hip, (sx + w * .26, sy + hh * .03), (sx + w * .52, sy - hh * .05)], hh * .085, pants)
    # gövde
    body_y = sy - hh * .58
    d.rounded_rectangle([sx - w * .26, body_y, sx + w * .30, hip[1] + hh * .04], radius=max(2, int(hh * .05)), fill=coat)
    # kollar
    if pose == 'phone':
        limb(d, [(sx - w * .22, body_y + hh * .11), (sx - w * .35, body_y + hh * .28), (sx - w * .22, body_y + hh * .44)], hh * .065, coat)
        limb(d, [(sx + w * .26, body_y + hh * .11), (sx + w * .50, body_y + hh * .18), (sx + w * .12, body_y + hh * .42)], hh * .065, coat)
        d.rounded_rectangle([sx - w * .10, body_y + hh * .32, sx + w * .12, body_y + hh * .54], radius=max(1, int(hh * .012)), fill=(12, 23, 20))
    else:
        limb(d, [(sx - w * .22, body_y + hh * .11), (sx - w * .40, body_y + hh * .35), (sx - w * .35, hip[1] - hh * .04)], hh * .065, coat)
        limb(d, [(sx + w * .26, body_y + hh * .11), (sx + w * .43, body_y + hh * .34), (sx + w * .38, hip[1] - hh * .04)], hh * .065, coat)
    # baş
    head = (sx - w * .02, body_y - head_r * 1.25)
    d.rectangle([head[0] - head_r * .22, head[1] + head_r * .70, head[0] + head_r * .22, body_y + hh * .04], fill=skin)
    d.ellipse([head[0] - head_r, head[1] - head_r, head[0] + head_r, head[1] + head_r], fill=skin)
    d.chord([head[0] - head_r * 1.05, head[1] - head_r * 1.10, head[0] + head_r * 1.05, head[1] + head_r * .25], 180, 360, fill=pal.get('hair', (39, 33, 29)))
    # yüz
    d.ellipse([head[0] - head_r * .35, head[1] - head_r * .02, head[0] - head_r * .23, head[1] + head_r * .10], fill=(30, 29, 25))
    d.ellipse([head[0] + head_r * .23, head[1] - head_r * .02, head[0] + head_r * .35, head[1] + head_r * .10], fill=(30, 29, 25))
    d.arc([head[0] - head_r * .22, head[1] + head_r * .20, head[0] + head_r * .22, head[1] + head_r * .47], 10, 170, fill=(98, 55, 43), width=max(1, int(head_r * .08)))
    if pal.get('glasses'):
        d.rectangle([head[0] - head_r * .70, head[1] - head_r * .18, head[0] - head_r * .10, head[1] + head_r * .16], outline=(48, 45, 37), width=max(1, int(head_r * .04)))
        d.rectangle([head[0] + head_r * .10, head[1] - head_r * .18, head[0] + head_r * .70, head[1] + head_r * .16], outline=(48, 45, 37), width=max(1, int(head_r * .04)))
    if pal.get('scarf'):
        d.ellipse([head[0] - head_r * 1.12, head[1] - head_r * 1.05, head[0] + head_r * 1.12, head[1] + head_r * .45], fill=pal.get('accent', (200, 168, 99)))
    return

def draw_guitar(img, sx, sy, s):
    d = ImageDraw.Draw(img)
    d.ellipse([sx - 55 * s, sy - 80 * s, sx + 55 * s, sy + 40 * s], fill=(150, 87, 48))
    d.ellipse([sx - 35 * s, sy - 45 * s, sx + 35 * s, sy + 35 * s], fill=(81, 46, 29))
    d.ellipse([sx - 24 * s, sy - 38 * s, sx + 24 * s, sy + 24 * s], fill=(44, 30, 23))
    d.rectangle([sx - 5 * s, sy - 160 * s, sx + 5 * s, sy - 60 * s], fill=(119, 73, 45))
    d.rectangle([sx - 14 * s, sy - 190 * s, sx + 14 * s, sy - 158 * s], fill=(62, 44, 32))
    for i in range(3):
        d.line([(sx - 3 * s, sy - 155 * s + i * 3 * s), (sx + 3 * s, sy - 155 * s + i * 3 * s)], fill=(213, 195, 155), width=max(1, int(s)))

def draw_house_window_glow(img, x, y, w, h, t):
    d = ImageDraw.Draw(img)
    d.rectangle([x, y, x + w, y + h], fill=(255, 209, 128, 45))
    for i in range(3):
        px = x + 24 + i * (w - 48) / 2
        py = y + h - 30 - (i % 2) * 12
        d.ellipse([px - 6, py - 6, px + 6, py + 6], fill=(255, 226, 159, 170))

def draw_notification_dots(img, x, y, t, color=(225, 189, 111)):
    d = ImageDraw.Draw(img)
    for i in range(3):
        ph = (t * .6 + i * .3) % 1
        d.ellipse([x + i * 26 - ph * 8, y - ph * 26, x + i * 26 + 8 - ph * 8, y + 8 - ph * 26], fill=(*color, int(180 * (1 - ph))))
# ---------------------------------------------------------------- sahneler
META = json.load(open(os.path.join(AUDIO, 'meta.json'), encoding='utf-8'))
VOICE = {m['id']: float(m['duration']) for m in META}
PAD = {'01': 1.75, '02': 1.55, '03': 1.55, '04': 1.55, '05': 1.55, '06': 1.75, 'outro': 1.35}
DUR = {k: math.ceil((VOICE[k] + PAD[k]) * FPS) / FPS for k in VOICE}

_BG = {}
def BG(name):
    if name not in _BG:
        _BG[name] = {'1': bg_scene1, '2': bg_scene2, '3p': bg_scene3_park, '3r': bg_scene3_room,
                     '4': bg_scene4, '5': bg_scene5, '6': bg_scene6, 'outro': bg_outro}[name]()
    return _BG[name]

def _finish(f, t, dur, chapter, caption, watermark=True, fade_in=.55, fade_out=.55):
    f = post_frame(f, int(t * FPS)).convert('RGBA')
    if watermark:
        draw_watermark(f, chapter, t)
    if caption:
        draw_caption(f, t, dur, caption)
    a = min(1.0, clamp(t / fade_in), clamp((dur - t) / fade_out))
    if a < .999:
        black = Image.new('RGB', (W, H), (0, 0, 0))
        f = Image.blend(black, f.convert('RGB'), a)
    return f.convert('RGB')

def _screen_xy(cam, x, y): return map_pt(cam, x, y)

# -- 01 · kayıp anahtar
def scene1(t, dur):
    cam = camera(t, dur, 1030, 715, 1.22, 1.31, pan=(-5, 0))
    f = bg_for_camera(BG('1'), cam).convert('RGBA')
    d = ImageDraw.Draw(f)
    # kapı önündeki anahtar
    if t < 10.5:
        draw_key(f, cam, 1028, 1002, 38, t, 1.0)
    # gelen komşu
    wx = 1860
    if t < 3.6:
        wx = 1860
    elif t < 6.3:
        wx = lerp(1860, 1330, ease((t - 3.6) / 2.7))
    elif t < 9.2:
        wx = lerp(1330, 1060, ease((t - 6.3) / 2.9))
    elif t < 12.2:
        wx = lerp(1060, 1320, ease((t - 9.2) / 3.0))
    else:
        wx = lerp(1320, 910, ease((t - 12.2) / 3.2))
    woman_pose = 'bend' if 6.3 <= t < 9.2 else ('phone' if 9.2 <= t < 12.2 else ('smile' if t >= 15.0 else 'stand'))
    woman_pal = {'coat': (47, 103, 84), 'pants': (31, 43, 42), 'skin': (196, 143, 107), 'hair': (47, 34, 27),
                 'scarf': True, 'accent': (201, 165, 95), 'bag': (119, 78, 47), 'long_hair': True}
    if t >= 3.6:
        draw_person(f, cam, wx, 1008, 585, woman_pal, woman_pose, t)
    # kaybeden sakin
    man_pose = 'search' if t < 15 else ('smile' if t > 17 else 'phone')
    man_pal = {'coat': (179, 119, 62), 'pants': (38, 49, 47), 'skin': SKIN, 'hair': (42, 33, 26),
               'accent': (225, 191, 129), 'bag': None}
    # adamın telefonu cebinde; bildirim gelince eline alır
    draw_person(f, cam, 815, 1008, 615, man_pal, man_pose if t >= 15 else 'search', t)
    if t >= 15:
        smx, smy = map_pt(cam, 815, 1008)
        s = map_scale(cam)
        draw_phone(f, smx + 38 * s, smy - 300 * s, 112 * s, 224 * s, 'notif',
                   {'title': 'Anahtarın bulundu 🔑', 'body': 'Komşun Ayşe, kapı önünde bulduğu anahtarı mahalle duvarında paylaştı.', 'cta': 'Mahalle duvarına git'},
                   angle=-8, alpha=clamp((t - 15) / .7), glow_color=(255, 215, 135))
    # komşunun paylaşımı
    if 9.0 < t < 15.8:
        a = min(clamp((t - 9) / .65), clamp((15.8 - t) / .55))
        draw_phone(f, 1520, 190, 252, 505, 'post',
                   {'name': 'Ayşe K.', 'body': 'Kapı önünde bir anahtar buldum. Sahibi mahalle duvarına yazsın. 🔑'},
                   angle=-4, alpha=a, glow_color=(193, 237, 209))
    if t > 15.0 and t < 18.2:
        # anahtar sahibine döndü
        draw_key(f, cam, 900, 820, 25, t, clamp((t - 15) / .7))
    # sıcak ışık
    f.alpha_composite(glow_layer((W, H), [470, 300, 1300, 1000], (255, 196, 119, 30), 130))
    return _finish(f, t, dur, '01 / KAYIP ANAHTAR', 'Bir anahtar, bir bildirim, bir gülümseme.')

# -- 02 · sıcak simit
def scene2(t, dur):
    cam = camera(t, dur, 1120, 715, 1.12, 1.20, pan=(4, -1))
    f = bg_for_camera(BG('2'), cam).convert('RGBA')
    # fırıncı
    baker_pal = {'coat': (225, 211, 189), 'pants': (44, 45, 40), 'skin': (197, 142, 101), 'hair': (44, 31, 23),
                 'apron': (234, 223, 204), 'hat': (246, 239, 224), 'moustache': True}
    draw_person(f, cam, 1015, 1040, 640, baker_pal, 'carry', t)
    # tezgah önü
    _, sy = map_pt(cam, 0, 885); sy = int(sy)
    d = ImageDraw.Draw(f)
    d.rectangle([0, sy, W, H], fill=(86, 53, 34))
    d.line([(0, sy + 3), (W, sy + 3)], fill=(158, 103, 60), width=4)
    # simit tepsisi
    draw_simit_tray(f, cam, 1180, 905, 1.55, t)
    # sıcak duman
    tmx, tmy = map_pt(cam, 1210, 850); ts = map_scale(cam)
    draw_steam(f, tmx - 150 * ts, tmy - 55 * ts, t, .8)
    draw_steam(f, tmx + 70 * ts, tmy - 25 * ts, t + 1.3, .7)
    # fırıncının paylaşımı
    if t > 4.2:
        a = min(clamp((t - 4.2) / .7), clamp((dur - 1.2 - t) / .6))
        draw_phone(f, 1500, 185, 245, 495, 'post',
                   {'name': 'Mahalle Fırını', 'body': 'Simitler fırından yeni çıktı. Sıcak sıcak! 🥯'},
                   angle=4, alpha=a, glow_color=(255, 211, 133))
    if t > 7.0:
        a = clamp((t - 7.0) / .7)
        draw_phone(f, 290, 195, 238, 476, 'notif',
                   {'title': 'Mahalle Fırını 🥯', 'body': 'Taze simitler fırından yeni çıktı. Mahalle duvarında seni bekliyor.', 'cta': 'Mahalle duvarına git'},
                   angle=-5, alpha=a, glow_color=(255, 205, 128))
    draw_notification_dots(f, 700, 370, t)
    return _finish(f, t, dur, '02 / SICAK SİMİT', 'Sıcak simit, mahalleye haber.')

# -- 03 · mahalle buluşması
def scene3(t, dur):
    if t < 6.0:
        cam = camera(t, dur, 1090, 700, 1.10, 1.16, pan=(-6, 0))
        f = bg_for_camera(BG('3p'), cam).convert('RGBA')
        # müzisyen + dans eden komşular
        musician = {'coat': (64, 88, 74), 'pants': (37, 43, 36), 'skin': (189, 134, 99), 'hair': (39, 31, 25)}
        draw_person(f, cam, 530, 970, 390, musician, 'stand', t, silhouette=True)
        gx, gy = map_pt(cam, 530, 890); draw_guitar(f, gx + 38 * map_scale(cam), gy, map_scale(cam))
        col = [(59, 82, 69), (84, 67, 55), (70, 77, 58), (96, 71, 54), (51, 71, 68)]
        for i, (px, ph, pose) in enumerate([(930, 380, 'smile'), (1090, 405, 'stand'), (1270, 365, 'smile'), (1450, 395, 'stand'), (1640, 375, 'smile')]):
            draw_person(f, cam, px, 985, ph, {'coat': col[i % len(col)], 'pants': (31, 40, 37), 'skin': SKIN, 'hair': HAIR}, pose, t + i, silhouette=True)
        draw_notification_dots(f, 1500, 420, t)
        # metin/atmosfer
        return _finish(f, t, dur, '03 / MAHALLE BULUŞMASI', 'Bir bildirim, akşamı değiştirir.')
    if t < 13.7:
        cam = camera(t, dur, 1250, 690, 1.15, 1.22, pan=(5, -1))
        f = bg_for_camera(BG('3r'), cam).convert('RGBA')
        resident = {'coat': (66, 72, 83), 'pants': (34, 37, 41), 'skin': (203, 147, 110), 'hair': (43, 33, 27), 'glasses': True}
        draw_seated(f, cam, 1270, 1010, 500, resident, 'bored' if t < 9 else 'phone', t)
        if not (8.2 < t < 14):
            # telefon henüz yok, ekran sadece TV ışığı
            pass
        if t > 8.2:
            a = clamp((t - 8.2) / .65)
            draw_phone(f, 1500, 170, 238, 470, 'notif',
                       {'title': 'Mahalle etkinliği 🎶', 'body': 'Parkta mahalle buluşması başladı. Müzik ve komşuluk seni bekliyor.', 'cta': 'Etkinliğe git'},
                       angle=5, alpha=a, glow_color=(255, 211, 142))
        return _finish(f, t, dur, '03 / MAHALLE BULUŞMASI', 'Bir bildirim, akşamı değiştirir.')
    # parka dönüş: evde kalmayan komşu
    cam = camera(t, dur, 1120, 700, 1.08, 1.04, pan=(-3, 0))
    f = bg_for_camera(BG('3p'), cam).convert('RGBA')
    musician = {'coat': (64, 88, 74), 'pants': (37, 43, 36), 'skin': (189, 134, 99), 'hair': (39, 31, 25)}
    draw_person(f, cam, 530, 970, 390, musician, 'stand', t, silhouette=True)
    gx, gy = map_pt(cam, 530, 890); draw_guitar(f, gx + 38 * map_scale(cam), gy, map_scale(cam))
    col = [(59, 82, 69), (84, 67, 55), (70, 77, 58), (96, 71, 54), (51, 71, 68), (67, 78, 72)]
    for i, (px, ph, pose) in enumerate([(930, 380, 'smile'), (1090, 405, 'stand'), (1270, 365, 'smile'), (1450, 395, 'stand'), (1640, 375, 'smile'), (1130, 395, 'smile')]):
        draw_person(f, cam, px, 985, ph, {'coat': col[i % len(col)], 'pants': (31, 40, 37), 'skin': SKIN, 'hair': HAIR}, pose, t + i, silhouette=True)
    return _finish(f, t, dur, '03 / MAHALLE BULUŞMASI', 'Bir bildirim, akşamı değiştirir.')

# -- 04 · resmî uyarı
def scene4(t, dur):
    cam = camera(t, dur, 1100, 700, 1.08, 1.14, pan=(0, -1))
    f = bg_for_camera(BG('4'), cam).convert('RGBA')
    # bina önünde birkaç sakin
    for i, (x, h) in enumerate([(360, 380), (430, 350), (1840, 370)]):
        draw_person(f, cam, x, 1040, h, {'coat': (54, 68, 58), 'pants': (30, 38, 35), 'skin': SKIN, 'hair': HAIR}, 'stand', t + i, silhouette=True)
    if t > 2.8:
        draw_notification_dots(f, 760, 690, t)
    if t > 3.4:
        draw_band(f, t - 3.4, 'Belediye duyurusu', 'Yarın 09.00–13.00 arası planlı su kesintisi', accent=(27, 78, 92), icon='!')
    if t > 5.0:
        a = clamp((t - 5.0) / .7) * clamp((dur - .9 - t) / .5)
        draw_phone(f, 1510, 180, 238, 480, 'alert',
                   {'title': 'Belediye duyurusu', 'body': 'Yarın 09.00–13.00 arası planlı su kesintisi yapılacaktır. Hazırlıklı olalım.', 'cta': 'Duyuruyu aç', 'meta': 'Mahalle Belediyesi · resmî hesap'},
                   angle=4, alpha=a, glow_color=(122, 193, 214))
    return _finish(f, t, dur, '04 / RESMÎ UYARI', 'Resmî bilgi, aynı anda herkese.')

# -- 05 · muhtardan haber
def scene5(t, dur):
    cam = camera(t, dur, 1030, 700, 1.1, 1.18, pan=(-4, 0))
    f = bg_for_camera(BG('5'), cam).convert('RGBA')
    muhtar = {'coat': (64, 73, 68), 'pants': (40, 43, 38), 'skin': (188, 133, 96), 'hair': (60, 49, 42),
              'hat': (53, 43, 35), 'moustache': True, 'beard': True, 'glasses': True}
    draw_person(f, cam, 1000, 930, 600, muhtar, 'mic', t)
    # masa önü
    _, sy = map_pt(cam, 0, 900); sy = int(sy)
    d = ImageDraw.Draw(f)
    d.rectangle([0, sy, W, H], fill=(88, 59, 39))
    d.line([(0, sy + 3), (W, sy + 3)], fill=(154, 104, 67), width=4)
    # mikrofon
    mx, my = map_pt(cam, 1000, 840); ms = map_scale(cam)
    d.line([(mx + 40 * ms, my - 70 * ms), (mx + 25 * ms, my + 10 * ms)], fill=(31, 32, 27), width=max(2, int(4 * ms)))
    d.ellipse([mx + 5 * ms, my - 100 * ms, mx + 45 * ms, my - 62 * ms], fill=(42, 42, 37))
    # masa üstü: çay, evrak, isimlik
    d.line([(0, sy + 120), (W, sy + 120)], fill=(77, 51, 33, 120), width=1)
    d.line([(0, sy + 190), (W, sy + 190)], fill=(77, 51, 33, 90), width=1)
    paper_x, paper_y = map_pt(cam, 740, 870)
    d.rounded_rectangle([paper_x, paper_y, paper_x + 160 * ms, paper_y + 62 * ms], radius=max(2, int(5 * ms)), fill=(225, 214, 190))
    d.line([(paper_x + 18 * ms, paper_y + 18 * ms), (paper_x + 140 * ms, paper_y + 18 * ms)], fill=(132, 119, 94), width=max(1, int(ms)))
    d.line([(paper_x + 18 * ms, paper_y + 35 * ms), (paper_x + 112 * ms, paper_y + 35 * ms)], fill=(132, 119, 94), width=max(1, int(ms)))
    # çay bardakları
    for tx in (1190, 1260):
        txp, typ = map_pt(cam, tx, 860)
        d.polygon([(txp - 13 * ms, typ), (txp + 13 * ms, typ), (txp + 9 * ms, typ + 30 * ms), (txp - 9 * ms, typ + 30 * ms)], fill=(225, 226, 207))
        d.ellipse([txp - 17 * ms, typ + 26 * ms, txp + 17 * ms, typ + 36 * ms], fill=(168, 131, 76))
    # isimlik
    nx, ny = map_pt(cam, 880, 885)
    d.rounded_rectangle([nx - 52 * ms, ny, nx + 52 * ms, ny + 25 * ms], radius=max(1, int(3 * ms)), fill=(42, 42, 35))
    d.text((nx, ny + 5 * ms), 'MUHTAR', font=F('segoeuib.ttf', max(6, int(9 * ms))), fill=(218, 207, 169), anchor='ma')
    if t > 2.3:
        draw_notification_dots(f, 760, 540, t)
    if t > 3.0:
        a = clamp((t - 3.0) / .65) * clamp((dur - .8 - t) / .45)
        draw_phone(f, 1510, 175, 238, 480, 'muhtar',
                   {'title': 'Muhtar duyurusu', 'body': 'Bu akşam 20.00’de kahvehanede mahalle toplantısı var. Tüm komşular davetli.', 'cta': 'Duyuruyu aç'},
                   angle=-4, alpha=a, glow_color=(240, 205, 145))
    return _finish(f, t, dur, '05 / MUHTARDAN HABER', 'Muhtarın sesi, mahallenin sesi.')

# -- 06 · gece sesleri
def scene6(t, dur):
    cam = camera(t, dur, 1120, 700, 1.12, 1.20, pan=(-8, 0))
    f = bg_for_camera(BG('6'), cam).convert('RGBA')
    # polis aracı
    draw_police_car(f, cam, 900, 1060, t)
    # pencere içi sıcak oda / pencere çerçevesi
    wx, wy = map_pt(cam, 1540, 230); wx2, wy2 = map_pt(cam, 2080, 700)
    d = ImageDraw.Draw(f)
    d.rectangle([wx, wy, wx2, wy2], fill=(61, 45, 34, 255))
    d.rectangle([wx, (wy + wy2) / 2, wx2, (wy + wy2) / 2 + 9], fill=(74, 61, 44, 255))
    d.rectangle([(wx + wx2) / 2, wy, (wx + wx2) / 2 + 9, wy2], fill=(74, 61, 44, 255))
    d.rectangle([wx, wy, wx + 34, wy2], fill=(48, 35, 28, 255))
    d.rectangle([wx2 - 34, wy, wx2, wy2], fill=(48, 35, 28, 255))
    d.rectangle([wx - 6, wy - 6, wx2 + 6, wy + 6], fill=(33, 28, 23, 255))
    d.rectangle([wx - 6, wy2 - 6, wx2 + 6, wy2 + 6], fill=(33, 28, 23, 255))
    f.alpha_composite(glow_layer((W, H), [wx, wy, wx2, wy2], (255, 188, 106, 35), 80))
    # penceredeki sakin
    resident = {'coat': (39, 55, 58), 'pants': (25, 33, 35), 'skin': (190, 137, 103), 'hair': (42, 33, 27), 'long_hair': True}
    if t < 9.2:
        pose = 'stand'
    elif t < 13.0:
        pose = 'phone'
    else:
        pose = 'holdcup'
    draw_person(f, cam, 1810, 700, 395, resident, pose, t)
    # pencere içinden telefon ışığı
    if t > 9.2:
        a = clamp((t - 9.2) / .7) * clamp((dur - .8 - t) / .5)
        draw_phone(f, 292, 178, 222, 450, 'notif',
                   {'title': 'Mahallemiz açıklıyor', 'body': 'Polis ekipleri mahallede rutin güvenlik denetimi yapıyor. Endişeye gerek yok.', 'cta': 'Detayı gör'},
                   angle=5, alpha=a, glow_color=(255, 226, 164))
    # sıcak çay ışığı
    if t > 13.0:
        cx, cy = map_pt(cam, 1790, 700); cs = map_scale(cam)
        f.alpha_composite(glow_layer((W, H), [cx - 65 * cs, cy - 45 * cs, cx + 75 * cs, cy + 65 * cs], (255, 197, 127, 34), 25))
    # ekran ışığı / polis ışığı vurgusu
    f.alpha_composite(glow_layer((W, H), [560, 560, 1500, 1100], (51, 97, 145, 26), 120))
    return _finish(f, t, dur, '06 / GECE SESLERİ', 'Bilmek, rahatlatır.')

# -- kapanış
def scene_outro(t, dur):
    cam = camera(t, dur, 1100, 670, 1.01, 1.035, pan=(0, 0))
    f = bg_for_camera(BG('outro'), cam).convert('RGBA')
    d = ImageDraw.Draw(f)
    intro = ease(clamp(t / 1.0)) * ease(clamp((dur - t) / 1.2))
    logo_scale = 210 + 6 * ease(clamp(t / 2.0))
    logo = LOGO.resize((int(logo_scale), int(logo_scale)), Image.Resampling.LANCZOS)
    lx, ly = W / 2 - logo_scale / 2, 155 - (1 - intro) * 14
    f.alpha_composite(logo, (int(lx), int(ly)))
    # marka ve başlık
    d.text((W / 2, 402), 'Mahallemiz', font=F('segoeuib.ttf', 72), fill=(247, 243, 236, int(255 * intro)), anchor='ma')
    d.text((W / 2, 505), 'MAHALLE, YENİDEN KOMŞULUK.', font=F('georgiab.ttf', 34), fill=(231, 202, 145, int(255 * intro)), anchor='ma')
    d.text((W / 2, 560), 'Komşunu bul, mahalle gündemini takip et.', font=F('segoeui.ttf', 23), fill=(211, 227, 216, int(255 * intro)), anchor='ma')
    # URL bandı
    a2 = ease(clamp((t - .8) / .8)) * ease(clamp((dur - t) / 1.2))
    rounded(d, [W / 2 - 212, 635, W / 2 + 212, 695], 30, fill=(247, 243, 236, int(245 * a2)))
    d.text((W / 2, 651), 'mahallemiz.net', font=F('segoeuib.ttf', 27), fill=(21, 54, 41, int(255 * a2)), anchor='ma')
    # sosyal satır
    socials = ['X  @mahallemiznet', 'Instagram  @mahallemiz_net', 'TikTok  @mahallemiz.net', 'YouTube  @mahallemiznet']
    a3 = ease(clamp((t - 1.6) / .8)) * ease(clamp((dur - t) / 1.2))
    labels = socials
    widths = [d.textlength(x, font=F('segoeui.ttf', 12)) + 28 for x in labels]
    total_w = sum(widths) + 12 * (len(labels) - 1)
    xs = W / 2 - total_w / 2
    for i, label in enumerate(labels):
        tw = widths[i]
        rounded(d, [xs, 735, xs + tw, 771], 18, fill=(17, 45, 34, int(210 * a3)), outline=(55, 109, 83, int(180 * a3)), width=1)
        d.text((xs + 14, 745), label, font=F('segoeui.ttf', 12), fill=(226, 232, 219, int(230 * a3)))
        xs += tw + 12
    d.text((W / 2, 822), 'ÜCRETSİZ  ·  REKLAMSIZ  ·  MAHALLE ODAKLI', font=F('segoeuib.ttf', 11), fill=(160, 193, 171, int(210 * a3)), anchor='ma')
    # ince altın çizgi
    d.line([(W / 2 - 170, 860), (W / 2 + 170, 860)], fill=(194, 163, 103, int(160 * a3)), width=1)
    return _finish(f, t, dur, '', None, watermark=False, fade_in=1.0, fade_out=1.3)

# ---------------------------------------------------------------- render / ses
SCENES = [
    ('01', scene1, DUR['01'], 'Bir anahtar, bir bildirim, bir gülümseme.'),
    ('02', scene2, DUR['02'], 'Sıcak simit, mahalleye haber.'),
    ('03', scene3, DUR['03'], 'Bir bildirim, akşamı değiştirir.'),
    ('04', scene4, DUR['04'], 'Resmî bilgi, aynı anda herkese.'),
    ('05', scene5, DUR['05'], 'Muhtarın sesi, mahallenin sesi.'),
    ('06', scene6, DUR['06'], 'Bilmek, rahatlatır.'),
    ('outro', scene_outro, DUR['outro'], ''),
]

def render_scene(sid, fn, dur, out):
    frames = int(round(dur * FPS))
    cmd = [FFMPEG, '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS),
           '-i', '-', '-an', '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-pix_fmt', 'yuv420p',
           '-movflags', '+faststart', out]
    proc = subprocess.Popen(cmd, stdin=subprocess.PIPE, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    last = None
    for i in range(frames):
        t = i / FPS
        frame = fn(t, dur)
        if frame.size != (W, H):
            frame = frame.resize((W, H), Image.Resampling.BICUBIC)
        try:
            proc.stdin.write(frame.convert('RGB').tobytes())
        except BrokenPipeError:
            break
        last = frame
    try:
        proc.stdin.close()
    except Exception:
        pass
    rc = proc.wait()
    if rc != 0:
        raise RuntimeError('ffmpeg scene failed ' + sid)
    print('scene', sid, frames, 'frames', round(dur, 2), 's', flush=True)

def stills_mode():
    times = [0.18, 0.42, 0.68, 0.88]
    for sid, fn, dur, cap in SCENES:
        for j, u in enumerate(times, 1):
            t = dur * u
            f = fn(t, dur)
            f.save(os.path.join(STILLS, f'{sid}-{j}.jpg'), quality=92)
        print('stills', sid, flush=True)

def decode_mp3(path):
    raw = subprocess.check_output([FFMPEG, '-v', 'error', '-i', path, '-f', 'f32le', '-ac', '1', '-ar', '44100', '-'])
    return np.frombuffer(raw, dtype=np.float32).copy()

def make_audio():
    SR = 44100
    starts, cur = {}, 0.0
    for sid, fn, dur, cap in SCENES:
        starts[sid] = cur
        cur += dur
    total = cur
    n = int(round(total * SR)) + SR
    voice = np.zeros(n, dtype=np.float32)
    for sid, fn, dur, cap in SCENES:
        p = os.path.join(AUDIO, sid + '.mp3')
        if not os.path.exists(p): continue
        a = decode_mp3(p)
        st = int(round((starts[sid] + .35) * SR))
        en = min(n, st + len(a))
        if en > st:
            seg = a[:en - st].copy()
            # çok kısa fade
            fl = min(300, len(seg))
            if fl:
                seg[:fl] *= np.linspace(0, 1, fl) ** .7
                seg[-fl:] *= np.linspace(1, 0, fl) ** .7
            voice[st:en] += seg
    # müzik: sıcak pad + seyrek piyano
    x = np.arange(n) / SR
    music = np.zeros(n, dtype=np.float32)
    chords = [
        [130.81, 196.00, 261.63, 329.63],  # Cmaj7-ish
        [110.00, 164.81, 220.00, 261.63],  # Am7
        [87.31, 130.81, 174.61, 220.00],   # Fmaj7
        [98.00, 146.83, 196.00, 246.94],   # G
    ]
    chord_len = 4.0
    k = int(math.ceil(total / chord_len)) + 1
    for i in range(k):
        t0 = i * chord_len
        t1 = min(total + 1.0, t0 + chord_len)
        if t0 >= n / SR: break
        a, b = int(t0 * SR), min(n, int(t1 * SR))
        if b <= a: continue
        tt = np.arange(b - a) / SR
        env = np.minimum(1, tt / 1.2) * np.minimum(1, (chord_len - tt.clip(0, chord_len)) / .7)
        env = np.clip(env, 0, 1).astype(np.float32)
        ch = chords[i % len(chords)]
        for j, fr in enumerate(ch):
            amp = .014 if j else .022
            music[a:b] += (np.sin(2 * np.pi * fr * tt + j * .21) * .72 +
                           np.sin(2 * np.pi * (fr * 1.005) * tt + j * .5) * .28).astype(np.float32) * amp * env
        # yumuşak piyano motifi
        if i % 2 == 0:
            note = ch[(i // 2) % len(ch)] * 2
            tt2 = np.arange(min(b - a, int(2.4 * SR))) / SR
            env2 = np.exp(-tt2 * 1.9) * np.minimum(1, tt2 / .02)
            if len(tt2):
                music[a:a + len(tt2)] += np.sin(2 * np.pi * note * tt2) * .022 * env2
    # chime / bildirim sesleri
    sfx = np.zeros(n, dtype=np.float32)
    def bell(at, freq=880.0, amp=.12):
        st = int(at * SR); L = int(1.5 * SR)
        if st >= n or st + L <= 0: return
        st = max(0, st); ln = min(L, n - st)
        tt = np.arange(ln) / SR
        tone = (np.sin(2 * np.pi * freq * tt) * .62 +
                np.sin(2 * np.pi * freq * 2.01 * tt) * .26 +
                np.sin(2 * np.pi * freq * 3.02 * tt) * .12)
        sfx[st:st + ln] += (tone * np.exp(-tt * 3.7) * amp).astype(np.float32)
    def whoosh(at):
        st = int(at * SR); L = int(.55 * SR)
        if st >= n: return
        st = max(0, st); ln = min(L, n - st)
        rng = np.random.default_rng(int(at * 1000) + 41)
        tt = np.arange(ln) / SR
        env = np.sin(np.linspace(0, math.pi, ln)) ** 2
        sfx[st:st + ln] += rng.normal(0, .045, ln).astype(np.float32) * env
    local_events = {
        '01': [(9.1, 1046.5), (15.0, 880.0)],
        '02': [(4.1, 1046.5), (7.0, 880.0)],
        '03': [(8.3, 987.8)],
        '04': [(3.3, 830.6), (5.0, 987.8)],
        '05': [(2.9, 880.0), (4.4, 1174.7)],
        '06': [(9.2, 830.6)],
        'outro': [(1.2, 1046.5)],
    }
    for sid, fn, dur, cap in SCENES:
        for lt, fr in local_events.get(sid, []):
            bell(starts[sid] + lt, fr)
    for sid, fn, dur, cap in SCENES[1:]:
        whoosh(starts[sid] - .12)
    # düşük ambiyans
    music += np.sin(2 * np.pi * 55 * x) * .004
    # mix
    mix = voice * .92 + music + sfx
    # yumuşak limiter
    peak = float(np.max(np.abs(mix))) or 1.0
    if peak > .94: mix = mix / peak * .94
    # baş/son fade
    fade = int(1.3 * SR)
    if len(mix) > fade * 2:
        mix[:fade] *= np.linspace(0, 1, fade) ** .5
        mix[-fade:] *= np.linspace(1, 0, fade) ** .5
    stereo = np.stack([mix, np.roll(mix, 37)], axis=1)
    wav_path = os.path.join(ROOT, 'audio_mix.wav')
    pcm = (np.clip(stereo, -1, 1) * 32767).astype('<i2')
    with wave.open(wav_path, 'wb') as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes(pcm.tobytes())
    print('audio', wav_path, round(total, 2), 's', flush=True)
    return wav_path, total, starts

def write_srt(total, starts):
    def ts(x):
        h = int(x // 3600); m = int((x % 3600) // 60); s = x % 60
        return f'{h:02d}:{m:02d}:{int(s):02d},{int(round((s - int(s)) * 1000)):03d}'
    out = []
    idx = 1
    for m in META:
        sid = m['id']
        st = starts.get(sid, 0) + .35
        en = st + float(m['duration']) + .2
        out.append(f'{idx}\n{ts(st)} --> {ts(en)}\n{m["text"]}\n')
        idx += 1
    open(os.path.join(VIDEO_ROOT, 'mahallemiz-animasyon.srt'), 'w', encoding='utf-8').write('\n'.join(out))

def render_all():
    clips = []
    for sid, fn, dur, cap in SCENES:
        out = os.path.join(CLIPS, sid + '.mp4')
        if not os.path.exists(out):
            render_scene(sid, fn, dur, out)
        clips.append(out)
    list_path = os.path.join(CLIPS, 'list.txt')
    with open(list_path, 'w', encoding='utf-8') as f:
        for p in clips:
            f.write("file '" + os.path.abspath(p).replace('\\', '/') + "'\n")
    silent = os.path.join(ROOT, 'video_silent.mp4')
    subprocess.run([FFMPEG, '-y', '-f', 'concat', '-safe', '0', '-i', list_path, '-c', 'copy', '-movflags', '+faststart', silent], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    wav, total, starts = make_audio()
    write_srt(total, starts)
    final = os.path.join(VIDEO_ROOT, 'mahallemiz-animasyon.mp4')
    subprocess.run([FFMPEG, '-y', '-i', silent, '-i', wav, '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-af', 'volume=2.5dB',
                    '-shortest', '-movflags', '+faststart', '-metadata', 'title=Mahallemiz — Mahalle, yeniden komşuluk.',
                    '-metadata', 'artist=Mahallemiz', final], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    print('FINAL', final, os.path.getsize(final), 'bytes', round(total, 2), 's', flush=True)
    # kapak
    cover = scene1(1.2, DUR['01'])
    cover.save(os.path.join(VIDEO_ROOT, 'mahallemiz-animasyon-kapak.jpg'), quality=92)
    return final

if __name__ == '__main__':
    if '--stills' in sys.argv:
        stills_mode()
    else:
        render_all()
