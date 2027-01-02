# mettre.py nom … : range les têtes finies dans donnees/tetes.bin, tetes.json et tetes/*.webp du jeu
import sys,json,os;sys.path.insert(0,'/tmp/tete3d')
from peindre import *;from persos import PERSOS;import fast_simplification as fs
J='/home/user/game/troie/donnees/'
def allege(n,cible):
    # la même coque avec moins de triangles, sur la même planche
    import peindre;h=np.load(f'/tmp/tete3d/r/{n}-coque.npz');P_,F_=fs.simplify(h['p'].astype('f4'),h['f'].astype('i4'),target_count=cible);s=f'/tmp/tete3d/r/{n}-coque.npz';d={k:h[k] for k in h.files};d.update(p=P_,f=F_);t=f'/tmp/tete3d/r/{n}~l-coque.npz';np.savez(t,**d);M=nappe(n+'~l');os.remove(t);return M
def nuque(L):
    # l'arrière du cou descend jusque sous l'habit : plus de jour entre la tête et le corps
    p=L['p'];u=np.unique(np.round(p*20000).astype('i8'),axis=0,return_inverse=True)[1].ravel();N=[];A={k:[] for k in('p','n','uv','j','w','v')};o=len(p);f2=[]
    for F in L['f']:
        e={};F=np.asarray(F)
        for f in F:
            for a,c in((0,1),(1,2),(2,0)):e.setdefault(tuple(sorted((u[f[a]],u[f[c]]))),[]).append((f[a],f[c]))
        B=[v[0] for v in e.values() if len(v)==1 and p[v[0][0],1]<1.606 and p[v[0][1],1]<1.606 and p[v[0][0],2]<.004 and p[v[0][1],2]<.004 and min(p[v[0][0],1],p[v[0][1],1])>1.503];G=[];M={}
        def pt(a,k):
            if (a,k) not in M:
                q=p[a].copy();t=(.5,1.)[k];y=1.492;q[1]=q[1]+(y-q[1])*t;d=max(p[a,1]-1.52,0);q[0]*=1+t*d*.9;q[2]-=t*t*d*.22;M[a,k]=o+len(A['p']);A['p'].append(q);nn=L['n'][a]*[1,.2,1];A["n"].append(nn/(np.linalg.norm(nn)+1e-9));A['uv'].append(L['uv'][a]);A['j'].append([3,4,5,0] if k else L['j'][a]);A['w'].append([150,105,0,0] if k else L['w'][a]);A['v'].append([0,0,0,0])
            return M[a,k]
        for a,c in B:a1,c1,a2,c2=pt(a,0),pt(c,0),pt(a,1),pt(c,1);G+=[(c,a,a1),(c,a1,c1),(c1,a1,a2),(c1,a2,c2)]
        f2.append(np.concatenate([F,np.array(G,int).reshape(-1,3)]))
    if not A['p']:return L
    for k in A:L[k]=np.concatenate([L[k],np.array(A[k])])
    L['f']=f2;return L
