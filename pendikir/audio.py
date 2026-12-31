# Original soundtrack: dikir-barat flavoured percussion, chant and match effects, all synthesised.
import numpy as np, wave
SR=48000; D=70.2; N=int(SR*D); B=.6; rg=np.random.default_rng(7)
mus=np.zeros((N,2)); fx=np.zeros((N,2))
X=lambda t:t if t<12.75 and t!=11.15 else t+2.4 if t<33.5 else t+14.4  # old cue time -> new cut
Y=lambda t:t if t<13.3 else t+9.6  # the longer roll call
def put(bus,t,s,g=1,pan=0,raw=0):
    if bus is fx and raw<2: t=Y(t if raw else X(t))
    if t>=2.7 and raw<3: t+=2.4  # longer logo opening
    i=int(t*SR)
    if i>=N or i<0: return
    s=s[:N-i]; bus[i:i+len(s),0]+=s*g*np.sqrt((1-pan)/2)*1.4; bus[i:i+len(s),1]+=s*g*np.sqrt((1+pan)/2)*1.4
T=lambda d:np.arange(int(d*SR))/SR
def bp(x,lo,hi):
    X=np.fft.rfft(x); f=np.fft.rfftfreq(len(x),1/SR); m=1/(1+(f/hi)**6)*(1-1/(1+(f/max(lo,1))**6)); return np.fft.irfft(X*m,len(x))
nz=lambda d:rg.standard_normal(int(d*SR))
def drum(f0,f1,d,click=.4,n=.2):
    t=T(d); ph=2*np.pi*np.cumsum(f1+(f0-f1)*np.exp(-t*38))/SR
    s=np.sin(ph)*np.exp(-t*5/d)+.35*np.sin(ph*1.59)*np.exp(-t*11/d)
    return s+n*bp(nz(d),300,3500)*np.exp(-t*30)+click*bp(nz(d),1500,8000)*np.exp(-t*160)
ibu=drum(150,72,.6); anak=drum(420,255,.22,.7,.35); slap=drum(700,480,.12,1.0,.6); kick_=drum(170,48,.45,.6,.1)
def metal(f,d,parts,dec):
    t=T(d); return sum(a*np.sin(2*np.pi*f*p*t+i)*np.exp(-t*dec*(1+i*.5)) for i,(p,a) in enumerate(parts))
gong=metal(88,3.5,[(1,1),(1.52,.6),(2.01,.5),(2.74,.35),(3.6,.2),(5.1,.12)],1.1)*np.minimum(1,T(3.5)*60)
canang=metal(620,.5,[(1,1),(2.71,.4),(4.9,.2)],8)
def clap():
    s=np.zeros(int(.25*SR)); t=T(.25)
    for o in rg.uniform(0,.018,9):
        i=int(o*SR); e=np.exp(-t*rg.uniform(45,80)); s[i:]+=(bp(nz(.25),900,rg.uniform(2500,5000))*e)[:len(s)-i]*rg.uniform(.5,1)
    return s*.5
shaker=bp(nz(.09),5000,14000)*np.exp(-T(.09)*45)
def voices(f,d,vow='o',n=9):  # male-choir unison through vowel formants
    t=T(d); s=np.zeros(len(t))
    for _ in range(n):
        ff=f*2**(rg.normal(0,.09)/12)*(1+.006*np.sin(2*np.pi*rg.uniform(4.5,6)*t+rg.uniform(0,6)))
        s+=((np.cumsum(ff)/SR+rg.random())%1)*2-1
    F={'o':[(480,90,1),(880,110,.55),(2500,200,.1)],'a':[(740,110,1),(1180,130,.6),(2600,220,.18)],'e':[(480,90,1),(1850,160,.45),(2600,200,.2)]}[vow]
    X=np.fft.rfft(s); fr=np.fft.rfftfreq(len(s),1/SR); H=sum(a*np.exp(-((fr-c)/w)**2/2) for c,w,a in F)+.02*np.exp(-fr/3000)
    y=np.fft.irfft(X*H,len(s)); e=np.minimum(1,t/.04)*np.minimum(1,(d-t)/.09); y*=e; return y/np.abs(y).max()
def brass(f,d):
    t=T(d); s=sum(np.sin(2*np.pi*f*k*(1+.0015*j)*t)/k**1.15*np.minimum(1,t/(.012*k)) for k in range(1,12) for j in(-1,1)); return s/6*np.minimum(1,(d-t)/.06)*np.exp(-t*1.2)
