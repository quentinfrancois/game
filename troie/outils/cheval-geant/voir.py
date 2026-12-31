# image de contrôle, avec Blender : couleurs par genre
import bpy,numpy as np,pickle,sys
P=pickle.load(open('pieces.pkl','rb'));bpy.ops.wm.read_factory_settings(use_empty=True);S=bpy.context.scene
COL=dict(bronze=(.55,.34,.12),soleil=(.62,.40,.14),moyeu=(.5,.31,.12),oeil=(.5,.1,.6),lame=(.16,.09,.05),corde=(.25,.18,.10),housse=(.02,.06,.25),ivoire=(.8,.74,.6),chanfrein=(.55,.34,.12),trappe=(.2,.12,.07))
mats={}
for p in P:
    v=np.c_[p['v'][:,0],-p['v'][:,2],p['v'][:,1]];f=p['f'];me=bpy.data.meshes.new('a');me.from_pydata(v.tolist(),[],f.tolist());me.polygons.foreach_set('use_smooth',np.ones(len(f),bool));o=bpy.data.objects.new('a',me);S.collection.objects.link(o)
    if p['loc'] is not None and p['nom'] not in('corde','oeil'):me.set_sharp_from_angle(angle=.6)
    c=COL.get(p['nom'],(.30,.19,.11))
    if c not in mats:m=bpy.data.materials.new('m');m.use_nodes=True;b=m.node_tree.nodes['Principled BSDF'];b.inputs['Base Color'].default_value=(*c,1);b.inputs['Roughness'].default_value=.35 if c[0]>.45 else .75;b.inputs['Metallic'].default_value=.8 if .45<c[0]<.7 else 0;mats[c]=m
    me.materials.append(mats[c])
S.render.engine='CYCLES';S.cycles.samples=14;S.cycles.device='CPU';S.cycles.use_denoising=True;S.world=bpy.data.worlds.new('w');S.world.use_nodes=True;S.world.node_tree.nodes['Background'].inputs[0].default_value=(.55,.62,.72,1);S.world.node_tree.nodes['Background'].inputs[1].default_value=.7
l=bpy.data.lights.new('s','SUN');l.energy=4;l.angle=.02;lo=bpy.data.objects.new('s',l);lo.rotation_euler=(.7,.25,.6);S.collection.objects.link(lo)
import mathutils
c=bpy.data.cameras.new('c');co=bpy.data.objects.new('c',c);S.collection.objects.link(co);S.camera=co;c.lens=60
VUES=dict(trois=((3.6,-4.6,1.9),(0,-.12,1.12)),cote=((6.2,0,1.3),(0,-.1,1.15)),face=((.9,-5.6,1.2),(0,-.3,1.2)),tete=((1.7,-3.0,2.35),(0,-.95,1.95)),arriere=((3.2,4.6,2.6),(0,.1,1.05)))
S.render.resolution_x,S.render.resolution_y=[int(x) for x in(sys.argv[2] if len(sys.argv)>2 else '760x720').split('x')]
for n in sys.argv[1].split(','):
    a,b=map(mathutils.Vector,VUES[n]);co.location=a;co.rotation_euler=(b-a).to_track_quat('-Z','Y').to_euler();S.render.filepath=f'/tmp/ch/v_{n}.png';bpy.ops.render.render(write_still=True)
