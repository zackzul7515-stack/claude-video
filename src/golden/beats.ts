import * as THREE from 'three';
import {Reflector} from 'three/examples/jsm/objects/Reflector.js';
import {Beat, Ctx, lights} from './engine';
import {backdrop, beadGeo, beanGeo, beanMat, BOX, clamp, flowerGeo, goldMat, instanced, leafGeo, leafMat, lerp, makeBox, makeCup, makeEnv, O, plasterBump, put, rng, smooth, wob} from './kit';

const Y = new THREE.Vector3(0, 1, 0);

/* 1 ── sunlit stone, leaf shadows; the box lifts off */
export const beatStone = ({renderer, maps}: Ctx): Beat => {
  const scene = new THREE.Scene(), r = rng(11);
  scene.environment = makeEnv(renderer, 0x4a3d30, [{pos: [-4, 3, 3], size: [3, 5], color: 0xffe6c0, power: 5}, {pos: [5, 2, 2], size: [1.2, 5], color: 0xffd9a8, power: 3}]);
  scene.environmentIntensity = 0.75;
  const L = lights(scene, [-4.6, 4.3, 5.4], 0xffddb0, 8.2, 0.11, [0xe2d2bd, 1.7], 3.1);
  L.key.target.position.set(0.1, 0.4, -0.5);
  const plaster = (rep: number, k: number, color: number) => new THREE.MeshStandardMaterial({color, roughness: 0.92, bumpMap: plasterBump(3, rep), bumpScale: k});
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(9, 8), plaster(3, 2.5, 0xb89f84)); wall.position.set(0, 2, -1.5); wall.receiveShadow = true;
  const fg = new THREE.PlaneGeometry(9, 7, 120, 90); fg.rotateX(-Math.PI / 2);
  const fp = fg.attributes.position; for (let i = 0; i < fp.count; i++) fp.setY(i, 0.022 * wob(fp.getX(i) * 1.6, fp.getZ(i) * 1.6)); fg.computeVertexNormals();
  const floor = new THREE.Mesh(fg, plaster(6, 3, 0xcdb79c)); floor.position.set(0, -0.25, 1.5); floor.receiveShadow = true;
  const sg = new THREE.CylinderGeometry(0.66, 0.69, 0.25, 200, 14); const sp = sg.attributes.position;
  for (let i = 0; i < sp.count; i++) { // chipped limestone edge
    const x = sp.getX(i), y = sp.getY(i), z = sp.getZ(i), a = Math.atan2(z, x), rad = Math.hypot(x, z);
    if (rad > 0.6) { const chip = 1 + 0.03 * wob(a * 3, y * 9) + 0.02 * wob(a * 11, y * 26, 2) - (y > 0.1 ? 0.018 + 0.02 * Math.abs(wob(a * 7, 1)) : 0); sp.setX(i, x * chip); sp.setZ(i, z * chip); }
  }
  sg.computeVertexNormals();
  const suv = sg.attributes.uv; for (let i = 0; i < sp.count; i++) { const a = Math.atan2(sp.getZ(i), sp.getX(i)); if (Math.hypot(sp.getX(i), sp.getZ(i)) > 0.6 && sg.attributes.normal.getY(i) < 0.8) suv.setXY(i, Math.abs(a) * 0.66, sp.getY(i)); else suv.setXY(i, sp.getX(i), sp.getZ(i)); }
  const stone = new THREE.Mesh(sg, plaster(1.6, 4, 0xdccdb6)); stone.position.y = -0.125; stone.castShadow = stone.receiveShadow = true;
  scene.add(wall, floor, stone);
  const box = makeBox(maps); scene.add(box.group);
  const cup = makeCup(); cup.group.scale.setScalar(0.36); cup.group.position.set(0.5, -0.245, 0.72); cup.group.rotation.y = -0.6; scene.add(cup.group);
  // beans on the ground, some of them on the stone
  const n = 95, beans = instanced(beanGeo(), beanMat(), n); scene.add(beans);
  for (let i = 0; i < n; i++) {
    const on = i < 14, a = r() * 6.28, d = on ? 0.4 + r() * 0.17 : 0.76 + Math.pow(r(), 1.5) * 0.95, x = Math.cos(a) * d, z = Math.sin(a) * d + (on ? 0 : 0.25);
    const hidden = Math.hypot(x - 0.5, z - 0.72) < 0.31 || (!on && Math.hypot(x, z) < 0.72);
    O.position.set(x, (on ? 0 : -0.25) + 0.018, z); O.rotation.set((r() - 0.5) * 0.8 + (r() > 0.5 ? Math.PI : 0), r() * 6.28, (r() - 0.5) * 0.5); O.scale.setScalar(hidden ? 0 : 0.062 + r() * 0.018); put(beans, i);
  }
  // vase with a coffee branch, left
  const vase = new THREE.Mesh(new THREE.LatheGeometry(new THREE.SplineCurve([[0.001, 0], [0.16, 0], [0.27, 0.16], [0.29, 0.34], [0.2, 0.52], [0.13, 0.6], [0.16, 0.66], [0.13, 0.65], [0.1, 0.58]].map((p) => new THREE.Vector2(p[0], p[1]))).getPoints(40), 60), plaster(2, 3, 0xe5d8c4));
  vase.position.set(-0.86, -0.25, -0.62); vase.castShadow = vase.receiveShadow = true; scene.add(vase);
  const branches = (root: THREE.Vector3, stems: number, len: number, leaf: number, seed: number, mats: [THREE.Material, THREE.Material], parent: THREE.Object3D, lean: THREE.Vector3) => {
    const q = rng(seed), per = 18, lv = instanced(leafGeo(), mats[0], stems * per); parent.add(lv); let k = 0;
    for (let s = 0; s < stems; s++) {
      const dir = new THREE.Vector3((q() - 0.5) * 1.5, 1, (q() - 0.5) * 1.1).add(lean).normalize(), l = len * (0.65 + q() * 0.5);
      const c = new THREE.QuadraticBezierCurve3(root.clone(), root.clone().addScaledVector(dir, l * 0.55), root.clone().addScaledVector(dir, l).add(new THREE.Vector3(dir.x * 0.3 * l, -0.12 * l, dir.z * 0.3 * l)));
      const tube = new THREE.Mesh(new THREE.TubeGeometry(c, 20, 0.007, 6), mats[1]); tube.castShadow = true; parent.add(tube);
      for (let i = 0; i < per; i++) {
        const u = 0.28 + 0.72 * (Math.floor(i / 2) / (per / 2 - 1)), p = c.getPoint(u), tan = c.getTangent(u), side = new THREE.Vector3().crossVectors(tan, new THREE.Vector3(0.2, 0.1, 1)).normalize().applyAxisAngle(tan, Math.floor(i / 2) * 1.4).multiplyScalar(i % 2 ? 1 : -1);
        O.position.copy(p); O.quaternion.setFromUnitVectors(Y, side.multiplyScalar(0.9).addScaledVector(tan, 0.55).normalize()); O.rotateY(q() * 2 - 1); O.scale.setScalar(leaf * (0.7 + q() * 0.5) * (1.1 - 0.4 * u)); put(lv, k++);
      }
    }
  };
  const bark = new THREE.MeshStandardMaterial({color: 0x4b3420, roughness: 0.9});
  branches(new THREE.Vector3(-0.86, 0.3, -0.62), 9, 1.25, 0.27, 5, [leafMat(), bark], scene, new THREE.Vector3(0.12, 0.1, 0.1));
  // off-screen window frame and foliage: invisible, but they shape the sunlight
  const ghost = new THREE.MeshBasicMaterial({colorWrite: false, depthWrite: false, side: THREE.DoubleSide}), gobo = new THREE.Group();
  gobo.position.copy(L.keyPos).multiplyScalar(0.5).add(L.key.target.position); gobo.lookAt(L.keyPos.clone().add(L.key.target.position));
  const bar = (x: number, y: number, w: number, h: number) => { const b = new THREE.Mesh(new THREE.PlaneGeometry(w, h), ghost); b.position.set(x, y, 0); b.castShadow = true; gobo.add(b); };
  bar(-2.55, 0, 3, 8); bar(2.35, 0, 2.4, 8); bar(0, 2.6, 8, 2.6); bar(0, -2.5, 8, 2.4); bar(0.62, 0, 0.07, 6); bar(0, 1.05, 6, 0.06);
  scene.add(gobo);
  branches(new THREE.Vector3(1.75, -0.95, 0.2), 5, 1.2, 0.36, 21, [ghost, ghost], gobo, new THREE.Vector3(-0.75, 0, 0));
  branches(new THREE.Vector3(-1.5, 1.5, 0.2), 3, 0.8, 0.34, 33, [ghost, ghost], gobo, new THREE.Vector3(0.7, -1.7, 0));
  const nd = 90, dust = instanced(beadGeo(), goldMat(), nd); scene.add(dust); const ds = Array.from({length: nd}, () => [r(), r(), r(), r()]);
  return {scene, ...L, update: (t) => {
    const k = Math.max(0, t - 0.55) / 1.66, y = 1.02 * Math.pow(k, 2.3);
    box.group.position.set(0, 0.5 + y, 0); box.group.rotation.set(0.05 * k * k, -0.3 + 0.32 * smooth(0.3, 2.3, t), -0.05 * k * k);
    gobo.rotation.z = Math.atan2(0, 1) + 0.012 * Math.sin(t * 1.5);
    ds.forEach((d, i) => { const s = clamp((t - 0.7 - d[0] * 0.8) / 1.1), a = d[1] * 6.28 + s * 2; O.rotation.set(0, 0, 0); O.position.set(Math.cos(a) * (0.12 + d[2] * 0.3), y * (0.15 + d[3] * 0.85) - 0.02 + 0.05 * s, Math.sin(a) * (0.1 + d[2] * 0.22)); O.scale.setScalar(s > 0 ? 0.003 + 0.009 * d[2] * d[2] : 0); put(dust, i); });
    dust.instanceMatrix.needsUpdate = true;
    const up = 0.78 * Math.pow(k, 2.0);
    return {pos: [0.12 - 0.12 * t * 0.4, 0.62 + up * 0.7, 5.6 - 0.22 * t - 0.35 * k * k], look: [0, 0.5 + up, 0], fov: 28, focus: 5.3 - 0.22 * t, lens: 0.035, exposure: 1.0};
  }};
};

