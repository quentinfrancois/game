# 4. pagne de peaux, corde, disque de bronze, bandes de cuir, massue : chaque pièce en fin (cuisson) et en léger (jeu)
import numpy as np
from scipy.ndimage import gaussian_filter as gf,gaussian_filter1d as g1
co=lambda a,b,x:np.clip((x-a)/(b-a),0,1)**2*(3-2*np.clip((x-a)/(b-a),0,1))
import sys;TAU_=len(sys.argv)>1 and sys.argv[1]=='minotaure';R=np.random.default_rng(11);b=np.load('bas0.npz');B=b['v'];TAU=2*np.pi
N22='pelvis spine_01 spine_02 spine_03 neck_01 head clavicle_l upperarm_l lowerarm_l hand_l clavicle_r upperarm_r lowerarm_r hand_r thigh_l calf_l foot_l ball_l thigh_r calf_r foot_r ball_r arme'.split();O={n:i for i,n in enumerate(N22)}
def grille(nu,nv,ferme):
    i=np.arange(nu-(0 if ferme else 1))[:,None];j=np.arange(nv-1)[None];a=i*nv+j;c=((i+1)%nu)*nv+j;return np.concatenate([np.stack([a,c,c+1],-1).reshape(-1,3),np.stack([a,c+1,a+1],-1).reshape(-1,3)])
def ech(A,nu,nv):  # échantillonne une grille fermée en u (nu+1 colonnes pour la couture)
    U,V=A.shape[:2];iu=(np.arange(nu+1)*U/nu).round().astype(int)%U;iv=(np.linspace(0,V-1,nv)).round().astype(int);return A[iu][:,iv]
def lic(U,V,lu,lv,wrap=True):
    q=R.normal(size=(U,V));q=gf(q,(lu,lv),mode=('wrap','nearest'));return q/q.std()
P={}
def piece(nom,X,H,C,M,W,nu,nv,ferme_v=False,lisse=6,dehors=None):
    # X (U,V,3) forme, H relief, C couleur, M matière, W poids (U,V,23)
    U,V=X.shape[:2];du=np.roll(X,-1,0)-np.roll(X,1,0);dv=np.gradient(X,axis=1);n=np.cross(du,dv);n/=np.linalg.norm(n,axis=2,keepdims=True)+1e-12
    c=X.mean((0,1)) if dehors is None else dehors(X);s=np.sign((n*(X-c)).sum(2).mean());n*=s;Y=X+n*H[...,None];f=grille(U,V,True);f=f if s>0 else f[:,::-1]
    Hs=gf(H,(U/nu*.45,V/nv*.45),mode=('wrap','nearest'));Z=X+n*Hs[...,None];uu,vv=np.meshgrid(np.arange(nu+1)/nu,np.linspace(0,1,nv),indexing='ij');fl=grille(nu+1,nv,False);fl=fl if s>0 else fl[:,::-1]
    P[nom]=dict(v=Y.reshape(-1,3).astype('f4'),f=f.astype('i4'),c=np.clip(C,.002,1).reshape(-1,3).astype('f4'),m=M.reshape(-1).astype('f4'),lv=ech(Z,nu,nv).reshape(-1,3).astype('f4'),lf=fl.astype('i4'),luv=np.stack([uu,vv],-1).reshape(-1,2).astype('f4'),lw=ech(W,nu,nv).reshape(-1,23).astype('f4'))
def poids(U,V,**k):
    W=np.zeros((U,V,23))
    for a,w in k.items():W[...,O[a]]=w
    return W/W.sum(2,keepdims=True)
# --- pagne
U,V=1800,520;th=np.arange(U)/U*TAU;t=np.linspace(0,1,V);cz=-.035
ceint=lambda th:1.062-.022*np.cos(th)   # la ceinture descend devant
sel=(np.abs(B[:,0])<.34)&(B[:,1]>.50)&(B[:,1]<1.16);q=B[sel];a=np.arctan2(q[:,0],q[:,2]-cz)%TAU;r=np.hypot(q[:,0],q[:,2]-cz)
ys=np.linspace(.52,1.14,63);nb=90;G=np.zeros((len(ys),nb))
for i,y0 in enumerate(ys):
    k=np.abs(q[:,1]-y0)<.018;xy=np.c_[q[k,0],q[k,2]-cz];d=np.arange(nb)/nb*TAU;di=np.c_[np.sin(d),np.cos(d)];S=(xy@di.T).max(0)  # appui : enveloppe convexe
    rr=np.full(nb,9.);
    for m in range(nb):
        ca=di@di[m];g_=ca>.05;rr[m]=(S[g_]/ca[g_]).min()
    G[i]=rr
