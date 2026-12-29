# coiffures, barbes, coiffes et vêtements, réglables d'un personnage à l'autre
plein=lambda p,x:np.full(len(p),float(x))
# sous un casque ou un chapeau, seuls les cheveux du bas poussent
sous=lambda m,bas:m if bas is None else (lambda p:m(p)*(p[:,1]-T.ye<bas-.25*S01(.6,-.4,p[:,2])))
def cheveux(n=76000,ng=900,L=(1.9,.6),vol=(.05,.17),frise=.062,boucle=1.25,serre=.86,ecart=.013,fou=.008,court=.28,front=.86,montee=.75,recul=.9,debut=(.08,.34),evase=.05,k=32,inertie=.66,masque=None,vent=0.,raie=1.2,nuque=-.62,ras=0.,colle=0.,bas=None,degage=1.,zf=1.45):
    r=T.r;m=masque or T.crane(front=front,nuque=nuque);m=sous(m,bas)
    def ch(p,nn,t):
        x=p[:,0];a=np.stack([x*raie,plein(p,montee),(p[:,2]-zf)*recul],1);b=np.stack([np.sign(x)*evase*(1-t)+vent*t,plein(p,-1),plein(p,-.05)],1);w=S01(debut[0],debut[1],plein(p,t))[:,None];b=b+np.stack([np.where(x>0,1,-1)*degage*1.6*S01(.80,.55,abs(x))*S01(.55,.85,p[:,2])*S01(.75,.45,p[:,1]-T.ye),0*x,0*x],1);return nor(a)*(1-w)+b*w
    gp,gn=T.semer(m,ng);l=L[0]+L[1]*r.random(ng);hz=vol[0]+vol[1]*r.random(ng);g=T.pousser(gp,gn,l,k,ch,lambda t:hz*min(1,t*7)*(1-.45*t)+.02,inertie,ras,colle);pp,_=T.semer(m,n);return T.enfants(g,gp,pp,frise=frise,boucle=boucle,serre=serre,ecart=ecart,fou=fou,court=court)
def boucles(n=90000,ng=1500,L=(.42,.25),vol=(.04,.12),frise=.052,boucle=2.6,front=.78,nuque=-.58,serre=.62,bas=None,colle=.75,avant=.55,**a):
    # boucles courtes des jeunes gens et des guerriers : elles partent du sommet et suivent le crâne
    r=T.r;m=sous(T.crane(front=front,nuque=nuque,temple=.45),bas);K=np.array([.08,T.yt,-.05]);ph=r.random(3)*6.28
    def ch(p,nn,t):
        d=p-K;d[:,2]*=np.where(d[:,2]>0,avant,1.);d[:,1]-=.35;d=nor(d);d-=nn*(d*nn).sum(1,keepdims=True)*.85;s_=np.stack([np.sin(p[:,1]*7+p[:,2]*5+ph[0]),np.sin(p[:,0]*6+p[:,2]*4+ph[1]),np.cos(p[:,0]*7+p[:,1]*5+ph[2])],1);return nor(d)+s_*.65
    gp,gn=T.semer(m,ng);l=(L[0]+L[1]*r.random(ng))*(1-.55*S01(1.0,1.45,gp[:,2]));hz=.02+vol[0]+vol[1]*r.random(ng);g=T.pousser(gp,gn,l,22,ch,lambda t:hz*np.sin(np.pi*min(1,.12+t*.72))+.015,.55,.45,colle);pp,_=T.semer(m,n);return T.enfants(g,gp,pp,frise=frise,boucle=boucle*1.25,serre=serre,ecart=.010,fou=.007,court=.25,**a)