const studio = (renderer: THREE.WebGLRenderer) => makeEnv(renderer, 0x17100a, [
  {pos: [-5, 1.5, 3], size: [1.6, 8], color: 0xfff0d8, power: 9}, {pos: [5, 2, -1.5], size: [1.4, 8], color: 0xffb765, power: 11},
  {pos: [0, 6, 1.5], size: [5, 2.2], color: 0xffe9cc, power: 5}, {pos: [3.4, 3.5, 5], size: [0.7, 3], color: 0xffe0b8, power: 1.8}]);

/* 2 ── tilted macro, golden beads on the pack */
export const beatMacro = ({renderer, maps}: Ctx): Beat => {
  const scene = new THREE.Scene(), r = rng(5), bg = backdrop(scene);
  scene.environment = studio(renderer); scene.environmentIntensity = 0.75;
  const L = lights(scene, [-3, 4, 6], 0xfff0dc, 2.3, 0.7, [0xffe2c0, 0.8], 1.1);
  const box = makeBox(maps); scene.add(box.group);
  const n = 620, beads = instanced(beadGeo(), goldMat(), n); box.group.add(beads);
  // keep-out areas so the wording on the pack stays readable (x, y in face units, 0..1 from bottom left)
  const text = [[0.05, 0.54, 0.95, 0.64], [0.2, 0.45, 0.8, 0.54], [0.33, 0.73, 0.67, 0.99], [0.78, 0.37, 1, 0.52], [0.25, 0.03, 0.75, 0.12], [0.76, 0, 1, 0.16], [0.42, 0.18, 0.58, 0.3]];
  const spots = Array.from({length: n}, (_, i) => {
    const front = i < 440; let u = r(), v = r(); for (let k = 0; k < 6 && front && text.some((q) => u > q[0] && v > q[1] && u < q[2] && v < q[3]); k++) { u = r(); v = r(); }
    const blocked = front && text.some((q) => u > q[0] && v > q[1] && u < q[2] && v < q[3]);
    return {front, u, v, s: blocked ? 0 : 0.0022 + 0.0105 * Math.pow(r(), 5), slip: r() < 0.07 ? r() : 0, side: i % 2 ? 1 : -1, b: r()};
  });
  const nf = 46, fl = instanced(beadGeo(), goldMat(), nf), nb = 9, bn = instanced(beanGeo(), beanMat(), nb); scene.add(fl, bn);
  const F = Array.from({length: nf + nb}, () => [r(), r(), r(), r()]);
  return {scene, ...L, update: (t) => {
    const out = smooth(1.5, 2.8, t);
    bg.a.value.setRGB(0.46, 0.33, 0.22).lerp(new THREE.Color(0.075, 0.042, 0.022), out); bg.b.value.setRGB(0.17, 0.1, 0.055).lerp(new THREE.Color(0.006, 0.003, 0.002), out); bg.c.value.set(-0.5, -0.5); bg.k.value = 2;
    box.group.rotation.set(-0.12 + 0.05 * t, lerp(-0.75, 0.22, 1 - Math.exp(-t * 1.25)) + 0.1 * out, -0.42 + 0.03 * t + 0.1 * out, 'ZYX');
    box.group.position.set(-0.03, lerp(-0.05, 0.02, t / 3.4) + 0.34 * out, 0);
    scene.environmentRotation.y = -0.5 + t * 0.42;
    spots.forEach((s, i) => {
      const v = s.v - s.slip * 0.09 * t, z = s.s * 0.35, e = 0.985;
      if (s.front) O.position.set((s.u - 0.5) * BOX.w * e, (v - 0.5) * e, BOX.d / 2 + z); else O.position.set(s.side * (BOX.w / 2 + z), (v - 0.5) * e, (s.u - 0.5) * BOX.d * e);
      O.rotation.set(0, 0, 0); if (s.front) O.scale.set(s.s, s.s * (1 + s.slip * 0.7), s.s * 0.62); else O.scale.set(s.s * 0.62, s.s * (1 + s.slip * 0.7), s.s); if (v < 0.01) O.scale.setScalar(0); put(beads, i);
    });
    beads.instanceMatrix.needsUpdate = true;
    F.forEach((f, i) => {
      const bean = i >= nf, a = f[0] * 6.28 + t * 0.12, d = 0.52 + f[1] * 0.5;
      O.position.set(Math.cos(a) * d * 0.85, Math.sin(a) * d * 1.25 + 0.05 * t * (f[2] - 0.2), (f[3] - 0.45) * 1.5); O.rotation.set(f[1] * 6 + t * 0.7, f[2] * 6 + t * 0.5, f[3] * 6); O.scale.setScalar(bean ? 0.085 + f[1] * 0.05 : 0.004 + 0.016 * f[2] ** 3); put(bean ? bn : fl, bean ? i - nf : i);
    });
    fl.instanceMatrix.needsUpdate = bn.instanceMatrix.needsUpdate = true;
    const d = lerp(2.85, 2.68, t / 2.4) + 1.85 * out;
    return {pos: [0, 0, d], look: [0, 0, 0], fov: 28, focus: d - 0.24, lens: 0.022, exposure: 1.0};
  }};
};

