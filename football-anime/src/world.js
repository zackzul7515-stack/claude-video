// Stadium, pitch, goal, ball, energy trail, debris, and the 2D eye close-up plate.
import * as THREE from "../assets/lib/three.module.js";
const V3 = THREE.Vector3;
const NO = `float h2(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float n2(vec2 x){vec2 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*n2(p);p=p*2.03+7.1;a*=.5;}return s;}`;
const VS = `out vec3 vP,vL,vN; out vec2 vU; out float vZ; void main(){ vU=uv; vL=position; vec4 w=modelMatrix*vec4(position,1.); vP=w.xyz; vN=normalize(mat3(modelMatrix)*normal); vec4 mv=viewMatrix*w; vZ=-mv.z; gl_Position=projectionMatrix*mv; }`;
const FH = `precision highp float; layout(location=0) out vec4 oC; layout(location=1) out vec4 oG; in vec3 vP,vL,vN; in vec2 vU; in float vZ; uniform float uT,uVis,uMove; ` + NO;
export const G = { uT: { value: 0 }, uVis: { value: 0 }, uMove: { value: 0 }, uBulge: { value: 0 }, uHit: { value: new V3(0, 1.6, 54.5) } };
const mat = (frag, U = {}, o = {}) => new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: o.vs || VS, fragmentShader: FH + frag, uniforms: { ...G, ...U }, side: o.side ?? THREE.DoubleSide });
const v = (x) => ({ value: x });
export const c3 = (h) => new THREE.Color(h);

