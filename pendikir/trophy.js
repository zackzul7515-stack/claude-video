import * as T from 'three';
import {rng} from './chars.js';
export function makeTrophy(){const g=new T.Group(),gold=new T.MeshStandardMaterial({color:0xffc23a,metalness:.35,roughness:.22,emissive:0x5a3200}),dark=new T.MeshStandardMaterial({color:0x17100c,roughness:.35});
 const add=(geo,m,y=0,x=0)=>{const o=new T.Mesh(geo,m);o.position.set(x,y,0);o.castShadow=true;g.add(o);return o};
 add(new T.CylinderGeometry(.16,.18,.13,32),dark,.065);add(new T.CylinderGeometry(.165,.165,.02,32),gold,.14);
 const pr=[[.13,.15],[.06,.19],[.04,.24],[.06,.28],[.04,.31],[.09,.35],[.18,.43],[.225,.54],[.235,.66],[.255,.72],[.24,.725],[.21,.66],[.19,.52],[.001,.42]].map(a=>new T.Vector2(...a));const c=add(new T.LatheGeometry(pr,48),gold);c.material.side=2;
 for(const s of[-1,1]){const h=add(new T.TorusGeometry(.12,.02,10,28,Math.PI*1.15),gold,.56,s*.235);h.rotation.z=s>0?-Math.PI/2-.2:Math.PI/2-.05;
  const r=add(new T.PlaneGeometry(.05,.3),new T.MeshStandardMaterial({color:s>0?0xe0121c:0xffffff,side:2}),.42,s*.33);r.rotation.z=s*.15}
 const sh=new T.Shape();for(let i=0;i<10;i++){const a=i*Math.PI/5+Math.PI/2,q=i%2?.045:.1;sh[i?'lineTo':'moveTo'](Math.cos(a)*q,Math.sin(a)*q)}const st=new T.Mesh(new T.ExtrudeGeometry(sh,{depth:.02,bevelEnabled:false}),new T.MeshStandardMaterial({color:0xe0121c,roughness:.3}));st.position.set(0,.57,.225);g.add(st);
 return g}
export function makeFireworks(scene,tx,n=6){const r=rng(21),bs=[];for(let i=0;i<n;i++){const N=70,g=new T.BufferGeometry(),d=[];for(let j=0;j<N;j++){const a=r()*6.283,z=r()*2-1,q=Math.sqrt(1-z*z),v=.75+r()*.35;d.push(q*Math.cos(a)*v,z*v,q*Math.sin(a)*v)}g.setAttribute('position',new T.BufferAttribute(new Float32Array(N*3),3));
  const p=new T.Points(g,new T.PointsMaterial({map:tx,size:1.5,transparent:true,blending:T.AdditiveBlending,depthWrite:false,fog:false,color:[0xffc040,0xff4040,0xffffff][i%3]}));p.frustumCulled=false;p.visible=false;p.userData={d,at:[-12+24*((i*.618)%1),19+r()*7,-37],t0:i*.42};scene.add(p);bs.push(p)}
 return t=>bs.forEach(p=>{const u=t-p.userData.t0;p.visible=u>0&&u<1.5;if(!p.visible)return;const R=7.5*(1-Math.exp(-u*3)),a=p.geometry.attributes.position,{d,at}=p.userData;for(let j=0;j<d.length;j+=3){a.array[j]=at[0]+d[j]*R;a.array[j+1]=at[1]+d[j+1]*R-1.6*u*u;a.array[j+2]=at[2]+d[j+2]*R}a.needsUpdate=true;p.material.opacity=1-u/1.5})}
