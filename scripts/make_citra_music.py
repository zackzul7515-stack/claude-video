"""Original score for the Citra intro, synthesised from scratch (no samples): wayang-kulit style gongs, drums and serunai.
Marks match src/citra/timing.ts (30 fps, 120 bpm)."""
import numpy as np
from scipy.signal import butter, fftconvolve, lfilter, sosfilt
from scipy.io import wavfile
SR = 48000; DUR = 20.0; N = int(SR * DUR)
rs = np.random.default_rng(7)
dry = np.zeros((N, 2)); wet = np.zeros((N, 2))
F = lambda f: f / 30

def put(sig, t, g=1., pan=0., send=.25):
    i = int(t * SR)
    if i < 0: sig = sig[-i:]; i = 0
    n = min(len(sig), N - i)
    if n <= 0: return
    a = (pan + 1) * np.pi / 4
    s = sig[:n, None] * np.array([np.cos(a), np.sin(a)]) * g * 1.2
    dry[i:i+n] += s; wet[i:i+n] += s * send

tt = lambda d: np.arange(int(d * SR)) / SR
def fil(x, lo=None, hi=None, o=2):
    if lo and hi: s = butter(o, [lo, hi], 'band', fs=SR, output='sos')
    elif lo: s = butter(o, lo, 'high', fs=SR, output='sos')
    else: s = butter(o, hi, 'low', fs=SR, output='sos')
    return sosfilt(s, x)

def gong(f0, d=6., bright=1.):                       # tetawak
    t = tt(d); y = 0
    for r, a, k in [(1, 1, .55), (1.004, .7, .5), (1.52, .35, .9), (2.0, .5, .9), (2.01, .3, 1.), (2.74, .28*bright, 1.6), (3.76, .16*bright, 2.4), (5.1, .09*bright, 3.5)]:
        y = y + a * np.sin(2*np.pi*f0*r*t*(1) + rs.uniform(0, 6)) * np.exp(-k*t)
    return y * (1 - np.exp(-t*260)) * .4 + fil(rs.standard_normal(len(t)), hi=500) * np.exp(-t*30) * .25
def canang(f0, d=1.4):                                # small knobbed gong
    t = tt(d)
    return sum(a*np.sin(2*np.pi*f0*r*t)*np.exp(-k*t) for r, a, k in [(1, 1, 5), (2.02, .5, 8), (2.98, .3, 12), (4.2, .15, 18)]) * (1-np.exp(-t*900)) * .3
def kesi(d=.12, open_=False):                         # hand cymbals
    t = tt(.5 if open_ else d)
    return fil(rs.standard_normal(len(t)), lo=6500) * np.exp(-t*(9 if open_ else 45)) * .35
def boom(f0=62, d=1.6, s=1.):                          # rebana ubi
    t = tt(d); ph = 2*np.pi*np.cumsum(f0*(1 + .9*np.exp(-t*38)))/SR
    y = np.sin(ph)*np.exp(-t*3.4) + .4*np.sin(ph*1.59)*np.exp(-t*7) + .22*np.sin(ph*2.3)*np.exp(-t*11)
    return np.tanh((y + fil(rs.standard_normal(len(t)), 150, 1400)*np.exp(-t*70)*.8)*1.3*s)*.75
def slap(f0=310, d=.3):                                # gedombak "cak"
    t = tt(d)
    return np.sin(2*np.pi*f0*t)*np.exp(-t*26)*.35 + fil(rs.standard_normal(len(t)), 900, 5000)*np.exp(-t*60)*.7
def dung(f0=120, d=.5):
    t = tt(d); return np.sin(2*np.pi*np.cumsum(f0*(1+.35*np.exp(-t*30)))/SR)*np.exp(-t*9)*.7 + fil(rs.standard_normal(len(t)), 200, 1500)*np.exp(-t*80)*.3

