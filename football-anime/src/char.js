// Character: SDF body parts -> surface nets mesh -> skinned to a small skeleton.
import * as THREE from "../assets/lib/three.module.js";

const S2 = Math.SQRT1_2;
export const J = {
  hips: [0, 0.98, 0], spine: [0, 1.1, 0], chest: [0, 1.27, 0], neck: [0, 1.49, -0.012], head: [0, 1.565, 0],
  shL: [0.178, 1.435, -0.005], thL: [0.092, 0.94, 0], knL: [0.1, 0.515, 0.005], ftL: [0.105, 0.085, -0.02],
};
const UA = 0.285, FA = 0.265;
J.elL = [J.shL[0] + UA * S2, J.shL[1] - UA * S2, J.shL[2]];
J.wrL = [J.elL[0] + FA * S2, J.elL[1] - FA * S2, J.shL[2]];
export const BONES = ["hips", "spine", "chest", "neck", "head", "shL", "elL", "wrL", "shR", "elR", "wrR", "thL", "knL", "ftL", "thR", "knR", "ftR"];
const PARENT = { spine: "hips", chest: "spine", neck: "chest", head: "neck", shL: "chest", elL: "shL", wrL: "elL", shR: "chest", elR: "shR", wrR: "elR", thL: "hips", knL: "thL", ftL: "knL", thR: "hips", knR: "thR", ftR: "knR" };
for (const k of ["sh", "el", "wr", "th", "kn", "ft"]) J[k + "R"] = [-J[k + "L"][0], J[k + "L"][1], J[k + "L"][2]];
const BI = Object.fromEntries(BONES.map((b, i) => [b, i]));

/* ---------- SDF helpers ---------- */
const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
const smax = (a, b, k) => -smin(-a, -b, k);
const cone = (x, y, z, a, b, ra, rb) => {
  const bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2], px = x - a[0], py = y - a[1], pz = z - a[2];
  const h = Math.min(1, Math.max(0, (px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz)));
  return Math.hypot(px - bx * h, py - by * h, pz - bz * h) - (ra + (rb - ra) * h);
};
const ell = (x, y, z, c, r) => {
  const a = (x - c[0]) / r[0], b = (y - c[1]) / r[1], d = (z - c[2]) / r[2], k0 = Math.hypot(a, b, d);
  const k1 = Math.hypot(a / r[0], b / r[1], d / r[2]);
  return k1 < 1e-6 ? -Math.min(...r) : (k0 * (k0 - 1)) / k1;
};
const lerp = (a, b, t) => a + (b - a) * t;
const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const onArm = (s, off = 0, z = 0) => [J.shL[0] + s * S2 + off * S2, J.shL[1] - s * S2 + off * S2, J.shL[2] + z];

/* ---------- surface nets ---------- */
function nets(f, lo, hi, h) {
  const n = [0, 1, 2].map((i) => Math.ceil((hi[i] - lo[i]) / h) + 1), [nx, ny, nz] = n;
  const v = new Float32Array(nx * ny * nz), id = (i, j, k) => i + nx * (j + ny * k);
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) v[id(i, j, k)] = f(lo[0] + i * h, lo[1] + j * h, lo[2] + k * h);
  const vi = new Int32Array(nx * ny * nz).fill(-1), P = [], I = [];
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let c = 0, x = 0, y = 0, z = 0;
    const e = (a, b, c2, ax) => {
      const p = v[id(i + a, j + b, k + c2)], q = v[id(i + a + (ax === 0), j + b + (ax === 1), k + c2 + (ax === 2))];
      if (p < 0 !== q < 0) { const t = p / (p - q); x += a + (ax === 0 ? t : 0); y += b + (ax === 1 ? t : 0); z += c2 + (ax === 2 ? t : 0); c++; }
    };
    for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) { e(0, a, b, 0); e(a, 0, b, 1); e(a, b, 0, 2); }
    if (c) { vi[id(i, j, k)] = P.length / 3; P.push(lo[0] + (i + x / c) * h, lo[1] + (j + y / c) * h, lo[2] + (k + z / c) * h); }
  }
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const s = v[id(i, j, k)] < 0;
    const q = (a, b, c, d) => (s ? I.push(a, b, c, a, c, d) : I.push(a, c, b, a, d, c));
    if (s !== v[id(i + 1, j, k)] < 0) q(vi[id(i, j - 1, k - 1)], vi[id(i, j, k - 1)], vi[id(i, j, k)], vi[id(i, j - 1, k)]);
    if (s !== v[id(i, j + 1, k)] < 0) q(vi[id(i - 1, j, k - 1)], vi[id(i - 1, j, k)], vi[id(i, j, k)], vi[id(i, j, k - 1)]);
    if (s !== v[id(i, j, k + 1)] < 0) q(vi[id(i - 1, j - 1, k)], vi[id(i, j - 1, k)], vi[id(i, j, k)], vi[id(i - 1, j, k)]);
  }
  const N = [], e = h * 0.6;
  for (let i = 0; i < P.length; i += 3) {
    const [x, y, z] = [P[i], P[i + 1], P[i + 2]];
    let a = f(x + e, y, z) - f(x - e, y, z), b = f(x, y + e, z) - f(x, y - e, z), c = f(x, y, z + e) - f(x, y, z - e);
    const l = Math.hypot(a, b, c) || 1; N.push(a / l, b / l, c / l);
  }
  return { P, N, I };
}
const mirror = ({ P, N, I }) => ({ P: P.map((v, i) => (i % 3 ? v : -v)), N: N.map((v, i) => (i % 3 ? v : -v)), I: I.map((_, i) => I[i - (i % 3) + [0, 2, 1][i % 3]]) });

