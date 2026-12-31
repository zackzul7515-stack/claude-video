import * as T from 'three';
import {Player,PLAYERS,V,clamp,lerp,ss,pose,mix,seq,SIG,runPose,kick,P0,canvas,rng} from './chars.js';
import {World,GZ,GW,GH} from './world.js';
const Qs=new URLSearchParams(location.search),SC=+(Qs.get('s')||1),W=1080*SC,H=1920*SC;
await document.fonts.load('40px Anton');
const load=s=>new Promise(r=>{const i=new Image();i.onload=()=>r(i);i.src=s});
const logo=await load('assets/logo.png');const posters=await Promise.all([...Array(14)].map((_,i)=>load(`assets/p${i+1}.jpg`)));
const R=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true});R.setSize(W,H);R.shadowMap.enabled=true;R.shadowMap.type=T.PCFShadowMap;R.toneMapping=T.ACESFilmicToneMapping;R.toneMappingExposure=1.12;
const S=new T.Scene(),fill=new T.DirectionalLight(0xffe6d0,1.0),C=new T.PerspectiveCamera(42,W/H,.1,260),w=new World(S);S.add(fill,fill.target);w.cam=C;
const P={};for(const i in PLAYERS){P[i]=new Player(+i);S.add(P[i].g)}
const out=document.createElement('canvas');out.width=W;out.height=H;document.body.append(out);const g=out.getContext('2d');
const PI=Math.PI,B=.6;
// ---------- helpers ----------
const cam=(p,l,f=42,roll=0)=>{C.position.set(...p);C.fov=f;C.up.set(Math.sin(roll),Math.cos(roll),0);C.lookAt(...l);C.updateProjectionMatrix()};
const L3=(a,b,k)=>a.map((v,i)=>lerp(v,b[i],k));
const eo=x=>1-(1-clamp(x))**3,back=x=>{x=clamp(x);const c=1.9;return 1+(c+1)*(x-1)**3+c*(x-1)**2};
// run along a path; phase follows distance covered so feet do not skate
function run(id,path,t,o={}){const e=.02,at=u=>path(u);let d=0,p=at(0);const n=Math.max(1,Math.ceil(Math.max(0,t)/.04));for(let i=1;i<=n;i++){const q=at(t*i/n);d+=Math.hypot(q[0]-p[0],q[1]-p[1]);p=q}
 const a=at(t-e),b=at(t+e),v=Math.hypot(b[0]-a[0],b[1]-a[1])/(2*e);const c=at(t);const yaw=o.yaw??(v>.25?Math.atan2(b[0]-a[0],b[1]-a[1]):o.idle??0);
 const amp=clamp(v/4.6,0,1.15);let q=runPose((o.ph||0)+d/(2*.36*Math.max(.55,amp)/.42),amp*5);if(o.mod)q=o.mod(q);P[id].set(c[0],0,c[1],yaw,q,o.ex||'base');return{p:c,v,yaw}}
const arc=(a,b,h,k)=>V(lerp(a.x,b.x,k),lerp(a.y,b.y,k)+4*h*k*(1-k),lerp(a.z,b.z,k));
const idle=(q,t,ph=0)=>mix(q,{...q,hip:[q.hip[0],q.hip[1]-.025,q.hip[2]],ch:[q.ch[0]+.03,q.ch[1],q.ch[2]]},.5+.5*Math.sin(t*4+ph));
const bounce=(q,k)=>({...q,hip:[q.hip[0],q.hip[1]-.06*k,q.hip[2]]});
// slashes across a cut, in poster red / white
function slash(k){if(k<=0||k>=1)return;g.save();g.translate(W/2,H/2);g.rotate(-.62);const D=2300*SC;const x=lerp(-D*1.35,D*1.35,k);const cols=[['#0b090c',0,1500],['#e0121c',-120,1180],['#fff',-520,150],['#0b090c',430,120],['#ff2a30',760,60]];for(const[c,o,wd]of cols){g.fillStyle=c;g.beginPath();const r=rng(o+9);const X=x+o*SC-wd*SC/2;g.moveTo(X,-D);for(let y=-D;y<D;y+=60*SC)g.lineTo(X+(r()-.5)*46*SC,y);for(let y=D;y>-D;y-=60*SC)g.lineTo(X+wd*SC+(r()-.5)*46*SC,y);g.fill()}g.restore()}
function big(txt,y,size,k,o={}){if(k<=0)return;g.save();g.translate(W/2,y*SC);g.transform(1,-.07,-.12,1,0,0);const s=lerp(2.4,1,eo(k))*(o.s||1);g.scale(s,s);g.globalAlpha=clamp(k*3)*(o.a??1);let f=size*SC;g.font=f+'px Anton';const m=g.measureText(txt).width;if(m>930*SC){f*=930*SC/m;g.font=f+'px Anton'}g.textAlign='center';g.textBaseline='middle';g.lineJoin='round';g.lineWidth=f*.2;g.strokeStyle='#0b090c';g.strokeText(txt,0,f*.05);g.lineWidth=f*.09;g.strokeStyle=o.c||'#e0121c';g.strokeText(txt,0,0);const G=g.createLinearGradient(0,-f*.5,0,f*.5);G.addColorStop(0,'#fff');G.addColorStop(.55,'#fff');G.addColorStop(.56,'#ffd98a');G.addColorStop(1,'#f0a020');g.fillStyle=G;g.fillText(txt,0,0);g.restore()}
function drawLogo(cx,cy,wd,a=1){const h=wd*logo.height/logo.width;g.globalAlpha=a;g.drawImage(logo,(cx-wd/2)*SC,(cy-h/2)*SC,wd*SC,h*SC);g.globalAlpha=1}
const flash=a=>{if(a>0){g.fillStyle=`rgba(255,240,230,${a})`;g.fillRect(0,0,W,H)}};
const SID={shh:1};const sig=id=>SIG[PLAYERS[id].sig];
let ex=.5;// crowd excitement
// ---------- shots ----------
const shots=[];let acc=0;const shot=(beats,f)=>{shots.push({a:acc*B,d:beats*B,f});acc+=beats};
const ui=[];const later=f=>ui.push(f);

