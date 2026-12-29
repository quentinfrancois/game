exec(open('/tmp/vi/scene.py').read())
import mathutils as M,os
from coiffe import *;from objets import *;from fondimg import *
R0=lambda k,r0:r0*(1-np.linspace(0,1,k)**2.2*.85)[None]
def monter(R,peau_,iris,age,seed=1,px=720,ech=72,gros=.375,regard=(.78,-.40,3.4),rouge=.35,barbe=0.,oeil_t=.985):
    """le buste nu, ridé, avec ses yeux et ses cils"""
    global S,V,G,T,o,r,YEUX,LISSE,CILS
    S=scene(px,ech);S.render.film_transparent=True;V,VT,G,J=buste(R);f,ft=G['body'];k=[i for i,q in enumerate(f) if V[q][:,1].min()>4.9];u=np.unique(np.concatenate([f[i] for i in k]));inv=-np.ones(len(V),int);inv[u]=np.arange(len(u))
    def poids(ns):
        w=np.zeros(len(V))
        for n in ns:I,D=cible(n);w[I]=np.maximum(w[I],np.linalg.norm(D,axis=1))
        return np.clip(w/np.percentile(w[w>0],80),0,1)
    lev=poids(['mouth-upperlip-volume-incr','mouth-lowerlip-volume-incr']);ore=np.zeros(len(V))
    for c in 'lr':I_,D=cible(f'{c}-ear-scale-incr');ore[I_]=np.maximum(ore[I_],np.linalg.norm(D,axis=1))
    f_=[[inv[a] for a in f[i]] for i in k]
    def LISSE(V2):
        q=maille('brouillon',B(V2[u]),f_);m2=q.modifiers.new('s','SUBSURF');m2.levels=3;dg=bpy.context.evaluated_depsgraph_get();me=bpy.data.meshes.new_from_object(q.evaluated_get(dg));x=np.empty(len(me.vertices)*3,'f4');me.vertices.foreach_get('co',x);bpy.data.objects.remove(q);bpy.data.meshes.remove(me);return x.reshape(-1,3)
    o=maille('buste',B(V[u]),f_,peau_(),None);o.data.uv_layers.new(name='u').data.foreach_set('uv',np.concatenate([VT[ft[i]] for i in k]).astype('f4').ravel())
    md=o.modifiers.new('s','SUBSURF');md.levels=md.render_levels=3;dg=bpy.context.evaluated_depsgraph_get();me=bpy.data.meshes.new_from_object(o.evaluated_get(dg));o.modifiers.clear();o.data=me
    n=len(me.vertices);v=np.empty(n*3,'f4');me.vertices.foreach_get('co',v);no=np.empty(n*3,'f4');me.vertices.foreach_get('normal',no);me.calc_loop_triangles();t=np.empty(len(me.loop_triangles)*3,'i4');me.loop_triangles.foreach_get('vertices',t);I=lambda a:np.stack([a[:,0],a[:,2],-a[:,1]],1).astype(float);v,no,t=I(v.reshape(-1,3)),I(no.reshape(-1,3)),t.reshape(-1,3)
    kk=cKDTree(V[u]);d,i=kk.query(v,k=3);w=1/(d+1e-3);w/=w.sum(1,keepdims=True);W=lambda a:(a[u][i]*w).sum(1)
    T=Tete(v,no,t,W(lev),W(ore),V[G['joint-l-eye'][0]].reshape(-1,3).mean(0),seed);r=T.r
    D,K=rides(v,no,T,age,r);D+=.010*age*(bruit3(v*9,4,3)-.5)*(v[:,1]>T.yc-.1);v=v+no*D[:,None];T.v=v;T.k=cKDTree(v);me.vertices.foreach_set('co',B(v).astype('f4').ravel());me.update()
    a=T.az(v);ro=rouge*(np.exp(-(((v-T.nez)*[1,1,1])**2).sum(1)/.05)*.8+S01(.42,.1,np.hypot(abs(v[:,0])-.42,v[:,1]-T.ye+.42))*(v[:,2]>.6)*.8+.7*S01(0,.04,T.ore)*(abs(v[:,0])>.55));
    for q,x in dict(levre=S01(.25,.75,T.lev)*(v[:,2]>.9),rouge=np.clip(ro,0,1),barbe=barbe*T.machoire()(v)*.75,ride=K).items():
        at=me.attributes.new(q,'FLOAT','POINT');at.data.foreach_set('value',x.astype('f4'))
    me.polygons.foreach_set('use_smooth',np.ones(len(me.polygons),bool));oe=P.oeil(iris,gros)
    YEUX=[]
    for c in 'lr':
        w=np.unique(G[f'helper-{c}-eye'][0]);p=V[w];s=np.linalg.lstsq(np.c_[2*p,np.ones(len(p))],(p**2).sum(1),rcond=None)[0];ce=s[:3];ra=np.sqrt(s[3]+(ce**2).sum())
        bpy.ops.mesh.primitive_uv_sphere_add(segments=96,ring_count=64,radius=1);e=bpy.context.object;m_=e.data;q=np.empty(len(m_.vertices)*3,'f4');m_.vertices.foreach_get('co',q);q=q.reshape(-1,3);h=np.hypot(q[:,0],q[:,1]);q*=(1+.055*np.clip(1-(h/.52)**2,0,1)*(q[:,2]>0))[:,None];m_.vertices.foreach_set('co',q.ravel());e.location=B(ce);e.scale=(ra*oeil_t,)*3;e.data.materials.append(oe);bpy.ops.object.shade_smooth();e.rotation_euler=M.Vector(B(np.array(regard,float))).to_track_quat('Z','Y').to_euler();YEUX.append((e,np.array(regard,float),ce))
    CILS=lambda V2:B(cils(V2,G,np.random.default_rng(seed+500)));globals()['COILS']=meches('cils',CILS(V),R0(8,.0026),P.poil(1.,.1,0.));T.V=V;T.G=G;return T
