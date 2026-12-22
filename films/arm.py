from panels import *
"""The third panel: a robot arm in the blocks world, the old test of a machine that acts.
Drawn in the same engraved lines as the eye. It stacks C on its beat, 8s to 12s, and
takes it down again, slowly, while the neuron has the stage."""
MINT,NIGHT=rgb('#86dfa3'),rgb('#0d0b12')
FACE=dict(A=LILAC,B=BONE,C=INK)
def track(t,*keys):                                  # eased from key to key, still before the first and after the last
    v=keys[0][1]
    for (a,p),(b,q) in zip(keys,keys[1:]):
        if t>=a: v=p+(q-p)*float(ease((t-a)/(b-a)))
    return v
def letter(ch,n):
    m=np.zeros((n*4,n*4),np.float32); w=int(n*.62); L=lambda *p:cv2.polylines(m,[np.int32([(x*n*4,y*n*4) for x,y in p])],False,1.,w,cv2.LINE_AA)
    arc=lambda cx,cy,rx,ry,a,b:L(*[(cx+rx*np.cos(np.radians(q)),cy+ry*np.sin(np.radians(q))) for q in np.linspace(a,b,40)])
    if ch=='A': L((.17,.88),(.5,.13),(.83,.88)); L((.29,.63),(.71,.63))
    if ch=='B': L((.26,.12),(.26,.88)); L((.26,.12),(.52,.12)); arc(.52,.30,.20,.18,-90,90); L((.52,.48),(.26,.48)); L((.52,.48),(.55,.48)); arc(.55,.68,.23,.20,-90,90); L((.55,.88),(.26,.88))
    if ch=='C': arc(.52,.5,.33,.38,-48,-312)
    return cv2.resize(m,(n,n),interpolation=cv2.INTER_AREA)
