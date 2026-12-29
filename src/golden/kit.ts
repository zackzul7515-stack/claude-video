// Shared building blocks: maths, materials and models. Everything is a pure function of time, so frames can render in any order.
import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export const BOX = {w: 0.65, h: 1, d: 0.43};
export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
export const smooth = (a: number, b: number, x: number) => { const k = clamp((x - a) / (b - a)); return k * k * k * (k * (k * 6 - 15) + 10); };
export const rng = (seed: number) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
export const wob = (x: number, y: number, z = 0) => Math.sin(x * 2.1 + y * 1.3 + z) * 0.5 + Math.sin(x * 4.7 - y * 3.9 + z * 1.7 + 1.3) * 0.3 + Math.sin(x * 9.1 + y * 8.3 - z * 2.3 + 4.1) * 0.2;

export type Maps = Record<'front' | 'back' | 'left' | 'right' | 'foil' | 'person' | 'backdrop' | 'relief', THREE.Texture>;
export const loadMaps = async (url: (n: string) => string, aniso: number): Promise<Maps> => {
  const names = ['front', 'back', 'left', 'right', 'foil', 'person', 'backdrop', 'relief'] as const;
  const tex = await Promise.all(names.map((n) => new THREE.TextureLoader().loadAsync(url(`${n}.${n === 'person' || n === 'backdrop' || n === 'relief' ? 'png' : 'jpg'}`))));
  tex.forEach((t, i) => { if (names[i] !== 'foil' && names[i] !== 'relief') t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso; });
  return Object.fromEntries(names.map((n, i) => [n, tex[i]])) as Maps;
};

const canvasTex = (w: number, h: number, draw: (c: CanvasRenderingContext2D) => void, srgb = true) => {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
};
export const plasterBump = (seed: number, repeat: number) => {
  const t = canvasTex(512, 512, (c) => {
    const im = c.createImageData(512, 512), r = rng(seed), acc = new Float32Array(512 * 512);
    for (const [cell, amp] of [[128, 0.3], [32, 0.3], [8, 0.25], [2, 0.15]]) {
      const n = 512 / cell, g = Array.from({length: n * n}, r);
      for (let y = 0; y < 512; y++) for (let x = 0; x < 512; x++) {
        const fx = x / cell, fy = y / cell, x0 = fx | 0, y0 = fy | 0, u = smooth(0, 1, fx - x0), v = smooth(0, 1, fy - y0), x1 = (x0 + 1) % n, y1 = (y0 + 1) % n;
        acc[y * 512 + x] += amp * lerp(lerp(g[y0 * n + x0], g[y0 * n + x1], u), lerp(g[y1 * n + x0], g[y1 * n + x1], u), v);
      }
    }
    acc.forEach((v, i) => { im.data[i * 4] = im.data[i * 4 + 1] = im.data[i * 4 + 2] = v * 255; im.data[i * 4 + 3] = 255; });
    c.putImageData(im, 0, 0);
  }, false);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat, repeat); return t;
};

/** The product. uCut dissolves it from the bottom up: 0 = whole, 1 = gone. */
export const makeBox = (m: Maps) => {
  const uCut = {value: 0};
  const paper = (o: THREE.MeshPhysicalMaterialParameters) => {
    const mat = new THREE.MeshPhysicalMaterial({roughness: 0.42, clearcoat: 0.55, clearcoatRoughness: 0.16, ...o});
    mat.onBeforeCompile = (s) => {
      s.uniforms.uCut = uCut;
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vLoc;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvLoc = position;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vLoc; uniform float uCut;\nfloat h3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}\nfloat n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}')
        .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
          float edge = vLoc.y + .5 + .15*(n3(vLoc*11.+7.)-.5) + .09*(n3(vLoc*38.+3.)-.5) + .05*(n3(vLoc*95.)-.5) - (uCut*1.24-.12);
          if (uCut > 0. && edge < 0.) discard;`)
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
          if (uCut > 0.) totalEmissiveRadiance += vec3(1.,.5,.13)*2.2*smoothstep(.022,0.,edge);`);
    };
    mat.side = THREE.DoubleSide;
    return mat;
  };
  const cap = {color: 0xd9bd92};
  const mesh = new THREE.Mesh(new RoundedBoxGeometry(BOX.w, BOX.h, BOX.d, 4, 0.0065), [
    paper({map: m.right}), paper({map: m.left}), paper(cap), paper(cap),
    paper({map: m.front, metalnessMap: m.foil, metalness: 0.75, roughnessMap: m.foil}), paper({map: m.back}),
  ]);
  mesh.castShadow = mesh.receiveShadow = true;
  const group = new THREE.Group(); group.add(mesh);
  return {group, mesh, uCut};
};

