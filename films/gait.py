# Bakes the walk from walk.py into src/gait.json: 13 joints a frame, in centimetres, x from the hip and y from the ground.
import json, os
D=os.path.dirname(os.path.abspath(__file__))+'/'
exec(open(D+'walk.py').read().split('\nM=345.')[0])
N=32; h=height(walk); out=[]
for i in range(N):
    p=i/N; o=pose(walk,p); y=float(h(p)); j=[o['trunk'][0],o['trunk'][1],o['head'],*o['nleg'][1:],*o['fleg'][1:],*o['narm'][1:],*o['farm'][1:]]
    out.append([round(v) for q in j for v in(q[0]*100,(q[1]+y)*100)])
json.dump({'stride':walk['str'],'frames':out},open(D+'../src/gait.json','w'),separators=(',',':'))
