# 6. L'homme en armes : peau, cuirasse de bronze modelée sur le torse, corselet de lin, tunique, ptéryges, jambières, brassards, sandales, baudrier
import sys,pickle; sys.path.insert(0,'/tmp/pj')
import bpy,numpy as np
from cuisson import *; import bijoux as bj
from scipy.spatial import cKDTree,ConvexHull
from scipy.interpolate import LinearNDInterpolator
from scipy.ndimage import gaussian_filter,median_filter,distance_transform_edt
from PIL import Image,ImageDraw
T=2048;O_='/home/user/game/troie/donnees/'
bpy.ops.wm.read_factory_settings(use_empty=True)
d=np.load('h.npz');bv=d['v'].astype(float);bf=d['f'];bw=d['w'].astype(float);bw/=bw.sum(1,keepdims=True);ut=np.unique(bf);K=cKDTree(bv[ut]);bn=normales(bv,tri(bf));B=bv[ut]
g=np.random.default_rng(3);bruit=lambda s,h,w,**k:(lambda a:a/a.std())(gaussian_filter(g.normal(size=(h,w)),s,mode='wrap'))
def poids(p,k=6):
    di,i=K.query(p,k=k);q=1/(di+.004)**2;return (bw[ut][i]*q[:,:,None]).sum(1)/q.sum(1)[:,None]
COUL=np.zeros((T,T,3));REL=np.zeros((T,T,3));REL[...]=[0,0,1];MAT=np.zeros((T,T,3));MAT[...,1]=.8
srgb=lambda x:np.where(x<=.0031308,x*12.92,1.055*np.maximum(x,1e-9)**(1/2.4)-.055)
def reprendre(y0,y1,x0,x1):
    for nom,A in(('couleur',COUL),('relief',REL),('matiere',MAT)):
        I=np.array(Image.open(O_+f'soldats-{nom}.webp').convert('RGB')).astype(float)/255;s=T//I.shape[0];I=I.repeat(s,0).repeat(s,1) if s>1 else I;A[y0:y1,x0:x1]=I[y0:y1,x0:x1]*(2 if A is REL else 1)-(1 if A is REL else 0)
reprendre(1536,2048,0,2048);reprendre(1024,1280,1024,1280)
R_=dict(peau=(0,0,1024,768),cuir=(1024,0,1024,640),lin=(1024,640,1024,384),jupe=(0,768,1024,384),jamb=(0,1152,384,384),bras=(384,1152,256,256),pter=(640,1152,384,384),cein=(1280,1024,768,64),sangle=(1280,1088,768,64),four=(1280,1152,256,384),tuni=(1536,1152,512,384),semelle=(384,1408,256,128),caleco=(1024,1280,256,256))
def cadre(uv,r):return np.c_[(r[0]+uv[:,0]*r[2])/T,(r[1]+(1-uv[:,1])*r[3])/T]
def peindre(r,col=None,rel=None,mat=None):
    s=slice(r[1],r[1]+r[3]),slice(r[0],r[0]+r[2])
    if col is not None:COUL[s]=srgb(np.clip(col,0,1))
    if rel is not None:REL[s]=rel
    if mat is not None:MAT[s]=mat
def bosse(h,mx,my,force=1.):
    """relief d'un dessin : h en mètres, mx et my = mètres par point"""
    gy,gx=np.gradient(h);n=np.dstack([-gx/mx*force,-gy/my*force,np.ones_like(h)]);return n/np.linalg.norm(n,axis=2,keepdims=True)
def meler(a,b):n=np.dstack([a[...,0]+b[...,0],a[...,1]+b[...,1],a[...,2]*b[...,2]]);return n/np.linalg.norm(n,axis=2,keepdims=True)
# ---------- outils de maillage
def sous(garde):
    F=bf[garde[bf].all(1)];u,inv=np.unique(F,return_inverse=True);return bv[u].copy(),inv.reshape(-1,4),u
def affiner(v,f,n=1):
    o=objet('x',v,f);s=o.modifiers.new('s','SUBSURF');s.levels=s.render_levels=n;dg=bpy.context.evaluated_depsgraph_get();me=o.evaluated_get(dg).to_mesh();V=np.zeros(len(me.vertices)*3);me.vertices.foreach_get('co',V);V=V.reshape(-1,3);V=np.c_[V[:,0],V[:,2],-V[:,1]];F=np.array([list(p.vertices) for p in me.polygons]);bpy.data.objects.remove(o);return V,F
def couper(v,f,val,A=None):
    """garde ce qui a val > 0, en coupant net les triangles du bord"""
    f=tri(f);A=np.zeros((len(v),0)) if A is None else A;V=[*v];Q=[*A];S=[*val];F=[];M={}
    def mi(a,b):
        k=(min(a,b),max(a,b))
        if k not in M:t=val[a]/(val[a]-val[b]);M[k]=len(V);V.append(v[a]+(v[b]-v[a])*t);Q.append(A[a]+(A[b]-A[a])*t)
        return M[k]
    for q in f:
        s=[val[i]>0 for i in q];n=sum(s)
        if n==3:F.append(list(q))
        elif n==1:i=s.index(True);a,b,c=q[i],q[(i+1)%3],q[(i+2)%3];F.append([a,mi(a,b),mi(c,a) if 0 else mi(a,c)])
        elif n==2:i=s.index(False);a,b,c=q[i],q[(i+1)%3],q[(i+2)%3];x,y=mi(a,b),mi(a,c);F+=[[x,b,c],[x,c,y]]
    V=np.array(V);Q=np.array(Q);F=np.array(F);u,inv=np.unique(F,return_inverse=True);return V[u],inv.reshape(-1,3),Q[u]
def bords(f):
    """les bords libres, suivis en lignes fermées"""
    e=np.concatenate([f[:,[0,1]],f[:,[1,2]],f[:,[2,0]]]);k=np.sort(e,1);_,a,c=np.unique(k,axis=0,return_inverse=True,return_counts=True);b=e[c[a.ravel()]==1];N={};[N.setdefault(int(x),int(y)) for x,y in b];L=[]
    while N:
        s=next(iter(N));l=[s];n=N.pop(s)
        while n in N:l.append(n);n=N.pop(n)
        L.append(l)
    return [l for l in L if len(l)>6]
def regulier(P,n):
    P=np.r_[P,P[:1]];s=np.r_[0,np.cumsum(np.linalg.norm(np.diff(P,axis=0),axis=1))];t=np.linspace(0,s[-1],n,endpoint=False);return np.c_[[np.interp(t,s,P[:,k]) for k in range(3)]].T
def piece(v,f,uv,w,cl,s=None,n=None,bud=None):
    f=tri(f);q=dict(v=np.asarray(v,float),f=f,uv=uv,w=w,cl=cl,s=np.zeros(len(v)) if s is None else s);q['n']=normales_soudees(q['v'],f) if n is None else n
    if bud:q['bud']=bud
    return q
def normales_soudees(v,f):
    ids=np.unique(np.round(v*2e4).astype('i8'),axis=0,return_inverse=True)[1].ravel();c=np.cross(v[f[:,1]]-v[f[:,0]],v[f[:,2]]-v[f[:,0]]);n=np.zeros((ids.max()+1,3))
    for k in range(3):np.add.at(n,ids[f[:,k]],c)
    n=n[ids];return n/np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-9)
def sans_bras(W,k=0.):
    W=W.copy();b=[7,8,9,11,12,13];W[:,3]+=W[:,b].sum(1)*(1-k);W[:,b]*=k;return W/W.sum(1,keepdims=True)
def ao(v,f,uv,S_,dist,autres=(),ech=40):
    o=objet('ao_',v,f,uv[f].reshape(-1,2));oo=[objet('a',*a) for a in autres];A=creux(o,S_,ech,dist);[bpy.data.objects.remove(q) for q in(o,*oo)];return np.maximum(A,median_filter(A,7)*.9)
# ---------- le torse : base commune de la cuirasse, du corselet et de la tunique
CZ=-.02
def torse(liss,ep,muscle,bas,niveau=1):
    v,f,_=sous((abs(bv[:,0])<.26)&(bv[:,1]>.86)&(bv[:,1]<1.58)&~((abs(bv[:,0])<.05)&(bv[:,1]>1.55)))
    L=lissage(v,f,22);m=v-L;v=lissage(v,f,liss);v=v+(lissage(m,f,3))*muscle;v,f=affiner(v,f,niveau);n=normales(v,tri(f));return v+n*ep,f
