# peau3.py : la peau du visage vient du portrait lui-même, posée trait pour trait sur la tête sculptée : paupières, arêtes du nez, narines, lèvres, sourcils.
# On lui retire sa lumière de côté et ses taches, on la ramène au teint du corps, et elle se fond dans la peau peinte de peau2.py à l'approche de l'ovale.
import sys;sys.path[:0]=["/tmp/mh2","/tmp/tete3d"]
import numpy as np
from scipy.ndimage import gaussian_filter as G,map_coordinates as mc,binary_erosion as ero
from skimage.draw import polygon2mask
from outils3d import TPS,lisser
from scipy.spatial import cKDTree
import tete2 as TT
E=3400.;X0,Y0=-.14,1.866;HI,LI=1330,952
OVALE=TT.OVALE
LUM=np.array([.3,.55,.15])
H_=dict(o1=[33,246,161,160,159,158,157,173,133],o2=[263,466,388,387,386,385,384,398,362],b1=[33,7,163,144,145,153,154,155,133],b2=[263,249,390,373,374,380,381,382,362])
LEV=[61,185,40,39,37,0,267,269,270,409,291,375,321,405,314,17,84,181,91,146]
def px(P):return np.c_[(Y0-P[:,1])*E,(P[:,0]-X0)*E]
def poly(P,s=0):
    m=polygon2mask((HI,LI),px(P))*1.;return G(m,s) if s else m
def gros(P,kx,ky,dy=0.):c=P.mean(0);return c+(P-c)*[kx,ky,1]+[0,dy,0]
def reperes(t):
    """où tombent les 478 repères sur la tête finie"""
    x=TT.B['x'];v=t['v'];q=t['q'];nb=np.unique(TT.B['f']);nb=nb[x[nb,1]>1.5];a=cKDTree(x[nb]);d,i=a.query(q,k=6);w=np.exp(-(d/.0028)**2)+1e-9*(1/(d+1e-4));w/=w.sum(1,keepdims=True);return q+((v-x)[nb[i]]*w[...,None]).sum(1)
def plan(a,b,lisse=2e-4):
    """plaque mince à deux dimensions"""
    u=lambda d:np.where(d>0,d*d*np.log(np.maximum(d,1e-12)),0);k=20.;a_=a*k;n=len(a);K=u(np.linalg.norm(a_[:,None]-a_[None],axis=-1))+np.eye(n)*lisse;Q=np.c_[np.ones(n),a_];A=np.block([[K,Q],[Q.T,np.zeros((3,3))]]);c=np.linalg.solve(A,np.r_[b,np.zeros((3,2))])
    def f(P):P=P*k;return np.concatenate([u(np.linalg.norm(p[:,None]-a_[None],axis=-1))@c[:n]+np.c_[np.ones(len(p)),p]@c[n:] for p in np.array_split(P,40)])
    return f
def fente(t):
    F=TT.B['f'];r=np.intersect1d(np.unique(F[TT.DEDANS]),np.unique(F[~TT.DEDANS]));v=t['v'];r=r[abs(v[r,0])<.03];g=np.linspace(v[r,0].min(),v[r,0].max(),40);y=np.array([v[r[abs(v[r,0]-x)<.0024],1].mean() for x in g]);y=np.convolve(np.r_[y[0],y[0],y,y[-1],y[-1]],[.1,.2,.4,.2,.1],'valid');return g,y
