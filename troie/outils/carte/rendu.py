# la carte vue de haut, dans la lumière rasante de l'accueil (Blender, Cycles). python rendu.py largeur echantillons [objets.py]
import sys,os,time; sys.path.insert(0,'/tmp/w')
import bpy, numpy as np, math
from geo import C,TILT,FOV,W,H
larg=int(sys.argv[1]); ech=int(sys.argv[2]); sortie=sys.argv[3] if len(sys.argv)>3 else '/tmp/w/base'; t0=time.time()
bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene
Z=np.load('/tmp/w/pret.npz'); h=Z['h']; x0,x1,y0,y1,pas=Z['b']; My,Mx=h.shape; k=int(os.environ.get('PAS','1')); h=h[::k,::k]; ny,nx=h.shape
X=x0+(np.arange(nx)*k+.5)*pas; Y=y1-(np.arange(ny)*k+.5)*pas
def terrain(j0,j1,i0,i1,nom='sol'):
    hh=h[j0:j1,i0:i1]; ny_,nx_=hh.shape; co=np.empty((ny_*nx_,3),np.float32); co[:,0]=np.tile(X[i0:i1],ny_); co[:,1]=np.repeat(Y[j0:j1],nx_); co[:,2]=hh.ravel()
    me=bpy.data.meshes.new(nom); i=np.arange(ny_*nx_,dtype=np.int32).reshape(ny_,nx_); q=np.stack([i[1:,:-1],i[1:,1:],i[:-1,1:],i[:-1,:-1]],-1).reshape(-1,4); nf=len(q)
    me.vertices.add(ny_*nx_); me.vertices.foreach_set('co',co.ravel()); me.loops.add(nf*4); me.loops.foreach_set('vertex_index',q.ravel()); me.polygons.add(nf); me.polygons.foreach_set('loop_start',np.arange(nf,dtype=np.int32)*4); me.update(calc_edges=False); me.shade_smooth()
    o=bpy.data.objects.new(nom,me); sc.collection.objects.link(o); return o
o=terrain(0,ny,0,nx) if not (os.environ.get('CROPS') or os.environ.get('TUILES')) else terrain(0,2,0,2); me=o.data; msol=[]
def mat(n):
    m=bpy.data.materials.new(n); m.use_nodes=True; return m,m.node_tree.nodes,m.node_tree.links
def plan(m,img,esp='sRGB'):
    # la couleur se lit à la verticale : position -> image
    N,L=m.node_tree.nodes,m.node_tree.links; g=N.new('ShaderNodeNewGeometry'); mp=N.new('ShaderNodeMapping'); mp.vector_type='POINT'; mp.inputs['Scale'].default_value=(1/(x1-x0),1/(My*pas),1); mp.inputs['Location'].default_value=(-x0/(x1-x0),-(y1-My*pas)/(My*pas),0); L.new(g.outputs['Position'],mp.inputs['Vector']); t=N.new('ShaderNodeTexImage'); t.image=img; t.interpolation='Cubic'; t.extension='EXTEND'; L.new(mp.outputs['Vector'],t.inputs['Vector']); return t