def empaqueter(n):
    from persos import PERSOS;O=PERSOS[n];z=np.load(f'/tmp/tete3d/r/{n}-tete.npz');lots=[dict(p=z['p'],n=z['n'],uv=z['uv'],j=z['j'],w=z['w'],v=z['v'],f=[z['i0'],z['i1'],z['i2']],c=0)];f=str(z['rig'])=='f';b0=1.44 if f else 1.49
    if not f:lots[0]=nuque(lots[0])
    from parures import cercle,serrer;ce=cercle(n)
    if not O.get('sans'):
        for l,c in enumerate((None,1500,520)):
            M=nappe(n) if c is None else allege(n,c);p=M['p'];p=serrer(p,ce) if ce else p;h=lisser(p[:,1],b0+.02,b0+.13);J_=np.tile([5,4,3,0],(len(p),1));W=np.zeros((len(p),4));W[:,0]=h;W[:,1]=(1-h)*.6;W[:,2]=(1-h)*.4;W=np.round(W*255);W[:,0]+=255-W.sum(1);v=np.zeros((len(p),4));ba=float(M['h']['bas']);v[:,0]=np.clip((z['o'][1]+.02-p[:,1])/.18,0,1)**1.3*127*O.get('souple',1.);v[:,3]=5;e=np.zeros((0,3),int);F=[e,e,e];F[l]=M['i0'];rd=p-np.array([0,1.70,-.02]);rd[:,1]*=.55;rd/=np.linalg.norm(rd,axis=1,keepdims=True)+1e-9;nn=.55*M['n']+.45*rd;nn/=np.linalg.norm(nn,axis=1,keepdims=True)+1e-9;lots.append(dict(p=p,n=nn,uv=M['uv'],j=J_,w=W,v=v,f=F,c=1))
    from parures import parure,ZU,ZV,ZW,ZH;M0=None if O.get('sans') else nappe(n);g=parure(n,M0)
    if g:
        (p,F,uv),T_=g;W=np.zeros((len(p),4));W[:,0]=255;q=normales(p,F);e=np.zeros((0,3),int);lots.append(dict(p=p,n=q,uv=uv,j=np.tile([5,4,3,0],(len(p),1)),w=W,v=np.zeros((len(p),4)),f=[F,F,F[::1]],c=2));fm=f'/tmp/tete3d/r/{n}-meches.png'
        if O.get('sans'):A=np.zeros((1024,1024,4),'u1');A[...,3]=255
        else:A=np.asarray(Image.open(fm)).copy()
        k=T_.max(-1)>0;Z_=A[ZV:ZV+ZH,ZU:ZU+ZW];Z_[k]=np.c_[np.clip(srgb(T_[k]),0,1)*255,np.full(k.sum(),255)].round().astype('u1');Image.fromarray(A).save(fm)
    N0=0;R={k:[] for k in('p','no','t','j','w','v')};I=[[],[],[]]
    for L in lots:
        N=len(L['p']);R['p'].append(np.round(L['p']/3.2*32767).astype('i2'));R['no'].append(np.c_[np.round(L['n']*127),np.zeros(N)].astype('i1'));t=np.zeros((N,4));t[:,:2]=np.clip(L['uv'],0,1)*65535;t[:,2]=65535 if L['c'] else 32768;t[:,3]=65535 if L['c']==2 else 0;R['t'].append(np.round(t).astype('u2'));R['j'].append(L['j'].astype('u1'));R['w'].append(L['w'].astype('u1'));R['v'].append(np.round(L['v']).astype('i1'))
        for l in range(3):I[l].append(L['f'][l]+N0)
        N0+=N
    return N0,len(lots[0]['p']),{k:np.concatenate(v) for k,v in R.items()},[np.concatenate(i).astype('u2').ravel() for i in I],z
def reparer(d,b):
    # les niveaux de détail lointains ont leurs propres sommets : sans normale, la carte graphique les peint en noir
    T={'Int16Array':'i2','Int8Array':'i1','Uint16Array':'u2','Uint8Array':'u1'};lire=lambda q:np.frombuffer(b,T[q[2]],q[1],q[0]).copy()
    for k,e in d.items():
        if 'no' not in e:continue
        no=lire(e['no']).reshape(-1,4);p=lire(e['p']).reshape(-1,3).astype(float);nul=(no[:,:3]==0).all(1)
        if not nul.any():continue
        u=np.unique(p.astype('i8'),axis=0,return_inverse=True)[1].ravel()
        for q in e['i']:
            F=lire(q).reshape(-1,3);S=np.unique(F);S=S[nul[S]]
            if not len(S):continue
            fn=np.cross(p[F[:,1]]-p[F[:,0]],p[F[:,2]]-p[F[:,0]]);A=np.zeros((u.max()+1,3))
            for c in range(3):np.add.at(A,u[F[:,c]],fn)
            v=A[u[S]];l=np.linalg.norm(v,axis=1,keepdims=True);v=np.where(l>1e-6,v/np.maximum(l,1e-9),[0,0,1.]);no[S,:3]=np.round(v*127).astype('i1');nul[S]=False
        o,n,_=e['no'];b[o:o+n]=no.tobytes()
