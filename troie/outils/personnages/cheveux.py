# 3. Les cheveux : des mèches en ruban bombé, peignées depuis la raie, qui suivent le crâne puis tombent dans le dos
import sys,json,numpy as np; sys.path.insert(0,'/tmp'); from fig_lire import *
from scipy.spatial import cKDTree
def charger_tete(k):
    t=json.load(open(D+'tetes.json'));b=open(D+'tetes.bin','rb').read();l=lambda e:np.frombuffer(b,T[e[2]],e[1],e[0]);q=t[k]
    r=dict(p=l(q['p']).reshape(-1,3)/32767*3.2,i=[l(e).reshape(-1,3) for e in q['i']],t=l(q['t']).reshape(-1,4),no=l(q['no']).reshape(-1,4),j=l(q['j']).reshape(-1,4),w=l(q['w']).reshape(-1,4),v=l(q['v']).reshape(-1,4) if 'v' in q else np.zeros((q['n'],4),'i1'),o=q['o'],ton=q['ton']);return r
class Crane:
    """rayon du crâne, sans la queue de cheval ni le petit chignon de la tête d'origine"""
    def __init__(s,te,c=(0,1.688,-.030)):
        s.c=np.array(c);p=te['p'];I=te['i'][0];I=I[(te['t'][I][:,:,2]<50000).all(1)];q=p[np.unique(I)]-s.c;r=np.linalg.norm(q,axis=1);s.a=np.array([.0735,.1020,.0965]);e=q/s.a;n=np.linalg.norm(e,axis=1)
        ok=(n<1.22)&(q[:,1]>-.13);s.q=q[ok]/r[ok][:,None];s.r=r[ok];s.t=cKDTree(s.q)
    def rayon(s,d):
        d=d/np.linalg.norm(d,axis=-1,keepdims=True);di,i=s.t.query(d,k=8);r=(s.r[i]*np.exp(-(di/.09)**2)).sum(-1)/np.maximum(np.exp(-(di/.09)**2).sum(-1),1e-9);el=1/np.linalg.norm(d/s.a,axis=-1)
        return np.where(di[...,0]<.25,np.maximum(r,el*.985),el)
def slerp(a,b,t):
    a=a/np.linalg.norm(a);b=b/np.linalg.norm(b);w=np.arccos(np.clip(a@b,-1,1));t=np.asarray(t)[:,None]
    return a*(1-t)+b*t if w<1e-3 else (np.sin((1-t)*w)*a+np.sin(t*w)*b)/np.sin(w)
def bez(d0,d1,d2,t):
    A=slerp(d0,d1,t);B=slerp(d1,d2,t);o=A*(1-t[:,None])+B*t[:,None];return o/np.linalg.norm(o,axis=1,keepdims=True)
def lisse(P,n=2):
    for _ in range(n):P[1:-1]=(P[:-2]+2*P[1:-1]+P[2:])/4
    return P
class Coiffe:
    def __init__(s,graine=1):s.V=[];s.N=[];s.U=[];s.F=[];s.S=[];s.g=np.random.default_rng(graine);s.n=0
    def meche(s,P,dehors,larg,bombe=.35,bout=.25,racine=.55,souple=None,tours=4):
        """P : points de la mèche ; dehors : direction vers l'extérieur en chaque point"""
        n=len(P);T_=np.gradient(P,axis=0);T_/=np.linalg.norm(T_,axis=1,keepdims=True)+1e-9;O=dehors-(dehors*T_).sum(1,keepdims=True)*T_;O/=np.linalg.norm(O,axis=1,keepdims=True)+1e-9;L=np.cross(T_,O)
        u=np.linspace(0,1,n);w=larg*np.minimum(1,racine+(1-racine)*np.minimum(1,u/.15))*(1-(1-bout)*np.clip((u-.62)/.38,0,1)**1.6);col=s.g.integers(0,4);K=tours;b0=s.n
        for k in range(K):
            a=(k/(K-1)-.5)*2;ang=a*.85;off=L*(w*a*.5)[:,None]-O*(w*bombe*(1-np.cos(ang*1.25)))[:,None];s.V.append(P+off);nn=O*np.cos(ang)+L*np.sin(ang);s.N.append(nn);s.U.append(np.c_[np.full(n,(col+.04+.92*(a+1)/2)/4),u]);s.S.append(souple if souple is not None else np.zeros(n))
        for k in range(K-1):
            for i in range(n-1):a=b0+k*n+i;b=a+n;s.F+=[(a,a+1,b),(b,a+1,b+1)]
        s.n+=K*n
    def fin(s):
        v=np.concatenate(s.V);n=np.concatenate(s.N);f=np.array(s.F);c=np.cross(v[f[:,1]]-v[f[:,0]],v[f[:,2]]-v[f[:,0]]);e=(c*n[f].sum(1)).sum(1)<0;f[e]=f[e][:,[0,2,1]];return dict(v=v,n=n,uv=np.concatenate(s.U),f=f,s=np.concatenate(s.S))
