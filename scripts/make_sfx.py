"""Synthesised (royalty-free) sound effects."""
import numpy as np,wave
SR=48000; R=np.random.default_rng(1)
def save(n,x):
    x=x/abs(x).max()*.8; w=wave.open(f'public/{n}.wav','wb'); w.setparams((1,2,SR,0,'NONE','')); w.writeframes((x*32767).astype('<i2').tobytes())
def t(d): return np.arange(int(d*SR))/SR
def lp(x,fc):
    y=np.zeros_like(x);s=0.
    a=1-np.exp(-2*np.pi*np.broadcast_to(fc,x.shape)/SR)
    for i in range(len(x)): s+=a[i]*(x[i]-s); y[i]=s
    return y
a=t(.45); save('whoosh',lp(R.normal(size=len(a)),300+5000*np.sin(np.pi*a/.45)**2)*np.sin(np.pi*a/.45)**2)
a=t(.12); save('pop',np.sin(2*np.pi*(420*a+1800*a**2))*np.exp(-a*32))
a=t(.5); save('stamp',np.sin(2*np.pi*(55*a+6*(1-np.exp(-a*30))))*np.exp(-a*9)+.35*R.normal(size=len(a))*np.exp(-a*60))
a=t(.9); save('ding',sum(g*np.sin(2*np.pi*f*a)*np.exp(-a*d) for f,g,d in((1318,1,5),(2637,.4,8),(3951,.15,12))))
# suspense bed: 4 s, builds up and cuts dead at the end, where "boom" lands
D=4.; a=t(D); u=a/D; m=np.zeros_like(a)
for f in (55,58.3,82.4,110.5): m+=.16*np.sin(2*np.pi*f*a+1.5*np.sin(2*np.pi*.7*a))*(.35+.65*u)           # dissonant drone
k=0.; i=0
while k<D-.05:                                                                                            # accelerating string stabs
    n=int(min(.16,D-k)*SR); b=np.arange(n)/SR; f=220*2**((0,1,0,6)[i%4]/12)*(2 if k>2.6 else 1)
    s=sum(np.sin(2*np.pi*f*h*b)/h for h in range(1,9))*np.exp(-b*20)*np.minimum(1,b*300); j=int(k*SR); m[j:j+n]+=s*(.18+.3*k/D); k+=.25-.11*k/D; i+=1
k=0.
while k<D-.3:                                                                                             # heartbeat
    for o,g in ((0,.9),(.16,.6)):
        j=int((k+o)*SR); n=min(int(.2*SR),len(a)-j); b=np.arange(n)/SR; m[j:j+n]+=g*np.sin(2*np.pi*(52*b+3*(1-np.exp(-b*40))))*np.exp(-b*16)
    k+=.75-.25*k/D
m+=lp(R.normal(size=len(a)),200+5000*u**3)*u**2*1.3+.22*np.sin(2*np.pi*(200*a+110*a**2))*u**2.5            # riser
n=int(.01*SR); m[-n:]*=np.linspace(1,0,n); save('suspense',np.tanh(m*.9))
a=t(1.6); save('boom',np.tanh(2.2*np.sin(2*np.pi*(38*a+7*(1-np.exp(-a*18))))*np.exp(-a*3))+.4*lp(R.normal(size=len(a)),900*np.exp(-a*5)+80)*np.exp(-a*5))
