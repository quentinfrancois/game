from planche import im; from PIL import Image,ImageDraw,ImageFont; import numpy as np
f=lambda t: ImageFont.truetype([p for p in __import__('glob').glob('/usr/share/fonts/**/*.ttf',recursive=True) if 'DejaVuSans.ttf' in p or 'LiberationSans-Regular' in p][0],t)
C=[('bas67','Aujourd’hui, réduit à 67 %'),('r4:m67','Affineur, depuis 67 %'),('r4:m50','Affineur, depuis 50 %'),('nat','Pleine finesse')]; L=[('Troupes calmes',(880,20,300,200)),('Mêlée au galop',(850,360,300,200))]; z=2; w,h=300*z,200*z; T=40; B=34; P=Image.new('RGB',(4*w+3*8,T+2*(h+B)),(20,12,7)); d=ImageDraw.Draw(P)
for j,(n,t) in enumerate(C): d.text((j*(w+8)+10,6),t,font=f(26),fill=(243,226,191))
for i,(tt,(x,y,l,k)) in enumerate(L):
    Y=T+i*(h+B); d.text((10,Y+3),tt,font=f(22),fill=(226,169,74))
    for j,(n,t) in enumerate(C): P.paste(Image.fromarray(im('galop',n)[y:y+k,x:x+l]).resize((w,h),Image.NEAREST),(j*(w+8),Y+B))
P.save(__import__('sys').argv[1],quality=92); print(P.size)
