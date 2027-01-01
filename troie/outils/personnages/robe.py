# 2. La robe : deux pans de toile froncés aux épaules, serrés sous la poitrine, qui tombent vraiment (simulation)
import bpy,sys,numpy as np,time
sys.path.insert(0,'/tmp/pj')
A=dict(a.split('=') for a in sys.argv[1:]);nom=A.get('nom','robe');FIN=int(A.get('fin',110));L=float(A.get('larg',1.10));PAS=float(A.get('pas',.012));CEIN=float(A.get('cein',1.185));BAS=float(A.get('bas',.035));EP=float(A.get('ep',.094));QUAL=int(A.get('q',8))
bpy.ops.wm.read_factory_settings(use_empty=True);S=bpy.context.scene
d=np.load('f.npz');v=d['v'];f=d['f']
def mettre(n,v,f):
    me=bpy.data.meshes.new(n);me.from_pydata(np.c_[v[:,0],-v[:,2],v[:,1]].tolist(),[],f.tolist() if hasattr(f,'tolist') else f);o=bpy.data.objects.new(n,me);S.collection.objects.link(o);me.polygons.foreach_set('use_smooth',[True]*len(me.polygons));return o
# entre les jambes, un volume discret : l'étoffe ne dessine pas un pantalon
def jambes(n=28,m=24):
    V=[];F=[];j=v[(v[:,1]<.95)&(v[:,1]>.05)]
    for a in range(m):
        y=.10+a/(m-1)*.74;q=j[abs(j[:,1]-y)<.03];zf,za=q[:,2].max()-.030,q[:,2].min()+.030;rx=.085
        for k in range(n):t=2*np.pi*k/n;V.append([np.sin(t)*rx,y,(zf+za)/2+np.cos(t)*(zf-za)/2])
    for a in range(m-1):
        for k in range(n):q=(k+1)%n;F.append([a*n+k,a*n+q,(a+1)*n+q,(a+1)*n+k])
    return np.array(V),F
jv,jf=jambes();jo=mettre('jambes',jv,jf);jo.modifiers.new('c','COLLISION');jo.collision.thickness_outer=.004
corps=mettre('corps',v,f);
# les bras s'abaissent une fois la robe en place : sans cela l'étoffe garde une carrure
w=d['w'];cles=[0,22,44,66];dejab=[corps.shape_key_add(name='t')]
def baisse(a):
    X=v.copy()
    for s_,ids in((1,[7,8,9]),(-1,[11,12,13])):
        c=np.array([s_*.1516,1.4181,-.0543]);t=np.radians(-a*s_);R=np.array([[np.cos(t),-np.sin(t),0],[np.sin(t),np.cos(t),0],[0,0,1]]);k=w[:,ids].sum(1)[:,None];X=X*(1-k)+k*((v-c)@R.T+c)
    return X
for n_,a in enumerate(cles[1:]):
    k=corps.shape_key_add(name=f'b{a}');q=baisse(a);k.data.foreach_set('co',np.c_[q[:,0],-q[:,2],q[:,1]].astype('f4').ravel());f0=44+n_*9;k.value=0;k.keyframe_insert('value',frame=f0);k.value=1;k.keyframe_insert('value',frame=f0+9)
    if n_<2:k.keyframe_insert('value',frame=f0+9);k.value=0;k.keyframe_insert('value',frame=f0+18)
m=corps.modifiers.new('c','COLLISION');corps.collision.thickness_outer=.006;corps.collision.cloth_friction=6.;corps.collision.damping=.6
# contour du buste à une hauteur donnée : rayon par angle, sans les bras
B=v[np.unique(f)]
def contour(y,n=72,marge=.0):
    q=B[(abs(B[:,1]-y)<.022)&(abs(B[:,0])<.20)];an=np.arctan2(q[:,0],q[:,2]+.02);r=np.hypot(q[:,0],q[:,2]+.02);R=np.zeros(n)
    for k in range(n):
        t=(k+.5)/n*2*np.pi-np.pi;e=abs((an-t+np.pi)%(2*np.pi)-np.pi);R[k]=r[e<.14].max() if (e<.14).any() else 0
    R=(np.roll(R,1)+2*R+np.roll(R,-1))/4;return lambda t:np.interp((t+np.pi)/(2*np.pi)*n-.5,np.arange(-1,n+1),np.r_[R[-1],R,R[0]])+marge
