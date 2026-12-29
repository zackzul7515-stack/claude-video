"""Beat-cut multicam for the Duson music video.
usage: build_mv.py RAW_DIR WORK_DIR [--4k]   -> public/duson-base[-4k].mp4 + src/mv/timeline.json
Every clip is locked to the song: clip time = song time - cams[clip]. Repeated takes are therefore
alternative angles of one single pass through the song."""
import hashlib,json,os,subprocess as sp,sys
from concurrent.futures import ThreadPoolExecutor
import numpy as np
from slowmo import slow
raw,work=sys.argv[1:3]; K=2 if '--4k' in sys.argv else 1; W,H=1080*K,1920*K; BASE=f"public/duson-base{'-4k' if K==2 else ''}.mp4"; os.makedirs(work,exist_ok=True); D='edit/duson-mv'
E=json.load(open(f'{D}/edit.json')); F=E['fps']; SR=48000
LUT=f'{D}/{E["lut"]}'; LH=hashlib.md5(open(LUT,'rb').read()).hexdigest()
# smooth the camera's blocky chroma before grading, sharpen luma after it (fine detail + a little local contrast)
PRE,SHARP=("gblur=sigma=3.5:planes=6","unsharp=13:13:0.35:3:3:0,unsharp=5:5:0.75:3:3:0") if K==2 else ("gblur=sigma=1.8:planes=6","unsharp=7:7:0.35:3:3:0,unsharp=3:3:0.6:3:3:0")
GR=f"{PRE},zscale=m=gbr:r=full,format=gbrp16le,lut3d={LUT}:interp=tetrahedral,setparams=color_primaries=bt709:color_trc=bt709:colorspace=gbr:range=pc,zscale=m=bt709:r=limited,format=yuv420p,{SHARP}"
def run(*a): sp.run(['ffmpeg','-v','error','-y',*map(str,a)],check=True)
pieces=[]; tl=[]; beats=[]; o=0.
for s in E['sections']:
    out=lambda t:o+t-s['start']; T=lambda b:min(s['end'],max(s['start'],s['beat0']+b*E['beat']))
    for i,h in enumerate(s['shots']):
        a=T(h['b0']) if i else s['start']; b=T(h['b1']) if i+1<len(s['shots']) else s['end']
        f0,f1=round(out(a)*F),round(out(b)*F)
        if f1<=f0: continue
        pieces.append((h,s['start']+f0/F-o,f1-f0)); tl.append(dict(f=f0,n=f1-f0,cam=h['cam'],sec=s['name']))
    n=0
    while (t:=s['beat0']+n*E['beat'])<s['end']:
        if t>=s['start']: beats.append(round(out(t)*F,2))
        n+=1
    o+=s['end']-s['start']
total=tl[-1]['f']+tl[-1]['n']; assert all(x['f']+x['n']==y['f'] for x,y in zip(tl,tl[1:]))
def cut(p):
    h,t,n=p; key=hashlib.md5(json.dumps((['flow'] if h.get('speed',1)<1 or h['cam']=='8301' else [])+([4] if K==2 else [])+[h,round(t,3),n,E['cams'],E['broll'],GR,LH]).encode()).hexdigest()[:12]; dst=f'{work}/{key}.mp4'
    if os.path.exists(dst): return dst
    cams=h['cam'] if isinstance(h['cam'],list) else [h['cam']]; inp=[]; g=''
    for i,c in enumerate(cams):
        ss,spd=E['broll'].get(c) or (t-E['cams'].get(c,0)+n/F*(1-h.get('speed',1))/2,h.get('speed',1))   # slow motion stays centred on the synced moment
        smooth=f"fps={F}"; flow=spd<1 and c not in E.get('native60',[])
        inp+=['-ss',f'{max(0,ss):.3f}','-t',f'{n/F*spd+.5:.3f}','-i',f'{raw}/IMG_{c}.MOV']
        z=h.get('z',1); cx,cy=h.get('cx',.5),h.get('cy',.5)
        if len(cams)==2: q=h.get('sz',[1,1])[i]; v=f"crop=iw/{q}:iw/{q}*952/1080:(iw-iw/{q})*{h.get('sx',[.5,.5])[i]}:(ih-iw/{q}*952/1080)*{h.get('sy',[.55,.55])[i]},scale={W}:{952*K}:flags=lanczos"
        else: v=f"crop=trunc(iw/{z}/2)*2:trunc(ih/{z}/2)*2:(iw-iw/{z})*{cx}:(ih-ih/{z})*{cy},scale={W}:{H}:flags=lanczos"
        g+=f"[{i}:v]setpts=(PTS-STARTPTS)/{1 if flow else spd},{v},{smooth},{GR},tpad=stop=-1:stop_mode=clone[v{i}];"
    g+=f"[v0]pad={W}:{968*K}:0:0:0xF4EBDD[p];[p][v1]vstack[v]" if len(cams)==2 else "[v0]null[v]"
    enc=('-c:v','libx264','-preset','veryfast','-crf',14,'-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-color_range','tv')
    if flow:                                      # decode + grade -> optical-flow in-betweens -> encode
        m=int(n*spd)+2; size=W*H*3
        src=sp.Popen(['ffmpeg','-v','error',*map(str,inp),'-filter_complex',g+';[v]scale=in_color_matrix=bt709:in_range=tv,format=bgr24[o]','-map','[o]','-frames:v',str(m),'-f','rawvideo','-'],stdout=sp.PIPE)
        out=sp.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','bgr24','-s',f'{W}x{H}','-r',str(F),'-i','-','-vf','scale=out_color_matrix=bt709:out_range=tv,format=yuv420p',*map(str,enc),dst+'.tmp.mp4'],stdin=sp.PIPE)
        def read():
            while len(x:=src.stdout.read(size))==size: yield np.frombuffer(x,np.uint8).reshape(H,W,3)
        for fr in slow(read(),n,spd): out.stdin.write(fr.tobytes())
        src.stdout.close(); src.wait(); out.stdin.close(); assert out.wait()==0; os.replace(dst+'.tmp.mp4',dst); return dst
    run(*inp,'-filter_complex',g,'-map','[v]','-frames:v',n,'-an','-r',F,*enc,dst+'.tmp.mp4')
    os.replace(dst+'.tmp.mp4',dst); return dst
