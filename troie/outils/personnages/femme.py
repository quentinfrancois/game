# 4. Une femme entière : robe allégée, peau visible, chevelure, parures, tête du jeu ; et son image (couleur, relief, matière)
import sys,json,pickle; sys.path.insert(0,'/tmp/pj')
import bpy,numpy as np
from cuisson import *; from cheveux import charger_tete,Crane,longue,chignon,texture; import bijoux as bj
from scipy.spatial import cKDTree
from scipy.ndimage import gaussian_filter,median_filter
from PIL import Image
T=2048;O_='/home/user/game/troie/donnees/'
bpy.ops.wm.read_factory_settings(use_empty=True)
d=np.load('f.npz');bv=d['v'];bf=d['f'];bw=d['w'];bw=bw/bw.sum(1,keepdims=True);BT=tri(bf);utiles=np.unique(bf);K=cKDTree(bv[utiles])
def poids_corps(p,k=6):
    di,i=K.query(p,k=k);g=1/(di+.004)**2;return (bw[utiles][i]*g[:,:,None]).sum(1)/g.sum(1)[:,None]
COUL=np.zeros((T,T,3));REL=np.zeros((T,T,3));REL[...]=[.5,.5,1];MAT=np.zeros((T,T,3));MAT[...,1]=.8;ALPHA=np.ones((T,T))
# la bande du bas vient de l'atlas des soldats : or, argent, cuir, bois
for nom,A in(('couleur',COUL),('relief',REL),('matiere',MAT)):
    I=np.array(Image.open(O_+f'soldats-{nom}.webp').convert('RGB')).astype(float)/255;s=T//I.shape[0]
    if s>1:I=I.repeat(s,0).repeat(s,1)
    A[1536:]=I[1536:]
