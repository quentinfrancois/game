# le portrait du Minotaure, depuis la sculpture (outils/geants), sous la même lumière que les autres
import sys
VITE='vite' in sys.argv;NOM='minotaure'
exec(open('/tmp/vi/portrait.py').read())
S=scene(320 if VITE else 640,16 if VITE else 72);S.render.film_transparent=True;K=7.5;C0=np.array([0,-.55,8.0]);O0=np.array([.0,-.30,1.72])
class T_:pass
T=T_();T.ye=8.07;YEUX=[];AVEUGLE=1
for q in('corpsM','tau_t','cor_v','p_vueM'):
    d=np.load(f'/tmp/ge/{q}.npz');v=d['v'].astype('f4');f=d['f']
    if q=='p_vueM':pass
    v=((v-O0)*K+C0).astype('f4');f=f if f.shape[1]==3 else np.concatenate([f[:,[0,1,2]],f[:,[0,2,3]]]);k=(v[f][:,:,2]>4.4).all(1);f=f[k]
    me=bpy.data.meshes.new(q);me.vertices.add(len(v));me.vertices.foreach_set('co',v.ravel());me.loops.add(f.size);me.loops.foreach_set('vertex_index',f.astype('i4').ravel());me.polygons.add(len(f));me.polygons.foreach_set('loop_start',np.arange(0,f.size,3,dtype='i4'));me.polygons.foreach_set('use_smooth',np.ones(len(f),bool));me.update()
    m,t,o_=P.mat(q);n=P.N(t);me.color_attributes.new('c','FLOAT_COLOR','POINT').data.foreach_set('color',np.c_[d['c'],np.ones(len(v))].astype('f4').ravel());at=n('ShaderNodeVertexColor',layer_name='c').outputs[0];c=n.mix('MULTIPLY',1.,at,(.62,.56,.52))
    b=n('ShaderNodeBsdfPrincipled',{'Base Color':c,'Roughness':.55,'Specular IOR Level':.4,'Sheen Weight':.15});
    if 'm' in d:me.attributes.new('m','FLOAT','POINT').data.foreach_set('value',d['m'].astype('f4'));mm=n('ShaderNodeAttribute',attribute_name='m').outputs['Fac'];t.links.new(n.math('GREATER_THAN',mm,.9),b.inputs['Metallic']);t.links.new(n.rampe(mm,[(.2,.10),(.45,.55),(.88,.62),(.93,.28)]),b.inputs['Roughness'])
    if q=='tau_t':b.inputs['Emission Color'].default_value=(1.,.22,.03,1);t.links.new(n.math('MULTIPLY',n.math('LESS_THAN',mm,.3),.9),b.inputs['Emission Strength'])
    t.links.new(b.outputs[0],o_.inputs[0]);me.materials.append(m);S.collection.objects.link(bpy.data.objects.new(q,me));print(q,len(v),v.min(0),v.max(0),list(d),flush=True)
rendre('minotaure'+('-v' if VITE else ''),cam=(3.4,-11.8,-1.6),f=74,dy=-.20,cle=1500,or_=4200,bleu=1500,face=350)