G=gf(G,(1,1),mode=('nearest','wrap'));G2=G.copy()
for i in range(len(ys)-2,-1,-1):G2[i]=np.maximum(G[i],G2[i+1]*.985)
def rayon(TH,Y):
    from scipy.ndimage import map_coordinates
    return map_coordinates(np.concatenate([G2,G2[:,:1]],1),[(Y-ys[0])/(ys[1]-ys[0]),TH/TAU*nb],order=1,mode='nearest')
peaux=[];k=9
for i in range(k):peaux.append((i*TAU/k+R.uniform(-.12,.12),R.uniform(.50,.72),R.uniform(.355,.455),R.uniform(0,1),i%3))
TH,T=np.meshgrid(th,t,indexing='ij');haut=ceint(TH)+.012;L0=.47;s=T*L0
haute=np.zeros((U,V));qui=np.full((U,V),-1);bord=np.full((U,V),9.);ordre=np.argsort([p[3] for p in peaux])
lim=g1(R.normal(size=U),9,mode='wrap');lim/=lim.std();lim2=g1(R.normal(size=U),2.2,mode='wrap');lim2/=lim2.std()
for o_,i in enumerate(ordre):
    c0,la,lo,_,_=peaux[i];da=(TH-c0+np.pi)%TAU-np.pi;le=lo-.07*np.abs(da/la)**2.2+.012*lim[:,None]+.007*lim2[:,None];lar=la*(1-.10*(s/L0))+.03*np.sin(s*40+i*2);e=np.minimum((lar-np.abs(da))*.21,le-s);on=e>0
    haute[on]=np.maximum(haute[on]*.55,0)+.0085*co(0,.012,e[on]);qui[on]=i;bord[on]=e[on]
fond=qui<0;po1=lic(U,V,1.1,15);po2=lic(U,V,2.6,34);on_=gf(R.normal(size=(U,V)),(26,60),mode=('wrap','nearest'));on_/=on_.std()
from scipy.ndimage import map_coordinates
ii,jj=np.meshgrid(np.arange(U),np.arange(V),indexing='ij');w1=[(ii+on_*9)%U,jj];po1=map_coordinates(po1,w1,order=1,mode='wrap');po2=map_coordinates(po2,w1,order=1,mode='wrap');poil=.6*po1+.6*po2
pli=.013*np.sin(TH*8+1.3*np.sin(TH*3+.7))+.007*np.sin(TH*19+2*np.sin(TH*2));pli=pli*co(.05,1,T)**.8
H=haute+pli+.0032*poil*co(0,.06,T)+.003*on_
Y=haut-s;RR=rayon(TH,Y)+.010+.022*T;X=np.stack([np.sin(TH)*RR,Y,cz+np.cos(TH)*RR],-1)
ton=np.array([[.105,.066,.040],[.165,.112,.068],[.062,.043,.031]])[np.array([p[4] for p in peaux])[np.maximum(qui,0)]]
C=ton*np.clip(1+.42*po1+.32*po2+.18*on_,.22,2.4)[...,None];C*=(.55+.45*co(0,.018,bord))[...,None];cuir=co(.007,.002,bord)[...,None];C=C*(1-cuir)+np.array([.22,.14,.085])*cuir;C*=np.clip(1+28*(pli),.55,1.4)[...,None];C[fond]=[.05,.034,.024];C*=(1-.35*co(.8,1,T))[...,None]
cote=co(-.11,.11,X[...,0]);wt=.82*co(.02,.75,T);W=poids(U,V,pelvis=1-wt,thigh_l=wt*cote,thigh_r=wt*(1-cote))
hem=np.array([max([peaux[i][2]-.07*abs(((x-peaux[i][0]+np.pi)%TAU-np.pi)/peaux[i][1])**2.2 for i in range(k) if abs((x-peaux[i][0]+np.pi)%TAU-np.pi)<peaux[i][1]] or [.35]) for x in th]);hem=g1(hem,6,mode='wrap')+.010*lim+.004*lim2
# la grille s'arrête au bord des peaux
Tn=T*(hem/L0)[:,None];re=lambda A:map_coordinates(A,[ii,Tn*(V-1)],order=1,mode='nearest')
rex=lambda A:np.stack([re(A[...,c]) for c in range(A.shape[2])],-1)
piece('pagne',rex(X),re(H),rex(C),np.full((U,V),.92),rex(W),80,13,dehors=lambda X:X.mean((0),keepdims=True))
# --- deux tours de corde
for i,dy in enumerate((.0,-.034)):
    U,V=2200,130;ph=np.linspace(0,TAU,V);TH,F_=np.meshgrid(np.arange(U)/U*TAU,ph,indexing='ij');y0=ceint(TH)+.022+dy+.004*np.sin(TH*3+i*2);r0=rayon(TH,y0-.012)+.010+.004*(i);a_,b_=.017,.0195
    X=np.stack([np.sin(TH)*(r0+a_*np.cos(F_)),y0+b_*np.sin(F_),cz+np.cos(TH)*(r0+a_*np.cos(F_))],-1);tw=3*F_+TH*46;H=.0050*np.abs(np.cos(tw/2))**.7-.003+.0009*lic(U,V,3,1)
    fib=lic(U,V,7,1.2);C=np.array([.27,.19,.110])*np.clip(.42+.75*np.abs(np.cos(tw/2))**.8+.22*fib,.12,1.7)[...,None];piece(f'corde{i}',X,H,C,np.full((U,V),.85),poids(U,V,pelvis=1),60,7,dehors=lambda X:np.stack([np.sin(TH)*r0,y0,cz+np.cos(TH)*r0],-1))