/* ---------- weights ---------- */
const armW = (x, y) => {
  const L = x > 0, s = (Math.abs(x) - J.shL[0]) * S2 - (y - J.shL[1]) * S2, q = L ? "L" : "R";
  const a = ss(-0.055, 0.075, s), b = ss(UA - 0.045, UA + 0.045, s), c = ss(UA + FA - 0.025, UA + FA + 0.03, s);
  return [["chest", 1 - a], ["sh" + q, a * (1 - b)], ["el" + q, b * (1 - c)], ["wr" + q, c]];
};
const legW = (x, y) => {
  const q = x > 0 ? "L" : "R", a = ss(1.0, 0.86, y), b = ss(0.565, 0.465, y), c = ss(0.125, 0.07, y);
  return [["hips", 1 - a], ["th" + q, a * (1 - b)], ["kn" + q, b * (1 - c)], ["ft" + q, c]];
};
const torsoW = (y) => {
  const a = ss(1.02, 1.14, y), b = ss(1.16, 1.32, y), c = ss(1.475, 1.52, y), d = ss(1.545, 1.59, y);
  return [["hips", 1 - a], ["spine", a * (1 - b)], ["chest", b * (1 - c)], ["neck", c * (1 - d)], ["head", d]];
};

/* ---------- parts ---------- parts: 0 skin 1 jersey 2 shorts 3 sock/leg 4 boot 5 hair 6 head ---------- */
let cache;
function body() {
  if (cache) return cache;
  const out = [];
  // leg from under the shorts to the ankle
  const legF = (x, y, z) => {
    let d = cone(x, y, z, [0.095, 0.84, 0.0], [0.1, 0.54, 0.012], 0.082, 0.052);
    d = smin(d, ell(x, y, z, [0.096, 0.72, 0.028], [0.062, 0.16, 0.058]), 0.04);
    d = smin(d, ell(x, y, z, [0.1, 0.52, 0.024], [0.044, 0.055, 0.042]), 0.03);
    d = smin(d, cone(x, y, z, [0.1, 0.5, 0.0], [0.105, 0.1, -0.018], 0.05, 0.034), 0.04);
    d = smin(d, ell(x, y, z, [0.103, 0.375, -0.032], [0.049, 0.115, 0.045]), 0.045);
    if (y < 0.46) d -= 0.005 * ss(0.46, 0.445, y);
    return smax(d, y - 0.765, 0.01);
  };
  const leg = nets(legF, [0, 0.04, -0.12], [0.22, 0.86, 0.13], 0.0125);
  for (const m of [leg, mirror(leg)]) out.push({ ...m, part: 3, w: legW });
  const bootF = (x, y, z) => {
    let d = cone(x, y, z, [0.105, 0.062, -0.045], [0.112, 0.045, 0.125], 0.044, 0.034);
    d = smin(d, cone(x, y, z, [0.105, 0.115, -0.022], [0.107, 0.07, 0.03], 0.043, 0.038), 0.04);
    d = smin(d, ell(x, y, z, [0.108, 0.04, 0.1], [0.047, 0.032, 0.085]), 0.03);
    d = smax(d, 0.012 - y, 0.008);
    let st = 1;
    for (const [a, b] of [[0.085, 0.13], [0.13, 0.12], [0.08, 0.07], [0.135, 0.065], [0.088, -0.055], [0.125, -0.055]]) st = Math.min(st, cone(x, y, z, [a, 0.02, b], [a, 0.0, b], 0.0095, 0.007));
    return Math.min(d, st);
  };
  const boot = nets(bootF, [0.03, -0.02, -0.12], [0.19, 0.18, 0.21], 0.0075);
  for (const m of [boot, mirror(boot)]) out.push({ ...m, part: 4, w: legW });
  // shorts
  const shF = (x, y, z) => {
    x = Math.abs(x);
    let d = cone(x, y, z, [0.086, 0.93, -0.004], [0.112, 0.67, 0.005], 0.105, 0.112);
    d = smin(d, ell(x, y, z, [0.055, 0.93, -0.035], [0.1, 0.1, 0.1]), 0.05);
    d = smin(d, ell(x, y, z, [0, 0.99, -0.003], [0.158, 0.1, 0.112]), 0.05);
    d = smax(d, 0.655 + (x - 0.1) * 0.12 - y, 0.012);
    d = smax(d, 0.007 - x - ss(0.725, 0.765, y) * 0.2, 0.012);
    return smax(d, y - 1.04, 0.02);
  };
  out.push({ ...nets(shF, [-0.27, 0.62, -0.17], [0.27, 1.07, 0.17], 0.0125), part: 2, w: legW });
  // jersey
  const jF = (x, y, z) => {
    x = Math.abs(x);
    let d = ell(x, y, z, [0, 1.33, 0.004], [0.182, 0.2, 0.122]);
    d = smin(d, ell(x, y, z, [0.07, 1.36, 0.03], [0.1, 0.09, 0.098]), 0.05);
    d = smin(d, cone(x, y, z, [0.045, 1.432, -0.01], [0.158, 1.398, -0.006], 0.05, 0.062), 0.06);
    d = smin(d, cone(x, y, z, [0, 1.42, -0.008], [0, 1.5, -0.012], 0.08, 0.06), 0.035);
    const w = ss(1.3, 0.93, y);
    d = smin(d, smax(Math.hypot(x / 1.42, z / 0.98) - (0.107 + 0.013 * w), smax(y - 1.3, 0.875 - y, 0.01), 0.02), 0.07);
    d = smin(d, smax(cone(x, y, z, onArm(0.0,-0.012), onArm(0.2), 0.058, 0.074), ((x - J.shL[0]) * S2 - (y - J.shL[1]) * S2) - 0.185, 0.012), 0.045);
    return smax(d, y - 1.505, 0.008);
  };
  out.push({ ...nets(jF, [-0.42, 0.85, -0.17], [0.42, 1.53, 0.17], 0.0125), part: 1, w: (x, y) => {
    const s = (Math.abs(x) - J.shL[0]) * S2 - (y - J.shL[1]) * S2, a = Math.abs(x) > 0.1 && y > 1.2 ? ss(-0.06, 0.08, s + ss(0.02, -0.1, y - 1.36) * -0.0) : 0;
    const k = a * ss(0.1, 0.15, Math.abs(x)), q = x > 0 ? "shL" : "shR";
    return [...torsoW(Math.min(y, 1.47)).map(([b, v]) => [b, v * (1 - k)]), [q, k]];
  } });
  // arm + hand
  const el = onArm(UA), wr = onArm(UA + FA);
  const armF = (x, y, z) => {
    let d = cone(x, y, z, onArm(0.1), onArm(UA), 0.05, 0.038);
    d = smin(d, ell(x, y, z, onArm(0.16, -0.0, 0.014), [0.055, 0.055, 0.044]), 0.04);
    d = smin(d, cone(x, y, z, el, wr, 0.039, 0.025), 0.03);
    d = smin(d, cone(x, y, z, onArm(UA + 0.05), onArm(UA + 0.11), 0.043, 0.036), 0.04);
    return d;
  };
  const arm = nets(armF, [0.2, 0.98, -0.08], [0.6, 1.42, 0.08], 0.0115);
  for (const m of [arm, mirror(arm)]) out.push({ ...m, part: 0, w: armW });
  const hs = UA + FA;
  const handF = (x, y, z) => {
    let d = cone(x, y, z, onArm(hs - 0.02), onArm(hs + 0.03), 0.024, 0.03);
    d = smin(d, smax(ell(x, y, z, onArm(hs + 0.05), [0.046, 0.046, 0.042]), Math.abs((x - J.shL[0]) * S2 + (y - J.shL[1]) * S2) - 0.016, 0.02), 0.02);
    for (let i = 0; i < 4; i++) {
      const zz = 0.03 - i * 0.0195, l = [0.066, 0.076, 0.07, 0.055][i];
      const a = onArm(hs + 0.078, 0, zz), b = onArm(hs + 0.078 + l * 0.55, -0.012, zz * 1.1), c = onArm(hs + 0.078 + l * 0.85, -0.036, zz * 1.05);
      d = smin(d, Math.min(cone(x, y, z, a, b, 0.0105, 0.0095), cone(x, y, z, b, c, 0.0095, 0.008)), 0.008);
    }
    d = smin(d, cone(x, y, z, onArm(hs + 0.025, -0.005, 0.03), onArm(hs + 0.075, -0.02, 0.06), 0.014, 0.0095), 0.012);
    return d;
  };
  const h0 = onArm(hs - 0.05), hand = nets(handF, [h0[0] - 0.05, h0[1] - 0.22, -0.075], [h0[0] + 0.19, h0[1] + 0.06, 0.085], 0.0058);
  for (const m of [hand, mirror(hand)]) out.push({ ...m, part: 0, w: armW });
  // neck + head
  const neckF = (x, y, z) => smin(cone(x, y, z, [0, 1.47, -0.018], [0, 1.64, -0.012], 0.053, 0.05), cone(Math.abs(x), y, z, [0.09, 1.465, -0.02], [0.02, 1.53, -0.02], 0.03, 0.035), 0.04);
  out.push({ ...nets(neckF, [-0.13, 1.42, -0.1], [0.13, 1.67, 0.08], 0.011), part: 0, w: (x, y) => torsoW(y) });
  const headF = (x, y, z) => {
    const ax = Math.abs(x);
    let d = ell(x, y, z, [0, 1.725, -0.012], [0.083, 0.098, 0.099]);
    d = smin(d, cone(ax, y, z, [0.027, 1.685, 0.028], [0.0, 1.609, 0.066], 0.049, 0.014), 0.05);
    d = smin(d, cone(ax, y, z, [0.054, 1.664, -0.01], [0.005, 1.609, 0.062], 0.018, 0.013), 0.03);
    d = smin(d, cone(x, y, z, [0, 1.69, 0.079], [0, 1.657, 0.0935], 0.004, 0.0055), 0.02);
    d = smin(d, ell(ax, y, z, [0.036, 1.685, 0.1], [0.024, 0.015, 0.012]) * -1 > 0 ? d : d, 0.001);
    let e = ell(ax, y, z, [0.09, 1.68, -0.012], [0.014, 0.032, 0.021]);
    return smin(d, e, 0.008);
  };
  out.push({ ...nets(headF, [-0.115, 1.57, -0.13], [0.115, 1.84, 0.115], 0.0055), part: 6, w: () => [["head", 1]] });
  return (cache = out);
}

