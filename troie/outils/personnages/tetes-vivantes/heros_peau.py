# heros_peau.py : la peau des héros, sans taches : la lumière peinte dans la photo s'efface, les rides, les pores et la barbe restent
import sys,json,os,subprocess,io;sys.path[:0]=['/tmp/mh2','/tmp/tete3d','/home/user/game/troie/outils/portraits/tetes3d']
import numpy as np;from heros_parlent import *;from scipy.ndimage import gaussian_filter as G;import reperer
lin=lambda s:np.where(s<=.04045,s/12.92,((s+.055)/1.055)**2.4);srgb=lambda l:np.where(l<=.0031308,l*12.92,1.055*np.maximum(l,1e-9)**(1/2.4)-.055)
SD=[70,63,105,66,107,55,65,52,53,46];SG=[336,296,334,293,300,276,283,282,295,285]
f=reperer.outils()[0];T=json.load(open(D+'tetes.json'));b=open(D+'tetes.bin','rb').read();vue=[]
for n in(sys.argv[1:] or [k for k in T if k.startswith('H_') and 'p' in T[k]]):
    I=Image.open(io.BytesIO(subprocess.check_output(['git','-C',D,'show',f'6564936:troie/donnees/tetes/{n}-peau.webp']))).convert('RGB');N=I.size[0];X=lin(np.asarray(I)/255.);p=lire(T,b,n,'p').reshape(-1,3)/32767*3.2;t=lire(T,b,n,'t').reshape(-1,4);F=np.frombuffer(b,'u2',T[n]['i'][0][1],T[n]['i'][0][0]).reshape(-1,3).astype(int);n0=T[n]['n0'];F=F[(F<n0).all(1)];uv=t[:,:2]/65535.;r=reperes(n,p,F,uv,f);q=r[0]
    T_,Bc,_=raster(uv*N,F,N);m=T_>=0;P=interp(T_,Bc,F,p);x,y,z=P[...,0],P[...,1],P[...,2];L=X@np.array([.3,.5,.2]);ec=np.zeros((N,N))
    def rond(c,a,b_,k=1.):return np.exp(-(((x-c[0])/a)**2+((y-c[1])/b_)**2)**2)*(z>c[2]-.03)*k
    for c in(q[468],q[473]):ec=np.maximum(ec,rond(c,.021,.014))
    for S in(SD,SG):c=q[S];ec=np.maximum(ec,rond(c.mean(0),np.ptp(c[:,0])*.62,np.ptp(c[:,1])*.8+.003))
    ec=np.maximum(ec,rond(q[[13,14]].mean(0),.030,.012));gy,gx=np.mgrid[0:N,0:N]/N;inter=(gx<.125)&(gy>.705);ok=m&~inter&(y>1.535)&(z>-.045)
    pe=ok&(ec<.1)&(y>q[1,1]-.004)&(y<q[10,1]-.004);med=np.median(X[pe],axis=0);lm=med@np.array([.3,.5,.2])
    bon=ok*(1-ec)*np.clip((L/lm-.30)/.25,0,1);w=np.maximum(G(bon,14),1e-3);Bs=np.stack([G(X[...,k]*bon,14)/w for k in range(3)],-1);lb=(Bs@np.array([.3,.5,.2]))/lm
    # au-dessus du nez, presque tout s'efface ; dans la barbe, seulement les taches pâles et grises
    haut=lisser(y,q[1,1]-.022,q[1,1]+.004);fo=ok*(.82*haut+.62*(1-haut)*np.clip((lb-.72)/.25,0,1))*np.clip((lb-.42)/.25,0,1)*(1-ec)*np.clip(w/.4,0,1);fo=G(fo,4);R=np.clip(med/np.maximum(Bs,1e-3),.55,1.9);teinte=R/(R@np.array([.3,.5,.2]))[...,None]
    Y=X*(1+fo[...,None]*(R-1));co=ok*(1-ec)*(1-haut)*.55*np.clip((lb-.35)/.2,0,1);Y=Y*(1+(G(co,4)[...,None])*(teinte-1)*(1-fo)[...,None])
    # une seule carnation : la couleur de la peau est la même partout, sans marbrures ; les rides et les pores restent, plus doux
    W=np.array([.3,.5,.2]);Ly=np.maximum(Y@W,1e-4);pea=ok*(1-ec)*np.clip((Ly/lm-.34)/.22,0,1);br=np.stack([G(X[...,k]*m,2.2) for k in(0,2)],-1);br=br[...,1]/np.maximum(br[...,0],1e-4)/(med[2]/med[0]);pea=pea*(haut+(1-haut)*.45)*np.clip((br-.42)/.25,0,1)
    b1=np.maximum(G(pea,12),1e-3);lg=np.log(Ly/lm);Lb=G(lg*pea,12)/b1;m5=np.maximum(G(pea,3.2),1e-3);Lm=G(lg*pea,3.2)/m5
    nl=.22*Lb+.46*(Lm-Lb)+.80*(lg-Lm);ch=med/lm;cY=Y/Ly[...,None];cY=cY*(1-.85*pea[...,None])+ch*.85*pea[...,None]
    g_=G(pea,1.2)*pea;Ln=lm*np.exp(lg*(1-g_)+nl*g_);Y=cY*Ln[...,None]
    fin=ok*(1-ec)*haut>.9;gain=float(np.clip(np.median((X@W)[pe])*1.10/np.median((Y@W)[pe]),.9,1.35));Y=np.where((ok|(~inter&m))[...,None],Y*gain,Y);T[n]['ton']=[round(float(v)*1.06,4) for v in med]
    # l'éclat : les teints que la lumière du portrait assombrissait remontent, un peu moins rouges ; cheveux et barbe ne bougent pas
    vise=np.array([2.15,1.,.62]);vise=vise/(vise@W);cible=(med/lm)*.65+vise*.35;cible=cible/(cible@W)*lm*max(1.,(.170/lm)**.62);fa=cible/med;Lz=Y@W;wp=G(np.clip((Lz/(lm*gain)-.34)/.30,0,1)*m,1.2)*(~inter);Y=Y*(1+wp[...,None]*(fa-1));T[n]['ton']=[round(float(v)*1.06,4) for v in cible]
    # le cou : un seul ton, celui du corps
    cou=G((m&~inter)*np.maximum(np.clip((L/lm-.40)/.2,0,1),(z>-.035)*(1-lisser(y,q[152,1]-.046,q[152,1]-.036))),2)*(1-lisser(y,q[152,1]-.034,q[152,1]-.016))*m;w2=np.maximum(G(m*1.,5),1e-3);de=np.clip(X/np.maximum(np.stack([G(X[...,k]*m,5)/w2 for k in range(3)],-1),1e-3),.90,1.10);Y=Y*(1-.92*cou[...,None])+np.array(T[n]['ton'])*de*.92*cou[...,None]
    # sous le menton, plus rien de la photo : ni barbe égarée, ni pli d'encolure
    nk=lisser(gy,.636,.662)*m*(~inter);dn=np.clip(de,.97,1.03);Y=Y*(1-nk[...,None])+np.array(T[n]['ton'])*dn*nk[...,None]
    # déborder autour de la planche : le noir du fond ne doit pas mordre sur le front
    from scipy.ndimage import distance_transform_edt as edt
    plein=m&((L>.004)|(edt(m)>5));loin_,(iy,ix)=edt(~plein,return_indices=True);bo_=(~plein)&(loin_<26)&~inter&(y_ if False else True);Y=np.where(bo_[...,None],Y[iy,ix],Y)
    # la raie, au milieu du front : rangée par rangée, la couleur des deux bords, prise un peu en retrait, se rejoint par-dessus le vide
    c0=N//2
    for r_ in range(int(.02*N),int(.17*N)):
        g=np.where(plein[r_,:c0])[0];d=np.where(plein[r_,c0:])[0]
        if not len(g) or not len(d):continue
        a_,b_=g[-1],c0+d[0]
        if b_-a_>.30*N:continue
        e_=int(.006*N);A=Y[max(0,r_-2):r_+3,a_-4*e_:a_-e_].mean((0,1));B=Y[max(0,r_-2):r_+3,b_+e_:b_+4*e_].mean((0,1));xs=np.arange(a_-e_,b_+e_+1);u=np.clip((xs-a_)/max(1,b_-a_),0,1)[:,None];Y[r_,xs]=(A*(1-u)+B*u)*(1+.05*np.sin(xs*1.7)[:,None]*(A.sum()<med.sum()*.5))
    r1=int(.17*N);a_=int(c0-.012*N);b_=int(c0+.012*N);print('pointe',n,[round(float(v),3) for v in Y[int(.13*N),c0-8:c0+9:4]@W])
    # au-dessus du front, les reflets de la photo sur les cheveux faisaient des éclats couleur de peau entre les mèches
    po=np.array(T[n]['poil']);Lp=max(float(po@W),.006)*1.3;La=np.maximum(Y@W,1e-5);hc=(1-lisser(gy,.080,.098))*(~inter)*(La>Lp);Y=Y*(1-hc[...,None])+(po/(po@W))*(Lp*(La/Lp)**.45)[...,None]*hc[...,None]
    # Hector portait son casque sur le portrait : l'ombre du bord restait en trait sombre au-dessus des sourcils ; le front descend jusqu'à eux
    if n=='H_hector':
        k=N/768;bx=(180+np.array([30,60,130,200,240,330,430,520,620,700,760,850,900,980,1080,1200,1330,1420,1500,1590])/4)*k;by=(150+np.array([222,222,222,206,194,174,160,158,160,166,166,166,162,158,156,158,168,196,222,222])/4)*k
        haut_=int(173*k);bas=np.interp(np.arange(N),bx,by,left=0,right=0);r_=np.arange(N)[:,None];ma=np.clip((r_-haut_)/(6*k),0,1)*np.clip((bas[None]-r_)/(3*k)+.5,0,1)*m;ma=G(ma,.7*k);mi=np.clip(2*haut_-np.arange(N),0,N-1);mi=np.where((np.arange(N)>haut_)&(np.arange(N)<haut_+40*k),mi,np.arange(N));Y=Y*(1-ma[...,None])+Y[mi]*ma[...,None]
    O=(np.clip(srgb(Y),0,1)*255).round().astype('u1');Image.fromarray(O).save(D+f'tetes/{n}-peau.webp',quality=92,method=6);print(n,np.round(med,3),T[n]['ton'],flush=True)
    if len(vue)<4:vue.append(np.hstack([np.asarray(I.resize((512,512))),np.asarray(Image.fromarray(O).resize((512,512)))]))
json.dump(T,open(D+'tetes.json','w'),separators=(',',':'),ensure_ascii=False)
Image.fromarray(np.vstack(vue)[::1]).save('/tmp/vues/Y.jpg',quality=90)