def cadre(uv,r):return np.c_[(r[0]+uv[:,0]*r[2])/T,(r[1]+(1-uv[:,1])*r[3])/T] # v vers le haut -> image
def ecrire_relief(I,r):I=I.copy();REL[r[1]:r[1]+r[3],r[0]:r[0]+r[2]]=np.clip(I*.5+.5,0,1)
srgb=lambda x:np.where(x<=.0031308,x*12.92,1.055*np.maximum(x,1e-9)**(1/2.4)-.055)
g=np.random.default_rng(1)
# ---------- les robes
ROBES={}
MEANDRE=np.array([[1,1,1,1,1,1,1,0],[1,0,0,0,0,0,1,0],[1,0,1,1,1,0,1,0],[1,0,1,0,1,0,1,0],[1,0,1,0,0,0,1,0],[1,0,1,1,1,1,1,0],[1,0,0,0,0,0,0,0]])
def robe(nom,src,r,cible=5200):
    e=np.load(src+'.npz');hv=e['v'].astype(float);hf=e['f'];huv=e['uv'].reshape(-1,2);I=e['info']
    hv=lissage(hv,hf,2,.35)
    # le côté caché par la couture garde une image continue : les coins de face portent leur propre dépliage
    Vc=hv[hf.ravel()];Uc=huv;Fc=np.arange(len(Vc)).reshape(-1,4);_,a,inv=np.unique(np.c_[hf.ravel(),np.round(Uc*8192)].astype('i8'),axis=0,return_index=True,return_inverse=True);V1=Vc[a];U1=Uc[a];F1=tri(inv.reshape(-1,4));N0=normales(hv,tri(hf))[hf.ravel()][a]
    lo=alleger(hv,hf,huv,cible);v,f,uv,_=lo
    R,m=relief(V1,F1,U1,v,f,uv,(r[2],r[3]),hn=N0);ecrire_relief(R,r)
    o=objet('haut',hv,hf,huv);c=objet('corps',bv,bf);A=creux(o,(r[2],r[3]),40,.22);bpy.data.objects.remove(o);bpy.data.objects.remove(c)
    A=np.maximum(A,median_filter(A,7)*.9);A=gaussian_filter(A,1.0);y=np.linspace(1,0,r[3])[:,None];x=np.linspace(0,1,r[2])[None]
    # lin : fils croisés, nuances douces ; l'ourlet brodé d'une grecque
    fil=gaussian_filter(g.normal(size=(r[3],r[2])),(.4,7))+gaussian_filter(g.normal(size=(r[3],r[2])),(7,.4));fil/=fil.std();nu=gaussian_filter(g.normal(size=(r[3],r[2])),40,mode='wrap');nu/=nu.std()
    L=.80*(1+.020*fil+.025*nu)*(.30+.70*np.clip(A,0,1)**1.15)
    haut=1.52;px=haut/r[3] # mètres par point
    t=np.ones_like(L);b=(np.arange(r[3])[::-1]*px) # hauteur depuis l'ourlet
    col=np.dstack([L]*3);ligne=lambda a,c:(b>=a)&(b<c);OR=np.array([.80,.52,.16])
    def brode(ys,mot=None):
        for k in np.where(ys)[0]:
            s=np.ones(r[2],bool) if mot is None else mot(k);col[k,s]=OR*(L[k,s]/.80)[:,None];t[k,s]=0
    cel=.0050;brode(ligne(.012,.018));brode(ligne(.070,.076))
    def grec(k):
        j=int((b[k]-.022)/cel);nx=round(r[2]/8/(cel/(2.1/r[2])));cx=(np.arange(r[2])*nx*8/r[2]).astype(int)%8;return MEANDRE[6-min(j,6)][cx]>0
    brode(ligne(.022,.022+7*cel),grec)
    COUL[r[1]:r[1]+r[3],r[0]:r[0]+r[2]]=srgb(np.clip(col,0,1));M=MAT[r[1]:r[1]+r[3],r[0]:r[0]+r[2]];M[...,0]=t;M[...,1]=np.where(t>.5,.86,.42);M[...,2]=np.where(t>.5,0,.85)
    def serre(hv):
        hv=hv.copy();yy=hv[:,1];k=np.clip((1.13-yy)/.16,0,1)*np.clip((yy-.30)/.42,0,1);k=k*k*(3-2*k);ax=abs(hv[:,0]);e=np.maximum(0,ax-.150);hv[:,0]=np.sign(hv[:,0])*(ax-e*.48*k);return hv
    hv=serre(hv);v=serre(v)
    # les poids : ceux de la peau dessous, longuement adoucis ; l'étoffe suit chaque jambe sans la mouler
    W=poids_corps(hv,8);bras=[7,8,9,11,12,13];ep=W[:,bras].sum(1);b7=W[:,7:10].sum(1);b11=W[:,11:14].sum(1);W[:,3]+=ep*.5;W[:,bras]=0;h=np.clip((hv[:,1]-1.30)/.10,0,1);W[:,7]=b7*.5*h;W[:,11]=b11*.5*h
    y_=hv[:,1];W=lissage(W,hf,18);jam=lissage(W.copy(),hf,160);k=np.clip((.98-y_)/.12,0,1)[:,None];W=W*(1-k)+jam*k;W/=W.sum(1,keepdims=True)
    di,i=cKDTree(hv).query(v,k=3);q=1/(di+1e-4);w=(W[i]*q[:,:,None]).sum(1)/q.sum(1)[:,None]
    sw=np.clip((1.05-v[:,1])/1.0,0,1)**1.3
    ROBES[nom]=dict(v=v,f=f,n=normales(v,f),uv=cadre(uv,r),w=w,cl=2,s=sw,hv=hv,hf=hf)
