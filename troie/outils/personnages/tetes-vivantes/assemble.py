# assemble.py nom … : une femme d'une seule peau, du front aux orteils, avec son visage qui parle ; puis sa robe, ses cheveux et ses parures → donnees/nymphes.*, tetes.json, tetes/H_*
import sys,json,os,subprocess,numpy as np
sys.path[:0]=['/tmp/mh2','/tmp/tete3d','/home/user/game/troie/outils/personnages']
from PIL import Image;from scipy.spatial import cKDTree
import visages as V;import chevelures as ch;from chevelures import norme,lis
from exporter import simpl,SIMP;from etoffer import etoffer,raffiner,normales as nrm,souder;from creux import creux;from coiffes import porter,piece;import joyaux
from tete2 import *;from peau2 import *;from peau3 import peindre
import outils3d as o3
D=V.D;NT=V.NT;lire=V.lire
CHV={k:(v[:3],v[3:]) for k,v in dict(thetis=(.036,.0165,.0082,.300,.155,.078),idaia=(.052,.0165,.0065,.440,.170,.058),naiade=(.0095,.0062,.0052,.088,.058,.046),dryade=(.0100,.0060,.0044,.105,.062,.040),oreade=(.070,.0135,.0040,.560,.150,.036),charite=(.120,.060,.021,.700,.440,.190),baigneuse=(.018,.0080,.0040,.165,.080,.038),ondine=(.034,.0095,.0042,.290,.092,.034),
 galatee=(.300,.190,.085,.920,.700,.400),glauce=(.0045,.0040,.0045,.040,.034,.036),cymodoce=(.0050,.0038,.0034,.034,.024,.020),doris=(.040,.0160,.0085,.270,.125,.065),thalie=(.085,.0180,.0055,.600,.170,.042)).items()}
IRIS=dict(thetis=(.105,.285,.165),idaia=(.100,.135,.085),naiade=(.085,.130,.140),dryade=(.058,.024,.009),oreade=(.080,.145,.190),charite=(.085,.140,.175),baigneuse=(.104,.098,.028),ondine=(.098,.094,.030),galatee=(.115,.230,.350),glauce=(.105,.092,.085),cymodoce=(.045,.020,.009),doris=(.130,.130,.100),thalie=(.125,.150,.105))
OURLET=dict(dryade=.60,oreade=.60) # le chiton court des chasseresses
# les Néréides de l'ouverture : elles sortent d'une baigneuse, sans son étoffe ; dans l'eau jusqu'aux épaules, un corselet d'écailles de nacre dessous, et rien sous la taille
EAU=dict(galatee='ondine',glauce='ondine',cymodoce='baigneuse',doris='baigneuse',thalie='ondine');EPAIS=dict(galatee=-.0012,glauce=.0,cymodoce=.0012,doris=.0035,thalie=.0010)
def corselet(v,no,fb):
    """des écailles de nacre, rang sur rang, du haut du buste à la taille, et un rang de perles au bord"""
    nu=np.unique(fb);q=v[nu];k=(q[:,1]>.99)&(q[:,1]<1.43)&(abs(q[:,0])<.19);nu=nu[k];q=q[k];arb=cKDTree(q);bord=lambda a:1.352-.045*lis(-np.cos(a),-.2,.6)-.016*np.exp(-(a/.20)**2);V_=[];N_=[];F=[];W=[];M=[];n0=0;c=np.array([0,0,-.022])
    def sur(a,y):
        d=np.array([np.sin(a),0,np.cos(a)]);r=.09
        for _ in range(12):p=c+d*r+[0,y,0];i=arb.query(p,k=5)[1];r+=np.clip(((q[i]-p)@d).mean(),-.03,.03)
        i=arb.query(c+d*r+[0,y,0],k=6)[1];return c+d*r+[0,y,0],norme(no[nu[i]].mean(0)*[1,.6,1]+d*.5),nu[i[0]]
    for l in range(27):
        m=46
        for a in (np.arange(m)+.5*(l%2))/m*2*np.pi:
            a=(a+np.pi)%(2*np.pi)-np.pi;y=bord(a)-.0105*l
            if y<1.06:continue
            p,o,w=sur(a,y);la=norme(np.cross([0,1,0],o));b=norme(np.cross(o,la));p=p+o*.0052;L=.0092;X=[p+b*L*.55-o*.0026]+[p+la*np.sin(t)*L*1.02-b*(np.cos(t)*L*.95)+o*(.0012-.0012*abs(np.sin(t))) for t in np.linspace(-1.75,1.75,7)]+[p+o*.0024];V_+=X;N_+=[norme(o+.55*(x-p)/L) for x in X];F+=[(n0+8,n0+1+t,n0+2+t) for t in range(6)]+[(n0+8,n0+7,n0),(n0+8,n0,n0+1)];W+=[w]*9;M+=[l%3]*9;n0+=9
    V_,N_,F=np.array(V_),np.array(N_),np.array(F);cr=np.cross(V_[F[:,1]]-V_[F[:,0]],V_[F[:,2]]-V_[F[:,0]]);e=(cr*N_[F].sum(1)).sum(1)<0;F[e]=F[e][:,::-1];j,w=quatre(B['w'][np.array(W)]);t=np.zeros((n0,4));t[:,1]=(.75+.12*np.array(M))*65535;t[:,3]=joyaux.PERLE*65535
    return dict(v=V_,n=N_,uv=np.full((n0,2),300/65535),j=j,w=w,t=t,vi=np.zeros((n0,4)),lod=[F,F,F[::2]]),F
