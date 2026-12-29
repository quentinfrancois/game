# Cerbère : trois têtes sur un seul corps, montage à partir de l'image peinte cerbere-31, à repeindre ensuite
from PIL import Image,ImageDraw,ImageFilter
s=832/480;a=Image.open('/tmp/gen/cerbere-31.png').convert('RGB');f=Image.open('/tmp/vi/r/cerbere.png').convert('RGB').resize((832,832)).crop((0,0,832,300)).resize((832,832)).filter(ImageFilter.GaussianBlur(30)).point(lambda v:int(v*.45))
d=ImageDraw.Draw(f);o=f.copy();ImageDraw.Draw(o).ellipse((-40,430,872,1300),fill=(14,11,11));m=Image.new('L',f.size,0);ImageDraw.Draw(m).ellipse((-40,430,872,1300),fill=255);f.paste((14,11,11),(0,0),m.filter(ImageFilter.GaussianBlur(14)))
def tete(poly,ech,rot,dx,dy,flou=5):
    P=[(x*s,y*s) for x,y in poly];x0,y0=min(p[0] for p in P),min(p[1] for p in P);x1,y1=max(p[0] for p in P),max(p[1] for p in P);b=tuple(int(v) for v in(x0,y0,x1,y1));k=a.crop(b);m=Image.new('L',k.size,0);ImageDraw.Draw(m).polygon([(x-b[0],y-b[1]) for x,y in P],fill=255);m=m.filter(ImageFilter.GaussianBlur(flou));n=(int(k.size[0]*ech),int(k.size[1]*ech));k=k.resize(n,3).rotate(rot,3,expand=True);m=m.resize(n,3).rotate(rot,3,expand=True);f.paste(k,(int(dx*s),int(dy*s)),m)
tete([(36,104),(62,140),(100,140),(130,100),(150,150),(152,240),(158,262),(130,290),(60,290),(40,250),(38,180)],1.42,9,-8,120)
tete([(342,60),(362,96),(400,96),(434,68),(441,120),(436,220),(430,250),(400,282),(345,282),(322,235),(322,130)],1.42,-9,290,110)
tete([(180,30),(212,80),(268,78),(296,28),(322,100),(322,210),(330,250),(345,330),(356,400),(345,480),(135,480),(140,330),(165,250),(178,180),(165,110)],1.06,0,132,14)
f.save('/tmp/gen/cerbere-base.png');f.resize((480,480)).save('/tmp/st/q.jpg')