def repousser(v,e):
    for _ in range(2):
        di,i=K.query(v,k=4);b=bv[ut][i];n=bn[ut][i];h=((v[:,None]-b)*n).sum(2).min(1);v=v+n[:,0]*np.maximum(0,e-h)[:,None]
    return v
def angle(v):return np.arctan2(v[:,0],v[:,2]-CZ)
def uv_torse(v,y0,y1):
    th=angle(v);r=np.hypot(v[:,0],v[:,2]-CZ);q=np.maximum(0,.150-r)*np.clip((v[:,1]-1.38)/.06,0,1);return np.c_[th/(2*np.pi)+.5,np.clip((v[:,1]+q*.9-y0)/(y1-y0),0,1)]
def alleger_(v,f,uv,cible):
    """allège la pièce recousue, pour que les deux bords de la couture du dos restent ensemble"""
    _,pr,inv=np.unique(np.round(v*2e4).astype('i8'),axis=0,return_index=True,return_inverse=True);F=inv.ravel()[f];ok=(F[:,0]!=F[:,1])&(F[:,1]!=F[:,2])&(F[:,2]!=F[:,0]);return alleger(v[pr],F[ok],uv[f[ok]].reshape(-1,2),cible)
def coudre(v,f,A,uvf):
    """recopie les sommets de la couture du dos pour que l'image fasse le tour"""
    uv=uvf(v);F=f.copy();V=[*v];U=[*uv];Q=[*A];M={}
    for k,q in enumerate(f):
        u=uv[q,0]
        if u.max()-u.min()>.5:
            for e in range(3):
                if u[e]<.5:
                    i=int(q[e])
                    if i not in M:M[i]=len(V);V.append(v[i]);U.append(uv[i]+[1,0]);Q.append(A[i])
                    F[k,e]=M[i]
    return np.array(V),F,np.array(Q),np.clip(np.array(U),0,1)
def echancrure(v,larg=.166,col=(.088,.110,.050),bas=lambda th:1.0*0+.99):
    """l'encolure, les emmanchures et le bord du bas, d'un seul champ : positif dans la pièce"""
    a=abs(v[:,0]);av=np.clip((v[:,2]+.05)/.05,0,1);ry=col[2]+(col[1]-col[2])*av;yb=1.515;e=np.hypot(a/col[0],np.minimum(v[:,1]-yb,0)/ry)
    enc=(e-1)*.08;y=v[:,1];t=np.clip((y-1.30)/.12,0,1);t=t*t*(3-2*t);li=.255*(1-t)+larg*t;aiss=np.where(y>1.27,li-a,.05);return np.minimum(np.minimum(enc,aiss),y-bas(angle(v)))
def liseres(v,f,w,r,coul,n_=.0,P=None):
    P=P or bj.Parure()
    for l in bords(f):
        p=v[l];L=np.linalg.norm(np.roll(p,-1,0)-p,axis=1).sum();m=max(14,int(L/.026));p=lissage(p,np.array([[k,(k+1)%len(p)] for k in range(len(p))]),2);q=regulier(p,m);_,i=cKDTree(v).query(q);P.tube(q,r,coul,w[i],K=4,ferme=True,dehors=q-np.array([0,q[:,1].mean(),CZ])+1e-4)
    return P
bas_c=lambda th:.991-.019*np.exp(-(th/.8)**2)
sm=lambda a,b,t:(lambda q:q*q*(3-2*q))(np.clip((t-a)/(b-a),0,1))
def ornement(shape,y0,y1):
    """la cuirasse d'apparat, comme les bronzes grecs : soleil sur la poitrine, rinceaux sur les flancs, grecque à la taille, filets perlés au col"""
    h,w=shape;S=3;im=Image.new('L',(w*S,h*S),0);D=ImageDraw.Draw(im);X=lambda th:(th/(2*np.pi)+.5)*w*S;Y=lambda y:(1-(y-y0)/(y1-y0))*h*S;mx=1.02/w/S # mètres par point
    ligne=lambda P,e:D.line([tuple(p) for p in P],fill=255,width=int(e*S),joint='curve')
    def volute(cx,cy,r0,sens,tours,depart,e):
        t=np.linspace(0,1,70);r=r0*(1-.90*t);a=depart+sens*t*tours*2*np.pi;ligne(np.c_[cx+np.cos(a)*r/mx,cy+np.sin(a)*r/mx],e);D.ellipse([cx-3.4*S,cy-3.4*S,cx+3.4*S,cy+3.4*S],fill=255)
    def feuille(x,y,a,L,l):
        t=np.linspace(0,1,12);q=np.sin(np.pi*t**.8)*l;u=np.array([np.cos(a),np.sin(a)]);n=np.array([-u[1],u[0]]);P=[np.array([x,y])+(u*t_*L+n*q_)/mx for t_,q_ in zip(t,q)]+[np.array([x,y])+(u*t_*L-n*q_)/mx for t_,q_ in zip(t[::-1],q[::-1])];D.polygon([tuple(p) for p in P],fill=255)
    n_=18 # rinceau : volutes tour à tour vers le haut et vers le bas, avec leurs feuilles, tout autour du ventre
    for k in range(n_):
        th=(k+.5)/n_*2*np.pi-np.pi;s_=1 if th>0 else -1;d_=1 if k%2==0 else -1;d_*=s_;R_0=.0165;cx,cy=X(th),Y(1.0885+d_*.0025);volute(cx,cy,R_0,s_*d_,2.0,np.pi/2*d_,2.8)
        for a_,L_ in((.62,.015),(-.62,.015),(0,.017)):feuille(cx+np.sin(a_)*.004/mx,cy-d_*(R_0*.98)/mx,-np.pi/2*d_+a_*1.15,L_*.62,.0030)
    for dy in(1.0655,1.1105):t=np.linspace(-np.pi,np.pi,160);ligne(np.c_[X(t),np.full(160,Y(dy))],2.2)
    for cx in(X(0),):
        cy=Y(1.318)
        for k in range(16):a=k*np.pi/8;L=.045 if k%2==0 else .034;feuille(cx+np.cos(a)*.0145/mx,cy+np.sin(a)*.0145/mx,a,L-.012,.0038 if k%2==0 else .0028)
        D.ellipse([cx-.0118/mx,cy-.0118/mx,cx+.0118/mx,cy+.0118/mx],fill=255)
        for k in range(44):a=k*np.pi/22;q=.0505/mx;D.ellipse([cx+np.cos(a)*q-1.8*S,cy+np.sin(a)*q-1.8*S,cx+np.cos(a)*q+1.8*S,cy+np.sin(a)*q+1.8*S],fill=255)
    for s_ in(-1,1): # un filet souligne le pectoral et s'enroule près de l'aisselle
        t=np.linspace(.50,.98,40);ligne(np.c_[X(s_*t),Y(1.300+.036*sm(.55,1.02,t))],2.6);volute(X(s_*.98),Y(1.300+.036*float(sm(.55,1.02,.98))+.0135),.0135,-s_,1.8,np.pi/2,2.6)
    nb=50 # la grecque, juste au-dessus de la ceinture
    for k in range(nb):
        for P in ([(0,0),(0,1),(.78,1),(.78,.30),(.40,.30),(.40,.62)],[(0,0),(1,0)]):
            ligne([(X(((k+u)/nb*2-1)*np.pi),Y(1.036+.0195*v)) for u,v in P],2.5)
    return np.array(im.resize((w,h),Image.LANCZOS)).astype(float)/255
