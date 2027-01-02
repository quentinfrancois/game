# petit rendu d'essai : visage de face et de trois quarts
import sys;sys.path.insert(0,'/tmp/tete3d')
import numpy as np
from outils3d import raster,interp,normales
from PIL import Image
def vue(v,F,cy,E=2600.,N=600,a=0.,col=None,cx=0,cz=0.):
    c,s=np.cos(a),np.sin(a);x=(v[:,0]-cx)*c+(v[:,2]-cz)*s;z=-(v[:,0]-cx)*s+(v[:,2]-cz)*c;P=np.c_[N/2+x*E,N/2-(v[:,1]-cy)*E];n=normales(v,F);T,B,Z=raster(P,F,N,z=z);nn=interp(T,B,F,n);L=np.array([.35*c-.0*s,.45,.0])+np.array([-s,0,c])*.8;L/=np.linalg.norm(L);l=np.clip(.25+.8*(nn@L),0,1.2)
    k=np.ones((N,N,3))*np.array([.85,.68,.58]) if col is None else interp(T,B,F,col);im=k*l[...,None];im[T<0]=.25;return (np.clip(im,0,1)**(1/2.2)*255).astype('u1')