FORMES=['cligne','machoire','sourire','ou','large','serre','dents','leve','fronce']
ONGLES=None
def quatre(w):
    i=np.argsort(-w,1)[:,:4];q=np.take_along_axis(w,i,1);q=q/np.maximum(q.sum(1,keepdims=True),1e-9);b=np.floor(q*255).astype(int);b[:,0]+=255-b.sum(1);return np.where(b>0,i,0),b
def simplifier(v,n,uv,f,cible,fixes=None,bord=0):
    """comme simpl, mais certains points ne bougent pas"""
    import ctypes
    if len(f)<=cible:return f
    f=np.ascontiguousarray(f.astype('u4'));at=np.ascontiguousarray(np.c_[n,uv*2].astype('f4'));out=np.zeros(f.size,'u4');p=np.ascontiguousarray(v.astype('f4'));w=np.array([.25]*3+[.4]*2,'f4');lk=None if fixes is None else np.ascontiguousarray(fixes.astype('u1'))
    k=SIMP(out.ctypes.data,f.ctypes.data,f.size,p.ctypes.data,len(p),12,at.ctypes.data,20,w.ctypes.data,5,None if lk is None else lk.ctypes.data,int(cible)*3,.25,bord,None);return out[:k].reshape(-1,3).astype(int)
def alleger_nez(te,R,tu,F,garde=5200):
    """la maille serrée qui a servi à sculpter le nez : on ne garde que les triangles qui portent une courbe"""
    z=np.zeros(len(te['v']),bool);z[te['zone']]=True;i=R['id'];k=(i<len(z))&z[np.minimum(i,len(z)-1)];d=k[F].all(1);return np.r_[F[~d],simplifier(R['v'],R['n'],tu,F[d],garde,bord=1)]
def ongles():
    """les faces des ongles, lues sur la planche d'origine"""
    global ONGLES
    if ONGLES is None:
        a=np.asarray(Image.open('/tmp/mh3/anny/data/mpfb2/textures/mpfb_fingernails.jpg').convert('L')).astype(float)/255;q=B['vt'][B['ft']].mean(1);H=a.shape[0];k=a[np.clip(((1-q[:,1])*H).astype(int),0,H-1),np.clip((q[:,0]*H).astype(int),0,H-1)];ONGLES=k>.5;print('ongles',ONGLES.sum(),a.min(),a.max())
    return ONGLES
def chair(n,t,robe_haute):
    """toute la peau visible. Rend les pièces et la table des expressions"""
    v=t['v'];Fq=B['f'];no=nrm(v,tri(Fq),*souder(v));y=v[Fq][:,:,1];cache=(y.min(1)>.90)&(y.max(1)<1.12)&(abs(v[Fq][:,:,0]).max(1)<.24)
    if not robe_haute:cache&=False
    if n in EAU:cache=(y.min(1)<1.045)&(abs(v[Fq][:,:,0]).max(1)<.30)
    ga=~cache;tete_=(y.min(1)>1.452)&(abs(v[Fq][:,:,0]).max(1)<.125);f_d=Fq[DEDANS];uv0=depliage(t['vu'])
    P=dict(v=[],n=[],uv=[],id=[],z=[],rose=[]);FF=[];k0=0
    def piece(fq,uv,z):
        nonlocal k0
        f=tri(fq);u,i=np.unique(f,return_inverse=True);P['v'].append(v[u]);P['n'].append(no[u]);P['uv'].append(uv[u] if uv.ndim>1 else np.tile(uv,(len(u),1)));P['id'].append(u);P['z'].append(np.full(len(u),z));FF.append(i.reshape(-1,3)+k0);k0+=len(u)
    # la tête, fendue derrière
    fh=Fq[ga&tete_&~DEDANS];u_=uv0[fh][:,:,0];cr=(u_.max(1)-u_.min(1))>.5;piece(fh[~cr],uv0,.5)
    a=uv0.copy();a[:,0]=np.where(a[:,0]<.5,a[:,0]+1,a[:,0]);a[:,0]=np.minimum(a[:,0],.9995);piece(fh[cr],a,.5)
    piece(f_d,np.array(PAL['gorge']),.5)
    # le corps : le même teint, un peu plus rose aux doigts, aux coudes et aux genoux
    ax=abs(v[:,0]);ro=.55*np.exp(-((ax-.392)/.035)**2)*np.clip((-v[:,2]-.05)/.02,0,1)*(v[:,1]>1.3)+(B['rose_m'] if 'rose_m' in B else .5*np.clip((ax-.735)/.05,0,1))+.35*np.exp(-((v[:,1]-.49)/.05)**2)*(v[:,2]>.02)+.45*np.clip((.05-v[:,1])/.05,0,1)
    fb=Fq[ga&~tete_&~DEDANS];on=ongles()[ga&~tete_&~DEDANS];piece(fb[~on],PAL['corps'](ro),.42);piece(fb[on],np.array(PAL['ongle']),.42)
    piece(B['g_helper-tongue'],np.array(PAL['langue']),.5)
    R={k:np.concatenate(a) for k,a in P.items() if a};
    for g in('g_helper-tongue',):
        k=np.isin(R['id'],np.unique(B[g]));R['n'][k]=nrm(v,tri(B[g]),*souder(v))[R['id'][k]]
    jam=(R['z']<.45)&(R['v'][:,1]<1.0)&(abs(R['v'][:,0])<.30);R['z'][jam]=.36
    R['j'],R['w']=quatre(B['w'][R['id']]);return R,FF,no
