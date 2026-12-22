import numpy as np, cv2
import os
S=os.path.dirname(os.path.abspath(__file__))+'/'
T=12.
ease=lambda x:(lambda x:x*x*(3-2*x))(np.clip(x,0,1))
rgb=lambda h:np.array([int(h[i:i+2],16) for i in (5,3,1)],np.float32)/255   # BGR
LILAC,INK,BONE,GREEN,WHITE=map(rgb,['#b7a6f6','#15101f','#e8e4da','#35f06a','#ffffff'])
def fit(img,w,h,cx,cy,scale,interp=cv2.INTER_AREA,border=0):
    """sample img so that its point (cx,cy) sits in the middle of a w*h panel, `scale` source px per output px"""
    if scale>1:
        k=1/scale; small=cv2.resize(img,None,fx=k,fy=k,interpolation=cv2.INTER_AREA); cx*=k;cy*=k; img=small; scale=1
    M=np.float32([[1/scale,0,w/2-cx/scale],[0,1/scale,h/2-cy/scale]])
    return cv2.warpAffine(img,M,(w,h),flags=cv2.INTER_CUBIC,borderMode=cv2.BORDER_CONSTANT,borderValue=border)
class Neuron:
    def __init__(s,w,h,cx=2080,cy=1500,scale=4.4):
        z=np.load(S+'neuron.npz'); cx,cy,scale=cx/2,cy/2,scale/2; a=z['a'].astype(np.float32)/255
        ph=np.where(z['kn'],z['ph'].astype(np.float32),0); kn=z['kn'].astype(np.float32)
        s.a=np.clip(fit(a,w,h,cx,cy,scale),0,1)
        k=fit(kn,w,h,cx,cy,scale); p=fit(ph,w,h,cx,cy,scale); s.p=np.where(k>.05,p/np.maximum(k,.05),9e3); s.k=np.clip(k*1.6,0,1)
        rng=np.random.default_rng(4); n=cv2.GaussianBlur(rng.normal(0,1,(h,w)).astype(np.float32),(0,0),.8)
        s.paper=1+n*.018
        s.w,s.h=w,h
    def frame(s,t):
        # the wave starts at the dendrite tips and leaves by the axon, 0s to 4s; a faint echo keeps the panel alive after it
        def wave(t0,speed,width,amp):
            head=-470+(t-t0)*speed; x=(head-s.p)/width
            return amp*np.where(x>0,np.exp(-x*1.1),np.exp(-(x*3.2)**2))
        g=np.zeros_like(s.a)
        for off in(-T,0,T): g=np.maximum(g,wave(off+.1,215,58,1.)); g=np.maximum(g,wave(off+6.2,150,30,.42))
        g=np.clip(g,0,1)*s.k
        ink=INK+(np.ones(3,np.float32)-INK)*g[...,None]
        glow=cv2.GaussianBlur(g*s.a,(0,0),7)[...,None]
        base=LILAC*s.paper[...,None]
        base=base+(WHITE-base)*np.clip(glow*1.2,0,.75)
        return base*(1-s.a[...,None])+ink*s.a[...,None]
class Hands:
    def __init__(s,w,h,size=.80):
        im=cv2.imread(S+'hands.webp').astype(np.float32)/255; H,W=im.shape[:2]; s.w,s.h=w,h
        c=W/1500
        def cut(x0,y0,x1,y1,f):
            o=im[int(y0*c):int(y1*c),int(x0*c):int(x1*c)].copy(); hh,ww=o.shape[:2]
            yy,xx=np.mgrid[0:hh,0:ww].astype(np.float32); m=np.ones((hh,ww),np.float32)
            for v,edge in((xx,f[0]),(ww-1-xx,f[2]),(yy,f[1]),(hh-1-yy,f[3])):
                if edge: m*=ease(v/(edge*c))
            return o*m[...,None]
        s.L=cut(0,30,560,470,(0,40,40,60)); s.R=cut(940,340,1500,605,(40,30,0,0)); s.c=c
        s.k=(w*size)/(560*c)
        rng=np.random.default_rng(7); s.pa=rng.uniform(0,2*np.pi,90); s.pr=rng.uniform(.25,1,90); s.ps=rng.uniform(.5,1.6,90)
    def frame(s,t):
        w,h,k,c=s.w,s.h,s.k,s.c
        reach=ease((t-7.6)/2.4)*(1-ease((t-10.7)/1.3))
        drift=np.sin(2*np.pi*t/T)*5
        out=np.zeros((h,w,3),np.float32); mx,my=w*.50,h*.485
        gap=(1-reach)*w*.13+w*.012
        def put(img,tx,ty,ax,ay):           # source point (ax,ay) lands on (tx,ty)
            nonlocal out
            M=np.float32([[k,0,tx-ax*c*k],[0,k,ty-ay*c*k]])
            out=np.maximum(out,cv2.warpAffine(img,M,(w,h),flags=cv2.INTER_AREA if k<1 else cv2.INTER_CUBIC))
        L=s.L
        xx=np.arange(L.shape[1],dtype=np.float32)/L.shape[1]
        run=.72+.5*np.exp(-(((xx-((t/3)%1.4-.2))/.10)**2))      # light running down the wire hand
        put(L*run[None,:,None],mx-gap,my-gap*.42+drift,500,274); put(s.R,mx+gap,my+gap*.42-drift,1040-940,392-340)
        hit=np.exp(-((t-10.1)/.42)**2) if t<10.1 else np.exp(-((t-10.1)/.9))
        if hit>.01:
            yy,x2=np.mgrid[0:h,0:w].astype(np.float32); r=np.hypot(x2-mx,yy-my)
            core=np.exp(-(r/(w*.022))**2)*hit+np.exp(-r/(w*.09))*.55*hit
            out+=core[...,None]*np.array([1,.93,.9],np.float32)
            if t>10.1:
                e=(t-10.1); R=w*(.03+.62*(1-np.exp(-e*1.5))); ring=np.exp(-((r-R)/(2.2+e*3))**2)*max(0,1-e/1.8)
                out+=ring[...,None]*np.array([1,.55,.66],np.float32)*.9
        return np.clip(out,0,1)
