# 5. la cuisson : le détail fin passe dans deux images, le jeu garde un corps léger
import bpy,numpy as np,pickle,sys,time
t0=time.time();NOM=sys.argv[1];TA=int(sys.argv[2]);bpy.ops.wm.read_factory_settings(use_empty=True);S=bpy.context.scene;S.render.engine='CYCLES';S.cycles.device='CPU'
def maille(nom,v,f,uv=None,c=None,m=None,w=None,lis=True):
    f=np.asarray(f);me=bpy.data.meshes.new(nom);k=f.shape[1];me.vertices.add(len(v));me.vertices.foreach_set('co',np.asarray(v,'f4').ravel());me.loops.add(f.size);me.loops.foreach_set('vertex_index',f.astype('i4').ravel());me.polygons.add(len(f));me.polygons.foreach_set('loop_start',np.arange(0,f.size,k,dtype='i4'));me.polygons.foreach_set('use_smooth',np.ones(len(f),bool));me.update(calc_edges=True)
    if uv is not None:me.uv_layers.new(name='u').data.foreach_set('uv',np.asarray(uv,'f4').ravel())
    if c is not None:me.color_attributes.new('c','FLOAT_COLOR','POINT').data.foreach_set('color',np.c_[c,np.ones(len(v))].astype('f4').ravel())
    if m is not None:me.color_attributes.new('m','FLOAT_COLOR','POINT').data.foreach_set('color',np.c_[m,m,m,np.ones(len(v))].astype('f4').ravel())
    o=bpy.data.objects.new(nom,me);S.collection.objects.link(o)
    if w is not None:
        for g in range(w.shape[1]):
            i=np.nonzero(w[:,g]>.004)[0]
            if len(i):
                G=o.vertex_groups.new(name=str(g))
                for j in i:G.add([int(j)],float(w[j,g]),'REPLACE')
    return o
Rb=lambda v:np.c_[v[:,0],-v[:,2],v[:,1]]
exec(open('pieces_%s.py'%NOM).read())   # HAUT, BAS : listes de (nom, …) dans le repère de Blender
print('pieces',time.time()-t0)
def seul(o):
    for q in bpy.context.selected_objects:q.select_set(False)
    o.select_set(True);bpy.context.view_layer.objects.active=o
def deplier(o,n=60,ang=1.15,grand=26):
    # une copie très lissée, où les boucles ont fondu, se découpe en grands morceaux ; le vrai corps reprend son découpage
    me=o.data;nv=len(me.vertices);v=np.empty(nv*3,'f4');me.vertices.foreach_get('co',v);v=v.reshape(-1,3).astype('f8');v0=v.copy();e=np.empty(len(me.edges)*2,'i4');me.edges.foreach_get('vertices',e);e=e.reshape(-1,2);from scipy.sparse import coo_matrix,csgraph
    A=coo_matrix((np.ones(len(e)*2),(np.r_[e[:,0],e[:,1]],np.r_[e[:,1],e[:,0]])),(nv,nv)).tocsr();dg=np.maximum(np.asarray(A.sum(1)).ravel(),1)
    for _ in range(n):v+=.6*((A@v)/dg[:,None]-v)
    me.vertices.foreach_set('co',v.astype('f4').ravel());me.update();seul(o);bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.uv.smart_project(angle_limit=ang,island_margin=.004,area_weight=.6);bpy.ops.object.mode_set(mode='OBJECT');me.uv_layers[0].name='u'
    # les miettes rejoignent la grande pièce voisine : on compte les morceaux, puis on les redéplie d'un seul tenant
    F=np.empty(len(me.loops),'i4');me.loops.foreach_get('vertex_index',F);F=F.reshape(-1,3);U=np.empty(len(me.loops)*2,'f4');me.uv_layers[0].data.foreach_get('uv',U);U=U.reshape(-1,3,2);nf=len(F);ar={}
    for i,t in enumerate(F):
        for k in range(3):
            a,b=t[k],t[(k+1)%3];c=(min(a,b),max(a,b));ar.setdefault(c,[]).append((i,tuple(np.round(U[i,k],5)) if a<b else tuple(np.round(U[i,(k+1)%3],5))))
    I=[];J=[];V=[]
    for q in ar.values():
        for x in range(1,len(q)):
            V.append((q[0][0],q[x][0]))
            if q[0][1]==q[x][1]:I.append(q[0][0]);J.append(q[x][0])
    nl,lab=csgraph.connected_components(coo_matrix((np.ones(len(I)),(I,J)),(nf,nf)),directed=False);V=np.array(V)
    for _ in range(40):
        t=np.bincount(lab,minlength=nl);pet=np.nonzero((t>0)&(t<grand*3))[0]
        if not len(pet):break
        ch=False
        for l in pet[np.argsort(t[pet])]:
            m=(lab[V[:,0]]==l)^(lab[V[:,1]]==l);z=np.r_[lab[V[m,0]],lab[V[m,1]]];z=z[z!=l]
            if len(z):c=np.bincount(z);lab[lab==l]=c.argmax();ch=True
        if not ch:break
    _,lab=np.unique(lab,return_inverse=True);d=set(map(tuple,np.sort(F[:,[0,1]],1)))
    cote={};
    for i,t in enumerate(F):
        for k in range(3):a,b=t[k],t[(k+1)%3];cote.setdefault((min(a,b),max(a,b)),set()).add(lab[i])
    E=np.sort(e,1);me.edges.foreach_set('use_seam',np.array([len(cote.get((a,b),()))>1 for a,b in E]))
    bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.uv.unwrap(method='ANGLE_BASED',margin=.004);bpy.ops.object.mode_set(mode='OBJECT');me.vertices.foreach_set('co',v0.astype('f4').ravel());me.update();print('morceaux',nl,'puis',lab.max()+1,'tailles',sorted(np.bincount(lab))[::-1][:12])
    if len(sys.argv)>4:
        U=np.empty(len(me.loops)*2,'f4');me.uv_layers[0].data.foreach_get('uv',U);np.savez('uvtete.npz',u=U.reshape(-1,3,2),f=F,v=v0)
