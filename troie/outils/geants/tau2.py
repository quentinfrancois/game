# le pelage, le mufle, l'œil : le détail fin de la tête, puis ses couleurs. Repère du jeu.
import numpy as np,time,sys
from scipy.spatial import cKDTree
from poil import *
t0=time.time();q=np.load('tau_v.npz');v=np.c_[q['v'][:,0],q['v'][:,2],-q['v'][:,1]].astype(float);f=q['f'];z=np.load('tau_sdf.npz');AN,O_=float(z['AN']),z['O_'];oe=z['oeil']
from tau2f import sub,adoucir
v,f=sub(v,f);v,A,dg=adoucir(v,f,3)
n=normales(v,f);n=-n if (n*(v-[0,1.5,0])).sum(1).mean()<0 else n
if ((np.cross(v[f[:,1]]-v[f[:,0]],v[f[:,2]]-v[f[:,0]])*n[f[:,0]]).sum(1)).mean()<0:f=f[:,::-1]
print(len(v),'sommets',time.time()-t0)
DS=np.array([0,-np.sin(AN),np.cos(AN)]);DH=np.array([0,np.cos(AN),np.sin(AN)]);x,y,zz=v.T;ax=abs(x);S=(v-O_)@DS;H=(v-O_)@DH;xx=ax/1.13
# les zones
nu=co(.405,.440,S+.25*np.maximum(0,-H-.09))*co(-.150,-.125,H);nas=co(.030,.018,np.sqrt(((xx-.047)/1.0)**2+((H+.030)/1.)**2))*co(.478,.492,S)
dE=np.sqrt((ax-oe[0])**2/1.2+(S-oe[1])**2+(H-oe[2])**2);bille=co(oe[3]+.0035,oe[3]+.0010,dE)*co(.080,.095,ax);paup=co(.052,.040,dE)*(1-bille)
or_=co(.165,.185,ax)*co(1.60,1.63,y)*(S<.09);ore=or_*co(.0,.35,(n@DS)*.6-(n@DH)*.8)
cou=np.maximum(co(.015,-.050,S),co(-.150,-.185,H)*co(.40,.24,S));cou=np.maximum(cou,co(1.62,1.57,y)*co(.24,.17,zz));cou*=1-or_
tou=co(.150,.085,S-.25*(.05-xx))*co(-.03,.01,H)*(1-or_)*co(.125,.095,xx);joue=co(-.100,-.135,H)*co(.06,.12,S)*co(.36,.27,S)*.7
lon=np.clip(np.maximum(np.maximum(cou,tou),joue),0,1)*(1-nu);court=(1-lon)*(1-nu)*(1-bille)*(1-paup*.7)
# le sens du poil
def tourne(d,N,a):return d*np.cos(a)[:,None]+np.cross(N,d)*np.sin(a)[:,None]
def sens_court(p,N):s=(p-O_)@DS;d=-DS[None]*.9+np.c_[np.sign(p[:,0])*.45,0*s-.10,0*s];return tourne(d,N,.45*bruit3(p*24,3))
def sens_long(p,N):
    s=(p-O_)@DS;h=(p-O_)@DH;c=(co(.0,.05,s)*co(-.05,0,h))[:,None];d=c*(DS*1.2+np.c_[np.sign(p[:,0])*.35,0*s,0*s])+(1-c)*np.c_[p[:,0]*.5,0*s-1,np.where(p[:,2]>.05,.10,-.25)];return tourne(d,N,(.85+.35*c[:,0])*bruit3(p*(34,30)[0],5))
