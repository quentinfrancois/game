# cheveux.py nom … : la chevelure, une coque sculptée d'après la silhouette du portrait → r/<nom>-coque.npz
import sys;sys.path.insert(0,'/tmp/tete3d')
from visage import *
from skimage.measure import marching_cubes
import fast_simplification as fs
from scipy.ndimage import distance_transform_edt as edt,map_coordinates,label,gaussian_filter1d as g1
def silhouette(n,O,proj,Z,q2,y):
    # largeur de la chevelure à chaque hauteur, lue sur le portrait
    x=np.arange(-.19,.19,.001);X,Y=np.meshgrid(x,y);P=np.c_[X.ravel(),Y.ravel(),np.full(X.size,-.015)];xy=proj(P);seg=Z['m'].astype('f4')/255;S=bil(seg,xy[:,0],xy[:,1]).reshape(X.shape+(6,));hp=(xy[:,0]>1)&(xy[:,0]<seg.shape[1]-1)&(xy[:,1]>1);hp=hp.reshape(X.shape)
    m=(S[...,1]>.5)&hp;t=m|((S[...,3]>.5)|(S[...,5]>.4))&(Y>q2[1,1])&hp;L,k=label(t);
    if k:
        c=np.bincount(L.ravel());c[0]=0;t&=L==c.argmax()
    m&=t;g=np.full(len(y),np.nan);d=g.copy()
    for i in range(len(y)):
        h=np.nonzero(t[i])[0]
        if len(h)>6:g[i],d[i]=x[h[0]],x[h[-1]]
    ch=m.sum(1)*.001;return g,d,ch
