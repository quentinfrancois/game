# joyaux.py : les parures des femmes, refaites pièce par pièce et posées sur leur peau : colliers, boucles d'oreilles, fibules, serpents de bras, bracelets, boucle de ceinture.
# Formes prises aux bijoux grecs : colliers à pendeloques, serpents d'or enroulés au bras, rosettes, nœud d'Héraclès, pendants d'oreilles à disque.
# Chaque point porte sa matière (aTete.w, voir BIJOU dans jeu/figures.js) : or, argent, perle, gemme ; la couleur d'une gemme est dans aTete.y.
import numpy as np
from scipy.spatial import cKDTree
OR,ARG,PERLE,GEMME,PETALE,VERT=.20,.35,.50,.65,.80,.95
TURQ,GRENAT,EMER,SAPH,AMBRE=0.,.25,.5,.75,1.
norme=lambda a:a/(np.linalg.norm(a,axis=-1,keepdims=True)+1e-12)
class Joyau:
    def __init__(s,peau=None,arb=None,nor=None,poids=None):s.V=[];s.N=[];s.F=[];s.M=[];s.G=[];s.W=[];s.n=0;s.p,s.a,s.no,s.po=peau,arb,nor,poids
    def add(s,v,n,f,mat,w,g=0.):
        v=np.asarray(v,float);k=len(v);w=np.asarray(w,float);w=np.tile(w,(k,1)) if w.ndim==1 else w;s.V.append(v);s.N.append(norme(np.asarray(n,float)));s.F.append(np.asarray(f,int)+s.n);s.M.append(np.full(k,mat));s.G.append(np.full(k,g));s.W.append(w);s.n+=k
    def boule(s,c,r,mat,w,g=0.,n=8,m=4,axes=None):
        """une perle ; axes : trois vecteurs, pour une forme allongée"""
        if r<.0014:n,m=5,2
        elif r<.0024:n,m=min(n,6),3
        A=np.eye(3) if axes is None else np.asarray(axes,float);P=[[0,1,0]];
        for i in range(1,m):
            t=np.pi*i/m;P+=[[np.sin(t)*np.cos(a),np.cos(t),np.sin(t)*np.sin(a)] for a in(np.arange(n)+.5*(i%2))*2*np.pi/n]
        P.append([0,-1,0]);P=np.array(P);F=[(0,1+(k+1)%n,1+k) for k in range(n)]
        for i in range(m-2):
            a=1+i*n;b=a+n
            for k in range(n):q=(k+1)%n;F+=[(a+k,a+q,b+k),(a+q,b+q,b+k)]
        z=1+(m-1)*n;a=z-n;F+=[(a+k,a+(k+1)%n,z) for k in range(n)];v=(P@A)*r+c;nn=norme(P@np.linalg.inv(A).T);F=np.array(F);cr=np.cross(v[F[:,1]]-v[F[:,0]],v[F[:,2]]-v[F[:,0]]);e=(cr*nn[F].sum(1)).sum(1)<0;F[e]=F[e][:,::-1];s.add(v,nn,F,mat,w,g)
    def tube(s,P,r,mat,w,g=0.,K=6,ferme=False,O=None,plat=1.):
        P=np.asarray(P,float);n=len(P);T=norme(np.roll(P,-1,0)-np.roll(P,1,0)) if ferme else norme(np.gradient(P,axis=0));O=(P-P.mean(0)) if O is None else np.broadcast_to(np.asarray(O,float),P.shape);O=norme(O-(O*T).sum(1,keepdims=True)*T);L=np.cross(T,O);r=np.broadcast_to(r,(n,));V=[];N=[]
        for k in range(K):a=2*np.pi*k/K;V.append(P+O*(np.cos(a)*r*plat)[:,None]+L*(np.sin(a)*r)[:,None]);N.append(O*np.cos(a)+L*np.sin(a))
        V=np.concatenate(V);N=np.concatenate(N);i=np.arange(n if ferme else n-1);j=(i+1)%n;F=np.concatenate([np.r_[np.c_[k*n+i,k*n+j,(k+1)%K*n+i],np.c_[k*n+j,(k+1)%K*n+j,(k+1)%K*n+i]] for k in range(K)]);cr=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]);e=(cr*N[F].sum(1)).sum(1)<0;F[e]=F[e][:,::-1];w=np.asarray(w,float);s.add(V,N,F,mat,np.tile(w,(K,1)) if w.ndim==2 else w,g)
    def feuille(s,c,d,o,L,l,mat,w,g=0.,pli=.22,cambre=.15):
        """une feuille de métal martelé, avec sa nervure"""
        d=norme(np.asarray(d,float));o=np.asarray(o,float);o=norme(o-(o@d)*d);t=np.cross(d,o);P=[];N=[];prof=((0,.10),(.22,.72),(.48,1.),(.75,.66),(1.,.02))
        if L<.009: # une petite feuille tient en cinq points
            v=np.array([c,c+d*L*.45-t*l*.5+o*l*pli*.5,c+d*L*.5,c+d*L*.45+t*l*.5+o*l*pli*.5,c+d*L+o*L*cambre]);F=np.array([(0,1,2),(0,2,3),(1,4,2),(2,4,3)]);cr=np.cross(v[F[:,1]]-v[F[:,0]],v[F[:,2]]-v[F[:,0]]);e=(cr@o)<0;F[e]=F[e][:,::-1];return s.add(v,[o,o+t*.55,o,o-t*.55,o+d*.3],F,mat,w,g)
        if L<.016:prof=((0,.10),(.42,1.),(1.,.02))
        for a,b in prof:
            for e in(-1,0,1):P.append(c+d*L*a+t*l*.5*b*e+o*(abs(e)*l*pli*b+L*cambre*a*a));N.append(o-t*e*pli*1.6-d*cambre*a)
        F=[]
        for i in range(len(prof)-1):
            for e in(0,1):a=i*3+e;F+=[(a,a+1,a+3),(a+1,a+4,a+3)]
        v=np.array(P);F=np.array(F);cr=np.cross(v[F[:,1]]-v[F[:,0]],v[F[:,2]]-v[F[:,0]]);e=(cr@o)<0;F[e]=F[e][:,::-1];s.add(v,N,F,mat,w,g)
    def petale(s,c,d,o,L,l,w,g=0.,creux=.35):
        """un pétale charnu, creusé en cuillère, au bord qui se retourne"""
        d=norme(np.asarray(d,float));o=np.asarray(o,float);o=norme(o-(o@d)*d);t=np.cross(d,o);P=[];N=[]
        for a,b in((.0,.16),(.35,.78),(.72,1.),(1.,.50)):
            for e in(-1,0,1):x=abs(e);h=creux*(1.2*a*a-.9*max(0,a-.75)*2)+.22*x*b;P.append(c+d*L*a*(1-.07*x*(a>.9))+t*l*.5*b*e+o*L*h*.5);N.append(o-t*e*.45-d*(creux*1.2*a-(1.1 if a>.9 else 0)))
        F=[]
        for i in range(3):
            for e in(0,1):a=i*3+e;F+=[(a,a+1,a+3),(a+1,a+4,a+3)]
        v=np.array(P);F=np.array(F);cr=np.cross(v[F[:,1]]-v[F[:,0]],v[F[:,2]]-v[F[:,0]]);e=(cr@o)<0;F[e]=F[e][:,::-1];s.add(v,N,F,PETALE,w,g)
    def fleur(s,c,o,r,w,gr,teinte=0.,rangs=3,n=6,feuilles=3):
        """une fleur pleine : des rangs de pétales de plus en plus serrés, quelques feuilles dessous"""
        o=norme(np.asarray(o,float));a=norme(np.cross(o,[.1,1,0]));b=np.cross(a,o)
        for k in range(feuilles):t=gr.uniform(0,6.28);e=a*np.cos(t)+b*np.sin(t);s.feuille(c-o*.0015,e+o*.10,o,r*1.45,r*.62,VERT,w,gr.uniform(0,1),pli=.18,cambre=.1)
        for k in range(rangs):
            m=n-k
            for q in range(m):t=(q+.5*k)*2*np.pi/m+gr.uniform(-.14,.14);e=a*np.cos(t)+b*np.sin(t);s.petale(c+o*r*.05*k,e+o*(.14+.60*k),o-e*.15,r*(1-.20*k)*gr.uniform(.92,1.08),r*(1.02-.12*k),w,np.clip(teinte+gr.uniform(-.05,.05)+.06*k,0,1),creux=.25+.25*k)
        s.boule(c+o*r*.30,r*.15,OR,w,n=7,m=4)
    def goutte(s,c,L,r,mat,w,g=0.,n=8,bas=(0,-1,0),pts=None):
        """une pendeloque en amphore ou en larme, suspendue sous c"""
        n=min(n,6) if L<.010 else n;prof=pts or(((0,.05),(.28,.40),(.72,1.),(1.,.05)) if L<.010 else((0,.05),(.14,.32),(.34,.46),(.70,1.),(.90,.66),(1.,.05)));bas=norme(np.array(bas,float));x=norme(np.cross(bas,[0,0,1.]));y=np.cross(bas,x);V=[];N=[]
        for i,(a,b) in enumerate(prof):
            da,db=(prof[min(i+1,len(prof)-1)][k]-prof[max(i-1,0)][k] for k in(0,1))
            for t in np.arange(n)*2*np.pi/n:e=x*np.cos(t)+y*np.sin(t);V.append(c+bas*L*a+e*r*b);N.append(e*da*L-bas*db*r)
        F=[]
        for i in range(len(prof)-1):
            for k in range(n):q=(k+1)%n;a,b=i*n,i*n+n;F+=[(a+k,a+q,b+k),(a+q,b+q,b+k)]
        v=np.array(V);N=np.array(N);F=np.array(F);cr=np.cross(v[F[:,1]]-v[F[:,0]],v[F[:,2]]-v[F[:,0]]);e=(cr*N[F].sum(1)).sum(1)<0;F[e]=F[e][:,::-1];s.add(v,N,F,mat,w,g)
    def rosette(s,c,o,r,mat,w,g=0.,n=8,coeur=(PERLE,0.),haut=None):
        """un disque à pétales, bordé de grains, avec une pierre au milieu"""
        o=norme(np.asarray(o,float));a=norme(np.cross(o,[0,1,0] if haut is None else haut));b=np.cross(a,o)
        for k in range(n):
            for rg,(d0,L,l,dec) in enumerate(((.30,.72,.62,0),(.16,.50,.44,.5))[:2 if r>.006 else 1]):t=(k+dec)*2*np.pi/n;e=a*np.cos(t)+b*np.sin(t);s.feuille(c+e*r*d0+o*r*(.04+.10*rg),e+o*.12,o,r*L,r*l,mat,w,g,pli=.18,cambre=.10)
        for k in range(2*n if r>.006 else 0):t=k*np.pi/n;s.boule(c+(a*np.cos(t)+b*np.sin(t))*r*1.0+o*r*.05,r*.095,mat,w,g,n=5,m=3)
        s.boule(c+o*r*.20,r*.34,coeur[0],w,coeur[1],n=9,m=5)
    # ------- poser sur la peau
    def peau(s,X,off=0.,k=6):
        X=np.atleast_2d(X);d,i=s.a.query(X,k=k);w=1/(d+1.5e-3)**2;w/=w.sum(1,keepdims=True);p=(s.p[i]*w[...,None]).sum(1);n=norme((s.no[i]*w[...,None]).sum(1));h=((X-p)*n).sum(1,keepdims=True);return X-n*h+n*off,n,norme_p(s.po[i[:,0]])
    def rang(s,cles,pas,off,tours=3):
        """un fil posé sur la peau, qui passe par des points de passage ; rend des points espacés de « pas »"""
        from scipy.interpolate import PchipInterpolator as Pc
        K=np.asarray(cles,float);l=np.r_[0,np.cumsum(np.linalg.norm(np.diff(K,axis=0),axis=1))];X=Pc(l,K)(np.linspace(0,l[-1],160))
        for _ in range(tours):
            X,_,_=s.peau(X,off)
            for _ in range(6):X[1:-1]=(X[:-2]+2*X[1:-1]+X[2:])/4
        X,_,_=s.peau(X,off);l=np.r_[0,np.cumsum(np.linalg.norm(np.diff(X,axis=0),axis=1))];n=max(3,int(round(l[-1]/pas)));n+=1-n%2;u=(np.arange(n)+.5)/n*l[-1];X=np.stack([np.interp(u,l,X[:,q]) for q in range(3)],-1);_,N,W=s.peau(X,off);return X,N,W
    def fin(s):return dict(v=np.concatenate(s.V),n=np.concatenate(s.N),f=np.concatenate(s.F),m=np.concatenate(s.M),g=np.concatenate(s.G),w=np.concatenate(s.W))
