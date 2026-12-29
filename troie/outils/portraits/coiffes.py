# casques, chapeaux, voiles, fleurs et bijoux
sys.path.insert(0,'/home/user/game/troie/outils/canyon')
def tourner(v,ax,a):
    c,s=np.cos(a),np.sin(a);R_={'x':np.array([[1,0,0],[0,c,-s],[0,s,c]]),'y':np.array([[c,0,s],[0,1,0],[-s,0,c]])}[ax];return v@R_.T
def casque_(releve=30,haut=.80,recul=-.16,coul=(.62,.37,.16),rug=.26,criniere=(.55,.9,0.,.3),teinte=None,ech=8.9,long=1.15,fin=.0030):
    """casque corinthien relevé sur le front, cimier de crin poil par poil"""
    f=f'/tmp/vi/casque-{fin}.npz'
    if not os.path.exists(f):
        import casque as CQ;src=open(CQ.__file__).read().replace("S=np.minimum(np.minimum(S,cim),port)","S=np.minimum(S,port)");g={'__name__':'q'};exec(src,g);v,t=g['casque'](fin);np.savez(f,v=v,t=t)
    z=np.load(f);v=z['v'];v=np.stack([v[:,0],v[:,2],-v[:,1]],1)*ech;c0=np.array([0,.25,0.]);pos=lambda q:tourner((q-c0)*[1.0,1,1],'x',-np.radians(releve))+c0+np.array([0,T.ye+haut,.42+recul])
    maille('casque',B(pos(v)),z['t'],P.simple('bronzeC',coul,rug,1.,.012,3.2))
    r=T.r;n=24000;t=.98+2.95*r.random(n);k=np.clip((t-.95)/2.8,0,1);r0=np.interp(t,[0,.8,1.57,2.4,3.14,3.8,4.2],[.128,.136,.141,.135,.130,.150,.170])+.012;x=r.normal(0,.0085,n);h=(.066+.028*np.sin(np.pi*np.clip(k*1.02,0,1))+.030*k)*long*(.86+.2*r.random(n));q=np.linspace(0,1,14)[None,:];R_=r0[:,None]+h[:,None]*q;tt=t[:,None]+(.10+.34*k[:,None]**2)*q**1.7+r.normal(0,.02,(n,1))*q;X=x[:,None]*(1+1.3*q)+.0022*np.sin(q*9+t[:,None]*60)*q
    P_=np.stack([X,R_*np.sin(tt),R_*np.cos(tt)-.004],-1)*ech;P_=pos(P_.reshape(-1,3)).reshape(n,14,3);P_[:,:,1]-=.05*q**2*k[:,None];m=P.poil(*criniere) if teinte is None else P.crin(teinte);meches('cimier',B(P_),R0(14,.0060),m)
def revolution(prof,C,th,m,nom,ep=.03,sub=1):
    """prof : [(part de rayon, hauteur)] posé sur le tour de tête C"""
    V=[];ce=np.array([0,0,C[:,2].mean()]);N=len(th)
    for (a,h) in prof:V.append(np.stack([ce[0]+(C[:,0]-ce[0])*a,C[:,1]+h+0*a,ce[2]+(C[:,2]-ce[2])*a],1))
    V=np.concatenate(V);F=[(i*N+j,i*N+(j+1)%N,(i+1)*N+(j+1)%N,(i+1)*N+j) for i in range(len(prof)-1) for j in range(N)];q=maille(nom,B(V),F,m,sub=sub);q.modifiers.new('e','SOLIDIFY').thickness=ep;return V
def tour(y0,y1,n=96):
    v=T.v[(T.v[:,1]>T.ye+.25)&(T.v[:,1]<T.ye+.65)&(T.ore<.02)];a=abs(v[:,0]).max()+.05;z0,z1=v[:,2].min()-.05,v[:,2].max()+.045;zc=(z0+z1)/2;b=(z1-z0)/2
    th=np.linspace(-np.pi,np.pi,n,endpoint=False);return th,np.stack([a*np.sin(th),T.ye+y0+(y1-y0)*(1-np.cos(th))/2,zc+b*np.cos(th)],1)