def sag(phi):phi=np.radians(phi);return np.array([0,np.sin(phi),np.cos(phi)])
def longue(te,graine=3,boucle=0.,bas=(1.02,1.20),dos=None,devant=3,nb=(44,30),ondes=.006,onde=.098,tours=4,nt=14,front=35):
    """raie au milieu, tempes ramenées vers l'arrière, chevelure lâchée dans le dos"""
    C=Crane(te);H=Coiffe(graine);g=H.g;dos=dos or (lambda x,y:-.155-.02*np.clip((1.40-y)/.15,0,1))
    for c,nb_ in enumerate(nb):
        ep=.005+.008*c
        for m in range(nb_):
            # les mèches font le tour du crâne, d'une tempe à l'autre par l'arrière
            b=(m+.5+g.uniform(-.25,.25))/nb_*2-1;s=1 if b>0 else -1;a=1-abs(b);a=np.clip(a,0,1)
            f0=front+(a**.9)*112;d0=sag(f0)+np.array([s*.014*(1-a*.8),0,0]);k=a
            d1=np.array([s*(.97-.96*k**1.2),.27-.10*k,.56-1.46*k**.8]);d2=np.array([b*.86,-.58+g.normal()*.03,-.45-.45*min(1,k*2)])
            t=np.linspace(0,1,11);d=bez(d0,d1,d2,t);r=C.rayon(d)+ep+.006*np.sin(np.pi*t);P=C.c+d*r[:,None]
            yb=g.uniform(*bas);y0=P[-1,1];y=np.linspace(y0,yb,nt+1)[1:];v=(y0-y)/(y0-yb);x1=b*.118;xx=P[-1,0]+(x1+g.normal()*.010-P[-1,0])*np.minimum(1,v*2);zz=P[-1,2]+(np.array([dos(x1,q) for q in y])-.004-ep*1.1-P[-1,2])*np.clip(v*2.4,0,1)**.8
            P=lisse(np.r_[P,np.c_[xx,y,zz]],2);n=len(P);l=np.r_[0,np.cumsum(np.linalg.norm(np.diff(P,axis=0),axis=1))];O=P-C.c;O[11:]=np.c_[P[11:,0]*1.6,np.zeros(n-11)+.05,np.full(n-11,-.12)];O=lisse(O/np.linalg.norm(O,axis=1,keepdims=True),2)
            TT=np.gradient(P,axis=0);TT/=np.linalg.norm(TT,axis=1,keepdims=True);La=np.cross(TT,O);ph=m*.55+c*2.1+g.uniform(0,.7);A=(ondes+boucle*np.clip((l-.10)/.12,0,1))*np.clip(l/.05,0,1);om=2*np.pi/onde;P=P+La*(A*np.sin(om*l+ph))[:,None]+O*(A*.75*np.cos(om*l+ph)+A*.3)[:,None]
            H.meche(P,O,g.uniform(.024,.032) if c==0 else g.uniform(.018,.027),bombe=.40,bout=.35,souple=np.clip((1.50-P[:,1])/.35,0,1)*np.clip((l-.2)/.3,0,1),tours=tours)
    # quelques boucles devant l'épaule
    for s in (-1,1):
        for m in range(devant):
            d0=sag(front+4+m*6)+np.array([s*.05,0,0]);t=np.linspace(0,1,8);d=bez(d0,np.array([s*.97,.34,.50-.06*m]),np.array([s*.92,-.46,.02-.08*m]),t);r=C.rayon(d)+.016+.004*(m%2);P=C.c+d*r[:,None]
            yb=g.uniform(1.20,1.28);y=np.linspace(P[-1,1],yb,17)[1:];v=(P[-1,1]-y)/(P[-1,1]-yb);x=P[-1,0]+s*(.022+.004*m)*np.sin(np.minimum(1,v*1.4)*np.pi/2);z=P[-1,2]+(.085+.008*m-P[-1,2])*np.clip(v*1.15,0,1)**1.3;P=lisse(np.r_[P,np.c_[x,y,z]],2);n=len(P);l=np.r_[0,np.cumsum(np.linalg.norm(np.diff(P,axis=0),axis=1))];O=P-C.c;O[8:]=np.c_[np.full(n-8,s*.5),np.zeros(n-8),np.full(n-8,.8)];O=lisse(O/np.linalg.norm(O,axis=1,keepdims=True),2);TT=np.gradient(P,axis=0);TT/=np.linalg.norm(TT,axis=1,keepdims=True);La=np.cross(TT,O);A=(.007+boucle)*np.clip((l-.08)/.08,0,1);ph=m*1.7+s;om=2*np.pi/onde;P=P+La*(A*np.sin(om*l+ph))[:,None]+O*(A*.8*np.cos(om*l+ph))[:,None]
            H.meche(P,O,.021,bombe=.42,bout=.3,souple=np.clip((1.52-P[:,1])/.3,0,1))
    return H.fin()