def droit(t):
    """le portrait redressé, déformé pour que chaque trait tombe à sa place sur la tête"""
    z=t['z'];L0=z['q'].astype(float);L1=reperes(t);ok=t.get('ok');k=np.ones(478,bool);k[468:]=False;k&=TT.R0['ok']
    # les paupières : leur bord, des deux côtés
    for s,h,b in((1,'o2','b2'),(-1,'o1','b1')):
        for nom,id_ in((f'h{s}',H_[h]),(f'b{s}',H_[b])):
            m=t['v'][TT.ME[nom]];m=m[np.argsort(m[:,0]*s)][::-1];l=L1[id_];k[id_]=True;L1[id_,1]=np.interp(l[:,0],*(lambda o:(o[:,0],o[:,1]))(m[np.argsort(m[:,0])]))
    # la fente des lèvres : les deux lèvres du portrait se ferment exactement sur celle de la tête
    gx_,gy_=fente(t);hi,ba=[191,80,81,82,13,312,311,310,415],[95,88,178,87,14,317,402,318,324]
    for id_ in(hi,ba):L1[id_,1]=np.interp(L1[id_,0],gx_,gy_)+(.0004 if id_ is hi else -.0004);k[id_]=True
    a,b=L1[k][:,:2],L0[k][:,:2];u=np.unique(np.round(a,5),axis=0,return_index=True)[1];T=plan(a[u],b[u]);pas=8;yy,xx=np.mgrid[0:HI+pas:pas,0:LI+pas:pas];P=np.c_[xx.ravel()/E+X0,Y0-yy.ravel()/E];M=T(P);gx=((M[:,0]-X0)*E).reshape(xx.shape);gy=((Y0-M[:,1])*E).reshape(xx.shape);Y,X=np.mgrid[0:HI,0:LI]/pas;fx=mc(gx,[Y,X],order=1);fy=mc(gy,[Y,X],order=1)
    C=z['face'].astype(float);W=z['fw'].astype(float);return np.stack([mc(C[...,c],[fy,fx],order=1,mode='nearest') for c in range(3)],-1),mc(W,[fy,fx],order=1),L1
