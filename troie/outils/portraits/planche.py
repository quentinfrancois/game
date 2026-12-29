import sys
from PIL import Image,ImageDraw
n=sys.argv[2:];k=int(sys.argv[1]);c=min(4,len(n)) if len(n)!=6 else 3;o=Image.new('RGB',(c*k,-(-len(n)//c)*k))
for i,x in enumerate(n):
    import glob
    try:a=Image.open(f'/tmp/vi/r/{x}-640.jpg' if not x.endswith('-v') else f'/tmp/vi/r/{x}-380.jpg').resize((k,k),3)
    except Exception as e:print(x,e);continue
    o.paste(a,(i%c*k,i//c*k));ImageDraw.Draw(o).text((i%c*k+6,i//c*k+4),x,fill=(255,255,255))
o.save('/tmp/st/p.jpg',quality=90)