// 1 logo
shot(5,(t,d)=>{const k=ss(0,d,t);cam(L3([13,15,30],[4,5,20],k),L3([0,3,-12],[0,3.5,-14],k),52);w.focus=V(0,0,8);w.setBall(V(0,.19,0));ex=.5;
 later(()=>{const a=eo((t-.45)/.35),s=lerp(2.6,1,a);const hit=t-.8;const sh=hit>0?Math.exp(-hit*7)*22*Math.sin(hit*60):0;const G=g.createRadialGradient(W/2,H*.4,0,W/2,H*.4,H*.5);G.addColorStop(0,`rgba(0,0,0,${.45*a})`);G.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=G;g.fillRect(0,0,W,H);if(t>.45)drawLogo(540+sh,770+sh*.6,960*s*(1+.02*Math.max(0,hit)),clamp((t-.45)*8));flash(hit>0?.75*Math.exp(-hit*8):0);slash((t-d+.2)/.4)})});
// 2 roster: poster next to its cartoon
const RO=[1,11,8,2,10,7,4,5,13,14,6,12,9,3];
shot(14,(t,d)=>{const i=Math.min(13,Math.floor(t/B)),u=t-i*B,id=RO[i];const a=eo(u/.16);
 cam([0,1.5,17.6-u*.45],[0,1.62,10],37);w.focus=V(0,0,11);w.shadowSpan=5;
 const land=u<.14?0:Math.exp(-(u-.14)*9)*Math.cos((u-.14)*26);const q=mix(pose({hip:[0,.82,0],lh:[.6,.7,0],rh:[-.6,.7,0],lf:[.2,.2,-.1],rf:[-.2,.25,-.2]}),sig(id),(u-.03)/.15);
 P[id].set(.42,(1-eo(u/.14))*.9,12.5,-.16,bounce(q,land),u>.44&&id%3===0?'blink':'base');ex=.6;w.ball.visible=true;w.setBall(V(-.62,.19,13),t*3,V(1,0,.3));
 later(()=>{const s=lerp(.6,1,back(u/.2));g.save();g.translate(330*SC,560*SC);g.rotate(lerp(-.3,-.055,a));g.scale(s,s);const pw=560*SC,ph=747*SC;g.shadowColor='rgba(255,30,30,.9)';g.shadowBlur=50*SC;g.fillStyle='#fff';g.fillRect(-pw/2-9*SC,-ph/2-9*SC,pw+18*SC,ph+18*SC);g.shadowBlur=0;g.drawImage(posters[id-1],-pw/2,-ph/2,pw,ph);g.restore();
  g.fillStyle=`rgba(255,255,255,${.35*Math.exp(-u*14)})`;g.fillRect(0,0,W,H);slash((t-d+.2)/.4);if(t<.2)slash((t+.2)/.4)});return'overPlayer'});
// 3 run out
shot(4,(t,d)=>{const V7=[[1,0,0],[11,-1.3,1.1],[8,1.4,1],[14,-2.6,2.3],[7,2.7,2.2],[2,-.3,2.5],[4,-3.8,3.6],[13,3.9,3.5],[6,1.4,3.7],[12,-1.7,3.9],[3,0,5],[5,-3,5.6],[10,3,5.6],[9,1.5,6.3]];
 for(const[id,x,z]of V7)run(id,u=>[x,-3-z+u*4.7],t,{ph:id*.37,ex:id%2?'smile':'shout'});const cz=-3+t*4.7;cam([Math.sin(t*.8)*1.2,1.05,cz+5.1],[0,1.75,cz-1.5],50);w.focus=V(0,0,cz-2);w.shadowSpan=8;w.setBall(V(.75,.19,cz+.75),t*4.7/.19);ex=.85;w.keySide=1;later(()=>{slash((t+.2)/.4);slash((t-d+.2)/.4)})});
