# les images des lieux, au format du jeu : python poser.py
import cv2,glob,os,json,sys
V=json.load(open('choix_images.json')) if os.path.exists('choix_images.json') else {}
D=os.environ.get('TROIE','troie')+'/monde/'; n=t=0
for k in json.load(open('cadres.json')):
    f=f'vg/{k}_{V.get(k,1)}.jpg'
    if not os.path.exists(f): print('manque',k); continue
    a=cv2.resize(cv2.imread(f),(840,560),interpolation=cv2.INTER_AREA); cv2.imwrite(D+k+'.webp',a,[cv2.IMWRITE_WEBP_QUALITY,86]); n+=1; t+=os.path.getsize(D+k+'.webp')
print(n,'images',t//1000,'ko')
