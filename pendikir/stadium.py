# Final sound: commentary cut to the picture, stadium crowd, ducked music.  python3 stadium.py [real_crowd.wav]
import numpy as np, wave, subprocess, sys, os
SR=48000; D=70.2; N=int(SR*D); rg=np.random.default_rng(5)
def rd(f):
    w=wave.open(f); a=np.frombuffer(w.readframes(-1),'<i2').astype(float)/32768; return a.reshape(-1,w.getnchannels())
T=lambda d:np.arange(int(d*SR))/SR
def bp(x,lo,hi,ax=0):
    X=np.fft.rfft(x,axis=ax); f=np.fft.rfftfreq(x.shape[ax],1/SR); m=1/(1+(f/hi)**6)*(1-1/(1+(f/lo)**6)); return np.fft.irfft(X*(m[:,None] if x.ndim>1 else m),x.shape[ax],axis=ax)
SH=True; Y=lambda t:t if t<13.3 else t+9.6  # cue times are written for the 58.2 s cut
def put(b,t,s,g=1,pan=0):
    if SH: t=Y(t); t+=2.4*(t>=2.7)
    i=int(t*SR); s=s[:max(0,N-i)]
    if s.ndim==1: s=np.stack([s*np.sqrt((1-pan)/2),s*np.sqrt((1+pan)/2)],1)*1.41
    b[i:i+len(s)]+=s*g
# ---------- commentary: source in, source out, place at, speed ----------
CUT=[(0,5.88,.1,1.08),
 # roll call: one name on each poster
 (5.95,7.2,5.46,1.1),(7.28,8.22,6.66,1),(8.3,9.2,7.86,1),(9.2,10.56,9.02,1.15),(10.65,11.32,10.3,1),(11.39,11.93,11.5,1),(12.0,12.62,12.7,1),
 (12.62,13.15,13.9,1),(13.15,13.84,15.1,1),(13.92,14.51,16.3,1),(14.58,15.13,17.5,1),(15.2,16.0,18.65,1),(16.06,16.66,19.9,1),(16.66,17.28,21.1,1),(17.28,18.76,22.05,1),(18.76,19.9,24.0,1),
 (19.9,22.25,25.95,1),(22.35,23.44,28.55,1),(23.44,24.87,29.72,1.1),(24.87,25.7,31.05,1.05),(25.7,26.63,31.85,1.12),(26.63,28.07,32.65,1.35),
 (28.07,28.7,33.68,1.25),(28.7,29.34,34.16,1.25),(29.34,29.91,34.66,1.25),(29.91,31.1,35.1,1.3),(31.1,32.04,35.98,1.4),(32.04,33.47,36.62,1.25),(33.47,34.56,37.74,1.25),(34.56,35.75,38.63,1.2),
 (35.75,36.8,39.6,1.18),(36.8,38.84,40.48,1.2),(38.84,39.88,42.18,1),(39.88,41.15,43.2,1.05),(41.15,43.14,45.0,1),
 (43.14,44.08,47.5,1),(44.08,45.55,48.55,1),(45.55,46.48,51.02,1),(46.48,47.46,51.93,1.08),(47.46,48.74,52.84,1.2),(48.74,49.72,53.92,1.15),(49.72,50.57,54.84,1),(50.57,51.75,55.72,1),(51.75,53.27,57.1,1),
 (53.27,54.7,59.45,1.22),(54.7,55.36,60.6,1.4),(55.36,55.93,61.06,1.4),(55.93,56.46,61.44,1.4),(56.46,57.57,61.84,1),(57.57,60.15,64.3,1),(60.15,61.75,66.98,1)]
vo=rd('out/vo2.wav')[:,0]; env=np.convolve(np.abs(vo),np.ones(960)/960,'same')
def snap(t,r=.1): # move an edge to the quietest nearby point
    a,b=max(0,int((t-r)*SR)),int((t+r)*SR); return (a+int(np.argmin(env[a:b])))/SR if a<len(env)-10 else t
def tempo(x,k):
    if abs(k-1)<.005: return x
    r=subprocess.run(['ffmpeg','-v','error','-f','f32le','-ar',str(SR),'-ac','1','-i','-','-af',f'atempo={k}','-f','f32le','-'],input=x.astype('f4').tobytes(),capture_output=True,check=True); return np.frombuffer(r.stdout,'f4').astype(float)
V=np.zeros((N,2)); last=0
for a,b,t,k in CUT:
    SH=False
    a,b=snap(a,.07) if a else 0,snap(b,.07); s=tempo(vo[int(a*SR):int(b*SR)],k).copy(); f=int(.012*SR); s[:f]*=np.linspace(0,1,f); s[-f:]*=np.linspace(1,0,f)
    nz=np.nonzero(np.abs(s)>.02)[0]; st,en=t+nz[0]/SR,t+nz[-1]/SR
    print(f'{t:6.2f}  speech {st:.2f}-{en:.2f}', '' if st>=last-.02 else f'OVERLAP {last-st:.2f}'); last=en; put(V,t,s)
