# la scène du canyon dans Cycles. usage : scene.py sortie.jpg W H spp calque(tout|decor|g|d) [cam]
import bpy,sys,math,os,numpy as np
out,W,Hh,spp,cal=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]),int(sys.argv[4]),sys.argv[5]
bpy.ops.wm.read_factory_settings(use_empty=True);S=bpy.context.scene
def objet(v,f,nom,mat,lisse=True,uv=None):
    me=bpy.data.meshes.new(nom);n=len(f);q=f.shape[1];me.vertices.add(len(v));me.vertices.foreach_set('co',np.asarray(v,np.float32).ravel());me.loops.add(n*q);me.loops.foreach_set('vertex_index',f.astype(np.int32).ravel());me.polygons.add(n);me.polygons.foreach_set('loop_start',np.arange(n,dtype=np.int32)*q);me.polygons.foreach_set('use_smooth',np.full(n,lisse))
    if uv is not None: l=me.uv_layers.new(name='UV');l.data.foreach_set('uv',uv.astype(np.float32).ravel())
    me.update(calc_edges=True);me.materials.append(mat);o=bpy.data.objects.new(nom,me);S.collection.objects.link(o);return o
class N:
    def __init__(s,nom):
        s.m=bpy.data.materials.new(nom);s.m.use_nodes=True;s.t=s.m.node_tree;s.b=s.t.nodes['Principled BSDF']
    def n(s,ty,ent={},**k):
        o=s.t.nodes.new(ty)
        for a,b in k.items(): setattr(o,a,b)
        for a,b in ent.items():
            if isinstance(b,bpy.types.NodeSocket): s.t.links.new(b,o.inputs[a])
            else: o.inputs[a].default_value=b
        return o
    def l(s,a,b): s.t.links.new(a,b)
    def rampe(s,f,pts):
        r=s.n('ShaderNodeValToRGB',{'Fac':f});e=r.color_ramp.elements
        while len(e)>1: e.remove(e[-1])
        e[0].position=pts[0][0];e[0].color=(*pts[0][1],1)
        for p,c in pts[1:]: q=e.new(p);q.color=(*c,1)
        return r.outputs[0]
    def math(s,op,a,b=0.,c=0.): 
        o=s.n('ShaderNodeMath',operation=op)
        for i,x in enumerate((a,b,c)):
            if isinstance(x,bpy.types.NodeSocket): s.t.links.new(x,o.inputs[i])
            else: o.inputs[i].default_value=x
        return o.outputs[0]
    def mix(s,f,a,b,mode='MIX'):
        o=s.n('ShaderNodeMix',data_type='RGBA',blend_type=mode)
        for i,x in ((0,f),(6,a),(7,b)):
            if isinstance(x,bpy.types.NodeSocket): s.t.links.new(x,o.inputs[i])
            else: o.inputs[i].default_value=x if i==0 else (*x,1)
        return o.outputs[2]
