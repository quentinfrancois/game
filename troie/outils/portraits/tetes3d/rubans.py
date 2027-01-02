# rubans.py : sur la masse de cheveux de chaque héros (cheveux.py), de vraies mèches fines qui suivent sa coupe, en débordent un peu et prennent le vent.
# Travaille directement dans donnees/tetes.bin ; les mèches d'avant sont retirées d'abord, on peut donc relancer.
# Un sommet de mèche : aTete = (numéro + travers) / 64, racine → pointe, .90, lumière ; aVie = souplesse, hasard, longueur libre, 7
import sys,os,json,numpy as np;sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../personnages'))
from scipy.spatial import cKDTree
from chevelures import Tas,norme,lis,adoucir,rang
D='/home/user/game/troie/donnees/';T={'Int16Array':'<i2','Int8Array':'i1','Uint16Array':'<u2','Uint8Array':'u1'};NT={v.replace('<',''):k for k,v in T.items()}
# nombre de mèches, longueur, ce qui déborde, ondulation (m), largeur, boucles de la racine à la pointe, part rejetée en arrière au front
COUPES=dict(achille=(230,(.17,.28),.050,.008,.021,1.9,.9),ulysse=(190,(.10,.16),.022,.006,.018,1.7,.8),agamemnon=(200,(.13,.20),.030,.006,.019,1.6,.8),menelas=(210,(.09,.15),.022,.007,.018,2.1,.8),patrocle=(200,(.10,.17),.024,.006,.018,1.8,.7),paris=(200,(.10,.17),.026,.006,.018,1.9,.7),penthesilee=(200,(.22,.36),.030,.007,.020,1.4,.3),
 ajax=(120,(.030,.050),.006,.002,.014,1.2,.5),diomede=(130,(.040,.065),.010,.003,.015,1.4,.6),hector=(110,(.030,.050),.005,.002,.014,1.2,.5),enee=(110,(.030,.050),.005,.002,.014,1.2,.5))
def points(p,F,n,g):
    a=np.linalg.norm(np.cross(p[F[:,1]]-p[F[:,0]],p[F[:,2]]-p[F[:,0]]),axis=1);k=g.choice(len(F),n,p=a/a.sum());u=g.random((n,2));m=u.sum(1)>1;u[m]=1-u[m];b=np.c_[1-u.sum(1),u];c=norme(np.cross(p[F[:,1]]-p[F[:,0]],p[F[:,2]]-p[F[:,0]]));return (p[F[k]]*b[:,:,None]).sum(1),c[k]
def rubans(nom,p,F,o,g):
    nb,L,deb,onde,larg,bo,arr=COUPES[nom];f=nom=='penthesilee';C=np.array([0,o[1]+.035,-.025]);S,N=points(p,F,26000,g);N=np.where(((S-C)*N).sum(1)[:,None]<0,-N,N);r=np.linalg.norm(S-C,axis=1);d=norme(S-C)
    # seulement la face du dehors
    t=cKDTree(d);_,i=t.query(d,k=24);ok=r>r[i].max(1)-.010;S,N=S[ok],N[ok];t=cKDTree(S);bas=S[:,1].min();haut=S[:,1].max()
    def surf(x,k=10):dd,i=t.query(x,k=k);w=np.exp(-(dd/.006)**2)+1e-6;w/=w.sum(-1,keepdims=True);return dd[...,0],(S[i]*w[...,None]).sum(-2),norme((N[i]*w[...,None]).sum(-2))
    def champ(x,n):
        u=np.zeros_like(x);u[:,1]=-1;cour=x-np.array([0,haut,-.045]);m=norme(cour*[1,.4,1]);h=lis(x[:,1],haut-.055,haut-.005);v=norme(u*(1-h)[:,None]+m*h[:,None]);av=lis(x[:,2],.005,.045)*lis(x[:,1],haut-.085,haut-.040)*arr;e=np.c_[np.sign(x[:,0]+1e-4)*(.55+4*abs(x[:,0])),-.12+0*x[:,1],-np.ones(len(x))];v=norme(v*(1-av)[:,None]+norme(e)*av[:,None]);return norme(v-(v*n).sum(1,keepdims=True)*n)
    # racines : du front et du sommet vers le bas, un peu partout
    court=L[1]<.07;c=S[g.permutation(len(S))];lim=bas+(.25 if court else .27)*(haut-bas);c=c[(c[:,1]>lim)|((c[:,2]>.02)&(c[:,1]>o[1]+.045))];X=[c[0]];k=1
    R=np.sqrt(4*np.pi*.0095*.72/nb)*.62
    for q in c[1:]:
        if np.linalg.norm(np.array(X)-q,axis=1).min()>R:X.append(q)
        if len(X)>=nb:break
    X=np.array(X);n=7 if court else 13;l=g.uniform(*L,len(X))/(n-1);ep=g.uniform(.0015,.0055,len(X))*(.6 if court else 1);P=np.zeros((len(X),n,3));O=np.zeros_like(P);_,x,no=surf(X);lib=np.zeros(len(X),int)+n-1;lbr=np.zeros(len(X),bool);di=champ(x,no);long_=np.zeros(len(X))
    for k in range(n):
        u=k/(n-1);P[:,k]=x+no*(ep*(.3+.7*min(1,u*3))+(.010*u**1.5 if court else .006*u*u))[:,None]
        P[lbr,k]=x[lbr];O[:,k]=no
        y=x+di*l[:,None];dd,q,m=surf(y);sort=(dd>.007)|(q[:,1]<bas+.006);ne=sort&~lbr;lib[ne]=np.minimum(lib[ne],k);x=np.where(lbr[:,None],P[:,k],x);lbr|=sort
        # une fois sortie de la masse, la mèche tombe, et s'arrête après « deb »
        long_[lbr]+=l[lbr];dv=norme(di*.55+np.array([0,-.55,0])+np.c_[0*l,0*l,-.10+0*l]);fin=long_>deb;pas=np.where(fin,.12,1.)[:,None]*l[:,None];x=np.where(lbr[:,None],P[:,k]+dv*pas,q);no=np.where(lbr[:,None],no,m);di=np.where(lbr[:,None],dv,norme(di*.45+champ(x,no)*.55))
    P=adoucir(P,2);lr=rang(P);Tn=norme(np.gradient(P,axis=1));La=np.cross(Tn,O);ph=X[:,0]*60+X[:,2]*45+g.normal(0,.5,len(X));A=onde*lis(lr,.02,.10);w=lr*2*np.pi/(.05 if court else .085)+ph[:,None];P=P+La*(A*np.sin(w))[...,None]+O*(A*.5*(1+np.cos(w)))[...,None]
    tas=Tas(7);tas.g=g;nu=g.integers(0,48,len(X))
    for i in range(len(X)):tas.L.append((P[i],O[i],larg*g.uniform(.8,1.2),1,max(0,min(int(lib[i])-2,n-3)),.55,.6,int(nu[i]),g.uniform(-1,1)))
    if not court: # quelques fils fous
        for i in g.permutation(len(X))[:22]:tas.L.append((P[i]+O[i]*np.linspace(.002,.010,n)[:,None],O[i],larg*.55,2,max(0,min(int(lib[i])-3,n-3)),.5,.6,int(48+g.integers(0,16)),g.uniform(-1,1)))
    M=[tas.mailler(0),tas.mailler(1)];return M,bo