// 4 kick-off
shot(4,(t,d)=>{const tk=.75,p0=V(0,.19,0);w.focus=V(0,0,-.5);const id=14;const r=u=>[-.12+.0,1.9-Math.min(u,tk)*1.95];
 if(t<tk-.45)run(id,r,t,{ex:'base'});else{const z=1.9-tk*1.95+.0;const c=r(t);P[id].set(.1,0,lerp(c[1],.45,ss(tk-.45,tk,t)),PI,kick(t-tk),'shout')}
 const tgt=V(3.6,.19,-5.5);w.setBall(t<tk?p0:arc(p0,tgt,.5,eo((t-tk)/1.5)*.98),Math.max(0,t-tk)*22,V(-1,0,-.4));
 run(11,u=>[3.4+.2*u,-3.2-u*1.0],t,{ph:.3});P[2].set(-3.4,0,.8,2.4,idle(pose({hip:[0,.76,0],lh:[.5,.3,.2],rh:[-.5,.3,.2]}),t*2),'smile');P[8].set(-2.6,0,-3,2.2,idle(sig(8),t*2),'shout');
 for(const[id,x,z]of[[10,-1.2,-7],[5,2,-9],[9,-3,-11]])P[id].set(x,0,z,0,idle(pose({hip:[0,.7,0],ch:[.25,0,0],lf:[.25,.05,0],rf:[-.25,.05,0],lh:[.5,.25,.3],rh:[-.5,.25,.3]}),t*2,id),'angry');
 const k=ss(0,d,t);cam(L3([1.5,.6,4.6],[1.7,1.9,5.8],k),L3([.45,1.15,-.6],[1.25,.9,-3],k),50);ex=.7;later(()=>{slash((t+.2)/.4);big('SEPAK MULA!',470,170,t<1.35?(t-.12)/.2:0,{a:1-ss(1.2,1.35,t)})})});
// 5 dribble by the youngest, past two markers
shot(5,(t,d)=>{const path=u=>[1.6*Math.sin(u*2.35+.2),2-u*4.3];const r=run(11,path,t,{ph:.1,ex:'smile'});const f=path(t+.13);const tch=Math.abs(Math.sin(t*2.35*2.2));w.setBall(V(f[0]+Math.sin(r.yaw)*(.25+.28*tch),.19,f[1]+Math.cos(r.yaw)*(.25+.28*tch)),-t*4.3/.19,V(1,0,0));
 const mark=(id,x0,z0,tp,dir)=>{const u=t-tp;const lunge=pose({hip:[0,.55,0],hr:[.1,0,0],ch:[.25,0,-dir*.2],lf:[dir>0?.75:.2,.05,.25],rf:[dir>0?-.2:-.75,.05,.25],lh:[.65,.6,.1],rh:[-.65,.6,.1]});const wait=pose({hip:[0,.7,0],ch:[.25,0,0],lf:[.27,.05,0],rf:[-.27,.05,0],lh:[.55,.3,.3],rh:[-.55,.3,.3]});const spin=pose({hip:[0,.68,0],ch:[-.1,.6,0],hd:[0,.7,0],lh:[.6,.8,0],rh:[-.6,.8,0],lf:[.3,.05,.1],rf:[-.25,.05,-.1]});
  P[id].set(x0+dir*.9*ss(-.35,.1,u),0,z0+.25*Math.sin(clamp(u*2+1)),u>.25?dir*1.4*ss(.25,.7,u):0,seq(u,[[-.45,wait],[-.05,lunge],[.3,lunge],[.75,spin]]),u>.2?'shout':'angry')};
 mark(5,.35,-1.6,.78,-1);mark(9,-.6,-7.3,2.1,1);
 const c=path(t);w.keySide=-1;cam([c[0]*.35-1.9+t*1.1,1.0+t*.1,c[1]-4.7],[c[0]*.75,1.12,c[1]+.6],48);w.focus=V(0,0,c[1]);w.shadowSpan=8;ex=.75;w.rimS=1;later(()=>{big('GELECEK!',430,150,t>.75?(t-.75)/.2:0,{a:1-ss(1.75,1.95,t)})})});
