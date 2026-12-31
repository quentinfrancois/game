# la cuisson : corps légers, dépliage, puis chaque point des deux images est peint par le calcul (planches, clous, bronze, étoffe)
import bpy,numpy as np,pickle,sys,time,json
from scipy.ndimage import map_coordinates
import pieces as K
t0=time.time();TA=int(sys.argv[1]) if len(sys.argv)>1 else 2048;SS=2;FIN=[1,.34,.11,.045]
P=pickle.load(open('pieces.pkl','rb'));OS=K.OS;NB=len(OS)
bpy.ops.wm.read_factory_settings(use_empty=True);S=bpy.context.scene;S.render.engine='CYCLES';S.cycles.device='CPU'
from cuire_vol import VOL
cle=lambda p:p['os'] if p['nom']=='cou' else 'sabotP' if p['nom']=='sabot' and 'P' in p['os'] else 'sabotA' if p['nom']=='sabot' else p['nom']
def objet(v,f,nom):
    me=bpy.data.meshes.new(nom);me.from_pydata(v.tolist(),[],f.tolist());me.polygons.foreach_set('use_smooth',np.ones(len(f),bool));me.update();o=bpy.data.objects.new(nom,me);S.collection.objects.link(o);return o
def lire(o):
    e=o.evaluated_get(bpy.context.evaluated_depsgraph_get());me=e.to_mesh();me.calc_loop_triangles();L=np.empty(len(me.loop_triangles)*3,'i4');me.loop_triangles.foreach_get('vertices',L);v=np.empty(len(me.vertices)*3,'f4');me.vertices.foreach_get('co',v);return v.reshape(-1,3).astype(float),L.reshape(-1,3)
# 1. un seul corps, avec pour chaque sommet : sa pièce, son repère local, ses os
Vs,Fs,Pi,Lo,Ws,Mi=[],[],[],[],[],[];nv=0
for ip,p in enumerate(P):
    v,f=p['v'],p['f']
    if p['n']:
        q=p.get('miroir');o=objet(v,f,'a')
        md=o.modifiers.new('d','DECIMATE');md.ratio=min(1,p['n']/len(f));md.use_collapse_triangulate=True;v,f=lire(o);f=f[:,::-1].copy();bpy.data.objects.remove(o)
    w=p['w'] if p['w'] is not None else np.eye(NB)[np.full(len(v),OS.index(p['os']))]
    Vs.append(v);Fs.append(f+nv);Pi.append(np.full(len(f),ip));Lo.append(p['loc'] if p['loc'] is not None else np.zeros((len(v),3)));Ws.append(w);nv+=len(v)
# ce qu'une autre pièce recouvre rentre un peu : une fois allégé, le dessous ne perce jamais le dessus
PAR={'tronc':['cou1','epaule','cuisse'],'cou1':['cou2','epaule'],'cou2':['cou3'],'cou3':['tete'],'avantbras':['epaule'],'jambe':['cuisse'],'machoire':['tete']}
for i,p in enumerate(P):
    k=cle(p)
    if k not in PAR or not p['n']:continue
    v,f=Vs[i],Fs[i]-Fs[i].min();a,b,d=v[f[:,0]],v[f[:,1]],v[f[:,2]];nn=np.cross(b-a,d-a);N_=np.zeros_like(v)
    for q in range(3):np.add.at(N_,f[:,q],nn)
    N_/=np.maximum(np.linalg.norm(N_,axis=1,keepdims=True),1e-12);de=np.zeros(len(v))
    for o_ in PAR[k]:
        y=np.abs(v*[1,0,0])+v*[0,1,1] if o_ in('epaule','cuisse') else v
        de=np.maximum(de,np.clip(-VOL[o_](y)-.004,0,.03))
    Vs[i]=v-N_*de[:,None]