def visage(t,ton,taches=.0,force=.85,levre=(1.24,.96,1.08),moyen=.50,nez_=1.,barbe=0.,poil=None,orbite=1.,sourcil=1.,paupiere=0.,ample=.9):
    D,W,L=droit(t);lg=np.log(np.clip(D,.003,3.));ov=poly(gros(L[OVALE],.97,.985))
    yeux=np.maximum(poly(L[H_['o1']+H_['b1'][::-1]]),poly(L[H_['o2']+H_['b2'][::-1]]));ye=G((G(yeux,2.2)>.20)*1.,.9)
    lev=poly(gros(L[LEV],1.0,1.02),1.6);sou=sum(poly(gros(L[s],1.10,1.5,.0006),5) for s in([70,63,105,66,107,55,65,52,53,46],[336,296,334,293,300,276,283,282,295,285]));sou=np.clip(sou*1.2,0,1)
    W=W*ov;dedans=(W>.5)&(yeux<.05);bon=dedans*(1-np.clip(sou*2,0,1))*(1-np.clip(lev*2,0,1));li=(D@LUM);med=np.median(li[bon>.5]);bon*=(li>med*.42)*(li<med*2.3)
    def flou(I,s,w):w_=np.maximum(G(w,s),1e-4);return np.stack([G(I[...,c]*w,s)/w_ for c in range(3)],-1) if I.ndim==3 else G(I*w,s)/w_
    # remplir ce qui manque (trous, mèches au bord) par ce qui l'entoure
    fond=flou(lg,34,bon)
    plein=np.clip(G(dedans*1.,3)*1.6-.6,0,1)[...,None];lg=lg*plein+(1-plein)*fond
    # la lumière de côté : tout ce qui est plus large que trois millimètres devient symétrique
    k=np.maximum(dedans*1.,.0)+1e-3;bas=flou(lg,11,k);sy=(bas+bas[:,::-1])/2
    # l'ombre portée du nez ou d'une joue n'est que d'un côté : on garde le côté clair
    la,lb=bas@LUM,bas[:,::-1]@LUM;cl=lisser(la-lb,-.25,.25)[...,None];cl=cl*cl*(3-2*cl);sy=sy*.4+.6*(bas*cl+bas[:,::-1]*(1-cl));sy=(sy+sy[:,::-1])/2;lg=lg-bas+sy
    # l'arête du nez : les deux moitiés n'en font qu'une, sans le trait de soleil du portrait
    ar=poly(np.array([[L[i,0],L[i,1],0] for i in(168,122,188,174,198,129,219,1,439,358,420,399,412,351)]),5)[...,None];lg=lg*(1-ar)+ar*(lg+lg[:,::-1])/2;br_=flou(lg,5,k);lm=(br_@LUM)[...,None];lg=lg-ar*.35*(lm-flou(lg,22,k)@LUM[:,None])
    # le teint : au large, celui du corps
    w=bon+bon[:,::-1]+1e-3;large=flou(lg,80,np.minimum(w,1));lt=np.log(ton)
    mb=np.zeros(W.shape)
    if barbe>0: # la barbe garde sa vraie couleur : on la compare à la peau nue du front et des joues, pas à elle-même
        yb=L[13,1];co=(L[61]*[-1,1,1]+L[291])/2;yy,xx=np.mgrid[0:HI,0:LI];xa=abs(xx/E+X0);ya=Y0-yy/E;yj=np.interp(xa,[0,.016,.030,co[0]+.014,.052,.062,.070],np.array([-.004,-.005,-.011,.002,.017,.036,.060])+np.array([L[2,1],L[2,1],L[2,1],yb,yb,yb,yb]));forme=lisser(yj-ya,-.0025,.0050)*lisser(ya-L[152,1],-.030,-.012);forme=G(forme,4.)*(1-np.clip(lev*1.5,0,1))
        nue=bon*(1-np.clip(forme*3,0,1));sk=np.median(lg[nue>.5],0);ec=np.clip((sk@LUM-lg@LUM)-.08,0,1);ec=G(ec*k,7)/np.maximum(G(k,7),1e-3);ec=(ec+ec[:,::-1])/2;mb=np.clip(forme*np.clip(.55+ec*1.3,0,1),0,1);f_=forme[...,None]*.92;large=large*(1-f_)+(sk*.96)*f_
    rel=lg-large
    # les yeux creusés, les ailes du nez, l'ombre de la lèvre : on les garde ; les couleurs, plus sages sur la peau nue
    lum=(rel@LUM)[...,None];chro=rel-lum
    nez=poly(np.array([[L[i,0],L[i,1],0] for i in(168,122,198,129,98,164,327,358,420,351)]),6);philtre=poly(gros(L[LEV],1.15,1.7,.0010),7)
    trait=np.clip(np.maximum.reduce([np.clip(mb*1.3,0,1),nez,philtre*1.,sou*1.3,lev*1.5,poly(gros(L[H_['o1']+H_['b1'][::-1]],1.45,2.4,.001),6)+poly(gros(L[H_['o2']+H_['b2'][::-1]],1.45,2.4,.001),6)]),0,1)[...,None]
    # la paupière du haut : sa peau seule, sans les cils du portrait, qui s'étalaient en taches quand l'œil se ferme
    if paupiere>0:
        zp=np.zeros(W.shape)
        for h_ in('o1','o2'):
            if h_ not in H_:continue
            B_=L[H_[h_]];xs=np.sort(B_[:,0]);o_=np.argsort(B_[:,0]);yy,xx=np.mgrid[0:HI,0:LI];xm=xx/E+X0;yb=np.interp(xm,B_[o_,0],B_[o_,1]);dy=(Y0-yy/E)-yb;zp=np.maximum(zp,lisser(dy,-.0022,-.0008)*lisser(-dy,-.0052,-.0030)*lisser(xm,xs[0]-.001,xs[0]+.003)*lisser(-xm,-xs[-1]-.001,-xs[-1]+.003))
        zp=(G(zp,2.)*paupiere)[...,None];lum=lum*(1-zp)+zp*np.maximum(G(lum[...,0],26)[...,None]*.45,-.16);chro=chro*(1-.7*zp)
    fin=lum-G(lum[...,0],3.0)[...,None];moy=G(lum[...,0],3.0)[...,None]-G(lum[...,0],20)[...,None];gr=G(lum[...,0],20)[...,None]
    sage=np.clip(fin,-.030,.035)+np.clip(moy,-.045,.050)*moyen+gr*ample;nu=np.clip(ar[...,0]*(1-np.clip(poly(gros(np.array([[L[i,0],L[i,1],0] for i in(129,98,2,327,358,1)]),1.2,1.3),4)*1.3,0,1)),0,1)[...,None];doux=np.clip(fin,-.030,.05)*nez_+np.clip(moy,-.14,.14)*nez_+gr*.95;plat=sage*(1-trait)+nu*trait*doux+(1-nu)*trait*(fin*1.10+moy+gr*.95)
    if orbite<1:zy=np.clip(np.maximum(poly(gros(L[H_['o1']+H_['b1'][::-1]],1.45,2.4,.001),6),poly(gros(L[H_['o2']+H_['b2'][::-1]],1.45,2.4,.001),6))-sou*1.6,0,1)[...,None];plat=plat-(1-orbite)*zy*(np.minimum(moy,0)+.95*np.minimum(gr,0)) # un regard noyé dans l'ombre du portrait s'éclaire
    if sourcil!=1:plat=plat*(1+(sourcil-1)*np.clip(sou*1.3,0,1)[...,None]*(plat<0)) # des sourcils aussi nets que sur la photo
    chro=np.stack([G(chro[...,c],2.) for c in range(3)],-1);cm=np.abs(chro).max(-1,keepdims=True);zn=np.clip(np.maximum(nez*1.2,poly(np.array([[L[i,0],L[i,1],0] for i in(98,2,327,269,0,39)]),4)*1.3),0,1)[...,None]*(1-np.clip(lev*1.6,0,1))[...,None];plat=plat*(1-.52*zn);chro=chro*np.minimum(1,(.05+.13*np.clip(lev*1.6,0,1)[...,None]+.30*mb[...,None]*(barbe>0))/np.maximum(cm,1e-3));o=lt+plat*force*[.90,1.03,1.07]+chro*(.30+.70*np.clip(trait-zn,0,1))
    # pas de liseré clair autour des sourcils ni des lèvres : près d'eux, rien n'est plus clair que la joue
    pres=np.clip(G(np.clip(sou*1.4,0,1),9)*2.2+G(lev,6)*.8,0,1)[...,None]*(1-np.clip(lev*2,0,1))[...,None];ex=o-lt;ex=np.where(ex>.035,.035+(ex-.035)*(1-.85*pres),ex);o=lt+ex
    # l'éclat mouillé du portrait ne se peint pas sur la lèvre : c'est la lumière du jeu qui la fera briller
    ll=np.clip(lev*1.5-.2,0,1);lo_=o@LUM;mo_=(lo_*ll).sum()/ll.sum();hi_=mo_+.10;ex_=np.maximum(lo_-hi_,0);o=o-(ll*ex_*.80)[...,None];ba_=np.maximum(mo_-.22-lo_,0)*(1-np.clip(G(ll,1)*0,0,1));o=o+(ll*ba_*.35)[...,None]
    # les lèvres : leur chair rose, pleine
    le=np.clip(lev*1.25-.1,0,1)[...,None];o=o+le*np.log(np.array(levre))
    if barbe>0 and poil is not None:cb_=np.log(np.array(poil[0])*.55+np.array(poil[1])*.22);b_=(mb*.72*barbe)[...,None];o=o*(1-b_)+(cb_+.55*(lum-G(lum[...,0],6)[...,None]))*b_
    # le bord des paupières : sombre, dessous l'œil
    X=np.exp(o);X=X*(1-ye[...,None])+np.array([.020,.012,.010])*ye[...,None]
    gx_,gy_=fente(t);yy,xx=np.mgrid[0:HI,0:LI];xm=xx/E+X0;d=abs(Y0-yy/E-np.interp(xm,gx_,gy_));fi=np.exp(-(d/.00042)**2)+.45*np.exp(-(d/.0011)**2);fi=np.clip(fi,0,1)*lisser(.0255*(gx_.max()/.0255)-abs(xm),-.0006,.0035);X=X*(1-.86*fi[...,None])+np.array([.060,.014,.012])*.86*fi[...,None]
    poids=np.clip(G((W>.5)*1.,7)*2-1,0,1)*lisser(-G((poly(gros(L[OVALE],.93,.96)))*-1.,14),.15,.85)
    return dict(X=X,w=poids,L=L,lev=lev,sou=sou,yeux=yeux,D=D,mb=mb)

