# boss, armes, bateau, retour, missions depuis une île, sauvegarde
import json,sys
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    c=b.new_context(viewport={'width':620,'height':460},has_touch=True);pg=c.new_page();ev=pg.evaluate;W=pg.wait_for_timeout
    pg.on('pageerror',lambda e:print('ERR',e,(e.stack or '')[:600]));pg.on('console',lambda m:print(m.type,m.text[:300]) if m.type in('error','warning') and 'ReadPixels' not in m.text else 0)
    pg.goto('http://127.0.0.1:8124/');W(1000);ev("()=>{const s=__jeu.sauve;s.sv.aide=1;s.pts=0;__jeu.lance(3,'village')}")
    arr=lambda i:(pg.wait_for_function("i=>Vil3.pret()&&Vil3.ile()===i&&document.getElementById('attente').hidden",arg=i,timeout=60000),W(1200))
    arr('');part=sys.argv[1:] or ['armes','boss','mer','fin']
    if 'armes' in part:
        ev("__jeu.voyageI('sauvage')");arr('sauvage')
        N=ev("Persos.ARMES.length")
        for a in range(N):
            ev("a=>{__jeu.equipeA?__jeu.equipeA(a):0;const V=Vil3._();Vil3.equipe(0,{ar:a});const t=V.IL.arbres.find(q=>q.k==='chene'&&q.et===0&&V.libre(q.x,q.z+q.E.r+1.6,.42));window.__a=t;Vil3.vers(t.x,t.z+t.E.r+1.6,0);V.P.inv=99;V.IL.enn.length=0}",a);W(1300)
            r=ev("()=>{const V=Vil3._();let n=0,i=0;while(window.__a.et===0&&n<20){Vil3.coup('taille');n++;for(i=0;i<40;i++)Vil3.tic(1/60);}const e0=V.IL.enn.length;return n}")
            r2=ev("()=>{const V=Vil3._(),P=V.P;V.IL.enn.length=0;let k=0,n=0;/* un ennemi devant */for(let i=0;i<600&&!V.IL.enn.length;i++)Vil3.tic(1/60);const e=V.IL.enn[0];if(!e)return 'pas d’ennemi';const pv=e.pv;while(e.et!==4&&n<40){P.inv=9;e.x=P.x;e.z=P.z-1.8;Vil3._().cy(0);Vil3.coup('taille');n++;for(let i=0;i<36;i++)Vil3.tic(1/60);}return e.E.nom+' '+pv+' : '+n+' coups';}")
            print('arme',a,ev("a=>(Persos.ARMES[a].n||'')",a),'arbre',r,'|',r2)
        ev("__jeu.voyageI('')");arr('')
    if 'boss' in part:
        for ile in ['sauvage','palmiers','neige','volcan','sables','chevaliers','esprits']:
            ev("i=>__jeu.voyageI(i)",ile);arr(ile)
            r=ev("""()=>{const V=Vil3._(),P=V.P,I=V.IL,B=I.D.boss;Vil3.vers(B.x,B.z+12,0);let t=0,cp=0,hits=0,ko=0,pv=P.pv,sol=0,gar=0;const e0=()=>I.enn.find(e=>e.boss);
              for(let i=0;i<60*150;i++){Vil3.tic(1/60);t+=1/60;const e=e0();if(P.pv<pv)hits+=pv-P.pv;pv=P.pv;if(P.ko>0&&!P._k){ko++;P._k=1;}if(!(P.ko>0))P._k=0;if(e&&e.et===4)return ['vaincu en '+t.toFixed(0)+' s','coups reçus '+hits,'KO '+ko,'sauts '+sol];if(!e){if(P.ko>0)continue;Vil3.vers(B.x,B.z+8,0);continue;}
               if(P.ko>0)continue;const dx=e.x-P.x,dz=e.z-P.z,d=Math.hypot(dx,dz);if(d>40){Vil3.vers(B.x,B.z+9,0);continue;}V.cy(Math.atan2(dx,-dz));
               if(e.et===5&&e.t>.62&&!(P.h>0)){Vil3.coup('saut');sol++;}Vil3.garde(e.et===1&&e.t>.25?1:0);Vil3.manette(0,d>2.2&&e.et!==1?1:0);if(d<3&&i%14===0&&e.et!==1&&e.et!==5)Vil3.coup(P.en>=2?'pouvoir':'taille');}
              return ['pas vaincu','coups reçus '+hits,'KO '+ko,e0()&&e0().pv]}""")
            W(700);print(ile,r,ev("document.getElementById('annonce').innerText.replace(/\\n/g,' / ')"),'pts',ev("__jeu.sauve.pts"))
            print('   revient ?',ev("()=>{const V=Vil3._(),B=V.IL.D.boss;Vil3.garde(0);Vil3.manette(0,0);Vil3.vers(B.x,B.z+8,0);V.P.inv=99;for(let i=0;i<240;i++)Vil3.tic(1/60);return V.IL.enn.some(e=>e.boss)}"))
        ev("__jeu.voyageI('')");arr('')
    if 'mer' in part:
        ev("()=>{Vil3.vers?0:0;const q=Vil3.PTS.find(q=>q.a==='partirB'),P=Vil3._().P;P.x=q.x;P.z=q.z}");W(900);print('quai',pg.locator('#achat').inner_text().replace('\n',' / '));pg.locator('#achat button.fort').tap();arr('mer');print('en mer',ev("Vil3.moi()"))
        for ile in ['neige','chevaliers','palmiers','esprits','sables','volcan']:
            r=ev("""i=>{const V=Vil3._(),P=V.P,D=Vil3.MONDES[i].pos;let t=0;while(t<120){const dx=D[0]-P.x,dz=D[1]-P.z,a=Math.atan2(dx,-dz);let d=a-Vil3._().P.a;d=Math.atan2(Math.sin(d),Math.cos(d));V.cy(P.a);Vil3.manette(Math.sin(d),Math.cos(d));Vil3.tic(1/60);t+=1/60;const c=__jeu.ici();if(c&&c.a==='accoste'&&c.ile===i){for(let k=0;k<30;k++)Vil3.tic(1/60);Vil3.manette(0,0);return [t.toFixed(0)+' s',P.x|0,P.z|0,Vil3._().IL.fl.filter(q=>q.t>0).length+' barils'];}}return 'jamais '+[P.x,P.z]}""",ile)
            W(500);print(ile,r,pg.locator('#achat').inner_text().replace('\n',' / '));pg.locator('#achat button.fort').tap();arr(ile);print('  débarqué',ev("[Vil3.moi(),__jeu.sauve.pts]"))
            ev("()=>{const q=Vil3._().IL.pts.find(q=>q.a==='bateau');Vil3.vers(q.x,q.z,Math.PI)}");W(900);pg.locator('#achat button.fort').tap();arr('mer');print('  reparti de',ev("Vil3.moi()"))
        r=ev("""()=>{const V=Vil3._(),P=V.P;let t=0;while(t<120){const a=Math.atan2(-P.x,P.z);let d=a-P.a;d=Math.atan2(Math.sin(d),Math.cos(d));Vil3.manette(Math.sin(d),Math.cos(d));V.cy(P.a);Vil3.tic(1/60);t+=1/60;const c=__jeu.ici();if(c&&c.ile==='hana'){Vil3.manette(0,0);return t.toFixed(0)+' s';}}return 'jamais '+[P.x,P.z]}""")
        W(500);print('maison',r,pg.locator('#achat').inner_text().replace('\n',' / '));pg.locator('#achat button.fort').tap();arr('');print('au village',ev("Vil3.moi()"))
    if 'fin' in part:
        # les magasins marchent encore après un voyage
        for k in ['sushi','skins','casques','maison']:
            ev("k=>{Vil3.va(k);Vil3.ouvre(k)}",k);W(900);pg.screenshot(path='/tmp/c_%s.jpg'%k,type='jpeg');print('intérieur',k,ev("[Vil3.moi(),!!Vil3._().piece]"));ev("Vil3.sort()");W(700)
        # quitter une île par le menu pause vers une mission, le titre, le village
        ev("__jeu.voyageI('volcan')");arr('volcan');pg.locator('#pauseB,#pause').first.tap();W(400);print('pause',ev("[...document.querySelectorAll('#menu button')].filter(b=>b.offsetParent).map(b=>b.innerText).join(' | ')"));pg.screenshot(path='/tmp/c_pause.jpg',type='jpeg')
        ev("__jeu.titre()");W(700);print('titre',ev("[__jeu.ecran(),Vil3.ile(),document.getElementById('jeu').className]"))
        ev("__jeu.lance(4)");pg.wait_for_function("__jeu.ecran()==='jeu'&&document.getElementById('attente').hidden",timeout=30000);W(1500);pg.screenshot(path='/tmp/c_mission.jpg',type='jpeg');print('mission',ev("[Jeu.S.n,Jeu._().phase]"))
        ev("__jeu.titre()");W(400);pg.get_by_role('button',name='Village').tap();arr('');W(600);print('village',ev("Vil3.moi()"));pg.screenshot(path='/tmp/c_village.jpg',type='jpeg')
        ev("__jeu.voyageI('neige')");arr('neige');ev("__jeu.lance(5)");pg.wait_for_function("__jeu.ecran()==='jeu'&&document.getElementById('attente').hidden",timeout=30000);W(900);print('mission depuis une île',ev("[Jeu.S.n,Jeu._().phase,Vil3.ile()]"))
        # sauvegarde rechargée
        ev("__jeu.titre()");W(300);s=ev("JSON.stringify(__jeu.sauve.sv).length");pg.reload();W(1200);print('sauvegarde',s,ev("JSON.stringify(__jeu.sauve.sv).length"),ev("Object.keys(__jeu.sauve.sv.iles).length"))
    b.close()