def pilos(pts,coul=(.36,.24,.14),y0=.50,y1=.10,haut=1.12):
    th,C=tour(y0,y1);t=np.linspace(0,1,16);pr=[(1.05,-.045),(1.07,-.01),(1.045,.03)]+[(max(1.0*(1-u**2.3)**.56*(1-.06*u),.012),.05+haut*u) for u in t];
    dy=C[:,1].mean();C2=C.copy();revolution(pr,C2,th,P.simple('feutre',coul,.95,0.,.010,38,.5),'pilos',.05)
def petase(pts,coul=(.40,.27,.15)):
    th,C=tour(.60,.28);pr=[(1.95,-.10),(1.97,-.075),(1.80,-.01),(1.45,.0),(1.12,.0),(1.02,.06)]+[(max((1-u**2.4)**.5,.012),.10+.52*u) for u in np.linspace(0,1,12)];revolution(pr,C,th,P.simple('feutre',coul,.95,0.,.010,38,.5),'petase',.05);return C
def aile(base,s,l=1.35,coul=(.80,.78,.74)):
    """une aile de plumes, dressée vers l'arrière"""
    m=P.simple('plume',coul,.55,0.,.004,50,.4);V=[];F=[]
    for rg,(n,ll,w) in enumerate(((9,1.,.085),(8,.66,.075),(7,.40,.065))):
        for i in range(n):
            u=i/(n-1);a=np.radians(80-72*u);L_=l*ll*(1-.42*u);P_,Q=feuille(L_,w,.12,11,5);d=np.array([s*(np.cos(a)*.95+.12),np.sin(a),-.45*np.cos(a)-.1]);d=nor(d);la=nor(np.cross(np.array([-s*.25,.10,1.]),d));no=np.cross(d,la);o_=np.array(base)+np.array([s*.16*u,-.10*u,-.06*u])+np.array([0,0,1.])*.022*(rg*2+i%2);V.append(o_+P_[:,:1]*d+P_[:,1:2]*la+P_[:,2:]*no);F+=[tuple(x+len(P_)*(len(V)-1) for x in f) for f in Q]
    q=maille('aile',B(np.concatenate(V)),F,m,sub=1);q.modifiers.new('e','SOLIDIFY').thickness=.006
def voile(pts,coul=(.20,.05,.13),front=.98,ouv=62,bas=5.05,seed=3,marge=.05,evase=.35,rug=.8,velours=.4,d0=.26,d1=1.15):
    """un voile posé sur la chevelure, tombant sur les épaules ; fermé au sommet du crâne, il s'ouvre au-dessus du front"""
    from scipy.ndimage import gaussian_filter as GF
    ce=np.array([0,0,.42]);ytop=pts[:,1].max()+marge+.10;nt,ns,na=170,90,180;TA=np.linspace(0,2*np.pi,na,endpoint=False);a=np.arctan2(pts[:,0],pts[:,2]-ce[2])%(2*np.pi);rr=np.hypot(pts[:,0],pts[:,2]-ce[2]);Y=np.linspace(ytop-.05,bas,50);H=np.zeros((na,len(Y)));tv=T.v;ab=np.arctan2(tv[:,0],tv[:,2]-ce[2])%(2*np.pi);rb=np.hypot(tv[:,0],tv[:,2]-ce[2]);ec=lambda x,t:abs((x-t+np.pi)%(2*np.pi)-np.pi)
    for i,t in enumerate(TA):
        m=ec(a,t)<.09;p=pts[m];q=rr[m];mb=ec(ab,t)<.07;pb,qb=tv[mb],rb[mb]
        for j,y in enumerate(Y):
            k=abs(p[:,1]-y)<.09;kb=abs(pb[:,1]-y)<.07;H[i,j]=max(np.percentile(q[k],95) if k.sum()>4 else 0,qb[kb].max()+.06 if kb.any() else 0)
    H=np.maximum.accumulate(np.maximum(H,.15),axis=1);H=GF(H,(5,1.6),mode=('wrap','nearest'))+marge;V=np.empty((nt,ns,3));r=np.random.default_rng(seed);ph=r.random(6)*6.28
    RR=np.empty((na,ns));YY=np.empty((na,ns));yp=np.r_[ytop,Y]
    for i in range(na):
        h=np.r_[.0,H[i]];l=np.r_[0,np.cumsum(np.hypot(np.diff(yp),np.diff(h)))];u=np.linspace(0,l[-1],ns);RR[i]=np.interp(u,l,h);YY[i]=np.interp(u,l,yp)
    lire=lambda A,t,j:(lambda x:A[np.floor(x).astype(int)%na,j]*(1-x%1)+A[(np.floor(x).astype(int)+1)%na,j]*(x%1))((t%(2*np.pi))/(2*np.pi)*na)
    e=np.linspace(0,1,nt);O=np.radians(ouv)
    for j in range(ns):
        t=O+(2*np.pi-2*O)*e
        for _ in range(6):
            o=O*np.clip((ytop-lire(YY,t,j)-d0)/d1,0,1)**.55;t=o+(2*np.pi-2*o)*e
        yy=lire(YY,t,j);R_=lire(RR,t,j);w=S01(.8,2.6,ytop-yy);pl=sum(np.sin(t*f+ph[k]+.5*np.sin(yy*1.3+k))*g for k,(f,g) in enumerate(((9,.5),(17,.3),(29,.16))));R2=R_*(1+evase*.12*w)+(.035*S01(0,.25,R_)+.10*w)*pl+.03*S01(0,.2,R_)
        V[:,j]=np.stack([ce[0]+np.sin(t)*R2,yy,ce[2]+np.cos(t)*R2],1)
    q_=GF(V,(0,5,0),mode='nearest');w=S01(1.0,.35,ytop-V[:,:,1])[...,None];V=V*(1-w)+q_*w
    F=[(i*ns+j,(i+1)*ns+j,(i+1)*ns+j+1,i*ns+j+1) for i in range(nt-1) for j in range(ns-1)];q=maille('voile',B(V.reshape(-1,3)),F,P.simple('voile',coul,rug,0.,.003,70,velours),sub=1);q.modifiers.new('e','SOLIDIFY').thickness=.035;return V
