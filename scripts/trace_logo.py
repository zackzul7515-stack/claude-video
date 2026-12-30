"""Trace assets/citra/logo.jpg into vector shapes (src/citra/logo.json) and an edge-bled colour map (public/citra/logo-map.png)."""
import json, os
import cv2
import numpy as np
from scipy.ndimage import distance_transform_edt, gaussian_filter1d

K = 4  # supersampling
im = cv2.imread('assets/citra/logo.jpg')
H, W = im.shape[:2]
dark = (255 - im.min(2)).astype('float32')          # 0 = paper
solid = (dark > 110).astype('uint8')
n, lab, st, _ = cv2.connectedComponentsWithStats(solid, connectivity=4)
hsv = cv2.cvtColor(im, cv2.COLOR_BGR2HSV)
gold = ((hsv[..., 0] >= 13) & (hsv[..., 0] < 40)).astype('uint8')


def contours(mask, soft, smooth=2.4, eps=0.05, avoid=None):
    """mask: which pixels belong. soft: antialiased coverage 0..1"""
    near = cv2.dilate(mask, np.ones((7, 7), 'uint8'))
    if avoid is not None: near = near & (1 - avoid)
    a = soft * near
    big = cv2.resize(a, (W * K, H * K), interpolation=cv2.INTER_CUBIC)
    big = cv2.GaussianBlur(big, (0, 0), K * 0.7)
    cs, hi = cv2.findContours((big > .5).astype('uint8'), cv2.RETR_CCOMP, cv2.CHAIN_APPROX_NONE)
    out = {}
    def clean(c):
        p = c[:, 0, :].astype('float64')
        if cv2.contourArea(c) < 14 * K * K: return None
        s = gaussian_filter1d(p, smooth * K, axis=0, mode='wrap')
        d = np.linalg.norm(s - p, axis=1)[:, None]
        w = np.clip((d - 1.2) / 2.0, 0, 1)            # keep the sharp corners sharp
        q = (s * (1 - w) + p * w).astype('float32')
        q = cv2.approxPolyDP(q[:, None, :], eps * K, True)[:, 0, :]
        q = (q + .5) / K
        return [[round(float(x), 2), round(float(y), 2)] for x, y in q]
    for i, c in enumerate(cs):
        if hi[0][i][3] < 0:
            r = clean(c)
            if r: out[i] = {'outer': r, 'holes': []}
    for i, c in enumerate(cs):
        par = hi[0][i][3]
        if par in out:
            r = clean(c)
            if r: out[par]['holes'].append(r)
    return list(out.values())


cov = np.clip(dark / 205, 0, 1)
at = lambda x, y, w: next(i for i in range(1, n) if abs(st[i][0]-x) < 3 and abs(st[i][1]-y) < 3 and abs(st[i][2]-w) < 4)
ids = dict(swooshRed=[at(194, 218, 780)], swooshGold=[at(496, 242, 751)], C=[at(261, 324, 256)], I=[at(531, 370, 132)],
           T=[at(655, 369, 219)], R=[at(868, 368, 286)], A=[at(1113, 363, 274)], leafTop=[at(214, 383, 118)], leafRed=[at(133, 515, 92)])
pieces = []
for name, ii in ids.items():
    m = np.isin(lab, ii).astype('uint8')
    pieces.append({'name': name, 'gold': name in ('swooshGold', 'leafTop'), 'shapes': contours(m, np.clip(dark / 120, 0, 1) if name == 'swooshGold' else cov)})
    if name == 'leafRed': pieces[-1]['shapes'][0]['holes'] = []
m = (lab == at(120, 437, 410)).astype('uint8')
g = cv2.medianBlur((m & gold) * 255, 7) // 255 & m
gn, gl, gs, _ = cv2.connectedComponentsWithStats(g)
g = np.isin(gl, [i for i in range(1, gn) if gs[i][4] > 700]).astype('uint8')
r = m & (1 - g)
rn, rl, rs, _ = cv2.connectedComponentsWithStats(r)
for i in range(1, rn):
    if rs[i][4] > 250:
        pieces.append({'name': f'tail{i}', 'gold': False, 'shapes': contours((rl == i).astype('uint8'), cov, avoid=g)})
        print('red part', rs[i])
