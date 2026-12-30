import * as THREE from 'three';
import {SVGLoader} from 'three/examples/jsm/loaders/SVGLoader.js';
import {toCreasedNormals} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import logo from './logo.json';
import {Accumulator} from './post';
import {DURATION, FOV, FPS, HERO, T, clamp, heroDistance, inC, inOut, mix, outC, outQ, prog} from './timing';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const lx = (px: number) => (px - 754) / 100;
const ly = (py: number) => (420 - py) / 100;
const TAU = Math.PI * 2;
const rng = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const compose = (p: THREE.Vector3, e: [number, number, number] = [0, 0, 0], s = 1) =>
  new THREE.Matrix4().compose(p, new THREE.Quaternion().setFromEuler(new THREE.Euler(...e)), V(s, s, s));

/** Rounded bevels and clean faces, with a very slight crown so light rolls across them. */
const smooth = (g: THREE.BufferGeometry) => {
  const c = toCreasedNormals(g, 0.6), p = c.getAttribute('position'), n = c.getAttribute('normal');
  const a = V(), b = V(), d = V();
  for (let i = 0; i < p.count; i += 3) {
    a.fromBufferAttribute(p, i);
    b.fromBufferAttribute(p, i + 1).sub(a);
    d.fromBufferAttribute(p, i + 2).sub(a);
    b.cross(d).normalize();
    if (Math.abs(b.z) > 0.999) for (let j = 0; j < 3; j++) {
      a.fromBufferAttribute(p, i + j);
      d.set(a.x * 0.035, a.y * 0.11, Math.sign(b.z)).normalize();
      n.setXYZ(i + j, d.x, d.y, d.z);
    }
  }
  return c;
};
const shapesOf = (d: string) => {
  const paths = new SVGLoader().parse(`<svg xmlns="http://www.w3.org/2000/svg"><path d="${d}"/></svg>`).paths;
  return paths.flatMap((p) => SVGLoader.createShapes(p));
};
/** Evenly spaced outline points (corners kept), so bevels stay smooth. */
const even = (pts: THREE.Vector2[], step: number) => {
  const p = pts.filter((q, i) => q.distanceTo(pts[(i + 1) % pts.length]) > 0.02);
  const n = p.length;
  const corner = p.map((q, i) => {
    let a = i, b = i, la = 0, lb = 0;
    while (la < 1.5) { const k = (a + n - 1) % n; la += p[a].distanceTo(p[k]); a = k; }
    while (lb < 1.5) { const k = (b + 1) % n; lb += p[b].distanceTo(p[k]); b = k; }
    return q.clone().sub(p[a]).normalize().dot(p[b].clone().sub(q).normalize());
  });
  const keep = corner.map((c, i) => c < 0.8 && c <= Math.min(...[-3, -2, -1, 1, 2, 3].map((d) => corner[(i + d + n) % n])));
  const first = Math.max(0, keep.indexOf(true));
  const out: THREE.Vector2[] = [];
  let run = [p[first]];
  for (let j = 1; j <= n; j++) {
    const i = (first + j) % n;
    run.push(p[i]);
    if (keep[i] || j === n) {
      const path = new THREE.Path(run), len = path.getLength(), m = Math.max(1, Math.round(len / step));
      out.push(...path.getSpacedPoints(m).slice(0, -1));
      run = [p[i]];
    }
  }
  return out;
};
const evenShape = (s: THREE.Shape, step: number) => {
  const r = new THREE.Shape(even(s.getPoints(12), step));
  r.holes.push(...s.holes.map((h) => new THREE.Path(even(h.getPoints(12), step))));
  return r;
};
/** Extrude an SVG outline into logo space: 100 px = 1 unit, y up, back face on z = 0. */
const extrude = (d: string, depth: number, bevel: number, size: number, step = 2, bevelSegments = 4) => {
  const g = new THREE.ExtrudeGeometry(shapesOf(d).map((s) => evenShape(s, step)), {
    depth: (depth - 2 * bevel) * 100, bevelThickness: bevel * 100, bevelSize: size, bevelSegments, curveSegments: 1,
  });
  g.translate(-754, -420, bevel * 100);
  g.applyMatrix4(new THREE.Matrix4().makeScale(0.01, -0.01, 0.01));
  // the y flip reverses the winding
  const p = g.getAttribute('position') as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i += 3) {
    const a = [p.getX(i + 1), p.getY(i + 1), p.getZ(i + 1)] as const;
    p.setXYZ(i + 1, p.getX(i + 2), p.getY(i + 2), p.getZ(i + 2));
    p.setXYZ(i + 2, ...a);
  }
  g.deleteAttribute('uv');
  g.deleteAttribute('normal');
  g.computeVertexNormals();
  return smooth(g);
};