/* 3 ── slow spin, latte ribbon and gold spiralling up */
export const beatSwirl = ({renderer, maps}: Ctx): Beat => {
  const scene = new THREE.Scene(), r = rng(8), bg = backdrop(scene);
  scene.environment = studio(renderer); scene.environmentIntensity = 0.8;
  const L = lights(scene, [-3, 4.5, 5], 0xffecd2, 2.0, 0.6, [0xffdcb4, 0.65], 1.5);
  const box = makeBox(maps); scene.add(box.group);
  const N = 260, M = 18, ribbon = (color: number) => {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array((N + 1) * (M + 1) * 3), 3)); const ix: number[] = [];
    for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const a = i * (M + 1) + j, b = a + M + 1; ix.push(a, a + 1, b, b, a + 1, b + 1); }
    g.setIndex(ix); const m = new THREE.Mesh(g, new THREE.MeshPhysicalMaterial({color, roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.04, side: THREE.DoubleSide})); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; scene.add(m); return m;
  };
  const latte = ribbon(0xd9a566), dark = ribbon(0x5a2a10), turns = 2.15;
  const path = (u: number, ph: number, t: number, o: THREE.Vector3) => { const a = ph + u * turns * 6.2832 - t * 0.9, R = 0.53 + 0.05 * Math.sin(u * 9 + ph) + 0.12 * smooth(0.75, 1.15, u); return o.set(Math.cos(a) * R, lerp(-0.78, 0.98, u) + 0.05 * Math.sin(a * 1.5 + t), Math.sin(a) * R * 0.92); };
  const P = new THREE.Vector3(), Q = new THREE.Vector3(), T = new THREE.Vector3(), A = new THREE.Vector3(), B = new THREE.Vector3();
  const shape = (m: THREE.Mesh, ph: number, head: number, len: number, w: number, t: number) => {
    const p = m.geometry.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i <= N; i++) {
      const s = i / N, u = head - len * (1 - s); path(u, ph, t, P); path(u + 0.004, ph, t, Q); T.subVectors(Q, P).normalize(); A.set(P.x, 0, P.z).normalize(); B.crossVectors(T, A).normalize();
      const env = Math.pow(Math.sin(Math.PI * Math.pow(s, 1.7)), 0.6), lump = 1 + 0.35 * Math.sin(u * 31 + ph) + 0.28 * Math.sin(u * 67 - t * 5 + ph), rad = w * Math.max(0, env) * lump * smooth(0, 0.2, t - 0.1);
      for (let j = 0; j <= M; j++) { const a = (j / M) * 6.2832, c = Math.cos(a) * rad * 0.42, d = Math.sin(a) * rad * 1.25; p.setXYZ(i * (M + 1) + j, P.x + A.x * c + B.x * d, P.y + A.y * c + B.y * d, P.z + A.z * c + B.z * d); }
    }
    p.needsUpdate = true; m.geometry.computeVertexNormals();
  };
  const n = 1500, beads = instanced(beadGeo(), goldMat(), n), nd = 260, drops = instanced(beadGeo(), latte.material as THREE.Material, nd), nb = 34, bn = instanced(beanGeo(), beanMat(), nb); scene.add(beads, drops, bn);
  const S = Array.from({length: n + nd + nb}, () => [r(), r() + r() - 1, r() + r() - 1, r(), r()]);
  return {scene, ...L, update: (t) => {
    bg.a.value.setRGB(0.2, 0.115, 0.06); bg.b.value.setRGB(0.01, 0.005, 0.003); bg.c.value.set(0, -0.35); bg.k.value = 1.5;
    box.group.rotation.set(0.02, lerp(-2.5, -0.16, smooth(-0.9, 2.7, t)) + 0.05 * t, 0); box.group.position.y = -0.02 + 0.03 * Math.sin(t * 1.3);
    scene.environmentRotation.y = 0.25 * Math.sin(t * 0.8);
    const head = lerp(0.02, 1.85, Math.pow(clamp(t / 3.5), 1.12));
    shape(latte, 0.4, head, 0.8, 0.05, t); shape(dark, 0.4 + 3.3, head - 0.06, 0.66, 0.026, t);
    S.forEach((s, i) => {
      const kind = i < n ? 0 : i < n + nd ? 1 : 2, ph = 0.4 + (s[3] > 0.5 ? 3.3 : 0), u = head - s[0] * 0.95 + 0.06; path(u, ph, t, P);
      const spread = (kind === 0 ? 0.13 : kind === 1 ? 0.06 : 0.1) * (0.4 + s[0] * 0.9), rr = Math.hypot(P.x, P.z), out = Math.max(rr * (1 + (s[1] * spread) / rr), 0.42) / rr;
      O.position.set(P.x * out, P.y + s[2] * spread * 1.3, P.z * out); O.rotation.set(s[1] * 9 + t * 2, s[2] * 9 + t * 1.4, s[4] * 6);
      const vis = smooth(0, 0.06, u + 0.02) * smooth(0, 0.35, t); O.scale.setScalar(vis * (kind === 0 ? 0.0022 + 0.0115 * s[4] ** 4 : kind === 1 ? 0.003 + 0.017 * s[4] ** 3 : 0.058 + 0.024 * s[4]));
      put(kind === 0 ? beads : kind === 1 ? drops : bn, kind === 0 ? i : kind === 1 ? i - n : i - n - nd);
    });
    beads.instanceMatrix.needsUpdate = drops.instanceMatrix.needsUpdate = bn.instanceMatrix.needsUpdate = true;
    const d = 4.75 - 0.16 * t;
    return {pos: [0, 0.02, d], look: [0, -0.2, 0], fov: 28, focus: d - 0.25, lens: 0.022, exposure: 1.05};
  }};
};