# dépliage : la peau garde le sien, la tête est dépliée d'office, le reste est déjà un rectangle ; puis tout est rangé ensemble
for n,o in BAS.items():
    if not o.data.uv_layers:deplier(o)
if len(sys.argv)>4:raise SystemExit
ens=[]
for n,o in BAS.items():q=o.copy();q.data=o.data.copy();S.collection.objects.link(q);ens.append(q);q.data.update()
nb=[len(q.data.loops) for q in ens];np_=[len(q.data.polygons) for q in ens]
for q in bpy.context.selected_objects:q.select_set(False)
for q in ens:q.select_set(True)
bpy.context.view_layer.objects.active=ens[0];bpy.ops.object.join();T=bpy.context.view_layer.objects.active;bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.uv.select_all(action='SELECT');bpy.ops.uv.average_islands_scale();bpy.ops.object.mode_set(mode='OBJECT')
U=np.empty(sum(nb)*2,'f4');T.data.uv_layers[0].data.foreach_get('uv',U);U=U.reshape(-1,2);d=0
for n,k in zip(BAS,nb):U[d:d+k]*=ECHELLE.get(n.rstrip('0123456789').split('_')[0],1.);d+=k
T.data.uv_layers[0].data.foreach_set('uv',U.ravel());bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.uv.select_all(action='SELECT');bpy.ops.uv.pack_islands(margin=.0028,rotate=True,shape_method='AABB' if len(sys.argv)>3 else 'CONCAVE');bpy.ops.object.mode_set(mode='OBJECT');T.data.uv_layers[0].data.foreach_get('uv',U.ravel() if 0 else (UU:=np.empty(U.size,'f4')));U=UU.reshape(-1,2);print('rangement',U.min(0),U.max(0),time.time()-t0)
d=0
for (n,o),k in zip(BAS.items(),nb):o.data.uv_layers[0].data.foreach_set('uv',U[d:d+k].ravel());d+=k
bpy.data.objects.remove(T)
im={k:bpy.data.images.new(k,TA,TA,float_buffer=True,is_data=True) for k in('normale','couleur','matiere','ombre')}
def mat_haut(at):
    m=bpy.data.materials.new(at);m.use_nodes=True;nt=m.node_tree;nt.nodes.clear();a=nt.nodes.new('ShaderNodeVertexColor');a.layer_name=at;e=nt.nodes.new('ShaderNodeEmission');s=nt.nodes.new('ShaderNodeOutputMaterial');nt.links.new(a.outputs[0],e.inputs[0]);nt.links.new(e.outputs[0],s.inputs[0]);return m
