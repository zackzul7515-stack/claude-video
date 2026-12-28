"""Bake cut-outs (gold rim + shadow), logo, SFX and word timings for the Citra video.
usage: citra_assets.py CUTOUT_DIR WHISPER_JSON VOICE_MP3"""
import sys,json,re,difflib,subprocess,wave
import numpy as np
from PIL import Image,ImageFilter
from scipy import ndimage as nd
src,wj,mp3=sys.argv[1:4]; out='public/citra/'
for n in 'fadil poyie jemi emie fendi raden ajea amran'.split():
    for s in 'fb':
        a=np.array(Image.open(f'{src}/{n}_{s}.png')); H,W=a.shape[:2]; y,x=np.mgrid[:H,:W]; al=a[...,3]
        if s=='f':
            al[(y>985)&(x<np.interp(y,[985,1120,1254],[60,115,120]))]=0
            if n=='emie': al[:,642:]=0
            if n=='raden': al[590:705,648:]=0
        else:
            al[(y>1120)&(x>540)]=0
            if n=='emie': al[:,:9]=0
            if n=='raden': al[680:750,:23]=0
        l,k=nd.label(al>90); big=1+int(np.argmax(nd.sum(al>90,l,range(1,k+1))))
        al[~nd.binary_dilation(l==big,iterations=2)]=0
        P=40; im=Image.new('RGBA',(W+2*P,H+P)); p=Image.fromarray(a); im.paste(p,(P,P))
        A=im.getchannel('A')
        g=A.filter(ImageFilter.GaussianBlur(14)).point(lambda v:int(v*.75))
        glow=Image.new('RGBA',im.size,(255,176,40,0)); glow.putalpha(g)
        Image.alpha_composite(glow,im).save(f'{out}{n}_{s}.png')
# logo: official mark, original colours, with a white contour so the red reads on maroon
r=np.array(Image.open(f'{src}/logo_src.jpg').convert('RGB'))[190:632,95:1415].astype(float)
ink=nd.binary_opening(r.min(2)<205,iterations=1)
d=nd.distance_transform_edt(~ink); al=np.clip(11-d,0,1)
r=np.where((r.min(2)>225)[...,None],255,r)
Image.fromarray(np.dstack([r,al*255]).astype('uint8')).save(out+'logo.png')
# rotating sun rays, baked once (a live conic gradient + mask is slow to rasterise)
N=1300; y,x=np.mgrid[:N,:N]-N/2+.5; ang=np.degrees(np.arctan2(y,x))%15; rad=np.hypot(x,y)/(N/2*2**.5)
edge=np.degrees(1/np.maximum(np.hypot(x,y),1)); ray=np.clip(np.minimum(ang,5-ang)/edge+.5,0,1)
ray=np.maximum(ray,np.clip((ang-15)/edge+.5,0,1)); al=ray*np.clip(1-rad/.62,0,1)*255
im=np.zeros((N,N,4),'uint8'); im[...,:3]=(255,194,60); im[...,3]=al; Image.fromarray(im).save(out+'rays.png')
# voice: straight gain with a limiter, timing untouched
subprocess.run(['ffmpeg','-v','error','-y','-i',mp3,'-af','volume=6dB,alimiter=limit=0.84:level=false','-ar','48000',out+'voice.wav'],check=True)
# drum hit + swell
sr=48000; rng=np.random.default_rng(7)
def save(n,x):
    x=x/np.abs(x).max()*.8
    with wave.open(out+n,'wb') as w: w.setnchannels(1);w.setsampwidth(2);w.setframerate(sr);w.writeframes((x*32767).astype('<i2').tobytes())
t=np.arange(int(1.1*sr))/sr
f=62+95*np.exp(-t*28); boom=np.sin(2*np.pi*np.cumsum(f)/sr)*np.exp(-t*5)
skin=np.convolve(rng.normal(size=t.size),np.ones(10)/10,'same')*np.exp(-t*45)
save('drum.wav',np.tanh(1.6*(boom+.9*skin)))
t=np.arange(int(.7*sr))/sr; nz=rng.normal(size=t.size); lp=np.convolve(nz,np.ones(24)/24,'same')
save('swell.wav',(lp*(t/.7)**2.5)*np.minimum(1,(.7-t)/.02))
# captions: script text aligned on whisper characters
ch=[];ct=[]
for sg in json.load(open(wj))['segments']:
    for w in sg['words']:
        c=re.sub(r'\W','',w['word'].lower())
        for i,q in enumerate(c): ch.append(q);ct.append(w['start']+(w['end']-w['start'])*i/len(c))
lines=[l.strip() for l in open('src/citra/script.txt') if l.strip()]
sc=[];own=[]
W=[[w for w in l.split()] for l in lines]
for i,l in enumerate(W):
    for j,w in enumerate(l):
        for q in re.sub(r'\W','',w.lower()): sc.append(q);own.append((i,j))
T={}
for b in difflib.SequenceMatcher(None,sc,ch,autojunk=False).get_matching_blocks():
    for d in range(b.size): T.setdefault(own[b.a+d],round(ct[b.b+d],2))
res=[]
for i,l in enumerate(W):
    res.append([{'w':w.replace('*',''),'e':'*' in w,'t':T.get((i,j))} for j,w in enumerate(l)])
flat=[w for l in res for w in l]
for i,w in enumerate(flat):
    if w['t'] is None: w['t']=flat[i-1]['t']; print('no match',w)
json.dump(res,open('src/citra/words.json','w'),ensure_ascii=False)
for l in res: print(l[0]['t'],' '.join(w['w'] for w in l))
