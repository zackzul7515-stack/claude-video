// Cartoon footballers: procedural bodies driven by hand/foot targets (two-bone IK).
import * as T from 'three';
export const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
export const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
export const lerp=(a,b,k)=>a+(b-a)*k;
export const ss=(a,b,x)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x)};
export function rng(s){return()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
export function canvas(w,h,f){const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);return c}
export function tex(w,h,f){const t=new T.CanvasTexture(canvas(w,h,f));t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t}
const mat=(color,r=.62,o={})=>new T.MeshStandardMaterial({color,roughness:r,...o});
const css=h=>'#'+h.toString(16).padStart(6,'0');
const mul=(h,k)=>{const c=new T.Color(h);c.multiplyScalar(k);return '#'+c.getHexString()};

export const PLAYERS={
 1:{name:'EMIE SUKMASARI',skin:0xc98a5c,kit:'maroon',w:1,h:1.0,sig:'shh',brow:9,hair:{c:0x1b1412,top:.2,front:.16,fr:.5,side:-.05,back:-.3,k:9,skew:7,rough:.022}},
 2:{name:'JARO ANOK LIMBAT',skin:0xb8784c,kit:'maroon',w:1.06,h:.97,sig:'shaka',brow:7,must:9,goat:.35,smile:1,hair:{c:0x15100f,top:.15,front:.12,fr:.36,jag:.13,side:-.05,back:-.32,k:7,skew:-4,rough:.03}},
 3:{name:'KAKYAH',skin:0xbf8257,kit:'gk',w:1,h:1.03,sig:'guard',brow:8,wide:1,mouth:'frown',hair:{c:0x17120f,top:.09,front:.04,fr:.66,side:-.02,back:-.28,k:10,skew:2,rough:.012}},
 4:{name:'AMANG',skin:0xb67548,kit:'maroon',w:.98,h:.97,sig:'fists',brow:7,smile:1,hair:{c:0x141011,top:.13,front:.1,fr:.44,jag:.16,side:.12,back:-.1,k:12,skew:0,rough:.02,fade:1}},
 5:{name:'WAA',skin:0xc18459,kit:'blue',w:1.06,h:1.0,sig:'hips',brow:6,goat:.55,hair:{c:0x18120f,top:.17,front:.15,fr:.56,side:.05,back:-.15,k:10,skew:5,rough:.018,fade:1}},
 6:{name:'IMEY',skin:0xc48a60,kit:'maroon',w:1,h:1.0,sig:'cross',brow:9,goat:1,bead:1,hair:{c:0x120e0e,top:.13,front:.09,fr:.52,side:-.05,back:-.3,k:15,skew:11,rough:.03}},
 7:{name:'ABE',skin:0xa9683f,kit:'maroon',w:1,h:1.02,sig:'thumbs',brow:7,goat:.18,hair:{c:0x120f10,top:.07,front:.06,fr:.56,side:.02,back:-.24,k:13,skew:9,rough:.018,fade:1}},
 8:{name:'POYIE GASI',skin:0xb07045,kit:'maroon',w:1.2,h:1.03,sig:'punch',brow:9,must:5,goat:.25,smile:1,hair:{c:0x110d0e,top:.17,front:.14,fr:.46,side:-.08,back:-.32,k:8,skew:6,rough:.025}},
 9:{name:'AJEA',skin:0xb3764b,kit:'blueX',w:1.12,h:1.02,sig:'stand',brow:6,goat:.6,shades:1,watch:1,hair:{c:0x1c1614,top:.12,front:.1,fr:.52,side:.03,back:-.2,k:9,skew:6,rough:.02}},
 10:{name:'JUDIN',skin:0xc78c62,kit:'blue',w:1.12,h:1.0,sig:'cross',brow:7,hair:null},
 11:{name:'EYOE MANJO',skin:0xb9774b,kit:'maroon',w:.86,h:.9,sig:'fisthip',brow:6,young:1,hair:{c:0x17100f,top:.22,front:.17,fr:.36,jag:.17,side:-.08,back:-.36,k:7,skew:-6,rough:.05}},
 12:{name:'PAPA EYO',skin:0xa8693f,kit:'maroon',w:.92,h:1.0,sig:'hips',brow:9,old:1,hair:{c:0x2a2624,top:.13,front:.1,fr:.58,side:-.04,back:-.3,k:9,skew:5,rough:.022,grey:1}},
 13:{name:'JOE',skin:0xc78659,kit:'maroon',w:1.04,h:1.02,sig:'cross',brow:7,goat:.12,smile:1,watch:1,hair:{c:0x17110f,top:.05,front:.04,fr:.56,side:.04,back:-.22,k:3,skew:0,rough:.006,fade:1}},
 14:{name:'AZIEY',skin:0xb87447,kit:'maroon',w:1.02,h:.99,sig:'point',brow:8,goat:.4,smile:1,hair:{c:0x120d0d,top:.2,front:.18,fr:.54,side:.02,back:-.22,k:9,skew:5,rough:.022,fade:1}},
 15:{name:'DENMANJO',skin:0xc48559,kit:'maroon',w:.98,h:1.03,sig:'frame',brow:8,must:4,goat:.34,smile:1,hair:{c:0x15100f,top:.17,front:.13,fr:.52,side:.0,back:-.26,k:14,skew:12,rough:.036,fade:1}},
 16:{name:'FENDI KENALI',skin:0xd19a70,kit:'maroon',w:1.15,h:1.0,sig:'cross',brow:8,goat:.52,watch:1,hair:{c:0x141012,top:.18,front:.15,fr:.55,side:.05,back:-.18,k:10,skew:5,rough:.016,fade:1}},
};
// ---- kit -----
function zLogo(g,x,y,s,col='#e9a521'){
  g.save();g.translate(x,y);g.scale(s,s);g.lineJoin='round';g.lineCap='round';
  const Z=()=>{g.beginPath();g.moveTo(-28,-52);g.lineTo(44,-52);g.lineTo(42,-46);g.lineTo(-2,44);g.lineTo(26,44);g.lineTo(42,28);g.lineTo(36,52);g.lineTo(-40,52);g.lineTo(-38,46);g.lineTo(8,-44);g.lineTo(-18,-44);g.lineTo(-34,-30);g.closePath()};
  const S=()=>{g.beginPath();g.moveTo(-48,8);g.bezierCurveTo(-20,-22,20,12,48,2);g.bezierCurveTo(84,-10,80,-48,50,-32);g.moveTo(48,2);g.bezierCurveTo(10,22,-30,-16,-62,14);g.bezierCurveTo(-84,40,-66,60,-40,48)};
  Z();g.lineWidth=7;g.strokeStyle='#fff3d0';g.stroke();S();g.lineWidth=11;g.stroke();
  Z();g.fillStyle=col;g.fill();S();g.lineWidth=6;g.strokeStyle=col;g.stroke();g.restore()}
