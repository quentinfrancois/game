# tete2.py : la tête de chaque femme, sculptée dans le corps lui-même (base MakeHuman, CC0) d'après les 478 repères de son portrait,
# avec ses expressions : paupières, mâchoire, sourire, lèvres, sourcils. Rend tous les points du corps, yeux, dents et langue compris.
import sys;sys.path.insert(0,'/tmp/mh2');sys.path.insert(0,'/tmp/tete3d')
import numpy as np;from base2 import tri;from outils3d import TPS,procruste,lisser,normales
import os;HOM=os.environ.get('HOMME')=='1';B=dict(np.load('/tmp/mh4/b2.npz' if HOM else '/tmp/mh2/base.npz'));R0=dict(np.load('/tmp/mh4/r2.npz' if HOM else '/tmp/mh2/reperes.npz'))
OVALE=[10,338,297,332,284,251,389,356,454,323,361,288,397,365,379,378,400,377,152,148,176,149,150,136,172,58,132,93,234,127,162,21,54,103,67,109]
ME=dict(np.load('/tmp/mh2/marges.npz'));DOUX=0. if HOM else .08 # et la bouche garde un soupçon de sourire
NARINES=B['narines'].astype(float)
REPOS=.07 # au repos, la paupière couvre le haut de l'iris
# l'intérieur de la bouche : sa propre île sur la planche d'origine
DEDANS=(lambda q:(q[:,0]>.755)&(q[:,1]<.145))(B['vt'][B['ft']].mean(1))&(abs(B['x'][B['f']].mean(1)[:,0])<.1) # le bout d'un doigt partage ce coin de la planche
def _bouche(D):
    """les narines partagent ce coin de la planche : on ne garde que la bouche, la plus grande pièce d'un seul tenant"""
    from scipy.sparse import csr_matrix;from scipy.sparse.csgraph import connected_components
    f=B['f'][D];n=len(B['x']);a=np.r_[f[:,0],f[:,1],f[:,2]];b=np.r_[f[:,1],f[:,2],f[:,3]];c=connected_components(csr_matrix((np.ones(len(a)),(a,b)),(n,n)),directed=False)[1][f[:,0]];k,m=np.unique(c,return_counts=True);r=D.copy();r[D]=c==k[m.argmax()];return r
DEDANS=_bouche(DEDANS)
# chaque expression du jeu : un mélange d'unités du visage
EXPR=dict(
 cligne=dict(eyeBlinkLeft=1.,eyeBlinkRight=1.),
 machoire=dict(jawOpen=.62),
 sourire=dict(mouthSmileLeft=.62,mouthSmileRight=.62,cheekSquintLeft=.45,cheekSquintRight=.45,mouthDimpleLeft=.15,mouthDimpleRight=.15,eyeSquintLeft=.25,eyeSquintRight=.25),
 ou=dict(mouthPucker=.85,mouthFunnel=.35),
 large=dict(mouthStretchLeft=.45,mouthStretchRight=.45,mouthDimpleLeft=.35,mouthDimpleRight=.35),
 serre=dict(mouthPressLeft=.5,mouthPressRight=.5,mouthRollLower=.45,mouthRollUpper=.35),
 dents=dict(mouthLowerDownLeft=.55,mouthLowerDownRight=.55,mouthUpperUpLeft=.35,mouthUpperUpRight=.35),
 leve=dict(browInnerUp=.8,browOuterUpLeft=.8,browOuterUpRight=.8,eyeWideLeft=.25,eyeWideRight=.25),
 fronce=dict(browDownLeft=.8,browDownRight=.8,noseSneerLeft=.12,noseSneerRight=.12),
 plisse=dict(eyeSquintLeft=1.,eyeSquintRight=1.))
from nezsculpt import sculpter;N_FIN=19158 # les points ajoutés autour du nez (affiner.py)
def anneau(g):return np.unique(B[g])
OL,OR_=anneau('g_helper-l-eye'),anneau('g_helper-r-eye');DH,DB,LA=anneau('g_helper-upper-teeth'),anneau('g_helper-lower-teeth'),anneau('g_helper-tongue')
def _bord_oeil(s):
    """le bord libre des paupières : les points du corps les plus proches du globe, autour de l'ouverture"""
    x=B['x'];F=B['f'];c=x[OL if s>0 else OR_].mean(0);return c