def narines(t,p,F,T_,Bc):
    """le fond des narines"""
    from outils3d import interp;W=t.get('nar');W=t['narv'] if W is None else W;return interp(T_,Bc,F,W[:len(p),None])[...,0]
def peindre(t,p,F,uv,cheveux,marge,graine=3,rendu=None):
    import peau2 as P2;from outils3d import raster,interp,bil,normales;from scipy.ndimage import binary_dilation as dil
    N,HT=P2.N,P2.HT;n=t['n'];ton=np.array(P2.TEINT[n]);H=int(N*HT);g=np.random.default_rng(graine);r=visage(t,ton,**REGL.get(n,{})) if rendu is None else rendu;L=r['L']
    T_,Bc,_=raster(uv*[N,N],F,N,z=np.hypot(p[:,0],p[:,2]-P2.ZC));m=T_>=0;pu=interp(T_,Bc,F,p);nu=interp(T_,Bc,F,normales(p,F));nu/=np.linalg.norm(nu,axis=-1,keepdims=True)+1e-9;x,y,zz=pu[...,0],pu[...,1],pu[...,2];ax=abs(x)
    fx,fy=(x-X0)*E,(Y0-y)*E;face=lisser(nu[...,2],.02,.22)*(zz>.0)*m;face=np.maximum(face,(ax<.030)*(zz>.035)*(y<L[168,1])*m) # sous le nez et au bord des lèvres, la peau se tourne mais le portrait la montre
    so_=lisser(-nu[...,1],.22,.60)*(ax<.024)*(zz>.05)*lisser(y,L[2,1]-.0035,L[2,1]-.0005)*(1-lisser(y,L[1,1]-.001,L[1,1]+.005))*m;so_=G(so_*1.,1.6);face=face*(1-so_) # le dessous du nez : la peau nue, la lumière du jeu fait le reste
    X=np.ones((N,N,3))*ton;bosse=lambda cx,cy,sx,sy:np.exp(-((ax-cx)/sx)**2-((y-cy)/sy)**2)*lisser(nu[...,2],.05,.35)*(zz>0)*m;yn=L[1,1]
    rose=.34*bosse(.043,yn+.002,.019,.014)+.16*bosse(0,yn-.001,.010,.009)+.30*lisser(ax,.064,.072)*(y<1.67)*(y>1.58)*(zz<.01)
    V=np.zeros((N,N,4));V[m]=np.c_[bil(r['X'],fx[m],fy[m]),bil(r['w'],fx[m],fy[m])[:,:1]];w=(V[...,3]*face)[...,None];X=X*(1-w)+V[...,:3]*w;X*=1+rose[...,None]*np.array([.05,-.17,-.14]);X=maquiller(n,X,pu,nu,m,L,marge,ton) if n in FARD else X
    # sous la lèvre, le portrait porte une ombre noire, et d'un seul côté : il n'en reste qu'un creux doux, la lumière du jeu fait le reste
    le_=L[[61,146,91,181,84,17,314,405,321,375,291]];le_=le_[np.argsort(le_[:,0])];yl=np.interp(x,le_[:,0],le_[:,1]);zo=lisser(yl-y,-.0002,.0012)*lisser(y,L[152,1]-.002,L[152,1]+.010)*lisser(-ax,-.036,-.026)*(zz>.03)*m;zo=G(zo*1.,1.2)*m;li_=X@np.array([.3,.5,.2]);w_=(m&(y<yl-.0005))*1.;ba=G(li_*w_,26)/np.maximum(G(w_,26),1e-3);X=X*(1+zo*(np.maximum(1,.90*ba/np.maximum(li_,1e-4))-1))[...,None]
    # le modelé du nez, au pinceau comme un maquilleur : les flancs de l'arête un peu plus sombres, un fil de lumière dessus, le dessous dans l'ombre
    if 'nez' in t:
        tp,A_,S_=t['nez'];xm,ym=ax*1e3,(y-tp[1])*1e3;K_=(zz>.04)*m;zn=lisser(ym,-3.,5.)*lisser(-ym,-34.,-20.);fl=np.exp(-((xm-(7.6+1.1*lisser(-ym,-9.,2.)))/2.7)**2)*zn;cr=np.exp(-(xm/2.1)**2)*lisser(ym,-1.,6.)*lisser(-ym,-34.,-16.);po=np.exp(-(xm/3.4)**2-((ym-.8)/2.6)**2);de=lisser(-nu[...,1],.15,.95)*(ym<1.)*(ym>S_[0]-1.5)*lisser(-xm,-A_-1.,-A_+4.);cl=np.exp(-((xm-A_*.56)/2.0)**2-((ym+3.2)/3.6)**2)
        fl,cr,po,de,cl=(G(a*K_,1.)*m for a in(fl,cr,po,de,cl));X=X*(1-(.55 if n in MER else 1.)*(.19*fl+.13*de+.10*cl)[...,None]*np.array([.80,1.06,1.14]))*(1+(.055*cr+.075*po)[...,None])
    # les narines
    X*=1-so_[...,None]*np.array([.10,.17,.19]);no=G(lisser(narines(t,p,F,T_,Bc),.14,.85)*m,1.5)[...,None];X=X*(1-.93*no)+np.array([.030,.010,.008])*.93*no
    # un grain de peau, léger
    br_=lambda a:(lambda q:q/q.std())(G(g.normal(size=(N,N)),a));sy=.013*br_(.9)+.010*br_(2.6)+.007*br_(7.);X*=np.exp(sy[...,None]*np.array([.9,1.05,1.1])*(lisser(y,1.462,1.530)*m)[...,None]*(1-.5*w))
    # la racine des cheveux : une lisière de petits cheveux, puis le crâne à leur couleur
    c0,c1=np.array(cheveux[0]),np.array(cheveux[1]);cl=float(np.clip((c1.mean()-.14)/.26,0,1));c=c0*(.75+.10*cl)+c1*(.16+.34*cl);sc,fil=racine(n,L,x,y,zz,g,N);sc*=m;X=X*(1-sc[...,None])+c*np.clip(1+.28*fil,.4,1.8)[...,None]*sc[...,None]
    mu=m.copy()
    for _ in range(8):k=dil(mu)&~mu;w_=G(mu*1.,1);a=np.stack([G(X[...,q]*mu,1) for q in range(3)],-1)/np.maximum(w_,1e-6)[...,None];X[k]=a[k];mu|=k
    X[~mu]=ton;X[H+4:]=ton;u=np.linspace(0,1,256)[None,:,None];X[H+8:H+40,8:264]=ton*(1+u*np.array([.04,-.30,-.24]));X[H+8:H+40,272:304]=ton*[1.12,.86,.86];X[H+8:H+40,312:344]=[.055,.012,.011];X[H+8:H+40,352:384]=[.30,.085,.080];X[H+8:H+40,392:424]=[.33,.10,.095];X[H+8:H+40,432:688]=P2.dentition(256)
    return (np.clip(P2.srgb(X),0,1)*255).round().astype('u1'),m
