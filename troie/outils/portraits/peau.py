# matières : peau, œil, poil, étoffe, métal
import bpy
def mat(n):
    m=bpy.data.materials.new(n);m.use_nodes=True;t=m.node_tree;t.nodes.clear();o=t.nodes.new('ShaderNodeOutputMaterial');return m,t,o
class N:
    def __init__(s,t):s.t=t
    def __call__(s,k,e={},**a):
        n=s.t.nodes.new(k)
        for q,v in a.items():setattr(n,q,v)
        for q,v in e.items():
            i=n.inputs[q]
            if hasattr(v,'is_output') or isinstance(v,bpy.types.NodeSocket):s.t.links.new(v,i)
            else:i.default_value=v
        return n
    def math(s,op,a,b=0.,c=None):
        n=s.t.nodes.new('ShaderNodeMath');n.operation=op
        for i,v in enumerate((a,b)+((c,) if c is not None else ())):
            if isinstance(v,bpy.types.NodeSocket):s.t.links.new(v,n.inputs[i])
            else:n.inputs[i].default_value=v
        return n.outputs[0]
    def rampe(s,f,pts):
        n=s.t.nodes.new('ShaderNodeValToRGB');s.t.links.new(f,n.inputs[0]);e=n.color_ramp.elements
        while len(e)<len(pts):e.new(.5)
        for q,(p,c) in zip(e,pts):q.position=p;q.color=(c,c,c,1) if not isinstance(c,tuple) else (*c,1)
        return n.outputs[0]
    def mix(s,mode,f,a,b):
        n=s.t.nodes.new('ShaderNodeMix');n.data_type='RGBA';n.blend_type=mode
        for i,v in ((0,f),(6,a),(7,b)):
            if isinstance(v,bpy.types.NodeSocket):s.t.links.new(v,n.inputs[i])
            else:n.inputs[i].default_value=v if i==0 else (*v,1)
        return n.outputs[2]
def peau(img,teinte=(1,1,1),age=.4,lev=(.40,.155,.12)):
    m,t,o=mat('peau');n=N(t);tx=n('ShaderNodeTexImage');tx.image=bpy.data.images.load(img);tx.interpolation='Cubic'
    co=n('ShaderNodeTexCoord').outputs['Object'];c=n.mix('MULTIPLY',1.,tx.outputs[0],teinte)
    at=lambda k:n('ShaderNodeAttribute',attribute_name=k).outputs['Fac']
    def bruit(e,d=4,r=.6):return n('ShaderNodeTexNoise',{'Vector':co,'Scale':e,'Detail':d,'Roughness':r}).outputs['Fac']
    def voro(e):return n('ShaderNodeTexVoronoi',{'Vector':co,'Scale':e,'Randomness':1.}).outputs['Distance']
    # taches et rougeurs
    b1=bruit(3.2,5);c=n.mix('MULTIPLY',.55,c,n.rampe(b1,[(.3,(.86,.74,.70)),(.7,(1.08,1.06,1.04))]));b2=bruit(26,3);c=n.mix('MULTIPLY',.40,c,n.rampe(b2,[(.32,(.80,.66,.60)),(.62,(1.05,1.05,1.05))]))
    c=n.mix('MULTIPLY',at('rouge'),c,(1.,.62,.55));c=n.mix('MULTIPLY',at('barbe'),c,(.52,.50,.52));c=n.mix('MIX',at('levre'),c,n.mix('MULTIPLY',1.,lev,n.rampe(b2,[(.3,.8),(.7,1.15)])))
    P=n('ShaderNodeBsdfPrincipled',{'Base Color':c,'Subsurface Weight':1.,'Subsurface Radius':(1.,.38,.22),'Subsurface Scale':.030,'IOR':1.42});P.subsurface_method='RANDOM_WALK_SKIN' if 'RANDOM_WALK_SKIN' in [e.identifier for e in P.bl_rna.properties['subsurface_method'].enum_items] else 'RANDOM_WALK'
    P.inputs['Subsurface Anisotropy'].default_value=.8
    po=voro(34);po2=voro(62);ro=n.math('ADD',n.rampe(bruit(9,4),[(.3,.36),(.7,.52)]),n.math('MULTIPLY',at('levre'),-.08));t.links.new(ro,P.inputs['Roughness']);P.inputs['Specular IOR Level'].default_value=.42
    # pores, grain croisé, rides
    h=n.math('MULTIPLY',n.rampe(po,[(.0,0.),(.32,1.)]),.0032);h=n.math('ADD',h,n.math('MULTIPLY',n.rampe(po2,[(.0,0.),(.4,1.)]),.0016));h=n.math('ADD',h,n.math('MULTIPLY',bruit(14,6,.65),.010));h=n.math('ADD',h,n.math('MULTIPLY',at('ride'),-.030*age));
    li=n('ShaderNodeTexNoise',{'Vector':n('ShaderNodeMapping',{'Vector':co,'Scale':(40,40,5)}).outputs[0],'Scale':1.,'Detail':2.}).outputs['Fac'];h=n.math('ADD',h,n.math('MULTIPLY',n.math('MULTIPLY',li,at('levre')),.012))
    B=n('ShaderNodeBump',{'Height':h,'Distance':1.,'Strength':.9});t.links.new(B.outputs[0],P.inputs['Normal']);t.links.new(P.outputs[0],o.inputs[0]);return m