TORSES={}
def muscles(x,y,av):
    """la musculature des cuirasses grecques, en mètres de relief : pectoraux carrés, arc des côtes, carreaux du ventre, flancs, omoplates ; av vaut 1 devant, 0 derrière"""
    x=abs(x);h=np.zeros_like(x)
    yb=1.283+.034*sm(.085,.165,x)-.004*np.exp(-((x-.055)/.03)**2);d=np.minimum(y-yb,x-.006);p=sm(-.001,.011,d);h+=p*(.0100-.0085*sm(1.325,1.455,y))
    w=.060-.006*sm(1.25,1.12,y);q=np.zeros_like(x)
    for lo,hi in((1.222,1.279),(1.171,1.217),(1.114,1.166)):q=np.maximum(q,sm(-.001,.010,np.minimum(np.minimum(x-.0035,w-x),np.minimum(y-lo,hi-y))))
    h+=q*.0052
    ya=1.275-.135*np.clip(x/.150,0,1)**1.7;dehors=sm(w-.001,w+.012,x);h+=.0046*np.exp(-((y-ya)/.0085)**2)*dehors*(1-sm(.150,.175,x))+.0024*sm(.0,.016,y-ya)*dehors*(1-p)*(1-sm(.150,.175,x))
    h+=.0040*sm(.0,.014,np.minimum(x-w-.004,ya-.014-y))*sm(1.085,1.115,y)
    f=(y+.55*(x-.13)-1.18)/.031;h+=.0034*(.5-.5*np.cos(2*np.pi*f))**.7*sm(.112,.135,x)*(1-sm(.170,.190,x))*sm(1.185,1.20,y)*(1-sm(1.275,1.295,y))
    D=np.hypot(x,y-1.318);k=sm(.050,.060,D);h=h*k+.0092*(1-k)
    g=-.0034*np.exp(-(x/.016)**2)*sm(1.06,1.12,y)*(1-sm(1.40,1.46,y))+.0044*sm(.006,.022,x)*(1-sm(.045,.066,x))*(1-sm(1.18,1.27,y));o=np.minimum(x-(.040+.25*(1.42-y)*.6),y-1.262);g+=.0068*sm(.0,.018,o)*(1-sm(1.38,1.45,y))+.0040*sm(0,.014,y-(1.105+.95*x))*(1-sm(1.22,1.30,y))
    return h*av+g*(1-av)
def cuirasse():
    r=R_['cuir'];S_=(r[2],r[3]);y0,y1=.94,1.56;v,f=torse(14,.0140,.0,0,2);y=v[:,1]
    # un tronc d'homme : la taille reste large sous la poitrine
    yy=np.arange(.95,1.56,.01);co=np.array([max([abs(v[(abs(y-q)<.008)&(abs(abs(angle(v))-1.57)<.35),0]).max(initial=0),.10]) for q in yy]);cible=np.interp(yy,[.95,1.03,1.12,1.20,1.27,1.34],[.186,.184,.181,.186,.200,.215]);k=gaussian_filter(np.where(yy<1.33,np.clip(cible/co,1,1.25),1.),2);v[:,0]*=np.interp(y,yy,k);v[:,2]+=.006*np.exp(-((y-1.13)/.07)**2)*(v[:,2]>CZ)
    v=repousser(v,.0095);v=lissage(v,f,3);th=angle(v);av=sm(-.03,.03,v[:,2]-CZ);n=normales(v,tri(f));v=v+n*muscles(v[:,0],y,av)[:,None];ev=sm(1.082,1.036,v[:,1]);r_=np.hypot(v[:,0],v[:,2]-CZ);f_=1+ev*((rayon(th,v[:,1])+.0238)/r_-1);v[:,0]*=f_;v[:,2]=CZ+(v[:,2]-CZ)*f_ # le bas s'ajuste sous la ceinture
    hv,hf,_=couper(v,tri(f),echancrure(v,bas=bas_c));A=np.zeros((len(hv),0));hv,hf,_,huv=coudre(hv,hf,A,lambda q:uv_torse(q,y0,y1));hn=normales_soudees(hv,hf)
    lv,lf,luv,_=alleger_(hv,hf,huv,2300);R,m=relief(hv,hf,huv,lv,lf,luv,S_,hn=hn);C=ao(hv,hf,huv,S_,.10);C=gaussian_filter(C,1.2)
    gu,gv=np.meshgrid((np.arange(r[2])+.5)/r[2],1-(np.arange(r[3])+.5)/r[3]);X=np.dstack([LinearNDInterpolator(huv,hv)(gu,gv)]);X=np.where(np.isnan(X),0.,X);M=muscles(X[...,0],X[...,1],sm(-.03,.03,X[...,2]-CZ));M[X[...,1]<.5]=0;cav=np.clip((gaussian_filter(M,7)-M)/.0018,0,1);arete=np.clip((M-gaussian_filter(M,7))/.0022,0,1)
    enc=echancrure(X.reshape(-1,3),bas=lambda th:np.zeros(len(th))).reshape(M.shape);orn=ornement((r[3],r[2]),y0,y1)
    for e_,l_ in((.0150,.0012),(.0205,.0007)):orn=np.maximum(orn,np.clip(1.5-abs(enc-e_)/l_,0,1)*(X[...,1]>.5))
    mx,my=1.02/r[2],(y1-y0)/r[3];marte=bruit(3.2,r[3],r[2])*.00009+bruit(1.1,r[3],r[2])*.00003;hauteur=gaussian_filter(orn,.9)*.0026+marte;R=meler(R,bosse(hauteur,mx,my))
    creu=np.clip(C,0,1);n1=bruit(18,r[3],r[2]);pat=np.clip(np.clip((.62-creu)*2.0+.08*n1,0,1)*.7+cav*.72,0,.92);bz=np.array([.64,.365,.130]);col=bz*(1+.06*bruit(7,r[3],r[2])[...,None]+.04*n1[...,None]+.16*arete[...,None]);col=col*(1-pat[...,None])+np.array([.13,.080,.038])*pat[...,None];fond=gaussian_filter(orn,5);fond=np.clip(fond*1.3-orn,0,1)[...,None]*.50;col=col*(1-fond);o=orn[...,None]*.95;col=col*(1-o)+np.array([1.,.70,.27])*o;col*=(.55+.45*creu)[...,None]
    peindre(r,col,R,np.dstack([np.zeros_like(creu),np.clip(.37+.30*pat+.03*n1-.07*orn,.2,.9),np.clip(.90-.40*pat,0,1)]))
    W=lissage_w(sans_bras(poids(lv,8)),lv,lf,6);P=liseres(hv_(hv,hf)[0],hv_(hv,hf)[1],sans_bras(poids(hv_(hv,hf)[0],6)),.0055,bj.OR).fin();return [piece(lv,lf,cadre(luv,r),W,0,bud={1:620,2:190}),piece(P['v'],P['f'],P['uv'],P['w'],0,bud={1:160,2:0})],(hv,hf)
def hv_(v,f): # recolle la couture du dos
    id=np.unique(np.round(v*2e4).astype('i8'),axis=0,return_index=True,return_inverse=True);F=id[2].ravel()[f];return v[id[1]],F[(F[:,0]!=F[:,1])&(F[:,1]!=F[:,2])&(F[:,2]!=F[:,0])]
def lissage_w(W,v,f,n):
    V,F=hv_(v,f);id=np.unique(np.round(v*2e4).astype('i8'),axis=0,return_index=True,return_inverse=True);w=lissage(W[id[1]],F,n);w=w[id[2].ravel()];return w/w.sum(1,keepdims=True)
def corselet():
    """le lin collé des Anciens : fort, blanc, cintré de bandes, avec ses deux épaulières nouées sur la poitrine"""
    r=R_['lin'];S_=(r[2],r[3]);y0,y1=.94,1.56;v,f=torse(14,.0150,.0,0,1);v=repousser(v,.009);hv,hf,_=couper(v,tri(f),echancrure(v,bas=lambda th:np.full(len(th),.985)));hv,hf,_,huv=coudre(hv,hf,np.zeros((len(hv),0)),lambda q:uv_torse(q,y0,y1))
    lv,lf,luv,_=alleger_(hv,hf,huv,1100);R,m=relief(hv,hf,huv,lv,lf,luv,S_,hn=normales_soudees(hv,hf));C=np.clip(gaussian_filter(ao(hv,hf,huv,S_,.10),1.2),0,1)
    H,Wd=r[3],r[2];y=y1-(np.arange(H)+.5)/H*(y1-y0);th=((np.arange(Wd)+.5)/Wd-.5)*2*np.pi;Yy,Th=np.meshgrid(y,th,indexing='ij');mx,my=1.02/Wd,(y1-y0)/H;tr=np.sin(np.arange(Wd)*2.1)[None]*np.sin(np.arange(H)*2.1)[:,None]
    h=np.zeros((H,Wd));L=np.ones((H,Wd))*(.74+.035*bruit(20,H,Wd)+.02*bruit((1,6),H,Wd)+.012*tr);col=L[...,None]*np.array([1.,.955,.85]);t=np.zeros((H,Wd));met=np.zeros((H,Wd))
    ban=lambda a,b:((Yy>a)&(Yy<b)).astype(float);dou=lambda m,s=1.2:gaussian_filter(m,s)
    for a,b in((.990,1.020),(1.085,1.102),(1.175,1.186)):
        m=dou(ban(a,b));h+=m*.0016;t=np.maximum(t,m);
    for a,b in((1.0225,1.027),(1.080,1.0835),(1.1035,1.107)):m=dou(ban(a,b),.8);col=col*(1-m[...,None])+np.array([.78,.50,.16])*m[...,None];met=np.maximum(met,m*.8);h+=m*.0008
    ep=dou(((abs(abs(Th)-.47)<.21)&(Yy>1.315)).astype(float),1.5);h+=ep*.0045;bo=dou(((abs(abs(abs(Th)-.47)-.185)<.022)&(Yy>1.325)|(abs(Yy-1.330)<.0065)&(abs(abs(Th)-.47)<.20)).astype(float),.8);t=np.maximum(t,bo)
    for s in(-1,1):
        q=np.exp(-(((Th-s*.47)/.055)**2+((Yy-1.345)/.010)**2)**2);col=col*(1-q[...,None])+np.array([.84,.55,.18])*q[...,None];met=np.maximum(met,q);h+=q*.003;li=dou((abs(Th-s*.47*(1-(1.335-Yy)/.16))<.018)&(Yy<1.335)&(Yy>1.235),.8);col=col*(1-li[...,None]*.85)+np.array([.16,.07,.03])*li[...,None]*.85;h+=li*.0015
    lames=dou((np.sin(Yy*2*np.pi/.0125)>.55)&(Yy>1.11)&(Yy<1.17),.7)*.0004;h+=lames;col*=(.45+.55*C)[...,None]
    peindre(r,col,meler(R,bosse(h,mx,my)),np.dstack([t*(met<.3),np.where(met>.4,.40,.86),met*.9]));W=lissage_w(sans_bras(poids(lv,8)),lv,lf,6);V,F=hv_(hv,hf);P=liseres(V,F,sans_bras(poids(V,6)),.0048,bj.CUIR).fin();return [piece(lv,lf,cadre(luv,r),W,2,bud={1:420,2:170}),piece(P['v'],P['f'],P['uv'],P['w'],0,bud={1:120,2:0})],(hv,hf)