FARD=dict(thetis=((.56,.44,.40),.60),idaia=((.72,.47,.34),1.),naiade=((.60,.46,.44),.95),dryade=((.66,.40,.24),1.15),oreade=((.74,.50,.38),.85),charite=((.74,.52,.48),.95),baigneuse=((.68,.47,.38),.9),ondine=((.55,.40,.36),1.05),
 galatee=((.70,.52,.53),.50),glauce=((.56,.44,.42),.65),cymodoce=((.62,.42,.34),.60),doris=((.58,.46,.46),.60),thalie=((.66,.50,.44),.55)) # la teinte du fard à paupières, la force de l'ensemble
MER=('thetis','glauce','galatee','cymodoce','doris','thalie')
JOUES=dict(thetis=.30,glauce=.34,galatee=.42,cymodoce=.36,doris=.34,thalie=.44) # le rose des joues, quand le portrait en a moins que le fard des paupières
def paupieres(X,pu,nu,m,ye,M):
    """la paupière du haut, nue et lisse : ouverte elle tient en deux millimètres, fermée elle s'étire ; les cils du portrait y feraient de grandes coulures noires"""
    x,y,zz=pu[...,0],pu[...,1],pu[...,2];X=X.copy()
    for s in(-1,1):
        q=M[M[:,0]*s>0];q=q[np.argsort(q[:,0])];l=np.linspace(0,1,120);k=np.r_[0,np.cumsum(np.linalg.norm(np.diff(q,axis=0),axis=1))];k/=k[-1];c=np.stack([np.interp(l,k,q[:,i]) for i in range(3)],-1);zo=m&(x*s>.006)&(abs(y-ye)<.022)&(zz>0);p=pu[zo];d,i=cKDTree(c).query(p);haut=p[:,1]>c[i,1]-.0006;a=X[zo];r=haut&(d>.0068)&(d<.0098);lu=a@np.array([.3,.55,.15])
        ref=np.stack([np.median(a[r&(abs(i-j)<14)],0) if (r&(abs(i-j)<14)).sum()>8 else [np.nan]*3 for j in range(120)]);ok=~np.isnan(ref[:,0]);ref=np.stack([np.interp(np.arange(120),np.where(ok)[0],ref[ok,t]) for t in range(3)],-1);ref=np.stack([G(ref[:,t],14) for t in range(3)],-1);w=((1-lisser(d,.0046,.0076))*haut)[:,None];X[zo]=a*(1-w)+ref[i]*(.90+.10*lisser(d,0.,.005))[:,None]*w
    return X
