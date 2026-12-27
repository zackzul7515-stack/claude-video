"""Build public/base.mp4 + src/timeline.json from the raw clips and edit/edit.json.
usage: build_base.py RAW_DIR WORK_DIR [--align-only | --no-align] [--edit kejar]
--edit NAME reads edit/NAME.json and writes public/NAME-base.mp4 + src/NAME/timeline.json."""
import hashlib,json,os,subprocess as sp,sys,wave
from concurrent.futures import ThreadPoolExecutor
import numpy as np
raw,work=sys.argv[1:3]; os.makedirs(work,exist_ok=True)
name=sys.argv[sys.argv.index('--edit')+1] if '--edit' in sys.argv else None
EDIT,BASE,TL=(f'edit/{name}.json',f'public/{name}-base.mp4',f'src/{name}/timeline.json') if name else ('edit/edit.json','public/base.mp4','src/timeline.json')
E=json.load(open(EDIT)); FPS=E['fps']; SR=48000
TM="zscale=t=linear:npl=203,format=gbrpf32le,zscale=p=bt709,tonemap=tonemap=mobius:param=0.4:desat=0,zscale=t=bt709:m=bt709:r=tv,eq=saturation=0.92,format=yuv420p"
def ff(*a): sp.run(['ffmpeg','-v','error','-y',*map(str,a)],check=True)
# ---- timeline in whole frames
f0=0; pieces=[]; tl=[]
for s in E['segments']:
    n=round((s['dur'] if s.get('silent') else s['out']-s['in'])*FPS)
    s['f0'],s['n']=f0,n; marks=[]
    for b in s.get('broll',[]):
        a=round(b['at']*FPS); e=min(n,a+round(b['dur']*FPS))
        if n-e<=2: e=n
        marks.append((a,e,b))
    c=0
    for a,e,b in marks+[(n,n,None)]:
        if a>c: pieces.append(dict(src=s['src'],t=s['in']+c/FPS,n=a-c,z=s,sp=1))
        if b: pieces.append(dict(src=b['src'],t=b['in'],n=e-a,z=b,sp=b.get('speed',1)))
        c=e
    tl.append(dict(id=s['id'],from_=f0,dur=n)); f0+=n
assert sum(p['n'] for p in pieces)==f0,'B-roll pieces overlap: check at/dur in the edit file'
# ---- video
def cut(i,p):
    key=hashlib.md5(json.dumps([p['src'],p['t'],p['n'],p['sp'],p['z'].get('zoom'),p['z'].get('cx'),p['z'].get('cy'),TM]).encode()).hexdigest()[:12]
    o=f'{work}/{key}.mp4'; z=p['z']
    if os.path.exists(o): return o                # unchanged piece from an earlier build
    tmp=f'{work}/{key}.tmp.mp4'; k=z.get('zoom',1); cx,cy=z.get('cx',.5),z.get('cy',.5)
    pre=f"setpts=(PTS-STARTPTS)/{p['sp']},fps={FPS}"
    if z.get('card'):
        g=f"[0:v]{pre},crop=1560:2160:900:0,scale=1080:1496,{TM},split[a][b];[b]scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,gblur=40[bg];[bg][a]overlay=0:212"
    else:
        g=f"[0:v]{pre},crop=iw/{k}:ih/{k}:(iw-iw/{k})*{cx}:(ih-ih/{k})*{cy},scale=1080:1920:flags=lanczos,{TM}"
    ff('-ss',f"{p['t']:.4f}",'-t',p['n']/FPS*p['sp']+.3,'-i',f"{raw}/{p['src']}",'-filter_complex',g+',tpad=stop=-1:stop_mode=clone,format=yuv420p[v]','-map','[v]','-frames:v',p['n'],'-an','-c:v','libx264','-preset','veryfast','-crf',14,'-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709',tmp); os.replace(tmp,o)
    return o
if '--align-only' not in sys.argv:
    with ThreadPoolExecutor(3) as ex: outs=list(ex.map(lambda x:cut(*x),enumerate(pieces)))
    open(f'{work}/list.txt','w').write(''.join(f"file '{os.path.abspath(o)}'\n" for o in outs))
