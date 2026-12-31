# les pièces du cheval : chacune est un volume taillé dans le vrai cheval, ou un ouvrage de bronze, de corde ou d'étoffe posé dessus
import numpy as np, pickle
from scipy.ndimage import map_coordinates
from skimage.measure import marching_cubes
D=np.load('sdf.npy').astype('f4');H=.01;O=np.array([-.45,-.06,-1.0])
from scipy.ndimage import gaussian_filter
DL=gaussian_filter(D,3.2);DM=gaussian_filter(D,1.3)
def S0(p,D=DM):
    q=(p-O)/H;lim=np.array(D.shape)-1.001;c=np.clip(q,0,lim);d=map_coordinates(D,c.reshape(-1,3).T,order=1).reshape(p.shape[:-1]);return d+np.linalg.norm((q-c)*H,axis=-1)
doux=lambda a,b,x:np.clip((x-a)/(b-a),0,1)**2*(3-2*np.clip((x-a)/(b-a),0,1))
def smax(a,b,k):h=np.clip(.5+.5*(a-b)/k,0,1);return b+(a-b)*h+k*h*(1-h)
def smin(a,b,k):return -smax(-a,-b,k)
V3=lambda *a:np.array(a,float)
# --- le squelette au repos (x vers la gauche du cheval, y en haut, z devant)
XA,XP=.178,.186
J=dict(tronc=V3(0,1.20,0),cou1=V3(0,1.46,.55),cou2=V3(0,1.69,.70),cou3=V3(0,1.90,.83),tete=V3(0,2.06,.96),machoire=V3(0,1.95,1.03),
 epaule=V3(XA,1.22,.57),avantbras=V3(XA,.93,.53),canon=V3(XA,.60,.560),sabot=V3(XA,.205,.560),
 cuisse=V3(XP,1.28,-.47),jambe=V3(XP,.99,-.56),canonP=V3(XP,.62,-.752),sabotP=V3(XP,.205,-.735),
 queue1=V3(0,1.50,-.80),queue2=V3(0,1.36,-1.00),queue3=V3(0,1.08,-1.08),queue4=V3(0,.80,-1.09))
OS=['tronc','cou1','cou2','cou3','tete','machoire','oreilleG','oreilleD','epauleG','avantbrasG','canonG','sabotG','epauleD','avantbrasD','canonD','sabotD','cuisseG','jambeG','canonPG','sabotPG','cuisseD','jambeD','canonPD','sabotPD','queue1','queue2','queue3','queue4','trappeG','trappeD','cordes']
def Jo(n):
    if n.startswith('oreille'):return V3(.055*(1 if n[-1]=='G' else -1),2.19,1.08)
    if n.startswith('trappe'):return V3(.155*(1 if n[-1]=='G' else -1),.845,0)
    if n=='cordes':return V3(0,.88,0)
    if n in J:return J[n]
    s=1 if n[-1]=='G' else -1;q=J[n[:-1]];return q*[s,1,1]
ELX,ELY=1.20,1.10 # le ventre s'élargit et descend : il y a des hommes dedans
def Str(p):
    q=p.copy();q[...,0]=p[...,0]/ELX;y=p[...,1];q[...,1]=np.where(y<1.25,1.25-(1.25-y)/(1+(ELY-1)*doux(1.25,1.05,y)),y);return S0(q,DL)-.006
def Sja(p):q=p.copy();x=p[...,0];q[...,0]=np.sign(x)*np.maximum(0,abs(x)-.030);return S0(q)
def ventre(z):return .925*doux(.28,.42,z)+(1-doux(.28,.42,z))*(.985*doux(-.24,-.40,z)+(1-doux(-.24,-.40,z))*.5)
def f_tronc(p):
    d=Str(p);y,z=p[...,1],p[...,2];d=smax(d,ventre(z)-y,.05);n=V3(0,.62,.785);t=(p-J['cou1'])@n;d=smax(d,t-.05,.02);return d
