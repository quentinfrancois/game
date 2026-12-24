import sys,os,base64,time
from playwright.sync_api import sync_playwright
os.makedirs('brut',exist_ok=True)
L=[int(a) for a in sys.argv[1].split(',')] if len(sys.argv)>1 else range(10)
with sync_playwright() as p:
    b=p.chromium.launch();pg=b.new_page();pg.on('pageerror',lambda e:print('ERR',e));pg.on('console',lambda m:print(m.text[:200]));pg.goto('file://'+os.getcwd()+'/peindre.html')
    for i in L:
        t=time.time()
        for pl in('loin','moyen','proche','devant'):
            try:d=pg.evaluate("([i,p])=>peindre(i,p).toDataURL('image/png')",[i,pl]);open('brut/%d-%s.png'%(i,pl),'wb').write(base64.b64decode(d.split(',')[1]))
            except Exception as e:print(i,pl,str(e)[:300])
        print(i,round(time.time()-t,1),'s')
    b.close()
