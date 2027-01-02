# heros_parlent.py : donne aux têtes des héros (tetes.bin) les mêmes expressions qu'aux femmes, portées par leurs propres traits
# repères : on dessine chaque tête de face avec sa peau, on y lit les 478 points, et on y transporte les gestes du visage sculptés sur le corps de base
import sys,json,os;sys.path[:0]=['/tmp/mh2','/tmp/tete3d','/home/user/game/troie/outils/portraits/tetes3d']
import numpy as np;from tete2 import B,EXPR,R0,tri,OVALE;from outils3d import TPS,raster,interp,bil,normales,lisser;from scipy.spatial import cKDTree
from PIL import Image
D='/home/user/game/troie/donnees/';NT={'Int16Array':'i2','Int8Array':'i1','Uint16Array':'u2','Uint8Array':'u1'};TN={v:k for k,v in NT.items()}
FORMES=['cligne','machoire','sourire','ou','large','serre','dents','leve','fronce']
FORCE=dict(machoire=.62,sourire=.60,ou=.60,large=.75,serre=.55,dents=.60,leve=.75,fronce=.85) # un héros ne grimace pas
def lire(T,b,n,k):a=T[n][k];return np.frombuffer(b,NT[a[2]],a[1],a[0]).copy()
def reperes(n,p,F,uv,f):
    import reperer
    N=1000;E=2600.;cy=1.66;P=np.c_[N/2+p[:,0]*E,N/2-(p[:,1]-cy)*E];T_,Bc,Z=raster(P,F,N,z=p[:,2]);w=interp(T_,Bc,F,uv);tex=np.asarray(Image.open(D+f'tetes/{n}-peau.webp').convert('RGB')).astype('f4');H=tex.shape[0];im=bil(tex,w[...,0]*H,w[...,1]*H);nn=interp(T_,Bc,F,normales(p,F))@np.array([.3,.35,.88]);im=im*np.clip(.6+.6*nn,0,1.3)[...,None]*1.3;im[T_<0]=60;I=Image.fromarray(np.clip(im,0,255).astype('u1'));I.save(f'/tmp/mh2/r/{n}-face.jpg');r=reperer.lire(f,I)
    if r is None:return None
    l=r[0];x,y=l[:,0],l[:,1];zz=np.where(Z<-1e8,np.nan,Z);z=zz[np.clip(y.astype(int),0,N-1),np.clip(x.astype(int),0,N-1)];ok=np.isfinite(z);return np.c_[(x-N/2)/E,cy-(y-N/2)/E,np.where(ok,z,0)],ok
def gestes(n,p,F,q,ok):
    """déplacement de chaque point de la tête du héros pour chaque expression"""
    x=B['x'].astype(float);k=ok&R0['ok'];k[468:]=False;k[OVALE]=False;q0=R0['q'].astype(float);u=np.unique(np.round(q0[k],4),axis=0,return_index=True)[1];T=TPS(q0[k][u],q[k][u],lisse=.002)
    nb=np.unique(B['f']);nb=nb[(x[nb,1]>1.50)&(x[nb,2]>-.06)&(abs(x[nb,0])<.1)];Y=T(x[nb]);ny=normales(x,tri(B['f']))[nb];nh=normales(p,F);de=[]
    # la fente des lèvres sépare le haut du bas
    hx=np.linspace(-.03,.03,13);lev=q[[13,14],1].mean();co=q[[61,291]];ligne=lambda a:np.interp(abs(a),[0,abs(co[:,0]).mean()],[lev,co[:,1].mean()]);lb=R0['q'][[13,14],1].mean();cb=R0['q'][[61,291]];lig0=lambda a:np.interp(abs(a),[0,abs(cb[:,0]).mean()],[lb,cb[:,1].mean()])
    hb=x[nb,1]>lig0(x[nb,0]);hp=p[:,1]>ligne(p[:,0]);k=abs(x[nb,1]-lig0(x[nb,0]))<.0035;hb=np.where(k,ny[:,1]<.0,hb);k=abs(p[:,1]-ligne(p[:,0]))<.0038;hp=np.where(k,nh[:,1]<.0,hp); # tout près de la fente, c'est le sens de la lèvre qui dit si elle est du haut ou du bas
    pres=(abs(p[:,0])<abs(co[:,0]).mean()*1.02)&(abs(p[:,1]-lev)<.022);arb={c:cKDTree(Y[hb==c]) for c in(True,False)};tous=cKDTree(Y);O=[]
    for e in FORMES:
        d=sum(B['u_'+a][nb]*c for a,c in EXPR[e].items()).astype(float);d=(T(x[nb]+d)-Y)*FORCE.get(e,0);o=np.zeros_like(p)
        for c,t,idx in((True,arb[True],np.where(hb)[0]),(False,arb[False],np.where(~hb)[0]),(None,tous,np.arange(len(nb)))):
            s=np.where(pres&(hp==c))[0] if c is not None else np.where(~pres)[0]
            if not len(s):continue
            dd,i=t.query(p[s],k=10);i=idx[i];w=np.exp(-(dd/np.maximum(dd[:,:1]+.0035,.004))**2)*np.clip(.25+(ny[i]*nh[s][:,None]).sum(-1),.02,1);o[s]=(w[:,:,None]*d[i]).sum(1)/w.sum(1)[:,None]*lisser(-dd[:,0],-.030,-.012)[:,None]
        O.append(o)
    return np.stack(O,1)