AX={}
def f_cou(i):
    A,B=J['cou%d'%i],J['cou%d'%(i+1)] if i<3 else J['tete'];n0={1:V3(0,.60,.80),2:V3(0,.70,.714),3:V3(0,.62,.785)}[i];n1={1:V3(0,.70,.714),2:V3(0,.62,.785),3:V3(0,.10,.995)}[i]
    n0/=np.linalg.norm(n0);n1/=np.linalg.norm(n1);AX[i]=(A,n0,B,n1)
    def f(p):
        a=(p-A)@n0;b=(p-B)@n1;e=.026*(1-doux(-.05,.09,a))+.004;q=p.copy();q[...,0]=p[...,0]/1.12;d=S0(q,DL)-.004-e+.014*doux(.0,.05,b);d=smax(d,-(a+.055),.012);return smax(d,b-.055,.012)
    return f
LM=(V3(0,1.955,1.00),V3(0,1.735,1.335)) # la ligne de la bouche
def lig(p):A,B=LM;u=(B-A)/np.linalg.norm(B-A);n=V3(0,u[2],-u[1]);n=n if n[1]>0 else -n;return (p-A)@n,(p-A)@u
def Ste(p):q=p.copy();q[...,0]=p[...,0]/1.12;return S0(q,D)
def f_tete(p):
    a=(p-J['tete'])@V3(0,.10,.995);d=Ste(p)-.004-.020*(1-doux(-.03,.08,a));d=smax(d,-(a+.05),.012);h,u=lig(p);d=smax(d,-(h-.006)*np.where(u>.02,1,1),.008)
    d=smax(d,p[...,1]+.42*np.sqrt(p[...,0]**2+.0009)-2.262,.035) # les oreilles du modèle s'en vont
    for s in(1,-1):
        c=V3(s*.098,2.005,1.178);r=np.linalg.norm((p-c)/[.030,.050,.056],axis=-1);d=smax(d,-(r-1)*.030,.010) # l'orbite
        b=np.linalg.norm((p-V3(s*.092,2.052,1.165))/[.026,.018,.070],axis=-1);d=smin(d,(b-1)*.018,.018) # l'arcade
        n_=V3(s*.050,1.800,1.392);r=np.linalg.norm((p-n_)/[.022,.030,.020],axis=-1);d=smax(d,-(r-1)*.02,.010) # le naseau
    return d
def f_machoire(p):h,u=lig(p);d=Ste(p)-.001;d=smax(d,h+.006,.008);d=smax(d,.985-p[...,2]+.0*u,.01);return smax(d,(-(p-V3(0,1.86,1.0))@V3(0,.45,.89)),.01)
def f_chanfrein(p):
    A,B=V3(0,2.205,1.085),V3(0,1.835,1.395);u=(B-A)/np.linalg.norm(B-A);n=V3(0,-u[2],u[1]);n=n if n[2]>0 else -n;t=((p-A)@u)/np.linalg.norm(B-A);w=.062-.030*doux(.0,.55,t)+.010*doux(.75,1,t);d=Ste(p)-.031-.010*np.exp(-(p[...,0]/.012)**2)
    d=smax(d,abs(p[...,0])-w,.008);d=smax(d,-(Ste(p)+.012),.006);return smax(smax(d,-t*.48+.052,.01),(t-1)*.48,.01)
def seg(p,A,B):v=B-A;t=np.clip(((p-A)@v)/(v@v),0,1);return np.linalg.norm(p-A-t[...,None]*v,axis=-1),t
def bout(p,d,A,B,rA,rB,k=.012):
    v=(B-A)/np.linalg.norm(B-A);L=np.linalg.norm(B-A);t=(p-A)@v;e=np.where(t<0,np.linalg.norm(p-A,axis=-1)-rA,np.where(t>L,np.linalg.norm(p-B,axis=-1)-rB,-1.));return smax(d,e,k)
def f_epaule(p):
    yz=p*[0,1,1];a,ta=seg(yz,V3(0,1.42,.42),V3(0,1.22,.585));b,tb=seg(yz,V3(0,1.22,.585),V3(0,.93,.53));r=np.minimum(a-(.10+.05*ta),b-(.150-.060*tb));d=np.minimum(Str(p)-.030,Sja(p)-.026);d=smax(d,r,.02);return smax(d,.055-p[...,0],.01)
