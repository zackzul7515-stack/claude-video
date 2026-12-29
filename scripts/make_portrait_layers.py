"""Split the portrait photo into layers for the 3D frame. The person's pixels are not altered.
usage: python3 make_portrait_layers.py PHOTO ISNET_ONNX"""
import sys
from pathlib import Path
import cv2, numpy as np, onnxruntime as ort
im = cv2.imread(sys.argv[1]); H, W = im.shape[:2]; out = Path(__file__).resolve().parents[1] / 'public/golden'
net = ort.InferenceSession(sys.argv[2], providers=['CPUExecutionProvider'])
def matte(x0, y0, x1, y1):
    c = cv2.cvtColor(im[y0:y1, x0:x1], cv2.COLOR_BGR2RGB)
    x = cv2.resize(c, (1024, 1024), interpolation=cv2.INTER_AREA).astype(np.float32) / 255 - .5
    m = net.run(None, {net.get_inputs()[0].name: x.transpose(2, 0, 1)[None]})[0][0, 0]; m = (m - m.min()) / (m.max() - m.min())
    return cv2.resize(m, (x1 - x0, y1 - y0), interpolation=cv2.INTER_CUBIC)
a = np.zeros((H, W), np.float32); a[520:H, 300:1010] = matte(300, 520, 1010, H)
a = np.clip((a - .12) / .76, 0, 1)
# snap the edge to the picture
g = im.astype(np.float32).mean(2) / 255; b = lambda x: cv2.blur(x, (9, 9)); mg, ma = b(g), b(a); k = (b(g * a) - mg * ma) / (b(g * g) - mg * mg + 1e-4)
f = np.clip(b(k) * g + b(ma - k * mg), 0, 1); core = cv2.erode((a > .95).astype(np.uint8), np.ones((9, 9))) > 0; far = cv2.dilate((a > .05).astype(np.uint8), np.ones((7, 7))) == 0
f[core] = 1; f[far] = 0; n, lab, st, _ = cv2.connectedComponentsWithStats((f > .3).astype(np.uint8)); main = 1 + st[1:, 4].argmax(); f[cv2.dilate((lab == main).astype(np.uint8), np.ones((7, 7))) == 0] = 0
# beads and trim inside the silhouette belong to the subject; backdrop lettering beside the sleeve does not
f[985:1074, 370:429] = 0
el = lambda n: cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (n, n))
def fill(m, n):
    c, _ = cv2.findContours(cv2.morphologyEx(m, cv2.MORPH_CLOSE, el(n)), cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE); return cv2.drawContours(np.zeros_like(m), c, -1, 1, -1)
hard = (f > .5).astype(np.uint8); sil = fill(hard, 7); wide = fill(hard, 31); sil[1200:, 780:] = wide[1200:, 780:]; sil[1560:] = wide[1560:]
f = np.maximum(f, cv2.GaussianBlur(cv2.erode(sil, el(5)).astype(np.float32), (0, 0), 1.2))
# the gap between arm and waist shows the red backdrop: open it by colour
hsv = cv2.cvtColor(im, cv2.COLOR_BGR2HSV); red = (((hsv[..., 0] < 12) | (hsv[..., 0] > 125)) & (hsv[..., 1] > 105)).astype(np.uint8); gap = np.zeros_like(red); gap[1165:1300, 520:556] = red[1165:1300, 520:556]
f *= 1 - cv2.GaussianBlur(cv2.dilate(cv2.morphologyEx(gap, cv2.MORPH_OPEN, el(5)), el(5)).astype(np.float32), (0, 0), 1)
f = np.clip((f - .25) / .7, 0, 1)   # pull the edge in a touch: no fringe on a dark set
# bleed subject colour outwards so soft edges carry no halo
solid = cv2.erode((f > .97).astype(np.uint8), el(5)) > 0; w = solid.astype(np.float32)[..., None]; col = cv2.GaussianBlur(im * w, (0, 0), 5) / (cv2.GaussianBlur(w, (0, 0), 5)[..., None] + 1e-4)
fg = np.where(solid[..., None], im, np.where((cv2.GaussianBlur(w, (0, 0), 5) > .002)[..., None], col, im)); fg = im * f[..., None] + fg * (1 - f[..., None])
cv2.imwrite(str(out / 'person.png'), np.dstack([np.clip(fg, 0, 255), f * 255]).astype(np.uint8))
# backdrop: remove the subject, then defocus like a fast lens
s = 4; sm = cv2.resize(im, (W // s, H // s), interpolation=cv2.INTER_AREA); mk = cv2.dilate((cv2.resize(f, (W // s, H // s)) > .03).astype(np.uint8), np.ones((9, 9)))
bg = cv2.inpaint(sm, mk, 7, cv2.INPAINT_TELEA); bg = cv2.GaussianBlur(bg, (0, 0), 11)
cv2.imwrite(str(out / 'backdrop.png'), cv2.resize(bg, (W // 2, H // 2), interpolation=cv2.INTER_CUBIC))
# gentle rounded relief so light and parallax follow the body
d = cv2.distanceTransform((f > .5).astype(np.uint8), cv2.DIST_L2, 5); d = np.sqrt(1 - (1 - np.clip(d / 170, 0, 1)) ** 2); d = cv2.GaussianBlur(d, (0, 0), 16)
cv2.imwrite(str(out / 'relief.png'), cv2.resize((d * 255).astype(np.uint8), (W // 4, H // 4)))
chk = np.full_like(im, (14, 26, 44)); chk = chk * (1 - f[..., None]) + fg * f[..., None]
cv2.imwrite(str(Path(sys.argv[1]).parent / 'check.jpg'), np.hstack([chk[520:, 330:980], cv2.resize(chk[1120:1420, 480:920], (650, 443)).repeat(1, 0) if False else cv2.copyMakeBorder(np.vstack([cv2.resize(chk[560:900, 480:920], (650, 502)), cv2.resize(chk[1120:1420, 480:920], (650, 443))]), 0, 1480 - 945, 0, 0, cv2.BORDER_CONSTANT), cv2.resize(cv2.imread(str(out / 'backdrop.png')), (W, H))[520:, 330:980], cv2.resize(cv2.cvtColor(cv2.imread(str(out / 'relief.png'), 0), cv2.COLOR_GRAY2BGR), (W, H))[520:, 330:980]]))