/** Metal with fine surface wear, plus an optional crumbling "growth" front. */
type Metal = THREE.MeshPhysicalMaterial & {u: {uGrow: {value: number}; uRoot: {value: THREE.Vector3}; uBump: {value: number}}};
const NOISE = `
float h3(vec3 p){p=fract(p*.3183099+vec3(.1,.17,.13));p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),
mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}`;
const metal = (color: string, roughness: number, extra: THREE.MeshPhysicalMaterialParameters = {}, grow = false): Metal => {
  const m = new THREE.MeshPhysicalMaterial({color, metalness: 1, roughness, ...extra}) as Metal;
  m.u = {uGrow: {value: 99}, uRoot: {value: V()}, uBump: {value: 0}};
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, m.u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vObj;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvObj=position;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vObj;uniform float uGrow;uniform vec3 uRoot;uniform float uBump;${NOISE}`)
      .replace('#include <roughnessmap_fragment>', `float roughnessFactor=roughness*(.9+.1*n3(vObj*vec3(90.,90.,12.)));`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        if(uBump>0.){vec2 q=vObj.xy*2.6;
        vec2 gr=vec2(cos(q.x+1.3*sin(q.y*.8+1.))+.5*cos(q.x*2.1-q.y*1.4+2.),cos(q.y*1.1+1.2*sin(q.x*.9))-.4*cos(q.x*2.1-q.y*1.4+2.))*.75;
        normal=normalize(normal-uBump*gr.x*normalize(dFdx(vObj.x)*vec3(1,0,0)+dFdy(vObj.x)*vec3(0,1,0)+1e-6)-uBump*gr.y*normalize(dFdx(vObj.y)*vec3(1,0,0)+dFdy(vObj.y)*vec3(0,1,0)+1e-6));}`)
      .replace('#include <clipping_planes_fragment>', grow ? `#include <clipping_planes_fragment>
        float gd=distance(vObj,uRoot)-uGrow;
        if(gd>-.22&&gd+(n3(vObj*13.)*.55+n3(vObj*34.)*.45)*.42>.2)discard;` : '#include <clipping_planes_fragment>');
  };
  m.customProgramCacheKey = () => (grow ? 'grow' : 'metal');
  return m;
};

/** A swoosh that can be a straight bar, a ring, or its final place in the logo. */
class Ribbon {
  geo = new THREE.BufferGeometry();
  n: number;
  private pos: Float32Array;
  private corners: Float32Array;
  constructor(private rows: number[][], private height: number) {
    this.n = rows.length;
    this.pos = new Float32Array(this.n * 16 * 3 + 16 * 3);
    this.corners = new Float32Array(this.n * 8 * 3);
    this.geo.setAttribute('position', new THREE.BufferAttribute(this.pos, 3));
    const idx: number[] = [];
    for (let i = 0; i < this.n - 1; i++)
      for (let s = 0; s < 8; s++) {
        const a = i * 16 + s * 2, b = a + 1, c = a + 16, d = c + 1;
        idx.push(a, b, c, b, d, c);
      }
    const e = this.n * 16;
    for (let s = 1; s < 7; s++) idx.push(e, e + s + 1, e + s, e + 8, e + 8 + s, e + 8 + s + 1);
    const turned = idx.slice();
    for (let i = 0; i < idx.length; i += 3) [turned[i + 1], turned[i + 2]] = [idx[i + 2], idx[i + 1]];
    this.windings = [new THREE.BufferAttribute(new Uint16Array(idx), 1), new THREE.BufferAttribute(new Uint16Array(turned), 1)];
    this.geo.setIndex(this.windings[0]);
  }
  private windings: THREE.BufferAttribute[];
  /** Signed volume: positive when every face points outwards. */
  private volume(ix: THREE.BufferAttribute) {
    const P = this.pos, a = V(), b = V(), c = V();
    let v = 0;
    for (let i = 0; i < ix.count; i += 3) {
      a.fromArray(P, ix.getX(i) * 3);
      v += a.dot(b.fromArray(P, ix.getX(i + 1) * 3).cross(c.fromArray(P, ix.getX(i + 2) * 3)));
    }
    return v;
  }
  /** at(t) gives centre, half-width vector and half-thickness vector for the free form; k blends to the logo. */
  update(k: number, at: (t: number) => [THREE.Vector3, THREE.Vector3, THREE.Vector3]) {
    const C = this.corners, P = this.pos;
    for (let i = 0; i < this.n; i++) {
      const [x, u, l] = this.rows[i];
      const [c, h, d] = at(i / (this.n - 1));
      const hw = Math.max(0.006, (l - u) / 200), hd = (this.height / 2) * clamp(hw / 0.07, 0.12, 1);
      c.lerp(V(lx(x), (ly(u) + ly(l)) / 2, hd), k);
      h.lerp(V(0, hw, 0), k);
      d.lerp(V(0, 0, hd), k);
      const ch = Math.min(0.035, h.length() * 0.4), a = 1 - ch / h.length(), b = 1 - Math.min(0.4, 0.035 / d.length());
      const q = [[a, 1], [1, b], [1, -b], [a, -1], [-a, -1], [-1, -b], [-1, b], [-a, 1]];
      for (let s = 0; s < 8; s++) {
        const o = (i * 8 + s) * 3;
        C[o] = c.x + h.x * q[s][0] + d.x * q[s][1];
        C[o + 1] = c.y + h.y * q[s][0] + d.y * q[s][1];
        C[o + 2] = c.z + h.z * q[s][0] + d.z * q[s][1];
      }
      for (let s = 0; s < 8; s++)
        for (let v = 0; v < 2; v++)
          for (let j = 0; j < 3; j++) P[(i * 16 + s * 2 + v) * 3 + j] = C[(i * 8 + ((s + v) % 8)) * 3 + j];
    }
    for (let s = 0; s < 8; s++)
      for (let j = 0; j < 3; j++) {
        P[(this.n * 16 + s) * 3 + j] = C[s * 3 + j];
        P[(this.n * 16 + 8 + s) * 3 + j] = C[((this.n - 1) * 8 + s) * 3 + j];
      }
    this.geo.getAttribute('position').needsUpdate = true;
    // rings and bars run in opposite senses: always pick the outward-facing winding
    this.geo.setIndex(this.windings[this.volume(this.windings[0]) > 0 ? 0 : 1]);
    this.geo.computeVertexNormals();
    const n = this.geo.getAttribute('normal'), v = V();
    if (k > 0) for (let i = 0; i < n.count; i++) {
      v.fromBufferAttribute(n, i);
      const f = k * Math.abs(v.z);
      v.x += f * P[i * 3] * 0.035;
      v.y += f * P[i * 3 + 1] * 0.075;
      v.normalize();
      n.setXYZ(i, v.x, v.y, v.z);
    }
  }
}