def norme_p(w):return w/np.maximum(w.sum(-1,keepdims=True),1e-9)
def cou(bas,large=.060,haut=1.498,nuque=1.520,f=1.):
    """la ligne d'un collier : de la nuque au creux de la gorge, plus ou moins bas"""
    d=[(-.0,nuque,-.090),(.040,nuque-.004,-.078),(large*.98,haut+.006,-.040),(large*1.02,haut-.010,-.008),(large*.80,bas+(haut-bas)*.50,.030),(large*.42,bas+(haut-bas)*.14,.052),(0,bas,.060)];g=[(-x,y,z) for x,y,z in d[::-1]][1:];return np.array(d+g)[:-0 or None]
def collier_perles(j,bas,r,met,g,pend=None,ecart=.0009,pas=None):
    X,N,W=j.rang(cou(bas),pas or 2*r+2*ecart,r*.80);n=len(X);m=n//2
    for i in range(n):
        u=abs(i-m)/m;q=r*(1-.28*u)*g.uniform(.90,1.10);T=norme(X[min(i+1,n-1)]-X[max(i-1,0)]);B=np.cross(T,N[i]);j.boule(X[i],q,PERLE,W[i],0,n=9,m=5,axes=[T*.94,N[i]*g.uniform(.92,1.04),B*g.uniform(.94,1.08)])
        if i<n-1:c=(X[i]+X[i+1])/2;j.boule(c,r*.30,met,(W[i]+W[i+1])/2,n=5,m=3)
    return X,N,W
