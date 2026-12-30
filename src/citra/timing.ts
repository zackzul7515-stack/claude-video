export const FPS = 24;
export const DURATION = 14; // seconds
/** Shot starts and key beats, in seconds. */
export const T = {
  macro: 1.3, orbit: 3.1, swirl: 4.75, land: 6.1, letters: 7.1, flip: 8.55,
  letterHits: [7.4, 7.65, 7.9, 8.15], petalHit: 6.75, arcsHit: 8.55, settle: 9.9,
  name: 9.85, rules: 10.35, tagline: 10.75, sweep: 11.5,
};
export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const prog = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
export const mix = (a: number, b: number, k: number) => a + (b - a) * k;
export const inOut = (k: number) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
export const outC = (k: number) => 1 - Math.pow(1 - k, 3);
export const outQ = (k: number) => 1 - Math.pow(1 - k, 5);
export const inC = (k: number) => k * k * k;
/** Hero camera distance; the word overlay uses it too, so type and 3D stay locked together. */
export const FOV = 24;
export const heroDistance = (t: number) =>
  mix(30, 61.5, outQ(prog(t, T.flip - 0.15, T.settle))) + 3.5 * prog(t, T.settle - 0.6, DURATION);
/** Screen pixels (1080x1920 frame) per logo pixel in the hero shot. */
export const heroScale = (t: number) => 1920 / (2 * heroDistance(t) * Math.tan((FOV * Math.PI) / 360)) / 100;
/** Logo pixel that sits in the centre of the frame in the hero shot. */
export const HERO = {x: 768, y: 480};
