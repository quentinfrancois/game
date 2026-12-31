# le modèle peint, vu comme dans le jeu (mêmes images)
import bpy,numpy as np,sys,math
from mathutils import Vector
d=np.load('cuit.npz');V,F,U,NC,C,N,M,ao=[d[k].astype('f4') if k!='F' else d[k] for k in('V','F','U','NC','C','N','M','ao')]
vues=sys.argv[1].split(',');R=int(sys.argv[2]) if len(sys.argv)>2 else 900
bpy.ops.wm.read_factory_settings(use_empty=True);S=bpy.context.scene;S.render.engine='CYCLES';S.cycles.device='CPU';S.cycles.samples=20;S.cycles.use_denoising=True
B=lambda v:np.c_[v[:,0],-v[:,2],v[:,1]]
me=bpy.data.meshes.new('c');me.from_pydata(B(V).tolist(),[],F.tolist());me.uv_layers.new(name='u');me.uv_layers[0].data.foreach_set('uv',U.reshape(-1).astype('f4'));me.polygons.foreach_set('use_smooth',np.ones(len(F),bool));me.update();me.normals_split_custom_set(B(NC.reshape(-1,3)).tolist());o=bpy.data.objects.new('c',me);S.collection.objects.link(o)
def im(nom,a,srgb=False):
    T=a.shape[0];q=np.ones((T,T,4),'f4');q[:,:,:3]=a if a.ndim==3 else a[...,None];i=bpy.data.images.new(nom,T,T,float_buffer=True,is_data=True);i.pixels.foreach_set(q.ravel());i.update();i.pack();return i
m=bpy.data.materials.new('m');m.use_nodes=True;t=m.node_tree;b=t.nodes['Principled BSDF']
def tex(i):n=t.nodes.new('ShaderNodeTexImage');n.image=i;return n
L=t.links;mat=M[...,0];met=np.clip((mat-.82)/.1,0,1);rug=np.where(mat>.9,.36,np.where(mat>.65,.9,np.where(mat>.45,.72,.35)));lue=np.where(mat<.10,1.,np.where(mat<.2,1.6,0))
L.new(tex(im('c',C*ao[...,None]**1.1)).outputs[0],b.inputs['Base Color']);L.new(tex(im('m',met)).outputs[0],b.inputs['Metallic']);L.new(tex(im('r',rug)).outputs[0],b.inputs['Roughness'])
nm=t.nodes.new('ShaderNodeNormalMap');L.new(tex(im('n',N*.5+.5)).outputs[0],nm.inputs['Color']);L.new(nm.outputs[0],b.inputs['Normal'])
b.inputs['Emission Color'].default_value=(1,.5,.16,1);L.new(tex(im('l',lue)).outputs[0],b.inputs['Emission Strength'])
me.materials.append(m)
bpy.ops.mesh.primitive_plane_add(size=30);g=bpy.data.materials.new('g');g.use_nodes=True;g.node_tree.nodes['Principled BSDF'].inputs[0].default_value=(.16,.15,.09,1);bpy.context.object.data.materials.append(g)
su=bpy.data.lights.new('s','SUN');su.energy=4.2;su.color=(1,.86,.66);su.angle=.02;so=bpy.data.objects.new('s',su);so.rotation_euler=(math.radians(52),0,math.radians(38));S.collection.objects.link(so)
w=bpy.data.worlds.new('w');w.use_nodes=True;w.node_tree.nodes['Background'].inputs[0].default_value=(.42,.55,.78,1);w.node_tree.nodes['Background'].inputs[1].default_value=.65;S.world=w;S.view_settings.view_transform='AgX'
VU=dict(front=((.25,2.25,2.6),(0,2.0,1.25),70),trois=((3.2,2.0,3.3),(0,1.18,.1),50),cote=((4.9,1.5,0.05),(0,1.18,.05),50),face=((.5,1.6,4.8),(0,1.25,0),55),tete=((1.05,2.2,1.95),(0,1.98,1.05),50),arriere=((-2.9,2.1,-3.5),(0,1.15,0),50),flanc=((2.0,1.45,.3),(0,1.2,-.05),45),ventre=((1.6,.45,1.3),(0,.9,0),45),poitrail=((.9,1.0,2.3),(0,1.0,.5),50),haut=((2.6,5.2,2.2),(0,1.1,.1),50))
for v in vues:
    p,c,f=VU[v];q=lambda a:Vector((a[0],-a[2],a[1]));ca=bpy.data.cameras.new(v);ca.lens=f;co=bpy.data.objects.new(v,ca);co.location=q(p);co.rotation_euler=(q(c)-q(p)).to_track_quat('-Z','Y').to_euler();S.collection.objects.link(co);S.camera=co;S.render.resolution_x=S.render.resolution_y=R;S.render.filepath=f'/tmp/ch/p_{v}.png';bpy.ops.render.render(write_still=True)