V=bp(V,90,14000); V+=.35*bp(V,2200,6000)
for d,g in((.021,.10),(.047,.07),(.31,.05),(.52,.03)): V+=np.roll(V,int(d*SR),0)[:,::-1]*g # PA slapback
# ---------- crowd made of many separate voices ----------
FM={'o':[(480,90,1),(880,110,.6),(2500,220,.15)],'a':[(760,120,1),(1200,140,.7),(2700,240,.25)],'e':[(520,90,.9),(1850,170,.6),(2650,220,.3)]}
def shout(f,d,vw,up=.12):
    t=T(d); c=f*(1+up*np.sin(np.pi*np.minimum(1,t/d*1.2)))*(1+.012*np.sin(2*np.pi*rg.uniform(4,7)*t+rg.uniform(0,6)))
    s=((np.cumsum(c)/SR)%1)*2-1+rg.standard_normal(len(t))*.25; X=np.fft.rfft(s); q=np.fft.rfftfreq(len(s),1/SR); k=rg.uniform(.92,1.12)
    s=np.fft.irfft(X*(sum(a*np.exp(-((q-c0*k)/w)**2/2) for c0,w,a in FM[vw])+.03*np.exp(-q/3500)),len(s)); e=np.minimum(1,t/rg.uniform(.03,.12))*np.clip((d-t)/(d*.45),0,1); s*=e; return s/np.abs(s).max()
BANK=[shout(rg.choice([rg.uniform(120,230),rg.uniform(220,420)]),rg.uniform(.5,1.6),rg.choice(['a','a','o','e'])) for _ in range(90)]
CLAP=[]
for _ in range(16): d=.06; CLAP.append(bp(rg.standard_normal(int(d*SR)),rg.uniform(700,1200),rg.uniform(3000,6500))*np.exp(-T(d)*rg.uniform(70,130)))
# excitement of the crowd over the film
SH=False
def lev(t):
    t=np.asarray(t); t=np.where(t<3,t,np.maximum(3,t-2.4)); return np.interp(np.where(np.asarray(t)<11.4,t,np.where(np.asarray(t)<21,11.4,np.asarray(t)-9.6)),[0,.8,3,11.4,14,16.5,19,21.5,24.4,25.5,26.6,27,28.1,28.8,30.1,30.35,32,35,36.9,38.5,39.05,39.3,40.9,41.7,42.75,43,44.8,47.4,49.6,49.9,53,55,57,58.2],
 [.35,.6,.35,.55,.75,.6,.5,.7,.5,.65,1,.9,.45,.6,.7,1.5,1.2,.65,.6,.8,.9,1.45,1,.55,.8,1.55,1.15,.65,.8,1.7,1.3,1.35,1.1,.8])
C=np.zeros((N,2)); t=0
while t<D-.2:
    l=lev(t); put(C,t,BANK[rg.integers(90)],rg.uniform(.02,.12)*l,rg.uniform(-.95,.95)); t+=rg.exponential(1/(14+75*l**2))
t=0
while t<D-.1:
    l=lev(t); put(C,t,CLAP[rg.integers(16)],rg.uniform(.02,.09)*l,rg.uniform(-.9,.9)); t+=rg.exponential(1/(8+70*max(0,l-.5)))
W=np.stack([bp(rg.standard_normal(N),220,2100) for _ in(0,1)],1); W/=W.std(); L=lev(np.arange(N)/SR); C+=W*(.028*L*(1+.12*np.sin(2*np.pi*.7*np.arange(N)/SR)))[:,None]
SH=True
# big reactions
def swell(at,n,span,vw,lo,hi,d,g):
    for _ in range(n): put(C,at+abs(rg.normal(0,span)),shout(rg.uniform(lo,hi),rg.uniform(.6,1)*d,vw,.06),g*rg.uniform(.3,1),rg.uniform(-.95,.95))
for at,d in((30.25,2.4),(39.1,2.0),(42.88,2.2)): swell(at,70,.14,'o',130,400,d,.07)
swell(49.88,90,.15,'a',140,430,2.6,.07); swell(26.68,40,.12,'o',130,330,1.1,.06); swell(19.4,18,.1,'e',150,350,.6,.05); swell(20.7,24,.1,'e',150,350,.7,.05); swell(38.3,20,.15,'a',150,380,.7,.05)
# chant with claps: ALL-STAR (clap clap clap)
def chant(t0,bars,g):
    for b in range(bars):
        s=t0+b*2.4
        for off,vw,d in((0,'o',.5),(.6,'a',.55)):
            for _ in range(26): put(C,s+off+rg.normal(0,.025),shout(rg.choice([110,123,147,165,220,247])*rg.uniform(.97,1.03),d,vw,.02),g*rg.uniform(.4,1),rg.uniform(-.9,.9))
        for off in(1.2,1.5,1.8):
            for _ in range(45): put(C,s+off+rg.normal(0,.018),CLAP[rg.integers(16)],g*rg.uniform(.6,1.8),rg.uniform(-.9,.9))
        for off in(0,.6,1.2,1.5,1.8): d=.35; put(C,s+off,np.sin(2*np.pi*np.cumsum(62+70*np.exp(-T(d)*30))/SR)*np.exp(-T(d)*9),g*4.2,-.3)