def maquiller(n,X,pu,nu,m,L,marge,ton):
    x,y,zz=pu[...,0],pu[...,1],pu[...,2];ax=abs(x);fa,fo=FARD[n];fa=np.array(fa);yn=L[1,1];ye=L[[33,133,263,362],1].mean();xe=abs(L[[33,133,263,362],0]).mean();de=lisser(nu[...,2],.0,.25)*(zz>0)*m
    # les joues : la pommette, en fondu vers la tempe
    u=(ax-.0455)*.86+(y-(yn+.009))*.50;w=-(ax-.0455)*.50+(y-(yn+.009))*.86;jo=.82*np.exp(-(u/.0235)**2-(w/.0130)**2)*de+.24*np.exp(-((ax-.036)/.016)**2-((y-yn-.001)/.013)**2)*de;jo=np.clip(jo,0,1)[...,None]*JOUES.get(n,fo);X=X*(1-jo*np.array([-.030,.245,.215]))
    if n in MER:X=paupieres(X,pu,nu,m,ye,marge[0])
    for M,f_,la,lar in((marge[0],1.,.0011,.0074),(marge[1],.42,.0007,.0034)):
        for s in(-1,1):
            q=M[M[:,0]*s>0];q=q[np.argsort(q[:,0])];l=np.linspace(0,1,120);k=np.r_[0,np.cumsum(np.linalg.norm(np.diff(q,axis=0),axis=1))];k/=k[-1];c=np.stack([np.interp(l,k,q[:,i]) for i in range(3)],-1);zo=m&(ax>.008)&(x*s>0)&(abs(y-ye)<.03)&(zz>0);d,i=cKDTree(c).query(pu[zo]);ext=l[i] if s>0 else 1-l[i];o=(np.exp(-(d/lar)**2)*(.45+.55*ext)*f_*fo*.62)[:,None];X[zo]=X[zo]*(1-o)+X[zo]*fa*o;tr=(np.clip(np.exp(-(d/(la*(.65+.65*ext)))**2)*1.2,0,1)*((.70+.28*ext) if n in MER else (.45+.50*ext))*f_)[:,None];X[zo]=X[zo]*(1-tr)+np.array([.022,.012,.009])*tr
    return X
