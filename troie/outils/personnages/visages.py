# visages.py nom … : pose sur les femmes de la campagne la tête de leur portrait, ses cils et sa chevelure (chevelures.py).
# Le corps, la robe et les bijoux restent ceux de femme.py ; seuls la tête et les cheveux sont remplacés, autant de fois que l'on veut.
# Les têtes viennent de l'atelier outils/portraits/tetes3d : reperer.py, reperes_base.py f17, visage.py, paupieres.py → /tmp/tete3d/r/<nom>-tete.npz et -peau.png
import sys,json,os,numpy as np;sys.path.insert(0,'/tmp/tete3d');sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from PIL import Image
import chevelures as ch;from chevelures import norme,lis
from exporter import simpl
from etoffer import etoffer,raffiner,normales,souder
from creux import creux
from coins import coins
from coiffes import porter
D='/home/user/game/troie/donnees/';T={'Int16Array':'<i2','Int8Array':'i1','Uint16Array':'<u2','Uint8Array':'u1'};NT={v.replace('<',''):k for k,v in T.items()}
# qui prend la tête de qui : les compagnes sans portrait à elles
BRAS=(7,8,9,11,12,13)
TETE=dict(thetis='thetis',idaia='idaia',naiade='naiade',dryade='dryade',oreade='oreade',charite='charite',baigneuse='baigneuse',ondine='ondine')
from scipy.spatial import cKDTree
def lire(m,b,k):o,n,c=m['table'][k];return np.frombuffer(b,T[c],n,o)
def principal(p,f):
    """la tête sans son chignon ni sa queue de cheval"""
    from scipy.sparse import coo_matrix;from scipy.sparse.csgraph import connected_components as cc
    id=np.unique(np.round(p*4000).astype(int),axis=0,return_inverse=True)[1].ravel();g=id[f];n=id.max()+1;_,l=cc(coo_matrix((np.ones(len(f)*2),(np.r_[g[:,0],g[:,1]],np.r_[g[:,1],g[:,2]])),shape=(n,n)),directed=False);L=l[g[:,0]];c=p[f].mean(1);ok=np.ones(len(f),bool)
    for k in np.unique(L):
        m=L==k;q=p[f[m]].reshape(-1,3)
        if m.sum()<400 and (q[:,2].max()<-.03 or abs(q[:,0]).max()>.12):ok[m]=False
    return f[ok&~((c[:,2]<-.118)&(c[:,1]<1.60)|(abs(c[:,0])>.088)&(c[:,1]>1.49))]
def tete(n):
    z=dict(np.load(f'/tmp/tete3d/r/{n}-tete.npz'));z['p'],_=coins(z['p'],z['uv'],z['i0']);p=z['p'].astype(float);C=ch.Crane(p,z['i0']);q=(p-C.c)/C.a;r=np.linalg.norm(q,axis=1);de=(p[:,1]>1.64)&((p[:,2]<-.05)|(p[:,1]>1.72))&(r>1.12)|(p[:,2]<-.085)&(p[:,1]<1.66)&(p[:,1]>1.45)&(r>1.25)&(abs(p[:,0])<.05)&(p[:,2]<-.115)
    f=z['i0'].astype(int);f=principal(p,f[~de[f].any(1)]);u,inv=np.unique(f,return_inverse=True);t=np.zeros((len(u),4));t[:,:2]=np.clip(z['uv'][u],0,1)*65535;t[:,2]=32768;o=np.nan_to_num(creux(p,z['n'],z['i0'].astype(int)),nan=1.)[u];t[:,3]=np.where(z['v'][u][:,3]==2,0,np.clip((o-.22)/.55,0,1))*65535;return z,C,dict(v=p[u],f=inv.reshape(-1,3),n=z['n'][u],j=z['j'][u],w=z['w'][u],t=t,vi=z['v'][u],uv=np.full((len(u),2),300/65535))
