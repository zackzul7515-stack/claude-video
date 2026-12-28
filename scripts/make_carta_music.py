"""Original synthesised gamelan-and-drum score for the Carta video (100 bpm, 25 bars, 60 s)."""
import numpy as np,wave,subprocess,os
SR=44100;R=np.random.default_rng(7);B=.6;L=60;N=L*SR
mix=np.zeros((N+SR*8,2))
def add(x,at,g=1,pan=0):
    i=int(at*SR);j=min(len(mix),i+len(x))
    mix[i:j,0]+=x[:j-i]*g*(1-pan)**.5;mix[i:j,1]+=x[:j-i]*g*(1+pan)**.5
T=lambda d:np.arange(int(d*SR))/SR
def gong(f=62,d=7):
    a=T(d);return sum(g*np.sin(2*np.pi*f*r*a+.5*np.sin(2*np.pi*2.1*a))*np.exp(-a*k) for r,g,k in((1,1,.6),(1.51,.5,.9),(2.02,.55,1.1),(2.74,.3,1.6),(3.9,.2,2.4),(5.3,.12,4)))*(1-np.exp(-a*90))
def metal(f,d=1.6):
    a=T(d);return sum(g*np.sin(2*np.pi*f*r*a)*np.exp(-a*k) for r,g,k in((1,1,3),(1.006,.6,3),(2.76,.3,8),(5.4,.12,16)))*(1-np.exp(-a*900))
def drum(f,d=.5,n=.25,k=9):
    a=T(d);return np.sin(2*np.pi*(f*a+f*.03*(1-np.exp(-a*35))))*np.exp(-a*k)+n*R.normal(size=len(a))*np.exp(-a*70)
def pad(fs,d):
    a=T(d);e=np.minimum(1,a/.5)*np.minimum(1,(d-a)/.6);x=0
    for f in fs:
        for det in(.997,1.003): x=x+sum(np.sin(2*np.pi*f*det*h*a+h)/h**1.6 for h in range(1,7))
    return x*e*(1+.04*np.sin(2*np.pi*5*a))
m=lambda n:440*2**((n-69)/12)
low,tak,slap=drum(68,.7,.15,6),drum(210,.22,.6,20),drum(135,.35,.4,12)
ch=[(38,50,57,62),(38,50,57,65),(34,46,53,62),(41,48,53,60),(43,50,55,62),(45,52,57,61)]
scale=[62,65,67,69,72,74,77,79]
for b in range(25):
    t=b*4*B;c=ch[[0,1,2,3,0,4,2,5][b%8]] if b<23 else ch[0]
    build=.5 if b<2 else .75 if b<12 else 1
    add(pad([m(n) for n in c],4*B+.5),t,.05*build)
    if b>=18: add(pad([m(n+12) for n in c[1:]],4*B+.5),t,.03)
    if 24>b>=2:
        for s,(d,g) in {0:(low,.9),3:(tak,.3),4:(slap,.5),6:(low,.6),7:(tak,.35),8:(low,.8),10:(tak,.35),11:(tak,.25),12:(slap,.6),14:(tak,.4),15:(tak,.3)}.items(): add(d,t+s*B/4,g*.55*build,.25 if d is tak else 0)
        if b>=12:
            for s in range(16): add(tak,t+s*B/4,.09,-.5)
    if 24>b>=1:
        for s in range(8):
            n=scale[[0,3,4,3,5,4,3,1, 2,4,5,4,6,5,4,3][(s+8*(b%2))]]
            add(metal(m(n)),t+s*B/2,.13*build,.45*(-1)**s)
            if b>=12: add(metal(m(n+12),.8),t+s*B/2+B/4,.05,-.45*(-1)**s)
# gong and big drum on every reveal (same bar list as src/carta/data.ts)
t=0
for i,k in enumerate([2]+[2]*5+[1.5]*4+[5,2]):
    big=i in(0,1,10,11);add(gong(),t+(.1 if i==0 else 0),.55 if big else .3);add(low,t,.7)
    if i:
        for q in range(6): add(slap,t-(6-q)*B/6,.05+.05*q)
    t+=k*4*B
d=int(.09*SR)  # hall echo
for r in range(1,6): mix[d*r:]+=mix[:-d*r,::-1]*.16/r
mix=mix[:N];mix[-int(1.5*SR):]*=np.linspace(1,0,int(1.5*SR))[:,None]
mix=np.tanh(mix/np.abs(mix).max()*1.8);w=wave.open('/tmp/carta_music.wav','wb');w.setparams((2,2,SR,0,'NONE',''));w.writeframes((mix*.88*32767).astype('<i2').tobytes());w.close()
subprocess.run('ffmpeg -v error -y -i /tmp/carta_music.wav -af loudnorm=I=-14:TP=-1.5 -ar 44100 -b:a 192k public/carta/music.mp3',shell=True,check=True);os.remove('/tmp/carta_music.wav')