T=cKDTree(v);ml=lon>.02
meche=coucher(v,n,sens_long,.0125,.050,9,1,ml,T);brin=coucher(v,n,sens_long,.0042,.034,9,2,ml,T);fin=coucher(v,n,sens_long,.0021,.020,8,3,ml,T);print('mèches',time.time()-t0)
ras=coucher(v,n,sens_court,.0023,.016,7,4,court>.02,T);print('ras',time.time()-t0)
clos=1-np.minimum(abs(meche)*1.1,1)   # crêtes arrondies, sillons nets
h=lon*(.0105*np.clip(meche*.55+.35*clos,-1.2,1.3)+.0034*brin+.0013*fin+.004)+court*(.00075*ras)
# le mufle : une peau grenue, luisante ; plis au-dessus des naseaux
gr=grains(v,.0052,9);h+=nu*(1-nas)*(.0011*np.clip(gr*2,-1,1)+.0004*grains(v,.002,12));pl=sum(np.exp(-((S-s_-.010*np.cos(xx*40)-.004*np.sin(xx*90+i))/.0036)**2)*a_ for i,(s_,a_) in enumerate(((.405,1.),(.388,.9),(.368,.65),(.345,.4))))*co(.085,.05,xx)*co(-.06,-.03,H);h-=.0036*pl*(1-lon)
# veines du chanfrein, plis des paupières, rides du front
for a,b,c_ in((.0,.0,1.),(.018,1.7,.7)):h+=court*.0026*c_*np.exp(-((H+.050+a-.018*np.sin(S*26+b)-.10*(S-.3))/.0050)**2)*co(.23,.27,S)*co(.41,.37,S)*co(.045,.06,xx)
for r_,a_ in((.044,.0022),(.0525,.0018),(.061,.0012)):h-=a_*np.exp(-((dE-r_)/.0022)**2)*co(.10,.12,ax+.05)*co(.12,.15,S)*(1-lon)*np.where(H<oe[2],1,.7)
h-=.003*sum(np.exp(-((xx-.012-.017*i-.10*(S-.17))/.0030)**2) for i in range(3))*co(.12,.15,S)*co(.235,.19,S)*(H>0)*(1-lon)
h*=1-bille;h+=ore*(.0016*ras);w=v+n*h[:,None]
# couleurs : la robe de l'aurochs, presque noire, le tour du mufle pâle, le toupet roux
L3=(1,1,1);robe=np.array([.050,.030,.020]);roux=np.array([.150,.066,.028]);pale=np.array([.300,.225,.150]);C=np.repeat(robe[None],len(v),0)
t_=np.clip(tou+.25*cou*co(1.72,1.80,y),0,1)[:,None];C=C*(1-t_)+roux*t_;dos=(co(.06,.02,ax)*co(0,-.06,S)*co(-.05,-.12,zz))[:,None];C=C*(1-.6*dos)+np.array([.20,.12,.06])*.6*dos
an=(co(.335,.385,S+.15*np.maximum(0,-H-.05))*(1-nu)*(1-lon*.92))[:,None];C=C*(1-.85*an)+pale*.85*an;ce=(co(.060,.046,dE)*(1-bille))[:,None];C=C*(1-.5*ce)+np.array([.13,.085,.055])*.5*ce
br=lon*(.42*brin+.30*fin+.35*meche)+court*.34*ras;C=C*np.clip(1+br*.8,.30,2.4)[:,None]
NU=np.array([.040,.034,.034])*np.clip(1+.5*gr+.35*bruit3(v*60,8),.4,1.8)[:,None]+np.array([.05,.02,.018])*np.clip(bruit3(v*30,11),0,1)[:,None];C=C*(1-nu[:,None])+NU*nu[:,None];C*=(1-.88*nas)[:,None]
oi=np.array([.26,.135,.095])*np.clip(1+.35*ras,.5,1.6)[:,None];C=C*(1-ore[:,None])+oi*ore[:,None];C=C*(1-.75*(paup*co(.040,.036,dE))[:,None])
# l'œil : iris de braise, pupille couchée, coin rouge
rx=S-oe[1]+.002;ry=H-oe[2]+.002;ir=np.sqrt(rx**2+ry**2);I=np.array([.42,.135,.020])*(.75+.35*np.sin(np.arctan2(ry,rx)*31)*.5+.3*co(.004,.013,ir))[:,None];pu=co(.0035,.0022,np.sqrt((rx*.42)**2+ry**2));bl=np.array([.34,.20,.16])*(1-.4*co(.018,.028,ir))[:,None];io=co(.0168,.0150,ir)[:,None];c_e=bl*(1-io)+I*io;c_e*=(1-.8*np.exp(-((ir-.0162)/.0016)**2))[:,None];c_e*=(1-pu)[:,None];C=C*(1-bille[:,None])+c_e*bille[:,None]
# creux sombres
lis=w.copy()
for _ in range(10):lis=lis+.6*((A@lis)/dg-lis)
cr=((w-lis)*n).sum(1);C=C*np.clip(1+cr/.0022*.55,.28,1.7)[:,None]
m=.80*np.ones(len(v));m=m*(1-nu)+.32*nu;m=m*(1-bille)+.10*bille;m=np.where(ore>.5,.6,m)
np.savez('tau_t.npz',v=np.c_[w[:,0],-w[:,2],w[:,1]].astype('f4'),f=f,c=np.clip(C,.002,1).astype('f4'),m=m.astype('f4'),lon=lon.astype('f4'));print('fini',time.time()-t0)
