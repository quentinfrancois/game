import sys,os,base64,time
from playwright.sync_api import sync_playwright
P={10:('loin','moyen','proche','devant'),11:('proche',)}
with sync_playwright() as p:
    b=p.chromium.launch();pg=b.new_page();pg.on('pageerror',lambda e:print('ERR',e));pg.on('console',lambda m:print(m.text[:200]));pg.goto('file://'+os.getcwd()+'/peindre.html')
    for i in [int(a) for a in sys.argv[1].split(',')]:
        t=time.time()
        for pl in P.get(i,('loin',)):
            try:d=pg.evaluate("([i,p])=>peindre(i,p).toDataURL('image/png')",[i,pl]);open('brut/%d-%s.png'%(i,pl),'wb').write(base64.b64decode(d.split(',')[1]))
            except Exception as e:print(i,pl,str(e)[:300])
        print(i,round(time.time()-t,1),'s')
    b.close()
import cv2,numpy as np
im=[]
for i in [int(a) for a in sys.argv[1].split(',')]:
    if i==11:
        f=cv2.imread('brut/10-loin.png')[...,:3].astype(np.float32)
        x=cv2.imread('brut/11-proche.png',-1).astype(np.float32);a=x[...,3:]/255;im.append((f*(1-a)+x[...,:3]*a).astype(np.uint8))
    elif i==10:
        o=cv2.imread('brut/10-loin.png')[...,:3].astype(np.float32)
        for pl in('moyen','proche'):
            x=cv2.imread('brut/10-%s.png'%pl,-1).astype(np.float32);a=x[...,3:]/255;o=o*(1-a)+x[...,:3]*a
        im.append(o.astype(np.uint8))
    else:im.append(cv2.imread('brut/%d-loin.png'%i)[...,:3])
cv2.imwrite('apv.jpg',np.vstack([cv2.resize(x,(2000,500),interpolation=cv2.INTER_AREA) for x in im]),[1,86])