class Arm:
    def __init__(s,w,h,ground,block,base,shoulder,link,src,dst,thick,pitch=6.6):
        s.w,s.h,s.g,s.b=w,h,ground,block; s.S=np.array([base,shoulder],np.float32); s.l=link; s.src,s.dst=src,dst; s.r=thick; s.p=pitch
        s.yy,s.xx=np.mgrid[0:h,0:w].astype(np.float32); rng=np.random.default_rng(9)
        n=cv2.GaussianBlur(rng.normal(0,1,(h,w)).astype(np.float32),(0,0),.8); s.paper=(1+n/n.std()*.007)[...,None]
        s.let={c:letter(c,int(block*.62)) for c in 'ABC'}; s.back=s.scene()
    # drawing: every piece is a distance field, filled with paper and ruled with ink
    def lines(s,phase,p,D): t=np.abs((phase%1)-.5)*2; return np.clip((D-t)*p/2+.5,0,1)
    def box(s,x0,y0,x1,y1): m=8; return slice(max(0,int(y0-m)),max(0,min(s.h,int(y1+m)))),slice(max(0,int(x0-m)),max(0,min(s.w,int(x1+m))))
    def put(s,C,at,d,ink,fill=BONE,edge=2.6,line=INK):   # d<0 inside
        m=np.clip(.5-d,0,1)[...,None]; e=np.clip(edge+.5+d,0,1)[...,None]; F=fill*(1-ink[...,None])+line*ink[...,None]; C[at]=C[at]*(1-m)+(F*(1-e)+INK*e)*m
    def scene(s):
        C=MINT*s.paper; Y=s.yy-s.g; k=s.b
        D=np.clip(.34+Y/(k*.34),0,1.2); ink=s.lines(Y/(s.p*.95),s.p*.95,D); on=np.clip(Y+.5,0,1); ink=np.where(Y<2.5,1,ink)*on     # the table, ruled closer until it is black
        C=C*(1-on[...,None])+(BONE*(1-ink[...,None])+NIGHT*ink[...,None])*on[...,None]
        return C.astype(np.float32)
    def link(s,C,a,b,ra,rb,slot=False):
        r=max(ra,rb); at=s.box(min(a[0],b[0])-r,min(a[1],b[1])-r,max(a[0],b[0])+r,max(a[1],b[1])+r); X,Y=s.xx[at]-a[0],s.yy[at]-a[1]
        e=b-a; L=float(np.hypot(*e)); e=e/L; n=np.array([-e[1],e[0]]); n=n if n[1]+.4*n[0]>0 else -n; u=X*e[0]+Y*e[1]; v=X*n[0]+Y*n[1]; q=np.clip(u/L,0,1); rr=ra+(rb-ra)*q
        d=np.hypot(u-q*L,v)-rr; z=v/rr; D=.07+.80*ease((z-.02)/.98)**1.25+.22*ease((-z-.62)/.38)
        ink=s.lines(v/(s.p*.86)+.25,s.p*.86,D)
        if slot: g=np.abs(v)-rr*.30; o=np.maximum(g,np.maximum(L*.27-u,u-L*.73)); o=np.where(u<L*.27,np.hypot(u-L*.27,v)-rr*.30,np.where(u>L*.73,np.hypot(u-L*.73,v)-rr*.30,o)); ink=np.maximum(ink*np.clip(o-1.5,0,1),np.clip(1-o,0,1))
        s.put(C,at,d,ink)
    def joint(s,C,c,r,hub=True):
        at=s.box(c[0]-r,c[1]-r,c[0]+r,c[1]+r); X,Y=s.xx[at]-c[0],s.yy[at]-c[1]; R=np.hypot(X,Y); q=R/r; th=np.arctan2(Y,X); li=np.cos(th-np.radians(52))
        n=int(r*1.05); ink=s.lines(th/(2*np.pi)*n,np.maximum(2*np.pi*R/n,2.2),np.clip(.34+.34*li,.05,.9))*(q>.50); inner=s.lines(R/(s.p*.8),s.p*.8,np.clip(.20+.30*li,.05,.8))*(q<=.50)
        ink=np.maximum(ink,inner); ink=np.maximum(ink,np.clip(1.9-np.abs(R-r*.52),0,1))
        if hub: ink=np.maximum(ink,np.clip(r*.24-R+.5,0,1)); ink=ink*(1-np.clip(r*.085-np.hypot(X+r*.07,Y+r*.07)+.5,0,1))
        s.put(C,at,R-r,ink,edge=3.2)
    def rect(s,C,x0,y0,x1,y1,D,fill=BONE,rad=3,across=True,edge=2.4):
        at=s.box(x0,y0,x1,y1); X,Y=s.xx[at],s.yy[at]; a=np.abs(X-(x0+x1)/2)-(x1-x0)/2+rad; b=np.abs(Y-(y0+y1)/2)-(y1-y0)/2+rad
        d=np.hypot(np.maximum(a,0),np.maximum(b,0))+np.minimum(np.maximum(a,b),0)-rad; q=(X-x0)/(x1-x0)
        s.put(C,at,d,s.lines((X if across else Y)/(s.p*.8),s.p*.8,D(q) if callable(D) else D),fill,edge)
    def quad(s,C,P,phase,D,fill,line=INK):
        P=np.array(P,np.float32); at=s.box(*P.min(0),*P.max(0)); m=np.zeros((at[0].stop-at[0].start,at[1].stop-at[1].start),np.float32); o=np.array([at[1].start,at[0].start])
        cv2.fillPoly(m,[np.int32((P-o)*16)],1.,cv2.LINE_AA,4); e=np.zeros_like(m); cv2.polylines(e,[np.int32((P-o)*16)],True,1.,max(2,int(s.b*.032)),cv2.LINE_AA,4)
        ink=s.lines(phase(s.xx[at],s.yy[at])/(s.p*.8),s.p*.8,D)*m; m=np.maximum(m,e); F=fill*(1-ink[...,None])+line*ink[...,None]; F=F*(1-e[...,None])+INK*e[...,None]; C[at]=C[at]*(1-m[...,None])+F*m[...,None]
    def block(s,C,x,y,ch):                           # x the middle, y the foot
        b=s.b; o=b*.20; f=FACE[ch]; dark=ch=='C'; ln=BONE if dark else INK; x0,x1,y0=x-b/2,x+b/2,y-b
        s.quad(C,[(x1,y0),(x1+o,y0-o*.72),(x1+o,y-o*.72),(x1,y)],lambda X,Y:X,.30 if dark else .62,f,ln); s.quad(C,[(x0,y0),(x0+o,y0-o*.72),(x1+o,y0-o*.72),(x1,y0)],lambda X,Y:Y,.45 if dark else .22,f,ln)
        at=s.box(x0,y0,x1,y); X,Y=s.xx[at],s.yy[at]; d=np.maximum(np.abs(X-x),np.abs(Y-(y0+y)/2))-b/2; i=-d/b
        D=np.where(i<.10,.20+.30*ease(((X-x)+(Y-(y0+y)/2))/b+.3),0.); ink=s.lines((X+Y)/(s.p*1.0),s.p*.72,D)*(i<.10); ink=np.maximum(ink,np.clip(1.7-np.abs(d+b*.10),0,1))
        n=s.let[ch].shape[0]; M=np.float32([[1,0,x-n/2-at[1].start],[0,1,(y0+y)/2-n/2-at[0].start]]); ink=np.maximum(ink,cv2.warpAffine(s.let[ch],M,(X.shape[1],X.shape[0]),flags=cv2.INTER_LINEAR))
        s.put(C,at,d,np.clip(ink,0,1),f,max(2,s.b*.032),ln)
    # movement
    def plan(s,t):
        t=t%T; b,g=s.b,s.g; low=g-b*.56; high=g-2*b-b*.56; up=min(high-b*.62,low); rest=(s.src+(s.dst-s.src)*.12,g-2.25*b); a,z=s.src,s.dst
        x=track(t,(.7,rest[0]),(1.55,z),(2.35,z),(3.5,a),(4.3,a),(5.3,rest[0]),(7.75,rest[0]),(8.25,a),(8.95,a),(9.75,z),(10.6,z),(11.55,rest[0]))
        y=track(t,(.2,rest[1]),(1.0,up),(1.4,up),(1.95,high),(2.15,high),(2.6,up),(3.0,up),(3.8,low),(4.0,low),(4.6,rest[1]-b*.2),(5.5,rest[1]),(7.75,rest[1]),(8.45,low),(8.65,low),(9.2,up),(9.55,up),(10.1,high),(10.35,high),(10.8,up),(11.1,up),(11.9,rest[1]))
        grip=track(t,(1.7,1.),(2.05,0.),(3.8,0.),(4.05,1.),(8.4,1.),(8.6,0.),(10.12,0.),(10.32,1.))
        idle=ease((t-5.4)/.6)*(1-ease((t-7.2)/.5)); y+=np.sin((t-5.4)*np.pi*1.1)*b*.035*idle
        held=2.0<t<3.92 or 8.6<t<10.12; on_top=t<=2.0 or t>=10.12
        c=(x,y+b*.56) if held else ((z,g-2*b) if on_top else (a,g))
        return np.array([x,y],np.float32),grip,c
    def bones(s,t):                                  # y is the middle of the block; the wrist sits above the hand
        p,grip,c=s.plan(t); W=p-np.array([0,s.b*1.12],np.float32); v=W-s.S; D=float(np.hypot(*v)); D_=min(D,2*s.l-1); m=s.S+v*.5; n=np.array([v[1],-v[0]])/D; n=n if n[1]<0 else -n
        return s.S,m+n*float(np.sqrt(max(s.l**2-(D_/2)**2,0))),W,p,grip,c
    def frame(s,t):
        C=s.back.copy(); S0,E,W,p,grip,c=s.bones(t); b,r=s.b,s.r
        # where it has just been, thinner and thinner, as on the runner's plate
        P=s.box(0,0,s.w,s.h); tr=np.zeros((s.h,s.w),np.float32)
        for j in range(12,0,-1):
            o=s.bones(t-j*.075); far=np.hypot(*(o[2]-W)); 
            if far<r*.5: continue
            g=np.zeros_like(tr); Q=np.int32([np.array(q)*16 for q in o[:3]]); cv2.polylines(g,[Q],False,1.,max(1,int(r*.10)),cv2.LINE_AA,4)
            for q,k in zip(o[1:3],(.36,.26)): cv2.circle(g,(int(q[0]*16),int(q[1]*16)),int(r*k*16),1.,max(1,int(r*.08)),cv2.LINE_AA,4)
            tr=np.maximum(tr,g*(.62*.87**j))
        C=C*(1-tr[...,None])+INK*tr[...,None]
        s.block(C,s.dst,s.g,'A'); s.block(C,s.dst,s.g-b,'B')
        # pedestal
        x,y=s.S; s.rect(C,x-r*1.75,s.g-r*.62,x+r*1.75,s.g+2,lambda q:.16+.62*ease((q-.35)/.65),rad=4,edge=3); s.quad(C,[(x-r*.98,y),(x+r*.98,y),(x+r*1.30,s.g-r*.60),(x-r*1.30,s.g-r*.60)],lambda X,Y:X,.34,BONE)
        s.block(C,*c,'C')
        # the hand, open or closed on the block
        half=b*.5+grip*b*.19; ft=p[1]-b*.42; fb=p[1]+b*.20; th=b*.16; pr=b*.5+b*.38
        s.rect(C,W[0]-b*.12,W[1],W[0]+b*.12,ft-b*.12,lambda q:.12+.7*ease((q-.3)/.7),rad=2)
        s.rect(C,W[0]-pr,ft-b*.24,W[0]+pr,ft-b*.02,lambda q:.14+.5*ease((q-.5)/.5),rad=b*.06,edge=2.8)
        for sg in(-1,1): xx=W[0]+sg*(half+th/2); s.rect(C,xx-th/2,ft-b*.06,xx+th/2,fb,.50 if sg>0 else .16,rad=3,edge=2.6)
        s.link(C,E,W,r*.74,r*.54); s.link(C,S0,E,r*.98,r*.80,slot=True); s.joint(C,S0,r*1.30); s.joint(C,E,r*1.02); s.joint(C,W,r*.72)
        # it is down: a few short strokes, once
        q=(t-10.12)/.42
        if 0<=q<1:
            y0=s.g-2*b
            for sg in(-1,1):
                for a in(-26,0,26):
                    e=np.array([np.cos(np.radians(a))*sg,np.sin(np.radians(a))]); o=np.array([s.dst+(b*.08 if sg>0 else 0)+sg*b*.62,y0]); k0,k1=b*(.10+.42*q),b*(.10+.42*min(1,q*1.6)+.10); cv2.line(C,tuple(int(v*16) for v in o+e*k0),tuple(int(v*16) for v in o+e*k1),tuple(float(v) for v in INK),max(1,int(b*.035*(1-q*.6))),cv2.LINE_AA,4)
        return np.clip(C,0,1)
WIDE=dict(ground=548,block=104,base=150,shoulder=428,link=262,src=340,dst=544,thick=38)
TALL=dict(ground=226,block=46,base=345,shoulder=184,link=166,src=486,dst=626,thick=19,pitch=5.)
if __name__=='__main__':
    import sys,time
    k=sys.argv[1]; A=Arm(680,700,**WIDE) if k=='wide' else Arm(780,260,**TALL); a=time.time(); fr=[A.frame(float(t)) for t in sys.argv[2:]]; print((time.time()-a)/len(fr))
    n=3 if k=='wide' else 2; fr+=[fr[0]*0]*(-len(fr)%n); cv2.imwrite(S+f'arm-{k}.png',np.clip(np.vstack([np.hstack(fr[i:i+n]) for i in range(0,len(fr),n)])*255,0,255).astype(np.uint8))