def chignon(te,graine=5,nb=40,hauteur=-.02,boucles=2,front=35):
    """cheveux relevés : tout converge vers un chignon torsadé, deux boucles libres aux tempes"""
    C=Crane(te);H=Coiffe(graine);g=H.g;B=np.array([0,hauteur-.06,-1.]);rb=C.rayon(B[None])[0];cb=C.c+B/np.linalg.norm(B)*(rb+.022)
    for m in range(nb):
        b=(m+.5+g.uniform(-.25,.25))/nb*2-1;s=1 if b>0 else -1;a=1-abs(b);f0=front+(a**.9)*110;d0=sag(f0)+np.array([s*.014*(1-a*.8),0,0]);k=a;d1=np.array([s*(1.0-.90*k**1.2),-.04+.60*k,.50-1.08*k**.8]);e=np.array([s*.10*(1-k),.05*(2*k-1),0]);t=np.linspace(0,1,12);d=bez(d0,d1,B+e,t)
        r=C.rayon(d)+.006+(.004+.009*k)*np.sin(np.pi*t)+.010*t;P=C.c+d*r[:,None];O=d.copy();TT=np.gradient(P,axis=0);TT/=np.linalg.norm(TT,axis=1,keepdims=True);La=np.cross(TT,O);l=np.r_[0,np.cumsum(np.linalg.norm(np.diff(P,axis=0),axis=1))];A=.0045*np.clip(l/.04,0,1);P=P+La*(A*np.sin(l*64+m*.55))[:,None]+O*(A*np.cos(l*64+m*.55))[:,None];H.meche(P,O,g.uniform(.024,.031),bombe=.38,bout=.6)
    for m in range(22): # la nuque remonte vers le chignon
        b=(m+.5)/22*2-1;s=1 if b>0 else -1;d0=np.array([b*1.0,-.62+.62*abs(b)**2,-.72+.90*abs(b)**1.5]);t=np.linspace(0,1,8);d=bez(d0,(d0/np.linalg.norm(d0)+B)*.5+np.array([b*.15,-.05,0]),B+np.array([b*.12,-.08,0]),t);r=C.rayon(d)+.003+.016*t;P=C.c+d*r[:,None];H.meche(P,d,.026,bombe=.3,bout=.7)
    for m in range(9): # la torsade
        t=np.linspace(0,1,15);a0=m*2*np.pi/9;an=a0+t*2.6;R=.046*np.sin(np.pi*(.12+.80*t))+.004;h=.040*(t-.15);P=cb+np.c_[np.cos(an)*R,np.sin(an)*R,-h];O=np.c_[np.cos(an),np.sin(an),-.2-1.4*t];O/=np.linalg.norm(O,axis=1,keepdims=True);H.meche(P,O,.026,bombe=.5,bout=.7)
    for m in range(4):
        t=np.linspace(0,1,7);an=m*1.57+t*2.4;R=.016*np.sin(np.pi*t)+.002;P=cb+np.c_[np.cos(an)*R,np.sin(an)*R,-.030+.004*t];O=np.c_[np.cos(an)*.4,np.sin(an)*.4,np.full(7,-1.)];H.meche(P,O/np.linalg.norm(O[0]),.022,bombe=.4,bout=.7)
    for s in (-1,1):
        for m in range(boucles):
            d=np.array([s*(.86-.06*m),.34,.42-.1*m]);P0=C.c+d/np.linalg.norm(d)*(C.rayon(d[None])[0]+.006);n=14;v=np.linspace(0,1,n);y=P0[1]-v*(.135+.02*m);A=.008*np.clip(v*3,0,1);P=np.c_[P0[0]+s*(.006*v+A*np.cos(v*17+m)),y,P0[2]-.006*v+A*np.sin(v*17+m)];O=np.c_[np.full(n,s),np.zeros(n),np.full(n,.35)];H.meche(P,O/np.linalg.norm(O[0]),.011,bombe=.5,bout=.3,souple=v*.6)
    return H.fin()
