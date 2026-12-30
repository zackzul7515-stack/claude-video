import * as THREE from 'three';

const VS = 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy*2.,0.,1.);}';
const pass = (fragmentShader: string, uniforms: Record<string, THREE.IUniform>, extra = {}) =>
  new THREE.ShaderMaterial({vertexShader: VS, fragmentShader, uniforms, depthTest: false, depthWrite: false, ...extra});

/** Averages many jittered renders (motion blur + lens blur + AA), then adds bloom, film tone and grain. */
export class Accumulator {
  private one: THREE.WebGLRenderTarget;
  private sum: THREE.WebGLRenderTarget;
  private mips: THREE.WebGLRenderTarget[] = [];
  private cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private quad = new THREE.Mesh(new THREE.PlaneGeometry(1, 1));
  private scene = new THREE.Scene();
  private add = pass('varying vec2 v;uniform sampler2D m;uniform float k;void main(){gl_FragColor=vec4(min(texture2D(m,v).rgb,vec3(7.))*k,1.);}',
    {m: {value: null}, k: {value: 1}}, {blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendEquation: THREE.AddEquation});
  private down = pass(`varying vec2 v;uniform sampler2D m;uniform vec2 px;uniform float th;void main(){vec3 c=vec3(0.);
    for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++){float w=(x==0?2.:1.)*(y==0?2.:1.);c+=w*texture2D(m,v+vec2(x,y)*px).rgb;}c/=16.;
    float l=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c*smoothstep(th,th*3.+1e-4,l),1.);}`, {m: {value: null}, px: {value: new THREE.Vector2()}, th: {value: 0}});
  private up = pass(`varying vec2 v;uniform sampler2D m;uniform vec2 px;uniform float k;void main(){vec3 c=vec3(0.);
    for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++){float w=(x==0?2.:1.)*(y==0?2.:1.);c+=w*texture2D(m,v+vec2(x,y)*px).rgb;}gl_FragColor=vec4(c/16.*k,1.);}`,
    {m: {value: null}, px: {value: new THREE.Vector2()}, k: {value: 1}}, {blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendEquation: THREE.AddEquation});
  private out = pass(`varying vec2 v;uniform sampler2D m,b;uniform float f;
    float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233))+f*1.37)*43758.5453);}
    vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
    void main(){vec2 d=v-.5;float r=dot(d,d);vec2 o=d*r*.006;
      vec3 c=vec3(texture2D(m,v+o).r,texture2D(m,v).g,texture2D(m,v-o).b)+texture2D(b,v).rgb*vec3(1.,.86,.8)*.16;
      float L=dot(c,vec3(.25,.65,.1));c=mix(c,vec3(L),.10+.35*smoothstep(.6,5.,max(c.r,c.g)));c*=1.-r*.75;c=aces(c*.92);c=mix(12.92*c,1.055*pow(max(c,0.),vec3(1./2.4))-.055,step(.0031308,c));
      c+=(h(gl_FragCoord.xy)-.5)*.022;gl_FragColor=vec4(c,1.);}`, {m: {value: null}, b: {value: null}, f: {value: 0}});

  constructor(private r: THREE.WebGLRenderer, private w: number, private h: number) {
    const o = {type: THREE.HalfFloatType, generateMipmaps: false};
    this.one = new THREE.WebGLRenderTarget(w, h, {...o, stencilBuffer: true});
    this.sum = new THREE.WebGLRenderTarget(w, h, {type: THREE.FloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter});
    const levels = Math.round(7 + Math.log2(w / 1080)); // same glow size at any resolution
    for (let i = 1; i <= levels; i++) this.mips.push(new THREE.WebGLRenderTarget(Math.ceil(w / 2 ** i), Math.ceil(h / 2 ** i), {...o, depthBuffer: false}));
    r.getContext().getExtension('EXT_float_blend');
    r.getContext().getExtension('OES_texture_float_linear');
    this.quad.frustumCulled = false;
    this.scene.add(this.quad);
  }
  private draw(m: THREE.Material, t: THREE.WebGLRenderTarget | null, clear: boolean) {
    this.quad.material = m;
    this.r.setRenderTarget(t);
    if (clear) this.r.clear();
    this.r.render(this.scene, this.cam);
  }
  begin() {
    this.r.setClearColor(0, 1);
    this.r.setRenderTarget(this.sum);
    this.r.clear();
  }
  sample(s: THREE.Scene, c: THREE.Camera, k: number) {
    this.r.setRenderTarget(this.one);
    this.r.clear(true, true, true);
    this.r.render(s, c);
    this.add.uniforms.m.value = this.one.texture;
    this.add.uniforms.k.value = k;
    this.draw(this.add, this.sum, false);
  }
  finish(frame: number) {
    let src = this.sum;
    this.mips.forEach((t, i) => {
      this.down.uniforms.m.value = src.texture;
      this.down.uniforms.px.value.set(1 / src.width, 1 / src.height);
      this.down.uniforms.th.value = i ? 0 : 0.7;
      this.draw(this.down, t, true);
      src = t;
    });
    for (let i = this.mips.length - 1; i > 0; i--) {
      this.up.uniforms.m.value = this.mips[i].texture;
      this.up.uniforms.px.value.set(1 / this.mips[i].width, 1 / this.mips[i].height);
      this.up.uniforms.k.value = 0.9;
      this.draw(this.up, this.mips[i - 1], false);
    }
    this.out.uniforms.m.value = this.sum.texture;
    this.out.uniforms.b.value = this.mips[0].texture;
    this.out.uniforms.f.value = frame % 97;
    this.draw(this.out, null, true);
  }
}
