import bpy,sys,math,mathutils,numpy as np
bpy.ops.wm.read_factory_settings(use_empty=True)
for n in ['Plato','Athena']:
    a=set(bpy.data.objects);bpy.ops.import_scene.fbx(filepath=f'/tmp/scan/f/{n}.fbx');N=[o for o in bpy.data.objects if o not in a and o.type=='MESH'];bpy.context.view_layer.update()
    o=N[0];me=o.data;M=np.array(o.matrix_world);v=np.empty(len(me.vertices)*3);me.vertices.foreach_get('co',v);v=v.reshape(-1,3)@M[:3,:3].T+M[:3,3]
    me.calc_loop_triangles();t=np.empty(len(me.loop_triangles)*3,int);me.loop_triangles.foreach_get('vertices',t);l=np.empty(len(me.loop_triangles)*3,int);me.loop_triangles.foreach_get('loops',l);uv=np.empty(len(me.loops)*2);me.uv_layers[0].data.foreach_get('uv',uv)
    mn,mx=v.min(0),v.max(0);s=2.2/(mx[2]-mn[2]);v=(v-[(mn[0]+mx[0])/2,(mn[1]+mx[1])/2,mn[2]])*s
    np.savez(f'/tmp/st/{n}.npz',v=v,t=t.reshape(-1,3),uv=uv.reshape(-1,2)[l].reshape(-1,3,2));print(n,v.min(0),v.max(0),len(N))