REGL=dict(thetis=dict(force=1.06,moyen=.85,nez_=1.05,levre=(1.38,1.12,1.42),sourcil=.95,paupiere=1.,ample=.40),dryade=dict(moyen=.36,nez_=.9,levre=(1.14,.90,1.02)),oreade=dict(moyen=.10,nez_=.35),naiade=dict(moyen=.25,nez_=.8),
 glauce=dict(force=1.0,moyen=.70,levre=(2.05,1.74,1.94),paupiere=1.,ample=.45),galatee=dict(force=1.0,moyen=.70,levre=(2.06,1.66,1.98),paupiere=1.,ample=.45),cymodoce=dict(force=1.0,moyen=.75,levre=(1.06,.86,.94),paupiere=1.,ample=.50),doris=dict(force=1.0,moyen=.65,levre=(1.44,1.26,1.46),paupiere=1.,ample=.45),thalie=dict(force=1.0,moyen=.65,levre=(1.32,1.10,1.30),paupiere=1.,ample=.50))
def ligne(n,L,ax,zz):
    """hauteur de la racine des cheveux : basse au milieu, elle descend sur les tempes, passe devant l'oreille puis derrière"""
    yf=L[10,1]+FRONT.get(n,.021);d=np.where(zz>-.005,yf-(ax/.066)**2.2*.056,np.where(zz>-.045,1.668,1.602));return np.where(zz>-.005,d,d+(yf-.056-d)*lisser(zz,-.030,-.005))
