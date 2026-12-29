# peindre.py 1|2 nom … : la planche des cheveux. 1 : le portrait devant, des mèches calculées ailleurs, et trois vues à repeindre ; 2 : on y remet les vues repeintes
import sys;sys.path.insert(0,'/tmp/tete3d')
from visage import *
from apercu import vue
NV=1024;PX=1040.;SENS=np.array([[0,0,1],[0,0,-1],[-1,0,0],[1,0,0],[0,1,0.]]);CASE=[(0,0,.34,.43),(.345,0,.34,.43),(0,.435,.32,.43),(.325,.435,.32,.43),(.65,.435,.33,.36)] # devant, derrière, gauche, droite, dessus
def plan(c,p):
    x,y,z=p[...,0],p[...,1],p[...,2];return {0:(x+.17,1.875-y),1:(.17-x,1.875-y),2:(z+.19,1.875-y),3:(.13-z,1.875-y),4:(x+.165,z+.19)}[c]
def nappe(n):
    # chaque triangle va dans la vue qui le voit le mieux
    h=np.load(f'/tmp/tete3d/r/{n}-coque.npz');P,F=h['p'].astype('f8'),h['f'];fn=np.cross(P[F[:,1]]-P[F[:,0]],P[F[:,2]]-P[F[:,0]]);fn/=np.linalg.norm(fn,axis=1,keepdims=True)+1e-12;nv=normales(P,F);fm=nv[F].mean(1)+fn*.5;sc=fm@SENS.T;sc[:,4]*=.92;c=sc.argmax(1)
    A=[[] for _ in F]
    from collections import defaultdict
    e=defaultdict(list)
    for i,f in enumerate(F):
        for a,b in((0,1),(1,2),(2,0)):e[tuple(sorted((f[a],f[b])))].append(i)
    vo=[[] for _ in F]
    for l in e.values():
        if len(l)==2:vo[l[0]].append(l[1]);vo[l[1]].append(l[0])
    for _ in range(6): # on évite le confetti
        d=c.copy()
        for i,l in enumerate(vo):
            q=[c[j] for j in l];m=max(set(q),key=q.count) if q else c[i]
            if q.count(m)>=2 and m!=c[i] and sc[i,m]>.25:d[i]=m
        c=d
    k=np.unique(np.c_[F.ravel(),np.repeat(c,3)],axis=0,return_inverse=True);S,I=k[0],k[1].ravel();p=P[S[:,0]];nn=nv[S[:,0]];uv=np.zeros((len(S),2))
    for v in range(5):
        m=S[:,1]==v;a,b=plan(v,p[m]);uv[m]=np.c_[(a+CASE[v][0]),(b+CASE[v][1])]*PX/NV
    return dict(p=p,n=nn,uv=uv,i0=I.reshape(-1,3).astype('i4'),c=S[:,1],h=h)
def carte(M):
    # position et normale de chaque point de la planche, avec un petit débord
    P_,N_,Mk=np.zeros((NV,NV,3)),np.zeros((NV,NV,3)),np.zeros((NV,NV),bool);F=M['i0']
    for v in range(5):
        f=F[M['c'][F[:,0]]==v];T_,B,_=raster(M['uv']*NV,f,NV,z=M['p']@SENS[v]);m=T_>=0;P_[m]=interp(T_,B,f,M['p'])[m];N_[m]=interp(T_,B,f,M['n'])[m];Mk|=m
    from scipy.ndimage import distance_transform_edt as edt
    d,(iy,ix)=edt(~Mk,return_indices=True);e=d<5;P_=P_[iy,ix];N_=N_[iy,ix];N_/=np.linalg.norm(N_,axis=-1,keepdims=True)+1e-9;return P_,N_,e
def bruit1(u,v,g=0,n=256):
    r=np.random.default_rng(g).random((n,n));return bil(r,(u%1)*(n-1)+.5,(v%1)*(n-1)+.5)[...,0]
