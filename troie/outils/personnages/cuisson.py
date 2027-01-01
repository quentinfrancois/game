# Outils communs : alléger, peindre le relief fin dans une image, ombrer les creux, poser les poids
import bpy,numpy as np,sys
from scipy.sparse import coo_matrix,diags
def normales(v,f):
    c=np.cross(v[f[:,1]]-v[f[:,0]],v[f[:,2]]-v[f[:,0]]);n=np.zeros_like(v)
    for k in range(3):np.add.at(n,f[:,k],c)
    return n/np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-12)
def tri(F):
    F=np.asarray(F);return F if F.shape[1]==3 else np.concatenate([F[:,[0,1,2]],F[:,[0,2,3]]])
def lissage(w,f,n,k=.5,nv=None):
    """moyenne de voisin en voisin, n fois"""
    nv=nv or len(w);e=np.concatenate([f[:,[a,(a+1)%f.shape[1]]] for a in range(f.shape[1])]);A=coo_matrix((np.ones(len(e)*2),(np.r_[e[:,0],e[:,1]],np.r_[e[:,1],e[:,0]])),shape=(nv,nv)).tocsr();A.data[:]=1;A=diags(1/np.maximum(np.asarray(A.sum(1)).ravel(),1))@A
    for _ in range(n):w=w*(1-k)+k*(A@w)
    return w
def objet(n,v,f,uv=None,lisse=True):
    me=bpy.data.meshes.new(n);me.from_pydata(np.c_[v[:,0],-v[:,2],v[:,1]].tolist(),[],[list(map(int,q)) for q in f]);me.polygons.foreach_set('use_smooth',[lisse]*len(me.polygons))
    if uv is not None:l=me.uv_layers.new(name='uv');l.data.foreach_set('uv',np.asarray(uv,'f4').ravel())
    o=bpy.data.objects.new(n,me);bpy.context.scene.collection.objects.link(o);return o
def lire_objet(o):
    """sommets dédoublés aux coutures ; rend v, f, uv et l'indice du sommet d'origine"""
    dg=bpy.context.evaluated_depsgraph_get();me=o.evaluated_get(dg).to_mesh();me.calc_loop_triangles();V=np.zeros(len(me.vertices)*3,'f4');me.vertices.foreach_get('co',V);V=V.reshape(-1,3);V=np.c_[V[:,0],V[:,2],-V[:,1]];n=len(me.loop_triangles);L=np.zeros(n*3,'i4');me.loop_triangles.foreach_get('loops',L);Vi=np.zeros(n*3,'i4');me.loop_triangles.foreach_get('vertices',Vi);U=np.zeros(len(me.loops)*2,'f4');me.uv_layers[0].data.foreach_get('uv',U);U=U.reshape(-1,2)[L]
    c=np.c_[Vi,np.round(U*8192)].astype('i8');_,a,inv=np.unique(c,axis=0,return_index=True,return_inverse=True);return V[Vi[a]].astype(float),inv.reshape(-1,3),U[a].astype(float),Vi[a]
def alleger(v,f,uv,cible,n='bas'):
    o=objet(n,v,f,uv);m=o.modifiers.new('d','DECIMATE');t=len(tri(f));m.ratio=min(1,cible/t);m.use_collapse_triangulate=True;r=lire_objet(o);bpy.data.objects.remove(o);return r
def raster(uv,f,attrs,T):
    """peint les attributs des sommets dans l'image (T = largeur, hauteur) ; v vers le haut"""
    W,H=T;out=[np.zeros((H,W,a.shape[1])) for a in attrs];id=np.full((H,W),-1,'i4');P=np.c_[uv[:,0]*W-.5,(1-uv[:,1])*H-.5]
    for k,(a,b,c) in enumerate(f):
        p,q,r=P[a],P[b],P[c];x0,x1=int(np.floor(min(p[0],q[0],r[0]))),int(np.ceil(max(p[0],q[0],r[0])));y0,y1=int(np.floor(min(p[1],q[1],r[1]))),int(np.ceil(max(p[1],q[1],r[1])))
        x0=max(x0,0);y0=max(y0,0);x1=min(x1,W-1);y1=min(y1,H-1)
        if x1<x0 or y1<y0:continue
        d=(q[0]-p[0])*(r[1]-p[1])-(r[0]-p[0])*(q[1]-p[1])
        if abs(d)<1e-12:continue
        X,Y=np.meshgrid(np.arange(x0,x1+1),np.arange(y0,y1+1));l1=((X-p[0])*(r[1]-p[1])-(r[0]-p[0])*(Y-p[1]))/d;l2=((q[0]-p[0])*(Y-p[1])-(X-p[0])*(q[1]-p[1]))/d;l0=1-l1-l2;m=(l0>-.02)&(l1>-.02)&(l2>-.02)
        if not m.any():continue
        yy,xx=Y[m],X[m];id[yy,xx]=k
        for o,at in zip(out,attrs):o[yy,xx]=l0[m][:,None]*at[a]+l1[m][:,None]*at[b]+l2[m][:,None]*at[c]
    return out,id
