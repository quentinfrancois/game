# les cités et les merveilles, bâties en volume sur le terrain. Exécuté dans rendu.py (h, X, Y, sc, mat, bpy)
import json, random
PL=json.load(open('/tmp/w/places.json')); rd=random.Random(4); pi=math.pi
Zs=h; pasg=float(X[1]-X[0])
def sol_(x,y):
    i=(x-X[0])/pasg; j=(Y[0]-y)/pasg; i=min(max(i,0),nx-2); j=min(max(j,0),ny-2); a,b=int(i),int(j); u,v=i-a,j-b; return float((Zs[b,a]*(1-u)+Zs[b,a+1]*u)*(1-v)+(Zs[b+1,a]*(1-u)+Zs[b+1,a+1]*u)*v)
B={}
def aj(m,V,F_):
    v,f,n=B.setdefault(m,([],[],[0])); o=n[0]; v.extend(V); f.extend([tuple(o+i for i in q) for q in F_]); n[0]+=len(V)
def boite(m,x,y,z,w,d,ha,rot=0.,ev=0.,haut=None):
    'w selon x, d selon y ; ev : fruit (le haut plus étroit)'
    c,s=math.cos(rot),math.sin(rot); V=[]
    for zz,e in ((z,0),(z+ha,ev)):
        for sx,sy in ((-1,-1),(1,-1),(1,1),(-1,1)): a,b=sx*(w/2-e),sy*(d/2-e); V.append((x+a*c-b*s,y+a*s+b*c,zz))
    aj(m,V,[(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)]+([(4,5,6,7)] if not haut else [])); 
    if haut: aj(haut,V[4:],[(0,1,2,3)])
def toit(m,x,y,z,w,d,ha,rot=0.,deb=.0,mp=None):
    'faîte selon x'
    c,s=math.cos(rot),math.sin(rot); w2,d2=w/2+deb,d/2+deb; P=[(-w2,-d2,0),(w2,-d2,0),(w2,d2,0),(-w2,d2,0),(-w2,0,ha),(w2,0,ha)]; V=[(x+a*c-b*s,y+a*s+b*c,z+e) for a,b,e in P]; aj(m,V,[(0,1,5,4),(2,3,4,5)]); aj(mp or m,V,[(1,2,5),(3,0,4)])
def cone(m,x,y,z,r0,r1,ha,n=8,bout=True):
    V=[(x+r*math.cos(2*pi*i/n),y+r*math.sin(2*pi*i/n),zz) for r,zz in ((r0,z),(r1,z+ha)) for i in range(n)]; F_=[(i,(i+1)%n,n+(i+1)%n,n+i) for i in range(n)]
    if bout: F_.append(tuple(range(n,2*n)))
    aj(m,V,F_)
def boule(m,x,y,z,r,rz=None,n=6):
    rz=rz or r; V=[(x,y,z+rz)]; 
    for a in (.33,.62): 
        for i in range(n): t=2*pi*(i+a)/n; V.append((x+r*math.sin(pi*a)*math.cos(t),y+r*math.sin(pi*a)*math.sin(t),z+rz*math.cos(pi*a)))
    aj(m,V,[(0,1+i,1+(i+1)%n) for i in range(n)]+[(1+i,1+n+i,1+n+(i+1)%n,1+(i+1)%n) for i in range(n)])
def temple(x,y,z,L,l,hc,rot=0.,nf=6,nl=12,m='marbre',t='tuile',cella='marbre',ro=None):
    'temple périptère : L selon x (long), l selon y'
    c,s=math.cos(rot),math.sin(rot); e=hc*.09
    for k in range(3): boite(m,x,y,z+k*e*.7,L*(1.13-.035*k),l*(1.2-.055*k),e*.75,rot)
    z+=2.1*e; r=min(L/nl,l/nf)*.27
    for i in range(nl):
        for j in range(nf):
            if 0<i<nl-1 and 0<j<nf-1: continue
            a=(i/(nl-1)-.5)*L*.97; b=(j/(nf-1)-.5)*l*.95; cone(m,x+a*c-b*s,y+a*s+b*c,z,r,r*.82,hc,8,False)
    boite(cella,x,y,z,L*.74,l*.58,hc,rot); boite(m,x,y,z+hc,L*1.02,l*1.03,hc*.24,rot); toit(t,x,y,z+hc*1.24,L*1.02,l*1.03,l*.23,rot,.004,m)
def maison(x,y,rot,w,d,ha,z=None):
    z=sol_(x,y)-.004 if z is None else z; m=rd.choice(('crepi','crepi','crepi2','pierre')); ha+=.004
    if rd.random()<.55: boite(m,x,y,z,w,d,ha,rot); toit('tuile' if rd.random()<.8 else 'tuile2',x,y,z+ha,w,d,d*.24,rot,.0015,m)
    else:
        boite(m,x,y,z,w,d,ha,rot,0,'terrasse')
        if rd.random()<.35: boite(m,x+w*.18*math.cos(rot),y+w*.18*math.sin(rot),z+ha,w*.5,d*.7,ha*.6,rot,0,'terrasse')
