import sys;from PIL import Image
# gros plan du nez dans l'aperçu
a=Image.open('/tmp/vues/AP.jpg');n=a.height//620;o=Image.new('RGB',(1400,500*n))
for i in range(n):
    for k,x in enumerate((250,815)):o.paste(a.crop((x,330+620*i,x+175,330+620*i+125)).resize((700,500),3),(700*k,500*i))
o.save('/tmp/vues/APZ.jpg',quality=92)