def globe(c,r,seg=28):
    """un œil rond et lisse ; rend points, faces et place sur l'iris (1 = bord de l'iris)"""
    ri=.00635;ai=np.arcsin(ri/r);A=np.r_[0,ai*.25,ai*.45,ai*.72,ai*.97,ai*1.06,np.linspace(ai*1.35,1.75,8)];P=[[0,0,1.]];Q=[[0,0]];F=[];k0=1
    for i,a in enumerate(A[1:]):
        t=np.arange(seg)/seg*2*np.pi+(i%2)*np.pi/seg;P+=list(np.c_[np.sin(a)*np.cos(t),np.sin(a)*np.sin(t),np.full(seg,np.cos(a))]);Q+=list(np.c_[np.cos(t),np.sin(t)]*(a/ai));j=np.arange(seg);n=(j+1)%seg
        if i==0:F+=list(np.c_[np.zeros(seg,int),1+j,1+n])
        else:
            p=k0-seg;F+=list(np.c_[p+j,k0+j,p+n])+list(np.c_[p+n,k0+j,k0+n]) if i%2 else list(np.c_[p+j,k0+j,k0+n])+list(np.c_[p+j,k0+n,p+n])
        k0+=seg
    return np.array(P)*r+c,np.array(F),np.array(Q)
def clore(v):
    """les lèvres se touchent sur toute leur longueur : aucun jour entre elles"""
    F=B['f'];r=np.intersect1d(np.unique(F[DEDANS]),np.unique(F[~DEDANS]));r=r[abs(v[r,0])<.03];o=r[np.argsort(v[r,0])];x=v[o,0]
    # le fil du haut et le fil du bas de l'ouverture
    g=np.linspace(x.min(),x.max(),24);hi=np.array([v[o[abs(x-t)<.0022],1].max() for t in g]);lo=np.array([v[o[abs(x-t)<.0022],1].min() for t in g]);m=(hi+lo)/2;m=np.convolve(np.r_[m[0],m[0],m,m[-1],m[-1]],[.1,.2,.4,.2,.1],'valid');y=np.interp(x,g,m);ha=v[o,1]>y;d=np.zeros((len(o),3));d[:,1]=y-v[o,1]+np.where(ha,-.00025,.00025)
    nb=np.unique(F);k=nb[(abs(v[nb,0])<.032)&(abs(v[nb,1]-m.mean())<.014)&(v[nb,2]>.03)];yk=np.interp(v[k,0],g,m);out=v.copy()
    for c in(0,1):
        q=o[ha==bool(c)];dq=d[ha==bool(c)];kk=k[(v[k,1]>yk)==bool(c)];w=np.exp(-(np.linalg.norm(v[kk][:,None]-v[q][None],axis=-1)/.0032)**2);out[kk]=v[kk]+(w[:,:,None]*dq[None]).sum(1)/np.maximum(w.sum(1),1e-9)[:,None]*w.max(1)[:,None]
    return out
CANON=dict(tiers=.0600,force=.85)
MER=('thetis','glauce','galatee','cymodoce','doris','thalie') # Thétis et les Néréides gardent les hauteurs de leur portrait : un nez raccourci sans être aminci paraît gros
def canons(Q,n):
    """les proportions des dessinateurs : le nez prend un tiers du visage, le bas un tiers ; l'aile du nez tombe sous le coin de l'œil ; entre les yeux, la place d'un œil ; la fente des lèvres au tiers du bas ; les commissures sous le bord des iris"""
    from scipy.interpolate import PchipInterpolator as Pc
    Q=Q.copy();f=CANON['force'];fv={'thalie':.65,'glauce':.55}.get(n,.45) if n in MER else f;so=Q[[105,334,52,282],1].mean();ne,bo,me=Q[2,1],Q[13,1],Q[152,1];T3=CANON['tiers']*(1.06 if HOM else 1.)
    n1=so-(so-ne)+fv*max(0,(so-ne)-T3);b1=(ne-me)-fv*max(0,(ne-me)-T3);m1=n1-b1;o1=n1-b1*((ne-bo)/(ne-me)*.5+.5*.335);hi=Q[168,1]
    dy=Pc([me-.06,me,bo,ne,hi,hi+.1],[m1-me,m1-me,o1-bo,n1-ne,0,0]);Q[:,1]+=dy(np.clip(Q[:,1],me-.059,hi+.09))
    # les yeux : un peu plus grands, et l'écart se rapproche de la largeur d'un œil
    oe=((abs(Q[33,0]-Q[133,0])+abs(Q[263,0]-Q[362,0]))/2);ec=abs(Q[133,0]-Q[362,0]);de=.5*max(0,ec-oe*1.05)/2*(0 if HOM else 1)
    for a_,b_ in((33,133),(263,362)):
        c=(Q[a_]+Q[b_])/2;g=np.exp(-(((Q[:,:2]-c[:2])/[.023,.020])**2).sum(1));Q[:,0]-=np.sign(c[0])*de*g
        if not HOM:g=np.exp(-(((Q[:,:2]-c[:2]+[np.sign(c[0])*de,0])/[.021,.014])**2).sum(1));Q=Q+(Q-c)*([.08,.05,0] if n in MER else [.03,.03,0])*g[:,None]
    # le nez : d'une aile à l'autre, l'écart des yeux
    ec=abs(Q[133,0]-Q[362,0]);la=abs(Q[129,0]-Q[358,0]);k=1-f*max(0,1-ec*(1.10 if HOM else {'dryade':1.10,'cymodoce':1.16}.get(n,1.0))/la);y1=Q[1,1];g=np.exp(-((Q[:,1]-y1+.003)/.011)**2)+.45*np.exp(-((Q[:,1]-y1-.016)/.010)**2);g=np.clip(g,0,1)*lisser(-abs(Q[:,0]),-.030,-.021);Q[:,0]*=1-(1-k)*g
    return Q