def rempart(pts,ha=.032,ep=.012,tour=.032,ht=.052,m='pierre',cren=True,portes=(),ferme=True,chaque=1):
    n=len(pts)
    for i in range(n if ferme else n-1):
        (xa,ya),(xb,yb)=pts[i],pts[(i+1)%n]; L=math.hypot(xb-xa,yb-ya); q=max(1,int(L/.03)); r=math.atan2(yb-ya,xb-xa)
        for k in range(q):
            t=(k+.5)/q; x,y=xa+(xb-xa)*t,ya+(yb-ya)*t; z=min(sol_(xa+(xb-xa)*k/q,ya+(yb-ya)*k/q),sol_(xa+(xb-xa)*(k+1)/q,ya+(yb-ya)*(k+1)/q)); boite(m,x,y,z-.02,L/q*1.02,ep,ha+.02,r,.0008)
            if cren:
                for c in range(3): u=(k+(c+.5)/3)/q; boite(m,xa+(xb-xa)*u,ya+(yb-ya)*u,z+ha,.0055,ep*1.05,.006,r)
        if i%chaque==0:
            z=sol_(xa,ya); f=1.35 if i in portes else 1; boite(m,xa,ya,z-.02,tour*f,tour*f,ht*f+.02,r,.002)
            for sx in (-1,0,1):
                for sy in (-1,0,1):
                    if sx or sy: c,s=math.cos(r),math.sin(r); a,b=sx*tour*f*.38,sy*tour*f*.38; boite(m,xa+a*c-b*s,ya+a*s+b*c,z+ht*f,.007,.007,.007,r)
def cercle(x,y,rx,ry,n,j=.05,rot=0.):
    e,f_=rd.uniform(0,6),rd.uniform(0,6); o=lambda a:1+j*1.1*math.sin(2*a+e)+j*.9*math.sin(3*a+f_); return [(x+rx*o(2*pi*i/n)*(1+rd.uniform(-j,j)*.5)*math.cos(2*pi*i/n+rot),y+ry*o(2*pi*i/n)*(1+rd.uniform(-j,j)*.5)*math.sin(2*pi*i/n+rot)) for i in range(n)]
PRIS=[]
def libre(x,y,r):
    for a,b,q in PRIS:
        if (a-x)**2+(b-y)**2<(r+q)**2: return False
    return True
def maisons(x,y,r0,r1,n,ex=1.,ray=True,t=.024,sect=None,merok=False):
    k=0; t*=.70; n=int(n*1.9); fa,fb,fc=rd.uniform(0,6),rd.uniform(0,6),rd.uniform(.02,.035)
    for _ in range(n*14):
        a=rd.uniform(0,2*pi) if not sect else rd.uniform(*sect); r=math.sqrt(rd.uniform(r0*r0,r1*r1)); u,v=x+r*math.cos(a)*ex,y+r*math.sin(a); 
        if sol_(u,v)<.004: continue
        # des rues qui tournent autour du centre
        g=a+pi/2
        if ray:
            # rues tortueuses : on suit une onde qui déforme les cercles, et des ruelles qui montent
            q=r+fc*math.sin(a*3+fa)+fc*.6*math.sin(a*7+fb); g+=.9*fc/max(r,.05)*math.cos(a*3+fa)*3*.5
            if abs((q/.047)%1-.5)>.40 or abs(math.sin(a*4.5+fb+q*9))<.10*.05/max(r,.05)*2: continue
        w=t*rd.uniform(.75,1.35); d=t*rd.uniform(.65,.95)
        if not libre(u,v,max(w,d)*.52): continue
        PRIS.append((u,v,max(w,d)*.50)); maison(u,v,g+rd.uniform(-.16,.16) if ray else rd.choice((0,pi/2))+rd.uniform(-.2,.2),w,d,rd.uniform(.0085,.0155)); k+=1
        if k>=n: return
def arbres(x,y,r0,r1,n,cy=.35,t=.0085):
    t*=.62; n=int(n*2.6)
    for _ in range(n):
        a=rd.uniform(0,2*pi); r=math.sqrt(rd.uniform(r0*r0,r1*r1)); u,v=x+r*math.cos(a),y+r*math.sin(a); z=sol_(u,v)
        if z<.005 or not libre(u,v,.006): continue
        if rd.random()<cy: cone('cypres',u,v,z-.002,t*.42,t*.05,t*rd.uniform(2.2,3.6),6)
        else: q=t*rd.uniform(.6,1.15); boule('olivier',u,v,z+q*.45,q,q*.85)
