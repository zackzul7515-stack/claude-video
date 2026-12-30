import * as THREE from 'three';
import {EffectComposer} from 'three/examples/jsm/postprocessing/EffectComposer.js';
import {OutputPass} from 'three/examples/jsm/postprocessing/OutputPass.js';
import {RenderPass} from 'three/examples/jsm/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import {Water} from 'three/examples/jsm/objects/Water.js';
import {toCreasedNormals} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import logo from './logo.json';
import * as X from './textures';
import {FPS, HITS, LOGO, T, clamp, inCubic, keys, lerp, outBack, outCubic, outExpo, placeCamera, prog, rng, smooth} from './timing';

const NOISE = /* glsl */ `
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*vn(p);p=p*2.03+17.;a*=.5;}return s;}`;

const pos0z = (g: THREE.BufferGeometry, i: number) => g.attributes.position.getZ(i);
const PX = (x: number) => (x - LOGO.cx) * LOGO.k;
const PY = (y: number) => (LOGO.cy - y) * LOGO.k;

export type World = {render: (f: number) => void; dispose: () => void};

export const createWorld = (canvas: HTMLCanvasElement, baseW: number, baseH: number, maps: {red: THREE.Texture; gold: THREE.Texture}, dpr = 1): World => {
  const W = Math.round(baseW * dpr), H = Math.round(baseH * dpr);
  const renderer = new THREE.WebGLRenderer({canvas, antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance'});
  renderer.setPixelRatio(1);
  renderer.setSize(W, H, false);
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1.0;
  const scene = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera();
  const updates: ((f: number) => void)[] = [];
  const add = <O extends THREE.Object3D>(o: O, parent: THREE.Object3D = scene) => (parent.add(o), o);

  // ---- reflections for the metal --------------------------------------------------
  {
    const s = new THREE.Scene();
    s.add(new THREE.Mesh(new THREE.SphereGeometry(50, 32, 16), new THREE.ShaderMaterial({
      side: THREE.BackSide,
      vertexShader: 'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: 'varying vec3 p;void main(){float y=p.y;vec3 c=mix(vec3(.95,.55,.22),vec3(.55,.32,.25),smoothstep(0.,.8,y));c=mix(vec3(.12,.05,.04),c,smoothstep(-.25,.05,y));gl_FragColor=vec4(c,1.);}',
    })));
    const panel = (x: number, y: number, z: number, w: number, h: number, c: number, i: number) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({color: new THREE.Color(c).multiplyScalar(i), side: THREE.DoubleSide}));
      m.position.set(x, y, z);
      m.lookAt(0, 0, 0);
      s.add(m);
    };
    panel(0, 26, 22, 44, 7, 0xfff2dc, 9);
    panel(-30, 8, 16, 6, 30, 0xffe0b0, 6);
    panel(30, 4, 18, 5, 30, 0xffd9a0, 5);
    panel(8, -4, 34, 26, 3, 0xffc98a, 2.5);
    const pm = new THREE.PMREMGenerator(renderer);
    scene.environment = pm.fromScene(s, 0.02).texture;
    pm.dispose();
  }

  const sunDir = new THREE.Vector3(0, 0.2, -1);
  const key = add(new THREE.DirectionalLight(0xfff0e0, 2.2));
  key.position.set(-14, 26, 40);
  const rim = add(new THREE.DirectionalLight(0xffb25a, 2.4));
  rim.position.set(0, 14, -60);
  const gleam = add(new THREE.PointLight(0xfff0d0, 0, 14, 1.4));

  // ---- sky --------------------------------------------------------------------------
  const skyU = {day: {value: 0}, sunY: {value: 0}, time: {value: 0}, halo: {value: 0}};
  const sky = add(new THREE.Mesh(new THREE.SphereGeometry(600, 48, 24), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, uniforms: skyU,
    vertexShader: 'varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);gl_Position=p.xyww;}',
    fragmentShader: `varying vec3 d;uniform float day,sunY,time,halo;${NOISE}
    void main(){
      vec3 n=normalize(d);float y=max(n.y,0.);
      vec3 nz=mix(vec3(.95,.34,.12),vec3(1.,.62,.24),day);          // horizon
      vec3 md=mix(vec3(.42,.09,.20),vec3(.98,.47,.10),day);
      vec3 hi=mix(vec3(.05,.03,.14),vec3(.62,.12,.04),day);
      vec3 c=mix(nz,md,smoothstep(0.,.20,y));c=mix(c,hi,smoothstep(.14,mix(.52,.75,day),y));
      vec2 s=vec2(n.x/max(-n.z,.05),n.y/max(-n.z,.05)-sunY);float r=length(s);
      c+=mix(vec3(.5,.16,.05),vec3(.30,.22,.10),day)*exp(-r*mix(3.2,2.5,day));
      // clouds, stretched along the horizon
      vec2 q=vec2(n.x*3.2+time*.012,n.y*11.);float f=fbm(q+fbm(q*1.7+time*.01)*1.1);
      float cl=smoothstep(.46,.78,f)*smoothstep(.0,.07,n.y)*(1.-smoothstep(.45,.8,n.y));
      vec3 lit=mix(vec3(1.,.42,.22),vec3(1.,.86,.56),day)*(.55+.6*exp(-r*2.));
      c=mix(c,mix(c*mix(.55,.86,day),lit,smoothstep(.5,.85,f)),cl*mix(.75,.42,day));
      // sun
      float R=.262;float e=.0035;
      vec3 sc=mix(vec3(1.,.55,.22),mix(vec3(1.,.95,.76),vec3(1.,.80,.42),smoothstep(.08,-.26,n.y/max(-n.z,.05)-sunY)),day);
      c=mix(c,sc,(1.-smoothstep(R-e,R+e,r))*mix(.0,.9,smoothstep(.15,.6,day)));
      // stars
      vec2 g=n.xy/max(-n.z,.2)*70.;vec2 id=floor(g);float st=h21(id);
      float tw=.6+.4*sin(time*3.+st*90.);
      c+=(1.-day)*smoothstep(.16,.45,y)*step(.975,st)*tw*smoothstep(.12,.0,length(fract(g)-.5))*vec3(1.,.9,.75);
      c=mix(c,nz*.9,smoothstep(.0,-.02,n.y));
      c=pow(max(c,0.),vec3(mix(1.15,1.45,day)));gl_FragColor=vec4(min(c,vec3(.96)),1.);
    }`,
  })));
  sky.frustumCulled = false;
  sky.renderOrder = -10;

  // ---- sea ----------------------------------------------------------------------------
  const water = add(new Water(new THREE.PlaneGeometry(1400, 1400), {
    textureWidth: Math.round(W / 2), textureHeight: Math.round(H / 2), waterNormals: X.waterNormals(), sunDirection: sunDir.clone().normalize(),
    sunColor: 0xffc06a, waterColor: 0x2a0a10, distortionScale: 2.6, fog: false,
  }));
  water.rotation.x = -Math.PI / 2;
  const wu = (water.material as THREE.ShaderMaterial).uniforms;
  wu.size.value = 1.6;
  updates.push((f) => {
    const day = smooth(prog(f, 235, 440)) * 0.94 + smooth(prog(f, 120, 230)) * 0.06;
    skyU.day.value = day;
    skyU.time.value = f / FPS;
    skyU.sunY.value = lerp(-0.2, 0.205, smooth(prog(f, 225, 450)));
    wu.time.value = f / FPS * 0.55 + 10;
    sunDir.set(0, 0.10 + 0.1 * day, -1).normalize();
    wu.sunDirection.value.copy(sunDir);
    wu.waterColor.value.setRGB(lerp(0.05, 0.30, day), lerp(0.02, 0.07, day), lerp(0.07, 0.02, day));
    scene.environmentIntensity = lerp(0.55, 1.0, day);
    rim.intensity = lerp(2.4, 0.5, day);
    key.intensity = lerp(1.5, 1.7, day);
    water.visible = sky.visible = f > T.burn - 2;
  });

  // ---- wayang kulit screen ----------------------------------------------------------------
  {
    const u = {
      gun: {value: X.gununganTexture()}, pup: {value: X.puppetTexture()}, cloth: {value: X.songketTexture()},
      lamp: {value: 0}, time: {value: 0}, burn: {value: -1},
      g: {value: new THREE.Vector4()}, a: {value: new THREE.Vector4()}, b: {value: new THREE.Vector4()}, blur: {value: new THREE.Vector3()},
    };
    const m = add(new THREE.Mesh(new THREE.PlaneGeometry(44, 40), new THREE.ShaderMaterial({
      transparent: true, uniforms: u, side: THREE.DoubleSide,
      vertexShader: 'varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec2 p;uniform sampler2D gun,pup,cloth;uniform float lamp,time,burn;uniform vec4 g,a,b;uniform vec3 blur;${NOISE}
      // t = x, y, half height, rotation; returns light let through
      vec3 shade(sampler2D s,vec2 q,vec4 t,float asp,float flip,float bl,vec3 c){
        q-=t.xy;float k=cos(t.w),n=sin(t.w);q=mat2(k,-n,n,k)*q;q/=vec2(t.z*asp*flip,t.z);
        vec2 uv=q*.5+.5;vec4 v=texture2D(s,uv,bl)*.4;
        float o=.0035*(1.+bl);v+=.15*(texture2D(s,uv+vec2(o,0),bl)+texture2D(s,uv-vec2(o,0),bl)+texture2D(s,uv+vec2(0,o),bl)+texture2D(s,uv-vec2(0,o),bl));
        float i=step(abs(q.x),1.)*step(abs(q.y),1.);
        vec3 hide=v.a>.001?v.rgb/v.a:vec3(0.);
        return mix(c,c*(hide*1.5+.015),v.a*i);
      }
      void main(){
        vec2 S=vec2(8.6,4.7);vec2 e=abs(p)-S;float inn=max(e.x,e.y);
        vec3 col;
        if(inn<0.){
          float r=length((p-vec2(0.,1.2))*vec2(.72,1.));
          float fl=.93+.07*vn(vec2(time*7.,1.));
          vec3 L=mix(vec3(1.08,.70,.29),vec3(.50,.13,.03),smoothstep(0.,7.,r))+vec3(.32,.2,.08)*exp(-r*r*.3);
          L*=lamp*fl*(.94+.06*vn(p*60.))*(.97+.03*sin(p.y*140.)*sin(p.x*140.));
          L*=smoothstep(0.,.35,-inn)*.35+.65;
          col=shade(gun,p,g,.667,1.,blur.x,L);
          col=shade(pup,p,a,.643,1.,blur.y,col);
          col=shade(pup,p,b,.643,-1.,blur.z,col);
        }else{
          vec3 k=texture2D(cloth,p*.16).rgb;k*=k;
          float fold=.72+.28*sin(p.x*2.6+sin(p.y*.4)*.6);
          float glow=exp(-inn*.55);
          col=k*fold*lamp*(.10+1.15*glow)*vec3(1.,.72,.45);
          col=mix(col,vec3(1.1,.62,.18)*lamp*.55,smoothstep(.11,.07,abs(inn-.12)));       // gold trim
          col=mix(col,vec3(.05,.012,.008)*lamp,smoothstep(.03,.0,inn));
        }
        float n=fbm(p*1.3)*2.6+length(p*vec2(.62,1.))*.62;
        float d=n-burn;if(d<0.)discard;
        col+=vec3(.95,.16,.0)*smoothstep(.4,.0,d)+vec3(.7,.75,.16)*smoothstep(.09,.0,d);
        col*=mix(1.,mix(.35,1.,smoothstep(.25,1.3,d))+smoothstep(.3,.0,d),step(.0,burn));
        gl_FragColor=vec4(col,1.);
      }`,
    })));
    m.position.set(0, 12, 60);
    m.renderOrder = 5;
    updates.push((f) => {
      m.visible = f < T.through + 6;
      const t = f / FPS;
      const flick = f < 26 ? 0.75 + 0.25 * Math.sin(f * 1.9) * Math.sin(f * 0.7) : 1;
      u.lamp.value = smooth(prog(f, 3, 26)) * flick;
      u.time.value = t;
      u.burn.value = f < T.burn - 6 ? -1 : lerp(0.2, 9.5, inCubic(prog(f, T.burn - 6, T.through + 4)) * 0.7 + prog(f, T.burn - 6, T.through + 4) * 0.3);
      // gunungan rises, sways, then grows toward the flame
      const ps = W < H ? 0.74 : 1;
      const up = outBack(prog(f, 12, 42), 0.8), big = inCubic(prog(f, 80, 118));
      u.g.value.set(0, lerp(-8, 0.1, up), 3.9 * ps * (1 + big * 0.35), Math.sin(t * 2.6) * 0.045 * (1 + big));
      const pa = outCubic(prog(f, 36, 66)), out = inCubic(prog(f, 84, 108)) * 7;
      const bob = Math.abs(Math.sin((f / 15) * Math.PI)) * 0.14;
      u.a.value.set(lerp(-14, W < H ? -4.25 : -5.6, pa) - out, -0.35 + bob, 3.35 * ps, Math.sin(t * 3.1) * 0.05 - 0.02);
      u.b.value.set(lerp(14, W < H ? 4.25 : 5.6, pa) + out, -0.35 + Math.abs(Math.sin((f / 15 + 0.5) * Math.PI)) * 0.14, 3.35 * ps, -Math.sin(t * 3.1 + 1) * 0.05 + 0.02);
      u.blur.value.set(lerp(3.5, 0.2, prog(f, 12, 40)) + big * 2.5, lerp(3, 0.2, pa), lerp(3, 0.2, pa));
    });
  }

  // ---- wau bulan ---------------------------------------------------------------------------
  const makeWau = (tex: ReturnType<typeof X.wauTextures>, size: number) => {
    const g = new THREE.Group();
    const w = size, h = size * X.WAU_ASPECT;
    const bend = (geo: THREE.BufferGeometry, z: number) => {
      const p = geo.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i) / size, y = p.getY(i) / size;
        p.setZ(i, z - (x * x * 0.55 - Math.max(0, y) * 0.02 + Math.max(0, -y - 0.2) ** 2 * 0.25) * size * 0.75);
      }
      geo.computeVertexNormals();
      return geo;
    };
    const mat = (map: THREE.Texture, metal: number, em: number) => new THREE.MeshStandardMaterial({
      map, emissiveMap: map, emissive: 0xffffff, emissiveIntensity: em, alphaTest: 0.5, alphaToCoverage: true, side: THREE.DoubleSide, metalness: metal, roughness: 0.7,
    });
    const back = new THREE.Mesh(bend(new THREE.PlaneGeometry(w, h, 40, 40), 0), mat(tex.back, 0, 0.18));
    const front = new THREE.Mesh(bend(new THREE.PlaneGeometry(w, h, 40, 40), size * 0.012), mat(tex.front, 0, 0.08));
    g.add(back, front);
    // tassels: wing tips, moon horns, head
    const rib: {m: THREE.Mesh; base: Float32Array; ph: number}[] = [];
    const cols = [0xd8202a, 0xf6c544, 0xfff0c8];
    const at = (px: number, py: number): [number, number] => [((px - 1000) / 2000) * w, ((1300 - py) / 2600) * h];
    for (const [px, py, len] of [[50, 640, 0.34], [1950, 640, 0.34], [452, 1500, 0.22], [1548, 1500, 0.22], [1000, 2430, 0.75]])
      for (let k = 0; k < 5; k++) {
        const [x, y] = at(px, py);
        const geo = new THREE.PlaneGeometry(size * 0.012, size * len, 1, 14);
        geo.translate(0, (-size * len) / 2, 0);
        const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({color: cols[k % 3], emissive: cols[k % 3], emissiveIntensity: 0.15, side: THREE.DoubleSide, roughness: 0.6}));
        m.position.set(x + (k - 2) * size * 0.012, y, -((x / size) ** 2) * 0.55 * size * 0.75);
        g.add(m);
        rib.push({m, base: (geo.attributes.position.array as Float32Array).slice(), ph: k * 0.7 + px});
      }
    const flutter = (f: number, wind = 1) => {
      for (const {m, base, ph} of rib) {
        const p = m.geometry.attributes.position;
        for (let i = 0; i < p.count; i++) {
          const y = base[i * 3 + 1], u = -y / size;
          p.setX(i, base[i * 3] + Math.sin(u * 9 - f * 0.42 + ph) * u * 0.2 * size * wind);
          p.setZ(i, -u * u * 0.4 * size + Math.cos(u * 8 - f * 0.36 + ph) * u * 0.16 * size);
        }
        p.needsUpdate = true;
      }
    };
    return {g, flutter};
  };
  {
    const red = X.wauTextures('#a80f18', 'red'), blue = X.wauTextures('#123f86', 'blue'), green = X.wauTextures('#0d6b45', 'green');
    const hero = makeWau(red, 5.7);
    add(hero.g);
    //        frame  x     y    z    yaw   pitch roll
    const path = [
      [T.wauIn - 15, 13, 5, 6, -0.9, -0.5, 0.9], [150, 6.5, 12.5, 18, -0.55, -0.35, 0.55], [178, -0.6, 15.5, 25.5, 0.34, -0.1, -0.2], [205, 0.2, 15.7, 26, -0.22, -0.06, 0.12], [226, 0.3, 15.3, 25, 0.12, -0.12, -0.1], [T.wauOut, -2, 17, 27, 0.5, -0.7, -0.5], [256, -12, 30, 34, 0.9, -1.0, -1.1],
    ];
    updates.push((f) => {
      hero.g.visible = f > T.wauIn - 15 && f < 257;
      if (!hero.g.visible) return;
      const [x, y, z, yaw, pitch, roll] = keys(f, path);
      hero.g.position.set(x, y + Math.sin(f * 0.11) * 0.12, z);
      hero.g.rotation.set(pitch, yaw, roll, 'YXZ');
      hero.flutter(f);
    });
    // the flock: far off at first, two return to flank the logo
    const flock: [ReturnType<typeof X.wauTextures>, number, number[][]][] = [
      [blue, 3.6, [[120, -13, 15, 2, 0.4, 0, 0.3], [180, -8.6, 17.2, 8, 0.3, -0.1, 0.12], [240, -10, 18, 2, 0.3, 0, 0.2], [360, -21, 17, -34, 0.3, 0, 0.25], [440, -15.4, 17.6, -34, 0.3, -0.05, 0.2], [600, -14.8, 18, -34, 0.24, -0.05, 0.12]]],
      [green, 3.4, [[120, 10, 11, -6, -0.4, 0, -0.3], [180, 8.8, 13.0, 6, -0.3, -0.1, -0.2], [240, 11, 17, 0, -0.3, 0, -0.2], [360, 22, 18, -36, -0.3, 0, -0.25], [440, 16.0, 18.4, -36, -0.3, -0.05, -0.2], [600, 15.4, 18.9, -36, -0.24, -0.05, -0.12]]],
      [red, 2.6, [[120, -4, 18, -26, 0, 0, 0.2], [240, 3, 19.5, -26, 0, 0, -0.1], [600, 3, 40, -40, 0, 0, 0]]],
    ];
    flock.forEach(([tex, size, path2], i) => {
      const k = makeWau(tex, size);
      add(k.g);
      updates.push((f) => {
        k.g.visible = f > T.burn && (i < 2 || f < 300);
        if (!k.g.visible) return;
        const [x, y, z, yaw, pitch, roll] = keys(f, path2);
        const tall = W < H && f > 300 ? 0.5 : 1;
        k.g.position.set(x * tall, y + (W < H && f > 300 ? 5.5 : 0) + Math.sin(f * 0.07 + i * 2) * 0.25, z);
        k.g.rotation.set(pitch, yaw, roll + Math.sin(f * 0.05 + i) * 0.06, 'YXZ');
        k.flutter(f + i * 30);
      });
    });
  }

  // ---- floating stage and rebana ubi ------------------------------------------------------------
  const stage = add(new THREE.Group());
  const songket = X.songketTexture();
  songket.repeat.set(5, 5);
  {
    const wood = new THREE.MeshStandardMaterial({color: 0x4a1f10, roughness: 0.55, metalness: 0.1});
    const gold = new THREE.MeshStandardMaterial({color: 0xe0a030, roughness: 0.28, metalness: 0.95});
    const deck = add(new THREE.Mesh(new THREE.CylinderGeometry(10.2, 10.4, 0.5, 72), wood), stage);
    deck.position.set(0, 0.35, 13.5);
    const mat = add(new THREE.Mesh(new THREE.CylinderGeometry(9.7, 9.7, 0.06, 72), new THREE.MeshStandardMaterial({map: songket, roughness: 0.7, metalness: 0.15})), stage);
    mat.position.set(0, 0.62, 13.5);
    for (const [r, y] of [[10.35, 0.6], [10.45, 0.15]]) {
      const t = add(new THREE.Mesh(new THREE.TorusGeometry(r, 0.07, 8, 96), gold), stage);
      t.rotation.x = Math.PI / 2;
      t.position.set(0, y, 13.5);
    }
    // body profile, mouth at +y
    const prof = [[0.0, -1.5], [0.42, -1.5], [0.5, -1.42], [0.56, -1.1], [0.72, -0.6], [0.88, -0.2], [0.98, 0.0], [1.0, 0.03]].map(([a, b]) => new THREE.Vector2(a, b));
    const lathe = new THREE.LatheGeometry(prof, 56);
    const face = new THREE.CircleGeometry(0.985, 56);
    const spec: [number, number, number, number][] = [[-6.1, 13.4, 1.22, 0], [-3.35, 14.3, 1.4, 1], [0, 13.6, 1.95, 0], [3.35, 14.3, 1.4, 2], [6.1, 13.4, 1.22, 1]];
    spec.forEach(([x, z, s, v], i) => {
      const d = add(new THREE.Group(), stage);
      const lift = s * 1.12 + 0.62;
      d.position.set(x, lift, z);
      d.scale.setScalar(s);
      d.rotation.set(Math.PI / 2 - 0.32, 0, 0);
      const yaw = add(new THREE.Group(), stage);
      yaw.position.copy(d.position);
      yaw.rotation.y = -x * 0.075;
      d.position.set(0, 0, 0);
      yaw.add(d);
      const skin = X.drumBody(v);
      d.add(new THREE.Mesh(lathe, new THREE.MeshPhysicalMaterial({map: skin, roughness: 0.35, metalness: 0.1, clearcoat: 0.8, clearcoatRoughness: 0.2, side: THREE.DoubleSide})));
      const faceTex = X.drumFace(v);
      const fm = new THREE.MeshStandardMaterial({map: faceTex, color: 0xb8b0a8, roughness: 0.75, envMapIntensity: 0.6, emissiveMap: faceTex, emissive: 0xffffff, emissiveIntensity: 0.05});
      const fc = add(new THREE.Mesh(face, fm), d);
      fc.rotation.x = -Math.PI / 2;
      fc.position.y = 0.035;
      const hoop = add(new THREE.Mesh(new THREE.TorusGeometry(1.0, 0.05, 10, 64), gold), d);
      hoop.rotation.x = Math.PI / 2;
      const hoop2 = add(new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.045, 10, 48), new THREE.MeshStandardMaterial({color: 0xb98a4a, roughness: 0.8})), d);
      hoop2.rotation.x = Math.PI / 2;
      hoop2.position.y = -0.95;
      // baji: wedges driven in round the hoop
      for (let k = 0; k < 14; k++) {
        const a = (k / 14) * Math.PI * 2;
        const b = add(new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.42, 0.09), wood), d);
        b.position.set(Math.cos(a) * 0.66, -1.05, Math.sin(a) * 0.66);
        b.rotation.set(0, -a, 0.24);
      }
      // cradle
      for (const sx of [-1, 1]) {
        const p = add(new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 1.7, 12), wood), yaw);
        p.scale.setScalar(s);
        p.position.set(sx * 0.62 * s, -0.62 * s, -0.25 * s);
        p.rotation.z = sx * 0.5;
      }
      // mallet
      const mal = add(new THREE.Group(), yaw);
      const stick = add(new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 1.5, 10), wood), mal);
      stick.position.y = -0.75;
      add(new THREE.Mesh(new THREE.SphereGeometry(0.15, 20, 14), new THREE.MeshStandardMaterial({color: 0xc8161d, roughness: 0.6})), mal);
      mal.scale.setScalar(s);
      const rings = HITS.filter((h) => h[1] === i).map(([hf, , st]) => {
        const m = add(new THREE.Mesh(new THREE.RingGeometry(0.93, 1, 72), new THREE.MeshBasicMaterial({color: new THREE.Color(1.3, 0.62, 0.14), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide})), d);
        m.rotation.x = -Math.PI / 2;
        return {m, hf, st};
      });
      updates.push((f) => {
        if (!stage.visible) return;
        let vib = 0, flash = 0, back = 1;
        for (const {m, hf, st} of rings) {
          const a = f - hf;
          m.visible = a >= 0 && a < 20;
          if (m.visible) {
            m.scale.setScalar(1 + outCubic(a / 20) * 1.5 * st);
            m.position.y = 0.06 + a * 0.02;
            (m.material as THREE.MeshBasicMaterial).opacity = (1 - a / 20) ** 2 * 0.7;
          }
          if (a >= 0) {
            vib += st * Math.exp(-a / 5) * Math.cos(a * 2.4);
            flash += st * Math.exp(-a / 5);
          }
          if (a > -7 && a < 9) back = Math.min(back, a < 0 ? 1 - ((a + 7) / 7) ** 3 : a / 9);
        }
        fm.emissiveIntensity = 0.04 + flash * 0.12;
        fc.position.y = 0.035 + vib * 0.03;
        d.position.z = -flash * 0.05 * s;
        // mallet head rests off the skin and snaps to its centre on the beat
        mal.position.set(0.25 * s, lerp(0.02, 0.55, back) * s, lerp(0.2, 1.05, back) * s);
        mal.rotation.set(lerp(-0.55, -1.15, back), 0, 0.5);
        mal.visible = f < T.logo + 12;
      });
    });
    updates.push((f) => { stage.visible = f > 215 && f < 420; });
  }

  // ---- drum sparks -----------------------------------------------------------------------------------
  const sparkMat = (vs: string, u: Record<string, {value: unknown}>) => new THREE.ShaderMaterial({
    uniforms: u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: vs,
    fragmentShader: 'varying vec3 c;varying float a;void main(){float r=length(gl_PointCoord-.5)*2.;float k=exp(-r*r*5.)*smoothstep(1.,.7,r);gl_FragColor=vec4(c*k*a,1.);}',
  });
  {
    const N = 90, r = rng(3), pos: number[] = [], vel: number[] = [], h: number[] = [];
    const xs = [-6.1, -3.35, 0, 3.35, 6.1], ys = [2.0, 2.2, 2.85, 2.2, 2.0], zs = [14.6, 15.6, 15.5, 15.6, 14.6], rs = [1.2, 1.4, 1.9, 1.4, 1.2];
    for (const [f, i, s] of HITS) for (let k = 0; k < N * s; k++) {
      const a = r() * 6.283;
      pos.push(xs[i] + Math.cos(a) * rs[i], ys[i] + Math.sin(a) * rs[i] * 0.95, zs[i]);
      const v = (1.5 + r() * 4) * s;
      vel.push(Math.cos(a) * v, Math.sin(a) * v + 2.4, 0.6 + r() * 2.5);
      h.push(f, r());
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('vel', new THREE.Float32BufferAttribute(vel, 3));
    g.setAttribute('h', new THREE.Float32BufferAttribute(h, 2));
    const u = {f: {value: 0}, px: {value: H}};
    const p = add(new THREE.Points(g, sparkMat(`attribute vec3 vel;attribute vec2 h;uniform float f,px;varying vec3 c;varying float a;
      void main(){float t=(f-h.x)/30.;float L=.5+h.y*.8;vec3 q=position+vel*t*(1.-.25*t)+vec3(0.,-3.6*t*t,0.);a=t<0.?0.:max(0.,1.-t/L);a*=a;
      c=mix(vec3(2.6,1.2,.25),vec3(2.4,1.9,1.),h.y);vec4 m=viewMatrix*vec4(q,1.);gl_Position=projectionMatrix*m;if(t<0.||t>L)gl_Position=vec4(2.,2.,2.,1.);gl_PointSize=px*(.07+.1*h.y)/-m.z*1.5;}`, u)));
    p.frustumCulled = false;
    updates.push((f) => { u.f.value = f; p.visible = f > 268 && f < 410; });
  }

  // ---- embers while the screen burns ----------------------------------------------------------------------
  {
    const N = 500, r = rng(9), pos: number[] = [], h: number[] = [];
    for (let i = 0; i < N; i++) {
      const a = r() * 6.283, q = Math.sqrt(r()) * 9;
      pos.push(Math.cos(a) * q * 1.3, 12 + Math.sin(a) * q * 0.7, 59 + r() * 4);
      h.push(T.burn - 2 + q * 1.8 + r() * 8, r());
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('h', new THREE.Float32BufferAttribute(h, 2));
    const u = {f: {value: 0}, px: {value: H}};
    const p = add(new THREE.Points(g, sparkMat(`attribute vec2 h;uniform float f,px;varying vec3 c;varying float a;
      void main(){float t=(f-h.x)/30.;float L=.7+h.y;vec3 q=position+vec3(sin(t*5.+h.y*40.)*.5,t*(1.+3.*h.y),t*3.);a=t<0.?0.:max(0.,1.-t/L);
      c=mix(vec3(3.,.9,.15),vec3(3.,1.8,.6),h.y);vec4 m=viewMatrix*vec4(q,1.);gl_Position=projectionMatrix*m;if(t<0.||t>L||m.z>-1.)gl_Position=vec4(2.,2.,2.,1.);gl_PointSize=min(px*(.05+.07*h.y)/-m.z*1.5,px*.03);}`, u)));
    p.frustumCulled = false;
    p.renderOrder = 6;
    updates.push((f) => { u.f.value = f; p.visible = f > T.burn - 4 && f < 180; });
  }

  // ---- coconut palms ---------------------------------------------------------------------------------------
  {
    const mat = new THREE.MeshStandardMaterial({color: 0x1a0b08, roughness: 0.9, side: THREE.DoubleSide, envMapIntensity: 0.25});
    const r = rng(21);
    // the narrow frame needs the palms to part so the name has clear sky behind it
    const part = (f: number) => (W < H ? 7.5 * smooth(prog(f, 358, 425)) : 0);
    const palm = (x: number, z: number, h: number, lean: number) => {
      const g = new THREE.Group();
      const top = new THREE.Vector3(lean, h, 0);
      const curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(0, -0.5, 0), new THREE.Vector3(lean * 0.15, h * 0.55, 0), top);
      g.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 20, h * 0.017, 8), mat));
      const crown = new THREE.Group();
      crown.position.copy(top);
      g.add(crown);
      for (let k = 0; k < 13; k++) {
        const L = h * (0.38 + r() * 0.1), v: number[] = [];
        const drop = 0.45 + r() * 0.75, rise = 0.55 - (k % 3) * 0.35;
        const P = (u: number) => new THREE.Vector3(u * L, (rise * u - drop * u * u * 1.15) * L, 0);
        const n = 64;
        for (let i = 1; i < n; i++) {
          const u = i / n, a = P(u), b = P(u + 0.011);
          const w = L * 0.24 * Math.sin(Math.PI * Math.min(1, u * 0.86 + 0.13)) ** 0.8;
          for (const s of [-1, 1]) v.push(a.x, a.y, 0, b.x, b.y, 0, a.x + w * 0.55, a.y - w * 0.62, s * w * 0.75);
          const a2 = P(u - 1 / n);
          v.push(a2.x, a2.y + L * 0.006, 0, a.x, a.y - L * 0.006, 0, a.x, a.y + L * 0.006, 0);
        }
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
        geo.computeVertexNormals();
        const m = new THREE.Mesh(geo, mat);
        m.rotation.y = (k / 13) * Math.PI * 2 + r() * 0.3;
        crown.add(m);
      }
      g.position.set(x, 0, z);
      add(g);
      const ph = r() * 6;
      updates.push((f) => {
        g.visible = f > T.burn;
        g.position.x = x + part(f) * Math.sign(x);
        crown.rotation.z = Math.sin(f * 0.05 + ph) * 0.045;
        crown.rotation.y = Math.sin(f * 0.037 + ph) * 0.05;
      });
    };
    const isle = (x: number, z: number, w: number, d: number) => {
      const m = add(new THREE.Mesh(new THREE.SphereGeometry(1, 32, 12), mat));
      m.scale.set(w, 1.1, d);
      m.position.set(x, -0.35, z);
      updates.push((f) => { m.position.x = x + part(f) * Math.sign(x); });
    };
    const k = W < H ? 0.52 : 1;
    isle(-27 * k, -36, 9 * (W < H ? 0.6 : 1), 4);
    isle(28 * k, -38, 9 * (W < H ? 0.6 : 1), 4);
    palm(-24.5 * k, -35, 14.5, 3.2 * k); palm(-29 * k, -37, 17.5, -1.2); palm(-22 * k, -36, 9.5, 2.6 * k); palm(-33 * k, -38, 13, -2.5);
    palm(25 * k, -37, 15.5, -3.0 * k); palm(30 * k, -38, 18, 1.4); palm(22.6 * k, -36, 10, -2.4 * k); palm(34 * k, -39, 13, 2.2);
    // far shoreline
    const s = new THREE.Shape();
    s.moveTo(-260, -1);
    for (let i = 0; i <= 260; i++) {
      const x = -260 + i * 2;
      s.lineTo(x, 2.2 + 2.4 * Math.abs(Math.sin(i * 0.05)) + r() * 1.3 + Math.max(0, Math.abs(x) - 60) * 0.05);
    }
    s.lineTo(260, -1);
    const far = add(new THREE.Mesh(new THREE.ShapeGeometry(s), new THREE.MeshBasicMaterial({color: 0x3a1018})));
    far.position.z = -230;
    updates.push((f) => { (far.material as THREE.MeshBasicMaterial).color.setRGB(lerp(0.09, 0.62, skyU.day.value), lerp(0.02, 0.24, skyU.day.value), lerp(0.05, 0.07, skyU.day.value)); far.visible = f > T.burn; });
  }

  // ---- logo ----------------------------------------------------------------------------------------------------
  {
    for (const m of [maps.red, maps.gold]) {
      m.colorSpace = THREE.SRGBColorSpace;
      m.anisotropy = 8;
    }
    const root = add(new THREE.Group());
    root.position.set(LOGO.x, LOGO.y, LOGO.z);
    const box = (n: string) => {
      const p = logo.pieces.find((q) => q.name === n)!;
      const xs = p.shapes.flatMap((s) => s.outer.map((v) => v[0])), ys = p.shapes.flatMap((s) => s.outer.map((v) => v[1]));
      return [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
    };
    const order: Record<string, number> = {C: 0, I: 1, T: 2, R: 3, A: 4};
    const LEAF = [250, 605];
    for (const p of logo.pieces) {
      const swoosh = p.name.startsWith('swoosh');
      const logoMap = p.gold ? maps.gold : maps.red;
      const isLeaf = p.name.startsWith('leaf');
      const [x0, x1, y0, y1] = box(p.name);
      const pivot = isLeaf ? LEAF : [(x0 + x1) / 2, (y0 + y1) / 2];
      const shapes = p.shapes.map((s) => {
        const v = (r: number[][]) => r.map(([x, y]) => new THREE.Vector2(PX(x), PY(y)));
        const sh = new THREE.Shape(v(s.outer));
        for (const q of s.holes) sh.holes.push(new THREE.Path(v(q)));
        return sh;
      });
      const depth = swoosh ? 0.22 : isLeaf ? 0.3 : 0.5;
      const bev = swoosh ? 0.022 : 0.032;
      let geo: THREE.BufferGeometry = new THREE.ExtrudeGeometry(shapes, {depth, bevelEnabled: true, bevelThickness: bev * 1.3, bevelSize: bev, bevelOffset: -bev, bevelSegments: 3, curveSegments: 1});
      const pos = geo.attributes.position, uv = geo.attributes.uv;
      for (let i = 0; i < pos.count; i++) uv.setXY(i, (pos.getX(i) / LOGO.k + LOGO.cx) / logo.w, 1 - (LOGO.cy - pos.getY(i) / LOGO.k) / logo.h);
      geo = toCreasedNormals(geo, 0.55);
      // caps stay optically flat; only the bevels are smoothed
      const nor = geo.attributes.normal;
      for (const gr of geo.groups) if (gr.materialIndex === 0) for (let i = gr.start; i < gr.start + gr.count; i++) nor.setXYZ(i, 0, 0, pos0z(geo, i) > depth / 2 ? 1 : -1);
      geo.translate(-PX(pivot[0]), -PY(pivot[1]), -depth);
      const reveal = {value: 99};
      const clip = (m: THREE.MeshPhysicalMaterial) => {
        if (!swoosh) return m;
        m.onBeforeCompile = (s) => {
          s.uniforms.reveal = reveal;
          s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float lx;').replace('#include <begin_vertex>', '#include <begin_vertex>\nlx=position.x;');
          s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float lx;uniform float reveal;')
            .replace('#include <clipping_planes_fragment>', 'if(lx>reveal)discard;')
            .replace('#include <opaque_fragment>', 'outgoingLight+=vec3(3.,1.7,.6)*smoothstep(.7,0.,reveal-lx);\n#include <opaque_fragment>');
        };
        return m;
      };
      const face = clip(new THREE.MeshPhysicalMaterial({map: logoMap, metalness: p.gold ? 0.6 : 0.45, roughness: p.gold ? 0.3 : 0.38, clearcoat: p.gold ? 0.4 : 0.25, clearcoatRoughness: 0.15, envMapIntensity: p.gold ? 1.0 : 0.38, emissive: 0xffffff, emissiveMap: logoMap, emissiveIntensity: p.gold ? 0.16 : 0.12}));
      const side = clip(new THREE.MeshPhysicalMaterial({map: logoMap, color: p.gold ? 0xffffff : 0xe8d0d0, metalness: 0.85, roughness: 0.26, envMapIntensity: 1.15}));
      const mesh = add(new THREE.Mesh(geo, [face, side]), root);
      const home = new THREE.Vector3(PX(pivot[0]), PY(pivot[1]), 0);
      const name = p.name.startsWith('tail') ? 'C' : p.name;
      updates.push((f) => {
        mesh.visible = false;
        mesh.position.copy(home);
        mesh.rotation.set(0, 0, 0);
        mesh.scale.setScalar(1);
        if (name in order) {
          const s = T.logo + 12 + order[name] * 9;
          if (f < s) return;
          mesh.visible = true;
          const a = prog(f, s, s + 30), e = outBack(a, 1.1);
          // C is two meshes: swing both about the letter's own centre
          const cx = name === 'C' ? PX(395) : home.x, dx = home.x - cx;
          const ry = lerp(-2.6, 0, e), sc = lerp(0.2, 1, outCubic(a));
          mesh.rotation.y = ry;
          mesh.rotation.x = lerp(0.9, 0, outCubic(a));
          mesh.position.x = cx + dx * Math.cos(ry) * sc + lerp((order[name] - 2) * 2.4, 0, outCubic(a));
          mesh.position.y = home.y + lerp(-6.5, 0, outBack(a, 0.9));
          mesh.position.z = -dx * Math.sin(ry) * sc + lerp(11, 0, outCubic(a));
          mesh.scale.setScalar(sc);
          const hit = Math.exp(-Math.max(0, f - (s + 17)) / 7) * (f >= s + 17 ? 1 : 0);
          face.emissiveIntensity = 0.12 + hit * 0.5;
        } else if (isLeaf) {
          const s = T.logo + 62 + {leafGold: 0, leafTop: 7, leafRed: 12}[p.name]!;
          if (f < s) return;
          mesh.visible = true;
          const a = prog(f, s, s + 26);
          mesh.scale.setScalar(Math.max(0.001, outBack(a, 1.7)));
          mesh.rotation.z = lerp({leafGold: 1.4, leafTop: -1.1, leafRed: 1.9}[p.name]!, 0, outBack(a, 1.2));
          mesh.position.z = 0.06;
        } else {
          const s = T.logo + (p.gold ? 74 : 64);
          if (f < s) return;
          mesh.visible = true;
          const a = smooth(prog(f, s, s + 28));
          reveal.value = a >= 1 ? 99 : lerp(PX(x0) - home.x - 0.1, PX(x1) - home.x + 0.8, a);
        }
      });
    }
    // everything settles from a slight turn
    updates.push((f) => {
      root.visible = f > T.logo;
      const a = prog(f, 500, 535);
      gleam.position.set(LOGO.x + lerp(-9, 9, smooth(a)), LOGO.y + 1.2, LOGO.z + 1.6);
      gleam.intensity = Math.sin(Math.PI * a) * 16;
    });

    // halo of pucuk rebung
    const halo = add(new THREE.Mesh(new THREE.PlaneGeometry(30, 30, 24, 24), new THREE.MeshBasicMaterial({map: X.haloTexture(), color: new THREE.Color(0.7, 0.2, 0.03), transparent: true, depthWrite: false, opacity: 0})));
    (halo.material as THREE.MeshBasicMaterial).onBeforeCompile = (s) => { // melt away above the sea
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float wy;').replace('#include <begin_vertex>', '#include <begin_vertex>\nwy=(modelMatrix*vec4(position,1.)).y;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float wy;').replace('#include <opaque_fragment>', 'diffuseColor.a*=smoothstep(4.5,8.5,wy);\n#include <opaque_fragment>');
    };
    halo.position.set(0, 11.4, -31);
    updates.push((f) => {
      const a = outExpo(prog(f, T.logo + 40, T.logo + 110));
      halo.visible = f > T.logo + 40;
      (halo.material as THREE.MeshBasicMaterial).opacity = a * 0.5;
      halo.scale.setScalar(lerp(0.4, 1, a));
      halo.rotation.z = lerp(-1.5, 0, a) - f * 0.0016;
    });

    // gold dust that gathers into the letterforms
    const r = rng(77), start: number[] = [], pos: number[] = [], h: number[] = [];
    for (const p of logo.pieces) for (const s of p.shapes) for (const ring of [s.outer, ...s.holes]) for (let i = 0; i < ring.length; i++) {
      const [ax, ay] = ring[i], [bx, by] = ring[(i + 1) % ring.length];
      const n = Math.max(1, Math.round(Math.hypot(bx - ax, by - ay) / 4));
      for (let k = 0; k < n; k++) {
        const u = k / n, x = ax + (bx - ax) * u, y = ay + (by - ay) * u;
        pos.push(LOGO.x + PX(x), LOGO.y + PY(y), LOGO.z + 0.1);
        const a = r() * 6.283, q = 2 + r() * 9;
        start.push(Math.cos(a) * q, 1 + r() * 2.5, 13 + Math.sin(a) * q * 0.6);
        const nm = p.name.startsWith('tail') ? 'C' : p.name;
        const t = nm in order ? T.logo + 22 + order[nm] * 9 : p.name.startsWith('leaf') ? T.logo + 66 : T.logo + 62 + ((x - 190) / 1060) * 34;
        h.push(t + r() * 8, r());
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('start', new THREE.Float32BufferAttribute(start, 3));
    g.setAttribute('h', new THREE.Float32BufferAttribute(h, 2));
    const u = {f: {value: 0}, px: {value: H}};
    const pts = add(new THREE.Points(g, sparkMat(`attribute vec3 start;attribute vec2 h;uniform float f,px;varying vec3 c;varying float a;
      void main(){float t0=${T.logo}.;float t=clamp((f-t0)/(h.x-t0),0.,1.);float e=t*t*(3.-2.*t);
      vec3 q=mix(start,position,e);float w=sin(3.14159*t);float an=h.y*6.283+t*7.;q+=vec3(cos(an),sin(an)*.7+.8,sin(an))*w*(1.4+2.6*h.y);
      float after=max(0.,f-h.x)/14.;a=smoothstep(0.,.08,t)*max(0.,1.-after)*(.35+.65*h.y);q.y+=after*after*.5;
      c=mix(vec3(1.5,.62,.1),vec3(1.8,1.25,.5),h.y);vec4 m=viewMatrix*vec4(q,1.);gl_Position=projectionMatrix*m;if(a<=0.||m.z>-1.5)gl_Position=vec4(2.,2.,2.,1.);
      gl_PointSize=min(px*(.05+.06*h.y)/-m.z*1.5,px*.02);}`, u)));
    pts.frustumCulled = false;
    updates.push((f) => { u.f.value = f; pts.visible = f >= T.logo && f < T.logo + 125; });
  }

  // ---- bunga: petals and gold leaf drifting down over the logo --------------------------------------------------------
  {
    const N = 210, r = rng(41);
    const s = new THREE.Shape();
    s.moveTo(0, -0.5);
    s.bezierCurveTo(0.42, -0.2, 0.32, 0.4, 0, 0.5);
    s.bezierCurveTo(-0.32, 0.4, -0.42, -0.2, 0, -0.5);
    const m = add(new THREE.InstancedMesh(new THREE.ShapeGeometry(s, 5), new THREE.MeshStandardMaterial({metalness: 0.6, roughness: 0.32, side: THREE.DoubleSide, emissive: 0x401000}), N));
    m.frustumCulled = false;
    const it = Array.from({length: N}, (_, i) => {
      m.setColorAt(i, new THREE.Color([0xffc53a, 0xc8101c, 0xffd977][i % 3]));
      return {x: (r() - 0.5) * 30, y: r() * 17, z: -24 + r() * 24, v: 0.7 + r() * 0.8, p: r() * 6.28, s: 0.1 + r() * 0.13, a: r() * 6, b: r() * 6};
    });
    const o = new THREE.Object3D();
    updates.push((f) => {
      m.visible = f > T.logo + 50;
      if (!m.visible) return;
      const t = (f - T.logo) / FPS;
      it.forEach((q, i) => {
        const y = 19 - t * q.v * 1.6 + q.y;
        const yy = ((y - 1) % 17 + 17) % 17 + 1;
        o.position.set(q.x + Math.sin(t * 1.3 + q.p) * 0.8, yy, q.z);
        o.rotation.set(t * 2.1 * q.v + q.a, t * 1.6 + q.b, t + q.p);
        // keep the wordmark itself clear: petals keep to the sides
        const near = Math.abs(q.x) < 7.6;
        o.scale.setScalar(near ? 0.0001 : q.s * outCubic(prog(f, T.logo + 50, T.logo + 80)) * clamp(Math.min((yy - 1) / 1.5, (18 - yy) / 1.5)));
        o.updateMatrix();
        m.setMatrixAt(i, o.matrix);
      });
      m.instanceMatrix.needsUpdate = true;
    });
  }

  // ---- output ---------------------------------------------------------------------------------------------------------------
  const rt = new THREE.WebGLRenderTarget(W, H, {type: THREE.HalfFloatType, samples: 4});
  const comp = new EffectComposer(renderer, rt);
  comp.addPass(new RenderPass(scene, cam));
  const bloom = new UnrealBloomPass(new THREE.Vector2(W / 2, H / 2), 0.4, 0.55, 1.0);
  comp.addPass(bloom);
  bloom.setSize(baseW, baseH); // same glow size at every output resolution
  comp.addPass(new OutputPass());
  updates.push((f) => {
    bloom.strength = f < T.through ? 0.42 : lerp(0.5, 0.26, prog(f, 360, 470));
  });

  return {
    render: (f) => {
      placeCamera(cam, f, W / H);
      for (const u of updates) u(f);
      comp.render(0);
    },
    dispose: () => {
      comp.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
};