FIN=dict(thetis=.13,glauce=.13,galatee=.14,cymodoce=.12,doris=.14,thalie=.15)
PULPE=dict(thetis=(.17,-.045),glauce=(.12,-.045),cymodoce=(.12,-.03),galatee=(.08,-.03))
def fabriquer(n,sym=.8,lisse=.0015):
    z=np.load(f'/tmp/tete3d/r/{n}-tete.npz');Q=z['q'].astype(float);q=R0['q'].astype(float).copy();ok=R0['ok'];x=B['x'].astype(float)
    from scipy.spatial.distance import cdist
    # repères symétriques des deux côtés
    m=cdist(q*[-1,1,1],q).argmin(1);m2=cdist(Q*[-1,1,1],Q).argmin(1);q=(q+q[m]*[-1,1,1])/2;Qs=(Q+Q[m]*[-1,1,1])/2;Q=Qs*sym+Q*(1-sym);Q[:,0]-=np.median(Q[[1,4,9,8,168,152,10,0,17],0])
    if HOM:Q=Q+np.array([0,.0104,-.0113]) # les yeux à la hauteur que les casques et les regards attendent
    # un peu de grâce : les yeux à peine plus grands, le nez et la mâchoire plus fins, les commissures qui remontent
    for a_,b_ in((33,133),(263,362)):
        c=(Q[a_]+Q[b_])/2;g_=np.exp(-(((Q[:,:2]-c[:2])/[.021,.014])**2).sum(1));Q=Q+(Q-c)*[.05,.03,0]*g_[:,None]*(not HOM)
    g_=np.exp(-((Q[:,1]-Q[1,1]+.002)/.012)**2)*(abs(Q[:,0])<.024);Q[:,0]*=1-.03*g_*(not HOM);g_=lisser(-Q[:,1],-Q[13,1]-.012,-Q[152,1]-.004)*(abs(Q[:,0])>.012);Q[:,0]*=1-.02*g_*(not HOM)
    so_=[70,63,105,66,107,55,65,52,53,46,336,296,334,293,300,276,283,282,295,285];Q[so_,1]-=dict(thetis=.0034,idaia=.0022,oreade=.0018).get(n,.0012) # les sourcils à leur hauteur du portrait
    Q=canons(Q,n)
    if n in PULPE: # des lèvres aussi pleines que sur le portrait
        k_,l_=PULPE[n];ym=Q[13,1];g_=np.exp(-(Q[:,0]/.030)**2-((Q[:,1]-ym)/.011)**2);Q[:,1]+=(Q[:,1]-ym)*k_*g_;Q[:,0]*=1+l_*g_;Q[:,2]+=.0012*g_
    w=ok*1.;w[OVALE]*=.15;w[468:]=0;s,R,t=procruste(q,Q,w);R=np.eye(3);P=s*q;t=(w[:,None]*(Q-P)).sum(0)/w.sum();sim=lambda X:s*X+t
    d=Q-sim(q);d[OVALE,2]*=.0;d[:,2]*=.8
    k=ok.copy();k[468:]=False
    # le crâne suit la tête sans se déformer, la base du cou ne bouge pas
    F=B['f'];nb=x[np.unique(F)];cr=nb[(nb[:,1]>1.60)&((nb[:,2]<-.02)|(nb[:,1]>1.752))&(abs(nb[:,0])<.072)];cr=cr[::9];or_=nb[(abs(nb[:,0])>.072)&(nb[:,1]>1.60)][::14];ba=nb[(nb[:,1]>1.38)&(nb[:,1]<1.485)&(abs(nb[:,0])<.16)][::7]
    a=np.r_[q[k],cr,or_,ba];b=np.r_[sim(q)[k]+d[k],sim(cr),sim(or_),ba];u=np.unique(np.round(a,4),axis=0,return_index=True)[1];T=TPS(a[u],b[u],lisse=lisse)
    poids=lisser(x[:,1],1.415,1.50)*(abs(x[:,0])<.19) # plus bas, le corps reste tel quel
    v=x+(T(x)-x)*poids[:,None]
    # les yeux, les dents et la langue : des pièces dures, seulement déplacées
    for g in(OL,OR_):c=(x[g].min(0)+x[g].max(0))/2;e=.5*(s+1);v[g]=T(c[None])[0]+(x[g]-c)*e
    g=np.r_[DH,DB,LA];cm=q[[13,14]].mean(0);v[g]=T(cm[None])[0]+(x[g]-cm)*[s*.86,s*.94,s*.94]-[0,0,.0042] # un peu en retrait : rien de blanc ne perce entre les lèvres closes
    cl_=v[LA].mean(0);v[LA]=cl_+(v[LA]-cl_)*[.82,.70,.92]-[0,.0125,.0100]
    U={}
    for e,M in EXPR.items():
        d_=sum(B['u_'+k_]*c for k_,c in M.items()).astype(float);i=np.where((np.abs(d_)>1e-5).any(1))[0];r=np.zeros_like(x);r[i]=T(x[i]+d_[i])-T(x[i]);dur=np.isin(i,g);r[i[dur]]=d_[i[dur]]*s;U[e]=r
    v=v+U['cligne']*REPOS+U['sourire']*(0. if n in('thetis','glauce','galatee','cymodoce','doris') else DOUX);v=clore(v);U['cligne']=U['cligne']*(1-REPOS)
    # les paupières épousent le globe, ouvertes comme fermées : leur bord se pose dessus, le reste passe devant
    O=[];nb_=np.unique(B['f']);r=.0138;cs=[(v[g].min(0)+v[g].max(0))/2 for g in(OL,OR_)];cm_=(cs[0]+cs[1]*[-1,1,1])/2;zc_=None
    for sg,g in((1,OL),(-1,OR_)):
        c=cm_*[sg,1,1];re=(v[g].max(0)-v[g].min(0))[0]/2;mg=np.r_[ME[f'h{sg}'],ME[f'b{sg}']];zs=np.linspace(c[2]-.012,c[2]+.012,241);e=np.linalg.norm(v[mg][None]-np.stack([np.full(241,c[0]),np.full(241,c[1]),zs],-1)[:,None],axis=-1);b_=abs(e-r-.0004).sum(1);zc_=zs[b_.argmin()] if zc_ is None else zc_;c1=np.array([c[0],c[1],zc_]);v[g]=c1+(v[g]-c)*(r/re);c=c1;O.append((c,r));k=nb_[np.linalg.norm(v[nb_]-c,axis=1)<.034]
        def bords(X,ids,ja):
            e=X[ids]-c;d_=np.linalg.norm(e,axis=1,keepdims=True);return e/d_*(r+ja)-e
        for it in(0,1):
            pose=lambda:v[k]+(U['cligne'][k] if it else 0)
            ids=ME[f'h{sg}'] if it else mg;X=(v+U['cligne']) if it else v;D=bords(X,ids,.0004+.0006*it)
            if it: # fermée, la paupière du haut vient se poser sur celle du bas
                lb=v[ME[f'b{sg}']];a_=v[ids];cb=np.stack([np.interp(a_[:,0],lb[:,0],lb[:,q]) for q in range(3)],-1)+[0,.0002,0];e_=cb-c;cb=c+e_/np.linalg.norm(e_,axis=1,keepdims=True)*(r+.0011);D=cb-X[ids]
            0
            w_=np.exp(-(np.linalg.norm(X[k][:,None]-X[ids][None],axis=-1)/.0035)**2);pr=w_.max(1);de=(w_[:,:,None]*D[None]).sum(1)/np.maximum(w_.sum(1),1e-9)[:,None]*pr[:,None]
            if it:U['cligne'][k]+=de
            else:v[k]+=de
            for _ in range(2):
                X=pose();e=X-c;d_=np.linalg.norm(e,axis=1);ja=.0004+.0008*it;m_=(d_<r+ja)&(d_>r*.60)&(e[:,2]>-.002);dd=e/d_[:,None]*(r+ja-d_)[:,None]*m_[:,None]
                if it:U['cligne'][k]+=dd
                else:v[k]+=dd
            if it and n in MER: # le revers de la paupière reste derrière elle : il perçait en petits traits noirs
                no_=normales(v,tri(B['f'][~DEDANS]))[k];e=v[k]-c;d_=np.linalg.norm(e,axis=1);rv=((no_*e).sum(1)/d_<.15)&(d_<r+.0045)&(e[:,2]>0);X=pose();e=X-c;d_=np.linalg.norm(e,axis=1);U['cligne'][k]+=e/d_[:,None]*(np.minimum(d_,r+.0003)-d_)[:,None]*rv[:,None]
    # le nez : sculpté par volumes dans la maille fine, la planche garde la place d'avant
    P=T(q[[129,358,2]]);F_=tri(B['f'][~DEDANS]);nb=np.unique(F_);k=nb[(abs(v[nb,0])<.003)&(v[nb,1]>P[2,1]+.004)&(v[nb,1]<P[2,1]+.022)];tip=v[k[v[k,2].argmax()]]*[0,1,1]
    zone=np.unique(B['f'][(B['f']>=N_FIN).any(1)&~DEDANS]);A=(P[1,0]-P[0,0])/2*1000;v,nar,vu,aon,fon=sculpter(v,F_,n,abs(A),(P[2,1:]-tip[1:])*1000,tip,zone,poche=NARINES)
    if n in FIN: # tout le nez resserré d'un bloc, une fois sculpté : ailes, pointe et narines gardent leur dessin
        dy=(v[:,1]-tip[1])*1000;ax_=abs(v[:,0])*1000;w_=lisser(dy,-17.,-9.5)*(1-lisser(dy,6.,36.))*(1-lisser(ax_,16.,32.))*lisser(v[:,2],tip[2]-.046,tip[2]-.030);v[:,0]*=1-FIN[n]*w_;A=A*(1-FIN[n])
    return dict(v=v,vu=vu,nez=(tip,abs(A),(P[2,1:]-tip[1:])*1000),U=U,O=O,s=s,Q=Q,q=q,T=T,z=z,n=n,narv=nar,aon=aon,zone=zone,fon=fon)
