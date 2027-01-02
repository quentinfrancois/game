# Ce que les femmes portent dans les cheveux, d'après leurs portraits : diadème ajouré et perles de Thétis, fin laurier d'or d'Idaia, fleurs des nymphes.
# Tout se pose sur la chevelure elle-même (Dessus), et non sur le crâne.
import numpy as np
from scipy.spatial import cKDTree
import bijoux as bj
from bijoux import Parure,OR,ARGENT,TURQ,PERLE,FEUILLE,PETALE,ROSE
from chevelures import norme
import joyaux as jo
from joyaux import Joyau
class Dessus:
    """la surface des cheveux, vue depuis le centre du crâne"""
    def __init__(s,C,H):s.c=C.c;s.C=C;v=H['v'][(H['so']<1.5)&(H['v'][:,1]>1.64)]-C.c;r=np.linalg.norm(v,axis=1);s.r=r;s.t=cKDTree(v/r[:,None])
    def rayon(s,d):
        d=norme(d);di,i=s.t.query(d,k=14);r=np.where(di<.16,s.r[i],0);r=np.sort(r,1);m=r[:,-4:].mean(1);return np.maximum(np.where(r[:,-4]>0,m,r.max(1)),s.C.rayon(d)+.004)
def anneau(D,haut,marge,incl,n,a0=-180,a1=180):P,d=bj.cercle_tete(D,haut,marge,incl,n=n,a0=a0,a1=a1);f=a1-a0>=360
def anneau(D,haut,marge,incl,n,a0=-180,a1=180):
    P,d=bj.cercle_tete(D,haut,marge,incl,n=n,a0=a0,a1=a1);r=np.hypot(P[:,0]-D.c[0],P[:,2]-D.c[2]);f=a1-a0>=360
    for _ in range(6):
        q=np.pad(r,2,mode='wrap' if f else 'edge');m=(q[:-4]+2*q[1:-3]+3*q[2:-2]+2*q[3:-1]+q[4:])/9;r=np.maximum(m,r-.0012)
    a=np.arctan2(P[:,0]-D.c[0],P[:,2]-D.c[2]);return np.c_[D.c[0]+np.sin(a)*r,P[:,1],D.c[2]+np.cos(a)*r],np.c_[np.sin(a),0*a,np.cos(a)]
def suivre(P,d,u):
    """un point de l'anneau, à l'abscisse u (en rangs)"""
    i=int(np.clip(np.floor(u),0,len(P)-2));w=u-i;return P[i]*(1-w)+P[i+1]*w,norme(d[i]*(1-w)+d[i+1]*w)