def semis(C,th,ou_,fab,n,r,a0=-np.pi,a1=np.pi,mont=.0):
    for i in range(n):
        t=a0+(a1-a0)*(i+.5+.5*(r.random()-.5))/n;j=np.searchsorted(th,t)%len(th);o_=nor(np.array([np.sin(t),.15,np.cos(t)]));fab(C[j]+np.array([0,mont+(r.random()-.5)*.09,0])+o_*.03,o_,r)
def fleurs(pts,coul=(.80,.76,.72),coeur=(.72,.42,.06),n=26,y0=.80,y1=.45,feuil=(.06,.12,.035),gr=.105):
    r=T.r;th,C,_=anneau(pts,T.ye+y0,T.ye+y1,marge=.02);lv,lf,tv,tf=laurier(pts,T,r,y0,y1,20,.24,.055,mont=.9);maille('feuilles',B(lv),lf,P.simple('feuille',feuil,.5,0.,.003,30),sub=1);PV,PF,CV,CF=[],[],[],[]
    P_,Q=feuille(gr*1.15,gr*.52,.10,7,5)
    def fab(c,o_,r):
        a=nor(np.cross(o_,[0,1,.01]));b=np.cross(o_,a);s=.8+.45*r.random();g=r.random()*6
        for k in range(5):
            w=g+k*2*np.pi/5;d=nor(a*np.cos(w)+b*np.sin(w)+o_*.35);la=nor(np.cross(o_,d));no=np.cross(d,la);PF.extend(tuple(x+len(P_)*len(PV) for x in f) for f in Q);PV.append(c+s*(P_[:,:1]*d+P_[:,1:2]*la-P_[:,2:]*no*-1))
        t=np.linspace(0,np.pi,7);p=np.linspace(0,2*np.pi,10,endpoint=False);k0=len(CV)*70;CV.append(c+o_*.025+np.array([gr*.24*s*(np.sin(x)*np.cos(y)*a+np.sin(x)*np.sin(y)*b+np.cos(x)*o_*.7) for x in t for y in p]));CF.extend((k0+i*10+j,k0+(i+1)*10+j,k0+(i+1)*10+(j+1)%10,k0+i*10+(j+1)%10) for i in range(6) for j in range(10))
    semis(C,th,None,fab,n,r);maille('petales',B(np.concatenate(PV)),PF,P.simple('petale',coul,.6,0.,.002,40,.2),sub=1);maille('coeurs',B(np.concatenate(CV)),CF,P.simple('coeur',coeur,.8,0.,.01,120))
