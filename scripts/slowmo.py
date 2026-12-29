"""Optical-flow slow motion. frames: iterator of BGR uint8 arrays at the source rate."""
import cv2,numpy as np
cv2.setNumThreads(1)
def slow(frames,n,speed):
    """yield n frames, each advancing `speed` source frames."""
    it=iter(frames); a=next(it); b=next(it,None); i=0; F=None
    h,w=a.shape[:2]; k=w/540; sm=(540,round(h/k)); gx,gy=np.meshgrid(np.arange(w,dtype=np.float32),np.arange(h,dtype=np.float32))
    dis=cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM); g=lambda x:cv2.cvtColor(cv2.resize(x,sm,interpolation=cv2.INTER_AREA),cv2.COLOR_BGR2GRAY)
    up=lambda f:cv2.resize(f,(w,h),interpolation=cv2.INTER_LINEAR)*k
    for j in range(n):
        p=j*speed
        while b is not None and p>=i+1-1e-6: a,b=b,next(it,None); i+=1; F=None
        t=p-i
        if b is None or t<.02: yield a; continue
        if F is None: ga,gb=g(a),g(b); F=(up(dis.calc(ga,gb,None)),up(dis.calc(gb,ga,None)))
        f,r=F
        A=cv2.remap(a,gx-t*f[...,0],gy-t*f[...,1],cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE)
        B=cv2.remap(b,gx-(1-t)*r[...,0],gy-(1-t)*r[...,1],cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE)
        # where the two warps disagree (occlusion, very fast hands) lean on the nearer frame instead of ghosting
        d=cv2.GaussianBlur(cv2.resize(cv2.absdiff(A,B).max(2),sm,interpolation=cv2.INTER_AREA).astype(np.float32),(0,0),4)
        m=np.clip((d-10)/25,0,1); q=t+(float(t>=.5)-t)*m; q=cv2.resize(q,(w,h))[...,None]
        yield (A*(1-q)+B*q+.5).astype(np.uint8)
