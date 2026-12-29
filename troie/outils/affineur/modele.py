# La même méthode que jeu/affineur.js, en version que l'on peut faire apprendre. Images : bas en haut, comme sur la carte graphique.
import jax, jax.numpy as jnp, numpy as np, json
W,H=1280,800
def yc(c): r,g,b=c[...,0],c[...,1],c[...,2]; return jnp.stack([.25*r+.5*g+.25*b,.5*r-.5*b,-.25*r+.5*g-.25*b],-1)
def rv(c): t=c[...,0]-c[...,2]; return jnp.stack([t+c[...,1],c[...,0]+c[...,2],t-c[...,1]],-1)
def pris(a,y,x): h,w=a.shape[:2]; return a[jnp.clip(y,0,h-1),jnp.clip(x,0,w-1)]
def bilin(a,Y,X): # X, Y en points, centre du premier = .5
    y=Y-.5; x=X-.5; y0=jnp.floor(y); x0=jnp.floor(x); fy=(y-y0)[...,None]; fx=(x-x0)[...,None]; y0=y0.astype(int); x0=x0.astype(int)
    return (pris(a,y0,x0)*(1-fx)+pris(a,y0,x0+1)*fx)*(1-fy)+(pris(a,y0+1,x0)*(1-fx)+pris(a,y0+1,x0+1)*fx)*fy
def catmull(a,Y,X,c=.5):
    cy=jnp.floor(Y-.5)+.5; cx=jnp.floor(X-.5)+.5; fy=(Y-cy)[...,None]; fx=(X-cx)[...,None]
    def w(f): f2=f*f; f3=f2*f; w0=c*(2*f2-f3-f); w1=(2-c)*f3-(3-c)*f2+1; w3=c*(f3-f2); return w0,w1,1-w0-w1-w3,w3
    a0,a1,a2,a3=w(fx); b0,b1,b2,b3=w(fy); a12=a1+a2; b12=b1+b2; mx=cx+(a2/a12)[...,0]; my=cy+(b2/b12)[...,0]
    s=bilin(a,cy-1,mx)*a12*b0+bilin(a,my,cx-1)*a0*b12+bilin(a,my,mx)*a12*b12+bilin(a,my,cx+2)*a3*b12+bilin(a,cy+2,mx)*a12*b3
    return s/(a12*b0+a0*b12+a12*b12+a3*b12+a12*b3)