with ThreadPoolExecutor(4 if K==1 else 3) as ex: outs=list(ex.map(cut,pieces))
open(f'{work}/list.txt','w').write(''.join(f"file '{os.path.abspath(x)}'\n" for x in outs))
# ---- song bed: one take per stretch, crossfaded on identical song time, on-set speaker sound cleaned up
def pcm(c,a,b):
    f=f'{raw}/IMG_{c}.MOV'; ix=[l.split(',')[0] for l in sp.run(['ffprobe','-v','error','-select_streams','a','-show_entries','stream=index,codec_name','-of','csv=p=0',f],capture_output=True,text=True).stdout.split() if 'aac' in l][0]
    r=sp.run(['ffmpeg','-v','error','-ss',f'{max(0,a-E["cams"][c]):.3f}','-t',f'{b-a:.3f}','-i',f,'-map',f'0:{ix}','-ac','2','-ar',str(SR),'-f','f32le','-'],capture_output=True,check=True).stdout
    x=np.frombuffer(r,np.float32).reshape(-1,2).copy(); return x*(.1/np.sqrt((x**2).mean()))
X=.06; N=int(total/F*SR); M=np.zeros((N+SR,2),np.float32); pos=0.
for i,(c,a,b) in enumerate(E['audio']):
    last=i==len(E['audio'])-1; x=pcm(c,a,b+(0 if last else X)); k=int(X*SR)
    if i: x[:k]*=np.sin(np.linspace(0,np.pi/2,k))[:,None]
    if not last: x[-k:]*=np.cos(np.linspace(0,np.pi/2,k))[:,None]
    p=int(pos*SR); m=min(len(x),len(M)-p); M[p:p+m]+=x[:m]; pos+=b-a
M=M[:N]; k=int(.02*SR); M[:k]*=np.linspace(0,1,k)[:,None]; k=int(1.6*SR); M[-k:]*=np.linspace(1,0,k)[:,None]**1.5
M.astype('<f4').tofile(f'{work}/bed.f32')
AF="highpass=f=55,afftdn=nr=8:nf=-42,equalizer=f=110:t=q:w=1:g=4,equalizer=f=520:t=q:w=1.1:g=-6,equalizer=f=3000:t=q:w=1:g=4,treble=g=4:f=7000,acompressor=threshold=-20dB:ratio=2.5:attack=12:release=160,loudnorm=I=-14:TP=-1.5:LRA=9"
run('-f','concat','-safe',0,'-i',f'{work}/list.txt','-f','f32le','-ar',SR,'-ac',2,'-i',f'{work}/bed.f32','-map','0:v','-map','1:a','-c:v','copy','-af',AF,'-ar',SR,'-c:a','aac','-b:a','256k','-movflags','+faststart',BASE)
# ---- loudness envelope (per frame, 0..1) drives the graphics
m=np.abs(M.mean(1)); h=SR//F; e=np.array([np.sqrt((m[i*h:(i+1)*h]**2).mean()) for i in range(total)]); e=np.clip(e/np.percentile(e,98),0,1)
json.dump(dict(fps=F,frames=total,shots=tl,beats=beats,env=[round(float(v),2) for v in e]),open('src/mv/timeline.json','w'))
print('frames',total,total/F,'s','shots',len(tl))