G=lambda *a:tuple((np.array(a)))
# ---- la roche des parois
def roche():
    M=N('roche');co=M.n('ShaderNodeNewGeometry');P=co.outputs['Position'];nz=M.n('ShaderNodeSeparateXYZ',{0:co.outputs['Normal']}).outputs[2];sx=M.n('ShaderNodeSeparateXYZ',{0:P})
    et=M.n('ShaderNodeMapping',{'Vector':P,'Scale':(.25,.25,1.8)}).outputs[0];a=M.n('ShaderNodeTexNoise',{'Vector':et,'Scale':1.3,'Detail':8.,'Roughness':.62,'Distortion':.5}).outputs[0]
    b=M.n('ShaderNodeTexNoise',{'Vector':P,'Scale':1.1,'Detail':6.,'Roughness':.6}).outputs[0]
    c=M.rampe(a,[(.30,(.120,.104,.092)),(.45,(.205,.178,.153)),(.56,(.280,.243,.205)),(.72,(.370,.330,.282))])
    c=M.mix(M.math('MULTIPLY',M.n('ShaderNodeMapRange',{'Value':b,'From Min':.45,'From Max':.75}).outputs[0],.55),c,(.255,.180,.130))
    # coulures verticales sombres
    v=M.n('ShaderNodeMapping',{'Vector':P,'Scale':(5.,5.,.22)}).outputs[0];cv=M.n('ShaderNodeTexNoise',{'Vector':v,'Scale':1.,'Detail':7.,'Roughness':.7}).outputs[0]
    c=M.mix(M.n('ShaderNodeMapRange',{'Value':cv,'From Min':.50,'From Max':.72,'To Max':.62}).outputs[0],c,(.105,.092,.082))
    ao=M.n('ShaderNodeAmbientOcclusion',{'Distance':.35},samples=6,only_local=False).outputs['AO'];c=M.mix(M.n('ShaderNodeMapRange',{'Value':ao,'From Min':.15,'From Max':.75,'To Min':.55,'To Max':0.}).outputs[0],c,(.085,.07,.06))
    # mousse et broussailles sur les replats
    mo=M.n('ShaderNodeTexNoise',{'Vector':P,'Scale':3.2,'Detail':8.,'Roughness':.7}).outputs[0];k=M.math('MULTIPLY',M.n('ShaderNodeMapRange',{'Value':nz,'From Min':.38,'From Max':.72}).outputs[0],M.n('ShaderNodeMapRange',{'Value':mo,'From Min':.40,'From Max':.58}).outputs[0]);gv=M.rampe(M.n('ShaderNodeTexNoise',{'Vector':P,'Scale':22.,'Detail':5.}).outputs[0],[(.35,(.048,.060,.026)),(.62,(.135,.140,.060))]);c=M.mix(k,c,gv)
    # pierre mouillée au ras de l'eau
    we=M.n('ShaderNodeMapRange',{'Value':sx.outputs[2],'From Min':.03,'From Max':.16,'To Min':.7,'To Max':0.}).outputs[0];c=M.mix(we,c,(.055,.055,.05))
    M.l(c,M.b.inputs['Base Color']);M.b.inputs['Roughness'].default_value=.93;M.b.inputs['Specular IOR Level'].default_value=.25
    h=M.n('ShaderNodeTexNoise',{'Vector':P,'Scale':26.,'Detail':9.,'Roughness':.66}).outputs[0];bu=M.n('ShaderNodeBump',{'Height':h,'Strength':.7,'Distance':.03});M.l(bu.outputs[0],M.b.inputs['Normal']);return M.m