/* ---------- hair ---------- */
function rng(seed) { return () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const HC = [0, 1.728, -0.014], HR = [0.09, 0.106, 0.107];
function hair(style) {
  const cap = nets((x, y, z) => {
    let d = ell(x, y, z, HC, HR);
    const hl = 1.752 - ss(0.05, 0.09, Math.abs(x)) * 0.05;
    d = smax(d, -Math.max(hl - y > 0 ? -(hl - y) : 0.02, -(z - 0.01 - (hl - y) * -0.1)) , 0.004);
    const cut = Math.min(hl - y, z + 0.004); // face opening
    d = smax(d, cut, 0.01);
    const nape = Math.min(1.655 - y, 1);
    return smax(d, nape, 0.01);
  }, [-0.12, 1.6, -0.14], [0.12, 1.86, 0.12], 0.0075);
  const out = [{ ...cap, part: 5, w: () => [["head", 1]], flex: cap.P.filter((_, i) => i % 3 === 0).map(() => 0) }];
  const P = [], N = [], I = [], F = [], rnd = rng(style.seed);
  const spike = (th, ph, len, wid, out0, dirv, curl) => {
    // th: azimuth (0 = front), ph: elevation from up
    const s = [Math.sin(ph) * Math.sin(th), Math.cos(ph), Math.sin(ph) * Math.cos(th)];
    const p0 = [0, 1, 2].map((i) => HC[i] + s[i] * HR[i] * 0.9);
    const V = (a) => new THREE.Vector3(...a);
    const n = V(s).normalize(), dir = V(dirv).normalize(), start = n.clone().multiplyScalar(out0).add(dir).normalize();
    const A = V(p0), B = A.clone().addScaledVector(start, len * 0.45), C = B.clone().addScaledVector(dir, len * 0.6).add(new THREE.Vector3(0, curl * len, 0));
    const side = new THREE.Vector3().crossVectors(start, n).normalize(); if (side.lengthSq() < 0.1) side.set(1, 0, 0);
    const seg = 7, base = P.length / 3;
    for (let i = 0; i <= seg; i++) {
      const t = i / seg, u = 1 - t, c = A.clone().multiplyScalar(u * u).addScaledVector(B, 2 * u * t).addScaledVector(C, t * t);
      const tan = B.clone().sub(A).multiplyScalar(u).addScaledVector(C.clone().sub(B), t).normalize();
      const up = new THREE.Vector3().crossVectors(side, tan).normalize(), w = wid * Math.pow(Math.max(0, 1 - t), 0.75) * (0.75 + 0.5 * Math.sin(Math.min(1, t * 2.2) * 1.57));
      const K = [[1, 0], [0.45, 0.42], [-0.45, 0.42], [-1, 0], [-0.4, -0.3], [0.4, -0.3]];
      for (const [a, b] of K) { const q = c.clone().addScaledVector(side, a * w).addScaledVector(up, b * w), nn = side.clone().multiplyScalar(a * 0.6).addScaledVector(up, b * 2).normalize(); P.push(q.x, q.y, q.z); N.push(nn.x, nn.y, nn.z); F.push(t); }
      if (i) for (let k = 0; k < 6; k++) { const a = base + (i - 1) * 6 + k, b = base + (i - 1) * 6 + ((k + 1) % 6); I.push(a, b, b + 6, a, b + 6, a + 6); }
    }
  };
  style.build(spike, rnd);
  out.push({ P, N, I, part: 5, w: () => [["head", 1]], flex: F });
  return out;
}
export const STYLES = {
  hero: { seed: 7, build(sp, r) {
    // crown and back: long swept spikes
    for (let ring = 0; ring < 5; ring++) for (let i = 0; i < 11; i++) {
      const th = (i + (ring % 2) * 0.5) / 11 * 6.283, ph = 0.25 + ring * 0.36, s = Math.sin(th), c = Math.cos(th);
      if (c > 0.35 && ph > 0.7) continue;
      sp(th, ph, [0.075, 0.09, 0.1, 0.105, 0.1][ring] + r() * 0.035, 0.03 + r() * 0.008, 0.55, [s * 0.8 + (r() - 0.5) * 0.4, [0.12, 0.05, -0.2, -0.5, -0.75][ring] + (r() - 0.5) * 0.3, c * 0.6 - 0.35], ring > 2 ? -0.25 : 0.05);
    }
    // bangs
    for (const [th, len, w, dx, dy] of [[-0.95, 0.125, 0.021, -0.25, -1], [-0.62, 0.125, 0.023, -0.1, -1], [-0.3, 0.115, 0.022, 0.12, -1], [-0.02, 0.135, 0.02, 0.22, -1], [0.24, 0.1, 0.022, -0.08, -1], [0.52, 0.125, 0.023, 0.22, -1], [0.85, 0.13, 0.022, 0.2, -1], [1.2, 0.13, 0.021, 0.15, -1], [-1.25, 0.13, 0.021, -0.15, -1]]) sp(th, 0.82, len, w, 1.0, [dx, dy, 0.32], -0.12);
  } },
  spiky: { seed: 21, build(sp, r) {
    for (let ring = 0; ring < 5; ring++) for (let i = 0; i < 10; i++) {
      const th = (i + (ring % 2) * 0.5) / 10 * 6.283, ph = 0.15 + ring * 0.36, s = Math.sin(th), c = Math.cos(th);
      if (c > 0.3 && ph > 1.0) continue;
      sp(th, ph, 0.065 + r() * 0.035, 0.029, 0.9, [s * 0.7, 0.7 - ring * 0.3, c * 0.7 - 0.25], 0.1);
    }
  } },
  long: { seed: 33, build(sp, r) {
    for (let ring = 0; ring < 4; ring++) for (let i = 0; i < 12; i++) {
      const th = (i + (ring % 2) * 0.5) / 12 * 6.283, ph = 0.4 + ring * 0.36, s = Math.sin(th), c = Math.cos(th);
      if (c > 0.25 && ph > 0.7) continue;
      sp(th, ph, 0.17 + r() * 0.06, 0.027, 0.6, [s * 0.35, -0.9, c * 0.25 - 0.4], -0.1);
    }
    for (const [th, len, dx] of [[-0.8, 0.17, -0.45], [-0.45, 0.15, -0.5], [-0.15, 0.13, -0.6], [0.15, 0.13, 0.6], [0.45, 0.15, 0.5], [0.8, 0.17, 0.45]]) sp(th, 0.8, len, 0.023, 1.1, [dx, -1, 0.25], -0.1);
  } },
  crop: { seed: 44, build(sp, r) {
    for (let ring = 0; ring < 5; ring++) for (let i = 0; i < 13; i++) {
      const th = (i + (ring % 2) * 0.5) / 13 * 6.283, ph = 0.1 + ring * 0.33, s = Math.sin(th), c = Math.cos(th);
      if (c > 0.3 && ph > 0.95) continue;
      sp(th, ph, 0.045 + r() * 0.02, 0.024, 0.8, [s * 0.5, 0.2, c * 0.9 + 0.2], 0);
    }
  } },
};

function geometry(style) {
  const parts = [...body(), ...hair(STYLES[style])];
  const P = [], N = [], I = [], SI = [], SW = [], PT = [], FX = [];
  for (const m of parts) {
    const base = P.length / 3;
    for (let i = 0; i < m.P.length; i += 3) {
      P.push(m.P[i], m.P[i + 1], m.P[i + 2]); N.push(m.N[i], m.N[i + 1], m.N[i + 2]); PT.push(m.part);
      let w = m.w(m.P[i], m.P[i + 1], m.P[i + 2]).filter((a) => a[1] > 1e-3).sort((a, b) => b[1] - a[1]).slice(0, 4);
      const sum = w.reduce((a, b) => a + b[1], 0);
      for (let k = 0; k < 4; k++) { SI.push(w[k] ? BI[w[k][0]] : 0); SW.push(w[k] ? w[k][1] / sum : 0); }
      const y = m.P[i + 1];
      FX.push(m.flex ? m.flex[i / 3] : m.part === 1 ? ss(1.12, 0.88, y) * 0.8 : m.part === 2 ? ss(0.8, 0.64, y) * 0.7 : 0);
    }
    for (const i of m.I) I.push(i + base);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3));
  g.setAttribute("skinIndex", new THREE.Uint16BufferAttribute(SI, 4)); g.setAttribute("skinWeight", new THREE.Float32BufferAttribute(SW, 4));
  g.setAttribute("part", new THREE.Float32BufferAttribute(PT, 1)); g.setAttribute("flex", new THREE.Float32BufferAttribute(FX, 1));
  g.setIndex(I); return g;
}