def rendre(nom,cam=(3.0,-12.,-.4),vise=(.02,0,-.05),f=100,dy=-.42,or_=3000,cle=1150,bleu=900,face=170,miroir=False):
    c=B(np.array([.0,T.ye+dy,.55]));camera((c[0]+cam[0],c[1]+cam[1],c[2]+cam[2]),(c[0]+vise[0],c[1],c[2]+vise[2]),f);fond(c=(.13,.16,.23),f=.55)
    lampe((-5.5,-6.5,c[2]+4.2),c,cle,(1,.92,.82),2.4);lampe((5.5,5.5,c[2]+3.4),c,or_,(1,.70,.38),1.6);lampe((-6.5,5,c[2]+2.5),c,bleu,(.70,.80,1),2.5)
    if not globals().get('AVEUGLE'):
        a=math.atan2(cam[0],-cam[1])+.035
        for i,(e,g_,p_) in enumerate(YEUX):u=np.array([cam[0],0,.55-cam[1]])-np.array(p_)*[1,0,1];a=math.atan2(u[0],u[2])+.012;v=np.array([math.sin(a)*3.5,-.30,math.cos(a)*3.5]);e.rotation_euler=M.Vector(B(v)).to_track_quat('Z','Y').to_euler();YEUX[i]=(e,v,p_)
    if face:lampe((1.5,-11,c[2]-.6),c,face,(1,.90,.80),4.).visible_glossy=False
    S.render.filepath=f'/tmp/vi/r/{nom}.png';S.render.image_settings.color_mode='RGBA';print('monté',round(time.time()-t0,1),flush=True)
    if globals().get('LOUPE'):return gros_plan(nom+'-oeil',.28,.62,.28,.46)
    bpy.ops.render.render(write_still=True);assembler(f'/tmp/vi/r/{nom}.png',f'/tmp/vi/r/{nom}-#.jpg',(S.render.resolution_x,),miroir=miroir);
    if globals().get('VIF'):etats(nom,miroir=miroir)
    print('fini',round(time.time()-t0,1),flush=True)
t0=time.time();os.makedirs('/tmp/vi/r',exist_ok=True)
def proj(p):
    from bpy_extras.object_utils import world_to_camera_view as W_
    c=bpy.context.scene;bpy.context.view_layer.update();q=[W_(c,c.camera,M.Vector(x)) for x in B(np.atleast_2d(np.array(p,float)))];return np.array([[a.x,1-a.y] for a in q])
