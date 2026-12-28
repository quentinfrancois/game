# une statue complète : corps musclé, cape drapée, tête, casque, bouclier, lance → morceaux npz
import bpy,sys,math,numpy as np
sys.path.insert(0,'/tmp/st')
from corps import statue
from sq import ID,J
from pose import M
from tete import tete
from PIL import Image
qui=sys.argv[1]  # g (achéen, visage nu, soleil) ou t (troyen, casque fermé, cheval)
bpy.ops.wm.read_factory_settings(use_empty=True);S=bpy.context.scene
ZH=lambda q:np.stack([q[:,0],-q[:,2],q[:,1]],1)
def objet(v,f,nom='o'):
    me=bpy.data.meshes.new(nom);n=len(f);q=f.shape[1];me.vertices.add(len(v));me.vertices.foreach_set('co',np.asarray(v,np.float32).ravel());me.loops.add(n*q);me.loops.foreach_set('vertex_index',f.astype(np.int32).ravel());me.polygons.add(n);me.polygons.foreach_set('loop_start',np.arange(n,dtype=np.int32)*q);me.update(calc_edges=True);o=bpy.data.objects.new(nom,me);S.collection.objects.link(o);return o
def sortir(o):
    dg=bpy.context.evaluated_depsgraph_get();e=o.evaluated_get(dg);me=e.to_mesh();v=np.empty(len(me.vertices)*3,np.float32);me.vertices.foreach_get('co',v);me.calc_loop_triangles();t=np.empty(len(me.loop_triangles)*3,np.int32);me.loop_triangles.foreach_get('vertices',t);n=np.empty(len(me.vertices)*3,np.float32);me.vertices.foreach_get('normal',n);e.to_mesh_clear();return v.reshape(-1,3),t.reshape(-1,3),n.reshape(-1,3)
# cape : simulée
NU,NV=96,124;U,V=np.meshgrid(np.linspace(-1,1,NU),np.linspace(0,1,NV),indexing='xy')
haut=np.array([[-.205,-.045,1.530],[-.20,.045,1.545],[-.125,.105,1.560],[0,.120,1.565],[.125,.105,1.560],[.20,.045,1.545],[.205,-.045,1.530]]);s=np.linspace(-1,1,7)
from scipy.interpolate import CubicSpline
T=CubicSpline(s,haut)(U);L=1.60 if qui=='g' else 1.66;dirr=np.stack([U*(1.15 if qui=='g' else 1.0),.55+.0*U,-1.15+0*U],-1);dirr/=np.linalg.norm(dirr,axis=-1,keepdims=True);W=T+dirr*(V*L)[...,None];cvx=W.reshape(-1,3).copy()
i=np.arange(NV-1)[:,None]*NU;k=np.arange(NU-1)[None];cf=np.stack([i+k,i+k+1,i+k+1+NU,i+k+NU],-1).reshape(-1,4)
cape=objet(cvx,cf,'cape');gp=cape.vertex_groups.new(name='pin');gp.add(list(range(NU*3)),1.,'REPLACE')
def leger(nm,ratio):
    d=np.load(f'/tmp/st/{qui}_{nm}.npz');o=objet(d['v'],d['t'],nm)
    if ratio<1:
        dm=o.modifiers.new('d','DECIMATE');dm.ratio=ratio;v,t,_=sortir(o);bpy.data.objects.remove(o);o=objet(v,t,nm)
    o.modifiers.new('c','COLLISION');o.collision.thickness_outer=.014;o.collision.cloth_friction=8;print(nm,len(o.data.polygons),flush=True)
leger('corps',.035);leger('bouclier',.01)
bpy.ops.mesh.primitive_plane_add(size=6);sol=bpy.context.object;sol.modifiers.new('c','COLLISION');sol.collision.thickness_outer=.006;sol.collision.cloth_friction=30
m=cape.modifiers.new('cl','CLOTH');c=m.settings;c.quality=6;c.mass=.5;c.tension_stiffness=20;c.compression_stiffness=20;c.shear_stiffness=8;c.bending_stiffness=.9;c.air_damping=2;c.vertex_group_mass='pin';m.collision_settings.use_self_collision=False;m.collision_settings.self_distance_min=.008;m.collision_settings.distance_min=.01;m.collision_settings.collision_quality=3;m.point_cache.frame_end=110;S.frame_end=110
import time;t0=time.time()
for fr in range(1,111):
    S.frame_set(fr)
    if fr%20==0: print(fr,round(time.time()-t0),flush=True)
print('cape',time.time()-t0,flush=True)
sm=cape.modifiers.new('so','SOLIDIFY');sm.thickness=.016;sm.offset=0;ss=cape.modifiers.new('su','SUBSURF');ss.levels=ss.render_levels=1
cv_,cf_,_=sortir(cape);np.savez(f'/tmp/st/{qui}_cape.npz',v=cv_,t=cf_);print('cape',cv_.min(0),cv_.max(0))
