# peau2.py : une peau sans défaut. Un seul teint du front aux orteils ; du portrait on ne garde que les sourcils et la couleur des lèvres, le reste est peint : fards, joues, racine des cheveux.
import sys;sys.path.insert(0,'/tmp/mh2');sys.path.insert(0,'/tmp/tete3d')
import numpy as np;from base2 import tri;from outils3d import raster,interp,bil,lisser,normales
from scipy.ndimage import gaussian_filter as G,binary_dilation as dil
from skimage.draw import polygon2mask
from PIL import Image
E=3400.;X0,Y0=-.14,1.866;N=1024;HT=.885 # la tête occupe le haut de la planche ; le bas : palette du corps, yeux, bouche
srgb=lambda l:np.where(l<=.0031308,l*12.92,1.055*np.maximum(l,1e-9)**(1/2.4)-.055)
def plier(u,c,l,a):x=np.linspace(0,1,2001);d=1+a*np.exp(-((x-c)/l)**2);g=np.r_[0,np.cumsum((d[1:]+d[:-1])/2)];return np.interp(u,x,g/g[-1])
Y1,Y2=1.800,1.440;ZC=-.012
def depliage(p):
    """un cylindre autour de la tête, resserré sur le visage"""
    th=np.arctan2(p[:,0],p[:,2]-ZC);u=plier(.5+th/(2*np.pi),.5,.13,3.4);v=plier(np.clip((Y1-p[:,1])/(Y1-Y2),0,1),.53,.20,1.6)*HT;return np.c_[u,v]
SD=[70,63,105,66,107,55,65,52,53,46];SG=[336,296,334,293,300,276,283,282,295,285];LE=[61,146,91,181,84,17,314,405,321,375,291,409,270,269,267,0,37,39,40,185]
# un teint choisi pour chacune, frais et lumineux (couleur vraie, non celle de la lumière du portrait)
TEINT=dict(thetis=(.490,.288,.205),idaia=(.600,.375,.285),naiade=(.530,.315,.220),dryade=(.415,.228,.140),oreade=(.590,.350,.250),charite=(.580,.360,.265),baigneuse=(.560,.335,.240),ondine=(.545,.310,.210),
 galatee=(.630,.425,.340),glauce=(.470,.268,.170),cymodoce=(.206,.099,.067),doris=(.525,.305,.210),thalie=(.605,.385,.295))
TEINT={k:tuple(np.array(c)*[1.09,.930,.690]) for k,c in TEINT.items()}
TEINT.update(thetis=(.530,.283,.186),glauce=(.500,.262,.182),galatee=(.600,.395,.340),cymodoce=(.325,.168,.108),doris=(.525,.285,.205),thalie=(.600,.345,.275)) # relevés sur leurs portraits
TEINT.update(achille=(.470,.245,.145),patrocle=(.440,.225,.130),menelas=(.480,.245,.145),ulysse=(.400,.195,.108),agamemnon=(.385,.185,.105),ajax=(.375,.178,.100),diomede=(.395,.190,.108),hector=(.375,.178,.100),paris=(.420,.205,.118),enee=(.380,.180,.100))
for k in 'achille patrocle menelas ulysse agamemnon ajax diomede hector paris enee'.split():TEINT[k]=tuple(np.array(TEINT[k])*np.array([1.05,.965,.85])*dict(diomede=1.16,agamemnon=1.12,ajax=1.10,hector=1.08,enee=1.08).get(k,1.)) # un hâle plus chaud, comme sur les portraits
LEVRE=dict(dryade=(.98,.74,.84),cymodoce=(1.02,.70,.80),glauce=(1.0,.62,.68))
def nappe_(z,C):
    o=np.zeros(C.shape[:2],bool);o[520:1000,300:660]=True;return o