def tunique():
    """tunique de laine à manches courtes : plis pris à la ceinture"""
    r=R_['tuni'];S_=(r[2],r[3]);y0,y1=.94,1.56;v,f=torse(26,.0130,.0,0,1);th=angle(v);bl=np.exp(-((v[:,1]-1.06)/.055)**2);n=normales(v,tri(f));pl=np.sin(th*17+2.2*np.sin(th*3))*.5+.5*np.sin(th*29+1.7);k=np.exp(-((v[:,1]-1.02)/.13)**2);v=v+n*(bl*.012+pl*.0052*k+.0030*np.sin(th*11+v[:,1]*9)*np.clip((v[:,1]-1.1)/.1,0,1))[:,None]
    v=repousser(v,.008);hv,hf,_=couper(v,tri(f),echancrure(v,larg=.235,col=(.084,.086,.040),bas=lambda th:np.full(len(th),.985)));hv,hf,_,huv=coudre(hv,hf,np.zeros((len(hv),0)),lambda q:uv_torse(q,y0,y1))
    lv,lf,luv,_=alleger_(hv,hf,huv,1700);R,m=relief(hv,hf,huv,lv,lf,luv,S_,hn=normales_soudees(hv,hf));C=np.clip(gaussian_filter(ao(hv,hf,huv,S_,.08),1.),0,1);H,Wd=r[3],r[2];y=y1-(np.arange(H)+.5)/H*(y1-y0);Th,Yy=np.meshgrid(((np.arange(Wd)+.5)/Wd-.5)*2*np.pi,y);mx,my=1.02/Wd,(y1-y0)/H
    pf=(np.sin(Th*34+2.6*np.sin(Th*3+1)+Yy*5)+.6*np.sin(Th*57+Yy*12))*np.exp(-((Yy-1.02)/.17)**2)*.0011+bruit((9,4),H,Wd)*.0007;L=.72*(1+.03*bruit(14,H,Wd)+.02*bruit((.5,3),H,Wd))*(.38+.62*C)*(1+pf*60);peindre(r,np.dstack([L]*3),meler(R,bosse(pf,mx,my)),np.dstack([np.ones((H,Wd)),np.full((H,Wd),.9),np.zeros((H,Wd))]))
    w0=poids(lv,8);W=w0.copy();a=np.clip((abs(lv[:,0])-.13)/.09,0,1);b=sans_bras(w0);W=W*a[:,None]+b*(1-a[:,None]);W=lissage_w(W,lv,lf,5);V,F=hv_(hv,hf);P=liseres(V,F,lissage_w(np.where((abs(V[:,0])>.2)[:,None],poids(V,6),sans_bras(poids(V,6))),V,F,3),.0036,bj.OR).fin();return [piece(lv,lf,cadre(luv,r),W,2,bud={1:520,2:190}),piece(P['v'],P['f'],P['uv'],P['w'],0,bud={1:100,2:0})],(hv,hf)
# ---------- jupe et ptéryges : même cône autour des hanches, les poids glissent du bassin vers chaque cuisse
def tour(y,marge=0.,n=72,sel=lambda p:abs(p[:,0])<.27):
    q=B[(abs(B[:,1]-y)<.022)&sel(B)];H=q[ConvexHull(q[:,[0,2]]).vertices][:,[0,2]]-[0,CZ];t=(np.arange(n)+.5)/n*2*np.pi-np.pi;D_=np.c_[np.sin(t),np.cos(t)];R=(H@D_.T).max(0);R=np.array([min(r_/max(1e-3,np.cos(a-b)) for b,r_ in zip(t,R) if np.cos(a-b)>.2) for a in t]);k=np.ones(5)/5;R=np.convolve(np.r_[R[-2:],R,R[:2]],k,'valid');return lambda th:np.interp((th+np.pi)/(2*np.pi)*n-.5,np.arange(-1,n+1),np.r_[R[-1],R,R[0]])+marge
TY={y:tour(y) for y in np.round(np.arange(.52,1.07,.04),2)}
def rayon(th,y):
    ks=sorted(TY);a=np.clip(y,ks[0],ks[-1]);i=np.clip(np.searchsorted(ks,a)-1,0,len(ks)-2);R=np.array([TY[k](th) for k in ks]);t=(a-np.array(ks)[i])/.04;j=np.arange(len(th));return R[i,j]*(1-t)+R[i+1,j]*t
def poids_jupe(th,y,haut=1.00,bas=.55):
    c=np.sin(th);g_=.5+.5*np.clip(c*2.3,-1,1);g_=g_*g_*(3-2*g_);av=np.clip(np.cos(th)*1.4+.45,0,1);k=sm(.985,.845,y)*(.74+.22*av);W=np.zeros((len(th),22));W[:,0]=1-k;W[:,14]=k*g_;W[:,18]=k*(1-g_);h=np.clip((y-.99)/.05,0,1);W[:,1]=W[:,0]*h*.5;W[:,0]*=1-h*.5;return W
def jupe(bas=.600,marge=.018,ev=.040,haut=1.012):
    r=R_['jupe'];N=112;M=8;t=np.linspace(0,1,M);th=np.linspace(-np.pi,np.pi,N+1);Th,Tt=np.meshgrid(th,t);ht=haut-.018*np.exp(-(Th/.8)**2);y=ht-(ht-bas)*Tt;f=Th.ravel();Y=y.ravel();Rr=rayon(f,Y)+marge+ev*Tt.ravel()**1.2
    # plis irréguliers mais qui se ferment : somme de sinus à nombre entier de tours
    pli=(.55*np.sin(f*19+1.8*np.sin(f*3+.4))+.45*np.sin(f*31+1.1*np.sin(f*5)))*(.004+.017*Tt.ravel()**1.1);Rr=Rr+pli;v=np.c_[np.sin(f)*Rr,Y+.010*Tt.ravel()*np.sin(f*4+1),np.cos(f)*Rr+CZ]
    F=[];
    for j in range(M-1):
        for i in range(N):a=j*(N+1)+i;b=a+N+1;F+=[(a,b,a+1),(a+1,b,b+1)]
    F=np.array(F);uv=np.c_[(f+np.pi)/(2*np.pi),1-Tt.ravel()];H,Wd=r[3],r[2];fx=((np.arange(Wd)+.5)/Wd*2-1)*np.pi;yy=((np.arange(H)+.5)/H)[:,None]
    pf=(np.sin(fx*44+2.2*np.sin(fx*3))+.7*np.sin(fx*71+1.4*np.sin(fx*7)))[None]*.0009*(1-.4*yy)+bruit((16,4),H,Wd)*.0006;ca=(.55*np.sin(fx*19+1.8*np.sin(fx*3+.4))+.45*np.sin(fx*31+1.1*np.sin(fx*5)))[None];L=.74*(1+.03*bruit(16,H,Wd)+.02*bruit((.5,4),H,Wd))*(1+pf*55)*(1+.22*ca*np.minimum(1,yy*2.5))*(.50+.50*np.clip(yy*3.2,0,1));col=np.dstack([L]*3);te=np.ones((H,Wd));bas_=((1-yy)*(haut-bas)).repeat(Wd,1)
    for a,b in((.010,.016),(.050,.056)):m=(bas_>a)&(bas_<b);col[m]=np.array([.78,.50,.16])*(L[m]/.74)[:,None];te[m]=0
    c_=.0048;jx=((np.arange(Wd)*8*round(Wd/8/6.)/Wd).astype(int)%8);G=np.array([[1,1,1,1,1,1,1,0],[1,0,0,0,0,0,1,0],[1,0,1,1,1,0,1,0],[1,0,1,0,1,0,1,0],[1,0,1,0,0,0,1,0],[1,0,1,1,1,1,1,0],[1,0,0,0,0,0,0,0]]);jy=((bas_[:,0]-.017)/c_).astype(int)
    for k in np.where((bas_[:,0]>.017)&(bas_[:,0]<.017+7*c_))[0]:s=G[6-min(6,jy[k])][jx]>0;col[k,s]=np.array([.78,.50,.16])*(L[k,s]/.74)[:,None];te[k,s]=0
    peindre(r,col,bosse(pf,1.5/Wd,(haut-bas)/H),np.dstack([te,np.where(te>.5,.90,.55),np.where(te>.5,0,.6)]));s=np.clip((.99-Y)/.44,0,1);return [piece(v,F,cadre(uv,r),poids_jupe(f,Y),2,s,bud={1:330,2:130})]