robe('ionienne',sys.argv[1],(0,0,1024,1024));robe('peplos',sys.argv[2],(1024,0,1024,1024))
# celles qui se baignent ont posé leur robe : un drap noué sous les bras, que l'eau recouvre
def drap(nom,src,H=1.300):
    R=ROBES[src];v=R['v'].copy();f=R['f'];f=f[v[f][:,:,1].min(1)<H-.004];S=np.zeros((len(v),3));N=np.zeros(len(v))
    for a_ in range(3):
        for b_ in range(3):
            i,j=f[:,a_],f[:,b_];k=(R['v'][i,1]>H)&(R['v'][j,1]<H);i,j=i[k],j[k];t=((H-R['v'][j,1])/(R['v'][i,1]-R['v'][j,1]))[:,None];np.add.at(S,i,R['v'][j]+(R['v'][i]-R['v'][j])*t);np.add.at(N,i,1)
    k=N>0;v[k]=S[k]/N[k][:,None];haut_=~k&(v[:,1]>H);assert not haut_[np.unique(f)].any();u,inv=np.unique(f,return_inverse=True);f=inv.reshape(-1,3)
    ROBES[nom]=dict(R,v=v[u],f=f,n=normales(v[u],f),uv=R['uv'][u],w=R['w'][u],s=R['s'][u]*.4)
drap('bain','peplos')
print('robes',{k:(len(q['v']),len(q['f'])) for k,q in ROBES.items()},flush=True)
# ---------- la peau visible : bras, mains, gorge, pieds et mollets
def peau(r,cible=3600):
    p=bv;x,y,z=p.T;garde=(abs(x)>.085)&(y>1.28)&((abs(x)>.13)|(y>1.36))|(y>1.26)&(y<1.53)&(abs(x)<.2)|(y<.47);garde&=~((y>1.47)&(abs(x)<.075));F=bf[garde[bf].all(1)];F=F[(p[F].mean(1)[:,1]<1.50)]
    u,inv=np.unique(F,return_inverse=True);V=p[u].astype(float);F=inv.reshape(-1,4);o=objet('peau',V,F);bpy.context.view_layer.objects.active=o;o.select_set(True)
    # le dépliage : chaque membre à plat, serré dans son cadre
    bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.uv.smart_project(angle_limit=1.25,island_margin=.006,area_weight=.3);bpy.ops.uv.pack_islands(margin=.006,rotate=True);bpy.ops.object.mode_set(mode='OBJECT')
    s=o.modifiers.new('s','SUBSURF');s.levels=s.render_levels=1;hi=lire_objet(o);o.modifiers.remove(s);m=o.modifiers.new('d','DECIMATE');m.ratio=min(1,cible/len(tri(F)));lo=lire_objet(o)
    hv,hf,hu,hk=hi;v,f,uv,_=lo;hn=None
    # normales fines continues aux coutures
    ids=np.unique(np.round(hv*2e4).astype('i8'),axis=0,return_inverse=True)[1].ravel();n=np.zeros((ids.max()+1,3));nn=normales(hv,hf);np.add.at(n,ids,nn);hn=n[ids];hn/=np.linalg.norm(hn,axis=1,keepdims=True)
    S_=(r[2],r[3]);R,m_=relief(hv,hf,hu,v,f,uv,S_,hn=hn);ecrire_relief(R,r);(P,),_=raster(hu,hf,[hv],S_);P=boucher(P,_>=0)
    A=creux(o,S_,48,.12);bpy.data.objects.remove(o)
    b3=lambda f_,s:gaussian_filter(g.normal(size=(r[3],r[2])),s)*s*3.5
    L=np.ones((r[3],r[2]))*(1+.035*b3(0,1.2)*.5+.05*b3(0,9)*.5);C=np.array([.431,.184,.078])[None,None]*L[...,None]
    # rougeurs : doigts, coudes, talons, orteils, genoux
    ax=abs(P[...,0]);rou=np.exp(-((ax-.392)/.035)**2)*np.clip((-P[...,2]-.05)/.02,0,1)*(P[...,1]>1.3)+.9*np.clip((ax-.735)/.05,0,1)+.8*np.clip((.05-P[...,1])/.05,0,1);rou=np.clip(rou,0,1)[...,None];C=C*(1-rou*np.array([.02,.16,.14]))
    C*=(.45+.55*np.clip(A,0,1))[...,None]**np.array([.75,1.05,1.15]);COUL[r[1]:r[1]+r[3],r[0]:r[0]+r[2]]=srgb(np.clip(C,0,1));M=MAT[r[1]:r[1]+r[3],r[0]:r[0]+r[2]];M[...,0]=0;M[...,1]=.55;M[...,2]=0
    return dict(v=v,f=f,n=normales_soudees(v,f),uv=cadre(uv,r),w=poids_corps(v,4),cl=1,s=np.zeros(len(v)))