def barbe(n=42000,ng=620,L=(.38,.80),vol=(.03,.12),frise=.05,boucle=1.9,ecart=.010,joue=0.,mous=True,Lm=(.40,.14),serre=.85,cou=.30,nm=7500):
    r=T.r;m=T.machoire(mous=False,joue=joue,cou=cou)
    def ch(p,nn,t):x=p[:,0];return np.stack([np.sign(x)*.12-x*.35*t,plein(p,-1),plein(p,.45*(1-t)-.05*t)],1)
    gp,gn=T.semer(m,ng);cy=S01(T.ym+.25,T.yc,gp[:,1]);l=(L[0]+L[1]*cy)*(.8+.4*r.random(ng));hz=vol[0]+vol[1]*r.random(ng);g=T.pousser(gp,gn,l,24,ch,lambda t:hz*min(1,t*6)+.012,.66);pp,_=T.semer(m,n);b=T.enfants(g,gp,pp,frise=frise,boucle=boucle,serre=serre,ecart=ecart,fou=.008,court=.3)
    if not mous:return b,None
    def ms(p):d=T.k.query(p)[1];x=abs(p[:,0]);h=T.ym+.17-.30*np.clip(x-.10,0,1);return (abs(p[:,1]-h)<.055+.02*(x<.2))*(x<.34)*(x>.012)*(T.lev[d]<.35)*(p[:,2]>1.)
    def cm(p,nn,t):x=p[:,0];return np.stack([np.sign(x)*(1.-.45*t),-.42-.9*t+0*x,plein(p,.10-.25*t)],1)
    ng=70;gp,gn=T.semer(ms,ng);g=T.pousser(gp,gn*.25+np.array([0,-.3,.2]),Lm[0]+Lm[1]*r.random(ng),16,cm,lambda t:.03+.03*np.sin(3.1*t),.45);pp,_=T.semer(ms,nm);return b,T.enfants(g,gp,pp,frise=.018,boucle=1.5,serre=.7,ecart=.008,fou=.006,court=.35)
def poser(h,b,mo,so,coul,sourc=None,fin=1.):
    m=P.poil(*coul)
    if h is not None:meches('cheveux',B(h),R0(h.shape[1],.0034*fin),m)
    if b is not None:meches('barbe',B(b),R0(b.shape[1],.0034),m)
    if mo is not None:meches('moustache',B(mo),R0(mo.shape[1],.0034),m)
    meches('sourcils',B(so),R0(so.shape[1],.0018 if globals().get('SEXE')=='f' else .0021),P.poil(*(sourc or coul)))
def normales():
    F4=np.array([list(p.vertices) for p in o.data.polygons if len(p.vertices)==4]);no=np.empty(len(T.v)*3,'f4');o.data.vertices.foreach_get('normal',no);no=no.reshape(-1,3);return F4,np.stack([no[:,0],no[:,2],-no[:,1]],1)
def toile(masque,sens,coul,ep=.07,amp=.075,epais=.03,seed=3,rug=.85,grain=60,freq=(2.6,.45),bord=.05,velours=.3):
    F4,no=normales();dv,df=drape(T.v,no,F4,masque,sens,ep,amp,freq,seed,bord);q=maille('toile',B(dv),df,P.simple('laine',coul,rug,0.,.004,grain,velours));q.modifiers.new('e','SOLIDIFY').thickness=epais;return dv