# --- disque de bronze : un soleil martelé
U,V=900,260;TH,T=np.meshgrid(np.arange(U)/U*TAU,np.linspace(.002,1,V),indexing='ij');r=T*.066;y0=ceint(0.)+.004;z0=cz+rayon(np.array([0.]),np.array([y0-.02]))[0]+.030
X=np.stack([np.sin(TH)*r,y0+np.cos(TH)*r,z0+.016*(1-T**2)-.012*co(.93,1,T)],-1);ma=gf(R.normal(size=(U,V)),(9,9),mode=('wrap','nearest'));ma/=ma.std()
ray=np.clip(np.cos(TH*8),0,1)**.6*co(.30,.36,T)*co(.82,.60,T);H=.0045*co(.86,.89,T)*co(1.0,.97,T)+.0060*ray+.0055*co(.27,.22,T)+.0012*ma;pat=np.clip(.5-.5*(H-.002)/.004+.3*ma,0,1);C=np.array([.50,.285,.105])*(1-pat[...,None]*.75)+np.array([.055,.075,.050])*.75*pat[...,None]
piece('disque',X,H,C,1.+0*T,poids(U,V,pelvis=1),28,7,dehors=lambda X:np.array([0,y0,z0-.5]))
# --- bandes de cuir aux poignets et aux chevilles
def bande(nom,axe,c0,t0,t1,larg,W_,nu,nv,s=1,bronze=False):
    U,V=760,300;TH,T=np.meshgrid(np.arange(U)/U*TAU,np.linspace(0,1,V),indexing='ij');L_=t0+(t1-t0)*T
    lon=B[:,0]*s if axe=='x' else B[:,1];p=(B[:,1],B[:,2]) if axe=='x' else (B[:,0],B[:,2]);g_=(lon>t0-.02)&(lon<t1+.02)&((np.abs(B[:,0])>.3) if axe=='x' else (B[:,0]*c0[0]>0));A=np.arctan2(p[0][g_]-c0[0],p[1][g_]-c0[1])%TAU;D=np.hypot(p[0][g_]-c0[0],p[1][g_]-c0[1]);l=lon[g_]
    from scipy.interpolate import griddata
    pts=np.concatenate([np.c_[A+o*TAU,l*18] for o in(-1,0,1)]);RR=griddata(pts,np.r_[D,D,D],(TH,L_*18),method='linear');RR=np.where(np.isnan(RR),np.nanmean(RR),RR);RR=gf(RR,(9,9),mode=('wrap','nearest'))+.0065
    e=(L_/larg+TH/TAU)%1;bo=np.minimum(e,1-e);k_=np.floor(L_/larg+TH/TAU);H=.0052*e+.0010*lic(U,V,8,3)-.0045*co(.05,0,bo);f_=lic(U,V,4,1.4);C=np.array([.125,.072,.042])*(1+.25*np.sin(k_*2.4)[...,None])*np.clip(.55+.75*co(0,.16,bo)+.16*f_,.15,1.6)[...,None]
    X=np.stack([L_*s,c0[0]+np.sin(TH)*RR,c0[1]+np.cos(TH)*RR],-1) if axe=='x' else np.stack([c0[0]+np.sin(TH)*RR,L_,c0[1]+np.cos(TH)*RR],-1)
    ce=np.stack([L_*s,0*L_+c0[0],0*L_+c0[1]],-1) if axe=='x' else np.stack([0*L_+c0[0],L_,0*L_+c0[1]],-1);M_=np.full((U,V),.68)
    if bronze:   # un brassard de bronze : deux bourrelets, une frise de grecques, le métal martelé
        wa=lic(U,V,22,14);f2=np.floor(TH/TAU*22);a_=(TH/TAU*22)%1;b_=(T-.34)/.32;fr=(b_>0)&(b_<1);tr=lambda x0,x1,y0,y1:(a_>x0)&(a_<x1)&(b_>y0)&(b_<y1)
        G=(tr(0,1,.0,.14)|tr(.0,.16,0,1)|tr(.0,.84,.86,1)|tr(.70,.84,.30,1)|tr(.34,.84,.30,.44)|tr(.34,.48,.30,.70)).astype(float)*fr;G=gf(G,(1.6,1.6),mode=('wrap','nearest'));bou=sum(np.exp(-((T-t_)/.035)**2) for t_ in(.06,.94))+.6*sum(np.exp(-((T-t_)/.014)**2) for t_ in(.24,.76))
        H=.0045+.0052*bou+.0026*G+.0007*wa;ve=np.clip(.35-.9*G-.5*bou+.45*wa,0,1)[...,None]*.75;C=np.array([.46,.285,.115])*np.clip(.80+.10*wa+.35*G+.25*bou,.3,1.5)[...,None];C=C*(1-ve)+np.array([.075,.105,.075])*ve;M_=np.full((U,V),1.)
    H=H*co(0,.02,T)*co(1,.98,T)-.004*(co(.02,0,T)+co(.98,1,T));piece(nom,X,H,C,M_,W_(U,V,T),nu,nv,dehors=lambda X:ce)
