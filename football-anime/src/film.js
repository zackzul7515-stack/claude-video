// The film: every frame is a pure function of t. Poses move on twos (12/s), camera on ones.
import * as THREE from "../assets/lib/three.module.js";
import { makeCharacter, applyPose, seq, mix, run, clamp01, EZ } from "./char.js";
import { makePost } from "./post.js";
import { makeWorld, makeEyes, G, c3 } from "./world.js";
import { CAST } from "./cast.js";
const V3 = THREE.Vector3, L = (a, b, t) => a + (b - a) * t, ph = (a, b, t) => clamp01((t - a) / (b - a)), io = EZ.io;
const L3 = (a, b, t) => a.map((x, i) => L(x, b[i], t));
const nz = (t, k) => Math.sin(t * 13.1 + k * 7) * 0.5 + Math.sin(t * 29.7 + k * 3.1) * 0.3 + Math.sin(t * 47 + k) * 0.2;

export async function start(canvas) {
  await document.fonts.load("40px Dela", "GOL17");
  const R = new THREE.WebGLRenderer({ canvas, preserveDrawingBuffer: true, antialias: false }); R.autoClear = false; R.setClearColor(0, 0);
  const post = makePost(R, 1920, 1080), F = post.F, scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(40, 16 / 9, 0.05, 900);
  const W = makeWorld(scene), eyes = makeEyes(scene), H = makeCharacter(scene, CAST.hero), A = makeCharacter(scene, CAST.defA), B = makeCharacter(scene, CAST.defB), K = makeCharacter(scene, CAST.keep), all = [H, A, B, K];
  const ghosts = [0, 1, 2].map((i) => { const g = makeCharacter(scene, CAST.hero); g.U.uGhost.value = 1; g.shadows.forEach((s) => (s.visible = false)); g.U.uGlow.value = c3(["#1478ff", "#0a4fe0", "#0a2fa8"][i]); return g; });
  let now = 0;
  const look = (p, q, fov, roll = 0, shake = 0) => { cam.position.set(p[0] + nz(now, 1) * shake, p[1] + nz(now, 2) * shake, p[2] + nz(now, 3) * shake); cam.up.set(Math.sin(roll * 0.01745), Math.cos(roll * 0.01745), 0); cam.fov = fov; cam.lookAt(q[0] + nz(now, 4) * shake, q[1] + nz(now, 5) * shake, q[2]); if (roll) cam.rotateZ(0); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); };
  const put = (ch, pose, pl, o = {}) => { ch.grp.visible = true; applyPose(ch, pose, pl); ch.U.uTime.value = Math.floor(now * 12) / 12; ch.U.uWind.value.set(...(o.wind || [0.04, 0, 0])); ch.U.uWindAmp.value = o.amp ?? 1; ch.U.uGlowAmt.value = o.glow || 0; ch.U.uShade.value = o.shade || 0; ch.U.uKey.value.set(...(o.key || [0.45, 0.7, 0.55])).normalize(); ch.setFace(o.face || "focus"); ch.U.uTint.value.setScalar(o.tint ?? 1); ch.shadows.forEach((s) => (s.visible = !o.noShadow)); };
  const ball = (x, y, z, spin = 0, gl = 0, st = null) => { W.ball.visible = true; W.ball.position.set(x, y, z); W.ball.rotation.set(spin, 0.4, 0); W.ball.scale.setScalar(1); if (st) W.ball.scale.set(...st); W.uB.uGl.value = gl; W.blob.visible = y < 1.5; W.blob.position.set(x + 0.03, 0.013, z); };
  const scr = (x, y, z) => { const p = new V3(x, y, z).project(cam); return [p.x / 2 + 0.5, p.y / 2 + 0.5]; };
  const P = { // key poses
    stand: { hip: [2, -6, 0], sp: [4], ch: [6], nk: [6], hd: [22, -4, 0], aL: [6, 0, 14], eL: [-22], aR: [2, 0, 15], eR: [-24], tL: [-2, 0, 7], kL: [4], fL: [-2], tR: [-28, 0, 6], kR: [34], fR: [-2, 0, 0] },
    lift: { hip: [2, -6, 0], sp: [2], ch: [0], nk: [-2], hd: [2, -4, 0], aL: [10, 0, 20], eL: [-34], aR: [8, 0, 20], eR: [-34], tL: [-2, 0, 7], kL: [4], fL: [-2], tR: [-28, 0, 6], kR: [34], fR: [-2] },
    crouch: { hip: [34], sp: [14], ch: [10], nk: [-14], hd: [-26], aL: [48, 0, 18], eL: [-70], aR: [-50, 0, 16], eR: [-80], tL: [-88, 0, 6], kL: [96], fL: [-34], tR: [-6, 0, 6], kR: [62], fR: [22] },
    launch: { hip: [36], sp: [10], ch: [4, -14, 0], nk: [-14], hd: [-20], aL: [-86, 0, 10], eL: [-80], aR: [62, 0, 18], eR: [-76], tL: [24, 0, 2], kL: [6], fL: [44], tR: [-112, 0, 4], kR: [104], fR: [-10] },
    lungeA: { hip: [16, 0, 0], sp: [12], ch: [8, 20, 0], nk: [-10], hd: [-14], aL: [-20, 0, 74], eL: [-34], aR: [30, 0, 66], eR: [-40], tL: [-72, 0, 22], kL: [22], fL: [6], tR: [38, 0, 14], kR: [62], fR: [30] },
    beaten: { hip: [36, -22, 0], sp: [18, -20, 0], ch: [12, -22, 0], nk: [-6], hd: [-10, 44, 0], aL: [-70, 0, 60], eL: [-24], aR: [40, 0, 72], eR: [-30], tL: [-96, 0, 24], kL: [70], fL: [10], tR: [40, 0, 18], kR: [30], fR: [36] },
    cutL: { hip: [14, 24, 14], sp: [10, 0, 12], ch: [8, 14, 10], nk: [-6], hd: [-8, -10, -14], aL: [-10, 0, 58], eL: [-66], aR: [16, 0, 74], eR: [-52], tL: [-40, 0, 30], kL: [64], fL: [-6], tR: [-10, 0, 44], kR: [12], fR: [14] },
    cutR: { hip: [14, -24, -14], sp: [10, 0, -12], ch: [8, -14, -10], nk: [-6], hd: [-8, 10, 14], aL: [16, 0, 74], eL: [-52], aR: [-10, 0, 58], eR: [-66], tL: [-10, 0, 44], kL: [12], fL: [14], tR: [-40, 0, 30], kR: [64], fR: [-6] },
    wind0: { hip: [6, 10, 4], sp: [0], ch: [-4, 14, 0], hd: [0, -10, 0], aL: [-40, 0, 60], eL: [-40], aR: [40, 0, 50], eR: [-50], tL: [-30, 0, 4], kL: [20], fL: [6], tR: [30, 0, 10], kR: [60], fR: [30] },
    windup: { hip: [-6, -34, 14], sp: [-14, -10, 6], ch: [-20, -22, 6], nk: [14, 14, 0], hd: [20, 26, 0], aL: [-62, 0, 92], eL: [-14], aR: [58, 0, 62], eR: [-46], tL: [-16, 0, 14], kL: [26], fL: [-14], tR: [66, 0, 20], kR: [112], fR: [44] },
    hit: { hip: [-4, 14, 14], sp: [10, 6, 6], ch: [12, 14, 4], nk: [8], hd: [12, -4, 0], aL: [10, 0, 78], eL: [-18], aR: [36, 0, 58], eR: [-30], tL: [-4, 0, 16], kL: [18], fL: [-10], tR: [-30, 0, 10], kR: [18], fR: [50] },
    follow: { hip: [-10, 42, 10], sp: [16, 14, 0], ch: [16, 26, 0], nk: [2], hd: [-6, -40, 0], aL: [52, 0, 62], eL: [-30], aR: [-50, 0, 60], eR: [-26], tL: [14, 0, 10], kL: [16], fL: [38], tR: [-104, -20, 0], kR: [14], fR: [36] },
    kready: { hip: [24], sp: [10], ch: [4], nk: [-10], hd: [-16], aL: [-34, 0, 52], eL: [-46], aR: [-34, 0, 52], eR: [-46], tL: [-54, 0, 26], kL: [76], fL: [-22], tR: [-54, 0, 26], kR: [76], fR: [-22] },
    kdive: { hip: [-6], sp: [-8, 0, 8], ch: [-10, 0, 14], nk: [-8], hd: [-14, 0, 10], aL: [-166, 0, 8], eL: [-6], wL: [-24], aR: [-150, 0, 24], eR: [-22], wR: [-24], tL: [6, 0, 10], kL: [10], fL: [40], tR: [-52, 0, 26], kR: [82], fR: [30] },
    hero: { hip: [-2, 8, 0], sp: [-3], ch: [-6, 4, 0], nk: [0], hd: [20, -8, 0], aL: [6, 0, 20], eL: [-30], aR: [-164, 0, 8], eR: [-10], wR: [0], tL: [-6, 0, 12], kL: [6], fL: [0], tR: [4, 0, 12], kR: [4], fR: [0] },
  };
  P.end = { ...P.lift, hd: [4, 22, 0], ch: [-4, 10, 0], tR: [4, 0, 9], kR: [4], aL: [4, 0, 17], aR: [4, 0, 17] };

  // shot path of the ball (curling into the top corner)
  const S0 = new V3(1.2, 0.12, 30), GO = new V3(-2.9, 2.02, 53.9);
  const flight = (u) => { const p = S0.clone().lerp(GO, u); p.x += Math.sin(clamp01(u) * Math.PI) * 3.1; p.y += Math.sin(clamp01(u) * Math.PI) * 1.05; return p; };
  const T = { eye: 2.6, burst: 4.3, side: 5.05, duel: 7.1, vis: 9.75, wind: 11.15, imp: 13.0, fly: 13.45, net: 14.85, title: 16.0, end: 17.5, dur: 20.5 };

  const shots = [
    [0, (t) => { // 1. waiting under the floodlights
      const k = io(ph(0, 2.6, t)), up = io(ph(1.75, 2.3, t)); put(H, mix(P.stand, P.lift, up), { x: 0, z: 18, yaw: 14 }, { face: up > 0.5 ? "focus" : "closed", wind: [0.075, 0.005, -0.02], amp: 1, glow: up * 0.25 });
      H.root.position.y = 0; ground(H); const f = foot(H, "R"); ball(f.x + 0.0, 0.115, f.z + 0.05, 0.3);
      look(L3([-1.9, 0.22, 21.6], [-0.75, 0.42, 20.35], k), L3([0.1, 1.15, 18], [0.05, 1.22, 18], k), L(46, 42, k), L(-7, -3, k), 0.006); F.vig = 0.75; F.fade = 1 - ph(0, 0.35, t); F.bars = 0.09; F.tint = "#c9d8ff"; F.bloom = 1; dust(t, [0, 0, 18.4]);
      if (up > 0) { F.aura = up * 0.0; } }],
    [T.eye, (t) => { // 2. the eyes open
      const s = t - T.eye, op = L(0.13, 1.02, EZ.snap(ph(0.35, 0.62, s))) - 0.05 * Math.sin(ph(0.62, 0.9, s) * 3.14), gl = EZ.out(ph(0.75, 1.1, s)); eyes.mesh.visible = true; eyes.draw(Math.floor(t * 12) / 12, op, gl);
      const z = L(1.04, 1.13, ph(0, 1.2, s)) + EZ.in(ph(1.2, 1.7, s)) * 5; eyes.uZ.value.set(L(0.5, 0.745, ph(0.6, 1.3, s)), 0.47, z, -0.05);
      F.vig = 0.7; F.bars = L(0.2, 0.12, ph(0.3, 0.6, s)); F.ink = 0; F.aura = gl; F.auraLen = 0.1 + 0.16 * gl; F.auraDir = [0.5, 1]; F.tint = gl > 0 ? "#c4dcff" : "#a9b8e8"; F.flash = 0.8 * (1 - ph(0.75, 0.9, s)) * (s > 0.75) + EZ.in(ph(1.45, 1.7, s)); F.shake = [nz(t, 1) * 0.004 * gl, nz(t, 2) * 0.004 * gl]; F.ca = gl * 0.006; F.bloom = 0.7; }],
    [T.burst, (t) => { // 3. explosive start
      const s = t - T.burst, tq = q12(s), go = EZ.in(ph(0.22, 0.75, s)); put(H, seq(tq, [[0, P.crouch], [0.2, P.crouch], [0.36, P.launch, "snap"], [0.8, run(0.8, 1.1, 26)]]), { x: -0.1, z: 18 + go * 2.6, air: Math.sin(ph(0.25, 0.75, s) * 3.14) * 0.12, yaw: -8 }, { wind: [0, 0.03, -0.11], amp: 1.2, glow: 0.7, face: "focus" });
      ball(0.35, 0.115, 19.1 + EZ.out(ph(0.2, 0.75, s)) * 2.2, s * 20); look([0.75, 0.3, 21.7 + go * 0.5], [0.05, 0.85, 18.5], 58, 9, 0.02 + 0.03 * go);
      wave(ph(0.18, 0.65, s), 0, 18, 3.6); W.debris.visible = true; W.setDebris([0, 0.02, 17.8], s - 0.18, { pow: 4, up: 7, dir: [0, 0, -3] }); F.aura = 1; F.auraLen = 0.26; F.auraDir = [-0.1, 1]; F.dark = 0.55; F.radial = 0.75 * (s > 0.18); F.radC = scr(0, 1, 18.5); F.radIn = 0.42; F.radCol = "#bfeaff"; F.flash = 1 - ph(0, 0.12, s); F.ca = 0.012 * go; F.bars = 0.06; }],
    [T.side, (t) => { // 4. sprint, tracking shot
      const s = t - T.side, z = 20 + s * 9, tq = q12(s), p = tq * 1.75 + 0.1; put(H, run(p, 1.08, 24), { x: 0, z, air: Math.abs(Math.sin((p + 0.05) * 6.283)) * 0.07 }, { wind: [0, 0.015, -0.12], amp: 1.15, glow: 0.35, key: [-0.6, 0.65, 0.45] });
      const b = (s * 1.75) % 1, bz = z + 0.85 + Math.sin(b * 6.283) * 0.28; ball(-0.12, 0.115, bz, s * 34);
      const k = ph(0, 2, s); look([-3.5 + Math.sin(k * 3) * 0.3, L(0.45, 0.95, io(k)), z + L(1.5, -0.35, io(k))], [0, 0.93, z + L(0.35, 0.45, k)], L(46, 40, k), L(-4, 4, k), 0.018); G.uMove.value = 1; F.side = 0.62; F.sideY = -0.02; F.aura = 0.95; F.auraLen = 0.17; F.auraDir = [-1, 0.16]; F.bars = 0.06; W.debris.visible = true; const u = (s * 1.75 * 2) % 1; W.setDebris([-0.05, 0.02, z - 0.35 - u * 0.4], u * 0.4, { pow: 1.2, up: 4, size: 0.5, dir: [0, 0, -3], spread: 0.05 }); F.ca = 0.004; F.flash = 0.7 * (1 - ph(0, 0.1, s)); }],
    [T.duel, (t) => { // 5. two defenders beaten
      const s0 = t - T.duel, w = (x) => x < 0.6 ? x : x < 1.05 ? 0.6 + (x - 0.6) * 0.36 : x < 1.6 ? 0.762 + (x - 1.05) * 1.15 : x < 2.05 ? 1.3945 + (x - 1.6) * 0.5 : 1.6195 + (x - 2.05) * 1.1, s = w(s0), sq = w(q12(s0));
      const hx = (u) => L(0, 1.35, io(ph(0.45, 0.85, u))) + L(0, -2.5, io(ph(1.05, 1.42, u))), hz = (u) => 22 + u * 5.6;
      const pose = (u) => seq(u, [[0, run(0.7, 1, 18)], [0.18, run(0.95, 1, 18)], [0.38, run(1.2, 1, 16)], [0.52, P.cutR], [0.74, P.cutL, "snap"], [0.95, run(0.35, 1, 18)], [1.02, run(0.62, 1, 18)], [1.15, P.cutL], [1.34, P.cutR, "snap"], [1.6, run(0.85, 1, 22)], [2.0, run(1.2, 1, 22)], [2.4, run(1.8, 1.1, 24)]]);
      const X = hx(s), Z = hz(s); put(H, pose(sq), { x: X, z: Z, yaw: (hx(s + 0.05) - hx(s - 0.05)) * 60 }, { wind: [-(hx(s + 0.05) - hx(s - 0.05)) * 0.3, 0.01, -0.09], amp: 1, glow: 0.3 });
      const f1 = ph(0.42, 0.95, s) * (1 - ph(0.95, 1.15, s)), f2 = ph(1.05, 1.4, s) * (1 - ph(1.45, 1.75, s)), gv = f1 + f2 > 0.05; ghosts.forEach((g, i) => { if (!gv) return; const u = s - 0.075 * (i + 1); g.grp.visible = true; applyPose(g, pose(w(q12(s0)) - 0.075 * (i + 1)), { x: hx(u), z: hz(u) - 0.05, yaw: 0 }); g.U.uTime.value = t; g.U.uWind.value.set(0, 0, -0.08); });
      const ld = 0.55; ball(X + L(0.12, 0, 0) + (hx(s + 0.09) - X) * 1.2, 0.115, Z + ld + 0.12 * Math.sin(s * 14), s * 30);
      const a = ph(0.0, 0.62, s); put(A, seq(sq, [[0, run(0.3, 1, 16)], [0.3, run(0.7, 1, 16)], [0.55, P.lungeA], [0.8, P.lungeA], [1.05, P.beaten]]), { x: L(-0.3, 0.05, a) + 0.0, z: L(31, 25.9, EZ.out(a)) - ph(0.62, 1.2, s) * 0.5, yaw: 180 + ph(0.75, 1.1, s) * 50 }, { face: s > 0.68 ? "shock" : "focus", wind: [0, 0, 0.06] });
      const b = ph(0.6, 1.34, s); put(B, seq(sq, [[0.5, run(0.1, 1, 16)], [0.8, run(0.5, 1, 16)], [1.1, run(0.9, 1, 16)], [1.36, P.lungeA], [1.55, P.lungeA], [1.8, P.beaten]]), { x: L(1.9, 1.6, b), z: L(35, 29.7, EZ.out(b)) - ph(1.4, 1.9, s) * 0.5, yaw: 180 + ph(1.55, 1.9, s) * 50 }, { face: s > 1.5 ? "shock" : "focus", wind: [0, 0, 0.06] });
      const c = ph(0, 2.1, s); look([L(-2.4, -1.5, io(c)) + X * 0.35, L(0.55, 0.85, c), Z + L(4.3, 3.0, c)], [X * 0.75 + 0.15, 0.95, Z + 0.35], L(48, 54, c), L(6, -8, io(c)), 0.012);
      const slow = (ph(0.6, 0.72, s0) * (1 - ph(1.0, 1.1, s0))) + (ph(1.6, 1.7, s0) * (1 - ph(2.0, 2.1, s0))); F.dark = slow * 0.6; F.radial = slow * 0.4; F.radC = scr(X, 1, Z); F.radIn = 0.55; F.radCol = "#9fd8ff"; F.aura = 0.9; F.auraLen = 0.12 + slow * 0.05; F.auraDir = [-(hx(s + 0.05) - hx(s - 0.05)) * -2.5, 1]; F.bars = 0.06; F.ca = slow * 0.006; W.debris.visible = true; const sd = s < 1.2 ? s - 0.56 : s - 1.36; W.setDebris([s < 1.2 ? 0.1 : 1.3, 0.02, s < 1.2 ? hz(0.56) : hz(1.36)], sd, { pow: 2.5, up: 4.5, size: 0.7 }); }],
    [T.vis, (t) => { // 6. he sees the line to goal
      const s = t - T.vis, k = io(ph(0, 1.4, s)); G.uVis.value = Math.max(0.02, ph(0, 1.2, s)); put(H, run(0.95 + q12(s) * 0.3, 1, 18), { x: 1.2, z: 29.3 }, { glow: 1, noShadow: true, wind: [0, 0, -0.06] }); ball(1.2, 0.115, 30, 0, 0.8);
      const D = [[A, -1.4, 34.5, 190], [B, 3.6, 36.5, 200], [K, -0.4, 51.6, 180]]; D.forEach(([c, x, z, y], i) => { put(c, i === 2 ? P.kready : P.lungeA, { x, z, yaw: y }, { tint: 0.3, noShadow: true, amp: 0.2 }); W.rings[i].visible = true; W.rings[i].position.set(x, 0.03, z); W.rings[i].scale.setScalar(EZ.snap(ph(0.12 + i * 0.1, 0.35 + i * 0.1, s)) + 0.001); W.rings[i].U.uK.value.set("#ff2743"); });
      W.rings[3].visible = true; W.rings[3].position.set(1.2, 0.03, 29.5); W.rings[3].U.uK.value.set("#22b4ff"); W.rings[3].scale.setScalar(1.1);
      W.pathM.visible = true; W.setPath((u) => flight(u), 0.2); W.pathU.uGrow.value = EZ.io(ph(0.4, 1.05, s)); look(L3([-7.5, 11, 24], [-3.2, 6.2, 23], k), L3([0.5, 0, 38], [0, 0.6, 42], k), 48, L(-10, -4, k), 0.01); F.aura = 0.9; F.auraLen = 0.05; F.bloom = 1.1; F.vig = 0.9; F.ca = 0.004; F.bars = 0.06; F.flash = 0.8 * (1 - ph(0, 0.12, s)); }],
    [T.wind, (t) => { // 7. wind-up
      const s = t - T.wind, sl = s < 0.35 ? s * 1.1 : 0.385 + (s - 0.35) * 0.32, sq = s < 0.35 ? q12(s) * 1.1 : 0.385 + (q12(s) - 0.35) * 0.32, sw = EZ.in(ph(1.5, 1.85, s));
      put(H, mix(seq(sq, [[0, P.wind0], [0.36, P.windup, "out"], [0.9, { ...P.windup, kR: [122], tR: [72, 0, 20] }]]), P.hit, sw * 0.55), { x: 1.02, z: 29.35 + ph(0, 0.36, sl) * 0.4, air: 0, yaw: -8 }, { face: s > 0.45 ? "shout" : "focus", wind: [0.03, 0.05, -0.09], amp: 1.3, glow: 0.55 + 0.3 * ph(0.4, 1.4, s) }); ball(1.2, 0.115, 30, 0.6, ph(0.6, 1.6, s));
      const k = EZ.out(ph(0, 1.85, s)); look(L3([-1.7, 0.2, 32.3], [-0.95, 0.2, 31.7], k), L3([0.95, 0.95, 29.6], [0.9, 1.02, 29.6], k), L(50, 60, k), L(9, 15, k), 0.01 + 0.03 * ph(0.5, 1.8, s));
      F.dark = 0.8; F.aura = 1; F.auraLen = L(0.18, 0.42, ph(0.2, 1.5, s)); F.auraDir = [0.12, 1]; F.radial = 0.5 * ph(0.35, 0.6, s); F.radC = scr(1, 1.1, 29.6); F.radIn = 0.5; F.radCol = "#4fc0ff"; wave(((s * 1.6) % 1) * (s > 0.4 ? 1 : 0), 1, 29.6, 3.2); W.debris.visible = true; W.setDebris([1, 0.0, 29.6], Math.max(0, s - 0.3) * 0.8, { pow: 1.6, up: 2.6, float: 1, drag: 0.6, spread: 1.4 }); F.bars = 0.06; F.ca = 0.005 + 0.012 * sw; F.vig = 0.8; F.flash = ph(1.76, 1.85, s) * 0.6; }],
    [T.imp, (t) => { // 8. impact frames
      const s = t - T.imp, f = Math.floor(s * 24 + 0.01); put(H, mix(P.hit, P.follow, EZ.out(ph(0.2, 0.45, s)) * 0.35), { x: 1.02, z: 29.72, yaw: -6 }, { face: "shout", wind: [0, 0.02, -0.12], amp: 1.4, glow: f > 6 ? 1 : 0 }); const u = Math.max(0, s - 0.25) * 0.5, b = flight(u), sq = s < 0.25 ? [1.25, 1.2, 0.62] : [0.85, 0.85, 1.7]; const ft = foot(H, "R"); if (s < 0.25) b.set(ft.x + 0.02, Math.max(0.13, ft.y + 0.04), ft.z + 0.24); ball(b.x, b.y, b.z, 0.5, 1, sq);
      look([2.35, 0.3, 30.75], [1.12, L(0.42, 0.5, ph(0, 0.45, s)), 29.98], 50, 14, 0.03); F.impact = [1, 1, 2, 2, 3, 1, 0, 0, 0, 0, 0][f] ?? 0; F.radial = f < 6 ? 0 : 1; F.radC = scr(ft.x, ft.y, ft.z); F.radIn = 0.2; F.radCol = "#dff6ff"; F.aura = f > 5 ? 1 : 0; F.auraLen = 0.4; F.auraDir = [-0.8, 0.5]; F.dark = 0.8; F.ink = 1.0; wave(ph(0.2, 0.5, s), b.x, 29.9, 2.6); W.debris.visible = true; W.setDebris([1.2, 0.05, 29.9], s * 0.8 + 0.02, { pow: 5, up: 4, dir: [0, 1, 3] }); F.shake = [nz(t, 1) * 0.02, nz(t, 2) * 0.02]; F.flash = f === 6 ? 1 : 0; if (F.impact) { F.radial = 0; } }],
    [T.fly, (t) => { // 9. chasing the ball
      const s = t - T.fly, u = 0.05 + 0.8 * Math.pow(ph(0, 1.4, s), 0.92), p = flight(u), e = io(ph(0, 1.4, s)); ball(p.x, p.y, p.z, t * 40, 0.9, [0.95, 0.95, 1.18]); W.trail.visible = true; W.setTrail((x) => flight(Math.max(-0.05, x)), u, L(0.07, 0.15, e), 0.1);
      put(A, P.beaten, { x: 0.6, z: 35, yaw: 190 }, { face: "shock" }); put(B, P.lungeA, { x: 5.6, z: 39.5, yaw: 215 }, { face: "shock" }); const kd = ph(0.75, 1.4, s); put(K, seq(q12(s), [[0, P.kready], [0.75, P.kready], [1.05, mix(P.kready, P.kdive, 0.6)], [1.4, P.kdive]]), { x: L(0.2, -0.7, kd), z: 51.9, yaw: 180, roll: -kd * 40, y: null, air: kd * 0.35 });
      const c = flight(u - 0.115), o = flight(u + 0.25); look([c.x + L(1.3, 0.8, e), c.y + L(0.0, 0.62, e), c.z + L(-0.2, 0.6, e)], [L(p.x, o.x, 0.45), L(p.y, o.y, 0.35), o.z], L(62, 54, e), L(-14, 10, e), 0.03); F.radial = 0.55; F.radC = scr(p.x, p.y, p.z); F.radIn = 0.5; F.radCol = "#d5f2ff"; G.uMove.value = 0.8; F.ca = 0.014; F.bars = 0.06; F.flash = 0.9 * (1 - ph(0, 0.12, s)); F.dark = 0.0; }],
    [T.net, (t) => { // 10. fingertips, then the net
      const s = t - T.net, m = s < 0.22 ? s * 1.6 : s < 0.62 ? 0.352 + (s - 0.22) * 0.28 : 0.464 + (s - 0.62) * 1.5, u = 0.83 + 0.17 * ph(0, 0.52, m) , p = flight(u), hit = ph(0.52, 0.62, m), d = Math.max(0, m - 0.52); G.uHit.value.copy(flight(1)); G.uBulge.value = hit * Math.exp(-d * 1.1); p.z += G.uBulge.value * 0.9; if (hit) p.y -= d * d * 1.2;
      ball(p.x, p.y, p.z, t * 30, 1 - hit * 0.7); W.trail.visible = u < 1 || d < 0.15; W.setTrail((x) => flight(x), u, 0.13, 0.12);
      const k = ph(0, 0.5, m); put(K, mix(P.kdive, { ...P.kdive, tR: [-20, 0, 20], kR: [50] }, k), { x: L(-0.3, -1.15, EZ.out(k)), z: 52.15, yaw: 180, roll: -L(48, 66, k), y: L(0.62, 0.72, Math.sin(k * 2.6)) - d * 0.9 }, { face: "focus", wind: [0.06, 0, 0], key: [0.3, 0.7, 0.6] });
      look(L3([0.6, 0.75, 58.6], [0.1, 0.95, 57.8], ph(0, 1.15, s)), [-1.7, 1.45, 52.4], 46, L(8, 4, s), 0.012 + 0.07 * hit * Math.exp(-d * 6)); const sl = ph(0.2, 0.3, s) * (1 - ph(0.6, 0.66, s)); F.dark = 0; F.radial = 0.35 * sl + 0.5 * hit * (1 - ph(0.1, 0.4, d)); F.radC = scr(p.x, p.y, p.z); F.radIn = 0.4; F.radCol = "#e8f8ff"; F.flash = hit > 0 ? 0.95 * (1 - ph(0.02, 0.2, d)) : 0; F.impact = 0; F.bars = 0.06; F.ca = 0.004 + 0.02 * hit * (1 - ph(0, 0.3, d)); W.debris.visible = hit > 0; W.setDebris([p.x, p.y, p.z], d * 1.2, { pow: 4, up: 3, float: 0.6, size: 0.6 }); }],
    [T.title, (t) => { // 11. GOOOL
      const s = t - T.title, k = EZ.snap(ph(0, 0.3, s)); put(H, { ...P.hero, eR: [-10 + nz(q12(t), 1) * 4] }, { x: 0, z: 18, yaw: 0 }, { face: "shout", wind: [0.07, 0.04, 0], amp: 1.2, glow: 0.5 }); look([1.25, 0.35, L(21.6, 20.75, k)], [-1.3, 1.3, 18], L(60, 50, k), -8, 0.006 + 0.03 * (1 - k)); F.dark = 1; F.aura = 1; F.auraLen = 0.3; F.auraDir = [0.2, 1]; F.radial = 0.6; F.radC = scr(0, 1.3, 18); F.radIn = 0.3; F.radCol = "#1168ff"; F.halft = 0.5; F.flash = 1 - ph(0, 0.14, s); F.shake = [nz(t, 1) * 0.01 * (1 - ph(0.1, 0.5, s)), nz(t, 2) * 0.012 * (1 - ph(0.1, 0.5, s))]; }],
    [T.end, (t) => { // 12. calm after
      const s = t - T.end, k = io(ph(0, 3, s)), h = io(ph(0.7, 1.25, s)); put(H, mix({ ...P.end, hd: [24, -10, 0] }, P.end, h), { x: 0, z: 45.5, yaw: 188 }, { face: h > 0.5 ? "grin" : "focus", wind: [0.06, 0.0, 0.02], amp: 0.85, glow: L(0.5, 0.2, k), key: [-0.5, 0.7, -0.6] }); H.root.position.y = 0; ground(H); ball(-1.5, 0.115, 53.6, 1);
      look(L3([-1.15, 0.95, 42.9], [-0.7, 1.42, 43.75], k), L3([-0.5, 1.22, 45.5], [-0.4, 1.42, 45.5], k), L(46, 42, k), L(5, 2, k), 0.004); F.aura = 0.85 * (1 - ph(0.2, 2.2, s)); F.auraLen = 0.09; F.vig = 0.75; F.tint = "#cddcff"; F.bars = 0.09; F.fade = ph(2.45, 2.95, s); F.flash = 0.6 * (1 - ph(0, 0.2, s)); F.bloom = 1; W.debris.visible = true; W.setDebris([0, 2.6, 47], 1.2 + s * 0.5, { pow: 4, up: 0.35, float: 0.93, drag: 0.35, size: 0.55, spread: 3 }); }],
  ];
  const q12 = (x) => Math.floor(x * 12 + 1e-4) / 12;
  const wave = (k, x, z, r) => { W.wave.visible = k > 0 && k < 1; W.sw.uK.value = k; W.wave.position.set(x, 0.04, z); W.wave.scale.setScalar(r); };
  const dust = (t, o) => { W.debris.visible = true; W.setDebris([o[0] - 2 + t * 0.5, 0.1, o[2]], 1.5 + t * 0.25, { pow: 2, up: 0.9, float: 1, drag: 0.4, size: 0.35, spread: 2 }); };
  const foot = (ch, s) => new V3(0, -0.05, 0.08).applyMatrix4(ch.B["ft" + s].matrixWorld);
  const ground = (ch) => { ch.root.updateMatrixWorld(true); let low = 9; const p = new V3(); for (const b of [[0, -0.085, 0.13], [0, -0.085, -0.06]]) low = Math.min(low, p.set(...b).applyMatrix4(ch.B.ftL.matrixWorld).y); ch.root.position.y -= low; ch.root.updateMatrixWorld(true); };

  const render = (t) => {
    t = Math.min(Math.max(0, t), T.dur - 0.001); now = t; let i = shots.length - 1; while (i > 0 && t < shots[i][0] - 1e-6) i--;
    post.reset(); all.concat(ghosts).forEach((c) => (c.grp.visible = false)); eyes.mesh.visible = W.ball.visible = W.blob.visible = W.trail.visible = W.pathM.visible = W.wave.visible = W.debris.visible = false; W.rings.forEach((r) => (r.visible = false));
    G.uT.value = t; G.uVis.value = 0; G.uMove.value = 0; G.uBulge.value = 0; ghosts.forEach((g) => (g.U.uGhost.value = 1));
    shots[i][1](t); cam.updateMatrixWorld(); F.heroZ = H.grp.visible && !eyes.mesh.visible ? -new V3().setFromMatrixPosition(H.B.hips.matrixWorld).applyMatrix4(cam.matrixWorldInverse).z : 0; W.env.visible = !eyes.mesh.visible; post.render(scene, cam, t);
  };
  render(0); return render;
}
