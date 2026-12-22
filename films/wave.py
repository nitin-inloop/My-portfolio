from panels import *
"""The third panel: a great wave about to break, cut like a wood block. Its lines run out of the trough, up
the face and over the lip, and the water keeps running along them; from 8s to 12s it surges and throws spray."""
MINT,GRN,VIO=rgb('#86dfa3'),rgb('#2f7a52'),rgb('#5a45ad')
N=150; U=np.linspace(0,1,N)
def spline(P,n=10):
    P=np.float32(P); Q=np.vstack([2*P[0]-P[1],P,2*P[-1]-P[-2]]); u=np.linspace(0,1,n,endpoint=False)[:,None]; o=[]
    for a,b,c,d in zip(Q,Q[1:],Q[2:],Q[3:]): o.append(.5*((2*b)+(-a+c)*u+(2*a-5*b+4*c-d)*u*u+(-a+3*b-3*c+d)*u**3))
    return np.vstack(o+[P[-1:]])
step=lambda x,a,b:ease((x-a)/(b-a))
# three lines of water, each from the trough to the lip: along the crest, up the middle of the face, round the hollow
CREST=[(720,770),(500,796),(270,742),(80,620),(-12,440),(38,266),(166,146),(336,88),(532,178)]
FACE=[(720,612),(560,642),(390,622),(236,536),(160,406),(168,272),(256,174),(388,140),(526,200)]
HOLLOW=[(720,530),(600,549),(480,541),(374,480),(318,384),(316,290),(368,226),(446,204),(522,222)]
class Wave:
    def __init__(s,w,h,at=(0,0),size=1.,bold=1.,bands=13,ss=2,calm=False):
        s.calm=calm
        s.w,s.h,s.o,s.k,s.b,s.n,s.ss=w,h,np.float32(at),size,bold,bands,ss; n=cv2.GaussianBlur(np.random.default_rng(9).normal(0,1,(h,w)).astype(np.float32),(0,0),.8)
        s.paper=cv2.resize(np.clip(MINT*(1+n/n.std()*.007)[...,None]*255,0,255).astype(np.uint8),(w*ss,h*ss))
    # drawing, in the wide panel's own px
    def q(s,P): return np.int32(np.round((np.float32(P)*s.k+s.o)*s.ss*16))
    def fill(s,P,c): cv2.fillPoly(s.C,[s.q(P)],[float(v)*255 for v in c],cv2.LINE_AA,4)
    def disc(s,p,r,c): cv2.circle(s.C,s.q(p).tolist(),int(max(r,0)*s.k*s.ss*16),[float(v)*255 for v in c],-1,cv2.LINE_AA,4)
    def ribbon(s,A,B,c,ok):                           # between two lines, only where it is wide enough to print
        e=np.flatnonzero(np.diff(np.concatenate([[0],ok.astype(np.int8),[0]])))
        for a,b in zip(e[::2],e[1::2]): b-a>1 and s.fill(np.vstack([A[a:b],B[a:b][::-1]]),c)
    def still(s,A):                                   # flat water behind the words under the clock; every line stops at its own place
        if not s.calm: return 1.
        x,y=A[:,0],A[:,1]; e=26*np.sin(1.7*A[np.argmin(np.abs(x-450)),1]); return 1-step(x,385+e,455+e)*step(y,522,538)*(1-step(y,608,622))
    def lens(s,A,w,c=INK,line=True):                  # a stroke that swells and thins; w is half its width
        A=np.float32(A); d=np.gradient(A,axis=0); m=np.stack([-d[:,1],d[:,0]],1)/(np.hypot(*d.T)[:,None]+1e-6); w=(np.broadcast_to(w,len(A))*(s.b*s.still(A) if line else 1))[:,None]; s.ribbon(A+m*w,A-m*w,c,w[:,0]>.09)
    def water(s,t):                                   # the whole face at time t: a function of k, 0 on the crest to 1 in the hollow
        go=s.surge(t); L=[]
        for j,c in enumerate((CREST,FACE,HOLLOW)):
            P=np.float32(c); i=np.arange(9.); up=np.clip((i-3)/5,0,1); P[:,0]+=up*(5*np.sin(2*np.pi*(t/6-i/14))+13*go*up); P[:,1]+=np.clip(i/3,0,1)*4.5*np.sin(2*np.pi*(t/6-i/9-.1*j))-9*go*np.sin(np.pi*up)+7*go*up**3; Q=spline(P,20); x=np.linspace(0,len(Q)-1,N); L.append(np.stack([np.interp(x,np.arange(len(Q)),Q[:,a]) for a in(0,1)],1))
        a,b,c=L; return lambda k:(lambda k:a*(1-k)*(1-2*k)+b*4*k*(1-k)+c*k*(2*k-1))(np.broadcast_to(k,N)[:,None])
    def surge(s,t): return sum(step(t-o,7.7,9.4)*(1-step(t-o,10.4,12.0)) for o in(-T,0,T))
    def claw(s,p,a,L,w,bend,kids=2,flip=1):           # one finger of foam, with smaller ones on its outer side
        n=18; x=np.linspace(0,1,n); f=lambda p,a,L,w,b:(np.float32(p)+np.cumsum(np.stack([np.cos(a+b*x**1.4),np.sin(a+b*x**1.4)],1)*L/n,0),w*(1-x)**.72+w*.16)
        o=[f(p,a,L,w,bend)]
        for j in range(kids): i=int(n*(.30+.27*j)); c=o[0][0]; d=c[i]-c[i-1]; o.append(f(c[i],np.arctan2(d[1],d[0])-.75*flip,L*(.44-.07*j),w*.66,bend*1.25))
        return o
    def foam(s,shapes,lumps=(),edge=2.3):
        for g,c in((edge*s.b,INK),(0,BONE)):
            for P,w in shapes: s.lens(P,w+g,c,False); s.disc(P[-1],w[-1]+g,c); s.disc(P[0],w[0]+g,c)
            for p,r in lumps: s.disc(p,r+g,c)
        for P,w in shapes: i=slice(3,15); s.lens(P[i]+np.float32([w[0]*.16,w[0]*.30]),np.sin(np.linspace(0,np.pi,12))*w[0]*.13+.1)
    def frame(s,t):
        s.C=s.paper.copy(); G=s.water(t); go=s.surge(t); wob=lambda f,p=0:np.sin(2*np.pi*(f*t/T+p)); x=np.linspace(-1100,800,250); rng=np.random.default_rng(6)
        # far off: a mountain and the sea
        s.fill([(452,482),(520,424),(566,384),(578,378),(590,380),(600,386),(646,430),(720,476),(720,484)],VIO)
        for i in range(8): s.lens([(478+i*11,472-i*9.2),(530+i*6,472-i*10.4)],[.2,1.5]); s.lens([(592+i*1.5,470-i*9.6),(690-i*9.6,470-i*8.6)],[2.3,.7])
        s.fill([(533,414),(566,384),(578,378),(590,380),(600,386),(630,415),(617,411),(609,423),(596,409),(586,427),(573,410),(562,422),(550,410)],BONE); s.lens(spline([(452,482),(520,424),(566,384),(578,378),(590,380),(600,386),(646,430),(720,476)],8),1.35)
        sea=lambda y:y+2.6*np.sin(x/61+2*np.pi*t/6)+1.5*np.sin(x/27-2*np.pi*t/4); s.fill(np.vstack([np.stack([x,sea(478)],1),[[800,900],[-1100,900]]]),BONE)
        for j in range(9 if s.k>.7 else 5): y=478+j*(6.2 if s.k>.7 else 11)+j*j*.5; s.lens(np.stack([x,sea(y)+j*.5*np.sin(x/40-2*np.pi*t/6+j)],1),(1.35 if j==0 else .35+.45*(.5+.5*np.sin(x/33+j*2.1-2*np.pi*t/4))),INK)
        # the back of the wave, falling away to the left
        c=G(0.); i0=int(np.argmin(c[:,0])); back=spline([(-1100,496),(-880,490),(-640,478),(-400,440),(-200,372),(-60,290),c[i0+22]],14); s.fill(np.vstack([back,c[i0+22:],G(.5)[::-1][:N-20],[[-100,900],[-1100,900]]]),VIO)
        for j in range(1,30):
            y=back+np.float32([0,1])*(j*9.5+j*j*.25); s.lens(y,np.clip(1.2+1.9*np.sin(np.linspace(.4,2.8,len(y)))+.7*np.sin(np.linspace(0,9,len(y))+j-2*np.pi*t/4),.3,3.6)*.8,INK if j%4 else LILAC)
        s.lens(back,1.6)
        # the face
        s.fill(np.vstack([G(0.),G(1.)[::-1]]),BONE); gap=np.hypot(*(G(1.)-G(0.)).T)/s.n
        for i in range(s.n):
            k=(i+.5)/s.n; run=.11*np.sin(2*np.pi*(1.6*U-t/3)+i*1.9)/s.n*np.clip(U*4,0,1)*np.clip((1-U)*6,0,1); f=(.04+.96*step(U,.10,.50))*s.still(G(k)); dark=.27*f*(1+.35*np.sin(2*np.pi*(1.3*U-t/4)+i*2.4)); kk=k+run
            s.ribbon(G(kk-dark/s.n),G(kk+dark/s.n),VIO,f>.03); s.ribbon(G(kk+dark/s.n),G(kk+(dark+.24*f)/s.n),LILAC,f>.03)
            deep=np.clip(.25+.95*k*step(U,.32,.70)+.25*step(U,.75,1),0,1.2)
            for o,w in((-.23,.8),(-.05,1.),(.14,1.25)): s.lens(G(kk+o*f/s.n),np.clip(gap*.085*w*deep*(.6+.4*np.sin(2*np.pi*(2*U-t/3)+i+o*9)),.18,4.2)*f)
            s.lens(G(kk+(dark+.24*f)/s.n),np.clip(gap*.03*(.6+deep),.35,1.1)*(.55+.45*f)); s.lens(G(kk+.40/s.n),np.clip(gap*.022*deep,.22,.9))
        s.lens(G(1.),1.7*step(U,.02,.4)+.5); s.lens(G(0.)[i0:],1.7)
        # the foam: rows of claws on the face, then the lip
        an=lambda P,i:(lambda d:np.arctan2(d[1],d[0]))(P[min(i+3,N-1)]-P[max(i-3,0)])
        for r,(k,a,b,m,L) in enumerate(((.62,.80,.955,5,34),(.34,.70,.955,7,40))):
            P=G(k)
            for j,u in enumerate(np.linspace(a,b,m)): i=int(u*(N-1)); g=an(P,i); e=1+.10*wob(3 if j%2 else 4,j*.37+r*.2); s.foam([c_ for h in(0,1) for c_ in s.claw(P[i]-np.float32([5*h,-3*h]),g+.10+.62*h+.10*wob(4,j*.21),L*e*(1-.22*h),6.2,1.25,1)],[(P[i]-np.float32([2,0]),8.5+rng.uniform(-1,1.5))])
        P=G(0.); L=[]
        for j,u in enumerate(np.linspace(.50,.955,44)): i=int(u*(N-1)); g=an(P,i); m=np.float32([np.sin(g),-np.cos(g)]); r=(5+16*step(u,.50,.80))*(rng.uniform(.50,1.15)+.06*wob(3+j%2,j*.29)); L.append((P[i]+m*rng.uniform(-9,8),r))
        for j,u in enumerate(np.linspace(.55,.93,15)): i=int(u*(N-1)); g=an(P,i); m=np.float32([np.sin(g),-np.cos(g)]); h=(9+11*step(u,.55,.80)); s.foam(s.claw(P[i]+m*h,g-.45+.10*wob(3+j%2,j*.33),(20+16*step(u,.55,.8))*(rng.uniform(.75,1.15)+.08*wob(4,j*.19)),6.4,1.7,1))
        for j,u in enumerate(np.linspace(.56,.95,20)): i=int(u*(N-1)); g=an(P,i); m=np.float32([-np.sin(g),np.cos(g)]); L.append((P[i]+m*(9+11*step(u,.6,.85)),(7+7*step(u,.55,.85))*rng.uniform(.8,1.15)))
        for j,u in enumerate(np.linspace(.60,.94,8)): i=int(u*(N-1)); g=an(P,i); m=np.float32([-np.sin(g),np.cos(g)]); e=1+.09*wob(3+j%2,j*.41); s.foam(s.claw(P[i]+m*(15+9*step(u,.6,.85)),g+.42+.10*wob(4,j*.27),(30+16*step(u,.6,.8))*e,7.4,1.3,2))
        s.foam([],L)
        for p,r in L[:44]:
            g0=rng.uniform(.2,1.1); a=np.linspace(g0-.95,g0+.95,12); s.lens(np.float32(p)+(r-3.4)*np.stack([np.cos(a),np.sin(a)],1),np.sin(np.linspace(0,np.pi,12))*1.25*np.clip((r-8)/3,0,1)+.02)
        tip=P[-1]+np.float32([-34,-6]); ex=1+.22*go; o=lambda a,r:tip+r*np.float32([np.cos(a)*1.05,np.sin(a)])
        for row,(R,l,w,m,b) in enumerate(((19,58,10.5,8,1.75),(5,45,9.4,7,1.9),(-9,33,8.,5,2.1))):
            for j,a in enumerate(np.linspace(-.95+.12*row,2.10-.10*row,m)): e=(.80+.42*((j*7+row*3)%5)/4)*ex*(1+.07*wob(3+j%2,j*.31+row*.2)); s.foam(s.claw(o(a,R),-.42+.78*(a+.95)+.10*wob(4 if j%2 else 3,j*.37+row*.3),l*e,w*(.85+.3*((j*3+row)%4)/3),b,2 if row<2 else 1))
        top=[(tip+np.float32(d),r) for d,r in(((-34,-27),19),((-14,-27),15.5),((-38,-6),16),((-20,-8),15),((-3,-17),11.5),((-30,9),12))]
        s.foam([],top)
        for p,r in top: g0=.75; a=np.linspace(g0-.95,g0+.95,12); s.lens(p+(r-3.6)*np.stack([np.cos(a),np.sin(a)],1),np.sin(np.linspace(0,np.pi,12))*1.2+.1)
        # spray: each drop on its own little throw, more of them in the surge
        for j in range(64):
            c=rng.random(6); life=(t/3+c[0])%1; on=1 if j%3==0 else step(go,.15+.5*c[1],.55+.45*c[1]); a=-1.35+1.75*c[2]; v=(70+150*c[3])*(1+.25*go); p=tip+np.float32([-6-60*c[4],-30-14*c[4]])+np.float32([np.cos(a)*v*life,np.sin(a)*v*life+95*life*life]); r=(1.7+3.5*c[5])*np.sin(np.pi*min(life*1.15,1))**.6*on
            if r>.8 and p[0]<668 and p[1]<440: s.disc(p,r+1.5*s.b,INK); s.disc(p,r,BONE)
        return cv2.resize(s.C,(s.w,s.h),interpolation=cv2.INTER_AREA).astype(np.float32)/255
BROAD=dict(calm=True)
STRIP=dict(at=(434,-22),size=.50,bold=1.4,bands=9,ss=3)
if __name__=='__main__':
    import sys,time; k=sys.argv[1]; E=Wave(680,620,**BROAD) if k=='wide' else Wave(780,232,**STRIP); t0=time.time(); F=[E.frame(float(t)) for t in sys.argv[2:]]; print(round((time.time()-t0)/len(F),3)); n=2; F+=[F[-1]*0]*(-len(F)%n); cv2.imwrite(S+f'wave-{k}.png',np.clip(np.vstack([np.hstack(F[i:i+n]) for i in range(0,len(F),n)])*255,0,255).astype(np.uint8))