def cils(z,g,n=30):
    """des cils plantés au bord de la paupière du haut ; ils descendent avec elle"""
    V=[];F=[];VI=[];N=[];k0=0
    for b in('bord0','bord1'):
        b=z[b];p=z['p'][b].astype(float);v=z['v'][b].astype(float);i=np.argsort(p[:,0]);p,v=p[i],v[i];s=np.sign(p[:,0].mean());l=np.r_[0,np.cumsum(np.linalg.norm(np.diff(p,axis=0),axis=1))];l/=l[-1];o=z['o']*[s,1,1]
        for q in range(n):
            u=(q+.5+g.uniform(-.3,.3))/n;P=np.array([np.interp(u,l,p[:,k]) for k in range(3)]);W=np.array([np.interp(u,l,v[:,k]) for k in range(3)]);e=u if s>0 else 1-u;d=norme((P-o)*[1.5,.35,1]+[0,0,.004]);L=(.0052+.0040*e)*g.uniform(.8,1.15)*(1-.5*abs(e-.55)**2);la=norme(np.cross(d,[0,1,0]))*.00042;A=P-d*.0008;B=P+d*L*.6+[0,L*.10,0];C=P+d*L*.95+[0,L*.50,0];V+=[A-la,A+la,B-la*.7,B+la*.7,C];F+=[(k0,k0+1,k0+2),(k0+2,k0+1,k0+3),(k0+2,k0+3,k0+4)];VI+=[np.r_[W,1]]*5;N+=[norme(d+[0,.6,0])]*5;k0+=5
    m=len(V);t=np.zeros((m,4));t[:,0]=32768;t[:,1]=.16*65535;return dict(v=np.array(V),f=np.array(F),n=np.array(N),j=np.tile([5,0,0,0],(m,1)),w=np.tile([255,0,0,0],(m,1)),t=t,vi=np.array(VI),uv=np.tile([30.5/64,.05],(m,1)))
def ombre(v,n,f,peau):
    """le creux des plis reçoit moins de lumière"""
    pv,pn,pf=peau;u,inv=np.unique(pf,return_inverse=True);V=np.r_[v,pv[u]];F=np.r_[f,inv.reshape(-1,3)+len(v)];return np.nan_to_num(creux(V,np.r_[n,pn[u]],F,rayons=20,portee=.045,seuls=len(v))[:len(v)],nan=1.)
def etaler(o,f,n):
    e=np.r_[f[:,:2],f[:,1:],f[:,[2,0]]];e=np.r_[e,e[:,::-1]];k=np.maximum(np.bincount(e[:,0],minlength=len(o)),1)
    for _ in range(n):o=o*.4+.6*np.bincount(e[:,0],o[e[:,1]],len(o))/k
    return o
JOUES={'ondine','naiade'};TEINTE=dict(ondine=(.94,1.10,1.42)) # un portrait pris au couchant : on retire l'orange de la lumière
teindre=lambda h,im:im if h not in TEINTE else Image.fromarray(np.clip(np.asarray(im)*np.power(TEINTE[h],1/2.2),0,255).astype('uint8'))
EGAL=dict(thetis=.85,ondine=.7)
def egaliser(h,im):
    """la lumière du portrait, restée peinte en grandes taches sur les joues et le cou, s'efface en partie : c'est celle du jeu qui modèle le visage. Le grain, les traits et les lèvres ne bougent pas"""
    from scipy.ndimage import gaussian_filter as G
    k=EGAL.get(h,.45);a=np.asarray(im).astype(float)+1;H,W=a.shape[:2];y,x=np.mgrid[0:H,0:W]/H;X=abs(x-.5);L=a.mean(-1)
    face=(X<.345)&(y>.13)&(y<.80);trait=((X<.235)&(X>.02)&(y>.215)&(y<.335))|((X<.115)&(y>.445)&(y<.535))|((X<.075)&(y>.36)&(y<.44));ok=face&~trait&(L>55)
    for _ in range(3):w=ok.astype(float);f=np.stack([G(a[...,c]*w,20) for c in range(3)],-1)/np.maximum(G(w,20),1e-3)[...,None];ok=face&~trait&(L>f.mean(-1)*.80)
    c=(X<.20)&(y>.33)&(y<.45)&ok;m=np.median(a[c],0);lf=f.mean(-1);g=(m/np.maximum(f,8))**k;g=np.clip(g,.72,1.55);z=G((face&(G(ok.astype(float),12)>.25)).astype(float),9)[...,None];return Image.fromarray(np.clip(a*(1+(g-1)*z)-1,0,255).astype('uint8'))
def joues(im):
    """une mèche du portrait, restée peinte sur la joue, s'efface dans la teinte d'à côté"""
    from scipy.ndimage import gaussian_filter as G,binary_dilation as dil
    a=np.asarray(im).astype(float);H,W=a.shape[:2];y,x=np.mgrid[0:H,0:W]/H;m=(abs(x-.5)>.19)&(abs(x-.5)<.335)&(y>.36)&(y<.64);L=a.mean(-1);ok=m&(L>95)
    for _ in range(3):w=ok.astype(float);f=np.stack([G(a[...,k]*w,26) for k in range(3)],-1)/np.maximum(G(w,26),1e-4)[...,None];ok=m&(L>f.mean(-1)*.88)
    d=np.clip((f.mean(-1)*.93-L)/14,0,1)*m;d=(G(dil(d>.3,iterations=3).astype(float),3.5)*G(m.astype(float),8))[...,None];return Image.fromarray(np.clip(a*(1-d)+f*d,0,255).astype('uint8'))
