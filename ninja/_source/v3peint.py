import base64,json,os,sys
from playwright.sync_api import sync_playwright
import cv2,numpy as np
quoi=sys.argv[1].split(',') if len(sys.argv)>1 else ['maisons','murs','objets','sol','herbe','jour','soir']
F={'maisons':'planche_maisons()','murs':'planche_murs()','objets':'planche_objets()','sol':'sol3()','herbe':'herbe3()','jour':'cielJour()','maisons2':'planche_maisons2()','maisons3':'planche_maisons3()','objets2':'planche_objets2()','betes':'planche_betes()','montures':'planche_montures()','nature':'planche_nature()','iles':'planche_iles()'}
uv=json.load(open('v3uv.json')) if os.path.exists('v3uv.json') else {}
with sync_playwright() as p:
    b=p.chromium.launch();pg=b.new_page();pg.on('pageerror',lambda e:print('ERR',e,(e.stack or '')[:500]));pg.goto('file://'+os.getcwd()+'/v3.html')
    for k in quoi:
        if k in F:
            d=pg.evaluate("()=>{UV={};const c=%s;window.__u=UV;return c.toDataURL('image/png')}"%F[k]);open('brut/v3-%s.png'%k,'wb').write(base64.b64decode(d.split(',')[1]))
            for n,v in pg.evaluate('__u').items():uv[n]=v[:4]+([{'maisons2':1,'objets2':2,'betes':3,'montures':4,'maisons3':5,'nature':6,'iles':7}[k]] if k in('maisons2','maisons3','objets2','betes','montures','nature','iles') else [])
    b.close()
json.dump(uv,open('v3uv.json','w'),separators=(',',':'))
def ecrit(k,x,q):cv2.imwrite('img/v3-%s.webp'%k,x,[cv2.IMWRITE_WEBP_QUALITY,q]);print(k,x.shape,os.path.getsize('img/v3-%s.webp'%k)//1024,'Ko')
for k in quoi:
    if k=='soir':
        x=cv2.imread('img/10-loin.webp');ecrit(k,cv2.resize(x,(2048,512),interpolation=cv2.INTER_AREA),80);continue
    x=cv2.imread('brut/v3-%s.png'%k,cv2.IMREAD_UNCHANGED)
    if k=='jour':x=cv2.resize(x[...,:3],(2048,512),interpolation=cv2.INTER_AREA)
    elif k in('objets','objets2','betes','montures','nature'):pass
    else:x=x[...,:3]
    if k in('sol','herbe'):x=cv2.resize(x,(512,512),interpolation=cv2.INTER_AREA)
    ecrit(k,x,82)