NEFS=[]
def nef(x,y,cap,L=.075,voile=True,z=0.,couleur='voile'):
    NEFS.append((x,y,L))
    c,s=math.cos(cap),math.sin(cap); n=9; V=[]; F_=[]
    for i in range(n):
        t=i/(n-1)*2-1; w=L*.105*(1-abs(t)**2.6)+.0004; up=L*(.055+.20*max(0,abs(t)-.62)**1.5*4); 
        for a,b in ((-w,up),(-w*.55,-.004),(w*.55,-.004),(w,up)): V.append((x+t*L/2*c-a*s,y+t*L/2*s+a*c,z+b))
    for i in range(n-1):
        for k in range(3): F_.append((i*4+k,i*4+k+1,i*4+k+5,i*4+k+4))
        F_.append((i*4,i*4+3,i*4+7,i*4+4))
    aj('bois',V,F_); cone('bois',x,y,z,L*.010,L*.007,L*.62,5)
    if voile:
        w=L*.30; V=[]; q=5
        for i in range(q):
            for j in range(q): a=(i/(q-1)*2-1)*w; e=j/(q-1); g=L*.085*(1-(i/(q-1)*2-1)**2)*math.sin(pi*(.15+.8*(1-e))); vx,vy=math.cos(cap),math.sin(cap); V.append((x+vx*g-a*vy,y+vy*g+a*vx,z+L*(.17+.42*e)))
        aj(couleur,V,[(i*q+j,i*q+j+1,(i+1)*q+j+1,(i+1)*q+j) for i in range(q-1) for j in range(q-1)])
    for k in range(-5,6):
        for sg in (-1,1): a=k*L*.066; b=sg*L*.10; e=sg*L*.24; V=[(x+a*c-b*s,y+a*s+b*c,z+L*.045),(x+(a+L*.006)*c-b*s,y+(a+L*.006)*s+b*c,z+L*.045),(x+(a-L*.02)*c-e*s,y+(a-L*.02)*s+e*c,z+.001),(x+(a-L*.026)*c-e*s,y+(a-L*.026)*s+e*c,z+.001)]; aj('bois',V,[(0,1,2,3)])
def tente(x,y,rot,t,m='toile'): toit(m,x,y,sol_(x,y),t,t*.8,t*.62,rot)
def statue(d,x,y,z,ha,rot,m):
    import json as J; mt=J.load(open(os.environ['TROIE']+'/donnees/colosses/colosses.json'))[d]; b=open(os.environ['TROIE']+f'/donnees/colosses/{d}.bin','rb').read(); n=mt['v']; P=np.frombuffer(b,np.int16,n*3).reshape(-1,3).astype(np.float64)*4/32767; o=n*6+(2 if n*6%4 else 0); o2=o+n*4+n+((4-(n&3)) if n&3 else 0); I=np.frombuffer(b,np.uint16,mt['i'],o2).reshape(-1,3); e=ha/mt['h']; c,s=math.cos(rot),math.sin(rot); px,pz,py=P[:,0]*e,P[:,1]*e,-P[:,2]*e
    aj(m,list(zip((x+px*c-py*s).tolist(),(y+px*s+py*c).tolist(),(z+pz-P[:,1].min()*e).tolist())),[tuple(int(k) for k in q) for q in I])
def theatre(x,y,r,rot,ray=7):
    z=sol_(x,y)
    for k in range(ray):
        r0=r*(.38+.62*k/ray); r1=r*(.38+.62*(k+1)/ray); n=14; V=[]
        for i in range(n+1):
            a=rot+pi*(i/n-.5)*1.08
            for q in (r0,r1): V.append((x+q*math.cos(a),y+q*math.sin(a),z+.004+k*r*.055))
        aj('marbre',V,[(2*i,2*i+1,2*i+3,2*i+2) for i in range(n)]); V2=[(a,b,c-r*.055) for a,b,c in V[::2]]+V[::2]; aj('marbre',V2,[(i,i+1,n+2+i,n+1+i) for i in range(n)])
    cone('terrasse',x,y,z,r*.36,r*.36,.003,18)