def ptery_images():
    r=R_['pter'];H,W=r[3],128;y=((np.arange(H)+.5)/H)[:,None].repeat(W,1);x=((np.arange(W)+.5)/W*2-1)[None].repeat(H,0);C=[];N=[];M=[]
    for k in range(3):
        # 0 cuir à bout d'or, 1 lin à bout teint, 2 cuir court des épaules ; bords sombres, pour qu'on les compte de loin
        h=.0045*(1-np.abs(x)**5);no=bruit((10,3),H,W);met=np.zeros((H,W));te=np.zeros((H,W));tp=.80 if k!=2 else .70
        if k==1:col=(.76*(1+.04*no+.03*bruit((.5,3),H,W)))[...,None]*np.array([1,.95,.84]);te=((y>tp+.035)&(y<.94)).astype(float)
        else:col=(1+.16*no+.10*bruit(2,H,W))[...,None]*np.array([.185,.075,.034])
        L=(y>tp)&(y<tp+.030);met[L]=1;h=h+gaussian_filter(L.astype(float),1)*.0012
        if k!=1:met[y>tp]=1;h=h+np.where(y>tp,.0012*np.cos((y-tp)*120)*(np.abs(x)<.75),0)
        for cy in ([.30,.55] if k==0 else [.38] if k==2 else []):
            rr=np.hypot(x*.030,(y-cy)*(.27 if k!=2 else .13));R0=.0085;d_=rr<R0;met[d_]=1;h=h+np.where(d_,np.sqrt(np.maximum(0,1-(rr/R0)**2))*.0035,0)
        omb=1-.72*np.clip((np.abs(x)-.70)/.24,0,1)**1.2
        fr=y>.94;col[fr]=(np.array([.75,.48,.15])*(.5+.5*np.sin(x[fr]*40)[:,None]**2));te[fr]=0;met[fr]=.5
        o=met[...,None];col=(col*(1-o)+np.array([.82,.52,.17])*o*(1+.06*no[...,None]))*omb[...,None];C.append(col);N.append(bosse(h,.060/W,(.27 if k!=2 else .13)/H,.8));M.append(np.dstack([te*(met<.3),np.where(met>.4,.38,.74 if k!=1 else .88),met*.95]))
    peindre(r,np.concatenate(C,1),np.concatenate(N,1),np.concatenate(M,1))
def lame(P,La,N_,larg,k,W,bombe=.006,cl=2,s=None):
    """une lanière : P ligne du milieu (n,3), La côté, N_ dehors"""
    n=len(P);v=[];uv=[];w=[]
    for a in(-1,0,1):v.append(P+La*(a*larg/2)-N_*(abs(a)*bombe));uv.append(np.c_[np.full(n,(k+.5+a*.46)/3),1-np.linspace(.01,.99,n)]);w.append(W)
    F=[]
    for a in range(2):
        for i in range(n-1):q=a*n+i;F+=[(q,q+1,q+n),(q+n,q+1,q+n+1)]
    return np.concatenate(v),np.array(F),np.concatenate(uv),np.concatenate(w)
def ptery(k=0,rangs=((1.012,.748,24,.043,.044,.0),(1.020,.868,24,.043,.056,.13)),ev=.040):
    V=[];F=[];U=[];W=[];S=[];n0=0
    for haut,bas,nb,larg,marge,ph in rangs:
        for m in range(nb):
            th0=(m+.5)/nb*2*np.pi-np.pi+ph;n=5;y=np.linspace(haut-.012-.018*np.exp(-(((th0+np.pi)%(2*np.pi)-np.pi)/.8)**2),bas,n)-.003*((m*7)%3);f=np.full(n,th0);f=(f+np.pi)%(2*np.pi)-np.pi;t=(haut-y)/(haut-.60);r=rayon(f,y)+marge*.72+ev*t**1.1+.0035*(m%2);P=np.c_[np.sin(f)*r,y,np.cos(f)*r+CZ];La=np.c_[np.cos(f),np.zeros(n),-np.sin(f)];Nn=np.c_[np.sin(f),np.full(n,.15),np.cos(f)];v,fa,u,w=lame(P,La,Nn,larg*(1+.25*t.mean()),k,poids_jupe(f,y,1.00,.55));V.append(v);F.append(fa+n0);U.append(u);W.append(w);S.append(np.tile(np.clip((.99-y)/.44,0,1),3));n0+=len(v)
    V=np.concatenate(V);F=orienter_h(V,np.concatenate(F));return [piece(V,F,cadre(np.concatenate(U),R_['pter']),np.concatenate(W),2,np.concatenate(S),bud={1:380,2:110})]
def orienter_h(v,f):
    n=np.cross(v[f[:,1]]-v[f[:,0]],v[f[:,2]]-v[f[:,0]]);c=v[f].mean(1);b=n[:,0]*c[:,0]+n[:,2]*(c[:,2]-CZ)<0;f=f.copy();f[b]=f[b][:,[0,2,1]];return f
def epaules(k=2,nb=9):
    V=[];F=[];U=[];W=[];n0=0
    for s in(-1,1):
        q=B[(abs(B[:,0]-s*.20)<.014)&(B[:,1]>1.28)];cy,cz=(q[:,1].max()+q[:,1].min())/2,(q[:,2].max()+q[:,2].min())/2
        for m in range(nb):
            a=np.radians(-118+236*(m+.5)/nb);x=np.linspace(.158,.285,4);P=[];di=np.array([0,np.cos(a),np.sin(a)])
            for xx in x:
                q=B[(abs(B[:,0]-s*xx)<.014)&(B[:,1]>1.26)]-[0,cy,cz];e=np.degrees(np.arccos(np.clip((q@di)/np.linalg.norm(q[:,1:],axis=1),-1,1)))<24;r=np.linalg.norm(q[e][:,1:],axis=1).max() if e.any() else .06;P.append([s*xx,cy,cz]+di*(r+.012+.05*(xx-.158)))
            P=np.array(P);La=np.tile(np.array([0,-np.sin(a),np.cos(a)]),(4,1));N_=np.tile(di,(4,1));w=poids(P-N_*.02,8);hh=np.clip((x-.15)/.08,0,1)[:,None];w=w*hh+sans_bras(w,.35)*(1-hh);v,fa,u,w=lame(P,La,N_,.050,k,w,.005);c=np.array([0,cy,cz]);nn=np.cross(v[fa[:,1]]-v[fa[:,0]],v[fa[:,2]]-v[fa[:,0]]);b=((v[fa].mean(1)-c)[:,1:]*nn[:,1:]).sum(1)<0;fa[b]=fa[b][:,[0,2,1]];V.append(v);F.append(fa+n0);U.append(u);W.append(w);n0+=len(v)
    return [piece(np.concatenate(V),np.concatenate(F),cadre(np.concatenate(U),R_['pter']),np.concatenate(W),2,bud={1:90,2:0})]