# ---- la pierre taillée des statues
def pierre(nom,teinte=(1,1,1),blocs=True,normale=None,ech=1.):
    M=N(nom);tc=M.n('ShaderNodeTexCoord');P=tc.outputs['Object'];co=M.n('ShaderNodeNewGeometry');nz=M.n('ShaderNodeSeparateXYZ',{0:co.outputs['Normal']}).outputs[2];sp=M.n('ShaderNodeSeparateXYZ',{0:P});z=sp.outputs[2]
    a=M.n('ShaderNodeTexNoise',{'Vector':P,'Scale':2.6,'Detail':9.,'Roughness':.62,'Distortion':.3}).outputs[0];c=M.rampe(a,[(.28,(.300,.265,.220)),(.46,(.470,.420,.352)),(.60,(.585,.530,.452)),(.75,(.680,.625,.545))])
    if blocs: # chaque assise a sa teinte
        w=M.math('ADD',z,M.math('MULTIPLY',M.n('ShaderNodeTexNoise',{'Vector':P,'Scale':1.2}).outputs[0],.02));hb=.150;ass=M.math('FLOOR',M.math('DIVIDE',w,hb));fr=M.math('FRACT',M.math('DIVIDE',w,hb));jo=M.math('ABSOLUTE',M.math('SUBTRACT',fr,.5));jh=M.n('ShaderNodeMapRange',{'Value':jo,'From Min':.482,'From Max':.499}).outputs[0]
        an=M.math('ADD',M.math('MULTIPLY',sp.outputs[0],1.),M.math('MULTIPLY',sp.outputs[1],.8));wn=M.n('ShaderNodeTexWhiteNoise',{'W':ass},noise_dimensions='1D').outputs[0];va=M.math('ADD',M.math('DIVIDE',an,.27),M.math('MULTIPLY',wn,7.));jv=M.n('ShaderNodeMapRange',{'Value':M.math('ABSOLUTE',M.math('SUBTRACT',M.math('FRACT',va),.5)),'From Min':.490,'From Max':.4995}).outputs[0]
        co2=M.n('ShaderNodeCombineXYZ',{0:M.math('FLOOR',va),1:ass}).outputs[0];wb=M.n('ShaderNodeTexWhiteNoise',{'Vector':co2},noise_dimensions='2D').outputs[0];c=M.mix(1.,c,M.rampe(wb,[(0,(.80,.79,.78)),(1,(1.10,1.08,1.04))]),'MULTIPLY');joint=M.math('MAXIMUM',jh,jv);us=M.n('ShaderNodeMapRange',{'Value':M.n('ShaderNodeTexNoise',{'Vector':P,'Scale':5.,'Detail':4.}).outputs[0],'From Min':.40,'From Max':.62}).outputs[0];joint=M.math('MULTIPLY',joint,us);c=M.mix(M.math('MULTIPLY',joint,.62),c,(.09,.075,.06))
    v=M.n('ShaderNodeMapping',{'Vector':P,'Scale':(13.,13.,.55)}).outputs[0];cv=M.n('ShaderNodeTexNoise',{'Vector':v,'Scale':1.,'Detail':8.,'Roughness':.72}).outputs[0]
    c=M.mix(M.n('ShaderNodeMapRange',{'Value':cv,'From Min':.49,'From Max':.74,'To Max':.72}).outputs[0],c,(.105,.090,.075))
    ao=M.n('ShaderNodeAmbientOcclusion',{'Distance':.10},samples=8).outputs['AO'];c=M.mix(M.n('ShaderNodeMapRange',{'Value':ao,'From Min':.25,'From Max':.85,'To Min':.78,'To Max':0.}).outputs[0],c,(.075,.060,.048))
    li=M.n('ShaderNodeTexNoise',{'Vector':P,'Scale':9.,'Detail':8.,'Roughness':.72}).outputs[0];k=M.math('MULTIPLY',M.n('ShaderNodeMapRange',{'Value':nz,'From Min':.15,'From Max':.75}).outputs[0],M.n('ShaderNodeMapRange',{'Value':li,'From Min':.47,'From Max':.60}).outputs[0]);c=M.mix(M.math('MULTIPLY',k,.8),c,(.105,.110,.052))
    we=M.n('ShaderNodeMapRange',{'Value':M.n('ShaderNodeSeparateXYZ',{0:co.outputs['Position']}).outputs[2],'From Min':.03,'From Max':.20,'To Min':.75,'To Max':0.}).outputs[0];c=M.mix(we,c,(.055,.055,.05))
    if teinte!=(1,1,1): c=M.mix(1.,c,teinte,'MULTIPLY')
    M.l(c,M.b.inputs['Base Color']);M.b.inputs['Roughness'].default_value=.88;M.b.inputs['Specular IOR Level'].default_value=.3
    h=M.n('ShaderNodeTexNoise',{'Vector':P,'Scale':34.,'Detail':9.,'Roughness':.68}).outputs[0]
    cr=M.n('ShaderNodeTexVoronoi',{'Vector':M.n('ShaderNodeVectorMath',{0:P,1:M.n('ShaderNodeVectorMath',{0:M.n('ShaderNodeTexNoise',{'Vector':P,'Scale':7.,'Detail':5.}).outputs[1],'Scale':.16},operation='SCALE').outputs[0]},operation='ADD').outputs[0],'Scale':2.1},feature='DISTANCE_TO_EDGE').outputs[0]
    fi=M.math('MULTIPLY',M.n('ShaderNodeMapRange',{'Value':cr,'From Min':0.,'From Max':.012,'To Min':1.,'To Max':0.}).outputs[0],M.n('ShaderNodeMapRange',{'Value':M.n('ShaderNodeTexNoise',{'Vector':P,'Scale':2.}).outputs[0],'From Min':.52,'From Max':.60}).outputs[0])
    h=M.math('SUBTRACT',h,M.math('MULTIPLY',fi,1.6))
    if blocs: h=M.math('SUBTRACT',h,M.math('MULTIPLY',joint,.9))
    bu=M.n('ShaderNodeBump',{'Height':h,'Strength':.75,'Distance':.012})
    if normale:
        im=M.n('ShaderNodeTexImage');im.image=bpy.data.images.load(normale);im.image.colorspace_settings.name='Non-Color';nm=M.n('ShaderNodeNormalMap',{'Color':im.outputs[0],'Strength':1.3});M.l(nm.outputs[0],bu.inputs['Normal'])
    M.l(bu.outputs[0],M.b.inputs['Normal']);return M.m
