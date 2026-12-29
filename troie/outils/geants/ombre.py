# 5 bis. les ombres des creux, refaites d'un bloc : sous le pagne, la cuisse garde sa couleur (elle se voit quand le géant tombe) ; et le pagne suit mieux les cuisses
import bpy,numpy as np,pickle,sys,time
t0=time.time()
co=lambda a,b,x:np.clip((x-a)/(b-a),0,1)**2*(3-2*np.clip((x-a)/(b-a),0,1))
for nom in sys.argv[1:]:
    S_=pickle.load(open(f'cuit_{nom}.pkl','rb'));q=S_[0];TA=S_['im']['ombre'].shape[0]
    bpy.ops.wm.read_factory_settings(use_empty=True);S=bpy.context.scene;S.render.engine='CYCLES';S.cycles.device='CPU';S.cycles.samples=32;S.world=bpy.data.worlds.new('w');S.world.light_settings.distance=.22;S.render.bake.margin=6;S.render.bake.margin_type='EXTEND'
    p=q['p'].copy();p[q['w'][:,22]>.5]+=[6,0,0];R=[]
    for sans in(True,False):
        f=q['i'];f=f[q['etoffe'][f].max(1)<.5] if sans else f;me=bpy.data.meshes.new('a');me.vertices.add(len(p));me.vertices.foreach_set('co',p.astype('f4').ravel());me.loops.add(f.size);me.loops.foreach_set('vertex_index',f.astype('i4').ravel());me.polygons.add(len(f));me.polygons.foreach_set('loop_start',np.arange(0,f.size,3,dtype='i4'));me.polygons.foreach_set('use_smooth',np.ones(len(f),bool));me.update(calc_edges=True);me.uv_layers.new(name='u').data.foreach_set('uv',q['u'][f].astype('f4').ravel());me.normals_split_custom_set(q['n'][f].reshape(-1,3).astype('f4').tolist())
        o=bpy.data.objects.new('a',me);S.collection.objects.link(o);m=bpy.data.materials.new('m');m.use_nodes=True;tx=m.node_tree.nodes.new('ShaderNodeTexImage');m.node_tree.nodes.active=tx;im=bpy.data.images.new('i',TA,TA,float_buffer=True,is_data=True);im.pixels.foreach_set(np.full(TA*TA*4,-1,'f4'));tx.image=im;me.materials.append(m)
        bpy.context.view_layer.objects.active=o;o.select_set(True);bpy.ops.object.bake(type='AO',use_clear=False,margin=6);a=np.empty(TA*TA*4,'f4');im.pixels.foreach_get(a);R.append(a.reshape(TA,TA,4)[:,:,0]);bpy.data.objects.remove(o)
    A,B=R;B=np.where(B<0,1,B);o=np.where(A<0,B,.30*B+.70*A);S_['im']['ombre']=np.repeat(o[:,:,None],3,2).astype('f2')
    for l in range(4):
        q=S_[l];e=q['etoffe']>.5;x,z,y=q['p'][e,0],q['p'][e,2],-q['p'][e,1];b=co(1.00,.80,z)*.92*(.30+.70*co(.015,.105,abs(x)));g=co(-.055,.055,x);w=np.zeros((e.sum(),23));w[:,0]=1-b;w[:,14]=b*g;w[:,18]=b*(1-g);q['w'][e]=w
    pickle.dump(S_,open(f'cuit_{nom}.pkl','wb'));print(nom,time.time()-t0)
