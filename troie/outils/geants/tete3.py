# 3. la tête : un seul œil, sourcil, rides, mèches fines ; puis couleur par sommet
import numpy as np,scipy.sparse as sp,sys,time
from scipy.ndimage import gaussian_filter,map_coordinates
from vue_face import raster
t0=time.time();d=np.load('t0.npz');v=d['v'].astype(float);f=d['f'];n=len(v)
g=np.array([v[:,0],-v[:,1],v[:,2]]).T # x, avant, haut
def normales(X,F=f):
    a=np.cross(X[F[:,2]]-X[F[:,0]],X[F[:,1]]-X[F[:,0]]);N=np.zeros_like(X)
    for k in range(3):
        for c in range(3):N[:,c]+=np.bincount(F[:,k],a[:,c],len(X))
    return N/(np.linalg.norm(N,axis=1,keepdims=True)+1e-12)
co=lambda a,b,x:np.clip((x-a)/(b-a),0,1)**2*(3-2*np.clip((x-a)/(b-a),0,1))
P=.01;x0,z0,nn=-1.7,-1.5,340;D=raster(v,f,.02,x0,z0,170);D=np.where(D<-8,np.nan,D)
from scipy.ndimage import distance_transform_edt as edt
i=edt(np.isnan(D),return_distances=False,return_indices=True);D=D[tuple(i)];D=gaussian_filter(D,1.);from scipy.ndimage import zoom;D=np.kron(D,np.ones((2,2)));D=gaussian_filter(D,1.6)
gx=x0+P*(np.arange(nn)+.5);gz=z0+P*(np.arange(nn)+.5);U,Z=np.meshgrid(gx,gz);A=np.abs(U)
# on efface les deux yeux : la peau se referme
M=np.zeros_like(U)
M=np.maximum(M,((A-.64)/.50)**2+((Z+.34)/.34)**2<1);M=np.maximum(M,(A<.55)&(Z>-.36)&(Z<.36));M=M>0
B=D.copy()
for s_,it in((14,60),(7,60),(3,120)):
    for _ in range(it):B=np.where(M,gaussian_filter(B,s_,truncate=2.5),D)
