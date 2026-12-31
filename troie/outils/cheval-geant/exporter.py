# l'écriture : un fichier de nombres, sa table, et deux images (couleur, relief)
# relief : rouge et vert penchent la surface, bleu dit la matière (voir matieres.py)
import numpy as np,pickle,json,sys
from PIL import Image
import pieces as K
D=sys.argv[1] if len(sys.argv)>1 else '/home/user/game/troie/donnees/';B=bytearray();T={};L=[]
def mettre(k,a):
    while len(B)%4:B.append(0)
    T[k]=[len(B),int(a.size),{'int16':'Int16Array','uint16':'Uint16Array','uint8':'Uint8Array'}[a.dtype.name]];B.extend(a.tobytes())
srgb=lambda x:np.where(x<=.0031308,x*12.92,1.055*np.maximum(x,1e-9)**(1/2.4)-.055)
S=pickle.load(open('finesses.pkl','rb'))
for l,q in enumerate(S):
    p,n,w,i=q['p'],q['n'],q['w'],q['i'];o=np.argsort(-w,1)[:,:4];g=np.take_along_axis(w,o,1);g=g/np.maximum(g.sum(1,keepdims=True),1e-6);e=np.floor(g*255);e[:,0]+=255-e.sum(1);assert abs(p).max()<2.5
    u,ix=np.unique(i.ravel(),return_index=True);or_=u[np.argsort(ix)];r=np.full(len(p),-1);r[or_]=np.arange(len(or_));i=r[i];s=lambda a:a[or_]
    n=n/np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-9);assert len(or_)<65535
    mettre('p%d'%l,np.round(np.c_[s(p),np.zeros(len(or_))]/2.5*32767).astype('int16'));mettre('n%d'%l,np.round(np.c_[s(n),s(q['e'])]*32767).astype('int16'));mettre('u%d'%l,np.round(np.clip(s(q['u']),0,1)*65535).astype('uint16'));mettre('j%d'%l,s(o).astype('uint8'));mettre('w%d'%l,s(e).astype('uint8'));mettre('i%d'%l,i.astype('uint16'));L.append([len(or_),len(i)])
d=np.load('cuit.npz');C,N,M,ao=[d[k].astype('f4') for k in('C','N','M','ao')];M=M[...,0];lu=M<.10;ao=np.clip(ao,0,1)[...,None]
c=C*np.where(lu[...,None],1,.38+.62*ao);c=np.clip(srgb(np.clip(c,0,1)),0,1)
im=lambda a:Image.fromarray((np.clip(a,0,1)*255+.5).astype('u1'))
im(c).save(D+'cheval-troie.webp',quality=84,method=6)
n=np.concatenate([N[...,:2]*.5+.5,M[...,None]],-1);im(n).save(D+'cheval-troie-relief.webp',quality=88,method=6,exact=True)
J={k:[round(float(x),4) for x in K.Jo(k)] for k in K.OS}
open(D+'cheval-troie.bin','wb').write(B);json.dump(dict(table=T,finesses=L,os=K.OS,joints=J),open(D+'cheval-troie.json','w'),separators=(',',':'));print(len(B),L)
