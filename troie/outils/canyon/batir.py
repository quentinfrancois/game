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
q,I,p,d,G,Wr,Wl=statue('hoplite',lance=(-.44,1.43,.33),ecu=(.44,1.02,.20))
# souder selon le repos
cle=np.round(p*2500).astype(int);cle=np.concatenate([cle,(d[:,None]==ID['pelvis'])*0],1);_,pr,inv=np.unique(cle,axis=0,return_index=True,return_inverse=True);inv=inv.ravel();I=inv[I];I=I[(I[:,0]!=I[:,1])&(I[:,1]!=I[:,2])&(I[:,0]!=I[:,2])];_,u=np.unique(np.sort(I,1),axis=0,return_index=True);I=I[u];p,q,d=p[pr],q[pr],d[pr]
us=np.unique(I);re=np.full(len(p),-1);re[us]=np.arange(len(us));I=re[I];p,q,d=p[us],q[us],d[us]
# plus massif : bras, jambes et cou de colosse
oR=objet(ZH(p),I);oP=objet(ZH(q),I)
for o in (oR,oP):
    m=o.modifiers.new('s','SUBSURF');m.levels=m.render_levels=3
r,F,_=sortir(oR);v,F,n=sortir(oP);print('corps',len(v),len(F),flush=True)
bpy.data.objects.remove(oR);bpy.data.objects.remove(oP)
x,y,z=r[:,0],r[:,2],-r[:,1]   # repos : y haut, z devant
av=np.clip((z-.0)/.03,0,1);g=lambda a,b,ra,rb,e=2:np.exp(-(np.abs((np.abs(x)-a)/ra)**e+np.abs((y-b)/rb)**e))
tr=((np.abs(x)<.175)&(y>1.07)&(y<1.50)).astype(float)
f=.017*g(.066,1.385,.060,.050,3)*av+.004*g(.0,1.30,.020,.07)*av
for b,k in ((1.283,1.),(1.218,.9),(1.157,.75)): f+=.0085*k*g(.033,b,.027,.026,3)*av
f+=.006*g(.105,1.235,.030,.085)*av-.0045*np.exp(-(x/.006)**2)*(y>1.10)*(y<1.42)*av-.004*np.exp(-(((np.abs(x)-.07)*.55+y-1.335)/.007)**2)*(np.abs(x)<.13)*av
f-=.010*np.exp(-((x/.007)**2+((y-1.125)/.007)**2))*av
f+=.007*np.exp(-((y-1.088-.25*np.clip(.09-np.abs(x),0,.09)*0)/.010)**2)*tr      # bord de la cuirasse
f*=tr
jup_=lambda x,y,z:((y<1.045)&(y>.56)&(np.hypot(x,(z+.03))>.135)).astype(float)
# ptéryges : lanières de la jupe
ju=((y<1.03)&(y>.50)&(np.hypot(x,z+.02)>.10)&((np.abs(x)>.0))).astype(float);jambe=np.isin(0,[1])
th=np.arctan2(x,z+.02);lz=np.abs(((th/(2*np.pi)*30)%1)-.5)*2
ax=np.abs(x);bra=np.clip((ax-.17)/.06,0,1)*(1-np.clip((ax-.60)/.08,0,1))*(y>1.36);jam=(1-np.clip((y-.90)/.10,0,1))*np.clip((y-.10)/.08,0,1)*(np.hypot(ax-.091,z+.036)<.12);cou=(ax<.09)*np.clip((y-1.50)/.04,0,1)
f=f+.014*bra+.015*jam+.012*cou+.010*tr*np.clip(ax/.16,0,1)+.006*jup_(x,y,z)
v2=v+n*(f)[:,None]
# jupe : reconnue par son rayon au repos
jup=(y<1.045)&(y>.56)&(np.hypot(x,(z+.03))>.135+.0*(1-y));sk=np.clip((1.02-y)/.05,0,1)*jup
v2+=n*(sk*(.010*np.clip((lz-.10)/.25,0,1)-.006))[:,None]
np.savez(f'/tmp/st/{qui}_corps.npz',v=v2,t=F)
corps=objet(v2,F,'corps')
# tête
(hv,ht,uv),(cv,ct)=tete(qui=='t')
Rh,th_=G['Head'];C=np.array([[1,0,0],[0,0,1],[0,-1,0]],float)  # z haut -> y haut
yaw=math.radians(9);pi_=math.radians(9);Ry=np.array([[math.cos(yaw),-math.sin(yaw),0],[math.sin(yaw),math.cos(yaw),0],[0,0,1]]);Rx=np.array([[1,0,0],[0,math.cos(pi_),-math.sin(pi_)],[0,math.sin(pi_),math.cos(pi_)]])
base=ZH((Rh@np.array([0,1.700,.035])+th_)[None])[0];piv=np.array([0,.02,-.10])
for nm,w,t in (('tete',hv,ht),('casque',cv,ct)):
    w=((w-piv)@Rx.T@Ry.T)+piv+base;np.savez(f'/tmp/st/{qui}_{nm}.npz',v=w,t=t,**({'uv':uv} if nm=='tete' else {}));objet(w,t,nm)