def peau_lisse(P,c,f,z):
    """épaules et gorge : des normales adoucies, qui rejoignent celles du cou de la tête rapportée"""
    v=P['v'];n=P['n'].astype(float).copy();_,i=np.unique(np.round(v*2000).astype(int),axis=0,return_inverse=True);i=i.ravel();k=i.max()+1;e=i[np.r_[f[:,:2],f[:,1:],f[:,[2,0]]]];e=np.r_[e,e[:,::-1]];g=norme(np.cross(v[f[:,1]]-v[f[:,0]],v[f[:,2]]-v[f[:,0]])*1e4);a=np.linalg.norm(np.cross(v[f[:,1]]-v[f[:,0]],v[f[:,2]]-v[f[:,0]]),axis=1)[:,None]
    N=np.zeros((k,3))
    for q in range(3):np.add.at(N,i[f[:,q]],g*a)
    N=norme(N+1e-12);nb=np.maximum(np.bincount(e[:,0],minlength=k),1)[:,None]
    for _ in range(4):S=np.zeros_like(N);np.add.at(S,e[:,0],N[e[:,1]]);N=norme(N*.5+.5*S/nb+1e-12)
    haut=(c==1)&(v[:,1]>1.15)&(v[:,1]<1.56);w=(lis(v[:,1],1.15,1.24)*haut)[:,None];m=N[i];m=np.where((m*n).sum(1,keepdims=True)<-.2,-m,m);n=norme(n*(1-w)+m*w)
    t=z['p'].astype(float);b=t[:,1]<1.50;d,j=cKDTree(t[b]).query(v);u=(np.exp(-(d/.022)**2)*haut)[:,None];return norme(n*(1-u)+z['n'][b][j]*u)
def redresser(Ro):
    """dans un pli très serré, la normale adoucie d'un sommet peut tourner le dos à sa facette, qui devient une fente noire : ces coins-là reçoivent leur propre sommet"""
    f=Ro['lod'][0].copy();v=Ro['v'];g=norme(np.cross(v[f[:,1]]-v[f[:,0]],v[f[:,2]]-v[f[:,0]]));d=(g[:,None]*Ro['n'][f]).sum(-1);i,j=np.where(d<.12);o=f[i,j];R={k:np.concatenate([a,a[o]]) if k!='lod' else a for k,a in Ro.items()};R['n'][len(v):]=norme(Ro['n'][o]+g[i]*(.34-d[i,j])[:,None]);f[i,j]=len(v)+np.arange(len(i));R['lod']=[f]+list(Ro['lod'][1:]);return R
def meches(h):
    v=h['v'];a=lis(v[:,1],1.43,1.56);u=np.clip((v[:,1]-1.36)/.10,0,1);w=np.c_[a,(1-a)*u*.6,0*a,0*a];w[:,2]=1-w[:,0]-w[:,1];w=np.round(w*255);w[:,0]+=255-w.sum(1);neg=w[:,0]<0;w[neg,2]+=w[neg,0];w[neg,0]=0
    t=np.zeros((len(v),4));t[:,0]=32768;t[:,1]=h['ao']*65535;t[:,3]=h['so']/3*65535;return dict(v=v,f=h['f'],n=h['n'],j=np.tile([5,4,3,0],(len(v),1)),w=w,t=t,vi=h['vie'],uv=h['uv'])