def boucher(I,m,n=12):
    """étale les bords hors des îlots, pour que le flou de loin ne ramène pas de noir"""
    from scipy.ndimage import distance_transform_edt
    d,(y,x)=distance_transform_edt(~m,return_indices=True);return I[y,x]
def relief(hv,hf,huv,bv,bf,buv,T,hn=None):
    """normales fines écrites dans le repère que three.js recalcule à l'écran (getTangentFrame)"""
    hn=normales(hv,hf) if hn is None else hn;(N,),ih=raster(huv,hf,[hn],T);n=normales(bv,bf);(B,),ib=raster(buv,bf,[n],T);m=(ih>=0)&(ib>=0);k=ib[m];nb=B[m];nb/=np.linalg.norm(nb,axis=1,keepdims=True);nh=N[m];nh/=np.maximum(np.linalg.norm(nh,axis=1,keepdims=True),1e-9)
    u=np.c_[buv[:,0],1-buv[:,1]];q0=bv[bf[k,1]]-bv[bf[k,0]];q1=bv[bf[k,2]]-bv[bf[k,0]];s0=u[bf[k,1]]-u[bf[k,0]];s1=u[bf[k,2]]-u[bf[k,0]]
    # même formule que le jeu, aux dérivées près : q0,q1 servent d'axes d'écran ; l'orientation suit celle de la face
    sg=np.sign((np.cross(q0,q1)*nb).sum(1))[:,None];a=np.cross(q1,nb);b=np.cross(nb,q0);Tt=(a*s0[:,:1]+b*s1[:,:1])*sg;Bt=(a*s0[:,1:]+b*s1[:,1:])*sg;det=np.maximum((Tt**2).sum(1),(Bt**2).sum(1));e=1/np.sqrt(np.maximum(det,1e-20));M=np.stack([Tt*e[:,None],Bt*e[:,None],nb],2)
    bad=abs(np.linalg.det(M))<.02;M[bad]=np.eye(3);r=np.linalg.solve(M,nh[:,:,None])[:,:,0];r[bad]=[0,0,1];r[:,2]=np.maximum(r[:,2],.12);r/=np.linalg.norm(r,axis=1,keepdims=True);I=np.zeros((T[1],T[0],3));I[...,2]=1;I[m]=r;return boucher(I,m),m
def creux(o,T,ech=48,dist=.25,autres=()):
    """occlusion : ce que le ciel n'atteint pas"""
    S=bpy.context.scene;S.render.engine='CYCLES';S.cycles.samples=ech;S.cycles.use_denoising=False
    if S.world is None:S.world=bpy.data.worlds.new('w')
    S.world.light_settings.distance=dist;im=bpy.data.images.new('ao',T[0],T[1],float_buffer=True);M=bpy.data.materials.new('ao');M.use_nodes=True;t=M.node_tree.nodes.new('ShaderNodeTexImage');t.image=im;M.node_tree.nodes.active=t;o.data.materials.clear();o.data.materials.append(M)
    for q in S.objects:q.select_set(False)
    o.select_set(True);bpy.context.view_layer.objects.active=o;S.render.bake.margin=8;S.render.bake.use_clear=True;bpy.ops.object.bake(type='AO');A=np.array(im.pixels[:]).reshape(T[1],T[0],4)[::-1,:,0].copy();bpy.data.images.remove(im);return A
