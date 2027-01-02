# plis.py : sur toutes les têtes à portrait déjà rangées dans donnees/tetes.bin, redresse le coin de la bouche (coins.py)
# et note dans aTete.w l'ombre des plis (creux.py) : narines, lèvres, coin des yeux. Peut se relancer sans rien abîmer.
import sys,os,json,numpy as np;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from creux import creux;from coins import coins
D='/home/user/game/troie/donnees/';T={'Int16Array':'<i2','Int8Array':'i1','Uint16Array':'<u2','Uint8Array':'u1'}
m=json.load(open(D+'tetes.json'));b=bytearray(open(D+'tetes.bin','rb').read())
for k,e in m.items():
    if not k.startswith('H_') or 'p' not in e:continue
    L=lambda q:np.frombuffer(b,T[q[2]],q[1],q[0]).copy();P=L(e['p']).reshape(-1,3);t=L(e['t']).reshape(-1,4);no=L(e['no']).reshape(-1,4);v=L(e['v']).reshape(-1,4);F=L(e['i'][0]).reshape(-1,3).astype(int);peau=(t[:,2]<50000)&(t[:,2]>20000);f=F[peau[F].all(1)];u,inv=np.unique(f,return_inverse=True);p=P[u]/32767*3.2;uv=t[u,:2]/65535.
    q,bo=coins(p,uv,None);N=no[u,:3]/127.;o=np.nan_to_num(creux(q,N/np.maximum(np.linalg.norm(N,axis=1,keepdims=True),1e-6),inv.reshape(-1,3)),nan=1.);P[u]=np.round(q/3.2*32767);vi=np.zeros(len(t));vi[:len(v)]=v[:,3];t[u,3]=np.where(vi[u]==2,0,np.clip((o-.22)/.55,0,1))*65535
    b[e['p'][0]:e['p'][0]+P.nbytes]=P.astype('<i2').tobytes();b[e['t'][0]:e['t'][0]+t.nbytes]=t.astype('<u2').tobytes();print(k,len(bo),round(float(o.mean()),3),flush=True)
open(D+'tetes.bin','wb').write(b)