const EMBLEM = ['Ctop', 'Cbottom', 'leafRed', 'gold'];
const LETTERS = ['I', 'T', 'R', 'A'];
const EC = V(lx(335), ly(473), 0.16); // centre of the C + flourish
const ROOT = V(lx(318), ly(608), 0.15); // where the flourish grows from

type Shot = {pos: THREE.Vector3; look: THREE.Vector3; up: THREE.Vector3; fov: number; focus: number; lens: number; samples: number};

export class CitraScene {
  private renderer: THREE.WebGLRenderer;
  private acc: Accumulator;
  private scene = new THREE.Scene();
  private cam = new THREE.PerspectiveCamera(FOV, 1, 0.1, 400);
  private pieces: Record<string, {mesh: THREE.Mesh; mirror: THREE.Mesh; centre: THREE.Vector3}> = {};
  private ribbons: Record<'red' | 'gold', {r: Ribbon; mesh: THREE.Mesh; mirror: THREE.Mesh}>;
  private plate = new THREE.Group();
  private glyphs: THREE.Mesh[] = [];
  private bits: THREE.InstancedMesh;
  private bitInfo: {p: THREE.Vector3; d: number; r: number; s: number; axis: THREE.Vector3}[] = [];
  private dust: THREE.InstancedMesh;
  private bg: THREE.ShaderMaterial;
  private grow: Metal[] = [];
  private solid: Metal[] = [];
  private spot = new THREE.PointLight('#ffd9a0', 0, 0, 2);

