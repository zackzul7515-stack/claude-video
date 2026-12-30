"""Trace assets/citra/logo.jpg into vector outlines -> src/citra/logo.json.
Needs: pip install opencv-python-headless numpy potracer"""
import json, cv2, numpy as np, potrace
from pathlib import Path
R = Path(__file__).resolve().parent.parent
im = cv2.imread(str(R / 'assets/citra/logo.jpg')); H, W = im.shape[:2]; K = 4
f = im.astype(float); r, g = f[..., 2], f[..., 1]
chroma = f.max(2) - f.min(2)
ink = np.maximum((chroma - 78) / 60, (110 - f.max(2)) / 60)   # >0 inside coloured or black ink
n, lab, st, _ = cv2.connectedComponentsWithStats((ink > 0).astype('uint8'), connectivity=4)
at = lambda x, y: lab[y, x]

def up(a): return cv2.resize(a.astype('float32'), None, fx=K, fy=K, interpolation=cv2.INTER_CUBIC)
def soft(region):
    """anti-aliased ink coverage, limited to region"""
    near = cv2.dilate(region.astype('uint8'), np.ones((5, 5), 'uint8')) > 0
    others = (lab > 0) & ~region & near
    v = np.where(near & ~others, np.clip(ink, -1, 1), -1.)
    return v
INSET = 2.5  # px: face outlines are inset by this much; the 3D bevel grows them back to full size
def trace(v, blur=2.0, amax=1.0, turd=60, tol=.4, inset=0.):
    m = cv2.GaussianBlur(up(v), (0, 0), blur) > 0
    if inset:
        sd = cv2.distanceTransform(m.astype('uint8'), cv2.DIST_L2, 5)
        m = cv2.GaussianBlur(sd, (0, 0), 2) > inset * K
    return bitmap(m, K, amax, turd, tol)
def bitmap(m, k, amax=1.0, turd=60, tol=.4):
    d = ''
    p = lambda q: f'{q.x / k - .5 + .5 / k:.2f} {q.y / k - .5 + .5 / k:.2f}'
    for c in potrace.Bitmap(~m).trace(turdsize=turd, alphamax=amax, opttolerance=tol):
        d += f'M{p(c.start_point)}'
        for s in c.segments:
            d += f'L{p(s.c)}L{p(s.end_point)}' if s.is_corner else f'C{p(s.c1)} {p(s.c2)} {p(s.end_point)}'
        d += 'Z'
    return d

out = {'pieces': {}, 'name': [], 'tagline': [], 'rules': []}
big = {'I': at(600, 480), 'T': at(764, 480), 'R': at(925, 480), 'A': at(1320, 560), 'Ctop': at(300, 420), 'leafRed': at(150, 555)}
for k, i in big.items(): out['pieces'][k] = trace(soft(lab == i), 5, 1.15, 60, 1.5, INSET)
orn = lab == at(230, 540)
# the gold flourish touches the red curl along one short edge: split those by hue
gold = orn & (cv2.GaussianBlur(g / np.maximum(r, 1), (0, 0), 1) > .52)
def biggest(m):
    q, l, s, _ = cv2.connectedComponentsWithStats(m.astype('uint8'), connectivity=4)
    return [l == j for j in range(1, q) if s[j, 4] > 150]
gold = max(biggest(gold | np.isin(lab, [at(240, 430)])), key=np.sum) | (lab == at(240, 430))
red = orn & ~gold
def soft2(region, other):
    v = soft(region | other); v = np.where(other, -1., v)
    d = cv2.dilate(region.astype('uint8'), np.ones((3, 3), 'uint8')) > 0
    return np.where(d, v, -1.)
out['pieces']['gold'] = trace(soft2(gold, red) - .45, 3.6, 1.2, 60, 1.5, INSET)
reds = biggest(red); print('red parts', [int(x.sum()) for x in reds])
for x in reds:
    cx = np.where(x)[1].mean(); out['pieces']['Cbottom' if cx > 330 else 'flame'] = trace(soft2(x, orn & ~x), 5, 1.2, 60, 1.5, INSET)

