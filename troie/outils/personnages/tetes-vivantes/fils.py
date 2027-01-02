# fils.py noms… : les vraies mèches des scènes (jeu/chevelure.js), tirées des chevelures modelées → /tmp/ch/<nom>.npz ; fils.py --ecrire range tout dans donnees/chevelures.*
# Un guide : une mèche modelée, NN points, sèche et mouillée. Une chevelure : des milliers de brins qui suivent chacun deux guides voisins.
import sys,os,json,numpy as np
sys.path[:0]=['/tmp/mh2','/tmp/tete3d','/home/user/game/troie/outils/personnages']
from scipy.spatial import cKDTree
import chevelures as ch;from chevelures import norme,lis,rang,adoucir,cadre
TRESSES={'cymodoce'};BOUCLES={'thalie'};ARGENT=dict(doris=.07);NN=24;ML=12;DOS='/tmp/ch/'
def couper(P,n):
    l=rang(P[None])[0];u=np.linspace(0,l[-1],n)
    from scipy.interpolate import CubicSpline
    k=np.r_[True,np.diff(l)>1e-6];return CubicSpline(l[k],P[k],bc_type='natural')(u),l[-1]
def cou(D):
    # de combien il faudrait écarter chaque point pour qu'il ne soit pas dans le cou
    c=np.sign(D[:,6:12,0].mean(1))[:,None];v=(1-lis(D[...,1],1.56,1.62))*lis(D[...,2],-.105,-.085)*lis(D[...,1],1.0,1.2)*(D[...,2]<.06);return c,np.maximum(.066-D[...,0]*c,0)*v
def degager(D,*A):
    # une mèche courte ne finit pas dans le cou : elle s'arrête avant d'y entrer ; un frôlement s'écarte un peu
    c,dx=cou(D);D=D.copy();A=[a.copy() for a in A];LO=np.ones(len(D));u=np.linspace(0,1,NN)
    for g in np.where(dx.max(1)>.022)[0]:
        j=max(8,int(np.argmax(dx[g]>.006))-1);LO[g]=j/(NN-1)
        for X in [D,*A]:X[g]=np.stack([np.interp(u*LO[g],u,y) for y in X[g].reshape(NN,-1).T],-1).reshape(X[g].shape)
    c,dx=cou(D)
    for _ in range(4):dx[:,1:-1]=np.maximum(dx[:,1:-1],(dx[:,:-2]+2*dx[:,1:-1]+dx[:,2:])/4);dx[:,-1]=np.maximum(dx[:,-1],dx[:,-2])
    D[...,0]+=c*dx;return (D,*A,LO)
def degager_front(D,M,O,SO,W,gi,gj,be,u,h,g,zc):
    """aucun brin ne barre le front : ceux qui passent sous la racine des cheveux sont remplacés par d'autres"""
    m=np.where((SO>1.2)&(SO<1.3)&(D[:,0,2]>zc+.02))[0];x=abs(D[m,0,0]);y=D[m,0,1];b=np.linspace(0,.064,9);f=np.array([np.percentile(y[abs(x-c)<.0075],12) if (abs(x-c)<.0075).sum()>2 else np.nan for c in b]);ok=~np.isnan(f);f=np.interp(b,b[ok],f[ok])
    def mauvais(a):
        r=np.zeros(len(a),bool)
        for X in(D,M):
            P=X[gi[a],:12]*(1-be[a,None,None])+X[gj[a],:12]*be[a,None,None];T=norme(np.gradient(P,axis=1));o=O[gi[a],:12]*(1-be[a,None,None])+O[gj[a],:12]*be[a,None,None];l=np.cross(T,norme(o-(o*T).sum(-1,keepdims=True)*T));P=P+l*(u[a]*W[gi[a]]*.62)[:,None,None]
            r|=((P[...,2]>zc+.015)&(abs(P[...,0])<.060)&(P[...,1]>1.61)&(P[...,1]<np.interp(abs(P[...,0]),b,f)-.0012)).any(1)
        return r
    bad=np.where(mauvais(np.arange(len(gi)))&(SO[gi]<1.2))[0];n=len(bad)
    for _ in range(8):
        if not len(bad):break
        q=g.integers(0,len(gi),len(bad));gi[bad]=gi[q];gj[bad]=gj[q];be[bad]=be[q];u[bad]=np.clip(u[q]+g.normal(0,.12,len(bad)),-1.25,1.25);h[bad]=g.uniform(-.5,.8,len(bad));bad=bad[mauvais(bad)]
    be[bad]=0;u[bad]=0;print('front dégagé',n,'reste',len(bad))