function crest(g,x,y,s,a='#b01818'){g.save();g.translate(x,y);g.scale(s,s);g.beginPath();g.moveTo(-18,-18);g.lineTo(0,-25);g.lineTo(18,-18);g.lineTo(17,8);g.lineTo(0,27);g.lineTo(-17,8);g.closePath();g.fillStyle=a;g.fill();g.lineWidth=3;g.strokeStyle='#eee';g.stroke();g.beginPath();g.arc(0,-6,8,0,7);g.fillStyle='#fff';g.fill();g.fillStyle='#ddd';g.fillRect(-24,5,48,10);g.fillStyle='#b01818';g.fillRect(-15,8,30,4);g.restore()}
export const JW=1024;
function kitTex(k){return tex(JW,512,(g)=>{
  for(const s of[0,1]){g.save();g.beginPath();g.rect(s*512,0,512,512);g.clip();g.translate(s*512,0);
   if(k==='maroon'){for(let i=0;i<18;i++){g.fillStyle=i%2?'#4a1024':'#a32445';g.fillRect(i*30-14,0,30,512)}
     g.fillStyle='#3a0c1c';g.fillRect(0,500,512,12);
     if(!s){zLogo(g,256,285,1.05);crest(g,345,150,.95);g.fillStyle='#ff5a5a';g.fillRect(140,140,58,7);g.fillRect(148,152,42,7)}}
   if(k==='gk'){const c=['#0f5a3c','#fff','#d31f2f','#fff'];let x=-10,i=0;while(x<512){const w=i%2?7:36;g.fillStyle=c[i%4];g.fillRect(x,0,w,512);x+=w;i++}
     if(!s)crest(g,345,150,1.2,'#d8a020')}
   if(k==='blue'){g.fillStyle='#e9eefc';g.fillRect(0,0,512,512);const r=rng(5+s);
     g.fillStyle='#1b3fd0';g.beginPath();g.moveTo(0,0);g.lineTo(512,0);g.lineTo(512,190);g.lineTo(420,150);g.lineTo(300,105);g.lineTo(212,105);g.lineTo(92,150);g.lineTo(0,190);g.fill();
     g.strokeStyle='#d3202c';g.lineWidth=5;g.beginPath();g.moveTo(70,170);g.lineTo(212,116);g.moveTo(442,170);g.lineTo(300,116);g.stroke();
     const G=g.createLinearGradient(0,330,0,512);G.addColorStop(0,'rgba(40,90,225,0)');G.addColorStop(.5,'rgba(40,90,225,.9)');G.addColorStop(1,'#1b3fd0');g.fillStyle=G;g.fillRect(0,300,512,212);
     for(let i=0;i<60;i++){g.strokeStyle=r()<.5?'#1b3fd0':'#e9eefc';g.lineWidth=2+r()*8;g.beginPath();const x=r()*512,y=370+r()*140;g.moveTo(x,y);g.lineTo(x+40+r()*50,y-20-r()*50);g.stroke()}
     g.textAlign='center';if(!s){g.fillStyle='#d3202c';g.font='italic 46px Anton';g.fillText('EMAS',256,250);g.fillText('SRI SEMANTAN',256,300);crest(g,345,175,.85);g.beginPath();g.arc(165,180,18,0,7);g.strokeStyle='#d3202c';g.lineWidth=4;g.stroke()}}
   if(k==='blueX'){const G=g.createLinearGradient(0,0,0,512);G.addColorStop(0,'#2338c8');G.addColorStop(.6,'#2338c8');G.addColorStop(1,'#1a2fae');g.fillStyle=G;g.fillRect(0,0,512,512);
     for(let i=0;i<8;i++){const x=i*70-10;const W=g.createLinearGradient(0,330,0,440);W.addColorStop(0,'rgba(240,244,255,0)');W.addColorStop(1,'#f0f4ff');g.fillStyle=W;g.beginPath();g.moveTo(x,512);g.lineTo(x+34,512);g.lineTo(x+70,320);g.lineTo(x+40,320);g.fill()}
     if(!s){g.textAlign='center';g.fillStyle='#fff';g.font='36px Anton';g.fillText('EMAS SRI SEMANTAN',256,235);g.fillText('KELANTAN CITY',280,278);g.strokeStyle='#ffd21a';g.lineWidth=13;g.beginPath();g.moveTo(125,245);g.lineTo(165,305);g.moveTo(168,245);g.lineTo(122,310);g.stroke();crest(g,345,150,1)}}
   if(s){g.textAlign='center';g.font='54px Anton';g.lineWidth=8;g.strokeStyle='rgba(0,0,0,.55)';g.fillStyle='#fff';for(const[w,y]of[['ALLSTAR',190],['PENDIKIR',255]]){g.strokeText(w,256,y);g.fillText(w,256,y)}}
   g.restore()}})}