def coque(n,voir=False):
    O,b,v,o,proj,R,Z,q2=ajuster(n);z=np.load(f'/tmp/tete3d/r/{n}-tete.npz');v=z['p'];F=z['i0'];C=O.get('coupe',{});pas=.0035;gx=np.arange(-.17,.1701,pas);gy=np.arange(1.40,1.92,pas);gz=np.arange(-.21,.16,pas);y=gy
    g,d,ch=silhouette(n,O,proj,Z,q2,y);f=b['rig']=='f'
    # profil du crâne seul : largeur, arrière, avant à chaque hauteur
    # oreilles exclues : on prend le crâne au-dessus et on le prolonge
    yo=o[1];hl=np.full((len(y),4),np.nan)
    for i,Y in enumerate(y):
        s=v[(abs(v[:,1]-Y)<.007)]
        if len(s)>5:hl[i]=[s[:,0].min(),s[:,0].max(),s[:,2].min(),s[:,2].max()]
    ok=np.isfinite(hl[:,0]);ytop=v[:,1].max();hl=np.stack([np.interp(y,y[ok],hl[ok,k]) for k in range(4)],1)
    top=O.get('haut') or np.nanmax(np.where(np.isfinite(g),y,np.nan));top=max(top,ytop+.006);ep=top-ytop
    bas=C.get('bas');lo=y[(ch>.012)&np.isfinite(g)].min() if (ch>.012).any() else 1.6;bas=lo if bas is None else bas
    G=np.where(np.isfinite(g),g,-.0);Dd=np.where(np.isfinite(d),d,0.);
    # sous le menton un seul côté peut porter des cheveux : l'autre l'imite
    lar=np.maximum(-G,Dd);sy=C.get('sym',.6);gg=np.where(-G>.05,-G,lar);dd=np.where(Dd>.05,Dd,lar);m=(gg+dd)/2;gg=gg*(1-sy)+m*sy;dd=dd*(1-sy)+m*sy
    ov=(y>bas)&(y<top)&(lar>.05);gg=np.interp(y,y[ov],gg[ov]);dd=np.interp(y,y[ov],dd[ov]);gg,dd=g1(gg,2),g1(dd,2)
    if C.get('oreilles'):k=lisser(y,yo+.012,yo+.032);gg=np.minimum(gg,.0745+.0*y)*(1-k)+gg*k;dd=np.minimum(dd,.0745)*(1-k)+dd*k
    if C.get('crane'):sk=np.interp(y,y,np.maximum(np.minimum(hl[:,1],.0745),.05))+.004;gg=sk.copy();dd=sk.copy();gg=np.where(y>ytop-.075,gg[ref]*cal,gg) if 0 else gg;dd=dd
    et=C.get('large',1.);gg*=et;dd*=et
    # calotte : on ferme en haut comme une ellipse
    q=np.clip((y-(ytop-.075))/(top-(ytop-.075)),0,1);cal=np.sqrt(np.clip(1-q**2.3,0,1));ref=np.argmin(abs(y-(ytop-.075)));gg=np.where(y>ytop-.075,np.minimum(np.maximum(gg,0),gg[ref]*1.03)*0+gg[ref]*cal,gg);dd=np.where(y>ytop-.075,dd[ref]*cal,dd)
    # profil : arrière et avant
    er=C.get('arriere',ep*.9+.004);zb=hl[:,2]-er;yn=yo-.045;ib=np.argmin(abs(y-yn));zb=np.where(y<yn,np.minimum(hl[:,2]-er*.6,zb[ib]+C.get('creux',.35)*(yn-y)),zb)
    zc=-.02;zbt=zb[ref];zb=np.where(y>ytop-.075,zc+(zbt-zc)*np.sqrt(np.clip(1-q**2.6,0,1)),zb)
    xm=np.linspace(-.022,.022,23);ym=np.arange(q2[151,1],ytop+.01,.001);XM,YM=np.meshgrid(xm,ym);xy=proj(np.c_[XM.ravel(),YM.ravel(),np.interp(YM.ravel(),y,hl[:,3])]);hm=bil(Z['m'].astype('f4')/255,xy[:,0],xy[:,1])[:,1].reshape(XM.shape).mean(1)>.5;ya=C.get('ligne') or (float(ym[np.argmax(hm)]) if hm.any() else q2[10,1]+.02);ya=min(max(ya,q2[10,1]-.012),ytop-.022);ya=q2[9,1]+.010 if C.get('frange') else ya
    zf=hl[:,3]+C.get('avant',ep*.55+.003)*lisser(y,ya-.004,ya+C.get('montee',.028))-.0035*(1-lisser(y,ya-.002,ya+.010));iv=np.argmin(abs(y-ya));zt=np.interp(y,[bas,yo-.06,yo,ya-.012,ya+.006],[C.get('zbas',-.03 if C.get('oreilles') else .0),C.get('zbas',-.03 if C.get('oreilles') else .0),C.get('tempe',-.012 if C.get('oreilles') else .028),C.get('tempe',-.012 if C.get('oreilles') else .028)+.020,zf[iv]]);zf=np.where(y<ya+.006,np.minimum(zt,zf+9),zf);zf=np.where(y>ytop-.06,zc+(np.interp(ytop-.06,y,zf)-zc)*np.sqrt(np.clip(1-np.clip((y-(ytop-.06))/(top-(ytop-.06)),0,1)**2.2,0,1)),zf);zf,zb=g1(zf,1.5),g1(zb,3.5);gg,dd=g1(gg,3),g1(dd,3)
    X,Y,Zz=np.meshgrid(gx,gy,gz,indexing='ij');A=np.where(X<0,gg[None,:,None],dd[None,:,None]);A=np.maximum(A,.002);zm=(zf+zb)/2;c=np.maximum((zf-zb)/2,.002);ex=C.get('carre',2.35);u=(np.abs(X)/A)**ex+(np.abs(Zz-zm[None,:,None])/c[None,:,None])**ex;r=u**(1/ex);sd=(r-1)*np.minimum(A,c[None,:,None]);sd=np.where((Y>top)|(Y<1.405),.03,sd);sd=np.maximum(sd,(Y-top)*.8)
    # mèches : des creux et des bosses qui suivent la chute des cheveux
    rg=np.random.default_rng(C.get('graine',3));az=np.arctan2(X,-(Zz+.02));ro=np.hypot(X,Zz+.02);on=C.get('onde',.5);fr=C.get('meche',13);am=C.get('relief',.0055);dy=(ytop-Y);ph=[rg.uniform(0,6.28,9) for _ in range(6)]
    def per(a,k,p):return sum(np.sin(a*j+p[i])*w for i,(j,w) in enumerate(((k,.6),(k+3,.5),(k*2+1,.35))))
    w1=on*(.9*np.sin(dy*C.get('freq',70)+per(az,3,ph[0])*1.4)+.5*np.sin(dy*C.get('freq',70)*1.9+per(az,5,ph[1])*1.6));me=per(az+w1*.16,fr,ph[2])+.55*per(az+w1*.22,int(fr*1.9),ph[3]);fa=np.clip(ro/.05,0,1)*(1-.8*lisser(Zz,.02,.06)*(1-lisser(Y,ya+.004,ya+.035)));sd=sd-am*me*fa*np.clip((Y-bas)/.02+.4,.3,1)-am*on*.7*np.sin(dy*C.get('freq',70)*1.3+per(az,4,ph[4])*2)*fa
    # le bas se découpe en pointes
    po=bas+.012*per(az,9,ph[5])*C.get('pointe',1.)+.006*np.sin(az*31);sd=np.maximum(sd,(po-Y)*.75);sd=gf(sd,.7)
    Vv,Ff,_,_=marching_cubes(sd.astype('f4'),0.);Vv=Vv*pas+[gx[0],gy[0],gz[0]];Ff=Ff[:,::-1] if np.cross(Vv[Ff[:,1]]-Vv[Ff[:,0]],Vv[Ff[:,2]]-Vv[Ff[:,0]])[np.arange(len(Ff))].dot([0,0,0]).sum()>0 else Ff
    vol=np.einsum('ij,ij->i',Vv[Ff[:,0]]-Vv.mean(0),np.cross(Vv[Ff[:,1]]-Vv.mean(0),Vv[Ff[:,2]]-Vv.mean(0))).sum();Ff=Ff if vol>0 else Ff[:,::-1]
    # ce qui est caché dans la tête s'enlève
    import trimesh
    kk=np.unique(np.round(v*20000).astype('i8'),axis=0,return_index=True,return_inverse=True);tm=trimesh.Trimesh(v[kk[1]],kk[2].ravel()[F],process=False);from scipy.spatial import cKDTree;nv=normales(v,F);D_,I=cKDTree(v).query(Vv);ins=((Vv-v[I])*nv[I]).sum(1);cache=ins<-.006;Ff=Ff[~cache[Ff].all(1)];us=np.unique(Ff);mp=np.full(len(Vv),-1);mp[us]=np.arange(len(us));Vv=Vv[us];Ff=mp[Ff]
    # morceaux isolés
    m_=trimesh.Trimesh(Vv,Ff,process=False);co=trimesh.graph.connected_component_labels(m_.edges_unique,node_count=len(Vv));nb=np.bincount(co);gd=nb>nb.max()*.04;Ff=Ff[gd[co[Ff[:,0]]]];us=np.unique(Ff);mp=np.full(len(Vv),-1);mp[us]=np.arange(len(us));Vv=Vv[us];Ff=mp[Ff]
    P_,F_=fs.simplify(Vv.astype('f4'),Ff.astype('i4'),target_count=C.get('tris',4200));np.savez(f'/tmp/tete3d/r/{n}-coque.npz',p=P_,f=F_,bas=bas,top=top,ya=ya);print(n,'ligne',round(ya,3),'haut',round(float(top),3),'crâne',round(float(ytop),3),'bas',round(float(bas),3),len(P_),len(F_),flush=True);return P_,F_
if __name__=='__main__':
    for n in sys.argv[1:]:coque(n)
