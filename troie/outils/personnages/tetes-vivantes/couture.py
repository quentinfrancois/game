# couture.py : deux sommets jumeaux, de part et d'autre d'une couture de l'image, suivent la même expression ; sinon le front s'ouvre d'un cheveu quand le sourcil bouge
import json,numpy as np
from scipy.spatial import cKDTree
D='/home/user/game/troie/donnees/';T=json.load(open(D+'tetes.json'));b=bytearray(open(D+'tetes.bin','rb').read())
for n in [k for k in T if k.startswith('H_') and 'm' in T[k]]:
    L=lambda k,ty,w:np.frombuffer(b,ty,T[n][k][1],T[n][k][0]).reshape(-1,w)
    n0=T[n]['n0'];p=L('p','i2',3)[:n0].astype(float);t=L('t','u2',4)[:n0]/65535;v=L('v','i1',4).copy();c=0
    for a,d in sorted(cKDTree(p).query_pairs(1.5)):
        if t[a,1]<.38 and t[d,1]<.38 and t[a,0]>.13 and t[d,0]>.13 and (v[a]!=v[d]).any():
            s=a if v[a].any() else d;v[a]=v[d]=v[s];c+=1
    o=T[n]['v'][0];b[o:o+v.size]=v.tobytes();print(n,'jumeaux recousus',c)
open(D+'tetes.bin','wb').write(b)