const sleeveCol={maroon:0x8a1d3a,gk:0x0f5a3c,blue:0x1b3fd0,blueX:0x2338c8},cuff={maroon:0x2c0b18,gk:0xd31f2f,blue:0xd3202c,blueX:0xf0f4ff};
const shared={};const once=(k,f)=>shared[k]??=f();

function torsoGeo(w){
  const R=[[-.1,.262,.185],[0,.268,.19],[.12,.262,.185],[.25,.275,.19],[.38,.292,.198],[.48,.298,.19],[.555,.27,.168],[.61,.19,.135],[.645,.115,.105],[.665,.1,.095]];
  const N=20,pos=[],uv=[],idx=[],ny=[];
  for(let half=0;half<2;half++){const base=pos.length/3;
    R.forEach(([y,a,d],i)=>{const k=i<6?w:lerp(w,1,.6);const belly=w>1.05&&i<5?1+(w-1)*1.1:1;
      for(let j=0;j<=N;j++){const t=half*Math.PI+j/N*Math.PI;const p=.86,cx=Math.cos(t),sz=Math.sin(t);
        const x=Math.sign(cx)*Math.abs(cx)**p*a*k,z=Math.sign(sz)*Math.abs(sz)**p*d*(half?1:belly)*lerp(1,k,.5);
        pos.push(x,y,z);const u=clamp(x/(.66*Math.max(1,w))+.5,.002,.998);uv.push(half?.5+(1-u)*.5:u*.5,clamp((y+.1)/.765));}});
    for(let i=0;i<R.length-1;i++)for(let j=0;j<N;j++){const a=base+i*(N+1)+j,b=a+1,c=a+N+1,d=c+1;idx.push(a,c,b,b,c,d)}}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();
  const n=g.attributes.normal;for(let i=0;i<R.length;i++)for(const[a,b]of[[i*21,R.length*21+i*21+20],[i*21+20,R.length*21+i*21]]){const v=V(n.getX(a)+n.getX(b),n.getY(a)+n.getY(b),n.getZ(a)+n.getZ(b)).normalize();n.setXYZ(a,v.x,v.y,v.z);n.setXYZ(b,v.x,v.y,v.z)}
  return g}

