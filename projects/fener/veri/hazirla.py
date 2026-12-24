#!/usr/bin/env python3
"""Fener verisi: OSM seamark ışıkları (ODbL) + Natural Earth 10m kara (kamu malı) -> veri.js

Kullanım: python3 hazirla.py KAYNAK_DIZINI ../veri.js
KAYNAK_DIZINI içinde tr.json (sorgu.overpassql yanıtı) ve ne_10m_land.geojson bulunmalı.
"""
import json, math, re, sys

KAYNAK = sys.argv[1]
CIKTI = sys.argv[2]
B = (12.0, 28.0, 58.0, 50.0)   # kırpma kutusu: harita bunun dışına kaydırılamaz
CEKIRDEK = (25.0, 35.3, 45.3, 42.7)  # Türkiye kıyıları: ince sadeleştirme
TOL = 0.0035                    # derece, ~350 m (çekirdek)
TOL_DIS = 0.03                  # çekirdek dışı, ~3 km
Q = 1000                        # 0.001 derece ızgara

# ---------- kara ----------
def kirp(ring, kenar):
    # Sutherland–Hodgman, eksene hizalı tek kenar
    eksen, deger, ic = kenar
    def iceride(p):
        return (p[eksen] >= deger) if ic else (p[eksen] <= deger)
    def kesis(a, b):
        t = (deger - a[eksen]) / (b[eksen] - a[eksen])
        return (a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1]))
    out = []
    n = len(ring)
    for i in range(n):
        a, b = ring[i - 1], ring[i]
        if iceride(b):
            if not iceride(a):
                out.append(kesis(a, b))
            out.append(b)
        elif iceride(a):
            out.append(kesis(a, b))
    return out

def dp(pts, tol):
    if len(pts) < 3:
        return pts
    keep = [False] * len(pts)
    keep[0] = keep[-1] = True
    st = [(0, len(pts) - 1)]
    while st:
        i, j = st.pop()
        ax, ay = pts[i]; bx, by = pts[j]
        dx, dy = bx - ax, by - ay
        L = math.hypot(dx, dy) or 1e-12
        best, bi = -1, -1
        for k in range(i + 1, j):
            px, py = pts[k]
            d = abs(dy * (px - ax) - dx * (py - ay)) / L
            if d > best:
                best, bi = d, k
        px, py = pts[bi] if bi >= 0 else (0, 0)
        ic = CEKIRDEK[0] - 0.3 <= px <= CEKIRDEK[2] + 0.3 and CEKIRDEK[1] - 0.3 <= py <= CEKIRDEK[3] + 0.3
        if best > (tol if ic else TOL_DIS):
            keep[bi] = True
            st += [(i, bi), (bi, j)]
    return [p for p, k in zip(pts, keep) if k]

kara = []
for f in json.load(open(f'{KAYNAK}/ne_10m_land.geojson'))['features']:
    g = f['geometry']
    polys = g['coordinates'] if g['type'] == 'MultiPolygon' else [g['coordinates']]
    for poly in polys:
        for ring in poly:  # dış ve delikler; çift-tek dolgu deliği oyar
            xs = [p[0] for p in ring]; ys = [p[1] for p in ring]
            if max(xs) < B[0] or min(xs) > B[2] or max(ys) < B[1] or min(ys) > B[3]:
                continue
            r = [tuple(p) for p in ring]
            for kenar in ((0, B[0], True), (0, B[2], False), (1, B[1], True), (1, B[3], False)):
                r = kirp(r, kenar)
                if not r:
                    break
            if len(r) < 3:
                continue
            # kapalı halkada uçlar çakışır; en uzak noktadan ikiye bölüp ayrı sadeleştir
            x0, y0 = r[0]
            m = max(range(len(r)), key=lambda k: (r[k][0] - x0) ** 2 + (r[k][1] - y0) ** 2)
            r = dp(r[:m + 1], TOL)[:-1] + dp(r[m:] + [r[0]], TOL)[:-1]
            q = []
            for x, y in r:
                p = (round(x * Q), round(y * Q))
                if not q or q[-1] != p:
                    q.append(p)
            if len(q) < 3:
                continue
            alan = sum(q[i - 1][0] * q[i][1] - q[i][0] * q[i - 1][1] for i in range(len(q))) / 2
            if abs(alan) < 4:  # ~0.000004 derece² ≈ 0.04 km² altı adacıklar
                continue
            duz = []
            for x, y in q:
                duz += [x, y]
            kara.append(duz)