MC,MM=mat_haut('c'),mat_haut('m');MB=bpy.data.materials.new('bas');MB.use_nodes=True;tx=MB.node_tree.nodes.new('ShaderNodeTexImage');MB.node_tree.nodes.active=tx
for o in HAUT.values():o.data.materials.append(MC)
for o in BAS.values():o.data.materials.append(MB)
S.cycles.samples=1;S.render.bake.margin=6;S.render.bake.margin_type='EXTEND';premier=True
for n,o in BAS.items():
    hs=HAUT[n] if n in HAUT else None
    for q in HAUT.values():q.hide_render=q is not hs
    for q in BAS.values():q.hide_render=q is not o
    for q in bpy.context.selected_objects:q.select_set(False)
    hs.select_set(True);o.select_set(True);bpy.context.view_layer.objects.active=o;ex=EXTR.get(n,.012)
    for ty,k in(('NORMAL','normale'),('EMIT','couleur'),('EMIT','matiere')):
        hs.data.materials[0]=MM if k=='matiere' else MC;tx.image=im[k];bpy.ops.object.bake(type=ty,use_selected_to_active=True,cage_extrusion=ex,max_ray_distance=ex*2.6,use_clear=premier,normal_space='TANGENT',margin=6)
    premier=False
print('cuisson',time.time()-t0,flush=True)
# les ombres des creux : sur le corps léger habillé, massue mise à l'écart
for q in HAUT.values():q.hide_render=True
for n,q in BAS.items():
    q.hide_render=False
    if n in ECART or n.rstrip('0123456789') in ECART:q.location.x+=6
S.world=bpy.data.worlds.new('w');S.world.light_settings.distance=.22;S.cycles.samples=24
premier=True
for n,o in BAS.items():
    seul(o);tx.image=im['ombre'];bpy.ops.object.bake(type='AO',use_clear=premier,margin=6);premier=False
R_={}
for k,i in im.items():a=np.empty(TA*TA*4,'f4');i.pixels.foreach_get(a);R_[k]=a.reshape(TA,TA,4)[:,:,:3].astype('f2')
for q in BAS.values():q.location.x=0
print('ombres',time.time()-t0,flush=True)
# les corps légers, réunis, en trois finesses
def lire(o):
    e=o.evaluated_get(bpy.context.evaluated_depsgraph_get());me=e.to_mesh();me.calc_loop_triangles();nt=len(me.loop_triangles);L=np.empty(nt*3,'i4');me.loop_triangles.foreach_get('loops',L);lv=np.empty(len(me.loops),'i4');me.loops.foreach_get('vertex_index',lv);v=np.empty(len(me.vertices)*3,'f4');me.vertices.foreach_get('co',v);uv=np.empty(len(me.loops)*2,'f4');me.uv_layers[0].data.foreach_get('uv',uv);cn=np.empty(len(me.loops)*3,'f4');me.corner_normals.foreach_get('vector',cn);W=np.zeros((len(me.vertices),23),'f4');nm=[int(g.name) for g in o.vertex_groups]
    for x in me.vertices:
        for g in x.groups:W[x.index,nm[g.group]]=g.weight
    return v.reshape(-1,3),lv,uv.reshape(-1,2),cn.reshape(-1,3),L.reshape(-1,3),W
S_={'im':R_}
for niv,ra in enumerate(FINESSES):
    P_=[];k=0;UV_=[];N_=[];I_=[];W_=[];E_=[]
    for n,o in BAS.items():
        r=ra.get(n.rstrip('0123456789').split('_')[0],ra['']) if isinstance(ra,dict) else ra
        if r<=0:continue
        md=None
        if r<1:md=o.modifiers.new('d','DECIMATE');md.ratio=r;md.use_collapse_triangulate=True
        v,lv,uv,cn,L,W=lire(o)
        if md:o.modifiers.remove(md)
        cle=np.c_[lv,np.round(uv*8192),np.round(cn*40)].astype('i8');u,ix,inv=np.unique(cle,axis=0,return_index=True,return_inverse=True);inv=inv.ravel()
        P_.append(v[lv[ix]]);UV_.append(uv[ix]);N_.append(cn[ix]);W_.append(W[lv[ix]]);E_.append(np.full(len(ix),1. if n.startswith('pagne') else 0.));I_.append(inv[L]+k);k+=len(ix)
    S_[niv]=dict(p=np.concatenate(P_),u=np.concatenate(UV_),n=np.concatenate(N_),w=np.concatenate(W_),i=np.concatenate(I_),etoffe=np.concatenate(E_));print(niv,k,len(S_[niv]['i']))
pickle.dump(S_,open('cuit_%s.pkl'%NOM,'wb'));print('fini',time.time()-t0)
