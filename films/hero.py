import os,sys,subprocess
os.environ['OMP_NUM_THREADS']='1'
import warnings;warnings.filterwarnings('ignore')
from eye import *
from eagle import Eagle,BROAD,STRIP
cv2.setNumThreads(1)
FPS=30;N=360
def make(kind):
    if kind=='wide': a,b,c=Neuron(576,620,cy=1324),Eye(664,620,cy=.565),Eagle(680,620,**BROAD)
    else: a,b,c=Neuron(390,244,cy=1675,scale=5.6),Eye(390,244,R=214,cy=.51),Eagle(780,232,**STRIP)
    def lit(t,s): return .86+.14*max(ease((u-s+.25)/.5)*(1-ease((u-s-3.75)/.5)) for u in(t-12,t,t+12))
    def f(t):
        A,B,C=(p.frame(t)*lit(t,s) for p,s in((a,0),(b,4),(c,8)))
        return np.hstack([A,B,C]) if kind=='wide' else np.vstack([np.hstack([A,B]),C])
    return f
if __name__=='__main__':
    kind=sys.argv[1]
    if sys.argv[2]=='test':
        f=make(kind); cv2.imwrite(S+f'hero-{kind}.png',np.clip(np.vstack([f(float(t)) for t in sys.argv[3:]])*255,0,255).astype(np.uint8)); sys.exit()
    name={'wide':'verbs','tall':'verbs-sm'}[kind]
    if sys.argv[2]=='part':
        f=make(kind); q=int(sys.argv[3]); w,h=(1920,620) if kind=='wide' else (780,476)
        ff=subprocess.Popen(f'ffmpeg -v error -y -f rawvideo -pix_fmt bgr24 -s {w}x{h} -r {FPS} -i - -c:v libx264 -preset ultrafast -crf 8 -threads 1 -pix_fmt yuv420p {S}out/{name}.{q}.mkv',shell=True,stdin=subprocess.PIPE)
        for i in range(q*N//4,(q+1)*N//4): ff.stdin.write(np.clip(f(i/FPS)*255,0,255).astype(np.uint8).tobytes())
        ff.stdin.close(); ff.wait()