midi = lambda m: 440*2**((m-69)/12)
def serunai(notes, t0, g):                             # reed: legato, slides, vibrato
    L = notes[-1][0] + notes[-1][1] + .3; t = tt(L); f = np.zeros(len(t)); amp = np.zeros(len(t))
    for s, d, m in notes:
        i, j = int(s*SR), int((s+d)*SR); f[i:] = midi(m); amp[i:j] = 1
    # portamento and breath
    a = np.exp(-1/(SR*.022)); f = lfilter([1-a], [1, -a], f - midi(notes[0][2])) + midi(notes[0][2])
    b = np.exp(-1/(SR*.03)); amp = lfilter([1-b], [1, -b], amp)
    vib = 1 + .011*np.sin(2*np.pi*5.6*t + .4*np.sin(2*np.pi*.7*t)) * np.clip(lfilter([1/9000], [1, -(1-1/9000)], amp), 0, 1)
    ph = 2*np.pi*np.cumsum(f*vib)/SR
    y = sum(np.sin(ph*k)*w for k, w in [(1, .5), (2, .8), (3, 1.), (4, .62), (5, .5), (6, .3), (7, .22), (8, .12), (9, .08)])
    y = np.tanh(y*.55) + fil(rs.standard_normal(len(t)), 1500, 5000)*.05
    y = fil(y, 500, 5200, 1)*amp
    put(y*.19, t0, g, .12, .6)
def pad(ms, t0, d, g, att=1., rel=1.2):
    t = tt(d); y = np.zeros(len(t))
    for m in ms:
        for det in (-.07, 0, .08):
            p = 2*np.pi*midi(m+det)*t + rs.uniform(0, 6)
            y += sum(np.sin(p*k)/k**1.5 for k in range(1, 8))
    env = np.minimum(1, t/att)*np.minimum(1, (d-t)/rel)
    y = fil(y, hi=2600)*env/len(ms)
    put(y*.16, t0, g, -.35, .5); put(np.roll(y, 460)*.16, t0, g, .35, .5)
def whoosh(t0, d, g, peak=.6):
    t = tt(d); x = rs.standard_normal(len(t)); u = t/d
    e = np.where(u < peak, (u/peak)**2.5, ((1-u)/(1-peak))**1.6)*.5
    put((fil(x, 250, 1400)*(1-u) + fil(x, 900, 6000)*u)*e*.5, t0, g, 0, .5)
def shimmer(t0, d, n, g, up=True):
    sc = [74, 76, 78, 81, 83, 86, 88, 90, 93, 95, 98]
    for i in range(n):
        u = i/n; m = sc[int((u if up else 1-u)*10.9)]
        t = tt(1.4); put((np.sin(2*np.pi*midi(m)*t)+.4*np.sin(2*np.pi*midi(m)*2.76*t)*np.exp(-t*8))*np.exp(-t*4.5)*.1, t0+u*d, g, rs.uniform(-.8, .8), .8)

# D-based pentatonic with a lowered second for the wayang scene, opening to D major at the logo
# 1. wayang kulit ---------------------------------------------------------------
put(gong(73.4), .1, .8, 0, .5)
pad([38, 45, 50], 0, 4.2, .55, 1.2, .6)
for b in range(2, 8):
    t = b*.5
    put(canang(midi(74)), t, .35, -.5, .4); put(canang(midi(69)), t+.25, .28, .5, .4)
    put(kesi(), t+.25, .5, .3); put(kesi(), t, .25, .3)
    put(dung(), t, .55, -.15); 
    for o in (.125, .375): put(slap(), t+o, .22 if o < .2 else .34, .2)
put(gong(110, 4), 2., .4, .2, .5)
serunai([(0, .5, 69), (.5, .12, 70), (.62, .38, 69), (1., .25, 67), (1.25, .5, 69), (1.75, .12, 74), (1.87, .45, 75), (2.32, .5, 74)], 1.3, .8)
# 2. burn, flight -----------------------------------------------------------------
whoosh(F(84), 1.55, 1.0, .77)
put(boom(48, 2.5, 1.3), F(120), .9, 0, .5); put(gong(98, 6), F(120), .55, 0, .5)
pad([50, 57, 62, 66], F(118), 4.6, .8, .5, .8); pad([43, 59, 62, 66], F(180), 2.8, .6, .8, .8)
shimmer(F(122), 1.0, 14, .7)
serunai([(0, .5, 74), (.5, .25, 76), (.75, .75, 78), (1.5, .25, 81), (1.75, .12, 83), (1.87, .5, 81), (2.37, .25, 78), (2.62, .6, 76)], F(135), .62)
for b in range(0, 9):
    t = 4 + b*.5
    put(dung(), t, .32, -.2); put(slap(), t+.25, .2, .25); put(slap(), t+.375, .14, .25); put(kesi(), t+.25, .35, .4)
