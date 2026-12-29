# subdivision lisse rapide avec Blender, pour regarder
import bpy,sys,numpy as np
d=np.load(sys.argv[1]);n=int(sys.argv[3]);me=bpy.data.meshes.new('a');v=d['v'];f=d['f'];u=np.unique(f);r=np.full(len(v),-1);r[u]=np.arange(len(u));me.from_pydata(v[u].tolist(),[],r[f].tolist());o=bpy.data.objects.new('a',me);bpy.context.scene.collection.objects.link(o);m=o.modifiers.new('s','SUBSURF');m.levels=n;m.render_levels=n
e=o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh();e.calc_loop_triangles();V=np.empty(len(e.vertices)*3,'f4');e.vertices.foreach_get('co',V);T=np.empty(len(e.loop_triangles)*3,'i4');e.loop_triangles.foreach_get('vertices',T);V=V.reshape(-1,3)
np.savez(sys.argv[2],v=np.c_[V[:,0],-V[:,2],V[:,1]] if len(sys.argv)>4 else V,f=T.reshape(-1,3));print(V.shape)
