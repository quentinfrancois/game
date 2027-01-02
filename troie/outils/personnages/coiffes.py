# Ce que les femmes portent dans les cheveux, d'après leurs portraits : diadème ajouré et perles de Thétis, fin laurier d'or d'Idaia, fleurs des nymphes.
# Tout se pose sur la chevelure elle-même (Dessus), et non sur le crâne.
import numpy as np
from scipy.spatial import cKDTree
import bijoux as bj
from bijoux import Parure,OR,ARGENT,TURQ,PERLE,FEUILLE,PETALE,ROSE
from chevelures import norme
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
def porter(nom,C,H):
    p=Parure();D=Dessus(C,H);g=np.random.default_rng(6)
    if nom=='thetis':diademe(p,D)
    elif nom=='idaia':laurier(p,D)
    elif nom=='naiade':laurier(p,D,FEUILLE,n=44,L=.015,l=.006,rangs=2);semer(p,D,[(-62,1.752,1.1),(-50,1.772,.8),(-20,1.775,.55),(4,1.776,.6),(26,1.775,.5),(52,1.770,.8),(66,1.748,1.2),(-76,1.738,.8),(78,1.732,.7)],.0165,PETALE,g,1)
    elif nom=='dryade':semer(p,D,[(-66,1.752,1.),(-34,1.785,.9),(-8,1.795,.75),(18,1.800,1.15),(56,1.765,1.2),(-110,1.76,.9),(105,1.75,.9),(150,1.77,1.)],.0190,PETALE,g,3)
    elif nom=='oreade':laurier(p,D,FEUILLE,n=52,L=.018,l=.0075,rangs=3,baies=2);semer(p,D,[(a,1.772+.004*np.cos(a),f) for a,f in((-70,.7),(-38,.9),(-8,.7),(24,1.),(60,.8),(98,.7),(-110,.8),(140,.7))],.0115,PETALE,g,0)
    elif nom=='charite':laurier(p,D,FEUILLE,n=40,L=.013,l=.006,rangs=2);semer(p,D,[(a,1.770,f) for a,f in((-80,1.),(-56,.8),(-32,1.),(-10,.8),(12,1.),(34,.8),(58,1.),(82,.9),(-130,.9),(130,.9),(180,1.))],.0140,ROSE,g,1)
    elif nom=='ondine':laurier(p,D,ARGENT,n=48,L=.012,l=.005,rangs=2);semer(p,D,[(-58,1.760,1.1),(-40,1.774,.7),(60,1.758,1.)],.0160,PETALE,g,1)
    elif nom=='baigneuse':
        for y in(1.764,1.778):
            P,d=anneau(D,y,.0030,.02,54)
            for k in range(54):p.boule(P[k],.0030,PERLE,5,n=4)
    q=p.fin();w=q['w'];i=np.argsort(-w,1)[:,:4];W=np.round(np.take_along_axis(w,i,1)*255);n=len(W);t=np.zeros((n,4));f=q['f']
    c=np.cross(q['v'][f[:,1]]-q['v'][f[:,0]],q['v'][f[:,2]]-q['v'][f[:,0]]);N=np.zeros((n,3))
    for k in range(3):np.add.at(N,f[:,k],c)
    return dict(v=q['v'],f=f,n=norme(N),uv=q['uv'],j=np.where(W>0,i,0),w=W,t=t,vi=np.zeros((n,4)))