whoosh(F(143), 1.2, .5, .5); whoosh(F(228), 1.1, .65, .45)
# 3. rebana ubi ---------------------------------------------------------------------
HITS = [(270, 2, 1), (285, 1, .8), (285, 3, .8), (300, 2, 1), (307, 0, .7), (315, 4, .7), (322, 1, .8), (330, 2, 1), (337, 3, .8), (345, 0, .9), (345, 4, .9), (352, 1, 1), (352, 3, 1), (360, 2, 1.4)]
for f, i, s in HITS:
    put(boom([88, 74, 56, 74, 88][i], 1.5, s), F(f), .85*s if i == 2 else .6*s, [-.6, -.3, 0, .3, .6][i], .35)
for k in range(12): put(slap(330), 9 + k*.25, .16 + .012*k, .3); put(kesi(), 9.125 + k*.25, .3, -.3)
for k in range(16): put(canang(midi(74 if k % 2 else 69)), 11 + k/16, .08 + .02*k, 0, .4)
pad([45, 52, 57, 61], 9.6, 2.45, .75, 1.6, .15)
whoosh(F(326), 1.3, .85, .87)
# 4. logo -------------------------------------------------------------------------------
put(gong(73.4, 8, 1.3), 12, 1.0, 0, .6); put(gong(146.8, 6), 12, .35, .2, .6); put(kesi(open_=True), 12, .9, 0, .6)
pad([38, 50, 57, 62, 66], 12, 3.2, 1.0, .12, .8); pad([43, 50, 59, 62, 67], 14.5, 2.2, .95, .5, .7); pad([38, 50, 57, 62, 66, 69, 74], 16, 4.0, 1.05, .5, 2.6)
for i in range(5):
    t = F(360 + 12 + i*9 + 17); put(canang(midi([74, 76, 78, 81, 86][i]), 2.), t, .7, (i-2)*.3, .6); put(boom(70, .9, .8), t, .4, (i-2)*.3, .3)
shimmer(F(424), 1.3, 20, .75)
serunai([(0, .5, 74), (.5, .5, 78), (1., .75, 81), (1.75, .25, 83), (2., .75, 86), (2.75, .25, 85), (3., .12, 83), (3.12, .9, 81), (4.02, .12, 83), (4.14, 1.4, 86)], 13.0, .62)
for b in range(2, 8):
    put(boom(58, 1.2), 12 + b*.5*1.0, .34 if b % 2 else .5, 0, .3); put(slap(), 12.25 + b*.5, .2, .3); put(kesi(), 12.25 + b*.5, .35, -.3)
put(gong(73.4, 5), 16, .75, 0, .6); put(boom(50, 2, 1.2), 16, .7, 0, .4)
shimmer(F(500), 1.2, 16, .6)
put(gong(146.8, 4), 17.6, .22, -.2, .6)

t = tt(2.6); ir = np.stack([fil(rs.standard_normal(len(t)), 250, 7000)*np.exp(-t*2.7) for _ in range(2)], 1); ir /= np.sqrt((ir**2).sum(0))
rev = np.stack([fftconvolve(wet[:, c], ir[:, c])[:N] for c in range(2)], 1)
mix = dry + rev*.8
mix = np.stack([fil(mix[:, c], lo=28) for c in range(2)], 1)
k = np.ones(N); e = int(1.3*SR); k[-e:] = np.cos(np.linspace(0, np.pi/2, e))**1.2
mix = np.tanh(mix/np.percentile(np.abs(mix), 99.7)*.85)*k[:, None]
wavfile.write("public/citra/music.wav", SR, (mix/np.abs(mix).max()*.93*32767).astype('int16'))