img=bpy.data.images.load('/tmp/w/couleur.png'); img.colorspace_settings.name='sRGB'
m,N,L=mat('sol'); t=plan(m,img); b=N['Principled BSDF']; L.new(t.outputs['Color'],b.inputs['Base Color']); b.inputs['Roughness'].default_value=.95; b.inputs['Specular IOR Level'].default_value=.15; lv=bpy.data.images.load('/tmp/w/lave.png'); lv.colorspace_settings.name='Non-Color'; tl=plan(m,lv); cr=N.new('ShaderNodeValToRGB'); cr.color_ramp.elements[0].position=.25; cr.color_ramp.elements[0].color=(0,0,0,1); cr.color_ramp.elements[1].position=1; cr.color_ramp.elements[1].color=(1,.42,.10,1); e=cr.color_ramp.elements.new(.6); e.color=(.75,.09,.01,1); L.new(tl.outputs['Color'],cr.inputs[0]); L.new(cr.outputs[0],b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value=float(os.environ.get('LAVE','2.2')); me.materials.append(m); msol.append(m)
# la mer : une nappe à part, couleur de fond et léger reflet
bpy.ops.mesh.primitive_plane_add(size=60,location=(0,0,0)); w=bpy.context.object; m,N,L=mat('mer'); t=plan(m,img); b=N['Principled BSDF']; L.new(t.outputs['Color'],b.inputs['Base Color']); b.inputs['Roughness'].default_value=.34; b.inputs['Specular IOR Level'].default_value=.34
nz=N.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value=26; nz.inputs['Detail'].default_value=7; nz.inputs['Roughness'].default_value=.62; g=N.new('ShaderNodeNewGeometry'); mp=N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=(1,1.9,1); mp.inputs['Rotation'].default_value=(0,0,.5); L.new(g.outputs['Position'],mp.inputs['Vector']); L.new(mp.outputs['Vector'],nz.inputs['Vector']); bu=N.new('ShaderNodeBump'); bu.inputs['Strength'].default_value=.35; bu.inputs['Distance'].default_value=.012; L.new(nz.outputs[0],bu.inputs['Height']); L.new(bu.outputs['Normal'],b.inputs['Normal']); w.data.materials.append(m)
# lumière : soleil bas à l'ouest, ciel frais
s=bpy.data.lights.new('soleil','SUN'); s.energy=float(os.environ.get('SOLEIL','6.2')); s.color=(1.,.73,.44); s.angle=.012; so=bpy.data.objects.new('soleil',s); el,az=math.radians(27),math.radians(155); d=np.array([math.cos(el)*math.cos(az),math.cos(el)*math.sin(az),math.sin(el)]); import mathutils; so.rotation_euler=mathutils.Vector(d).to_track_quat('Z','Y').to_euler(); sc.collection.objects.link(so)
wo=bpy.data.worlds.new('ciel'); sc.world=wo; wo.use_nodes=True; wo.node_tree.nodes['Background'].inputs[0].default_value=(.40,.50,.72,1); wo.node_tree.nodes['Background'].inputs[1].default_value=.55
ca=bpy.data.cameras.new('c'); ca.angle=FOV; ca.sensor_fit='HORIZONTAL'; ca.clip_end=200; co_=bpy.data.objects.new('c',ca); co_.location=C; co_.rotation_euler=(TILT,0,0); sc.collection.objects.link(co_); sc.camera=co_
if os.environ.get('OBJETS'): exec(open(os.environ['OBJETS']).read())
r=sc.render; r.engine='CYCLES'; sc.cycles.device='CPU'; sc.cycles.samples=ech; sc.cycles.use_denoising=True; sc.cycles.denoiser='OPENIMAGEDENOISE'; sc.cycles.max_bounces=3; sc.cycles.use_adaptive_sampling=True; sc.cycles.adaptive_threshold=.03; r.threads_mode='FIXED'; r.threads=4
r.resolution_x=larg; r.resolution_y=larg*3//4; r.resolution_percentage=100; sc.view_settings.view_transform='Standard'; sc.view_layers[0].use_pass_z=True
if os.environ.get('CADRE'): a=[float(v) for v in os.environ['CADRE'].split(',')]; r.use_border=True; r.use_crop_to_border=True; r.border_min_x,r.border_max_x,r.border_min_y,r.border_max_y=a[0],a[1],1-a[3],1-a[2]
r.image_settings.media_type='MULTI_LAYER_IMAGE'; r.image_settings.file_format='OPEN_EXR_MULTILAYER'; r.image_settings.color_depth='16'; r.filepath=sortie+'.exr'; 
if os.environ.get('MASQUE'):
    wo.node_tree.nodes['Background'].inputs[1].default_value=0; so.hide_render=True
    for q in bpy.data.materials:
        N,L=q.node_tree.nodes,q.node_tree.links; ou=[n for n in N if n.type=='OUTPUT_MATERIAL'][0]; e=N.new('ShaderNodeEmission'); e.inputs['Color'].default_value=(0,0,1,1) if q.name=='mer' else (0,0,0,1)
        if q.name=='sol': tl=plan(q,bpy.data.images['lave.png']); cc=N.new('ShaderNodeCombineColor'); L.new(tl.outputs['Color'],cc.inputs[1]); L.new(cc.outputs[0],e.inputs['Color'])
        L.new(e.outputs[0],ou.inputs['Surface'])
    sc.cycles.use_denoising=False; sc.cycles.max_bounces=0
exec(os.environ.get('PLUS','')); print('scene',round(time.time()-t0,1))
if os.environ.get('CROPS'):
    # une vignette carrée par lieu : nom, demi-côté ; largeur virtuelle = autant de pixels qu'il faut pour N points
    import json; sys.path.insert(0,'/tmp/w'); from geo import image; r.use_persistent_data=True; N_=larg; pl=json.load(open('/tmp/w/places.json')); CR=json.load(open(os.environ['CROPS'])); seuls=os.environ.get('SEULS'); INF={}
    r.use_border=True; r.use_crop_to_border=True
    for n_,(dx,dy,de) in CR.items():
        x_,y_=pl[n_]; z_=float(h[int((Y[0]-y_)/(Y[0]-Y[1])),int((x_-X[0])/(X[1]-X[0]))]) if -7<x_<7 else 0; u,v=image((x_+dx,y_+dy,max(z_,0)*.6)); e=de/11.8; u0,v0=u-e,v-e*4/3; w_=int(round(N_/(2*e)/4))*4; u0=min(max(u0,0),1-2*e); v0=min(max(v0,0),1-2*e*4/3); INF[n_]=(float(u0),float(v0),float(N_/w_),float(N_/(w_*.75)))
        if seuls and n_ not in seuls.split(','): continue
        jc,ic=int((Y[0]-y_-dy)/(Y[0]-Y[1])),int((x_+dx-X[0])/(X[1]-X[0])); R_=int((de*1.9+.35)/(X[1]-X[0])); bpy.data.objects.remove(o,do_unlink=True); o=terrain(max(0,jc-R_),min(ny,jc+R_),max(0,ic-R_),min(nx,ic+R_)); o.data.materials.append(msol[0]); r.resolution_x=w_; r.resolution_y=w_*3//4; r.border_min_x,r.border_max_x=u0,u0+N_/w_; r.border_max_y,r.border_min_y=1-v0,1-v0-N_/(w_*.75); r.filepath=f'{sortie}_{n_}.exr'; bpy.ops.render.render(write_still=True); print('vue',n_,w_,round(time.time()-t0,1),flush=True)
    json.dump(INF,open('/tmp/w/cadres.json','w'))
elif os.environ.get('TUILES'):
    from geo import sol as gsol; A_,B_=[int(v) for v in os.environ['TUILES'].split('x')]; r.use_border=True; r.use_crop_to_border=True
    for b_ in range(B_):
        for a_ in range(A_):
            u0,u1,v0,v1=a_/A_,(a_+1)/A_,b_/B_,(b_+1)/B_; xx,yy=gsol(np.array([u0,u1,u0,u1]),np.array([v0,v0,v1,v1])); xx2,yy2=gsol(np.array([u0,u1,u0,u1]),np.array([v0,v0,v1,v1]),.42); m_=.12
            i0,i1=int((min(xx.min(),xx2.min())-m_-1.0-X[0])/(X[1]-X[0])),int((max(xx.max(),xx2.max())+m_-X[0])/(X[1]-X[0])); j0,j1=int((Y[0]-max(yy.max(),yy2.max())-m_-.45)/(X[1]-X[0])),int((Y[0]-min(yy.min(),yy2.min())+m_)/(X[1]-X[0]))
            bpy.data.objects.remove(o,do_unlink=True); [bpy.data.meshes.remove(q) for q in list(bpy.data.meshes) if q.users==0]; o=terrain(max(0,j0),min(ny,j1),max(0,i0),min(nx,i1)); o.data.materials.append(msol[0]); r.border_min_x,r.border_max_x=u0,u1; r.border_max_y,r.border_min_y=1-v0,1-v1; r.filepath=f'{sortie}_{a_}_{b_}.exr'; bpy.ops.render.render(write_still=True); print('tuile',a_,b_,j1-j0,i1-i0,round(time.time()-t0,1),flush=True)
else: bpy.ops.render.render(write_still=True); print('rendu',round(time.time()-t0,1),sortie)