SH=False; chant(13.2,3,.045); SH=True; chant(13.8,1,.05); chant(21.6,1,.045); chant(33.0,1,.045); chant(45.0,1,.05); chant(52.2,2,.06)
def horn(f,d): t=T(d); s=sum(np.tanh(3*np.sin(2*np.pi*f*r*t*(1+.002*np.sin(31*t))))*a for r,a in((1,1),(1.26,.7),(1.5,.5))); return bp(s,300,4500)*np.minimum(1,t/.02)*np.minimum(1,(d-t)/.05)
for at,f,d,p in((1.0,466,.5,.7),(14.2,440,.7,-.7),(30.7,466,.9,.8),(31.8,440,.5,-.6),(39.6,440,.7,-.8),(43.4,466,.9,.7),(50.4,440,.4,-.7),(50.9,440,1.0,-.7),(51.6,494,.8,.75),(56.9,466,.7,.6)): put(C,at,horn(f,d),.045,p)
def fw(d): t=T(d); f=rg.uniform(2300,2900)*(1+.12*np.sin(np.pi*t/d)); return np.sin(2*np.pi*np.cumsum(f)/SR)*np.sin(np.pi*t/d)**.5
for at in(.9,13.9,14.8,19.7,30.6,31.0,33.6,39.5,43.3,43.9,46.1,50.2,50.7,51.9,53.6,55.3,56.2): put(C,at,fw(rg.uniform(.25,.6)),.035,rg.uniform(-.9,.9))
def rev(x,s=1.7):
    n=int(s*SR); o=[]
    for c in(0,1): ir=rg.standard_normal(n)*np.exp(-np.arange(n)/SR*4); ir/=np.sqrt((ir**2).sum()); L_=N+n; o.append(np.fft.irfft(np.fft.rfft(x[:,c],L_)*np.fft.rfft(ir,L_),L_)[:N])
    return bp(np.stack(o,1),200,5500)
C=C*.75+rev(C)*.7
if len(sys.argv)>1: # real stadium recording leads, the synthetic voices support it
    r=rd(sys.argv[1]); r=bp(r,110,12000); PICK=eval(open('out/pick.txt').read()) # [(source s, place s, length s, gain)]
    Z=np.zeros((N,2))
    for a,t0,d,g in PICK:
        s=r[int(a*SR):int((a+d)*SR)].copy(); s/=s.std()+1e-9; f=min(int(.6*SR),len(s)//3); e=np.ones(len(s)); fi=int(.1*SR) if g>1 else f; e[:fi]=np.linspace(0,1,fi)**.5; e[-f:]=np.linspace(1,0,f)**.5; put(Z,t0,s*e[:,None],g)
    C=C*.5+Z*.06*np.clip(L,.5,1.5)[:,None]
M=rd('out/a.wav'); K=np.fft.rfftfreq(N,1/SR); sh=(1-.5*np.exp(-(K/140)**2))*(1+.7/(1+(2500/np.maximum(K,1))**2)); M=np.fft.irfft(np.fft.rfft(M[:N],axis=0)*sh[:,None],N,axis=0)
rms=lambda x:np.sqrt((x**2).mean())
sp=np.abs(V).max(1); act=sp>.02; vr=np.sqrt((V[act]**2).mean()); V*=.2/vr
e=np.maximum.reduceat(np.abs(V).max(1),np.arange(0,N,480)); e=(e>.03).astype(float); h=np.concatenate([np.linspace(0,1,8),np.ones(26)]); e=np.convolve(e,np.ones(30),'full')[8:8+len(e)]>0; e=np.convolve(e,np.ones(14)/14,'same'); duck=np.interp(np.arange(N),np.arange(len(e))*480,e)[:,None]
M*=.085/rms(M); C*=.075/rms(C); mus=M*(1-.62*duck); cro=C*(1-.33*duck)
V=np.tanh(V*1.25)/1.1
mx=mus+cro+V; f=np.ones(N); k=int(.7*SR); f[-k:]=np.linspace(1,0,k)
mx=np.tanh(mx*f[:,None]*1.05); 
def wr(p,x): w=wave.open(p,'wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(x,-1,1)*32767).astype('<i2').tobytes())
wr('out/mix.wav',mx*.95/max(1,np.abs(mx).max())); wr('out/crowd.wav',cro*3)
print('voice over bed dB while speaking:',round(20*np.log10(rms(V[duck[:,0]>.9])/rms((mus+cro)[duck[:,0]>.9])),1))
