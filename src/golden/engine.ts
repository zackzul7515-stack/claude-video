import * as THREE from 'three';
import {loadMaps, Maps, rng} from './kit';
import {beatStone, beatMacro, beatSwirl, beatPortrait, beatIsland} from './beats';

export const FPS = 24;
/** Start frame of each beat; the last one is the end card. */
export const CUTS = [0, 53, 134, 217, 301, 447];
export const TOTAL = 508;

export type View = {pos: [number, number, number]; look: [number, number, number]; fov: number; roll?: number; focus: number; lens: number; exposure?: number; bloomFrom?: number};
export type Beat = {scene: THREE.Scene; key: THREE.DirectionalLight; keyPos: THREE.Vector3; keySize: number; dome: THREE.DirectionalLight; update: (t: number) => View};
export type Ctx = {renderer: THREE.WebGLRenderer; maps: Maps; w: number; h: number};

export const lights = (scene: THREE.Scene, pos: [number, number, number], color: number, power: number, keySize: number, dome: [number, number], span: number) => {
  const mk = (c: number, p: number, res: number) => {
    const l = new THREE.DirectionalLight(c, p); l.castShadow = true; l.shadow.mapSize.set(res, res); l.shadow.radius = 1.5; l.shadow.normalBias = 0.006; l.shadow.bias = -0.0004;
    Object.assign(l.shadow.camera, {left: -span, right: span, top: span, bottom: -span, near: 0.1, far: 24}); scene.add(l, l.target); return l;
  };
  return {key: mk(color, power, 2048), keyPos: new THREE.Vector3(...pos), keySize, dome: mk(dome[0], dome[1], 1024)};
};

const halton = (i: number, b: number) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; };
const QUAD_VS = 'varying vec2 uv_; void main(){uv_=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.);}';