# ---------- ışıklar ----------
RENK = {'white': 'W', 'red': 'R', 'green': 'G', 'yellow': 'Y', 'blue': 'Bu', 'orange': 'Or', 'violet': 'Vi'}
KARAKTER = {'Fl', 'LFl', 'Q', 'VQ', 'UQ', 'IQ', 'IVQ', 'Iso', 'Oc', 'F', 'Mo', 'Al.Fl', 'Al.Oc', 'Al.Iso', 'Al.LFl', 'Q+LFl', 'VQ+LFl', 'FFl', 'Al.WR'}

def sayi(v):
    if v is None:
        return None
    try:
        return float(str(v).replace(',', '.').split(';')[0])
    except ValueError:
        return None

def isik(t, on):
    k = t.get(on + 'character')
    if not k:
        return None
    renkler = [RENK.get(c.strip(), c.strip()) for c in (t.get(on + 'colour') or '').split(';') if c.strip()]
    d = {'k': k, 'c': renkler}
    for kisa, anah in (('g', 'group'), ('s', 'sequence')):
        if t.get(on + anah):
            d[kisa] = t[on + anah].strip()
    for kisa, anah in (('p', 'period'), ('m', 'range'), ('h', 'height'), ('a', 'sector_start'), ('b', 'sector_end')):
        v = sayi(t.get(on + anah))
        if v is not None:
            d[kisa] = round(v, 2) if v % 1 else int(v)
    return d

kayitlar = []
atlanan = []
for x in json.load(open(f'{KAYNAK}/tr.json'))['elements']:
    t = x.get('tags', {})
    lat = x.get('lat', x.get('center', {}).get('lat'))
    lon = x.get('lon', x.get('center', {}).get('lon'))
    isiklar = []
    i0 = isik(t, 'seamark:light:')
    if i0:
        isiklar.append(i0)
    for n in range(1, 10):
        i = isik(t, f'seamark:light:{n}:')
        if i:
            isiklar.append(i)
    if not isiklar or lat is None:
        if t.get('man_made') == 'lighthouse' or t.get('seamark:type', '').startswith('light'):
            atlanan.append(t.get('name') or t.get('seamark:name') or x['id'])
        continue
    tur = t.get('seamark:type', '')
    fener = t.get('man_made') == 'lighthouse' or tur == 'light_major'
    latin = lambda v: v and all(ord(c) < 0x250 or c in '’' for c in v)
    ad = next((v for v in (t.get('name:tr'), t.get('name'), t.get('seamark:name'), t.get('name:en')) if latin(v)), '')
    k = {
        'i': f"{x['type'][0]}{x['id']}",
        'x': round(lon, 5), 'y': round(lat, 5),
        'f': 1 if fener else 0,
        'l': isiklar,
    }
    if ad:
        k['n'] = ad
    # OSM'de yalnız Arapça seamark adı olan kayıt: رأس الخنزير (Ras al-Khanzir) = Hınzır Burnu, Arsuz/Hatay
    if not ad and t.get('seamark:light:reference') == 'E 5917':
        ad = 'Hınzır Burnu'
    if latin(t.get('seamark:name')) and t.get('seamark:name') != ad:
        k['yer'] = t['seamark:name']
    if t.get('seamark:light:reference'):
        k['r'] = t['seamark:light:reference']
    kayitlar.append(k)

kayitlar.sort(key=lambda k: (-k['f'], -max((i.get('m') or 0) for i in k['l'])))

with open(CIKTI, 'w') as o:
    o.write('// Bu dosya üretilmiştir (README > Veri). Elle düzenleme.\n')
    o.write('// Işıklar: © OpenStreetMap katkıcıları, ODbL 1.0 (seamark etiketleri, Overpass ile alındı).\n')
    o.write('// Kara: Natural Earth 10m land, kamu malı; bölgeye kırpıldı, ~350 m sadeleştirildi, 0.001° ızgarada.\n')
    o.write(f'export const SINIR = {json.dumps(B)};\nexport const CEKIRDEK = {json.dumps(CEKIRDEK)};\n')
    o.write('export const KARA = ' + json.dumps(kara, separators=(',', ':')) + ';\n')
    o.write('export const ISIKLAR = ' + json.dumps(kayitlar, ensure_ascii=False, separators=(',', ':')) + ';\n')

print('kara halka', len(kara), 'nokta', sum(len(r) for r in kara) // 2)
print('isik', len(kayitlar), 'fener', sum(k['f'] for k in kayitlar), 'atlanan', len(atlanan))
