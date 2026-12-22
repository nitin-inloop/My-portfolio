from panels import *
"""The third panel: an eagle seen from above, engraved like the eye. Every feather is its own
piece, laid on a wing that bends in space, so the wingbeat runs from the shoulder out to the
fingertips. It glides while the others have the stage, and flies on its own beat, 8s to 12s."""
MINT,GRN=rgb('#86dfa3'),rgb('#2f7a52')
SS=2
def rule(phase,p,D): t=np.abs(((phase+.5)%1)-.5)*2; return np.clip((D-t)*p/2+.5,0,1)*np.clip(D*p,0,1)
def spline(P,n=10):
    P=np.float32(P); Q=np.vstack([2*P[0]-P[1],P,2*P[-1]-P[-2]]); u=np.linspace(0,1,n,endpoint=False)[:,None]; o=[]
    for a,b,c,d in zip(Q,Q[1:],Q[2:],Q[3:]): o.append(.5*((2*b)+(-a+c)*u+(2*a-5*b+4*c-d)*u*u+(-a+3*b-3*c+d)*u**3))
    return np.vstack(o+[P[-1:]])
U=np.linspace(0,1,15)
class Feather:                                       # flat: root, direction in degrees (0 out along the wing, -90 back), length, width
    def __init__(s,b,ang,L,w,bend=0,lead=.40,tip=.70,kind='scale',lay=0,fold=0.):
        s.b=np.float32(b); s.L,s.kind,s.lay,s.fold=L,kind,lay,fold; a=np.radians(ang+bend*U); d=np.stack([np.cos(a),np.sin(a)],1); step=L/(len(U)-1); c=np.vstack([[0,0],np.cumsum((d[1:]+d[:-1])/2*step,0)]); n=np.stack([-d[:,1],d[:,0]],1)
        W=w*np.minimum(1,.30+.70*np.clip(U/.30,0,1)**.8)*np.sqrt(np.clip(1-(np.clip(U-tip,0,1)/(1-tip))**2.2,0,1)); s.c,s.n,s.W,s.lead=c,n,W,lead; s.w=w
    def at(s,u,o):                                   # u along the shaft, o across it: +1 the leading edge, -1 the trailing one
        f=lambda v:np.interp(u,U,v); c=np.stack([f(s.c[:,0]),f(s.c[:,1])],-1); n=np.stack([f(s.n[:,0]),f(s.n[:,1])],-1); w=f(s.W)*np.where(np.asarray(o)>0,s.lead*2,(1-s.lead)*2)*o*.5; return s.b+c+n*w[...,None]
def wing():
    F=[]; q=lambda a,b,n:np.linspace(a,b,n)
    an=[13,3,-7,-18,-30,-42,-54,-65,-75,-84]; ln=[.47,.54,.565,.545,.50,.445,.41,.385,.37,.36]
    for i in range(10): F.append(Feather((.72-.026*i,.155-.0095*i),an[i],ln[i],.080,bend=-7+i*.4,lead=.30,tip=.80 if i>5 else .74,kind='primary',fold=1-.075*i))
    for i,x in enumerate(q(.455,.10,13)): F.append(Feather((x,.06-.03*(i/12)),-86-9*(i/12),.355-.055*(i/12)**2+.010*np.sin(i),.070,bend=-4,lead=.40,tip=.82,kind='second'))
    for i,x in enumerate(q(.735,.10,24)): t=i/23; F.append(Feather((x,.165-.10*np.clip((.74-x)/.28,0,1)-.02*t),-18-66*np.clip((.74-x)/.26,0,1)**.8-8*t,.185-.02*t,.050,bend=-5,tip=.72,kind='greater',lay=1,fold=.75*np.clip((x-.44)/.2,0,1)))
    for r,(L,w,n,y,k) in enumerate(((.125,.043,24,.040,'middle'),(.092,.036,26,.072,'less'),(.078,.032,27,.100,'less'),(.064,.028,28,.125,'less'),(.050,.024,28,.146,'less'))):
        for i,x in enumerate(q(.735-.008*r,.075,n)):
            j=np.clip((x-.075)/.66,0,1); lead=.13+.115*np.exp(-((x-.46)/.17)**2)+.035*np.clip((x-.5)/.2,0,1); top=lead-.012; y0=(.06-.03*(1-j))+(top-(.06-.03*(1-j)))*(y/.146)
            F.append(Feather((x+(r%2)*.011,y0),-26-56*np.clip((.75-x)/.27,0,1)**.8-6*(1-j),L,w,bend=-6,tip=.55,kind=k,lay=2+r,fold=.6*np.clip((x-.44)/.2,0,1)))
    for i in range(3): F.append(Feather((.555-.02*i,.222-.012*i),-6-9*i,.15-.02*i,.034,bend=-10,lead=.35,kind='middle',lay=8,fold=.4))
    return F
