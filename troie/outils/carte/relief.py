# relief réel (AWS terrain tiles, terrarium) : mosaïque en lon/lat
import numpy as np, math, io, sys, urllib.request, os
from concurrent.futures import ThreadPoolExecutor
from PIL import Image
def zone(nom,lo0,lo1,la0,la1,z):
    n=2**z; tx=lambda lo:(lo+180)/360*n; ty=lambda la:(1-math.asinh(math.tan(math.radians(la)))/math.pi)/2*n
    x0,x1,y0,y1=int(tx(lo0)),int(tx(lo1)),int(ty(la1)),int(ty(la0)); os.makedirs('/tmp/w/tuiles',exist_ok=True)
    def t(a):
        x,y=a; f=f'/tmp/w/tuiles/{z}_{x}_{y}.png'
        if not os.path.exists(f):
            for k in range(5):
                try: d=urllib.request.urlopen(f'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png',timeout=30).read(); open(f,'wb').write(d); break
                except Exception as e: err=e
            else: raise err
        r=np.asarray(Image.open(f).convert('RGB')).astype(np.float32); return x,y,r[...,0]*256+r[...,1]+r[...,2]/256-32768
    H=np.zeros(((y1-y0+1)*256,(x1-x0+1)*256),np.float32)
    with ThreadPoolExecutor(24) as ex:
        for x,y,h in ex.map(t,[(x,y) for x in range(x0,x1+1) for y in range(y0,y1+1)]): H[(y-y0)*256:(y-y0+1)*256,(x-x0)*256:(x-x0+1)*256]=h
    np.savez(f'/tmp/w/dem_{nom}.npz',h=H,x0=x0,y0=y0,z=z); print(nom,H.shape,H.min(),H.max())
zone('egee',17.5,32.5,33.4,42.6,10)
zone('eoles',14.3,15.4,38.2,38.9,11)