def mettre(noms,D_=J):
    d=json.load(open(D_+'tetes.json'));b=bytearray(open(D_+'tetes.bin','rb').read());cles=[k for k in d if not k.startswith('H_')];
    if any(k.startswith('H_') for k in d):
        deb=min(d[k]['p'][0] for k in d if k.startswith('H_') and 'p' in d[k]);anc={k:d.pop(k) for k in list(d) if k.startswith('H_')};vieux=bytes(b);b=b[:deb]
    else:anc={};vieux=b''
    TY={'Int16Array':2,'Int8Array':1,'Uint16Array':2,'Uint8Array':1}
    def pose(x):
        while len(b)%4:b.append(0)
        o=len(b);b.extend(x.tobytes());return [o,int(x.size),{'i2':'Int16Array','i1':'Int8Array','u2':'Uint16Array','u1':'Uint8Array'}[x.dtype.str[1:]]]
    for k,e in anc.items():
        if k[2:] in noms:continue
        if 'p' not in e:d[k]=e;continue # une femme de la campagne : sa tête est dans nymphes.bin
        def rec(q):o,n,c=q;return pose(np.frombuffer(vieux,{'Int16Array':'i2','Int8Array':'i1','Uint16Array':'u2','Uint8Array':'u1'}[c],n,o))
        for q in('p','no','t','j','w','v'):e[q]=rec(e[q])
        e['i']=[rec(q) for q in e['i']];d[k]=e
    for n in noms:
        N,n0,R,I,z=empaqueter(n);cv=len(N*[0])>n0;d['H_'+n]=dict(rig=str(z['rig']),sc=0,ton=[round(float(x),4) for x in z['ton']],meches=bool(cv),n=N,n0=n0,o=[round(float(x),4) for x in z['o']],**{k:pose(R[k]) for k in('p','no','t','j','w','v')},i=[pose(i) for i in I])
        Image.open(f'/tmp/tete3d/r/{n}-peau.png').save(D_+f'tetes/H_{n}-peau.webp',quality=86,method=6)
        if cv and PERSOS[n].get('sans'):d['H_'+n]['poil']=[.45,.27,.08]
        elif cv:mc=np.asarray(Image.open(f'/tmp/tete3d/r/{n}-meches.png')).astype('f4');u8=(nappe(n)['uv']*1023).astype(int);c_=mc[u8[:,1],u8[:,0]];d['H_'+n]['poil']=[round(float(x),4) for x in lin(c_[c_[:,3]>120][:,:3]/255).mean(0)]
        if cv:Image.open(f'/tmp/tete3d/r/{n}-meches.png').save(D_+f'tetes/H_{n}-meches.webp',quality=80,method=6,exact=True)
        rl=D_+f"tetes/{z['base'] if 'base' in z.files else 'm13'}-relief.webp"
        r=np.asarray(Image.open(rl).convert('RGB')).astype('f4');u=np.linspace(0,1,385)[:-1]+1/768;x=np.linspace(0,1,4001);iu=np.interp(u,plier(x,.5,.17,2.1),x);iv=np.interp(u,plier(x,.33,.17,1.2),x);U,V=np.meshgrid(iu,iv);H=r.shape[0];rf=bil(r,(U*H).ravel(),(V*H).ravel()).reshape(384,384,3);pw=f'/tmp/tete3d/r/{n}-paup.npy';mw=np.asarray(Image.fromarray(np.load(pw).astype('f4')).resize((384,384),Image.BILINEAR))[...,None] if os.path.exists(pw) else 0.;rf=rf*(1-mw)+np.array([128.,128.,255.])*mw;Image.fromarray(np.clip(rf,0,255).round().astype('u1')).save(D_+f'tetes/H_{n}-relief.webp',quality=82,method=6);print(n,N,[len(i)//3 for i in I],[os.path.getsize(D_+f'tetes/H_{n}-{q}.webp')//1024 for q in(('peau','relief','meches') if cv else('peau','relief'))],'Ko',flush=True)
    reparer(d,b)
    open(D_+'tetes.bin','wb').write(b);json.dump(d,open(D_+'tetes.json','w'),separators=(',',':'));print('tetes.bin',round(len(b)/1e6,2),'Mo')
if __name__=='__main__':mettre(sys.argv[1:])
