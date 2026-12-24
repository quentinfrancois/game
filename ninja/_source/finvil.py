# finition du village : grain, encre, compression (images 10 à 15) + étals
import cv2,numpy as np,os,base64,sys
src=open('finir.py').read().split("L=[int(a)")[0];exec(src)
for pl in('loin','moyen','proche','devant'):fin(10,pl)
fin(11,'proche')
for i in range(12,16):fin(i,'loin')
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch();pg=b.new_page();pg.on('pageerror',lambda e:print('ERR',e));pg.goto('file://'+os.getcwd()+'/peindre.html');d=pg.evaluate("planche2()");b.close()
open('brut/etals.png','wb').write(base64.b64decode(d.split(',')[1]));x=cv2.imread('brut/etals.png',-1);cv2.imwrite('img/etals.webp',x,[cv2.IMWRITE_WEBP_QUALITY,84])
a=x[...,3:].astype(np.float32)/255;cv2.imwrite('apv.jpg',(x[...,:3]*a+np.float32([110,84,84])*(1-a)).astype(np.uint8))
for f in ['10-loin','10-moyen','10-proche','10-devant','11-proche','12-loin','13-loin','14-loin','15-loin','etals','foule']:print(f,os.path.getsize('img/%s.webp'%f)//1024,'Ko')