def f_avantbras(p):return bout(p,np.maximum(Sja(p)-.022,.045-p[...,0]),Jo('avantbrasG'),Jo('canonG'),.082,.068)
def f_canon(p):return bout(p,Sja(p)-.024,Jo('canonG'),Jo('sabotG'),.066,.062)
def sabot(A,zc):
    def f(p):
        d=Sja(p)-.020;x,y,z=p[...,0]-A[0],p[...,1],p[...,2]-zc;k=y/.135;r=.108-.034*np.clip(k,0,1.4);c=np.hypot(x*1.06,z+.045*np.clip(k,0,2)-.0)-r;c=np.maximum(np.maximum(c,y-.13),-y);d=smin(np.maximum(d,.10-y),c,.018)
        v=np.linalg.norm(p-A,axis=-1)-.060;e=np.where(y>A[1],v,-1.);return smax(smax(d,e,.012),-y,.006)
    return f
def f_cuisse(p):
    yz=p*[0,1,1];a,ta=seg(yz,V3(0,1.34,-.50),V3(0,1.20,-.47));b,tb=seg(yz,V3(0,1.20,-.47),V3(0,.985,-.565));r=np.minimum(a-(.185+.03*ta),b-(.205-.075*tb));d=np.minimum(Str(p)-.030,Sja(p)-.026);d=smax(d,r,.02);return smax(d,.050-p[...,0],.01)
def f_jambe(p):
    A,B=Jo('jambeG'),Jo('canonPG');return bout(p,np.maximum(Sja(p)-.020,.050-p[...,0]),A,B,.128,.082)
def f_canonP(p):return bout(p,Sja(p)-.023,Jo('canonPG'),Jo('sabotPG'),.080,.062)
def f_oreille(p):
    c=V3(.060,2.285,1.095);u=V3(.12,.93,.10);u/=np.linalg.norm(u);w=V3(1,0,0)-u*u[0];w/=np.linalg.norm(w);n=np.cross(u,w);q=p-c;a,b,g=q@u,q@w,q@n;g=g if n[2]>0 else -g;t=np.clip((a+.10)/.21,0,1);r=.034*np.sin(np.pi*np.clip(t,.03,1)**.75)+.004;d=(np.sqrt((b/r)**2+(g/(r*.62))**2)-1)*r*.62;d=np.maximum(d,abs(a)-.108);return smax(d,-(np.sqrt((b/(r*.62))**2+((g-r*.55)/(r*.62))**2)-1)*r*.62-.0,.004)
TR=(-.23,.23,.150)
def f_trappe(p):
    d=Str(p)-.012;x,y,z=p[...,0],p[...,1],p[...,2];return np.maximum.reduce([d,-(Str(p)+.022),y-.97,.004-x,x-TR[2],TR[0]-z,z-TR[1]])
def tailler(f,lo,hi,h):
    G=np.stack(np.meshgrid(*[np.arange(lo[i],hi[i]+h,h) for i in range(3)],indexing='ij'),-1);d=f(G).astype('f4');v,F,_,_=marching_cubes(d,0,spacing=(h,)*3);v=v+np.array(lo)
    for _ in range(3): # on recolle les sommets à la vraie surface
        e=2e-3;g=np.stack([f(v+e*np.eye(3)[k])-f(v-e*np.eye(3)[k]) for k in range(3)],-1)/(2*e);n2=np.maximum((g*g).sum(1,keepdims=True),.25);v=v-np.clip(f(v)[:,None]*g/n2,-h,h)*.8
    return v,F[:,[0,2,1]]
P=[] # nom, os, genre, sommets, faces, triangles voulus, coordonnées locales
def ajouter(nom,os,v,F,cible,loc=None,w=None,miroir=False):
    P.append(dict(nom=nom,os=os,v=v,f=F,n=cible,loc=loc,w=w))
    if miroir:m=v*[-1,1,1];P.append(dict(nom=nom,os=os[:-1]+'D',v=m,f=F[:,[0,2,1]],n=cible,loc=loc,w=w))