def diademe(p,D):
    n=61;P,d=anneau(D,1.770,.0035,.018,n,-88,88);y=np.array([0,1.,0]);p.tube(P,.0016,ARGENT,5,K=4,dehors=d);p.tube(P+y*.0052,.0010,ARGENT,5,K=3,dehors=d)
    for k in range(2,n-2,2):p.boule(P[k]+y*.0026+d[k]*.0012,.0014,PERLE if k%4 else TURQ,5,n=4)
    M=13
    for m in range(M): # des palmettes ajourées, de plus en plus hautes vers le front
        t=(m-(M-1)/2)/((M-1)/2);c=30+t*26;h=.011+.020*(1-abs(t))**1.1;l=2.05;q=[]
        for a in np.linspace(-1,1,13):A,o=suivre(P,d,c+a*l*(1-.35*(1-abs(a))));q.append(A+y*(.005+h*(1-abs(a)**2.4))+o*(.0015+.10*h*(1-a*a)))
        _,o=suivre(P,d,c);O=np.tile(o,(13,1));p.tube(q,.0010,ARGENT,5,K=3,dehors=O);A,o=suivre(P,d,c);top=A+y*(.005+h)+o*(.0015+.10*h);la=norme(np.cross(o,y))
        for s in(-1,1): # deux volutes à l'intérieur
            a=np.linspace(0,1,9);R=h*.30*(1-.55*a);an=a*4.6;q=A+y*(.006+h*.34)+o*.003+la*s*h*.02+la*(s*(R*np.sin(an)))[:,None]+y*(h*.30-R*np.cos(an)+h*.02)[:,None];p.tube(q,.0008,ARGENT,5,K=3,dehors=np.tile(o,(9,1)))
        p.boule(top+y*.0022,.0024 if m!=M//2 else .0034,PERLE,5,n=5);p.feuille(A+y*.006+o*.003,y+o*.1,o,h*.72,h*.20,ARGENT,5,pli=.2)
    A,o=suivre(P,d,30);p.boule(A+y*.017+o*.007,.0062,TURQ,5,n=8)
def laurier(p,D,metal=OR,n=64,L=.020,l=.0095,haut=1.766,incl=.016,rangs=3,graine=4,baies=0):
    g=np.random.default_rng(graine);P,d=anneau(D,haut,.0030,incl,n);p.tube(P,.0014,metal,5,K=3,ferme=True,dehors=d);T=norme(np.roll(P,-1,0)-np.roll(P,1,0))
    for k in range(n):
        s=1 if np.arctan2(P[k,0],P[k,2])<0 else -1
        for m in range(rangs):
            v=(m-(rangs-1)/2)*.80+g.normal()*.16;p.feuille(P[k]+d[k]*.0018+T[k]*g.uniform(-.003,.003),T[k]*s*.85+np.array([0,v,0])+d[k]*.30,d[k]+[0,.35,0],L*g.uniform(.75,1.2),l*g.uniform(.85,1.15),metal,5,pli=.30)
        if baies and k%baies==0:p.boule(P[k]+d[k]*.006+[0,g.uniform(-.006,.008),0],.0022,ROSE if k%2 else PETALE,5,n=5)
    return P,d
def petale(p,c,d,o,L,l,coul,creux_=.16):
    """un pétale rond, creusé comme une cuillère"""
    d=norme(d);o=norme(o-(o@d)*d);t=np.cross(d,o);P=[c]+[c+d*L*a+t*l*b+o*L*h for a,b,h in((.30,-.34,.02),(.30,.34,.02),(.72,-.52,creux_*.8),(.72,.52,creux_*.8),(.97,-.24,creux_*1.5),(.97,.24,creux_*1.5),(.55,0,-.05))];v=np.array(P);f=np.array([(0,1,7),(0,7,2),(1,3,7),(2,7,4),(3,5,7),(4,7,6),(5,6,7)]);p.add(v,f,np.array(coul,float)+np.array([[0,0]]+[[x*6,y*6] for x,y in((-.5,-.3),(-.5,.3),(.2,-.6),(.2,.6),(.8,-.2),(.8,.2),(.1,0))]),5)
def fleur(p,c,o,r,coul,g,rangs=3,n=6):
    """une fleur en coupe : deux rangs de pétales creux et un cœur"""
    o=norme(o);a=norme(np.cross(o,[0.1,1,0]));b=np.cross(a,o)
    for k in range(rangs):
        for m in range(n-k):
            t=(m+.5*k)*2*np.pi/(n-k)+g.uniform(-.15,.15);e=a*np.cos(t)+b*np.sin(t);petale(p,c+o*.0012*k,e+o*(.28+.62*k),o-e*.2,r*(1-.20*k)*g.uniform(.92,1.08),r*(.98-.14*k),coul)
    p.boule(c+o*r*.22,r*.13,OR,5,n=5)
def semer(p,D,places,r,coul,g,feuilles=3):
    """des fleurs piquées dans les cheveux : places = [(angle depuis le front, hauteur)]"""
    for an,y,f in places:
        a=np.radians(an);o=np.array([np.sin(a),.0,np.cos(a)]);R=.09
        for _ in range(8):q=np.array([o[0]*R,y-D.c[1],o[2]*R]);R+=(D.rayon(q[None])[0]-np.linalg.norm(q))*.9
        c=D.c+[o[0]*R,y-D.c[1],o[2]*R]+o*.002;o=norme(o+[0,.35,0])
        for k in range(feuilles):t=g.uniform(0,6.28);e=np.cross(o,norme([np.cos(t),np.sin(t),.3]));p.feuille(c-o*.002,norme(e)+o*.15,o,r*1.35*f,r*.55*f,FEUILLE,5)
        fleur(p,c+o*.003,o,r*f,coul,g)
TETE=np.zeros(22);TETE[5]=1
def branche(j,c,d,o,L,r,g,niveau=2,met=jo.ARG,perles=1.):
    """un rameau de corail en argent : il ondule, se divise, et porte des perles et de petites feuilles"""
    n=5 if niveau>1 else 4;t=np.linspace(0,1,n);la=norme(np.cross(d,o));c1=g.uniform(-.28,.28);P=c+d*(L*t)[:,None]+la*(L*c1*np.sin(t*2.6))[:,None]+o*(L*.10*t*t)[:,None];j.tube(P,r*(1-.55*t),met,TETE,K=4,O=np.tile(o,(n,1)));j.boule(P[-1]+d*r*1.2,r*g.uniform(1.35,2.0)*perles,jo.PERLE,TETE,n=7,m=4)
    for k in range(3 if niveau>1 else 1):
        a=.30+.24*k+g.uniform(-.05,.05);s=1 if k%2 else -1;q=P[int(a*(n-1))];e=norme(d*.75+la*s*g.uniform(.65,1.0)+o*g.uniform(-.05,.35))
        if niveau>1 and g.random()<.75:branche(j,q,e,o,L*g.uniform(.34,.50),r*.72,g,1,met,perles)
        else:j.feuille(q,e,o,L*g.uniform(.26,.36),L*.13,met,TETE,pli=.25)
        j.boule(q+o*r*1.3,r*g.uniform(1.1,1.7),jo.PERLE,TETE,n=7,m=4)
def diademe_marin(j,D,g,incl=.074):
    """le diadème de Thétis, celui de son portrait : un bandeau de perles fines posé bas sur les cheveux, et au-dessus des bouquets serrés de petits coquillages et de perles, autour d'une grande turquoise"""
    n=63;P,d=anneau(D,1.757,.0026,incl,n,-106,106);y=np.array([0,1.,0]);T=norme(np.gradient(P,axis=0)) # il descend le long de la tête, jusqu'au-dessus des oreilles
    for h,r in((-.0006,.0013),(.0072,.0012)):j.tube(P+y*h+d*.0008,r,jo.ARG,TETE,K=5,O=d)
    for k in range(2*n-3): # deux rangs de perles qui se touchent
        A,o=suivre(P,d,k/2+.5);j.boule(A+y*(.0020+.0003*g.normal())+o*.0022,.00185*g.uniform(.86,1.12),jo.PERLE,TETE,n=6,m=4)
        if k%2==0:j.boule(A+y*.0056+o*.0020,.0022*g.uniform(.85,1.15),jo.PERLE if k%6 else jo.ARG,TETE,g.uniform(.1,.7),n=6,m=4)
    M=29
    def coquille(c,e,o,L,l):
        """un pétale de nacre, creux et galbé, dressé dans la direction e"""
        la=norme(np.cross(e,o));j.boule(c+e*L*.5+o*.0008,L*.5,jo.PERLE if g.random()<.78 else jo.ARG,TETE,g.uniform(.25,1.),n=7,m=5,axes=[la*(l/L)*2*.5,norme(np.cross(la,e))*.26,e*1.])
    for m in range(M):
        u=(m-(M-1)/2)/((M-1)/2);A,o=suivre(P,d,(n-1)/2+u*(n-1)/2*.965);la=norme(np.cross(y,o));pres=abs(m-M//2);h=(.0105+.0165*(1-abs(u))**.9)*g.uniform(.84,1.18)
        if pres<2:h*=.72
        b=A+y*.0075+o*.0012;pen=la*(u*.35+g.normal(0,.12));tige=norme(y+pen+o*.06);j.tube(b+tige*(np.linspace(0,h*.8,4))[:,None],.0009,jo.ARG,TETE,K=4,O=np.tile(o,(4,1)))
        for f in(1.,.74,.60,.34,.22): # des coquillages de toutes les tailles, serrés et jetés en désordre, comme un bouquet
            e=norme(tige*g.uniform(.5,1.)+la*g.uniform(-1.25,1.25)*(1.25-f*.8)+o*g.uniform(.05,.75));L=g.uniform(.0068,.0125)*(.78+.45*(1-abs(u)));coquille(b+tige*h*f*.72+la*g.normal(0,.0012),e,o,L,L*g.uniform(.46,.74))
        for q in range(3):j.boule(b+tige*h*g.uniform(.15,.95)+la*g.normal(0,.0036)+o*g.uniform(.0018,.0040),g.uniform(.0014,.0024),jo.PERLE if q else jo.ARG,TETE,n=6,m=4)
        j.boule(b+tige*(h*1.02+.0035)+o*.0012,.0019*g.uniform(.8,1.2),jo.PERLE,TETE,n=6,m=4)
    A,o=suivre(P,d,(n-1)/2);la=norme(np.cross(y,o));c=A+y*.0195+o*.0062;j.boule(c,.0104,jo.GEMME,TETE,jo.TURQ,n=16,m=9,axes=[la*.90,o*.50,y*1.05])
    for k in range(20):t=k*np.pi/10;j.boule(c+la*np.cos(t)*.0111+y*np.sin(t)*.0127-o*.0002,.0015,jo.PERLE,TETE,n=6,m=4)
    a=np.arange(24)*np.pi/12;j.tube(c+la*(np.cos(a)*.0097)[:,None]+y*(np.sin(a)*.0112)[:,None]+o*.0008,.0009,jo.ARG,TETE,K=5,ferme=True,O=np.tile(o,(24,1)))
    for s in(-1,0,1):coquille(c+y*.0125+la*s*.0045,norme(y+la*s*.60+o*.10),o,.0125-.0025*abs(s),.0062)
def laurier_or(j,D,g,incl=.050,n=54,met=jo.OR,L=.021,l=.0098,haut=1.757,rangs=4,fleurs=7,gem=None):
    """la couronne d'Idaia : des feuilles d'or martelées, en quatre rangs serrés, des fleurs et des grains entre elles"""
    P,d=anneau(D,haut,.0035,incl,n);j.tube(P,.0017,met,TETE,K=5,ferme=True,O=d);T=norme(np.roll(P,-1,0)-np.roll(P,1,0))
    for k in range(n):
        s=1 if np.arctan2(P[k,0],P[k,2])<0 else -1;av=.5+.5*d[k,2]
        for m in range(rangs):
            v=(m-(rangs-1)/2)*.72+g.normal()*.16;j.feuille(P[k]+d[k]*.0018+T[k]*g.uniform(-.004,.004)+np.array([0,v*.003,0]),T[k]*s*.80+np.array([0,v,0])+d[k]*g.uniform(.15,.55),d[k]+[0,.30,0],L*(.72+.38*av)*g.uniform(.80,1.15),l*(.8+.3*av)*g.uniform(.85,1.15),met,TETE,g.uniform(0,1) if met==jo.VERT else 0.,pli=.28,cambre=g.uniform(.05,.30))
        if k%2==0:j.boule(P[k]+d[k]*.0070+[0,g.uniform(-.007,.009),0],.0021,jo.GEMME if gem is not None and k%4==0 else jo.PERLE if k%4 else met,TETE,gem or 0.,n=7,m=4)
        if fleurs and k%fleurs==0 and d[k,2]>-.35:j.rosette(P[k]+d[k]*.0085+[0,g.uniform(-.003,.006),0],d[k]+[0,.25,0],.0072*g.uniform(.85,1.2),met,TETE,n=6,coeur=(jo.PERLE,0.))
def bandeau(j,D,met,g,incl=.040,gem=0.,haut=1.764,pierre=True):
    """un fin bandeau d'orfèvre sous les fleurs"""
    P,d=anneau(D,haut,.0028,incl,72);j.tube(P,.0012,met,TETE,K=5,ferme=True,O=d);j.tube(P+[0,.0038,0],.0008,met,TETE,K=5,ferme=True,O=d)
    for k in range(0,72,2):j.boule(P[k]+[0,.0019,0]+d[k]*.0010,.0013,jo.PERLE if k%4 else met,TETE,n=6,m=3)
def diademe_pointe(j,D,g,met,gem=None,haut=1.757,h0=.008,h1=.024,M=17,fin=106,incl=.070):
    """un diadème ajouré, plus haut au front : volutes et palmettes entre deux joncs, une fleur ou une pierre au milieu"""
    n=65;P,d=anneau(D,haut,.0032,incl,n,-fin,fin);y=np.array([0,1.,0]);x=np.linspace(-1,1,n);H=h0+(h1-h0)*(1-abs(x))**1.3
    j.tube(P+d*.0006,.0019,met,TETE,K=6,O=d);j.tube(P+y*H[:,None]+d*(.0006+.10*H)[:,None],.0013,met,TETE,K=5,O=d)
    for k in range(1,n-1,2):j.boule(P[k]+y*.0030+d[k]*.0016,.0013,jo.PERLE if k%4==1 else met,TETE,n=6,m=3)
    for m in range(M):
        u=(m-(M-1)/2)/((M-1)/2)*.93;k=(n-1)/2+u*(n-1)/2;A,o=suivre(P,d,k);h=h0+(h1-h0)*(1-abs(u))**1.3;la=norme(np.cross(y,o))
        for s in(-1,1):
            t=np.linspace(0,1,9);an=t*4.4;R=h*.34*(1-.6*t);q=A+o*(.001+.05*h)+(la*s)*(R*np.sin(an)+h*.03)[:,None]+y*(h*.52-R*np.cos(an)*1.25)[:,None];j.tube(q,.00095,met,TETE,K=5,O=np.tile(o,(9,1)))
        j.feuille(A+y*h*.10+o*.0022,norme(y+o*.10),o,h*1.02,h*.26,met,TETE,pli=.30,cambre=.1);j.boule(A+y*(h+.0022)+o*(.0008+.10*h),.0017 if m!=M//2 else .0026,jo.PERLE if m%2 else met,TETE,n=7,m=4)
    A,o=suivre(P,d,(n-1)/2);la=norme(np.cross(y,o));c=A+y*h1*.50+o*.0048
    if gem is None:j.rosette(c,o,.0092,met,TETE,n=8,coeur=(jo.PERLE,0.))
    else:
        j.boule(c,.0062,jo.GEMME,TETE,gem,n=12,m=7,axes=[la*.85,o*.55,y*1.2]);a=np.arange(20)*np.pi/10;j.tube(c+la*(np.cos(a)*.0058)[:,None]+y*(np.sin(a)*.0080)[:,None]+o*.0008,.0010,met,TETE,K=5,ferme=True,O=np.tile(o,(20,1)));j.feuille(A+y*h1*.85+o*.003,y,o,h1*.75,.0062,met,TETE,pli=.35)
def couronne(j,D,g,h0=.030,h1=.046,M=15,fin=100,incl=.060,haut=1.756,forme='volutes',pierres=(.90,),coeur=.90,pente=1.2):
    """une haute couronne d'argent ajourée, celle des portraits : un bandeau serti, puis des palmettes à volutes, une pierre taillée au cœur de chacune, une perle en haut. forme 'cristaux' : des aiguilles de cristal serrées, de toutes les couleurs"""
    n=73;P,d=anneau(D,haut,.0032,incl,n,-fin,fin);y=np.array([0,1.,0]);ha=.0078;S=lambda c,r,e,o,la,t:j.boule(c,r,jo.GEMME,TETE,t,n=8,m=5,axes=[la*.78,o*.60,e*1.45])
    for h,r in((0.,.0017),(ha,.0014)):j.tube(P+y*h+d*.0008,r,jo.ARG,TETE,K=5,O=d)
    B=26 if forme=='volutes' else 32
    for k in range(B):
        A,o=suivre(P,d,(k+.5)/B*(n-1));la=norme(np.cross(y,o))
        if k%2==0:j.boule(A+y*ha*.5+o*.0016,.0029,jo.GEMME,TETE,pierres[k//2%len(pierres)],n=8,m=4,axes=[la*1.05,o*.5,y*.95])
        else:j.boule(A+y*ha*.5+o*.0018,.0021,jo.PERLE,TETE,g.uniform(0,.3),n=6,m=4)
    H=lambda u:h0+(h1-h0)*max(0.,1-abs(u))**pente
    for m in range(M):
        u=(m-(M-1)/2)/((M-1)/2)*.95;k=(n-1)/2*(1+u);A,o=suivre(P,d,k);la=norme(np.cross(y,o));A=A+y*ha+o*.0008;mil=m==M//2;gd=m%2==(M//2)%2;h=H(u)*(1. if gd else .70)-ha
        if forme=='cristaux':
            for q in range(3):
                e=norme(y+la*(u*.20+g.normal(0,.10))+o*g.uniform(.0,.16));l=h*g.uniform(.62,1.05)*(1.15 if q==1 else .85);c=A+la*(q-1)*.0042+o*.0006*g.normal();j.tube(c+e*(l*np.array([0,.30,.74,1.]))[:,None],np.array([.0011,.0023,.0019,.0002])*g.uniform(.85,1.15),jo.GEMME,TETE,pierres[g.integers(len(pierres))],K=5,O=np.tile(o,(4,1)))
            j.feuille(A+o*.0026,norme(y+o*.10),o,h*.46,.0052,jo.ARG,TETE,pli=.30,cambre=.1);j.boule(A+y*h*.20+o*.0050,.0020,jo.PERLE,TETE,.1,n=6,m=4);continue
        L=2*fin/180*np.pi*.088/M*.52;e=norme(y+o*.10)
        for s in(-1,1): # la grande volute monte en s'écartant, puis s'enroule vers le dedans ; la petite s'enroule au pied
            t=np.linspace(0,1,11);a=-.35+t*5.2;R=L*.74*(1-.62*t);X=A+(la*s)*(L*.10+L*.62-R*np.cos(a)*.85)[:,None]+e*(h*.40+np.sin(a)*R*1.25+h*.10*t)[:,None]+o*(.0006+.0018*t)[:,None];X[0]=A+la*s*L*.10;j.tube(X,np.linspace(.0021,.0011,11),jo.ARG,TETE,K=5,O=np.tile(o,(11,1)))
            j.feuille(A+la*s*L*.25+e*h*.42+o*.0020,norme(e+la*s*.55),o,h*.46,h*.21,jo.ARG,TETE,pli=.30,cambre=.15)
        r=(.0052 if mil else .0036 if gd else .0027)
        j.feuille(A+e*h*.36+o*.0012,e,o,h*.68,h*.34,jo.ARG,TETE,pli=.32,cambre=.1);S(A+e*h*.52+o*.0042,r*(1.25 if mil else 1.),e,o,la,coeur if mil or gd else pierres[m%len(pierres)]);S(A+e*h*.13+o*.0030,.0019,e,o,la,.90)
        j.boule(A+e*(h+.0020),.0024 if gd else .0018,jo.PERLE,TETE,g.uniform(0,.25),n=7,m=4)
        if mil:a=np.arange(18)*np.pi/9;j.tube(A+e*h*.52+o*.0044+la*(np.cos(a)*r*1.25)[:,None]+e*(np.sin(a)*r*2.05)[:,None],.0009,jo.ARG,TETE,K=4,ferme=True,O=np.tile(o,(18,1)));j.feuille(A+e*h*.95+o*.0010,e,o,h*.36,.0062,jo.ARG,TETE,pli=.35)
def coquilles_or(j,D,g,incl=.030):
    """le bandeau de Cymodocé, celui de son portrait : de vraies petites coquilles d'ivoire et d'or posées côte à côte, chacune de travers, avec des perles"""
    n=90;P,d=anneau(D,1.772,.0042,incl,n,-118,118);y=np.array([0,1.,0]);j.tube(P,.0014,jo.OR,TETE,K=5,O=d);j.tube(P+y*.0042,.0009,jo.OR,TETE,K=4,O=d);k=1.
    while k<n-3:
        A,o=suivre(P,d,k);la=norme(np.cross(y,o));t=g.choice(4,p=[.34,.26,.24,.16]);c=A+y*.0024+o*.0022;tl=g.uniform(-.9,.9);e=norme(y*np.cos(tl)+la*np.sin(tl)+o*.12);f=norme(np.cross(e,o))
        if t==0: # un coquillage en éventail, ses côtes en creux
            R=.0092*g.uniform(.85,1.15)
            for q in np.linspace(-1.0,1.0,6):
                w=norme(e*np.cos(q)+f*np.sin(q)+o*.22);j.tube(c-e*R*.35+w*(np.linspace(0,1,4)*R)[:,None]+o*(np.array([0,.0016,.0020,.0006]))[:,None],np.array([.0007,.0014,.0018,.0011]),jo.PERLE,TETE,g.uniform(.15,.55),K=5,O=np.tile(o,(4,1)))
            k+=3.0
        elif t==1: # un petit cône torsadé
            l=.0125*g.uniform(.85,1.1);s=np.linspace(0,1,7);j.tube(c+e*((s-.5)*l)[:,None]+o*.0012,np.array([.0008,.0034,.0026,.0029,.0019,.0019,.0004])*g.uniform(.9,1.15),jo.PERLE,TETE,g.uniform(.4,1.),K=7,O=np.tile(o,(7,1)));k+=2.5
        elif t==2:j.boule(c+o*.0010,.0044*g.uniform(.85,1.15),jo.PERLE,TETE,g.uniform(0,.5),n=8,m=5,axes=[la*1.1,o*.8,y*.95]);k+=2.3
        else:j.boule(c+o*.0008,.0032,jo.OR,TETE,n=7,m=4);k+=1.8
def corail(j,D,g,incl=.066):
    """le diadème de Glaucé : des branches de corail rouge sur un jonc d'or, avec des perles"""
    n=61;P,d=anneau(D,1.758,.0032,incl,n,-100,100);y=np.array([0,1.,0]);j.tube(P,.0020,jo.OR,TETE,K=6,O=d);j.tube(P+y*.0052+d*.0006,.0012,jo.OR,TETE,K=5,O=d);M=21
    for k in range(1,n-1,2):j.boule(P[k]+y*.0027+d[k]*.0016,.0015,jo.PERLE,TETE,n=7,m=4)
    def rameau(c,e,o,L,r,niv):
        m=5;t=np.linspace(0,1,m);la=norme(np.cross(e,o));w=g.uniform(-.25,.25);X=c+e*(L*t)[:,None]+la*(L*w*np.sin(t*2.8))[:,None]+o*(L*.08*t)[:,None];j.tube(X,r*(1-.38*t),jo.PETALE,TETE,1.,K=6,O=np.tile(o,(m,1)));j.boule(X[-1],r*.80,jo.PETALE,TETE,1.,n=7,m=4)
        if niv:
            for k in range(3):s=1 if k%2 else -1;rameau(X[1+k],norme(e*.8+la*s*g.uniform(.6,.95)+o*g.uniform(-.05,.2)),o,L*g.uniform(.34,.52),r*.74,0)
    for m in range(M):
        u=(m-(M-1)/2)/((M-1)/2);A,o=suivre(P,d,(n-1)/2+u*(n-1)/2*.94);la=norme(np.cross(y,o));rameau(A+y*.005+o*.001,norme(y+la*u*.5+o*.08),o,(.013+.021*(1-abs(u))**.8)*g.uniform(.82,1.15),.0023,1)
def coquillages(j,D,g,incl=.052):
    """le bandeau de Cymodocé : des coquilles nacrées en éventail, des perles et un fil d'or"""
    n=72;P,d=anneau(D,1.762,.0036,incl,n);y=np.array([0,1.,0]);j.tube(P,.0013,jo.OR,TETE,K=5,ferme=True,O=d)
    for k in range(0,n,2):
        o=d[k];la=norme(np.cross(y,o));gr=(k%6==0);c=P[k]+o*.0018
        if gr:
            R=.0098*g.uniform(.85,1.15)
            for q in np.linspace(-1.15,1.15,7):e=norme(y*np.cos(q)+la*np.sin(q)+o*.18);j.tube(c+e*(np.linspace(.0,1,4)*R)[:,None]+o*(np.array([0,.0016,.0022,.0010]))[:,None],np.array([.0006,.0013,.0017,.0011]),jo.PERLE,TETE,K=5,O=np.tile(o,(4,1)))
            j.boule(c-y*.0012+o*.0010,.0021,jo.OR,TETE,n=7,m=4)
        else:j.boule(c,.0031*g.uniform(.8,1.15),jo.PERLE if k%4 else jo.OR,TETE,n=8,m=5)
def semis(j,D,places,r,g,incl=0.,teinte=0.,rangs=3,feuilles=3):
    """des fleurs piquées dans les cheveux : places = [(angle depuis le front, hauteur, taille)]"""
    for an,y,f in places:
        a=np.radians(an);o=np.array([np.sin(a),.0,np.cos(a)]);R=.09;y=y+incl*(np.cos(a)-1)/2
        for _ in range(8):q=np.array([o[0]*R,y-D.c[1],o[2]*R]);R+=(D.rayon(q[None])[0]-np.linalg.norm(q))*.9
        c=D.c+[o[0]*R,y-D.c[1],o[2]*R]+o*.002;j.fleur(c+o*.003,o+[g.uniform(-.2,.2),.30,0],r*f,TETE,g,teinte,rangs,feuilles=feuilles)
def porter(nom,C,H):
    p=Parure();D=Dessus(C,H);g=np.random.default_rng(6);j=Joyau()
    if nom=='thetis':diademe_marin(j,D,g)
    elif nom=='idaia':laurier_or(j,D,g)
    elif nom=='naiade':bandeau(j,D,jo.ARG,g);laurier_or(j,D,g,met=jo.VERT,fleurs=0,n=44,L=.015,l=.006,rangs=2,incl=.040);semis(j,D,[(-62,1.752,1.2),(-48,1.772,.9),(-20,1.775,.6),(4,1.776,.65),(26,1.775,.6),(52,1.770,.9),(66,1.748,1.3),(-76,1.738,.9),(78,1.732,.8)],.0155,g,.030,0.,3,2)
    elif nom=='dryade':semis(j,D,[(-62,1.760,1.),(-34,1.785,.85),(-6,1.792,.9),(20,1.795,1.2),(52,1.765,1.25),(-105,1.76,.9),(100,1.75,.9),(150,1.77,1.)],.0185,g,.030,0.,3,4)
    elif nom=='oreade':laurier_or(j,D,g,met=jo.VERT,fleurs=0,n=60,L=.021,l=.0088,rangs=4);semis(j,D,[(a,1.770+.005*np.cos(a),f) for a,f in((-70,.8),(-46,1.),(-20,.9),(4,1.),(26,.8),(48,1.1),(74,.9),(105,.8),(-110,.9),(140,.8))],.0120,g,.030,0.,3,1)
    elif nom=='charite':diademe_pointe(j,D,g,jo.OR)
    elif nom=='ondine':diademe_pointe(j,D,g,jo.OR,h0=.011,h1=.013,M=19,fin=100);semis(j,D,[(-72,1.752,1.1),(-60,1.768,.8),(70,1.752,1.1)],.0145,g,.030,0.,3,2)
    elif nom=='galatee':couronne(j,D,g,h0=.034,h1=.050,M=13,fin=102,coeur=.90,pierres=(.90,),pente=1.6)
    elif nom=='glauce':couronne(j,D,g,h0=.036,h1=.041,M=19,fin=100,forme='cristaux',pierres=(.90,.90,.90,.90,.90,jo.TURQ,.90,.90,.90,.90,jo.AMBRE))
    elif nom=='cymodoce':coquilles_or(j,D,g)
    elif nom=='doris':couronne(j,D,g,h0=.028,h1=.060,M=9,fin=88,coeur=.90,pierres=(.90,),pente=1.5)
    elif nom=='thalie':laurier_or(j,D,g,met=jo.VERT,fleurs=0,n=50,L=.017,l=.0072,rangs=2,incl=.040);semis(j,D,[(-70,1.752,1.),(-52,1.768,1.2),(-30,1.776,.9),(-8,1.780,1.1),(16,1.779,.8),(36,1.774,1.2),(58,1.764,.9),(76,1.748,1.1)],.0150,g,.030,.79,3,2)
    elif nom=='baigneuse':diademe_pointe(j,D,g,jo.ARG,gem=jo.TURQ,h0=.008,h1=.021,M=13,fin=86)
    if p.V:
        q=p.fin();f=q['f'];c=np.cross(q['v'][f[:,1]]-q['v'][f[:,0]],q['v'][f[:,2]]-q['v'][f[:,0]]);N=np.zeros((len(q['v']),3))
        for k in range(3):np.add.at(N,f[:,k],c)
        A=piece(q['v'],norme(N),f,q['uv'],q['w'],0*q['v'][:,0],0*q['v'][:,0])
    else:A=None
    if j.V:
        q=j.fin();B=piece(q['v'],q['n'],q['f'],None,q['w'],q['m'],q['g'])
        if A is None:A=B
        else:n=len(A['v']);A={k:np.concatenate([A[k],B[k]+(n if k=='f' else 0)]) for k in A}
    return A
def piece(v,n,f,uv,w,m,g):
    i=np.argsort(-w,1)[:,:4];W=np.round(np.take_along_axis(w,i,1)*255);k=len(v);W[:,0]+=255-W.sum(1);t=np.zeros((k,4));t[:,1]=np.clip(g,0,1)*65535;t[:,3]=np.clip(m,0,1)*65535
    return dict(v=v,f=f,n=n,uv=np.full((k,2),300/65535) if uv is None else uv,j=np.where(W>0,i,0),w=W,t=t,vi=np.zeros((k,4)))
