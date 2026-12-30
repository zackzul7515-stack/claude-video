import * as THREE from 'three';

export const FPS = 30;
export const BEAT = 15; // 120 bpm
export const DURATION = 600;

/** Frame marks every scene, word and sound is hung on. */
export const T = {
  burn: 98, // the screen starts to burn open
  through: 120, // camera breaks through
  wauIn: 135,
  wauOut: 240,
  drums: 262,
  logo: 360, // the big gong: logo starts to assemble
  name: 446,
  motto: 474,
};
/** Drum hits: [frame, drum index 0..4, strength] */
export const HITS: [number, number, number][] = [
  [270, 2, 1], [285, 1, 0.8], [285, 3, 0.8], [300, 2, 1], [307, 0, 0.7], [315, 4, 0.7], [322, 1, 0.8], [330, 2, 1], [337, 3, 0.8], [345, 0, 0.9], [345, 4, 0.9], [352, 1, 1], [352, 3, 1], [360, 2, 1.4],
];

/** Logo pixel (1536x1024 artwork) to world. */
export const LOGO = {x: 0, y: 8.5, z: -14, cx: 768, cy: 482, k: 0.01, textZ: 0.12};

export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const prog = (f: number, a: number, b: number) => clamp((f - a) / (b - a));
export const smooth = (x: number) => x * x * (3 - 2 * x);
export const outCubic = (x: number) => 1 - (1 - x) ** 3;
export const outExpo = (x: number) => (x >= 1 ? 1 : 1 - 2 ** (-10 * x));
export const inCubic = (x: number) => x ** 3;
export const outBack = (x: number, s = 1.4) => 1 + (s + 1) * (x - 1) ** 3 + s * (x - 1) ** 2;
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const rng = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

/** Smooth keyframes (cubic Hermite, finite-difference tangents). */
export const keys = (f: number, k: number[][]) => {
  if (f <= k[0][0]) return k[0].slice(1);
  const n = k.length;
  if (f >= k[n - 1][0]) return k[n - 1].slice(1);
  let i = 0;
  while (f > k[i + 1][0]) i++;
  const [a, b] = [k[i], k[i + 1]];
  const h = b[0] - a[0];
  const u = (f - a[0]) / h;
  const tan = (j: number, d: number) => (j <= 0 || j >= n - 1 ? 0 : (k[j + 1][d] - k[j - 1][d]) / (k[j + 1][0] - k[j - 1][0]));
  return a.slice(1).map((_, q) => {
    const d = q + 1;
    const [m0, m1] = [tan(i, d) * h, tan(i + 1, d) * h];
    return (2 * u ** 3 - 3 * u * u + 1) * a[d] + (u ** 3 - 2 * u * u + u) * m0 + (-2 * u ** 3 + 3 * u * u) * b[d] + (u ** 3 - u * u) * m1;
  });
};

//            frame  pos            target         roll
const CAM = [
  [0, 0, 11.4, 80.5, 0, 11.4, 60, 0],
  [85, 0, 11.7, 76.8, 0, 11.7, 60, 0],
  [104, 0, 12, 74, 0, 12, 60, 0],
  [122, 0, 12.4, 59, 0, 13.4, 34, 0.04],
  [150, 1.6, 12.6, 46, 0.4, 14.6, 26, -0.05],
  [195, -2.2, 12.6, 41, 0.2, 14.9, 26, 0.05],
  [232, 0.6, 12, 39, 0, 13.6, 24, 0],
  [262, 0, 4.6, 32.5, 0, 2.6, 14, 0],
  [340, 0, 3.7, 28.5, 0, 2.6, 14, 0],
  [360, 0, 4.9, 27.5, 0, 3.4, 12, 0],
  [392, -4.0, 6.4, 14, 0, 7.4, -14, -0.03],
  [446, 3.0, 4.6, 6.2, 0, 7.8, -14, 0.012],
  [520, 0.9, 4.1, 5.4, 0, 7.9, -14, 0],
  [600, 0, 4.0, 4.4, 0, 7.95, -14, 0],
];

export const placeCamera = (cam: THREE.PerspectiveCamera, f: number, aspect: number) => {
  const [px, py, pz, tx, ty, tz, roll] = keys(f, CAM);
  const tall = aspect < 1;
  cam.aspect = aspect;
  cam.fov = tall ? 64 : 35;
  cam.near = 0.2;
  cam.far = 900;
  const target = new THREE.Vector3(tx, ty, tz);
  cam.position.set(px, py, pz);
  if (tall) cam.position.sub(target).multiplyScalar(keys(f, [[0, 1], [225, 1], [262, 1.4], [350, 1.42], [400, 1.1], [600, 1.1]])[0]).add(target);
  // drum hits and the breakthrough nudge the camera
  let kick = 0;
  for (const [h, , s] of HITS) if (f >= h && f < h + 12) kick += s * 0.05 * Math.exp(-(f - h) / 3) * Math.cos((f - h) * 2.1);
  if (f >= T.through && f < T.through + 20) kick += 0.12 * Math.exp(-(f - T.through) / 5) * Math.cos((f - T.through) * 1.9);
  cam.position.y += kick;
  cam.up.set(Math.sin(roll), Math.cos(roll), 0);
  cam.lookAt(target);
  cam.updateProjectionMatrix();
  cam.updateMatrixWorld(true);
  cam.matrixWorldInverse.copy(cam.matrixWorld).invert();
};