V=np.concatenate(Vs);F=np.concatenate(Fs);PI=np.concatenate(Pi);LO=np.concatenate(Lo);W=np.concatenate(Ws);print('sommets',len(V),'triangles',len(F),round(time.time()-t0),flush=True)
o=objet(V,F,'cheval');me=o.data;me.uv_layers.new(name='u');bpy.context.view_layer.objects.active=o;o.select_set(True)
e=lambda *a:bpy.ops.object.mode_set(mode=a[0]);e('EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.uv.smart_project(angle_limit=1.13,island_margin=.0,area_weight=.3);bpy.ops.uv.select_all(action='SELECT');bpy.ops.uv.average_islands_scale();e('OBJECT')
U=np.empty(len(F)*6,'f4');me.uv_layers[0].data.foreach_get('uv',U);U=U.reshape(-1,3,2)
# la tête et les disques, qu'on regarde, prennent plus de place ; les cordes et les envers, moins
ECH=dict(tete=1.45,machoire=1.2,chanfrein=1.5,oeil=2.2,soleil=1.35,housse=1.0,corde=.75,lame=.85,ivoire=.9,moyeu=.9,bronze=.8)
U*=np.array([ECH.get(P[i]['nom'],1.) for i in PI],'f4')[:,None,None];me.uv_layers[0].data.foreach_set('uv',U.ravel());e('EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.uv.select_all(action='SELECT');bpy.ops.uv.pack_islands(margin=.0018,rotate=True,shape_method='CONCAVE');e('OBJECT');me.uv_layers[0].data.foreach_get('uv',(U_:=np.empty(len(F)*6,'f4')));U=U_.reshape(-1,3,2).astype(float)
_a,_b=U[:,1]-U[:,0],U[:,2]-U[:,0];aire=abs(_a[:,0]*_b[:,1]-_a[:,1]*_b[:,0]).sum()/2;print('dépliage : rempli à',round(aire,3),U.min(),U.max(),round(time.time()-t0),flush=True)
# 2. les normales : la vraie pente pour les volumes, l'arête vive pour les ferrures
nf=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]);nl=np.linalg.norm(nf,axis=1,keepdims=True);nfn=nf/np.maximum(nl,1e-12);NC=np.zeros((len(F),3,3))
def pente(p,x):
    f=VOL[cle(p)];g_=p['os'][-1]=='D' and p['nom'] not in('tronc','tete');s=np.array([-1,1,1]) if g_ else np.ones(3);y=x*s;e=3e-3;g=np.stack([f(y+e*np.eye(3)[k])-f(y-e*np.eye(3)[k]) for k in range(3)],-1);n=g/np.maximum(np.linalg.norm(g,axis=-1,keepdims=True),1e-9);return n*s
for ip in range(len(P)):
    m=np.nonzero(PI==ip)[0];p=P[ip]
    vi,inv=np.unique(F[m],return_inverse=True);inv=inv.reshape(-1,3);A=np.zeros((len(vi),3))
    for k in range(3):np.add.at(A,inv[:,k],nf[m])
    A/=np.maximum(np.linalg.norm(A,axis=1,keepdims=True),1e-12)
    if p['n']:g=pente(p,V[vi]);bon=(g*A).sum(1)>.75;A[bon]=g[bon];NC[m]=A[inv]
    else:
        n=A[inv];dur=(n*nfn[m][:,None]).sum(2)<.80;n[dur]=np.repeat(nfn[m][:,None],3,1)[dur];NC[m]=n
# 3. on parcourt l'image, triangle par triangle
G=TA*SS;bT=np.full((G,G),-1,'i4');bB=np.zeros((G,G,2),'f4');mar=3.0
Upx=U*G-.5
for t in range(len(F)):
    a,b,c=Upx[t];lo=np.maximum(np.floor(np.minimum(np.minimum(a,b),c)-mar),0).astype(int);hi=np.minimum(np.ceil(np.maximum(np.maximum(a,b),c)+mar),G-1).astype(int)
    d=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])
    if abs(d)<1e-6:continue
    X=np.arange(lo[0],hi[0]+1)[None];Y=np.arange(lo[1],hi[1]+1)[:,None];w1=((X-a[0])*(c[1]-a[1])-(Y-a[1])*(c[0]-a[0]))/d;w2=((b[0]-a[0])*(Y-a[1])-(b[1]-a[1])*(X-a[0]))/d;w0=1-w1-w2
    # distance en points d'image au bord du triangle : la marge laisse déborder la peinture
    e0,e1,e2=np.linalg.norm(c-b),np.linalg.norm(c-a),np.linalg.norm(b-a);s=abs(d);dm=np.minimum(np.minimum(w0*s/max(e0,1e-6),w1*s/max(e1,1e-6)),w2*s/max(e2,1e-6));sl=(slice(lo[1],hi[1]+1),slice(lo[0],hi[0]+1));T_=bT[sl];B_=bB[sl]
    dans=dm>=-1e-3;pr=dans|((dm>-mar)&(T_<0))
    T_[pr]=np.where(dans,t,-2-t)[pr];B_[pr]=np.stack([w1,w2],-1)[pr]
