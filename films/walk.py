# Marey's 1883 idea, redrawn from gait data: a figure in black with light strips on its limbs, exposed many times on one plate.
import numpy as np, cv2, subprocess, sys
import os
S=os.path.dirname(os.path.abspath(__file__))+'/'
W,H,FPS=1600,900,30
def per(k):                       # periodic smooth curve through (percent, degrees) keys
    from scipy.interpolate import CubicSpline
    x,y=zip(*k); return CubicSpline(np.array(x)/100,np.array(y,float),bc_type='periodic')
walk=dict(hip=per([(0,24),(10,20),(20,11),(30,2),(40,-6),(50,-11),(60,-4),(70,10),(80,21),(90,26),(100,24)]),
 knee=per([(0,4),(8,12),(15,18),(25,14),(40,6),(50,12),(60,36),(72,62),(82,46),(92,12),(100,4)]),
 foot=per([(0,20),(7,4),(15,0),(40,-6),(50,-26),(60,-58),(68,-52),(80,-14),(90,12),(100,20)]),lean=3,arm=24,elb=(14,20),str=1.45,bob=.022,fly=0)
run=dict(hip=per([(0,30),(12,20),(25,0),(36,-16),(46,-10),(60,22),(72,46),(84,46),(94,34),(100,30)]),
 knee=per([(0,18),(10,38),(20,36),(33,16),(45,46),(58,98),(68,104),(80,70),(92,20),(100,18)]),
 foot=per([(0,6),(10,0),(22,-8),(34,-50),(46,-86),(60,-92),(74,-52),(90,0),(100,6)]),lean=9,arm=44,elb=(82,22),str=2.7,bob=.05,fly=1)
leap=dict(hip=per([(0,34),(12,22),(25,0),(36,-26),(46,-34),(58,-6),(72,58),(84,66),(94,44),(100,34)]),
 knee=per([(0,16),(10,42),(20,40),(33,10),(45,14),(58,82),(68,100),(80,46),(92,12),(100,16)]),
 foot=per([(0,8),(10,0),(22,-8),(34,-56),(46,-88),(60,-96),(74,-40),(90,10),(100,8)]),lean=11,arm=64,elb=(70,20),str=4.3,bob=.13,fly=1)
TH,SH,FT,TR,UA,FA=.44,.44,.21,.52,.30,.29   # metres
d2=lambda a:np.array([np.sin(np.radians(a)),-np.cos(np.radians(a))])   # angle from straight down, forward positive; y up
def pose(g,p):
    out={}
    hip=np.zeros(2)
    for side,ph in(('n',p),('f',(p+.5)%1)):
        a=float(g['hip'](ph)); k=float(g['knee'](ph)); f=float(g['foot'](ph))
        kn=hip+TH*d2(a); an=kn+SH*d2(a-k); fa=np.radians(f); toe=an+FT*np.array([np.cos(fa),np.sin(fa)])-np.array([0,.0]); heel=an-np.array([.05*np.cos(fa),.05*np.sin(fa)+.02])
        out[side+'leg']=[hip,kn,an,toe]; out[side+'low']=min(toe[1],heel[1],an[1]-.05)
    l=np.radians(g['lean']); sh=hip+TR*np.array([np.sin(l),np.cos(l)]); out['trunk']=[hip,sh]; hd=sh+.27*np.array([np.sin(l*1.5),np.cos(l*1.5)]); out['neck']=[sh,hd-.105*np.array([np.sin(l*1.5),np.cos(l*1.5)])]; out['head']=hd
    for side,ph in(('n',p+.5),('f',p)):
        s=np.cos(2*np.pi*(ph-.02)); a=g['arm']*s-4; e=g['elb'][0]+g['elb'][1]*s
        el=sh+UA*d2(a); wr=el+FA*d2(a+max(4,e)); out[side+'arm']=[sh,el,wr]
    low=min(out['nlow'],out['flow'])
    out['base']=-low            # height of the hip with the lower foot on the ground
    return out
