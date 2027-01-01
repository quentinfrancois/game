import bpy,sys,pickle; sys.path.insert(0,'/tmp/pj')
from voir import *; from os_ import *; from PIL import Image
TE=dict(thetis=(.10,.36,.50),idaia=(.28,.34,.14),naiade=(.62,.60,.52),dryade=(.34,.42,.16),oreade=(.66,.44,.16),charite=(.72,.42,.40),baigneuse=(.44,.56,.60),ondine=(.30,.50,.55))
CH=dict(blond=[.24,.105,.024,.96,.66,.26],roux=[.15,.036,.010,.78,.30,.09],chatain=[.050,.021,.009,.42,.20,.086],brun=[.018,.009,.005,.21,.105,.052],noir=[.007,.006,.006,.052,.041,.037])
ex=lire(NY,'ex_f').view(np.float16).astype(float).reshape(-1,35,3,4);FC,_=rig('f');CL=NY[0]['clips_f'];CF=S[0]['rigs']['f']['clips']
def pose(c,i=0):return ex[CL[c]['start']+i] if c in CL else FC[CF[c]['start']+i]
def charger_im():
    z=np.load('femmes-im.npz');Image.fromarray(np.dstack([z['c'],z['a']])).save('fi-c.png');Image.fromarray(z['r']).save('fi-r.png');Image.fromarray(z['m']).save('fi-m.png')
def poser(v,w,M):
    h=np.c_[v,np.ones(len(v))];A=np.einsum('nb,bij->nij',w,M[:22]);return np.einsum('nij,nj->ni',A,h)
def matiere(nom,cl,M,IM):
    m=bpy.data.materials.new(nom);m.use_nodes=True;t=m.node_tree;b=t.nodes['Principled BSDF'];L=t.links
    def img(i,nc=False):x=t.nodes.new('ShaderNodeTexImage');x.image=IM[i];return x
    c,r,o=img('c'),img('r'),img('m');sp=t.nodes.new('ShaderNodeSeparateColor');L.new(o.outputs[0],sp.inputs[0]);L.new(sp.outputs[1],b.inputs['Roughness']);L.new(sp.outputs[2],b.inputs['Metallic'])
    # le vert est à l'envers pour three.js
    s2=t.nodes.new('ShaderNodeSeparateColor');L.new(r.outputs[0],s2.inputs[0]);iv=t.nodes.new('ShaderNodeMath');iv.operation='SUBTRACT';iv.inputs[0].default_value=1;L.new(s2.outputs[1],iv.inputs[1]);cb=t.nodes.new('ShaderNodeCombineColor');L.new(s2.outputs[0],cb.inputs[0]);L.new(iv.outputs[0],cb.inputs[1]);L.new(s2.outputs[2],cb.inputs[2]);nm=t.nodes.new('ShaderNodeNormalMap');L.new(cb.outputs[0],nm.inputs[1]);L.new(nm.outputs[0],b.inputs['Normal'])
    mu=t.nodes.new('ShaderNodeMix');mu.data_type='RGBA';mu.blend_type='MULTIPLY';L.new(c.outputs[0],mu.inputs[6])
    if cl in(2,3):mu.inputs[7].default_value=(*[q/.8 for q in TE[nom.split('.')[0]]],1);L.new(sp.outputs[0],mu.inputs[0]);L.new(mu.outputs[2],b.inputs['Base Color'])
    elif cl==4:q=CH[M['ch']];mi=t.nodes.new('ShaderNodeMix');mi.data_type='RGBA';mi.inputs[6].default_value=(*q[:3],1);mi.inputs[7].default_value=(*q[3:],1);L.new(c.outputs[0],mi.inputs[0]);L.new(mi.outputs[2],b.inputs['Base Color']);L.new(c.outputs[1],b.inputs['Alpha'])
    elif cl==1:mu.inputs[0].default_value=1;mu.inputs[7].default_value=(1.5,2.2,3.6,1);L.new(mu.outputs[2],b.inputs['Base Color'])
    else:L.new(c.outputs[0],b.inputs['Base Color'])
    return m
def ajouter(nom,M,IM,dx,clip,im=0,cap=0):
    P=pose(clip,im);ca,sa=np.cos(cap),np.sin(cap);R=np.array([[ca,0,sa],[0,1,0],[-sa,0,ca]])
    for q in M['pieces']:
        if not len(q['v']):continue
        v=poser(q['v'],q['w'],P)@R.T;o=mail(nom,v,q['f'],matiere(f"{nom}.{q['cl']}",q['cl'],M,IM),dx);u=q['uv'].copy();u[:,1]=1-u[:,1];l=o.data.uv_layers.new();l.data.foreach_set('uv',u[q['f'].ravel()].astype('f4').ravel())
        if q['cl']==4:
            A=np.einsum('nb,bij->nij',q['w'],P[:22,:,:3]);n=np.einsum('nij,nj->ni',A,q['n'])@R.T;o.data.normals_split_custom_set_from_vertices(np.c_[n[:,0],-n[:,2],n[:,1]].tolist())
    t=M['tete'];w=np.zeros((len(t['v']),35));np.add.at(w,(np.arange(len(w))[:,None],t['j']),t['w8']/255.);v=np.einsum('nij,nj->ni',np.einsum('nb,bij->nij',w,P),np.c_[t['v'],np.ones(len(w))])@R.T
    Image.open(D+f"tetes/{M['te']}-peau.webp").convert('RGB').save(f"{M['te']}.png");m=mat('t'+nom,(.5,.4,.3),.5);x=m.node_tree.nodes.new('ShaderNodeTexImage');x.image=bpy.data.images.load(f"/tmp/pj/{M['te']}.png");m.node_tree.links.new(x.outputs[0],m.node_tree.nodes['Principled BSDF'].inputs['Base Color']);o=mail('t',v,t['f'],m,dx);u=t['t'][:,:2]/65535.;u=np.c_[u[:,0],1-u[:,1]];l=o.data.uv_layers.new();l.data.foreach_set('uv',u[t['f'].ravel()].astype('f4').ravel())
if __name__=='__main__':
    bpy.ops.wm.read_factory_settings(use_empty=True);MO=pickle.load(open('femmes.pkl','rb'));charger_im();IM={k:bpy.data.images.load(f'/tmp/pj/fi-{k}.png') for k in 'crm'};IM['r'].colorspace_settings.name=IM['m'].colorspace_settings.name='Non-Color'
    L=[a.split(':') for a in sys.argv[2].split(',')];ec=float(sys.argv[3]) if len(sys.argv)>3 else 1.1;n=len(L)
    for a,(nom,clip,im,cap) in enumerate(L):ajouter(nom,MO[nom],IM,a*ec,clip,int(im),float(cap))
    c=(n-1)*ec/2;H=float(sys.argv[4]) if len(sys.argv)>4 else 2.0;cy=float(sys.argv[5]) if len(sys.argv)>5 else .95;sol=mail('sol',np.array([[-20,0,-20],[20,0,-20],[20,0,20],[-20,0,20]],float),[[0,3,2,1]],mat('sol',(.35,.33,.28),.9))
    W=int(900*ec*n/H) ;scene(None,sys.argv[1],{'v':((c,-8,cy+.7),(1.5708-.085,0,0),max(ec*n,H))},min(W,2000),int(min(W,2000)*H/(ec*n)),ech=24)