def etats(nom,n=512,miroir=False,fait=None):
    """la planche vivante : l'image, puis le bandeau des yeux dans chaque état (quatre regards, paupières à demi puis fermées)"""
    import json
    s=S.render;px=s.resolution_x;V0=T.V;E=np.array([y[2] for y in YEUX]);b=proj(np.concatenate([E+[0,.30,.12],E-[0,.26,-.12],E+[.30,0,-.05],E-[.30,0,.05]]));x0,y0=b.min(0);x1,y1=b.max(0);x0,x1=max(x0,.02),min(x1,.98);g=1/64;x0,y0=np.floor(x0/g)*g,np.floor(y0/g)*g;x1,y1=np.ceil(x1/g)*g,np.ceil(y1/g)*g;x1=min(x1,x0+.5)
    s.use_border=True;s.use_crop_to_border=False;s.border_min_x,s.border_max_x,s.border_min_y,s.border_max_y=x0,x1,1-y1,1-y0;s.use_persistent_data=True;R=[];bpy.context.scene.cycles.samples=14
    me=o.data;co=np.empty(len(me.vertices)*3,'f4');me.vertices.foreach_get('co',co);base=LISSE(V0)
    def rend(k):s.filepath=f'/tmp/vi/r/{nom}~{k}.png';bpy.ops.render.render(write_still=True);print('état',k,round(time.time()-t0,1),flush=True)
    def regarde(a,h=0.):
        for e,g_,c in YEUX:c_,s_=np.cos(a),np.sin(a);v=np.array([g_[0]*c_+g_[2]*s_,g_[1]+h,-g_[0]*s_+g_[2]*c_]);e.rotation_euler=M.Vector(B(v)).to_track_quat('Z','Y').to_euler()
    for k,a in enumerate(np.radians((-22,-11,11,22))):regarde(a);rend(k)
    regarde(0.)
    for k,q in((4,.52),(5,1.)):
        V2=V0.copy()
        for c in('left','right'):I,D=cible(f'caucasian/eye-{c}-closure');V2[I]+=D*q*sys.modules['tete'].ECH
        d=LISSE(V2)-base;me.vertices.foreach_set('co',(co.reshape(-1,3)+d).ravel());me.update();COILS.data.attributes['position'].data.foreach_set('vector',CILS(V2).astype('f4').ravel());COILS.data.update_tag();rend(k)
    X=[x0,y0,x1,y1];ch=int(round((y1-y0)*n));cw=int(round((x1-x0)*n));H_=n+4+3*(ch+4);A=Image.new('RGB',(n,H_));fd=decor(px,2)
    main=Image.open(f'/tmp/vi/r/{nom}-{px}.jpg');A.paste(main.resize((n,n),Image.LANCZOS),(0,0))
    for k in range(6):
        assembler(f'/tmp/vi/r/{nom}~{k}.png',f'/tmp/vi/r/{nom}~{k}-#.jpg',(px,),miroir=miroir,plein=f'/tmp/vi/r/{nom}.png');a=Image.open(f'/tmp/vi/r/{nom}~{k}-{px}.jpg').resize((n,n),Image.LANCZOS);x=(1-x1 if miroir else x0);k2=(3-k if miroir and k<4 else k);c=a.crop((int(round(x*n)),int(round(y0*n)),int(round(x*n))+cw,int(round(y0*n))+ch));A.paste(c,((k2%2)*(n//2),n+4+(k2//2)*(ch+4)))
    z=np.asarray(A).copy();z[n:][z[n:].sum(2)==0]=np.asarray(c).reshape(-1,3).mean(0).astype('u1');A=Image.fromarray(z);A.save(f'/tmp/vi/r/{nom}-vif.png');q=proj([[0,T.yc,1.35],[0,T.ye+.72,1.45],T.nez,[T.xe,T.ye+.2,1.45],[-T.xe,T.ye+.2,1.45]]);X[0]=1-x1 if miroir else x0;X[2]=X[0]+x1-x0
    if miroir:q[:,0]=1-q[:,0];q[[3,4]]=q[[4,3]]
    u=q[1]-q[0];l=np.linalg.norm(u);J=dict(c=((q[0]+q[1])/2).round(4).tolist(),up=(u/l).round(4).tolist(),H=round(float(l),4),W=round(float(l*.86),4),nez=q[2].round(4).tolist(),br=np.r_[q[4],q[3]].round(4).tolist(),y=[round(float(z),4) for z in X],yeux=(lambda e:sorted([[round(float(1-u if miroir else u),4),round(float(v),4)] for u,v in e]))(proj([y[2]+[0,0,.2] for y in YEUX])),p=round(n/H_,5),h=round((ch+4)/H_,5));json.dump(J,open(f'/tmp/vi/r/{nom}.json','w'));print('vif',J,flush=True)
def gros_plan(nom,x0,x1,y0,y1,pct=250,ech=48):
    s=bpy.context.scene.render;s.use_border=True;s.use_crop_to_border=True;s.border_min_x,s.border_max_x,s.border_min_y,s.border_max_y=x0,x1,1-y1,1-y0;s.resolution_percentage=pct;bpy.context.scene.cycles.samples=ech;s.film_transparent=False;s.filepath=f'/tmp/vi/r/{nom}.png';bpy.ops.render.render(write_still=True);print('fini',round(time.time()-t0,1),flush=True)