ROCHE=roche();P1=pierre('statue');P2=pierre('tete',blocs=False,normale='/tmp/scan/f/Plato_normals.png');P3=pierre('fin',blocs=False);P4=pierre('socle',teinte=(.90,.88,.86))
D=[];ST={'g':[],'d':[]}
LEGER=os.environ.get('LEGER') # essai : sans les parois ni les arbres
for c in '' if LEGER else 'gd':
    d=np.load(f'/tmp/st/paroi_{c}.npz');D.append(objet(d['v'],d['t'],'paroi_'+c,ROCHE))
E=1.22;SX,SY,SZ=1.78,.25,1.02
def charger(qui,cote):
    import mathutils
    src=qui
    for nm in ('corps','tete','casque','bouclier','lance','cape'):
        p=f'/tmp/st/{qui}_{nm}.npz'
        if not os.path.exists(p): 
            p=f'/tmp/st/g_{nm}.npz'
            if not os.path.exists(p): continue
        d=np.load(p);v=d['v'].copy();t=d['t'];uv=d['uv'] if 'uv' in d else None
        if cote=='d' and not(nm=='bouclier'): v[:,0]*=-1;t=t[:,::-1];uv=uv[:,::-1] if uv is not None else None
        elif cote=='d': # l'emblème garde son sens
            cx,cy=(v[:,0].min()+v[:,0].max())/2,(v[:,1].min()+v[:,1].max())/2;a=math.radians(-20);x,y=v[:,0]-cx,v[:,1]-cy;v[:,0]=x*math.cos(a)-y*math.sin(a)-cx;v[:,1]=x*math.sin(a)+y*math.cos(a)+cy
        o=objet(v,t,qui+'_'+nm,P2 if nm=='tete' else P3 if nm in('casque','lance','bouclier') else P1,uv=uv);ST[cote].append(o)
        o.matrix_world=mathutils.Matrix.Translation((SX*(-1 if cote=='g' else 1),SY,SZ))@mathutils.Matrix.Rotation(math.radians(8 if cote=='g' else -8),4,'Z')@mathutils.Matrix.Scale(E,4)
charger('g','g');charger('t','d')
# ---- la cale sous le bouclier
from socle import boite
for c,s_ in (('g',-1),('d',1)):
    v,t=boite(-.30,.30,-.17,.17,-.02,.215,n=.008,s=31,ch=.012,am=.010);bo=np.load(f"/tmp/st/{'g' if c=='g' else 't'}_bouclier.npz")['v'];cx=(bo[:,0].min()+bo[:,0].max())/2;cy=bo[bo[:,2]<bo[:,2].min()+.02][:,1].mean();v=v+[cx,cy,0]
    if c=='d': v[:,0]*=-1;t=t[:,::-1]
    o=objet(v,t,'cale_'+c,P4);o.matrix_world=ST[c][0].matrix_world.copy();ST[c].append(o)
# ---- socles
from socle import socle
for c,s in (('g',-1),('d',1)):
    v,t=socle(c);o=objet(v,t,'socle_'+c,P4);o.location=(s*SX,SY,0);o.scale=(1.13,1.13,1);o.rotation_euler=(0,0,math.radians(8*(-s)));ST[c].append(o)
    for v,t in ():pass