def creux_nez(te,v,no,creux):
    """l'ombre des creux : lancer de rayons partout, sauf au nez où elle vient du volume sculpté (sa maille serrée rendait le calcul dix fois plus long)"""
    z=te['zone'];k=np.zeros(len(v),bool);k[z]=True;F=tri(B['f']);k2=k.copy();c=np.full(len(v),-1);g=np.round(v/.0022).astype(int);ic=z;_,pr,iv=np.unique(g[ic],axis=0,return_index=True,return_inverse=True);c=np.arange(len(v));c[ic]=ic[pr[iv.ravel()]];Fo=c[F];Fo=Fo[(Fo[:,0]!=Fo[:,1])&(Fo[:,1]!=Fo[:,2])&(Fo[:,2]!=Fo[:,0])] # le nez grossi sert d'écran aux voisins
    ut=np.setdiff1d(np.unique(F),z);o=np.zeros(len(no));V=np.r_[v[ut],v];m=len(ut);o[ut]=np.nan_to_num(creux(V,np.r_[no[ut],no[ut[:1]].repeat(len(v),0)],Fo+m,rayons=40,portee=.016,seuls=m)[:m],nan=1.);a=te['aon'];f=te['fon'];o[z]=a[z]*f;return o
if __name__=='__main__':
    from vue import vue;from PIL import Image
    T_=np.r_[tri(B['f']),tri(B['g_helper-l-eye']),tri(B['g_helper-r-eye']),tri(B['g_helper-upper-teeth']),tri(B['g_helper-lower-teeth']),tri(B['g_helper-tongue'])];R=[]
    for n in sys.argv[1:]:
        t=fabriquer(n);v=t['v'];h=(v[T_][:,:,1].min(1)>1.38)&(abs(v[T_][:,:,0]).max(1)<.16);f=T_[h];print(n,t['s'])
        zz=dict(np.load(f'/tmp/tete3d/r/{n}-tete.npz'));R.append(np.hstack([vue(zz['p'],zz['i0'],1.61,2300,N=500,a=.4)]+[vue(v+e,f,1.61,2300,N=500,a=a) for e,a in((0,0),(0,.4),(0,1.4),(t['U']['machoire'],.4),(t['U']['sourire'],.2),(t['U']['cligne'],.2))]))
    Image.fromarray(np.vstack(R)).save('/tmp/vues/Z.jpg')