// ---- head ----
const HR=.33;
function face(p,ex){return tex(512,512,g=>{
  const sk=css(p.skin);g.fillStyle=sk;g.fillRect(0,0,512,512);
  const hc=p.hair?css(p.hair.c):'#2a1c17';
  const blob=(x,y,r,c)=>{const G=g.createRadialGradient(x,y,0,x,y,r);G.addColorStop(0,c);G.addColorStop(1,c.replace(/[\d.]+\)$/,'0)'));g.fillStyle=G;g.fillRect(x-r,y-r,2*r,2*r)};
  blob(150,330,60,'rgba(220,70,50,.22)');blob(362,330,60,'rgba(220,70,50,.22)');
  if(p.kit==='maroon'&&p.goat||p.must)blob(256,395,120,'rgba(40,25,20,.16)');
  g.lineCap='round';g.lineJoin='round';
  const happy=ex==='smile'||ex==='shout';
  const E=p.wide?1.18:p.young?1.12:1;
  for(const s of[-1,1]){const x=256+s*76,y=262;
    if(ex==='blink'||(ex==='shout'&&!p.wide)){g.strokeStyle='#20130f';g.lineWidth=9;g.beginPath();g.arc(x,y+(ex==='blink'?-14:16),27,ex==='blink'?.35:Math.PI+.35,ex==='blink'?Math.PI-.35:-.35);g.stroke()}
    else{const ry=(p.old?21:26)*E*(happy?.86:1);g.save();g.beginPath();g.ellipse(x,y,31*E,ry,0,0,7);g.fillStyle='#fffdf8';g.fill();g.clip();
      g.fillStyle='#2b1710';g.beginPath();g.arc(x-s*3,y+1,p.wide?15:20,0,7);g.fill();g.fillStyle='#fff';g.beginPath();g.arc(x+5,y-8,6.5,0,7);g.fill();g.restore();
      g.strokeStyle='#20130f';g.lineWidth=8;g.beginPath();g.ellipse(x,y,32*E,ry+1,0,Math.PI+.12,-.12);g.stroke()}
    // brows
    const lift=ex==='shout'?-12:p.wide?-8:0,ang=(ex==='angry'||p.wide)?12:happy?-3:2;
    g.strokeStyle=p.old?'#3a322e':hc;g.lineWidth=p.brow*1.9;g.beginPath();g.moveTo(x-s*34,y-48+lift+ang);g.quadraticCurveTo(x+s*4,y-62+lift-ang*.3,x+s*38,y-42+lift);g.stroke();
    if(p.old){g.strokeStyle='rgba(70,30,15,.4)';g.lineWidth=4;for(const d of[0,1]){g.beginPath();g.moveTo(x+s*42,y+6+d*10);g.lineTo(x+s*60,y+2+d*18);g.stroke()}g.beginPath();g.moveTo(256+s*50,330);g.quadraticCurveTo(256+s*84,360,256+s*76,400);g.stroke();g.beginPath();g.arc(x,y+18,30,.5,2.6);g.stroke()}}
  if(p.old){g.strokeStyle='rgba(70,30,15,.33)';g.lineWidth=4;for(const y of[165,184]){g.beginPath();g.moveTo(190,y);g.quadraticCurveTo(256,y-9,322,y);g.stroke()}}
  const my=370;g.save();g.translate(256,my);g.scale(1.18,1.18);g.translate(-256,-my);
  if(p.goat&&p.goat<.3)blob(256,my+48,34,'rgba(35,22,18,.55)');else if(p.goat){const a=p.goat;g.fillStyle=hc;g.globalAlpha=.55+.4*Math.min(1,a+.2);const w=26+34*a;g.beginPath();g.ellipse(256,my+58+8*a,w,16+20*a,0,0,7);g.fill();if(a>=1){g.lineWidth=13;g.strokeStyle=hc;g.beginPath();g.moveTo(196,my-26);g.quadraticCurveTo(178,my+20,212,my+62);g.moveTo(316,my-26);g.quadraticCurveTo(334,my+20,300,my+62);g.stroke()}g.globalAlpha=1}
  if(ex==='shout'){g.fillStyle='#4a1114';g.beginPath();g.moveTo(196,my-14);g.quadraticCurveTo(256,my-4,316,my-14);g.quadraticCurveTo(312,my+52,256,my+54);g.quadraticCurveTo(200,my+52,196,my-14);g.fill();g.fillStyle='#fff';g.beginPath();g.moveTo(204,my-10);g.quadraticCurveTo(256,my,308,my-10);g.lineTo(302,my+8);g.quadraticCurveTo(256,my+16,210,my+8);g.fill();g.fillStyle='#d8514f';g.beginPath();g.ellipse(256,my+42,30,11,0,0,7);g.fill()}
  else if(ex==='smile'){g.fillStyle='#fff';g.strokeStyle='#5a1d1a';g.lineWidth=7;g.beginPath();g.moveTo(200,my-8);g.quadraticCurveTo(256,my+4,312,my-8);g.quadraticCurveTo(296,my+32,256,my+33);g.quadraticCurveTo(216,my+32,200,my-8);g.fill();g.stroke()}
  else if(p.mouth==='frown'||ex==='angry'){g.strokeStyle='#7a322c';g.lineWidth=11;g.beginPath();g.moveTo(218,my+12);g.quadraticCurveTo(256,my-6,294,my+12);g.stroke()}
  else{g.strokeStyle='#8a3a32';g.lineWidth=10;g.beginPath();g.moveTo(210,my);g.quadraticCurveTo(256,my+22,302,my-2);g.stroke()}
  if(p.must){g.strokeStyle=hc;g.lineWidth=p.must*1.7;g.beginPath();g.moveTo(194,my-14);g.quadraticCurveTo(222,my-36,256,my-27);g.quadraticCurveTo(290,my-36,318,my-14);g.stroke()}g.restore();
})}
function planar(g){const p=g.attributes.position,u=g.attributes.uv;for(let i=0;i<p.count;i++)u.setXY(i,p.getX(i)/(2*HR)+.5,p.getY(i)/(2*HR)+.5);return g}
function hairGeo(h,skin){
  const g=new T.SphereGeometry(HR,120,84),p=g.attributes.position,col=[];const c0=new T.Color(h.c),cs=new T.Color(skin),cg=new T.Color(0x9a9590);
  for(let i=0;i<p.count;i++){const d=V().fromBufferAttribute(p,i).normalize();
    const a=Math.atan2(Math.abs(d.x),d.z);// 0 front .. pi back
    let b=lerp(h.fr,h.fr-.02,ss(0,.75,a));b=lerp(b,h.side,ss(.8,1.12,a));b=lerp(b,h.side+.16,ss(1.3,1.45,a)*(1-ss(1.75,1.95,a)));b=lerp(b,h.back,ss(1.9,2.4,a));
    const front=1-ss(.7,1.3,a);if(h.jag)b-=front*h.jag*(Math.abs(Math.sin(d.x*11+.6))**.7-.45)+front*.05*Math.sin(d.x*5+1);
    const m=ss(b-.015,b+.06,d.y);const up=ss(.1,.75,d.y);
    const sides=(1-up);const wave=Math.abs(Math.sin(d.x*h.k+d.z*h.skew+Math.sin(d.y*4+d.z*3)*.8));
    let v=.02+h.top*up*.75+h.front*ss(.25,.75,d.z)*up*.8+h.rough*(wave*2-.6)*(.35+up);
    if(h.fade)v=lerp(v,.012,sides*.9);
    const r=HR*lerp(.93,1.015+v,m);p.setXYZ(i,d.x*r,d.y*r,d.z*r);
    const c=c0.clone();c.multiplyScalar(.75+wave*.7*up+.2);if(h.fade)c.lerp(cs,.55*(1-ss(b,b+.28,d.y))*(1-front));if(h.grey)c.lerp(cg,.65*(1-ss(-.1,.5,d.y))+.22*wave);col.push(c.r,c.g,c.b)}
  g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.computeVertexNormals();return g}