# ---- ouvrages réguliers
def grille(a,b,ferme=False): # quadrillage a × b (b fermé)
    f=[];nb=b if ferme else b-1
    for i in range(a-1):
        for j in range(nb):k=(j+1)%b;q=[i*b+j,i*b+k,(i+1)*b+k,(i+1)*b+j];f+=[[q[0],q[1],q[2]],[q[0],q[2],q[3]]]
    return np.array(f)
def orienter(v,F,c):
    a,b,d=v[F[:,0]],v[F[:,1]],v[F[:,2]];s=(np.cross(b-a,d-a)*((a+b+d)/3-c)).sum();return F if s>0 else F[:,[0,2,1]]
def cercle(f,c,axe,larg,ep,n=40,off=0,rmax=.6,ref=V3(1,0,0)):
    """un cercle de bronze qui épouse la pièce f autour de l'axe"""
    axe=axe/np.linalg.norm(axe);u=ref-axe*(ref@axe);u/=np.linalg.norm(u);w=np.cross(axe,u);t=np.arange(n)/n*2*np.pi;d=np.cos(t)[:,None]*u+np.sin(t)[:,None]*w;prof=[(-larg/2,-.006),(-larg/2,ep*.8),(0,ep*1.08),(larg/2,ep*.8),(larg/2,-.006)]
    R=[]
    for a in(-larg/2,0,larg/2):
        r=np.linspace(.0,rmax,160);q=c+axe*a+r[:,None,None]*d[None];s=f(q);j=np.argmax((s>0)&(np.arange(160)[:,None]>2),0);j=np.maximum(j,1);s0,s1=s[j-1,np.arange(n)],s[j,np.arange(n)];R.append(r[j-1]+(r[1]-r[0])*np.clip(-s0/(s1-s0+1e-9),0,1))
    R=np.array(R);v=[];l=[]
    for k,(a,e) in enumerate(prof):
        q=(a+larg/2)/larg*2;r=R[int(min(1,q))]*(1-(q-int(min(1,q))))+R[int(min(1,q))+1]*(q-int(min(1,q)));v.append(c+axe*a+(r+e+off)[:,None]*d);l.append(np.c_[t/(2*np.pi),np.full(n,a/larg),np.full(n,e/ep)])
    v=np.concatenate(v);F=orienter(v,grille(len(prof),n,True),c);return v,F,np.concatenate(l)
def disque(c,n,r,ep,m=28,profil=None):
    n=n/np.linalg.norm(n);u=np.cross(n,V3(0,1,0));u/=np.linalg.norm(u);w=np.cross(n,u);prof=profil or [(1.0,-.3),(1.0,.45),(.93,.62),(.80,.55),(.70,.42),(.42,.62),(.36,1.05),(.18,1.45),(0,1.55)];v=[];l=[]
    for a,e in prof:t=np.arange(m)/m*2*np.pi;v.append(c+n*e*ep+r*a*(np.cos(t)[:,None]*u+np.sin(t)[:,None]*w));l.append(np.c_[a*np.cos(t),a*np.sin(t),np.full(m,e)])
    v=np.concatenate(v);F=grille(len(prof),m,True);a,b,d=v[F[:,0]],v[F[:,1]],v[F[:,2]];ar=np.linalg.norm(np.cross(b-a,d-a),axis=1);F=F[ar>1e-9];return v,orienter(v,F,c-n*r*.4),np.concatenate(l)
def boite(c,ax,ay,az,sx,sy,sz,ny=1): # une planche : largeur, longueur, épaisseur, au sommet effilé
    v=[];l=[]
    for i in range(ny+1):
        for x,z in((-1,-1),(1,-1),(1,1),(-1,1)):t=i/ny;v.append(c+ax*x*sx(t)+ay*sy(t)+az*z*sz(t));l.append([x,t,z])
    v=np.array(v);F=[]
    for i in range(ny):
        for j in range(4):a,b=i*4+j,i*4+(j+1)%4;F+=[[a,b,b+4],[a,b+4,a+4]]
    n=ny*4;F+=[[0,2,1],[0,3,2],[n,n+1,n+2],[n,n+2,n+3]];F=np.array(F);return v,F,np.array(l,float)
