# les deux mains d'une statue → maillages posés dans le repère de batir.py
import sys;sys.path.insert(0,'/tmp/st')
from mains import *
def droite(W,E,cx,cy,x_w=(-.56,-.83,.25),ech=1.20,haut=(0,0,1)):
    m=Main('r',ech);m.sens=-1.;x=u(x_w);z=u(np.array([0,0,1.])-x*x[2]);R=np.stack([x,np.cross(z,x),z],1)  # colonnes : axes de la main
    loc=lambda p:(np.asarray(p,float)-W)@R
    c=loc([cx,cy,W[2]]);a=R.T@np.array(haut,float);b=BVHTree.FromPolygons(*[q.tolist() for q in cylindre(c,a,.0205)])
    c0=c+a*((0-c)@a);print('hampe dans la main',c.round(3),a.round(2))
    # les doigts se serrent sur la hampe
    serrer(m,1.,dict(index=-8,middle=-1,ring=6,pinky=14))
    for f in DOIGTS:
        print(f,m.fermer(f,b,np.radians([88,105,75])))
    m.pliure=u(np.cross(u(m.J['thumb2']-m.J['thumb1']),[0,1.,0]));
    i2=m.pt('index3')*.45+m.pt('index4')*.25+m.pt('middle3')*.3;ax_=c+a*((i2-c)@a);n=u(i2-ax_);print('bout',i2.round(3),n.round(2));pouce(m,b,i2+n*(m.E['index3']+m.E['thumb3']+.001),poids=2.,lim=(1.05,1.15),colle=.0,doigts=('index','middle'))
    viser(m,R,W,E);return m,R,W
def chair(m,R,W):
    import bpy
    def lisse(v,n=2):
        me=bpy.data.meshes.new('m');me.from_pydata(v.tolist(),[],m.F.tolist());o=bpy.data.objects.new('m',me);bpy.context.scene.collection.objects.link(o);q=o.modifiers.new('s','SUBSURF');q.levels=q.render_levels=n
        e=o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh();V=np.empty(len(e.vertices)*3,'f4');e.vertices.foreach_get('co',V);N=np.empty(len(e.vertices)*3,'f4');e.vertices.foreach_get('normal',N);F=np.empty(len(e.polygons)*4,'i4');e.polygons.foreach_get('vertices',F);bpy.data.objects.remove(o);return V.reshape(-1,3).astype(float),N.reshape(-1,3).astype(float),F.reshape(-1,4)
    r,_,_=lisse(m.V);X,N,F=lisse(m.peau());s=np.sign(((X-X.mean(0))*N).sum(1).mean());X=relief(m,X,N*s,r,None)
    if s<0:F=F[:,::-1]
    # les jointures : arrondies, sans pointe
    import scipy.sparse as sp
    e=np.concatenate([F[:,[0,1]],F[:,[1,2]],F[:,[2,3]],F[:,[3,0]]]);n=len(X);A=sp.coo_matrix((np.ones(len(e)),(e[:,0],e[:,1])),(n,n)).tocsr();A=((A+A.T)>0).astype(float);L=sp.diags(1/np.asarray(A.sum(1)).ravel())@A
    w=np.clip(sum(np.exp(-((r-m.J[q+'1']-np.array([0,m.ds*.012,0]))**2).sum(1)/.013**2)+.5*np.exp(-((r-m.J[q+'2']-np.array([0,m.ds*.010,0]))**2).sum(1)/.008**2) for q in DOIGTS),0,1)[:,None]
    for _ in range(14):X=X+(L@X-X)*.5*w
    ax=R@u(R.T@R[:,0]-u(m.T['lowerarm'][0]@m.coude));return dict(v=X@R.T+W,f=F,r=r,W=W,ax=ax)
PZ_=.100
def gauche(W,E,ecu,x_w,ech=1.20,pen=0.,maxi=(72,55,35)):
    m=Main('l',ech);m.sens=1.;x=u(x_w);y0=np.array([0,0,1.])+np.array([0,pen,0]);y=u(y0-x*(x@y0));z=np.cross(x,y);R=np.stack([x,y,z],1);loc=lambda p:(np.asarray(p,float)-W)@R
    v,t=ecu;v=loc(v);k=(np.linalg.norm(v,axis=1)<.30)[t].all(1);b=BVHTree.FromPolygons(v.tolist(),t[k].tolist())
    serrer(m,.9,dict(index=1,middle=-1,ring=-2,pinky=-3))
    for f in DOIGTS:
        print(f,m.fermer(f,b,np.radians(maxi)))
    m.pliure=u(np.cross(u(m.J['thumb2']-m.J['thumb1']),[0,-1.,0]));
    pouce(m,b,[.120,-.070,.070],poids=1.2,lim=(1.,.55),colle=.25,doigts=('index',))   # le pouce tombe devant, à côté de l'index
    viser(m,R,W,E);return m,R,W