def normales_soudees(v,f):
    ids=np.unique(np.round(v*2e4).astype('i8'),axis=0,return_inverse=True)[1].ravel();nn=normales(v,f)*1.;c=np.cross(v[f[:,1]]-v[f[:,0]],v[f[:,2]]-v[f[:,0]]);n=np.zeros((ids.max()+1,3))
    for k in range(3):np.add.at(n,ids[f[:,k]],c)
    n=n[ids];return n/np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-9)
PEAU=peau((0,1024,1024,512));print('peau',len(PEAU['v']),len(PEAU['f']),flush=True)
# ---------- cheveux : une image de mèches ; pierres et feuilles : petites pastilles
L,A=texture(512,512);r=(1024,1024,512,512);COUL[r[1]:r[1]+512,r[0]:r[0]+512]=L[...,None];ALPHA[r[1]:r[1]+512,r[0]:r[0]+512]=A;MAT[r[1]:r[1]+512,r[0]:r[0]+512]=[0,.5,0]
gx=np.gradient(gaussian_filter(L,(2,.8)),axis=1)*2.2;n=np.dstack([-gx*3,np.zeros_like(gx),np.ones_like(gx)]);n/=np.linalg.norm(n,axis=2,keepdims=True);REL[r[1]:r[1]+512,r[0]:r[0]+512]=n*.5+.5
PAST=dict(TURQ=((.06,.50,.50),.18,0.),PERLE=((.86,.82,.76),.22,0.),FEUILLE=((.13,.22,.055),.6,0.),PETALE=((.90,.84,.80),.7,0.),ROSE=((.80,.28,.34),.7,0.))
for k,(c,ru,me) in PAST.items():
    x,y=getattr(bj,k);q=slice(y-16,y+16),slice(x-16,x+16);yy,xx=np.mgrid[-16:16,-16:16];s=1+.18*gaussian_filter(g.normal(size=(32,32)),2)*3
    if k=='FEUILLE':s=s*(1-.35*np.exp(-(yy/1.3)**2))*(.75+.35*np.abs(yy)/16)
    if k in('PETALE','ROSE'):s=s*(.72+.35*(xx+16)/32)
    COUL[q]=srgb(np.clip(np.array(c)*s[...,None],0,1));MAT[q]=[0,ru,me];REL[q]=[.5,.5,1]
# ---------- les têtes et les modèles
def poids_chute(v):
    t=np.clip((v[:,1]-1.43)/.13,0,1);t=t*t*(3-2*t);u=np.clip((v[:,1]-1.36)/.10,0,1);w=np.zeros((len(v),22));w[:,5]=t;w[:,4]=(1-t)*u*.6;w[:,3]=1-w[:,5]-w[:,4];return w
def principal(p,f):
    from scipy.sparse import coo_matrix;from scipy.sparse.csgraph import connected_components as cc
    _,id=np.unique(np.round(p*4000).astype(int),axis=0,return_inverse=True);id=id.ravel();g_=id[f];n=id.max()+1;A=coo_matrix((np.ones(len(f)*2),(np.r_[g_[:,0],g_[:,1]],np.r_[g_[:,1],g_[:,2]])),shape=(n,n));_,l=cc(A,directed=False);L=l[g_[:,0]];c=p[f].mean(1);ok=np.ones(len(f),bool)
    for k in np.unique(L):
        m=L==k;q=p[f[m]].reshape(-1,3)
        if m.sum()<400 and (q[:,2].max()<-.03 or abs(q[:,0]).max()>.12):ok[m]=False
    # ce qui reste d'une queue de cheval, loin derrière le cou
    ok&=~((c[:,2]<-.118)&(c[:,1]<1.60)|(abs(c[:,0])>.088)&(c[:,1]>1.49));return f[ok]