// 6 one-touch passing triangle
shot(4,(t,d)=>{const ps=[[6,-1.5,.6],[7,1.6,-2.4],[13,-1.5,-5.4],[2,1.6,-8.4]],dt=.52,t0=.28;const ptn=i=>V(ps[i][1],.19,ps[i][2]);
 ps.forEach(([id,x,z],i)=>{const n=ps[i+1]||[0,-1,-14],pv=ps[i-1];const u=t-t0-i*dt;const yaw=Math.atan2(n[1]-x,n[2]-z);const fx=x-Math.sin(yaw)*.42+Math.cos(yaw)*-.08,fz=z-Math.cos(yaw)*.42;const q=u<-.45?idle(pose({hip:[0,.74,0],lf:[.2,.05,0],rf:[-.2,.05,0],lh:[.5,.3,.2],rh:[-.5,.3,.2]}),t*2.5,i):kick(u);P[id].set(fx,0,fz,yaw,u>.55?mix(q,sig(id),(u-.55)/.25):q,u>.1?'smile':'base')});
 let p,u=t-t0;const seg=Math.floor(u/dt);const f=u<0?[V(2,.19,4),ptn(0),u/.28+1]:[ptn(Math.min(3,seg)),seg<3?ptn(seg+1):V(-1,.19,-14),u/dt-Math.min(3,seg)];p=arc(f[0],f[1],u<0?0:.28,clamp(f[2]));w.setBall(p,t*24,V(1,0,.3));
 // marker chasing in vain
 const ch=u=>[.75*Math.sin(u*6-.9),.9-u*4.1];run(10,ch,t,{ex:'shout',ph:.2});
 const k=t/d;cam([lerp(.9,.3,k),lerp(3.1,2.9,k),lerp(5.6,-2.2,k)],[0,.9,lerp(-1.2,-8.6,k)],52);w.focus=V(0,0,lerp(-1,-8,k));w.shadowSpan=10;w.setTrail(q=>{if(q<t0)return null;const v=q-t0,s=Math.min(3,Math.floor(v/dt));return arc(ptn(s),s<3?ptn(s+1):V(-1,.19,-14),.28,clamp(v/dt-s))},t,.012);ex=.8});
// 7a long ball by the veteran
shot(2,(t,d)=>{const tk=.5,p0=V(0,.19,-6);const path=u=>[.12,-3.6-Math.min(u,tk)*4];if(t<.1)run(12,path,t);else P[12].set(.12,0,lerp(-4,-5.52,ss(0,tk,t)),PI,kick(t-tk),t>tk?'smile':'base');const fl=u=>u<tk?null:arc(p0,V(-1,2.2,-19),4.2,(u-tk)/1.35);w.setBall(fl(t)||p0,Math.max(0,t-tk)*-16);w.setTrail(fl,t);w.burst(p0,t-tk,2.6);
 const k=ss(0,d,t);cam(L3([-1.9,.35,-7.9],[-2.1,.5,-8.1],k),[0,.95+k*.55,-5.6],50);w.focus=V(0,0,-5.5);w.shadowSpan=5;w.keySide=-1;ex=.8});
let glove;
// 7b volley and save, slowed at the glove
const warp=seqWarp([[0,0],[.42,.42],[.7,.70],[1.5,.93],[1.8,1.25],[2.4,1.8]]);
function seqWarp(k){return t=>{for(let i=1;i<k.length;i++)if(t<k[i][0]||i===k.length-1){return lerp(k[i-1][1],k[i][1],(t-k[i-1][0])/(k[i][0]-k[i-1][0]))}}}
const diveQ=(u,dir)=>{// u: 0 crouch -> 1 full stretch
 const cr=pose({hip:[0,.62,0],ch:[.35,0,0],lf:[.3,.05,0],rf:[-.3,.05,0],lh:[.45,.3,.4],rh:[-.45,.3,.4],lH:'open',rH:'open',hd:[-.25,0,0]});
 const st=pose({hip:[0,.85,0],ch:[-.05,0,-dir*.1],lh:[.13+dir*.05,1.34,.2],rh:[-.13+dir*.05,1.34,.2],le:[1,0,0],re:[-1,0,0],as:1.4,lH:'open',rH:'open',lf:[.16,.12,dir>0?-.1:-.35],rf:[-.16,.12,dir>0?-.35:-.1],lt:[.9,0,0],rt:[.9,0,0],hd:[-.1,0,-dir*.15]});return mix(cr,st,ss(0,.75,u))};