export function makeWorld(scene) {
  const env = new THREE.Group(); scene.add(env);
  const add = (geo, m, p = env) => { const x = new THREE.Mesh(geo, m); x.frustumCulled = false; p.add(x); return x; };
  // sky
  const sky = add(new THREE.SphereGeometry(400, 32, 20), mat(`void main(){ vec3 d=normalize(vL); float y=d.y; vec3 c=mix(vec3(.035,.13,.32),vec3(.006,.014,.06),smoothstep(0.,.55,y)); vec2 q=d.xz/(max(y,0.)+.3)*2.2+20.; float cl=fbm(q+vec2(uT*.03,0.)); float s1=smoothstep(.5,.53,cl), s2=smoothstep(.6,.63,cl); c=mix(c,vec3(.05,.12,.28),s1*.8*(1.-y)); c=mix(c,vec3(.10,.22,.42),s2*.7*(1.-y)); 
    vec2 g=floor(d.xy*vec2(sign(d.z)*160.,160.)); c+=step(.9965,h2(g))*(1.-s1)*.8*smoothstep(.1,.4,y); c*=mix(1.,.12,uVis); oC=vec4(c,1.); oG=vec4(.5,.5,990.,0.); }`));
  // pitch
  add(new THREE.PlaneGeometry(150, 190).rotateX(-Math.PI / 2), mat(`float box(vec2 p,vec2 b){vec2 d=abs(p)-b;return length(max(d,0.))+min(max(d.x,d.y),0.);} float L(float d){float w=fwidth(d);return 1.-smoothstep(.06,.06+w*1.2,abs(d));}
    void main(){ vec2 p=vP.xz; float st=step(.5,fract(p.y/11.)); vec3 a=vec3(.035,.23,.125),b=vec3(.055,.32,.15); vec3 c=mix(a,b,st);
      vec2 sq=vec2(p.x*mix(3.5,9.,uMove),p.y*mix(3.5,.35,uMove)); float gr=n2(sq*1.7)*.6+n2(sq*4.1)*.4; float near=1.-smoothstep(4.,26.,vZ);
      c*=1.+(smoothstep(.55,.6,gr)*.32-smoothstep(.42,.36,gr)*.28)*near; c*=.9+.25*n2(p*.12);
      float d=1e5; vec2 q=vec2(p.x,abs(p.y)); float ln=L(box(p,vec2(34.,52.5))); ln=max(ln,L(p.y)*step(abs(p.x),34.)); ln=max(ln,L(length(p)-9.15)); ln=max(ln,L(box(q-vec2(0.,44.25),vec2(20.16,8.25)))); ln=max(ln,L(box(q-vec2(0.,49.75),vec2(9.16,2.75)))); ln=max(ln,L(length(q-vec2(0.,41.5))-9.15)*step(q.y,36.)); ln=max(ln,1.-smoothstep(.13,.16,length(q-vec2(0.,41.5))));
      c=mix(c,vec3(.75,.88,.92),ln*(.88+.12*gr)); c=mix(c,vec3(.05,.17,.3),smoothstep(30.,130.,vZ)*.55);
      if(uVis>0.){ vec2 h=p*1.1; vec2 r=vec2(1.,1.732),aa=mod(h,r)-r*.5,bb=mod(h-r*.5,r)-r*.5; vec2 gv=dot(aa,aa)<dot(bb,bb)?aa:bb; gv=abs(gv); float hd=.5-max(dot(gv,normalize(vec2(1.,1.732))),gv.x); float hl=1.-smoothstep(.01,.035,hd); vec2 id=h-gv; float w=length(p-vec2(0.,30.)); float pulse=smoothstep(3.,0.,abs(w-uVis*40.+4.)); vec3 k=vec3(.006,.014,.05)+vec3(.0,.13,.42)*hl*(.35+2.*pulse)+vec3(.1,.55,1.2)*ln*1.1; c=mix(c,k,min(1.,uVis*5.)); }
      oC=vec4(c,1.); oG=vec4(.5,.5,vZ,0.); }`));
  // stands
  { const P = [], U = [], I = [], n = 128, rows = [[0, 1.05], [3, 1.6], [30, 15], [30.4, 18.5], [34, 19.5], [58, 38], [58, 44]];
    for (let i = 0; i <= n; i++) { const a = (i / n) * 6.28318, c = Math.cos(a), s = Math.sin(a), k = Math.pow(Math.pow(Math.abs(c), 4) + Math.pow(Math.abs(s), 4), -0.25);
      rows.forEach(([o, y], j) => { P.push((41 + o) * c * k, y, (60 + o) * s * k); U.push((i / n) * 420, j); }); }
    const m = rows.length; for (let i = 0; i < n; i++) for (let j = 0; j < m - 1; j++) { const a = i * m + j, b = a + m; I.push(a, b, b + 1, a, b + 1, a + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(U, 2)); g.setAttribute("normal", new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I);
    add(g, mat(`void main(){ float j=vU.y; vec3 c; if(j<1.) c=vec3(.03,.05,.1); else if((j<2.)||(j>4.&&j<5.)){ float up=j<2.?j-1.:j-4.; vec2 q=vec2(vU.x*2.1,up*24.); float row=floor(q.y); q.x+=mod(row,2.)*.5; vec2 id=floor(q),f=fract(q)-.5; float r=h2(id+j*0.), jp=.16*step(.45,h2(id+7.))*abs(sin(uT*7.+r*30.)); f.y-=jp-.05;
        vec3 sh=r<.42?vec3(.02,.09,.34):r<.62?vec3(.03,.2,.55):r<.78?vec3(.35,.4,.5):r<.9?vec3(.30,.03,.07):vec3(.10,.08,.12); c=vec3(.012,.018,.05); if(abs(f.x)<.36&&f.y<.08) c=sh; if(length((f-vec2(0.,.2))*vec2(1.,.9))<.2) c=vec3(.42,.27,.22)*(.6+.5*r);
        c*=.55+.6*n2(vU*vec2(.12,1.5)); if(h2(id+floor(uT*9.))>.9985) c=vec3(4.); float ai=step(.965,fract(vU.x/14.)); c=mix(c,vec3(.03,.04,.09),ai); float far=smoothstep(60.,110.,vZ); c=mix(c,vec3(.03,.075,.2),far*.5); }
      else if(j<3.) { c=vec3(.02,.03,.08); float s=step(.12,abs(fract(j*1.)-.55)); c=mix(vec3(.02,.3,.95)*1.0,c,s); }
      else if(j<4.) c=vec3(.02,.03,.07); else { c=vec3(.02,.03,.08); float k=step(.55,fract(vU.x/2.))*step(abs(fract(j)-.5),.25); float bank=step(.62,fract(vU.x/35.)); c=mix(c,vec3(3.2,3.8,4.6),k*bank); }
      c*=mix(1.,.05,uVis); oC=vec4(c,1.); oG=vec4(.5,.5,vZ,0.); }`)); }
  // LED boards
  { const c = document.createElement("canvas"); c.width = 2048; c.height = 64; const g = c.getContext("2d"); g.fillStyle = "#020817"; g.fillRect(0, 0, 2048, 64); g.font = "46px Dela"; g.textBaseline = "middle"; let x = 20; for (const [t, k] of [["LAPAR GOL", "#22b8ff"], ["STRIKER", "#ffffff"], ["90+3", "#ff2e4d"], ["ARENA BIRU", "#22b8ff"], ["SATU PELUANG", "#ffffff"]]) { g.fillStyle = k; g.fillText(t, x, 35); x += g.measureText(t).width + 70; }
    const t = new THREE.CanvasTexture(c); t.wrapS = THREE.RepeatWrapping; t.anisotropy = 8; const bm = mat(`uniform sampler2D M; void main(){ vec3 c=pow(texture(M,vec2(vU.x*4.+uT*.05,vU.y)).rgb,vec3(2.2))*1.5; c*=mix(1.,.05,uVis); oC=vec4(c,1.); oG=vec4(.5,.5,vZ,0.); }`, { M: v(t) });
    for (const [x0, z0, r, w] of [[0, 59.6, Math.PI, 72], [0, -59.6, 0, 72], [38, 0, -Math.PI / 2, 112], [-38, 0, Math.PI / 2, 112]]) { const b = add(new THREE.PlaneGeometry(w, 1.1), bm); b.position.set(x0, 0.55, z0); b.rotation.y = r; } }
  // goal
  const goal = new THREE.Group(); env.add(goal); const post = mat(`void main(){ float l=step(.0,dot(normalize(vN),normalize(vec3(-.3,.5,-.7)))); oC=vec4(mix(vec3(.4,.5,.72),vec3(.95,.98,1.),l),1.); oG=vec4(.5,.5,vZ,45.); }`);
  const cyl = (a, b, r = 0.06) => { const d = b.clone().sub(a), m = add(new THREE.CylinderGeometry(r, r, d.length(), 10), post, goal); m.position.copy(a).addScaledVector(d, 0.5); m.quaternion.setFromUnitVectors(new V3(0, 1, 0), d.normalize()); };
  const W = 3.66, H = 2.44, Z0 = 52.5, Z1 = 54.7; cyl(new V3(-W, 0, Z0), new V3(-W, H, Z0)); cyl(new V3(W, 0, Z0), new V3(W, H, Z0)); cyl(new V3(-W, H, Z0), new V3(W, H, Z0)); for (const s of [-W, W]) cyl(new V3(s, 0, Z1), new V3(s, H, Z0 + 1), 0.025);
  const net = mat(`void main(){ vec2 g=abs(fract(vU)-.5); vec2 w=fwidth(vU); float l=max(smoothstep(.5-.045-w.x,.5-.045,g.x),smoothstep(.5-.045-w.y,.5-.045,g.y)); if(l<.4)discard; oC=vec4(vec3(.62,.75,.95)*mix(1.,.2,uVis),1.); oG=vec4(.5,.5,vZ,0.); }`, {}, { vs: `out vec3 vP,vL,vN; out vec2 vU; out float vZ; uniform float uBulge,uT; uniform vec3 uHit; void main(){ vU=uv; vL=position; vec3 p=position; float d=length(p-uHit); p.z+=uBulge*1.5*exp(-d*d/1.1); p+=uBulge*.12*sin(d*5.-uT*26.)*exp(-d*.6)*vec3(.3,.4,1.); vP=p; vN=vec3(0,0,1); vec4 mv=viewMatrix*vec4(p,1.); vZ=-mv.z; gl_Position=projectionMatrix*mv; }` });
  const sheet = (a, b, c, d, nu, nv) => { const P = [], U = [], I = []; for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { const p = a.clone().lerp(b, i / nu).lerp(d.clone().lerp(c, i / nu), j / nv); P.push(p.x, p.y, p.z); U.push(i, j); if (i < nu && j < nv) { const q = i * (nv + 1) + j, r = q + nv + 1; I.push(q, r, r + 1, q, r + 1, q + 1); } } const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); add(g, net, goal); };
  sheet(new V3(-W, 0, Z1), new V3(W, 0, Z1), new V3(W, H, Z0 + 1), new V3(-W, H, Z0 + 1), 44, 18); sheet(new V3(-W, H, Z0), new V3(W, H, Z0), new V3(W, H, Z0 + 1), new V3(-W, H, Z0 + 1), 44, 6);
  for (const s of [-W, W]) sheet(new V3(s, 0, Z0), new V3(s, 0, Z1), new V3(s, H, Z0 + 1), new V3(s, H, Z0), 12, 16);
  // ball
  const ph = (1 + Math.sqrt(5)) / 2, ico = [], dode = []; for (const a of [-1, 1]) for (const b of [-1, 1]) { ico.push([0, a, b * ph], [a, b * ph, 0], [b * ph, 0, a]); dode.push([0, a / ph, b * ph], [a / ph, b * ph, 0], [b * ph, 0, a / ph]); for (const c of [-1, 1]) dode.push([a, b, c]); }
  const nz = (l) => l.map((a) => new V3(...a).normalize());
  const uB = { ic: v(nz(ico)), dd: v(nz(dode)), uGl: v(0) };
  const ball = add(new THREE.SphereGeometry(0.115, 40, 28), mat(`uniform vec3 ic[12]; uniform vec3 dd[20]; uniform float uGl; void main(){ vec3 n=normalize(vL),N=normalize(vN); float a=-2.,b=-2.; bool pen=false; for(int i=0;i<12;i++){ float d=dot(n,ic[i])+.026; if(d>a){b=a;a=d;pen=true;}else if(d>b)b=d; } for(int i=0;i<20;i++){ float d=dot(n,dd[i]); if(d>a){b=a;a=d;pen=false;}else if(d>b)b=d; }
     vec3 c=pen?vec3(.02,.05,.16):vec3(.95,.97,1.); if(a-b<.012) c=vec3(.03,.04,.1); float l=dot(N,normalize(vec3(.45,.7,.3))); c*=mix(vec3(.42,.47,.68),vec3(1.),smoothstep(-.02,.02,l)); vec3 V=normalize(cameraPosition-vP); c=mix(c,vec3(.25,.8,1.6)*1.4,uGl*smoothstep(.15,.75,1.-abs(dot(N,V)))); oC=vec4(c,1.); oG=vec4(normalize((viewMatrix*vec4(N,0.)).xyz).xy*.0+.5,vZ,50.); }`, uB), scene);
  const blob = add(new THREE.CircleGeometry(0.13, 20).rotateX(-Math.PI / 2), mat(`void main(){ oC=vec4(.006,.06,.05,1.); oG=vec4(.5,.5,vZ,0.); }`), scene);
  // energy trail (swept strip rebuilt per frame from the path function)
  const TN = 60, RN = 10, tg = new THREE.BufferGeometry(); { const U = [], I = []; for (let i = 0; i <= TN; i++) for (let j = 0; j <= RN; j++) { U.push(i / TN, j / RN); if (i < TN && j < RN) { const a = i * (RN + 1) + j, b = a + RN + 1; I.push(a, b, b + 1, a, b + 1, a + 1); } } tg.setAttribute("position", new THREE.Float32BufferAttribute(new Float32Array((TN + 1) * (RN + 1) * 3), 3)); tg.setAttribute("normal", new THREE.Float32BufferAttribute(new Float32Array((TN + 1) * (RN + 1) * 3), 3)); tg.setAttribute("uv", new THREE.Float32BufferAttribute(U, 2)); tg.setIndex(I); }
  const trail = add(tg, mat(`void main(){ float tt=floor(uT*24.)/24.; float x=vU.x; float n=fbm(vec2(x*9.+0.-tt*0.+tt*9.,vU.y*5.)); float n3=n2(vec2(x*3.+tt*14.,floor(vU.y*10.)*3.7)); if(n+.42*(1.-x)<.42+x*.42) discard; vec3 c=mix(vec3(.02,.16,.95),vec3(.1,.75,1.7),step(.5,n+.3*(1.-x)-x*.1)); c=mix(c,vec3(1.1,1.5,1.9),step(.7,n3*.6+.55*(1.-x))); oC=vec4(c,1.); oG=vec4(.5,.5,vZ,0.); }`), scene);
  const setTrail = (path, t, len, r) => { const a = tg.attributes.position, up = new V3(0, 1, 0); for (let i = 0; i <= TN; i++) { const u = i / TN, p = path(t - u * len), d = path(t - u * len + 0.01).sub(path(t - u * len - 0.01)).normalize(), s = new V3().crossVectors(d, up).normalize(), w = new V3().crossVectors(s, d); const rr = r * (0.55 + 0.9 * Math.sin(Math.min(1, u * 3) * 1.57)) * Math.pow(1 - u, 0.6); for (let j = 0; j <= RN; j++) { const g = (j / RN) * 6.2832 + u * 9 - t * 20, q = rr * (1 + 0.25 * Math.sin(g * 3 + u * 20)); a.setXYZ(i * (RN + 1) + j, p.x + (s.x * Math.cos(g) + w.x * Math.sin(g)) * q, p.y + (s.y * Math.cos(g) + w.y * Math.sin(g)) * q, p.z + (s.z * Math.cos(g) + w.z * Math.sin(g)) * q); } } a.needsUpdate = true; };
  // path line for the vision shot
  const PN = 80, pg = new THREE.BufferGeometry(); { const U = [], I = []; for (let i = 0; i <= PN; i++) { U.push(i / PN, 0, i / PN, 1); if (i < PN) I.push(i * 2, i * 2 + 2, i * 2 + 3, i * 2, i * 2 + 3, i * 2 + 1); } pg.setAttribute("position", new THREE.Float32BufferAttribute(new Float32Array((PN + 1) * 6), 3)); pg.setAttribute("normal", new THREE.Float32BufferAttribute(new Float32Array((PN + 1) * 6).fill(1), 3)); pg.setAttribute("uv", new THREE.Float32BufferAttribute(U, 2)); pg.setIndex(I); }
  const pathU = { uGrow: v(0) }, pathM = add(pg, mat(`uniform float uGrow; void main(){ if(vU.x>uGrow) discard; float d=abs(vU.y-.5)*2.; float dash=step(.25,fract(vU.x*26.-uT*3.)); if(d>.45&&dash<.5) discard; vec3 c=mix(vec3(2.2,2.6,3.),vec3(.05,.5,1.6),step(.38,d)); c+=vec3(2.)*smoothstep(.05,0.,uGrow-vU.x); oC=vec4(c,1.); oG=vec4(.5,.5,vZ,0.); }`, pathU), scene);
  const setPath = (f, w) => { const a = pg.attributes.position; for (let i = 0; i <= PN; i++) { const p = f(i / PN), d = f(i / PN + 0.01).sub(p).normalize(), s = new V3(-d.z, 0, d.x).normalize().multiplyScalar(w); a.setXYZ(i * 2, p.x + s.x, p.y + 0.03, p.z + s.z); a.setXYZ(i * 2 + 1, p.x - s.x, p.y + 0.03, p.z - s.z); } a.needsUpdate = true; };
  // target rings
  const rings = [0, 1, 2, 3].map(() => { const U = { uK: v(c3("#ff2743")), uA: v(1) }; const m = add(new THREE.PlaneGeometry(2.6, 2.6).rotateX(-Math.PI / 2), mat(`uniform vec3 uK; uniform float uA; void main(){ vec2 p=(vU-.5)*2.; float r=length(p),a=atan(p.y,p.x)/6.2832+uT*.4; float l=step(abs(r-.86),.05)*step(.3,fract(a*3.))+step(abs(r-.66),.02)+step(r,.5)*step(.5,fract((p.x+p.y)*7.))*.6; if(l<.1) discard; oC=vec4(uK*2.2*min(l,1.)*uA,1.); oG=vec4(.5,.5,vZ,0.); }`, U), scene); m.U = U; return m; });
  // shockwave
  const sw = { uK: v(0) }, wave = add(new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), mat(`uniform float uK; void main(){ vec2 p=(vU-.5)*2.; float a=atan(p.y,p.x); float r=length(p)*(1.+.16*(n2(vec2(a*7.,floor(uT*12.)))-.5)); float R=mix(.2,.95,1.-pow(1.-uK,2.6)), w=.09*(1.-uK); if(vZ<2.4||abs(r-R)>w||h2(floor(vec2(a*24.,r*9.)))<uK*.9) discard; oC=vec4(mix(vec3(.1,.7,1.6),vec3(2.2),step(abs(r-R),w*.45)),1.); oG=vec4(.5,.5,vZ,0.); }`, sw), scene);
  // debris shards
  const DN = 150, dg = new THREE.TetrahedronGeometry(0.05), dm = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, side: THREE.DoubleSide, uniforms: { ...G, uK: v(c3("#1d7d3c")), uK2: v(c3("#9df3ff")) }, vertexShader: `out float vZ; out vec3 vN; flat out float vI; void main(){ vI=float(gl_InstanceID); vec4 ce=viewMatrix*instanceMatrix*vec4(0.,0.,0.,1.); vec4 w=instanceMatrix*vec4(position*smoothstep(.7,2.2,-ce.z),1.); vN=normalize(mat3(instanceMatrix)*normal); vec4 mv=viewMatrix*w; vZ=-mv.z; gl_Position=projectionMatrix*mv; }`, fragmentShader: `precision highp float; layout(location=0) out vec4 oC; layout(location=1) out vec4 oG; in float vZ; in vec3 vN; flat in float vI; uniform vec3 uK,uK2; void main(){ vec3 c=mod(vI,3.)<1.?uK2*1.6:uK; c*=vN.y>0.?1.:.45; oC=vec4(c,1.); oG=vec4(.5,.5,vZ,0.); }` });
  const debris = new THREE.InstancedMesh(dg, dm, DN); debris.frustumCulled = false; scene.add(debris);
  const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), h = (i, k) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };
  const setDebris = (o, s, { pow = 5, up = 5, drag = 1.4, size = 1, dir = [0, 0, 0], float = 0, spread = 0.3 } = {}) => { for (let i = 0; i < DN; i++) { const a = h(i, 1) * 6.283, sp = pow * (0.25 + h(i, 2)), k = (1 - Math.exp(-drag * s)) / drag; let x = o[0] + Math.cos(a) * (sp * k + spread * h(i, 6)) + dir[0] * k * (0.4 + h(i, 4)), z = o[2] + Math.sin(a) * (sp * k + spread * h(i, 6)) + dir[2] * k * (0.4 + h(i, 4)), y = o[1] + up * (0.3 + h(i, 3)) * k * (1) - (1 - float) * 4.9 * s * s + dir[1] * k; const live = s >= 0 && y > -0.02 ? size * (0.35 + h(i, 5) * 1.1) : 0; Q.setFromEuler(E.set(s * 9 * (h(i, 7) - 0.5) + i, s * 11 * h(i, 8), i)); debris.setMatrixAt(i, M4.compose(new V3(x, y, z), Q, new V3(live, live * 0.4, live * 2))); } debris.instanceMatrix.needsUpdate = true; };
  return { env, ball, blob, uB, trail, setTrail, pathM, pathU, setPath, rings, wave, sw, debris, setDebris, goal };
}