/* ---------- textures ---------- */
export function faceTexture(o) {
  // covers rest x -0.1..0.1, y 1.58..1.78
  const c = document.createElement("canvas"); c.width = c.height = 1024; const g = c.getContext("2d");
  const K = 1.36, X = (x) => (x + 0.1) * 5120, Y = (y) => (1.78 - y) * 5120;
  g.clearRect(0, 0, 1024, 1024); g.lineCap = "round"; g.lineJoin = "round";
  const ey = 1.688, open = o.open ?? 1;
  for (const s of [-1, 1]) {
    g.save(); g.translate(X(s * 0.037), Y(ey)); g.scale(s * K, K); // +x = outer corner
    const top = -44 * open, low = 26 * open;
    const lid = () => { g.beginPath(); g.moveTo(-74, 14); g.bezierCurveTo(-52, top * 0.55, -20, top * 1.12, 26, top); g.quadraticCurveTo(66, top * 0.8, 88, -10 * open - 6); g.quadraticCurveTo(70, low * 0.85, 34, low); g.quadraticCurveTo(-30, low * 1.0, -74, 14); g.closePath(); };
    g.save(); lid(); g.fillStyle = "#f2f6ff"; g.fill(); g.clip();
    g.fillStyle = "#b9c6e2"; g.fillRect(-90, top - 6, 200, 20);
    const ir = g.createLinearGradient(0, -44, 0, 36); ir.addColorStop(0, o.iris[0]); ir.addColorStop(0.55, o.iris[1]); ir.addColorStop(1, o.iris[2]);
    g.fillStyle = ir; g.beginPath(); g.ellipse(8, -6, 32, 40, 0, 0, 7); g.fill(); g.lineWidth = 6; g.strokeStyle = "#08101f"; g.stroke();
    g.fillStyle = "#050914"; g.beginPath(); g.ellipse(8, -6, 12, 17, 0, 0, 7); g.fill();
    g.fillStyle = "#fff"; g.beginPath(); g.ellipse(s > 0 ? -4 : 20, -22, 9, 11, 0, 0, 7); g.fill();
    g.restore();
    g.fillStyle = "#0a0d18"; g.beginPath(); g.moveTo(-78, 18); g.bezierCurveTo(-54, top * 0.6 - 4, -20, top * 1.2 - 8, 26, top - 11); g.quadraticCurveTo(74, top * 0.85 - 8, 106, -26 * open - 10); g.quadraticCurveTo(94, -8, 84, -2); g.quadraticCurveTo(62, top * 0.7, 24, top + 5); g.bezierCurveTo(-16, top * 0.95, -46, top * 0.5, -78, 18); g.fill();
    g.strokeStyle = "#1a1c2c"; g.lineWidth = 5; g.beginPath(); g.moveTo(74, 14 * open); g.quadraticCurveTo(50, low + 4, 8, low + 2); g.stroke();
    g.strokeStyle = "rgba(120,50,50,.55)"; g.lineWidth = 4; g.beginPath(); g.moveTo(-40, top - 14); g.quadraticCurveTo(10, top - 34, 70, top - 14); g.stroke();
    // brow
    const b = o.brow ?? 22; g.fillStyle = o.browCol; g.beginPath(); g.moveTo(-84, -72 + b); g.quadraticCurveTo(-10, -104 + b * 0.2, 104, -92 - b * 0.35); g.quadraticCurveTo(10, -82 + b * 0.2, -78, -48 + b); g.closePath(); g.fill();
    g.restore();
  }
  // nose + mouth
  g.strokeStyle = "rgba(110,45,40,.9)"; g.lineWidth = 6; g.beginPath(); g.moveTo(X(-0.003), Y(1.654)); g.lineTo(X(0.005), Y(1.6525)); g.stroke();
  const my = Y(1.6325); g.translate(512, my); g.scale(1.22, 1.1); g.translate(-512, -my);
  if (o.mouth === "shout") {
    g.beginPath(); g.moveTo(512 - 78, my - 22); g.quadraticCurveTo(512, my - 40, 512 + 78, my - 24); g.quadraticCurveTo(512 + 66, my + 58, 512, my + 62); g.quadraticCurveTo(512 - 66, my + 58, 512 - 78, my - 22); g.closePath(); g.fillStyle = "#4a0f18"; g.fill();
    g.save(); g.clip(); g.fillStyle = "#fff"; g.fillRect(400, my - 50, 230, 30); g.fillStyle = "#c4525a"; g.beginPath(); g.ellipse(512, my + 58, 46, 26, 0, 0, 7); g.fill(); g.fillStyle = "#e9eefb"; g.fillRect(470, my + 50, 84, 14); g.restore(); g.strokeStyle = "#260a10"; g.lineWidth = 7; g.stroke();
  } else if (o.mouth === "grin") {
    g.beginPath(); g.moveTo(512 - 70, my - 4); g.quadraticCurveTo(512 + 10, my + 14, 512 + 84, my - 32); g.quadraticCurveTo(512 + 50, my + 34, 512, my + 30); g.quadraticCurveTo(512 - 46, my + 24, 512 - 70, my - 4); g.closePath(); g.fillStyle = "#f4f7ff"; g.fill(); g.strokeStyle = "#260a10"; g.lineWidth = 7; g.stroke();
  } else { g.strokeStyle = "#3a1418"; g.lineWidth = 7; g.beginPath(); g.moveTo(512 - 46, my + 3); g.quadraticCurveTo(512, my - 5, 512 + 50, my - 2); g.stroke(); g.lineWidth = 4; g.strokeStyle = "rgba(110,45,40,.6)"; g.beginPath(); g.moveTo(494, my + 27); g.lineTo(530, my + 27); g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.anisotropy = 8; return t;
}
export function numberTexture(n, name) {
  const c = document.createElement("canvas"); c.width = c.height = 512; const g = c.getContext("2d"); g.textAlign = "center"; g.fillStyle = "#fff";
  g.font = "300px Dela"; g.fillText(n, 256, 410); g.font = "62px Dela"; g.fillText(name, 256, 110); const t = new THREE.CanvasTexture(c); t.anisotropy = 8; return t;
}

/* ---------- material ---------- */
const VERT = `
#include <common>
#include <skinning_pars_vertex>
in float part; in float flex;
uniform float uTime, uWindAmp, uFlat; uniform vec3 uWind; uniform vec3 uKey;
out vec3 vRest, vN, vW; flat out float vPart; out float vFlex; out float vZ;
void main(){
  mat4 bx=getBoneMatrix(skinIndex.x),by=getBoneMatrix(skinIndex.y),bz=getBoneMatrix(skinIndex.z),bw=getBoneMatrix(skinIndex.w);
  mat4 m=bx*skinWeight.x+by*skinWeight.y+bz*skinWeight.z+bw*skinWeight.w;
  vec4 w=m*vec4(position,1.); vec3 n=normalize(mat3(m)*normal);
  float f=flex*flex; float ph=dot(position,vec3(31.,17.,23.));
  float hair=step(4.5,part)*step(part,5.5);
  w.xyz+=uWind*f*uWindAmp*(.7+.45*sin(uTime*11.+ph*mix(1.,.6,hair)))*mix(1.,.8,hair);
  w.y+=f*uWindAmp*.012*sin(uTime*14.+ph);
  if(uFlat>.5){ w.xz-=uKey.xz/uKey.y*w.y; w.y=.012; }
  vRest=position; vN=n; vW=w.xyz; vPart=part; vFlex=flex;
  vec4 mv=viewMatrix*w; vZ=-mv.z; gl_Position=projectionMatrix*mv;
}`;
const FRAG = `
precision highp float;
layout(location=0) out vec4 oC; layout(location=1) out vec4 oG;
in vec3 vRest,vN,vW; flat in float vPart; in float vFlex; in float vZ;
uniform vec3 uKey,uSkin,uSkinS,uA,uB,uC,uHair,uHairS,uHairT,uBoot,uSock,uRim,uGlow,uTint; uniform vec3 uShortC;
uniform float uId,uTime,uFlat,uGhost,uShade,uGlowAmt; uniform sampler2D uFace,uNum; uniform float uPat;
float h3(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float ns(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
void main(){
  if(uFlat>.5){ oC=vec4(uTint,1.); oG=vec4(0.,1.,vZ,0.); return; }
  vec3 r=vRest; float ax=abs(r.x); vec3 V=normalize(cameraPosition-vW), N=normalize(vN); if(dot(N,V)<0.&&vPart>4.5&&vPart<5.5)N=-N;
  if(uGhost>.5){ float ln=step(.42+.3*uGhost-.3,fract(gl_FragCoord.y/7.)); if(ln<.5)discard; oC=vec4(uGlow*(1.1+.8*pow(1.-abs(dot(N,V)),2.)),1.); oG=vec4(0.,1.,vZ,0.); return; }
  int p=int(vPart+.5); vec3 b,s; float bias=0.; float id=vPart;
  float cloth=0.;
  if(p==0){ b=uSkin; s=uSkinS; if(r.y>1.5&&ax<.12) bias=-.75; }
  else if(p==3){ b=uSkin; s=uSkinS; if(r.y<.452){ b=uSock; s=uSock*vec3(.42,.46,.66); id=7.; if(r.y>.405&&r.y<.432){b=uB;s=uB*.5;} } }
  else if(p==4){ b=uBoot; s=uBoot*vec3(.5,.42,.6); if(r.y<.026){b=vec3(.93,.96,1.);s=b*.55;} if(ax>.135&&abs(r.y-.075-(r.z-.04)*.5)<.011){b=vec3(1.);s=vec3(.6,.65,.8);} }
  else if(p==2){ b=uShortC; cloth=1.; if(ax>.155+.05*(.8-r.y)&&abs(r.z)<.035){b=uB;} s=b*vec3(.4,.42,.62); }
  else if(p==1){ cloth=1.; b=uA; float arm=(ax-.178)*.7071-(r.y-1.435)*.7071;
    if(uPat<.5){ float d=r.y-1.2+r.x*1.1*sign(r.z+.0001); float z=abs(fract(r.x*9.+.5)-.5)*.05; if(d+z<.0&&d+z>-.055||d-z<-.075&&d-z>-.095) b=uB; if(ax>.135&&r.y<1.33&&abs(r.z)<.03) b=uB; }
    else { if(fract(r.x*7.+.25)<.5&&ax<.2) b=uC; }
    if(arm>.158&&ax>.2) b=uB; if(r.y>1.485) b=uB;
    vec2 u; float on; if(r.z<0.){ u=vec2(.5-r.x/.29,(r.y-1.12)/.29); }else{ u=vec2((r.x-.0)/.16+.5,(r.y-1.19)/.16); }
    if(ax<.15&&u.x>0.&&u.x<1.&&u.y>0.&&u.y<(r.z<0.?1.:.72)){ float a=texture(uNum,u).a; b=mix(b,uPat<.5?vec3(.95,.98,1.):vec3(.98),smoothstep(.35,.65,a)); }
    s=b*vec3(.38,.42,.62)+vec3(.0,.005,.02); }
  else if(p==5){ float strand=ns(vec3(r.x*70.,r.y*14.,r.z*70.)); b=uHair; s=uHairS; float t=smoothstep(.45,.75,vFlex+.25*(strand-.5)); b=mix(b,uHairT,t); s=mix(s,uHairT*.45,t);
    float band=abs(r.y-1.785-.02*(strand-.5)-.012*sin(r.x*90.)); if(band<.009&&dot(N,V)>.25&&vFlex<.5) b=s=mix(uHairT,vec3(1.),.35); }
  else { b=uSkin; s=uSkinS; if(ax>.079) bias-=.15;
    if(r.y<1.616&&r.z<.055) bias-=.5; }
  // cel light with painted fold noise
  vec3 q=r*vec3(15.,9.,15.)+vec3(0.,uTime*.9*cloth,floor(uTime*6.)*.17*cloth);
  float fold=(ns(q)-.5)*.9+(ns(q*2.3)-.5)*.5;
  vec3 K=uKey; float l=dot(N,K)+uShade+bias+fold*cloth*.75+(1.-cloth)*(ns(r*26.)-.5)*.12;
  if(p==6){ // face: stable, art-directed shadow
    l=dot(normalize(vec3(N.x,N.y*.35,N.z)),K)+uShade+.22+bias; float hs=smoothstep(1.742,1.747,r.y+.012*sin(r.x*150.)*step(0.,r.z)); l-=hs*.6; }
  float a=smoothstep(.0,.03,l-.08); vec3 c=mix(s,b,a);
  c=mix(c,s*.62,(1.-smoothstep(-.03,.0,l+.52))*.8);
  float fr=1.-max(dot(N,V),0.); float rim=smoothstep(.64,.68,fr)*step(.0,dot(N,normalize(vec3(-K.x,.35,-K.z)))+.25);
  c+=uRim*rim*(p==6?.45:.8);
  c+=uGlow*uGlowAmt*(smoothstep(.45,.95,fr)*.9+.06);
  if(p==6&&r.z>.0){ vec2 u=vec2((r.x+.1)/.2,(r.y-1.58)/.2); if(u.x>0.&&u.x<1.&&u.y>0.&&u.y<1.){ vec4 t=texture(uFace,u); vec3 tc=pow(t.rgb,vec3(2.2)); c=mix(c,tc*mix(.62,1.,a),t.a); 
     float sat=max(tc.r,max(tc.g,tc.b))-min(tc.r,min(tc.g,tc.b)); if(tc.b>tc.r*1.8&&t.a>.9) c+=tc*uGlowAmt*2.5; } }
  oC=vec4(c*uTint,1.); oG=vec4(normalize((viewMatrix*vec4(N,0.)).xyz).xy*.5+.5,vZ,uId*10.+id+1.);
}`;
const col = (h) => new THREE.Color(h);
export function makeCharacter(scene, o) {
  const g = geometry(o.hair), root = new THREE.Group(), B = {};
  for (const n of BONES) { B[n] = new THREE.Bone(); B[n].name = n; }
  for (const n of BONES) { const p = PARENT[n], a = J[n], b = p ? J[p] : [0, 0, 0]; B[n].position.set(a[0] - b[0], a[1] - b[1], a[2] - b[2]); (p ? B[p] : root).add(B[n]); }
  root.updateMatrixWorld(true);
  const skel = new THREE.Skeleton(BONES.map((n) => B[n]));
  const U = { uTime: { value: 0 }, uWindAmp: { value: 1 }, uWind: { value: new THREE.Vector3(0.05, 0, 0) }, uKey: { value: new THREE.Vector3(0.45, 0.7, 0.55).normalize() }, uFlat: { value: 0 }, uGhost: { value: 0 }, uId: { value: o.id }, uShade: { value: 0 }, uGlowAmt: { value: 0 }, uPat: { value: o.pat ?? 0 },
    uSkin: { value: col(o.skin ?? "#f3c3a0") }, uSkinS: { value: col(o.skinS ?? "#a8646a") }, uA: { value: col(o.A) }, uB: { value: col(o.B) }, uC: { value: col(o.C ?? o.A) }, uShortC: { value: col(o.shorts) }, uHair: { value: col(o.hairC[0]) }, uHairS: { value: col(o.hairC[1]) }, uHairT: { value: col(o.hairC[2]) }, uBoot: { value: col(o.boot) }, uSock: { value: col(o.sock) },
    uRim: { value: col("#8fc4ff") }, uGlow: { value: col("#1fb4ff") }, uTint: { value: new THREE.Color(1, 1, 1) }, uFace: { value: null }, uNum: { value: numberTexture(o.num, o.name) } };
  const mk = (over) => new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: VERT, fragmentShader: FRAG, uniforms: { ...U, ...over }, side: THREE.DoubleSide });
  const add = (mat) => { const m = new THREE.SkinnedMesh(g, mat); m.frustumCulled = false; m.bind(skel, new THREE.Matrix4()); return m; };
  const mesh = add(mk({})), grp = new THREE.Group(); grp.add(root, mesh);
  const shadows = [[0.5, 0.75, 0.35], [-0.6, 0.7, 0.2]].map((k, i) => { const m = add(mk({ uFlat: { value: 1 }, uKey: { value: new THREE.Vector3(...k) }, uTint: { value: col(i ? "#0b4a3a" : "#07352f") } })); m.renderOrder = -1; grp.add(m); return m; });
  scene.add(grp); B.head.scale.setScalar(o.headScale ?? 1.15);
  const faces = Object.fromEntries(Object.entries(o.faces).map(([k, v]) => [k, faceTexture({ iris: ["#0a2a6a", "#1c8dff", "#9bf0ff"], browCol: o.hairC[0], ...v })]));
  return { grp, root, B, U, mesh, shadows, faces, mk, add, setFace(n) { U.uFace.value = faces[n] || Object.values(faces)[0]; } };
}