def tete(k,C):
    te=charger_tete(k);p=te['p'];I=te['i'][0];t=te['t'];me=(t[I][:,:,2]>50000).all(1);q=(p-C.c)/C.a;dehors=(p[:,1]>1.64)&((p[:,2]<-.05)|(p[:,1]>1.72))&(np.linalg.norm(q,axis=1)>1.12);dehors|=(p[:,2]<-.085)&(p[:,1]<1.66)&(p[:,1]>1.45)&(np.linalg.norm(q,axis=1)>1.25)&(abs(p[:,0])<.05)&(p[:,2]<-.115)
    f=I[~me&~dehors[I].any(1)];f=principal(p,f);u,inv=np.unique(f,return_inverse=True);return dict(v=p[u],f=inv.reshape(-1,3),n=te['no'][u,:3]/127.,uv=np.full((len(u),2),.01),j=te['j'][u],w8=te['w'][u],t=t[u],vie=te['v'][u],ton=te['ton'],o=te['o'])
def surface(pts):
    di,i=K.query(pts);return di
MODELES={}
def modele(nom,te_,robe_,coiffe,parure,ch):
    te=charger_tete(te_);C=Crane(te);R=ROBES[robe_];dosT=cKDTree(R['hv'][R['hv'][:,1]>.9])
    hv=R['hv'];ar=hv[(hv[:,1]>.95)&(hv[:,2]<.02)]
    def dos(x,y):
        s=(abs(ar[:,0]-x)<.035)&(abs(ar[:,1]-y)<.03);return (ar[s,2].min() if s.any() else -.13)-.006
    av=hv[(hv[:,1]>.95)&(hv[:,2]>-.02)]
    def dev(x,y):
        s=(abs(av[:,0]-x)<.030)&(abs(av[:,1]-y)<.025);return (av[s,2].max() if s.any() else .05)+.010
    h=coiffe(te,dos);q=h['v'];m=(q[:,1]<1.47)&(q[:,2]>-.02);z=np.array([dev(*a) for a in q[m][:,:2]]);q[m,2]=np.where(q[m,2]<z,q[m,2]+(z-q[m,2])*np.clip((1.47-q[m,1])/.04,0,1),q[m,2]);h['uv']=np.c_[(1024+h['uv'][:,0]*512)/T,(1024+h['uv'][:,1]*512)/T]
    P=bj.Parure();parure(P,C,R);p=P.fin();p['n']=normales(p['v'],p['f'])
    L=[dict(R),PEAU,dict(v=h['v'],f=h['f'],n=h['n'],uv=h['uv'],w=poids_chute(h['v']),cl=4,s=h['s']),dict(v=p['v'],f=p['f'],n=p['n'],uv=p['uv'],w=p['w'],cl=0,s=np.zeros(len(p['v'])))]
    MODELES[nom]=dict(pieces=L,tete=tete(te_,C),te=te_,ch=ch);print(nom,sum(len(q['f']) for q in L)+len(MODELES[nom]['tete']['f']),[len(q['f']) for q in L],len(MODELES[nom]['tete']['f']),flush=True)
def ceinture(P,R,y,coul=bj.OR,larg=.013):
    hv=R['hv'];s=hv[abs(hv[:,1]-y)<.012];a=np.arctan2(s[:,0],s[:,2]+.02);n=44;pts=[];dh=[]
    for k in range(n):
        t=k/n*2*np.pi-np.pi;e=abs((a-t+np.pi)%(2*np.pi)-np.pi)<.16;q=s[e];r=np.hypot(q[:,0],q[:,2]+.02).max() if e.any() else .12;pts.append([np.sin(t)*r,y,np.cos(t)*r-.02]);dh.append([np.sin(t),0,np.cos(t)])
    pts=lissage(np.array(pts),np.array([[k,(k+1)%n] for k in range(n)]),2);W=poids_corps(pts,8);W[:,[7,8,9,11,12,13]]=0;W/=W.sum(1,keepdims=True)
    for dy,r in((0,.0052),(larg,.0030),(-larg,.0030)):P.tube(pts+[0,dy,0]+np.array(dh)*.002,r,coul,W,K=5,ferme=True,dehors=np.array(dh))
    return pts,np.array(dh)
