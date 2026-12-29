# portraits des créatures : la bête du jeu détourée (fond noir, fond blanc), relevée, posée dans la gorge de l'accueil
import sys,numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter as G
sys.path.insert(0,'/tmp/vi');from fondimg import decor
N=640
def lin(f):return (np.asarray(f.convert('RGB')).astype(float)/255)**2.2
def poser(c,al,sortie,gain,cx=.5,cy=.5,k=1.,froid=.10,chaud=.55,cote=1,seed=2,taille=320):
    """c : couleur linéaire, al : opacité ; cadre centré sur (cx,cy), côté k fois la hauteur"""
    h,w=al.shape;s=int(h*k);x0,y0=int(w*cx-s/2),int(h*cy-s/2)
    def cad(a):
        p=np.pad(a,((s,s),(s,s))+((0,0),)*(a.ndim-2));return p[y0+s:y0+2*s,x0+s:x0+2*s]
    c,al=cad(c),cad(al);R=lambda a:np.asarray(Image.fromarray(a.astype('f4')).resize((N,N),Image.LANCZOS)).astype(float)
    c=np.stack([R(c[...,i]) for i in range(3)],-1).clip(0);al=R(al).clip(0,1)
    d=np.where(al[...,None]>.02,c/np.maximum(al,.02)[...,None],0)*gain
    y,x=np.mgrid[0:N,0:N]/N;b=np.exp(-((1-G(al,N*.004))/.34)**2)*0
    g=G(al,N*.006);gx=np.gradient(g,axis=1)*N/30;gy=np.gradient(g,axis=0)*N/30
    ch=np.clip(-gx*cote+gy*.35,0,1)*al;fr=np.clip(gx*cote+gy*.2,0,1)*al
    lum=d.mean(-1,keepdims=True);d=d*(1-.18)+lum*.18
    d*=np.array([1.06,1.,.90]);d+=ch[...,None]*np.array([1.,.70,.38])*chaud+fr[...,None]*np.array([.45,.58,.95])*froid
    f=decor(N,seed);A=al[...,None];halo=G(f*(1-A),(N*.02,N*.02,0));o=d*A+f*(1-A)+halo*A*.12
    l=np.clip(o-.55,0,9);o+=.25*(G(l,(N*.012,N*.012,0))+.8*G(l,(N*.05,N*.05,0)));o=np.clip(o,0,1)**(1/2.2);o*=(1-.35*np.clip((y-.72)/.4,0,1)**1.4)[...,None]
    im=Image.fromarray((np.clip(o,0,1)*255+.5).astype('u1'));im.save(sortie.replace('.webp','.png'));im.resize((taille,taille),Image.LANCZOS).save(sortie,quality=88)
def deux(noir,blanc):
    a=np.asarray(Image.open(noir).convert('RGB')).astype(float)/255;b=np.asarray(Image.open(blanc).convert('RGB')).astype(float)/255
    al=np.clip(1-(b-a).mean(-1),0,1);al[al<.02]=0;return a**2.2,al
def fig(f):
    a=np.asarray(Image.open(f).convert('RGBA')).astype(float)/255;return a[...,:3]**2.2*a[...,3:],a[...,3]
if __name__=='__main__':
    S='/tmp/st/cr1-%d.jpg';D='/tmp/vi/r/%s.webp';P='/home/user/game/troie/portraits/%s.webp'
    import subprocess,os
    def anc(n):
        f=f'/tmp/vi/r/{n}-ancien.webp'
        if not os.path.exists(f):open(f,'wb').write(subprocess.run(['git','-C','/home/user/game','show',f'HEAD:troie/portraits/{n}.webp'],capture_output=True).stdout)
        return f
    poser(*deux(S%0,S%1),D%'lion',1.15,.50,.40,.98)
    poser(*deux(S%2,S%3),D%'cerbere',2.0,.485,.47,1.06,chaud=.35)
    poser(*deux(S%4,S%5),D%'pegase',1.3,.49,.5,1.)
    for n,g in(('talos',.34),('encelade',.42),('antee',.36)):poser(*fig(anc(n)),D%n,g,chaud=.5,cx=.5,cy=.5,k=1.)
    o=Image.new('RGB',(1500,1000))
    for i,n in enumerate(['lion','cerbere','pegase','talos','encelade','antee']):o.paste(Image.open(f'/tmp/vi/r/{n}.png').resize((500,500)),((i%3)*500,i//3*500))
    o.save('/tmp/st/p.jpg',quality=92)
