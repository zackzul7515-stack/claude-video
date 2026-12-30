"""Original sound design for the CITRA logo film -> public/citra-sound.wav (numpy + scipy only)."""
import numpy as np
from pathlib import Path
from scipy.signal import butter, sosfilt, fftconvolve
from scipy.io import wavfile
SR, D = 48000, 14.0; N = int(SR * D); rs = np.random.RandomState(4)
mix = np.zeros((N, 2)); wet = np.zeros((N, 2))
def put(x, at, g=1., pan=0., send=.3):
    i = int(at * SR); x = x[:max(0, N - i)]
    s = np.stack([x * np.cos((pan + 1) * np.pi / 4), x * np.sin((pan + 1) * np.pi / 4)], 1) * g
    mix[i:i + len(x)] += s; wet[i:i + len(x)] += s * send
tt = lambda d: np.arange(int(d * SR)) / SR
def bp(x, lo, hi, o=2): return sosfilt(butter(o, [lo, hi], 'band', fs=SR, output='sos'), x)
def whoosh(d, peak=.6, f0=250, f1=2600):
    n = len(tt(d)); u = np.linspace(0, 1, n); x = rs.randn(n); out = np.zeros(n)
    env = np.where(u < peak, (u / peak) ** 2.6, ((1 - u) / (1 - peak)) ** 1.8)
    cs = f0 * (f1 / f0) ** np.linspace(0, 1, 7)
    for i, c in enumerate(cs): out += bp(x, c * .7, min(c * 1.4, 20000)) * np.exp(-((env - i / 6) / .28) ** 2) / (1 + i * .35)
    return out * env
def boom(d=2.2, f=46, drop=70):
    t = tt(d); return np.sin(2 * np.pi * (f * t + drop * .05 * (1 - np.exp(-t / .05)))) * np.exp(-t * 2.4) * np.minimum(1, t / .003)
def clank(f, d=1.4):
    t = tt(d); x = sum(a * np.sin(2 * np.pi * f * r * t + p) * np.exp(-t * k) for r, a, k, p in [(1, 1, 5, 0), (2.76, .6, 8, 1), (5.4, .4, 13, 2), (8.93, .25, 20, 3), (1.51, .35, 6, 1)])
    c = rs.randn(len(t)) * np.exp(-t * 180); return (x * .5 + bp(c, 1500, 9000) * 1.2) * np.minimum(1, t / .001)
def bell(f, d=3.5):   # gamelan-like strike, slightly detuned pair
    t = tt(d); return sum(a * np.sin(2 * np.pi * f * r * t) * np.exp(-t * k) for r, a, k in [(1, 1, 1.5), (1.006, .7, 1.6), (2.01, .35, 3), (2.95, .25, 4.5), (4.4, .12, 8)]) * np.minimum(1, t / .002)
# bed: low drone that swells into the reveal, then opens to a warm chord
t = tt(D)
dr = sum(np.sin(2 * np.pi * f * t + 1.5 * np.sin(2 * np.pi * .13 * t + i)) / (i + 1.4) for i, f in enumerate([55, 55.3, 82.4, 110.2, 164.8]))
put(dr * np.interp(t, [0, 1.2, 3, 4.7, 6, 8.4, 8.9, 10, 14], [0, .5, .35, .55, .3, .8, .25, .22, 0]), 0, .13)
air = bp(rs.randn(N), 300, 1800); put(air * np.interp(t, [0, 1, 3, 6, 8.5, 9.5, 14], [0, .4, .8, .4, 1, .3, 0]), 0, .035)
for i, f in enumerate([110, 164.81, 220, 277.18, 329.63, 440]):
    e = np.interp(t, [0, 9.3, 10.3, 11.5, 14], [0, 0, 1, .85, 0]); put((np.sin(2 * np.pi * f * t) + .4 * np.sin(2 * np.pi * f * 1.004 * t)) * e, 0, .04, (-1) ** i * .5, .6)
# shots
put(whoosh(1.1, .8), .3, .5, -.4); put(boom(1.5, 50), 1.28, .5); put(whoosh(.7, .5, 400, 5000), .95, .6, .4)
for k in range(260):   # crumbling metal
    a = 1.3 + 1.6 * rs.rand() ** .8; f = rs.uniform(2500, 9000); q = tt(.05)
    put(np.sin(2 * np.pi * f * q) * np.exp(-q * rs.uniform(90, 260)), a, .022 * rs.rand() + .006, rs.uniform(-.8, .8), .5)
put(whoosh(1.3, .85, 200, 3800), 2.0, .75); put(boom(1.8, 44), 3.1, .6); put(bell(329.6), 3.12, .13, 0, .7)
for a, p in [(3.35, -.7), (3.85, .7), (4.35, -.5)]: put(whoosh(.75, .5, 300, 1800), a, .4, p)
put(whoosh(1.6, .86, 200, 6500), 4.7, 1.0)
for i in range(18): put(clank(1500 + 90 * i + rs.uniform(-60, 60), .35), 4.95 + i * .06, .035, np.sin(i * .9) * .8, .6)
put(boom(1.4, 48), 6.1, .55); put(clank(620), 6.75, .3, -.2, .5); put(clank(880, 1.), 6.87, .24, -.4, .5)
for i, a in enumerate([7.4, 7.65, 7.9, 8.15]):
    put(whoosh(.34, .85, 400, 3500), a - .3, .4, -.4 + i * .27); put(clank([392, 440, 493.9, 587.3][i]), a, .34, -.4 + i * .27, .45); put(boom(.7, 62, 90), a, .5)
put(clank(740), 8.55, .3); put(whoosh(1.5, .28, 180, 5000), 8.4, .95); put(whoosh(.7, .6, 250, 1500), 9.05, .35, .5)
put(boom(3.4, 41, 100), 9.8, 1.0)
for i, f in enumerate([220, 329.6, 440, 554.4, 659.3]): put(bell(f), 9.82 + i * .035, .13, (-1) ** i * .4, .8)
for i in range(14): put(bell(1318.5 * [1, 1.125, 1.26, 1.5, 1.68][i % 5] * (1 + i // 5 * .5), .8), 9.95 + i * .06, .018, np.sin(i) * .7, .8)
put(bell(659.3), 10.75, .07, .3, .8); put(bell(880), 11.5, .07, -.2, .9); put(whoosh(1.6, .5, 1500, 9000), 11.3, .12)
q = tt(2.8); ir = np.stack([rs.randn(len(q)) * np.exp(-q * 2.6) for _ in range(2)], 1); ir[:int(.012 * SR)] *= .1
for c in range(2):
    r = fftconvolve(wet[:, c], bp(ir[:, c], 180, 7500))[:N]; mix[:, c] += r / np.abs(r).max() * .32
mix = sosfilt(butter(2, 28, 'high', fs=SR, output='sos'), mix, axis=0)
mix *= np.interp(t, [0, .05, 13.2, 14], [0, 1, 1, 0])[:, None]
mix = np.tanh(mix / np.abs(mix).max() * 1.9); mix *= .89 / np.abs(mix).max()
wavfile.write(str(Path(__file__).resolve().parent.parent / 'public/citra-sound.wav'), SR, (mix * 32767).astype('int16'))