/** Averages many sub-frames per frame: real depth of field, soft shadows, ambient occlusion and motion blur. */
export class Engine {
  r: THREE.WebGLRenderer; beats: (Beat | null)[] = [null, null, null, null, null]; maps!: Maps;
  cam = new THREE.PerspectiveCamera(); one: THREE.WebGLRenderTarget; sum: THREE.WebGLRenderTarget; b1: THREE.WebGLRenderTarget; b2: THREE.WebGLRenderTarget;
  quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); qs = new THREE.Scene(); qc = new THREE.OrthographicCamera();
  add: THREE.ShaderMaterial; blur: THREE.ShaderMaterial; post: THREE.ShaderMaterial;
  constructor(canvas: HTMLCanvasElement, private w: number, private h: number) {
    this.r = new THREE.WebGLRenderer({canvas, antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance'});
    this.r.setSize(w, h, false); this.r.shadowMap.enabled = true; this.r.shadowMap.type = THREE.PCFShadowMap; this.r.autoClear = true;
    const rt = (a: number, b: number, type: THREE.TextureDataType, depth = false) => new THREE.WebGLRenderTarget(a, b, {type, depthBuffer: depth});
    this.one = rt(w, h, THREE.HalfFloatType, true); this.sum = rt(w, h, THREE.FloatType); this.b1 = rt(w >> 2, h >> 2, THREE.HalfFloatType); this.b2 = this.b1.clone();
    const mat = (fragmentShader: string, uniforms: Record<string, THREE.IUniform>, o = {}) => new THREE.ShaderMaterial({vertexShader: QUAD_VS, fragmentShader, uniforms, depthTest: false, depthWrite: false, ...o});
    this.add = mat('varying vec2 uv_; uniform sampler2D t; uniform float k; void main(){gl_FragColor=vec4(min(texture2D(t,uv_).rgb,vec3(14.))*k,1.);}', {t: {value: null}, k: {value: 1}}, {blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, transparent: true});
    this.blur = mat('varying vec2 uv_; uniform sampler2D t; uniform vec2 d; uniform float cut; void main(){vec3 c=vec3(0.);float s=0.;for(int i=-14;i<=14;i++){float g=exp(-float(i*i)/70.);vec3 x=texture2D(t,uv_+d*float(i)).rgb;c+=g*max(x-cut,0.);s+=g;}gl_FragColor=vec4(c/s,1.);}', {t: {value: null}, d: {value: new THREE.Vector2()}, cut: {value: 0}});
    this.post = mat(`varying vec2 uv_; uniform sampler2D t,b; uniform float ex,seed;
      vec3 aces(vec3 v){v=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777)*v; v=(v*(v+.0245786)-.000090537)/(v*(.983729*v+.4329510)+.238081); return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*v,0.,1.);}
      float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233))+seed)*43758.5453);}
      void main(){vec3 c=texture2D(t,uv_).rgb+texture2D(b,uv_).rgb*.55; vec2 q=(uv_-.5)*vec2(.8,1.); c*=ex*(1.-.75*dot(q,q)*1.6);
        c=aces(c); c=mix(12.92*c,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c)); c+=(h(gl_FragCoord.xy)-.5)*.018; gl_FragColor=vec4(c,1.);}`,
      {t: {value: null}, b: {value: null}, ex: {value: 1}, seed: {value: 0}});
    this.quad.frustumCulled = false; this.qs.add(this.quad);
  }
  async load(url: (n: string) => string) { this.maps = await loadMaps(url, this.r.capabilities.getMaxAnisotropy()); }
  private pass(m: THREE.ShaderMaterial, to: THREE.WebGLRenderTarget | null, clear = true) { this.quad.material = m; this.r.autoClear = clear; this.r.setRenderTarget(to); this.r.render(this.qs, this.qc); this.r.autoClear = true; }
  render(frame: number, samples: number) {
    const bi = CUTS.findIndex((c, i) => frame >= c && frame < (CUTS[i + 1] ?? 0));
    this.r.setClearColor(0, 1);
    if (bi < 0) { this.r.setRenderTarget(null); this.r.clear(); return; }
    const make = [beatStone, beatMacro, beatSwirl, beatPortrait, beatIsland][bi];
    const beat = (this.beats[bi] ??= make({renderer: this.r, maps: this.maps, w: this.w, h: this.h}));
    this.r.setRenderTarget(this.sum); this.r.clear();
    const {cam} = this, rnd = rng(7), v = new THREE.Vector3(); let ex = 1, cut = 0.95;
    for (let i = 0; i < samples; i++) {
      const u = (b: number) => halton(i + 1, b);
      const t = (frame - CUTS[bi] + 0.38 * ((i + rnd()) / samples)) / FPS, view = beat.update(t); ex = view.exposure ?? 1; cut = view.bloomFrom ?? 0.95;
      const a = u(2) * 6.2832, rad = Math.sqrt(u(3));
      cam.fov = view.fov; cam.aspect = this.w / this.h; cam.near = 0.05; cam.far = 60; cam.up.set(0, 1, 0); cam.position.set(...view.pos); cam.lookAt(...view.look); cam.rotateZ(view.roll ?? 0); cam.updateProjectionMatrix();
      const dx = Math.cos(a) * rad * view.lens, dy = Math.sin(a) * rad * view.lens, P = cam.projectionMatrix.elements;
      cam.translateX(dx); cam.translateY(dy);
      P[8] += (-P[0] * dx) / view.focus + ((u(5) - 0.5) * 2) / this.w; P[9] += (-P[5] * dy) / view.focus + ((u(7) - 0.5) * 2) / this.h;
      cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
      v.set(u(3) - 0.5, u(5) - 0.5, u(2) - 0.5).multiplyScalar(beat.keySize * 2); beat.key.position.copy(beat.keyPos).add(v).add(beat.key.target.position);
      const p = u(3) * 6.2832, c = Math.sqrt(1 - u(2) * 0.96), s = Math.sqrt(1 - c * c); beat.dome.position.set(Math.cos(p) * s, c, Math.sin(p) * s).multiplyScalar(10).add(beat.dome.target.position);
      this.r.setRenderTarget(this.one); this.r.render(beat.scene, cam);
      this.add.uniforms.t.value = this.one.texture; this.add.uniforms.k.value = 1 / samples; this.pass(this.add, this.sum, false);
    }
    const b = this.blur.uniforms, q = [5 / 1080, 5 / 1920];
    b.t.value = this.sum.texture; b.d.value.set(q[0], 0); b.cut.value = cut; this.pass(this.blur, this.b1);
    b.t.value = this.b1.texture; b.d.value.set(0, q[1]); b.cut.value = 0; this.pass(this.blur, this.b2);
    const o = this.post.uniforms; o.t.value = this.sum.texture; o.b.value = this.b2.texture; o.ex.value = ex; o.seed.value = frame % 97; this.pass(this.post, null);
  }
}