# ---------- jambières et brassards : le métal épouse le muscle
def gaine(nom,sel,axe,t0,t1,ep,fente,ori,haut=None):
    """une plaque autour d'un membre ; axe 1 : jambe (y), 0 : bras (x) ; faite à gauche, renvoyée à droite"""
    r=R_[nom];S_=(r[2],r[3]);v,f,_=sous(sel(bv));L=lissage(v,f,10);v=lissage(v,f,2)+(v-L)*.5;v,f=affiner(v,f,1);n=normales(v,tri(f));v=v+n*ep;a=v[:,axe]
    autres=[1,2] if axe==0 else [0,2];tt=np.linspace(t0-.03,t1+.03,24);C=np.array([v[abs(a-t)<.02][:,autres].mean(0) if (abs(a-t)<.02).any() else [np.nan]*2 for t in tt]);ok=~np.isnan(C[:,0]);ctr=np.c_[np.interp(a,tt[ok],C[ok,0]),np.interp(a,tt[ok],C[ok,1])];e=v[:,autres]-ctr;th=(np.arctan2(e[:,0],e[:,1])-ori+np.pi)%(2*np.pi)-np.pi
    fin=haut(th) if haut else np.full(len(v),t1);val=np.minimum(np.minimum(a-t0,fin-a),(np.pi-fente-abs(th))*.06);hv,hf,Q=couper(v,tri(f),val,np.c_[th]);uv=np.c_[Q[:,0]/(2*np.pi)+.5,(hv[:,axe]-t0)/(t1+.03-t0)];bad=np.ptp(uv[hf][:,:,0],axis=1)>.5;hf=hf[~bad];return r,S_,hv,hf,np.clip(uv,0,1)
def plaque(nom,res,cible,dessin,gs,gd,cuir=False,bud=None):
    r,S_,hv,hf,huv=res;lv,lf,luv,_=alleger(hv,hf,huv[hf].reshape(-1,2),cible);R,m=relief(hv,hf,huv,lv,lf,luv,S_,hn=normales_soudees(hv,hf));C=np.clip(gaussian_filter(ao(hv,hf,huv,S_,.06,ech=24),1),0,1);H,Wd=r[3],r[2];h,orn=dessin(H,Wd);n1=bruit(9,H,Wd);ma=bruit(2.4,H,Wd)*.00009
    if cuir:col=(1+.14*n1+.10*bruit(1.5,H,Wd))[...,None]*np.array([.150,.062,.028]);met=orn;ru=.62
    else:pat=np.clip((.6-C)*2+.10*n1,0,1)*.7;col=np.array([.62,.345,.120])*(1+.07*n1[...,None]);col=col*(1-pat[...,None])+np.array([.17,.115,.055])*pat[...,None];met=np.clip(.88-.42*pat,0,1);ru=.40+.24*pat
    o=orn[...,None]*.85;col=(col*(1-o)+np.array([.84,.54,.17])*o)*(.5+.5*C)[...,None];peindre(r,col,meler(R,bosse(h+ma,.36/Wd,.42/H)),np.dstack([np.zeros((H,Wd)),np.broadcast_to(ru,(H,Wd))*(1-.3*orn),met]))
    out=[];P=bj.Parure()
    for s in(1,-1):
        v=lv*[s,1,1];f=lf if s>0 else lf[:,[0,2,1]];w=poids(v,6);w2=np.zeros_like(w);G=gs if s>0 else gd;w2[:,G]=w[:,G];w2=w2/np.maximum(w2.sum(1,keepdims=True),1e-9);out.append(piece(v,f,cadre(luv,r),w2,0,bud=bud));V,F=hv*[s,1,1],hf if s>0 else hf[:,[0,2,1]];V,F=hv_(V,F);w=poids(V,4);w2=np.zeros_like(w);w2[:,G]=w[:,G]+1e-6;liseres(V,F,w2/w2.sum(1,keepdims=True),.0036,bj.CUIR if cuir else bj.OR,P=P)
    q=P.fin();out.append(piece(q['v'],q['f'],q['uv'],q['w'],0,bud={1:60,2:0}));return out
def jambieres():
    res=gaine('jamb',lambda p:(p[:,0]>.02)&(p[:,1]>.06)&(p[:,1]<.62),1,.105,.475,.0085,.34,np.radians(6),haut=lambda th:.470+.055*np.exp(-(th/.62)**2))
    def dessin(H,W):
        S=2;im=Image.new('L',(W*S,H*S),0);D=ImageDraw.Draw(im);X=lambda u:(u/(2*np.pi)+.5)*W*S;Y=lambda v:(1-v)*H*S
        for s in(-1,1):
            D.line([(X(s*(.30+.55*t)),Y(.80-.55*t+.14*np.sin(t*3))) for t in np.linspace(0,1,24)],fill=255,width=3*S);t=np.linspace(0,1,40);D.line([(X(s*(.52+.24*(1-q*.85)*np.cos(q*9))),Y(.84+.035*(1-q*.85)*np.sin(q*9))) for q in t],fill=255,width=3*S)
        D.ellipse([X(0)-13*S,Y(.86)-13*S,X(0)+13*S,Y(.86)+13*S],outline=255,width=3*S);D.ellipse([X(0)-5*S,Y(.86)-5*S,X(0)+5*S,Y(.86)+5*S],fill=255);o=np.array(im.resize((W,H),Image.LANCZOS)).astype(float)/255;return gaussian_filter(o,.9)*.0016,o
    return plaque('jamb',res,620,dessin,[14,15,16],[18,19,20],bud={1:130,2:45})
def brassards():
    res=gaine('bras',lambda p:(p[:,0]>.36)&(p[:,0]<.70),0,.475,.600,.0075,.0,np.radians(0))
    def dessin(H,W):
        y=((np.arange(H)+.5)/H)[:,None].repeat(W,1);x=((np.arange(W)+.5)/W)[None].repeat(H,0);o=((abs(y-.10)<.030)|(abs(y-.74)<.030)).astype(float);o=np.maximum(o,(np.hypot((x*10%1-.5)*.8,(y-.42)*3.2)<.24).astype(float));return gaussian_filter(o,1)*.0016,gaussian_filter(o,.6)
    return plaque('bras',res,200,dessin,[8],[12],cuir=True,bud={1:60,2:20})
# ---------- sangles, ceinture, fourreau, sandales
def bande(P,N_,La,larg,r,W,ferme=True,rep=1.,ep=.003):
    """ruban posé à plat, avec une petite épaisseur"""
    n=len(P);L=[P-La*larg/2,P-La*larg/2*.86+N_*ep,P+La*larg/2*.86+N_*ep,P+La*larg/2];m=n+1 if ferme else n;v=[];uv=[];w=[]
    for a,q in enumerate(L):
        i=np.arange(m)%n;v.append(q[i]);uv.append(np.c_[np.linspace(0,1,m)*rep,np.full(m,[.02,.16,.84,.98][a])]);w.append(W[i])
    F=[]
    for a in range(3):
        for i in range(m-1):q=a*m+i;F+=[(q,q+1,q+m),(q+m,q+1,q+m+1)]
    v=np.concatenate(v);F=np.array(F);nn=np.cross(v[F[:,1]]-v[F[:,0]],v[F[:,2]]-v[F[:,0]]);NN=np.tile(N_[np.arange(m)%n],(4,1))
    if (nn*NN[F[:,0]]).sum()<0:F=F[:,[0,2,1]]
    u=np.concatenate(uv);u[:,0]=np.clip(u[:,0],0,1);return piece(v,F,cadre(u,r),np.concatenate(w),0)
