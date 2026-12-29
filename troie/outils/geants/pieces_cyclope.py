b=np.load('b2.npz');t=np.load('t2.npz');P=pickle.load(open('pieces.pkl','rb'));HAUT={};BAS={};ECHELLE={'tete':1.75,'massue':.80,'chicot':.6,'disque':1.5,'corde':.95,'pagne':.85};EXTR={'corps':.010,'tete':.012,'pagne':.016,'massue':.018,'disque':.02}
HAUT['corps']=maille('hc',b['v'],b['f'],c=b['c'],m=np.full(len(b['v']),.52))
mt=np.clip(.52+.36*t['poil'],0,.9);mt=mt*(1-t['oeil'])+.16*t['oeil'];ut=np.unique(t['f']);re=np.full(len(t['v']),-1);re[ut]=np.arange(len(ut));HAUT['tete']=maille('ht',t['v'][ut],re[t['f']],c=t['c'][ut],m=mt[ut])
q=np.load('bas0.npz');v=q['v'];f=q['f'];w=np.c_[q['w'],np.zeros(len(v))];g=(w[:,5]<.62);y=v[:,1];ax=abs(v[:,0]);cache=(y>.90)&(y<1.035)&(ax<.33)
gf_=g[f].all(1)&~cache[f].all(1);v=v.copy();sr=np.clip((y-.735)/.09,0,1)*(ax<.33)*(y<1.);cx=np.sign(v[:,0])*.0906;v[:,0]+=(cx-v[:,0])*.30*sr;v[:,2]+=(-.036-v[:,2])*.30*sr
fb=f[gf_];ub=q['vt'][q['ft'][gf_]].reshape(-1,2);u=np.unique(fb);r=np.full(len(v),-1);r[u]=np.arange(len(u));BAS['corps']=maille('bc',Rb(v[u]),r[fb],uv=ub,w=w[u])
# la tête légère : la fine, simplifiée
def simplifier(src,n):
    o=src.copy();o.data=src.data.copy();S.collection.objects.link(o)
    while len(o.data.color_attributes):o.data.color_attributes.remove(o.data.color_attributes[0])
    m=o.modifiers.new('d','DECIMATE');m.ratio=n/len(o.data.polygons);me=bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get()));bpy.data.objects.remove(o);p=np.empty(len(me.vertices)*3,'f4');me.vertices.foreach_get('co',p);me.calc_loop_triangles();i=np.empty(len(me.loop_triangles)*3,'i4');me.loop_triangles.foreach_get('vertices',i);return p.reshape(-1,3),i.reshape(-1,3)
p,i=simplifier(HAUT['tete'],7600);W=np.zeros((len(p),23));z_=p[:,2];a=np.clip((1.60-z_)/.13,0,1);W[:,5]=1-.75*a;W[:,3]=.40*a;W[:,4]=.35*a;BAS['tete']=maille('bt',p,i,w=W)
for n,x in P.items():
    HAUT[n]=maille('h'+n,Rb(x['v']),x['f'],c=x['c'],m=x['m']);BAS[n]=maille('b'+n,Rb(x['lv']),x['lf'],uv=(x['luv']*[1,1])[x['lf']].reshape(-1,2),w=x['lw'])
FINESSES=[1.,{'':.42,'tete':.42,'chicot':1,'disque':.6},{'':.16,'tete':.15,'chicot':0,'disque':.3,'pagne':.25,'massue':.25},{'':.055,'tete':.05,'chicot':0,'disque':0,'pagne':.14,'massue':.14,'corde':.1,'poignet':.2,'cheville':.2}]
ECART={'massue','chicot'}
