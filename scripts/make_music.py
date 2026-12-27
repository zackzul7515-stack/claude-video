"""Synthesised (royalty-free) 90 BPM music loop, 8 bars = exactly 640 frames at 30 fps."""
import numpy as np,wave
SR=48000; B=SR*2//3; N=B*32; R=np.random.default_rng(4); x=np.zeros(N)
def add(at,s,g):
    i=int(at*B)%N; np.add.at(x,(i+np.arange(len(s)))%N,s*g)      # tails wrap, so the loop is seamless
def t(d): return np.arange(int(d*SR))/SR
hz=lambda m:440*2**((m-69)/12)
a=t(.3); kick=np.sin(2*np.pi*(48*a+5*(1-np.exp(-a*35))))*np.exp(-a*13)
a=t(.16); n=R.normal(size=len(a)); clap=np.diff(n,prepend=0)*np.exp(-a*30)*.6
a=t(.06); shk=np.diff(R.normal(size=len(a)),2,prepend=[0,0])*np.exp(-a*70)*.25
a=t(.22); tab=np.sin(2*np.pi*(170*a+2*(1-np.exp(-a*40))))*np.exp(-a*18)
def mar(m,d=.7):
    a=t(d); f=hz(m); return (np.sin(2*np.pi*f*a)*np.exp(-a*7)+.3*np.sin(8*np.pi*f*a)*np.exp(-a*20))*np.minimum(1,a*400)*np.minimum(1,(d-a)*50)
def bass(m,d=.45):
    a=t(d); f=hz(m); return np.tanh(1.6*np.sin(2*np.pi*f*a))*np.exp(-a*4)*np.minimum(1,a*200)*np.minimum(1,(d-a)*40)
prog=[(45,[69,72,76]),(41,[65,69,72]),(48,[67,72,76]),(43,[67,71,74])]*2
hook=[(0,76),(.75,79),(1.5,81),(2.25,79),(3,76),(3.5,74)]
for b,(r,ch) in enumerate(prog):
    o=b*4
    for k in (0,1.5,2): add(o+k,kick,.75)
    for k in (1,3): add(o+k,clap,.32)
    for k in np.arange(0,4,.5): add(o+k+(.04 if k%1 else 0),shk,.3 if k%1 else .18)
    for k in (.75,2.75,3.5): add(o+k,tab,.35)
    for k,m in ((0,r),(1.5,r),(2.5,r+7),(3.25,r+12)): add(o+k,bass(m),.4)
    for k in (.5,1.5,2.5,3.5):
        for m in ch: add(o+k,mar(m,.4),.1)
    for k,m in hook: add(o+k,mar(m-(2 if b%4==3 and m==81 else 0)+(0 if b<4 else (12 if k==1.5 else 0))),.2)
x=np.tanh(x*1.1); x/=abs(x).max()/.8
w=wave.open('public/music.wav','wb'); w.setparams((1,2,SR,0,'NONE','')); w.writeframes((x*32767).astype('<i2').tobytes())