def images_cuir():
    for nom in('cein','sangle','semelle'):
        r=R_[nom];H,W=r[3],r[2];y=((np.arange(H)+.5)/H)[:,None].repeat(W,1);x=np.arange(W)[None].repeat(H,0);n=bruit((2,5),H,W);col=(1+.16*n+.10*bruit(1.2,H,W))[...,None]*np.array([.155,.064,.030] if nom!='semelle' else [.20,.105,.05]);h=np.zeros((H,W));met=np.zeros((H,W))
        if nom!='semelle':
            cou=(abs(abs(y-.5)-.38)<.03)&(x%9<6);col[cou]=[.52,.36,.18];h+=gaussian_filter(cou.astype(float),.7)*.0006
        if nom=='cein':
            for k in range(W//48):
                cx=24+48*k;rr=np.hypot(x-cx,(y-.5)*H);a=rr<(15 if k%2 else 9);met[a]=1;h+=np.where(a,np.sqrt(np.maximum(0,1-(rr/(15 if k%2 else 9))**2))*.004,0);h-=np.exp(-((rr-9)/1.6)**2)*.0016*(k%2)
        col=col*(1-met[...,None])+np.array([.84,.54,.17])*met[...,None];peindre(r,col,bosse(h,1.1/W,.05/H),np.dstack([np.zeros((H,W)),np.where(met>.5,.36,.66),met]))
    r=R_['four'];H,W=r[3],r[2];y=((np.arange(H)+.5)/H)[:,None].repeat(W,1);x=((np.arange(W)+.5)/W)[None].repeat(H,0);n=bruit((8,2),H,W);col=(1+.15*n)[...,None]*np.array([.135,.045,.022]);o=((y<.10)|(y>.86)|(abs(y-.30)<.022)|(abs(y-.58)<.022)).astype(float);h=gaussian_filter(o,1.2)*.0025+.0015*np.cos(x*2*np.pi*2);col=col*(1-o[...,None])+np.array([.84,.54,.17])*o[...,None];peindre(r,col,bosse(h,.14/W,.6/H),np.dstack([np.zeros((H,W)),np.where(o>.5,.35,.55),o]))
    r=R_['caleco'];H,W=r[3],r[2];L=.5*(1+.05*bruit(6,H,W));peindre(r,np.dstack([L*.9,L*.82,L*.7]),None,np.dstack([np.zeros((H,W)),np.full((H,W),.9),np.zeros((H,W))]))
def ceinture(y=1.006,larg=.046,marge=.030):
    n=40;f=(np.arange(n))/n*2*np.pi-np.pi;yy=y-.018*np.exp(-(f/.8)**2);r=rayon(f,yy)+marge;r=np.convolve(np.r_[r[-2:],r,r[:2]],np.ones(5)/5,'valid');P=np.c_[np.sin(f)*r,yy,np.cos(f)*r+CZ];N_=np.c_[np.sin(f),np.zeros(n),np.cos(f)];W=np.zeros((n,22));W[:,0]=.75;W[:,1]=.25;b=bande(P,N_,np.tile([0.,1,0],(n,1)),larg,R_['cein'],W,ep=.004);b['bud']={1:90,2:24};return [b]
def baudrier(surf):
    """de l'épaule droite à la hanche gauche, par-dessus la cuirasse"""
    V=surf[0];a,b=np.array([-.105,1.50,-.045]),np.array([.150,1.045,-.01]);c=(a+b)/2;ax=(b-a)/np.linalg.norm(b-a);no=np.cross(ax,[0,0,1.]);no/=np.linalg.norm(no);av=np.array([0,0,1.]);n=40;t=np.arange(n)/n*2*np.pi;q=V-c;e=q[abs(q@no)<.022];P=[]
    for s in t:
        di=ax*np.cos(s)+av*np.sin(s);pr=np.c_[e@ax,e@av];r=np.hypot(*pr.T);an=abs((np.arctan2(pr[:,1],pr[:,0])-s+np.pi)%(2*np.pi)-np.pi);k=an<.15;P.append(r[k].max() if k.any() else np.nan)
    r=np.array(P);i=np.arange(n);ok=~np.isnan(r);r=np.interp(i,i[ok],r[ok]);
    for _ in range(2):r=np.maximum(r,(np.roll(r,1)+np.roll(r,-1))/2)
    P=c+(np.cos(t)*(r+.005))[:,None]*ax+(np.sin(t)*(r+.005))[:,None]*av;T_=np.roll(P,-1,0)-np.roll(P,1,0);T_/=np.linalg.norm(T_,axis=1,keepdims=True);La=np.tile(no,(n,1));N_=np.cross(T_,La);N_*=np.sign((N_*(P-c)).sum(1))[:,None];W=sans_bras(poids(P,8));x=bande(P,N_,La,.034,R_['sangle'],W,ep=.0035);x['bud']={1:70,2:0};return [x]
def fourreau(poignee=True):
    """l'épée au côté gauche, pendue au baudrier"""
    P0=np.array([.212,1.065,.030]);di=np.array([.16,-.90,-.42]);di/=np.linalg.norm(di);L=.60;n=7;t=np.linspace(0,1,n);K_=8;ax=np.cross(di,[1.,0,0]);ax/=np.linalg.norm(ax);ay=np.cross(di,ax);v=[];uv=[]
    for k in range(K_+1):a=2*np.pi*k/K_;lg=.030*(1-.35*t**2);v.append(P0+di*(t*L)[:,None]+ax*(np.cos(a)*lg)[:,None]+ay*(np.sin(a)*lg*.42)[:,None]);uv.append(np.c_[np.full(n,k/K_),1-t])
    F=[]
    for k in range(K_):
        for i in range(n-1):q=k*n+i;F+=[(q,q+1,q+n),(q+n,q+1,q+n+1)]
    v=np.concatenate(v);F=bj.orienter(v,np.array(F),np.tile(P0+di*(t*L)[:,None],(K_+1,1)));W=np.zeros((len(v),22));W[:,0]=1;q=piece(v,F,cadre(np.concatenate(uv),R_['four']),W,0);q['bud']={1:40,2:14};o=[q];Pa=bj.Parure();e=P0+di*L;Pa.boule(e,.022,bj.OR,0,n=6)
    if poignee:g0=P0-di*.01;Pa.tube(np.array([g0-ax*.055,g0-ax*.02-di*.010,g0+ax*.02-di*.010,g0+ax*.055]),.009,bj.OR,0,K=5,dehors=np.tile(ay,(4,1)));Pa.tube(np.array([g0,g0-di*.05,g0-di*.10]),.0125,bj.CUIR,0,K=6,dehors=np.tile(ay,(3,1)));Pa.boule(g0-di*.115,.020,bj.OR,0,n=6)
    p=Pa.fin();q=piece(p['v'],p['f'],p['uv'],p['w'],0);q['bud']={1:40,2:12};return o+[q]
def sandales(lacets=False):
    o=[];P=bj.Parure()
    for s,g_ in((1,[15,16,17]),(-1,[19,20,21])):
        q=B[(B[:,0]*s>.01)&(B[:,1]<.030)];H=q[ConvexHull(q[:,[0,2]]).vertices][:,[0,2]];c=H.mean(0);H=regulier(np.c_[H,H[:,0]*0],26)[:,:2];H=c+(H-c)*1.045;n=len(H);yb,yh=-.010,.006;v=np.r_[np.c_[H[:,0],np.full(n,yh),H[:,1]],np.c_[H[:,0],np.full(n,yb),H[:,1]],[[c[0],yh,c[1]]]];F=[]
        for i in range(n):j=(i+1)%n;F+=[(i,j,n+i),(n+i,j,n+j),(i,2*n,j)]
        F=bj.orienter(v,np.array(F),np.tile([c[0],0,c[1]],(len(v),1)));uv=np.c_[(v[:,0]-v[:,0].min())/np.ptp(v[:,0]),(v[:,2]-v[:,2].min())/np.ptp(v[:,2])];W=poids(v,4);w2=np.zeros_like(W);w2[:,g_]=W[:,g_]+1e-6;q=piece(v,F,cadre(uv,R_['semelle']),w2/w2.sum(1,keepdims=True),0);q['bud']={1:24,2:0};o.append(q)
        pied=B[(B[:,0]*s>.01)&(B[:,1]<.60)]
        def boucle(c,no,larg,n=18,ep=.003,arr=None):
            no=np.array(no,float);no/=np.linalg.norm(no);proche=.085 if abs(no[1])>.7 else .17;a=np.cross(no,[1.,0,0]);a/=np.linalg.norm(a);b=np.cross(no,a);e0=pied-c;e0=e0[np.linalg.norm(e0,axis=1)<proche];lz=next(z for z in(.012,.018,.026,.036,.05,.08) if (abs(e0@no)<z).sum()>=14);e=e0[abs(e0@no)<lz];pr=np.c_[e@a,e@b];r=np.hypot(*pr.T);an=np.arctan2(pr[:,1],pr[:,0]);t=np.arange(n)/n*2*np.pi;R=np.array([r[abs((an-q+np.pi)%(2*np.pi)-np.pi)<.3].max() if (abs((an-q+np.pi)%(2*np.pi)-np.pi)<.3).any() else np.nan for q in t]);i=np.arange(n);ok=~np.isnan(R);ok&=R<np.nanmedian(R)*1.75;R=np.interp(i,i[ok],R[ok],period=n);R=(np.roll(R,1)+2*R+np.roll(R,-1))/4+.003;D_=np.cos(t)[:,None]*a+np.sin(t)[:,None]*b;p=c+D_*R[:,None];p[:,1]=np.maximum(p[:,1],-.004);W=poids(p,4);w2=np.zeros_like(W);w2[:,g_]=W[:,g_]+1e-6;x=bande(p,D_,np.tile(no,(n,1)),larg,R_['sangle'],w2/w2.sum(1,keepdims=True),ep=ep);x['bud']={1:20,2:0};o.append(x)
        an_=pied[abs(pied[:,1]-.095)<.012].mean(0);av=pied[pied[:,1]<.05];zt=av[:,2].max();za=av[:,2].min();mx=av[av[:,2]>zt-.09][:,0].mean()
        boucle(np.array([an_[0],.098,an_[2]]),[0,1,-.12],.016);boucle(np.array([mx,.030,zt-.075]),[0,.25,1],.018);boucle(np.array([(mx+an_[0])/2,.045,(zt-.075+an_[2])/2+.01]),[0,.62,1],.015)
        if lacets:
            for k,y in enumerate((.165,.235,.305)):q=pied[abs(pied[:,1]-y)<.03].mean(0);boucle(np.array([q[0],y,q[2]]),[0,1,.45*(1 if k%2 else -1)],.011)
    return o
# ---------- la peau : bras, cou, gorge, jambes
def peau(autres,cible=3700):
    r=R_['peau'];x,y,z=bv.T;ga=(abs(x)>.125)&(y>1.2)|(y>1.33)&(y<1.60)&(abs(x)<.22)|(y<.88);ga&=~((y>1.545)&(abs(x)<.09));F=bf[ga[bf].all(1)];u,inv=np.unique(F,return_inverse=True);V=bv[u];F=inv.reshape(-1,4);o=objet('peau',V,F);bpy.context.view_layer.objects.active=o;o.select_set(True);bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.uv.smart_project(angle_limit=1.25,island_margin=.005,area_weight=.3);bpy.ops.uv.pack_islands(margin=.005,rotate=True);bpy.ops.object.mode_set(mode='OBJECT')
    s=o.modifiers.new('s','SUBSURF');s.levels=s.render_levels=1;hi=lire_objet(o);o.modifiers.remove(s);m=o.modifiers.new('d','DECIMATE');m.ratio=min(1,cible/len(tri(F)));lo=lire_objet(o);hv,hf,hu,_=hi;v,f,uv,_=lo;hn=normales_soudees(hv,hf);S_=(r[2],r[3]);R,_=relief(hv,hf,hu,v,f,uv,S_,hn=hn);(P,),im=raster(hu,hf,[hv],S_);P=boucher(P,im>=0)
    oo=[objet('a',*a) for a in autres];A=creux(o,S_,56,.14);[bpy.data.objects.remove(q) for q in(o,*oo)];A=np.clip(np.maximum(A,median_filter(A,5)*.9),0,1);H,W=r[3],r[2];C=np.array([.431,.184,.078])[None,None]*(1+.06*bruit(1.3,H,W)*.5+.05*bruit(9,H,W))[...,None];ax=abs(P[...,0]);rou=np.exp(-((ax-.40)/.035)**2)*(P[...,1]>1.3)*.6+.8*np.clip((ax-.735)/.05,0,1)+.8*np.clip((.05-P[...,1])/.05,0,1)+.5*np.exp(-((P[...,1]-.50)/.03)**2)*(P[...,2]>.02);C=C*(1-np.clip(rou,0,1)[...,None]*np.array([.03,.17,.15]))
    poils=np.clip(bruit((.6,2.2),H,W)-1.1,0,1)*(((ax>.42)&(ax<.66))|(P[...,1]<.45)&(P[...,1]>.10))*.16;C*=(1-poils)[...,None];cre=gaussian_filter(R[...,2],1.2);C*=(.72+.28*np.clip((cre-.75)/.25,0,1))[...,None];C*=(.38+.62*A)[...,None]**np.array([.75,1.05,1.15]);R=meler(R,bosse(bruit(1.,H,W)*.00006,1.9/W,1.4/H));peindre(r,C,R,np.dstack([np.zeros((H,W)),np.full((H,W),.56),np.zeros((H,W))]))
    return [piece(v,f,cadre(uv,r),poids(v,4),1,bud={1:900,2:330})]
def choisir(q,test):
    """retire de la peau ce que l'armure cache de toute façon"""
    f=q['f'][test(q['v'][q['f']].mean(1))];u,inv=np.unique(f,return_inverse=True);r={k:(a[u] if k in('v','n','uv','w','s') else a) for k,a in q.items()};r['f']=inv.reshape(-1,3);return r
def cache(q,coque,marge=.013):
    """la peau que la coque recouvre, sauf près de ses bords"""
    V,F=hv_(*coque);b=np.concatenate([V[l] for l in bords(F)]);KB=cKDTree(b);N=normales_soudees(V,F);KV=cKDTree(V)
    def test(c):
        di,i=KV.query(c);e=V[i]-c;return ~((di<.045)&((e*N[i]).sum(1)>-.002)&(KB.query(c)[0]>marge)&(KB.query(V[i])[0]>.010))
    return test
def peau_loin(q,cibles={1:560,2:210}):
    """la peau de loin : un maillage à part, réduit d'un bloc, pour que ni les pieds ni l'encolure ne disparaissent"""
    K_=cKDTree(q['v']);q['loin']={}
    for l,c in cibles.items():
        v,f,uv,_=alleger_(q['v'],q['f'],q['uv'],c);i=K_.query(v)[1];q['loin'][l]=piece(v,f,uv,q['w'][i],1,n=q['n'][i])
    return q
if __name__=='__main__':
    images_cuir();ptery_images();CU,sc=cuirasse();print('cuirasse',[len(q['f']) for q in CU],flush=True);LI,sl=corselet();print('corselet',[len(q['f']) for q in LI],flush=True);TU,st=tunique();print('tunique',[len(q['f']) for q in TU],flush=True)
    JU=jupe();JL=jupe(bas=.555,marge=.014,ev=.055);PT={k:ptery(k) for k in(0,1)};EP=epaules();JA=jambieres();BR=brassards();CE=ceinture();CA=ceinture(1.008,.050,.064);SA=sandales();SL=sandales(True);print('jambes',[len(q['f']) for q in JA],[len(q['f']) for q in BR],[len(q['f']) for q in SA],flush=True)
    PE=peau([(JU[0]['v'],JU[0]['f']),(sc[0],sc[1])]);print('peau',len(PE[0]['f']),flush=True)
    b={'c':baudrier(sc),'l':baudrier(sl),'t':baudrier(st)};FO=fourreau()
    TC=cache(PE[0],sc);TL=cache(PE[0],sl);TT_=cache(PE[0],st);coeur=lambda c:~((abs(c[:,0])<.150)&(c[:,1]>.88)&(c[:,1]<1.38));nu_jambes=lambda c:~((c[:,1]>.10)&(c[:,1]<.455));
    def homme(torse,pte,jamb=True,bras=True,ep=True,lac=False,bau=True):
        L=[*{'c':CU,'l':LI,'t':TU}[torse],*(JL if torse=='t' else JU),*(CE if torse=='t' else CA),*(b[torse] if bau else []),*FO,*(SL if lac else SA)]
        if pte is not None:L+=PT[pte]
        if ep and torse!='t':L+=EP
        if jamb:L+=JA
        if bras:L+=BR
        return [peau_loin(choisir(PE[0],lambda c:{'c':TC,'l':TL,'t':TT_}[torse](c)&coeur(c)&(nu_jambes(c)|(not jamb))))]+L
    MO={'apparat':homme('c',0,bau=False),'bronze':homme('c',1),'lin':homme('l',1),'tunique':homme('t',None,jamb=False,lac=True),'cuir':homme('l',0)}
    for k,L in MO.items():print(k,sum(len(q['f']) for q in L))
    pickle.dump(MO,open('hommes.pkl','wb'));np.savez('hommes-im.npz',c=(COUL*255+.5).clip(0,255).astype('u1'),r=(np.clip(REL*.5+.5,0,1)*255+.5).astype('u1'),m=(np.clip(MAT,0,1)*255+.5).astype('u1'),a=np.full((T,T),255,'u1'));Image.fromarray((COUL*255).clip(0,255).astype('u1')).resize((1024,1024)).save('h-couleur.jpg');Image.fromarray(((REL*.5+.5)*255).clip(0,255).astype('u1')).resize((1024,1024)).save('h-relief.jpg')
