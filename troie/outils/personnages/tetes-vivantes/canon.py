# canon.py noms… : les proportions des dessinateurs, mesurées sur la tête 3D de face (mm et rapports)
import sys,os;sys.path[:0]=['/tmp/mh2','/tmp/tete3d','/tmp/t','/home/user/game/troie/outils/personnages'];NOMS=sys.argv[1:];sys.argv=['x']
import numpy as np,tete2;from peau3 import reperes,FRONT,ligne
def canon(n,t=None):
    t=t or tete2.fabriquer(n);L=reperes(t)*1000;d=lambda a,b,k:abs(L[a,k]-L[b,k]);A=next(iter([0]))
    fr=L[10,1]+FRONT.get(n,.021)*1000;so=L[[105,334,52,282],1].mean();ne=L[2,1];me=L[152,1];bo=L[13,1]
    oe=(d(33,133,0)+d(263,362,0))/2;ic=d(133,362,0);v=t['v'];y=L[[33,133,263,362],1].mean()/1000;k=(abs(v[:,1]-y)<.004)&(abs(v[:,0])<.09)&(v[:,2]>.0);lg=(v[k,0].max()-v[k,0].min())*1000
    z=(v-[0,L[1,1]/1000,0])*1000;q=t['zone'];zz=z[q];ai=zz[(zz[:,1]>-12)&(zz[:,1]<2)];P=(L[129]-L[358])[0]
    return dict(front=fr-so,nez=so-ne,bas=ne-me,oeil=oe,ecart=ic,visage5=lg/5,ailes=abs(P),sculpte=2*t["nez"][1]*__import__("nezsculpt").NEZ[n]["larg"],bouche=d(61,291,0),iris=d(468,473,0),levre_h=d(0,13,1),levre_b=d(14,17,1),bouche_tiers=(ne-bo)/(ne-me),longnez=L[168,1]-ne)
if __name__=='__main__':
    for n in NOMS:c=canon(n);print(n,' '.join(f'{k}:{x:.1f}' if x>2 else f'{k}:{x:.2f}' for k,x in c.items()))
