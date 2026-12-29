from scipy.spatial import cKDTree
b=np.load('corpsM.npz');t=np.load('tau_t.npz');P=pickle.load(open('piecesM.pkl','rb'));HAUT={};BAS={};ECHELLE={'tete':1.70,'corne_g':1.,'corne_d':1.,'manche':.72,'lame':.95,'disque':1.4,'corde':.85,'pagne':.72,'anneau':1.2,'poignet':1.25,'sabot':.95,'corps':.94};EXTR={'corps':.012,'tete':.018,'pagne':.016,'manche':.010,'lame':.012,'disque':.02,'sabot_g':.018,'sabot_d':.018,'corne_g':.010,'corne_d':.010}
from cornes import corne
HAUT['corps']=maille('hc',b['v'],b['f'],c=b['c'],m=b['m']);HAUT['tete']=maille('ht',t['v'],t['f'],c=t['c'],m=t['m'])
q=np.load('bas0.npz');v=q['v'];f=q['f'];w=np.c_[q['w'],np.zeros(len(v))];y=v[:,1];ax=abs(v[:,0]);AR=cKDTree(v);W0=w
z=np.load('tau_sdf.npz');from scipy.interpolate import RegularGridInterpolator as RG
D=RG([z['lo'][i]+float(z['P'])*np.arange(k) for i,k in enumerate(z['D'].shape)],z['D'],bounds_error=False,fill_value=1)(np.c_[ax,v[:,1:]])
g=(w[:,5]<.62)&(D>-.020)&(y>.125);cache=(y>.90)&(y<1.035)&(ax<.33);gf_=g[f].any(1)&(w[f][:,:,5]<.62).all(1)&~cache[f].all(1)
v=v.copy();sr=np.clip((y-.735)/.09,0,1)*(ax<.33)*(y<1.);cx=np.sign(v[:,0])*.0906;v[:,0]+=(cx-v[:,0])*.30*sr;v[:,2]+=(-.036-v[:,2])*.30*sr
# les endroits velus gonflent un peu : le corps léger suit la toison
hv=np.c_[b['v'][:,0],b['v'][:,2],-b['v'][:,1]];
fb=f[gf_];ub=q['vt'][q['ft'][gf_]].reshape(-1,2);u=np.unique(fb);r=np.full(len(v),-1);r[u]=np.arange(len(u));vb=v[u]
from poil import normales
nb_=normales(v,np.r_[f[:,[0,1,2]],f[:,[0,2,3]]]);nb_*=np.sign((nb_*(v-[0,1.2,0])).sum(1).mean());hm=b['m'];d_,i_=cKDTree(hv).query(vb,k=12);vel=((hm[i_]-.52)/.28).mean(1);vb=vb+nb_[u]*(vel*.006)[:,None]
BAS['corps']=maille('bc',Rb(vb),r[fb],uv=ub,w=w[u])
def simplifier(src,n):
    o=src.copy();o.data=src.data.copy();S.collection.objects.link(o)
    while len(o.data.color_attributes):o.data.color_attributes.remove(o.data.color_attributes[0])
    m=o.modifiers.new('d','DECIMATE');m.ratio=n/len(o.data.polygons);me=bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get()));bpy.data.objects.remove(o);p=np.empty(len(me.vertices)*3,'f4');me.vertices.foreach_get('co',p);me.calc_loop_triangles();i=np.empty(len(me.loop_triangles)*3,'i4');me.loop_triangles.foreach_get('vertices',i);return p.reshape(-1,3),i.reshape(-1,3)
