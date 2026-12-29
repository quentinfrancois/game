# rendu.py sortie taille fichiers(,) az1:h0:h1[:cx] ... : images de contrôle avec Cycles
import bpy,sys,math,numpy as np
from mathutils import Vector
out,T,fs=sys.argv[1],int(sys.argv[2]),sys.argv[3].split(',');bpy.ops.wm.read_factory_settings(use_empty=True);S=bpy.context.scene;Z=[9,-9]
for q in fs:
    d=np.load(q);v=d['v'];t=d['f'];me=bpy.data.meshes.new('a');me.vertices.add(len(v));me.vertices.foreach_set('co',v.astype('f4').ravel());me.loops.add(t.size);me.loops.foreach_set('vertex_index',t.astype('i4').ravel());me.polygons.add(len(t));me.polygons.foreach_set('loop_start',np.arange(0,t.size,3,dtype='i4'));me.polygons.foreach_set('use_smooth',np.ones(len(t),bool));me.update()
    m=bpy.data.materials.new('m');m.use_nodes=True;nt=m.node_tree;b=nt.nodes['Principled BSDF'];b.inputs['Roughness'].default_value=.62
    if 'c' in d:
        a=me.color_attributes.new('c','FLOAT_COLOR','POINT');a.data.foreach_set('color',np.c_[d['c'],np.ones(len(v))].astype('f4').ravel());n=nt.nodes.new('ShaderNodeVertexColor');n.layer_name='c';nt.links.new(n.outputs[0],b.inputs['Base Color'])
    else:b.inputs['Base Color'].default_value=(.42,.27,.19,1)
    me.materials.append(m);o=bpy.data.objects.new('a',me);S.collection.objects.link(o);Z=[min(Z[0],v[:,2].min()),max(Z[1],v[:,2].max())]
V=sys.argv[4:]
def lum(e,r,c,a=.12):l=bpy.data.lights.new('l','SUN');l.energy=e;l.color=c;l.angle=a;o=bpy.data.objects.new('l',l);S.collection.objects.link(o);o.rotation_euler=r;return o
L1=lum(4.2,(0,0,0),(1,.80,.55));L2=lum(1.0,(0,0,0),(.55,.7,1));w=bpy.data.worlds.new('w');S.world=w;w.use_nodes=True;w.node_tree.nodes['Background'].inputs[0].default_value=(.35,.42,.55,1);w.node_tree.nodes['Background'].inputs[1].default_value=.35
S.render.engine='CYCLES';S.cycles.samples=16;S.cycles.use_denoising=True;S.view_settings.view_transform='Standard';S.render.resolution_x=S.render.resolution_y=T;S.render.image_settings.file_format='PNG'
c=bpy.data.cameras.new('c');c.lens=85;oc=bpy.data.objects.new('c',c);S.collection.objects.link(oc);S.camera=oc
for i,s in enumerate(V):
    p=[float(x) for x in s.split(':')];a=math.radians(p[0]);lo,hi=Z[0]+(Z[1]-Z[0])*p[1],Z[0]+(Z[1]-Z[0])*p[2];cx=p[3] if len(p)>3 else 0;h=(hi-lo)*1.04;D=h*85/36;ci=Vector((cx,0,(lo+hi)/2));oc.location=ci+Vector((math.sin(a)*D,-math.cos(a)*D,h*(p[4] if len(p)>4 else .1)));oc.rotation_euler=(ci-oc.location).to_track_quat('-Z','Y').to_euler()
    for l,b_,e_ in((L1,a-1.0,.62),(L2,a+2.4,.5)):l.rotation_euler=Vector((-math.sin(b_)*math.cos(e_),math.cos(b_)*math.cos(e_),-math.sin(e_))).to_track_quat('-Z','Y').to_euler()
    S.render.filepath=f'/tmp/ge/_r{i}.png';bpy.ops.render.render(write_still=True)
from PIL import Image
n=len(V);C=min(n,max(1,1900//T));o=Image.new('RGB',(C*T,(n+C-1)//C*T))
for i in range(n):o.paste(Image.open(f'/tmp/ge/_r{i}.png').convert('RGB'),((i%C)*T,(i//C)*T))
o.save(out,quality=91)