# ------------------------------------------------------------------ Troie
def P_(k): return PL[k]
x,y=P_('troie'); T=cercle(x,y,.395,.34,27,.045,.07); rempart(T,.040,.014,.031,.060,portes=(10,11)); T2=cercle(x+.02,y+.05,.165,.145,12,.03); rempart(T2,.030,.011,.023,.044)
zc=sol_(x+.02,y+.05); boite('pierre',x+.02,y+.055,zc-.01,.17,.13,.022,.1); temple(x-.005,y+.085,zc+.012,.105,.056,.032,.1,6,11); boite('crepi',x+.06,y+.02,zc+.01,.07,.05,.034,.1); toit('tuile',x+.06,y+.02,zc+.044,.07,.05,.014,.1,.003); boite('crepi',x-.03,y+.01,zc+.01,.055,.04,.026,.1); toit('tuile',x-.03,y+.01,zc+.036,.055,.04,.012,.1,.003); boite('pierre',x+.09,y+.09,zc-.01,.034,.034,.095,.1,.003)
PRIS.append((x+.02,y+.05,.18)); maisons(x,y,.05,.345,420,1.1,t=.025); arbres(x,y,.42,.75,420,.25)
for i in range(26): a=rd.uniform(2.4,3.9); r=rd.uniform(.46,.60); tente(x+r*1.1*math.cos(a),y+r*math.sin(a),rd.uniform(0,3),.022) if sol_(x+r*1.1*math.cos(a),y+r*math.sin(a))>.004 else None
# la flotte : d'Aulis à Troie, en ordre dispersé
xa,ya=P_('aulis'); A0=np.array([-.05,.86]); A3=np.array([x-.62,y-.10]); A1=np.array([.45,.55]); A2=np.array([1.15,1.55])
FL=[]
for i in range(400):
    t=rd.random()**.8*.97; p=(1-t)**3*A0+3*(1-t)**2*t*A1+3*(1-t)*t*t*A2+t**3*A3; q=3*(1-t)**2*(A1-A0)+6*(1-t)*t*(A2-A1)+3*t*t*(A3-A2); e=rd.gauss(0,.085); q=q/np.linalg.norm(q); p=p+np.array([-q[1],q[0]])*e
    if sol_(p[0],p[1])>-.0035 or any(sol_(p[0]+a,p[1]+b)>-.0035 for a,b in ((.06,0),(-.06,0),(0,.06),(0,-.06))) or any((p[0]-a)**2+(p[1]-b)**2<.105**2 for a,b in FL): continue
    FL.append((p[0],p[1])); nef(p[0],p[1],math.atan2(q[1],q[0])+rd.uniform(-.07,.07),rd.uniform(.066,.080),couleur=rd.choice(('voile','voile','voile','voileR')))
    if len(FL)>=46: break
json.dump(FL,open('/tmp/w/flotte.json','w'))
for a,b,c,L in ((-4.55,-.35,1.2,.08),(-3.25,-2.9,.5,.08),(-.7,-2.6,2.4,.08),(2.3,-3.35,-.4,.08),(4.75,-3.2,2.6,.08),(-4.15,-2.55,3.4,.085),(-3.2,-.95,.9,.08),(2.55,-1.5,1.9,.075),(1.75,.35,2.2,.075),(-4.75,1.02,-.6,.08),(2.9,-3.1,.2,.075),(-1.55,-3.3,1.,.075)):
    if sol_(a,b)<0: nef(a,b,c,L)