def boules(centres,ray,m):
    t=np.linspace(0,np.pi,13);p=np.linspace(0,2*np.pi,20,endpoint=False);U=np.array([[np.sin(x)*np.cos(y),np.cos(x),np.sin(x)*np.sin(y)] for x in t for y in p]);V=[];F=[]
    for k,(c,q) in enumerate(zip(centres,ray)):V.append(np.asarray(c)+U*q);F.extend((k*260+i*20+j,k*260+(i+1)*20+j,k*260+(i+1)*20+(j+1)%20,k*260+i*20+(j+1)%20) for i in range(12) for j in range(20))
    maille('boules',B(np.concatenate(V)),F,m)
def raisins(pts,y0=.74,y1=.45):
    r=T.r;lv,lf,tv,tf=laurier(pts,T,r,y0,y1,15,.40,.17,mont=.75);maille('vigne',B(lv),lf,P.simple('vigne',(.07,.13,.035),.5,0.,.008,18),sub=1);th,C,_=anneau(pts,T.ye+y0-.05,T.ye+y1,marge=.06);C_,R_=[],[]
    for t,g in((-1.15,1.),(-.72,.7),(1.02,1.),(.62,.75),(1.5,.8),(-1.6,.8)):
        j=np.searchsorted(th,t);o_=nor(np.array([np.sin(t),0,np.cos(t)]));a=nor(np.cross(o_,[0,1,0]))
        for k in range(int(30*g)):u=r.random();w=(1-u)*.17*g;C_.append(C[j]+o_*(.05+.09*r.random()*(1-u*.5))+a*r.normal(0,.55)*w+np.array([0,-.50*u*g,0]));R_.append(.043+.012*r.random())
    m,t,o_=P.mat('raisin');n=P.N(t);q=n('ShaderNodeBsdfPrincipled',{'Base Color':(.075,.012,.055,1),'Roughness':.28,'Subsurface Weight':.6,'Subsurface Scale':.05,'Coat Weight':.35});t.links.new(q.outputs[0],o_.inputs[0]);boules(C_,R_,m)
def boucles_oreilles(coul=(.90,.60,.22),perle=True,gr=1.):
    for s in(1,-1):
        m=(T.ore>.05)&(T.v[:,0]*s>0);p=T.v[m];q=p[p[:,1]<np.percentile(p[:,1],6)].mean(0);orr=P.simple('orB',coul,.2,1.,.0,10);boules([q+[s*.015,-.02,.015]],[.028*gr],orr)
        if perle:
            boules([q+[s*.02,-.20*gr,.015]],[.055*gr],P.simple('perle',(.75,.70,.62),.15,0.,0.,5));boules([q+[s*.018,-.05*gr-.02*i,.015] for i in range(5)],[.013]*5,orr)
        else:bpy.ops.mesh.primitive_torus_add(major_radius=.13*gr,minor_radius=.013,major_segments=64,location=B(q+np.array([s*.02,-.15*gr,.0])));t=bpy.context.object;t.rotation_euler=(np.pi/2,0,np.pi/2);bpy.ops.object.shade_smooth();t.data.materials.append(orr)
def epis(pts,coul=(.80,.55,.20),y0=.80,y1=.50):
    r=T.r;lv,lf,tv,tf=laurier(pts,T,r,y0,y1,34,.24,.028,mont=.42);m=P.simple('ble',coul,.55,.25,.004,40);maille('ble',B(lv),lf,m,sub=1);th,C,_=anneau(pts,T.ye+y0,T.ye+y1,marge=.02);n=2600;t=r.random(n)*2*np.pi-np.pi;j=np.searchsorted(th,t)%len(th);s=np.sign(t+1e-9);tg=nor(C[(j-(s*2).astype(int))%len(th)]-C[(j+(s*2).astype(int))%len(th)]);ou=np.stack([np.sin(t),0*t,np.cos(t)],1);d=nor(tg+ou*(.25+.2*r.random((n,1)))+np.array([0,1,0])*r.normal(0,.35,(n,1)));q=np.linspace(0,1,5)[None,:,None];meches('barbes',B(C[j][:,None]+d[:,None]*q*(.22+.14*r.random((n,1,1)))),R0(5,.0030),P.poil(.12,.5,0.))