HAUT=1.475;AIS=1.325;nu=int(L/PAS);nv=int((HAUT-BAS)/PAS);nr=int((HAUT-AIS)/PAS)
# grille : pan avant (k=0) et pan arrière (k=1) ; sous l'aisselle ils sont cousus bord à bord
idx={};P=[];UV=[];INFO=[]
def som(k,i,j):
    if j>=nr and i==nu:k2,i2=1-k,0
    else:k2,i2=k,i
    c=(k2,i2,j)
    if c not in idx:
        idx[c]=len(P);s=i2/nu;y=HAUT-(HAUT-BAS)*j/nv
        # position de départ : un tube ovale plissé, assez large pour passer autour du corps
        t=(s-.5)*np.pi*.98;a,b=.345,.225
        if y>AIS-.02:b_=b;a_=a
        pl=.030*np.sin(s*nu*PAS/.105*2*np.pi);x=np.sin(t)*(a+pl);z=np.cos(t)*(b+pl)
        if y>AIS:z=max(z,.115+pl*.5)
        ev=1+float(A.get('evase',0))*np.clip((CEIN-y)/(CEIN-BAS),0,1)**.8;x*=ev;z*=ev
        if k2==1:x,z=-x,-z
        P.append((x,y,z-.02));UV.append((s,(y-BAS)/(HAUT-BAS)));INFO.append((k2,s,y,i2,j))
    return idx[c]
F=[];FU=[]
for k in (0,1):
    for j in range(nv):
        for i in range(nu):
            q=[som(k,i,j),som(k,i,j+1),som(k,i+1,j+1),som(k,i+1,j)];F.append(q);y=[1-j/nv,1-(j+1)/nv];FU.append([((i+k*nu)/(2*nu),y[0]),((i+k*nu)/(2*nu),y[1]),((i+1+k*nu)/(2*nu),y[1]),((i+1+k*nu)/(2*nu),y[0])])
P=np.array(P);I=np.array(INFO);print('toile',len(P),len(F),flush=True)
o=mettre('robe',P,F);uv=o.data.uv_layers.new(name='uv');uv.data.foreach_set('uv',np.array(FU,'f4').ravel())
# épingles : épaules froncées et ceinture
C=contour(CEIN,marge=.010);cible=P.copy();pin=np.zeros(len(P))
SUR=float(A.get('sur',.05));cy=I[:,2];jc=round((HAUT-CEIN+SUR)/((HAUT-BAS)/nv));RJ=max(1,round(.012/PAS));ce=abs(I[:,4]-jc)<RJ;hc=CEIN-(I[:,4]-jc)*(HAUT-BAS)/nv
t=(I[:,1]-.5)*np.pi+np.where(I[:,0]==1,np.pi,0);r=C((t+np.pi)%(2*np.pi)-np.pi)
cible[ce]=np.c_[np.sin(t)*r,hc,np.cos(t)*r-.02][ce];pin[ce]=1
d0=float(A.get('col',.155));d1=float(A.get('fronce',.30))+d0 # encolure puis fronces, en mètres depuis le milieu
ep=(I[:,4]<=1)
m_=(I[:,1]-.5)*L;am=abs(m_);fr=ep&(am>d0)&(am<d1);u=(am-d0)/(d1-d0);sg=np.sign(m_)*np.where(I[:,0]==1,-1,1)
xs=EP-.034+u*.062;
# hauteur de l'épaule sous chaque point
def dessus(x,z):
    q=B[(abs(B[:,0]-x)<.018)&(abs(B[:,2]-z)<.022)&(B[:,1]<1.47)];return q[:,1].max() if len(q) else 1.44
ze=-.045;H={round(x,3):dessus(x,ze) for x in np.unique(np.round(xs[fr],3))}
for i in np.where(fr)[0]:
    av=1 if I[i,0]==0 else -1;h=H[round(xs[i],3)];cible[i]=(sg[i]*xs[i],h+.010-(I[i,4])*.010,ze+av*(.006+.010*I[i,4])+.004*np.sin(u[i]*40));pin[i]=1
