// node render.mjs [stills t1,t2,...] | [video workers]
import {createRequire} from 'module';import http from 'http';import fs from 'fs';import path from 'path';import {spawn} from 'child_process';
const require=createRequire(import.meta.url);let pw;try{pw=require('playwright')}catch{pw=createRequire('/opt/node22/lib/node_modules/')('playwright')}
const root=import.meta.dirname,mt={'.js':'text/javascript','.html':'text/html','.jpg':'image/jpeg','.png':'image/png'};
const srv=http.createServer((q,r)=>{const f=path.join(root,decodeURIComponent(q.url.split('?')[0]));fs.readFile(f,(e,b)=>{if(e){r.writeHead(404);return r.end()}r.writeHead(200,{'content-type':mt[path.extname(f)]||'application/octet-stream'});r.end(b)})}).listen(0);
const port=srv.address().port,[mode,arg,scale]=process.argv.slice(2);
const open=async s=>{const b=await pw.chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});const p=await b.newPage();p.on('pageerror',e=>{console.log('ERR',e.message);process.exit(1)});p.on('console',m=>['error','warning'].includes(m.type())&&!/GPU stall|swiftshader/i.test(m.text())&&console.log(m.text()));await p.goto(`http://localhost:${port}/index.html?s=${s}`);await p.waitForFunction('window.ready',null,{timeout:120000});return[b,p]};
const save=(u,f)=>fs.writeFileSync(f,Buffer.from(u.split(',')[1],'base64'));
fs.mkdirSync(root+'/out/f',{recursive:true});
setTimeout(()=>{console.log('timeout');process.exit(1)},900000).unref();
if(mode==='stills'){const[b,p]=await open(scale||.5);console.log(await p.evaluate('JSON.stringify([DUR,SHOTS.map(s=>+s[0].toFixed(2))])'));for(const t of arg.split(',')){const s=Date.now();save(await p.evaluate(`grab(${t})`),`${root}/out/s_${(+t).toFixed(2).padStart(5,'0')}.jpg`);process.stdout.write(`${t}:${Date.now()-s}ms `)}await b.close()}
else{const n=+arg||4,FPS=30;let next=0,N;await Promise.all([...Array(n)].map(async()=>{let[b,p]=await open(1);N=Math.round(await p.evaluate('DUR')*FPS);while(next<N){const i=next++;const f=`${root}/out/f/${String(i).padStart(5,'0')}.jpg`;if(fs.existsSync(f))continue;save(await p.evaluate(`grab(${(i+.5)/FPS})`),f);if(i%60===0)console.log(i,'/',N)}await b.close()}))}
srv.close();
