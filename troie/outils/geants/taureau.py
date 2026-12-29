# la tête du Minotaure : des volumes fondus les uns dans les autres, puis taillés. Repère du jeu : x à gauche, y en haut, z devant.
import numpy as np,time,sys
from skimage.measure import marching_cubes
from scipy.ndimage import gaussian_filter as gf
t0=time.time();P=float(sys.argv[1]) if len(sys.argv)>1 else .004
# repère de la tête : s le long du chanfrein (0 à la nuque, .56 au mufle), h au-dessus, x de côté (symétrique)
AN=np.radians(34);O_=np.array([0,1.785,.015]);DS=np.array([0,-np.sin(AN),np.cos(AN)]);DH=np.array([0,np.cos(AN),np.sin(AN)])
lo=np.array([0,1.17,-.36]);hi=np.array([.66,2.06,.60]);n=np.ceil((hi-lo)/P).astype(int);ax=[lo[i]+P*np.arange(n[i]) for i in range(3)]
X,Y,Z=np.meshgrid(*[a.astype('f4') for a in ax],indexing='ij');q=(Y-O_[1])*DS[1]+(Z-O_[2])*DS[2];S=q;H=(Y-O_[1])*DH[1]+(Z-O_[2])*DH[2];X=np.abs(X);X0=X;X=X/1.13
def smin(a,b,k):h=np.clip(.5+.5*(b-a)/k,0,1);return b+(a-b)*h-k*h*(1-h)
def smax(a,b,k):return -smin(-a,-b,k)
def ell(c,r,A=(None,)):
    x,s,h=X-c[0],S-c[1],H-c[2]
    if A[0] is not None:
        for (i,an) in A:
            c_,s_=np.cos(np.radians(an)),np.sin(np.radians(an))
            if i=='h':x,s=x*c_+s*s_,-x*s_+s*c_     # tourne dans le plan x,s
            elif i=='x':s,h=s*c_+h*s_,-s*s_+h*c_   # tourne dans le plan s,h
            else:x,h=x*c_+h*s_,-x*s_+h*c_
    a=np.sqrt((x/r[0])**2+(s/r[1])**2+(h/r[2])**2);b=np.sqrt((x/r[0]**2)**2+(s/r[1]**2)**2+(h/r[2]**2)**2);return a*(a-1)/np.maximum(b,1e-6)
def cone(a,b,ra,rb,ex=1.,eh=1.):   # cône arrondi, écrasable de côté (ex) ou de haut (eh)
    a=np.array(a,float);b=np.array(b,float);x,s,h=(X-a[0])/ex,S-a[1],(H-a[2])/eh;d=b-a;d=d/np.array([ex,1,eh]);t=np.clip((x*d[0]+s*d[1]+h*d[2])/(d@d),0,1);return (np.sqrt((x-d[0]*t)**2+(s-d[1]*t)**2+(h-d[2]*t)**2)-(ra+(rb-ra)*t))*min(ex,eh)
def coneG(a,b,ra,rb,ex=1.,ez=1.):  # le même, dans le repère du jeu
    a=np.array(a,float);b=np.array(b,float);x,y,z=(X-a[0])/ex,Y-a[1],(Z-a[2])/ez;d=(b-a)/np.array([ex,1,ez]);t=np.clip((x*d[0]+y*d[1]+z*d[2])/(d@d),0,1);return (np.sqrt((x-d[0]*t)**2+(y-d[1]*t)**2+(z-d[2]*t)**2)-(ra+(rb-ra)*t))*min(ex,ez)