function keeper(u,dir,z=-25.1,reach=1.85,ht=.75,ex='shout'){const k=clamp(u);const e=eo(k);const fall=clamp((u-1)/.55);const q=diveQ(k,dir);const x=dir*reach*e;P[3].set(x,0,z,0,{...q,b:[0,0,-dir*1.32*ss(.05,.8,k)],bo:[0,ht*Math.sin(Math.min(1,k)*PI/2)*(1-fall*fall)-.62*fall*fall-.0,0]},ex);return x}
shot(3,(t0,d)=>{const t=warp(t0),tk=.42,p0=V(-.9,.95,-17),th=.93;if(!glove){keeper(1,1,-25.3,1.3,.72);P[3].g.updateMatrixWorld(true);glove=P[3].lhd.localToWorld(V(0,-.1,0)).add(P[3].rhd.localToWorld(V(0,-.1,0))).multiplyScalar(.5).add(V(.12,.06,.16))}const hit=glove;w.keySide=1;
 const u=t-tk;const vol=pose({hip:[0,.8,0],hr:[-.35,.3,.25],ch:[0,-.4,-.2],rf:[-.05,.92,.6],rt:[.3,0,0],lf:[.1,.05,-.05],lh:[.6,.6,0],rh:[-.55,.55,-.2],rH:'fist',lH:'fist'});const win=pose({hip:[0,.78,0],hr:[0,-.5,.1],ch:[0,.5,0],rf:[-.35,.6,-.42],rt:[1,0,0],lf:[.1,.05,0],lh:[.6,.6,.2],rh:[-.5,.5,-.3]});
 P[8].set(-.85,0,-16.3,PI-.25,seq(u,[[-.4,runPose(.2,4)],[-.16,win],[0,vol,'in'],[.4,kick(.5)]]),'shout');
 const fl=q=>q<tk?arc(V(3,6,-9),p0,.6,clamp(q/tk)):q<th?arc(p0,hit,.25,(q-tk)/(th-tk)):arc(hit,V(2.3,1.2,-19.5),1.8,(q-th)/.95);
 w.setBall(fl(t),t*30,V(1,.3,0));w.setTrail(q=>q>tk&&q<th?fl(q):null,t,.012);keeper((t-.5)/(th-.5),1,-25.3,1.3,.72);w.burst(hit,t-th,3);
 const k=ss(.5,1.5,t0);cam(L3([-1.9,1.5,-12.6],[-.6,1.2,-18.6],k),L3([.1,1.35,-20],[1.6,1.35,-25.3],k),lerp(50,46,k),.05*k);w.focus=V(.5,0,-21+k*-2);w.shadowSpan=8;ex=t>th?1:.7;later(()=>{big('TANGKAPAN HEBAT!',420,150,t>th?(t0-1.5)/.2:0,{a:1});slash((t0-d+.2)/.4)})});
// 8 bicycle kick
const bw=seqWarp([[0,0],[.75,.62],[2.15,.98],[2.5,1.3],[3,1.8]]);const BZ=-17.2,tc=.9;
const bic=t=>{const up=ss(.42,.9,t),dn=ss(1.02,1.5,t);const cr=pose({hip:[0,.62,-.02],ch:[.3,0,0],lh:[.45,.1,-.35],rh:[-.45,.1,-.35],lf:[.16,.05,.05],rf:[-.16,.05,-.05],hd:[-.5,0,0]});const tuck=pose({hip:[0,.85,0],ch:[.1,0,0],lf:[.14,.72,.5],rf:[-.12,.3,.28],lh:[.7,.45,-.1],rh:[-.7,.45,-.1],hd:[.1,0,0]});const str=pose({hip:[0,.85,0],ch:[.3,0,0],lf:[.16,.28,.32],rf:[-.1,1.12,.7],rt:[-.5,0,0],lh:[.75,.35,-.15],rh:[-.75,.4,-.15],hd:[.35,0,0],lH:'open',rH:'open'});const land=pose({hip:[0,.85,0],ch:[.35,0,0],lf:[.18,.7,.6],rf:[-.18,.9,.62],lh:[.65,.3,-.3],rh:[-.65,.3,-.3],hd:[.4,0,0]});
 return{q:{...seq(t,[[.1,pose()],[.38,cr],[.68,tuck],[tc,str,'in'],[1.0,str],[1.4,land]]),b:[-1.62*ss(.42,.86,t)+.12*dn,0,0]},y:1.25*Math.sin(clamp((t-.4)/1.05)*PI)**.8-(dn*.62)}};