# ---- audio
T=np.zeros(int(f0*SR/FPS)+1,np.float32); L=[]
for s in E['segments']:
    if s.get('mute'): continue                                            # no original sound at all
    amb=s.get('silent')                                                   # cards get quiet room tone
    src,t0=(E['ambience'],0) if amb else (s['src'],s['in'])
    pcm=sp.run(['ffmpeg','-v','error','-ss',str(t0),'-t',str(s['n']/FPS),'-i',f"{raw}/{src}",'-map','0:a:0','-ac','1','-ar',str(SR),'-af','highpass=f=90,afftdn=nr=10:nf=-45','-f','f32le','-'],check=True,capture_output=True).stdout
    x=np.frombuffer(pcm,np.float32).copy()
    r=np.sqrt(np.mean(np.sort(x**2)[len(x)//2:])); x*=min(6,(.03 if amb else .13)/r)        # level-match lines
    k=int((.25 if amb else .012)*SR); x[:k]*=np.linspace(0,1,k); x[-k:]*=np.linspace(1,0,k)
    a=int(s['f0']*SR/FPS); T[a:a+len(x)]+=x[:len(T)-a]
def wav(p,x):
    w=wave.open(p,'wb'); w.setparams((1,2,SR,0,'NONE','')); w.writeframes((np.clip(x,-1,1)*32767).astype('<i2').tobytes()); w.close()
wav(f'{work}/voice.wav',T/max(1,abs(T).max()))
if '--align-only' not in sys.argv:
    ff('-f','concat','-safe',0,'-i',f'{work}/list.txt','-i',f'{work}/voice.wav','-c:v','copy','-af','acompressor=threshold=-20dB:ratio=3:attack=5:release=120,loudnorm=I=-15:TP=-1.5:LRA=9','-ar',SR,'-c:a','aac','-b:a','256k','-shortest','-movflags','+faststart',BASE)
if '--no-align' in sys.argv: sys.exit()
# ---- word timing: force-align the corrected text to the audio with Whisper
from faster_whisper import WhisperModel
from faster_whisper.tokenizer import Tokenizer
from faster_whisper.audio import pad_or_trim
m=WhisperModel('large-v3',device='cpu',compute_type='int8',cpu_threads=4)
tok=Tokenizer(m.hf_tokenizer,True,task='transcribe',language='ms'); words=[]
for s in E['segments']:
    if s.get('silent'): continue
    a=int(s['f0']*SR/FPS); x=T[a:a+int(s['n']*SR/FPS)]; x=x[:len(x)//3*3].reshape(-1,3).mean(1)
    feat=m.feature_extractor(np.pad(x,(0,1600))); nf=feat.shape[-1]
    r=m.find_alignment(tok,[tok.encode(' '+s['text'])],m.encode(pad_or_trim(feat)),nf)[0]
    ws=[]
    for w in r:                                   # regroup tokens into display words
        t=w['word']
        if not t.strip(): continue
        if ws and not t.startswith(' '): ws[-1]['t']+=t; ws[-1]['e']=float(w['end'])
        else: ws.append(dict(t=t.strip(),s=float(w['start']),e=float(w['end'])))
    assert ' '.join(w['t'] for w in ws)==s['text'],(ws,s['text'])
    k=800; v=np.sqrt((x[:len(x)//k*k].reshape(-1,k)**2).mean(1)); th=v.max()*.06
    for i,w in enumerate(ws):                     # a word never appears during silence
        j=int(w['s']*20); lim=(ws[i+1]['s'] if i+1<len(ws) else s['n']/FPS)-.05
        while j<len(v) and v[j]<th: j+=1
        if j>int(w['s']*20) and j/20<lim: w['s']=j/20
        w.update(s=round(s['f0']/FPS+w['s'],3),e=round(s['f0']/FPS+min(w['e'],s['n']/FPS),3),seg=s['id'])
    words+=ws; print(s['id'],' '.join(f"{w['t']}@{w['s']-s['f0']/FPS:.2f}" for w in ws),flush=True)
json.dump(dict(fps=FPS,frames=f0,segments=[dict(id=t['id'],from_=t['from_'],dur=t['dur']) for t in tl],words=words),open(TL,'w'),ensure_ascii=False,indent=1)
print('frames',f0,f0/FPS,'s')