def pendeloques(j,X,N,W,idx,L,r,mats,met,chaine=.004):
    """des larmes suspendues au collier : mats = [(matière, couleur)] du bord au milieu"""
    K=max(len(idx)//2,1)
    for q,i in enumerate(idx):
        u=abs(q-len(idx)//2)/K;m,c=mats[min(int((1-u)*len(mats)),len(mats)-1)];k=1-.38*u;p=X[i]-np.array([0,.0015,0])+N[i]*.0012;b=norme(np.array([0,-1.,0])-N[i]*(np.array([0,-1.,0])@N[i]));e=p+b*chaine;_,n2,_=j.peau(e+b*L*k*.5);b2=norme(np.array([0,-1.,0])-n2[0]*(np.array([0,-1.,0])@n2[0]));t=np.linspace(0,1,4)[:,None];j.tube(p+(e-p)*t,.00055,met,W[i],K=4,O=N[i]);j.boule(e,r*.30*k+.0004,met,W[i],n=6,m=3);j.goutte(e+n2[0]*(r*.45*k),L*k,r*k,m,W[i],c,n=8,bas=b2)
def collier_lanieres(j,bas,met,mats,g,rangs=2,L=.0135,r=.0033,pas=.0088):
    """la bandelette tressée à pendeloques : deux torons, un rang de grains, puis une frange de petites amphores"""
    for e in range(rangs):
        X,N,W=j.rang(cou(bas+.0052*e),.0058,.0012);j.tube(X,.00125,met,W,K=4,O=N)
        for i in range(0,len(X),1):j.boule(X[i]+N[i]*.0006+np.array([0,.0026,0]),.00115,met,W[i],n=5,m=3)
    X,N,W=j.rang(cou(bas),pas,.0012);n=len(X);m=n//2;k=[i for i in range(n) if abs(i-m)<=int(.33*n)];pendeloques(j,X,N,W,k,L,r,mats,met,.0025)
    for i in k:j.boule(X[i]+N[i]*.0014,.0021,met,W[i],n=6,m=3)
def chaine(j,bas,met,pend=None,r=.00075,pas=.0026):
    X,N,W=j.rang(cou(bas,large=.060),pas,.0008);n=len(X)
    for i in range(n):T=norme(X[min(i+1,n-1)]-X[max(i-1,0)]);B=np.cross(T,N[i]);j.boule(X[i],r,met,W[i],n=5,m=3,axes=[T*1.75,N[i]*.8,B] if i%2 else [T*1.75,N[i],B*.7])
    return X,N,W
def oreilles(j,lobe,met,tete,genre,c1=(PERLE,0.),c2=(PERLE,0.)):
    for s in(1,-1):
        c=lobe*[s,1,1];o=norme(np.array([s*.92,0,.45]));y=np.array([0,1.,0]);j.rosette(c+o*.0015,o,.0052,met,tete,n=7,coeur=c1);b=c-y*.0062+o*.0012
        if genre=='perles': # un disque, une perle, une chaîne, une larme
            j.boule(b-y*.0030,.0036,PERLE,tete,n=9,m=5);j.boule(b-y*.0072,.0012,met,tete,n=5,m=3);j.boule(b-y*.0096,.0017,c2[0],tete,c2[1],n=7,m=4);j.boule(b-y*.0120,.0010,met,tete,n=5,m=3);j.goutte(b-y*.0128,.0125,.0040,PERLE,tete,n=9)
        elif genre=='pendants': # trois chaînettes qui finissent en petites amphores
            la=norme(np.cross(o,y))
            for q,(dx,L) in enumerate(((-.0042,.010),(0,.0150),(.0042,.010))):
                p=b+la*dx*.6;e=b+la*dx-y*L
                for t in np.linspace(.1,1,7 if q==1 else 5):j.boule(p+(e-p)*t,.00085,met,tete,n=5,m=3)
                j.goutte(e,.0092 if q==1 else .0074,.0026 if q==1 else .0020,c2[0] if q==1 else met,tete,c2[1],n=7)
        else: # un croissant plein, comme une barque
            t=np.linspace(-1.9,1.9,17);P=b-y*.0062+(np.cross(o,y)*np.sin(t)[:,None]*.0068-y*np.cos(t)[:,None]*.0068);j.tube(P,.0006+.0021*np.cos(t/1.9*np.pi/2),met,tete,K=7,O=o)
            for k in(-1,0,1):j.goutte(b-y*(.0128-.0012*abs(k))+np.cross(o,y)*k*.0042,.0062,.0016,c2[0] if k==0 else met,tete,c2[1],n=6)
def tour(j,v,x0,la=.014,c=None):
    """rayon du bras tout autour, à l'abscisse x0"""
    q=v[(abs(v[:,0]-x0)<la)&(v[:,1]>1.2)];c=np.array([(q[:,1].max()+q[:,1].min())/2,(q[:,2].max()+q[:,2].min())/2]);a=np.arctan2(q[:,1]-c[0],q[:,2]-c[1]);r=np.hypot(q[:,1]-c[0],q[:,2]-c[1])
    def R(t):t=np.atleast_1d(t);d=abs((a[None]-t[:,None]+np.pi)%(2*np.pi)-np.pi);return np.array([np.percentile(r[k],85) if k.any() else r.mean() for k in d<.45])
    return c,R
def serpent(j,v,w,x0,met,yeux,long=.060,tours=2.7,r=.0030):
    """un serpent enroulé trois fois autour du bras, la tête vers l'épaule"""
    for s in(1,-1):
        n=64;t=np.linspace(0,1,n);x=s*(x0+(t-.5)*long+.0035*np.sin(t*28));c,R=tour(j,v*[s,1,1],x0,.030);a=t*2*np.pi*tours+.6;cx=np.array([tour(j,v*[s,1,1],x0+(u-.5)*long,.010)[0] for u in np.linspace(0,1,7)]);cy=np.interp(t,np.linspace(0,1,7),cx[:,0]);cz=np.interp(t,np.linspace(0,1,7),cx[:,1]);rr=R(a);rr=np.convolve(np.r_[[rr[0]]*4,rr,[rr[-1]]*4],np.ones(9)/9,'valid')+r*.55;O=np.c_[0*t,np.sin(a),np.cos(a)];P=np.c_[x,cy+np.sin(a)*rr,cz+np.cos(a)*rr];ep=r*np.clip(.18+1.5*(1-t),.18,1)*np.clip(.55+t*7,0,1);ep=ep[::1];i0=0;P,O,_=j.peau(P,r*.62);P[1:-1]=(P[:-2]+2*P[1:-1]+P[2:])/4;_,_,W=j.peau(P[n//2][None]);W=W[0];j.tube(P,ep,met,W,K=6,O=O,plat=.75)
        T=norme(P[0]-P[2]);h=P[0]+T*r*.9+O[0]*r*.35;B=np.cross(T,O[0]);j.boule(h,r*1.30,met,W,n=9,m=5,axes=[T*1.45,O[0]*.66,B*1.05])
        for e in(-1,1):j.boule(h+O[0]*r*.62+B*e*r*.72+T*r*.35,r*.28,GEMME,W,yeux,n=6,m=3)
        for k in range(5,n-9,3):j.boule(P[k]+O[k]*ep[k]*.72,ep[k]*.30,met,W,n=5,m=3) # les écailles, un rang de grains
def manchette(j,v,x0,met,g,pierres,la=.018,perles=False):
    """un bracelet d'orfèvre : deux torsades, un rang de grains ou de perles, des pierres serties"""
    for s in(1,-1):
        vs=v*[s,1,1];n=28;a=np.arange(n)*2*np.pi/n;_,_,W=j.peau(np.array([[s*x0,tour(j,vs,x0)[0][0],tour(j,vs,x0)[0][1]]]));W=W[0]
        for q,dx in enumerate((-la/2,la/2)):
            c,R=tour(j,vs,x0+dx,.010);rr=R(a)+.0016;P=np.c_[np.full(n,s*(x0+dx)),c[0]+np.sin(a)*rr,c[1]+np.cos(a)*rr];O=np.c_[0*a,np.sin(a),np.cos(a)];j.tube(P,.0017,met,W,K=5,ferme=True,O=O);b=np.arange(2*n)*np.pi/n
            for k in range(0,2*n,2):j.boule([s*(x0+dx*.72),c[0]+np.sin(b[k])*(R(b[k])[0]+.0012),c[1]+np.cos(b[k])*(R(b[k])[0]+.0012)],.00100,met,W,n=5,m=3)
        c,R=tour(j,vs,x0,.012);m=18
        for k in range(m):
            t=k*2*np.pi/m;o=np.array([0,np.sin(t),np.cos(t)]);p=np.array([s*x0,c[0],c[1]])+o*(R(t)[0]+.0012)
            if perles:j.boule(p+o*.0010,.0030,PERLE,W,n=8,m=4)
            elif k%3==0:j.boule(p+o*.0008,.0034,GEMME,W,pierres[(k//3)%len(pierres)],n=9,m=5,axes=[[1,0,0],o*.62,np.cross(o,[1,0,0])]);j.tube([p+np.array([1,0,0])*.0038*np.cos(q)+np.cross(o,[1,0,0])*.0038*np.sin(q) for q in np.arange(12)*np.pi/6],.00060,met,W,K=4,ferme=True,O=o)
            else:
                for e in(-1,1):j.feuille(p+np.array([1,0,0])*.0,np.array([e*1.,0,0]),o,.0062,.0042,met,W,pli=.2,cambre=.05)
def agrafe(j,c,o,w,met,coeur,r=.0115):j.rosette(c,o,r,met,w,n=9,coeur=coeur)
def boucle_ceinture(j,c,o,w,met,pierre,chute=True,r=.0125):
    """le nœud d'Héraclès : deux anses qui se croisent autour d'une pierre, et trois chaînettes"""
    o=norme(o);y=np.array([0,1.,0]);la=norme(np.cross(y,o));t=np.linspace(-1,1,25)
    for s in(-1,1):
        x=s*(1.75-2.7*np.clip(1-abs(t)**2.4,0,1)*.92);P=c+la*(x*r)[:,None]+y*(np.sign(t)*np.minimum(abs(t)*1.15,.62)*r)[:,None]+o*((.30+.30*np.cos(t*np.pi*1.5)*s)*r*.6)[:,None]
        for e in(-.0013,.0013):j.tube(P+y*e*np.sign(t+1e-6)[:,None],.0017,met,w,K=6,O=o)
    j.boule(c+o*r*.42,r*.50,GEMME,w,pierre,n=11,m=6,axes=[la,o*.60,y*1.0]);j.tube([c+o*r*.36+(la*np.cos(a)+y*np.sin(a))*r*.56 for a in np.arange(18)*np.pi/9],.0009,met,w,K=5,ferme=True,O=o)
    if chute:
        for k in(-1,0,1):
            p=c+la*k*r*.85-y*r*.55+o*r*.25;L=.030+.014*(k==0)
            for u in np.linspace(0,1,13 if k==0 else 9):j.boule(p-y*L*u,.0011,met,w,n=5,m=3)
            j.goutte(p-y*L,.0120,.0034,PERLE if k else GEMME,w,pierre,n=8)
def jambe(v,y,s,la=.028):
    q=v[(abs(v[:,1]-y)<la)&(v[:,0]*s>.0)&(abs(v[:,0])<.25)];c=np.array([(q[:,0].max()+q[:,0].min())/2,(q[:,2].max()+q[:,2].min())/2]);a=np.arctan2(q[:,0]-c[0],q[:,2]-c[1]);r=np.hypot(q[:,0]-c[0],q[:,2]-c[1])
    def R(t):t=np.atleast_1d(t);d=abs((a[None]-t[:,None]+np.pi)%(2*np.pi)-np.pi);return np.array([np.percentile(r[k],85) if k.any() else r.mean() for k in d<.45])
    return c,R
def lacets(j,v,met,haut=.395,tours=3.5,r=.0021):
    """des sandales dont les liens d'or se croisent jusque sous le genou"""
    for s in(1,-1):
        ys=np.linspace(.085,haut,12);J_=[jambe(v,y,s) for y in ys]
        for e in(1,-1):
            n=64;t=np.linspace(0,1,n);y=.085+(haut-.085)*t;a=e*(np.pi*tours*t)+(0 if e>0 else 0);P=[]
            for k in range(n):
                u=t[k]*11;i=min(int(u),10);w=u-i;c=J_[i][0]*(1-w)+J_[i+1][0]*w;R=J_[i][1](a[k])[0]*(1-w)+J_[i+1][1](a[k])[0]*w;P.append([c[0]+np.sin(a[k])*(R+.0012),y[k],c[1]+np.cos(a[k])*(R+.0012)])
            P=np.array(P);P,_,_=j.peau(P,.0010);P[1:-1]=(P[:-2]+2*P[1:-1]+P[2:])/4;P,N,W=j.peau(P,.0010);j.tube(P,r,met,W,K=4,O=N,plat=.55)
        c,R=J_[-1];a=np.arange(26)*np.pi/13;P=np.c_[c[0]+np.sin(a)*(R(a)+.0015),np.full(26,haut),c[1]+np.cos(a)*(R(a)+.0015)];P,N,W=j.peau(P,.0014);j.tube(P,r*1.25,met,W,K=5,ferme=True,O=N);f=P[0]+N[0]*.002;j.boule(f,.0052,GEMME,W[0],STYLE_PI[0],n=9,m=5);j.goutte(f-[0,.005,0],.012,.0030,met,W[0])
def chevilliere(j,v,met,pi,s=1,y=.105):
    c,R=jambe(v,y,s);a=np.arange(26)*np.pi/13;P=np.c_[c[0]+np.sin(a)*(R(a)+.0018),y-.006*np.cos(a),c[1]+np.cos(a)*(R(a)+.0018)];P,N,W=j.peau(P,.0014);j.tube(P,.0017,met,W,K=5,ferme=True,O=N)
    for k in range(0,26,2):j.goutte(P[k]-[0,.0015,0]+N[k]*.0008,.0075,.0019,GEMME if k==0 else met,W[k],pi)
STYLE_PI=[0.]
STYLE=dict(
 thetis=dict(met=ARG,ore='perles',o2=(GEMME,TURQ),cou='perles',pi=TURQ,bras='serpent',poignet='perles'),
 idaia=dict(met=OR,ore='pendants',o2=(GEMME,EMER),cou='lanieres',pi=EMER,bras='serpent',poignet='or'),
 naiade=dict(met=ARG,ore='perles',o2=(GEMME,SAPH),cou='chaine',pi=SAPH,bras='manchette',poignet='perles'),
 dryade=dict(met=OR,ore='barque',o2=(GEMME,AMBRE),cou='chaine',pi=EMER,bras='serpent',poignet='or'),
 oreade=dict(met=OR,ore='pendants',o2=(GEMME,GRENAT),cou='lanieres',pi=GRENAT,bras='manchette',poignet='or'),
 charite=dict(met=OR,ore='perles',o2=(GEMME,GRENAT),cou='perles',pi=GRENAT,bras='serpent',poignet='perles'),
 baigneuse=dict(met=OR,ore='barque',o2=(GEMME,TURQ),cou='chaine',pi=TURQ,bras='serpent',poignet=''),
 ondine=dict(met=ARG,ore='perles',o2=(GEMME,EMER),cou='perles',pi=EMER,bras='manchette',poignet='perles'),
 galatee=dict(met=ARG,ore='perles',o2=(PERLE,0.),cou='chaine',pi=SAPH,bras='manchette',poignet='perles',eau=1),glauce=dict(met=OR,ore='pendants',o2=(GEMME,GRENAT),cou='lanieres',pi=GRENAT,bras='serpent',poignet='or',eau=1),cymodoce=dict(met=OR,ore='perles',o2=(PERLE,0.),cou='perles',pi=AMBRE,bras='serpent',poignet='perles',eau=1),
 doris=dict(met=ARG,ore='perles',o2=(GEMME,TURQ),cou='perles',pi=TURQ,bras='manchette',poignet='perles',eau=1),thalie=dict(met=OR,ore='barque',o2=(GEMME,EMER),cou='chaine',pi=EMER,bras='manchette',poignet='perles',eau=1))
def parer(nom,v,no,idx,poids,lobe,fib=None,ceint=None,graine=5):
    """v, no : la peau ; idx : ses points ; poids : ceux du corps ; fib : [(place, dehors, poids)] ; ceint : (place, dehors, poids) → une pièce"""
    S=STYLE[nom];g=np.random.default_rng(graine);p=v[idx];j=Joyau(p,cKDTree(p),no[idx],poids[idx]);met,pi=S['met'],S['pi'];T=np.zeros(poids.shape[1]);T[5]=1
    if S['cou']=='perles':X,N,W=collier_perles(j,1.428,.0040,met,g);m=len(X)//2;pendeloques(j,X,N,W,[m-6,m-4,m-2,m,m+2,m+4,m+6],.0150,.0042,[(PERLE,0),(PERLE,0),(GEMME,pi)],met)
    elif S['cou']=='lanieres':collier_lanieres(j,1.432,met,[(met,0),(met,0),(GEMME,pi)],g)
    else:
        X,N,W=chaine(j,1.420,met);m=len(X)//2;pendeloques(j,X,N,W,[m-8,m-4,m,m+4,m+8],.0155,.0042,[(met,0),(met,0),(GEMME,pi)],met,.0035);X,N,W=chaine(j,1.446,met)
        for i in range(3,len(X)-3,7):j.boule(X[i]+N[i]*.0006,.0019,PERLE if met==ARG else met,W[i],n=7,m=4)
    oreilles(j,lobe,met,T,S['ore'],(GEMME,pi),S['o2'])
    if S['bras']=='serpent':serpent(j,p,poids,.262,met,GRENAT if met==OR else pi)
    else:manchette(j,p,.262,met,g,[pi,AMBRE if met==OR else TURQ],.020)
    if S['poignet']:manchette(j,p,.600,met,g,[pi],.013,perles=S['poignet']=='perles')
    STYLE_PI[0]=pi
    if nom in('dryade','oreade'):lacets(j,p,met)
    elif not S.get('eau'):chevilliere(j,p,met,pi)
    for c,o,w in fib or []:agrafe(j,c,o,w,met,(GEMME,pi) if met==OR else (PERLE,0.))
    if ceint:boucle_ceinture(j,*ceint,met,pi)
    return j.fin()