def refaire(noms):
    m=json.load(open(D+'tetes.json'));b=open(D+'tetes.bin','rb').read();B=bytearray();cles=('p','no','t','j','w','v')
    def met(a):
        while len(B)%4:B.append(0)
        q=[len(B),int(a.size),NT[a.dtype.str[1:]]];B.extend(a.tobytes());return q
    L=lambda q:np.frombuffer(b,T[q[2]],q[1],q[0])
    for k,e in m.items():
        if not isinstance(e,dict) or 'p' not in e:continue
        A={c:L(e[c]) for c in cles if c in e};I=[L(i).reshape(-1,3) for i in e['i']]
        if k[2:] in noms and k.startswith('H_'):
            R={c:A[c].reshape(-1,3 if c=='p' else 4) for c in cles};n0=e.get('nr',len(R['p']));R={c:a[:n0].copy() for c,a in R.items()};I=[i[(i<n0).all(1)] for i in I];g=np.random.default_rng(sum(map(ord,k)));t=R['t'];co=(t[:,2]>60000)&(t[:,3]<30000);F=I[0][co[I[0]].all(1)].astype(int);p=R['p']/32767*3.2;M,bo=rubans(k[2:],p,F,e['o'],g);f=e['rig']=='f';b0=1.44 if f else 1.49
            for l,h in enumerate(M):
                v=h['v'];N=len(v);a=lis(v[:,1],b0+.02,b0+.13);W=np.round(np.c_[a,(1-a)*.6,(1-a)*.4,0*a]*255);W[:,0]+=255-W.sum(1);tt=np.c_[h['uv'],np.full(N,.90),h['ao']]*65535;o=len(R['p'])
                for c,x in(('p',np.round(v/3.2*32767).astype('i2')),('no',np.c_[np.round(h['n']*127),np.zeros(N)].astype('i1')),('t',np.round(tt).astype('u2')),('j',np.tile([5,4,3,0],(N,1)).astype('u1')),('w',np.clip(W,0,255).astype('u1')),('v',np.round(h['vie']).astype('i1'))):R[c]=np.concatenate([R[c],x])
                I[l]=np.concatenate([I[l],(h['f']+o).astype('u2')])
            A=R;e['nr']=int(n0);e['n']=len(R['p']);e['boucles']=bo;print(k,n0,'→',e['n'],[len(i) for i in I],flush=True)
        for c in A:e[c]=met(A[c])
        e['i']=[met(i.astype('u2').ravel()) for i in I]
    open(D+'tetes.bin','wb').write(bytes(B));json.dump(m,open(D+'tetes.json','w'),separators=(',',':'));print('tetes.bin',round(len(B)/1e6,2),'Mo')
if __name__=='__main__':refaire(sys.argv[1:] or list(COUPES))