def texture(W=512,Ht=512,graine=2):
    """quatre mèches côte à côte : fils clairs et sombres, bords et pointes effilés"""
    g=np.random.default_rng(graine);L=np.zeros((Ht,W));A=np.zeros((Ht,W));y=np.linspace(0,1,Ht);w=W//4
    from scipy.ndimage import gaussian_filter,gaussian_filter1d
    for k in range(4):
        b=gaussian_filter(g.normal(size=(Ht,w*2)),(90,.45))+.9*gaussian_filter(g.normal(size=(Ht,w*2)),(120,2.2))*2.2;b=(b-b.mean())/b.std();u=(np.arange(w)+.5)/w*2-1;L[:,k*w:k*w+w]=b[:,w//2:w//2+w]
        f=gaussian_filter1d(g.normal(size=w*3),.9)[w:2*w];f=(f-f.min())/np.ptp(f);f2=gaussian_filter1d(g.normal(size=w*3),3)[w:2*w];f2=(f2-f2.min())/np.ptp(f2)
        fin=.80+.20*(f*.45+f2*.55)-.10*abs(u)**2;bord=1-np.clip((abs(u)-(.80+.16*f))/.05,0,1);a=np.clip((fin[None]-y[:,None])/.035+.5,0,1)*bord[None]*1.;trou=np.clip((y[:,None]-.55)/.45,0,1)*.9;a*=np.clip((f[None]-trou*.55)/.12+.5,0,1);A[:,k*w:k*w+w]=a
    L=np.clip(.50+.21*L,0,1);L*=(.62+.38*np.clip(y/.10,0,1))[:,None];return L,A
if __name__=='__main__':
    L,A=texture();from PIL import Image
    Image.fromarray((np.dstack([L*.9+.05]*3+[A])*255).astype('u1')).save('cheveux.png')
    te=charger_tete('f15');np.savez('ch_longue.npz',**longue(te));np.savez('ch_boucles.npz',**longue(te,7,boucle=.007,bas=(1.10,1.27),onde=.085,nb=(44,26),nt=20,tours=3));np.savez('ch_chignon.npz',**chignon(te))
    for k in('longue','boucles','chignon'):print(k,np.load(f'ch_{k}.npz')['f'].shape)
