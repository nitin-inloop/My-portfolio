from panels import *
import walk as wk
def noise(h,w,s,seed):
    r=np.random.default_rng(seed); g=cv2.GaussianBlur(r.normal(0,1,(h,w)).astype(np.float32),(0,0),s); return g/g.std()
class Eye:
    def __init__(s,w,h,R=None,cy=.53,cx=.5):
        s.w,s.h=w,h; s.R=R or w*.50; s.cx,s.cy=w*cx,h*cy
        yy,xx=np.mgrid[0:h,0:w].astype(np.float32); s.X=(xx-s.cx)/s.R; s.Y=(s.cy-yy)/s.R
        s.paper=1+noise(h,w,.8,2)*.014+noise(h,w,22,3)*.012; s.n1=noise(h,w,26,5); s.n2=noise(h,w,9,6)
        c=lambda x:np.where(np.abs(x)<1,np.cos(np.pi*np.clip(x,-1,1)/2),0)
        s.b=lambda x:.07*x; s.uo=lambda x:s.b(x)+.53*c(np.clip(x+.10*(1-x*x)*(np.abs(x)<1),-1,1))**.86; s.lo=lambda x:s.b(x)-.31*c(np.clip(x-.10*(1-x*x)*(np.abs(x)<1),-1,1))**1.05
        s.U,s.L,s.B=(f(s.X).astype(np.float32) for f in(s.uo,s.lo,s.b))
        rng=np.random.default_rng(11); s.lash=[(x,rng.uniform(.85,1.12),rng.uniform(-.05,.05)) for x in np.linspace(-.80,.965,50)]; s.low=[(x,rng.uniform(.7,1.1),rng.uniform(-.06,.06)) for x in np.linspace(-.55,.93,34)]
        s.brow=np.zeros((h,w),np.float32)
        for _ in range(520):
            x=rng.uniform(-1.05,1.18); mid=.93-.12*(x-.15)**2-(.10*max(0,x-.55)); th=.105*(1-.62*max(0,(x+.2)/1.4)); y=mid+rng.uniform(-1,1)*th
            a=np.radians(62-46*(x+1.05)/2.2+rng.uniform(-9,9)+(-(y-mid)/th)*20); ln=rng.uniform(.13,.24)
            P=[]
            for q in np.linspace(0,1,7): aa=a-q*.55; P.append((x+ln*q*np.cos(aa),y+ln*q*np.sin(aa)*.9))
            s.stroke(s.brow,P,rng.uniform(1.5,2.6)*s.R/340)
    def px(s,x,y): return (int((s.cx+x*s.R)*16),int((s.cy-y*s.R)*16))
    def stroke(s,img,P,wd):
        n=len(P)-1
        for i in range(n): cv2.line(img,s.px(*P[i]),s.px(*P[i+1]),min(1.,.35+wd*(1-i/n)/1.5),max(1,int(round(wd*(1-i/n)))),cv2.LINE_AA,4)
    def lines(s,phase,p,D): t=np.abs((phase%1)-.5)*2; return np.clip((D-t)*p/2+.5,0,1)
    def frame(s,t):
        X,Y,R=s.X,s.Y,s.R; k=max(R/340,.74)
        # opens on its beat, blinks once late in the loop, looks where the runner goes
        o=.62+.38*ease((t-3.72)/.5)-.38*ease((t-9.2)/1.4)
        for b in(1.9,7.72,11.3): o*=1-.97*np.exp(-((t-b)/.085)**2)
        on=ease((t-4.0)/.5)*(1-ease((t-7.9)/.7)); gx=.05*np.sin(2*np.pi*t/12)+.04*np.sin(2*np.pi*(t-4)/4)*on; gy=.085
        u=s.L+(s.U-s.L)*o; l=s.L-.02*(1-o)*(s.U-s.B)
        ink=np.zeros((s.h,s.w),np.float32)
        # skin above
        v=np.maximum(Y-u,0)
        for _ in range(3): v=np.maximum(Y-s.B-(u-s.B)*np.exp(-v/.62),0)
        cr=.165+.10*(1-o); mid=np.exp(-(X/1.05)**4)
        D=.13+.16*np.exp(-v/.05)+mid*(.80*np.exp(-((v-cr)/.020)**2)+.46*np.where(v>cr,np.exp(-(v-cr)/.15),0))+.20*np.exp(-((v-.62)/.2)**2)*(1-ease((X+.75)/1.5))+.26*ease((np.abs(X)-.72)/.45)*np.exp(-v/.4)+s.n1*.03
        A=s.lines(v*R/(7.4*k)+s.n2*.035,7.4*k,np.clip(D,.07,.93)); cross=s.lines((X*.8+Y*.62)*R/(7*k),7*k,np.clip((D-.46)*1.1,0,.6)); up=Y>=u; ink=np.where(up,np.maximum(A,cross),ink)
        # skin below
        d=np.maximum(l-Y,0)
        for _ in range(3): d=np.maximum(s.B+(l-s.B)*np.exp(-d/.7)-Y,0)
        D=.12+.10*np.exp(-d/.03)+mid*(.38*np.exp(-((d-.20-.05*X)/.032)**2)+.16*np.where(d>.2,np.exp(-(d-.2)/.2),0))+.24*ease((np.abs(X)-.74)/.4)*np.exp(-d/.35)+s.n1*.03
        A=s.lines(d*R/(7.8*k)+s.n2*.035,7.8*k,np.clip(D,.06,.9)); ink=np.where(Y<=l,A,ink)
        # eyeball
        In=(Y<u)&(Y>l); sh=np.exp(-np.maximum(u-Y,0)/.085)
        D=.10+.62*sh+.34*np.abs(X)**3+.16*np.exp(-np.maximum(Y-l,0)/.05); ball=s.lines((Y-gy)*R/(6.6*k)/np.sqrt(np.maximum(1-.55*X*X,.2)),6.6*k,np.clip(D,.05,.9))
        r=np.hypot(X-gx,Y-gy); th=np.arctan2(Y-gy,X-gx); ri=.435; rp=.165+.125*on
        q=np.clip((r-rp)/(ri-rp),0,1); f=np.sin(th*23+3*np.sin(th*5))*.5+np.sin(th*61+1.7)*.5
        Di=.40+.16*f*(1-q)+.38*np.exp(-((q-1)/.10)**2)+.30*np.exp(-(q/.10)**2)-.14*np.exp(-((q-.36)/.10)**2)+.55*sh-.16*np.maximum(0,-np.sin(th))
        n=110; ir=s.lines(th/(2*np.pi)*n+.10*np.sin(r*60+th*7),np.maximum(2*np.pi*r*R/n,2.2),np.clip(Di,.12,.97)); ir=np.maximum(ir,s.lines(r*R/(9*k),9*k,np.clip((Di-.5)*.9,0,.6)))
        m=np.clip((ri-r)*R+.5,0,1); ball=ball*(1-m)+ir*m; m=np.clip((rp-r)*R+.5,0,1); ball=ball*(1-m)+m
        ink=np.where(In,ball,ink)
        # lid edges, then lashes over them
        xs=np.linspace(-1,1,90); ue=s.lo(xs)+(s.uo(xs)-s.lo(xs))*o; le=s.lo(xs)-.02*(1-o)*(s.uo(xs)-s.b(xs))
        for i in range(89):
            cv2.line(ink,s.px(xs[i],ue[i]),s.px(xs[i+1],ue[i+1]),1.,max(1,int(round((3+5*(1-xs[i]**2))*k))),cv2.LINE_AA,4); cv2.line(ink,s.px(xs[i],le[i]),s.px(xs[i+1],le[i+1]),1.,max(1,int(round(2*k))),cv2.LINE_AA,4)
        for x,ln,j in s.lash:
            y=s.lo(np.array(x))+(s.uo(np.array(x))-s.lo(np.array(x)))*o; dr=(-1 if x<-.25 else 1)*(.25+.75*abs(x+.25)); L=.215*ln*(.72+.45*(x+.8)/1.8); a0=np.radians(90-dr*52)+j; c=.95*np.sign(-dr)*-1; tilt=(1-o)*1.75
            P=[]; px_,py_=x,float(y)
            for g in range(8): P.append((px_,py_)); a=a0+(g/7)*c*.55*(1-2*(1-o)); px_+=L/7*np.cos(a); py_+=L/7*np.sin(a)*(1-tilt)
            s.stroke(ink,P,4.4*k)
        for x,ln,j in s.low:
            y=float(s.lo(np.array(x))); a0=np.radians(-90+x*48)+j; P=[(x+.095*ln*g/4*np.cos(a0+g*.07*np.sign(x)),y-.012+.095*ln*g/4*np.sin(a0+g*.07*np.sign(x))) for g in range(5)]; s.stroke(ink,P,2.2*k)
        ink=np.maximum(ink,s.brow)
        out=(BONE*s.paper[...,None])*(1-ink[...,None])+INK*ink[...,None]
        # what it sees, on the black of the pupil
        if on>.02:
            see=s.sees(t,int(rp*R*2)+2); hh=see.shape[0]; x0=int(round(s.cx+gx*R-hh/2)); y0=int(round(s.cy-gy*R-hh/2)); g=out[y0:y0+hh,x0:x0+hh]; mk=(np.clip((rp-r)*R-.5,0,1)*In)[y0:y0+hh,x0:x0+hh]
            g[:]=np.maximum(g,see*(mk*on)[...,None])
        hx,hy=gx-.165,gy+.150; w1=np.clip(1-np.maximum(np.abs(X-hx-.10*(Y-hy))/.062,np.abs(Y-hy)/.078),0,1); bar=(np.abs(X-hx-.10*(Y-hy))>.005)&(np.abs(Y-hy)>.005); w1=np.clip(w1*R*.05,0,1)*bar*In
        return out*(1-w1[...,None])+np.array([.97,.99,1.],np.float32)*w1[...,None]
    def sees(s,t,d):
        c=np.zeros((d,d,3),np.float32); g=wk.run; H=wk.height(g); m=d/2.55; sp=.55
        def at(tt,shift):
            p=(tt*sp)%1; o=wk.pose(g,p); o['org']=np.array([1.36+shift,H(p)+.36]); return o
        old=(wk.M,wk.GY); wk.M,wk.GY=m,d
        for j in range(14,0,-1): o=at(t-j*.11,-j*.11*.62); a=.50*.86**j; wk.draw(c,o,(a,a*.97,a*.94),1)
        o=at(t,0); wk.draw(c,o,(1,1,1),max(2,int(d*.016)),.45); wk.dots(c,o,(1,1,1),max(2,int(d*.014))); wk.M,wk.GY=old
        cv2.line(c,(0,int(d-.35*m)),(d,int(d-.35*m)),(.4,.4,.42),1)
        gl=cv2.GaussianBlur(c,(0,0),d*.02)*np.array(wk.LIL,np.float32); return np.clip(c+gl*1.1,0,1)
if __name__=='__main__':
    import time
    E=Eye(692,700); a=time.time(); fr=[E.frame(t) for t in(1.0,5.2,6.6,7.62)]; print((time.time()-a)/4)
    cv2.imwrite(S+'eye.png',np.clip(np.vstack([np.hstack(fr[:2]),np.hstack(fr[2:])])*255,0,255).astype(np.uint8))