# ------------------------------------------------------------------ Olympe : les palais de marbre dans la neige
x,y=P_('olympe'); z=.395; boite('marbre',x,y,z-.02,.17,.13,.030); temple(x,y+.012,z+.01,.12,.062,.040,0,6,11,'marbreB','or','marbreB'); [temple(x+a,y+b,z-.004+c,.052,.032,.022,r,4,7,'marbreB','marbreB','marbreB') for a,b,c,r in ((-.098,-.045,-.012,.5),(.10,-.045,-.012,-.5))]
for i in range(7): boite('marbre',x,y-.065-.008*i,z-.004*i-.03,.045+.004*i,.012,.036)
# ------------------------------------------------------------------ Athènes
x,y=P_('athenes'); z=sol_(x,y+.02); rempart(cercle(x,y+.02,.135,.092,14,.03),.018,.009,.016,.022,cren=False); temple(x+.02,y+.028,z-.004,.135,.066,.040,.08,8,14); temple(x-.07,y+.062,z-.004,.050,.028,.020,.1,4,7); statue('athena',x-.085,y-.004,z+.008,.085,0,'bronze'); boite('marbre',x-.085,y-.004,z-.01,.024,.024,.018); PRIS.append((x,y+.02,.15)); maisons(x,y-.01,.12,.27,120,1.1,t=.022); arbres(x,y,.12,.42,160,.4)
# ------------------------------------------------------------------ Mycènes, Thèbes, Sparte, Phthie
x,y=P_('mycenes'); z=sol_(x,y); rempart(cercle(x,y,.125,.105,13,.07),.034,.017,.024,.040,'pierreG'); boite('crepi',x,y+.01,z-.02,.095,.065,.045,.2); toit('tuile',x,y+.01,z+.025,.095,.065,.017,.2,.004); boite('crepiR',x+.045,y-.03,z-.02,.05,.035,.032,.2); toit('tuile',x+.045,y-.03,z+.012,.05,.035,.011,.2,.003); PRIS.append((x,y,.075)); maisons(x,y,.05,.10,26,1,t=.019); maisons(x+.02,y-.02,.15,.20,30,1,t=.019,sect=(3.6,6.1)); arbres(x,y,.15,.34,150,.35)
x,y=P_('thebes'); z=sol_(x,y); rempart(cercle(x,y,.165,.14,14,.04),.032,.012,.030,.054); boite('pierre',x,y+.015,z-.01,.075,.055,.040,.1); toit('tuile',x,y+.015,z+.03,.075,.055,.015,.1,.004); temple(x+.075,y+.055,z,.060,.034,.022,.3,5,8); PRIS+= [(x,y+.015,.05),(x+.075,y+.055,.042)]; maisons(x,y,.02,.138,95,1.12,t=.021); arbres(x,y,.18,.36,120,.4)
x,y=P_('sparte'); z=sol_(x,y); boite('crepiR',x,y+.02,z-.01,.10,.065,.044,-.1); toit('tuile',x,y+.02,z+.034,.10,.065,.018,-.1,.005); temple(x-.10,y-.035,z,.072,.040,.026,.15,6,9); PRIS+=[(x,y+.02,.066),(x-.10,y-.035,.05)]; maisons(x,y,.05,.21,85,1.1,t=.021); arbres(x,y,.06,.42,260,.3)
x,y=P_('phthie'); z=sol_(x,y); boite('crepiR',x,y,z-.01,.085,.06,.040,.15); toit('tuile',x,y,z+.03,.085,.06,.016,.15,.004); rempart(cercle(x,y,.115,.10,10,.04),.022,.010,.022,.034); PRIS.append((x,y,.056)); maisons(x,y,.05,.092,20,1,t=.019); maisons(x,y,.14,.19,26,1,t=.019); arbres(x,y,.14,.36,130,.3)
# ------------------------------------------------------------------ Delphes, Éphèse, Naxos, Gorgones
x,y=P_('delphes'); z=sol_(x,y); boite('pierre',x,y,z-.02,.19,.12,.028,.12); temple(x,y,z+.008,.150,.072,.043,.12,6,14); theatre(x+.155,y+.055,.075,.6); [temple(x+a,y+b,sol_(x+a,y+b),.034,.022,.015,r,4,5) for a,b,r in ((-.13,-.055,.6),(-.05,-.10,.1),(.06,-.095,-.2))]; cone('marbre',x+.13,y-.08,sol_(x+.13,y-.08),.022,.022,.022,14); cone('tuile',x+.13,y-.08,sol_(x+.13,y-.08)+.022,.024,.001,.014,14); PRIS.append((x,y,.11)); arbres(x,y,.12,.34,230,.6)
x,y=P_('ephese'); z=sol_(x,y); boite('marbre',x,y,z-.02,.265,.155,.028,.05); temple(x,y,z+.008,.225,.110,.062,.05,8,17); PRIS.append((x,y,.155)); maisons(x-.02,y-.03,.17,.27,80,1.1,t=.021); arbres(x,y,.17,.42,200,.5)
x,y=P_('naxos'); z=sol_(x,y); [boite('marbre',x+a,y,z-.01,.015,.013,.085) for a in (-.027,.027)]; boite('marbre',x,y,z+.075,.076,.014,.015); boite('marbre',x,y,z-.015,.12,.07,.019); PRIS.append((x,y,.07)); maisons(x-.02,y-.06,.06,.13,34,1,t=.017); arbres(x,y,.08,.24,170,.15,.006)
x,y=P_('gorgones'); z=sol_(x,y); 
for i in range(9):
    for j in range(5):
        if 0<i<8 and 0<j<4: continue
        cone('pierreG',x+(i-4)*.017,y+(j-2)*.019,z,.0042,.0038,.045*(1 if rd.random()<.6 else rd.uniform(.25,.7)),7)
boite('pierreG',x,y,z-.015,.17,.105,.018); boite('pierreG',x-.045,y,z+.045,.055,.09,.009); boite('pierreG',x+.02,y+.005,z,.06,.045,.022,.1)
for i in range(16): a=rd.uniform(0,6.28); r=rd.uniform(.075,.15); u,v=x+r*math.cos(a),y+r*.8*math.sin(a); cone('pierreG',u,v,sol_(u,v),.0042,.0026,.016,6); boule('pierreG',u,v,sol_(u,v)+.018,.003)
# ------------------------------------------------------------------ Iolcos, Aulis, Ithaque, Rhodes : les ports
def quai(x,y,cap,L,l=.012): boite('bois',x+L/2*math.cos(cap),y+L/2*math.sin(cap),-.004,L,l,.010,cap)
x,y=P_('iolcos'); z=sol_(x,y); temple(x-.03,y+.045,sol_(x-.03,y+.045),.060,.034,.022,.2,5,8); PRIS.append((x-.03,y+.045,.042)); maisons(x,y,.0,.16,70,1,t=.020); arbres(x,y,.1,.3,110,.4)
x,y=P_('aulis'); maisons(x,y,.0,.10,28,1,t=.018); 
for i in range(34): a=rd.uniform(0,6.28); r=rd.uniform(.09,.18); u,v=x+r*math.cos(a),y+r*math.sin(a); tente(u,v,rd.uniform(0,3),.021) if sol_(u,v)>.004 and libre(u,v,.01) else None
x,y=P_('ithaque'); z=sol_(x,y); boite('crepi',x,y,z-.01,.052,.034,.030,.3); toit('tuile',x,y,z+.02,.052,.034,.011,.3,.003); PRIS.append((x,y,.036)); maisons(x,y,.03,.10,20,1,t=.016); arbres(x,y,.05,.18,80,.3)
x,y=P_('rhodes'); z=sol_(x,y); rempart(cercle(x,y,.145,.12,12,.04),.022,.010,.022,.036); temple(x+.03,y+.04,z,.062,.036,.024,.2,5,8); PRIS.append((x+.03,y+.04,.045)); maisons(x,y,.0,.125,70,1.1,t=.019); arbres(x,y,.15,.34,120,.4)
# le Colosse, à l'entrée du port
bx,by=x-.02,y+.10
for k in range(60):
    if sol_(bx,by)<-.001: break
    by+=.006
