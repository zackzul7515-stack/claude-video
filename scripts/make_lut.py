"""Build edit/duson-mv/teal-orange.cube: iPhone HLG/BT.2020 -> graded BT.709 in one step.
Look: teal skies + shadows, deep muted greens, warm orange skin, soft cream highlights."""
import numpy as np,sys
# usage: make_lut.py [bright|moody] [OUT]     moody = dark emerald look, bright = the first, lighter version
look=sys.argv[1] if len(sys.argv)>1 else 'moody'; MOODY=look=='moody'
N=65; out=sys.argv[2] if len(sys.argv)>2 else f"edit/duson-mv/{'emerald-moody' if MOODY else 'teal-orange'}.cube"
g=np.linspace(0,1,N); b,gg,r=np.meshgrid(g,g,g,indexing='ij'); x=np.stack([r,gg,b],-1).reshape(-1,3)
ss=lambda a,b,v:(lambda t:t*t*(3-2*t))(np.clip((v-a)/(b-a),0,1))
# HLG -> scene linear, 1.0 = HLG reference white (75% signal)
a_,b_,c_=.17883277,.28466892,.55991073
L=np.where(x<=.5,x*x/3,(np.exp((x-c_)/a_)+b_)/12)
Y=L@[.2627,.678,.0593]; L=L*(np.maximum(Y,1e-6)**.12)[:,None]; ref=.265**1.12
L/=ref
M=np.array([[1.6605,-.5876,-.0728],[-.1246,1.1329,-.0083],[-.0182,-.1006,1.1187]]); L=L@M.T
# filmic luminance roll-off: keeps window/sky detail instead of clipping
E=.40 if MOODY else .60; L=L*E; Y=np.maximum(L@[.2126,.7152,.0722],1e-6); W=3.3
Yt=Y*(1+Y/W**2)/(1+Y*.62); k=(Yt/Y)[:,None]; mn=L.min(1,keepdims=True); L=np.where(mn<0,Y[:,None]+(L-Y[:,None])*(Y[:,None]/np.maximum(Y[:,None]-mn,1e-9)),L)
L=L*k; mx=L.max(1,keepdims=True); Yk=Yt[:,None]                      # desaturate only what would clip
f=np.where(mx>1,(1-np.minimum(Yk,1))/np.maximum(mx-Yk,1e-9),1); L=np.clip(np.minimum(Yk,1)+(L-Yk)*np.clip(f,0,1),0,1)
v=np.where(L<=.0031308,12.92*L,1.055*L**(1/2.4)-.055)
# ---- hue-selective grade
mx,mn=v.max(1),v.min(1); d=mx-mn; dd=np.maximum(d,1e-6)
h=np.where(mx==v[:,0],((v[:,1]-v[:,2])/dd)%6,np.where(mx==v[:,1],(v[:,2]-v[:,0])/dd+2,(v[:,0]-v[:,1])/dd+4))*60
l=v@[.2126,.7152,.0722]
def table(h,pts):                                                    # periodic, smooth over hue
    p=np.array(pts,float); hh=np.concatenate([p[:,0]-360,p[:,0],p[:,0]+360]); q=np.arange(-360,720.)
    w=np.hanning(61 if MOODY else 25);w/=w.sum()                     # wide = no hard edges between neighbouring hues
    return [np.interp(h,q,np.convolve(np.interp(q,hh,np.tile(p[:,i],3)),w,'same')) for i in(1,2,3)]
#            hue  shift  sat  lum
HUES=[(0,5,.64,.84),(22,-4,.92,1.06),(38,-8,.72,.92),(58,12,.44,.66),(85,38,.50,.44),(115,32,.56,.38),
      (150,12,.72,.47),(180,-6,.95,.74),(205,-22,.85,.86),(230,-42,.65,.78),(270,-20,.40,.8),(320,18,.34,.82)] if MOODY else \
     [(0,7,.80,.94),(22,-4,1.0,1.03),(38,-9,.92,1.0),(58,-12,.62,.86),(85,24,.44,.64),(115,30,.46,.58),
      (150,14,.58,.66),(180,3,.9,.92),(205,-14,1.0,.94),(230,-34,.8,.88),(270,-20,.45,.9),(320,18,.55,.92)]
sh,sa,lu=table(h,HUES)
n=ss(.03,.14,d); h2=(h+sh*n)%360; c=d*(1+(sa-1)*n); nl=ss(.02,.42,d/np.maximum(mx,.12)) if MOODY else n                 # darken by how colourful a pixel is, gradually
l2=l*(1+(lu-1)*nl)
H=h2/60; X=c*(1-abs(H%2-1)); i=H.astype(int)%6; z=0*c
rgb=np.choose(i[:,None],[np.stack(t,-1) for t in((c,X,z),(X,c,z),(z,c,X),(z,X,c),(X,z,c),(c,z,X))])
v=rgb+(l2-rgb@[.2126,.7152,.0722])[:,None]
# ---- contrast curve, matte blacks, split tone
cv=lambda t:np.interp(t,[0,.06,.18,.35,.55,.75,.9,1],[.038,.070,.150,.298,.500,.700,.815,.875])
v=np.clip(v,0,1); v=cv(v); l=v@[.2126,.7152,.0722]
sk=ss(.06,.2,v[:,0]-v[:,2])                                          # protect skin from the teal
s=(1-ss(.05,.62,l))*(1-.7*sk); hi=ss(.45,.95,l)
if MOODY:                                                            # whites drift to cool mint, shadows to emerald
    nt=(1-ss(.10,.30,v.max(1)-v.min(1)))[:,None]
    v=v+s[:,None]*np.array([-.012,.013,.006])+(ss(.25,.7,l)[:,None]*nt)*np.array([-.070,.014,.012])
else: v=v+s[:,None]*np.array([-.020,.016,.013])+hi[:,None]*np.array([.006,.004,-.014])
v=np.clip(v,0,1)
open(out,'w').write(f'TITLE "Teal Orange MV"\nLUT_3D_SIZE {N}\n'+'\n'.join('%.6f %.6f %.6f'%tuple(q) for q in v)+'\n')