def bass(f,d): t=T(d); return np.tanh(1.8*np.sin(2*np.pi*f*t)+.5*np.sin(4*np.pi*f*t))*np.exp(-t*3)*np.minimum(1,t*200)*np.minimum(1,(d-t)/.03)
hz=lambda m:440*2**((m-69)/12)
NB=int(round((D-2.4)/B))
SLOW=[(38.6/B,39/B)]
for b in range(5,NB-2):
    t=b*B; bar=b%4; dikir=99<=b; hush=61<=b<63.8 # hold back before the bicycle strike
    if 95<=b<99:  # drum roll before the lift
        for k in range(8): put(mus,t+k*B/8,anak,.10+.018*((b-95)*8+k),.2)
        put(mus,t,ibu,.5); continue
    if hush: put(mus,t,ibu,.55); continue
    put(mus,t,kick_,.75); put(mus,t,ibu,.6 if bar in(0,2) else .3,-.2)
    for o,s,g in [(.25,anak,.28),(.5,slap,.34),(.75,anak,.38)]: put(mus,t+o*B,s,g,.3)
    if bar==3: put(mus,t+.625*B,anak,.3,-.3); put(mus,t+.875*B,slap,.3,.3)
    if bar==0: put(mus,t,gong,.42)
    put(mus,t+.5*B,canang,.10,.5); 
    for k in range(4): put(mus,t+k*B/4,shaker,.10+.06*(k==2),-.5)
    if bar in(1,3) or dikir: put(mus,t,clap(),.8,.1)
    root=[45,45,41,43][(b//4)%4]
    put(mus,t,bass(hz(root-12+12*(root<41)),B*.45),.36); put(mus,t+.75*B,bass(hz(root),B*.22),.25)
put(mus,.8,gong,.9); put(mus,.8,kick_,1)
for i in range(28): put(mus,1.2+i*B/4,anak,.08+.012*i,.2,3)
# melody, A minor pentatonic
RIFF=[(0,69,.5),(.5,69,.25),(1,72,.5),(1.5,74,.5),(2,76,1),(3,74,.5),(3.5,72,.5),(4,74,.5),(4.5,72,.5),(5,69,.75),(6,67,.5),(6.5,69,1.2)]
for st in (5,13,21,29,43,51,75,83,99,105):
    for o,m,d in RIFF:
        if (st in(51,83,99) and o>=6) or (st+o)>110: continue
        for dm,g in((0,.2),(-12,.17)): put(mus,(st+o)*B,brass(hz(m+dm),d*B),g,-.15)
CH=[(0,57,.9,'o'),(1,60,.45,'a'),(1.5,62,.45,'e'),(2,64,1.4,'o'),(4,62,.45,'a'),(4.5,60,.45,'e'),(5,57,.9,'o'),(6,55,.45,'e'),(6.5,57,1.3,'o')]
def chant(st,g,rep=8):
    for o,m,d,v in CH:
        if o<rep:
            put(mus,(st+o)*B,voices(hz(m),d*B,v),g,-.25); put(mus,(st+o)*B,voices(hz(m-12),d*B,v),g*.7,.25)
chant(67,.4,3); chant(92,.4,3)
for m,g in((45,.3),(57,.26),(64,.22),(69,.22),(73,.16)): put(mus,59.4,brass(hz(m),2.2),g)
put(mus,59.4,gong,.9); put(mus,59.4,kick_,1)
for m in(57,64,69): put(mus,64.48,voices(hz(m),2.6,'a')*np.exp(-T(2.6)*.7),.3)
put(mus,64.48,gong,.9); put(mus,64.48,kick_,1)
# crowd bed
bed=bp(nz(D),250,1800); mod=np.interp(np.arange(N)/SR,[0,5.4]+[v+12 for v in [13,16.9,25.4,26.6,26.9,27.9,28.7,28.9,30.1,30.4,32.4,35.4,38.9,39.2,40.8,42,42.5,42.9,45,47.3,49.6,49.9,53,57,58.2]],[.5,.35,.6,.45,.6,.8,1.1,.5,.35,.9,.9,2.6,1.8,.8,.9,2.4,1.1,.5,.9,2.6,1.6,.7,.6,2.8,1.6,1.1,0])
bed/=bed.std(); 
for c in(0,1): fx[:,c]+=np.roll(bed,c*9000)*mod*.055
def roar(d,g=1):
    t=T(d); s=bp(nz(d),350,2600); s/=s.std(); s*=.16*(1+.25*np.sin(2*np.pi*5*t+np.sin(t*9)))*np.minimum(1,t/.12)*np.exp(-t*2.2/d); return s*g
put(fx,24.3,roar(1.3,.9)); put(fx,27.9,roar(5,1.7),1,-.3); put(fx,27.9,roar(5,1.7),1,.3); put(fx,40.48,roar(3,.9))
for t0,g0 in((39.1,1.5),(42.85,1.7),(49.85,1.9)):
    for p in(-.3,.3): put(fx,t0,roar(4.2,g0),1,p,1)
    for m in(57,60,64): put(fx,t0+.1,voices(hz(m)*1.03,1.4,'o' if t0<49 else 'a',14)*np.exp(-T(1.4)*.9),.36,0,1)
# GOL! shout
for m in(57,60,64): put(fx,28.0,voices(hz(m)*(1+.03),1.5,'o',14)*np.exp(-T(1.5)*.9),.4)
def thump(g=1): return (drum(230,85,.18,.9,.7))*g
for t,g in[(14.55,.9),(22.1,1.1),(23.22,1.1),(26.44,1.4)]: put(fx,t,thump(),g)
for i in range(4): put(fx,19.48+.52*i,thump(),.7,(-.4,.4)[i%2])
for i in range(6): put(fx,16.4+i*.5,thump(),.3)
put(fx,24.3,thump(),1.0); put(fx,24.3,bp(nz(.15),800,4000)*np.exp(-T(.15)*40),.4)
put(fx,27.82,bp(nz(.5),1500,7000)*np.exp(-T(.5)*9),.3)
def swoosh(d,lo=400,hi=5000): t=T(d); return bp(nz(d),lo,hi)*np.sin(np.pi*t/d)**2
for t in(2.75,11.15,13.55,24.35,29.75,32.75,38.8): put(fx,t,swoosh(.5),.3)
for i in range(16):
    t0=3+(i*1.2 if i<14 else 16.8+(i-14)*1.8); put(fx,t0-.05,swoosh(.18,900,7000),.24,.4,2); put(fx,t0+.1,kick_,.35,0,2)
put(fx,30.6,swoosh(1.0,300,2500),.35)
for t,g in((36.95,.8),(38.55,1.3),(41.8,1.4)): put(fx,t,thump(),g,0,1)
for i in range(3): put(fx,35.6+i*.55,thump(),.3,0,1)
for t in(39.05,42.82): put(fx,t,bp(nz(.5),1500,7000)*np.exp(-T(.5)*9),.3,0,1)
for t in(37.55,40.55,44.75): put(fx,t,swoosh(.5),.3,0,1)
for t in(50.0,50.6,51.2,52.1,55.0,55.9): put(fx,t,drum(110,40,.7,.5,.5),.45,rg.uniform(-.6,.6),1); put(fx,t+.12,bp(nz(.8),2500,9000)*np.exp(-T(.8)*5)*(rg.random(int(.8*SR))>.6),.12,0,1)
def whistle(d): t=T(d); f=2950+90*np.sign(np.sin(2*np.pi*34*t)); return np.sin(2*np.pi*np.cumsum(f)/SR)*np.minimum(1,t*120)*np.minimum(1,(d-t)*60)
put(fx,14.02,whistle(.42),.16); 
# slow-motion heartbeat before the strike
for t in(25.35,25.6,26.0,26.22): put(fx,t,drum(90,42,.3,0,0),.9)
put(fx,26.44,gong,.5)
# space
def rev(x):
    n=int(1.1*SR); out=[]
    for c in(0,1):
        ir=rg.standard_normal(n)*np.exp(-np.arange(n)/SR*5.5); ir/=np.sqrt((ir**2).sum()); L=N+n; out.append(np.fft.irfft(np.fft.rfft(x[:,c],L)*np.fft.rfft(ir,L),L)[:N])
    return np.stack(out,1)
mx=mus*.62+rev(mus)*.09+fx*.95+rev(fx)*.07
f=np.ones(N); k=int(.6*SR); f[-k:]=np.linspace(1,0,k); mx*=f[:,None]
mx=np.tanh(mx*.85); mx*=.89/np.abs(mx).max()
w=wave.open('out/a.wav','wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((mx*32767).astype('<i2').tobytes())