const deform = (g: THREE.BufferGeometry, f: (v: THREE.Vector3) => void) => {
  const p = g.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); f(v); p.setXYZ(i, v.x, v.y, v.z); }
  g.computeVertexNormals(); return g;
};
/** Coffee bean, about 1 unit long, crease on +y. */
export const beanGeo = (fine = true) => deform(new THREE.SphereGeometry(0.5, fine ? 28 : 14, fine ? 20 : 10), (v) => {
  v.x *= 0.72; const top = v.y > 0; v.y *= top ? 0.34 : 0.62;
  if (top) v.y -= 0.13 * Math.exp(-(((v.x - 0.03 * Math.sin(v.z * 7)) / 0.055) ** 2)) * clamp(1 - Math.abs(v.z) * 1.7);
});
export const beanMat = () => new THREE.MeshPhysicalMaterial({color: 0x3a1a0b, roughness: 0.42, clearcoat: 0.5, clearcoatRoughness: 0.3});
export const goldMat = () => new THREE.MeshPhysicalMaterial({color: 0xf0ad4a, metalness: 0.85, roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.03});
export const beadGeo = () => new THREE.SphereGeometry(1, 12, 8);

export const leafGeo = () => {
  const g = new THREE.PlaneGeometry(1, 1, 6, 12); g.translate(0, 0.5, 0);
  return deform(g, (v) => {
    const y = v.y, w = 0.42 * Math.pow(Math.sin(Math.PI * Math.pow(y, 0.8)), 0.85) * (1 - 0.25 * y), s = v.x * 2;
    v.x = s * w * 0.5; v.z = Math.abs(s) * w * 0.22 - 0.28 * y * y + 0.018 * Math.sin(y * 34) * Math.abs(s);
  });
};
export const leafMat = () => new THREE.MeshPhysicalMaterial({color: 0x24481c, roughness: 0.38, clearcoat: 0.35, clearcoatRoughness: 0.35, side: THREE.DoubleSide});
export const flowerGeo = () => mergeGeometries(Array.from({length: 6}, (_, i) => {
  const p = new THREE.PlaneGeometry(1, 1, 4, 6); p.translate(0, 0.5, 0);
  deform(p, (v) => { const y = v.y, w = 0.36 * Math.sin(Math.PI * Math.pow(y, 0.65) * 0.97 + 0.05); v.z = 0.32 * y - 0.42 * y * y + Math.abs(v.x) * w * 0.4; v.x *= w; v.y = 0.06 + y * 0.94; });
  return p.rotateZ((i * Math.PI) / 3);
}))!;

export const instanced = (g: THREE.BufferGeometry, m: THREE.Material, n: number, shadow = true) => {
  const i = new THREE.InstancedMesh(g, m, n); i.castShadow = i.receiveShadow = shadow; i.frustumCulled = false; return i;
};
export const O = new THREE.Object3D();
export const put = (im: THREE.InstancedMesh, i: number) => { O.updateMatrix(); im.setMatrixAt(i, O.matrix); };

