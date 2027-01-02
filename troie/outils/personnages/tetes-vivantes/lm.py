import sys,json;sys.path[:0]=['/tmp/t','/tmp/tete3d'];import runpy;from cote import *
R={}
for n in sys.argv[1:]:
    P0=Image.open('/tmp/gen/'+n+'.png' if n in('charite','baigneuse','ondine') else O+n+'.jpg').convert('RGB');r=lire(f,P0);R[n]=dict(l=np.asarray(r[0]).tolist(),a=ang(r[1]).tolist())
json.dump(R,open('/tmp/mh2/lm.json','w'));print({k:v['a'] for k,v in R.items()})
