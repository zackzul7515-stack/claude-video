"""Original soundtrack for the Golden Bliss film, synthesised from scratch and timed to the cuts."""
import wave
from pathlib import Path
import numpy as np
SR, FPS = 48000, 24
CUT = [c / FPS for c in (0, 53, 134, 217, 301, 447)]; DUR = 508 / FPS
N = int(DUR * SR); mix = np.zeros((N, 2)); wet = np.zeros((N, 2)); rnd = np.random.default_rng(4)
def add(x, at, gain=1., pan=0., send=.3):
    i = int(at * SR); x = x[:max(0, N - i)]; s = np.stack([x * np.cos((pan + 1) * np.pi / 4), x * np.sin((pan + 1) * np.pi / 4)], 1) * gain * 1.41
    mix[i:i + len(x)] += s; wet[i:i + len(x)] += s * send
T = lambda d: np.arange(int(d * SR)) / SR
hz = lambda m: 440 * 2 ** ((m - 69) / 12)
def band(x, lo, hi):
    F = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR); return np.fft.irfft(F / (1 + (f / hi) ** 4) * (1 - 1 / (1 + (f / max(lo, 1)) ** 4)), len(x))
def pad(m, d):
    t = T(d); x = sum(np.sin(2 * np.pi * hz(m) * k * (1 + det) * t + rnd.random() * 6) / k ** 1.7 for k in range(1, 7) for det in (-.0022, 0, .0025))
    return x * np.clip(t / .7, 0, 1) * np.clip((d - t) / .9, 0, 1) * (1 + .12 * np.sin(2 * np.pi * .4 * t))
def key(m, d=2.6):  # felt piano / celesta
    t = T(d); return sum(a * np.sin(2 * np.pi * hz(m) * k * t) * np.exp(-t * (1.6 + k * 1.1)) for k, a in ((1, 1), (2, .42), (3, .16), (4.02, .1), (6.1, .03))) * np.clip(t / .004, 0, 1)
def swell(d, lo, hi):  # rising air
    x = rnd.standard_normal(int(d * SR)); u = T(d) / d; return (band(x, lo, hi * .35) * (1 - u) + band(x, lo * 2, hi) * u) * u ** 2.6
def tail(d, lo, hi, k=3.5): t = T(d); return band(rnd.standard_normal(len(t)), lo, hi) * np.exp(-t * k) * np.clip(t / .01, 0, 1)
def boom(d=1.6, f=46): t = T(d); return np.sin(2 * np.pi * (f * t + 5 * (1 - np.exp(-t * 16)))) * np.exp(-t * 3) * np.clip(t / .003, 0, 1)
def drip(f=620): t = T(.32); return np.sin(2 * np.pi * (f * t + f * 1.5 * t * t * 2.2)) * np.exp(-t * 15) * np.clip(t / .002, 0, 1)
chords = [(0, CUT[1], (38, 57, 62, 66, 69)), (CUT[1], CUT[2], (35, 54, 62, 66, 73)), (CUT[2], CUT[3], (31, 55, 59, 66, 69)), (CUT[3], CUT[4], (28, 55, 59, 66, 71)), (CUT[4], CUT[4] + 3.1, (33, 57, 61, 64, 71)), (CUT[4] + 3.1, DUR, (38, 57, 62, 66, 73))]
for a, b, notes in chords:
    for i, m in enumerate(notes): add(pad(m, b - a + .8), max(0, a - .1), .036 if i else .1, (i - 2) * .3, .5)
beat, scale = 60 / 100 / 2, 0
for a, b, notes in chords:   # sparse arpeggio
    s = [n + 12 for n in notes[1:]]; t = a; i = 0
    while t < min(b, CUT[5] + .8) - .05:
        add(key(s[(0, 2, 1, 3, 2, 3, 1, 2)[i % 8]] + (12 if i % 8 == 5 else 0)), t, .085 + .03 * (i % 4 == 0), .5 * np.sin(i * 1.9), .6); t += beat; i += 1
for c, g in zip(CUT[1:], (.55, .5, .45, .5, .62)):
    add(swell(1.0, 200, 7000), c - 1.0, .26, -.2, .3); add(boom(), c, g, 0, .15); add(tail(1.5, 700, 6500), c, .13, .25, .5)
add(swell(3.0, 250, 5000), CUT[2] + .3, .17, .4, .4)                          # ribbon
for i in range(46): add(drip(rnd.uniform(700, 1900)), CUT[2] + .3 + 3 * rnd.random(), .018 + .03 * rnd.random(), rnd.uniform(-.8, .8), .6)
add(drip(430), CUT[4] + 2.27, .5, 0, .9)                                      # the golden drop
t = T(2.6); u = t / 2.6; add(band(rnd.standard_normal(len(t)), 900, 8000) * np.sin(np.pi * u) ** 1.5 * (.9 + .1 * np.sin(2 * np.pi * 5.3 * t)), CUT[4] + 2.8, .13, 0, .5)  # pour
for i in range(120): x = rnd.beta(2, 2); add(key(rnd.choice([86, 90, 93, 97, 98, 102]), .7), CUT[4] + 2.8 + 2.7 * x, .012, rnd.uniform(-.9, .9), .8)
add(key(62, 4), CUT[5], .2, 0, .9); add(key(74, 4), CUT[5], .16, 0, .9); add(key(81, 4), CUT[5] + .3, .1, .2, .9)
L = int(2.4 * SR); ir = rnd.standard_normal((L, 2)) * np.exp(-np.arange(L) / SR * 2.9)[:, None]; ir[:, 0] = band(ir[:, 0], 150, 5500); ir[:, 1] = band(ir[:, 1], 150, 5500); ir /= np.sqrt((ir ** 2).sum(0))
n = N + L; mix += np.fft.irfft(np.fft.rfft(wet, n, axis=0) * np.fft.rfft(ir, n, axis=0), n, axis=0)[:N] * .75
tt = np.arange(N) / SR; mix *= (np.clip(tt / .25, 0, 1) * np.clip((DUR - tt) / 1.0, 0, 1))[:, None]
mix = np.tanh(mix / np.abs(mix).max() * 1.25) * .86
with wave.open(str(Path(__file__).resolve().parents[1] / 'public/golden/sound.wav'), 'wb') as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((mix * 32767).astype('<i2').tobytes())