def dents(t):
    """deux arcades lisses, en retrait derrière les lèvres ; celle du bas suit la mâchoire"""
    v=t['v'];F=B['f'];r=np.intersect1d(np.unique(F[DEDANS]),np.unique(F[~DEDANS]));r=r[abs(v[r,0])<.03];c=r[abs(v[r,0])<.006];y0=v[c,1].mean();z0=v[c,2].max()-.0052;V_=[];N_=[];U_=[];F_=[];DE=[];OC=[];n0=0;nx=25
    for bas,(ya,yb_,dz) in enumerate(((.0082,-.0012,0.),(-.0100,-.0020,-.0022))):
        for i in range(3):
            for x in np.linspace(-.024,.024,nx):
                h=i/2;V_.append([x,y0+ya+(yb_-ya)*h,z0+dz-15.*x*x+(0 if bas else .0006)*h]);N_.append(norme(np.array([30*x,.05*(1 if bas else -1),1.])));U_.append(UD(np.array([abs(x)]),np.array([h]))[0]);OC.append(.18+.75*lis(abs(x),.008,.023)+.15*(1-h))
        g=(np.arange(2)[:,None]*nx+np.arange(nx-1)).ravel()+n0;f=np.r_[np.c_[g,g+nx,g+1],np.c_[g+1,g+nx,g+nx+1]];F_.append(f if not bas else f[:,::-1]);n0+=3*nx
    V_=np.array(V_);li=DB[np.argsort(-v[DB,2])[:12]];li2=DH[:1];DE=np.zeros((len(V_),len(FORMES),3));dv=t['U']['machoire']
    # la mâchoire tourne : on lit son mouvement sur les dents du corps et on l'applique d'un bloc
    A=np.c_[v[DB],np.ones(len(DB))];M=np.linalg.lstsq(A,dv[DB],rcond=None)[0];b=V_[3*nx:];DE[3*nx:,FORMES.index('machoire')]=np.c_[b,np.ones(len(b))]@M
    return dict(v=V_,n=np.array(N_),uv=np.array(U_),f=np.concatenate(F_),de=DE,oc=np.clip(OC,0,1))
def cils2(t,g,n=46):
    """des cils fins et recourbés, plantés sur le bord de la paupière du haut ; fermés, ils pointent vers le bas"""
    V_=[];F=[];N=[];DE=[];k0=0;v=t['v'];U=t['U']
    for sg,(c,r) in zip((1,-1),t['O']):
        i=ME[f'h{sg}'];i=i[np.argsort(v[i,0]*sg)];p=v[i];l=np.r_[0,np.cumsum(np.linalg.norm(np.diff(p,axis=0),axis=1))];l/=l[-1]
        for q in range(n):
            u=.10+.90*(q+.5+g.uniform(-.35,.35))/n;it=lambda A:np.array([np.interp(u,l,A[i][:,k]) for k in range(3)]);P=it(v);de={e:it(U[e]) for e in FORMES};L=(.0036+.0036*lis(u,.1,.8))*g.uniform(.72,1.12);o=norme(P-c);d=norme(np.array([sg*(-.30+1.15*u)+g.uniform(-.10,.10),.10,1.0]));la=norme(np.cross(d,[0,1,0]));e_=.00031 if t['n'] in('thetis','glauce','galatee','cymodoce','doris','thalie') else .00019
            for k_,(a,b,w) in enumerate(((-.04,0,1.),(.34,.04,.95),(.70,.20,.75),(1.0,.46,.12))):
                X=P+o*.0004+d*L*a+np.array([0,L*b,0]);bas=np.array([0,-L*(a*.55+b*1.25),-L*a*.18])
                for s in(-1,1):V_.append(X+la*e_*w*s);N.append(norme(o+[0,.8,.3]));DE.append([de[e]+(bas if e=='cligne' else 0) for e in FORMES])
                if k_<3:F+=[(k0,k0+1,k0+2),(k0+2,k0+1,k0+3)]
                k0+=2
        if t['n'] in('thetis','glauce','galatee','cymodoce','doris','thalie'): # au pied des cils, un trait continu : de plus loin qu'un cil ne se voit, l'œil garde son bord sombre
            for q,u in enumerate(np.linspace(.04,1.,27)):
                it=lambda A:np.array([np.interp(u,l,A[i][:,k]) for k in range(3)]);P=it(v);de={e:it(U[e]) for e in FORMES};L=.0036+.0036*lis(u,.1,.8);o=norme(P-c);d=norme(np.array([sg*(-.30+1.15*u),.10,1.0]));gr=(.35+.65*lis(u,0.,.45))*(1-.55*lis(u,.93,1.))
                for a,h in((-.05,-.00015),(.26,.00085*gr)):
                    X=P+o*.00045+d*L*a+np.array([0,h,0]);bas=np.array([0,-max(0,a)*L*.55-max(0,h)*2.0,-L*max(0,a)*.18]);V_.append(X);N.append(norme(o+[0,.8,.3]));DE.append([de[e]+(bas if e=='cligne' else 0) for e in FORMES])
                if q<26:F+=[(k0,k0+1,k0+2),(k0+2,k0+1,k0+3)]
                k0+=2
    m=len(V_);return dict(v=np.array(V_),f=np.array(F),n=np.array(N),de=np.array(DE))
