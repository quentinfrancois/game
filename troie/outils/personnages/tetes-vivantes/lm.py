import sys,json;sys.path[:0]=['/tmp/t','/tmp/tete3d'];import runpy;from cote import *
import os;R=json.load(open('/tmp/mh2/lm.json')) if os.path.exists('/tmp/mh2/lm.json') else {}
for n in sys.argv[1:]:
    P0=Image.open('/tmp/gen/'+n+'.png' if not os.path.exists(O+n+'.jpg') else O+n+'.jpg').convert('RGB');r=lire(f,P0);R[n]=dict(l=np.asarray(r[0]).tolist(),a=ang(r[1]).tolist())
json.dump(R,open('/tmp/mh2/lm.json','w'));print({k:R[k]['a'] for k in sys.argv[1:]})
