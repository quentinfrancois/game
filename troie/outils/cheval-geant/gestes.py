# planche de contrôle des gestes : poses.json (écrit par essai.mjs) sur la finesse 1
import bpy,numpy as np,sys,math,json,pickle
from mathutils import Vector
i0,pas,vue=int(sys.argv[1]),int(sys.argv[2]),sys.argv[3];R=int(sys.argv[4]) if len(sys.argv)>4 else 300
P=json.load(open('poses.json'));S_=pickle.load(open('finesses.pkl','rb'))[1];V,U,W,F=S_['p'],S_['u'],S_['w'],S_['i'];d=np.load('cuit.npz');C=d['C'].astype('f4')[::4,::4]*(.4+.6*d["ao"].astype("f4")[::4,::4,None]);M_=d['M'].astype('f4')[::4,::4,0]
bpy.ops.wm.read_factory_settings(use_empty=True);S=bpy.context.scene;S.render.engine='CYCLES';S.cycles.device='CPU';S.cycles.samples=8;S.cycles.use_denoising=True;S.cycles.max_bounces=2
B=lambda v:np.c_[v[:,0],-v[:,2],v[:,1]]
def im(n,a):T=a.shape[0];q=np.ones((T,T,4),'f4');q[:,:,:3]=a if a.ndim==3 else a[...,None];i=bpy.data.images.new(n,T,T,float_buffer=True,is_data=True);i.pixels.foreach_set(q.ravel());i.update();i.pack();return i
m=bpy.data.materials.new('m');m.use_nodes=True;t=m.node_tree;b=t.nodes['Principled BSDF']
def tex(i):n=t.nodes.new('ShaderNodeTexImage');n.image=i;return n
t.links.new(tex(im('c',C)).outputs[0],b.inputs['Base Color']);t.links.new(tex(im('m',np.clip((M_-.82)/.1,0,.8))).outputs[0],b.inputs['Metallic']);b.inputs['Roughness'].default_value=.5
bpy.ops.mesh.primitive_plane_add(size=30);g=bpy.data.materials.new('g');g.use_nodes=True;g.node_tree.nodes['Principled BSDF'].inputs[0].default_value=(.22,.21,.13,1);bpy.context.object.data.materials.append(g)
su=bpy.data.lights.new('s','SUN');su.energy=4;su.angle=.02;so=bpy.data.objects.new('s',su);so.rotation_euler=(math.radians(48),0,math.radians(38));S.collection.objects.link(so)
w=bpy.data.worlds.new('w');w.use_nodes=True;w.node_tree.nodes['Background'].inputs[0].default_value=(.5,.6,.78,1);w.node_tree.nodes['Background'].inputs[1].default_value=.7;S.world=w;S.view_settings.view_transform='AgX'
VU=dict(cote=((8.6,1.5,0.3),(0,1.25,.3),62),trois=((5.6,2.6,6.2),(0,1.15,.2),58),arriere=((4.6,2.4,-6.6),(0,1.2,-.2),58),haut=((3.5,8,4.5),(0,.9,.3),58))
p,c,f=VU[vue];q=lambda a:Vector((a[0],-a[2],a[1]));ca=bpy.data.cameras.new('c');ca.lens=f;co=bpy.data.objects.new('c',ca);co.location=q(p);co.rotation_euler=(q(c)-q(p)).to_track_quat('-Z','Y').to_euler();S.collection.objects.link(co);S.camera=co;S.render.resolution_x=int(R*1.25);S.render.resolution_y=R
me=bpy.data.meshes.new('c');me.from_pydata(B(V).tolist(),[],F.tolist());me.uv_layers.new(name='u');me.uv_layers[0].data.foreach_set('uv',U[F].reshape(-1).astype('f4'));me.polygons.foreach_set('use_smooth',np.ones(len(F),bool));me.materials.append(m);me.update();o=bpy.data.objects.new('c',me);S.collection.objects.link(o)
H=np.c_[V,np.ones(len(V))]
for i in range(i0,len(P),pas):
    A=np.array(P[i]['M']).reshape(31,3,4);X=np.einsum('nb,bij,nj->ni',W,A,H);me.vertices.foreach_set('co',B(X).astype('f4').ravel());me.update();S.render.filepath=f'/tmp/ch/g_{i:02d}.png';bpy.ops.render.render(write_still=True)