const bset=t=>{const b=bic(t);P[1].set(0,b.y,BZ,0,b.q,t>1?'shout':'base')};
let contact;const goalHit=V(-2.35,2.05,-27.05);
shot(5,(t0,d)=>{const t=bw(t0);if(!contact){bset(tc);contact=P[1].foot('r').add(V(0,.12,-.05))}bset(t);
 const fl=q=>q<tc?arc(V(3.4,1.6,-21),contact,1.9,clamp(q/tc)):arc(contact,goalHit,.35,clamp((q-tc)/.62));w.setBall(fl(t),t*14,V(1,0,.4));w.setTrail(q=>q>tc?fl(q):null,t,.013);w.burst(contact,t-tc,4);
 P[10].set(1.9,0,BZ-1.6,-.9,pose({hip:[0,.7,0],lh:[.6,.7,.1],rh:[-.6,.7,.1],hd:[-.4,0,0]}),'shout');P[4].set(-2.3,0,BZ+1.4,2.5,pose({hd:[-.35,0,0],lh:[.45,.5,.3],rh:[-.45,.5,.3]}),'shout');keeper((t-1.05)/.5,-1,-25.3,1.3,.45,'shout');
 const k=ss(.2,2.3,t0);const a=lerp(1.15,.38,k);const R0=lerp(5.2,4.7,k);cam([Math.sin(a)*R0,lerp(.7,1.0,k),BZ+Math.cos(a)*R0],[0,lerp(1.2,1.75,k),BZ-.35],50,-.06*k);w.focus=V(0,0,BZ-1);w.shadowSpan=8;ex=t>tc?1:.6;later(()=>{if(t<.3)slash((t0+.2)/.4);const u=t0-1.84;flash(u>0?.0:0)})});
// 9 net + GOL
shot(4,(t,d)=>{const th=.22;const fl=q=>arc(V(0,2.6,-19.5),goalHit,.2,clamp(q/th));const dr=t-th;let p=fl(t);if(dr>0){const y=Math.max(.19,goalHit.y-4.2*dr*dr);p=V(goalHit.x+.1*dr,y,goalHit.z-.45*Math.sin(Math.min(1,dr*5)*PI*.5)*Math.exp(-dr*2.6)+dr*.1)}w.setBall(p,t*14);w.setTrail(q=>q>0&&q<th+.02?fl(q):null,t,.012);if(dr>0)w.bulge(goalHit.x,2.05,1.0*Math.exp(-dr*2.4)*Math.cos(dr*7)+.0,t);
 keeper(.65+t/.5,-1,-25.2,1.35,.45);for(const[id,x,z]of[[1,.4,-18],[4,-2.2,-16.5],[8,2.2,-17],[11,-.8,-14.5]]){const j=Math.abs(Math.sin((t*1.6+id*.13)*PI));P[id].set(x,dr>0?j*.55:0,z,PI*0+(-x*.1)+PI,pose({lh:[.42,1.02,.1],rh:[-.42,1.02,.1],lH:'fist',rH:'fist',lf:[.16,.05+j*.12,-.1*j],rf:[-.16,.05+j*.2,-.25*j],lt:[j*.6,0,0],rt:[j*.6,0,0]}),'shout')}
 for(let i=4;i<=11;i+=99);const k=ss(0,d,t);const sh=dr>0?Math.exp(-dr*6)*.09:0;cam([-1.9+k*.5+sh*Math.sin(t*70),1.35+sh*Math.cos(t*60),-30.15-k*.25],[-1.45+k*.35,1.75,-24],64);C.near=.1;w.focus=V(0,0,-22);w.shadowSpan=9;w.keySide=-1;ex=1;w.confetti(0,-21,t-.5,8);
 later(()=>{flash(dr>0?.55*Math.exp(-dr*9):0);if(dr>.18){const pl=1+.035*Math.sin(t*2*PI/.3);big('GOOOL!',480,330,(dr-.18)/.2,{s:pl})}slash((t-d+.2)/.4)})});
// 10 knee slide + shh
shot(5,(t,d)=>{const st=.62;const z=t<st?-10+t*5.4:-10+st*5.4+3.4*(1-Math.exp(-(t-st)*2.6))/1.35;const kn=pose({hip:[0,.4,0],hr:[-.12,0,0],ch:[-.08,0,0],lf:[.24,.08,-.33],rf:[-.24,.08,-.33],lt:[1.4,0,0],rt:[1.4,0,0],lk:[.25,-.5,1],rk:[-.25,-.5,1],lh:[.62,.75,.05],rh:[-.62,.75,.05],lH:'open',rH:'open'});const shh={...kn,rh:SIG.shh.rh,rH:'shh',rr:[0,0,1],re:SIG.shh.re,lh:[.45,.05,-.1],lH:'fist',hr:[0,0,0],ch:[.05,0,0]};
 if(t<st)run(1,u=>[0,-10+u*5.4],t,{ex:'shout',mod:q=>({...q,lh:[.75,.62,0],rh:[-.75,.62,0],lH:'open',rH:'open'})});else P[1].set(0,0,z,0,seq(t,[[st,runPose(.1,5)],[st+.2,kn],[1.55,kn],[1.8,shh]]),t<1.6?'shout':t>2.35&&t<2.47?'blink':'base');
 for(const[id,x,o]of[[11,-1.5,2.2],[8,1.6,2.4],[4,-2.7,3.4],[14,2.8,3.3],[7,-.5,3.8],[2,1.0,4.3]]){const stop=1.35+o*.05;const pz=u=>-10-o+Math.min(u,stop)*4.6;if(t<stop)run(id,u=>[x,pz(u)],t,{ph:id*.3,ex:'shout',mod:q=>({...q,lh:[.45,.95,.1],rh:[-.45,.95,.1]})});else{const j=Math.abs(Math.sin((t/B+id*.5)*PI));P[id].set(x,j*.22,pz(t),-x*.08,sig(id),'smile')}}
 const k=ss(0,1.5,t);cam([lerp(1.1,.25,k),lerp(1.0,.95,k),lerp(-2.4,-.55,k)],[0,lerp(1.2,1.12,k),lerp(-9,-6,k)],lerp(50,46,k));w.focus=V(0,0,-6);w.shadowSpan=8;w.keySide=1;w.ball.visible=false;w.confetti(0,-5,t+1.5,7);ex=1;later(()=>{slash((t+.2)/.4)})});