/* 4 ── bean island on dark coffee: the box melts into the cup and the coffee flowers open */
export const beatIsland = ({renderer, maps, w, h}: Ctx): Beat => {
  const scene = new THREE.Scene(), r = rng(77), bg = backdrop(scene);
  scene.environment = makeEnv(renderer, 0x120c08, [{pos: [-5, 3, 3], size: [2.5, 6], color: 0xffe8c8, power: 7}, {pos: [5, 2.5, -2], size: [2, 6], color: 0xffa953, power: 11}, {pos: [0, 7, 0], size: [5, 3], color: 0xe8d8ff, power: 2.2}]);
  scene.environmentIntensity = 0.7;
  const L = lights(scene, [-3.5, 5, 4.2], 0xffe2bb, 3.1, 0.6, [0xd6c4b8, 1.25], 2.1); L.key.target.position.set(0, 0.5, 0);
  const H = (x: number, z: number) => { const d = Math.hypot(x / 1.08, (z + 0.05) / 0.92), top = 0.46 * (1 - smooth(0.32, 1.12, d)), shelf = 0; return top + shelf + 0.035 * wob(x * 2.4, z * 2.4) * smooth(0.25, 0.6, d) - 0.05 * smooth(0.8, 1.2, d); };
  const gg = new THREE.PlaneGeometry(3, 3, 90, 90); gg.rotateX(-Math.PI / 2); const gp = gg.attributes.position; for (let i = 0; i < gp.count; i++) gp.setY(i, H(gp.getX(i), gp.getZ(i)) - 0.025); gg.computeVertexNormals();
  const ground = new THREE.Mesh(gg, new THREE.MeshStandardMaterial({color: 0x170a04, roughness: 0.9})); ground.receiveShadow = true; scene.add(ground);
  const nb = 1700, beans = instanced(beanGeo(false), beanMat(), nb); scene.add(beans); const col = new THREE.Color();
  const CUP = new THREE.Vector3(0, H(0, 0.36) - 0.015, 0.36), cr = 0.33;
  for (let i = 0; i < nb; i++) { const a = i * 2.39996, d = 1.12 * Math.sqrt((i + 0.5) / nb), x = Math.cos(a) * d * 1.08, z = Math.sin(a) * d * 0.95; const cd = Math.hypot(x - CUP.x, z - CUP.z) / cr; O.position.set(x, H(x, z) + (cd < 0.85 ? -0.05 : cd < 1.2 ? -0.012 : r() * 0.022), z); O.rotation.set(r() * 6.28, r() * 6.28, (r() - 0.5) * 1.4); O.scale.setScalar(0.074 + r() * 0.02); put(beans, i); beans.setColorAt(i, col.setRGB(1, 1, 1).multiplyScalar(0.65 + r() * 0.8)); }
  const nl = 230, leaves = instanced(leafGeo(), leafMat(), nl); scene.add(leaves);
  for (let i = 0; i < nl; i++) { const c = Math.floor(i / 10), q = rng(c + 400), a = (c / 23) * 6.28 + q() * 0.25, front = Math.sin(a) > 0.2, d = front ? 0.86 + q() * 0.22 : 0.5 + q() * 0.45, x = Math.cos(a) * d * 1.05, z = Math.sin(a) * d * 0.95; O.position.set(x + (r() - 0.5) * 0.09, H(x, z) - 0.01, z + (r() - 0.5) * 0.09); O.rotation.set((r() - 0.5) * 2.1, r() * 6.28, (r() - 0.5) * 2.1); O.scale.setScalar((front ? 0.2 : 0.32) * (0.7 + r() * 0.6)); put(leaves, i); leaves.setColorAt(i, col.setRGB(0.8 + r() * 0.9, 0.85 + r() * 0.5, 0.6 + r() * 0.5)); }
  const nf = 44, flowers = instanced(flowerGeo(), new THREE.MeshPhysicalMaterial({color: 0xfff6ea, roughness: 0.55, side: THREE.DoubleSide, sheen: 0.4}), nf), hearts = instanced(beadGeo(), goldMat(), nf); scene.add(flowers, hearts);
  const FL = Array.from({length: nf}, () => { let x = 0, z = 0, k = 0; do { const a = r() * 6.28, d = 0.5 + r() * 0.55; x = Math.cos(a) * d; z = Math.sin(a) * d * 0.9; } while (Math.hypot(x - CUP.x, z - CUP.z) < 0.4 && k++ < 20); return {x, z, y: H(x, z) + 0.06 + r() * 0.07 + (z < 0 ? 0.09 : 0), s: 0.07 + r() * 0.05, d: r(), rx: -0.9 + r() * 0.8, ry: Math.atan2(x, z) * 0.6 + (r() - 0.5), rz: r() * 6}; });
  const cup = makeCup(); cup.group.position.copy(CUP); cup.group.scale.setScalar(cr / 0.75 * 1.12); cup.group.rotation.y = -0.35; scene.add(cup.group);
  const glow = new THREE.PointLight(0xffb45a, 0, 3, 1.6); glow.position.copy(CUP).add(new THREE.Vector3(0, 0.45, 0.05)); scene.add(glow);
  const latteY = CUP.y + 0.53 * (cr / 0.75) * 1.12;
  const box = makeBox(maps); scene.add(box.group);
  const drop = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 24), goldMat()); scene.add(drop);
  const n = 3000, beads = instanced(beadGeo(), goldMat(), n); scene.add(beads);
  const S = Array.from({length: n}, () => { // points spread evenly over the pack surface
    const k = r(), a = BOX.w, b = BOX.d, f = k * 2 * (a + b), y = r() - 0.5; const p = f < a ? [f - a / 2, y, b / 2] : f < 2 * a ? [f - a * 1.5, y, -b / 2] : f < 2 * a + b ? [a / 2, y, f - 2 * a - b / 2] : [-a / 2, y, f - 2 * a - b * 1.5]; return {p: new THREE.Vector3(p[0], p[1], p[2]), s: 0.007 + 0.02 * r() ** 2.5, j: r(), q: r()};
  });
  const nk = 70, sparks = instanced(beadGeo(), new THREE.MeshBasicMaterial({color: new THREE.Color(5, 2.9, 1)}), nk, false); scene.add(sparks); const K = Array.from({length: nk}, () => [r(), r(), r(), r()]);
  // dark coffee lake
  const uT = {value: 0};
  const lake = new Reflector(new THREE.PlaneGeometry(40, 40), {textureWidth: w >> 1, textureHeight: h >> 1, multisample: 0, clipBias: 0.002, shader: {name: 'Lake', uniforms: {color: {value: null}, tDiffuse: {value: null}, textureMatrix: {value: null}, uT: {value: 0}},
    vertexShader: 'uniform mat4 textureMatrix; varying vec4 q; varying vec3 wp; void main(){q=textureMatrix*vec4(position,1.); wp=(modelMatrix*vec4(position,1.)).xyz; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform sampler2D tDiffuse; uniform float uT; varying vec4 q; varying vec3 wp;
      vec2 g(vec2 p,vec2 d,float f,float s,float a){return d*a*cos(dot(p,d)*f+uT*s);}
      void main(){vec2 p=wp.xz; p+=.12*sin(p.yx*3.1+uT*.4); float r=length(wp.xz*vec2(.9,1.));
        vec2 n=g(p,vec2(.15,.99),17.,1.9,.4)+g(p,vec2(-.45,.89),29.,-2.3,.3)+g(p,vec2(.6,.8),11.,1.3,.35)+g(p,vec2(.9,.43),41.,2.9,.14);
        n+=normalize(wp.xz)*cos(r*24.-uT*4.)*.35*exp(-abs(r-1.3)*2.5);
        float dist=length(cameraPosition-wp); vec3 V=(cameraPosition-wp)/dist; vec3 N=normalize(vec3(n.x*.06,1.,n.y*.06)); float F=.05+.95*pow(1.-max(dot(V,N),0.),3.);
        vec2 uv=q.xy/q.w+n*vec2(.012,.03); vec3 refl=texture2D(tDiffuse,clamp(uv,.001,.999)).rgb;
        gl_FragColor=vec4(vec3(.022,.010,.005)+refl*clamp(F*1.5+.12,.0,.95),1.);}`}} as ConstructorParameters<typeof Reflector>[1]);
  (lake as unknown as {getRenderTarget: () => THREE.WebGLRenderTarget}).getRenderTarget().texture.type = THREE.HalfFloatType;
  lake.rotation.x = -Math.PI / 2; scene.add(lake);
  const M = new THREE.Matrix4(), V = new THREE.Vector3(), pose = (t: number) => { // floating pose of the pack
    const up = smooth(0.35, 1.9, t); O.position.set(0.02 * up, lerp(0.455 + 0.5, 1.63, up) + 0.018 * Math.sin(t * 2) * up, lerp(-0.13, 0.02, up)); O.rotation.set(0.1 * up, 0.12 - 0.26 * up + 0.07 * t * up, -0.2 * up * (1 - 0.5 * smooth(2.5, 4, t))); O.scale.setScalar(1); O.updateMatrix(); return O;
  };
  const C0 = 2.75, C1 = 4.15; // dissolve window
  return {scene, ...L, update: (t) => {
    (lake.material as THREE.ShaderMaterial).uniforms.uT.value = uT.value = t;
    const fade = 1 - smooth(5.4, 6.0, t);
    bg.a.value.setRGB(0.21, 0.125, 0.075); bg.b.value.setRGB(0.012, 0.007, 0.006); bg.c.value.set(0, -0.12); bg.k.value = 1.15;
    const cut = clamp((t - C0) / (C1 - C0)); box.uCut.value = cut; pose(t); box.group.position.copy(O.position); box.group.rotation.copy(O.rotation); box.group.visible = cut < 1; box.mesh.castShadow = cut < 0.6;
    const fall = clamp((t - 1.75) / 0.52), swell = smooth(1.25, 1.75, t), y0 = 1.06, dy = lerp(y0, latteY, fall * fall);
    drop.visible = t > 1.25 && fall < 1; drop.position.set(CUP.x, dy, CUP.z - 0.06); drop.scale.set(0.026 * swell, 0.026 * swell * (1 + 0.5 * fall), 0.026 * swell);
    const hit = Math.max(0, t - 2.27); cup.ripple(0.02 * (hit > 0 ? Math.exp(-hit * 1.6) : 0) + 0.011 * smooth(3.1, 3.6, t) * (1 - smooth(4.8, 5.6, t)), t);
    const e0 = new THREE.Vector3(); let live = 0; // only beads in flight are drawn
    S.forEach((s) => {
      const rel = C0 + (C1 - C0) * clamp((s.p.y + 0.5 + 0.1 * (s.j - 0.5) + 0.12) / 1.24), k = clamp((t - rel) / (1.0 + 0.45 * s.q));
      if (k <= 0 || k >= 1) return;
      pose(rel); M.copy(O.matrix); V.copy(s.p).applyMatrix4(M); e0.set(V.x - CUP.x, 0, V.z - CUP.z);
      const R = Math.hypot(e0.x, e0.z), a = Math.atan2(e0.z, e0.x) + 5.6 * k * k + (s.j - 0.5) * k, rr = R * (1 + 0.35 * Math.sin(Math.PI * Math.min(1, k * 1.3)) * (0.4 + 1.6 * s.q)) * (1 - smooth(0.3, 0.97, k)) + 0.09 * s.j * smooth(0.3, 0.8, k);
      O.rotation.set(0, 0, 0); O.position.set(CUP.x + Math.cos(a) * rr, lerp(V.y, latteY, Math.pow(k, 2.1)) + 0.1 * Math.sin(Math.PI * k) * s.q, CUP.z + Math.sin(a) * rr); O.scale.setScalar(s.s * smooth(0, 0.08, k) * (1 - 0.45 * k)); put(beads, live++);
    });
    beads.count = live;
    beads.instanceMatrix.needsUpdate = true;
    glow.intensity = 0.7 * smooth(3.2, 4.4, t);
    FL.forEach((f, i) => { const k = clamp((t - 2.9 - f.d * 1.35) / 0.75), g = k <= 0 ? 0 : 1 + 2.2 * Math.pow(k - 1, 3) + 1.2 * Math.pow(k - 1, 2); O.position.set(f.x, f.y, f.z); O.rotation.set(f.rx, f.ry, f.rz + (1 - k) * 1.2, 'YXZ'); O.scale.setScalar(f.s * g); put(flowers, i); O.scale.setScalar(f.s * g * 0.13); put(hearts, i); });
    O.rotation.order = 'XYZ'; flowers.instanceMatrix.needsUpdate = hearts.instanceMatrix.needsUpdate = true;
    K.forEach((s, i) => { const k = ((t * 0.22 + s[0]) % 1), a = s[1] * 6.28 + k * 2, d = 0.15 + s[2] * 0.8; O.rotation.set(0, 0, 0); O.position.set(Math.cos(a) * d, 0.5 + k * 1.5, Math.sin(a) * d * 0.7 + 0.1); O.scale.setScalar((0.0022 + 0.004 * s[3] ** 2) * Math.sin(Math.PI * k) * smooth(3.1, 4.2, t)); put(sparks, i); });
    sparks.instanceMatrix.needsUpdate = true;
    const push = smooth(0, 2.1, t) * (1 - 0.8 * smooth(3.0, 5.2, t)), low = smooth(3.0, 5.2, t), d = lerp(7.0, 5.9, push);
    return {pos: [0.25 * push - 0.2 * low, 1.25 + 0.15 * push, d], look: [0, lerp(lerp(0.5, 0.8, push), 0.5, low), 0], fov: 30, roll: -0.045 * push, focus: d - 0.25, lens: 0.04, exposure: 1.2 * fade};
  }};
};

/* 4 ── the portrait in a gold frame beside the pack. The photo is shown as it is: only split into layers for depth */
export const beatPortrait = ({renderer, maps}: Ctx): Beat => {
  const scene = new THREE.Scene(), r = rng(19), bg = backdrop(scene);
  scene.environment = makeEnv(renderer, 0x3a2614, [{pos: [-5, 1, 3], size: [3, 8], color: 0xfff0d8, power: 3}, {pos: [5, 1.5, 1], size: [2.5, 8], color: 0xffc27a, power: 4}, {pos: [0, 6, 2], size: [6, 3], color: 0xffe9cc, power: 3.5}, {pos: [-1.5, 3.4, 6], size: [2.4, 1.2], color: 0xffe2b4, power: 1.6}]); scene.environmentIntensity = 0.85;
  const L = lights(scene, [-3, 4.5, 5], 0xffecd2, 2.4, 0.6, [0xffdcb4, 0.8], 1.9);
  // photo area in pixels of the 1334x2000 original, mapped to the frame opening
  const [px, py, pw, ph] = [325, 470, 660, 1130], oh = 1.94, ow = (oh * pw) / ph, stand = new THREE.Group(); scene.add(stand);
  // undoes the film tone curve, so skin and fabric keep the colours of the photo
  const photo = (map: THREE.Texture, transparent: boolean) => new THREE.ShaderMaterial({uniforms: {map: {value: map}}, transparent, depthWrite: !transparent, vertexShader: 'varying vec2 v; void main(){v=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec2 v; uniform sampler2D map; void main(){vec4 t=texture2D(map,v); if(t.a<.004) discard;
      mat3 A=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777),B=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602);
      vec3 y=clamp(inverse(B)*(mix(vec3(dot(t.rgb,vec3(.2126,.7152,.0722))),t.rgb,1.1)*.93),0.,.93), a=1.-.983729*y, b=.0245786-.432951*y, c=-(.000090537+.238081*y);
      gl_FragColor=vec4(max(inverse(A)*((-b+sqrt(b*b-4.*a*c))/(2.*a)),0.),t.a);}`});
  const uvCrop = (g: THREE.BufferGeometry, k = 1) => { const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, (px + pw * (0.5 + (u.getX(i) - 0.5) * k)) / 1334, 1 - (py + ph * (0.5 - (u.getY(i) - 0.5) * k)) / 2000); return g; };
  const back = new THREE.Mesh(uvCrop(new THREE.PlaneGeometry(ow + 0.02, oh + 0.02)), photo(maps.backdrop, false)); back.position.z = -0.2; stand.add(back);
  const pg = uvCrop(new THREE.PlaneGeometry(ow, oh, 80, 140)), c = document.createElement('canvas'), im = maps.relief.image as HTMLImageElement; c.width = im.width; c.height = im.height;
  const cx = c.getContext('2d')!; cx.drawImage(im, 0, 0); const rd = cx.getImageData(0, 0, c.width, c.height).data, pp = pg.attributes.position, pu = pg.attributes.uv;
  for (let i = 0; i < pp.count; i++) pp.setZ(i, 0.075 * (rd[4 * (Math.min(c.height - 1, Math.round((1 - pu.getY(i)) * c.height)) * c.width + Math.min(c.width - 1, Math.round(pu.getX(i) * c.width)))] / 255));
  const person = new THREE.Mesh(pg, photo(maps.person, true)); person.position.z = -0.04; stand.add(person);
  // moulded gold frame
  const rr = (w: number, h: number, q: number, s: THREE.Path) => { s.moveTo(-w / 2 + q, -h / 2); s.lineTo(w / 2 - q, -h / 2); s.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + q); s.lineTo(w / 2, h / 2 - q); s.quadraticCurveTo(w / 2, h / 2, w / 2 - q, h / 2); s.lineTo(-w / 2 + q, h / 2); s.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - q); s.lineTo(-w / 2, -h / 2 + q); s.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + q, -h / 2); return s; };
  const metal = new THREE.MeshPhysicalMaterial({color: 0xe0a648, metalness: 0.92, roughness: 0.36, clearcoat: 0.35, clearcoatRoughness: 0.2});
  const ring = (w: number, h: number, t: number, z: number, d: number, b: number) => { const s = rr(w + t * 2, h + t * 2, 0.05 + t, new THREE.Shape()) as THREE.Shape; s.holes.push(rr(w, h, 0.05, new THREE.Path())); const m = new THREE.Mesh(new THREE.ExtrudeGeometry(s, {depth: d, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: 5, curveSegments: 14}), metal); m.position.z = z; m.castShadow = m.receiveShadow = true; stand.add(m); };
  ring(ow - 0.03, oh - 0.03, 0.028, -0.2, 0.24, 0.01); ring(ow + 0.045, oh + 0.045, 0.036, -0.12, 0.2, 0.014);
  // stage
  const stage = new THREE.Mesh(new THREE.LatheGeometry([[0, 0], [1.02, 0], [1.05, -0.012], [1.055, -0.03], [1.055, -0.13], [1.2, -0.13], [1.225, -0.145], [1.225, -0.6], [0, -0.6]].map((p) => new THREE.Vector2(p[0], p[1])), 140), new THREE.MeshPhysicalMaterial({color: 0x2a140a, roughness: 0.3, clearcoat: 0.8, clearcoatRoughness: 0.12, side: THREE.DoubleSide})); stage.castShadow = stage.receiveShadow = true; stage.position.y = -1.05; scene.add(stage);
  const trim = new THREE.Mesh(new THREE.TorusGeometry(1.056, 0.009, 10, 160), metal); trim.rotation.x = Math.PI / 2; trim.position.y = -1.08; scene.add(trim);
  const box = makeBox(maps); box.group.scale.setScalar(0.74); scene.add(box.group);
  const nb = 70, beans = instanced(beanGeo(), beanMat(), nb); scene.add(beans);
  for (let i = 0; i < nb; i++) { const a = r() * 6.28, d = 0.3 + 0.68 * Math.sqrt(r()), x = Math.cos(a) * d, z = Math.sin(a) * d, no = (Math.abs(x - 0.37) < 0.3 && Math.abs(z - 0.55) < 0.24) || (Math.abs(z) < 0.2 && Math.abs(x) < 0.68); O.position.set(x, -1.03, z); O.rotation.set((r() - 0.5) * 0.8 + (r() > 0.5 ? Math.PI : 0), r() * 6.28, (r() - 0.5) * 0.5); O.scale.setScalar(no ? 0 : 0.07 + r() * 0.015); put(beans, i); }
  const nl = 64, leaves = instanced(leafGeo(), leafMat(), nl), nf = 13, flowers = instanced(flowerGeo(), new THREE.MeshPhysicalMaterial({color: 0xfff6ea, roughness: 0.55, side: THREE.DoubleSide}), nf), hearts = instanced(beadGeo(), goldMat(), nf); scene.add(leaves, flowers, hearts);
  const spot = (i: number) => i % 3 === 0 ? [0.68, 0.02] : [-0.6, 0.14];
  for (let i = 0; i < nl; i++) { const [x, z] = spot(i); O.position.set(x + (r() - 0.5) * 0.2, -1.05 + r() * 0.05, z + (r() - 0.5) * 0.2); O.rotation.set((r() - 0.35) * 1.5, r() * 6.28, (r() - 0.5) * 1.5); O.scale.setScalar(0.2 + r() * 0.17); put(leaves, i); }
  const FL = Array.from({length: nf}, (_, i) => { const [x, z] = spot(i); return [x + (r() - 0.5) * 0.3, -0.97 + r() * 0.24, z + 0.1 + r() * 0.12, 0.075 + r() * 0.035, r(), r() - 0.5]; });
  const n = 420, beads = instanced(beadGeo(), goldMat(), n); scene.add(beads); const S = Array.from({length: n}, () => [r(), r(), r(), r(), r()]);
  return {scene, ...L, update: (t) => {
    bg.a.value.setRGB(0.24, 0.13, 0.07); bg.b.value.setRGB(0.012, 0.006, 0.004); bg.c.value.set(0, 0.1); bg.k.value = 1.4;
    const e = 1 - Math.exp(-t * 1.7);
    stand.rotation.y = lerp(0.62, -0.07, e) - 0.035 * t; stand.position.set(-0.04, 0, -0.05);
    box.group.position.set(0.37, -1.05 + 0.37 + 0.5 * (1 - smooth(0, 1.15, t)), 0.55); box.group.rotation.y = lerp(-1.6, -0.2, 1 - Math.exp(-t * 2)) + 0.04 * t;
    scene.environmentRotation.y = -0.15 + 0.1 * t;
    FL.forEach((f, i) => { const k = clamp((t - 0.5 - f[4]) / 0.7), g = k <= 0 ? 0 : 1 + 2.2 * Math.pow(k - 1, 3) + 1.2 * Math.pow(k - 1, 2); O.position.set(f[0], f[1], f[2]); O.rotation.set(-0.35 + f[5] * 0.6, f[5] * 1.2, f[4] * 6); O.scale.setScalar(f[3] * g); put(flowers, i); O.scale.setScalar(f[3] * g * 0.13); put(hearts, i); });
    flowers.instanceMatrix.needsUpdate = hearts.instanceMatrix.needsUpdate = true;
    S.forEach((s, i) => { // gold orbits the frame and never crosses in front of the photo
      const a = s[0] * 6.2832 + t * (0.5 + 0.4 * s[1]), R = 0.86 + 0.3 * s[2] + 0.1 * s[3], x = Math.cos(a) * R, z = Math.sin(a) * R * 0.75, y = -1 + ((s[3] * 2.5 + t * (0.18 + 0.2 * s[1])) % 2.5), front = z > -0.25 && Math.abs(x) < 0.74;
      O.rotation.set(0, 0, 0); O.position.set(x, y, z); O.scale.setScalar(front ? 0 : 0.0025 + 0.013 * s[4] ** 4); put(beads, i); });
    beads.instanceMatrix.needsUpdate = true;
    const d = 6.15 - 0.62 * smooth(-0.6, 3.6, t);
    return {pos: [0.22 - 0.1 * t, 0.12, d], look: [0, -0.06, 0], fov: 28, focus: d - 0.08, lens: 0.011, exposure: 1.0, bloomFrom: 5};
  }};
};