for c,s in(('l',1),('r',-1)):
    bande('poignet_'+c,'x',(1.4555,-.066),.560,.676,.024,lambda U,V,T:poids(U,V,**{'lowerarm_'+c:1-.45*co(.80,1,T),'hand_'+c:.45*co(.80,1,T)}),24,9,s,TAU_)
    if not TAU_:bande('cheville_'+c,'y',(.0906*s,-.075),.105,.300,.036,lambda U,V,T:poids(U,V,**{'calf_'+c:1-.5*co(.2,0,T),'foot_'+c:.5*co(.2,0,T)}),16,9)
if not TAU_:
    # --- la massue : un jeune chêne arraché, cerclé de fer
    U,V=1300,1700;TH,T=np.meshgrid(np.arange(U)/U*TAU,np.linspace(0,1,V),indexing='ij');KA=np.clip((T-.90)/.10,0,1);Z=-.33+1.41*np.minimum(T/.90,1);r=.036+.004*co(-.12,-.30,Z)+.012*co(-.20,-.32,Z)+.100*co(.05,.86,Z)**1.25;fin=np.sqrt(np.clip(1-co(.03,0,T)**2*.985,0,1));r=r*fin
    ax,ay=.016*np.sin(Z*5.2+.4)*co(.05,.4,Z),.014*np.sin(Z*4.1+2)*co(.05,.4,Z);no=0*T
    for _ in range(15):
        z1,a1,l1,h1=R.uniform(.22,1.03),R.uniform(0,TAU),R.uniform(.030,.055),R.uniform(.012,.030);d2=(((TH-a1+np.pi)%TAU-np.pi)*np.maximum(r,.03))**2+((Z-z1)*.8)**2;dd=np.sqrt(d2);no+=h1*np.exp(-(dd/l1)**2)-.012*np.exp(-(dd/(l1*.33))**2)+.0022*np.sin(dd*420)*np.exp(-(dd/l1)**2)
    ec=lic(U,V,3.4,20);ec2=lic(U,V,8,40);wa=gf(R.normal(size=(U,V)),(40,60),mode=('wrap','nearest'));wa/=wa.std();ii,jj=np.meshgrid(np.arange(U),np.arange(V),indexing='ij');ec=map_coordinates(ec,[(ii+wa*16)%U,jj],order=1,mode='wrap');ec2=map_coordinates(ec2,[(ii+wa*16)%U,jj],order=1,mode='wrap');cre=-np.abs(ec)*.5-np.abs(ec2)*.7+.8
    poi=co(.16,.20,Z)*1.;gr=poi*(r/.10);H=no*gr*1.1+.0044*cre*gr*co(1.07,.98,Z)+.0008*ec*(1-poi)+.004*wa*gr
    C=np.array([.135,.088,.056])*np.clip(.72+.55*cre+.10*ec,.10,1.8)[...,None]*(1+.18*wa)[...,None];C=C*(1-poi[...,None])+0*C+C*poi[...,None];use=(1-poi)*co(-.30,-.2,Z);C=C*(1-use[...,None])+np.array([.20,.125,.070])*np.clip(.8+.15*ec,.3,1.4)[...,None]*use[...,None]
    M=np.full((U,V),.88)
    for z1 in(.50,.93):
        e=.019-np.abs(Z-z1-.003*np.sin(TH*2));on=co(-.001,.001,e);clo=np.exp(-((((TH*7/TAU)%1-.5)*TAU/7*r)**2+(Z-z1)**2)/.0085**2);H=H*(1-on)+on*(gf(H,(60,40),mode=('wrap','nearest'))+.0085+.0085*clo-.003*co(.004,0,e)+.0010*wa);ro=np.clip(.45+.35*wa+.3*ec,0,1)[...,None];fe=np.array([.105,.098,.094])*(1-ro)+np.array([.150,.060,.026])*ro;fe=fe*(1+.8*clo[...,None]);C=C*(1-on[...,None])+fe*on[...,None];M=np.where(on>.5,.98,M)
    # le bout : une coupe à la hache, avec les cernes du bois et ses fentes
    rc=r*(1-KA)**.92;on=co(0,.10,KA);tb=np.random.default_rng(5);xx,yy=np.cos(TH)*rc,np.sin(TH)*rc;taille=-.10*np.maximum(0,xx*.8+yy*.5-.030)-.16*np.maximum(0,-xx*.9+yy*.3-.055)-.13*np.maximum(0,-yy-.050);rr_=rc*(1+.10*np.sin(TH*2+1)+.05*np.sin(TH*3)+.02*wa);cerne=np.sin(rr_*620)*.5+.5;fente=0*T
    for _ in range(11):a1=tb.uniform(0,TAU);r1=tb.uniform(.03,.12);fente=np.maximum(fente,np.exp(-(((TH-a1-.12*np.sin(rc*60+a1)+np.pi)%TAU-np.pi)*np.maximum(rc,.004)/.0026)**2)*co(r1+.02,r1-.02,np.abs(rc-.085)+.02)*co(.004,.02,rc))
    Z=Z+on*(.012+.020*np.sqrt(np.clip(1-(rc/.14)**2,0,1))+taille);H=H*(1-on)+on*(.0011*cerne-.010*fente+.0012*ec);Cb=np.array([.235,.155,.090])*np.clip(.50+.42*cerne+.10*ec,.15,1.4)[...,None]*(1-.80*fente)[...,None]*(1-.45*co(.55,1.5,wa+.8*(rc/.13)))[...,None];C=C*(1-on[...,None])+Cb*on[...,None];r=rc
    X=np.stack([ax+np.cos(TH)*r,ay+np.sin(TH)*r,Z],-1);ce=np.stack([ax,ay,np.minimum(Z,1.0)],-1);W=poids(U,V,arme=1);H=H*co(0,.012,T);piece('massue',X,H,C,M,W,30,34,dehors=lambda X:ce)
    for i in range(7):  # chicots de branches cassées
        z1,a1=(.30,.45,.62,.70,.80,.99,1.02)[i],i*2.4+.5;j=int(np.argmin(np.abs(Z[0]-z1)));u=int(a1/TAU*U)%U;p0=X[u,j]*.0+ce[u,j]+(X[u,j]-ce[u,j])*.72;d_=(X[u,j]-ce[u,j]);d_/=np.linalg.norm(d_);d_=d_+np.array([0,0,.55]);d_/=np.linalg.norm(d_);e1=np.cross(d_,[0,0,1.]);e1/=np.linalg.norm(e1);e2=np.cross(d_,e1);lo=R.uniform(.055,.095);rb=R.uniform(.017,.026)
        U2,V2=240,200;TH2,T2=np.meshgrid(np.arange(U2)/U2*TAU,np.linspace(0,1,V2),indexing='ij');rr=rb*(1.35-.65*np.minimum(T2/.8,1))*np.where(T2>.8,np.sqrt(np.clip(1-((T2-.8)/.2)**2*.99,0,1)),1);le=np.minimum(T2/.8,1)*lo+.004*np.sin(TH2*3+i)*co(.6,.8,T2);X2=p0+d_*le[...,None]+(e1*np.cos(TH2)[...,None]+e2*np.sin(TH2)[...,None])*rr[...,None];ce2=p0+d_*le[...,None]
        q1=lic(U2,V2,2.5,22);H2=.0028*q1*co(.8,.7,T2);ca=co(.76,.82,T2)[...,None];C2=np.array([.12,.078,.05])*np.clip(.8+.35*q1,.2,1.8)[...,None]*(1-ca)+np.array([.34,.235,.135])*np.clip(.75+.2*np.sin(T2*160)+.1*q1,.3,1.3)[...,None]*ca;piece(f'chicot{i}',X2,H2,C2,np.full((U2,V2),.9),poids(U2,V2,arme=1),7,4,dehors=lambda X:ce2)
