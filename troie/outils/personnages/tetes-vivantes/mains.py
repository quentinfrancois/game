# mains.py : des mains détendues, une fois pour toutes, sur le corps de départ (base.npz). Doigts rapprochés et pliés en cascade, pouce le long de l'index.
import sys;sys.path[:0]=['/tmp/mh2','/tmp/tete3d','/home/user/game/troie/outils/personnages']
import numpy as np,os,corps as C
from base2 import dF,tri
FE=dict(C.FEMME_,**{f'{c}-ear-{k}':a for c in 'lr' for k,a in (('wing-decr',1.),('scale-decr',.6),('lobe-decr',.5))})
# flexions des trois phalanges, puis écart ; pouce : [écart, flexion, rotation] × 3. La main gauche est un peu plus ouverte que la droite
DOIGTS=dict(l=dict(index=(5,14,9,-8.),middle=(9,18,11,1.5),ring=(13,22,12,12.),pinky=(15,23,13,20.),thumb=(0,0,0),pouce=[(-15,-22,14),(-5,5,0),(0,12,0)]),
            r=dict(index=(3,11,8,-6.5),middle=(8,17,10,1.),ring=(12,22,13,11.5),pinky=(15,25,14,19.),thumb=(0,0,0),pouce=[(-17,-20,14),(-5,6,0),(0,14,0)]))
def pose(D):b=C.corps('f',FE,D,1.70,tronc=(1.03,1.0));return b['tout'],b['ferme']
lis=lambda u,a,b:(lambda t:t*t*(3-2*t))(np.clip((u-a)/(b-a),0,1))
def affiner(x,PO,w,long=.075,fin=(.10,.10),marque=True):
    """chaque doigt s'allonge, s'affine et finit en fuseau ; rend aussi le rose des jointures et le pli de chaque articulation"""
    x=x.copy();n=len(x);ro=np.zeros(n);pl=np.zeros(n)
    for c,sg in(('l',1),('r',-1)):
        ma=np.where((w[:,9 if c=='l' else 13]>.5))[0];p=x[ma];L=[]
        for f in 'index middle ring pinky thumb'.split():
            o=np.array([PO[f'{f}_0{i}_{c}'][1] for i in(1,2,3)]);u=o[2]-o[1];u/=np.linalg.norm(u);d=p-o[2];a=d@u;r=np.linalg.norm(d-a[:,None]*u,axis=1);k=(r<.013)&(a>0)&(a<.045);b=o[2]+u*a[k].max();L.append(np.r_[o,b[None]])
        D=[];S=[];Cc=[];Di=[]
        for o in L:
            best=np.full(len(p),9.);s_=np.zeros(len(p));c_=np.zeros((len(p),3));di=np.zeros((len(p),3));l0=0
            for i in range(3):
                a,b=o[i],o[i+1];v=b-a;l=np.linalg.norm(v);t=(p-a)@v/l/l;t=np.clip(t,0,1) if i<2 else np.clip(t,0,1.);q=a+t[:,None]*v;d=np.linalg.norm(p-q,axis=1);k=d<best;best[k]=d[k];s_[k]=l0+t[k]*l;c_[k]=q[k];di[k]=v/l;l0+=l
            D.append(best);S.append(s_/l0);Cc.append(c_);Di.append(di)
        D=np.array(D);g=D.argmin(0);i=np.arange(len(p));s_=np.array(S)[g,i];cc=np.array(Cc)[g,i];di=np.array(Di)[g,i];d=D[g,i];pouce=g==4;ok=d<np.where(pouce,.017,.0135);o1=np.array([o[0] for o in L])[g]
        k=lis(s_,.04,.36)*ok;rad=1-(fin[0]*k+fin[1]*lis(s_,.62,1.)*ok)*np.where(pouce,.8,1);off=p-cc;q=cc+(cc-o1)*(long*k*np.where(pouce,.4,1))[:,None]+off*rad[:,None];x[ma]=q
        # dessus du doigt : vers le haut dans la pose de départ ; le pouce regarde l'avant
        no=off/np.maximum(np.linalg.norm(off,axis=1),1e-6)[:,None];de=np.where(pouce,no[:,2]*.8+no[:,1]*.3,no[:,1]);sj=np.array([[0]+list(np.cumsum(np.linalg.norm(np.diff(o,axis=0),axis=1))/np.linalg.norm(np.diff(o,axis=0),axis=1).sum()) for o in L])[g]
        r_=.55*lis(s_,.80,1.)*ok
        for j in(0,1,2):r_=np.maximum(r_,np.where(pouce&(j==0),0,(.55,.55,.40)[j])*np.exp(-((s_-sj[:,j])/(.10 if j==0 else .075))**2)*lis(de,-.1,.6)*(d<.02))
        ro[ma]=r_+.14*lis(-p[:,1],-1.392,-1.375) # la paume est un peu plus rose
        for j in(1,2):pl[ma]=np.maximum(pl[ma],np.exp(-((s_-sj[:,j])/.030)**2)*ok*np.where(de<0,.34,.16))
    return x,ro,pl