# l'encolure : une courbe posée sur la peau, d'une épaule à l'autre ; plus de coins qui se retournent
DEC=[float(x) for x in A.get('dec','.062,.022').split(',')];x0=EP-.034;h0=dessus(x0,ze)+.008;Bc=v[(v[:,1]>1.25)&(v[:,1]<1.54)&(abs(v[:,0])<.16)]
def surf(x,y,av):
    q=Bc[(abs(Bc[:,0]-x)<.016)&(abs(Bc[:,1]-y)<.016)];q=q if len(q) else Bc[np.argsort((Bc[:,0]-x)**2+(Bc[:,1]-y)**2)[:6]];return q[:,2].max() if av>0 else q[:,2].min()
for k in(0,1):
    av=1 if k==0 else -1
    for i in np.where(ep&(am<=d0)&(I[:,0]==k))[0]:
        s_=m_[i]/d0*(-1 if k==1 else 1);x=s_*x0;y=h0-DEC[k]*(1-abs(s_)**2.2)-I[i,4]*.010;zs=surf(x,y,av)+av*(.009+.005*np.cos(m_[i]/d0*np.pi*5));b=abs(s_)**3;cible[i]=(x,y,zs*(1-b)+(ze+av*.008)*b);pin[i]=1
print('ceinture',ce.sum(),'rayon',r[ce].min(),r[ce].max(),'epaules',H,flush=True)
g=o.vertex_groups.new(name='pin');[g.add([int(i)],1.,'REPLACE') for i in np.where(pin>0)[0]]
o.shape_key_add(name='b');k=o.shape_key_add(name='c');q=np.c_[cible[:,0],-cible[:,2],cible[:,1]].astype('f4');k.data.foreach_set('co',q.ravel());k.value=0;k.keyframe_insert('value',frame=1);k.value=1;k.keyframe_insert('value',frame=32)
c=o.modifiers.new('t','CLOTH');s=c.settings;s.quality=QUAL;s.mass=.16;s.air_damping=1.2;s.tension_stiffness=12;s.compression_stiffness=12;s.shear_stiffness=3;s.bending_stiffness=float(A.get('pli',.03));s.tension_damping=6;s.compression_damping=6;s.shear_damping=3;s.bending_damping=.3;s.vertex_group_mass='pin';s.pin_stiffness=1.
K=c.collision_settings;K.collision_quality=3;K.distance_min=.004;K.use_self_collision=True;K.self_distance_min=.0035;K.self_friction=3

V=[float(x) for x in A.get('vent','0,0,0').split(',')]
if any(V):
    from mathutils import Vector
    d_=Vector((V[0],-V[2],V[1]));bpy.ops.object.effector_add(type='WIND');w=bpy.context.object;w.rotation_mode='QUATERNION';w.rotation_quaternion=d_.to_track_quat('Z','Y');w.location=-d_.normalized()*3;w.field.noise=1.;w.field.flow=.3
    # le vent se lève une fois l'étoffe en place
    for a,b in((1,0),(38,0),(60,d_.length),(FIN,d_.length)):w.field.strength=b;w.field.keyframe_insert('strength',frame=a)

pe=[float(x) for x in A.get('pente','0,0').split(',')]
if any(pe):
    for a,k_ in((1,0),(68,0),(88,1),(FIN,1)):S.gravity=(pe[0]*k_,-pe[1]*k_,-9.81);S.keyframe_insert('gravity',frame=a)
S.frame_start=1;S.frame_end=FIN;c.point_cache.frame_end=FIN;t0=time.time()
for fr_ in range(1,FIN+1):
    S.frame_set(fr_)
    if fr_%20==0:print(fr_,round(time.time()-t0,1),flush=True)
dg=bpy.context.evaluated_depsgraph_get();e=o.evaluated_get(dg).to_mesh();X=np.zeros(len(e.vertices)*3);e.vertices.foreach_get('co',X);X=X.reshape(-1,3);X=np.c_[X[:,0],X[:,2],-X[:,1]];np.savez(nom+'.npz',v=X,f=np.array(F),uv=np.array(FU,'f4'),info=I,pin=pin);print('étendue',X.min(0).round(2),X.max(0).round(2))