def fibules(P,R,coul=bj.OR):
    hv=R['hv']
    for s in(-1,1):
        q=hv[(abs(hv[:,0]-s*.105)<.03)&(hv[:,1]>1.40)&(hv[:,2]>-.05)];c=q[q[:,1].argmax()] if len(q) else np.array([s*.105,1.475,-.03]);c=c+np.array([0,.003,.010]);W=poids_corps(c[None]+[0,-.02,0]);W[:,[7,8,9,11,12,13]]*=.3;W/=W.sum();P.boule(c,.0135,coul,np.repeat(W,14,0));P.boule(c+[0,.006,.010],.006,bj.PERLE if coul!=bj.OR else bj.TURQ,np.repeat(W,14,0))
def boucles_oreilles(P,C,a=bj.PERLE,m=bj.OR):
    for s in(-1,1):
        c=np.array([s*(C.rayon(np.array([[s*1.,-.30,-.02]]))[0]*.96+.004),1.632,-.028]);P.boule(c,.0052,m,5,n=5);P.boule(c+[s*.002,-.016,0],.0075,a,5,n=6)
def gorge(P,y0=1.480,perle=bj.PERLE,r=.0046,n=30,pend=None):
    """un rang de perles posé sur la peau, du creux du cou vers la gorge"""
    pts=[]
    te=charger_tete('f15');p=te['p'];q=np.r_[p[(p[:,1]<1.55)&(p[:,1]>1.36)],bv[utiles][(bv[utiles][:,1]>1.3)&(bv[utiles][:,1]<1.5)&(abs(bv[utiles][:,0])<.14)]];KK=cKDTree(q)
    for k in range(n):
        a=(k+.5)/n*2*np.pi-np.pi;rr=.058+.020*max(0,np.cos(a));c=np.array([np.sin(a)*rr*.98,y0+.034*(1-np.cos(a))*.5-.022*max(0,np.cos(a))**2,-.028+np.cos(a)*rr]);_,i=KK.query(c,k=6);m=q[i].mean(0);o=np.array([np.sin(a),.35,np.cos(a)]);o/=np.linalg.norm(o);t=max(0,(m-c)@o);pts.append(c+o*(t+r*.7))
    pts=np.array(pts)
    for c in pts:W=poids_corps(c[None],8);W[:,[7,8,9,11,12,13]]=0;W/=W.sum();P.boule(c,r,perle,np.repeat(W,12,0),n=5)
    if pend:c=pts[n//2]+[0,-.016,.004];W=poids_corps(c[None],8);P.boule(c,.009,pend,np.repeat(W,14,0))
def bracelets(P,coul=bj.OR,haut=True):
    for s,o in((1,7),(-1,11)):
        if haut:
            x0=s*.262;t=np.linspace(0,1,26);a=t*2*np.pi*2.2;q=bv[utiles];c=q[abs(q[:,0]-x0)<.02];cy,cz=(c[:,1].max()+c[:,1].min())/2,(c[:,2].max()+c[:,2].min())/2;r=max(np.ptp(c[:,1]),np.ptp(c[:,2]))/2+.0035;Pp=np.c_[x0+s*(t-.5)*.040,cy+np.sin(a)*r,cz+np.cos(a)*r];P.tube(Pp,.0034*(1-.5*abs(t-.5)*2)+.0008,coul,o,K=5,dehors=Pp-np.c_[Pp[:,0],np.full(26,cy),np.full(26,cz)])
        x0=s*.603;q=bv[utiles];c=q[abs(q[:,0]-x0)<.012];cy,cz=(c[:,1].max()+c[:,1].min())/2,(c[:,2].max()+c[:,2].min())/2;ry,rz=np.ptp(c[:,1])/2+.0035,np.ptp(c[:,2])/2+.0035;a=np.arange(20)*2*np.pi/20
        for dx in(-.009,.009):Pp=np.c_[np.full(20,x0+dx),cy+np.sin(a)*ry,cz+np.cos(a)*rz];P.tube(Pp,.0036,coul,8 if s>0 else 12,K=5,ferme=True,dehors=Pp-[x0+dx,cy,cz])
def lierre(P,R,n=9):pass
S_=1.20;PE=1.105
def p_thetis(P,C,R):bj.diademe(P,C);ceinture(P,R,S_,bj.ARGENT);fibules(P,R,bj.ARGENT);boucles_oreilles(P,C,bj.PERLE,bj.ARGENT);gorge(P,pend=bj.TURQ);bracelets(P,bj.ARGENT)
def p_idaia(P,C,R):bj.couronne(P,C,(bj.OR,),L=.036,l=.015);ceinture(P,R,S_);fibules(P,R);boucles_oreilles(P,C,bj.OR);gorge(P,perle=bj.OR,r=.0036,n=34);bracelets(P)
def p_fleurs(P,C,R):bj.couronne(P,C,(bj.FEUILLE,),fleurs=11);ceinture(P,R,S_ if R is ROBES['ionienne'] else PE);fibules(P,R);bracelets(P,haut=False)
def p_feuilles(P,C,R):bj.couronne(P,C,(bj.FEUILLE,),L=.040,l=.017);ceinture(P,R,PE);fibules(P,R);bracelets(P)
def p_bain(P,C,R):bj.couronne(P,C,(bj.FEUILLE,),fleurs=11);gorge(P);bracelets(P)
def p_bain2(P,C,R):boucles_oreilles(P,C);gorge(P,perle=bj.OR,r=.0036,n=34);bracelets(P)
def p_simple(P,C,R):bj.cercle_tete;Pp,dd=bj.cercle_tete(C,1.750,.014,-.040,n=36);P.tube(Pp,.0036,bj.OR,5,K=5,ferme=True,dehors=dd);ceinture(P,R,PE);fibules(P,R);boucles_oreilles(P,C);bracelets(P,haut=False)
lg=lambda te,dos:longue(te,3,dos=dos,bas=(1.0,1.19));bo=lambda te,dos:longue(te,7,boucle=.007,bas=(1.08,1.26),onde=.085,nb=(36,20),nt=30,tours=3,dos=dos);ci=lambda te,dos:chignon(te)
modele('thetis','f15','ionienne',lg,p_thetis,'chatain');modele('idaia','f03','ionienne',bo,p_idaia,'roux')
modele('naiade','f03','peplos',lg,p_fleurs,'brun');modele('dryade','f11','peplos',bo,p_feuilles,'roux');modele('oreade','f15','peplos',ci,p_simple,'chatain');modele('charite','f03','ionienne',ci,p_fleurs,'blond');modele('baigneuse','f11','bain',ci,p_bain2,'chatain');modele('ondine','f15','bain',lg,p_bain,'roux')
# ---------- la robe de la baigneuse, jetée sur un rocher (pose_robe.py) : une figure sans corps, qui ne bouge pas
def robe_posee(nom):
    sys.path.insert(0,'/tmp');from os_ import NY,lire
    M0=lire(NY,'ex_f').view(np.float16).astype(float).reshape(-1,35,3,4)[NY[0]['clips_f']['nRepos']['start'],0];M0=np.r_[M0,[[0,0,0,1]]];I=np.linalg.inv(M0);d=np.load('robe_posee.npz');fixe=lambda v:np.c_[v,np.ones(len(v))]@I[:3].T;os0=lambda n:np.eye(22)[np.zeros(n,int)]
    r=(1540,1032,200,200);b=lambda s:gaussian_filter(g.normal(size=(200,200)),s,mode='wrap')*s*3.5;L=np.clip(1+.16*b(9)+.14*b(3)+.14*b(1.1)-.35*np.clip(b(2.2)-.9,0,1),.45,1.5);COUL[r[1]:r[1]+200,r[0]:r[0]+200]=srgb(np.clip(np.array([.235,.215,.185])*L[...,None],0,1));MAT[r[1]:r[1]+200,r[0]:r[0]+200]=[0,.92,0];h=gaussian_filter(L,.8);n=np.dstack([-np.gradient(h,axis=1)*3,np.gradient(h,axis=0)*3,np.ones_like(h)]);REL[r[1]:r[1]+200,r[0]:r[0]+200]=n/np.linalg.norm(n,axis=2,keepdims=True)*.5+.5
    rv,rf=d['rv'],tri(d['rf']) if d['rf'].shape[1]==4 else d['rf'];lo=alleger(rv,rf,np.repeat(rv[rf.ravel()][:,:2],1,0),1100);v,f=lo[0],lo[1];c=np.cross(v[f[:,1]]-v[f[:,0]],v[f[:,2]]-v[f[:,0]]);ax=np.abs(c).argmax(1);P=v[f.ravel()];A=np.repeat(ax,3);uv=np.where((A==0)[:,None],P[:,[2,1]],np.where((A==1)[:,None],P[:,[0,2]],P[:,[0,1]]));uv=.5+uv/1.15;n=normales_soudees(v,f)[f.ravel()];K_,ia,inv=np.unique(np.round(np.c_[P,uv]*1e5).astype('i8'),axis=0,return_index=True,return_inverse=True);V=P[ia];F=inv.ravel().reshape(-1,3)
    roc=dict(v=fixe(V),f=F,n=n[ia],uv=cadre(uv[ia],r),w=os0(len(V)),cl=0,s=np.zeros(len(V)),bud={1:420,2:160})
    hv=lissage(d['v'].astype(float),d['f'],1,.3);U_=d['uv'].reshape(-1,2)*[2,1];v,f,uv,_=alleger(hv,d['f'],U_,4200)
    q=(1752,1032,288,432);o=objet('toile',hv,d['f'],U_);c=objet('roc',rv.astype(float),rf);A=creux(o,(q[2],q[3]),40,.20);bpy.data.objects.remove(o);bpy.data.objects.remove(c);A=gaussian_filter(np.maximum(A,median_filter(A,5)*.9),.8);fil=g.normal(size=(q[3],q[2]));L=.80*(1+.03*fil)*(.34+.66*np.clip(A,0,1));t=np.ones_like(L);col=np.dstack([L]*3);b_=np.minimum(np.arange(q[3]),np.arange(q[3])[::-1])
    for k in range(q[3]):
        m=np.zeros(q[2],bool)
        if b_[k] in(4,5,22,23):m[:]=True
        elif 7<=b_[k]<21:m=MEANDRE[6-(b_[k]-7)//2][(np.arange(q[2])//2)%8]>0
        col[k,m]=np.array([.80,.52,.16])*(L[k,m]/.80)[:,None];t[k,m]=0
    z=slice(q[1],q[1]+q[3]),slice(q[0],q[0]+q[2]);COUL[z]=srgb(np.clip(col,0,1));REL[z]=[.5,.5,1];MAT[z]=np.dstack([t,np.where(t>.5,.86,.42),np.where(t>.5,0,.85)])
    toile=dict(v=fixe(v),f=f,n=normales(v,f),uv=cadre(uv,q),w=os0(len(v)),cl=2,s=np.zeros(len(v)),bud={1:1100,2:360})
    MODELES[nom]=dict(pieces=[roc,toile],tete=None,te='f15',ch='roux');print(nom,len(roc['f']),len(toile['f']),flush=True)
robe_posee('robe')
pickle.dump(MODELES,open('femmes.pkl','wb'));np.savez('femmes-im.npz',c=(COUL*255+.5).astype('u1'),r=(np.clip(REL,0,1)*255+.5).astype('u1'),m=(np.clip(MAT,0,1)*255+.5).astype('u1'),a=(ALPHA*255+.5).astype('u1'))
Image.fromarray((COUL*255).clip(0,255).astype('u1')).resize((1024,1024)).save('f-couleur.jpg');Image.fromarray((REL*255).clip(0,255).astype('u1')).resize((1024,1024)).save('f-relief.jpg')
