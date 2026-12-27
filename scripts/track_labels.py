"""Follow each food label's anchor through the cut (optical flow) -> src/NAME/labels.json.
edit/NAME-labels.json rows: [text, x, y, label side L/R, label y, first frame of the shot inside the segment]"""
import json,sys,cv2,numpy as np
name=sys.argv[1]; L=json.load(open(f'edit/{name}-labels.json')); T=json.load(open(f'src/{name}/timeline.json'))
S={s['id']:s for s in T['segments']}; cap=cv2.VideoCapture(f'public/{name}-base.mp4'); out={}
first=min(S[k]['from_'] for k in L); G={}
for i in range(T['frames']):
    ok=cap.grab()
    if i>=first and any(S[k]['from_']<=i<S[k]['from_']+S[k]['dur'] for k in L):
        G[i]=cv2.resize(cv2.cvtColor(cap.retrieve()[1],cv2.COLOR_BGR2GRAY),(540,960),interpolation=cv2.INTER_AREA)
for k,rows in L.items():
    out[k]=[]; starts=sorted({r[5] for r in rows})
    for a in starts:                                  # one camera-motion fit per shot, shared by its labels
        end=min([s for s in starts if s>a]+[S[k]['dur']]); f0=S[k]['from_']+a
        q=cv2.goodFeaturesToTrack(G[f0],900,.003,8); base=q.copy(); Ms=[]
        for f in range(f0,f0-a+end):
            if f>f0:
                q2,st,_=cv2.calcOpticalFlowPyrLK(G[f-1],G[f],q,None,winSize=(21,21),maxLevel=3)
                back,sb,_=cv2.calcOpticalFlowPyrLK(G[f],G[f-1],q2,None,winSize=(21,21),maxLevel=3)
                ok=(st.ravel()==1)&(sb.ravel()==1)&(np.abs(back-q).reshape(-1,2).max(1)<1); q,base=q2[ok],base[ok]
            M,inl=cv2.estimateAffinePartial2D(base,q,method=cv2.RANSAC,ransacReprojThreshold=6); Ms.append(M)
        assert inl.sum()>=30 and inl.mean()>.4,(k,int(inl.sum()),len(q))
        for t,x,y,side,ly,_ in [r for r in rows if r[5]==a]:
            path=[[round(float(v)*2,1) for v in M@[x/2,y/2,1]] for M in Ms]
            out[k].append(dict(text=t,side=side,y=ly,at=a,end=end,path=path)); print(k,t,path[0],path[-1],int(inl.sum()))
json.dump(out,open(f'src/{name}/labels.json','w'),ensure_ascii=False)
