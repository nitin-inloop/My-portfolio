from panels import *
"""The third panel: a butterfly, engraved like a plate from an old book of insects.
Its veins branch like the neuron and its spots look back like the eye. It breathes with
its wings while the others have the stage, and flies on its own beat, 8s to 12s."""
MINT=rgb('#86dfa3')
GRN=rgb('#2f7a52')
def spline(P,n=26):                                  # Catmull-Rom through the points
    P=np.float32(P); Q=np.vstack([2*P[0]-P[1],P,2*P[-1]-P[-2]]); u=np.linspace(0,1,n,endpoint=False)[:,None]; o=[]
    for a,b,c,d in zip(Q,Q[1:],Q[2:],Q[3:]): o.append(.5*((2*b)+(-a+c)*u+(2*a-5*b+4*c-d)*u*u+(-a+3*b-3*c+d)*u**3))
    return np.vstack(o+[P[-1:]])
def rule(phase,p,D): t=np.abs(((phase+.5)%1)-.5)*2; return np.clip((D-t)*p/2+.5,0,1)*np.clip(D*p,0,1)
class Plate:                                         # one wing, spread flat; units: the forewing is about 1.2 long
    X0,Y1,W,H=-.06,1.0,1.16,1.9
    def __init__(s,K,pitch):
        s.K,s.p=K,pitch; s.w,s.h=int(s.W*K),int(s.H*K); yy,xx=np.mgrid[0:s.h,0:s.w].astype(np.float32); s.x=xx/K+s.X0; s.y=s.Y1-yy/K
        rng=np.random.default_rng(3); n=cv2.GaussianBlur(rng.normal(0,1,(s.h,s.w)).astype(np.float32),(0,0),K*.03); s.n=n/n.std()
    def px(s,P): return np.int32(np.round(np.stack([(np.float32(P)[:,0]-s.X0)*s.K,(s.Y1-np.float32(P)[:,1])*s.K],1)*16))
    def fill(s,P): m=np.zeros((s.h,s.w),np.uint8); cv2.fillPoly(m,[s.px(P)],255,cv2.LINE_AA,4); return m.astype(np.float32)/255
    def line(s,img,P,w0,w1=None):
        q=s.px(P); w1=w0 if w1 is None else w1; n=len(q)-1
        for i in range(n): cv2.line(img,q[i].tolist(),q[i+1].tolist(),1.,max(1,int(round(w0+(w1-w0)*i/n))),cv2.LINE_AA,4)
    def far(s,P):                                    # distance to a curve, in units
        m=np.full((s.h,s.w),255,np.uint8); cv2.polylines(m,[s.px(P)],False,0,1,cv2.LINE_8,4); return cv2.distanceTransform(m,cv2.DIST_L2,5)/s.K
    def fan(s,o,D):                                  # hatching that runs out from the root and splits as it spreads
        r=np.hypot(s.x-o[0],s.y-o[1]); th=np.arctan2(s.y-o[1],s.x-o[0])+.10*r*r; ink=np.zeros_like(r)
        for l in range(4,10):
            n=2**l*3; sp=2*np.pi*r*s.K/n; k=np.clip(sp/s.p-.75,0,1); ink=np.maximum(ink,rule(th*n/(2*np.pi),np.maximum(sp,1),D*k*s.p/np.maximum(sp,1)))
        return ink
    def spot(s,C,c,R,look=(0,0)):                    # an eye on the wing: ring, black, iris, pupil, light
        dx,dy=s.x-c[0],s.y-c[1]; r=np.hypot(dx,dy*1.0)/R; th=np.arctan2(dy,dx); q=R*s.K
        def disc(C,a,col): m=np.clip((a-r)*q+.5,0,1)[...,None]; return C*(1-m)+col*m
        C=disc(C,1.0,INK); C=disc(C,.90,BONE); C=disc(C,.76,INK)
        n=int(np.clip(2*np.pi*.5*q/(s.p*.62),18,64)); u=np.clip((r-.34)/.34,0,1); D=.30+.5*np.exp(-((u-1)/.22)**2)+.35*np.exp(-(u/.2)**2)
        ink=rule(th/(2*np.pi)*n,np.maximum(2*np.pi*r*q/n,2),D)[...,None]; m=np.clip((.68-r)*q+.5,0,1)[...,None]; C=C*(1-m)+(LILAC*(1-ink)+INK*ink)*m
        pr=np.hypot(dx-look[0]*R,dy-look[1]*R)/R; m=np.clip((.36-pr)*q+.5,0,1)[...,None]; C=C*(1-m)+INK*m
        hx,hy=dx+.17*R-look[0]*R,dy-.19*R-look[1]*R; m=np.clip((1-np.maximum(np.abs(hx-.1*hy)/(.12*R),np.abs(hy)/(.14*R)))*q*.12+.0,0,1)[...,None]; return C*(1-m)+WHITE*m
    def fore(s):
        costa=spline([(0,.06),(.16,.27),(.36,.49),(.62,.70),(.84,.835),(.965,.845)]); outer=spline([(.965,.845),(1.0,.74),(.955,.56),(.90,.36),(.87,.17),(.80,.02)]); inner=spline([(.80,.02),(.55,-.035),(.28,-.03),(0,-.02)])
        P=np.vstack([costa,outer,inner]); m=s.fill(P); o=(-.04,0.); do,dc,di=s.far(outer),s.far(costa),s.far(inner); r=np.hypot(s.x,s.y)
        D=.125+.46*np.exp(-r/.15)+.30*np.exp(-dc/.05)+.22*np.exp(-((do-.27)/.035)**2)+.16*np.exp(-di/.10)+s.n*.035
        ink=s.fan(o,np.clip(D,.08,.9)); C=np.repeat(BONE[None,None],s.h,0).repeat(s.w,1)*(1-ink[...,None])+INK*ink[...,None]
        k=np.zeros((s.h,s.w),np.float32); cell=spline([(.02,.04),(.24,.25),(.44,.41),(.50,.36),(.47,.25),(.26,.10),(.02,.01)])
        s.line(k,cell,s.K*.013); g=lambda f:outer[int(f*(len(outer)-1))]
        for a,b,c in(((.44,.41),(.66,.60),costa[int(.86*len(costa))]),((.47,.40),(.72,.62),g(.10)),((.50,.37),(.75,.53),g(.28)),((.50,.33),(.74,.42),g(.46)),((.48,.27),(.70,.30),g(.64)),((.40,.18),(.62,.17),g(.82)),((.22,.08),(.50,.055),g(.97))): s.line(k,spline([a,b,c]),s.K*.013,s.K*.009)
        ends=[g(f) for f in(.10,.28,.46,.64,.82,.97)]
        band=np.clip((.125+.012*np.sin(s.y*40)-do)*s.K+.5,0,1); band=np.maximum(band,np.clip((.028-dc)*s.K+.5,0,1)); band=np.maximum(band,np.clip((.012-di)*s.K+.5,0,1)); k=np.maximum(k,band)
        tip=np.clip((.215-np.hypot(s.x-.97,s.y-.86))*s.K+.5,0,1); k=np.maximum(k,tip)
        C=C*(1-k[...,None])+INK*k[...,None]
        for f,q,z in [(f,.038,.0135) for f in np.linspace(.07,.97,13)]+[(f,.088,.021) for f in np.linspace(.17,.95,7)]:
            i=min(len(outer)-2,int(f*(len(outer)-1))); a=outer[i]; d=outer[i+1]-a; d/=np.hypot(*d); c=a+np.array([d[1],-d[0]])*q
            e=np.clip((z-np.hypot(s.x-c[0],s.y-c[1]))*s.K+.5,0,1)[...,None]; C=C*(1-e)+BONE*e
        C=s.spot(C,(.715,.405),.135); return s.done(C,m,P)
    def hind(s):
        top=spline([(0,.03),(.30,.10),(.58,.10),(.74,.03)]); raw=spline([(.74,.03),(.80,-.14),(.77,-.33),(.67,-.50),(.52,-.64),(.37,-.735),(.25,-.74)],40); inner=spline([(.25,-.74),(.14,-.60),(.085,-.40),(.06,-.2),(0,-.05)])
        t=np.linspace(0,1,len(raw)); d=np.gradient(raw,axis=0); d/=np.hypot(*d.T)[:,None]; outer=raw+np.stack([-d[:,1],d[:,0]],1)*(.014*np.abs(np.sin(t*np.pi*7))-.007)[:,None]
        P=np.vstack([top,outer,inner]); m=s.fill(P); do,di=s.far(raw),s.far(inner); r=np.hypot(s.x,s.y)
        D=.125+.48*np.exp(-r/.16)+.20*np.exp(-((do-.25)/.035)**2)+.30*np.exp(-di/.07)+s.n*.035+.25*np.exp(-np.maximum(.12-s.y,0)/.10)
        ink=s.fan((-.03,.04),np.clip(D,.08,.9)); C=np.repeat(BONE[None,None],s.h,0).repeat(s.w,1)*(1-ink[...,None])+INK*ink[...,None]
        k=np.zeros((s.h,s.w),np.float32); g=lambda f:raw[int(f*(len(raw)-1))]
        s.line(k,spline([(.03,.01),(.22,-.04),(.36,-.12),(.35,-.22),(.22,-.20),(.05,-.05)]),s.K*.013)
        for i,(a,b) in enumerate([((.30,-.07),(.56,-.05)),((.36,-.11),(.60,-.15)),((.37,-.16),(.58,-.28)),((.36,-.20),(.50,-.40)),((.31,-.22),(.39,-.47)),((.22,-.20),(.26,-.48)),((.12,-.12),(.15,-.42))]): s.line(k,spline([a,b,g((i+.0)/7+.02 if i else .02)]) if i<6 else spline([a,b,g(.93)]),s.K*.013,s.K*.009)
        band=np.clip((.120-do)*s.K+.5,0,1); band=np.maximum(band,np.clip((.012-di)*s.K+.5,0,1)); k=np.maximum(k,band); C=C*(1-k[...,None])+INK*k[...,None]
        for f,q,z in [(f,.036,.0135) for f in np.linspace(.03,.93,14)]+[(f,.083,.021) for f in np.linspace(.07,.87,8)]:
            i=min(len(raw)-2,int(f*(len(raw)-1))); a=raw[i]; e=raw[i+1]-a; e/=np.hypot(*e); c=a+np.array([e[1],-e[0]])*q
            e=np.clip((z-np.hypot(s.x-c[0],s.y-c[1]))*s.K+.5,0,1)[...,None]; C=C*(1-e)+BONE*e
        C=s.spot(C,(.475,-.285),.165); return s.done(C,m,P)
    def done(s,C,m,P):
        e=np.zeros((s.h,s.w),np.float32); s.line(e,np.vstack([P,P[:1]]),s.K*.016); m=np.maximum(m,e); C=C*(1-e[...,None])+INK*e[...,None]
        return np.dstack([C*m[...,None],m]).astype(np.float32)