plein=bT!=-1;T=np.where(bT<-1,-2-bT,bT)[plein];w=bB[plein].astype(float);w=np.c_[1-w.sum(1),w];print('points',len(T),round(time.time()-t0),flush=True)
pos=np.einsum('nk,nkj->nj',w,V[F[T]]);loc=np.einsum('nk,nkj->nj',w,LO[F[T]]);nor=np.einsum('nk,nkj->nj',w,NC[T]);nor/=np.maximum(np.linalg.norm(nor,axis=1,keepdims=True),1e-9);pi=PI[T]
import matieres
h,col,mat,nv_=matieres.peindre(P,pi,pos,loc,nor,cle,pente);print('peinture',round(time.time()-t0),flush=True)
# 4. le relief : la pente de la hauteur, dans l'image
Hm=np.zeros((G,G),'f4');Hm[plein]=h;ok=plein
du1,du2=U[:,1]-U[:,0],U[:,2]-U[:,0];dp1,dp2=V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]];dt=du1[:,0]*du2[:,1]-du1[:,1]*du2[:,0];dt=np.where(abs(dt)<1e-14,1e-14,dt)[:,None];Tu=(dp1*du2[:,1:]-dp2*du1[:,1:])/dt;Tv=(dp2*du1[:,:1]-dp1*du2[:,:1])/dt # mètre par unité d'image
def grad(ax):
    a=np.roll(Hm,-1,ax);b=np.roll(Hm,1,ax);oa=np.roll(ok,-1,ax);ob=np.roll(ok,1,ax);n=oa.astype('f4')+ob;d=(np.where(oa,a,Hm)-np.where(ob,b,Hm))/np.maximum(n,1);return d[plein]*G
hu,hv=grad(1),grad(0);tu,tv=Tu[T],Tv[T];lu,lv=np.linalg.norm(tu,axis=1),np.linalg.norm(tv,axis=1);tu=tu/np.maximum(lu,1e-9)[:,None];tv=tv/np.maximum(lv,1e-9)[:,None]
n=nv_.copy();n-=tu*np.clip(hu/np.maximum(lu,1e-9),-2.5,2.5)[:,None]+tv*np.clip(hv/np.maximum(lv,1e-9),-2.5,2.5)[:,None] # la vraie pente, plus le détail
nx,ny,nz=(n*(tu-nor*(tu*nor).sum(1,keepdims=True))).sum(1),(n*(tv-nor*(tv*nor).sum(1,keepdims=True))).sum(1),np.maximum((n*nor).sum(1),.12);l=np.sqrt(nx*nx+ny*ny+nz*nz);Nt=np.c_[nx/l,ny/l,nz/l]
def reduire(a,vide):
    q=np.zeros((G,G,a.shape[1]),'f4');q[plein]=a;q=q.reshape(TA,SS,TA,SS,-1).sum((1,3));c=plein.reshape(TA,SS,TA,SS).sum((1,3));r=q/np.maximum(c,1)[...,None];r[c==0]=vide;return r,c>0
