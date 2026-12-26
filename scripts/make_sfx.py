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