/* ---------- posing (degrees) ---------- */
const D = Math.PI / 180, E = new THREE.Euler(), Q = new THREE.Quaternion(), Z = new THREE.Vector3(0, 0, 1), V = new THREE.Vector3();
const AL = new THREE.Quaternion().setFromAxisAngle(Z, -Math.PI / 4), AR = AL.clone().invert(), ALi = AR.clone(), ARi = AL.clone();
const KEYS = { hip: "hips", sp: "spine", ch: "chest", nk: "neck", hd: "head", aL: "shL", eL: "elL", wL: "wrL", aR: "shR", eR: "elR", wR: "wrR", tL: "thL", kL: "knL", fL: "ftL", tR: "thR", kR: "knR", fR: "ftR" };
export function applyPose(ch, pose, { x = 0, z = 0, yaw = 0, air = 0, pitch = 0, roll = 0, y = null, ground = true } = {}) {
  for (const k in KEYS) {
    const r = pose[k] || [0, 0, 0], b = ch.B[KEYS[k]], R = k[1] === "R", m = R ? -1 : 1;
    Q.setFromEuler(E.set((r[0] || 0) * D, (r[1] || 0) * D * m, (r[2] || 0) * D * m, "XYZ"));
    if (k === "aL") b.quaternion.copy(Q).multiply(AL); else if (k === "aR") b.quaternion.copy(Q).multiply(AR);
    else if (k === "eL" || k === "wL") b.quaternion.copy(ALi).multiply(Q).multiply(AL); else if (k === "eR" || k === "wR") b.quaternion.copy(ARi).multiply(Q).multiply(AR);
    else b.quaternion.copy(Q);
  }
  ch.root.position.set(0, 0, 0); ch.root.rotation.set(pitch * D, yaw * D, roll * D, "YXZ"); ch.root.updateMatrixWorld(true);
  let low = 9;
  if (ground) for (const f of ["ftL", "ftR"]) for (const p of [[0, -0.085, 0.13], [0, -0.085, -0.06]]) low = Math.min(low, V.set(...p).applyMatrix4(ch.B[f].matrixWorld).y);
  ch.root.position.set(x, y !== null ? y : -low + air, z); ch.root.updateMatrixWorld(true);
}
export const mix = (a, b, t) => { const o = {}; for (const k in KEYS) { const p = a[k] || [0, 0, 0], q = b[k] || [0, 0, 0]; o[k] = [0, 1, 2].map((i) => lerp(p[i] || 0, q[i] || 0, t)); } return o; };
export const clamp01 = (x) => Math.min(1, Math.max(0, x));
export const EZ = { io: (t) => t * t * (3 - 2 * t), out: (t) => 1 - Math.pow(1 - t, 3), in: (t) => t * t * t, lin: (t) => t, snap: (t) => 1 - Math.pow(1 - t, 5) };
export function seq(t, keys) {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) if (t < keys[i][0]) return mix(keys[i - 1][1], keys[i][1], (EZ[keys[i][2]] || EZ.io)((t - keys[i - 1][0]) / (keys[i][0] - keys[i - 1][0])));
  return keys[keys.length - 1][1];
}
const cyc = (p, K) => { p -= Math.floor(p); const n = K.length; let i = K.findIndex((k, j) => p >= k[0] && p < (K[j + 1]?.[0] ?? 1.0001)); const at = (j) => K[((j % n) + n) % n], tm = (j) => at(j)[0] + Math.floor(j / n), u = (p - tm(i)) / (tm(i + 1) - tm(i)), a = at(i - 1)[1], b = at(i)[1], c = at(i + 1)[1], d = at(i + 2)[1];
  return 0.5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (3 * b - a - 3 * c + d) * u * u * u); };
