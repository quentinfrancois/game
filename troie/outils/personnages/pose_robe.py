# 3 bis. La robe de la baigneuse, jetée sur un rocher : un pan de toile froncé qui tombe (simulation)
import bpy,numpy as np,time
bpy.ops.wm.read_factory_settings(use_empty=True);S=bpy.context.scene;g=np.random.default_rng(7)
def bruit(p,f,k):
    a=g.normal(size=(k,3));a/=np.linalg.norm(a,axis=1,keepdims=True);h=g.uniform(0,6.28,k);return np.sin(p@a.T*f+h).mean(1)
bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=5,radius=1);r=bpy.context.object;n=len(r.data.vertices);X=np.zeros(n*3);r.data.vertices.foreach_get('co',X);X=X.reshape(-1,3)
# un bloc aux faces usées : quelques plans coupent la boule, puis le grain
d=np.ones(n)
for _ in range(11):
    a=g.normal(size=3)*[1,1,.8];a/=np.linalg.norm(a);c=X@a;d=np.minimum(d,np.where(c>.05,g.uniform(.72,.92)/np.maximum(c,.05),9))
d=d*(1+.05*bruit(X,4,9)+.025*bruit(X,11,12)+.010*bruit(X,30,16));X=X*d[:,None]*[.46,.34,.36]+[0,0,.10];r.data.vertices.foreach_set('co',X.ravel());r.data.update()
r.modifiers.new('c','COLLISION');r.collision.thickness_outer=.008;r.collision.cloth_friction=14;r.collision.damping=.8
bpy.ops.mesh.primitive_plane_add(size=6);s=bpy.context.object;s.modifiers.new('c','COLLISION');s.collision.thickness_outer=.006;s.collision.cloth_friction=14
L,l,P=1.30,1.05,.014;nu,nv=int(l/P),int(L/P);V=[];U=[]
for j in range(nv+1):
    for i in range(nu+1):
        u,v=i/nu,j/nv;x=(u-.5)*l*.30+.05;V.append((x+.05*np.sin(v*3),(v-.5)*L*.97+.10,.60+.050*np.sin(u*nu*P/.150*2*np.pi+1.2*np.sin(v*4))+.02*np.sin(v*9+u*3)));U.append((u*.5,v))
F=[(j*(nu+1)+i,j*(nu+1)+i+1,(j+1)*(nu+1)+i+1,(j+1)*(nu+1)+i) for j in range(nv) for i in range(nu)]
me=bpy.data.meshes.new('t');me.from_pydata(V,[],F);o=bpy.data.objects.new('t',me);S.collection.objects.link(o)
c=o.modifiers.new('t','CLOTH');q=c.settings;q.quality=7;q.mass=.16;q.air_damping=1.5;q.tension_stiffness=12;q.compression_stiffness=4;q.shear_stiffness=2;q.bending_stiffness=.05;q.bending_damping=.4
K=c.collision_settings;K.collision_quality=3;K.distance_min=.005;K.use_self_collision=True;K.self_distance_min=.005;K.self_friction=5
FIN=64;S.frame_start=1;S.frame_end=FIN;c.point_cache.frame_end=FIN;t0=time.time()
for k in range(1,FIN+1):
    S.frame_set(k)
    if k%16==0:print(k,round(time.time()-t0,1),flush=True)
dg=bpy.context.evaluated_depsgraph_get();e=o.evaluated_get(dg).to_mesh();Y=np.zeros(len(e.vertices)*3);e.vertices.foreach_get('co',Y);Y=Y.reshape(-1,3)
t=lambda a:np.c_[a[:,0],a[:,2],-a[:,1]];RF=np.array([list(p.vertices) for p in r.data.polygons]);np.savez('robe_posee.npz',v=t(Y),f=np.array(F),uv=np.array(U,'f4')[np.array(F)],rv=t(X),rf=RF);print(t(Y).min(0).round(2),t(Y).max(0).round(2))
# image de contrôle
o.modifiers.new('e','SOLIDIFY').thickness=.003
for p in o.data.polygons:p.use_smooth=True
for p in r.data.polygons:p.use_smooth=True
for ob,co in((o,(.25,.45,.52,1)),(r,(.35,.33,.30,1)),(s,(.3,.3,.25,1))):
    m=bpy.data.materials.new('m');m.use_nodes=True;m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value=co;ob.data.materials.append(m)
w=bpy.data.worlds.new('w');S.world=w;w.use_nodes=True;w.node_tree.nodes['Background'].inputs[1].default_value=.5
from mathutils import Vector
su=bpy.data.objects.new('s',bpy.data.lights.new('s','SUN'));su.data.energy=3;su.rotation_euler=(.7,.5,0);S.collection.objects.link(su)
ca=bpy.data.objects.new('c',bpy.data.cameras.new('c'));S.collection.objects.link(ca);ca.location=(1.2,-3.0,1.5);ca.rotation_euler=(Vector((0,0,.2))-ca.location).to_track_quat('-Z','Y').to_euler();ca.data.lens=60;S.camera=ca
S.render.engine='CYCLES';S.cycles.samples=12;S.cycles.device='CPU';S.render.resolution_x=640;S.render.resolution_y=420;S.render.filepath='/tmp/vues/robepos.png';bpy.ops.render.render(write_still=True)