def bretelles(v,no,fb,x0=.118,la=.0128,m=22):
    """deux rubans d'or, du décolleté au dos, posés sur l'épaule"""
    nu=np.unique(fb);q=v[nu];k=(abs(q[:,0]-x0)<.014)&(q[:,1]>1.30);a=q[k];c=np.array([1.345,-.022]);an=np.arctan2(a[:,2]-c[1],a[:,1]-c[0]);r=np.hypot(a[:,2]-c[1],a[:,1]-c[0]);th=np.linspace(1.15,-1.45,m);R=np.array([np.percentile(r[abs(an-t)<.16],92) if (abs(an-t)<.16).any() else np.nan for t in th]);R=np.interp(np.arange(m),np.where(~np.isnan(R))[0],R[~np.isnan(R)])
    for _ in range(3):R[1:-1]=(R[:-2]+2*R[1:-1]+R[2:])/4
    V_=[];N_=[];F=[];W=[];arb=cKDTree(q);n0=0
    for sg in(1,-1):
        for i,t in enumerate(th):
            d=np.array([0,np.cos(t),np.sin(t)]);pc=np.array([x0,c[0],c[1]])+d*(R[i]+.0045);_,w=arb.query(pc);_,wm=arb.query(pc*[sg,1,1]);nn=no[nu[w]]*[1,1,1];nn=norme(nn*.5+d)
            for e in(-1,-.33,.33,1):X=pc+np.array([1,0,0])*e*la/2;h=arb.query(X,k=4)[1];pr=q[h].mean(0);X=X-nn*min(max((X-pr)@nn-.0035,-.004),.010);V_.append(X*[sg,1,1]);N_.append(nn*[sg,1,1]);W.append(nu[wm])
        g=np.arange(m-1)[:,None]*4+np.arange(3)+n0;a_,b_,c_,d_=g.ravel(),g.ravel()+1,g.ravel()+4,g.ravel()+5;f=np.r_[np.c_[a_,b_,c_],np.c_[b_,d_,c_]];F.append(f if sg>0 else f[:,::-1]);n0+=m*4
    V_=np.array(V_);N_=np.array(N_);F=np.concatenate(F);cr=np.cross(V_[F[:,1]]-V_[F[:,0]],V_[F[:,2]]-V_[F[:,0]]);e=(cr*N_[F].sum(1)).sum(1)<0;F[e]=F[e][:,::-1];j,w=quatre(B['w'][W]);N0=len(V_);t=np.zeros((N0,4));t[:,0]=2/8*65535;t[:,1]=65535;i=np.argmin(abs(th));e0=F[(np.arange(len(F))//6)%1==0]
    return dict(v=V_,n=N_,uv=np.full((N0,2),.5),j=j,w=w,t=t,vi=np.zeros((N0,4)),lod=[F,F,F[:0]]),np.array([x0,c[0],c[1]])+np.array([0,np.cos(th[i]),np.sin(th[i])])*(R[i]+.006),W[i*4+1],W[m*4+i*4+1]
def encolure(p):
    x=abs(p[:,0]);d=1-lis(p[:,2],-.020,.020);y=(1.306+.70*x+4.2*x*x)*(1-d)+(1.128+22*x*x)*d;e=(y-p[:,1])/np.sqrt(1+((.70+8.4*x)*(1-d)+44*x*d)**2);e=np.maximum(e,x-.112);return np.minimum(e,np.hypot(x-.195,p[:,1]-1.445)-.071)
def lisser_buste(v,F):
    """sous une étoffe tendue, le buste reste une courbe douce : aucune pointe"""
    from scipy.sparse import coo_matrix
    N=len(v);A=coo_matrix((np.ones(len(F)*6),(np.r_[F[:,0],F[:,1],F[:,2],F[:,1],F[:,2],F[:,0]],np.r_[F[:,1],F[:,2],F[:,0],F[:,0],F[:,1],F[:,2]])),(N,N)).tocsr();A.data[:]=1;dg=np.maximum(np.asarray(A.sum(1)).ravel(),1)
    for s in(-1,1):
        k=np.unique(F);k=k[(v[k,0]*s>.03)&(v[k,0]*s<.15)&(v[k,1]>1.14)&(v[k,1]<1.34)];b=k[v[k,2].argmax()];w=(1-lis(np.linalg.norm(v-v[b],axis=1),.016,.042))[:,None];z0=v[b].copy()
        for _ in range(60):v+=.6*w*((A@v)/dg[:,None]-v)
        print('buste',np.round(z0,3),'recul mm',round(float((z0-v[b])[2]*1000),1))
def membrane(v,F):
    """l'étoffe ne moule pas : du décolleté à la ceinture elle va d'un relief à l'autre comme une toile tendue, toujours au-dessus du corps"""
    from scipy.sparse import coo_matrix
    F=F[(v[F][:,:,1].min(1)>1.0)&(v[F][:,:,1].max(1)<1.47)&(abs(v[F][:,:,0]).max(1)<.20)];N=len(v);A=coo_matrix((np.ones(len(F)*6),(np.r_[F[:,0],F[:,1],F[:,2],F[:,1],F[:,2],F[:,0]],np.r_[F[:,1],F[:,2],F[:,0],F[:,0],F[:,1],F[:,2]])),(N,N)).tocsr();A.data[:]=1;dg=np.asarray(A.sum(1)).ravel();w=((lis(v[:,1],1.05,1.10)*(1-lis(v[:,1],1.285,1.345))*(1-lis(abs(v[:,0]),.125,.165)))*(dg>0))[:,None];dg=np.maximum(dg,1);s=v.copy()
    for _ in range(260):
        s+=.7*w*((A@s)/dg[:,None]-s);g=np.cross(s[F[:,1]]-s[F[:,0]],s[F[:,2]]-s[F[:,0]]);n=np.zeros_like(s)
        if _%4==3:
            for q in range(3):np.add.at(n,F[:,q],g)
            n=norme(n);s+=n*np.maximum(((v-s)*n).sum(1),0)[:,None]
    g=np.cross(s[F[:,1]]-s[F[:,0]],s[F[:,2]]-s[F[:,0]]);n=np.zeros_like(s)
    for q in range(3):np.add.at(n,F[:,q],g)
    for _ in range(3):n=norme(n+.8*(A@n)/dg[:,None])
    print('toile mm',np.round(np.percentile(np.linalg.norm(s-v,axis=1)[w[:,0]>.5]*1e3,[50,90,100]),1));return s,norme(n),w
def coller(R,v,no,fb):
    """au bord du décolleté, l'étoffe quitte ses plis et se couche sur la peau : un bord net, d'un seul trait ; jusqu'à la ceinture elle reste tendue, sans plis qui se croisent"""
    vs,ns,ws=membrane(v,fb);no=norme(no*(1-ws)+ns*ws);v=vs
    nu=np.unique(fb);a=cKDTree(v[nu]);P=R['v'];k=np.where((P[:,1]>1.10)&(P[:,1]<1.50))[0];e=encolure(P[k]);f=np.maximum(1-lis(abs(e),.022,.060),lis(P[k][:,1],1.285,1.335));f=np.maximum(f,.97*lis(P[k][:,1],1.10,1.15));k=k[f>0];f=f[f>0];d,i=a.query(P[k],k=8);w=1/(d+2e-3)**2;w/=w.sum(1,keepdims=True);pr=(v[nu[i]]*w[...,None]).sum(1);nr=norme((no[nu[i]]*w[...,None]).sum(1));h=((P[k]-pr)*nr).sum(1);P[k]-=nr*(np.clip(h-.0048,-.03,.05)*f)[:,None];R['n'][k]=norme(R['n'][k]*(1-.97*f)[:,None]+nr*(.97*f)[:,None]);R['t'][k,1]=np.maximum(R['t'][k,1],0)+(65535.-R['t'][k,1])*.85*f;print('décolleté',len(k),np.round(np.percentile(h*1e3,[10,50,90]),1));return R
def assembler(m,b,n):
    L=lambda k:lire(m,b,EAU.get(n,n)+k);p=L('_p').reshape(-1,4)[:,:3]/32767*3.2;nn=L('_n').reshape(-1,4)[:,:3]/127.;t=L('_t').reshape(-1,4);uv=L('_u').reshape(-1,2)/65535.;j=L('_j').reshape(-1,4);w=L('_w').reshape(-1,4);vi=L('_v').reshape(-1,4);I=[L(f'_i{l}').reshape(-1,3).astype(int) for l in range(3)];cl=np.round(t[:,0]/65535*8).astype(int);cl[t[:,2]>20000]=9
    garde=(cl!=4)&(cl!=9)&(cl!=1)&~((cl==0)&(p[:,1]>1.66));vers=np.cumsum(garde)-1;I=[vers[f[garde[f].all(1)]] for f in I];c=cl[garde];P=dict(v=p[garde],n=nn[garde],uv=uv[garde],j=j[garde],w=w[garde],t=t[garde].astype(float),vi=vi[garde]);f0=I[0];cf=c[f0[:,0]]
    te=fabriquer(n);v=te['v']
    if n in EAU:
        nq=nrm(v,tri(B['f']),*souder(v));k_=lis(abs(v[:,0]),.10,.20)*(1-lis(abs(v[:,0]),.60,.68))*(v[:,1]>1.25);v[:]=v+nq*(k_*EPAIS[n])[:,None]
    lisser_buste(v,tri(B['f'][~DEDANS]));haute=P['v'][(c==2)][:,1].max()>1.45;R,FF,noB=chair(n,te,haute);fb=tri(B['f'][~DEDANS]);corps=(v,noB,fb[(v[fb][:,:,1].max(1)<1.53)]);tout=(v,noB,fb)
    if n in EAU:Ro,g_=corselet(v,noB,fb);garde_=np.zeros((0,3),int)
    else:
        fr=f0[(cf==2)|(cf==3)];x_=P['v'][fr];fr=fr[~((x_[:,:,1].max(1)>1.415)&(abs(x_[:,:,0]).min(1)>.080))];u,inv=np.unique(fr,return_inverse=True);Ro,g_=etoffer({k:a[u] for k,a in P.items()},inv.reshape(-1,3),corps);k_=np.unique(g_);ve=np.zeros(len(Ro['v']),int);ve[k_]=np.arange(len(k_));Ro={k:a[k_] for k,a in Ro.items()};g_=ve[g_];Ro['lod']=[g_,simpl(Ro['v'],Ro['n'],Ro['uv'],g_,1900,2),simpl(Ro['v'],Ro['n'],Ro['uv'],g_,560,2)]
        o_=V.ombre(Ro['v'],Ro['n'],g_,corps);o_=V.etaler(o_,g_,3);Ro['t'][:,1]=(1-np.clip((o_-.12)/.70,0,1))*65535;Ro=V.redresser(Ro);g_=Ro['lod'][0];Ro=coller(Ro,v,noB,fb)
    # les bijoux : chaque perle se pose sur la nouvelle peau
    bij=(c==0);I=[x[bij[x[:,0]]] for x in I];from scipy.sparse import coo_matrix;from scipy.sparse.csgraph import connected_components as cc
    f=I[0];N0=len(P['v']);id_,nn_=souder(P['v']);g=id_[f];_,lab=cc(coo_matrix((np.ones(len(f)*2),(np.r_[g[:,0],g[:,1]],np.r_[g[:,1],g[:,2]])),shape=(nn_,nn_)),directed=False);lab=lab[id_];arb=cKDTree(v[np.unique(fb)]);nu=np.unique(fb);lo=v[nu];lo=lo[(lo[:,0]>.060)&(lo[:,1]>1.597)&(lo[:,1]<1.66)];lobe=lo[lo[:,1].argsort()[:4]].mean(0)+[.0025,.002,0];Br,fib,fw,fwm=bretelles(v,noB,fb)
    retire=np.zeros(len(P['v']),bool)
    # les bijoux d'avant s'en vont, sauf la ceinture ; les neufs sont posés sur la nouvelle peau
    cei=None
    for k in np.unique(lab[np.unique(f)]):
        q=np.where((lab==k)&bij)[0];x=P['v'][q];ce=x.mean(0)
        if np.ptp(x[:,0])>.15 and .95<ce[1]<1.28:
            e=q[np.argsort(-P['v'][q,2])[:6]];c_=P['v'][e].mean(0);c_[0]=0;w0=np.zeros(22);np.add.at(w0,P['j'][e[0]].astype(int),P['w'][e[0]]/255.)
            if cei is None or c_[2]>cei[0][2]:cei=(c_+[0,0,.003],np.array([0,.10,1.]),w0)
        else:retire[q]=True
    I=[x[~retire[x[:,0]]] for x in I];Pe=None;e0=np.zeros((0,3),int)
    fi=[(fib*[sg,1,1],norme(noB[w_]+np.array([0,.2,.5])),B['w'][w_]) for sg,w_ in((1,fw),(-1,fwm))] if haute else []
    J_=joyaux.parer(n,v,noB,np.unique(fb),B['w'].astype(float),lobe,fi,cei);J_=piece(J_['v'],J_['n'],J_['f'],None,J_['w'],J_['m'],J_['g']);J_['lod']=[J_['f'],simpl(J_['v'],J_['n'],J_['uv'],J_['f'],len(J_['f'])//7,0),e0];print(n,'bijoux',len(J_['v']),len(J_['f']))
    P['lod']=[e0,e0,e0] if n in EAU else I
    if haute:Q0=Br
    # les cheveux, plantés sur le nouveau crâne
    fh=tri(B['f'][~DEDANS]);fh=fh[(v[fh][:,:,1].min(1)>1.45)&(abs(v[fh][:,:,0]).max(1)<.12)];from peau3 import reperes,ligne as lg_;L_=reperes(te);H,C=ch.coiffer(n,v,fh,[tout,(Ro['v'],Ro['n'],g_)],ligne=lambda x:lg_(n,L_,x,0*x+.05));Co=porter(n,C,H[0]);print(n,'coiffe',len(Co['v']),'cheveux',[len(h['v']) for h in H],'robe',len(Ro['v']),'peau',len(R['v']));Co['lod']=[Co['f'],simpl(Co['v'],Co['n'],Co['uv'],Co['f'],max(260,len(Co['f'])//7),0),simpl(Co['v'],Co['n'],Co['uv'],Co['f'],70,0)]
    # la peau : expressions, ombre des plis, trois finesses
    g=np.random.default_rng(4);ci=cils2(te,g);dt=dents(te);nl=len(ci['v']);ci=dict(v=np.r_[ci['v'],dt['v']],f=ci['f'],n=np.r_[ci['n'],dt['n']],de=np.r_[ci['de'],dt['de']]);ns=len(R['v']);Fs=np.concatenate(FF)
    De=np.stack([te['U'][e][R['id']] for e in FORMES],1);bouge=(np.abs(De)>4e-5).any((1,2))
    Np=[]
    for e in FORMES:x=nrm(v+te['U'][e],tri(B['f']),*souder(v));Np.append((x-noB)[R['id']]*(R['z']>.4)[:,None]*(R['id']<len(noB))[:,None])
    Np=np.stack(Np,1);bouge|=(np.abs(Np)>.03).any((1,2));De=np.concatenate([De,ci['de']]);Np=np.concatenate([Np,np.zeros_like(ci['de'])]);bouge=np.r_[bouge,np.ones(len(ci['v']),bool)]
    cle=np.round(np.c_[De.reshape(len(De),-1)*2e4,Np.reshape(len(De),-1)*50]).astype(int);li=np.where(bouge)[0];_,pr,iv=np.unique(cle[li],axis=0,return_index=True,return_inverse=True);num=np.full(len(De),-1);num[li]=iv.ravel();Dt,Nt=De[li[pr]],Np[li[pr]];ec=np.abs(Dt).max((0,2))+1e-6;M=np.zeros(Dt.shape[:2]+(8,),'u1')+128;M[...,:3]=np.round(Dt/ec[None,:,None]*127)+128;M[...,3:6]=np.clip(np.round(Nt*64),-127,127)+128
    o1=creux_nez(te,v,noB,creux);o2=V.ombre(v[:len(noB)],noB,np.zeros((0,3),int),(Ro['v'],Ro['n'],g_)) if 0 else 0*o1
    t_=np.zeros((ns,4));t_[:,:2]=np.clip(R['uv'],0,1)*65535;t_[:,2]=R['z']*65535;k=R['id']<len(noB);t_[k,3]=np.clip((o1[R['id'][k]]-.22)/.55,0,1)*65535;mn=k.copy();mn[k]=(B['w'][R['id'][k]][:,[9,13]].max(1)>.3)&(R['z'][k]<.45);t_[mn,3]=np.clip((.97-B['ombre_m'][R['id'][mn]])*1.05,0,.80)*65535;vie=np.zeros((ns,4));a=num[:ns];vie[a>=0]=np.c_[a[a>=0]%128,a[a>=0]//128,0*a[a>=0],np.full((a>=0).sum(),8)]
    tu=R['uv'];haut=R['z']>.45;fx=haut|((R['v'][:,1]>1.37)&(abs(R['v'][:,0])<.16));ht=haut[Fs].all(1)
    # LOD 0 : le visage entier, le reste allégé ; 1 et 2 : le visage garde la plus grosse part
    l0=np.r_[alleger_nez(te,R,tu,Fs[ht]),simplifier(R['v'],R['n'],tu,Fs[~ht&mn[Fs].all(1)],4700,bord=1),simplifier(R['v'],R['n'],tu,Fs[~ht&~mn[Fs].all(1)],5200,fixes=fx|mn)];l1=np.r_[simplifier(R['v'],R['n'],tu,l0[haut[l0].all(1)],1700,bord=1),simplifier(R['v'],R['n'],tu,l0[~haut[l0].all(1)],1100,bord=1)];l2=np.r_[simplifier(R['v'],R['n'],tu,l1[haut[l1].all(1)],420,bord=1),simplifier(R['v'],R['n'],tu,l1[~haut[l1].all(1)],330,bord=1)]
    S=dict(v=R['v'],n=R['n'],uv=np.full((ns,2),300/65535),j=R['j'],w=R['w'],t=t_,vi=vie,lod=[l0,l1,l2])
    nc=len(ci['v']);tc=np.zeros((nc,4));tc[:,0]=32768;tc[:,1]=.12*65535;tc[nl:]=np.c_[dt['uv']*65535,np.full(nc-nl,.5*65535),dt['oc']*65535];fd=dt['f']+nl;a=num[ns:];Ci=dict(v=ci['v'],n=ci['n'],uv=np.r_[np.tile([30.5/64,.05],(nl,1)),np.full((nc-nl,2),300/65535)],j=np.tile([5,0,0,0],(nc,1)),w=np.tile([255,0,0,0],(nc,1)),t=tc,vi=np.c_[a%128,a//128,0*a,np.full(nc,8)],lod=[np.r_[ci['f'],fd],np.r_[ci['f'][((np.arange(len(ci['f']))//6)%3==0)|(ci['f'].max(1)-ci['f'].min(1)>3)|np.isin(np.arange(len(ci['f'])),np.r_[276:328,604:656]*(len(ci['f'])==656))],fd],e0])
    # les yeux : deux globes parfaits
    o=np.array(te['O'][0][0]);ye=[]
    for sg in(1,-1):q,f_,uo=globe(o*[sg,1,1],te['O'][0][1]);nq=len(q);to=np.zeros((nq,4));to[:,0]=(.5+uo[:,0]/6)*65535;to[:,1]=(.5+uo[:,1]/6)*65535;to[:,2]=.56*65535;ye.append(dict(v=q,n=norme(q-o*[sg,1,1]),uv=np.full((nq,2),300/65535),j=np.tile([5,0,0,0],(nq,1)),w=np.tile([255,0,0,0],(nq,1)),t=np.clip(to,0,65535),vi=np.tile([0,0,0,2],(nq,1)),lod=[f_,simplifier(q,norme(q-o*[sg,1,1]),uo*0,f_,150,bord=1),simplifier(q,norme(q-o*[sg,1,1]),uo*0,f_,40,bord=1)]))
    Q=[P,Ro,J_]+([Q0] if haute else [])+([Pe] if Pe else [])+[S]+ye+[Ci,Co]
    if n in EAU:k_=(H[0]['so'][H[0]['f']]<.5).all(1);H[0]['f']=H[0]['f'][k_] # de près, ses cheveux sont dessinés brin par brin (chevelure.js) : il ne reste que le fond
    for l in range(3):M_=V.meches(H[l]);M_['lod']=[e0,e0,e0];M_['lod'][l]=M_['f'];Q.append(M_)
    n0=0;X={k:[] for k in('v','n','uv','j','w','t','vi')};J=[[],[],[]]
    for q in Q:
        for k in X:X[k].append(q[k])
        for l in range(3):J[l].append(np.asarray(q['lod'][l]).astype(int).reshape(-1,3)+n0)
        n0+=len(q['v'])
    X={k:np.concatenate(a) for k,a in X.items()};J=[np.concatenate(x) for x in J];tt=np.concatenate([x.ravel() for x in J]);_,pr=np.unique(tt,return_index=True);od=tt[np.sort(pr)];ve=np.zeros(n0,int);ve[od]=np.arange(len(od));J=[ve[x] for x in J];X={k:a[od] for k,a in X.items()};n0=len(od);assert n0<65536,(n,n0)
    pp=np.zeros((n0,4),'i2');pp[:,:3]=np.round(X['v']/3.2*32767);nq=np.zeros((n0,4),'i1');nq[:,:3]=np.round(norme(X['n'])*127);print(n,n0,[len(x) for x in J],'peau',[len(x) for x in S['lod']],'robe',len(g_),'cheveux',len(H[0]['f']),'expressions',M.shape,flush=True)
    mg=[np.r_[v[ME['h1']],v[ME['h-1']]],np.r_[v[ME['b1']],v[ME['b-1']]]];fu=Fs[(R['z'][Fs]==.5).all(1)&(tu[Fs][:,:,1].max(1)<HT+.001)];te['nar']=te['narv'][np.minimum(R['id'],len(te['narv'])-1)];I_,mk=peindre(te,R['v'],fu,tu,CHV[n],mg)
    return dict(_p=pp,_n=nq,_u=np.round(np.clip(X['uv'],0,1)*65535).astype('u2'),_j=X['j'].astype('u1'),_w=np.clip(X['w'],0,255).astype('u1'),_t=np.round(np.clip(X['t'],0,65535)).astype('u2'),_v=np.round(np.clip(X['vi'],-127,127)).astype('i1'),_i0=J[0].astype('u2'),_i1=J[1].astype('u2'),_i2=J[2].astype('u2'),_m=M.reshape(-1)),dict(expr=[round(float(x),6) for x in ec],o=[round(float(x),5) for x in o],peau=I_,levre=round(float(te['Q'][[13,14],1].mean()),5),haute=bool(haute))
def refaire(noms):
    git=lambda f:subprocess.check_output(['git','-C',D,'show',f'{V.ORIGINE}:troie/donnees/{f}'])
    m0=json.loads(git('nymphes.json'));b0=git('nymphes.bin');m=json.load(open(D+'nymphes.json'));b=open(D+'nymphes.bin','rb').read();BB=bytearray();TB={};Te={}
    def met(k,a):
        while len(BB)%4:BB.append(0)
        TB[k]=[len(BB),int(a.size),NT[a.dtype.str[1:]]];BB.extend(a.tobytes())
    from multiprocessing import get_context
    with get_context('fork').Pool(4) as po:Rz=dict(zip(noms,po.starmap(assembler,[(m0,b0,n) for n in noms])))
    for n in noms:
        if n not in m['types']:m['types'][n]=dict(m['types'][EAU[n]])
    for n in m['types']:
        if n in noms:
            R,z=Rz[n]
            for k,a in R.items():met(n+k,a)
            m['types'][n].update(sommets=len(R['_p']),expr=z['expr']);m['types'][n].pop('nue',0);m['types'][n].pop('ourlet',0);n in OURLET and m['types'][n].update(ourlet=OURLET[n]);z['haute'] or m['types'][n].update(nue=2 if n in EAU else 1);Te['H_'+n]=dict(rig='f',sc=0,ton=[round(float(x),4) for x in TEINT[n]],meches=False,iris=IRIS[n],levre=z['levre'],o=z['o']);Image.fromarray(z['peau']).save(D+f'tetes/H_{n}-peau.webp',quality=90,method=6)
        else:
            for k in [k for k in m['table'] if k.startswith(n+'_')]:met(k,lire(m,b,k))
    for k in m['table']:
        if k not in TB and k.rsplit('_',1)[0] not in noms:met(k,lire(m,b,k))
    m['table']=TB;open(D+'nymphes.bin','wb').write(bytes(BB));json.dump(m,open(D+'nymphes.json','w'),separators=(',',':'));Tn=json.load(open(D+'tetes.json'));Tn.update(Te);json.dump(Tn,open(D+'tetes.json','w'),separators=(',',':'));print('nymphes.bin',round(len(BB)/1e6,2),'Mo')
if __name__=="__main__":refaire(sys.argv[1:])
