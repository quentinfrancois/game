# des mains d'homme pour les colosses : corps MakeHuman (CC0), doigts refermés un à un jusqu'au contact (hampe, bord du bouclier)
import bpy,sys,json,numpy as np
sys.path.insert(0,'/tmp/st')
from mathutils.bvhtree import BVHTree
from mathutils import Vector
S='/tmp/mh/src/'
u=lambda v:np.asarray(v,float)/np.linalg.norm(v)
def axe(a,t):
    a=u(a);K=np.array([[0,-a[2],a[1]],[a[2],0,-a[0]],[-a[1],a[0],0]]);return np.eye(3)+np.sin(t)*K+(1-np.cos(t))*K@K
_B=None
def base():
    global _B
    if _B: return _B
    V=[];F=[];G={};g=''
    for l in open(S+'base.obj'):
        if l.startswith('v '):V.append([float(x) for x in l.split()[1:4]])
        elif l.startswith('g '):g=l.split()[1]
        elif l.startswith('f '):
            q=[int(x.split('/')[0])-1 for x in l.split()[1:]]
            if g=='body':F.append(q)
            elif g.startswith('joint'):G.setdefault(g,set()).update(q)
    V=np.array(V)
    def cible(n,k):
        for l in open(S+n+'.target'):
            if l[0]=='#' or not l.strip():continue
            a=l.split();V[int(a[0])]+=np.array([float(x) for x in a[1:4]])*k
    cible('caucasian-male-young',1.);cible('universal-male-young-maxmuscle-averageweight',.9)
    for c in 'lr':
        for n,k in {'lowerarm-muscle':.6,'hand-fingers-diameter':.9}.items():cible(f'{c}-{n}-incr',k)
    R=json.load(open(S+'rig.json'));R=R.get('bones',R);W=json.load(open(S+'weights.json'))['weights']
    def pos(e):
        if e['strategy']=='CUBE':return V[sorted(G[e['cube_name']])].mean(0)
        if e['strategy']=='MEAN':return V[e['vertex_indices']].mean(0)
        return V[e['vertex_index']]
    P={b:pos(R[b]['head']) for b in R if b!='Root'};Q={b:pos(R[b]['tail']) for b in R if b!='Root'};_B=(V,np.array(F),P,Q,W);return _B
