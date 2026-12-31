"""Stadium ambience and goal roar: filtered noise, no music. Run from the project folder."""
import numpy as np, wave
SR = 44100; r = np.random.default_rng(17)
def band(n, lo, hi):
    f = np.fft.rfftfreq(n, 1 / SR); s = np.fft.rfft(r.standard_normal(n)); g = np.exp(-0.5 * (np.log2(np.maximum(f, 1) / np.sqrt(lo * hi)) / (np.log2(hi / lo) / 2.2)) ** 2); x = np.fft.irfft(s * g, n); return x / np.std(x)
def slow(n, hz):
    k = int(n / SR * hz) + 3; return np.interp(np.arange(n), np.linspace(0, n, k), r.uniform(0.55, 1, k))
def save(p, x):
    x = np.tanh(x * 0.16) ; x = x / np.abs(x).max() * 0.85; w = wave.open(p, "wb"); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((x.T * 32767).astype("<i2").tobytes()); w.close()
def crowd(d, lift):
    n = int(d * SR); return np.stack([band(n, 250, 900) * slow(n, 3) + 0.55 * lift * band(n, 700, 2200) * slow(n, 6) + 0.25 * band(n, 90, 260) for _ in range(2)])
x = crowd(20.5, 0.6); t = np.arange(x.shape[1]) / SR
x *= np.interp(t, [0, 0.6, 2.5, 3.2, 4.3, 4.6, 11.1, 11.6, 12.95, 13.4, 14.8, 15.6, 20.5], [0, 0.6, 0.5, 0.15, 0.2, 0.8, 0.9, 0.35, 0.25, 0.9, 1.0, 0.7, 0.5]); save("assets/sfx/crowd.wav", x)
x = crowd(5.1, 1.3); t = np.arange(x.shape[1]) / SR; x *= np.interp(t, [0, 0.18, 1.8, 4.2, 5.1], [0, 1, 0.9, 0.35, 0]); save("assets/sfx/roar.wav", x)