/* ---------- 2D eye close-up, drawn by hand on canvas ---------- */
export function makeEyes(scene) {
  const mk = () => { const c = document.createElement("canvas"); c.width = 1920; c.height = 1080; return c; };
  const c = mk(), m = mk(), g = c.getContext("2d"), q = m.getContext("2d"), t1 = new THREE.CanvasTexture(c), t2 = new THREE.CanvasTexture(m), uZ = v(new THREE.Vector4(0.5, 0.5, 1, 0));
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, depthTest: false, uniforms: { A: v(t1), B: v(t2), uZ }, vertexShader: `out vec2 vU; void main(){ vU=uv; gl_Position=vec4(position.xy,0.,1.); }`, fragmentShader: `precision highp float; layout(location=0) out vec4 oC; layout(location=1) out vec4 oG; in vec2 vU; uniform sampler2D A,B; uniform vec4 uZ; void main(){ vec2 u=(vU-uZ.xy)/uZ.z; float s=sin(uZ.w),k=cos(uZ.w); u*=vec2(1.7778,1.); u=mat2(k,-s,s,k)*u; u/=vec2(1.7778,1.); u+=uZ.xy; vec3 c=pow(texture(A,u).rgb,vec3(2.2)); float m=texture(B,u).r; c*=1.+m*1.6; oC=vec4(c,1.); oG=vec4(.5,.5,1.,m>.5?95.:0.); }` }));
  mesh.frustumCulled = false; mesh.renderOrder = 99; scene.add(mesh);
  const h = (i, k) => { const x = Math.sin(i * 91.7 + k * 37.3) * 43758.5; return x - Math.floor(x); };
  const draw = (t, open, glow) => {
    g.setTransform(1, 0, 0, 1, 0, 0); q.setTransform(1, 0, 0, 1, 0, 0); q.fillStyle = "#000"; q.fillRect(0, 0, 1920, 1080);
    let k = g.createLinearGradient(0, 0, 0, 1080); k.addColorStop(0, "#8d5560"); k.addColorStop(0.36, "#c98676"); k.addColorStop(0.62, "#f2bf9d"); k.addColorStop(1, "#e2a285"); g.fillStyle = k; g.fillRect(0, 0, 1920, 1080);
    // hard cel shadow across brow and right side
    g.fillStyle = "#96585f"; g.beginPath(); g.moveTo(0, 0); g.lineTo(1920, 0); g.lineTo(1920, 1080); g.lineTo(1660, 1080); g.lineTo(1700, 700); g.lineTo(1540, 470); g.lineTo(1080, 520); g.lineTo(985, 640); g.lineTo(925, 505); g.lineTo(420, 430); g.lineTo(0, 520); g.fill();
    // nose bridge
    g.fillStyle = "#8a4b54"; g.beginPath(); g.moveTo(985, 560); g.quadraticCurveTo(1012, 800, 1045, 1080); g.lineTo(1190, 1080); g.quadraticCurveTo(1060, 820, 1040, 560); g.fill();
    g.strokeStyle = "#2a1018"; g.lineWidth = 7; g.lineCap = "round"; g.beginPath(); g.moveTo(925, 500); g.quadraticCurveTo(938, 560, 930, 620); g.moveTo(1000, 480); g.quadraticCurveTo(992, 545, 1000, 590); g.stroke();
    for (const s of [-1, 1]) {
      const T = (x) => { x.setTransform(s * 1.02, 0, 0, 1.02, 960 + s * 435, 600); }; T(g); T(q); // local +x = outer
      const top = -165 * open, low = 95 * open;
      const lid = (x) => { x.beginPath(); x.moveTo(-285, 62); x.bezierCurveTo(-215, top * 0.45, -90, top * 1.02, 70, top); x.bezierCurveTo(190, top * 0.95, 270, top * 0.5, 330, -40 * open - 10); x.bezierCurveTo(265, low * 0.8, 170, low * 1.05, 60, low); x.bezierCurveTo(-80, low * 0.98, -200, low * 0.9, -285, 62); x.closePath(); };
      g.save(); lid(g); g.fillStyle = "#eef3ff"; g.fill(); g.clip(); q.save(); lid(q); q.clip();
      g.fillStyle = "#9fb0d6"; g.beginPath(); g.moveTo(-300, top - 20); g.lineTo(350, top - 20); g.lineTo(350, top + 95); g.quadraticCurveTo(40, top + 55, -300, 90); g.fill();
      const ix = 26 - s * 14, iy = -30, r = 128;
      let ig = g.createRadialGradient(ix, iy + 50, 10, ix, iy, r); ig.addColorStop(0, "#b8fbff"); ig.addColorStop(0.35, "#2cc4ff"); ig.addColorStop(0.75, "#0a55d8"); ig.addColorStop(1, "#06154a"); g.fillStyle = ig; g.beginPath(); g.ellipse(ix, iy, r * 0.93, r, 0, 0, 7); g.fill();
      g.save(); g.clip();
      for (let i = 0; i < 46; i++) { const a = (i / 46) * 6.283 + h(i, 1) * 0.1, r0 = 48 + h(i, 2) * 16, r1 = 88 + h(i, 3) * 32; g.strokeStyle = i % 3 ? "rgba(170,245,255,.55)" : "rgba(3,20,80,.7)"; g.lineWidth = 2 + h(i, 4) * 5; g.beginPath(); g.moveTo(ix + Math.cos(a) * r0, iy + Math.sin(a) * r0); g.lineTo(ix + Math.cos(a) * r1, iy + Math.sin(a) * r1); g.stroke(); }
      g.fillStyle = "rgba(2,8,40,.72)"; g.beginPath(); g.ellipse(ix, iy - 100, 170, 82, 0, 0, 7); g.fill(); g.restore();
      g.lineWidth = 15; g.strokeStyle = "#040a22"; g.beginPath(); g.ellipse(ix, iy, r * 0.93, r, 0, 0, 7); g.stroke();
      const pr = 50 - 20 * glow; g.fillStyle = "#02040f"; g.beginPath(); g.ellipse(ix, iy, pr * 0.9, pr, 0, 0, 7); g.fill();
      if (glow > 0) { g.strokeStyle = `rgba(215,253,255,${glow})`; g.lineWidth = 9; for (const [rr, a0, a1, d] of [[70, 0.2, 2.4, 1], [70, 3.4, 5.6, 1], [98, 1.2, 2.9, -1], [98, 4.4, 6.1, -1]]) { g.beginPath(); g.arc(ix, iy, rr, a0 + t * 5 * d, a1 + t * 5 * d); g.stroke(); } }
      q.fillStyle = "#fff"; if (glow > 0.1) { q.beginPath(); q.arc(ix, iy, 112 * glow, 0, 7); q.fill(); }
      g.fillStyle = "#fff"; g.beginPath(); g.ellipse(ix - s * 44, iy - 52, 28, 36, 0.3, 0, 7); g.fill(); g.beginPath(); g.ellipse(ix + s * 42, iy + 56, 13, 16, 0, 0, 7); g.fill();
      g.restore(); q.restore();
      // lashes
      g.fillStyle = "#0a0b1a"; g.beginPath(); g.moveTo(-318, 92); g.bezierCurveTo(-240, top * 0.55 - 14, -100, top * 1.12 - 28, 70, top - 34); g.bezierCurveTo(205, top - 24, 290, top * 0.6 - 24, 420, -110 * open - 40); g.lineTo(352, -52 * open - 6); g.lineTo(400, -42 * open + 4); g.lineTo(318, -14 * open); g.bezierCurveTo(262, top * 0.45, 190, top * 0.86, 70, top + 14); g.bezierCurveTo(-85, top * 0.93, -200, top * 0.38, -318, 92); g.fill();
      g.strokeStyle = "#1c0f1c"; g.lineWidth = 9; g.beginPath(); g.moveTo(312, 6); g.bezierCurveTo(250, low * 0.95, 160, low + 14, 20, low + 9); g.stroke(); g.lineWidth = 5; g.beginPath(); g.moveTo(250, low * 0.9 + 16); g.lineTo(284, low * 0.95 + 24); g.moveTo(205, low + 17); g.lineTo(232, low + 32); g.stroke();
      g.strokeStyle = "rgba(60,18,30,.8)"; g.lineWidth = 7; g.beginPath(); g.moveTo(-190, top * 0.8 - 26); g.quadraticCurveTo(50, top - 92, 300, top * 0.75 - 50); g.stroke();
      // brow
      const by = -255 - 20 * open; g.fillStyle = "#12172b"; g.beginPath(); g.moveTo(-345, by + 175); g.bezierCurveTo(-180, by + 40, 60, by - 25, 440, by - 72); g.bezierCurveTo(210, by + 10, 20, by + 60, -120, by + 122); g.lineTo(-160, by + 178); g.lineTo(-215, by + 150); g.lineTo(-262, by + 222); g.closePath(); g.fill(); g.strokeStyle = "#2b5fb0"; g.lineWidth = 5; g.beginPath(); g.moveTo(-200, by + 85); g.quadraticCurveTo(30, by - 8, 280, by - 45); g.stroke();
    }
    g.setTransform(1, 0, 0, 1, 0, 0); q.setTransform(1, 0, 0, 1, 0, 0);
    // bangs over the frame
    const sw = Math.sin(t * 9) * 10; q.fillStyle = "#000";
    for (const [x0, w, x1, y1, tip] of [[-60, 330, 90, 760, 0], [190, 250, 330, 470, 1], [420, 280, 640, 560, 0], [700, 330, 960, 700, 1], [960, 250, 1090, 440, 0], [1180, 270, 1290, 520, 1], [1430, 260, 1500, 430, 0], [1620, 380, 1830, 800, 1]]) {
      const X = x1 + sw * (1 + tip * 0.6); for (const p of [g, q]) { p.beginPath(); p.moveTo(x0, -20); p.quadraticCurveTo(x0 + w * 0.25, y1 * 0.5, X, y1); p.quadraticCurveTo(x0 + w * 0.95, y1 * 0.42, x0 + w, -20); p.closePath(); }
      const hg = g.createLinearGradient(0, 0, 0, y1); hg.addColorStop(0, "#0c1022"); hg.addColorStop(0.55, "#1b2442"); hg.addColorStop(1, "#1a7cf0"); g.fillStyle = hg; g.fill(); q.fill(); g.strokeStyle = "#04060f"; g.lineWidth = 8; g.stroke();
      g.strokeStyle = "rgba(120,190,255,.75)"; g.lineWidth = 7; g.beginPath(); g.moveTo(x0 + w * 0.42, y1 * 0.16); g.quadraticCurveTo(x0 + w * 0.5, y1 * 0.4, X - 6, y1 * 0.72); g.stroke();
    }
    // sweat
    const sy = 780 + ((t * 90) % 260); g.fillStyle = "#e9fbff"; g.strokeStyle = "#3a5a86"; g.lineWidth = 5; g.beginPath(); g.moveTo(250, sy - 60); g.quadraticCurveTo(292, sy + 10, 250, sy + 24); g.quadraticCurveTo(212, sy + 10, 250, sy - 60); g.fill(); g.stroke();
    t1.needsUpdate = t2.needsUpdate = true;
  };
  return { mesh, draw, uZ };
}
