"""Flatten the four photographed box faces into clean textures for the 3D box.
usage: python3 make_box_textures.py DIR   (DIR holds 8363.png..8366.png, the HEICs converted upright)"""
import sys
from pathlib import Path
import cv2, numpy as np
src = Path(sys.argv[1]); out = Path(__file__).resolve().parents[1] / 'public/golden'
S = 2.88  # corners below were measured on a 1050 px wide preview
FACES = {
    'front': (8363, [(206,429),(800,425),(808.5,1335),(219,1345)], (1560,2400)),
    'back':  (8364, [(158,413),(787,411),(793,1384),(166,1390)], (1560,2400)),
    'left':  (8365, [(256,297),(711,306),(702,1353),(245,1361)], (1026,2400)),
    'right': (8366, [(235,230),(719,232),(717,1379),(221,1382)], (1026,2400)),
}
def grade(a, gain):
    a = a.astype(np.float32) / 255
    a = a * np.array(gain, np.float32)               # BGR white balance
    a = np.clip((a - .075) / (.93 - .075), 0, 1)       # black / white point
    l = a.mean(2, keepdims=True)
    deep = np.clip((.30 - l) / .22, 0, 1)            # panel: remove the room's red reflection
    a = a * (1 - deep) + (l * np.array([.82,.95,1.08], np.float32)) * .55 * deep
    l = a.mean(2, keepdims=True)
    a = l + (a - l) * 1.12
    return np.clip(a, 0, 1)
for name, (n, c, (w, h)) in FACES.items():
    im = cv2.imread(str(src / f'{n}.png'))
    M = cv2.getPerspectiveTransform(np.float32(c) * S, np.float32([(0,0),(w,0),(w,h),(0,h)]))
    a = cv2.warpPerspective(im, M, (w, h), flags=cv2.INTER_LANCZOS4, borderMode=cv2.BORDER_REPLICATE)
    a = cv2.bilateralFilter(a, 7, 14, 5)
    a = cv2.addWeighted(a, 1.7, cv2.GaussianBlur(a, (0,0), 2.2), -.7, 0)
    g = grade(a, (1.02, 1.0, 1.0) if name == 'front' else (1.05, 1.02, 1.03))
    # match every face to the same mean brightness, so edges agree
    g = np.clip(g ** (np.log(.62) / np.log(np.median(g.mean(2)))), 0, 1)
    cv2.imwrite(str(out / f'{name}.jpg'), (g * 255).astype(np.uint8), [cv2.IMWRITE_JPEG_QUALITY, 93])
    if name == 'front':
        hsv = cv2.cvtColor((g * 255).astype(np.uint8), cv2.COLOR_BGR2HSV)
        gold = ((hsv[..., 0] > 12) & (hsv[..., 0] < 36) & (hsv[..., 1] > 50) & (hsv[..., 2] > 85)).astype(np.float32)
        region = np.zeros((h, w), np.float32)          # foil: crown, monogram and wordmark
        cv2.fillPoly(region, [np.int32([(480,30),(1070,30),(1070,640),(480,640)])], 1)
        m = cv2.GaussianBlur(gold * region, (0,0), 1.5)
        cv2.imwrite(str(out / 'foil.jpg'), (np.dstack([m, 1 - .55 * m, 0 * m]) * 255).astype(np.uint8))