co=lambda a,b,x:np.clip((x-a)/(b-a),0,1)**2*(3-2*np.clip((x-a)/(b-a),0,1))
# --- le crâne
D=ell((0,.055,-.050),(.128,.140,.118))
D=smin(D,cone((0,.10,-.030),(0,.42,-.052),.112,.071,ex=1.02,eh=.92),.05)        # chanfrein
D=smin(D,ell((.040,.085,.036),(.082,.105,.042)),.035)                             # large front
D=smin(D,ell((.075,.030,.040),(.055,.050,.045)),.03)                              # bourrelets des cornes
D=smin(D,ell((0,-.005,.062),(.098,.080,.058)),.035)                              # la toison du front
D=smin(D,cone((.052,.070,-.150),(.030,.405,-.122),.072,.047),.045)               # mâchoire
D=smin(D,ell((.076,.105,-.115),(.047,.110,.085)),.035)                            # joue
D=smin(D,ell((.089,.158,.020),(.036,.066,.031),(('h',16),('x',-10))),.020)                 # arcade
D=smin(D,cone((.090,.205,-.040),(.055,.375,-.050),.018,.010),.035)               # arête sous l'œil
D=smin(D,ell((0,.462,-.052),(.092,.062,.068)),.035)                               # mufle
D=smin(D,ell((.046,.485,-.040),(.040,.036,.038)),.018)                            # ailes du nez
D=smin(D,ell((0,.448,-.124),(.064,.056,.030)),.018)                               # lèvre du bas
D=smin(D,ell((0,.405,-.156),(.044,.050,.026)),.025)                               # menton
D=smin(D,cone((0,.13,.042),(0,.40,.012),.026,.018),.04)                           # os du nez
D=smin(D,cone((.066,.120,.048),(.100,.176,.026),.014,.011),.014)                       # le pli de colère au-dessus de l'œil
# --- ce qu'on creuse
D=smax(D,-ell((.094,.182,-.020),(.034,.036,.026),(('h',10),)),.016)               # orbite
D=smax(D,-ell((.044,.512,-.028),(.017,.034,.021),(('z',35),)),.010)               # naseau
D=smax(D,-ell((.064,.494,-.044),(.010,.026,.010),(('z',35),)),.008)               # son échancrure
bo=np.sqrt((H+.104+.10*np.maximum(0,.40-S)-.10*np.clip(X-.02,0,1))**2+0*X);D=smax(D,-np.maximum(np.maximum(bo-.0026,.285-S),D-0.0-.05)-.0,.006)   # bouche
D=smax(D,-np.maximum(np.abs(X)-.0028,np.maximum(.462-S,-(D+.012))),.006)          # sillon du mufle
D=smax(D,-ell((.108,.265,-.075),(.030,.060,.030)),.03)                            # creux de la joue
# --- l'œil et ses paupières
E=np.array([.0925,.186,-.0195]);re=.0310;de=np.sqrt((X-E[0])**2+(S-E[1])**2+(H-E[2])**2);ds=S-E[1];dh=H-E[2]
paup=np.maximum(de-re-.0085,-(np.abs(dh+.002-.10*ds)-(.0172*np.sqrt(np.clip(1-(ds/.034)**2,0,1)))));paup=np.maximum(paup,.066-X);D=smin(D,paup,.007);OEIL=np.maximum(de-re,.05-X)
D=np.minimum(D,OEIL)
# --- l'oreille : une feuille creuse, tombante, derrière la corne
eo=np.array([.150,.010,-.045]);ed=np.array([.93,-.22,-.30]);ed/=np.linalg.norm(ed);en=np.array([.10,.86,-.45]);en-=en@ed*ed;en/=np.linalg.norm(en);eb=np.cross(ed,en)
u=(X-eo[0])*ed[0]+(S-eo[1])*ed[1]+(H-eo[2])*ed[2];w=(X-eo[0])*en[0]+(S-eo[1])*en[1]+(H-eo[2])*en[2];b=(X-eo[0])*eb[0]+(S-eo[1])*eb[1]+(H-eo[2])*eb[2]
la=.050*np.sqrt(np.clip(1-((u-.085)/.105)**2,0,1))*co(-.02,.05,u)+.012;w2=w+.020-5.5*b**2-.6*(u-.085)**2;or_=np.maximum(np.sqrt(np.maximum(np.abs(b)-la+.008,0)**2+np.maximum(np.abs(w2)-.0045,0)**2)-.008,np.maximum(u-.196,-u-.02));D=smin(D,or_,.016)
# --- l'encolure, la bosse, le fanon
D=D*1.04;X=X0
C_=coneG((0,1.665,-.060),(0,1.44,-.075),.150,.200,ex=1.02);C_=smin(C_,coneG((.10,1.60,-.115),(.20,1.455,-.135),.095,.105),.07);C_=smin(C_,coneG((0,1.60,-.20),(0,1.40,-.20),.085,.12,ex=1.5),.07);C_=smin(C_,coneG((0,1.60,.10),(0,1.36,.085),.070,.075,ex=.8),.10);D=smin(D,C_,.050)
np.savez('tau_sdf.npz',D=D.astype('f4'),lo=lo,P=P,oeil=np.array([E[0]*1.13,E[1],E[2],re]),AN=AN,O_=O_)
D=np.concatenate([D[:0:-1],D]);lo=lo-[P*(n[0]-1),0,0];v,f,_,_=marching_cubes(gf(D,.7),0,spacing=(P,)*3);v+=lo;print(len(v),len(f),v.min(0),v.max(0),time.time()-t0)
np.savez('tau_v.npz',v=np.c_[v[:,0],-v[:,2],v[:,1]].astype('f4'),f=f)