# swooshes: upper/lower edge per x, so the 3D ribbon can morph bar -> ring -> final arc
for k, i in {'red': at(740, 228), 'gold': at(860, 255)}.items():
    v = cv2.GaussianBlur(up(soft(lab == i)), (0, 0), 1.5) > 0
    xs = np.where(v.any(0))[0]; x0, x1 = xs[0], xs[-1]; rows = []
    for t in np.linspace(0, 1, 161):
        x = x0 + (x1 - x0) * (t ** 1.5 if k == 'red' else t)
        y = np.where(v[:, int(round(x))])[0]
        rows.append([x / K, y[0] / K, (y[-1] + 1) / K])
    a = np.array(rows); s = np.linspace(0, 1, 161)
    for c in (1, 2):   # smooth each edge, keeping the notch on the red swoosh's underside
        cut = int(np.argmin(abs(a[:, 0] - 444))) if (k, c) == ('red', 2) else 0
        for u, w in ([(0, cut + 1), (cut, 161)] if cut else [(0, 161)]):
            a[u:w, c] = np.polyval(np.polyfit(np.sqrt(s[u:w]), a[u:w, c], 6), np.sqrt(s[u:w]))
    out[k + 'Arc'] = np.round(a, 2).tolist()

# small lettering, grouped per glyph (dots join the letter under them)
def glyphs(y0, y1):
    ids = [i for i in range(1, n) if st[i, 4] > 25 and y0 <= st[i, 1] + st[i, 3] / 2 <= y1 and st[i, 2] < 90]
    ids.sort(key=lambda i: -st[i, 4]); G = []
    for i in ids:
        cx = st[i, 0] + st[i, 2] / 2
        h = next((q for q in G if st[i, 3] < 20 and q[1] - 4 < cx < q[2] + 6), None)
        if h: h[0].append(i)
        else: G.append([[i], st[i, 0], st[i, 0] + st[i, 2]])
    G.sort(key=lambda q: q[1]); res = []
    for q in G:
        res.append({'d': trace(soft(np.isin(lab, q[0])), 2, 1.0, 20, .8), 'x0': int(q[1]), 'x1': int(q[2])})
    return res
out['name'] = glyphs(645, 670); out['tagline'] = glyphs(700, 745)
print(len(out['name']), len(out['tagline']))

# backing plate: outline of the CITRA mark, grown and filled
m = np.zeros((H + 80, W), 'uint8'); ids = [i for i in range(1, n) if st[i, 1] < 620 and st[i, 4] > 25]
m[:H][np.isin(lab, ids)] = 1
def ell(q): return cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * q + 1,) * 2)
big_ = cv2.morphologyEx(cv2.copyMakeBorder(m, 200, 200, 200, 200, cv2.BORDER_CONSTANT), cv2.MORPH_CLOSE, ell(90))
cs, _ = cv2.findContours(big_, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
big_ = cv2.drawContours(big_ * 0, cs, -1, 1, -1)
for k, q in {'plate': 22, 'rim': 29}.items():
    e = cv2.dilate(big_, ell(q))[200:-200, 200:-200]
    e = cv2.GaussianBlur(cv2.resize(e.astype('float32'), None, fx=2, fy=2), (0, 0), 12) > .5
    out[k] = bitmap(e, 2, 1.3, 60, 1.5)
(R / 'src/citra/logo.json').write_text(json.dumps(out))
P = out['pieces']; col = {'gold': '#d9a520'}
svg = f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="1536"><rect width="100%" height="100%" fill="#fff"/>'
svg += f'<path d="{out["rim"]}" fill="#caa"/><path d="{out["plate"]}" fill="#ddd"/>'
for k, d in P.items(): svg += f'<path d="{d}" fill="{col.get(k, "#b00")}" fill-rule="evenodd" stroke="{col.get(k, "#b00")}" stroke-width="5" stroke-linejoin="miter"/>'
for k, c in (('redArc', '#b00'), ('goldArc', '#d9a520')):
    a = out[k]; svg += f'<polygon fill="{c}" points="' + ' '.join(f'{x},{u}' for x, u, _ in a) + ' ' + ' '.join(f'{x},{l}' for x, _, l in a[::-1]) + '"/>'
for q in out['name'] + out['tagline']: svg += f'<path d="{q["d"]}" fill-rule="evenodd"/>'
(R / 'out').mkdir(exist_ok=True); (R / 'out/trace.svg').write_text(svg + '</svg>')