if __name__=='__main__':
    import time;t0=time.time()
    T=lambda nom,os,f,lo,hi,h,n,mi=False:(lambda r:ajouter(nom,os,r[0],r[1],n,miroir=mi))(tailler(f,lo,hi,h))
    T('tronc','tronc',f_tronc,(-.42,.72,-.95),(.42,1.90,1.0),.012,3400)
    for i in(1,2,3):T('cou','cou%d'%i,f_cou(i),(-.32,1.05,.22),(.32,2.35,1.15),.009,900)
    T('tete','tete',f_tete,(-.22,1.60,.80),(.22,2.35,1.50),.0065,3000);T('machoire','machoire',f_machoire,(-.2,1.6,.95),(.2,2.0,1.5),.0065,700);T('chanfrein','tete',f_chanfrein,(-.1,1.75,1.0),(.1,2.32,1.5),.006,900)
    T('oreille','oreilleG',f_oreille,(0,2.14,1.0),(.14,2.42,1.2),.005,220,True)
    T('epaule','epauleG',f_epaule,(.03,.78,.24),(.42,1.62,.84),.009,800,True);T('avantbras','avantbrasG',f_avantbras,(.03,.50,.36),(.34,1.06,.76),.0075,480,True);T('canon','canonG',f_canon,(.03,.10,.40),(.34,.70,.74),.0065,460,True);T('sabot','sabotG',sabot(Jo('sabotG'),.645),(.03,-.03,.40),(.36,.32,.86),.0065,460,True)
    T('cuisse','cuisseG',f_cuisse,(.03,.76,-.90),(.46,1.62,-.18),.009,900,True);T('jambe','jambeG',f_jambe,(.03,.50,-.92),(.36,1.16,-.36),.008,560,True);T('canonP','canonPG',f_canonP,(.03,.10,-.95),(.36,.74,-.55),.0065,460,True);T('sabot','sabotPG',sabot(Jo('sabotPG'),-.640),(.03,-.03,-.92),(.36,.32,-.42),.0065,460,True)
    T('trappe','trappeG',f_trappe,(-.01,.72,-.25),(.18,1.0,.25),.006,300,True)
    print('volumes',round(time.time()-t0),flush=True)
    C=lambda nom,os,*a,mi=False,**k:(lambda r:ajouter(nom,os,r[0],r[1],0,r[2],miroir=mi))(cercle(*a,**k))
    # les cercles du ventre, les colliers du cou, les frettes des jambes
    for z in(-.285,.285):C('bronze','tronc',f_tronc,V3(0,1.22,z),V3(0,0,1),.042,.014,n=52)
    for i in(1,2,3):A,n0,B,n1=AX[i];C('bronze','cou%d'%i,f_cou(i),A-n0*.028,n0,.034,.012,n=40)
    C('bronze','tete',f_tete,J['tete']-V3(0,.10,.995)*.024,V3(0,.10,.995),.030,.011,n=40)
    u=lig(V3(0,0,0)[None])and None;d=(LM[1]-LM[0])/np.linalg.norm(LM[1]-LM[0]);C('bronze','tete',lambda p:np.minimum(f_tete(p),f_chanfrein(p)),V3(0,1.925,1.235),d,.024,.008,n=32)
    for nom,f,A,B,ts in(('avantbrasG',f_avantbras,'avantbrasG','canonG',(.42,.90)),('canonG',f_canon,'canonG','sabotG',(.17,.86)),('jambeG',f_jambe,'jambeG','canonPG',(.50,.88)),('canonPG',f_canonP,'canonPG','sabotPG',(.20,.87))):
        a,b=Jo(A),Jo(B)
        for t in ts:C('bronze',nom,f,a+(b-a)*t,b-a,.030,.010,n=16,mi=True)
    for o,zc in(('sabotG',.645),('sabotPG',-.640)):C('bronze',o,sabot(Jo(o),zc),V3(Jo(o)[0],.128,zc-.045),V3(0,1,0),.026,.010,n=18,mi=True)
    # les pivots : un grand disque à l'épaule et à la hanche, un moyeu à chaque articulation
    def surf(f,c,n):t=np.linspace(0,.5,500);q=c+n*t[:,None];s=f(q);k=np.nonzero(s>0)[0];return q[k[0]] if len(k) else q[0]
    Dq=lambda nom,os,c,n,r,ep,m=26,**k:(lambda q:ajouter(nom,os,q[0],q[1],0,q[2],miroir=True))(disque(c,n,r,ep,m,**k))
    X=V3(1,0,0)
    for o,f,c,r in(('epauleG',f_epaule,V3(.06,1.22,.575),.088),('cuisseG',f_cuisse,V3(.06,1.27,-.485),.104)):
        q=surf(f,c,X);e=[surf(f,c+k,X)[0] for k in(V3(0,r*.8,0),V3(0,-r*.8,0),V3(0,0,r*.8),V3(0,0,-r*.8))];n=V3(1,-(e[0]-e[1])/(1.6*r),-(e[2]-e[3])/(1.6*r));Dq('soleil',o,V3(np.mean(e)+.004,c[1],c[2]),n,r,.020,32)
    for o,f in(('avantbrasG',f_avantbras),('canonG',f_canon),('sabotG',sabot(Jo('sabotG'),.645)),('jambeG',f_jambe),('canonPG',f_canonP),('sabotPG',sabot(Jo('sabotPG'),-.640))):
        c=Jo(o)
        for s in(1,-1):
            q=surf(f,c,X*s);
            if (o in('avantbrasG','jambeG')) and s<0:continue
            Dq('moyeu',o,q-X*s*.006,X*s,.046 if o[0]!='s' else .036,.016,12,profil=[(1,-.5),(1,.6),(.66,.7),(.50,1.2),(0,1.3)])
    # le bouclier du poitrail
    g=f_cou(1);zs=[]
    for y in(1.12,1.235,1.35):z=np.linspace(.95,.4,900);k=np.nonzero(g(np.c_[0*z,0*z+y,z])<0)[0];zs.append(z[k[0]])
    print('poitrail',zs)
    n=V3(0,(zs[0]-zs[2])/.23,1);n/=np.linalg.norm(n);q=disque(V3(0,1.235,zs[1])+n*.004,n,.128,.040,40,profil=[(1.0,-1.6),(1.0,.05),(.90,.26),(.84,.20),(.55,.62),(.30,.90),(.14,1.05),(0,1.10)]);ajouter('soleil','cou1',q[0],q[1],0,q[2])
    # les yeux et leur cerclage
    for s in(1,-1):
        c=V3(s*.082,2.004,1.176);n=V3(s,.10,.30);n/=np.linalg.norm(n);q=disque(c,n,.030,.022,20,profil=[(1,-.6),(.98,.1),(.86,.52),(.66,.86),(.36,1.12),(0,1.2)]);ajouter('oeil','tete',q[0],q[1],0,q[2]);q=disque(c+n*.0,n,.046,.012,24,profil=[(1,-1.2),(1,.55),(.86,1.0),(.70,.9),(.64,.2)]);ajouter('moyeu','tete',q[0],q[1],0,q[2])
    # crinière : des lames de bois dressées en éventail, ferrées de bronze
    def crete(f,z,x=0):y=np.linspace(2.5,1.3,900);s=f(np.c_[np.full(900,x),y,np.full(900,z)]);k=np.nonzero(s<0)[0];return V3(x,y[k[0]],z) if len(k) else None
    k=0
    for i,(z0,z1,m) in enumerate(((.405,.640,5),(.590,.800,5),(.745,.950,5)),1):
        A,n0,B,n1=AX[i];f=f_cou(i)
        for j in range(m):
            z=z0+(z1-z0)*(j+.5)/m;c=crete(f,z)
            if c is None:continue
            c1,c2=crete(f,z-.02),crete(f,z+.02);t=(c2-c1) if c1 is not None and c2 is not None else V3(0,1,1);t/=np.linalg.norm(t);n=V3(0,t[2],-t[1]);n=n*.93+t*(-.36);n/=np.linalg.norm(n);l=.190+.050*np.sin((k+.5)/15*np.pi)+.012*(k%2);w=.030
            ay=lambda t_,l=l:t_*l-.03;q=boite(c,t,n,X,lambda t_:w*(1+.10*np.sin(t_*3.1))*(1-.55*max(0,t_-.72)/.28),ay,lambda t_:.013*(1-.45*t_),4);v=q[0];t_=(q[2][:,1]);v=v+np.outer(-.045*t_**2,t);ajouter('lame','cou%d'%i,v,orienter(v,q[1],c+n*l/2),0,np.c_[q[2],np.full(len(v),k)][:,[0,1,3]]);k+=1
    for j,z in enumerate((.985,1.025,1.062)):
        c=crete(f_tete,z);n=V3(0,.88,.46-.12*(2-j));n/=np.linalg.norm(n);t=np.cross(X,n);l=.150-.022*j;q=boite(c,t,n,X,lambda t_:.024*(1-.55*max(0,t_-.72)/.28),lambda t_:t_*l-.03,lambda t_:.012*(1-.45*t_),4);v=q[0]+np.outer(.05*q[2][:,1]**2,V3(0,-.5,.85));ajouter('lame','tete',v,orienter(v,q[1],c+n*l/2),0,np.c_[q[2],np.full(len(v),k)][:,[0,1,3]]);k+=1
    # la queue : un gros cordage tressé qui s'évase, tenu par des anneaux
    pts=np.array([[0,1.475,-.735],[0,1.50,-.83],[0,1.465,-.93],[0,1.35,-1.02],[0,1.20,-1.065],[0,1.03,-1.085],[0,.86,-1.09],[0,.70,-1.085],[0,.57,-1.07],[0,.47,-1.045]]);from scipy.interpolate import CubicSpline
    s=np.r_[0,np.cumsum(np.linalg.norm(np.diff(pts,axis=0),axis=1))];cs=CubicSpline(s,pts);m=20;nr=12;v=[];l=[];ts=np.linspace(0,s[-1],m)
    for a in ts:
        c=cs(a);t=cs(a,1);t/=np.linalg.norm(t);b=np.cross(X,t);r=np.interp(a/s[-1],[0,.06,.18,.45,.75,.93,1],[.050,.052,.050,.066,.076,.052,.012]);w=np.arange(nr)/nr*2*np.pi;v.append(c+r*(np.cos(w)[:,None]*X*.86+np.sin(w)[:,None]*b));l.append(np.c_[w/(2*np.pi),np.full(nr,a),np.full(nr,a/s[-1])])
    v=np.concatenate(v);l=np.concatenate(l);sj=[0,.235,.53,.81];W=np.zeros((len(v),len(OS)));a=l[:,1];iq=OS.index('queue1')
    for q in range(4):lo=doux(sj[q]-.07,sj[q]+.07,a) if q else 1.;hi=doux(sj[q+1]-.07,sj[q+1]+.07,a) if q<3 else 0.;W[:,iq+q]=lo-hi if q<3 else lo
    F=orienter(v,grille(m,nr,True),v.mean(0));cn=v.reshape(m,nr,3).mean(1);aa,bb,dd=v[F[:,0]],v[F[:,1]],v[F[:,2]];cc=cn[np.minimum(F[:,0]//nr,m-1)];F=np.where((((np.cross(bb-aa,dd-aa))*((aa+bb+dd)/3-cc)).sum(1)>0)[:,None],F,F[:,[0,2,1]]);ajouter('corde','queue1',v,F,0,l,W)
    tub=lambda p:np.interp(1,[0,1],[0,1])
    for a,o in((.06,'queue1'),(.40,'queue2'),(.70,'queue3'),(.98,'queue4')):
        c=cs(a);t=cs(a,1);r=np.interp(a/s[-1],[0,.06,.18,.45,.75,.93,1],[.050,.052,.050,.066,.076,.052,.012]);C('bronze',o,lambda p,c=c,r=r:np.linalg.norm((p-c)*[1/.86,1,1],axis=-1)-r,c,t,.026,.010,n=16)
    # la housse : une étoffe bleue jetée sur le dos, qui pend des deux côtés
    nz,nh=17,29;v=[];l=[]
    for i in range(nz):
        z=-.235+.470*i/(nz-1);th=np.linspace(-np.pi/2,np.pi/2,241);rr=np.linspace(.05,.6,300);q=np.stack([rr[:,None]*np.sin(th),1.20+rr[:,None]*np.cos(th),np.full((300,241),z)],-1);sd=f_tronc(q);j=np.argmax(sd>0,0);r=rr[j]+.020;x=r*np.sin(th);y=1.20+r*np.cos(th);L=np.r_[0,np.cumsum(np.hypot(np.diff(x),np.diff(y)))];L=L-L[120];xm=x[-1];lon=L[-1]+.115
        for k in range(nh):
            a=(k/(nh-1)*2-1)*lon;b=abs(a);sg=np.sign(a)
            if b<=L[-1]:X_=np.interp(b,L[120:],x[120:]);Y_=np.interp(b,L[120:],y[120:])
            else:X_=xm;Y_=y[-1]-(b-L[-1])
            pl=.010*np.sin(z*46+sg)*doux(.28,.62,b/lon*.62)*1.0;v.append([sg*(X_+pl+.006*doux(.8,1,b/lon)),Y_,z]);l.append([a/lon,(z+.235)/.470,b/lon])
    v=np.array(v);l=np.array(l);F=grille(nz,nh);F=orienter(v,F,V3(0,1.1,0));n0=len(v);v2=v.copy();q=np.array([0,1.15,0]);nn=v-q*[1,1,0]-v*[0,0,1];nn/=np.linalg.norm(nn,axis=1,keepdims=True);v2-=nn*.012
    bord=[*range(nh)],[*range((nz-1)*nh,nz*nh)],[i*nh for i in range(nz)],[i*nh+nh-1 for i in range(nz)];Fb=[]
    for B_ in bord:
        for a,b in zip(B_[:-1],B_[1:]):Fb+=[[a,b,b+n0],[a,b+n0,a+n0]]
    va=np.r_[v,v2];Fb=np.array(Fb);ce=va[Fb].mean(1);nm=np.cross(va[Fb[:,1]]-va[Fb[:,0]],va[Fb[:,2]]-va[Fb[:,0]]);ex=ce-va.mean(0);fl=(nm*ex).sum(1)<0;Fb[fl]=Fb[fl][:,[0,2,1]];ajouter('housse','tronc',va,np.r_[F,F[:,[0,2,1]]+n0,Fb],0,np.r_[l,l])
    # les dents d'ivoire
    d=(LM[1]-LM[0])/np.linalg.norm(LM[1]-LM[0]);n=V3(0,d[2],-d[1])
    for hb,o in((1,'tete'),(-1,'machoire')):
        for s in(1,-1):
            for j in range(4):c=LM[0]+d*(.275+.030*j)+X*s*(.047-.003*j);q=boite(c+n*hb*.006,d,-n*hb,X,lambda t:.0125,lambda t:t*.020-.008,lambda t:.010,1);ajouter('ivoire',o,q[0],orienter(q[0],q[1],c),0,q[2])
    # deux cordes à nœuds, roulées dans le ventre : elles tombent quand la trappe s'ouvre
    for x,z in((-.05,-.12),(.05,.12)):
        a=np.linspace(0,1,8);v=np.concatenate([V3(x,.88-.88*t,z)+.011*np.c_[np.cos(np.arange(6)/6*6.283),np.zeros(6),np.sin(np.arange(6)/6*6.283)] for t in a]);F=orienter(v,grille(8,6,True),V3(x,.44,z));ajouter('corde','cordes',v,F,0,np.concatenate([np.c_[np.arange(6)/6,np.full(6,t*.88),np.full(6,.5)] for t in a]))
    pickle.dump(P,open('pieces.pkl','wb'));print('fini',round(time.time()-t0),len(P),sum(p['n'] or len(p['f']) for p in P))