by+=.03; boite('marbre',bx,by,-.01,.075,.075,.045,.1,.004); statue('apollon',bx,by,.035,.215,-.1,'bronze'); nef(bx-.12,by+.03,-.5,.07); nef(bx+.13,by+.06,2.9,.07); json.dump([bx,by],open('/tmp/w/colosse.json','w'))
# ------------------------------------------------------------------ la Crète et son labyrinthe
x,y=P_('crete'); z=.032; w=.36; d=.25; boite('pierre',x,y,z-.04,w*1.06,d*1.10,.045); n=11; k=7; R2=random.Random(8); cw,cd=w*.62/n,d*.92/k; ox,oy=x-w*.5+w*.02,y-d*.46
hh=[[1]*(n+1) for _ in range(k+1)]; vv=[[1]*(n+1) for _ in range(k+1)]; vu={(0,0)}; pile=[(0,0)]
while pile:
    a,b=pile[-1]; L_=[(a+e,b+f,e,f) for e,f in ((1,0),(-1,0),(0,1),(0,-1)) if 0<=a+e<n and 0<=b+f<k and (a+e,b+f) not in vu]
    if not L_: pile.pop(); continue
    c,e,f,g=R2.choice(L_); vu.add((c,e)); pile.append((c,e))
    if f: vv[b][max(a,c)]=0
    else: hh[max(b,e)][a]=0
for b in range(k+1):
    for a in range(n+1):
        if a<n and hh[b][a]: boite('pierre',ox+(a+.5)*cw,oy+b*cd,z,cw+.005,.0055,.026)
        if b<k and vv[b][a]: boite('pierre',ox+a*cw,oy+(b+.5)*cd,z,.0055,cd+.005,.026)
for (a,b,c,e,f) in ((.115,.065,.085,.07,.045),(.12,-.01,.09,.06,.034),(.115,-.08,.085,.055,.040),(.055,-.095,.04,.04,.028)):
    boite('crepi',x+a,y+b,z,c,e,f,0,0,'terrasse'); boite('crepiR',x+a,y+b,z+f,c*1.05,e*1.05,.005); boite('crepi',x+a+.01,y+b+.01,z+f+.005,c*.6,e*.6,f*.45,0,0,'terrasse'); boite('crepiR',x+a+.01,y+b+.01,z+f*1.45+.005,c*.64,e*.64,.004)
    for i in range(6): cone('rouge',x+a-c*.5+c*i/5,y+b-e*.5-.008,z,.0030,.0040,f*.8,7)
PRIS.append((x-.08,y,.17)); PRIS.append((x+.08,y,.17)); maisons(x,y,.20,.31,60,1.2,t=.019); arbres(x,y,.2,.5,190,.4)
# ------------------------------------------------------------------ l'Atlantide
x,y=P_('atlantide'); z=sol_(x,y); boite('marbre',x,y,z-.01,.13,.10,.020); temple(x,y,z+.01,.105,.062,.042,0,6,11,'marbreB','or','marbreB'); statue('poseidon',x,y-.085,z+.012,.055,0,'or'); PRIS.append((x,y,.085)); maisons(x,y,.09,.118,18,1,False,.014)
for r0,r1,n_ in ((.186,.238,46),(.306,.366,96)): maisons(x,y,r0,r1,n_,1,True,.018); arbres(x,y,r0,r1,int(n_*1.3),.6,.007)
for r in (.152,.272): boite('marbre',x,y+r,.004,.020,.075,.014); boite('marbre',x+r,y,.004,.075,.020,.014); boite('marbre',x-r,y,.004,.075,.020,.014)
nef(x+.015,y-.46,1.57,.06); nef(x-.21,y-.03+.155,.9,.045)
# ------------------------------------------------------------------ Amazones, Midas, Lemnos, Chimère, Enfers, Lerne, Cyclope, Sirènes, Phlégra
x,y=P_('amazones'); pal=cercle(x,y,.165,.14,60,.02)
for i,(a,b) in enumerate(pal): 
    (c,e)=pal[(i+1)%60]
    for t in (0,.25,.5,.75): u,v=a+(c-a)*t,b+(e-b)*t; cone('bois',u,v,sol_(u,v)-.005,.0030,.0008,.030+rd.uniform(0,.007),5)
