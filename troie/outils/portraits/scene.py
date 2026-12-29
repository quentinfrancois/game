import sys;sys.path.insert(0,'/tmp/vi')
import bpy,numpy as np,time,math
from scipy.spatial import cKDTree
from tete import *;import peau as P
B=lambda v:np.stack([v[...,0],-v[...,2],v[...,1]],-1)
def maille(nom,v,f,m=None,uv=None,attr={},lisse=True,sub=0):
    me=bpy.data.meshes.new(nom);me.from_pydata([tuple(x) for x in v],[],[tuple(int(i) for i in q) for q in f]);me.update()
    if uv is not None:me.uv_layers.new(name='u').data.foreach_set('uv',np.concatenate([uv[q] for q in f]).astype('f4').ravel())
    for k,a in attr.items():me.attributes.new(k,'FLOAT','POINT').data.foreach_set('value',np.asarray(a,'f4'))
    if lisse:me.polygons.foreach_set('use_smooth',np.ones(len(me.polygons),bool))
    o=bpy.data.objects.new(nom,me);bpy.context.scene.collection.objects.link(o)
    if m:me.materials.append(m)
    if sub:q=o.modifiers.new('s','SUBSURF');q.levels=0;q.render_levels=sub
    return o
def meches(nom,pts,ray,m):
    # pts : (n,k,3) ; ray : (n,k)
    n,k=pts.shape[:2];c=bpy.data.hair_curves.new(nom);c.add_curves([k]*n);c.attributes['position'].data.foreach_set('vector',pts.astype('f4').ravel())
    a=c.attributes.get('radius') or c.attributes.new('radius','FLOAT','POINT');a.data.foreach_set('value',np.broadcast_to(ray,(n,k)).astype('f4').ravel());c.materials.append(m);o=bpy.data.objects.new(nom,c);bpy.context.scene.collection.objects.link(o);return o
def scene(px=640,ech=96):
    bpy.ops.wm.read_factory_settings(use_empty=True);S=bpy.context.scene;S.render.engine='CYCLES';S.cycles.device='CPU';S.cycles.samples=ech;S.cycles.use_denoising=True;S.cycles.denoiser='OPENIMAGEDENOISE';S.cycles.max_bounces=8;S.cycles.transparent_max_bounces=16;S.cycles.use_adaptive_sampling=True;S.cycles.adaptive_threshold=.035;S.render.resolution_x=S.render.resolution_y=px;S.view_settings.view_transform='AgX';S.view_settings.look='AgX - Medium High Contrast'
    S.cycles_curves.shape='RIBBONS';S.render.image_settings.file_format='PNG';return S
def lampe(p,cible,e,c,t,genre='AREA'):
    l=bpy.data.lights.new('l',genre);l.energy=e;l.color=c
    if genre=='AREA':l.size=t
    o=bpy.data.objects.new('l',l);o.location=p;import mathutils as M;o.rotation_euler=(M.Vector(cible)-M.Vector(p)).to_track_quat('-Z','Y').to_euler();bpy.context.scene.collection.objects.link(o);return o
def camera(p,cible,f=85):
    import mathutils as M;c=bpy.data.cameras.new('c');c.lens=f;c.sensor_width=36;o=bpy.data.objects.new('c',c);o.location=p;o.rotation_euler=(M.Vector(cible)-M.Vector(p)).to_track_quat('-Z','Y').to_euler();bpy.context.scene.collection.objects.link(o);bpy.context.scene.camera=o;return o
def fond(img=None,c=(.10,.09,.08),f=1.):
    w=bpy.data.worlds.new('w');bpy.context.scene.world=w;w.use_nodes=True;n=w.node_tree.nodes;b=n.get('Background') or n.new('ShaderNodeBackground');b.inputs[0].default_value=(*c,1);b.inputs[1].default_value=f