def dedans(p,uv,F,G,q):
    """dents, langue et fond de la bouche : ce qui est en haut ne bouge pas, ce qui est en bas suit la mâchoire d'un bloc"""
    from scipy.sparse import coo_matrix;from scipy.sparse.csgraph import connected_components as cc
    i=(uv[:,0]<.125)&(uv[:,1]>.705);lev=q[[13,14],1].mean();f=F[i[F].all(1)];_,id_=np.unique(np.round(p*4000),axis=0,return_inverse=True);id_=id_.ravel();g=id_[f];n=id_.max()+1;_,lab=cc(coo_matrix((np.ones(len(f)*2),(np.r_[g[:,0],g[:,1]],np.r_[g[:,1],g[:,2]])),shape=(n,n)),directed=False);lab=lab[id_]
    me=np.where((abs(p[:,0])<.012)&(p[:,1]<lev-.022)&(p[:,1]>lev-.040)&(p[:,2]>.05))[0];j=G[me,1].mean(0) if len(me) else G[:,1].min(0);G=G.copy();fi=np.unique(f)
    for k in np.unique(lab[fi]):
        s=fi[lab[fi]==k];y=p[s,1];w=(1. if y.mean()<lev else 0.)*np.ones(len(s)) if np.ptp(y)<.022 else lisser(lev-y,-.004,.006);G[s]=0;G[s,1]=w[:,None]*j*.96
    return G
if __name__=='__main__':
    import reperer
    f=reperer.outils()[0];T=json.load(open(D+'tetes.json'));b=open(D+'tetes.bin','rb').read();BB=bytearray(b);vue=[]
    for n in (sys.argv[1:] or [k for k in T if k.startswith('H_') and 'p' in T[k]]):
        p=lire(T,b,n,'p').reshape(-1,3)/32767*3.2;t=lire(T,b,n,'t').reshape(-1,4);v=lire(T,b,n,'v0' if 'v0' in T[n] else 'v').reshape(-1,4);F=lire(T,b,n,'i')[0] if 0 else np.frombuffer(b,'u2',T[n]['i'][0][1],T[n]['i'][0][0]).reshape(-1,3).astype(int);n0=T[n]['n0'];Fh=F[(F<n0).all(1)];zt=t[:,2]/65535.;ht=(p[:,1]>(1.50 if T[n]['rig']=='h' else 1.45));r=reperes(n,p,Fh,t[:,:2]/65535.,f)
        if r is None:print(n,'sans repère');continue
        q,ok=r;G_=gestes(n,p[:n0],Fh,q,ok);G_=dedans(p[:n0],t[:n0,:2]/65535.,Fh,G_,q);DE=np.zeros((len(p),9,3));DE[:n0]=G_
        # ni les paupières ni les globes : ils ont leurs propres gestes. Autour, le mouvement s'éteint
        gl=(v[:,3]==1)|(v[:,3]==2);dl,_=cKDTree(p[gl]).query(p[:n0]);DE[:n0]*=lisser(dl,.001,.008)[:,None,None];DE[gl]=0
        # la barbe suit le menton : chaque poil prend le geste de la peau où il est planté
        po=np.arange(n0,len(p));sk=np.unique(Fh);bb=po[(p[po,1]<1.668)&(p[po,2]>.0)&(abs(p[po,0])<.075)&(p[po,1]>1.52)]
        if len(bb):d,i=cKDTree(p[sk]).query(p[bb],k=6);w=1/(d+.003)**2;DE[bb]=(w[:,:,None,None]*DE[sk[i]]).sum(1)/w.sum(1)[:,None,None]
        bo=(np.abs(DE)>6e-5).any((1,2))&~gl;li=np.where(bo)[0];ec=np.abs(DE).max((0,2))+1e-6;Np=np.zeros_like(DE)
        for a,e in enumerate(FORMES):x=normales(p[:n0]+DE[:n0,a],Fh)-normales(p[:n0],Fh);Np[:n0,a]=x
        M=np.zeros((len(li),9,8),'u1')+128;M[...,:3]=np.round(DE[li]/ec[None,:,None]*127)+128;M[...,3:6]=np.clip(np.round(Np[li]*64),-127,127)+128
        assert len(li)<16384;v2=v.copy();a=np.arange(len(li));v2[li]=np.c_[a%128,a//128,0*a,np.full(len(li),8)]
        def met(a):
            while len(BB)%4:BB.append(0)
            o=[len(BB),int(a.size),TN[a.dtype.str[1:]]];BB.extend(a.tobytes());return o
        if 'v0' not in T[n]:T[n]['v0']=T[n]['v']
        T[n]['v']=met(v2.astype('i1'));T[n]['m']=met(M.reshape(-1));T[n]['expr']=[round(float(x),6) for x in ec];print(n,len(li),'barbe',len(bb),np.round(ec*1000,1),flush=True)
        if n in('H_achille','H_ulysse','H_agamemnon'):
            from vue import vue as V_;vue.append(np.hstack([V_(p+sum(DE[:,FORMES.index(e)]*w for e,w in c),Fh,1.66,3600,N=430,a=.35) for c in([],[('machoire',1.)],[('sourire',1.)],[('ou',1.),('machoire',.3)],[('leve',1.)])]))
    open(D+'tetes.bin','wb').write(bytes(BB));json.dump(T,open(D+'tetes.json','w'),separators=(',',':'));print(round(len(BB)/1e6,2),'Mo')
    if vue:Image.fromarray(np.vstack(vue)).save('/tmp/vues/Y.jpg')
