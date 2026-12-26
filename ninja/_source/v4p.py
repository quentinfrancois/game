from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    c=b.new_context(viewport={'width':1180,'height':820},has_touch=True);pg=c.new_page();pg.on('pageerror',lambda e:print('ERR',e,(e.stack or '')[:500]));ev=pg.evaluate
    pg.goto('http://127.0.0.1:8124/');pg.wait_for_timeout(1000);ev("()=>{const s=__jeu.sauve;s.pts=1000;s.can=3;s.vitV=3;__jeu.lance(3,'village')}");pg.wait_for_function("Vil3.pret()&&document.getElementById('attente').hidden",timeout=60000)
    ev("__jeu.shogun()");ev("()=>{const q=__jeu.sauve.q;q.l=[['poissons',0],['coffres',1],['fusee',2]];document.getElementById('menu').hidden=true;__jeu.infoV();}")
    ev("()=>{Vil3.place(68.8,92.4,3.14)}");pg.wait_for_timeout(700);pg.locator('#achat button:not(.essai)').tap();pg.wait_for_timeout(300)
    B=pg.locator('#menu .fort')
    for i in range(5):
        B.tap();pg.wait_for_function("document.querySelector('#menu .carte p').textContent==='Ça mord !'||[...document.querySelectorAll('#menu p')].some(e=>e.textContent==='Ça mord !')",timeout=9000);ev("document.querySelector('#menu .fort').click()");pg.wait_for_timeout(200);print(pg.locator('#menu p').first.inner_text(),'|',pg.locator('#infov em').inner_text())
        if i==2:pg.screenshot(path='/tmp/pe.jpg',type='jpeg')
        pg.wait_for_timeout(400)
    B.tap();pg.wait_for_timeout(400);B.tap();pg.wait_for_timeout(200);print(pg.locator('#menu p').first.inner_text())
    pg.get_by_role('button',name='Arrêter').tap();pg.wait_for_timeout(300)
    ev("()=>{const q=Vil3.COF[Vil3._().cdj[0]];Vil3.place(q[0],q[1]+1.1,0)}");pg.wait_for_timeout(600);pg.locator('#achat button:not(.essai)').tap();pg.wait_for_timeout(1600);print(pg.locator('#annonce').inner_text().replace('\n',' / '))
    ev("()=>{Vil3.place(86,17.4,0)}");pg.wait_for_timeout(600);pg.locator('#achat button:not(.essai)').tap();pg.wait_for_timeout(1500);print(pg.locator('#annonce').inner_text().replace('\n',' / '),ev("JSON.stringify(__jeu.sauve.q)"));pg.wait_for_timeout(900);pg.screenshot(path='/tmp/fx.jpg',type='jpeg')
    b.close()