def mesurer(nom,L,C,K,N,graine=5):
    g=np.random.default_rng(graine);D=[];O=[];LO=[];LI=[];W=[];SO=[]
    for P,o,w,so,li,pt,ra,nu,ph in L:
        l=rang(P[None])[0];q,lt=couper(P,NN);u=np.linspace(0,lt,NN);D.append(q);O.append(norme(np.stack([np.interp(u,l,o[:,k]) for k in range(3)],-1)));LO.append(lt);LI.append(l[min(li,len(l)-1)]);W.append(w);SO.append(so)
    D,O,LO,LI,W,SO=map(np.array,(D,O,LO,LI,W,SO));G=len(D)
    # mouillée : les ondulations s'étirent, tout se colle au crâne, à la nuque et aux épaules
    M=D.copy()
    for _ in range(9):M[:,1:-1]=(M[:,:-2]+2*M[:,1:-1]+M[:,2:])/4
    q=M-C.c;r=np.linalg.norm(q,axis=-1);R=C.rayon(q);h=lis(M[...,1],1.57,1.63);r2=R+.0016+.30*np.maximum(r-R,0);M=M*(1-h[...,None])+(C.c+q*(r2/np.maximum(r,1e-6))[...,None])*h[...,None]
    for _ in range(2):
        d,_d,n=K.proche(M);b=(1-lis(M[...,1],1.56,1.62))*lis(.060-d,0,.03);M=M-n*((d-(.0045+.30*np.maximum(d-.0045,0)))*b)[...,None];M[:,1:-1]=(M[:,:-2]+4*M[:,1:-1]+M[:,2:])/6
    D,M,O,co_=degager(D,M,O);LO=LO*co_;LI=np.minimum(LI,LO*.9);c_,dx_=cou(M);M[...,0]+=c_*np.minimum(dx_,.02);M[:,0]=D[:,0];print(nom,'raccourcies',int((co_<1).sum()))
    # l'ombre : ce qui est sous d'autres cheveux reçoit moins de ciel
    V=D.reshape(-1,3);Nn=O.reshape(-1,3);po=np.repeat(W/.02,NN);t=cKDTree(V);d,i=t.query(V,k=60,distance_upper_bound=.026);ok=i<len(V);i=np.where(ok,i,0);hh=((V[i]-V[:,None])*Nn[:,None]).sum(-1);de=((ok&(hh>.0030))*po[i]).sum(1)/np.maximum((ok*po[i]).sum(1),6);ao=np.clip(1.08-1.25*de,.22,1).reshape(G,NN)
    tete=lis(D[...,1],1.44,1.53) # part de la tête, le reste suit la poitrine
    libre=np.maximum(LO-LI,0);mob=lis(libre,.02,.10)
    # les guides calculés : les plus éloignés les uns des autres
    m=np.where((libre>.09)&(SO<1.9))[0];F=D[m][:,::3].reshape(len(m),-1);nl=min(60 if nom=='thetis' else 36,len(m));ch_=[int(np.argmax(libre[m]))];dd=np.linalg.norm(F-F[ch_[0]],axis=1)
    while len(ch_)<nl:k=int(dd.argmax());ch_.append(k);dd=np.minimum(dd,np.linalg.norm(F-F[k],axis=1))
    le=m[ch_] if len(m) else np.zeros(0,int);A=D[:,::3];me=np.sqrt(((A[:,None]-A[le][None])**2).sum(-1)).mean(-1) if len(le) else np.zeros((G,1));co=np.sign(D[:,NN//2,0])[:,None]*np.sign(D[le,NN//2,0])[None] if len(le) else 1;me=me+np.where((co<0)&(abs(D[:,NN//2,:1])>.03),.5,0) # jamais tiré par une mèche de l'autre côté
    i3=np.argsort(me,1)[:,:3];w3=1/(np.take_along_axis(me,i3,1)+.004)**2;w3/=w3.sum(1,keepdims=True)
    # les brins
    so=SO;pl=W*np.sqrt(LO)*np.select([so<.5,so<1.1,so<1.3,so<1.45],[.55,1.,1.2,0.],.25) # le duvet est peint sur la peau, ses brins feraient des craquelures aux tempes
    gi=g.choice(G,N,p=pl/pl.sum());dv=np.sqrt(((D[:,None,::4]-D[None,:,::4])**2).sum(-1)).mean(-1);dv[np.arange(G),np.arange(G)]=9;dv+=np.where(np.sign(D[:,NN//2,0])[:,None]*np.sign(D[:,NN//2,0])[None]<0,.3,0);dv+=abs(LO[:,None]-LO[None])*.5;vo=np.argsort(dv,1)[:,:4];gj=vo[gi,g.integers(0,4,N)];pr=dv[gi,gj];be=np.where(pr<.05,g.beta(1.2,2.2,N)*.9,g.random(N)*.25*(pr<.09))
    x=np.zeros(N)
    if nom in TRESSES: # chaque brin appartient à l'un des trois brins de sa tresse
        pl=W*np.sqrt(LO)*(so>.5);gi=g.choice(G,N,p=pl/pl.sum());gj=gi.copy();be=np.zeros(N);x=g.integers(0,3,N)/2.
    if nom in ARGENT:x=(g.random(N)<ARGENT[nom])*g.uniform(.5,1.,N) # des fils d'argent
    u=np.clip(g.normal(0,.55,N),-1.25,1.25);hz=np.clip(g.normal(.1,.5,N),-1,1);lo=1-.42*g.random(N)**2.2;
    fo=so[gi]>1.9;u[fo]*=2.5;lo[fo]=.6+.4*g.random(fo.sum())
    if nom not in TRESSES and nom not in BOUCLES:degager_front(D,M,O,SO,W,gi,gj,be,u,hz,g,C.c[2])
    return dict(D=D,M=M,O=O,ao=ao,tete=tete,LO=LO,LI=LI,W=W,so=SO,mob=mob,le=le,i3=i3,w3=w3,gi=gi,gj=gj,be=be,u=u,h=hz,lo=lo,se=g.random(N),x=x)
def faire(a):
    nom,N=a;import assemble as A;import subprocess
    git=lambda f:subprocess.check_output(['git','-C',A.D,'show',f'{A.V.ORIGINE}:troie/donnees/{f}'])
    A.assembler(json.loads(git('nymphes.json')),git('nymphes.bin'),nom);L,C,K=ch.DERNIER[nom];R=mesurer(nom,L,C,K,N);os.makedirs(DOS,exist_ok=True);np.savez(DOS+nom+'.npz',**R);print(nom,'guides',len(R['D']),'calculés',len(R['le']),'brins',N,flush=True)
COMBIEN=dict(thetis=9000,galatee=6500,glauce=6500,cymodoce=2600,doris=6500,thalie=7000)
def ecrire():
    from glob import glob
    T={};B=bytearray();D_='/home/user/game/troie/donnees/'
    def met(a):
        while len(B)%4:B.append(0)
        r=[len(B),int(a.size),{'i2':'Int16Array','i1':'Int8Array','u1':'Uint8Array','u2':'Uint16Array'}[a.dtype.str[1:]]];B.extend(a.tobytes());return r
    pos=lambda x:np.round(x/3.2*32767).astype('i2');u8=lambda x:np.round(np.clip(x,0,1)*255).astype('u1');s8=lambda x:np.round(np.clip(x,-1,1)*127).astype('i1')
    for f in sorted(glob(DOS+'*.npz')):
        n=os.path.basename(f)[:-4];z=np.load(f);br=np.c_[z['gi'],z['gj']].astype('u2');at=np.c_[u8(z['be']),u8(z['se']),u8(z['lo']),u8((z['u']+1.28)/2.56*1.)].astype('u1');at2=np.c_[u8(z['h']*.5+.5),u8(z['W'][z['gi']]/.04),u8(z['so'][z['gi']]/2),u8(z['x'] if 'x' in z.files else z['u']*0)].astype('u1')
        T[n]=dict(g=len(z['D']),l=len(z['le']),n=len(br),D=met(pos(z['D'])),M=met(pos(z['M'])),O=met(s8(z['O'])),a=met(u8(z['ao'])),t=met(u8(z['tete'])),L=met(np.round(np.c_[z['LO'],z['LI']]*50000).astype('u2')),m=met(u8(z['mob'])),e=met(z['le'].astype('u2')),i=met(z['i3'].astype('u1')),w=met(u8(z['w3'])),b=met(br),q=met(np.c_[at,at2]),**(dict(s=72,z=.052) if n in TRESSES else dict(s=46) if n in BOUCLES else {}))
    open(D_+'chevelures.bin','wb').write(bytes(B));json.dump(T,open(D_+'chevelures.json','w'),separators=(',',':'));print('chevelures.bin',round(len(B)/1e3),'Ko',{k:(v['g'],v['l'],v['n']) for k,v in T.items()})
if __name__=='__main__':
    if '--ecrire' in sys.argv:ecrire()
    else:
        for n in sys.argv[1:]:faire((n,COMBIEN.get(n,5000)))