def brins(P,O,h):
    # des mèches calculées : fines, qui tombent du sommet et ondulent
    C=O.get('coupe',{});x,y,z=P[...,0],P[...,1],P[...,2];az=np.arctan2(x,-(z+.02))/6.2832;dy=1.82-y;on=C.get('onde',.5);s=np.hypot(dy,np.hypot(x,z+.02)*.6);w=on*(.012*np.sin(s*70+np.sin(az*18.85)*1.7)+.006*np.sin(s*130+np.sin(az*31.4+1)*2));a=az+w;sh=a.shape;f=lambda k,l,g:bruit1((a*k).ravel(),(s*l+.13*g).ravel(),g).reshape(sh);return .30*f(.16,.05,1)+.36*f(.5,.10,2)+.34*f(1.5,.16,3)
def source_portrait(n,O,proj,R,Z,P,N_,h):
    im=lin(np.asarray(Image.open(O['image']).convert('RGB')).astype('f4')/255);seg=Z['m'].astype('f4')/255;q=P.copy();xy=proj(q.reshape(-1,3));sh=P.shape[:2];A=bil(im,xy[:,0],xy[:,1]).reshape(sh+(3,));S=bil(seg,xy[:,0],xy[:,1]).reshape(sh+(6,));nz=(N_@R.T)[...,2];return A,S,nz
VUES=dict(cote=(-1.5708,.0),dos=(3.14159,.12),haut=(.0,1.5708),face=(.0,.0))
def cam(an,ta):
    c,s=np.cos(an),np.sin(an);c2,s2=np.cos(ta),np.sin(ta);return np.array([[c,0,s],[0,1,0],[-s,0,c]]).T@np.array([[1,0,0],[0,c2,-s2],[0,s2,c2]]).T
EV=832/.50;CV=np.array([0,1.655,-.02])
def buste(E=EV):
    # des épaules sombres, pour que la vue ressemble à une photo
    a=np.linspace(0,2*np.pi,49);L=[(1.555,.062,.055),(1.53,.085,.075),(1.50,.15,.10),(1.46,.21,.125),(1.38,.25,.15),(1.25,.26,.16)];p=np.array([[np.cos(t)*rx,y,np.sin(t)*rz-.035] for y,rx,rz in L for t in a]);F=[]
    for i in range(len(L)-1):
        for j in range(48):q=i*49+j;F+=[(q,q+1,q+49),(q+1,q+50,q+49)]
    F=np.array(F);return p,normales(p,F),p[:,:2]*0+.5,F
def rendre(n,v,M,T,nue=False):
    from persos import PERSOS;z=np.load(f'/tmp/tete3d/r/{n}-tete.npz');h=(M['p'],M['n'],M['uv'],M['i0'],T);b=buste();L=[(*b,np.full((4,4,3),1.)*PERSOS[n].get('habit',(70,48,36))),(z['p'],z['n'],z['uv'],z['i0'],np.asarray(Image.open(f'/tmp/tete3d/r/{n}-peau.png')).astype('f4')),h];return vue(L,*VUES[v],832,EV,CV[1])