def oeil(iris=(.16,.09,.045),gros=.375):
    # sphère unité dont le regard est l'axe Z ; l'iris est peint sous une cornée brillante
    m,t,o=mat('oeil');n=N(t);co=n('ShaderNodeTexCoord').outputs['Object'];s=n('ShaderNodeSeparateXYZ',{'Vector':co});r=n.math('SQRT',n.math('ADD',n.math('MULTIPLY',s.outputs[0],s.outputs[0]),n.math('MULTIPLY',s.outputs[1],s.outputs[1])));
    dv=n.math('LESS_THAN',0.,s.outputs[2]);an=n.math('ARCTAN2',s.outputs[1],s.outputs[0]);k=n.math('DIVIDE',r,gros)
    fib=n('ShaderNodeTexNoise',{'Vector':n('ShaderNodeCombineXYZ',{'X':n.math('MULTIPLY',an,7.),'Y':n.math('MULTIPLY',r,3.),'Z':0.}).outputs[0],'Scale':2.2,'Detail':5.,'Roughness':.7}).outputs['Fac']
    ir=n.mix('MULTIPLY',1.,iris,n.rampe(fib,[(.3,.28),(.72,1.7)]));ir=n.mix('MIX',n.rampe(k,[(.36,.55),(.62,0.)]),ir,tuple(min(1,x*1.7) for x in iris));ir=n.mix('MIX',n.rampe(k,[(.62,0.),(.98,.96)]),ir,(.010,.009,.010));ir=n.mix('MULTIPLY',n.rampe(s.outputs[1],[(.0,0.),(.32,.85)]),ir,(.18,.16,.16));ir=n.mix('MIX',n.rampe(k,[(.33,1.),(.38,0.)]),ir,(.002,.002,.002))
    ve=n('ShaderNodeTexNoise',{'Vector':co,'Scale':5.5,'Detail':6.,'Roughness':.75,'Distortion':1.5}).outputs['Fac'];ve=n.math('MULTIPLY',n.math('SUBTRACT',1.,n.math('MULTIPLY',n.math('ABSOLUTE',n.math('SUBTRACT',ve,.5)),26.)),n.rampe(r,[(.42,0.),(.90,.6)]))
    bl=n.mix('MIX',n.math('MAXIMUM',ve,0.),(.44,.385,.34),(.36,.10,.07));bl=n.mix('MULTIPLY',n.rampe(r,[(.62,0.),(1.,.8)]),bl,(.80,.62,.55))
    c=n.mix('MIX',n.math('MULTIPLY',n.rampe(k,[(.95,1.),(1.06,0.)]),dv),bl,ir)
    P=n('ShaderNodeBsdfPrincipled',{'Base Color':c,'Roughness':.28,'Subsurface Weight':.12,'Subsurface Scale':.02,'Coat Weight':.75,'Coat Roughness':.02,'Coat IOR':1.38});t.links.new(P.outputs[0],o.inputs[0]);return m
def poil(mel=.9,roux=.4,gris=0.,rug=.28,teinte=None):
    m,t,o=mat('poil');n=N(t);h=n('ShaderNodeHairInfo');P=t.nodes.new('ShaderNodeBsdfHairPrincipled')
    try:P.model='CHIANG'
    except Exception:pass
    P.parametrization='MELANIN';M=n.math('SUBTRACT',mel,n.math('MULTIPLY',n.rampe(h.outputs['Random'],[(1-gris-.001,0.),(1-gris,1.)]) if gris>0 else 0.,mel*.93));t.links.new(M,P.inputs['Melanin']);P.inputs['Melanin Redness'].default_value=roux;P.inputs['Roughness'].default_value=rug;P.inputs['Radial Roughness'].default_value=.45;P.inputs['Random Color'].default_value=.35;P.inputs['Random Roughness'].default_value=.3
    t.links.new(P.outputs[0],o.inputs[0]);return m
def simple(n_,c,rug=.6,metal=0.,bump=0.,ech=20,drap=0.):
    m,t,o=mat(n_);n=N(t);co=n('ShaderNodeTexCoord').outputs['Object'];b=n('ShaderNodeTexNoise',{'Vector':co,'Scale':ech,'Detail':6.,'Roughness':.65}).outputs['Fac'];cc=n.mix('MULTIPLY',1.,c,n.rampe(b,[(.3,.72),(.7,1.15)]))
    P=n('ShaderNodeBsdfPrincipled',{'Base Color':cc,'Metallic':metal,'Roughness':rug,'Sheen Weight':drap});B=n('ShaderNodeBump',{'Height':b,'Distance':bump,'Strength':1.});t.links.new(B.outputs[0],P.inputs['Normal']);t.links.new(P.outputs[0],o.inputs[0]);return m
def crin(c):
    m,t,o=mat('crin');P=t.nodes.new('ShaderNodeBsdfHairPrincipled');P.model='CHIANG';P.parametrization='COLOR';P.inputs['Color'].default_value=(*c,1);P.inputs['Roughness'].default_value=.35;P.inputs['Radial Roughness'].default_value=.5;P.inputs['Random Roughness'].default_value=.3;t.links.new(P.outputs[0],o.inputs[0]);return m