// ---- limbs ----
const L={ua:.275,fa:.265,th:.385,sh:.385};
const cap=(r0,r1,len)=>{const pts=[];for(let i=0;i<=6;i++){const a=i/6*Math.PI/2;pts.push(new T.Vector2(Math.max(.0001,Math.sin(a)*r0),Math.cos(a)*r0))}for(let i=0;i<=6;i++){const a=Math.PI/2+i/6*Math.PI/2;pts.push(new T.Vector2(Math.max(.0001,Math.sin(a)*r1),-len+Math.cos(a)*r1))}return new T.LatheGeometry(pts.reverse(),18)};
const tube=(r0,r1,y0,y1)=>new T.LatheGeometry([new T.Vector2(r1*.82,y1),new T.Vector2(r1,y1),new T.Vector2((r0+r1)/2,(y0+y1)/2),new T.Vector2(r0,y0),new T.Vector2(r0*.7,y0+r0*.62),new T.Vector2(.001,y0+r0*.8)],18);
const M=(g,m,par,x=0,y=0,z=0)=>{const o=new T.Mesh(g,m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;par?.add(o);return o};
const HANDS=['rest','fist','thumb','shaka','point','shh','open','frame'];
function mkHand(skin,s,glove){const g=new T.Group();const m=glove?mat(0xf4f2ec,.7):skin;const k=glove?1.45:1.08;const kinds={};
  // canonical: fingers -y, palm faces -s*x (toward body), thumb +z
  const f=(par,x,y,z,len,r,rx=0,rz=0)=>{const o=M(cap(r,r*.9,len),m,par,x,y,z);o.rotation.set(rx,0,rz);return o};
  for(const n of HANDS){const h=new T.Group();h.scale.setScalar(k);g.add(h);kinds[n]=h;
    const palm=M(new T.SphereGeometry(.07,16,12),m,h,0,-.055,0);palm.scale.set(.72,1,.95);
    if(n==='rest'||n==='open'){const sp=n==='open'?.17:.03,c=n==='open'?0:.25;for(let i=0;i<4;i++)f(h,-s*.004,-.1,(1.5-i)*.031,.062,.0185,-(1.5-i)*sp,-s*c);f(h,0,-.05,.055,.05,.02,-.8)}
    else{palm.scale.set(.95,1.05,1.05);
      const idx=n==='point'||n==='shh'||n==='frame',pk=n==='shaka',th=n==='thumb'||pk||n==='frame';
      for(let i=0;i<4;i++){const z=(1.5-i)*.033;if(i===0&&idx)f(h,-s*.01,-.1,z,.1,.02);else if(i===3&&pk)f(h,-s*.01,-.09,z-.012,.095,.019,.75);else{M(new T.SphereGeometry(.027,10,8),m,h,-s*.022,-.115,z)}}
      if(th)f(h,0,-.045,.05,.085,.022,-1.75);else f(h,-s*.05,-.075,.045,.04,.021,-.4,0)}
    if(glove){const b=M(new T.BoxGeometry(.02,.06,.07),mat(0x222222),h,s*.052,-.06,0);const c=M(new T.CylinderGeometry(.062,.07,.09,14),mat(0xffffff),h,0,.035,0);M(new T.CylinderGeometry(.068,.068,.02,14),mat(0xd31f2f),h,0,.06,0)}
    h.visible=false}
  g.userData=kinds;return g}
const Q=new T.Quaternion(),DOWN=V(0,-1,0);
function seg(o,a,b){o.position.copy(a);o.quaternion.setFromUnitVectors(DOWN,b.clone().sub(a).normalize())}
function ik(a,t,l1,l2,pole){const d=t.clone().sub(a);let D=clamp(d.length(),.08,(l1+l2)*.997);d.normalize();const end=a.clone().addScaledVector(d,D);
  const x=(l1*l1-l2*l2+D*D)/(2*D),h=Math.sqrt(Math.max(0,l1*l1-x*x));const p=pole.clone().addScaledVector(d,-pole.dot(d));if(p.lengthSq()<1e-6)p.set(0,0,1);p.normalize();
  return[a.clone().addScaledVector(d,x).addScaledVector(p,h),end]}

// ---- poses ----
export const P0={hip:[0,.8,0],hr:[0,0,0],ch:[0,0,0],hd:[0,0,0],lh:[.4,.04,.08],rh:[-.4,.04,.08],le:[.5,-.3,-1],re:[-.5,-.3,-1],lf:[.13,.05,0],rf:[-.13,.05,0],lk:[.15,0,1],rk:[-.15,0,1],lt:[0,.2,0],rt:[0,-.2,0],lH:'rest',rH:'rest',lr:null,rr:null,b:[0,0,0],bo:[0,0,0],as:1};
export const pose=(o={},base=P0)=>({...base,...o});
export function mix(a,b,k){k=clamp(k);const r={};for(const i in P0){const x=a[i],y=b[i];r[i]=typeof x==='number'&&typeof y==='number'?lerp(x,y,k):Array.isArray(x)&&Array.isArray(y)?x.map((v,j)=>lerp(v,y[j],k)):k<.5?x:y}return r}
export function seq(t,ks){if(t<=ks[0][0])return ks[0][1];for(let i=1;i<ks.length;i++)if(t<ks[i][0]){let k=(t-ks[i-1][0])/(ks[i][0]-ks[i-1][0]);k=ks[i][2]==='in'?k*k:ks[i][2]==='lin'?k:ks[i][2]==='out'?1-(1-k)**2:k*k*(3-2*k);const a=ks[i-1][1],b=ks[i][1];return typeof a==='number'?lerp(a,b,k):Array.isArray(a)?a.map((v,j)=>lerp(v,b[j],k)):mix(a,b,k)}return ks.at(-1)[1]}
export const SIG={
 shh:pose({rh:[-.06,.66,.44],rH:'shh',rr:[0,0,1],re:[-1,-.8,.1],lh:[.16,.12,-.24],le:[1,0,-.5],hd:[.05,0,-.05],hr:[0,.05,0]}),
 shaka:pose({lh:[.5,.5,.24],rh:[-.5,.5,.24],lH:'shaka',rH:'shaka',lr:[0,0,2],rr:[0,0,2],le:[.6,-1,-.2],re:[-.6,-1,-.2],hd:[0,0,.08]}),
 guard:pose({rh:[-.17,.5,.42],lh:[.2,.36,.42],lH:'fist',rH:'fist',le:[1,-.7,0],re:[-1,-.7,0],lf:[.2,.05,0],rf:[-.2,.05,.05],hip:[0,.76,0],hd:[.08,0,0]}),
 fists:pose({rh:[-.5,.92,.1],lh:[.5,.92,.1],lH:'fist',rH:'fist',le:[1,-.5,.1],re:[-1,-.5,.1],hd:[-.05,0,0]}),
 hips:pose({rh:[-.29,.03,.06],lh:[.29,.03,.06],le:[1,.1,-.45],re:[-1,.1,-.45],lf:[.18,.05,0],rf:[-.18,.05,0],lH:'fist',rH:'fist'}),
 cross:pose({rh:[.2,.36,.235],lh:[-.2,.29,.27],le:[1,-.75,.1],re:[-1,-.75,.1],lf:[.18,.05,0],rf:[-.18,.05,0]}),
 thumbs:pose({rh:[-.3,.34,.36],lh:[.3,.34,.36],lH:'thumb',rH:'thumb',lr:[0,0,3],rr:[0,0,3],le:[.8,-.8,-.3],re:[-.8,-.8,-.3]}),
 punch:pose({rh:[-.27,.6,.4],rH:'fist',re:[-1,-.8,.1],lh:[.48,.12,.12],lH:'fist',ch:[.16,.18,-.08],hd:[-.1,-.1,.05],lf:[.22,.05,-.1],rf:[-.2,.05,.14],hip:[0,.75,0]}),
 frame:pose({rh:[-.27,.72,.5],lh:[.27,.6,.36],rH:'frame',lH:'frame',rr:[0,0,5],lr:[0,0,5],re:[-1,-.8,.1],le:[1,-.9,.1],hd:[-.03,0,-.04],lf:[.17,.05,0],rf:[-.17,.05,.04]}),
 stand:pose({lf:[.17,.05,0],rf:[-.17,.05,0]}),
 fisthip:pose({rh:[-.42,.76,.26],rH:'fist',re:[-1,-.8,.1],lh:[.28,.03,.06],lH:'fist',le:[1,.1,-.45],ch:[0,0,-.04]}),
 point:pose({rh:[.2,.56,.42],rH:'point',re:[-1,-.7,.3],lh:[.74,.56,.22],lH:'point',le:[.2,-1,-.2],ch:[0,.1,.16],hd:[0,-.1,-.1],hip:[-.04,.78,0]}),
};
export function runPose(ph,sp=5,o={}){const A=clamp(sp/5,.0,1.15),s=.36*A,duty=.42;const foot=(p,sx)=>{p=((p%1)+1)%1;if(p<duty){const k=p/duty;return[[sx*.09,.05,lerp(s,-s,k)],[k>.7?(k-.7)*2*A:-.25*A*(1-k*2>0?1-k*2:0),0,0]]}const k=(p-duty)/(1-duty);return[[sx*.09,.05+Math.sin(k*Math.PI)**.9*.36*A+.06*(1-k)*A,lerp(-s,s*1.05,ss(0,1,k))+Math.sin(k*Math.PI)*-.02],[lerp(.9,-.3,k)*A,0,0]]};
  const l=foot(ph,1),r=foot(ph+.5,-1),c=Math.cos(ph*2*Math.PI);
  return pose({hip:[0,.8-.05*A+.05*A*Math.abs(Math.sin((ph+.04)*2*Math.PI)),0],hr:[.1*A,-c*.14*A,0],ch:[.13*A,c*.32*A,0],hd:[-.16*A,-c*.18*A,0],
   lf:l[0],rf:r[0],lt:l[1],rt:r[1],lh:[.32,.26+.12*A-c*.08*A,.08-c*.36*A],rh:[-.32,.26+.12*A+c*.08*A,.08+c*.36*A],le:[.55,-.5,-1],re:[-.55,-.5,-1],lH:'fist',rH:'fist',...o})}
export const KICK=[[-.45,runPose(.1,4)],[-.2,pose({hip:[.02,.76,-.05],hr:[-.05,-.35,0],ch:[-.05,.5,.05],rf:[-.16,.42,-.5],rt:[1.1,0,0],lf:[.12,.05,.02],lh:[.6,.45,.25],rh:[-.45,.3,-.3],hd:[.25,-.1,0]})],[0,pose({hip:[0,.77,.02],hr:[.02,.15,0],ch:[.12,-.1,0],rf:[-.08,.14,.42],rt:[.45,0,0],lf:[.12,.05,-.05],lh:[.55,.5,-.1],rh:[-.5,.35,.1],hd:[.25,0,0]}),'in'],[.18,pose({hip:[0,.82,.05],hr:[-.15,.4,0],ch:[.15,-.6,0],rf:[.02,.78,.66],rt:[.1,0,0],lf:[.11,.09,-.08],lt:[.4,0,0],lh:[.3,.35,.4],rh:[-.55,.4,-.25],hd:[-.05,.1,0]}),'out'],[.6,pose({lh:[.45,.2,.1],rh:[-.45,.2,.1],rf:[-.13,.05,.2]})]];
export const kick=u=>seq(u,KICK);

export class Player{
 constructor(id){const p=this.p={...PLAYERS[id]};{const c=new T.Color(p.skin),h={};c.getHSL(h);c.setHSL(h.h,Math.min(1,h.s*1.22),Math.min(.7,h.l*1.2));p.skin=c.getHex()}this.id=id;this.g=new T.Group();this.g.scale.setScalar(p.h);this.body=new T.Group();this.g.add(this.body);
  const skin=this.skin=mat(p.skin,.55);const kit=once('kit'+p.kit,()=>new T.MeshStandardMaterial({map:kitTex(p.kit),roughness:.7}));
  const slv=once('sl'+p.kit,()=>mat(sleeveCol[p.kit],.7)),cf=once('cf'+p.kit,()=>mat(cuff[p.kit],.7)),shorts=once('shorts',()=>mat(0x15131a,.75)),boot=once('boot'+(id%3),()=>mat([0xe31b23,0xf4f4f4,0xf0b429][id%3],.4)),sock=once('sock'+p.kit,()=>mat(p.kit==='gk'?0x0f5a3c:p.kit==='maroon'?0x7a1833:0x1b3fd0,.8)),sole=once('sole',()=>mat(0x111111));
  const w=p.w;
  this.hips=new T.Group();this.body.add(this.hips);const pel=M(new T.SphereGeometry(.24,24,16),shorts,this.hips,0,-.03,0);pel.scale.set(1.04*w,.72,.76*w);
  this.chest=new T.Group();this.hips.add(this.chest);M(torsoGeo(w),kit,this.chest);
  M(new T.CylinderGeometry(.078,.09,.16,16),skin,this.chest,0,.69,0);const col=M(new T.TorusGeometry(.1,.018,8,24),cf,this.chest,0,.658,0);col.rotation.x=Math.PI/2;
  // head
  const h=this.head=new T.Group();h.position.set(0,.71,0);this.chest.add(h);const hh=new T.Group();hh.position.y=.27;hh.scale.set(p.young?.93:.95+.06*(w-1),p.young?.98:1.05,.98);h.add(hh);
  this.faces={};for(const e of['base','smile','shout','blink','angry'])this.faces[e]=null;
  this.faceMat=new T.MeshStandardMaterial({roughness:.55});
  M(planar(new T.SphereGeometry(HR,48,40,0,Math.PI)),this.faceMat,hh);M(new T.SphereGeometry(HR,32,32,Math.PI,Math.PI),skin,hh);
  for(const s of[-1,1]){const e=M(new T.SphereGeometry(.075,16,12),skin,hh,s*.325,-.02,-.01);e.scale.set(.5,1.05,.8);const i=M(new T.SphereGeometry(.045,12,10),mat(new T.Color(p.skin).multiplyScalar(.7)),hh,s*.345,-.02,.02);i.scale.set(.5,1,.7)}
  const n=M(new T.SphereGeometry(.043,16,12),skin,hh,0,-.055,.325);n.scale.set(1.15,.8,.8);
  if(p.hair)M(hairGeo(p.hair,p.skin),new T.MeshStandardMaterial({vertexColors:true,roughness:.48}),hh);
  if(p.goat>=.35){const b=M(new T.SphereGeometry(.07,16,12),mat(p.hair.c,.8),hh,0,-.262,.2);b.scale.set(.75+.5*p.goat,.55+.3*p.goat,.75)}
  if(p.shades){const g=new T.CylinderGeometry(.352,.345,.115,40,1,true,-1.05,2.1);const m=new T.MeshStandardMaterial({color:0x0c2a1c,roughness:.08,metalness:.75,side:2,emissive:0x04140c});const o=M(g,m,hh,0,.018,.005);
    const fr=mat(0x0a0a0a,.3);for(const y of[.075,-.04]){const t=M(new T.TorusGeometry(.35,.009,6,40,2.1),fr,hh,0,y,.005);t.rotation.set(Math.PI/2,0,Math.PI/2-1.05)}for(const s of[-1,1]){const b=M(new T.BoxGeometry(.012,.035,.3),fr,hh,s*.325,.02,.05)}}
  // limbs
  const wl=lerp(1,w,.7);this.sh=.262*lerp(1,w,.8);
  for(const s of['l','r']){const sg=s==='l'?1:-1;
    this[s+'ua']=new T.Group();M(cap(.066*wl,.056*wl,L.ua),skin,this[s+'ua']);M(tube(.1*wl,.098*wl,0,-.2),slv,this[s+'ua']);M(new T.CylinderGeometry(.0995*wl,.101*wl,.03,18),cf,this[s+'ua'],0,-.187,0);
    this[s+'fa']=new T.Group();M(cap(.056*wl,.044*wl,L.fa),skin,this[s+'fa']);
    if(p.watch&&s==='l'||p.bead&&s==='l'){const t=M(new T.TorusGeometry(.052,.013,8,20),mat(p.bead?0x0a0a0a:0x9a7a50,.3,{metalness:p.bead?0:.7}),this[s+'fa'],0,-.225,0);t.rotation.x=Math.PI/2;if(p.watch){const d=M(new T.CylinderGeometry(.03,.03,.02,16),mat(0xdddddd,.2,{metalness:.6}),this[s+'fa'],.055,-.225,0);d.rotation.z=Math.PI/2}}
    this[s+'hd']=mkHand(skin,sg,p.kit==='gk');
    this[s+'th']=new T.Group();M(cap(.1*wl,.074*wl,L.th),skin,this[s+'th']);const long=p.kit==='blueX';M(tube(.128*wl,(long?.09:.135)*wl,.0,long?-.39:-.25),shorts,this[s+'th']);
    this[s+'sn']=new T.Group();M(cap(.073*wl,.05*wl,L.sh),long?shorts:skin,this[s+'sn']);if(!long){M(tube(.076*wl,.056*wl,-.1,-.36),sock,this[s+'sn'])}else M(tube(.09,.075,0,-.37),shorts,this[s+'sn']);
    const f=this[s+'ft']=new T.Group();const b=M(new T.SphereGeometry(.078,18,14),boot,f,0,.015,.06);b.scale.set(.92,.78,1.75);M(new T.SphereGeometry(.07,14,12),boot,f,0,.03,-.01);const so=M(new T.SphereGeometry(.08,18,10),sole,f,0,-.028,.06);so.scale.set(.92,.3,1.75);
    for(const k of['ua','fa','hd','th','sn','ft'])this.body.add(this[s+k])}
  this.ex=null;this.express('base')}
 express(e){if(e===this.ex)return;this.ex=e;if(!this.faces[e])this.faces[e]=face(this.p,e==='base'&&this.p.smile?'smile':e);this.faceMat.map=this.faces[e];this.faceMat.needsUpdate=true}
 set(x,y,z,yaw,q,ex='base'){this.g.visible=true;this.g.position.set(x,y,z);this.g.rotation.set(0,yaw,0);const pv=.85;
  this.body.position.set(q.bo[0],pv+q.bo[1],q.bo[2]);this.body.rotation.set(...q.b);const bp=a=>V(a[0],a[1]-pv,a[2]);
  this.hips.position.copy(bp(q.hip));this.hips.rotation.set(...q.hr);this.chest.rotation.set(...q.ch);this.head.rotation.set(...q.hd);this.hips.updateMatrix();this.chest.updateMatrix();
  const mc=this.hips.matrix.clone().multiply(this.chest.matrix),rc=new T.Quaternion().setFromRotationMatrix(mc);
  for(const s of['l','r']){const sg=s==='l'?1:-1;
    const a=V(sg*this.sh,.545,0).applyMatrix4(mc),t=V(...q[s+'h']).applyMatrix4(mc),pole=V(...q[s+'e']).applyQuaternion(rc);const[e,w]=ik(a,t,L.ua*q.as,L.fa*q.as,pole);this[s+'ua'].scale.y=this[s+'fa'].scale.y=q.as;
    seg(this[s+'ua'],a,e);seg(this[s+'fa'],e,w);const h=this[s+'hd'];h.position.copy(w);h.quaternion.copy(this[s+'fa'].quaternion);
    // twist hand so thumb points roughly forward/up
    const r=q[s+'r'];if(r){const m=r[2];let fd,td;// finger dir, thumb dir in chest space
      if(m===1){fd=V(sg*-.05,1,.12);td=V(-sg,0,.25)}else if(m===2){fd=V(-sg*.92,.05,.3);td=V(0,1,-.05)}else if(m===3){fd=V(-sg*.35,0,.9);td=V(0,1,0)}else if(m===4){fd=V(0,1,.25);td=V(-sg*.4,0,-1)}else{fd=V(0,1,0);td=V(-sg,0,0)}
      fd.applyQuaternion(rc).normalize();td.applyQuaternion(rc);td.addScaledVector(fd,-td.dot(fd)).normalize();const y=fd.clone().negate(),z=td,x=y.clone().cross(z);h.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(x,y,z))}
    for(const k of HANDS)h.userData[k].visible=k===q[s+'H'];
    const ha=V(sg*.115,-.02,0).applyMatrix4(this.hips.matrix);const[k,f]=ik(ha,bp(q[s+'f']).add(V(0,.03,0)),L.th,L.sh,V(...q[s+'k']));seg(this[s+'th'],ha,k);seg(this[s+'sn'],k,f);
    this[s+'ft'].position.copy(f).add(V(0,-.03,0));this[s+'ft'].rotation.set(...q[s+'t'])}
  return this}
 foot(s='r'){this.g.updateMatrixWorld(true);return this[s+'ft'].localToWorld(V(0,.02,.1))}
}