  constructor(canvas: HTMLCanvasElement, private w: number, private h: number, private quality = 1) {
    const r = (this.renderer = new THREE.WebGLRenderer({canvas, antialias: false, preserveDrawingBuffer: true, stencil: false}));
    r.setPixelRatio(1);
    r.setSize(w, h, false);
    r.autoClear = false;
    this.acc = new Accumulator(r, w, h);
    this.cam.aspect = w / h;
    const S = this.scene;
    S.environment = this.studio();
    S.add(this.spot);

    this.bg = new THREE.ShaderMaterial({
      depthTest: false, depthWrite: false,
      uniforms: {a: {value: new THREE.Color()}, b: {value: new THREE.Color()}, y: {value: 0.6}, ang: {value: 0}},
      vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy*2.,1.,1.);}',
      fragmentShader: `varying vec2 v;uniform vec3 a,b;uniform float y,ang;void main(){
        vec2 p=(v-vec2(.5,y))*vec2(.62,1.);p=mat2(cos(ang),-sin(ang),sin(ang),cos(ang))*p;
        float g=exp(-dot(p*vec2(1.,1.7),p*vec2(1.,1.7))*4.5);gl_FragColor=vec4(mix(b,a,g),1.);}`,
    });
    const quad = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), this.bg);
    quad.frustumCulled = false;
    quad.renderOrder = -10;
    S.add(quad);

    const RED = '#d2040f', GOLD = '#e6ac52';
    const redM = metal(RED, 0.24, {clearcoat: 0.7, clearcoatRoughness: 0.08}, true);
    const goldM = metal(GOLD, 0.2, {}, true);
    redM.side = goldM.side = THREE.DoubleSide;
    this.grow = [redM, goldM];
    this.solid = [metal(RED, 0.24, {clearcoat: 0.7, clearcoatRoughness: 0.08}), metal(GOLD, 0.2)];
    const inMirror = (m: Metal, color: string) => {
      const c = metal(color, 0.3);
      Object.assign(c, {stencilWrite: true, stencilRef: 1, stencilFunc: THREE.EqualStencilFunc});
      return c;
    };
    const redMir = inMirror(redM, RED), goldMir = inMirror(goldM, GOLD);
    const add = (geo: THREE.BufferGeometry, gold: boolean) => {
      const mesh = new THREE.Mesh(geo, gold ? goldM : redM), mirror = new THREE.Mesh(geo, gold ? goldMir : redMir);
      mirror.renderOrder = 2;
      for (const m of [mesh, mirror]) {
        m.matrixAutoUpdate = false;
        m.frustumCulled = false;
        S.add(m);
      }
      return {mesh, mirror};
    };
    for (const [k, d] of Object.entries(logo.pieces)) {
      const geo = extrude(d, k === 'gold' ? 0.4 : 0.34, 0.05, 2.5);
      geo.computeBoundingBox();
      this.pieces[k] = {...add(geo, k === 'gold'), centre: geo.boundingBox!.getCenter(V())};
    }
    const rib = (rows: number[][], gold: boolean) => {
      const q = new Ribbon(rows, 0.3);
      return {r: q, ...add(q.geo, gold)};
    };
    this.ribbons = {red: rib(logo.redArc, false), gold: rib(logo.goldArc, true)};

    // backing plate: gloss-black top with fake mirror, black back, gold rim
    const TH = 0.42;
    const top = new THREE.ShapeGeometry(shapesOf(logo.plate), 24);
    const flip = (g: THREE.BufferGeometry, z: number) => {
      g.translate(-754, -420, 0);
      g.scale(0.01, -0.01, 1);
      g.translate(0, 0, z);
      const n = g.getAttribute('normal');
      for (let i = 0; i < n.count; i++) n.setXYZ(i, 0, 0, 1);
      return g;
    };
    flip(top, 0);
    const black = new THREE.MeshBasicMaterial({color: '#050203', side: THREE.BackSide, depthWrite: false});
    Object.assign(black, {stencilWrite: true, stencilRef: 1, stencilFunc: THREE.AlwaysStencilFunc, stencilZPass: THREE.ReplaceStencilOp});
    const under = new THREE.Mesh(top, black);
    under.renderOrder = 1;
    const gloss = metal('#0a0607', 0.13, {metalness: 0, transparent: true, opacity: 0.66, clearcoat: 1, clearcoatRoughness: 0.04, side: THREE.BackSide, envMapIntensity: 0.45});
    // the y flip leaves these faces wound backwards, so BackSide is the visible front; give it matching normals
    const nt = top.getAttribute('normal');
    for (let i = 0; i < nt.count; i++) nt.setXYZ(i, 0, 0, -1);
    const glossTop = new THREE.Mesh(top, gloss);
    glossTop.renderOrder = 3;
    const back = flip(new THREE.ShapeGeometry(shapesOf(logo.plate), 24), -TH + 0.03);
    const bn = back.getAttribute('normal');
    for (let i = 0; i < bn.count; i++) bn.setXYZ(i, 0, 0, -1);
    const backMesh = new THREE.Mesh(back, metal('#0d0708', 0.36, {metalness: 0.4, clearcoat: 0.6, clearcoatRoughness: 0.3}));
    const outer = shapesOf(logo.rim)[0];
    outer.holes.push(new THREE.Path(shapesOf(logo.plate)[0].getPoints(24)));
    const rg = new THREE.ExtrudeGeometry(outer, {depth: (TH + 0.02) * 100, bevelThickness: 2.4, bevelSize: 2.2, bevelOffset: -2.2, bevelSegments: 3, curveSegments: 24});
    rg.translate(-754, -420, -TH * 100);
    rg.applyMatrix4(new THREE.Matrix4().makeScale(0.01, -0.01, 0.01));
    const ri = rg.getAttribute('position') as THREE.BufferAttribute;
    for (let i = 0; i < ri.count; i += 3) {
      const a = [ri.getX(i + 1), ri.getY(i + 1), ri.getZ(i + 1)] as const;
      ri.setXYZ(i + 1, ri.getX(i + 2), ri.getY(i + 2), ri.getZ(i + 2));
      ri.setXYZ(i + 2, ...a);
    }
    rg.deleteAttribute('uv');
    rg.deleteAttribute('normal');
    rg.computeVertexNormals();
    this.plate.add(under, glossTop, backMesh, new THREE.Mesh(smooth(rg), metal(GOLD, 0.28)));
    this.plate.matrixAutoUpdate = false;
    S.add(this.plate);

    // chain of small letters: the association's name
    const chainM = metal('#ecc078', 0.2);
    for (const g of logo.name) {
      const geo = extrude(g.d, 0.12, 0.012, 0.8, 1.2, 2);
      geo.center();
      const m = new THREE.Mesh(geo, chainM);
      m.matrixAutoUpdate = false;
      m.frustumCulled = false;
      this.glyphs.push(m);
      S.add(m);
    }

    // crumbs that fly into the growing flourish
    const R = rng(7);
    const src = this.pieces.gold.mesh.geometry.getAttribute('position');
    const N = 1500;
    this.bits = new THREE.InstancedMesh(new THREE.TetrahedronGeometry(1), metal(GOLD, 0.25), N);
    for (let i = 0; i < N; i++) {
      const j = Math.floor(R() * (src.count / 3)) * 3, a = R(), b = R() * (1 - a);
      const p = V().fromBufferAttribute(src, j).multiplyScalar(a)
        .add(V().fromBufferAttribute(src, j + 1).multiplyScalar(b)).add(V().fromBufferAttribute(src, j + 2).multiplyScalar(1 - a - b));
      this.bitInfo.push({p, d: p.distanceTo(ROOT), r: R(), s: 0.005 + 0.014 * R() ** 2, axis: V(R() - 0.5, R() - 0.5, R() - 0.5).normalize()});
    }
    this.dust = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), metal('#ffcf70', 0.3), 90);
    for (const m of [this.bits, this.dust]) {
      m.frustumCulled = false;
      S.add(m);
    }
  }

  /** Emissive softboxes baked into a reflection map. */
  private studio() {
    const s = new THREE.Scene();
    s.add(new THREE.Mesh(new THREE.SphereGeometry(50, 32, 16), new THREE.ShaderMaterial({
      side: THREE.BackSide,
      vertexShader: 'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: 'varying vec3 p;void main(){gl_FragColor=vec4(mix(vec3(.012,.006,.008),vec3(.10,.045,.035),smoothstep(-.4,1.,p.y)),1.);}',
    })));
    const panel = (dir: [number, number, number], w: number, h: number, color: string, power: number, roll = 0) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({color: new THREE.Color(color).multiplyScalar(power), side: THREE.DoubleSide}));
      m.position.set(...dir).normalize().multiplyScalar(20);
      m.lookAt(0, 0, 0);
      m.rotateZ(roll);
      s.add(m);
    };
    panel([0.1, 1, 0.45], 22, 7, '#fff0dc', 9);
    panel([-1, 0.35, 0.6], 4, 22, '#ffe9d2', 11, 0.3);
    panel([1, 0.1, 0.5], 5, 18, '#ff9a3c', 7, -0.25);
    panel([-0.35, -0.8, 0.7], 16, 4, '#ff3a22', 5, 0.2);
    panel([0.45, 0.35, 1], 9, 2.2, '#fff6ea', 8, 0.5);
    panel([-0.5, -0.1, 1], 2, 14, '#ffd9b0', 5, 0.35);
    panel([0.05, 0.42, 1], 24, 5.5, '#fff0e0', 2.6);
    panel([0.2, 0.5, -1], 20, 5, '#ffdcb8', 8, 0.1);
    panel([-0.7, -0.2, -0.9], 5, 16, '#ff5a30', 6);
    const g = new THREE.PMREMGenerator(this.renderer);
    const t = g.fromScene(s, 0.012, 0.1, 100).texture;
    return t;
  }

  private place(k: string, m: THREE.Matrix4 | null, plate?: THREE.Matrix4) {
    const {mesh, mirror} = this.pieces[k];
    this.put(mesh, mirror, m, plate);
  }
  private put(mesh: THREE.Mesh, mirror: THREE.Mesh, m: THREE.Matrix4 | null, plate?: THREE.Matrix4) {
    mesh.visible = !!m;
    mirror.visible = !!(m && plate);
    if (!m) return;
    if (plate) {
      mesh.matrix.multiplyMatrices(plate, m);
      mirror.matrix.copy(plate).multiply(new THREE.Matrix4().makeScale(1, 1, -1)).multiply(m);
    } else mesh.matrix.copy(m);
  }
  /** Move a piece about its own centre while keeping its home position in the logo. */
  private about(k: string, off: THREE.Vector3, e: [number, number, number], s = 1) {
    const c = this.pieces[k].centre;
    return compose(c.clone().add(off), e, s).multiply(new THREE.Matrix4().makeTranslation(-c.x, -c.y, -c.z));
  }

  private pose(t: number): Shot {
    const S = this.scene, P = this.ribbons;
    this.plate.visible = false;
    for (const g of this.glyphs) g.visible = false;
    for (const k in this.pieces) {
      this.place(k, null);
      this.pieces[k].mesh.material = this.solid[k === 'gold' ? 1 : 0];
    }
    P.red.mesh.material = this.solid[0];
    P.gold.mesh.material = this.solid[1];
    this.bits.visible = false;
    for (const m of this.grow) {
      m.u.uGrow.value = 99;
      m.u.uBump.value = 0;
    }
    const env = S.environmentRotation;
    env.set(0, 0, 0);
    S.environmentIntensity = 1;
    const mood = (a: string, b: string, k: number, y = 0.6, ang = 0) => {
      this.bg.uniforms.a.value.set(a).multiplyScalar(k);
      this.bg.uniforms.b.value.set(b).multiplyScalar(k);
      this.bg.uniforms.y.value = y;
      this.bg.uniforms.ang.value = ang;
    };
    this.spot.intensity = 0;
    const I = new THREE.Matrix4();
    let shot: Shot;

    if (t < T.macro) {
      // 1. two bars drift out of the dark, twist and cross
      const u = t / T.macro, tw = inOut(prog(u, 0.25, 1)), near = inOut(prog(u, 0, 0.8));
      const bar = (sgn: number) => (q: number): [THREE.Vector3, THREE.Vector3, THREE.Vector3] => {
        const s = q - 0.5, a = tw * sgn * (s * 5 + 0.6) + sgn * 0.5 + u * 1.4;
        const c = V(s * 5.6, sgn * (0.95 * tw * Math.cos(s * 4.6) - 1.1 * tw * s * 1.6) , sgn * 0.8 * tw * Math.sin(s * 4));
        return [c, V(0, Math.cos(a), Math.sin(a)).multiplyScalar(0.2), V(0, -Math.sin(a), Math.cos(a)).multiplyScalar(0.13)];
      };
      P.red.r.update(0, bar(1));
      P.gold.r.update(0, bar(-1));
      const ang = mix(1.38, 0.72, inOut(u));
      this.put(P.red.mesh, P.red.mirror, compose(V(mix(-1.5, 0, near), mix(1.9, 0.1, near), 0), [0, mix(0.5, -0.2, u), ang]));
      this.put(P.gold.mesh, P.gold.mirror, compose(V(mix(1.7, 0, near), mix(-1.9, -0.1, near), mix(-1, 0, near)), [0, mix(-0.6, 0.3, u), ang + 0.04]));
      env.set(0.4 + u * 1.2, u * 1.6 - 0.4, 0);
      S.environmentIntensity = mix(0.12, 0.9, outC(prog(u, 0, 0.3)));
      mood('#1c0d10', '#070406', 0.6 * prog(u, 0, 0.4), 0.55);
      const z = mix(30, 25, u) - 13 * inC(prog(u, 0.72, 1));
      shot = {pos: V(0, 0, z), look: V(0, 0, 0), up: V(Math.sin(-0.25 * u), 1, 0), fov: FOV, focus: z, lens: 0.16, samples: 18};
    } else if (t < T.orbit) {
      // 2. macro: the gold flourish and the C grow out of crumbling metal
      const u = prog(t, T.macro, T.orbit);
      const g = mix(0.75, 3.5, Math.pow(prog(u, 0, 0.92), 1.15));
      this.grow.forEach((m) => { m.u.uGrow.value = g; m.u.uRoot.value.copy(ROOT); m.u.uBump.value = 0.3; });
      for (const k of EMBLEM) this.pieces[k].mesh.material = this.grow[k === 'gold' ? 1 : 0];
      for (const k of EMBLEM) this.place(k, I);
      this.put(P.red.mesh, P.red.mirror, null);
      this.put(P.gold.mesh, P.gold.mirror, null);
      this.bits.visible = true;
      const M = new THREE.Matrix4(), Q = new THREE.Quaternion();
      this.bitInfo.forEach((b, i) => {
        const ahead = b.d - g + 0.12; // >0: still travelling
        const on = clamp(1 - Math.abs(ahead - 0.1) / (0.18 + b.r * 0.42));
        const p = b.p.clone().addScaledVector(b.axis, Math.max(0, ahead) * (0.25 + 0.6 * b.r));
        M.compose(p, Q.setFromAxisAngle(b.axis, b.r * 20 + t * 4), V(1, 1, 1).multiplyScalar(b.s * on + 1e-6));
        this.bits.setMatrixAt(i, M);
      });
      this.bits.instanceMatrix.needsUpdate = true;
      const push = inC(prog(u, 0.8, 1));
      const look = V(lx(mix(262, 236, u)), ly(mix(560, 482, u)), 0.2);
      const dir = V(mix(1.0, 0.35, inOut(u)), mix(-1.9, -1.2, inOut(u)), mix(1.7, 2.3, u)).normalize();
      const dist = mix(3.7, 4.6, u) - 2.9 * push;
      env.set(0.1 - 0.25 * u, -0.5 + u * 0.9, 0);
      S.environmentIntensity = 0.72;
      mood('#2a1512', '#0b0506', 0.9, 0.5, 0.5);
      shot = {pos: look.clone().addScaledVector(dir, dist), look, up: V(0.55, 1, 0.1), fov: 30, focus: dist - 0.05 + push, lens: 0.075, samples: push > 0 ? 48 : 28};
    } else if (t < T.land) {
      // 3. rings orbit the emblem, then 4. everything is thrown into a swirl above the plate
      const u = prog(t, T.orbit, T.swirl), w = prog(t, T.swirl, T.land), sw = inOut(w), out = outQ(u);
      const spin = -0.7 + t * 0.2 + 6.0 * outC(u) + 5.2 * inC(w);
      const em = compose(V(0, mix(0, 1.4, sw), mix(0, 3, sw)), [0.12 + sw * 0.9, spin, 0.25 + sw * 0.7], mix(0.62, 0.95, out)).multiply(new THREE.Matrix4().makeTranslation(-EC.x, -EC.y, -EC.z));
      for (const k of EMBLEM) this.place(k, em);
      const ring = (R: number, wd: number) => (q: number): [THREE.Vector3, THREE.Vector3, THREE.Vector3] => {
        const a = q * TAU * 0.9999 + 1.2, n = V(Math.cos(a), Math.sin(a), 0);
        return [n.clone().multiplyScalar(R), n.multiplyScalar(wd), V(0, 0, 0.13)];
      };
      P.red.r.update(0, ring(3.75, 0.13));
      P.gold.r.update(0, ring(3.05, 0.1));
      const drop = V(0, -2.6 * sw, -1 * sw);
      const k0 = 1 - out;
      this.put(P.red.mesh, P.red.mirror, compose(drop.clone().add(V(0.6 * k0, 0, 9 * k0)), [0.15 + 2.4 * u * u + 1.1 * sw, 0.5 - 2.9 * out + 1.5 * sw, 0.2]));
      this.put(P.gold.mesh, P.gold.mirror, compose(drop.clone().add(V(-0.4 * k0, 0, 5 * k0)), [-0.1 - 1.5 * u * u + 2.2 * sw, 0.35 + 2.2 * out + 0.6 * sw, 0]));
      if (w > 0) {
        this.glyphs.forEach((m, i) => {
          m.visible = true;
          const half = i < 14 ? 0 : 1, j = half ? i - 14 : i;
          const e = outC(prog(w, 0, 0.7));
          const a = half * Math.PI + j * 0.2 - 5.2 * w * (0.6 + w) + 1.2;
          const r = mix(11, 4.4, e) + j * 0.13 + half * 0.5 - 1.6 * inC(w);
          m.matrix.copy(compose(V(Math.cos(a) * r, Math.sin(a) * r * 0.9 + 0.8, 3.2 * Math.sin(a * 0.9 + half) + mix(9, 0, e)), [0.4 + w * 2 + j * 0.12, half + w * 2.2, a + Math.PI / 2], 1.75));
        });
        LETTERS.forEach((k, i) => {
          const c = this.pieces[k].centre, a = i * 1.57 + 0.4 + w * 4.4, e = outC(w);
          this.place(k, compose(V(Math.cos(a) * mix(12, 3.4, e), Math.sin(a) * mix(12, 4.2, e), mix(8, 1, e)), [w * 4 + i, a, 0.6 * i + w * 2], 0.8).multiply(new THREE.Matrix4().makeTranslation(-c.x, -c.y, -c.z)));
        });
        this.plate.visible = true;
        const e = inOut(prog(w, 0.15, 1));
        this.plate.matrix.copy(compose(V(mix(7, 0, e), mix(-17, -4.2, e), mix(-6, -2, e)), [mix(-0.2, -1.15, e), mix(0.9, 0, e), mix(-0.9, 0.15, e)], 0.78));
      }
      const z = mix(17, 47, out) - 4 * sw - 24 * inC(prog(w, 0.72, 1));
      env.set(0.4 + u * 0.8 + w, 0.8 - u * 1.4 + w * 2.4, 0);
      S.environmentIntensity = mix(1.1, 1.35, sw);
      mood('#3a1c12', '#0a0507', mix(1, 0.75, u), mix(0.75, 0.35, sw), 0.2);
      const orb = 0.15 * u - 0.7 * inOut(w);
      shot = {
        pos: V(Math.sin(orb) * z, mix(-0.4, 4 * sw, w) + Math.sin(w * 3) * 1.5, Math.cos(orb) * z), look: V(0, -0.3 - 1.2 * sw, 0),
        up: V(0.12 * u + 0.7 * inOut(w), 1, 0), fov: FOV, focus: z, lens: mix(0.5, 0.36, u), samples: w > 0 || u < 0.25 ? 48 : 24,
      };
    } else {
      // 5-7. on the plate
      const spinT = prog(t, T.flip, T.settle);
      const spin = TAU * outC(inOut(spinT) * 0.35 + spinT * 0.65);
      const tilt = Math.sin(Math.PI * outC(spinT)) * 0.55 * (1 - spinT);
      const pm = compose(V(0, 0, 0), [tilt, spinT >= 1 ? 0 : spin, tilt * 0.6]);
      this.plate.visible = true;
      this.plate.matrix.copy(pm);
      const fall = (hit: number, dur: number, height: number) => {
        const k = prog(t, hit - dur, hit), b = t > hit ? Math.exp(-(t - hit) * 11) * Math.abs(Math.sin((t - hit) * 17)) * 0.16 : 0;
        return {z: height * (1 - k * k) + b, k};
      };
      for (const k of ['Ctop', 'Cbottom']) this.place(k, I, pm);
      const pf = {k: inOut(prog(t, T.land - 0.55, T.petalHit))};
      this.place('gold', this.about('gold', V(0, 0, 1.7 * (1 - pf.k)), [0.5 * (1 - pf.k), -0.7 * (1 - pf.k), 1.6 * (1 - pf.k)]), pm);
      const lf = fall(T.petalHit + 0.12, 0.45, 2.6);
      this.place('leafRed', this.about('leafRed', V(-0.6 * (1 - lf.k), 0, lf.z), [(1 - lf.k) * 1.2, (1 - lf.k) * -1.4, (1 - lf.k)]), pm);
      LETTERS.forEach((k, i) => {
        const f = fall(T.letterHits[i], 0.42, 4);
        this.place(k, t < T.letterHits[i] - 0.42 ? null : this.about(k, V(1.6 * (1 - f.k), 0.4 * (1 - f.k), f.z), [1.1 * (1 - f.k), 0.8 * (1 - f.k), -0.35 * (1 - f.k)]), pm);
      });
      const ak = prog(t, T.arcsHit - 0.62, T.arcsHit), un = inOut(prog(ak, 0, 0.85));
      const arc = (R: number, wd: number, dir: number) => (q: number): [THREE.Vector3, THREE.Vector3, THREE.Vector3] => {
        const a = Math.PI * (0.5 + dir * 0.5) - dir * 0 - q * TAU * 0.85 * dir, n = V(Math.cos(a), Math.sin(a), 0);
        return [n.clone().multiplyScalar(R).add(V(0, 2, 0)), n.multiplyScalar(wd), V(0, 0, 0.13)];
      };
      for (const [k, d] of [['red', 1], ['gold', 1]] as const) {
        if (ak <= 0) { this.put(P[k].mesh, P[k].mirror, null); continue; }
        P[k].r.update(un, arc(k === 'red' ? 3.75 : 3.05, 0.12, d));
        const hgt = (1 - ak * ak) * 6;
        this.put(P[k].mesh, P[k].mirror, compose(V(0, (1 - un) * 2, hgt), [(1 - un) * 1.1, (1 - un) * 0.9, 0]), pm);
      }

      if (t < T.letters) {
        const u = prog(t, T.land, T.letters), e = outC(u);
        const look = V(mix(-5.0, -4.75, e), mix(-1.3, -0.9, u), mix(0.55, 0.2, u));
        const pos = V(mix(-6.4, -8.2, u), mix(-7.6, -6.3, e), mix(3.0, 5.0, u));
        env.set(-1.25 + 0.25 * u, 0.2 + u * 0.7, 0.2);
        mood('#4a1c14', '#140709', 1, 0.95);
        shot = {pos, look, up: V(0, 0, 1), fov: 30, focus: pos.distanceTo(look) + 0.2, lens: 0.075, samples: t < T.land + 0.3 || (t > T.petalHit - 0.35 && t < T.petalHit + 0.15) ? 48 : 28};
      } else {
        const u = prog(t, T.letters, T.flip), rise = inOut(prog(t, T.flip - 0.7, T.flip + 0.75)), s = inOut(prog(u, 0, 0.85));
        const x = mix(-2.6, 3.5, s);
        const look = V(x + 0.3, -0.5, 0.4).lerp(V(lx(HERO.x), ly(HERO.y), 0), rise);
        const d = heroDistance(t);
        const pos = V(x - 1.2, -7.4, mix(3.4, 5, u)).lerp(V(lx(HERO.x), ly(HERO.y), d), rise);
        if (rise >= 1) pos.set(lx(HERO.x), ly(HERO.y), d);
        const sweep = inOut(prog(t, T.sweep - 0.3, T.sweep + 1.3)), hold = prog(t, T.settle, DURATION);
        env.set(mix(-1.15, 0.0, rise), mix(0.5 + u * 0.6, 0.04 + 0.13 * inOut(hold), rise), 0);
        S.environmentIntensity = 1;
        S.environmentIntensity = mix(1, 1.7, rise);
        mood('#43201a', '#120708', mix(1, 0.8, rise), mix(0.95, 0.55, rise));
        this.spot.position.set(mix(-13, 13, sweep), 2.2, 4.5);
        this.spot.intensity = 260 * Math.sin(Math.PI * sweep);
        const f = pos.distanceTo(look);
        shot = {pos, look, up: V(0, mix(0.001, 1, rise), 1 - rise), fov: mix(30, FOV, rise), focus: f + 0.2 * (1 - rise), lens: mix(0.085, 0.12, rise), samples: t > T.settle + 0.1 ? 20 : t > T.flip ? 44 : 64};
      }
    }
    this.spot.visible = this.spot.intensity > 0; // an unlit light still costs shading time
    // sparse gold flecks for depth
    const R = rng(21), M = new THREE.Matrix4();
    const f = shot.pos.clone().sub(shot.look).normalize();
    const calm = t > T.settle - 0.4 ? 1 - 0.6 * prog(t, T.settle - 0.4, T.settle + 1) : 1;
    const span = shot.focus * 0.32;
    for (let i = 0; i < 90; i++) {
      const p = V(R() - 0.5, R() - 0.5, R() - 0.5).multiplyScalar(span * 2.4);
      p.addScaledVector(f, -0.7 * p.dot(f));
      const sz = span * (0.0012 + 0.0035 * R() ** 3) * calm;
      p.add(V(Math.sin(t * 0.5 + i), t * 0.35 + Math.cos(i), Math.cos(t * 0.4 + i * 2)).multiplyScalar(span * 0.05)).addScaledVector(f, span * 0.12).add(shot.look);
      M.compose(p, new THREE.Quaternion().setFromAxisAngle(V(0.6, 0.8, 0), t * 3 + i), V(sz, sz, sz * 0.4));
      this.dust.setMatrixAt(i, M);
    }
    this.dust.instanceMatrix.needsUpdate = true;
    return shot;
  }

  render(frame: number) {
    const n0 = Math.max(4, Math.round(this.pose(frame / FPS).samples * this.quality));
    const still = frame / FPS > T.settle + 0.1;
    this.acc.begin();
    for (let i = 0; i < n0; i++) {
      // half-frame shutter; never sample across a cut
      const t0 = frame / FPS;
      let t = t0 + (still ? 0 : ((i + 0.5) / n0) * (0.55 / FPS));
      for (const cut of [T.macro, T.orbit, T.land, T.letters]) if (t0 < cut && t >= cut) t = cut - 1e-4;
      const s = this.pose(t), c = this.cam;
      c.fov = s.fov;
      c.updateProjectionMatrix();
      c.up.copy(s.up).normalize();
      c.position.copy(s.pos);
      c.lookAt(s.look);
      c.updateMatrix();
      const k = (i * 0.618034) % 1, a = i * 2.399963, r = s.lens * Math.sqrt((((i * 7) % n0) + 0.5) / n0);
      const dx = r * Math.cos(a), dy = r * Math.sin(a), e = c.projectionMatrix.elements;
      c.translateX(dx);
      c.translateY(dy);
      e[8] -= (e[0] * dx) / s.focus + ((k - 0.5) * 2.4) / this.w;
      e[9] -= (e[5] * dy) / s.focus + ((((i * 0.754878) % 1) - 0.5) * 2.4) / this.h;
      c.projectionMatrixInverse.copy(c.projectionMatrix).invert();
      c.updateMatrixWorld();
      this.acc.sample(this.scene, c, 1 / n0);
    }
    this.acc.finish(frame);
  }
  dispose() { this.renderer.dispose(); }
}