DOIGTS='index middle ring pinky'.split()
class Main:
    """une main dans son repère : x vers les doigts, y dos de la main, z vers le pouce ; origine au poignet"""
    def __init__(s,c,ech):
        V,F,P,Q,W=base();x=u(P['middle_01_'+c]-P['hand_'+c]);r=P['index_01_'+c]-P['pinky_01_'+c];z=u(r-x*(r@x));y=np.cross(z,x)*(1 if c=='l' else 1)
        # main gauche paume en bas, doigts vers x, pouce vers z : y = z^x monte ; main droite : miroir, on garde un repère direct et le dos est donné par ds
        s.c=c;s.ds=1. if c=='l' else -1.;s.R=np.stack([x,y,z]);s.k=ech*.1;loc=lambda p:(np.asarray(p)-P['hand_'+c])@s.R.T*s.k
        s.V=loc(V);s.J={f'{f}{i}':loc(P[f'{f}_0{i}_{c}']) for f in DOIGTS+['thumb'] for i in(1,2,3)};s.J.update({f+'4':loc(Q[f'{f}_03_{c}']) for f in DOIGTS+['thumb']})
        s.coude=loc(P['lowerarm_'+c]);N=['lowerarm','hand']+[f'{f}{i}' for f in DOIGTS+['thumb'] for i in(1,2,3)];s.N=N;s.W=np.zeros((len(V),len(N)))
        for j,n in enumerate(N):
            b=(n if n in('lowerarm','hand') else n[:-1]+'_0'+n[-1])+'_'+c
            for i,w in W.get(b,[]):s.W[i,j]+=w
        t=np.zeros(len(V))
        for b,w in W.items():
            for i,x_ in w:t[i]+=x_
        s.W/=np.maximum(t,1e-9)[:,None];s.T={n:(np.eye(3),np.zeros(3)) for n in N}
        d=s.V@u(s.coude);L=np.linalg.norm(s.coude);ok=(s.W.sum(1)>.98)&(d<.45*L);f=F[ok[F].all(1)];us=np.unique(f);re=np.full(len(V),-1);re[us]=np.arange(len(us));s.F=re[f];s.V=s.V[us];s.W=s.W[us]
        # épaisseur de chaque phalange, mesurée sur la peau
        s.E={}
        for f in DOIGTS+['thumb']:
            for i in(1,2,3):
                a,b=s.J[f+str(i)],s.J[f+str(i+1)];m=s.W[:,N.index(f+str(i))]>.6;q=s.V[m]-a;t=q@u(b-a);s.E[f+str(i)]=np.median(np.linalg.norm(q-t[:,None]*u(b-a),axis=1))*.93
    def plier(s,n,R):
        """ajoute une rotation R (repère de la main) à l'articulation n et à celles qui suivent"""
        f,i=n[:-1],int(n[-1]);o=s.pt(n)
        for k in range(i,4):
            A,t=s.T[f+str(k)];s.T[f+str(k)]=(R@A,R@(t-o)+o)
    def pt(s,n):
        f,i=n[:-1],int(n[-1]);A,t=s.T[f+str(min(i,3))];return A@s.J[n]+t
    def fermer(s,f,bvh,maxi,jeu=0.,ecart=None,pas=np.radians(1.5)):
        """referme le doigt f autour de ce que bvh décrit (repère de la main), phalange après phalange"""
        from math import degrees
        tr=[]
        for i in(1,2,3):
            a,b=s.pt(f'{f}{i}'),s.pt(f'{f}{i+1}');d=u(b-a);z=np.array([0,0,1.]);lat=u(z-d*(z@d)) if f!='thumb' else s.axe_pouce;t=0
            def touche():
                for k in range(i,4):
                    a,b=s.pt(f'{f}{k}'),s.pt(f'{f}{k+1}')
                    for w in(.25,.5,.75,1.) if k==i else (.5,1.):
                        p=a+(b-a)*w;h=bvh.find_nearest(Vector(p),.05)
                        if h[0] is not None and h[3]<s.E[f'{f}{k}']+jeu:return k
                return 0
            while t<maxi[i-1]:
                k=touche()
                if k==i:break
                if k and i<3 and t>maxi[i-1]*.35:break
                s.plier(f'{f}{i}',axe(lat,-pas*s.sens));t+=pas
            tr.append(round(degrees(t)))
        return tr
    sens=1.
    def peau(s):
        X=np.zeros_like(s.V)
        for j,n in enumerate(s.N):
            A,t=s.T[n];X+=s.W[:,j:j+1]*(s.V@A.T+t)
        return X
def cylindre(c,a,r,h=.5,n=48):
    """hampe droite, en maillage : centre c, axe a"""
    a=u(a);e=u(np.cross(a,[1,0,.1]));g=np.cross(a,e);t=np.arange(n)/n*2*np.pi;k=np.arange(n);z=np.linspace(-h/2,h/2,41)
    v=np.concatenate([c+a*q+r*(np.cos(t)[:,None]*e+np.sin(t)[:,None]*g) for q in z]);f=np.concatenate([np.stack([k,(k+1)%n,(k+1)%n+n,k+n],1)+i*n for i in range(40)]);return v,f