for i in range(5): a=pi*2*i/5+.4; u,v=x+.165*math.cos(a),y+.14*math.sin(a); boite('bois',u,v,sol_(u,v),.022,.022,.050,a,.003)
boite('bois',x,y+.02,sol_(x,y),.10,.055,.022); toit('chaume',x,y+.02,sol_(x,y)+.022,.10,.055,.030,0,.006); PRIS.append((x,y+.02,.065))
for i in range(60):
    a=rd.uniform(0,6.28); r=rd.uniform(.06,.135); u,v=x+r*1.1*math.cos(a),y+r*math.sin(a)*.92
    if libre(u,v,.013): PRIS.append((u,v,.013)); cone(rd.choice(('toile','toile','rougeT','chaume')),u,v,sol_(u,v),.0145,.0012,.021,9)
arbres(x,y,.19,.45,330,.15)
x,y=P_('midas'); z=sol_(x,y); boite('pierre',x,y,z-.02,.23,.16,.034); temple(x,y+.01,z+.012,.155,.085,.054,0,6,11,'or','or','or'); [(boite('or',x+a,y+b,z,.030,.030,.075,0,.002),cone('or',x+a,y+b,z+.075,.020,.001,.022,8)) for a,b in ((-.10,-.065),(.10,-.065),(-.10,.065),(.10,.065))]; PRIS.append((x,y,.13)); rempart(cercle(x,y,.205,.175,14,.03),.026,.011,.026,.042); maisons(x,y,.12,.185,40,1.1,t=.019); maisons(x,y,.23,.30,46,1,t=.019); arbres(x,y,.23,.42,60,.3)
x,y=P_('lemnos'); u,v=x+.15,y-.13; zz=sol_(u,v); boite('pierreG',u,v,zz-.01,.055,.04,.035,.5); boite('pierreG',u+.01,v+.01,zz,.012,.012,.060,.5); 
x,y=P_('enfers'); 
for i in range(26):
    a=rd.uniform(-.19,.10); sg=rd.choice((-1,1)); u,v=x+sg*rd.uniform(.07,.13)-.03*math.sin(a*22),y+a; cone('noire',u,v,sol_(u,v)-.03,rd.uniform(.014,.026),.002,rd.uniform(.05,.10),6)
boite('noire',x-.055,y+.07,-.0,.030,.034,.17,0,.004); boite('noire',x+.055,y+.07,-.0,.030,.034,.17,0,.004); boite('noire',x,y+.07,.15,.16,.04,.030,0,.002)
x,y=P_('lerne')
def cou(x,y,z,ang,L,r,co):
    P0=[]; n=9
    for i in range(n): t=i/(n-1); a=ang+co*math.sin(t*3.); P0.append((x+math.cos(a)*L*(.42*t+.18*math.sin(t*pi*1.4)),y+math.sin(a)*L*(.35*t),z+L*(math.sin(min(1,t*1.12)*pi*.62)*.95-.18*max(0,t-.72)*3),r*(1-.45*t)*(1.75 if i==n-1 else 1.)))
    V=[]; q=7
    for (a,b,c,d) in P0: V+= [(a+d*math.cos(2*pi*k/q),b,c+d*math.sin(2*pi*k/q)) if 0 else (a+d*math.cos(2*pi*k/q)*.9,b+d*math.sin(2*pi*k/q)*.6,c+d*math.sin(2*pi*k/q)*.75) for k in range(q)]
    aj('ecaille',V,[(i*q+k,i*q+(k+1)%q,(i+1)*q+(k+1)%q,(i+1)*q+k) for i in range(n-1) for k in range(q)]+[tuple((n-1)*q+k for k in range(q))]); a,b,c,d=P0[-1]; e=math.atan2(P0[-1][1]-P0[-3][1],P0[-1][0]-P0[-3][0]); boite('ecaille',a+.010*math.cos(e),b+.010*math.sin(e)-.002,c-.006,.026,.010,.010,e,.0015)
