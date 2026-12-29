# poils et mèches sur un corps quelconque : du bruit étiré le long du sens du poil, de sommet en sommet
import numpy as np
from scipy.spatial import cKDTree
co=lambda a,b,x:np.clip((x-a)/(b-a),0,1)**2*(3-2*np.clip((x-a)/(b-a),0,1))
def normales(v,f):
    a=np.cross(v[f[:,1]]-v[f[:,0]],v[f[:,2]]-v[f[:,0]]);N=np.zeros_like(v)
    for k in range(3):
        for c in range(3):N[:,c]+=np.bincount(f[:,k],a[:,c],len(v))
    return N/(np.linalg.norm(N,axis=1,keepdims=True)+1e-12)
def bruit3(p,g=0):
    # bruit doux, trois composantes de sinus croisés : assez pour courber des mèches
    R=np.random.default_rng(g);o=np.zeros(len(p))
    for _ in range(7):k=R.normal(size=3);k/=np.linalg.norm(k);o+=np.sin(p@k*R.uniform(.7,1.5)+R.uniform(0,6.3))
    return o/1.9
def grains(v,cell,g):   # un hasard par petite cellule, lissé aux huit coins
    q=v/cell;i=np.floor(q).astype(np.int64);t=q-i;t=t*t*(3-2*t);o=np.zeros(len(v))
    for c in range(8):
        d=np.array([c&1,c>>1&1,c>>2&1]);h=(i+d)@np.array([73856093,19349663,83492791])+g*7919;h=(h^(h>>13))*1274126177;h=(h^(h>>16))&0xffff;w=np.prod(np.where(d,t,1-t),axis=1);o+=w*(h/32768.-1)
    return o
def coucher(v,n,sens,cell,long_,pas,g,masque,arbre=None):
    """LIC : moyenne du grain le long du poil. sens(p,n) rend la direction, long_ la longueur d'une mèche, pas le nombre de pas de chaque côté"""
    k=np.nonzero(masque)[0];A=arbre or cKDTree(v);o=np.zeros(len(v));s=np.zeros(len(k));h=long_/pas
    for sg in(1,-1):
        p=v[k].copy();N_=n[k]
        for i in range(pas+(sg>0)):
            w=np.cos((i/(pas+1))*np.pi/2)
            if not(sg<0 and i==0):s+=w*grains(p,cell,g)
            d=sens(p,N_);d-=(d*N_).sum(1,keepdims=True)*N_;d/=np.linalg.norm(d,axis=1,keepdims=True)+1e-9;p=p+d*h*sg
            if i%2==1:j=A.query(p,workers=3)[1];p=v[j];N_=n[j]
    s-=s.mean();o[k]=s/s.std();return o
