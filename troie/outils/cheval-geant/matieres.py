# les matières : planches de pin et de chêne clouées comme une coque, bronze martelé, étoffe teinte, chanvre, ivoire
import numpy as np, pieces as K
doux=K.doux;V3=K.V3
def hz(*a): # hasard stable
    s=0.
    for k,x in zip((12.9898,78.233,37.719,4.581,91.7),a):s=s+np.asarray(x,float)*k
    s=np.sin(s)*43758.5453;return s-np.floor(s)
def bruit(p):
    i=np.floor(p);f=p-i;f=f*f*(3-2*f);r=0.
    for a in(0,1):
        for b in(0,1):
            for c in(0,1):r=r+(f[:,0] if a else 1-f[:,0])*(f[:,1] if b else 1-f[:,1])*(f[:,2] if c else 1-f[:,2])*hz(i[:,0]+a,i[:,1]+b,i[:,2]+c)
    return r
def fbm(p,n=3):
    s=0;k=.5
    for _ in range(n):s=s+k*bruit(p);p=p*2.03+7.1;k*=.5
    return s/(1-.5**n)
lin=lambda *c:(np.array(c)/255.)**2.2
TONS=np.array([lin(134,92,56),lin(112,76,46),lin(150,109,70),lin(94,63,39),lin(126,94,66),lin(104,74,50)])*.92
def bois(u,t,g,larg,pas=(.42,.66),clous=.205,fente=1.,seed=0,p=None,ny=None,noir=0):
    """u : numéro de planche (réel) ; t : le long du fil ; g : côté ; larg : largeur d'une planche"""
    k=np.floor(u);f=u-k;r=hz(k,g,seed);L=pas[0]+(pas[1]-pas[0])*r;d=hz(k,g,seed+3)*L;j=np.floor((t+d)/L);tj=(t+d)-j*L;r2=hz(k,j,g+seed*7.3);r3=hz(j,k,seed+g*3.1)
    x=np.minimum(f,1-f)*larg;e=np.minimum(tj,L-tj);b=np.minimum(x,e) # au bord le plus proche
    q=np.c_[(f-.5)*larg*9+r2*50,t*2.2+r3*30,k*3.7+seed];fil=fbm(np.c_[(f+(bruit(q)-.5)*.9)*larg*230+r2*90,t*4.5+r3*17,k*1.3+j],3);veine=.5+.5*np.sin((f*larg*150+3.2*bruit(q*1.7)+r2*9)*2.2)
    h=(r2-.5)*.0052-.50*((f-.5)*larg)**2/.30+.0010*(fil-.5)+.0005*veine
    fe=np.exp(-(x/.0021)**2)+np.exp(-(e/.0018)**2);h=h-.0075*np.minimum(1,fe)*fente-.0022*np.exp(-(b/.0060)**2)
    # le bois se fend au bout des planches
    ci=np.exp(-(np.abs((f-.30-.4*hz(k,j,9))*larg+.004*np.sin(t*40+r2*9))/.0011)**2)*np.exp(-(e/.055)**2)*(r3>.45);h=h-.0032*ci
    c=TONS[(r3*5.99).astype(int)]*(.72+.56*r2)[:,None];c=c*(.70+.46*fil+.16*veine)[:,None];gris=lin(150,140,124)
    if ny is not None:s=np.clip(ny,0,1)**1.5*(.20+.30*bruit(p*9))*(.4+fil);c=c+(gris*(.55+.5*fil)[:,None]-c)*np.clip(s,0,.55)[:,None] # le soleil et le sel grisent le dessus
    c=c*(1-.80*np.clip(fe*fente+.7*ci,0,1))[:,None]*(1-.34*np.exp(-(b/.010)**2))[:,None];m=np.full(len(u),.5)
    if noir:c=c*(1-noir)
    # deux clous de bronze par planche, sur chaque membrure
    if clous:
        a=t+.5*clous*0;i=np.round(a/clous);da=a-i*clous
        for s in(.25,.75):
            q=np.hypot((f-s)*larg,da);r=.0066;to=q<r;h=np.where(to,h*.3+.0034*np.sqrt(np.maximum(0,1-(q/r)**2))+.0008,h-.0010*np.exp(-((q-r)/.0022)**2));cb=lin(176,128,66)*(.65+.5*hz(i,k,s))[:,None];c=np.where(to[:,None],cb,c*(1-.45*np.exp(-((q-r)/.0035)**2))[:,None])
            m=np.where(to,.95,m);co=np.exp(-((f-s)*larg/.0042)**2);c=c*(1-.20*co*np.exp(-np.abs(da)/.04))[:,None]
    return h,c,m,np.clip(fe,0,1)