co=lambda a,b,x:np.clip((x-a)/(b-a),0,1)**2*(3-2*np.clip((x-a)/(b-a),0,1))
# la tête : on enlève ce qui dort au fond du corps, puis on simplifie
import scipy.ndimage
p,i=simplifier(HAUT['tete'],9200);G=np.c_[p[:,0],p[:,2],-p[:,1]];nc=normales(v,np.r_[f[:,[0,1,2]],f[:,[0,2,3]]]);nc*=np.sign((nc*(v-[0,1.2,0])).sum(1).mean());d,j=AR.query(G,k=4);ok=W0[j][:,:,5].mean(1)<.5;ded=(((G-v[j[:,0]])*nc[j[:,0]]).sum(1)<-.030)&ok&(G[:,1]<1.50);k=~ded[i].all(1);i=i[k];u=np.unique(i);r=np.full(len(p),-1);r[u]=np.arange(len(u));p=p[u];i=r[i];G=G[u]
AN,O_=float(z['AN']),z['O_'];s_=(G-O_)@np.array([0,-np.sin(AN),np.cos(AN)]);h_=(G-O_)@np.array([0,np.cos(AN),np.sin(AN)]);a=np.maximum(co(1.44,1.66,G[:,1]),co(-.02,.07,s_)*co(-.24,-.17,h_));d,j=AR.query(G,k=8);wb=(W0[j]/(d[:,:,None]+.01)).sum(1);wb[:,5]*=.0;wb[:,4]+=1e-3;wb/=wb.sum(1,keepdims=True);W=wb*(1-a)[:,None];W[:,5]+=a;BAS['tete']=maille('bt',p,i,w=W)
# les cornes
for c,s in(('g',1),('d',-1)):
    X,H,K,ce,T=corne(s);n_=X-ce;n_/=np.linalg.norm(n_,axis=2,keepdims=True)+1e-9;U,V=T.shape
    def gr(nu,nv,fe):a_=np.arange(nu-(0 if fe else 1))[:,None]*nv+np.arange(nv-1)[None];e=((np.arange(nu-(0 if fe else 1))[:,None]+1)%nu)*nv+np.arange(nv-1)[None];return np.concatenate([np.stack([a_,e,e+1],-1).reshape(-1,3),np.stack([a_,e+1,a_+1],-1).reshape(-1,3)])
    F_h=gr(U,V,True);F_h=F_h if s>0 else F_h[:,::-1];Y_=X+n_*H[...,None];HAUT['corne_'+c]=maille('hk'+c,Rb(Y_.reshape(-1,3)),F_h,c=np.clip(K,.002,1).reshape(-1,3),m=np.full(U*V,.62))
    nu,nv=14,24;iu=(np.arange(nu+1)*U/nu).round().astype(int)%U;iv=np.linspace(0,V-1,nv).round().astype(int);Zb=(X+n_*scipy.ndimage.gaussian_filter(H,(20,30))[...,None])[iu][:,iv];fl=gr(nu+1,nv,False);fl=fl if s>0 else fl[:,::-1];uu,vv=np.meshgrid(np.arange(nu+1)/nu,np.linspace(0,1,nv),indexing='ij');w_=np.zeros(((nu+1)*nv,23));w_[:,5]=1
    BAS['corne_'+c]=maille('bk'+c,Rb(Zb.reshape(-1,3)),fl,uv=np.stack([uu,vv],-1).reshape(-1,2)[fl].reshape(-1,2),w=w_)
# les sabots
x=np.load('sabot.npz')
for c,s in(('g',1),('d',-1)):
    k=np.array([s,1,1]);F_s=x['f'] if s>0 else x['f'][:,::-1];HAUT['sabot_'+c]=maille('hs'+c,Rb(x['v']*k),F_s,c=x['c'],m=x['m']);p,i=simplifier(HAUT['sabot_'+c],1500);G=np.c_[p[:,0],p[:,2],-p[:,1]];w_=np.zeros((len(p),23));mo=co(.16,.30,G[:,1]);av=.55*co(.02,.10,G[:,2])*co(.10,.05,G[:,1]);C_,F_o,B_=(15,16,17) if s>0 else (19,20,21);w_[:,C_]=mo;w_[:,F_o]=(1-mo)*(1-av);w_[:,B_]=(1-mo)*av;BAS['sabot_'+c]=maille('bs'+c,p,i,w=w_)
for n,x in P.items():
    HAUT[n]=maille('h'+n,Rb(x['v']),x['f'],c=x['c'],m=x['m']);BAS[n]=maille('b'+n,Rb(x['lv']),x['lf'],uv=(x['luv']*[1,1])[x['lf']].reshape(-1,2),w=x['lw'])
FINESSES=[1.,{'':.42,'tete':.42},{'':.16,'tete':.15,'disque':.3,'pagne':.25,'lame':.3,'anneau':0},{'':.055,'tete':.06,'disque':0,'pagne':.14,'corde':.1,'poignet':.15,'lame':.14,'manche':.16,'anneau':0,'sabot':.09,'corne':.10}]
ECART={'manche','lame','lame0','lame1'}