// 11 dikir barat: seated rows clapping in unison
const ROWS=[[11,2,8,12],[5,14,4,10],[6,13,7,9]];
const sit={hip:[0,.25,0],lf:[-.2,.07,.36],rf:[.2,.07,.3],lk:[1,.35,.35],rk:[-1,.35,.35],lt:[0,-1.2,0],rt:[0,1.2,0],lk:[1,.35,.35]};
const DK=(b,m=1)=>{const c=pose({...sit,lh:[.045,.42,.42],rh:[-.045,.42,.42],lH:'rest',rH:'rest',lr:[0,0,5],rr:[0,0,5],le:[1,-.6,0],re:[-1,-.6,0]});const o={...c,lh:[.3,.46,.4],rh:[-.3,.46,.4]};const rt=pose({...sit,ch:[.05,-.35,.22],hd:[0,-.1,-.12],lh:[.0,.62,.42],rh:[-.5,.78,.2],lH:'open',rH:'open',lr:[0,0,5],rr:[0,0,5],le:[1,-.6,0],re:[-1,-.6,0]});const lt=pose({...sit,ch:[.05,.35,-.22],hd:[0,.1,.12],rh:[.0,.62,.42],lh:[.5,.78,.2],lH:'open',rH:'open',lr:[0,0,5],rr:[0,0,5],le:[1,-.6,0],re:[-1,-.6,0]});const up=pose({...sit,ch:[-.1,0,0],lh:[.32,.98,.12],rh:[-.32,.98,.12],lH:'open',rH:'open',lr:[0,0,5],rr:[0,0,5]});const dn=pose({...sit,ch:[.42,0,0],hd:[-.3,0,0],lh:[.2,.22,.45],rh:[-.2,.22,.45]});
 const ks=[c,rt,c,lt,c,up,c,dn];const s=((b%8)+8)%8,i=Math.floor(s),f=s-i;const A=ks[i],N=ks[(i+1)%8];return f<.12&&A===c?mix(c,o,f/.12*.25):mix(A,N,ss(.3,.98,f))};
shot(10,(t,d)=>{const b=t/B;const sw=Math.sin(b*PI/2)*.07;const put=(id,x,z,y,o)=>{const q=DK(b+o);P[id].set(x,y,z,-x*.05,{...q,hr:[0,0,sw]},(Math.floor(b*2)%2?'shout':'smile'))};ROWS.forEach((R,n)=>R.forEach((id,i)=>put(id,(i-1.5)*.97,-1.1-n*1.2,n*.5,0)));
 // lead singers (juara) standing, keeper at the side
 const m=Math.sin(b*PI/2);P[1].set(-.55,1,-4.55,.05,pose({hip:[m*.05,.8-.03*Math.abs(Math.sin(b*PI)),0],ch:[0,0,m*.08],rh:[-.12,.62,.42],rH:'fist',re:[-1,-.6,.1],lh:[.5+.1*m,.7+.15*m,.25],lH:'open',le:[.6,-1,0]}),Math.floor(b*4)%3?'shout':'smile');P[3].set(.55,1,-4.55,-.05,pose({hip:[m*.05,.8-.03*Math.abs(Math.sin(b*PI)),0],ch:[0,0,m*.08],lh:[.42,.98,.1],rh:[-.42,.98,.1],lH:'open',rH:'open'}),'smile');
 w.stage.visible=true;const k=ss(0,d,t);const a=lerp(-.42,.32,k);cam([Math.sin(a)*7,lerp(1.5,2.9,k),-1.9+Math.cos(a)*7],[0,1.4,-2.3],56);w.focus=V(0,0,-2);w.shadowSpan=6;ex=.9;w.ball.visible=true;w.setBall(V(-1.1,.19,.2),.7);later(()=>{slash((t+.2)/.4)})});