def planche(n,etape):
    O,b,_,o,proj,R,Z,q2=ajuster(n);M=nappe(n);h=M['h'];P,N_,Mk=carte(M);C=O.get('coupe',{});A,S,nz=source_portrait(n,O,proj,R,Z,P,N_,h);ch=lin(np.array(O['cheveux'])/255.);y0=float(h['ya'])
    hp=S[...,1];wf=lisser(nz,.08,.45)*lisser(hp,.55,.85)*Mk;wf=wf*(lisser(P[...,2],-.09,-.035))
    # le portrait devant : sa lumière est rendue plus égale
    pal0=pal=palette(n,O,Z);lu=(A@[.3,.55,.15]);mo=(A*wf[...,None]).sum((0,1))/max(wf.sum(),1);
    b_=brins(P,O,h);b_=(b_-b_[Mk].mean())/b_[Mk].std();base=np.ones(P.shape[:2]+(1,))*((.55*ch+.45*mo) if wf.sum()>2000 else ch)
    Pc=base*np.exp(b_*.42)[...,None]*(.72+.28*lisser(P[...,1],y0-.12,y0+.02))[...,None]
    Lf=gf(lu*wf,(12,12))/(gf(wf,12)+1e-3);mp_=np.exp(np.log(pal0+1e-4).mean(0));Af=A*np.clip((mo@[.3,.55,.15])/np.maximum(Lf,1e-3),.5,2.2)[...,None]**.55;la=(Af@[.3,.55,.15])[...,None];ml=mp_@np.array([.3,.55,.15]);Af=Af*(np.maximum(la,1e-3)/ml)**(O.get('contraste',.62)*1.15-1);tl=np.interp(np.log(np.maximum(la[...,0],1e-4)),np.log(np.maximum(pal@[.3,.55,.15],1e-4)),np.linspace(0,1,len(pal)));Cp=np.stack([np.interp(tl,np.linspace(0,1,len(pal)),pal[:,c]) for c in range(3)],-1)*O.get('clair',1.);lc=(Cp@[.3,.55,.15])[...,None];Af=.35*Af*O.get('clair',1.)+.65*Cp*np.clip(np.maximum((Af@[.3,.55,.15])[...,None],1e-4)/np.maximum(lc,1e-4),.6,1.5);W=wf*3;X=Af*W[...,None]+Pc*.004;Wt=W+.004
    for v,(an,ta) in VUES.items():
        for mir in((0,1) if v=='cote' else (0,)):
            Rv=cam(an,ta);s_=np.array([-1 if mir else 1,1,1]);q=(P*s_-CV)@Rv;px,py=416+q[...,0]*EV,416-q[...,1]*EV;nn=((N_*s_)@Rv)[...,2];Zt,vu=profondeur(n,M,Rv);w=lisser(nn,.12,.70)**1.6*Mk*(q[...,2]>bil(Zt,px.ravel(),py.ravel()).reshape(px.shape)-.012);x,yy=caler(vu,O.get('photo','long'),v,px,py);r_=rang(O.get('photo','long'),'cote' if v=='cote' else 'dos');t=bil(r_,x.ravel(),yy.ravel()).reshape(px.shape);I=np.stack([np.interp(t,np.linspace(0,1,len(pal)),pal[:,c]) for c in range(3)],-1)*O.get('clair',1.);k={'cote':1.,'dos':1.,'haut':1.1,'face':.12}[v];X+=I*(w*k)[...,None];Wt+=w*k
    X/=Wt[...,None]
    # découpe : la naissance des cheveux suit celle du portrait, les pointes s'effilent
    al=np.ones(Mk.shape);fr=lisser(P[...,2],.012,.04)*lisser(nz,.05,.3);al=al*(1-fr)+fr*np.where(P[...,1]>y0+.03,1,lisser(hp+.18*b_*.5,.30,.62));bas=float(h['bas']);t=(P[...,1]-bas)/C.get('fin',.05);al*=np.clip(np.where(t<1,.5+(t-.25)*1.1+b_*.30,1),0,1)
    al=np.where(Mk,al,0);Y=np.clip(srgb(X),0,1);Y=np.where(Mk[...,None],Y,srgb(base[0,0]));T=(np.dstack([Y,al])*255).round().astype('u1');Image.fromarray(T).save(f'/tmp/tete3d/r/{n}-meches.png');np.savez(f'/tmp/tete3d/r/{n}-chev.npz',**{k:M[k] for k in('p','n','uv','i0')});return M,T.astype('f4')
_z={}
def profondeur(n,M,Rv):
    # ce que l'on voit de la chevelure depuis ce côté
    k=(n,Rv.tobytes())
    if k not in _z:
        z=np.load(f'/tmp/tete3d/r/{n.split("~")[0]}-tete.npz');Zs=[]
        for p,F in((z['p'],z['i0']),(M['p'],M['i0'])):q=(p-CV)@Rv;Zs.append(raster(np.c_[416+q[:,0]*EV,416-q[:,1]*EV],F,832,z=q[:,2])[2])
        _z[k]=np.maximum(*Zs),(Zs[1]>-9)&(Zs[1]>=Zs[0])
    return _z[k]
def rang(style,v):
    # la photo d'une chevelure devient un rang de clarté entre 0 et 1, sans sa lumière d'ensemble
    k=('r',style,v)
    if k not in _z:
        a=lin(np.asarray(Image.open(f'/tmp/tete3d/ch/{style}-{v}.png').convert('RGB')).astype('f4')/255);m=np.load(f'/tmp/tete3d/ch/{style}-{v}.npy').astype('f4')/255;g=(m>.5)*1.;L=np.log(a@[.3,.55,.15]+.004);l=gf(L*g,45)/(gf(g,45)+1e-3);d=L-.8*l;q=np.sort(d[g>0]);R_=np.interp(d,q,np.linspace(0,1,len(q)));mo=gf(R_*g,6)/(gf(g,6)+1e-3);_z[k]=(R_*g+mo*(1-g)).astype('f4')
    return _z[k]