def poly(P,s,w=(1100,1330)):return G(polygon2mask((1330,952),np.c_[(Y0-P[:,1])*E,(P[:,0]-X0)*E])*1.,s)
def peindre(t,p,F,uv,cheveux,marge,graine=3):
    """p, F : la peau de la tête ; uv : sa planche ; marge : points du bord des paupières du haut et du bas"""
    n=t['n'];z=t['z'];Q=t['Q'];C=z['face'].astype(float);W=z['fw'].astype(float);ton=np.array(TEINT[n]);H=int(N*HT)
    L=lambda a:a@np.array([.3,.55,.15]);g=np.random.default_rng(graine)
    # les sourcils du portrait, rapportés à la peau qui les entoure
    ms=np.zeros(W.shape);MS=np.zeros(W.shape)
    for S in(SD,SG):P=Q[S];c=P.mean(0);ms+=poly(c+(P-c)*[1.14,1.45,1]+[0,.0006,0],7);MS+=poly(c+(P-c)*[1.35,3.0,1],4)
    ms=np.clip(ms*1.25,0,1);autour=np.clip(MS-ms,0,1)*(W>.3);autour*=L(C)>np.percentile(L(C)[autour>.3],35);fond=np.stack([G(C[...,k]*autour,26)/np.maximum(G(autour,26),1e-4) for k in range(3)],-1);ra=np.clip(C/np.maximum(fond,1e-3),.03,1.);ra=ra.min(-1)
    bas=G(ra,.6);so=np.clip((.90-bas)/.62,0,1)*ms # force du poil, 0..1
    pl=Q[LE];c=pl.mean(0);ml=poly(c+(pl-c)*[.965,1.0,1]-[0,.0002,0],2.4);li=L(C);lm=np.median(li[(ml>.8)&(W>.3)]);grain=np.clip(G(li,1.2)/np.maximum(G(li,7),1e-3),.72,1.30)
    T_,Bc,_=raster(uv*[N,N],F,N,z=np.hypot(p[:,0],p[:,2]-ZC));m=T_>=0;pu=interp(T_,Bc,F,p);nu=interp(T_,Bc,F,normales(p,F));nu/=np.linalg.norm(nu,axis=-1,keepdims=True)+1e-9
    fx,fy=(pu[...,0]-X0)*E,(Y0-pu[...,1])*E;face=lisser(nu[...,2],.05,.35)*(pu[...,2]>.0)*m
    lit=lambda I:np.where(m,0,0)*1.
    def lire(I):o=np.zeros((N,N));o[m]=bil(I,fx[m],fy[m])[:,0];return o*face
    X=np.ones((N,N,3))*ton;x,y,zz=pu[...,0],pu[...,1],pu[...,2];ax=abs(x)
    bosse=lambda cx,cy,sx,sy:np.exp(-((ax-cx)/sx)**2-((y-cy)/sy)**2)*face
    ye=Q[[33,133,263,362],1].mean();xe=abs(Q[[468,473],0]).mean();yn=Q[1,1];yb=Q[[13,14],1].mean()
    # les joues, le bout du nez, le menton et les oreilles un peu plus roses, le creux des joues un peu plus chaud
    rose=.42*bosse(.043,yn+.002,.019,.014)+.30*bosse(0,yn-.001,.010,.009)+.16*bosse(0,Q[152,1]+.012,.014,.009)+.18*bosse(.0,Q[10,1]-.018,.030,.012)+.30*lisser(ax,.064,.072)*(y<1.67)*(y>1.58)*(zz<.01);X*=1+rose[...,None]*np.array([.05,-.20,-.17])
    X*=1-.10*(np.exp(-((ax-.053)/.010)**2-((y-(yn-.014))/.022)**2)*m)[...,None]*np.array([.6,1.,1.1]);X*=1+.05*(bosse(0,Q[10,1]-.012,.020,.014)+bosse(.040,ye-.014,.012,.006)+bosse(0,yn+.018,.005,.018))[...,None]
    # le fard des paupières et le trait au ras des cils
    for (M,fo,la,lar) in((marge[0],1.,.0015,.0080),(marge[1],.60,.0009,.0048)):
        for s in(-1,1):
            q=M[M[:,0]*s>0];q=q[np.argsort(q[:,0])];l=np.linspace(0,1,120);k_=np.r_[0,np.cumsum(np.linalg.norm(np.diff(q,axis=0),axis=1))];k_/=k_[-1];c=np.stack([np.interp(l,k_,q[:,k]) for k in range(3)],-1);zo=m&(ax>.008)&(x*s>0)&(abs(y-ye)<.03)&(zz>.0)
            from scipy.spatial import cKDTree
            d,i=cKDTree(c).query(pu[zo]);0;ext=l[i] if s>0 else 1-l[i];o=np.exp(-(d/lar)**2)*(.55+.45*ext);X[zo]*=1-fo*.42*o[:,None]*np.array([.70,1.,1.02]);tr=np.clip(np.exp(-(d/(la*(.75+.55*ext)))**2)*1.25,0,1)*(.72+.28*ext)*fo;X[zo]=X[zo]*(1-tr[:,None])+np.array([.020,.012,.009])*tr[:,None]
    # le grain vrai de la peau, pris au portrait : pores, fines rougeurs, petits reliefs. Ses lumières et ses taches, plus larges, restent dehors
    lg=np.log(np.clip(C,.004,None));bon=(W>.5)*1.;bon*=np.clip(1-ms*3,0,1);li_=L(C);med=np.median(li_[(bon>.5)&(nappe_(z,C))]);bon*=(li_>med*.55)*(li_<med*1.75)
    for e_ in((468,),(473,)):c=Q[list(e_)].mean(0);yy,xx=np.mgrid[0:1330,0:952];bon*=1-np.exp(-(((xx/E+X0-c[0])/.0215)**2+((Y0-yy/E-c[1]-.001)/.0135)**2)**2*1.0)
    bon*=1-poly(pl.mean(0)+(pl-pl.mean(0))*[1.10,1.35,1],3);bon=G(np.minimum(bon,G(bon,2.)),1.2)
    fl=lambda I,si:G(I*bon,si)/np.maximum(G(bon,si),.02);De=np.stack([np.clip(lg[...,k]-fl(lg[...,k],26),-.10,.10)*.20+np.clip(lg[...,k]-fl(lg[...,k],3.6),-.15,.15)*1.0 for k in range(3)],-1)*bon[...,None];De=De*.30+De.mean(-1,keepdims=True)*.70;De*=min(1.,.0150/max(De[...,1][bon>.8].std(),1e-4))
    va=lisser(nu[...,2],.42,.66)*(zz>.0)*m*lisser(y,Q[152,1]+.004,Q[152,1]+.014)*(1-lisser(y,Q[10,1]-.016,Q[10,1]-.004))*(1-.62*np.exp(-((ax/.017)**2))*lisser(y,Q[13,1]+.006,Q[13,1]+.012)*(1-lisser(y,ye,ye+.016)));Dt=np.zeros((N,N,3));Dt[m]=bil(De,fx[m],fy[m]);pb=np.zeros((N,N));pb[m]=bil(bon,fx[m],fy[m])[:,0];va=va*pb
    br_=lambda a,b_:(lambda q:q/q.std())(G(g.normal(size=(N,N)),a)-G(g.normal(size=(N,N)),b_)*0);sy=.016*br_(.9,0)+.014*br_(2.6,0)+.013*br_(7.,0);ro2=br_(5.,0);Sy=sy[...,None]*np.array([.9,1.05,1.1])+.010*ro2[...,None]*np.array([.6,-1.,-.8]);X*=np.exp(Dt*va[...,None]+Sy*((1-.75*va)*lisser(y,1.462,1.530))[...,None]*m[...,None])
    # les sourcils du portrait, poil par poil
    Rb=np.clip(C/np.maximum(fond,1e-3),.05,1.06);br=np.zeros((N,N,3));br[m]=bil(Rb,fx[m],fy[m]);bm=np.clip(lire(ms),0,1)*np.clip(lire(G(np.clip((.93-Rb[...,0])/.10,0,1),1.1)),0,1);from scipy.ndimage import label
    lb,nb=label(G(bm,1.0)>.16);gr=np.zeros_like(bm)
    for cote in(pu[...,0]>0,pu[...,0]<0):
        if nb:co_=np.bincount((lb*(cote&m)).ravel(),minlength=nb+1);co_[0]=0;gr=np.maximum(gr,(lb==co_.argmax())*1.)
    bm=bm*np.clip(G(gr,1.6)*1.5,0,1);bout=dict(oreade=.262,charite=.254,baigneuse=.254).get(n,.300);bm=bm*(1-lisser(abs(np.arange(N)[None]/N-.5),bout-.016,bout));bl=br.mean(-1);br=np.stack([bl**e_ for e_ in(.90,1.03,1.12)],-1);X=X*(1-bm[...,None]+bm[...,None]*np.clip(br,.05,1.05)**.92)
    # les lèvres du portrait : leur chair, leurs plis, leur éclat ; ce qui s'ouvrait entre elles est comblé
    le=np.array(LEVRE.get(n,(.95,.53,.56)));lo_=(ml>.35)*(W>.4)*(li>lm*.58)*(li<lm*1.75);lo_=G(lo_*1.,2.2);lo_=np.clip(lo_*1.6-.6,0,1);ch_=np.stack([C[...,k]*lo_+(1-lo_)*G(C[...,k]*lo_,7)/np.maximum(G(lo_*1.,7),1e-3) for k in range(3)],-1);moy=(C*lo_[...,None]).sum((0,1))/lo_.sum();large=np.stack([G(ch_[...,k]*ml,16)/np.maximum(G(ml,16),1e-3) for k in range(3)],-1);rl=np.clip(ch_/np.maximum(moy*.25+large*.75,1e-3),.62,1.38)
    brut=lambda I:(lambda o:(o.__setitem__(m,bil(I,fx[m],fy[m])[:,0]),o)[1])(np.zeros((N,N)))*(zz>.045);l_=np.maximum(brut(ml),(zz>.045)*(ax<.024)*(abs(y-yb)<.0035)*(nu[...,2]<.12)*brut(poly(pl.mean(0)+(pl-pl.mean(0))*[1.06,1.25,1],1.5)));rt=np.ones((N,N,3));rt[m]=bil(rl,fx[m],fy[m]);rl_=rt@np.array([.3,.5,.2]);rm=rl_[:,::-1];wo=G(np.clip((rm*.95-rl_)/.10,0,1)*(l_>.05),1.6)[...,None];wo=np.clip(wo*1.5,0,1);rt=rt*(1-wo)+rt[:,::-1]*wo;rt=1+(rt-1)*(lisser(l_,.1,.6)*lisser(abs(y-yb-.0015),.0016,.0042))[...,None];ro_=lisser(.30-nu[...,2],0,.45)*(abs(y-yb)<.006);ro_=G(ro_,1.1)
    co=ton*le*np.clip(rt,.5,1.6)**1.05;co*=1-.60*ro_[...,None];X=X*(1-.94*l_[...,None])+co*.94*l_[...,None]
    # la racine des cheveux : une lisière de petits cheveux, puis le crâne à leur couleur
    yf=Q[10,1]+.028;ligne=np.where(zz>-.005,yf-(ax/.066)**2.6*.046,np.where(zz>-.045,1.668,1.602));ligne=np.where(zz>-.005,ligne,ligne+(yf-.050-ligne)*lisser(zz,-.030,-.005));fr=G(g.normal(size=(N,N)),(9,.8));fr/=fr.std();e=y-ligne+.0024*fr;sc=lisser(e,-.006,.020)*m
    fil=G(g.normal(size=(N,N)),(14,.9));fil/=fil.std();h=np.array(cheveux[0])*.75+np.array(cheveux[1])*.16;X=X*(1-sc[...,None])+h*np.clip(1+.28*fil,.4,1.8)[...,None]*sc[...,None]
    X*=(1+.012*G(g.normal(size=(N,N)),.8)*2.8)[...,None]
    # déborder autour des pièces
    mu=m.copy()
    for _ in range(8):k=dil(mu)&~mu;w=G(mu*1.,1);a=np.stack([G(X[...,c]*mu,1) for c in range(3)],-1)/np.maximum(w,1e-6)[...,None];X[k]=a[k];mu|=k
    X[~mu]=ton
    # le bas de la planche : palette du corps (de gauche à droite : teint, rose, ongle), intérieur de la bouche, gencives, langue, dents, œil
    X[H+4:]=ton;u=np.linspace(0,1,256)[None,:,None];X[H+8:H+40,8:264]=ton*(1+u*np.array([.04,-.30,-.24]));X[H+8:H+40,272:304]=ton*[1.10,1.16,1.50];X[H+8:H+40,312:344]=[.055,.012,.011];X[H+8:H+40,352:384]=[.30,.085,.080];X[H+8:H+40,392:424]=[.33,.10,.095];d=np.linspace(0,1,32)[:,None,None];X[H+8:H+40,432:688]=dentition(256)
    return (np.clip(srgb(X),0,1)*255).round().astype('u1'),m