# ---- arbres : ils donnent l'échelle
from arbres import arbre,semer
def feuillage(nom,ecorce=False):
    M=N(nom);im=M.n('ShaderNodeTexImage');im.image=bpy.data.images.load('/home/user/game/troie/donnees/'+('ecorce.webp' if ecorce else 'feuilles.webp'));oi=M.n('ShaderNodeObjectInfo').outputs['Random']
    if ecorce: M.b.inputs['Base Color'].default_value=(.10,.075,.055,1)
    else:
        c=M.mix(1.,im.outputs[0],M.rampe(oi,[(0,(.42,.46,.30)),(1,(.72,.62,.36))]),'MULTIPLY');M.l(c,M.b.inputs['Base Color']);M.l(im.outputs[1],M.b.inputs['Alpha']);
    M.b.inputs['Roughness'].default_value=.9;return M.m
FE,EC=feuillage('feuilles'),feuillage('ecorce',True);ME={}
for n in ('cypres1','cypres2','parasol1','pin1','buisson1','buisson2','olivier1'):
    v,i,uv,f,_=arbre(n,1);o=objet(v,i,'m_'+n,FE,uv=uv);o.data.materials.append(EC);o.data.polygons.foreach_set('material_index',np.where(f,0,1).astype(np.int32));ME[n]=o.data;bpy.data.objects.remove(o)
import mathutils as mu
RAPP=float(os.environ.get('Q','.6'))
for c in '' if LEGER else 'gd':
    v=np.load(f'/tmp/st/paroi_{c}.npz')['v'];NY,NZ=int(1500*RAPP),int(1100*RAPP)
    for noms,nb,e0,nzm in ((('pin1','parasol1','cypres1','cypres2','pin1'),520,.0165,.70),(('buisson1','buisson2','olivier1','buisson1'),1500,.026,.55)):
        P,r=semer(v,NY,NZ,11+ord(c)+nb,nb,nzmin=nzm)
        for p in P:
            n=noms[r.integers(len(noms))];o=bpy.data.objects.new('a',ME[n]);S.collection.objects.link(o);k=e0*(.6+.8*r.random())*(1 if n!='olivier1' else .6);o.matrix_world=mu.Matrix.Translation((float(p[0]),float(p[1]),float(p[2])-.01))@mu.Matrix.Rotation(r.random()*6.28,4,'Z')@mu.Matrix.Scale(k,4);D.append(o)
# ---- lumière
su=bpy.data.lights.new('soleil','SUN');su.energy=5.2;su.color=(1.,.80,.56);su.angle=math.radians(.9);so=bpy.data.objects.new('soleil',su);S.collection.objects.link(so)
import mathutils
dirs=mathutils.Vector((-.62,-.62,.52)).normalized();so.rotation_euler=dirs.to_track_quat('Z','Y').to_euler()
w=bpy.data.worlds.new('w');S.world=w;w.use_nodes=True;nt=w.node_tree;bg=nt.nodes['Background'];tc=nt.nodes.new('ShaderNodeTexCoord');se=nt.nodes.new('ShaderNodeSeparateXYZ');ra=nt.nodes.new('ShaderNodeValToRGB');nt.links.new(tc.outputs['Generated'],se.inputs[0]);nt.links.new(se.outputs[2],ra.inputs[0]);nt.links.new(ra.outputs[0],bg.inputs[0])
e=ra.color_ramp.elements;e[0].position=0.;e[0].color=(.86,.70,.52,1);e[1].position=1.;e[1].color=(.23,.36,.60,1);q=e.new(.18);q.color=(.66,.66,.66,1);bg.inputs[1].default_value=.85
# eau : simple fond sombre qui renvoie un peu de ciel (la vraie est dessinée en direct)
mw=N('eau');mw.b.inputs['Base Color'].default_value=(.02,.035,.035,1);mw.b.inputs['Roughness'].default_value=.12
eau=objet(np.array([[-30,-14,0],[30,-14,0],[30,60,0],[-30,60,0]],float),np.array([[0,1,2,3]]),'eau',mw.m,False)
# ---- l'œil
import json
C=json.load(open('/tmp/st/cam.json'));cd=bpy.data.cameras.new('c');co=bpy.data.objects.new('c',cd);S.collection.objects.link(co);S.camera=co;co.location=C['pos'];co.rotation_euler=(math.radians(90+C['tilt']),0,0);cd.sensor_fit='VERTICAL';cd.angle=math.radians(C['fov']);cd.shift_y=C.get('shift',0);cd.clip_end=200
if cal!='tout':
    for o in S.collection.objects:
        if o.type!='MESH': continue
        vu=(o in D) if cal=='decor' else (o in ST[cal]);o.visible_camera=vu
    S.render.film_transparent=True