FRONT={}
def racine(n,L,x,y,zz,g,N):
    """de petits cheveux plantés un à un : chacun suit la ligne du front et s'écarte du visage ; rien qu'un voile au bord, le crâne à la couleur des cheveux derrière"""
    ax=abs(x);f=lambda a:ligne(n,L,abs(a),0*a+.05);l=ligne(n,L,ax,zz);pe=(f(ax+5e-4)-f(ax-5e-4))/1e-3*lisser(zz,-.030,-.002);r=np.sqrt(1+np.minimum(pe*pe,9.));e=(y-l)/r;s=ax+e*pe/r+e*.30;t=np.linspace(0,.12,4096);arc=np.r_[0,np.cumsum(np.hypot(np.diff(t),np.diff(f(np.minimum(t,.075)))))];a=np.interp(s,t,arc)+(x<0)*.31
    def fils(pas,ph):
        q=a/pas+ph;i=np.floor(q);h=np.modf(np.sin(i*12.9898+ph*7.)*43758.5453)[0]%1.;return h,1-abs(q-i-.5)*2
    h1,b1=fils(.00036,0.);h2,b2=fils(.00083,.37);h3,b3=fils(.0031,.71);av=.0016*(h1-.5)+.0015*(h2-.5)+.0014*(h3-.5)
    vo=lisser(e+av*.9,-.0030,.0052);fin=np.clip(b1*1.5,0,1)*lisser(e+av*1.6-.0004,-.0030,.0035)*.50*(h1>.35);sc=np.clip(np.maximum(vo*(.84+.16*b1),fin*(1-vo*.3)),0,1);a_=lisser(zz,-.030,-.004);return sc*a_+lisser(e,-.004,.010)*(1-a_),(h1-.5)*1.5+(h2-.5)*1.
if __name__=='__main__':
    import sys;from PIL import Image;from peau2 import TEINT,srgb;R=[]
    for n in sys.argv[1:]:
        t=TT.fabriquer(n);r=visage(t,np.array(TEINT[n]));X=r['X']*r['w'][...,None]+np.array(TEINT[n])*(1-r['w'][...,None]);f=lambda A:(np.clip(srgb(A),0,1)*255).astype('u1')[430:1120,200:752];a=f(r['D']).copy();b=f(X).copy()
        R.append(np.vstack([a,b]))
    Image.fromarray(np.hstack(R)).save('/tmp/vues/P.jpg',quality=90)