def dentition(w,h=32):
    """une demi-arcade : incisives, canine, prémolaires ; gencive en haut, petits jours entre les dents"""
    x=(np.arange(w)+.5)/w*32;yh=(np.arange(h)+.5)/h;b=np.cumsum([0,4.35,6.6,7.4,6.8,6.8,9]);o=np.ones((h,w,3))*[.60,.545,.47]
    for a_,c in zip(b[:-1],b[1:]):
        k=(x>=a_)&(x<c);u=np.abs((x[k]-(a_ if a_ else -c)-(c-(a_ if a_ else -c))/2)/((c-(a_ if a_ else -c))/2));o[:,k]*=(1-.16*u**3-.50*np.clip((u-.93)/.07,0,1))[None,:,None];coin=np.clip((u[None]**4*.22+yh[:,None]-1.0)/.05,0,1);o[:,k]*=(1-.85*coin)[...,None];ge=.20+.16*u**2.5;g_=np.clip((ge[None]-yh[:,None])/.06,0,1)[...,None];o[:,k]=o[:,k]*(1-g_)+np.array([.36,.13,.115])*g_
    return o
# repères de la palette
V_=(HT*N+24)/N;PAL=dict(corps=lambda r:np.c_[(8.5+np.clip(r,0,1)*255)/N,np.full(len(r),V_)],ongle=(288/N,V_),gorge=(328/N,V_),gencive=(368/N,V_),langue=(408/N,V_),dent=(560/N,V_));UD=lambda ax,h:np.c_[(434+np.clip(ax/.032,0,1)*252)/N,(HT*N+9+np.clip(h,0,1)*30)/N] # h : 0 la gencive, 1 le bord de la dent
