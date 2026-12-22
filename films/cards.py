import numpy as np, cv2, json, subprocess, sys, re
from PIL import Image, ImageDraw, ImageFont
import os
S=os.path.dirname(os.path.abspath(__file__))+'/'
P=json.loads(subprocess.run(['node','--input-type=module','-e',f"import {{projects}} from '{S}../src/data.js';console.log(JSON.stringify(projects))"],capture_output=True,text=True,check=True).stdout)
W,H=1920,420; CW,CH,GAP=800,352,34; N=len(P); D=2.*N; FPS=30; K=2
code={' ':[]}
for i,c in enumerate('ABCDEFGHI'): code[c]=[12,i+1]
for i,c in enumerate('JKLMNOPQR'): code[c]=[11,i+1]
for i,c in enumerate('STUVWXYZ'): code[c]=[0,i+2]
for i in range(10): code[str(i)]=[i]
code.update({'.':[12,3,8],',':[0,3,8],'-':[11],'?':[0,7,8],"'":[5,8],'&':[12],'/':[0,1]})
order=[12,11,0,1,2,3,4,5,6,7,8,9]
mono=ImageFont.truetype(subprocess.run("fc-list | grep -iE 'mono' | grep -iE 'bold' | grep -viE 'oblique|italic' | head -1 | cut -d: -f1",shell=True,capture_output=True,text=True).stdout.strip() or 'DejaVuSansMono.ttf',11*K)
small=ImageFont.truetype(mono.path,8*K)
tone={'Agents':'#b7a6f6','Products':'#e9e0c9','Open source':'#7fe79f','Models':'#9cc7ff'}
def card(p,k):
    im=Image.new('RGB',(CW*K,CH*K),tone[p['group']]); d=ImageDraw.Draw(im); ink=(28,24,36); faint=tuple(int(a*.72+b*.28) for a,b in zip(im.getpixel((4,4)),(70,50,90)))
    px=(CW-44)/80; x0=22; y0=44; py=(CH-44-22)/11.6
    txt=(p['name']+'  '+p['line']).upper().replace('“','').replace('”','').replace('’',"'"); txt=re.sub(r"[^A-Z0-9 .,\-?'&/]",' ',txt)
    if len(txt)>80: txt=txt[:81].rsplit(' ',1)[0].rstrip(' ,')
    mask=np.zeros((CH*K,CW*K),np.uint8); cols=[]
    for c in range(80):
        cx=(x0+px*(c+.5))*K
        for r,row in enumerate(order[2:]):
            d.text((cx,(y0+py*(r+2.5))*K),str(row),font=small,fill=faint,anchor='mm')
        if c<len(txt):
            d.text((cx,18*K),txt[c],font=mono,fill=ink,anchor='mm')
            for h in code.get(txt[c],[]):
                cy=(y0+py*(order.index(h)+.5))*K
                cv2.rectangle(mask,(int(cx-px*.31*K),int(cy-py*.32*K)),(int(cx+px*.31*K),int(cy+py*.32*K)),255,-1)
    shape=np.zeros((CH*K,CW*K),np.uint8); q=np.array([[30,0],[CW,0],[CW,CH],[0,CH],[0,52]])*K
    cv2.fillPoly(shape,[q],255); return np.asarray(im)[:,:,::-1].astype(np.float32)/255,mask.astype(np.float32)/255,shape.astype(np.float32)/255
rng=np.random.default_rng(1)
strip=np.zeros((CH,(CW+GAP)*N,3),np.float32); hole=np.zeros(strip.shape[:2],np.float32); solid=np.zeros(strip.shape[:2],np.float32)
sm=lambda a:cv2.resize(a,(CW,CH),interpolation=cv2.INTER_AREA)
fib=cv2.GaussianBlur(rng.normal(0,1,(CH,CW)).astype(np.float32),(0,0),1.1)*.05+cv2.GaussianBlur(rng.normal(0,1,(CH,CW)).astype(np.float32),(0,0),14)*.45
for k,p in enumerate(P):
    c,m,s=card(p,k); x=k*(CW+GAP); strip[:,x:x+CW]=sm(c)*(1+fib[...,None]); hole[:,x:x+CW]=sm(m); solid[:,x:x+CW]=sm(s)*(1-sm(m))
L=strip.shape[1]; y=(H-CH)//2
ease=lambda x:(lambda x:x*x*x*(x*(x*6-15)+10))(np.clip(x,0,1))
def frame(t):
    step=D/N; n=int(t//step); f=t/step-n
    pos=(n+ease(f/.42))*(CW+GAP)-(W-CW)/2             # the card in the middle of the frame is card n+1 once it settles
    idx=(np.arange(W)+int(round(pos)))%L
    st,ho,so=strip[:,idx],hole[:,idx],solid[:,idx]
    bg=np.full((H,W,3),(.031,.027,.027),np.float32)
    # reader light sweeps behind the settled card
    xs=np.arange(W,dtype=np.float32); lx=(W-CW)/2+CW*np.clip((f-.44)/.5,-.2,1.2)
    lit=np.where((xs<lx)&(xs>(W-CW)/2)&(xs<(W+CW)/2)&(f>.43),.62,.0)+1.0*np.exp(-((xs-lx)/16)**2)*(1 if .43<f<.97 else 0)
    lit=lit*(1-ease((f-.93)/.07)) if f>.93 else lit
    lamp=np.array([.42,.94,.21],np.float32)
    far=np.abs(xs-W/2)/(W/2); shade=np.ones_like(far)
    st=st*shade[None,:,None]
    a=so[...,None]; seg=bg[y:y+CH]+lamp*(ho*np.minimum(lit,1)[None,:])[...,None]
    bg[y:y+CH]=seg*(1-a)+st*a
    return bg
if __name__=='__main__':
    if len(sys.argv)>1:
        cv2.imwrite(S+'cards.png',np.clip(np.vstack([frame(float(t)) for t in sys.argv[1:]])*255,0,255).astype(np.uint8)); sys.exit()
    ff=subprocess.Popen(f'ffmpeg -v error -y -f rawvideo -pix_fmt bgr24 -s {W}x{H} -r {FPS} -i - -an -c:v libx264 -preset slow -crf 24 -pix_fmt yuv420p -movflags +faststart {S}out/cards.mp4',shell=True,stdin=subprocess.PIPE)
    for i in range(int(D*FPS)): ff.stdin.write(np.clip(frame(i/FPS)*255,0,255).astype(np.uint8).tobytes())
    ff.stdin.close(); ff.wait()
