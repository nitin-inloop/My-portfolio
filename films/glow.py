# The light behind each project: its screenshot reduced to soft colour, evened out so text stays readable on it. Writes src/glow.json
import json, os, glob, base64, io
import numpy as np, cv2
D=os.path.dirname(os.path.abspath(__file__))+'/../'; out={}
from PIL import Image
for f in sorted(glob.glob(D+'public/projects/*-sm.webp')):
    a=np.asarray(Image.open(f).convert('RGB').resize((16,9),Image.LANCZOS)).astype(np.float32)/255
    m=a.mean(2,keepdims=True); a=np.clip(m+(a-m)*2.1,0,1); a*=min(1.6,.30/max(.05,float(a.mean()))); a=np.clip(a,0,.62)
    a=cv2.GaussianBlur(cv2.resize(a,(72,40),interpolation=cv2.INTER_CUBIC),(0,0),5)
    b=io.BytesIO(); Image.fromarray((np.clip(a,0,1)*255).astype(np.uint8)).save(b,'WEBP',quality=82,method=6)
    out['/projects/'+os.path.basename(f).replace('-sm','')]='data:image/webp;base64,'+base64.b64encode(b.getvalue()).decode()
json.dump(out,open(D+'src/glow.json','w'),indent=0)