print('tete',base,flush=True)
# bouclier : jupe de révolution avec l'emblème en relief
em=Image.open('/home/user/game/troie/donnees/'+('soleil.png' if qui=='g' else 'embleme.png')).convert('RGBA').split()[3]
from PIL import ImageFilter
em=np.asarray(em.resize((900,900),Image.BICUBIC).filter(ImageFilter.GaussianBlur(4)),float)/255
R=.435;NR,NT=300,900;rr=np.linspace(0,1,NR+1)[1:];tt=np.arange(NT)/NT*2*np.pi;RR,TT=np.meshgrid(rr,tt,indexing='ij')
def prof(s): return np.where(s<.875,.125*(1-(s/.875)**2.3)+.012,np.where(s<.985,.018,.018*np.clip((1-s)/.015,0,1)))
X=RR*np.cos(TT);Z=RR*np.sin(TT);es=.70 if qui=='g' else .74;ux=(X/es*.5+.5);uz=(.5-Z/es*.5);ins=(ux>0)&(ux<1)&(uz>0)&(uz<1);rel=np.where(ins,em[np.clip((uz*899).astype(int),0,899),np.clip((ux*899).astype(int),0,899)],0)
D=prof(RR)+.013*rel+.006*np.exp(-((RR-.80)/.010)**2)+.004*np.exp(-((RR-.905)/.006)**2)+.004*np.exp(-((RR-.955)/.006)**2)
vf=np.stack([X*R,-D,Z*R],-1).reshape(-1,3);vd=np.stack([X*R,.022-D*.6*(RR<.9),Z*R],-1).reshape(-1,3)
fa=[];i=np.arange(NR-1)[:,None]*NT;k=np.arange(NT)[None];a=(i+k);b=(i+(k+1)%NT);fa=np.stack([a,b,b+NT,a+NT],-1).reshape(-1,4)
fb=fa[:,::-1]+len(vf);co=np.stack([(NR-1)*NT+k[0],(NR-1)*NT+(k[0]+1)%NT,len(vf)+(NR-1)*NT+(k[0]+1)%NT,len(vf)+(NR-1)*NT+k[0]],-1);sv=np.concatenate([vf,vd]);sf=np.concatenate([fa,fb,co])
al=math.radians(7);ya=math.radians(10);Ra=np.array([[1,0,0],[0,math.cos(al),math.sin(al)],[0,-math.sin(al),math.cos(al)]]);Rb=np.array([[math.cos(ya),-math.sin(ya),0],[math.sin(ya),math.cos(ya),0],[0,0,1]])
hw=ZH(Wl[None])[0];sv=sv@Ra.T@Rb.T;top=sv[np.argmax(sv[:,2])];sv+=[hw[0]+.035,hw[1]-.12,.205]-np.array([0,0,sv[:,2].min()]);print('bouclier haut',sv[:,2].max(),'main',hw,flush=True)
np.savez(f'/tmp/st/{qui}_bouclier.npz',v=sv,t=sf);objet(sv,sf,'bouclier')
# lance
hw=ZH(Wr[None])[0];cx,cy=hw[0]-.0168,hw[1]-.0997  # 15 mm vers l'œil, sur son rayon : la paume a la place de se fermer et la hampe ne bouge pas à l'image
def rev(P,n=40):
    P=np.array(P,float);t=np.arange(n)/n*2*np.pi;v=np.stack([P[:,None,0]*np.cos(t),P[:,None,0]*np.sin(t),np.repeat(P[:,None,1],n,1)],-1).reshape(-1,3);i=np.arange(len(P)-1)[:,None]*n;k=np.arange(n)[None];return v,np.stack([i+k,i+(k+1)%n,i+(k+1)%n+n,i+k+n],-1).reshape(-1,4)
zs=np.linspace(0,1,120);lv,lf=rev([(1e-4,0),(.022,.004),(.026,.10),(.024,.16),(.020,.17)]+[(.020,.17+2.02*s) for s in zs]+[(.026,2.20),(.026,2.24),(.020,2.25),(.016,2.29),(.001,2.30)])
bz=np.linspace(0,1,80);bv,bf=rev([(max(1e-4,.052*np.sin(np.pi*min(1,s**.62))**.9*(1-s*.12)),2.27+.46*s) for s in bz]);bv[:,1]*=.26
lv=np.concatenate([lv,bv])+[cx,cy,0];lf=np.concatenate([lf,bf+len(lv)-len(bv)]);np.savez(f'/tmp/st/{qui}_lance.npz',v=lv,t=lf);objet(lv,lf,'lance')

# ---- des mains d'homme, soudées aux poignets (mains.py, prises.py)
from prises import droite,gauche,chair,greffer
E_=lambda c:ZH((G['lowerarm_'+c][0]@J['lowerarm_'+c]+G['lowerarm_'+c][1])[None])[0]
Wr_,Wl_=ZH(Wr[None])[0],ZH(Wl[None])[0];LEVE=np.array([0,0,.025]);v3=v2+LEVE*(np.clip((x-.443)/.24,0,1)**1.5)[:,None]   # le poignet gauche passe au-dessus du bord
dmi=chair(*droite(Wr_,E_('r'),cx,cy));gmi=chair(*gauche(Wl_+LEVE,E_('l'),(sv,np.concatenate([sf[:,[0,1,2]],sf[:,[0,2,3]]])),(.12,-.97,.02)))
F1,Xr,Tr=greffer(v3,F,-x,'r',dmi);F2,Xl,Tl=greffer(v3,F1,x,'l',gmi)
us=np.unique(F2);re=np.full(len(v3),-1);re[us]=np.arange(len(us));va=v3[us];V_=np.concatenate([va,Xr,Xl]);T_=np.concatenate([re[F2],Tr+len(va),Tl+len(va)+len(Xr)]);np.savez(f'/tmp/st/{qui}_corps.npz',v=V_,t=T_);print('corps avec mains',len(V_),len(T_))
for c,M_ in (('r',dmi),('l',gmi)): np.savez(f'/tmp/st/main_{c}.npz',v=M_['v'])