def viser(m,R,W,E):
    """l'avant-bras de la main suit celui de la statue (coude E)"""
    e=R.T@(np.asarray(E)-W);a,b=u(m.coude),u(e);c=np.cross(a,b);t=np.arctan2(np.linalg.norm(c),a@b);m.T['lowerarm']=(axe(c,t) if t>1e-4 else np.eye(3),np.zeros(3))
def boucher(v,f):
    """ferme les trous d'un maillage (éventail au centre de chaque bord)"""
    f=[list(map(int,q)) for q in f];A={}
    for q in f:
        for a,b in zip(q,q[1:]+q[:1]):A[(a,b)]=1
    nx={b:a for a,b in A if (b,a) not in A};v=list(map(np.asarray,v))
    while nx:
        d=next(iter(nx));L=[d];k=nx.pop(d)
        while k!=d and k in nx:L.append(k);k=nx.pop(k)
        v.append(np.mean([v[i] for i in L],0));c=len(v)-1
        for a,b in zip(L,L[1:]+L[:1]):f.append([a,b,c])
    return np.array(v),f
def greffer(v,F,xr,cote,M,pas=.0011):
    """v,F : corps posé ; xr : abscisse au repos le long du bras ; M : chair() de la main. Rend le corps coupé et la pièce soudée"""
    import bpy
    from scipy.spatial import cKDTree
    def sous(k):
        t=F[k];us=np.unique(t);re=np.zeros(len(v),int);re[us]=np.arange(len(us));return v[us],re[t],xr[us]
    a,ta,xa=sous(((xr>.565)&(xr<.678))[F].all(1));a_,ta_=boucher(a,ta);h_,th_=boucher(M['v'],M['f'])
    V=np.concatenate([a_,h_]);P=[list(map(int,q)) for q in ta_]+[[int(i)+len(a_) for i in q] for q in th_]
    me=bpy.data.meshes.new('m');me.from_pydata(V.tolist(),[],P);o=bpy.data.objects.new('m',me);bpy.context.scene.collection.objects.link(o);q=o.modifiers.new('r','REMESH');q.mode='VOXEL';q.voxel_size=pas
    e=o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh();X=np.empty(len(e.vertices)*3,'f4');e.vertices.foreach_get('co',X);X=X.reshape(-1,3).astype(float);e.calc_loop_triangles();T=np.empty(len(e.loop_triangles)*3,'i4');e.loop_triangles.foreach_get('vertices',T);T=T.reshape(-1,3);bpy.data.objects.remove(o)
    # lissage : léger partout, fort au poignet
    import scipy.sparse as sp
    from scipy.sparse.csgraph import connected_components
    E=np.concatenate([T[:,[0,1]],T[:,[1,2]],T[:,[2,0]]]);n=len(X);A=sp.coo_matrix((np.ones(len(E)),(E[:,0],E[:,1])),(n,n)).tocsr();A=((A+A.T)>0).astype(float)
    nc,lab=connected_components(A);g=np.bincount(lab).argmax();k=lab==g;re=np.cumsum(k)-1;T=re[T[k[T].all(1)]];X=X[k];A=A[k][:,k];L=sp.diags(1/np.asarray(A.sum(1)).ravel())@A
    W=M['W'];ax=M['ax'];s=(X-W)@ax;w=np.exp(-((s+.004)/.022)**2)  # s : le long de la main, 0 au poignet
    d,_=cKDTree(M['v']).query(X);w=np.maximum(w,.0)
    w=np.exp(-((s-.0)/.034)**2)
    w0=np.exp(-((s+.004)/.014)**2)
    for i in range(2):X=X+(L@X-X)*.5
    for i in range(60):X=X+(L@X-X)*(w0*.6)[:,None]
    for i in range(500):X=X+(L@X-X)*(w*(.63 if i%2==0 else -.655))[:,None]
    # la pièce rejoint exactement l'avant-bras de la statue
    from mathutils.bvhtree import BVHTree as B_
    b=B_.FromPolygons(a.tolist(),ta.tolist());K=cKDTree(a);_,j=K.query(X);q=np.clip((.650-xa[j])/.035,0,1)*(s<-.01)
    for i in np.where(q>0)[0]:
        h=b.find_nearest(Vector(X[i]))
        if h[0] is not None and h[3]<.012:X[i]+=(np.array(h[0])+np.array(h[1])*.00015-X[i])*q[i]
    T=T[~((xa[j]<.603)&(s<-.03))[T].any(1)];k=~(xr>.612)[F].all(1);return F[k],X,T