class Wing:
    SS=2
    def __init__(s,w,h,at,size,pitch=6.4,tilt=-7,past=()):
        s.w,s.h,s.at,s.z,s.tilt,s.past=w,h,np.float32(at),size,tilt,past; s.p=pitch; k=size*s.SS; P=Plate(k,pitch*s.SS*.86); s.F,s.B,s.P=P.fore(),P.hind(),P
        yy,xx=np.mgrid[0:h,0:w].astype(np.float32); s.xx,s.yy=xx,yy; rng=np.random.default_rng(9); n=cv2.GaussianBlur(rng.normal(0,1,(h,w)).astype(np.float32),(0,0),.8); s.paper=(1+n/n.std()*.007)[...,None]
        s.furr=[(rng.uniform(-1,1),rng.uniform(-1,1),rng.uniform(.6,1.2)) for _ in range(420)]
    # how it moves: a, the wings' angle (0 flat, 90 shut over the back); up, height above the paper
    def pose(s,t):
        t%=T; on=float(ease((t-7.55)/.75)*(1-ease((t-10.3)/1.2))); br=16+15*(.5-.5*np.cos(2*np.pi*t/4))
        ph=2*np.pi*(t-8.05)/.8; fl=20+46*np.cos(ph); fl2=20+44*np.cos(ph-.45); a=br*(1-on)+fl*on; b=(br+3)*(1-on)+fl2*on
        fly=float(ease((t-7.95)/1.3)*(1-ease((t-10.1)/1.7))); bob=-.05*np.sin(ph)*on
        return dict(a=a,b=b,up=fly+bob,on=on,sway=np.sin(2*np.pi*(t-8)/4)*fly)
    def place(s,o,side,ang,pre=0.):                 # 3 by 3 matrix: plate pixels to panel pixels, seen from above with some depth
        k=1/s.P.K; A=np.array([[k,0,s.P.X0],[0,-k,s.P.Y1],[0,0,1.]]); c,n=np.cos(np.radians(ang)),np.sin(np.radians(ang)); pr=np.radians(pre); R=np.array([[np.cos(pr),-np.sin(pr),0],[np.sin(pr),np.cos(pr),0],[0,0,1]])
        d=4.6; V=np.array([[side*c,0,side*.035],[n*.10,1,0],[-n/d,0,1]])     # x falls with the angle, and near things grow
        z=s.z*o.get('z',1)*(1+.10*o['up']); th=np.radians(s.tilt+9*o['sway']); cs,sn=np.cos(th),np.sin(th); x,y=np.float32(o.get('at',s.at))+np.array([.08*o['sway'],-.05*o['up']])*z
        M=np.array([[z*cs,-z*sn,x],[-z*sn,-z*cs,y],[0,0,1.]]); return np.diag([s.SS,s.SS,1])@M@V@R@A
    def lay(s,C,tex,M,shade): q=cv2.warpPerspective(tex,M,(s.w*s.SS,s.h*s.SS),flags=cv2.INTER_LINEAR); C*=1-q[...,3:]; C+=q[...,:3]*shade
    def spine(s,o,x,y): z=np.array([x,y,1.]); M=s.place(dict(o),1,0); A=np.linalg.inv(np.array([[1/s.P.K,0,s.P.X0],[0,-1/s.P.K,s.P.Y1],[0,0,1.]])); q=M@A@np.array([x-.035,y,1.]); return q[:2]/q[2]
    def body(s,C,o):
        u=np.hypot(*(s.spine(o,0,1)-s.spine(o,0,0))); at=lambda x,y:tuple(int(v*16) for v in s.spine(o,x,y)); L=lambda P,w,c=INK:[cv2.line(C,at(*a),at(*b),c.tolist(),max(1,int(round(w*u))),cv2.LINE_AA,4) for a,b in zip(P,P[1:])]
        for sd in(-1,1):
            L(spline([(sd*.018,.30),(sd*.07,.46),(sd*.17,.62),(sd*.255,.70)],10),.011); q=at(sd*.262,.706); cv2.circle(C,q,int(.021*u*16),INK.tolist(),-1,cv2.LINE_AA,4)
        def solid(y0,y1,w,rings,bend=0.):             # turned on a lathe, ruled across
            ys=np.linspace(y0,y1,40); q=(ys-y0)/(y1-y0); r=w(q); P=np.int32([at(a,b) for a,b in zip(r,ys)]+[at(-a,b) for a,b in zip(r[::-1],ys[::-1])]); cv2.fillPoly(C,[P],INK.tolist(),cv2.LINE_AA,4)
            for i in range(rings):
                v=(i+.5)/rings; y=y0+(y1-y0)*v; ww=float(w(np.array([v]))[0]); 
                if ww<.012: continue
                X=np.linspace(-.42,.80,12)*ww; L([(a,y-.10*ww*(1-(a/ww)**2)) for a in X],.0085,BONE)
        solid(-.06,-.60,lambda q:.052*np.sqrt(np.clip(1-(q*1.0)**3.2,0,1))*(.80+.35*np.sin(np.pi*np.clip(q*1.15,0,1))),15)
        solid(.25,-.10,lambda q:.075*np.sqrt(np.clip(1-(2*q-1)**2*.93,0,1)),3)
        for a,b,l in s.furr:
            if a*a+b*b<1: x,y=a*.070,.085+b*.165; L([(x,y),(x+a*.022*l,y-.034*l)],.0036,BONE*(.98-.42*max(-a+.25,0)) if a>-.62 else INK)
        solid(.335,.225,lambda q:.040*np.sqrt(np.clip(1-(2*q-1)**2,0,1)),3)
        for sd in(-1,1): cv2.circle(C,at(sd*.036,.285),int(.018*u*16),INK.tolist(),-1,cv2.LINE_AA,4); cv2.circle(C,at(sd*.036-.005,.291),int(.006*u*16),BONE.tolist(),-1,cv2.LINE_AA,4)
    def wings(s,o): return [(s.B,s.place(o,-1,o['b'],-3)),(s.B,s.place(o,1,o['b'],-3)),(s.F,s.place(o,-1,o['a'],3*np.cos(np.radians(o['a'])))),(s.F,s.place(o,1,o['a'],3*np.cos(np.radians(o['a']))))]
    def frame(s,t):
        W,H=s.w,s.h; o=s.pose(t); wings=s.wings(o); up=max(o['up'],0)
        # its shadow is ruled on the paper, and slides away as it lifts
        q=2; sh=np.zeros((H//q,W//q),np.float32); dx,dy=-(.045+.16*up)*s.z,(.075+.22*up)*s.z   # to the left, clear of the clock
        K=np.array([[1/q/s.SS,0,dx/q],[0,1/q/s.SS,dy/q],[0,0,1.]])
        for tex,M in wings: sh=np.maximum(sh,cv2.warpPerspective(tex[...,3],K@M,(W//q,H//q),flags=cv2.INTER_LINEAR))
        sh=cv2.resize(cv2.GaussianBlur(sh,(0,0),(.012+.035*up)*s.z/q+.3),(W,H)); 
        t_=np.abs((((s.yy+s.xx*.0)/s.p)%1)-.5)*2; ln=np.clip((sh*(.62-.14*up)-t_)*s.p/2+.5,0,1)*np.clip(sh*4,0,1)
        G=(MINT*s.paper)*(1-ln[...,None])+GRN*ln[...,None]
        # where it was a moment ago, printed in green only, as in the old studies of flight
        for j,(at,z,dim) in enumerate(s.past,1):
            q=s.pose(t-.17*j); q.update(at=at,z=z); D=np.empty((H*s.SS,W*s.SS,3),np.float32); D[:]=MINT
            for tex,M in s.wings(q): s.lay(D,tex,M,1.)
            s.body(D,q); D=cv2.resize(D,(W,H),interpolation=cv2.INTER_AREA).mean(2); d=np.clip(1-D/MINT.mean(),0,1)[...,None]*dim; G=G*(1-d)+GRN*d
        C=cv2.resize(G,(W*s.SS,H*s.SS),interpolation=cv2.INTER_LINEAR)
        for i,(tex,M) in enumerate(wings):
            a=o['b'] if i<2 else o['a']; lit=1.02-.17*np.sin(np.radians(max(a,0)))*(1 if i%2 else .25)-.10*np.sin(np.radians(max(-a,0))); s.lay(C,tex,M,lit)
        s.body(C,o); return cv2.resize(C,(W,H),interpolation=cv2.INTER_AREA)
BROAD=dict(at=(306,330),size=232,tilt=7); STRIP=dict(at=(606,132),size=99,pitch=4.6,tilt=-9,past=(((424,114),.82,.62),((284,90),.66,.46),((168,68),.51,.34)))
if __name__=='__main__':
    import sys,time
    k=sys.argv[1]; s=Wing(680,620,**BROAD) if k=='wide' else Wing(780,230,**STRIP); a=time.time(); f=[s.frame(float(t)) for t in sys.argv[2:]]; print((time.time()-a)/len(f))
    n=3 if k=='wide' else 2; f+=[np.zeros_like(f[0])]*(-len(f)%n); cv2.imwrite(S+f'wing-{k}.png',np.clip(np.vstack([np.hstack(f[i:i+n]) for i in range(0,len(f),n)])*255,0,255).astype(np.uint8))
