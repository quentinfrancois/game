# la nef noire, vue de trois quarts arrière : un petit calque
import bpy,math,numpy as np,mathutils as mu
bpy.ops.wm.read_factory_settings(use_empty=True);S=bpy.context.scene
def mat(c,r=.8):
    m=bpy.data.materials.new('m');m.use_nodes=True;b=m.node_tree.nodes['Principled BSDF'];b.inputs['Base Color'].default_value=(*c,1);b.inputs['Roughness'].default_value=r;return m
NO,OC,VO,BO,RO=mat((.035,.028,.024)),mat((.42,.20,.07)),mat((.72,.60,.44)),mat((.16,.10,.06)),mat((.40,.06,.03))
def ob(v,f,m,li=True):
    me=bpy.data.meshes.new('o');me.from_pydata([tuple(map(float,a)) for a in v],[],[tuple(map(int,a)) for a in f]);me.materials.append(m);o=bpy.data.objects.new('o',me);S.collection.objects.link(o)
    for p in me.polygons:p.use_smooth=li
    return o
def grille(P):
    a,b=P.shape[:2];i=np.arange(a-1)[:,None]*b;k=np.arange(b-1)[None];return P.reshape(-1,3),np.stack([i+k,i+k+1,i+k+1+b,i+k+b],-1).reshape(-1,4)
s=np.linspace(-1,1,70);t=np.linspace(-1,1,21);A,B=np.meshgrid(s,t,indexing='ij')
la=.085*np.clip(1-np.abs(A)**3.2,0,1)**.8;hb=.085+.045*np.abs(A)**2+.24*np.clip(np.abs(A)-.80,0,1)**1.25*np.where(A<0,2.1,1.2);q=.05*np.abs(A)**4
Y=A*.5+np.where(A<0,-.04,.05)*np.clip(np.abs(A)-.8,0,1)*3;X=la*np.sign(B)*np.abs(B)**.55;Z=q-.03+(hb-q+.03)*np.abs(B)**1.9
o=ob(*grille(np.stack([X,Y,Z],-1)),NO);m=o.modifiers.new('s','SOLIDIFY');m.thickness=.006
for c in (-1,1):
    for zz,e,mt in ((.0,.007,OC),(-.028,.004,RO)):
        v=[];
        for a in s: 
            l=.085*max(0,1-abs(a)**3.2)**.8;h=.085+.045*a*a+.24*max(0,abs(a)-.8)**1.25*(2.1 if a<0 else 1.2);y=a*.5+(-.04 if a<0 else .05)*max(0,abs(a)-.8)*3
            v.append([[c*(l+.004),y,h+zz],[c*(l+.004),y,h+zz+e]])
        ob(*grille(np.array(v)),mt)
def cyl(a,b,r,m):
    a,b=mu.Vector(a),mu.Vector(b);d=b-a;bpy.ops.mesh.primitive_cylinder_add(radius=r,depth=d.length,location=(a+b)/2,rotation=d.to_track_quat('Z','Y').to_euler(),vertices=10);bpy.context.object.data.materials.append(m)
cyl((0,.02,.02),(0,.02,.47),.0065,BO);cyl((-.20,.02,.435),(.20,.02,.435),.005,BO)
for c in (-1,1):
    for k in range(13):
        y=-.30+k*.048;cyl((c*.07,y,.085),(c*.215,y-.045+.02*math.sin(k*.35),-.012),.0022,BO)
    cyl((0,.02,.46),(c*.07,-.30,.10),.0012,BO);cyl((c*.19,.02,.43),(c*.075,-.22,.10),.0011,BO)
cyl((0,.02,.46),(0,.48,.15),.0012,BO);cyl((.075,-.40,.16),(.13,-.47,-.02),.006,BO)
u,w=np.meshgrid(np.linspace(-1,1,40),np.linspace(0,1,30),indexing='ij');g=np.stack([u*(.185+.012*w),.028+.105*np.sin(np.pi*np.clip(w*1.02,0,1))**.8*(1-.55*u*u)+.012*np.sin(u*14)*w*(1-w),.43-.285*w-.02*np.sin(np.pi*(u*.5+.5))*w**6],-1)
ob(*grille(g),VO)
for x0 in (-.55,0,.55):
    k=np.abs(u-x0)<.06;gg=g.copy();gg[...,1]-=.0025;v,f=grille(gg);kk=k.reshape(-1);f=f[kk[f].all(1)];ob(v,f,RO)
for y in (-.36,-.24,-.1,.12,.25,.34):
    for x in (-.03,.035): bpy.ops.mesh.primitive_uv_sphere_add(radius=.011,location=(x,y,.115));bpy.context.object.scale=(.8,.8,1.9);bpy.context.object.data.materials.append(OC if x>0 else BO)
so=bpy.data.lights.new('s','SUN');so.energy=4.6;so.color=(1,.8,.56);so.angle=.03;o=bpy.data.objects.new('s',so);S.collection.objects.link(o);o.rotation_euler=mu.Vector((-.62,-.62,.52)).to_track_quat('Z','Y').to_euler()
wo=bpy.data.worlds.new('w');S.world=wo;wo.use_nodes=True;wo.node_tree.nodes['Background'].inputs[0].default_value=(.62,.66,.70,1);wo.node_tree.nodes['Background'].inputs[1].default_value=.75
r=mu.Matrix.Rotation(math.radians(-24),4,'Z')
for o in list(S.collection.objects):
    if o.type=='MESH': o.matrix_world=r@o.matrix_world
c=bpy.data.cameras.new('c');c.type='ORTHO';c.ortho_scale=.62;o=bpy.data.objects.new('c',c);S.collection.objects.link(o);o.location=(0,-6,.27+.35);o.rotation_euler=(mu.Vector((0,0,.255))-o.location).to_track_quat('-Z','Y').to_euler();S.camera=o
S.render.engine='CYCLES';S.cycles.samples=64;S.cycles.use_denoising=True;S.render.film_transparent=True;S.render.resolution_x=S.render.resolution_y=384;S.view_settings.view_transform='AgX';S.render.image_settings.file_format='PNG';S.render.image_settings.color_mode='RGBA';S.render.filepath='/tmp/st/nef.png';bpy.ops.render.render(write_still=True)