/** Porcelain cup with gold rim, radius ~0.5, base at y=0. ripple() moves the latte surface. */
export const makeCup = () => {
  const g = new THREE.Group();
  const china = new THREE.MeshPhysicalMaterial({color: 0xf6efe4, roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.05, side: THREE.DoubleSide});
  const gold = new THREE.MeshPhysicalMaterial({color: 0xd9a441, metalness: 1, roughness: 0.2});
  const L = (pts: number[][], m: THREE.Material) => { const s = new THREE.Mesh(new THREE.LatheGeometry(new THREE.SplineCurve(pts.map((p) => new THREE.Vector2(p[0], p[1]))).getPoints(48), 72), m); s.castShadow = s.receiveShadow = true; g.add(s); return s; };
  L([[0.001, 0.05], [0.18, 0.05], [0.24, 0.07], [0.36, 0.17], [0.45, 0.34], [0.49, 0.52], [0.505, 0.6], [0.49, 0.6], [0.47, 0.5], [0.42, 0.33], [0.3, 0.16], [0.001, 0.1]], china);
  L([[0.001, 0.02], [0.3, 0.02], [0.5, 0.05], [0.74, 0.12], [0.75, 0.135], [0.5, 0.075], [0.3, 0.045], [0.001, 0.045]], china);
  const ring = (r: number, y: number, k: number) => { const t = new THREE.Mesh(new THREE.TorusGeometry(r, k, 10, 90), gold); t.rotation.x = Math.PI / 2; t.position.y = y; g.add(t); };
  ring(0.4975, 0.602, 0.009); ring(0.745, 0.13, 0.008);
  const h = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0.46, 0.5, 0], [0.6, 0.55, 0], [0.71, 0.47, 0], [0.66, 0.32, 0], [0.52, 0.22, 0], [0.38, 0.2, 0]].map((p) => new THREE.Vector3(...(p as [number, number, number])))), 40, 0.032, 12), china);
  h.castShadow = true; g.add(h);
  const latteMap = canvasTex(1024, 1024, (c) => {
    c.fillStyle = '#a8672c'; c.fillRect(0, 0, 1024, 1024); c.translate(512, 512); c.filter = 'blur(5px)';
    for (let k = 0; k < 5; k++) { c.beginPath(); for (let a = 0; a < 26; a += 0.05) { const r = 10 + a * 18.5 + 12 * Math.sin(a * 2.3 + k); c.lineTo(Math.cos(a + k * 1.256) * r, Math.sin(a + k * 1.256) * r); } c.strokeStyle = ['#f1d5a4', '#cf9552', '#f7e3bd', '#8f521f', '#e2b475'][k]; c.lineWidth = 17 - k * 2; c.stroke(); }
  });
  const rings = 40, seg = 72, geo = new THREE.RingGeometry(0.0005, 0.474, seg, rings); geo.rotateX(-Math.PI / 2);
  const latte = new THREE.Mesh(geo, new THREE.MeshPhysicalMaterial({map: latteMap, roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.05}));
  latte.position.y = 0.53; latte.receiveShadow = true; g.add(latte);
  const ripple = (amp: number, t: number) => {
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) { const r = Math.hypot(p.getX(i), p.getZ(i)); p.setY(i, amp * Math.cos(r * 42 - t * 15) * Math.exp(-r * 4)); }
    p.needsUpdate = true; geo.computeVertexNormals();
  };
  return {group: g, latte, ripple};
};

/** Lighting that only reflections see: big soft panels in a dark room. */
export type Panel = {pos: [number, number, number]; size: [number, number]; color: number; power: number};
export const makeEnv = (r: THREE.WebGLRenderer, room: number, panels: Panel[]) => {
  const s = new THREE.Scene(); s.background = new THREE.Color(room);
  for (const p of panels) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(...p.size), new THREE.MeshBasicMaterial({color: new THREE.Color(p.color).multiplyScalar(p.power), side: THREE.DoubleSide}));
    m.position.set(...p.pos); m.lookAt(0, 0, 0); s.add(m);
  }
  const g = new THREE.PMREMGenerator(r), t = g.fromScene(s, 0.015).texture; g.dispose(); return t;
};

export const backdrop = (scene: THREE.Scene) => {
  const u = {a: {value: new THREE.Color()}, b: {value: new THREE.Color()}, c: {value: new THREE.Vector2(0, 0)}, k: {value: 1.1}};
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({uniforms: u, depthTest: false, depthWrite: false,
    vertexShader: 'varying vec2 p; void main(){p=position.xy; gl_Position=vec4(p,1.,1.);}',
    fragmentShader: 'varying vec2 p; uniform vec3 a,b; uniform vec2 c; uniform float k; void main(){float d=length((p-c)*vec2(.75,1.)); gl_FragColor=vec4(mix(a,b,smoothstep(0.,k,d)),1.);}'}));
  m.renderOrder = -10; m.frustumCulled = false; scene.add(m); return u;
};