def tail():
    o=[]
    for i in(-5.5,5.5,-4.5,4.5,-3.5,3.5,-2.5,2.5,-1.5,1.5,-.5,.5): o.append(Feather((i*.011,-.27),-90+i*6.6,.40-.004*i*i*.6,.072,bend=i*.5,lead=.5,tip=.86,kind='tail'))
    return o
def trunk():
    o=[]
    for r,y in enumerate(np.linspace(-.335,.135,13)):
        w=np.interp(y,[-.36,-.2,0,.10,.18],[.030,.070,.100,.100,.052]); n=max(3,int(w*2/.030))
        for i in range(n): x=(i+(r%2)*.5-(n-1)/2-.25)*2*w/n; o.append(Feather((x,y+.03),-90+x*170,.082,.036,tip=.5,kind='less' if y<.13 else 'neck'))
    return o
class Eagle:
    def __init__(s,w,h,at,size,pitch=6.4,head=-20,past=()):
        s.w,s.h,s.at,s.z,s.p,s.head,s.past=w,h,np.float32(at),size,pitch,head,past; s.W,s.T,s.B=wing(),tail(),trunk(); s.W.sort(key=lambda f:f.lay)
        s.yy,s.xx=np.mgrid[0:h,0:w].astype(np.float32); rng=np.random.default_rng(9); n=cv2.GaussianBlur(rng.normal(0,1,(h,w)).astype(np.float32),(0,0),.8); s.paper=(1+n/n.std()*.007)[...,None]
    def pose(s,t):
        t%=T; on=float(ease((t-7.5)/.8)*(1-ease((t-10.4)/1.3))); ph=2*np.pi*(t-8.1)/.95; g=2*np.pi*t/4
        arm=(9+3*np.sin(g))*(1-on)+(12+33*np.cos(ph))*on; hand=(8-3*np.sin(g-.6))*(1-on)+(2-34*np.sin(ph-.15))*on*1.0; fold=(4+2*np.sin(g))*(1-on)+(6+16*np.clip(np.sin(ph+.35),-1,1))*on
        up=float(ease((t-7.9)/1.4)*(1-ease((t-10.2)/1.7)))-.05*np.sin(ph)*on
        return dict(arm=arm,hand=hand,fold=max(fold,0),up=up,roll=5*np.sin(2*np.pi*t/12+.6)+9*np.sin(2*np.pi*(t-8)/4)*on,yaw=3*np.sin(2*np.pi*t/6))
    def curve(s,o,side):                             # the wing's section: how far out and how high each point along it sits
        x=np.linspace(0,1.35,80); a=np.radians(o['arm']+side*o['roll'])+np.radians(o['hand'])*ease((x-.34)/.26)+np.radians(o['hand']*.35+7)*np.clip((x-.75)/.5,0,1); d=x[1]-x[0]
        return x,np.cumsum(np.cos(a))*d,np.cumsum(np.sin(a))*d
    def put(s,o,P,side,tab=None):                    # flat bird to panel
        P=np.asarray(P,np.float32); x,y=P[...,0],P[...,1]
        if tab is None: X=x*side; Z=np.zeros_like(x)-side*0
        else: X=side*np.interp(x,tab[0],tab[1]); Z=np.interp(x,tab[0],tab[2])
        e=np.radians(29); k=1+.20*Z; z=s.z*o.get('z',1)*(1+.09*o['up']); th=np.radians(s.head+o['yaw']); X,Y=X*k,y*k
        Xr=X*np.cos(th)-Y*np.sin(th); Yr=X*np.sin(th)+Y*np.cos(th); at=np.float32(o.get('at',s.at)); return np.stack([at[0]+Xr*z,at[1]-(Yr*np.cos(e)*1.10+Z*np.sin(e)+.09*o['up'])*z],-1)*SS
    def poly(s,C,P,col): cv2.fillPoly(C,[np.int32(np.round(P*16))],col.tolist(),cv2.LINE_AA,4)
    def lines(s,C,Ps,w,col): cv2.polylines(C,[np.int32(np.round(p*16)) for p in Ps],False,col.tolist(),max(1,int(round(w*SS*s.k))),cv2.LINE_AA,4)
    def feather(s,C,f,o,side,tab,lit):
        fold=o['fold']*f.fold; R=None
        if fold: a=np.radians(-fold); R=np.float32([[np.cos(a),-np.sin(a)],[np.sin(a),np.cos(a)]]); J=np.float32([.46,.10])
        def put(P):
            P=np.asarray(P,np.float32)
            if R is not None: P=(P-J)@R.T+J
            return s.put(o,P,side,tab)
        u=np.linspace(0,1,17); edge=put(np.vstack([f.at(u,np.ones(17)),f.at(u[::-1],-np.ones(17))])); shaft=put(f.at(np.linspace(0,.97,9),np.zeros(9)))
        px=f.L*s.z*o.get('z',1); n=max(3,int(px/(s.p*(1.05 if f.kind in('second','tail','primary') else .80)))); k=f.kind
        dark=k in('less','middle','neck2'); fill=dict(primary=BONE,second=BONE,tail=BONE,greater=LILAC,middle=INK,less=INK,neck=BONE)[k]; line=BONE if fill is INK else INK
        s.poly(C,edge,fill)
        def bar(a,b,col=INK,wob=.02):
            v=np.linspace(-1,1,9); A=a+wob*np.cos(v*3)-.05*np.abs(v); B=b+wob*np.cos(v*3)-.05*np.abs(v); s.poly(C,put(np.vstack([f.at(np.clip(A,0,1),v),f.at(np.clip(B,0,1),v)[::-1]])),col)
        if k=='primary': bar(.50,1.0); bar(.38,.43); bar(.27,.31)
        if k=='second': bar(.86,.965); bar(.70,.745); bar(.56,.595)
        if k=='tail': bar(.80,.94); bar(.64,.68)
        us=(np.arange(n)+.5)/n*(.96 if k!='less' else .85); g=np.array([0,.5,1.]); th=dict(primary=.95,second=.95,tail=.90,greater=1.0,middle=.85,less=.80,neck=.85)[k]*(1.12-.30*lit)
        if px>14:
            for sg in(1,-1):
                P=f.at(np.clip(us[:,None]+g[None]*(.55*f.w/f.L)+g[None]**2*.02,0,1).ravel(),np.tile(sg*(.04+.92*g),len(us))).reshape(len(us),3,2); Q=put(P.reshape(-1,2)).reshape(len(us),3,2)
                if k=='primary': d=us>.50; s.lines(C,Q[~d],th,INK); s.lines(C,Q[d][::2],.5,BONE*.62)
                elif k in('less','middle'): s.lines(C,Q[us>.42],th*.8,BONE*(.70+.25*lit))
                else: s.lines(C,Q,th,line)
        s.lines(C,[shaft],1.5 if k in('primary','second','tail') else 1.,line if k!='primary' else BONE*.96); 
        if k=='primary': s.lines(C,[shaft[:5]],1.7,INK)
        s.lines(C,[np.vstack([edge,edge[:1]])],1.9 if k in('primary','second','tail') else 1.5,INK)
        if k in('less','middle'): s.lines(C,[put(np.vstack([f.at(u[8:-1],.86*np.ones(8)),f.at(u[8:-1][::-1],-.86*np.ones(8))]))],1.0,BONE*(.80+.2*lit))
    def face(s,C,o):
        r=.086; a=np.radians(52+o['yaw']*2); R=np.float32([[np.cos(a),-np.sin(a)],[np.sin(a),np.cos(a)]]); at=lambda P:s.put(o,(np.float32(P)*r)@R.T+np.float32([.002,.305]),1)
        skull=spline([(-2.5,.55),(-1.5,.98),(-.6,1.10),(.15,1.02),(.75,.74),(1.05,.52)]); beak=np.vstack([spline([(1.02,.56),(1.45,.52),(1.88,.20),(2.02,-.34),(1.93,-.62)]),spline([(1.93,-.62),(1.72,-.22),(1.40,-.16),(1.00,-.20)])]); jaw=spline([(1.02,-.20),(.70,-.58),(.05,-.92),(-.9,-1.30),(-1.7,-1.72),(-2.5,-1.80)])
        P=np.vstack([skull,[(1.02,.2)],jaw]); s.poly(C,at(P),BONE); rng=np.random.default_rng(5); L=[]
        for _ in range(120):
            x=rng.uniform(-2.7,.7); y=rng.uniform(-1-.28*max(-x-.4,0),1)*(1.0-.14*max(x,0)); l=rng.uniform(.35,.75)
            if (x-.42)**2+(y-.22)**2>.16: L.append(at([(x,y),(x-l*.5,y*1.01-.03),(x-l,y*1.04-.02)]))
        s.lines(C,L,.85,INK); s.lines(C,[at(skull)],2.2,INK); s.lines(C,[at(jaw)],2.0,INK)
        for x,y,l in [(-2.3+.12*abs(v+.45),v,.85) for v in np.linspace(-1.75,.75,10)]+[(-2.75+.12*abs(v+.45),v,.75) for v in np.linspace(-1.5,.55,8)]: s.poly(C,at([(x,y+.18),(x-l,y),(x,y-.18)]),BONE); s.lines(C,[at([(x,y+.18),(x-l,y),(x,y-.18)])],1.3,INK)
        s.poly(C,at(beak),LILAC); s.poly(C,at(np.vstack([spline([(1.60,.40),(1.90,.10),(2.02,-.34),(1.93,-.62)]),[(1.76,-.25),(1.66,.0)]])),INK); s.lines(C,[at(np.vstack([beak,beak[:1]]))],2.0,INK); s.lines(C,[at([(1.0,-.18),(.62,-.10)])],1.8,INK); s.lines(C,[at([(1.22,.30),(1.32,.24)])],2.0,INK)
        q=at([(.47,.21)])[0]; e=np.hypot(*(at([(1,0)])[0]-at([(0,0)])[0])); c=tuple(np.int32(np.round(q*16)).tolist())
        for m,col in((.30,INK),(.235,LILAC),(.13,INK)): cv2.circle(C,c,int(m*e*16),col.tolist(),-1,cv2.LINE_AA,4)
        cv2.circle(C,tuple(np.int32(np.round((q+np.float32([.07,-.07])*e)*16)).tolist()),max(8,int(.055*e*16)),WHITE.tolist(),-1,cv2.LINE_AA,4); s.poly(C,at(np.vstack([spline([(-.22,.66),(.25,.62),(.70,.46),(1.06,.24)]),spline([(1.06,.24),(.72,.30),(.38,.42),(.02,.50)])])),INK); s.lines(C,[at([(.62,-.02),(.86,-.06),(1.02,-.02)])],1.5,INK)
    def bird(s,C,o):
        s.k=max(.62,s.z*o.get('z',1)/270); tabs={d:s.curve(o,d) for d in(-1,1)}
        for f in s.T: s.feather(C,f,o,1,None,.8)
        for d in(-1,1):
            lit=np.clip(.62-d*.18-.010*(o['arm']+d*o['roll'])*d,.2,1)
            for f in s.W: s.feather(C,f,o,d,tabs[d],lit)
        for f in s.B: s.feather(C,f,o,1,None,.7)
        s.face(C,o)
    def sil(s,o,sc,off):                             # only its outline, for the shadow
        m=np.zeros((int(s.h*sc),int(s.w*sc)),np.uint8); tabs={d:s.curve(o,d) for d in(-1,1)}; u=np.linspace(0,1,9)
        for F,d,tb in((s.T,1,None),(s.W,-1,tabs[-1]),(s.W,1,tabs[1]),(s.B,1,None)):
            for f in F:
                if f.lay>3: continue
                P=np.vstack([f.at(u,np.ones(9)),f.at(u[::-1],-np.ones(9))]); q=o['fold']*f.fold
                if q: a=np.radians(-q); R=np.float32([[np.cos(a),-np.sin(a)],[np.sin(a),np.cos(a)]]); J=np.float32([.46,.10]); P=(P-J)@R.T+J
                cv2.fillPoly(m,[np.int32(np.round((s.put(o,P,d,tb)/SS+off)*sc*16))],255,cv2.LINE_AA,4)
        return m.astype(np.float32)/255
    def frame(s,t):
        W,H=s.w,s.h; o=s.pose(t); up=max(o['up'],0); sh=s.sil(o,.5,np.float32([-(.10+.10*up),.17+.14*up])*s.z); sh=cv2.resize(cv2.GaussianBlur(sh,(0,0),(.012+.02*up)*s.z*.5+.3),(W,H))
        q=np.abs(((s.yy/s.p)%1)-.5)*2; ln=np.clip((sh*(.60-.10*up)-q)*s.p/2+.5,0,1)*np.clip(sh*4,0,1); G=(MINT*s.paper)*(1-ln[...,None])+GRN*ln[...,None]
        for j,(at,z,dim) in enumerate(s.past,1):
            b=s.pose(t-.24*j); b.update(at=at,z=z); D=np.empty((H*SS,W*SS,3),np.float32); D[:]=MINT; s.bird(D,b); D=cv2.resize(D,(W,H),interpolation=cv2.INTER_AREA).mean(2); d=np.clip(1-D/MINT.mean(),0,1)[...,None]*dim; G=G*(1-d)+GRN*d
        C=cv2.resize(G.astype(np.float32),(W*SS,H*SS),interpolation=cv2.INTER_LINEAR); s.bird(C,o); return cv2.resize(C,(W,H),interpolation=cv2.INTER_AREA)
BROAD=dict(at=(328,306),size=250,head=-26); STRIP=dict(at=(572,128),size=144,pitch=4.6,head=-12,past=(((330,104),.68,.52),((146,78),.48,.36)))
if __name__=='__main__':
    import sys,time
    k=sys.argv[1]; s=Eagle(680,620,**BROAD) if k=='wide' else Eagle(780,232,**STRIP); a=time.time(); f=[s.frame(float(t)) for t in sys.argv[2:]]; print((time.time()-a)/len(f))
    n=3 if k=='wide' else 2; f+=[np.zeros_like(f[0])]*(-len(f)%n); cv2.imwrite(S+f'eagle-{k}.png',np.clip(np.vstack([np.hstack(f[i:i+n]) for i in range(0,len(f),n)])*255,0,255).astype(np.uint8))
