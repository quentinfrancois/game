# visage.py nom … : la tête du jeu prend les traits du portrait, puis sa peau et sa barbe → r/<nom>-tete.npz et r/<nom>-peau.png
import sys;sys.path.insert(0,'/tmp/tete3d')
from bases import *;from outils3d import *
from persos import PERSOS
from PIL import Image
from scipy.ndimage import gaussian_filter as gf,binary_erosion,binary_dilation,zoom
OVALE=[10,338,297,332,284,251,389,356,454,323,361,288,397,365,379,378,400,377,152,148,176,149,150,136,172,58,132,93,234,127,162,21,54,103,67,109]
lin=lambda s:np.where(s<=.04045,s/12.92,((np.maximum(s,0)+.055)/1.055)**2.4);srgb=lambda l:np.where(l<=.0031308,l*12.92,1.055*np.maximum(l,1e-9)**(1/2.4)-.055)
E=3400.;W0,H0=952,1330;X0,Y0=-.14,1.866 # le plan de face : 3400 points par mètre
def plier(u,c,l,a):x=np.linspace(0,1,2001);d=1+a*np.exp(-((x-c)/l)**2);g=np.r_[0,np.cumsum((d[1:]+d[:-1])/2)];return np.interp(u,x,g/g[-1])
def uvs(t):q=t[:,:2]/65535.;return np.c_[plier(q[:,0],.5,.17,2.1),plier(q[:,1],.33,.17,1.2)]
def ajuster(n):
    O=PERSOS[n];k=O.get('base','m13');b=base(k);R0=np.load(f'/tmp/tete3d/r/base-{k}.npz');Z=np.load(f'/tmp/tete3d/r/{n}.npz');q,ok=R0['q'],R0['ok'];l=Z['l'].astype('f8');L=np.c_[l[:,0],-l[:,1],-l[:,2]];w=ok*1.;w[OVALE]*=.3
    s,R,t=procruste(L,q,w);P=s*L@R+t;d=P-q;d[:,2]*=.55;d[OVALE,2]*=.2;c=q*[-1,1,1];m=cdist(c,q).argmin(1);ds=(d+d[m]*[-1,1,1])/2;d=.75*ds+.25*d;d*=O.get('trait',1.)
    p=b['p']
    if k=='f17':g=(p[:,2]<-.085)&(p[:,1]>1.655);u=np.clip((-.085-p[g,2])/.03,0,1);p[g,2]=-.085-.022*u;p[g,1]=np.minimum(p[g,1],1.752);p[:,1]=np.minimum(p[:,1],1.790)
    yb=p[:,1].min();A=[];f=b['rig']=='f'
    # le cou, la nuque et le crâne ne bougent presque pas
    for y in np.linspace(yb+.005,q[152,1]-.055,4):
        s_=p[abs(p[:,1]-y)<.02]
        if len(s_):A+=list(s_[np.linspace(0,len(s_)-1,14).astype(int)])
    dos=p[(p[:,2]<-.05)&(p[:,1]>q[152,1])];A+=list(dos[::max(1,len(dos)//40)]);ha=p[p[:,1]>q[10,1]+.055];A+=list(ha[::max(1,len(ha)//24)]);A=np.array(A)
    a=np.r_[q[ok],A];bb=np.r_[(q+d)[ok],A];u=np.unique(np.round(a,4),axis=0,return_index=True)[1];T_=TPS(a[u],bb[u],lisse=O.get('lisse',.004));v=T_(p)
    oe=b['v'][:,3]==2
    for sg in(-1,1):
        g=oe&(np.sign(p[:,0])==sg)
        if g.any():c0=p[g].mean(0);v[g]=p[g]+(T_(c0[None])[0]-c0)
    o=np.array(b['o']);o1=T_(o[None]*[1,1,1])[0];o2=T_(o[None]*[-1,1,1])[0];o=[float((o1[0]-o2[0])/2),float((o1[1]+o2[1])/2),float((o1[2]+o2[2])/2)]
    q2=T_(q);px=lambda X:((X-t)@R.T/s)[:,:2]*[1,-1];res=l[:,:2]-px(q2);r2=TPS(np.c_[q2[ok][:,:2]]*10,res[ok],lisse=.02,d=2);cx=q2[ok]
    def proj(X):
        a=px(X);e=cdist(X[:,:2],cx[::4,:2]).min(1);return a+r2(X[:,:2]*10)*(1-lisser(e,.012,.05))[:,None]
    return O,b,v,o,proj,R,Z,q2
def fabriquer(n,taille=768,voir=True):
    O,b,v,o,proj,R,Z,q2=ajuster(n);F=b['i'][0];p0=b['p'];f=b['rig']=='f'
    # la barbe et le menton prennent du volume
    N_=normales(v,F)
    if O.get('barbe'):
        ep,bas=O['barbe'];y0,y1=q2[152,1],q2[2,1];x=v[:,0];m=lisser(v[:,1],y0-.030,y0-.004)*(1-lisser(v[:,1],y1-.012,y1+.004))*lisser(v[:,2],-.012,.030)*(1-(np.exp(-((v[:,0]/.026)**4))*np.exp(-(((v[:,1]-(q2[13,1]+q2[14,1])/2)/.011)**4))));m=np.where(b['v'][:,3]==3,m*.25,m);v=v+N_*[1,.25,1]*(m*ep)[:,None];v[:,1]-=m*bas*lisser(v[:,1],y1,y0-.004)**1.0*(lisser(v[:,2],.0,.05));N_=normales(v,F)
    ip=np.asarray(Image.open(O['image']).convert('RGB')).astype('f4')/255;im=lin(ip);seg=Z['m'].astype('f4')/255
    # le portrait redressé de face
    P=np.c_[(v[:,0]-X0)*E,(Y0-v[:,1])*E];T_,Bc,Zb=raster(P,F,W0,H0,z=v[:,2]);pos=interp(T_,Bc,F,v);nn=interp(T_,Bc,F,N_);nn/=np.linalg.norm(nn,axis=-1,keepdims=True)+1e-9;ma=T_>=0;xy=np.zeros((H0,W0,2));xy[ma]=proj(pos[ma]);A=np.zeros((H0,W0,3));A[ma]=bil(im,xy[ma][:,0],xy[ma][:,1]);S=np.zeros((H0,W0,6));S[ma]=bil(seg,xy[ma][:,0],xy[ma][:,1]);nv=(nn@R.T)[...,2]
    peau=S[...,3]+S[...,2]*O.get('cou',1.);peau=gf(np.where(binary_erosion(peau>.6,iterations=5),1.,0.),3);w=lisser(nv,.18,.50)*peau*ma;w=np.clip(w,0,1)
    if O.get('front'):w*=1-lisser(pos[...,1],O['front']-.008,O['front']+.002)
    nc=lambda I,W,sg:gf(I*W[...,None],(sg,sg,0))/(gf(W,sg)[...,None]+1e-4)
    if O.get('cote'):x_=(np.arange(W0)+.5)/E+X0;w=w*lisser(x_*O['cote'],-.014,-.001)[None] # un seul côté du portrait est bien éclairé : l'autre en est le reflet
    # la lumière du portrait s'efface : chaque côté reprend la moyenne des deux
    lum=lambda I:(I@np.array([.3,.55,.15]))[...,None]
    for sg,pl in((70,O.get('plat',.55)),(26,O.get('plat2',.25))):
        LF=nc(A,w,sg);LS=(LF+LF[:,::-1])/2;mo=(LS*w[...,None]).sum((0,1))/w.sum();ci=LS*(mo/np.maximum(LS,1e-3))**pl;A=A*np.clip(ci/np.maximum(LF,1e-3),.35,3.2)
    if O.get('chroma'):
        # un portrait au couchant a une joue jaune et l'autre mauve : la peau reprend partout sa teinte moyenne, sauf les lèvres
        from skimage.draw import polygon2mask
        LE=[61,146,91,181,84,17,314,405,321,375,291,409,270,269,267,0,37,39,40,185];g=np.c_[(q2[LE,0]-X0)*E,(Y0-q2[LE,1])*E];ml=gf(polygon2mask((H0,W0),g[:,::-1])*1.,6);wl=w*(1-np.clip(ml*1.3,0,1));L_=np.array([.3,.55,.15])
        for sg in(40,9):
            LF=nc(A,wl,sg);te=LF/np.maximum(LF@L_,1e-3)[...,None];mo=(te*wl[...,None]).sum((0,1))/wl.sum();gain=np.clip(mo/np.maximum(te,.05),.4,2.5)**O['chroma'];k_=(1-ml*.8)[...,None];A=A*(gain*k_+1-k_)
    if O.get('vise'):mo=(A*w[...,None]).sum((0,1))/w.sum();A=A*(np.array(O['vise'])/mo) # le teint voulu, quand la lumière du portrait l'a faussé
    if O.get('levres'):
        from skimage.draw import polygon2mask
        LE=[61,146,91,181,84,17,314,405,321,375,291,409,270,269,267,0,37,39,40,185];g=np.c_[(q2[LE,0]-X0)*E,(Y0-q2[LE,1])*E];ml=gf(polygon2mask((H0,W0),g[:,::-1])*1.,4);L_=np.array([.3,.55,.15]);LF=nc(A,ml+1e-3,8);te=LF/np.maximum(LF@L_,1e-3)[...,None];v_=np.array(O['levres']);v_=v_/(v_@L_);A=A*(1+(np.clip(v_/np.maximum(te,.05),.4,2.5)-1)*ml[...,None]*.9)*(1-.22*ml[...,None])
    Af,wf=A[:,::-1],w[:,::-1];w2=wf*(1-w)*.98;C=(A*w[...,None]+Af*w2[...,None])/(w+w2+1e-4)[...,None];wt=np.clip(w+w2,0,1)
    # sur la planche de la tête
    uv=uvs(b['t']);N=taille;TU,BU,_=raster(uv*N,F,N,z=v[:,2]*0+1);mu=TU>=0;pu=interp(TU,BU,F,v);p0u=interp(TU,BU,F,p0);nu=interp(TU,BU,F,N_);ou=interp(TU,BU,F,b['t'][:,:2]/65535.);vi=interp(TU,BU,F,(b['v'][:,3]==2)*1.);int_=(ou[...,0]<.36)&(ou[...,1]>.58)&(p0u[...,1]>(1.55 if f else 1.595))
    tb=lin(np.asarray(Image.open(D+f"tetes/{O.get('base','m13')}-peau.webp").convert('RGB')).astype('f4')/255);Ht=tb.shape[0];Bt=np.zeros((N,N,3));Bt[mu]=bil(tb,ou[mu][:,0]*Ht,ou[mu][:,1]*Ht)
    fx,fy=(pu[...,0]-X0)*E,(Y0-pu[...,1])*E;Cu=np.zeros((N,N,3));wu=np.zeros((N,N));Cu[mu]=bil(C,fx[mu],fy[mu]);wu[mu]=bil(wt,fx[mu],fy[mu])[:,0];zf=np.zeros((N,N));zf[mu]=bil(np.where(ma,Zb,-9),fx[mu],fy[mu])[:,0];wu*=lisser(nu[...,2],.12,.42)*mu*~int_*(pu[...,2]>zf-.012)
    # la couleur de la peau : joues et front du portrait, puis la peau du modèle à ce ton pour les côtés et le cou
    jo=[50,280,101,330,151,9,108,337];jx=((q2[jo,0]-X0)*E).astype(int);jy=((Y0-q2[jo,1])*E).astype(int);ton=np.median([C[y-6:y+7,x-6:x+7].reshape(-1,3).mean(0) for x,y in zip(jx,jy)],0)*np.array(O.get('teint',(1,1,1)));tm=np.median(Bt[(abs(pu[...,1]-(q2[152,1]-.05))<.02)&mu&~int_&(pu[...,2]>-.03)],0);bs=Bt/np.maximum(gf(Bt,(9,9,0)),1e-3);Bn=ton*np.clip(Bt/tm,.25,1.6)**.8
    ch=lin(np.array(O['cheveux'])/255.);y_h=q2[10,1];cr=lisser(pu[...,1],y_h-.006,y_h+.012);cr=np.maximum(cr,(1-lisser(pu[...,2],-.03,-.012))*lisser(pu[...,1],q2[132,1]-.02,q2[132,1]+.0)*(1-np.exp(-((p0u[...,2]+.005)/.02)**2)*0));gr=np.random.default_rng(1).normal(size=(N,N));gr=gf(gr,(3.,.7));gr/=gr.std();Hc=ch*np.clip(.42+.14*gr,.15,1.)[...,None]
    Bn=Bn*(1-cr[...,None])+Hc*cr[...,None]
    Q=np.where(mu[...,None],pu,0).reshape(-1,3);XQ=proj(Q);hq=bil(seg,XQ[:,0],XQ[:,1])[:,1].reshape(N,N);Iq=bil(im,XQ[:,0],XQ[:,1]).reshape(N,N,3);wq=lisser(hq,.35,.75)*lisser(nu[...,2],.10,.4)*lisser(pu[...,1],q2[151,1]-.01,q2[151,1]+.004)*mu;lq=Iq@np.array([.3,.55,.15]);Bn=Bn*(1-wq[...,None])+Iq*wq[...,None];cr=np.maximum(cr*(pu[...,1]>q2[10,1]+.012)*1.,cr*wq);cr=np.maximum(cr,wq);yo_=o[1];tp=(1-lisser(pu[...,2],.022+(pu[...,1]-yo_)*.45,.036+(pu[...,1]-yo_)*.45))*lisser(pu[...,1],yo_+.004,yo_+.018)*(abs(pu[...,0])>.045)*mu
    if O.get('barbe') or O.get('pattes'):tp=np.maximum(tp,lisser(pu[...,2],-.002,.006)*(1-lisser(pu[...,2],.020,.034))*lisser(pu[...,1],yo_-.050,yo_-.030)*(1-lisser(pu[...,1],yo_+.01,yo_+.02))*(abs(pu[...,0])>.045)*mu*.85)
    tp=tp*np.clip(.9+.25*gr,.3,1)*~int_;Bn=Bn*(1-tp[...,None])+Hc*tp[...,None];cr=np.maximum(cr,tp*.6)
    if O.get('nu')!=1:wu*=1-cr*.0
    # raccord doux : la basse fréquence du fond rejoint celle du portrait
    G=nc(Cu,wu*(1-cr),22);wg=np.clip(gf(wu*(1-cr),22)*2.2,0,1)[...,None];BL=nc(Bn,mu*(1-cr)+1e-3,22);Bn=np.where(cr[...,None]>.5,Bn,Bn*(1-wg)+Bn*np.clip(G/np.maximum(BL,1e-3),.4,2.5)*wg)
    cu=gf(wu,1.2)*(wu>0);X=Cu*cu[...,None]+Bn*(1-cu[...,None])
    # les yeux : l'iris prend la couleur du portrait
    ir=lin(np.array(O['iris'])/255.);ex,ey=O.get('oeil_uv',(.2634,.9323));r=np.hypot(ou[...,0]-ex,ou[...,1]-ey);mi=(1-lisser(r,.0195,.0225))*(vi>.5)
    lb=(Bt@np.array([.3,.55,.15]));mo=lb[(r<.019)&(r>.010)&mu].mean() if ((r<.019)&(r>.010)&mu).any() else .1;X=np.where(int_[...,None],Bt,X);X=X*(1-mi[...,None])+(ir*np.clip(lb/mo,.05,6)[...,None])*mi[...,None]
    X=np.where(mu[...,None],X,0);
    for _ in range(6): # on déborde un peu autour des pièces
        k=binary_dilation(mu)&~mu;g=gf(X*mu[...,None],(1,1,0))/(gf(mu*1.,1)[...,None]+1e-6);X[k]=g[k];mu=mu|k
    Image.fromarray((np.clip(srgb(X),0,1)*255).round().astype('u1')).save(f'/tmp/tete3d/r/{n}-peau.png');cou=ton*np.array(O.get('teint_cou',(1,1,1)))
    np.savez_compressed(f'/tmp/tete3d/r/{n}-tete.npz',p=v,n=N_,uv=uv,j=b['j'],w=b['w'],v=b['v'],i0=b['i'][0],i1=b['i'][1],i2=b['i'][2],o=o,base=O.get('base','m13'),ton=cou,q=q2,rig=b['rig'],face=C.astype('f2'),fw=wt.astype('f2'));return v
if __name__=='__main__':
    import time
    for n in sys.argv[1:]:t=time.time();fabriquer(n);print(n,round(time.time()-t,1),flush=True)