def etale(d,F,n,k=5):
    """le déplacement se répand d'un point à l'autre : aucun pincement aux articulations"""
    from scipy.sparse import csr_matrix
    F=F[(F<n).all(1)];I=np.r_[F[:,0],F[:,1],F[:,2],F[:,1],F[:,2],F[:,0]];J=np.r_[F[:,1],F[:,2],F[:,0],F[:,0],F[:,1],F[:,2]];W=csr_matrix((np.ones(len(I)),(I,J)),(n,n));g=np.maximum(np.asarray(W.sum(1)).ravel(),1)[:,None]
    for _ in range(k):d=.4*d+.6*(W@d)/g
    return d
def voile(x,F,idx,nb=72,port=.05):
    """l'ombre entre les doigts et au creux de la paume : la part de ciel que voit chaque point"""
    from outils3d import normales
    n=normales(x,F);k=np.isin(F,idx).all(1);T=x[F[k]];a,e1,e2=T[:,0],T[:,1]-T[:,0],T[:,2]-T[:,0];i=np.arange(nb)+.5;z=1-i/nb*.97;th=np.pi*(1+5**.5)*i;r=np.sqrt(1-z*z);H=np.c_[r*np.cos(th),r*np.sin(th),z];out=np.ones(len(x))
    ce=T.mean(1)
    for v in idx:
        nn=n[v];t=np.cross(nn,[0,1,0] if abs(nn[1])<.9 else [1,0,0]);t/=np.linalg.norm(t);b=np.cross(nn,t);Dr=H[:,:1]*t+H[:,1:2]*b+H[:,2:]*nn;o=x[v]+nn*.0006;m=np.linalg.norm(ce-o,axis=1)<port+.01;A,E1,E2=a[m],e1[m],e2[m]
        P=np.cross(Dr[:,None],E2[None]);det=(P*E1).sum(-1);inv=1/np.where(abs(det)<1e-12,1e-12,det);tv=o-A;u=(P*tv[None]).sum(-1)*inv;Q=np.cross(tv,E1);vv=(Dr[:,None]*Q[None]).sum(-1)*inv;tt=(E2*Q).sum(-1)[None]*inv;h=(u>=0)&(vv>=0)&(u+vv<=1)&(tt>1e-5)&(tt<port);di=np.where(h,tt,9).min(1);w=H[:,2];out[v]=1-(w*np.clip(1-di/port,0,1)).sum()/w.sum()
    return out
if __name__=='__main__':
    z=dict(np.load('/tmp/mh2/base.npz'))
    if not os.path.exists('/tmp/mh2/base_av_mains.npz'):np.savez_compressed('/tmp/mh2/base_av_mains.npz',**z)
    z=dict(np.load('/tmp/mh2/base_av_mains.npz'));a,_=pose(dF);b,PO=pose(DOIGTS);n=len(a);m=abs(a[:,0])>.60;e=np.abs(z['x'][:n][m]-a[m]).max();print('écart avec la base',e);assert e<2e-3
    nc=np.unique(z['f']);co=np.zeros(n,bool);co[nc[nc<n]]=1;w=z['w'][:n]*co[:,None];c,ro,pl=affiner(b,PO,w);c=b+etale(c-b,tri(z['f']),n);z['x'][:n]+=(c-a)*(np.abs(c-a).max(1)>1e-9)[:,None];F=tri(z['f']);M=len(z['x']);main_=(z['w'][:,[9,13]].max(1)>.5)&np.isin(np.arange(M),nc)
    idx=np.where(main_)[0];v=voile(z['x'].astype(float),F,idx);z['ombre_m']=np.ones(M,'f4');z['ombre_m'][idx]=np.clip(v[idx]*1.12,0,1);z['ombre_m'][:n]*=(1-pl).astype('f4');z['rose_m']=np.zeros(M,'f4');z['rose_m'][:n]=ro
    np.savez_compressed('/tmp/mh2/base.npz',**z);print('mains',len(idx),'ombre',z['ombre_m'][idx].min(),z['ombre_m'][idx].mean())