r=S.render;r.engine='CYCLES';S.cycles.device='CPU';S.cycles.samples=spp;S.cycles.use_adaptive_sampling=True;S.cycles.adaptive_threshold=.02;S.cycles.use_denoising=True;S.cycles.transparent_max_bounces=6;S.cycles.max_bounces=5;S.cycles.diffuse_bounces=3;S.cycles.glossy_bounces=2;r.threads_mode='AUTO'
r.resolution_x=W;r.resolution_y=Hh;S.view_settings.view_transform='AgX';S.view_settings.look='AgX - Medium High Contrast' if out.endswith('.jpg') else 'None'
if out.endswith('.jpg'): r.image_settings.file_format='JPEG';r.image_settings.quality=92

if out.endswith('.exr'):
    from bpy_extras.object_utils import world_to_camera_view as wv
    bpy.context.view_layer.update();dg=bpy.context.evaluated_depsgraph_get();PM=co.calc_matrix_camera(dg,x=W,y=Hh);VM=co.matrix_world.inverted();json.dump({'P':[list(a) for a in PM],'V':[list(a) for a in VM],'W':W,'H':Hh},open(out.replace('.exr','.json'),'w'))
    S.view_layers[0].use_pass_z=True;r.image_settings.media_type='MULTI_LAYER_IMAGE';r.image_settings.file_format='OPEN_EXR_MULTILAYER';r.image_settings.color_depth='32';r.image_settings.exr_codec='ZIP'
    if cal in 'gd':
        pts=[]
        for o in ST[cal]:
            n=len(o.data.vertices);v=np.empty(n*3);o.data.vertices.foreach_get('co',v);v=v.reshape(-1,3)[::7];M4=np.array(PM@VM@o.matrix_world);h=np.c_[v,np.ones(len(v))]@M4.T;pts.append(h[:,:2]/h[:,3:]*.5+.5)
        pts=np.concatenate(pts);a,b=pts.min(0)-.006,pts.max(0)+.006;r.use_border=True;r.use_crop_to_border=True;r.border_min_x,r.border_min_y=max(0,a[0]),max(0,a[1]);r.border_max_x,r.border_max_y=min(1,b[0]),min(1,b[1])
        q=json.load(open(out.replace('.exr','.json')));q['b']=[r.border_min_x,r.border_min_y,r.border_max_x,r.border_max_y];json.dump(q,open(out.replace('.exr','.json'),'w'))
        if os.environ.get('BORD'): # une partie seulement : x0,y0,x1,y1 dans l'image entière, y vers le haut
            r.border_min_x,r.border_min_y,r.border_max_x,r.border_max_y=map(float,os.environ['BORD'].split(','));q['b']=[r.border_min_x,r.border_min_y,r.border_max_x,r.border_max_y];json.dump(q,open(out.replace('.exr','.json'),'w'))
    e0=su.energy;f0=bg.inputs[1].default_value
    for lum in ('ciel','soleil'):
        su.energy=e0 if lum=='soleil' else 0;bg.inputs[1].default_value=f0 if lum=='ciel' else 0
        r.filepath=out.replace('.exr','_'+lum+'.exr');bpy.ops.render.render(write_still=True)
else:
    r.filepath=out;bpy.ops.render.render(write_still=True)