def bronze(p,h0,clair=1.,seed=0):
    a=fbm(p*38+seed,3);b=fbm(p*120+seed,2);h=h0+.0011*(a-.5)+.0004*(b-.5);c=lin(186,132,68)*(.62+.66*a)[:,None]*clair;v=np.clip((fbm(p*17+5+seed,3)-.56)*4.5,0,1);c=c+(lin(74,104,84)*.8-c)*(v*.34)[:,None];return h,c,np.full(len(p),.95)
BLEU,OR=lin(28,62,132),lin(196,148,72)
def polaire(f,c0,ax,t0,t1,rmax,nt=60,na=256):
    ax=ax/np.linalg.norm(ax);u=V3(1,0,0);u=u-ax*(u@ax);u/=np.linalg.norm(u);w=np.cross(ax,u);T=np.linspace(t0,t1,nt);A=np.linspace(-np.pi,np.pi,na+1);r=np.linspace(.004,rmax,110);d=np.cos(A)[:,None]*w+np.sin(A)[:,None]*u;q=c0+T[:,None,None,None]*ax+r[None,:,None,None]*d[None,None];s=f(q);j=np.argmax(s>0,1);j=np.where(s.max(1)<=0,109,j);R=np.maximum(r[j],.02)
    from scipy.ndimage import gaussian_filter1d as g1;R=g1(g1(R,2.0,axis=0),2.0,axis=1,mode='wrap');x,y=R*np.cos(A),R*np.sin(A);L=np.concatenate([np.zeros((nt,1)),np.cumsum(np.hypot(np.diff(x,axis=1),np.diff(y,axis=1)),1)],1);per=L[:,-1:];L=L/per;from scipy.ndimage import map_coordinates as mc
    def g(p):v=p-c0;t=v@ax;a=np.arctan2(v@u,v@w);i=np.clip((t-t0)/(t1-t0)*(nt-1),0,nt-1);k=(a+np.pi)/(2*np.pi)*na;return mc(L,[i,k],order=1),t,np.interp(t,T,per[:,0])
    return g
_t={}
def table(p,cle):
    k=cle(p)
    if k in _t:return _t[k]
    from cuire_vol import VOL;f=VOL[k];J=K.Jo
    A={'tronc':(V3(0,1.22,-.9),V3(0,0,1),0,1.75,.50),'tete':(V3(0,2.06,1.02),V3(0,-.62,.785),-.16,.52,.30),'machoire':(V3(0,2.06,1.02),V3(0,-.62,.785),-.16,.52,.30),'avantbras':(J('avantbrasG'),J('canonG')-J('avantbrasG'),-.12,.42,.2),'canon':(J('canonG'),J('sabotG')-J('canonG'),-.1,.47,.2),'jambe':(J('jambeG'),J('canonPG')-J('jambeG'),-.15,.5,.26),'canonP':(J('canonPG'),J('sabotPG')-J('canonPG'),-.1,.5,.2),'sabotA':(J('sabotG'),V3(0,-.2,.085),-.08,.25,.2),'sabotP':(J('sabotPG'),V3(0,-.2,.095),-.08,.25,.2)}
    if k.startswith('cou'):a=K.AX[int(k[3])];A[k]=(a[0]+(a[2]-a[0])*.0,a[2]-a[0],-.30,.45,.42)
    c,ax,t0,t1,rm=A[k];_t[k]=polaire(f,c,ax,t0,t1,rm);return _t[k]