def assembler(m,b,n):
    L=lambda k:lire(m,b,n+k);p=L('_p').reshape(-1,4)[:,:3]/32767*3.2;nn=L('_n').reshape(-1,4)[:,:3]/127.;t=L('_t').reshape(-1,4);uv=L('_u').reshape(-1,2)/65535.;j=L('_j').reshape(-1,4);w=L('_w').reshape(-1,4);vi=L('_v').reshape(-1,4);I=[L(f'_i{l}').reshape(-1,3).astype(int) for l in range(3)];cl=np.round(t[:,0]/65535*8).astype(int);cl[t[:,2]>20000]=9
    garde=(cl!=4)&(cl!=9)&~((cl==0)&(p[:,1]>1.66));vers=np.cumsum(garde)-1;I=[vers[f[garde[f].all(1)]] for f in I];c=cl[garde];P=dict(v=p[garde],n=nn[garde],uv=uv[garde],j=j[garde],w=w[garde],t=t[garde],vi=vi[garde]);f0=I[0];cf=c[f0[:,0]];peau=(P['v'],P['n'],f0[cf==1]);Ro=None
    if ((c==2)|(c==3)).sum()>200 and (c==2).sum()<4000:
        fr=f0[(cf==2)|(cf==3)];u,inv=np.unique(fr,return_inverse=True);Ro,g_=etoffer({k:a[u] for k,a in P.items()},inv.reshape(-1,3),peau);k_=np.unique(g_);ve=np.zeros(len(Ro['v']),int);ve[k_]=np.arange(len(k_));Ro={k:a[k_] for k,a in Ro.items()};g_=ve[g_];Ro['lod']=[g_,simpl(Ro['v'],Ro['n'],Ro['uv'],g_,1900,2),simpl(Ro['v'],Ro['n'],Ro['uv'],g_,560,2)];I=[x[(c[x[:,0]]!=2)&(c[x[:,0]]!=3)] for x in I];o_=ombre(Ro['v'],Ro['n'],g_,peau);o_=etaler(o_,g_,3);Ro['t'][:,1]=(1-np.clip((o_-.12)/.70,0,1))*65535;Ro=redresser(Ro);g_=Ro['lod'][0];lots=[peau,(Ro['v'],Ro['n'],Ro['lod'][0])]
    else:lots=[(P['v'],P['n'],f0[cf==k]) for k in(1,2)]
    # le buste sous la robe (jusqu'au bord du bandeau pour les deux baigneuses, que l'on voit dans l'eau jusqu'aux épaules) : la carte graphique y peint un chiton (figures.js)
    if Ro:
        bu=Ro['v'][:,1].max()>1.45;buste=(c==1)&((np.isin(P['j'],BRAS)*P['w']).sum(1)<(150 if bu else 60))&(P['v'][:,1]<(1.47 if bu else 1.36))&(P['v'][:,1]>.90);P['t']=P['t'].copy();P['t'][buste,1]=65535 if bu else 49000
    # les jambes que la robe cache ne sont plus là : en marchant, rien ne peut plus la traverser
    if Ro:ja=(c==1)&((np.isin(P['j'],BRAS)*P['w']).sum(1)<150)&(P['v'][:,1]<.98)&(P['v'][:,1]>.44);I=[x[~ja[x].any(1)] for x in I];jb=(c==1)&((np.isin(P['j'],BRAS)*P['w']).sum(1)<150)&(P['v'][:,1]<.60);P['t']=P['t'].copy();P['t'][jb,1]=19660
    z,C,Te=tete(TETE[n]);lots.append((z['p'].astype(float),z['n'],z['i0'].astype(int)));P['n']=peau_lisse(P,c,f0[cf==1],z);H,_=ch.coiffer(n,z['p'].astype(float),z['i0'].astype(int),lots);Co=porter(n,C,H[0]);Co['lod']=[Co['f'],simpl(Co['v'],Co['n'],Co['uv'],Co['f'],max(260,len(Co['f'])//7),0),simpl(Co['v'],Co['n'],Co['uv'],Co['f'],70,0)]
    # les perles et les fibules, plus rondes de près
    fp=I[0][(c[I[0][:,0]]==0)];k_=(P['v'][fp][:,:,1]>1.28).all(1)&(P['v'][fp][:,:,1]<1.66).all(1);Pe=None
    if 20<k_.sum()<2600:u,inv=np.unique(fp[k_],return_inverse=True);Pe,g_=raffiner({k:a[u] for k,a in P.items()},inv.reshape(-1,3));Pe['n']=normales(Pe['v'],g_,*souder(Pe['v']));e=np.zeros((0,3),int);Pe['lod']=[g_,e,e];vu={tuple(x) for x in fp[k_]};I[0]=np.array([x for x in I[0] if tuple(x) not in vu])
    g=np.random.default_rng(4);tu=Te['t'][:,:2]/65535;Te['lod']=[Te['f'],simpl(Te['v'],Te['n'],tu,Te['f'],900,9),simpl(Te['v'],Te['n'],tu,Te['f'],260,9)];P['lod']=I;e=np.zeros((0,3),int);Ci=cils(z,g);Ci['lod']=[Ci['f'],e,e];Q=[P]+([Ro] if Ro else [])+([Pe] if Pe else [])+[Te,Ci,Co]
    for l in range(3):M=meches(H[l]);M['lod']=[e,e,e];M['lod'][l]=M['f'];Q.append(M)
    n0=0;R={k:[] for k in('v','n','uv','j','w','t','vi')};J=[[],[],[]]
    for q in Q:
        for k in R:R[k].append(q[k])
        for l in range(3):J[l].append(np.asarray(q['lod'][l]).astype(int)+n0)
        n0+=len(q['v'])
    R={k:np.concatenate(v) for k,v in R.items()};J=[np.concatenate(x) for x in J];tout=np.concatenate([x.ravel() for x in J]);_,pr=np.unique(tout,return_index=True);o=tout[np.sort(pr)];ve=np.zeros(n0,int);ve[o]=np.arange(len(o));J=[ve[x] for x in J];R={k:a[o] for k,a in R.items()};n0=len(o);assert n0<65536
    pp=np.zeros((n0,4),'i2');pp[:,:3]=np.round(R['v']/3.2*32767);no=np.zeros((n0,4),'i1');no[:,:3]=np.round(norme(R['n'])*127);print(n,n0,[len(x) for x in J],flush=True)
    return dict(_p=pp,_n=no,_u=np.round(np.clip(R['uv'],0,1)*65535).astype('u2'),_j=R['j'].astype('u1'),_w=np.clip(R['w'],0,255).astype('u1'),_t=np.round(np.clip(R['t'],0,65535)).astype('u2'),_v=np.round(np.clip(R['vi'],-127,127)).astype('i1'),_i0=J[0].astype('u2'),_i1=J[1].astype('u2'),_i2=J[2].astype('u2')),z
def relief(n):
    """le relief de la peau, sur la planche repliée de l'atelier ; lisse sur les paupières"""
    from visage import plier,bil
    r=np.asarray(Image.open(D+'tetes/f17-relief.webp').convert('RGB')).astype('f4');u=np.linspace(0,1,385)[:-1]+1/768;x=np.linspace(0,1,4001);U,V=np.meshgrid(np.interp(u,plier(x,.5,.17,2.1),x),np.interp(u,plier(x,.33,.17,1.2),x));H=r.shape[0];rf=bil(r,(U*H).ravel(),(V*H).ravel()).reshape(384,384,3);mw=np.asarray(Image.fromarray(np.load(f'/tmp/tete3d/r/{n}-paup.npy').astype('f4')).resize((384,384),Image.BILINEAR))[...,None];return Image.fromarray(np.clip(rf*(1-mw)+np.array([128.,128.,255.])*mw,0,255).round().astype('u1'))
ORIGINE='4b19a35'
def refaire(noms):
    import subprocess
    git=lambda f:subprocess.check_output(['git','-C',D,'show',f'{ORIGINE}:troie/donnees/{f}'])
    m0=json.loads(git('nymphes.json'));b0=git('nymphes.bin');m=json.load(open(D+'nymphes.json'));b=open(D+'nymphes.bin','rb').read();B=bytearray();TB={};Te=json.load(open(D+'tetes.json'))
    def met(k,a):
        while len(B)%4:B.append(0)
        TB[k]=[len(B),int(a.size),NT[a.dtype.str[1:]]];B.extend(a.tobytes())
    for n in m['types']:
        if n in noms:
            R,z=assembler(m0,b0,n)
            for k,a in R.items():met(n+k,a)
            m['types'][n]['sommets']=len(R['_p']);h=TETE[n];Te['H_'+h]=dict(rig='f',sc=0,ton=[round(float(x*y),4) for x,y in zip(z['ton'],TEINTE.get(h,(1,1,1)))],meches=False,o=[round(float(x),4) for x in z['o']]);egaliser(h,teindre(h,(joues if h in JOUES else lambda i:i)(Image.open(f'/tmp/tete3d/r/{h}-peau.png').convert('RGB')))).save(D+f'tetes/H_{h}-peau.webp',quality=88,method=6);relief(h).save(D+f'tetes/H_{h}-relief.webp',quality=82,method=6)
        else:
            for k in [k for k in m['table'] if k.startswith(n+'_')]:met(k,lire(m,b,k))
    for k in m['table']:
        if k not in TB:met(k,lire(m,b,k))
    m['table']=TB;open(D+'nymphes.bin','wb').write(bytes(B));json.dump(m,open(D+'nymphes.json','w'),separators=(',',':'));Tn=json.load(open(D+'tetes.json'));Tn.update({'H_'+n:Te['H_'+n] for n in noms if 'H_'+n in Te});json.dump(Tn,open(D+'tetes.json','w'),separators=(',',':'));print('nymphes.bin',round(len(B)/1e6,2),'Mo')
if __name__=='__main__':refaire(sys.argv[1:])
