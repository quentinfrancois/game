# heros2.py nom … : la tête de chaque héros, sculptée dans le corps d'homme d'après son portrait, avec son visage qui parle, sa peau, sa barbe et ses cheveux → donnees/tetes.json, tetes.bin, tetes/H_*-peau.webp
import sys,os,json;os.environ['HOMME']='1';sys.path[:0]=['/tmp/mh4','/tmp/mh2','/tmp/tete3d','/home/user/game/troie/outils/personnages']
import numpy as np;from PIL import Image;from scipy.spatial import cKDTree
from assemble import *;import peau3 as P3;from coupes_h import COUPES_H,barbe,cadre
from outils3d import bil
Z_=np.load('/tmp/mh4/b2.npz');K_,T0=float(Z_['k']),Z_['t'].astype(float)
CH={k:(v[:3],v[3:]) for k,v in dict(achille=(.075,.036,.012,.520,.285,.095),ulysse=(.030,.0135,.0062,.215,.102,.044),agamemnon=(.021,.0135,.0095,.165,.115,.082),menelas=(.130,.046,.013,.620,.265,.078),ajax=(.0080,.0060,.0050,.060,.042,.032),diomede=(.0140,.0080,.0052,.115,.064,.037),patrocle=(.034,.0155,.0066,.265,.122,.050),hector=(.0105,.0062,.0044,.078,.045,.029),paris=(.018,.0092,.0052,.150,.074,.035),enee=(.0100,.0066,.0050,.076,.046,.030)).items()}
IR=dict(achille=(.085,.150,.215),ulysse=(.090,.128,.130),agamemnon=(.080,.042,.018),menelas=(.090,.150,.180),ajax=(.075,.038,.017),diomede=(.092,.074,.032),patrocle=(.098,.062,.026),hector=(.082,.050,.023),paris=(.092,.090,.040),enee=(.068,.037,.018))
# barbe : force sur la peau, nombre de poils, longueur, menton plus long ; gris
BARBE=dict(ulysse=(1.,900,(.0045,.0085),.2,0.),agamemnon=(1.,1250,(.010,.019),1.1,.55),menelas=(1.,1150,(.0075,.0140),.5,0.),ajax=(1.,1100,(.0060,.0115),.35,0.),hector=(1.,1100,(.0055,.0105),.35,0.),enee=(1.,950,(.0045,.0085),.2,0.),achille=(0.,0,0,0,0),paris=(0.,0,0,0,0),diomede=(0.,0,0,0,0),patrocle=(0.,0,0,0,0))
FR=dict(achille=.022,ulysse=.020,agamemnon=.022,menelas=.022,ajax=.016,diomede=.020,patrocle=.018,hector=.018,paris=.014,enee=.018)
TENUE=dict(achille='tapparat',agamemnon='tapparat',hector='tapparat',ajax='tcuir',ulysse='tlin',paris='tlin',menelas='tbronze',diomede='tbronze',patrocle='tbronze',enee='tbronze')
P3.FRONT.update(FR)
for n in BARBE:P3.REGL[n]=dict(moyen=.42,nez_=.85,force=.95,barbe=BARBE[n][0],poil=CH[n],levre=(1.02,.94,.98))
def tenue(n):
    m=json.load(open(D+'hommes.json'));b=open(D+'hommes.bin','rb').read();L=lambda k:lire(m,b,TENUE[n]+k);p=(L('_p').reshape(-1,4)[:,:3]/32767*3.2)*K_+T0;f=L('_i0').reshape(-1,3).astype(int);f=f[(p[f][:,:,1].min(1)>1.10)];u,i=np.unique(f,return_inverse=True);return p[u],L('_n').reshape(-1,4)[u,:3]/127.,i.reshape(-1,3)