NP=dict(tronc=26,cou1=20,cou2=18,cou3=16,tete=14,machoire=14,avantbras=9,canon=8,jambe=10,canonP=8,sabotA=8,sabotP=8)
def soleil(x,y,e,p,s): # un disque frappé d'un soleil à seize rayons sur fond d'émail bleu
    r=np.hypot(x,y);a=np.arctan2(y,x);k=a/(2*np.pi)*16;d=np.abs(k-np.round(k))*2;pointe=doux(.40,.44,r)*(1-doux(.76,.80,r));ra=np.clip((1-(r-.40)/.39)*.96-d,-1,1);ray=doux(-.05,.12,ra)*pointe;h0=.0040*ray+.0022*np.clip(ra,0,1)*pointe-.0026*pointe;h0+=.0016*(np.abs(r-.865)<.022)-.0012*(np.abs(r-.36)<.018)
    n=32;kk=a/(2*np.pi)*n;pe=np.hypot((kk-np.round(kk))*2*np.pi*.93/n,r-.93);h0+=.0040*np.sqrt(np.maximum(0,1-(pe/.036)**2));h,c,m=bronze(p,h0*1.0,1.18,s);em=pointe*(1-ray);c=c+(BLEU*(.75+.5*bruit(p*60))[:,None]-c)*em[:,None];m=np.where(em>.5,.42,m);return h,c,m