else:
    # --- la double hache des palais de Crète
    from scipy.ndimage import map_coordinates
    U,V=700,1500;TH,T=np.meshgrid(np.arange(U)/U*TAU,np.linspace(0,1,V),indexing='ij');Z=-.345+1.40*T;cuir=co(-.31,-.30,Z)*co(.33,.32,Z);wa=lic(U,V,40,50);ec=lic(U,V,3.2,46)
    r=.030+.006*co(.4,.2,Z)*co(-.33,-.2,Z)+.012*co(-.30,-.34,Z)+.002*wa*(1-cuir);r=r*np.sqrt(np.clip(1-co(.994,1,T)**2*.99,0,1))*np.sqrt(np.clip(1-co(.006,0,T)**2*.99,0,1));e=(Z/.034+TH/TAU)%1;bo=np.minimum(e,1-e)
    H=cuir*(.0042*e-.004*co(.05,0,bo)+.0006*ec+.002)+(1-cuir)*.0012*ec;C=np.array([.115,.066,.040])*np.clip(.55+.75*co(0,.16,bo)+.12*ec,.15,1.5)[...,None]*cuir[...,None]+np.array([.150,.092,.052])*np.clip(.85+.28*ec+.1*wa,.25,1.6)[...,None]*(1-cuir)[...,None];M=np.where(cuir>.5,.66,.82)
    for z1,l1 in((-.325,.018),(1.030,.022),(.655,.016)):on=co(-.001,.001,l1-np.abs(Z-z1));H=H*(1-on)+on*(.006+.002*np.cos((Z-z1)/l1*np.pi));C=C*(1-on[...,None])+np.array([.46,.285,.115])*(1+.12*wa)[...,None]*on[...,None];M=np.where(on>.5,1.,M)
    ce=np.stack([0*Z,0*Z,Z],-1);X=ce+np.stack([np.cos(TH)*r,np.sin(TH)*r,0*Z],-1);piece('manche',X,H,C,M,poids(U,V,arme=1),12,30,dehors=lambda X:ce)
    for i_,s_ in((0,1),(1,-1)):
        U,V=1300,900;TH,T=np.meshgrid(np.arange(U)/U*TAU,np.linspace(0,1,V),indexing='ij');c_,sn=np.cos(TH),np.sin(TH);zc=.850;hh=.062+.215*T**1.9;zz=np.sign(c_)*np.abs(c_)**.90*hh;ex=.004+(.350-.004)*T-.115*T**2.2*(np.abs(c_)**2.2);ep_=.030*(1-T)**1.15+.0012+.010*np.exp(-(T/.10)**2);yy=np.sign(sn)*np.abs(sn)**.62*ep_
        wa=lic(U,V,16,16);w2=lic(U,V,60,50);ray=lic(U,V,1.3,22);bord=co(.80,.86,T)
        # gravure : un double filet suit le tranchant, une grecque court entre les deux, une rosette au milieu
        q=np.abs(zz)/hh;gx=ex-.030;fil=sum(np.exp(-((T-t_)/.0055)**2) for t_ in(.50,.53,.72,.75));na=15;a_=((zz/hh*.5+.5)*na)%1;b_=(T-.55)/.15;fr=(b_>0)&(b_<1)&(q<.93);tr=lambda x0,x1,y0,y1:(a_>x0)&(a_<x1)&(b_>y0)&(b_<y1)
        G=(tr(0,1,.0,.14)|tr(.0,.16,0,1)|tr(.0,.84,.86,1)|tr(.70,.84,.30,1)|tr(.34,.84,.30,.44)|tr(.34,.48,.30,.70)).astype(float)*fr;G=gf(G,(1.5,1.2),mode=('wrap','nearest'));rs=np.hypot(zz,ex-.118);an=np.arctan2(zz,ex-.118);ro=(co(.046,.043,rs)*(.5+.5*np.cos(an*8)*co(.008,.03,rs))+np.exp(-((rs-.049)/.0024)**2))*(np.abs(sn)>.2)
        br=R.uniform(-1,1,9);br_=sum(np.exp(-((zz-b1*.24)/.006)**2)*(.3+.7*abs(b2)) for b1,b2 in zip(br,np.roll(br,3)))*co(.955,.995,T);ex=ex-.010*br_
        H=(-.0022*fil+.0020*G+.0022*ro+.0006*wa*(1-bord)+.00006*ray*bord)*co(.0,.06,T)*(np.abs(sn)>.12);ve=np.clip(.30+.45*w2-.8*G-.5*ro+.9*np.clip(fil,0,1)-1.4*bord+.8*co(.2,0,T),0,1)[...,None]*.80
        C=np.array([.46,.285,.115])*np.clip(.78+.10*wa+.30*G+.30*ro,.3,1.5)[...,None];C=C*(1-ve)+np.array([.070,.105,.075])*ve;C=C*(1-bord[...,None])+np.array([.66,.47,.24])*np.clip(1+.12*ray,.6,1.4)[...,None]*bord[...,None]
        X=np.stack([yy,s_*ex,zc+zz],-1);ce=np.stack([0*yy,s_*ex,zc+0*zz],-1);piece(f'lame{i_}',X,H,C,1.+0*T,poids(U,V,arme=1),40,14,dehors=lambda X:ce)
    # --- l'anneau du mufle
    U,V=300,700;TH,T=np.meshgrid(np.arange(U)/U*TAU,np.arange(V)/(V-1),indexing='ij');AN=np.radians(34);O_=np.array([0,1.785,.015]);DS=np.array([0,-np.sin(AN),np.cos(AN)]);DH=np.array([0,np.cos(AN),np.sin(AN)]);c0=O_+DS*.512+DH*(-.046)+np.array([0,-.030,.004]);A=T*TAU;d1=np.array([1.,0,0]);d2=np.array([0,1.,.10]);c=c0+(np.cos(A)[...,None]*d1+np.sin(A)[...,None]*d2)*.043;no=(c-c0)/.043;k_=np.cross(d1,d2);X=c+(no*np.cos(TH)[...,None]+k_*np.sin(TH)[...,None])*.0078;wa=lic(U,V,20,20)
    piece('anneau',X,.0004*wa,np.array([.52,.33,.13])*np.clip(.9+.12*wa,.5,1.4)[...,None],1.+0*T,poids(U,V,head=1),9,26,dehors=lambda X:c)
if TAU_:
    for k in ('pagne','corde0','corde1'):P[k]['c']=P[k]['c']*np.array([.52,.46,.42],'f4')
import pickle;pickle.dump(P,open('piecesM.pkl' if TAU_ else 'pieces.pkl','wb'));print({k:(len(p['v']),len(p['lf'])) for k,p in P.items()})
# pour regarder : tout, massue mise dans la main droite
K=np.array([[-.062,-.949,-.306,-.788],[.996,-.061,-.014,1.419],[-.006,-.306,.951,-.059]])
V_=[];F_=[];C_=[];n=0
for k_,p in P.items():
    v=p['v'].astype(float)
    if k_.startswith(('massue','chicot','manche','lame')):v=v@K[:,:3].T+K[:,3]
    V_.append(np.c_[v[:,0],-v[:,2],v[:,1]]);F_.append(p['f']+n);C_.append(p['c']);n+=len(v)
np.savez('p_vueM.npz' if TAU_ else 'p_vue.npz',v=np.concatenate(V_).astype('f4'),f=np.concatenate(F_),c=np.concatenate(C_))