C,okp=reduire(col,(.1,.07,.04));Nn,_=reduire(Nt,(0,0,1));Mm,_=reduire(mat[:,None],(.5,));print('images',round(time.time()-t0),flush=True)
# 5. l'ombre des creux
me.normals_split_custom_set(NC.reshape(-1,3).tolist());img=bpy.data.images.new('ao',TA//2,TA//2,float_buffer=True,is_data=True);m=bpy.data.materials.new('m');m.use_nodes=True;tx=m.node_tree.nodes.new('ShaderNodeTexImage');tx.image=img;m.node_tree.nodes.active=tx;me.materials.append(m)
cor=np.array([P[i]['os']=='cordes' for i in PI]);vc=np.unique(F[cor]);V2=V.copy();V2[vc,1]-=5;me.vertices.foreach_set('co',V2.astype('f4').ravel());S.world=bpy.data.worlds.new('w');S.world.light_settings.distance=.20;S.cycles.samples=32;S.render.bake.margin=6;S.render.bake.margin_type='EXTEND';bpy.ops.object.bake(type='AO',margin=6);a=np.empty((TA//2)**2*4,'f4');img.pixels.foreach_get(a);ao=a.reshape(TA//2,TA//2,4)[:,:,0];ao=np.repeat(np.repeat(ao,2,0),2,1);me.vertices.foreach_set('co',V.astype('f4').ravel());me.update();print('ombres',round(time.time()-t0),flush=True)
np.savez_compressed('cuit.npz',V=V,F=F,U=U,NC=NC,PI=PI,W=W.astype('f4'),C=C.astype('f2'),N=Nn.astype('f2'),M=Mm.astype('f2'),ao=ao.astype('f2'),plein=okp)
# 6. les finesses
SO=[]
from mathutils import Vector
for g in range(NB):
    i=np.nonzero(W[:,g]>.004)[0]
    if len(i):
        q=o.vertex_groups.new(name=str(g))
        for j in i:q.add([int(j)],float(W[j,g]),'REPLACE')
for niv,ra in enumerate(FIN):
    if ra==1:v,f,u,nc,w_,pi_=V,F,U,NC,W,PI
    else:
        md=o.modifiers.new('d','DECIMATE');md.ratio=ra;md.use_collapse_triangulate=True;e_=o.evaluated_get(bpy.context.evaluated_depsgraph_get());m2=e_.to_mesh();m2.calc_loop_triangles();nt=len(m2.loop_triangles);L=np.empty(nt*3,'i4');m2.loop_triangles.foreach_get('loops',L);lv=np.empty(len(m2.loops),'i4');m2.loops.foreach_get('vertex_index',lv);v=np.empty(len(m2.vertices)*3,'f4');m2.vertices.foreach_get('co',v);v=v.reshape(-1,3);uu=np.empty(len(m2.loops)*2,'f4');m2.uv_layers[0].data.foreach_get('uv',uu);cn=np.empty(len(m2.loops)*3,'f4');m2.corner_normals.foreach_get('vector',cn);w_=np.zeros((len(v),NB),'f4');nm=[int(g.name) for g in o.vertex_groups]
        for x in m2.vertices:
            for g in x.groups:w_[x.index,nm[g.group]]=g.weight
        f=lv[L].reshape(-1,3);u=uu.reshape(-1,2)[L].reshape(-1,3,2);nc=cn.reshape(-1,3)[L].reshape(-1,3,3);o.modifiers.remove(md)
        # on retrouve la pièce de chaque face par son point d'image
        cu=np.clip((u.mean(1)*G).astype(int),0,G-1);t_=bT[cu[:,1],cu[:,0]];t_=np.where(t_<-1,-2-t_,t_);pi_=np.where(t_>=0,PI[np.maximum(t_,0)],0)
    k=np.c_[f.ravel(),np.round(u.reshape(-1,2)*8192),np.round(nc.reshape(-1,3)*40)].astype('i8');q,ix,inv=np.unique(k,axis=0,return_index=True,return_inverse=True);inv=inv.ravel().reshape(-1,3);et=np.array([P[i]['nom']=='housse' for i in pi_]);et=np.repeat(et[:,None],3,1).ravel()[ix].astype('f4')
    SO.append(dict(p=v[f.ravel()[ix]],u=u.reshape(-1,2)[ix],n=nc.reshape(-1,3)[ix],w=w_[f.ravel()[ix]],i=inv,e=et));print(niv,len(ix),len(inv))
pickle.dump(SO,open('finesses.pkl','wb'));print('fini',round(time.time()-t0))