PAIRE={8}
def peindre(P,pi,pos,loc,nor,cle,pente):
    N=len(pi);h=np.zeros(N,'f4');col=np.zeros((N,3),'f4');mat=np.zeros(N,'f4');nv=nor.copy();o=np.argsort(pi,kind='stable');b=np.searchsorted(pi[o],np.arange(len(P)+1))
    for ip,p in enumerate(P):
        I=o[b[ip]:b[ip+1]]
        if not len(I):continue
        x,l,n=pos[I],loc[I],nor[I];nom=p['nom'];D=p['os'][-1]=='D' and nom not in('tronc','tete');y=x*[-1,1,1] if D else x;sd=(ip-(ip in PAIRE))*1.37;H=C=M=None
        if p['n']:g=pente(p,x);ok=(g*n).sum(1)>.5;q=nv[I];q[ok]=g[ok];nv[I]=q
        k=cle(p)
        if nom in('tronc','cou','tete','machoire','avantbras','canon','jambe','canonP','sabot'):
            s,t,per=table(p,cle)(y);n_=NP[k];cl=.205 if nom in('tronc','cou') else .13;H,C,M,fe=bois(s*n_,t,1 if D else 0,per/n_,(.40,.66) if nom=='tronc' else (.9,1.3),cl,seed=sd,p=x,ny=n[:,1])
            if nom=='tronc': # le ventre : la lueur des lampes passe entre les planches ; derrière la trappe, l'intérieur éclairé
                z,Y=x[:,2],x[:,1];lu=(np.abs(z)<.36)*(Y<1.12)*(np.abs(s*n_-np.floor(s*n_)-.5)>.425);M=np.where(lu>0,.06,M);tr=(np.abs(z)<.222)*(np.abs(x[:,0])<.142)*(Y<1.0);C=np.where(tr[:,None]>0,lin(214,132,58)*(.35+.65*np.exp(-(x[:,0]/.09)**2-(z/.15)**2))[:,None],C);M=np.where(tr>0,.03,M);H=np.where(tr>0,0,H)
            if nom=='tete': # lèvres et naseaux assombris, liseré d'ocre rouge autour de l'œil
                for s_ in(1,-1):d=np.linalg.norm((x-V3(s_*.050,1.800,1.392))/[.028,.036,.026],axis=1);C=C*(1-.75*np.exp(-d**4))[:,None]
            if nom=='sabot':
                Y=x[:,1];e=Y<.128;hb,cb,mb=bronze(x,-.0016*np.exp(-((Y-.100)/.003)**2)-.0016*np.exp(-((Y-.030)/.003)**2)+.0012*np.sin(np.arctan2(y[:,0]-K.Jo('sabotG')[0],y[:,2]-(.6 if k=='sabotA' else -.68))*30)*((Y>.036)&(Y<.094)),.86,sd);H=np.where(e,hb,H);C=np.where(e[:,None],cb*(1-.55*np.exp(-Y/.02))[:,None],C);M=np.where(e,mb,M)
        elif nom in('epaule','cuisse'):
            a=V3(0,1.42,.40) if nom=='epaule' else V3(0,1.42,-.40);q=V3(0,.93,.55) if nom=='epaule' else V3(0,.98,-.60);d=(q-a)/np.linalg.norm(q-a);w=V3(0,d[2],-d[1]);v=x-a;H,C,M,_=bois((v@w)/.052+40+.12*np.sin((v@d)*5),v@d,2 if D else 3,.052,(.9,1.4),.17,seed=sd,p=x,ny=n[:,1])
        elif nom=='trappe':
            H,C,M,_=bois(x[:,2]/.0575+20,x[:,0]+1,1,.0575,(5,6),.075,seed=3,p=x,ny=n[:,1],noir=.12);fr=(np.abs(np.abs(x[:,2])-.150)<.016);hb,cb,mb=bronze(x,.0040+0*x[:,0],.9,sd);H=np.where(fr,hb,H);C=np.where(fr[:,None],cb,C);M=np.where(fr,mb,M)
        elif nom=='chanfrein':
            A,B=V3(0,2.205,1.085),V3(0,1.835,1.395);u=(B-A)/np.linalg.norm(B-A);t=(x-A)@u;X=np.abs(x[:,0]);w=.062-.030*doux(.0,.55,t/.483)+.010*doux(.75,1,t/.483);bo=w-X;h0=.0024*np.exp(-((bo-.007)/.0030)**2)-.0014*np.exp(-((bo-.0135)/.0016)**2);k_=t/.0155;pe=np.hypot((k_-np.round(k_))*.0155,bo-.0215);h0+=.0022*np.sqrt(np.maximum(0,1-(pe/.0042)**2))*(X>.012)
            r=np.hypot(x[:,0],t-.115);a=np.arctan2(x[:,0],t-.115)/(2*np.pi)*12;h0+=.0030*(r<.026)*np.clip(1-np.abs(a-np.round(a))*2-r/.034,0,1)+.0022*np.exp(-((r-.030)/.0022)**2);H,C,M=bronze(x,h0,1.22,sd)
        elif nom=='oreille':H,C,M,_=bois(np.full(len(I),.5)+(y[:,0]-.06)/.11,x[:,1],1,.11,(5,6),0,seed=sd,p=x,ny=None);r=(n[:,2]>.35)&(np.abs(y[:,0]-.062)<.022);C=np.where(r[:,None],C*[.62,.30,.24],C)
        elif nom=='bronze':
            k_=l[:,0]*(16 if len(p['v'])>150 else 8);a=np.abs(k_-np.round(k_));per=.95 if len(p['v'])>150 else .42;pe=np.hypot(a*per/(16 if len(p['v'])>150 else 8),l[:,1]*(.042 if len(p['v'])>250 else .030));r=.0070 if per>.5 else .0052;H,C,M=bronze(x,.0026*np.sqrt(np.maximum(0,1-(pe/r)**2))-.0010*np.exp(-((np.abs(l[:,1])-.36)/.05)**2),1.,sd)
        elif nom=='soleil':H,C,M=soleil(l[:,0],l[:,1],l[:,2],x,sd)
        elif nom=='moyeu':r=np.hypot(l[:,0],l[:,1]);H,C,M=bronze(x,-.0010*np.exp(-((r-.80)/.05)**2),1.05,sd)
        elif nom=='oeil':
            r=np.hypot(l[:,0],l[:,1]);a=np.arctan2(l[:,1],l[:,0]);f_=.5+.5*np.sin(a*23+3*np.sin(a*5));C=lin(255,176,66)*(.55+.45*f_)[:,None];C=C+(lin(120,40,120)*.8-C)*doux(.52,.80,r)[:,None];C=C*(1-doux(.80,.95,r)*.85)[:,None];pu=1-doux(.20,.27,np.hypot(l[:,0]*.62,l[:,1]*1.35));C=C*(1-.97*pu)[:,None];M=np.where((r<.80)&(pu<.5),.14,.25);H=np.zeros(len(I))
        elif nom=='lame':
            H,C,M,_=bois(np.full(len(I),.5)+l[:,0]*.36,l[:,1]*.22,l[:,2],.06,(5,6),0,seed=11,p=x,ny=None,noir=.42);e=l[:,1]>.74;hb,cb,mb=bronze(x,.0020+.0015*np.exp(-((l[:,1]-.76)/.02)**2),1.1,sd);H=np.where(e,hb,H);C=np.where(e[:,None],cb,C);M=np.where(e,mb,M);bl=(l[:,1]>.655)&~e;C=np.where(bl[:,None],BLEU*1.0,C)
        elif nom=='corde':
            q=p['os']=='cordes';f_=l[:,0]*(2 if q else 7)+l[:,1]*(20 if q else 5.5)+(0 if q else .22*np.sin(l[:,1]*38));br=np.abs(np.sin(np.pi*f_));fi=bruit(np.c_[l[:,0]*(60 if q else 190)+l[:,1]*90,l[:,1]*60,0*f_]);H=(.0025 if q else .0095)*br**.7+.0012*fi;C=(lin(168,138,92) if q else lin(78,54,36))*(.30+.70*br**.6)[:,None]*(.65+.6*fi)[:,None];M=np.full(len(I),.74)
        elif nom=='ivoire':C=lin(226,212,178)*(.75+.35*bruit(x*90))[:,None];H=.0003*bruit(x*300);M=np.full(len(I),.30)
        elif nom=='housse':
            a,z,B=l[:,0],l[:,1],l[:,2];lo=.72;c=B*lo;L=z*.470;tr=np.sin(L*2*np.pi/.0032)*np.sin(c*2*np.pi/.0032);H=.0005*tr+.0016*(bruit(x*30)-.5);C=BLEU*(.62+.60*fbm(x*22,3))[:,None]
            bz=np.minimum(L,.470-L);bb=lo-.030-c;bo=np.minimum(bz,bb) # frange, galon et méandre d'or
            gal=((bo>.004)&(bo<.012))|((bo>.054)&(bo<.060));cote=bz<bb;s=np.where(cote,c,L);pas=.047;u=(s/pas)%1;v_=np.clip((bo-.016)/.034,-1,2);v6=np.floor(u*6);w5=np.floor(v_*5);on=np.zeros(len(I),bool);dans=(bo>.016)&(bo<.050)
            motif=np.array([[1,1,1,1,1,1],[1,0,0,0,0,0],[1,0,1,1,1,0],[1,0,0,0,1,0],[1,1,1,1,1,0]],bool);on[dans]=motif[np.clip(4-w5[dans].astype(int),0,4),np.clip(v6[dans].astype(int),0,5)]
            # un cheval solaire stylisé : l'étoile de Troie sur chaque flanc
            r=np.hypot(L-.235,c-.43)/.066;an=np.arctan2(L-.235,c-.43)/(2*np.pi)*12;et=(r<.30)|((r<1)&(np.abs(an-np.round(an))*2<(1-r)*1.05)&(r>.34))|((r>1.10)&(r<1.20))
            d_=gal|on|et;C=np.where(d_[:,None],OR*(.70+.5*bruit(x*160))[:,None],C);H=H+.0012*d_;fr=bb<0;k_=L/.0085;b_=np.abs(k_-np.round(k_))*2;C=np.where(fr[:,None],OR*(.25+.75*np.sqrt(1-np.minimum(1,b_)**2))[:,None]*.9,C);H=np.where(fr,.0030*np.sqrt(np.maximum(0,1-b_**2)),H);M=np.where(d_|fr,.80,.70)
        h[I]=H;col[I]=C;mat[I]=M
        if not np.isfinite(H).all():print('attention',nom)
    # la boue du chemin monte aux jambes, la poudre s'arrête aux creux
    b=doux(.55,.02,pos[:,1])*(.25+.65*fbm(pos*14,3))*(mat>.4)*np.where(mat>.9,.42,1);col=col+(lin(112,92,66)*.75-col)*np.clip(b*.75,0,.7)[:,None].astype('f4');mat=np.where((b>.30)&(mat>.9),.88,mat);return h,col,mat,nv