q=np.exp(-(((A-.64)/.42)**2+((Z+.36)/.26)**2));B=B-.055*q  # un creux là où il n'y a rien
B=B-.05*np.exp(-((A-.45)/.12)**2-((Z+.75)/.3)**2)
# l'œil
zc,La=-.015,.56;u=U/La;w=Z-zc;zu=.180*np.clip(1-np.abs(u)**3.0,0,None)**.70-.040*np.exp(-(U/.22)**2);zl=-.150*np.clip(1-np.abs(u)**2.2,0,None)**.8
Re=.60;fr=float(B[int((zc-z0)/P),nn//2]);cen=fr-Re-.035;r2=U**2+w**2;bille=cen+np.sqrt(np.clip(Re**2-r2,0,None));bille+=.030*np.exp(-r2/.19**2) # cornée
orb=B-.20*np.exp(-((U/.66)**2+((w-.02)/.36)**2)**1.6)                                        # l'orbite se creuse
paup=np.where(r2<(Re+.05)**2,cen+np.sqrt(np.clip((Re+.062)**2-r2*.96,0,None)),-9)
def smax(a,b,k):h=np.clip(.5+.5*(a-b)/k,0,1);return b+(a-b)*h+k*h*(1-h)
hb=np.where(w>0,w-zu,zl-w)                                                                    # distance au bord des paupières
ep=np.clip(1-hb/np.where(w>0,.17,.12),0,1);lid=np.where(hb>0,paup-.055*(1-ep)**1.5-np.where(np.abs(u)>1,.4*(np.abs(u)-1),0),-9)
base=smax(orb,lid,.045);base=base+.022*np.exp(-(hb/.022)**2)*(np.abs(u)<1.02)*(hb>-.01)       # l'ourlet des cils
pli=np.exp(-((w-zu-.125)/.022)**2)*(np.abs(u)<1.0);base-=.045*pli;pli2=np.exp(-((zl-w-.10)/.026)**2)*(np.abs(u)<.85);base-=.034*pli2;base-=.022*np.exp(-((zl-w-.21)/.035)**2)*(np.abs(u)<.7)
ouv=(hb<0)&(np.abs(u)<1);E_=co(.012,-.012,hb)*(np.abs(u)<1);N_=base*(1-E_)+np.minimum(bille,base+9)*E_
# le sourcil, lourd, d'un seul tenant, froncé au milieu
zb=.285+.140*co(.02,.52,A)-.55*np.clip(A-.60,0,None)**1.15;br=np.exp(-(np.abs((Z-zb)/(.125-.03*A)))**2.4)*co(1.12,.72,A);so=.185*br+.05*np.exp(-((Z-zb)/.22)**2)*co(1.15,.6,A);N_=N_+so
for k_,(zz,am) in enumerate(((.60,.030),(.70,.022))):N_-=am*np.exp(-((Z-zz-.05*np.cos(U*5)-.02*np.sin(U*13+k_))/.022)**2)*co(.80,.45,A)
for s_ in(-1,1):N_-=.045*np.exp(-((U-s_*(.075+.25*(Z-.36)))/.026)**2)*np.exp(-((Z-.36)/.12)**2)         # rides du lion
for s_ in(-1,1):
    for a_ in(-.30,-.05,.20):N_-=.026*np.exp(-((w-a_*(A-.45)*1.6)/.020)**2)*co(.60,.68,A)*co(1.05,.80,A) # pattes d'oie
dD=N_-D;lim=((np.abs(U)<1.35)&(Z>-1.15)&(Z<.80));dD=gaussian_filter(np.where(lim,dD,0),.8)
N0=normales(g);i=(g[:,2]-z0)/P-.5;j=(g[:,0]-x0)/P-.5;S=lambda I,o=1:map_coordinates(I,[i,j],order=o,mode='constant',cval=0)
devant=co(.0,.25,N0[:,1])*(g[:,1]>S(D)-.30)*(g[:,1]>.4);g[:,1]+=S(dD)*devant
# --- peau, cheveux, lèvres
def dans(P_):
    from matplotlib.path import Path
    return Path(P_).contains_points(np.c_[np.abs(g[:,0]),g[:,2]])
def dansp(P_):
    x,y=np.abs(g[:,0]),g[:,2];P_=np.array(P_);r=np.zeros(n,bool);k=len(P_)
    for a in range(k):
        (x1,y1),(x2,y2)=P_[a],P_[(a+1)%k];c=((y1>y)!=(y2>y));r^=c&(x<(x2-x1)*(y-y1)/((y2-y1) or 1e-9)+x1)
    return r
peau=dansp([(-.01,.69),(.35,.69),(.55,.66),(.86,.70),(.98,.42),(1.28,.26),(1.42,-.10),(1.44,-.75),(1.30,-1.02),(1.12,-1.18),(.86,-1.30),(.60,-1.22),(.45,-1.12),(.38,-1.24),(.20,-1.32),(-.01,-1.36)])&(g[:,1]>.35)
levre=dansp([(-.01,-1.60),(.12,-1.585),(.25,-1.63),(.44,-1.665),(.34,-1.80),(.18,-1.87),(-.01,-1.885)])&(g[:,1]>.8)
cou=(g[:,2]<-2.45)&(N0[:,1]>-9)
E=np.concatenate([f[:,[0,1]],f[:,[1,2]],f[:,[2,0]]]);E=np.concatenate([E,E[:,::-1]]);ei,ej=E.T
def adj(w):
    A_=sp.coo_matrix((w,(ei,ej)),(n,n)).tocsr();s=np.asarray(A_.sum(1)).ravel()+1e-9;return sp.diags(1/s)@A_
LA=adj(np.ones(len(E)));def_=lambda Y,k:[Y:=.5*Y+.5*(LA@Y) for _ in range(k)][-1]
poil=1-def_((peau|levre).astype(float),4)
# --- sens des mèches : là où la normale change le moins
N1=normales(np.array(def_(g,9)));dn=N1[ej]-N1[ei];T=np.zeros((n,9));o=dn[:,:,None]*dn[:,None,:]
for c in range(9):T[:,c]=np.bincount(ei,o.reshape(-1,9)[:,c],n)
T=def_(T,22).reshape(-1,3,3);T+=N1[:,:,None]*N1[:,None,:]*(np.trace(T,axis1=1,axis2=2)*3)[:,None,None];wv,ve=np.linalg.eigh(T);dire=ve[:,:,0]
e=g[ej]-g[ei];le=np.linalg.norm(e,axis=1)+1e-9;ca=np.abs((e*dire[ei]).sum(1))/le;AN=adj(np.exp(-(1-ca**2)*9)+1e-4);R=np.random.default_rng(3)
def meches(it,gr):
    q=R.normal(size=n);q=def_(q,gr) if gr else q
    for _ in range(it):q=AN@q
    q-=def_(q,14);return q/(q.std()+1e-9)
m1=meches(26,0);m2=meches(34,2);m=(.6*m1+.8*m2);N2=normales(g)
g+=N2*(np.maximum(poil,S(br)*devant)*np.clip(m,-2.2,2.2)*.013)[:,None]
exec(open('sculpt.py').read().split("rng=np.random.default_rng(4)\n")[1].split("exec(open('details")[0])
g+=N2*((1-poil)*(1-S(E_)*devant)*(bruit(g*7)*.010+bruit(g*17,1)*.007+bruit(g*30,2)*.004))[:,None]
print('meches',time.time()-t0)
# --- couleur (linéaire)
so_=S(br)*devant;pe=np.array([.330,.185,.118]);po=np.array([.070,.045,.030]);cr=def_(((normales(g)*(np.array(def_(g,5))-g)).sum(1)),1);cr=np.clip(-cr/.02,-1.5,1.5)
C=np.repeat(pe[None],n,0)*(1+.10*def_(R.normal(size=n),6)[:,None]/.12*.35)
ro=np.exp(-((g[:,0]/.34)**2+((g[:,2]+1.02)/.28)**2))+.5*np.exp(-(((np.abs(g[:,0])-.75)/.3)**2+((g[:,2]+.75)/.25)**2));C*=1+ro[:,None]*np.array([.18,-.14,-.18])*(g[:,1]>.5)[:,None]
C*=1-.45*np.clip(np.exp(-((g[:,0]/.72)**2+((g[:,2]-zc)/.38)**2)**2),0,1)[:,None]*devant[:,None]*np.array([.7,1,1])
gr=np.clip(.5+.32*m+.25*cr,0,1);gris=np.clip(def_(R.normal(size=n),30)*9+.10+.5*(g[:,2]<-1.9)*(np.abs(g[:,0])<.8),0,1)[:,None]
H=po*(.45+1.5*gr[:,None]);H=H*(1-.55*gris)+np.array([.30,.27,.235])*(.35+gr[:,None])*.55*gris
pp=np.clip(np.maximum(poil,so_*1.15),0,1)[:,None];C=C*(1-pp)+H*pp;C[levre]=np.array([.30,.125,.095])*(1+.15*m1[levre,None]*.3)
# l'œil : blanc jauni veiné, iris ambre, pupille
O=S(E_)*devant;rr=np.hypot(g[:,0],g[:,2]-zc-.022)/1.22;an=np.arctan2(g[:,2]-zc-.03,g[:,0]);bl=np.array([.40,.31,.22])*(1-.35*co(.30,.56,rr))[:,None]*np.array([1,.93,.88]);ve_=(np.sin(an*17+rr*9)*np.sin(an*31+2)>.45)*co(.22,.45,rr);bl=bl*(1-ve_[:,None]*np.array([.15,.55,.55]))
ir=np.array([.40,.150,.022])*(.55+.45*np.sin(an*40+rr*10)**2*.6+.5*co(.10,.16,rr))[:,None]*(1-.75*co(.172,.205,rr))[:,None];ey=np.where((rr<.205)[:,None],ir,bl);ey=np.where((rr<.082)[:,None],.008,ey);ey*=np.clip(1-.65*co(.10,.0,-S(hb))*(1),.25,1)[:,None]
C=C*(1-O[:,None])+ey*O[:,None];C*=np.clip(1+.38*cr,.35,1.35)[:,None]*(1-.0*pp)
np.savez('t1.npz',v=np.c_[g[:,0],-g[:,1],g[:,2]].astype('f4'),f=f,c=np.clip(C,0,1).astype('f4'),poil=pp[:,0].astype('f4'),oeil=O.astype('f4'));print(time.time()-t0)