for i in range(7): cou(x+rd.uniform(-.014,.014),y+rd.uniform(-.01,.01),-.005,pi*(i/6)*1.06-.1,rd.uniform(.095,.135),.0105,rd.uniform(-.5,.5))
boule('ecaille',x,y,.0,.038,.026,10); arbres(x,y,.10,.30,150,.1)
x,y=P_('cyclope')
for i in range(26): a=rd.uniform(3.4,6.0); r=rd.uniform(.12,.30); u,v=x+r*math.cos(a),y+r*math.sin(a); boule('laine',u,v,sol_(u,v)+.003,.0042,.0035) if sol_(u,v)>.004 else None
arbres(x,y,.14,.36,170,.1); nef(x+.33,y-.30,2.3,.085)
x,y=P_('sirenes'); nef(x-.14,y-.30,.55,.095); nef(x+.30,y+.18,.9,.07,False)
x,y=P_('phlegra')
for i in range(30): a=rd.uniform(0,6.28); r=rd.uniform(.02,.19); u,v=x+r*math.cos(a),y+r*math.sin(a); cone('noire',u,v,sol_(u,v)-.01,rd.uniform(.008,.022),.002,rd.uniform(.02,.065),6) if sol_(u,v)>.004 else None
x,y=P_('chimere')
for i in range(9): a=rd.uniform(0,6.28); r=rd.uniform(.01,.09); u,v=x+r*math.cos(a),y+r*math.sin(a); cone('noire',u,v,sol_(u,v)-.01,rd.uniform(.010,.024),.003,rd.uniform(.015,.04),7)
x,y=P_('ceto')
for i,(a,r) in enumerate(((-.26,.030),(-.16,.036),(-.05,.030))):
    q=9; n=11; V=[]
    for k in range(n): t=k/(n-1)*pi; rr=.0135*(1-.18*i); V+=[(x+a+r*math.cos(t)*(1+rr/r*math.cos(2*pi*m/q)),y-.06-i*.01+rr*.8*math.sin(2*pi*m/q),r*1.25*math.sin(t)*(1+rr/r*math.cos(2*pi*m/q))-.004) for m in range(q)]
    aj('ecaille',V,[(k*q+m,k*q+(m+1)%q,(k+1)*q+(m+1)%q,(k+1)*q+m) for k in range(n-1) for m in range(q)])
cou(x+.03,y-.085,-.01,.2,.15,.0165,.3)
# ------------------------------------------------------------------ matières
TE=dict(pierre=((.44,.37,.27),.9,0),pierreG=((.27,.245,.21),.95,0),crepi=((.56,.47,.35),.9,0),crepi2=((.47,.37,.26),.9,0),crepiR=((.40,.17,.10),.85,0),terrasse=((.42,.33,.23),.95,0),tuile=((.29,.125,.065),.85,0),tuile2=((.22,.105,.06),.85,0),marbre=((.62,.57,.48),.6,0),marbreB=((.74,.71,.65),.5,0),or_=((.72,.43,.12),.32,1),bronze=((.42,.27,.12),.38,.9),bois=((.085,.050,.030),.8,0),voile=((.55,.48,.36),.9,0),voileR=((.30,.055,.035),.9,0),toile=((.42,.34,.24),.95,0),rougeT=((.26,.06,.04),.95,0),chaume=((.27,.19,.09),1.,0),cypres=((.022,.034,.016),1.,0),olivier=((.050,.062,.030),1.,0),noire=((.030,.027,.028),.9,0),rouge=((.33,.05,.03),.7,0),ecaille=((.022,.040,.030),.35,0),laine=((.6,.55,.46),1.,0))
TE['or']=TE.pop('or_')
for n_,(V,F_,_) in B.items():
    M_=bpy.data.meshes.new(n_); M_.from_pydata(V,[],F_); M_.update(); O=bpy.data.objects.new(n_,M_); sc.collection.objects.link(O); mm,N,L=mat('m_'+n_); b_=N['Principled BSDF']; c_,ru,me_=TE[n_]; b_.inputs['Roughness'].default_value=ru; b_.inputs['Metallic'].default_value=me_
    nz=N.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value=170; nz.inputs['Detail'].default_value=4; ge=N.new('ShaderNodeNewGeometry'); L.new(ge.outputs['Position'],nz.inputs['Vector']); mx=N.new('ShaderNodeMix'); mx.data_type='RGBA'; mx.inputs[6].default_value=(*[v*.62 for v in c_],1); mx.inputs[7].default_value=(*[min(1,v*1.28) for v in c_],1); L.new(nz.outputs[0],mx.inputs[0]); L.new(mx.outputs[2],b_.inputs['Base Color'])
    if n_ in ('tuile','tuile2','crepi','crepi2','olivier','cypres'):
        rp=N.new('ShaderNodeHueSaturation'); L.new(mx.outputs[2],rp.inputs['Color']); L.new(ge.outputs['Random Per Island'],rp.inputs['Value']); ma=N.new('ShaderNodeMapRange'); ma.inputs[3].default_value=.65; ma.inputs[4].default_value=1.35; L.new(ge.outputs['Random Per Island'],ma.inputs[0]); L.new(ma.outputs[0],rp.inputs['Value']); L.new(rp.outputs[0],b_.inputs['Base Color'])
    M_.materials.append(mm)
print('objets',{k:v[2][0] for k,v in B.items()},'nefs',len(FL))
json.dump(NEFS,open('/tmp/w/nefs.json','w'))