P10,P14=-2401/2399,-4800/2399
def mouvement(m,av,d,v,loin=None): # comme MOUV ; une fois pour toutes, sur l'image entière. loin : la distance retenue à l'image d'avant
    w,h=m['w'],m['h']; IV=np.array(m['IV'],float).reshape(4,4).T; V=np.array(av['VP'],float).reshape(4,4).T; P=np.pad(d,1,mode='edge'); S=np.stack([P[1+y:1+y+h,1+x:1+x+w] for y in(-1,0,1) for x in(-1,0,1)]); k=S.argmin(0); D=S.min(0); y,x=np.mgrid[0:h,0:w]; by=np.clip(y+k//3-1,0,h-1); bx=np.clip(x+k%3-1,0,w-1)
    u=(bx+.5)/w; t=(by+.5)/h; p=np.stack([u*2-1,t*2-1,D*2-1,np.ones_like(D)],-1)@(V@IV).T; p=p/p[...,3:]; a=p[...,:2]*.5+.5
    mv=np.stack([u-m['J'][0]/w-a[...,0]+v[by,bx,0],t-m['J'][1]/h-a[...,1]+v[by,bx,1]],-1); D1=P14/(D*2-1+P10); occ=np.zeros((h,w))
    if loin is not None: hx=np.clip(np.floor(x+.5-m['J'][0]-mv[...,0]*w),0,w-1).astype(int); hy=np.clip(np.floor(y+.5-m['J'][1]-mv[...,1]*h),0,h-1).astype(int); at=P14/(p[...,2]+P10); av_=loin[hy,hx]; q=np.clip((at-av_-.004*at-.4)/.9,0,1); occ=q*q*(3-2*q)
    return mv.astype(np.float32),occ.astype(np.float32),D1
def conv(x,k,b): return jax.lax.conv_general_dilated(x[None],k,(1,1),'SAME',dimension_numbers=('NHWC','HWIO','NHWC'))[0]+b
def reseau(p,x):
    for i in range(2): x=jnp.clip(conv(x,p[f'k{i}'],p[f'b{i}']),0,4)
    i=2; return conv(x,p[f'k{i}'],p[f'b{i}'])
FIXE=jnp.array([1.,1.6,.55,1.]) # confiance, marge, finesse du noyau, piqué
def pas(hist,lr,mv,J,neuf,p,R): # hist (Hp,Wp,4) ; lr (h,w,3) dans 0..1 ; mv en points fins (y,x) ; R = réglages fixes
    Hp,Wp=hist.shape[:2]; h,w=lr.shape[:2]; K=Wp/w; L=yc(lr); occ=mv[...,2]; mv=mv[...,:2]; Y,X=jnp.mgrid[0:Hp,0:Wp]+.5; py=Y/K+J[1]; px=X/K+J[0]; cy=jnp.floor(py).astype(int); cx=jnp.floor(px).astype(int); fy=py-cy-.5; fx=px-cx-.5
    if p is not None:
        y,x=jnp.mgrid[0:h,0:w]+.5; hy=(y-J[1])*K-mv[...,1]; hx=(x-J[0])*K-mv[...,0]; hb=bilin(hist,hy,hx); hc=yc(hb[...,:3]); ent=jnp.concatenate([L[...,:2]*jnp.array([1.,2.]),occ[...,None],(hc-L)*jnp.array([4.,4.,4.]),hb[...,3:]/14,jnp.minimum(jnp.abs(mv).sum(-1,keepdims=True)/8,1)],-1)
        s=reseau(p,ent); s=bilin(s,py,px); conf=jax.nn.sigmoid(s[...,0]+2)*1.13; g=1.6*jnp.exp(jnp.clip(s[...,1],-2,2)); ser=.8*jnp.exp(jnp.clip(s[...,2],-2.,2.)); cub=.5+.5*jnp.tanh(s[...,3:4]); piq=jax.nn.sigmoid(p['pq'][0])
    else: conf=jnp.ones((Hp,Wp)); g=jnp.full((Hp,Wp),R[0]); ser=jnp.full((Hp,Wp),R[4]); cub=R[5] if len(R)>5 else .5; piq=.85
    S=0;Wt=0;M1=0;M2=0;P=0;lo=9.;hi=-9.;wm=0.
    for a in(-1,0,1):
        for b in(-1,0,1):
            s=pris(L,cy+a,cx+b); r=(a-fy)**2+(b-fx)**2; k=jnp.exp(-r*ser*K*K); v=jnp.exp(-r*1.4); S=S+s*k[...,None]; Wt=Wt+k; M1=M1+s*v[...,None]; M2=M2+s*s*v[...,None]; P=P+v; lo=jnp.minimum(lo,s); hi=jnp.maximum(hi,s); wm=jnp.maximum(wm,k)
    S=S/(Wt[...,None]+1e-9); M1=M1/P[...,None]; M2=M2/P[...,None]; e=jnp.sqrt(jnp.maximum(M2-M1*M1,1e-8)); mvp=pris(mv,cy,cx); hy=Y-mvp[...,1]; hx=X-mvp[...,0]
    hh=catmull(hist,hy,hx,cub); Hc=yc(jnp.maximum(hh[...,:3],0)); n=jnp.clip(hh[...,3],0,R[3]); g=g[...,None]; A=jnp.maximum(lo,M1-e*g)-R[2]; B=jnp.minimum(hi,M1+e*g)+R[2]; G=jnp.clip(Hc,A,B); d=(Hc-G)*jnp.array([1.,.6,.6]); ec=jnp.sqrt((d*d).sum(-1)+1e-10)
    n=n*(1-(R[6] if len(R)>6 else 0)*jnp.minimum(jnp.sqrt((mvp**2).sum(-1))/2,1))*(jnp.clip(1-ec*R[1],.15,1) if p is None else jnp.clip(conf,0,1)); hors=(hy<0)|(hx<0)|(hy>Hp)|(hx>Wp)|neuf; n=jnp.where(hors,0,n); t=(wm/(n+wm+1e-9))[...,None]
    return jnp.concatenate([jnp.maximum(rv(G*(1-t)+S*t),0),jnp.minimum(n+wm,R[3])[...,None]],-1),piq
def piquer(c,f):
    P=jnp.pad(c,((1,1),(1,1),(0,0)),mode='edge'); b,h,d,x=P[2:,1:-1],P[:-2,1:-1],P[1:-1,:-2],P[1:-1,2:]; mn=jnp.minimum(jnp.minimum(b,d),jnp.minimum(x,h)); mx=jnp.maximum(jnp.maximum(b,d),jnp.maximum(x,h)); a=jnp.minimum(mn,c)/(4*mx+1e-4); z=(1-jnp.maximum(mx,c))/(4*mn-4-1e-4); l=jnp.maximum(-a,z).max(-1); k=(jnp.clip(l,-.1875,0)*f)[...,None]
    return jnp.clip((k*(b+d+x+h)+c)/(4*k+1),0,1)
def lire(f,w,h): return np.fromfile(f,np.uint8).reshape(h,w,4)[...,:3]
def scene(s,n):
    M=json.load(open(f'donnees/{s}/meta.json')); I=[]; av=None; loin=None
    for i,m in enumerate(M['images']):
        m=m[n]; w,h=m['w'],m['h']; d=np.fromfile(f'donnees/{s}/{n}_{i}.d',np.uint8).reshape(h,w,4).astype(float); d=d[...,0]/255+d[...,1]/65025+d[...,2]/16581375; v=np.fromfile(f'donnees/{s}/{n}_{i}.v',np.float32).reshape(h,w,2); mv,occ,loin=mouvement(m,av or m,d,v,loin); I.append((lire(f'donnees/{s}/{n}_{i}.c',w,h),np.concatenate([mv*np.array([W,H],np.float32),occ[...,None]],-1),np.array(m['J'],np.float32))); av=m
    return I,{i:lire(f'donnees/{s}/ref_{i}.c',W,H) for i in range(M['T']-M['REFS'],M['T'])}
R0=jnp.array([1.6,6.,.004,14.,.55])
