import os,base64
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch();pg=b.new_page();pg.on('pageerror',lambda e:print('ERR',e));pg.goto('file://'+os.getcwd()+'/peindre.html')
    d=pg.evaluate("peindre(16,'proche').toDataURL('image/png')");open('brut/11-proche.png','wb').write(base64.b64decode(d.split(',')[1]));b.close()
src=open('finir.py').read().split("L=[int(a)")[0];exec(src);fin(11,'proche')
x=cv2.imread('img/11-proche.webp');cv2.imwrite('/tmp/dojo.jpg',cv2.resize(x[:,:2100],(1400,600),interpolation=cv2.INTER_AREA));print(os.path.getsize('img/11-proche.webp')//1024,'Ko')