def tete(n):
    te=fabriquer(n);v=te['v'];Fq=B['f'];F=tri(Fq);no=nrm(v,F,*souder(v));g=np.random.default_rng(7);r=P3.visage(te,np.array(TEINT[n]),**P3.REGL[n]);L=r['L']
    # la chair : tête et cou, sans la mâchoire du dedans
    y=v[Fq][:,:,1];tt=(y.min(1)>1.440)&(abs(v[Fq][:,:,0]).max(1)<.118);uv0=depliage(te['vu']);P=dict(v=[],n=[],uv=[],id=[]);FF=[];k0=0
    def piece_(fq,uv):
        nonlocal k0
        f=tri(fq);u,i=np.unique(f,return_inverse=True);P['v'].append(v[u]);P['n'].append(no[u]);P['uv'].append(uv[u] if uv.ndim>1 else np.tile(uv,(len(u),1)));P['id'].append(u);FF.append(i.reshape(-1,3)+k0);k0+=len(u)
    fh=Fq[tt&~DEDANS];u_=uv0[fh][:,:,0];cr=(u_.max(1)-u_.min(1))>.5;piece_(fh[~cr],uv0);a=uv0.copy();a[:,0]=np.where(a[:,0]<.5,a[:,0]+1,a[:,0]);a[:,0]=np.minimum(a[:,0],.9995);piece_(fh[cr],a);piece_(Fq[DEDANS],np.array(PAL['gorge']));piece_(B['g_helper-tongue'],np.array(PAL['langue']))
    R={k:np.concatenate(a) for k,a in P.items()};Fs=np.concatenate(FF);ns=len(R['v']);k=np.isin(R['id'],np.unique(B['g_helper-tongue']));R['n'][k]=nrm(v,tri(B['g_helper-tongue']),*souder(v))[R['id'][k]];R['j'],R['w']=quatre(B['w'][R['id']])
    # le bas du cou rentre sous le buste
    ba=1-lis(R['v'][:,1],1.440,1.462);R['v']-=R['n']*(ba*.004)[:,None]
    # cils, dents, barbe : ils suivent la peau
    import assemble as As
    ci=cils2(te,g,n=30);nc_=len(ci['v']);ci['v']=ci['v'];dt=dents(te);mv=[dict(v=ci['v'],n=ci['n'],de=ci['de']),dict(v=dt['v'],n=dt['n'],de=dt['de'])]
    U=te['U'];fo,nb,Lb,bas,gris=BARBE[n];bb=None
    if nb:
        mb=r['mb']
        ym=L[152,1]
        def dens(c):
            b=bil(mb[...,None],(c[:,0]-X0)*E,(Y0-np.maximum(c[:,1],ym+.004))*E)[:,0];return np.clip(b*1.5-.10,0,1)*(1-lis(-c[:,1],-(ym-.006),-(ym-.030)))*lis(c[:,2],-.002,.020)
        fs=fh_=tri(fh);X,O,la,rac,de=barbe(v,no,fs,dict(f=dens,bouche=L[[13,14],1].mean(),nez=L[2,1],menton=ym),g,nb,Lb,bas=bas,larg=.0054 if Lb[1]<.012 else .0064,m=5)
        m=X.shape[1];S=len(X);T_,O_,La=cadre(X,O);t=np.linspace(0,1,m);w=la[:,None]*(.9+.1*t)*(1-.55*np.clip((t-.5)/.5,0,1));V_=np.stack([X-La*w[...,None]/2,X+La*w[...,None]/2],1).reshape(-1,3);N_=np.stack([norme(O_-La*.5),norme(O_+La*.5)],1).reshape(-1,3);nu=g.integers(0,64,S)[:,None];uv=np.stack([np.stack([(nu+.5-.48)/64+0*t,.12+.88*t+0*nu],-1),np.stack([(nu+.5+.48)/64+0*t,.12+.88*t+0*nu],-1)],1).reshape(-1,2);b0=np.arange(S)[:,None]*2*m+np.arange(m-1);b0=b0.ravel();f=np.r_[np.c_[b0,b0+1,b0+m],np.c_[b0+m,b0+1,b0+m+1]];c_=np.cross(V_[f[:,1]]-V_[f[:,0]],V_[f[:,2]]-V_[f[:,0]]);e_=(c_*N_[f].sum(1)).sum(1)<0;f[e_]=f[e_][:,[0,2,1]]
        dz=np.stack([U[e][rac] for e in FORMES],1);dz=np.repeat(dz,2*m,0);sh=np.repeat(g.uniform(.82,1.12,S),2*m)*np.tile(np.r_[.55+.5*t,.55+.5*t],S);gz=g.random(S)<gris*(.35+.65*np.exp(-(X[:,0,0]/.028)**2));bb=dict(v=V_,n=N_,uv=uv,f=f,de=dz,sh=np.clip(sh,0,1),z=np.repeat(np.where(gz,.91,.835),2*m));mv.append(bb);print(n,'barbe',S,'grise',gz.sum())
    De=np.stack([U[e][R['id']] for e in FORMES],1);Np=[]
    for e in FORMES:x=nrm(v+U[e],F,*souder(v));Np.append((x-no)[np.minimum(R['id'],len(no)-1)]*(R['id']<len(no))[:,None])
    Np=np.stack(Np,1);bo=(np.abs(De)>4e-5).any((1,2))|(np.abs(Np)>.03).any((1,2));DD=np.concatenate([De]+[q['de'] for q in mv]);NN=np.concatenate([Np]+[np.zeros_like(q['de']) for q in mv]);bo=np.r_[bo,np.concatenate([(np.abs(q['de'])>4e-5).any((1,2)) for q in mv])]
    cle=np.round(np.c_[DD.reshape(len(DD),-1)*2e4,NN.reshape(len(DD),-1)*50]).astype(int);li=np.where(bo)[0];_,pr,iv=np.unique(cle[li],axis=0,return_index=True,return_inverse=True);num=np.full(len(DD),-1);num[li]=iv.ravel();Dt,Nt=DD[li[pr]]/K_,NN[li[pr]];ec=np.abs(Dt).max((0,2))+1e-6;M=np.zeros(Dt.shape[:2]+(8,),'u1')+128;M[...,:3]=np.round(Dt/ec[None,:,None]*127)+128;M[...,3:6]=np.clip(np.round(Nt*64),-127,127)+128;assert len(M)<16384
    vi_=lambda a:np.where((a>=0)[:,None],np.c_[a%128,a//128,0*a,np.full(len(a),8)],0);o1=np.nan_to_num(creux(v,no,F,rayons=40,portee=.016,seuls=len(no)),nan=1.)
    t_=np.zeros((ns,4));t_[:,:2]=np.clip(R['uv'],0,1)*65535;t_[:,2]=.5*65535;k=R['id']<len(no);t_[k,3]=np.clip((o1[R['id'][k]]-.22)/.55,0,1)*65535
    vis=(R['v'][:,1]>1.53)[Fs].all(1);l0=np.r_[Fs[vis],simplifier(R['v'],R['n'],R['uv'],Fs[~vis],int((~vis).sum()*.5),bord=1)];l1=simplifier(R['v'],R['n'],R['uv'],l0,1900,bord=1);l2=simplifier(R['v'],R['n'],R['uv'],l1,430,bord=1);e0=np.zeros((0,3),int)
    Q=[dict(v=R['v'],n=R['n'],j=R['j'],w=R['w'],t=t_,vi=vi_(num[:ns]),lod=[l0,l1,l2])];a=ns;dur=lambda m:dict(j=np.tile([5,0,0,0],(m,1)),w=np.tile([255,0,0,0],(m,1)))
    # les cils : une matière de cheveu très sombre
    m=len(ci['v']);tc=np.zeros((m,4));tc[:,0]=30.5/64*65535;tc[:,1]=.10*65535;tc[:,2]=.5*65535;tc[:,:2]=np.array(PAL['gorge'])*65535;tc[:,3]=65535*.6;Q.append(dict(v=ci['v'],n=ci['n'],t=tc,vi=vi_(num[a:a+m]),lod=[ci['f'],e0,e0],**dur(m)));a+=m
    m=len(dt['v']);Q.append(dict(v=dt['v'],n=dt['n'],t=np.c_[dt['uv']*65535,np.full(m,.5*65535),dt['oc']*65535],vi=vi_(num[a:a+m]),lod=[dt['f'],dt['f'],e0],**dur(m)));a+=m
    o=np.array(te['O'][0][0])
    for sg in(1,-1):q,f_,uo=globe(o*[sg,1,1],te['O'][0][1]);nq=len(q);to=np.zeros((nq,4));to[:,0]=(.5+uo[:,0]/6)*65535;to[:,1]=(.5+uo[:,1]/6)*65535;to[:,2]=.56*65535;nn=norme(q-o*[sg,1,1]);Q.append(dict(v=q,n=nn,t=np.clip(to,0,65535),vi=np.tile([0,0,0,2],(nq,1)),lod=[f_,simplifier(q,nn,uo*0,f_,150,bord=1),simplifier(q,nn,uo*0,f_,40,bord=1)],**dur(nq)))
    if bb:
        m=len(bb['v']);f=bb['f'];nS=len(f)//2;s_=np.arange(len(f))%nS//(nb and 6) # une carte sur trois de loin
        Q.append(dict(v=bb['v'],n=bb['n'],t=np.c_[bb['uv']*65535,bb['z']*65535,bb['sh']*65535],vi=vi_(num[a:a+m]),lod=[f,f[s_%3==0],e0],**dur(m)))
    # les cheveux
    fc=tri(fh);fc=fc[(v[fc][:,:,1].min(1)>1.45)];C=ch.Crane(v,fc);H=ch.Tas(3);co=ch.Corps([(v,no,tri(Fq[(y.min(1)>.9)])),tenue(n)]);front=L[10,1]+FR[n]-.004;COUPES_H[n](C,co,np.random.default_rng(3),H,front)
    for l in range(3):
        h=V.meches(H.mailler(l));m=len(h['v']);q=dict(v=h['v'],n=h['n'],j=h['j'],w=h['w'],t=np.c_[h['uv']*65535,np.full(m,.86*65535),h['t'][:,1]],vi=h['vi'],lod=[e0,e0,e0]);q['lod'][l]=h['f'];Q.append(q);print(n,'cheveux',l,len(h['f']))
    n0=0;X={k:[] for k in('v','n','j','w','t','vi')};J=[[],[],[]]
    for q in Q:
        for k in X:X[k].append(q[k])
        for l in range(3):J[l].append(np.asarray(q['lod'][l]).astype(int).reshape(-1,3)+n0)
        n0+=len(q['v'])
    X={k:np.concatenate(a) for k,a in X.items()};J=[np.concatenate(x) for x in J];tt=np.concatenate([x.ravel() for x in J]);_,pr=np.unique(tt,return_index=True);od=tt[np.sort(pr)];ve=np.zeros(n0,int);ve[od]=np.arange(len(od));J=[ve[x] for x in J];X={k:a[od] for k,a in X.items()};N0=len(od);assert N0<40000,(n,N0)
    mg=[np.r_[v[ME['h1']],v[ME['h-1']]],np.r_[v[ME['b1']],v[ME['b-1']]]];fu=Fs[(R['uv'][Fs][:,:,1].max(1)<HT+.001)];te['nar']=NARINES[np.minimum(R['id'],len(NARINES)-1)];I_,_=P3.peindre(te,R['v'],fu,R['uv'],CH[n],mg,rendu=r);I_=np.asarray(I_)
    pv=(X['v']-T0)/K_;nq=np.zeros((N0,4),'i1');nq[:,:3]=np.round(norme(X['n'])*127);ho=(o-T0)/K_;print(n,'points',N0,[len(x) for x in J],'expressions',len(M),'oeil',ho.round(4),flush=True)
    return dict(p=np.round(pv/3.2*32767).astype('i2').ravel(),no=nq.ravel(),t=np.round(np.clip(X['t'],0,65535)).astype('u2').ravel(),j=X['j'].astype('u1').ravel(),w=np.clip(X['w'],0,255).astype('u1').ravel(),v=np.round(np.clip(X['vi'],-127,127)).astype('i1').ravel(),i=[x.astype('u2').ravel() for x in J],m=M.ravel()),dict(rig='h',sc=0,ton=[round(float(x),4) for x in TEINT[n]],meches=False,iris=IR[n],poils=[*CH[n][0],*CH[n][1]],levre=round(float((L[[13,14],1].mean()-T0[1])/K_),5),o=[round(float(x),5) for x in ho],n=N0,expr=[round(float(x),6) for x in ec],neuve=1),I_
if __name__=='__main__':
    noms=sys.argv[1:] or list(CH);from multiprocessing import get_context
    with get_context('fork').Pool(min(3,len(noms))) as po:Rz=dict(zip(noms,po.map(tete,noms)))
    Tj=json.load(open(D+'tetes.json'));b=open(D+'tetes.bin','rb').read();BB=bytearray();TN={'i2':'Int16Array','i1':'Int8Array','u2':'Uint16Array','u1':'Uint8Array'};IT={v:k for k,v in TN.items()};vus={}
    def met(a):
        while len(BB)%4:BB.append(0)
        o=[len(BB),int(a.size),TN[a.dtype.str[1:]]];BB.extend(a.tobytes());return o
    def copie(x):
        k=tuple(x)
        if k not in vus:vus[k]=met(np.frombuffer(b,IT[x[2]],x[1],x[0]))
        return vus[k]
    est=lambda x:isinstance(x,list) and len(x)==3 and isinstance(x[2],str)
    for k,t in Tj.items():
        h=k[2:]
        if k.startswith('H_') and h in Rz:A,z,I_=Rz[h];Tj[k]={**z,**{q:(met(a) if q!='i' else [met(x) for x in a]) for q,a in A.items()}};Image.fromarray(I_).save(D+f'tetes/{k}-peau.webp',quality=90,method=6);Image.open(D+'tetes/H_thetis-relief.webp').save(D+f'tetes/{k}-relief.webp',quality=90)
        else:
            for q,x in t.items():
                if est(x):t[q]=copie(x)
                elif isinstance(x,list) and x and est(x[0]):t[q]=[copie(y) for y in x]
    open(D+'tetes.bin','wb').write(bytes(BB));json.dump(Tj,open(D+'tetes.json','w'),separators=(',',':'));print('tetes.bin',round(len(BB)/1e6,2),'Mo')