def pouce(m,bvh,bout,ep=.0,poids=1.,lim=(.75,1.2),colle=.6,doigts=()):
    """couche le pouce contre la pièce, la pulpe vers « bout »"""
    from scipy.optimize import minimize
    T=[m.J[f'thumb{i}'] for i in(1,2,3,4)];o0=T[0];bout=np.asarray(bout);E=[m.E[f'thumb{i}'] for i in(1,2,3)];nat=u(np.cross(u(T[1]-T[0]),u(T[3]-T[2])) if np.linalg.norm(np.cross(u(T[1]-T[0]),u(T[3]-T[2])))>.05 else [0,1.,0])
    def pose(x):
        a=np.linalg.norm(x[:3])+1e-9;A=axe(x[:3]/a,a);o=[o0,o0+A@(T[1]-T[0])];L=[A];ax=A@u(m.pliure)
        for i in(1,2):A=axe(ax,x[2+i])@A;L.append(A);o.append(o[i]+A@(T[i+1]-T[i]))
        return L,o
    q0=Vector(o0)+Vector((0,-9.*m.sens*-1,0));h=bvh.find_nearest(q0);sg=1. if (q0-h[0]).dot(h[1])>=0 else -1.   # sens des normales de la pièce
    def d(p):
        h=bvh.find_nearest(Vector(p));v=Vector(p)-h[0];return h[3] if v.dot(h[1])*sg>=0 else -h[3]
    segs=[(m.pt(f'{f}{i}'),m.pt(f'{f}{i+1}'),m.E[f'{f}{i}']) for f in doigts for i in(1,2,3)]
    def cout(x):
        L,o=pose(x);c=0
        for p,e,w in((o[2],E[1],1),((o[1]+o[2])/2,E[1],1),((o[2]+o[3])/2,E[2]*1.25,2),(o[3],E[2],2)):
            q=(d(p)-e-ep)/.006;c+=w*(q*q*(3 if q<0 else colle))
        for a,b,r in segs:
            for p,e in((o[2],E[1]),((o[2]+o[3])/2,E[2]*1.25),(o[3],E[2])):
                t=np.clip((p-a)@(b-a)/((b-a)@(b-a)),0,1);q=(np.linalg.norm(p-a-t*(b-a))-r-e)/.005;c+=3*min(q,0)**2
        c+=poids*((o[3]-bout)@(o[3]-bout))/.02**2+1.2*(x[:3]@x[:3])+60*max(0,np.linalg.norm(x[:3])-lim[0])**2
        for q in x[3:]:c+=60*max(0,-q-.1)**2+60*max(0,q-lim[1])**2
        return c
    r=min((minimize(cout,np.r_[np.random.default_rng(i).normal(size=3)*.3,.3,.3],method='Nelder-Mead',options=dict(maxiter=2500,xatol=1e-4,fatol=1e-4)) for i in range(6)),key=lambda r:r.fun);L,o=pose(r.x)
    for i in(1,2,3):m.T[f'thumb{i}']=(L[i-1],o[i-1]-L[i-1]@T[i-1])
    print('pouce',round(r.fun,2),np.degrees(r.x).round(),[round(d(p),4) for p in o]);return o

def serrer(m,k=1.,but=dict(index=-5,middle=0,ring=4,pinky=9)):
    """rapproche les doigts : chaque doigt prend l'angle voulu dans le plan de la paume"""
    for f,a in but.items():
        d=m.J[f+'4']-m.J[f+'1'];x=np.degrees(np.arctan2(d[2],d[0]));m.plier(f+'1',axe([0,1,0],np.radians(k*(x-a))))
def relief(m,X,N,r,w):
    """X,N : peau posée et normales ; r : même peau au repos. Jointures, tendons, plis des phalanges"""
    dos=np.clip(m.ds*r[:,1]/.006,0,1);f=np.zeros(len(X));g=lambda p,a,b=None:np.exp(-((r-p)**2@np.array([1/a**2,1/(b or a)**2/9,1/(b or a)**2])))
    for q in DOIGTS:
        p1,p2,p3,p4=(m.J[f'{q}{i}'] for i in(1,2,3,4));e=m.E[q+'1']/.0125
        f+=dos*(.0008*e*g(p1,.013,.0110)+.0007*e*g(p2,.009,.009))
        f-=dos*.0020*sum(np.exp(-(((r[:,0]-(a[0]+b[0])/2)/.012)**2+((r[:,2]-(a[2]+b[2])/2)/.0035)**2)) for a,b in((p1,m.J[{'index':'middle1','middle':'ring1','ring':'pinky1','pinky':'pinky1'}[q]]),) if q!='pinky')
        o=np.array([.012,0,.35*p1[2]]);t=np.clip((r-o)@(p1-o)/((p1-o)@(p1-o)),0,1);h=o+t[:,None]*(p1-o);dz=np.hypot(r[:,2]-h[:,2],0);f+=dos*.0015*np.exp(-(dz/.0042)**2)*np.clip(t/.25,0,1)*(r[:,0]<p1[0])*(r[:,0]>.01)
    return X+N*f[:,None]