# les vêtements : l'épaule gauche, les deux épaules (cape), la poitrine
ep_g=lambda v:np.minimum(v[:,0]-.42+.55*(6.45-v[:,1])*(v[:,2]>.0)+.25*(v[:,2]<=0),6.62-v[:,1])
def cape_(v):x=abs(v[:,0]);return np.maximum(np.minimum(x-.62-.25*(6.3-v[:,1]),6.60-v[:,1]),np.minimum(6.70-v[:,1],.10-v[:,2]))
def cuirasse(coul=(.58,.34,.14),rug=.30,orn=(.86,.58,.24),col=6.30,ouv=.55):
    """le bronze moulé sur la poitrine, ses bourrelets et ses épaulières"""
    F4,no=normales();v=T.v;x=abs(v[:,0]);en=col-.62*np.exp(-(x/ouv)**2.6)*(v[:,2]>.15)-.10*(v[:,2]<=.15);d=np.minimum(en-v[:,1],1.02-x);F,mel=couper(F4,d);p,nn,dd=mel(v),nor(mel(no)),mel(d)
    h=.060+.045*np.exp(-((dd-.045)/.030)**2)+.018*np.exp(-((dd-.135)/.016)**2);q=p+nn*h[:,None];o_=maille('cuirasse',B(q),F,P.simple('bronze',coul,rug,1.,.004,9));o_.modifiers.new('e','SOLIDIFY').thickness=.05
    # épaulières
    for s in(1,-1):
        dl=np.minimum(.24-abs(v[:,0]*s-.80),np.minimum(6.9-v[:,1],v[:,1]-(5.62+.3*(v[:,2]<.1))));dl=np.where(v[:,2]>-.5,dl,-1);dl=np.where(v[:,0]*s>0,dl,-1);F,mel=couper(F4,dl)
        if not len(F):continue
        e=mel(dl);h=.13+.03*np.exp(-((e-.03)/.022)**2);o_=maille('épaulière',B(mel(v)+nor(mel(no))*h[:,None]),F,P.simple('bronze2',coul,rug*.95,1.,.004,9));o_.modifiers.new('e','SOLIDIFY').thickness=.05
def bandeau(pts,y0=.74,y1=.42,haut=.105,coul=(.90,.60,.22),rug=.22,marge=.0,metal=1.,frise=True):
    th,C,_=anneau(pts,T.ye+y0,T.ye+y1,marge=marge,n=360);m=11;V_=[];
    for i in range(len(th)):
        ou=nor(np.array([np.sin(th[i]),.0,np.cos(th[i])]));w=np.linspace(-1,1,m);e=.012*(1-w**8)+.010*np.exp(-((abs(w)-.86)/.09)**2)+(.007*(.5+.5*np.sin(th[i]*46+3.1*np.sin(w*3)))*(abs(w)<.62) if frise else 0);V_.append(C[i]+ou*e[:,None]+np.array([0,1,0])*(w*haut/2)[:,None])
    N=len(th);F=[(i*m+j,((i+1)%N)*m+j,((i+1)%N)*m+j+1,i*m+j+1) for i in range(N) for j in range(m-1)];q=maille('bandeau',B(np.concatenate(V_)),F,P.simple('or',coul,rug,metal,.002,18));q.modifiers.new('e','SOLIDIFY').thickness=.02
def sur(dv,x,y):
    k=np.argsort(np.hypot(dv[:,0]-x,dv[:,1]-y)+(dv[:,2]<0)*9)[:12];return dv[k][dv[k][:,2].argmax()]+[0,0,.04]
def duvet(n=9000,L=.035):
    p,nn=T.semer(T.machoire(cou=.16),n);n=len(p);t=np.linspace(0,1,5)[None,:,None];d=nor(nn*.55+np.array([0,-1.,.1])+T.r.normal(0,.25,(n,3)));return p[:,None]+d[:,None]*t*(L*(.5+.8*T.r.random(n)))[:,None,None]
def fibule(p,r_=.13,coul=(.90,.60,.22)):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=48,ring_count=24,radius=1,location=B(np.array(p,float)));e=bpy.context.object;d=B(nor(np.array([.25,.35,1.])));e.scale=(r_,r_,r_*.42);e.rotation_euler=M.Vector(d).to_track_quat('Z','Y').to_euler();bpy.ops.object.shade_smooth();e.data.materials.append(P.simple('or',coul,.24,1.,.006,30));bpy.ops.mesh.primitive_torus_add(major_radius=r_*1.05,minor_radius=r_*.16,major_segments=64,location=B(np.array(p,float)));t=bpy.context.object;t.rotation_euler=e.rotation_euler;bpy.ops.object.shade_smooth();t.data.materials.append(e.data.materials[0])
