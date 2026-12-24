import base64,json,os,cv2,numpy as np
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch();pg=b.new_page();pg.on('pageerror',lambda e:print('ERR',e));pg.goto('file://'+os.getcwd()+'/foule.html');r=pg.evaluate("planche()");b.close()
open('brut/foule.png','wb').write(base64.b64decode(r['url'].split(',')[1]));json.dump(r['map'],open('foule.json','w'))
x=cv2.imread('brut/foule.png',-1);cv2.imwrite('img/foule.webp',x,[cv2.IMWRITE_WEBP_QUALITY,84]);print(x.shape,r['n'],os.path.getsize('img/foule.webp')//1024,'Ko')
a=x[...,3:].astype(np.float32)/255;o=(x[...,:3]*a+np.float32([92,70,74])*(1-a)).astype(np.uint8);cv2.imwrite('apf.jpg',cv2.resize(o,None,fx=.78,fy=.78,interpolation=cv2.INTER_AREA),[1,86])