// 12 team photo + logo
shot(8,(t,d)=>{w.stage.visible=true;const fr=[11,1,14,2],bk=[7,12,8,4,13,5,6,3,10,9];fr.forEach((id,i)=>{const s=sig(id);const q={...s,hip:[0,.5,0],lf:[.17,.05,.24],rf:[-.17,.05,-.2],rt:[1.0,0,0],lk:[.2,0,1],rk:[-.2,-.3,1],ch:[0,0,0]};P[id].set((i-1.5)*.9,0,-1.2,-(i-2.5)*.05,idle(q,t,i),t>1.05&&t<1.17&&i%2?'blink':'smile')});bk.forEach((id,i)=>{const j=ss(0,.3,t)*Math.abs(Math.sin(t/B*PI))*.0;const c=i%5-2,n=i<5?1:2;P[id].set(c*.82,n*.5,-1.15-n*1.15,-c*.05,idle(sig(id),t,i),id===3?'base':'smile')});
 w.setBall(V(0,.19,-.75),.6);const k=ss(0,2.6,t);cam([0,lerp(1.6,1.9,k),lerp(4.9,6.4,k)],[0,lerp(1.5,2.75,k),-2],52);w.focus=V(0,0,-1.5);w.shadowSpan=6;w.confetti(0,-1,t+2,7);ex=.9;
 later(()=>{slash((t+.2)/.4);const u=t-1.2;if(u>0){drawLogo(540,440,760*lerp(1.8,1,eo(u/.3))*(1+.012*Math.sin(t*3)),clamp(u*6));flash(u>.28?.4*Math.exp(-(u-.28)*9):0)}const f=ss(d-.45,d-.03,t);if(f){g.fillStyle=`rgba(0,0,0,${f})`;g.fillRect(0,0,W,H)}})});
// low stage under the back row
w.stage=new T.Group();for(const[y,z]of[[.5,-2.35],[1,-3.95]]){const m=new T.Mesh(new T.BoxGeometry(4.5,y,y>.6?2:1.2),new T.MeshStandardMaterial({color:0x8d141c,roughness:.7}));m.position.set(0,y/2,z);m.castShadow=m.receiveShadow=true;const e=new T.Mesh(new T.BoxGeometry(4.52,.05,.03),new T.MeshBasicMaterial({color:0xffc04a}));e.position.set(0,y-.03,z+(y>.6?1:.6)+.01);w.stage.add(m,e)}S.add(w.stage);
export const DUR=acc*B;window.DUR=DUR;window.SHOTS=shots.map(s=>[s.a,s.d]);
window.draw=t=>{for(const i in P)P[i].g.visible=false;w.trail.forEach(s=>s.visible=false);w.star.visible=false;w.cf.visible=false;w.stage.visible=false;w.ball.visible=true;w.shadowSpan=9;w.keySide=1;w.bulge(0,0,0);ui.length=0;
 let s=shots.findLast(s=>t>=s.a-1e-6);const r=s.f(t-s.a,s.d);w.update(t,ex,w.focus,B);const vd=V().subVectors(C.position,w.focus).setY(0).normalize();fill.position.copy(C.position).add(V(0,2,0));fill.target.position.copy(w.focus);w.rim.position.copy(w.focus).addScaledVector(vd,-9).add(V(-5,7,0));
 if(r==='overPlayer'){// poster sits behind the player
  const ps=Object.values(P).filter(p=>p.g.visible);ps.forEach(p=>p.g.visible=false);const bv=w.ball.visible;w.ball.visible=false;R.render(S,C);g.drawImage(R.domElement,0,0);ps.forEach(p=>p.g.visible=true);w.ball.visible=bv;
  ui[0]();const bg=S.background,fog=S.fog;const hid=S.children.filter(o=>o.visible&&!o.isLight&&o!==w.ball&&!ps.some(p=>p.g===o));hid.forEach(o=>o.visible=false);S.background=null;R.setClearColor(0,0);R.render(S,C);g.drawImage(R.domElement,0,0);hid.forEach(o=>o.visible=true);S.background=bg;
  if(s.d-(t-s.a)<.2)slash((t-s.a-s.d+.2)/.4);if(t-s.a<.2)slash((t-s.a+.2)/.4)}
 else{R.render(S,C);g.drawImage(R.domElement,0,0);vig();ui.forEach(f=>f())}};
function vig(){const G=g.createRadialGradient(W/2,H/2,H*.33,W/2,H/2,H*.62);G.addColorStop(0,'rgba(10,0,4,0)');G.addColorStop(1,'rgba(10,0,4,.5)');g.fillStyle=G;g.fillRect(0,0,W,H)}
window.grab=(t,q=.95)=>{draw(t);return out.toDataURL('image/jpeg',q)};
window.P=P;window.ready=true;