const TH = [[0, -38], [0.15, -8], [0.3, 28], [0.45, 14], [0.65, -48], [0.82, -86], [0.93, -62]], KN = [[0, 18], [0.15, 34], [0.3, 14], [0.45, 92], [0.65, 122], [0.82, 88], [0.93, 34]], FT = [[0, -4], [0.15, 8], [0.3, 40], [0.45, 38], [0.65, 14], [0.82, -8], [0.93, -10]];
export function run(p, k = 1, lean = 20) { // k: stride intensity
  const s = Math.sin((p + 0.06) * 6.283), l = p, r = p + 0.5, leg = (q) => [[cyc(q, TH) * k + lean * 0.1, 0, 2], [cyc(q, KN) * (0.5 + 0.5 * k)], [cyc(q, FT)]];
  const [tL, kL, fL] = leg(l), [tR, kR, fR] = leg(r);
  return { hip: [lean * 0.35, s * -9 * k, 0], sp: [lean * 0.35, s * 8, 0], ch: [lean * 0.3, s * 18, 0], nk: [-lean * 0.3, s * -8, 0], hd: [-lean * 0.45, s * -8, 0], aL: [s * 58 * k + 8, 0, 16], eL: [-88 - s * 18, 0, -10], aR: [-s * 58 * k + 8, 0, 16], eR: [-88 + s * 18, 0, -10], tL, kL, fL, tR, kR, fR };
}