def height(g):
    ps=np.linspace(0,1,201); b=np.array([pose(g,p)['base'] for p in ps])
    if g['fly']:                 # between contacts the body is in the air, so its path is one smooth bounce per step
        return lambda p:b.min()+.02+g['bob']*(1-np.cos(4*np.pi*(p-.10)))*.5*1.7
    from scipy.ndimage import uniform_filter1d as u; b=u(b,9,mode='wrap'); return lambda p:np.interp(p%1,ps,b)
M=345.; GY=812
runs=[(walk,0.),(run,4.),(leap,8.)]; hs=[height(g) for g,_ in runs]
def at(i,u):                     # u seconds since this crossing began; the figure enters and leaves outside the frame
    g=runs[i][0]; x=(-.55+u/4*(W/M+1.1)); p=(x/g['str'])%1; o=pose(g,p); o['org']=np.array([x,hs[i](p)]); return o
def pt(o,q): v=(o['org']+q); return (int((v[0]*M)*16),int((GY-v[1]*M)*16))
def draw(img,o,col,w,far=0.):
    for key,c in(('trunk',1),('neck',1),('nleg',1),('narm',1),('fleg',far),('farm',far)):
        if c<=0: continue
        P=[pt(o,q) for q in o[key]]
        for a,b in zip(P,P[1:]): cv2.line(img,a,b,tuple(float(v*c) for v in col),w,cv2.LINE_AA,4)
def dots(img,o,col,r):
    for q in[o['nleg'][1],o['nleg'][2],o['narm'][1],o['narm'][2],o['trunk'][1],o['trunk'][0]]: cv2.circle(img,pt(o,q),r*16,col,-1,cv2.LINE_AA,4)
    c=pt(o,o['head']); cv2.circle(img,c,int(.105*M*16),col,2,cv2.LINE_AA,4)
WH=(.94,.95,.98); LIL=(1.,.68,.74)
acc=np.zeros((H,W,3),np.float32); rng=np.random.default_rng(3)
vy,vx=np.mgrid[0:H,0:W].astype(np.float32); vig=1-.35*np.clip(np.hypot((vx-W/2)/(W*.62),(vy-H/2)/(H*.75)),0,1)**2
floor=np.exp(-((vy-GY-6)/1.4)**2)*.16
def step(n):
    global acc
    t=(n/FPS)%12; i=int(t//4); u=t-4*i
    acc*=np.float32(.5**(1/(FPS*2.6)))
    o=at(i,u)
    if n%3==0:
        e=np.zeros_like(acc); draw(e,o,tuple(.62*c for c in WH),2); dots(e,o,tuple(.85*c for c in WH),4); acc=np.maximum(acc,e)
    f=acc.copy(); c=np.zeros_like(acc); draw(c,o,WH,6,.38); dots(c,o,(1,1,1),8)
    g=cv2.GaussianBlur(cv2.resize(c,None,fx=.25,fy=.25,interpolation=cv2.INTER_AREA),(0,0),5); g=cv2.resize(g,(W,H))*np.array(LIL,np.float32)
    f=np.maximum(f,c)+g*1.5+floor[...,None]+.028
    f=f*vig[...,None]+rng.normal(0,.003,(H,W,1)).astype(np.float32)
    return f
if __name__=='__main__':
    N=12*FPS; test=len(sys.argv)>1
    want={int(float(a)*FPS) for a in sys.argv[1:]}; got=[]
    if not test: ff=subprocess.Popen(f'ffmpeg -v error -y -f rawvideo -pix_fmt bgr24 -s {W}x{H} -r {FPS} -i - -an -c:v libx264 -preset fast -crf 25 -pix_fmt yuv420p -movflags +faststart {S}out/walk.mp4',shell=True,stdin=subprocess.PIPE)
    for n in range(N//2,2*N):             # half a loop first, so the start already holds the end's traces
        f=step(n)
        if n<N: continue
        if test:
            if n-N in want: got.append(f)
        else: ff.stdin.write(np.clip(f*255,0,255).astype(np.uint8).tobytes())
    if test: cv2.imwrite(S+'walk.png',np.clip(np.vstack(got)*255,0,255).astype(np.uint8)[::1])
    else: ff.stdin.close(); ff.wait()