def bords(m):
    # bords gauche et droit de la forme, ligne par ligne
    from scipy.ndimage import label,gaussian_filter1d as g1
    L,_=label(m);c=np.bincount(L.ravel());c[0]=0;m=L==c.argmax();y=np.nonzero(m.sum(1)>8)[0];a=np.array([np.nonzero(m[i])[0][[0,-1]] for i in y],float);a=g1(a,4,axis=0,mode='nearest');return y,a
def caler(vu,style,v,px,py):
    # à la même échelle partout, pour que les mèches gardent leur dessin ; ce qui déborde de la photo se replie dedans
    src='cote' if v=='cote' else 'dos';k=('c',style,src)
    if k not in _z:
        m=np.load(f'/tmp/tete3d/ch/{style}-{src}.npy')>128;y,b=bords(m);b=gf(b,(14,0));_z[k]=y,b
    yb,b=_z[k];hb=yb[-1]-yb[0];L=np.median((b[:,1]-b[:,0])[int(hb*.25):int(hb*.7)]);ya,a=bords(vu);a=gf(a,(20,0));la=np.median((a[:,1]-a[:,0])[int(len(a)*.2):int(len(a)*.7)]);f=L*.94/la
    if v=='haut':X=(b[int(hb*.4)].mean())+(px-a.mean())*f;Y=yb[0]+hb*.10+(ya[-1]-py)*f # du front vers la nuque
    else:
        ca=np.interp(py,ya,a.mean(1));Y=yb[0]+hb*.02+np.maximum(py-ya[0],-20)*f;cb=np.interp(np.clip(Y,yb[0],yb[-1]),yb,b.mean(1));X=cb+(px-ca)*f
    ym=yb[0]+hb*.93;Y=np.where(Y>ym,2*ym-Y,Y);Y=np.clip(Y,yb[0]+4,ym);l=np.interp(Y,yb,b[:,0])+7;r=np.interp(Y,yb,b[:,1])-7;w=np.maximum(r-l,8);t=(X-l)/w;t=np.abs((t+1)%2-1)*1.;t=np.where((X>=l)&(X<=r),(X-l)/w,1-np.abs(((X-l)/w)%2-1));return l+t*w,Y
def palette(n,O,Z):
    # du plus sombre au plus clair : les couleurs des cheveux du portrait
    im=lin(np.asarray(Image.open(O['image']).convert('RGB')).astype('f4')/255);h=Z['m'][...,1]>205;ch=lin(np.array(O['cheveux'])/255.);x=np.linspace(-1,1,33)
    if O.get('palette')=='simple' or h.sum()<4000:return ch*np.exp(x*O.get('contraste',.62)*1.5)[:,None]
    c=im[h];l=c@[.3,.55,.15];o=np.argsort(l);c=c[o][int(len(o)*.03):int(len(o)*.94)];b=np.array([q.mean(0) for q in np.array_split(c,33)]);b=gf(b,(1.5,0));b=.75*b+.25*ch*np.exp(x*1.15)[:,None];m=np.exp(np.log(b+1e-4).mean(0));m=m@np.array([.3,.55,.15])*O.get('terne',.10)+m*(1-O.get('terne',.10));return m*(b/np.exp(np.log(b+1e-4).mean(0)))**O.get('contraste',.62)
if __name__=='__main__':
    e=int(sys.argv[1])
    for n in sys.argv[2:]:
        M,T=planche(n,e)
        if e==3:
            for v in VUES:
                a=rendre(n,v,M,T).astype('f4');k=(abs(a-58).sum(-1)<1);yy,xx=np.mgrid[0:832,0:832]/832.;fo=np.stack([78-30*yy+14*np.sin(xx*5+1),66-22*yy+10*np.sin(xx*5+1.2),54-14*yy+6*np.sin(xx*5+1.4)],-1);a[k]=fo[k];a=gf(a,(1.6,1.6,0))+np.random.default_rng(5).normal(size=a.shape[:2])[...,None]*7;Image.fromarray(np.clip(a,0,255).astype('u1')).save(f'/tmp/tete3d/r/{n}-g-{v}.png')
        print(n,'planche',flush=True)