pieces.append({'name': 'leafGold', 'gold': True, 'shapes': contours(g, np.clip(dark / 140, 0, 1), avoid=r | (lab == ids['leafTop'][0]).astype('uint8'))})

# words ------------------------------------------------------------------
letters = []
big = [i for i in range(1, n) if st[i][1] >= 630 and st[i][4] > 150]
for i in range(1, n):
    x, y, w, h, a = st[i]
    if y < 630 or a < 12: continue
    if i in big: letters.append({'ids': [i], 'x': int(x), 'y': int(y), 'w': int(w), 'h': int(h)})
for i in range(1, n):
    x, y, w, h, a = st[i]
    if y < 630 or a < 12 or i in big: continue
    c = min((l for l in letters if l['y'] > 690), key=lambda l: abs(l['x'] + l['w'] / 2 - (x + w / 2)))
    if y > 728: letters.append({'ids': [i], 'x': int(x), 'y': int(y), 'w': int(w), 'h': int(h)})   # comma
    else: c['ids'].append(i)                                                                       # i / j dots
out = []
for l in letters:
    m = np.isin(lab, l['ids']).astype('uint8')
    d = ''
    for s in contours(m, cov, smooth=1.0, eps=.04):
        for ring in [s['outer']] + s['holes']:
            d += 'M' + 'L'.join(f'{a:g} {b:g}' for a, b in ring) + 'Z'
    line = 'rule' if l['h'] < 8 else 'name' if l['y'] < 690 else 'motto'
    out.append({'line': line, 'x': l['x'], 'w': l['w'], 'd': d})
out.sort(key=lambda l: (l['line'], l['x']))

os.makedirs('src/citra', exist_ok=True); os.makedirs('public/citra', exist_ok=True)
json.dump({'w': W, 'h': H, 'pieces': pieces, 'letters': out}, open('src/citra/logo.json', 'w'), separators=(',', ':'))

# colour maps, one per metal: push clean interior colour out past the edges so bevels never pick up
# paper white, and thin red and gold tips never pick up each other
top = np.isin(lab, [i for i in range(1, n) if st[i][1] < 630]).astype('uint8')
gold_area = np.isin(lab, ids['swooshGold'] + ids['leafTop']).astype('uint8') | g
for fn, area in (('logo-map-gold', gold_area), ('logo-map', top & (1 - gold_area))):
    inner = cv2.erode(area, np.ones((3, 3), 'uint8'), iterations=2)
    col, wgt = im.astype('float32') * inner[..., None], inner.astype('float32')
    res, done = col.copy(), inner.astype(bool)
    for s in (1.5, 3, 6, 12, 40):
        b = cv2.GaussianBlur(col, (0, 0), s); w = cv2.GaussianBlur(wgt, (0, 0), s)
        ok = (~done) & (w > .02)
        res[ok] = b[ok] / w[ok][:, None]; done |= ok
    # long thin tips lie beyond every blur: give them the nearest filled colour
    iy, ix = distance_transform_edt(~done, return_distances=False, return_indices=True)
    res = res[iy, ix]
    cv2.imwrite(f'public/citra/{fn}.png', np.clip(res, 0, 255).astype('uint8'))
print([(p['name'], len(p['shapes']), sum(len(s['outer']) for s in p['shapes'])) for p in pieces]); print(len(out), os.path.getsize('src/citra/logo.json'))

prev = np.full((H * 2, W * 2, 3), 255, 'uint8')
for p in pieces:
    for s in p['shapes']:
        cv2.fillPoly(prev, [np.int32(np.array(r) * 2) for r in [s['outer']] + s['holes']], (40, 170, 220) if p['gold'] else (20, 20, 180), cv2.LINE_AA)
        cv2.polylines(prev, [np.int32(np.array(s['outer']) * 2)], True, (0, 0, 0), 1, cv2.LINE_AA)
import re
for l in out:
    rs_ = [np.int32(np.array([[float(v) for v in q.split()] for q in r.split('L')]) * 2) for r in l['d'].replace('Z', '').split('M')[1:]]
    cv2.fillPoly(prev, rs_, (0, 0, 0), cv2.LINE_AA)
if os.environ.get('PREVIEW'): cv2.imwrite(os.environ['PREVIEW'], prev)
