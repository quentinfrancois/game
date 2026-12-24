from playwright.sync_api import sync_playwright
import os,json,sys
from concurrent.futures import ProcessPoolExecutor
J='''([n,R,a,m,c])=>{if(c)Niveaux.CAL[n]=c;const ach={coeur:Math.min(6,Math.floor((n-1)/4.5)),lame:n>25?3:n>16?2:n>7?1:0,garde:n>21?3:n>12?2:n>4?1:0,vie:n>20?2:n>9?1:0};let D=0,w=0,t=0,bl=0;for(let k=0;k<R;k++){const q=joue(n,a,m,0,ach);if(q.f==='gagne'){w++;t+=q.t;D+=q.v/(3+ach.vie);}else if(q.f==='perdu')D+=1+.6*(1-q.x/q.W);else bl++;}return [D/R,w/R,w?t/w:0,bl];}'''
def go(l):
    r=[]
    with sync_playwright() as p:
        b=p.chromium.launch();pg=b.new_page();pg.goto('file://'+os.getcwd()+'/bot.html')
        for a in l:r.append((a,pg.evaluate(J,a)))
        b.close()
    return r
def cible(n):return .1+.82*((n-1)/29)**.85
if __name__=='__main__':
    ex=ProcessPoolExecutor(2)
    if sys.argv[1]=='cal':
        jobs=[[n,8,.6,.095,[s,d]] for n in range(5,31) for s in range(3) for d in (-.9,-.4,0,.5,1.1)]
        res=[x for y in ex.map(go,[jobs[0::2],jobs[1::2]]) for x in y]
        best={}
        for (n,R,a,m,c),r in res:best.setdefault(n,[]).append((abs(r[0]-cible(n)),c,r))
        # deuxième passe : 5 meilleurs, plus de parties
        jobs=[[n,24,.6,.095,x[1]] for n in best for x in sorted(best[n],key=lambda v:v[0])[:4]]
        res=[x for y in ex.map(go,[jobs[0::2],jobs[1::2]]) for x in y]
        b2={}
        for (n,R,a,m,c),r in res:
            e=abs(r[0]-cible(n))
            if n not in b2 or e<b2[n][0]:b2[n]=(e,c,r)
        cal={n:b2[n][1] for n in sorted(b2)}
        for n in cal:print(n,cal[n],'cible %.2f mesure %.2f'%(cible(n),b2[n][2][0]))
        s=open('niveaux.js').read();i=s.index('var CAL=');j=s.index('/*CAL*/');s=s[:i]+'var CAL='+json.dumps(cal,separators=(',',':'))+';'+s[j:];open('niveaux.js','w').write(s)
    else:
        P=[(.25,.055),(.6,.095),(.88,.14)];NN=[int(x) for x in sys.argv[2].split(',')] if len(sys.argv)>2 else range(1,31);jobs=[[n,20,a,m,None] for n in NN for a,m in P]
        res=[x for y in ex.map(go,[jobs[0::2],jobs[1::2]]) for x in y];d={(x[0][0],x[0][2]):x[1] for x in res}
        for n in NN:print(n,' | '.join('%.2f %3d%% %3ds%s'%(d[(n,a)][0],d[(n,a)][1]*100,d[(n,a)][2],' BLOQUÉ' if d[(n,a)][3] else '') for a,m in P))
