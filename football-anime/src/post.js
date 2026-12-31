// Ink lines, aura flames, bloom, speed lines, impact frames.
import * as THREE from "../assets/lib/three.module.js";
const NOISE = `
float h2(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float n2(vec2 x){vec2 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*n2(p);p=p*2.03+7.1;a*=.5;}return s;}`;
const HEAD = `precision highp float; in vec2 vU; out vec4 o; uniform float uT; uniform vec2 uR;` + NOISE;
const quad = (frag, U) => new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, depthTest: false, depthWrite: false, uniforms: U, vertexShader: `out vec2 vU; void main(){vU=uv;gl_Position=vec4(position.xy,0.,1.);}`, fragmentShader: HEAD + frag });
const v = (x) => ({ value: x });

export function makePost(renderer, W, H) {
  const rt = (w, h, o = {}) => new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, depthBuffer: false, ...o });
  const main = rt(W, H, { count: 2, depthBuffer: true, samples: 4 });
  main.textures[1].minFilter = main.textures[1].magFilter = THREE.NearestFilter;
  const aura = rt(W / 2, H / 2), br = rt(W / 4, H / 4), bA = rt(W / 4, H / 4), bB = rt(W / 4, H / 4);
  const R = v(new THREE.Vector2(W, H)), T = v(0);
  const c = { uT: T, uR: R };
  const F = { // per-frame look, reset by every shot
    aura: 0, auraLen: 0.16, auraDir: [0, 1], auraId: 9, auraC: ["#0a49ff", "#19b8ff", "#e6fdff"],
    radial: 0, radC: [0.5, 0.5], radCol: "#ffffff", radIn: 0.35, side: 0, sideY: 0, impact: 0, flash: 0, dark: 0, vig: 0.5, bloom: 0.8, shake: [0, 0], ca: 0, tint: "#ffffff", bars: 0, ink: 1, fade: 0, grid: 0, heroZ: 0, eye: 0, halft: 0,
  };
  const mAura = quad(`uniform sampler2D G; uniform float uLen,uId; uniform vec2 uDir;
    float m(vec2 p){ if(p.x<0.||p.y<0.||p.x>1.||p.y>1.)return 0.; float i=texture(G,p).w; return (i>uId*10.+.5&&i<uId*10.+9.5)?1.:0.; }
    void main(){ float a=0.; vec2 asp=vec2(uR.y/uR.x,1.); float tt=floor(uT*12.)/12.; vec2 side=vec2(uDir.y,-uDir.x);
      for(int i=0;i<22;i++){ float k=float(i)/21.; vec2 p=vU/asp;
        float w=(fbm(p*vec2(9.)-uDir*tt*5.+k*.6)-.47)*.14*(.25+k)+ (n2(p*26.-uDir*tt*11.)-.5)*.035*k;
        vec2 q=vU-(uDir*k*uLen*(.55+.9*fbm(p*5.5-uDir*tt*3.))-side*w)*asp; a=max(a,m(q)*(1.-k*.93)); }
      o=vec4(a,0.,0.,1.); }`, { ...c, G: v(main.textures[1]), uLen: v(0), uId: v(1), uDir: v(new THREE.Vector2(0, 1)) });
  const mBright = quad(`uniform sampler2D C,A; uniform float uA; void main(){ vec3 c=vec3(0.); for(int x=-1;x<=1;x+=2)for(int y=-1;y<=1;y+=2) c+=min(texture(C,vU+vec2(x,y)/uR).rgb,vec3(6.)); c*=.25; float a=texture(A,vU).r*uA; float l=max(c.r,max(c.g,c.b)); o=vec4(c*smoothstep(.85,1.5,l)+vec3(.05,.35,1.)*a*.55,1.); }`, { ...c, C: v(main.textures[0]), A: v(aura.texture), uA: v(0) });
  const mBlur = quad(`uniform sampler2D S; uniform vec2 d; void main(){ vec3 s=vec3(0.); float w=0.; for(int i=-9;i<=9;i++){ float g=exp(-float(i*i)/32.); s+=texture(S,vU+d*float(i)/uR).rgb*g; w+=g; } o=vec4(s/w,1.); }`, { ...c, S: v(null), d: v(new THREE.Vector2()) });
  const mOut = quad(`uniform sampler2D C,G,A,B,B2; uniform vec3 a0,a1,a2,radCol,tint; uniform float uA,radial,radIn,side,sideY,impact,flash,dark,vig,bloom,ca,bars,ink,fade,halft,uId,heroZ; uniform vec2 radC,shake;
    float hero(vec4 g){ return (g.w>uId*10.+.5&&g.w<uId*10.+9.5)?1.:0.; }
    float edge(vec2 u){ vec2 px=1.35/uR; float wob=.75+.55*n2(u*vec2(70.,40.)+floor(uT*8.)*3.); px*=wob; vec4 c0=texture(G,u); float e=0.;
      for(int i=0;i<4;i++){ vec2 d=i==0?vec2(1,0):i==1?vec2(0,1):i==2?vec2(.7,.7):vec2(.7,-.7); vec4 a=texture(G,u+d*px),b=texture(G,u-d*px); float mx=max(max(a.w,b.w),c0.w); if(mx<.5)continue;
        if(abs(a.w-b.w)>.5) e=max(e,1.);
        float dz=abs(a.z+b.z-2.*c0.z)/c0.z; e=max(e,smoothstep(.012,.03,dz)); 
        float dn=length(a.xy-b.xy); if(a.w<44.||a.w>55.) e=max(e,smoothstep(.42,.75,dn)*.9); }
      float z=c0.z; return e*mix(1.,.45,smoothstep(14.,55.,z)); }
    vec3 aces(vec3 x){ return x/(1.+max(vec3(0.),x-.75)*.55); }
    void main(){ vec2 u=vU+shake; vec2 cu=u-.5; vec2 r2=cu*ca;
      vec3 c=texture(C,u).rgb; if(ca>0.){ c.r=texture(C,u+r2).r; c.b=texture(C,u-r2).b; }
      vec4 g=texture(G,u); float h=hero(g);
      float e=edge(u)*ink;
      if(dark>0.) c=mix(c,c*vec3(.10,.13,.26),dark*(1.-h));
      float asp=uR.x/uR.y, tt=floor(uT*12.);
      // aura behind (full) and licking over the body (thin)
      if(uA>0.){ float a=texture(A,u).r; float vis=(1.-h)*(g.z>.01&&g.z<heroZ-.05?0.:1.); float t0=step(.10,a),t1=step(.42,a),t2=step(.86,a);
        vec3 ac=mix(a0,a1,t1); ac=mix(ac,a2,t2); c=mix(c,ac*(1.+.5*t2),t0*vis*uA*mix(.72,.95,t1)); 
        float nb=0.; e*=mix(1.,1.,h); }
      c=mix(c,vec3(.012,.014,.04),clamp(e,0.,1.));
      // side streaks
      if(side>0.){ vec2 q=u; float y=q.y*uR.y/uR.y*70.; float row=floor(y); float rr=h2(vec2(row,3.+floor(tt/2.))); float x=q.x*.7+tt*(.9+rr)+rr*17.; float s=step(.80,n2(vec2(x*1.2,row*7.3)))*step(.35,rr)*(1.-smoothstep(.2,.5,abs(fract(y)-.5)));
        float m=smoothstep(.12,.46,abs(q.y-.5-sideY)); c=mix(c,vec3(.82,.95,1.),s*m*side*(1.-h)); }
      // radial focus lines
      if(radial>0.){ vec2 p=(u-radC)*vec2(asp,1.); float an=atan(p.y,p.x)*38.2, r=length(p); float s=0.; for(int k=0;k<2;k++){ float aa=an*(1.+float(k)*.83); float id=floor(aa); float rn=h2(vec2(id,tt+float(k)*31.)); float wd=.5*smoothstep(radIn+rn*.35,radIn+rn*.35+.75,r); s=max(s,step(abs(fract(aa)-.5),wd*(.35+.65*h2(vec2(id,tt*1.7+9.))))*step(.3,rn)); }
        c=mix(c,radCol,s*radial*mix(1.,.25,h)); }
      c+=mix(1.,.35,h*min(uA,1.))*(texture(B,u).rgb*.85+texture(B2,u).rgb*vec3(.5,.7,1.)*.7)*bloom;
      c*=tint; c*=1.-vig*smoothstep(.35,1.05,length(cu*vec2(1.25,1.15)));
      if(halft>0.){ vec2 hp=mat2(.707,-.707,.707,.707)*(u*uR)/9.; float d=length(fract(hp)-.5); float lum=dot(c,vec3(.3,.6,.1)); c=mix(c,c*.35,halft*(1.-h)*step(d,.52-lum*1.5)); }
      if(impact>0.){ float lum=dot(c,vec3(.35,.5,.15)); float an=0.; float th=.16+.1*(n2(u*vec2(30.,200.))-.5); float w=step(th,lum); if(h>.5) w=1.-step(.22,lum); if(impact>1.5) w=1.-w; vec3 k=mix(vec3(.012,.01,.03),vec3(1.),w); if(impact>2.5) k=mix(vec3(.02,.01,.05),vec3(.0,.42,1.),w); c=k; }
      c=mix(c,vec3(1.),flash);
      c=aces(max(c,0.)); c=pow(c,vec3(1./2.2)); c=mix(c,c*c*(3.-2.*c),.28);
      c+=(h2(u*uR+tt*13.)-.5)*.022;
      c*=1.-fade; if(abs(vU.y-.5)>.5-bars) c=vec3(0.);
      o=vec4(c,1.); }`, { ...c, C: v(main.textures[0]), G: v(main.textures[1]), A: v(aura.texture), B: v(bA.texture), B2: v(bB.texture), a0: v(new THREE.Color()), a1: v(new THREE.Color()), a2: v(new THREE.Color()), radCol: v(new THREE.Color()), tint: v(new THREE.Color()), uA: v(0), uId: v(1), heroZ: v(0), radC: v(new THREE.Vector2()), shake: v(new THREE.Vector2()), ...Object.fromEntries("radial radIn side sideY impact flash dark vig bloom ca bars ink fade halft".split(" ").map((k) => [k, v(0)])) });
  const sc = new THREE.Scene(), cam = new THREE.Camera(), qd = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mOut); qd.frustumCulled = false; sc.add(qd);
  const pass = (m, t) => { qd.material = m; renderer.setRenderTarget(t); renderer.render(sc, cam); };
  const DEF = JSON.stringify(F);
  return {
    main, F, NOISE, reset() { Object.assign(F, JSON.parse(DEF)); },
    render(scene, camera, t) {
      T.value = t; renderer.setRenderTarget(main); renderer.clear(); renderer.render(scene, camera);
      const a = mAura.uniforms, o = mOut.uniforms; a.uLen.value = F.auraLen; a.uId.value = F.auraId; a.uDir.value.set(...F.auraDir).normalize();
      if (F.aura > 0) pass(mAura, aura);
      mBright.uniforms.uA.value = o.uA.value = F.aura; pass(mBright, br);
      const b = mBlur.uniforms; b.S.value = br.texture; b.d.value.set(5, 0); pass(mBlur, bB); b.S.value = bB.texture; b.d.value.set(0, 5); pass(mBlur, bA);
      b.S.value = bA.texture; b.d.value.set(15, 0); pass(mBlur, bB);
      ["a0", "a1", "a2"].forEach((k, i) => o[k].value.set(F.auraC[i])); o.radCol.value.set(F.radCol); o.tint.value.set(F.tint); o.uId.value = F.auraId; o.heroZ.value = F.heroZ; o.radC.value.set(...F.radC); o.shake.value.set(...F.shake);
      for (const k of "radial radIn side sideY impact flash dark vig bloom ca bars ink fade halft".split(" ")) o[k].value = F[k];
      pass(mOut, null);
    },
  };
}
